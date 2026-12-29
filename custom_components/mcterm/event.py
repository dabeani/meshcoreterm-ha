"""Event entities: a new message arrived, something else happened in the mesh."""

from __future__ import annotations

from typing import Any

from homeassistant.components.event import EventEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import ACTIVITY_NEWS, NEWS
from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    async_add_entities([McTermMessageEvent(entry.runtime_data), McTermNewsEvent(entry.runtime_data)])


class McTermMessageEvent(McTermEntity, EventEntity):
    """Fires for the received messages chosen under Activity log; sender, channel and text are attributes."""

    _attr_translation_key = "message"
    _attr_event_types = ["channel", "direct", "room"]

    def __init__(self, hub: McTermHub) -> None:
        super().__init__(hub, "message")

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass, f"{self.hub.signal}_message", self._message))

    @callback
    def _message(self, message: dict[str, Any]) -> None:
        if message["way"] not in self.hub.activity:
            return
        self._trigger_event(
            message["way"],
            {
                "sender": message["sender"],
                "channel": message["title"] if message["way"] == "channel" else None,
                "room": message["title"] if message["way"] == "room" else None,
                "mention": message["mention"],
                "text": message["text"],
                "hops": message["hops"],
                "snr": message["snr"],
            },
        )
        self.async_write_ha_state()


class McTermNewsEvent(McTermEntity, EventEntity):
    """Fires for nodes, repeaters and the delivery of own messages; the name of the node is an attribute."""

    _attr_translation_key = "news"
    _attr_event_types = list(NEWS)

    def __init__(self, hub: McTermHub) -> None:
        super().__init__(hub, "news")

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass, f"{self.hub.signal}_news", self._news))

    @callback
    def _news(self, kind: str, data: dict[str, Any]) -> None:
        if ACTIVITY_NEWS not in self.hub.activity:
            return
        self._trigger_event(kind, data)
        self.async_write_ha_state()
