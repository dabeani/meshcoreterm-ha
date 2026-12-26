"""Event entity: a new message arrived."""

from __future__ import annotations

from typing import Any

from homeassistant.components.event import EventEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    async_add_entities([McTermMessageEvent(entry.runtime_data)])


class McTermMessageEvent(McTermEntity, EventEntity):
    """Fires for every received message; sender, channel and text are attributes."""

    _attr_translation_key = "message"
    _attr_event_types = ["channel", "direct"]

    def __init__(self, hub: McTermHub) -> None:
        super().__init__(hub, "message")

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass, f"{self.hub.signal}_message", self._message))

    @callback
    def _message(self, message: dict[str, Any]) -> None:
        self._trigger_event(
            "direct" if message["kind"] == "dm" else "channel",
            {
                "sender": message["sender"],
                "channel": message["title"] if message["kind"] == "channel" else None,
                "text": message["text"],
                "hops": message["hops"],
                "snr": message["snr"],
            },
        )
        self.async_write_ha_state()
