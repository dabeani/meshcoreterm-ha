"""The MC-Term page in the sidebar and its data."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, Unauthorized
from homeassistant.helpers import device_registry as dr
from homeassistant.loader import async_get_integration

from .const import (
    ACTIVITIES,
    CONF_ACTIVITY,
    CONF_KEEP,
    CONF_LOG,
    CONF_LOG_DAYS,
    CONF_LOG_HOPS,
    CONF_LOG_MAX,
    CONF_LOG_OVERWRITE,
    CONF_LOG_TYPES,
    CONF_SHARE,
    DOMAIN,
    KEEP_MAX,
    KEEP_MIN,
    LOG_DAYS_LIMIT,
    LOG_HOPS_ANY,
    LOG_LIMIT,
    LOG_MIN,
    LOG_TYPES,
    MAX_TEXT,
    PANEL_URL,
    SHARE_ADMIN,
    SHARE_WRITE,
    SHARES,
    STATIC_URL,
)
from .contacts import log_options
from .hub import McTermHub
from .mgmt import PAGES

CONTACT_FIELDS = ("pubKey", "name", "type", "favorite", "hops", "advHops", "path", "advEnc", "advPath", "lastmod", "gps", "telemetry", "rcli", "advSf", "fo")
ACTIONS = (
    "reboot", "shutdown", "lock", "play", "advert", "read_all", "clear_all", "gps", "gps_time", "clock", "purge",
    "favorite", "clear_path", "contact_delete", "block", "unblock", "set_path", "tperm", "rcli", "trace", "findpath",
    "usepath", "zeroping", "contact_sf", "discover", "regions", "lock_preview", "channels24", "update",
)  # fmt: skip

BACKUP_ACTIONS = ("status", "list", "export", "get", "export_done", "put_begin", "put", "check", "apply", "cancel")
LAYOUT = ("folder_add", "folder_rename", "folder_delete", "folder_move", "folder_set", "order")


async def async_setup_panel(hass: HomeAssistant) -> None:
    """Offer the page and the dashboard card."""
    folder = Path(__file__).parent
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(STATIC_URL, str(folder / "www"), cache_headers=False),
            StaticPathConfig(f"{STATIC_URL}_icon.png", str(folder / "brand" / "icon.png"), cache_headers=True),
        ]
    )
    frontend.add_extra_js_url(hass, await _module_url(hass))
    await async_update_panel(hass)
    for command in (ws_boards, ws_pages, ws_messages, ws_subscribe, ws_send, ws_read, ws_set, ws_action, ws_delete, ws_channel, ws_options, ws_known, ws_contact, ws_alarm, ws_folder, ws_trace, ws_read_out, ws_backup):
        websocket_api.async_register_command(hass, command)


async def _module_url(hass: HomeAssistant) -> str:
    return f"{STATIC_URL}/panel.js?v={(await async_get_integration(hass, DOMAIN)).version}"


async def async_update_panel(hass: HomeAssistant) -> None:
    """Show the page in the sidebar: to administrators, or to everybody once a board is shared with all users."""
    admin = not any(e.options.get(CONF_SHARE, SHARE_ADMIN) != SHARE_ADMIN for e in hass.config_entries.async_entries(DOMAIN))
    known = hass.data.setdefault(f"{DOMAIN}_panel", {})
    if known.get("admin") == admin:
        return
    if known:
        frontend.async_remove_panel(hass, PANEL_URL)
    known["admin"] = admin
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name="mcterm-panel",
        sidebar_title="MC-Term",
        sidebar_icon="mdi:radio-handheld",
        module_url=await _module_url(hass),
        require_admin=admin,
    )


def _hubs(hass: HomeAssistant) -> list[McTermHub]:
    return [entry.runtime_data for entry in hass.config_entries.async_loaded_entries(DOMAIN)]


def _allowed(hub: McTermHub, connection: websocket_api.ActiveConnection, write: bool = False) -> bool:
    return connection.user.is_admin or hub.share == SHARE_WRITE or (hub.share != SHARE_ADMIN and not write)


def _hub(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, entry_id: str, write: bool = False
) -> McTermHub:
    """The board, if this user may see it (write: send messages there)."""
    for hub in _hubs(hass):
        if hub.entry.entry_id == entry_id:
            if not _allowed(hub, connection, write):
                raise Unauthorized
            return hub
    raise HomeAssistantError("Unknown MC-Term device")


@callback
def _live(hub: McTermHub, admin: bool) -> dict[str, Any]:
    """What changes all the time."""
    out = {"name": hub.name, "battery": hub.battery, "volts": hub.client.status.get("battMv"), "position": hub.position, "sensors": hub.sensor_view(), "alarm": hub.alarm.active}
    if admin:
        out["status"] = hub.settings_view()["status"]
        out["results"] = hub.client.tools
    return out


def _contacts(hub: McTermHub) -> list[dict[str, Any]]:
    return [{k: c.get(k) for k in CONTACT_FIELDS} for c in hub.client.contacts.values()]


@callback
def _board(hub: McTermHub, connection: websocket_api.ActiveConnection) -> dict[str, Any]:
    client = hub.client
    admin = connection.user.is_admin
    devices = dr.async_entries_for_config_entry(dr.async_get(hub.hass), hub.entry.entry_id)
    return {
        "entry_id": hub.entry.entry_id,
        "host": client.host if admin else None,
        "device_id": next((d.id for d in devices), None),
        "connected": hub.connected,
        "seen_at": hub.seen_at,
        "error": client.last_error,
        "access": hub.access,
        "write": _allowed(hub, connection, write=True),
        "admin": admin,
        "keep": hub.keep,
        "keep_range": [KEEP_MIN, KEEP_MAX],
        "share": hub.share,
        "activity": hub.activity,
        "log": {**log_options(hub.entry.options), "size": len(hub.log.rows), "range": [LOG_MIN, LOG_LIMIT], "any": LOG_HOPS_ANY},
        "version": hub.version,
        "max_text": MAX_TEXT,
        "id_bytes": hub.id_bytes,
        "online_idx": client.ui.get("rpt_online_idx", 4),
        "clock12": bool(client.ui.get("ui_clock_12h")),
        "newest_top": hub.newest_top,
        "date_order": client.ui.get("ui_date_order", 1),
        "quick": [str(client.node.get(k) or "") for k in ("quick_send_text", "quick_reply1_text", "quick_reply2_text")],
        "channels": [
            {
                "idx": c["idx"], "name": c["name"], "private": bool(c.get("isPrivate")), "scope": c.get("scope") or "",
                "active": c.get("effectiveScope") or "", "unscoped": bool(c.get("unscoped")), "sf": int(c.get("sf") or 0),
            }
            for c in client.channels
        ],
        "layout": client.layout,
        "folders": client.folders,
        "folders_page": bool(client.ui.get("ct_folder_view")),
        "tools": "ct_folder_view" in client.ui,  # the firmware takes contact folders, path tools and updates from here
        "sfs": hub.sfs,
        "regions": client.regions,
        "default_scope": client.default_scope,
        "settings": hub.settings_view() if admin else None,
        **_live(hub, admin),
    }  # fmt: skip


@websocket_api.websocket_command({vol.Required("type"): "mcterm/boards"})
@callback
def ws_boards(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """All boards with channels, contacts and settings."""
    boards = [{**_board(hub, connection), "contacts": _contacts(hub)} for hub in _hubs(hass) if _allowed(hub, connection)]
    connection.send_result(msg["id"], boards)


@websocket_api.websocket_command({vol.Required("type"): "mcterm/pages"})
@callback
def ws_pages(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The Mgmt pages (labels and choices, no values)."""
    connection.send_result(msg["id"], PAGES)


@websocket_api.websocket_command({vol.Required("type"): "mcterm/messages", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_messages(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The saved history of a board."""
    hub = _hub(hass, connection, msg["entry_id"])
    rows = sorted(hub.history.values(), key=lambda m: m["when"])
    connection.send_result(msg["id"], [hub.view(m) for m in rows])


@websocket_api.websocket_command({vol.Required("type"): "mcterm/known", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_known(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The contact log of Home Assistant."""
    connection.send_result(msg["id"], list(_hub(hass, connection, msg["entry_id"]).log.rows.values()))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/contact",
        vol.Required("entry_id"): str,
        vol.Required("action"): vol.In(("add", "new", "forget")),
        vol.Required("key"): str,
        vol.Optional("name", default=""): str,
        vol.Optional("kind", default=1): vol.In((1, 2, 3, 4)),
    }
)
@websocket_api.async_response
async def ws_contact(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Put a node of the log on the board, or remove it from the log."""
    hub = _hub(hass, connection, msg["entry_id"])
    if msg["action"] == "add":
        await hub.add_contact(msg["key"])
    elif msg["action"] == "new":
        await hub.new_contact(msg["key"], msg["name"], msg["kind"])
    else:
        hub.log.forget([msg["key"].lower()])
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "mcterm/subscribe", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Changes of a board while the page is open."""
    listeners = _hub(hass, connection, msg["entry_id"]).listeners

    @callback
    def forward(hub: McTermHub, event: dict[str, Any]) -> None:
        if not _allowed(hub, connection):  # sharing was switched off while the page was open
            return
        if event["type"] == "changed":
            what = set(event["what"])
            if what & {"channels", "settings", "connection"}:
                event = {**event, "board": _board(hub, connection)}
            else:
                event = {**event, "board": _live(hub, connection.user.is_admin)}
            if what & {"contacts", "connection"}:
                event["board"]["contacts"] = _contacts(hub)
        connection.send_message(websocket_api.event_message(msg["id"], event))

    listeners.add(forward)
    connection.subscriptions[msg["id"]] = lambda: listeners.discard(forward)
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/send",
        vol.Required("entry_id"): str,
        vol.Required("kind"): vol.In(("channel", "dm")),
        vol.Required("key"): str,
        vol.Required("text"): str,
        vol.Optional("reply", default=""): str,
    }
)
@websocket_api.async_response
async def ws_send(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send a message."""
    await _hub(hass, connection, msg["entry_id"], write=True).send(msg["kind"], msg["key"], msg["text"], msg["reply"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/read",
        vol.Required("entry_id"): str,
        vol.Required("kind"): vol.In(("channel", "dm", "all")),
        vol.Optional("key", default=""): str,
    }
)
@websocket_api.async_response
async def ws_read(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Mark a conversation as read."""
    await _hub(hass, connection, msg["entry_id"], write=True).mark_read(msg["kind"], msg["key"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/set",
        vol.Required("entry_id"): str,
        vol.Required("path"): str,
        vol.Required("value"): str,
    }
)
@websocket_api.async_response
async def ws_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Change a setting."""
    await _hub(hass, connection, msg["entry_id"]).set_row(msg["path"], msg["value"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/action",
        vol.Required("entry_id"): str,
        vol.Required("name"): vol.In(ACTIONS),
        vol.Optional("value", default=""): str,
        vol.Optional("extra", default=""): str,
    }
)
@websocket_api.async_response
async def ws_action(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """A button of a Mgmt page or of a contact."""
    result = await _hub(hass, connection, msg["entry_id"]).action(msg["name"], msg["value"], msg["extra"])
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/folder",
        vol.Required("entry_id"): str,
        vol.Required("action"): vol.In(("add", "rename", "delete", "move", "set")),
        vol.Optional("folder", default=0): vol.All(int, vol.Range(min=0, max=10)),
        vol.Optional("name", default=""): str,
        vol.Optional("up", default=False): bool,
        vol.Optional("key", default=""): str,
    }
)
@websocket_api.async_response
async def ws_folder(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Contact folders; the answer to "add" is the number of the new folder."""
    hub = _hub(hass, connection, msg["entry_id"])
    result = await hub.edit_contact_folder(msg["action"], msg["folder"], msg["name"], msg["up"], msg["key"])
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/trace",
        vol.Required("entry_id"): str,
        vol.Required("keys"): vol.All([vol.Match(r"^[0-9a-fA-F]{64}$")], vol.Length(min=1, max=8)),
        vol.Optional("back", default=True): bool,
        vol.Optional("force", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_trace(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Trace along repeaters picked in order."""
    await _hub(hass, connection, msg["entry_id"]).trace_route(msg["keys"], msg["back"], msg["force"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "mcterm/read_out", vol.Required("entry_id"): str, vol.Required("what"): vol.In(("stats", "log"))}
)
@websocket_api.async_response
async def ws_read_out(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The counters or the packet log, asked from the device now."""
    hub = _hub(hass, connection, msg["entry_id"])
    connection.send_result(msg["id"], await (hub.stats() if msg["what"] == "stats" else hub.packet_log()))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/delete",
        vol.Required("entry_id"): str,
        vol.Exclusive("message", "what"): str,
        vol.Exclusive("thread", "what"): str,
    }
)
@websocket_api.async_response
async def ws_delete(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Delete a message or a direct conversation, here and on the board."""
    hub = _hub(hass, connection, msg["entry_id"])
    if "message" in msg:
        await hub.delete_message(msg["message"])
    elif "thread" in msg:
        await hub.delete_thread(msg["thread"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/options",
        vol.Required("entry_id"): str,
        vol.Optional(CONF_KEEP): vol.All(int, vol.Range(min=KEEP_MIN, max=KEEP_MAX)),
        vol.Optional(CONF_SHARE): vol.In(SHARES),
        vol.Optional(CONF_ACTIVITY): [vol.In(ACTIVITIES)],
        vol.Optional(CONF_LOG): bool,
        vol.Optional(CONF_LOG_TYPES): [vol.In(LOG_TYPES)],
        vol.Optional(CONF_LOG_HOPS): vol.All(int, vol.Range(min=0, max=LOG_HOPS_ANY)),
        vol.Optional(CONF_LOG_MAX): vol.All(int, vol.Range(min=LOG_MIN, max=LOG_LIMIT)),
        vol.Optional(CONF_LOG_OVERWRITE): bool,
        vol.Optional(CONF_LOG_DAYS): vol.All(int, vol.Range(min=0, max=LOG_DAYS_LIMIT)),
    }
)
@websocket_api.async_response
async def ws_options(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Change what Home Assistant itself does with a board."""
    hub = _hub(hass, connection, msg["entry_id"])
    options = {**hub.entry.options, **{k: v for k, v in msg.items() if k not in ("id", "type", "entry_id")}}
    hass.config_entries.async_update_entry(hub.entry, options=options)
    hub.options_changed()
    await async_update_panel(hass)
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "mcterm/alarm", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_alarm(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Stop the running alarm."""
    _hub(hass, connection, msg["entry_id"], write=True).alarm.stop()
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/channel",
        vol.Required("entry_id"): str,
        vol.Required("action"): vol.In(("add", "delete", "scope", "sf", "region_add", "region_add_all", "region_delete", *LAYOUT)),
        vol.Optional("name", default=""): str,
        vol.Optional("key", default=""): str,
        vol.Optional("scope", default=""): str,
        vol.Optional("sf", default=0): vol.All(int, vol.Range(min=0, max=255)),
        vol.Optional("folder", default=0): vol.All(int, vol.Range(min=0, max=10)),
        vol.Optional("up", default=False): bool,
        vol.Optional("title", default=""): str,
    }
)
@websocket_api.async_response
async def ws_channel(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Add, delete and scope channels, and edit the list of regions."""
    hub = _hub(hass, connection, msg["entry_id"])
    result = None
    match msg["action"]:
        case "add":
            result = await hub.add_channel(msg["name"], msg["key"], msg["scope"])
        case "delete":
            await hub.delete_channel(msg["name"])
        case "scope":
            await hub.set_scope(msg["name"], msg["scope"])
        case "sf":
            await hub.set_channel_sf(msg["name"], msg["sf"])
        case "region_add":
            await hub.add_region(msg["name"])
        case "region_add_all":
            await hub.add_all_regions()
        case "region_delete":
            await hub.delete_region(msg["name"])
        case action if action in LAYOUT:
            await hub.edit_layout(action, msg["name"], msg["folder"], msg["up"], msg["title"])
    connection.send_result(msg["id"], result)


# No checks on the values of the password and the file pieces: Home Assistant logs a value that fails one.
@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/backup",
        vol.Required("entry_id"): str,
        vol.Required("action"): vol.In(BACKUP_ACTIONS),
        vol.Optional("cats"): str,
        vol.Optional("pw"): str,
        vol.Optional("dest"): vol.In(("download", "sd")),
        vol.Optional("src"): vol.In(("upload", "sd")),
        vol.Optional("name"): str,
        vol.Optional("size"): int,
        vol.Optional("off"): int,
        vol.Optional("data"): str,
    }
)
@websocket_api.async_response
async def ws_backup(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The backup file of a device: export, upload, check and import."""
    hub = _hub(hass, connection, msg["entry_id"])
    fields = {k: v for k, v in msg.items() if k not in ("id", "type", "entry_id", "action")}
    connection.send_result(msg["id"], await hub.backup(msg["action"], fields))
