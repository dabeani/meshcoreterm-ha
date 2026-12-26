"""The MC-Term page in the sidebar and its data."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.loader import async_get_integration

from .const import DOMAIN, MAX_TEXT, PANEL_URL, STATIC_URL
from .hub import McTermHub
from .settings import BY_KEY, SETTINGS

CONTACT_FIELDS = ("pubKey", "name", "type", "typeText", "favorite", "hops", "advHops", "lastmod", "gps")


async def async_setup_panel(hass: HomeAssistant) -> None:
    """Register the page. Only for administrators: it shows direct messages and changes settings."""
    await hass.http.async_register_static_paths(
        [StaticPathConfig(STATIC_URL, str(Path(__file__).parent / "www"), cache_headers=False)]
    )
    version = (await async_get_integration(hass, DOMAIN)).version
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name="mcterm-panel",
        sidebar_title="MC-Term",
        sidebar_icon="mdi:radio-handheld",
        module_url=f"{STATIC_URL}/panel.js?v={version}",
        require_admin=True,
    )
    for command in (ws_boards, ws_messages, ws_subscribe, ws_send, ws_read, ws_set, ws_advert):
        websocket_api.async_register_command(hass, command)


def _hubs(hass: HomeAssistant) -> list[McTermHub]:
    return [entry.runtime_data for entry in hass.config_entries.async_loaded_entries(DOMAIN)]


def _hub(hass: HomeAssistant, entry_id: str) -> McTermHub:
    for hub in _hubs(hass):
        if hub.entry.entry_id == entry_id:
            return hub
    raise HomeAssistantError("Unknown MC-Term device")


@callback
def _board(hub: McTermHub) -> dict[str, Any]:
    client = hub.client
    return {
        "entry_id": hub.entry.entry_id,
        "name": hub.name,
        "host": client.host,
        "connected": hub.connected,
        "error": client.last_error,
        "access": hub.access,
        "battery": hub.battery,
        "version": hub.version,
        "position": hub.position,
        "max_text": MAX_TEXT,
        "channels": [
            {"name": c["name"], "private": bool(c.get("isPrivate")), "scope": c.get("effectiveScope") or ""}
            for c in client.channels
        ],
        "contacts": [{k: c.get(k) for k in CONTACT_FIELDS} for c in client.contacts.values()],
        "settings": [
            {
                "key": s.key, "type": s.type, "label": s.label, "value": s.get(hub), "unit": s.unit,
                "low": s.low, "high": s.high, "step": s.step, "options": [[k, v] for k, v in s.options.items()],
            }
            for s in SETTINGS if s.present(hub)
        ],
    }  # fmt: skip


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "mcterm/boards"})
@callback
def ws_boards(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """All boards with channels, contacts and settings."""
    connection.send_result(msg["id"], [_board(hub) for hub in _hubs(hass)])


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "mcterm/messages", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_messages(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The saved history of a board."""
    rows = _hub(hass, msg["entry_id"]).history.values()
    connection.send_result(msg["id"], sorted(rows, key=lambda m: m["when"]))


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "mcterm/subscribe", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Changes of a board while the page is open."""
    hub = _hub(hass, msg["entry_id"])

    @callback
    def forward(event: dict[str, Any]) -> None:
        if event["type"] == "changed":
            event = {**event, "board": _board(hub)} if {"channels", "contacts", "settings", "connection"} & set(event["what"]) else {
                "type": "status", "battery": hub.battery, "position": hub.position, "name": hub.name
            }  # fmt: skip
        connection.send_message(websocket_api.event_message(msg["id"], event))

    hub.listeners.add(forward)
    connection.subscriptions[msg["id"]] = lambda: hub.listeners.discard(forward)
    connection.send_result(msg["id"])


@websocket_api.require_admin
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
    await _hub(hass, msg["entry_id"]).send(msg["kind"], msg["key"], msg["text"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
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
    await _hub(hass, msg["entry_id"]).mark_read(msg["kind"], msg["key"])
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
    await _hub(hass, msg["entry_id"]).set_value(setting.group, setting.key, msg["value"])
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): "mcterm/advert", vol.Required("entry_id"): str, vol.Required("flood"): bool}
)
@websocket_api.async_response
async def ws_advert(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the board's advert."""
    await _hub(hass, msg["entry_id"]).advert(msg["flood"])
    connection.send_result(msg["id"])
