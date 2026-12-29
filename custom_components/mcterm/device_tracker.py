"""The board's own position on the Home Assistant map."""

from __future__ import annotations

from homeassistant.components.device_tracker import SourceType, TrackerEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import ACTIVITY_GPS
from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    async_add_entities([McTermTracker(entry.runtime_data)])


class McTermTracker(McTermEntity, TrackerEntity):
    """GPS or manual position. Without a GPS fix it stays where the board was last."""

    _attr_translation_key = "position"
    _attr_source_type = SourceType.GPS

    def __init__(self, hub: McTermHub) -> None:
        super().__init__(hub, "position")
        self._last = hub.position

    @property
    def available(self) -> bool:
        return super().available and self._position is not None

    @property
    def _position(self) -> tuple[float, float] | None:
        if self.hub.position or ACTIVITY_GPS in self.hub.activity:
            self._last = self.hub.position
        return self._last

    @property
    def latitude(self) -> float | None:
        return position[0] if (position := self._position) else None

    @property
    def longitude(self) -> float | None:
        return position[1] if (position := self._position) else None
