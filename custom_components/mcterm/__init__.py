"""MC-Term: MeshCore devices with the MC-Term firmware in Home Assistant."""

from __future__ import annotations

import voluptuous as vol

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv, device_registry as dr
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN
from .hub import McTermConfigEntry, McTermHub
from .panel import async_setup_panel, async_update_panel

PLATFORMS = [
    Platform.BINARY_SENSOR,
    Platform.BUTTON,
    Platform.DEVICE_TRACKER,
    Platform.EVENT,
    Platform.NOTIFY,
    Platform.NUMBER,
    Platform.SELECT,
    Platform.SENSOR,
    Platform.SWITCH,
]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
SEND_SCHEMA = vol.All(
    vol.Schema(
        {
            vol.Required("device_id"): cv.string,
            vol.Exclusive("channel", "target"): cv.string,
            vol.Exclusive("contact", "target"): cv.string,
            vol.Required("message"): cv.string,
        }
    ),
    cv.has_at_least_one_key("channel", "contact"),
)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Page in the sidebar and the action to send messages."""
    await async_setup_panel(hass)

    async def send_message(call: ServiceCall) -> None:
        device = dr.async_get(hass).async_get(call.data["device_id"])
        for entry in hass.config_entries.async_loaded_entries(DOMAIN):
            if device and entry.entry_id in device.config_entries:
                kind = "channel" if "channel" in call.data else "dm"
                await entry.runtime_data.send(kind, call.data.get("channel") or call.data["contact"], call.data["message"])
                return
        raise ServiceValidationError("This is not a connected MC-Term device")

    hass.services.async_register(DOMAIN, "send_message", send_message, schema=SEND_SCHEMA)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: McTermConfigEntry) -> bool:
    """Set up one board."""
    entry.runtime_data = hub = McTermHub(hass, entry)
    await hub.start()
    await async_update_panel(hass)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: McTermConfigEntry) -> bool:
    """Disconnect one board."""
    if ok := await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        await entry.runtime_data.stop()
    return ok


async def async_remove_entry(hass: HomeAssistant, entry: McTermConfigEntry) -> None:
    """Delete the saved messages of a removed board."""
    await McTermHub(hass, entry).remove_store()
    await async_update_panel(hass)
