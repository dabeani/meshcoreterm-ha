"""On/off settings."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .hub import McTermConfigEntry
from .settings import McTermSettingEntity, setup_settings


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    setup_settings(hass, entry, async_add_entities, "switch", McTermSwitch)


class McTermSwitch(McTermSettingEntity, SwitchEntity):
    """An on/off setting."""

    @property
    def is_on(self) -> bool | None:
        value = self.setting.get(self.hub)
        return None if value is None else bool(value)

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.write(1)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.write(0)
