"""One notify entity per channel."""

from __future__ import annotations

from homeassistant.components.notify import NotifyEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import slugify

from .const import ACCESS_CHAT, DOMAIN
from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Add an entity for every channel, also for channels added later."""
    hub = entry.runtime_data
    known: set[str] = set()
    registry = er.async_get(hass)

    @callback
    def discover(what: set[str] | None = None) -> None:
        if not hub.connected:
            return
        now = {c["name"] for c in hub.client.channels}
        for name in known - now:  # deleted on the board: its entity goes too
            known.discard(name)
            if entity_id := registry.async_get_entity_id("notify", DOMAIN, McTermChannelNotify(hub, name).unique_id or ""):
                registry.async_remove(entity_id)
        names = [c["name"] for c in hub.client.channels if c["name"] not in known]
        if names:
            known.update(names)
            async_add_entities(McTermChannelNotify(hub, name) for name in names)

    entry.async_on_unload(async_dispatcher_connect(hass, hub.signal, discover))
    discover()


class McTermChannelNotify(McTermEntity, NotifyEntity):
    """Sends to a channel."""

    _attr_translation_key = "channel"

    def __init__(self, hub: McTermHub, channel: str) -> None:
        super().__init__(hub, f"channel_{slugify(channel)}_{channel.encode().hex()[:8]}")
        self._channel = channel
        self._attr_translation_placeholders = {"channel": channel}

    @property
    def available(self) -> bool:
        return (
            super().available
            and self.hub.access >= ACCESS_CHAT
            and any(c["name"] == self._channel for c in self.hub.client.channels)
        )

    async def async_send_message(self, message: str, title: str | None = None) -> None:
        await self.hub.send("channel", self._channel, f"{title}: {message}" if title else message)
