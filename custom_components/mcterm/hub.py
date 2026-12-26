"""One board: connection, message history, entity updates."""

from __future__ import annotations

import asyncio
import base64
from collections import Counter
from collections.abc import Callable
import hashlib
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_HOST, CONF_PIN
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util, slugify

from .client import CommandError, McTermClient, McTermError
from .const import (
    ACCESS_CHAT,
    ACCESS_FULL,
    COLORS,
    CONF_KEEP,
    CONF_SHARE,
    DEFAULT_KEEP,
    DOMAIN,
    EVENT_MESSAGE,
    MAX_NAME,
    MAX_REGION,
    MAX_TEXT,
    SHARE_ADMIN,
)

_LOGGER = logging.getLogger(__name__)

type McTermConfigEntry = ConfigEntry[McTermHub]


def _number(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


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
        self.colors: dict[str, int] = {}  # name -> colour, kept as long as one of its messages is
        self._cut = 0  # time of the newest message dropped by the limit: the board may still list older ones
        # Open pages survive a reload of the entry: the next hub finds them here.
        self.listeners: set[Callable[[McTermHub, dict[str, Any]], None]] = hass.data.setdefault(DOMAIN, {}).setdefault(
            entry.entry_id, set()
        )
        self.last_message: dict[str, Any] | None = None
        self.boot_time = None
        self._store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.{entry.entry_id}")
        self._first_load = False
        self._on_board: set[str] = set()  # messages the board listed in the running load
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
        )

    # --- life cycle ----------------------------------------------------------------------------------------------

    async def start(self) -> None:
        """Load the history and connect. A board that is off now is picked up as soon as it answers."""
        stored = await self._store.async_load()
        self._first_load = stored is None
        for message in (stored or {}).get("messages", []):
            self.history[message["id"]] = message
        self.colors = (stored or {}).get("colors", {})
        self._cut = (stored or {}).get("cut", 0)
        self._trim()
        self._task = self.entry.async_create_background_task(self.hass, self.client.run(), f"mcterm {self.client.host}")

    async def stop(self) -> None:
        """Log out and save."""
        await self.client.logout()
        if self._task:
            self._task.cancel()
            await asyncio.gather(self._task, return_exceptions=True)
        await self._store.async_save(self._data())

    async def remove_store(self) -> None:
        """The board was removed from Home Assistant: its history goes too."""
        await self._store.async_remove()

    @callback
    def _data(self) -> dict[str, Any]:
        return {"messages": list(self.history.values()), "colors": self.colors, "cut": self._cut}

    @callback
    def _save(self) -> None:
        self._store.async_delay_save(self._data, 20)

    # --- state ---------------------------------------------------------------------------------------------------

    @property
    def connected(self) -> bool:
        return self.client.connected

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
    def share(self) -> str:
        """Who may use the board's page besides administrators."""
        return str(self.entry.options.get(CONF_SHARE, SHARE_ADMIN))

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
        return {"rows": rows, "info": info}

    @property
    def unread(self) -> int:
        return sum(1 for m in self.history.values() if m["unread"])

    @callback
    def _changed(self, what: set[str]) -> None:
        status = self.client.status
        if "connection" in what:
            if self.connected:
                # Unread is the board's word: what it no longer holds cannot be read there any more.
                for message in self.history.values():
                    message["unread"] = message["unread"] and message["id"] in self._on_board
                self._first_load = False
            self._on_board = set()
        if "status" in what or "connection" in what:
            if (uptime := _number(status.get("nowMs"))) and self.connected:
                boot = dt_util.utcnow().timestamp() - uptime / 1000
                # Only when the board restarted: recomputing it each time would make the value jitter.
                if self.boot_time is None or abs(boot - self.boot_time) > 60:
                    self.boot_time = boot
            self._update_device()
        async_dispatcher_send(self.hass, self.signal, what)
        self._push({"type": "changed", "what": sorted(what)})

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

    # --- messages ------------------------------------------------------------------------------------------------

    def _contact_by_prefix(self, prefix: str) -> dict[str, Any] | None:
        return next((c for p, c in self.client.contacts.items() if p.lower().startswith(prefix.lower())), None)

    def _convert(self, raw: dict[str, Any]) -> dict[str, Any]:
        """Board message -> history entry. The id is built from the content: ring numbers restart with the board."""
        direct = raw.get("kind") == "dm"
        text = str(raw.get("text") or "")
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
        ident = "|".join((str(raw.get("kind")), key, str(raw.get("sent") or when), "out" if out else sender, text))
        return {
            "id": hashlib.sha1(ident.encode()).hexdigest()[:16],
            "kind": "dm" if direct else "channel",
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
            "ring": raw.get("ring"),
        }

    def view(self, message: dict[str, Any]) -> dict[str, Any]:
        """A message as the page shows it."""
        return {**message, "color": None if message["out"] else self.colors.get(message["sender"])}

    @callback
    def _trim(self) -> None:
        """Keep the newest messages, and a colour for every name that still has one."""
        if (extra := len(self.history) - self.keep) > 0:
            gone = sorted(self.history.values(), key=lambda m: m["when"])[:extra]
            for message in gone:
                del self.history[message["id"]]
            self._cut = max(self._cut, gone[-1]["when"])
            self._push({"type": "deleted", "ids": [m["id"] for m in gone]})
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
        """The limit or the access was changed in Home Assistant."""
        self._trim()
        self._save()
        self._changed({"settings"})

    @callback
    def _messages(self, rows: list[dict[str, Any]], live: bool) -> None:
        fresh, changed = [], []
        for raw in rows:
            message = self._convert(raw)
            if not live:
                self._on_board.add(message["id"])
            old = self.history.get(message["id"])
            if old == message or (old is None and not live and message["when"] <= self._cut):
                continue
            self.history[message["id"]] = message
            (changed if old else fresh).append(message)
        if not fresh and not changed:
            return
        self._trim()
        self._save()
        self._push({"type": "messages", "messages": [self.view(m) for m in fresh + changed if m["id"] in self.history]})
        # The very first load brings the board's old messages: history, not news. Later loads (after a connection loss
        # or a restart) bring what was missed meanwhile, and that is reported.
        if self._first_load:
            return
        for message in sorted(fresh, key=lambda m: m["when"]):
            if message["out"]:
                continue
            self.last_message = message
            self.hass.bus.async_fire(EVENT_MESSAGE, {"entry_id": self.entry.entry_id, "board": self.name, **message})
            async_dispatcher_send(self.hass, f"{self.signal}_message", message)

    @callback
    def _deleted(self, kind: str, ring: int) -> None:
        # Ring numbers repeat after a restart: only the newest entry with this number is the one on the board.
        hits = [m for m in self.history.values() if m["ring"] == ring and m["kind"] == ("dm" if kind == "dm" else "channel")]
        if hits:
            gone = max(hits, key=lambda m: m["when"])
            del self.history[gone["id"]]
            self._update_colors()
            self._save()
            self._push({"type": "deleted", "ids": [gone["id"]]})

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
        for message in rows:
            message["unread"] = False
        if rows:
            self._save()
            self._push({"type": "messages", "messages": [self.view(m) for m in rows]})
            async_dispatcher_send(self.hass, self.signal, {"messages"})

    @callback
    def _push(self, event: dict[str, Any]) -> None:
        for listener in list(self.listeners):
            listener(self, event)

    # --- actions -------------------------------------------------------------------------------------------------

    def _require(self, access: int) -> None:
        if not self.connected:
            raise HomeAssistantError(f"{self.name} is not connected")
        if self.access < access:
            raise HomeAssistantError(f"{self.name}: not allowed by HA Access on the board (Mgmt > UI)")

    async def _command(self, access: int, cmd: str, **fields: Any) -> None:
        self._require(access)
        try:
            await self.client.command(cmd, **fields)
        except CommandError as err:
            raise HomeAssistantError(f"{self.name}: {err}") from err
        except McTermError as err:
            raise HomeAssistantError(f"{self.name}: {err}") from err

    async def send(self, kind: str, key: str, text: str) -> None:
        """Send to a channel (by name) or a contact (by key, key start or name)."""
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
            await self._command(ACCESS_CHAT, "message", action="send", kind="channel", channel=channel["idx"], text=text)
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
        try:
            await self._command(ACCESS_FULL, "channel", action=action, **fields)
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
        self._save()
        self._push({"type": "deleted", "ids": gone})

    async def set_scope(self, name: str, scope: str) -> None:
        """Region of a channel: a region, "none" (the default region) or "unscoped". Without a name: the default."""
        if scope not in ("none", "unscoped", *self.client.regions):
            raise ServiceValidationError(f"{self.name} has no region {scope}")
        if name:
            await self._channel_command("scope_set", idx=self._channel(name)["idx"], scope=scope)
        else:
            await self._channel_command("default_scope_set", scope=scope)

    async def add_region(self, region: str) -> None:
        """Add a region to the board's list."""
        region = region.strip()
        if not region or len(region.encode()) > MAX_REGION:
            raise ServiceValidationError(f"The region needs 1 to {MAX_REGION} characters")
        await self._channel_command("region_add", name=region)

    async def delete_region(self, region: str) -> None:
        """Remove a region; channels that use it fall back to the default."""
        if region not in self.client.regions:
            raise ServiceValidationError(f"{self.name} has no region {region}")
        await self._channel_command("region_delete", region=self.client.regions.index(region))

    async def advert(self, flood: bool) -> None:
        """Send the board's advert."""
        await self._command(ACCESS_FULL, "advert", flood="1" if flood else "0")
