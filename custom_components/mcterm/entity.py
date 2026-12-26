"""Shared base of all MC-Term entities."""

from __future__ import annotations

from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity

from .hub import McTermHub


class McTermEntity(Entity):
    """Pushed by the hub; unavailable while the board is not connected."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, hub: McTermHub, key: str) -> None:
        self.hub = hub
        self._attr_unique_id = f"{hub.id}_{key}"
        self._attr_device_info = hub.device_info

    @property
    def available(self) -> bool:
        return self.hub.connected

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(async_dispatcher_connect(self.hass, self.hub.signal, self._pushed))

    @callback
    def _pushed(self, what: set[str]) -> None:
        self.async_write_ha_state()
