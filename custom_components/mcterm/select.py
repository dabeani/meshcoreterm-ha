"""Choice settings."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .hub import McTermConfigEntry
from .settings import McTermSettingEntity, setup_settings


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    setup_settings(hass, entry, async_add_entities, "select", McTermSelect)


class McTermSelect(McTermSettingEntity, SelectEntity):
    """A choice; a value outside the list (set on the board) is shown as it is."""

    @property
    def options(self) -> list[str]:
        current = self.current_option
        return [*self.setting.options.values(), *([current] if current and current not in self.setting.options.values() else [])]

    @property
    def current_option(self) -> str | None:
        value = self.setting.get(self.hub)
        return None if value is None else self.setting.options.get(value, f"{value}{self.setting.unit}")

    async def async_select_option(self, option: str) -> None:
        for value, label in self.setting.options.items():
            if label == option:
                await self.write(value)
