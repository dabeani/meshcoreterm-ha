"""One board: connection, message history, entity updates."""

from __future__ import annotations

import asyncio
import base64
from collections import Counter
from collections.abc import Callable
from datetime import datetime, timedelta
import hashlib
import json
import logging
import re
import time
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_HOST, CONF_PIN
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util, slugify

from .alarm import Alarm
from .client import CommandError, McTermClient, McTermError
from .contacts import ContactLog
from .store import LazyStore
from .mgmt import ROWS, calibration, check, readings, shown
from .const import (
    ACCESS_CHAT,
    ACCESS_FULL,
    ACCESS_READ,
    ACTIVITY_DROPS,
    ACTIVITY_GPS,
    BAND2,
    COLORS,
    CONF_ACTIVITY,
    CONF_KEEP,
    CONF_NEWEST_TOP,
    CONF_SHARE,
    DEFAULT_ACTIVITY,
    DEFAULT_KEEP,
    DOMAIN,
    EVENT_MESSAGE,
    EVENT_NEWS,
    GPS_HOLD_S,
    GRACE_S,
    LOG_TYPES,
    MAX_NAME,
    MAX_FOLDER,
    MAX_REGION,
    MAX_TEXT,
    ONLINE_HOURS,
    RESTART_S,
    SHARE_ADMIN,
)

_LOGGER = logging.getLogger(__name__)
NEWS_AT_ONCE = 20  # more contacts than this that change together are a restored or deleted list

type McTermConfigEntry = ConfigEntry[McTermHub]


def _number(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _hashes(path: Any, encoded: Any) -> list[str]:
    """The repeaters of a path. The length byte holds the bytes per repeater (upper two bits) and their number."""
    path, encoded = str(path or "").upper(), int(encoded or 0)
    size = 2 * ((encoded >> 6) + 1)
    return [path[i : i + size] for i in range(0, min(len(path), size * (encoded & 63)), size)] if 0 < encoded < 255 else []


def _ident(*parts: str) -> str:
    return hashlib.sha1("|".join(parts).encode()).hexdigest()[:16]


def _rssi(raw: dict[str, Any]) -> int | None:
    """Signal strength; channel messages have it in their route text only."""
    value = raw.get("rssi")
    if value is None and (hit := re.search(r"RSSI:(-?\d+)", str(raw.get("route") or ""))):
        value = int(hit[1])
    return value if value is not None and value < 0 else None


def _channel_key(key: str) -> str | None:
    """The channel key as the board takes it (base64); None if it is not a key. Hex is accepted too."""
    try:
        raw = bytes.fromhex(key) if len(key) in (32, 64) else base64.b64decode(key, validate=True)
    except ValueError:
        return None
    return base64.b64encode(raw).decode() if len(raw) in (16, 32) else None


class McTermHub:
    """Everything Home Assistant knows about one board."""

    def __init__(self, hass: HomeAssistant, entry: McTermConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self.id: str = entry.unique_id or entry.entry_id
        self.signal = f"{DOMAIN}_{entry.entry_id}"
        self.history: dict[str, dict[str, Any]] = {}
        self.backup_file: dict[str, Any] = {}  # the device's answer about its backup file; empty = it offers none
        self._backup_access: int | None = None  # HA Access when that was asked
        self.colors: dict[str, int] = {}  # name -> colour, kept as long as one of its messages is
        self._cut = 0  # time of the newest message dropped by the limit: the board may still list older ones
        # Open pages survive a reload of the entry: the next hub finds them here.
        self.listeners: set[Callable[[McTermHub, dict[str, Any]], None]] = hass.data.setdefault(DOMAIN, {}).setdefault(
            entry.entry_id, set()
        )
        self.last_message: dict[str, Any] | None = None
        self.boot_time: float | None = None
        self.starting = False  # Home Assistant was restarted and the board is expected back
        self._bridge = False  # the entities keep their values while the connection is away
        self._bridge_ends: Callable[[], None] | None = None
        self._fix_at = 0.0  # last GPS fix
        self._store = LazyStore(hass, f"{DOMAIN}.{entry.entry_id}", self._data, 20)
        self._state = LazyStore(hass, f"{DOMAIN}.{entry.entry_id}.device", self._state_data, 300)
        self.seen_at: float | None = None  # last contact with the board
        self._first_load = False
        self._missed: list[dict[str, Any]] = []  # new messages of the running load, reported when it is complete
        self._on_board: set[str] = set()  # messages the board listed in the running load
        self.current: set[str] = set()  # messages the board holds since the connection was made
        self._listed: set[str] | None = None  # contacts of the board at the last look
        self._online: dict[str, bool] = {}  # repeaters and rooms: heard within Repeater Online at the last look
        self._online_hours = 0
        self._quiet = True  # the first list of a new board is not news
        self._task: asyncio.Task[None] | None = None
        self.client = McTermClient(
            async_get_clientsession(hass),
            entry.data[CONF_HOST],
            entry.data[CONF_PIN],
            on_change=self._changed,
            on_messages=self._messages,
            on_delete=self._deleted,
            on_read=self._read,
            on_auth_failed=lambda: entry.async_start_reauth(hass),
            on_heard=self._heard,
            on_radio=lambda sending: self.push({"type": "radio", "sending": sending}),
            board=entry.unique_id or "",
        )
        self.alarm = Alarm(hass, self)
        self.log = ContactLog(hass, entry.entry_id, lambda: entry.options, self._contact_on_board, self.push)

    # --- life cycle ----------------------------------------------------------------------------------------------

    async def start(self) -> None:
        """Load the history and connect. A board that is off now is picked up as soon as it answers.

        Automations run only when Home Assistant has started: messages reported before that would be lost for them.
        """
        stored = await self._store.load()
        self._first_load = stored is None
        for message in (stored or {}).get("messages", []):
            self.history[message["id"]] = message
        self.colors = (stored or {}).get("colors", {})
        self._cut = (stored or {}).get("cut", 0)
        self._trim()
        await self.log.load()
        if saved := await self._state.load():
            self.client.restore(saved.get("device") or {})
            self.seen_at = saved.get("seen")
            self.boot_time = saved.get("boot")
            recent = self.seen_at is not None and dt_util.utcnow().timestamp() - self.seen_at < RESTART_S
            self.starting = self._bridge = recent and ACTIVITY_DROPS not in self.activity
        self.entry.async_on_unload(self._stop_bridge_timer)
        self.entry.async_on_unload(async_at_started(self.hass, self._connect))
        self.entry.async_on_unload(async_track_time_interval(self.hass, self._check_online, timedelta(minutes=1)))

    @callback
    def _connect(self, hass: HomeAssistant) -> None:
        self._start_bridge_timer()
        self._task = self.entry.async_create_background_task(hass, self.client.run(), f"mcterm {self.client.host}")

    async def stop(self) -> None:
        """Log out and save."""
        self.alarm.stop()
        if self.connected:
            self.seen_at = dt_util.utcnow().timestamp()
        await self.client.logout()
        if self._task:
            self._task.cancel()
            await asyncio.gather(self._task, return_exceptions=True)
        await self._store.save_now()
        await self.log.store.save_now()
        if self.client.status:
            await self._state.save_now()

    async def remove_store(self) -> None:
        """The board was removed from Home Assistant: its history goes too."""
        for store in (self._store, self._state, self.log.store):
            await store.remove()

    @callback
    def _data(self) -> dict[str, Any]:
        return {"messages": list(self.history.values()), "colors": self.colors, "cut": self._cut}

    @callback
    def _state_data(self) -> dict[str, Any]:
        if self.connected:
            self.seen_at = dt_util.utcnow().timestamp()
        return {"device": self.client.dump(), "seen": self.seen_at, "boot": self.boot_time}

    # --- state ---------------------------------------------------------------------------------------------------

    @property
    def connected(self) -> bool:
        return self.client.connected

    @property
    def available(self) -> bool:
        """Whether the entities have values: also during a short dropout, so that it does not fill the activity log."""
        return self.connected or self._bridge

    @property
    def activity(self) -> list[str]:
        """What the user wants to see in the activity log."""
        return self.entry.options.get(CONF_ACTIVITY, DEFAULT_ACTIVITY)

    @callback
    def _start_bridge_timer(self) -> None:
        if self._bridge and self._bridge_ends is None:
            self._bridge_ends = async_call_later(self.hass, GRACE_S, self._away)

    @callback
    def _stop_bridge_timer(self) -> None:
        if self._bridge_ends:
            self._bridge_ends()
            self._bridge_ends = None

    @callback
    def _away(self, _now: datetime) -> None:
        """The board did not come back in time."""
        self._bridge_ends = None
        self.starting = self._bridge = False
        async_dispatcher_send(self.hass, self.signal, {"connection"})

    @property
    def gps_status(self) -> str | None:
        """GPS status of the board. A fix that is lost for a moment stays, unless GPS changes are wanted."""
        status = self.client.status.get("gpsStatus")
        held = dt_util.utcnow().timestamp() - self._fix_at < GPS_HOLD_S and ACTIVITY_GPS not in self.activity
        return "Fix" if held and status in ("No fix", "No data") else status

    @property
    def name(self) -> str:
        return str(self.client.status.get("name") or self.entry.title)

    @property
    def access(self) -> int:
        return int(self.client.ui.get("ha_access", ACCESS_FULL))

    @property
    def keep(self) -> int:
        """How many messages Home Assistant keeps for this board."""
        return int(self.entry.options.get(CONF_KEEP, DEFAULT_KEEP))

    @property
    def newest_top(self) -> bool:
        """Newest message at the top. The board's setting; older firmware has none, then it is kept here."""
        return bool(self.client.ui.get("msg_newest_top", self.entry.options.get(CONF_NEWEST_TOP)))

    def _keep_newest_top(self, value: bool | None) -> None:
        options = {k: v for k, v in self.entry.options.items() if k != CONF_NEWEST_TOP}
        if value is not None:
            options[CONF_NEWEST_TOP] = value
        self.hass.config_entries.async_update_entry(self.entry, options=options)

    async def _hand_over_newest_top(self) -> None:
        """The board got a firmware that has the setting: it takes over what was chosen here."""
        value = int(self.entry.options[CONF_NEWEST_TOP])
        self._keep_newest_top(None)
        try:
            await self.set_value("ui", "msg_newest_top", value)
        except HomeAssistantError:
            pass  # the board's own value counts from now on

    @property
    def share(self) -> str:
        """Who may use the board's page besides administrators."""
        return str(self.entry.options.get(CONF_SHARE, SHARE_ADMIN))

    @property
    def id_bytes(self) -> int:
        """How many bytes of a key name a node (Mgmt > Map > ID Bytes, else Path Hash Mode)."""
        return int(self.client.ui.get("ui_id_bytes") or 0) or int(self.client.node.get("path_hash_mode") or 0) + 1

    @property
    def battery(self) -> int | None:
        """Percent, the same calculation as on the board (3.2 V empty, its own Battery 100% value full)."""
        millivolts = int(self.client.status.get("battMv") or 0)
        if millivolts <= 0:
            return None
        full = min(4500, max(3500, int(self.client.status.get("battFullMv") or 4200)))
        return min(100, max(0, round((millivolts - 3200) * 100 / (full - 3200))))

    @property
    def position(self) -> tuple[float, float] | None:
        lat, lon = _number(self.client.status.get("selfLat")), _number(self.client.status.get("selfLon"))
        return (lat, lon) if lat is not None and lon is not None and (lat or lon) else None

    def live_sensors(self) -> list[dict[str, Any]]:
        """Live values of the board's sensors; the battery has its own entities."""
        rows = (self.client.tele.get("live") or {}).get("s") or []
        return [row for row in rows if row.get("l") and row["l"] != "Battery"]

    def sensor_view(self) -> dict[str, Any]:
        """The sensors for the page: value, and the entity whose history Home Assistant records."""
        registry = er.async_get(self.hass)

        def row(key: str, label: str, value: float | None, unit: str, digits: int) -> dict[str, Any]:
            entity = registry.async_get_entity_id("sensor", DOMAIN, f"{self.id}_{key}")
            return {"label": label, "value": value, "unit": unit, "digits": digits, "entity": entity}

        rows = []
        for live in self.live_sensors():
            digits, unit = int(live.get("d") or 0), str(live.get("u") or "")
            value = None if live.get("c") is None else live["c"] / 10**digits
            rows.append(row(f"tele_{slugify(live['l'])}", live["l"], value, "°C" if unit == "C" else unit, digits))
        if self.battery is not None:
            rows.append(row("battery", "Battery", self.battery, "%", 0))
            rows.append(row("battery_voltage", "Battery voltage", int(self.client.status["battMv"]) / 1000, "V", 2))
        info = [[str(i.get("k") or ""), str(i.get("v") or "")] for i in self.client.tele.get("info") or []]
        calibrate, values = calibration(self.client.tele)
        return {"rows": rows, "info": info, "calibrate": calibrate, "values": values}

    @property
    def unread(self) -> int:
        return sum(1 for m in self.history.values() if m["unread"])

    @callback
    def _changed(self, what: set[str]) -> None:
        status = self.client.status
        if "connection" in what:
            if self.connected:
                self._stop_bridge_timer()
                self.starting, self._bridge = False, ACTIVITY_DROPS not in self.activity
                # Unread is the board's word: what it no longer holds cannot be read there any more.
                self._set_read([m for m in self.history.values() if m["unread"] and m["id"] not in self._on_board])
                self._first_load = False
                self.seen_at = None
                self.log.trim()  # too old meanwhile
                self.entry.async_create_background_task(self.hass, self._after_connect(), f"mcterm {self.client.host} extras")
            else:
                self.current.clear()
                self._start_bridge_timer()
            if not self.connected and self.seen_at is None and status:
                self.seen_at = dt_util.utcnow().timestamp()
            self._on_board = set()
        if self.connected and {"contacts", "connection"} & what:
            self.log.seen(({**c, "seen": c.get("lastmod"), "hops": None} for c in self.client.contacts.values()), listed=True)
        if "status" in what and status.get("gpsStatus") == "Fix":
            self._fix_at = dt_util.utcnow().timestamp()
        if "status" in what or "connection" in what:
            # The board sends its uptime only when the connection is made: later it would be an old value.
            if "connection" in what and self.connected and (uptime := _number(status.get("nowMs"))):
                boot = dt_util.utcnow().timestamp() - uptime / 1000
                # Only when the board restarted: recomputing it each time would make the value jitter.
                if self.boot_time is None or abs(boot - self.boot_time) > 60:
                    self.boot_time = boot
            self._update_device()
        if "settings" in what and self.connected and CONF_NEWEST_TOP in self.entry.options and "msg_newest_top" in self.client.ui:
            self.entry.async_create_background_task(self.hass, self._hand_over_newest_top(), f"mcterm {self.client.host} order")
        if "settings" in what and self.connected and self._backup_access not in (None, self.access):
            self.entry.async_create_background_task(self.hass, self._ask_backup_again(), f"mcterm {self.client.host} backup")
        if {"settings", "channels", "contacts", "connection"} & what and status:
            self._state.changed()
        if self.hass.is_stopping:
            return  # the end of Home Assistant is not a dropout
        async_dispatcher_send(self.hass, self.signal, what)
        self.push({"type": "changed", "what": sorted(what)})
        if self.connected and {"contacts", "connection"} & what:
            self._compare_contacts()
        if self.connected and self._missed:  # after the signal: the entities are available again
            missed, self._missed = self._missed, []
            self._report(missed)

    async def _after_connect(self) -> None:
        """What the board does not send by itself."""
        await self.client.missed()
        self._quiet = False
        await self.client.load_presets()
        await self._ask_backup()
        self.push({"type": "changed", "what": ["settings"]})

    async def _ask_backup(self) -> None:
        """Whether the device offers a backup file to Home Assistant: only its answer tells."""
        self._backup_access = self.access
        try:
            answer = await self.client.command("bakfile", action="status")
        except McTermError as err:  # older firmware, or HA Access does not allow it
            _LOGGER.debug("%s: backup file: %s", self.client.host, err)
            answer = {}
        self.backup_file = answer if answer.get("offer") else {}

    async def _ask_backup_again(self) -> None:
        await self._ask_backup()
        self.push({"type": "changed", "what": ["settings"]})

    @callback
    def _update_device(self) -> None:
        registry = dr.async_get(self.hass)
        device = next(iter(dr.async_entries_for_config_entry(registry, self.entry.entry_id)), None)
        if device is None or not self.client.status:
            return
        version = self.version
        if device.name != self.name or device.sw_version != version:
            registry.async_update_device(device.id, name=self.name, sw_version=version)

    @property
    def version(self) -> str:
        status = self.client.status
        return " ".join(str(status[k]) for k in ("firmwareMod", "fwGit") if status.get(k))

    @property
    def device_info(self) -> dr.DeviceInfo:
        mac = ":".join(self.id[i : i + 2] for i in range(0, 12, 2)) if len(self.id) == 12 else None
        return dr.DeviceInfo(
            identifiers={(DOMAIN, self.id)},
            connections={(dr.CONNECTION_NETWORK_MAC, mac)} if mac else set(),
            manufacturer="MC-Term",
            model=str(self.client.status.get("target") or self.entry.data.get("target") or "") or None,
            name=self.name,
            sw_version=self.version or None,
            configuration_url=f"http://{self.client.host}",
        )

    # --- contacts ------------------------------------------------------------------------------------------------

    def _contact_on_board(self, key: str) -> bool:
        return key in self.client.contacts or key.upper() in self.client.contacts

    @callback
    def _heard(self, nodes: list[dict[str, Any]]) -> None:
        before = len(self.log.rows)
        new = self.log.seen(nodes)
        if len(self.log.rows) != before:
            async_dispatcher_send(self.hass, self.signal, {"known"})
        for row in new if not self._quiet else []:
            self._news("node_heard", row, hops=row["hops"])

    @callback
    def _news(self, kind: str, node: dict[str, Any], **more: Any) -> None:
        """Tell automations what happened besides received messages."""
        data = {"name": str(node.get("name") or ""), "public_key": str(node.get("pubKey") or "").lower(), **more}
        if node_type := int(node.get("type") or 0):
            data["node_type"] = LOG_TYPES[node_type - 1] if node_type <= len(LOG_TYPES) else None
        self.hass.bus.async_fire(EVENT_NEWS, {"entry_id": self.entry.entry_id, "board": self.name, "type": kind, **data})
        async_dispatcher_send(self.hass, f"{self.signal}_news", kind, data)

    @callback
    def _compare_contacts(self) -> None:
        """Contacts that came or went. A whole list that was deleted or restored is not reported one by one."""
        contacts, before = self.client.contacts, self._listed
        self._listed = set(contacts)
        if before is not None:
            added, removed = self._listed - before, before - self._listed
            if len(added) + len(removed) <= NEWS_AT_ONCE:
                for key in added:
                    self._news("contact_added", contacts[key])
                for key in removed:
                    self._news("contact_removed", {"pubKey": key, **self.log.rows.get(key.lower(), {})})
        self._check_online()

    @callback
    def _check_online(self, _now: Any = None) -> None:
        """Repeaters and rooms that went offline or are back: the rule of the device (Mgmt > Contacts > Repeater Online)."""
        if not self.connected:
            return  # nobody listens: not heard says nothing
        hours = ONLINE_HOURS[int(self.client.ui.get("rpt_online_idx", 4))]
        if hours != self._online_hours:  # another limit is not news
            self._online, self._online_hours = {}, hours
        limit, online = dt_util.utcnow().timestamp() - hours * 3600, {}
        for key, contact in self.client.contacts.items():
            if int(contact.get("type") or 0) not in (2, 3):
                continue
            seen = max(int(contact.get("lastmod") or 0), (self.log.rows.get(key.lower()) or {}).get("seen") or 0)
            online[key] = seen >= limit
            if self._online.get(key, online[key]) != online[key]:
                self._news("repeater_online" if online[key] else "repeater_offline", contact, last_heard=seen)
        self._online = online

    async def add_contact(self, key: str) -> None:
        """Put a node of the log into the contacts of the board."""
        row = self.log.rows.get(key.lower())
        if row is None:
            raise ServiceValidationError("This contact is not in the log")
        await self._newer_command("contact", action="add", pub=key.lower(), name=row["name"], type=row["type"])

    # --- messages ------------------------------------------------------------------------------------------------

    def _contact_by_prefix(self, prefix: str) -> dict[str, Any] | None:
        return next((c for p, c in self.client.contacts.items() if p.lower().startswith(prefix.lower())), None)

    def _convert(self, raw: dict[str, Any]) -> dict[str, Any]:
        """Board message -> history entry. The id is built from what the board stored: ring numbers restart with the
        board, and names of contacts and of the board itself can change."""
        direct = raw.get("kind") == "dm"
        text = stored = str(raw.get("text") or "")
        contact = None
        sender = str(raw.get("sender") or "")
        delivery = str(raw.get("delivery") or "")
        if direct:
            key = str(raw.get("peerPub") or "").lower()
            contact = self._contact_by_prefix(key) if key else None
            title = str((contact or {}).get("name") or raw.get("peer") or key)
            out = bool(delivery)
            sender = self.name if out else title
            unread = not out and "read:0" in str(raw.get("route") or "")
            for name in (title, str(raw.get("peer") or "")):
                text = text.removeprefix(f"{name}: ") if name and not out else text
        else:
            key = title = str(raw.get("scope") or "")
            out = bool(sender) and sender == self.name
            unread = not out and delivery == "Unread"
            text = text.removeprefix(f"{sender}: ") if sender else text
        when = int(raw.get("when") or raw.get("sent") or 0)
        sent = str(raw.get("sent") or when)
        ident = _ident(str(raw.get("kind")), key, sent, "out" if direct and out else "", stored)
        # Up to 0.7.3 the id had the names in it: a message saved then keeps its place under the new id.
        if old := self.history.pop(_ident(str(raw.get("kind")), key, sent, "out" if out else sender, text), None):
            self.history[ident] = {**old, "id": ident}
            self.push({"type": "deleted", "ids": [old["id"]]})
        room = direct and int((contact or {}).get("type") or 0) == 3
        if room and not out and (post := re.match(r"([^:]{1,31}): ", text)):  # a room passes on who wrote the post
            sender, text = post[1], text[post.end() :]
        if (old := self.history.get(ident)) and old["out"] and not out:  # sent under an earlier name of the board
            out, unread, sender = True, False, old["sender"]
        return {
            "id": ident,
            "kind": "dm" if direct else "channel",
            "way": "room" if room else "direct" if direct else "channel",
            "mention": not out and f"@[{self.name}]" in text,
            "key": key,
            "title": title,
            "sender": sender,
            "text": text,
            "when": when,
            "out": out,
            "unread": unread,
            "delivery": delivery if direct else "",
            "hops": raw.get("hops"),
            "snr": raw.get("snr"),
            "flood": bool(raw.get("flood")),
            "scope": str(raw.get("packetScope") or ""),
            "ring": raw.get("ring"),
            "path": _hashes(raw.get("path"), raw.get("plen")),
            "repeats": [str(r).strip("[]").upper() for r in raw.get("repeaters") or []],
            "rssi": _rssi(raw),
            "sf": raw.get("sf"),
            "foff": raw.get("foff"),
            "gain": raw.get("gain"),
            "sent": int(raw.get("sent") or 0),
            "route": str(raw.get("route") or ""),
            "badge": str(raw.get("badge") or ""),
        }

    def view(self, message: dict[str, Any]) -> dict[str, Any]:
        """A message as the page shows it."""
        color = None if message["out"] else self.colors.get(message["sender"])
        return {**message, "color": color, "on": message["id"] in self.current}

    @property
    def sfs(self) -> list[int]:
        """The LoRa SFs the board listens on, the normal one first; empty with a single one."""
        node, ui = self.client.node, self.client.ui
        if not int(ui.get("msf_available") or 0):
            return []
        extra = [int(ui.get(f"msf_sf{i}") or 0) for i in (1, 2, 3) if int(ui.get(f"msf_on{i}") or 0) and not ui.get(f"msf_state{i}")]
        if int(ui.get("msf_b2_on") or 0) and not ui.get("msf_b2_state"):
            extra.append(BAND2)
        return [int(node.get("sf") or 0), *extra] if extra else []

    @callback
    def _trim(self) -> None:
        """Keep the newest messages, and a colour for every name that still has one."""
        if (extra := len(self.history) - self.keep) > 0:
            gone = sorted(self.history.values(), key=lambda m: m["when"])[:extra]
            for message in gone:
                del self.history[message["id"]]
            self._cut = max(self._cut, gone[-1]["when"])
            self.push({"type": "deleted", "ids": [m["id"] for m in gone]})
        self._update_colors()

    @callback
    def _update_colors(self) -> None:
        rows = sorted(self.history.values(), key=lambda m: m["when"])
        names = dict.fromkeys(m["sender"] for m in rows if m["sender"] and not m["out"])
        self.colors = {name: color for name, color in self.colors.items() if name in names}
        used = Counter(self.colors.values())

        def gap(color: int) -> int:
            """Degrees on the colour circle to the nearest colour in use (the page draws colour n at n * 105 degrees)."""
            return min((abs((color - c) * 105 % 360 - 180) * -1 + 180 for c in used), default=0)

        for name in names:
            if name not in self.colors:
                # The least used colour, among those the one that differs most; the name only decides a tie.
                start = hashlib.sha1(name.encode()).digest()[0]
                color = min(((start + i) % COLORS for i in range(COLORS)), key=lambda c: (used[c], -gap(c)))
                self.colors[name] = color
                used[color] += 1

    @callback
    def options_changed(self) -> None:
        """The limit, the access or the activity log was changed in Home Assistant."""
        if self.connected:
            self._bridge = ACTIVITY_DROPS not in self.activity
        self._trim()
        self.log.trim()
        self._store.changed()
        self._changed({"settings", "contacts"})

    @callback
    def _messages(self, rows: list[dict[str, Any]], live: bool) -> None:
        fresh, changed = [], []
        for raw in rows:
            message = self._convert(raw)
            if not live:
                self._on_board.add(message["id"])
            self.current.add(message["id"])
            old = self.history.get(message["id"])
            if old == message or (old is None and not live and message["when"] <= self._cut):
                continue
            self.history[message["id"]] = message
            (changed if old else fresh).append(message)
            if old and message["out"]:
                self._own_message(old, message)
        if not fresh and not changed:
            return
        self._sign_of_life(fresh + changed)
        self._trim()
        self._store.changed()
        self.push({"type": "messages", "messages": [self.view(m) for m in fresh + changed if m["id"] in self.history]})
        # The very first load brings the board's old messages: history, not news. Later loads (after a connection loss
        # or a restart) bring what was missed meanwhile, and that is reported.
        if self._first_load:
            return
        if self.connected:
            self._report(fresh)
        else:
            self._missed += fresh

    @callback
    def _own_message(self, old: dict[str, Any], message: dict[str, Any]) -> None:
        """A sent message was delivered, was not, or was passed on by a first repeater."""
        kind = {"Delivered": "message_delivered", "Not delivered": "message_failed"}.get(message["delivery"])
        if message["repeats"] and not old.get("repeats") and message["kind"] == "channel":
            kind = "message_repeated"
        elif message["delivery"] == old["delivery"]:
            kind = None
        if kind:
            self._news(kind, {"name": message["title"]}, text=message["text"])

    @callback
    def _report(self, messages: list[dict[str, Any]]) -> None:
        """Tell automations, the Message entity and the alarm about received messages."""
        for message in sorted(messages, key=lambda m: m["when"]):
            if message["out"]:
                continue
            self.last_message = message
            self.hass.bus.async_fire(EVENT_MESSAGE, {"entry_id": self.entry.entry_id, "board": self.name, **message})
            async_dispatcher_send(self.hass, f"{self.signal}_message", message)
            self.alarm.check(message)

    @callback
    def _sign_of_life(self, messages: list[dict[str, Any]]) -> None:
        """Last heard is more than adverts: who wrote, and which repeaters passed the message on.

        A hop is only the start of a key and a sender only a name. When several nodes fit, none of them counts.
        """
        rows = self.log.rows
        nodes = {k: (r["name"], r["type"]) for k, r in rows.items()}
        nodes |= {k.lower(): (c.get("name"), int(c.get("type") or 0)) for k, c in self.client.contacts.items()}
        heard: dict[str, int] = {}
        for message in messages:
            fits = [[k for k, n in nodes.items() if n[0] == message["sender"]]] if message["sender"] and not message["out"] else []
            for hop in {h.lower() for h in message["path"] + message["repeats"] if h}:
                fits.append([k for k, n in nodes.items() if n[1] in (2, 3) and k.startswith(hop)])
            for keys in fits:
                if len(keys) == 1 and keys[0] in rows:
                    heard[keys[0]] = max(heard.get(keys[0], 0), message["when"])
        self.log.seen({**rows[k], "seen": when, "hops": None} for k, when in heard.items())

    @callback
    def _deleted(self, kind: str, ring: int) -> None:
        # Ring numbers repeat after a restart: only the newest entry with this number is the one on the board.
        hits = [m for m in self.history.values() if m["ring"] == ring and m["kind"] == ("dm" if kind == "dm" else "channel")]
        if hits:
            gone = max(hits, key=lambda m: m["when"])
            del self.history[gone["id"]]
            self._update_colors()
            self._store.changed()
            self.push({"type": "deleted", "ids": [gone["id"]]})

    @callback
    def _read(self, kind: str, key: str) -> None:
        rows = [
            m
            for m in self.history.values()
            if m["unread"]
            and (
                kind == "all"
                or (kind == m["kind"] and (key == m["key"] or (kind == "dm" and key.lower().startswith(m["key"]))))
            )
        ]
        self._set_read(rows)
        if rows:
            async_dispatcher_send(self.hass, self.signal, {"messages"})

    @callback
    def _set_read(self, rows: list[dict[str, Any]]) -> None:
        for message in rows:
            message["unread"] = False
        if rows:
            self._store.changed()
            self.push({"type": "messages", "messages": [self.view(m) for m in rows]})

    @callback
    def push(self, event: dict[str, Any]) -> None:
        for listener in list(self.listeners):
            listener(self, event)

    # --- actions -------------------------------------------------------------------------------------------------

    def _require(self, access: int) -> None:
        if not self.connected:
            raise HomeAssistantError(f"{self.name} is not connected")
        if self.access < access:
            raise HomeAssistantError(f"{self.name}: not allowed by HA Access on the board (Mgmt > UI)")

    async def _command(self, access: int, cmd: str, **fields: Any) -> dict[str, Any]:
        self._require(access)
        try:
            return await self.client.command(cmd, **fields)
        except CommandError as err:
            raise HomeAssistantError(f"{self.name}: {err}") from err
        except McTermError as err:
            raise HomeAssistantError(f"{self.name}: {err}") from err

    async def send(self, kind: str, key: str, text: str, reply: str = "") -> None:
        """Send to a channel (by name) or a contact (by key, key start or name).

        reply: the channel message that is answered. The board takes scope and LoRa SF from it, if it still has it.
        """
        text = text.strip()
        if not text:
            raise ServiceValidationError("The message is empty")
        if len(text.encode()) > MAX_TEXT:
            raise ServiceValidationError(f"The message is too long (at most {MAX_TEXT} bytes)")
        self._require(ACCESS_CHAT)
        if kind == "channel":
            channel = next((c for c in self.client.channels if c["name"] == key), None) or next(
                (c for c in self.client.channels if c["name"].lstrip("#").lower() == key.lstrip("#").lower()), None
            )
            if channel is None:
                raise ServiceValidationError(f"{self.name} has no channel {key}")
            answered = self.history.get(reply) if reply in self.current else None
            ring = {"replyRing": answered["ring"]} if answered and answered["key"] == channel["name"] and answered["ring"] is not None else {}
            await self._command(ACCESS_CHAT, "message", action="send", kind="channel", channel=channel["idx"], text=text, **ring)
            return
        contact = self.client.contacts.get(key)
        if contact is None:
            named = [c for c in self.client.contacts.values() if c.get("name") == key]
            if len(named) > 1:
                raise ServiceValidationError(f"{self.name} has {len(named)} contacts named {key}: use the public key")
            contact = named[0] if named else (self._contact_by_prefix(key) if len(key) >= 8 else None)
        if contact is None:
            raise ServiceValidationError(f"{self.name} has no contact {key}")
        await self._command(ACCESS_CHAT, "message", action="send", kind="dm", pub=contact["pubKey"], text=text)

    async def mark_read(self, kind: str, key: str) -> None:
        """Mark a conversation as read, here and on the board (all: every conversation)."""
        if kind == "all":
            await self._command(ACCESS_CHAT, "message", action="markallread")
        else:
            if kind == "dm" and (contact := self._contact_by_prefix(key)):
                key = contact["pubKey"]
            await self._command(ACCESS_CHAT, "message", action="markread", kind=kind, key=key)
        self._read(kind, key)

    async def set_row(self, path: str, value: str) -> None:
        """Change a setting from a Mgmt page."""
        own = {f"{r['g']}.{r['k']}": r for r in calibration(self.client.tele)[0] if "k" in r}
        row = ROWS.get(path) or own.get(path)
        if row is None:
            raise ServiceValidationError("Unknown setting")
        try:
            wire = check(row, value)
        except ValueError as err:
            raise ServiceValidationError(str(err)) from err
        group, key = path.split(".")
        if path in own:
            await self._calibrate(key, wire)
            return
        if group == "ha":  # belongs to Home Assistant: works without the board
            self.alarm.set(key, wire)
            self._changed({"settings"})
            return
        if key == "msg_newest_top" and key not in self.client.ui:  # older firmware: only this integration sorts
            self._keep_newest_top(wire == "1")
            self._changed({"settings"})
            return
        if self.connected and key not in self.settings_view()[group]:
            raise HomeAssistantError(f"{self.name}: the firmware on the device does not have this setting")
        await self._newer_command("set", g=group, k=key, v=wire)
        target = self.client.node if group == "node" else self.client.ui
        # Shown at once; the device sends its own list a moment later. Values it stores in another form wait for that.
        if key == "brightness":
            target[key] = round(int(wire) * 255 / 100)
        elif key == "buzzer_enabled":
            self.client.node["buzzer_quiet"] = 0 if wire == "1" else 1
        elif ROWS[path]["t"] == "time":
            target[key] = int(wire[:-3]) * 60 + int(wire[-2:]) if wire else 65535
        elif key == "pic_target":
            self.client.ui["pic_target_key"] = wire
        elif key == "radio_preset":
            self.client.node["radio_preset_idx"] = int(wire)
        else:
            target[key] = float(wire) if ROWS[path]["t"] in ("num", "steps") and "." in wire else int(wire) if wire.lstrip("-").isdecimal() and ROWS[path]["t"] not in ("text", "area") else wire
        self._changed({"settings"})

    async def _calibrate(self, key: str, wire: str) -> None:
        """Offset ("sensor_offset:<sensor>:<reading>") or measuring range of a sensor. Shown at once, like set_row."""
        name, _, place = key.partition(":")
        await self._newer_command("set", g="ui", k=name, v=f"{place}:{wire}" if place else wire)
        sensors = self.client.tele["sensors"]
        if place:
            index, quantity = map(int, place.split(":"))
            digits = int(self.client.tele["sensor_q"][quantity].get("d") or 0)
            for reading in sensors[index]["r"]:
                if reading["q"] == quantity:
                    reading["o"] = round(float(wire) * 10**digits)
        else:
            for sensor in sensors:
                if "rng" in sensor:
                    sensor["rng"] = int(wire)
        self._changed({"tele", "settings"})

    def settings_view(self) -> dict[str, Any]:
        """Values of the Mgmt pages."""
        node, ui = shown(self.client.node, self.client.ui)
        ui = {**ui, "msg_newest_top": int(self.newest_top), "backup_file": int(bool(self.backup_file)), "backup_card": int(bool(self.backup_file.get("card")))}
        status = readings(self.client.node, self.client.ui, self.client.status, self.id_bytes)
        if status.get("nowTs") and self.client.now_at:  # the device tells its time now and then: count on from there
            status["nowTs"] = int(status["nowTs"]) + int(time.monotonic() - self.client.now_at)
        return {"node": node, "ui": ui, "ha": self.alarm.settings, "status": status, "presets": self.client.presets, "blocked": self.client.blocked}

    async def action(self, name: str, value: str, extra: str = "") -> dict[str, Any] | list[Any] | None:
        """A button of the page. The answer of the device where the page shows it."""
        by_key = {"pub": value}
        match name:
            case "reboot" | "shutdown":
                await self._newer_command("system", action=name)
            case "lock":
                await self._newer_command("seclock", action="lock")
            case "play":
                await self._newer_command("soundplay", which=value)
            case "advert":
                await self.advert(value == "flood")
            case "read_all":
                await self.mark_read("all", "")
            case "clear_all":
                await self._newer_command("message", action="clear_all")
            case "gps":
                await self._newer_command("gps", action=value)
            case "gps_time":
                await self._newer_command("clock", action="gpssync")
            case "clock":
                await self._newer_command("clock", action="set", text=value)
            case "purge":
                await self._newer_command("contacts", action="purge" if value == "all" else "purge_nofavs")
            case "favorite":
                await self._newer_command("contact", action="fav", **by_key)
            case "clear_path":  # the next message goes out as flood and finds a new way
                await self._newer_command("contact", action="setpath", path="", **by_key)
            case "set_path":  # hop hashes in hex, "direct" or "flood"
                await self._newer_command("contact", action="setpath", path=extra, **by_key)
            case "tperm" | "rcli" | "trace" | "findpath" | "usepath":
                await self._newer_command("contact", action=name, **by_key)
            case "zeroping":
                await self._newer_command("contact", action="zeroping", force="1" if extra else "0", **by_key)
            case "contact_sf":  # without a value: read it
                answer = await self._newer_command("contact", action="sf", **by_key, **({"sf": int(extra)} if extra.isdecimal() else {}))
                return answer.get("msf")
            case "discover":
                await self._newer_command("discovered", action="scan")
            case "regions":
                await self._newer_command("channel", action="region_discover")
            case "lock_preview":  # the lock screen for 8 seconds
                await self._newer_command("set", g="ui", k="ui_lock_preview", v="8")
            case "channels24":  # the frequencies on 2.4 GHz the device offers, with their labels
                return (await self._newer_command("pic", action="channels")).get("channels")
            case "update":
                answer = await self._newer_command("fwupd", action=value, wait={"check": 30, "install": 120}.get(value, 15))
                return {k: v for k, v in answer.items() if k not in ("ev", "id", "ok")}
            case "contact_delete":
                await self._newer_command("contact", action="delete", **by_key)
            case "block":
                await self._newer_command("contact", action="block", **by_key)
            case "unblock":
                key, _, blocked = value.partition(" ")  # entries of a name only have no key
                await self._newer_command("channel", action="unblock", k=key, n=blocked)
        return None

    async def backup(self, action: str, fields: dict[str, Any]) -> dict[str, Any]:
        """One step of the backup file (Mgmt > Backup). The device builds, checks and applies it; here its bytes pass
        through. The fields hold the password and the file: never log them. Errors are the device's own words."""
        self._require(ACCESS_FULL)
        for attempt in range(4):
            try:
                answer = await self.client.command("bakfile", action=action, **fields)
                break
            except McTermError as err:
                # A file piece the device refuses for lack of memory at that moment: nothing was read or written, ask again.
                if attempt == 3 or action not in ("get", "put") or "Not enough memory" not in str(err):
                    raise HomeAssistantError(str(err)) from err
                await asyncio.sleep(0.5)
        return {k: v for k, v in answer.items() if k not in ("ev", "id", "ok")}

    async def trace_route(self, keys: list[str], back: bool, force: bool) -> None:
        """Trace along repeaters in the given order; the result comes as an event."""
        await self._newer_command("trace_route", picks="".join(keys).lower(), back="1" if back else "0", force="1" if force else "0")

    async def edit_contact_folder(self, action: str, folder: int, name: str, up: bool, key: str) -> int | None:
        """Contact folders as in Mgmt > Contacts > Folders. Returns the number of a new folder."""
        fields: dict[str, Any] = {}
        if action in ("add", "rename"):
            fields["name"] = name = name.strip()
            if not name or len(name.encode()) > MAX_FOLDER:
                raise ServiceValidationError(f"The folder name needs 1 to {MAX_FOLDER} characters")
        if action != "add":
            fields["folder"] = folder
        if action == "move":
            fields["dir"] = -1 if up else 1
        if action == "set":
            fields["pub"] = key
        answer = await self._newer_command("contact_folder", action=action, **fields)
        if action == "set" and (contact := self.client.contacts.get(key)):
            contact["fo"] = folder
            self._changed({"contacts"})
        if action == "delete":  # a new folder may get the same number
            for contact in self.client.contacts.values():
                if contact.get("fo") == folder:
                    contact["fo"] = 0
            self._changed({"contacts"})
        return answer.get("folder")

    async def stats(self) -> dict[str, Any]:
        """Counters of the device (Mgmt > Stats): core, radio and packets."""
        section = await self._read_section("debug")
        out = {}
        for part in ("core", "radio", "packet"):
            try:
                out[part] = json.loads(section.get(f"{part}StatsJson") or "{}")
            except ValueError:
                out[part] = {}
        return out

    async def packet_log(self) -> list[Any]:
        """The newest packets of the device (Mgmt > Log)."""
        return (await self._read_section("log")).get("entries") or []

    async def _read_section(self, section: str) -> dict[str, Any]:
        self._require(ACCESS_READ)
        try:
            return await self.client.read(section)
        except McTermError as err:
            raise HomeAssistantError(f"{self.name}: {err}") from err

    async def new_contact(self, key: str, name: str, kind: int) -> None:
        """Put a contact typed in by hand on the board."""
        key, name = key.strip().lower(), name.strip()
        if len(key) != 64 or any(c not in "0123456789abcdef" for c in key):
            raise ServiceValidationError("The public key has 64 hex digits")
        if not name or len(name.encode()) > MAX_NAME:
            raise ServiceValidationError(f"The name needs 1 to {MAX_NAME} characters (letters with accents count double)")
        await self._newer_command("contact", action="add", pub=key, name=name, type=kind)

    async def delete_message(self, ident: str) -> None:
        """Delete a message here, and on the board if it still has it."""
        message = self.history.get(ident)
        if message is None:
            return
        if ident in self.current and message["ring"] is not None:
            try:
                await self._newer_command("message", action="delete", kind=message["kind"], ring=message["ring"])
            except HomeAssistantError as err:
                if "Delete failed" not in str(err):  # that means: the board does not have it any more
                    raise
        self._forget_messages([ident])

    async def delete_thread(self, key: str) -> None:
        """Delete a direct conversation, here and on the board."""
        idents = [i for i, m in self.history.items() if m["kind"] == "dm" and m["key"] == key]
        contact = self._contact_by_prefix(key)
        if self.connected and contact is None:  # the board finds a conversation by its contact: without one, singly
            for ident in idents:
                await self.delete_message(ident)
            return
        if self.connected and contact:
            try:
                await self._newer_command("message", action="delete_thread", pub=contact["pubKey"])
            except HomeAssistantError as err:
                if "Thread not found" not in str(err):
                    raise
        self._forget_messages(idents)

    @callback
    def _forget_messages(self, idents: list[str]) -> None:
        gone = [i for i in idents if self.history.pop(i, None)]
        self._update_colors()
        self._store.changed()
        self.push({"type": "deleted", "ids": gone})

    async def set_value(self, group: str, key: str, value: Any) -> None:
        """Change a setting on the board and show it at once."""
        if isinstance(value, bool):
            value = int(value)
        await self._command(ACCESS_FULL, "set", g=group, k=key, v=str(value))
        if key == "brightness":
            value = round(int(value) * 255 / 100)  # the board reports 0-255
        (self.client.node if group == "node" else self.client.ui)[key] = value
        self._changed({"settings"})

    async def _channel_command(self, action: str, **fields: Any) -> None:
        await self._newer_command("channel", action=action, **fields)

    async def _newer_command(self, cmd: str, **fields: Any) -> dict[str, Any]:
        try:
            return await self._command(ACCESS_FULL, cmd, **fields)
        except HomeAssistantError as err:
            if "Not allowed for Home Assistant" in str(err):
                raise HomeAssistantError(f"{self.name}: this needs a newer MC-Term firmware on the device") from err
            raise

    def _channel(self, name: str) -> dict[str, Any]:
        channel = next((c for c in self.client.channels if c["name"] == name), None)
        if channel is None:
            raise ServiceValidationError(f"{self.name} has no channel {name}")
        return channel

    async def add_channel(self, name: str, key: str, scope: str) -> str:
        """Add a channel: #name (key from the name), Public, or a private one (without a key the board makes one)."""
        name, key = name.strip(), key.strip()
        if not name or len(name.encode()) > MAX_NAME:
            raise ServiceValidationError(f"The name needs 1 to {MAX_NAME} characters (letters with accents count double)")
        if any(c["name"].lower() == name.lower() for c in self.client.channels):
            raise ServiceValidationError(f"{self.name} already has a channel {name}")
        if key and not (key := _channel_key(key) or ""):
            raise ServiceValidationError("The key must be 32 or 64 hex digits, or base64 of 16 or 32 bytes")
        before = {c["name"] for c in self.client.channels}
        if name == "Public" and not key:
            await self._channel_command("public")
        else:
            await self._channel_command("add", name=name, psk=key)
        for _ in range(40):  # the board sends its new list a moment later; it may have tidied up the name
            if added := next((c["name"] for c in self.client.channels if c["name"] not in before), None):
                if scope:
                    await self.set_scope(added, scope)
                return added
            await asyncio.sleep(0.25)
        raise HomeAssistantError(f"{self.name}: {name} was sent, but the device does not list it yet")

    async def delete_channel(self, name: str) -> None:
        """Delete a channel with its messages, on the board and here."""
        await self._channel_command("delete", idx=self._channel(name)["idx"])
        gone = [i for i, m in self.history.items() if m["kind"] == "channel" and m["key"] == name]
        for ident in gone:
            del self.history[ident]
        self._update_colors()
        self._store.changed()
        self.push({"type": "deleted", "ids": gone})

    async def set_scope(self, name: str, scope: str) -> None:
        """Region of a channel: a region, "none" (the default region) or "unscoped". Without a name: the default."""
        if scope not in ("none", "unscoped", *self.client.regions):
            raise ServiceValidationError(f"{self.name} has no region {scope}")
        if name:
            await self._channel_command("scope_set", idx=self._channel(name)["idx"], scope=scope)
        else:
            await self._channel_command("default_scope_set", scope=scope)

    async def set_channel_sf(self, name: str, sf: int) -> None:
        """LoRa SF a channel is sent on: 0 = the normal one, 255 = every SF in use."""
        if sf not in (0, 255, *self.sfs):
            raise ServiceValidationError(f"{self.name} does not use {'2.4 GHz' if sf == BAND2 else f'SF{sf}'}")
        channel = self._channel(name)
        await self._channel_command("sf_set", idx=channel["idx"], sf=sf)
        channel["sf"] = sf
        self._changed({"channels"})

    async def edit_layout(self, action: str, name: str, folder: int, up: bool, title: str) -> None:
        """Folders and order of the channel list, as in the device's Mgmt > Channels > Folders."""
        fields: dict[str, Any] = {}
        if action in ("folder_add", "folder_rename"):
            title = title.strip()
            if not title or len(title.encode()) > MAX_FOLDER:
                raise ServiceValidationError(f"The folder name needs 1 to {MAX_FOLDER} characters")
            fields["name"] = title
        if action in ("folder_set", "order"):
            fields["idx"] = self._channel(name)["idx"]
        if action in ("folder_move", "order"):
            fields["dir"] = -1 if up else 1
        if action not in ("folder_add", "order"):
            fields["folder"] = folder
        await self._channel_command(action, **fields)

    async def add_region(self, region: str) -> None:
        """Add a region to the board's list."""
        region = region.strip()
        if not region or len(region.encode()) > MAX_REGION:
            raise ServiceValidationError(f"The region needs 1 to {MAX_REGION} characters")
        await self._channel_command("region_add", name=region)

    async def add_all_regions(self) -> None:
        """Add every region the last discovery found and the board does not have yet."""
        await self._channel_command("region_add_all")

    async def delete_region(self, region: str) -> None:
        """Remove a region; channels that use it fall back to the default."""
        if region not in self.client.regions:
            raise ServiceValidationError(f"{self.name} has no region {region}")
        await self._channel_command("region_delete", region=self.client.regions.index(region))

    async def advert(self, flood: bool) -> None:
        """Send the board's advert."""
        await self._command(ACCESS_FULL, "advert", flood="1" if flood else "0")
