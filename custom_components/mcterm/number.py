"""Number settings."""

from __future__ import annotations

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .hub import McTermConfigEntry, McTermHub
from .settings import McTermSettingEntity, Setting, setup_settings


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    setup_settings(hass, entry, async_add_entities, "number", McTermNumber)


class McTermNumber(McTermSettingEntity, NumberEntity):
    """A number setting."""

    def __init__(self, hub: McTermHub, setting: Setting) -> None:
        super().__init__(hub, setting)
        self._attr_native_min_value = setting.low
        self._attr_native_max_value = setting.high
        self._attr_native_step = setting.step
        self._attr_native_unit_of_measurement = setting.unit or None
        self._attr_mode = NumberMode.SLIDER if setting.unit == "%" else NumberMode.BOX

    @property
    def native_value(self) -> int | None:
        return self.setting.get(self.hub)

    async def async_set_native_value(self, value: float) -> None:
        await self.write(int(value))
