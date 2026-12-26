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
    CONF_KEEP,
    CONF_SHARE,
    DOMAIN,
    KEEP_MAX,
    KEEP_MIN,
    MAX_TEXT,
    PANEL_URL,
    SHARE_ADMIN,
    SHARE_WRITE,
    SHARES,
    STATIC_URL,
)
from .hub import McTermHub
from .settings import BY_KEY, SETTINGS
from .webui import async_setup_webui

CONTACT_FIELDS = ("pubKey", "name", "type", "typeText", "favorite", "hops", "advHops", "lastmod", "gps")


async def async_setup_panel(hass: HomeAssistant) -> None:
    """Offer the page and the dashboard card."""
    await hass.http.async_register_static_paths(
        [StaticPathConfig(STATIC_URL, str(Path(__file__).parent / "www"), cache_headers=False)]
    )
    frontend.add_extra_js_url(hass, await _module_url(hass))
    async_setup_webui(hass)
    await async_update_panel(hass)
    for command in (ws_boards, ws_messages, ws_subscribe, ws_send, ws_read, ws_set, ws_advert, ws_channel, ws_options):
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
def _board(hub: McTermHub, connection: websocket_api.ActiveConnection) -> dict[str, Any]:
    client = hub.client
    admin = connection.user.is_admin
    devices = dr.async_entries_for_config_entry(dr.async_get(hub.hass), hub.entry.entry_id)
    return {
        "entry_id": hub.entry.entry_id,
        "name": hub.name,
        "host": client.host if admin else None,
        "device_id": next((d.id for d in devices), None),
        "connected": hub.connected,
        "error": client.last_error,
        "access": hub.access,
        "write": _allowed(hub, connection, write=True),
        "admin": admin,
        "keep": hub.keep,
        "keep_range": [KEEP_MIN, KEEP_MAX],
        "share": hub.share,
        "battery": hub.battery,
        "version": hub.version,
        "position": hub.position,
        "max_text": MAX_TEXT,
        "channels": [
            {"name": c["name"], "private": bool(c.get("isPrivate")), "scope": c.get("scope") or "", "active": c.get("effectiveScope") or "", "unscoped": bool(c.get("unscoped"))}
            for c in client.channels
        ],
        "sensors": hub.sensor_view(),
        "regions": client.regions,
        "default_scope": client.default_scope,
        "contacts": [{k: c.get(k) for k in CONTACT_FIELDS} for c in client.contacts.values()],
        "settings": [
            {
                "key": s.key, "type": s.type, "label": s.label, "value": s.get(hub), "unit": s.unit,
                "low": s.low, "high": s.high, "step": s.step, "options": [[k, v] for k, v in s.options.items()],
            }
            for s in SETTINGS if admin and s.present(hub)
        ],
    }  # fmt: skip


@websocket_api.websocket_command({vol.Required("type"): "mcterm/boards"})
@callback
def ws_boards(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """All boards with channels, contacts and settings."""
    connection.send_result(msg["id"], [_board(hub, connection) for hub in _hubs(hass) if _allowed(hub, connection)])


@websocket_api.websocket_command({vol.Required("type"): "mcterm/messages", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_messages(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The saved history of a board."""
    hub = _hub(hass, connection, msg["entry_id"])
    rows = sorted(hub.history.values(), key=lambda m: m["when"])
    connection.send_result(msg["id"], [hub.view(m) for m in rows])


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
            event = {**event, "board": _board(hub, connection)} if {"channels", "contacts", "settings", "connection"} & set(event["what"]) else {
                "type": "status", "battery": hub.battery, "position": hub.position, "name": hub.name,
                "sensors": hub.sensor_view(),
            }  # fmt: skip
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
    }
)
@websocket_api.async_response
async def ws_send(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send a message."""
    await _hub(hass, connection, msg["entry_id"], write=True).send(msg["kind"], msg["key"], msg["text"])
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
        vol.Required("key"): vol.In(BY_KEY),
        vol.Required("value"): int,
    }
)
@websocket_api.async_response
async def ws_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Change a setting."""
    setting = BY_KEY[msg["key"]]
    await _hub(hass, connection, msg["entry_id"]).set_value(setting.group, setting.key, msg["value"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "mcterm/advert", vol.Required("entry_id"): str, vol.Required("flood"): bool}
)
@websocket_api.async_response
async def ws_advert(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the board's advert."""
    await _hub(hass, connection, msg["entry_id"]).advert(msg["flood"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/options",
        vol.Required("entry_id"): str,
        vol.Optional(CONF_KEEP): vol.All(int, vol.Range(min=KEEP_MIN, max=KEEP_MAX)),
        vol.Optional(CONF_SHARE): vol.In(SHARES),
    }
)
@websocket_api.async_response
async def ws_options(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Change what Home Assistant itself does with a board."""
    hub = _hub(hass, connection, msg["entry_id"])
    options = {**hub.entry.options, **{k: msg[k] for k in (CONF_KEEP, CONF_SHARE) if k in msg}}
    hass.config_entries.async_update_entry(hub.entry, options=options)
    hub.options_changed()
    await async_update_panel(hass)
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): "mcterm/channel",
        vol.Required("entry_id"): str,
        vol.Required("action"): vol.In(("add", "delete", "scope", "region_add", "region_delete")),
        vol.Optional("name", default=""): str,
        vol.Optional("key", default=""): str,
        vol.Optional("scope", default=""): str,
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
        case "region_add":
            await hub.add_region(msg["name"])
        case "region_delete":
            await hub.delete_region(msg["name"])
    connection.send_result(msg["id"], result)
