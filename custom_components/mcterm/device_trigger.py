"""Triggers of a device for the automation editor: messages, mentions, alarm, nodes, repeaters and delivery.

Battery, sensors and the connection have triggers of their own through their entities.
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components.device_automation import DEVICE_TRIGGER_BASE_SCHEMA
from homeassistant.const import CONF_DEVICE_ID, CONF_DOMAIN, CONF_PLATFORM, CONF_TYPE
from homeassistant.core import CALLBACK_TYPE, Event, HassJob, HomeAssistant, callback
from homeassistant.helpers import config_validation as cv, device_registry as dr
from homeassistant.helpers.selector import SelectSelector, SelectSelectorConfig, SelectSelectorMode
from homeassistant.helpers.trigger import TriggerActionType, TriggerInfo
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN, EVENT_ALARM, EVENT_MESSAGE, EVENT_NEWS, MESSAGES, NEWS

CONF_CHANNEL, CONF_ROOM, CONF_SENDER, CONF_TEXT, CONF_NAME = "channel", "room", "sender", "text", "name"
ALARM = "alarm"
# Type: the fields that narrow it down, all optional
FIELDS: dict[str, tuple[str, ...]] = {
    "channel_message": (CONF_CHANNEL, CONF_SENDER, CONF_TEXT),
    "direct_message": (CONF_SENDER, CONF_TEXT),
    "room_message": (CONF_ROOM, CONF_SENDER, CONF_TEXT),
    "mention": (CONF_CHANNEL, CONF_SENDER, CONF_TEXT),
    ALARM: (),
    **{kind: (CONF_NAME,) for kind in NEWS},
}
TRIGGER_SCHEMA = DEVICE_TRIGGER_BASE_SCHEMA.extend(
    {
        vol.Required(CONF_TYPE): vol.In(FIELDS),
        **{vol.Optional(field): cv.string for field in (CONF_CHANNEL, CONF_ROOM, CONF_SENDER, CONF_TEXT, CONF_NAME)},
    }
)


def _entry(hass: HomeAssistant, device_id: str) -> Any:
    """The config entry of a device."""
    device = dr.async_get(hass).async_get(device_id)
    entries = hass.config_entries.async_entries(DOMAIN) if device else []
    return next((e for e in entries if e.entry_id in device.config_entries), None)


async def async_get_triggers(hass: HomeAssistant, device_id: str) -> list[dict[str, Any]]:
    """All triggers of a device."""
    if _entry(hass, device_id) is None:
        return []
    return [{CONF_PLATFORM: "device", CONF_DEVICE_ID: device_id, CONF_DOMAIN: DOMAIN, CONF_TYPE: kind} for kind in FIELDS]


async def async_get_trigger_capabilities(hass: HomeAssistant, config: ConfigType) -> dict[str, vol.Schema]:
    """The fields of a trigger, with the names the device knows to choose from; others can be typed in."""
    client = getattr(getattr(_entry(hass, config[CONF_DEVICE_ID]), "runtime_data", None), "client", None)
    contacts = list(client.contacts.values()) if client else []

    def names(*types: int) -> list[str]:
        return sorted({str(c["name"]) for c in contacts if c.get("name") and int(c.get("type") or 0) in types}, key=str.lower)

    choices = {
        CONF_CHANNEL: [c["name"] for c in client.channels] if client else [],
        CONF_ROOM: names(3),
        CONF_SENDER: names(1),
        CONF_NAME: names(2, 3) if config[CONF_TYPE].startswith("repeater") else names(1, 2, 3, 4),
    }

    def field(key: str) -> Any:
        if key not in choices:
            return cv.string
        return SelectSelector(SelectSelectorConfig(options=choices[key], custom_value=True, mode=SelectSelectorMode.DROPDOWN))

    return {"extra_fields": vol.Schema({vol.Optional(key): field(key) for key in FIELDS[config[CONF_TYPE]]})}


def _same(wanted: str | None, name: Any) -> bool:
    """Names are compared without upper and lower case, a channel also without its #."""
    return not wanted or wanted.strip().lstrip("#").lower() == str(name or "").strip().lstrip("#").lower()


def matches(config: ConfigType, data: dict[str, Any]) -> bool:
    """Whether an event is what the trigger waits for."""
    kind = config[CONF_TYPE]
    if kind == ALARM:
        return True
    if kind in NEWS:
        return data["type"] == kind and _same(config.get(CONF_NAME), data.get("name"))
    if not (data["mention"] if kind == "mention" else MESSAGES[data["way"]] == kind):
        return False
    return (
        (not config.get(CONF_CHANNEL) or (data["way"] == "channel" and _same(config[CONF_CHANNEL], data["title"])))
        and _same(config.get(CONF_ROOM), data["title"])
        and _same(config.get(CONF_SENDER), data["sender"])
        and str(config.get(CONF_TEXT) or "").lower() in data["text"].lower()
    )


async def async_attach_trigger(
    hass: HomeAssistant, config: ConfigType, action: TriggerActionType, trigger_info: TriggerInfo
) -> CALLBACK_TYPE:
    """Run the action when it happens. What arrived is in trigger.sender, trigger.text, trigger.name and so on."""
    kind = config[CONF_TYPE]
    entry = _entry(hass, config[CONF_DEVICE_ID])
    job = HassJob(action)

    @callback
    def run(event: Event) -> None:
        if entry is None or event.data["entry_id"] != entry.entry_id or not matches(config, event.data):
            return
        data = {k: v for k, v in event.data.items() if k not in ("entry_id", "id", "type")}
        if kind in MESSAGES.values() or kind == "mention":
            data["channel"] = data["title"] if data["way"] == "channel" else None
            data["room"] = data["title"] if data["way"] == "room" else None
        what = f"{kind.replace('_', ' ')} on {event.data['board']}"
        trigger = {**trigger_info["trigger_data"], **data, "platform": "device", "type": kind, "description": what}
        hass.async_run_hass_job(job, {"trigger": trigger}, event.context)

    return hass.bus.async_listen(EVENT_ALARM if kind == ALARM else EVENT_NEWS if kind in NEWS else EVENT_MESSAGE, run)
