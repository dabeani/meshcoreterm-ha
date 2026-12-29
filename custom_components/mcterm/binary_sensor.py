"""Connection state and alarm."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorDeviceClass, BinarySensorEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    async_add_entities([McTermConnected(entry.runtime_data), McTermAlarm(entry.runtime_data)])


class McTermConnected(McTermEntity, BinarySensorEntity):
    """Whether Home Assistant is connected to the board: the one entity that is always available."""

    _attr_device_class = BinarySensorDeviceClass.CONNECTIVITY
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    def __init__(self, hub: McTermHub) -> None:
        super().__init__(hub, "connected")

    @property
    def available(self) -> bool:
        return True

    @property
    def is_on(self) -> bool:
        return self.hub.connected or self.hub.starting

    @property
    def extra_state_attributes(self) -> dict[str, str] | None:
        return None if self.hub.connected or not self.hub.client.last_error else {"reason": self.hub.client.last_error}


class McTermAlarm(McTermEntity, BinarySensorEntity):
    """On while an alarm runs. Belongs to Home Assistant, so it stays when the board goes off."""

    _attr_translation_key = "alarm"

    def __init__(self, hub: McTermHub) -> None:
        super().__init__(hub, "alarm")

    @property
    def available(self) -> bool:
        return True

    @property
    def is_on(self) -> bool:
        return self.hub.alarm.active is not None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        return self.hub.alarm.active
