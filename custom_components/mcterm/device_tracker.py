"""The board's own position on the Home Assistant map."""

from __future__ import annotations

from homeassistant.components.device_tracker import SourceType, TrackerEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    async_add_entities([McTermTracker(entry.runtime_data)])


class McTermTracker(McTermEntity, TrackerEntity):
    """GPS or manual position; unavailable while the board has none."""

    _attr_translation_key = "position"
    _attr_source_type = SourceType.GPS

    def __init__(self, hub: McTermHub) -> None:
        super().__init__(hub, "position")

    @property
    def available(self) -> bool:
        return super().available and self.hub.position is not None

    @property
    def latitude(self) -> float | None:
        return self.hub.position[0] if self.hub.position else None

    @property
    def longitude(self) -> float | None:
        return self.hub.position[1] if self.hub.position else None
