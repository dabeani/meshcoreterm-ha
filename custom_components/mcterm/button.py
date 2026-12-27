"""Buttons: adverts, mark all read, stop the alarm."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from homeassistant.components.button import ButtonEntity, ButtonEntityDescription
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import ACCESS_CHAT, ACCESS_FULL
from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub


@dataclass(frozen=True, kw_only=True)
class McTermButton(ButtonEntityDescription):
    """What a button does and which HA Access it needs."""

    press: Callable[[McTermHub], Awaitable[None]]
    access: int | None = ACCESS_FULL  # None: works without the board


async def _stop_alarm(hub: McTermHub) -> None:
    hub.alarm.stop()


BUTTONS = (
    McTermButton(key="advert", translation_key="advert", press=lambda h: h.advert(False)),
    McTermButton(key="advert_flood", translation_key="advert_flood", press=lambda h: h.advert(True)),
    McTermButton(key="read_all", translation_key="read_all", access=ACCESS_CHAT, press=lambda h: h.mark_read("all", "")),
    McTermButton(key="alarm_stop", translation_key="alarm_stop", access=None, press=_stop_alarm),
)


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Set up."""
    async_add_entities(McTermButtonEntity(entry.runtime_data, d) for d in BUTTONS)


class McTermButtonEntity(McTermEntity, ButtonEntity):
    """A button."""

    entity_description: McTermButton

    def __init__(self, hub: McTermHub, description: McTermButton) -> None:
        super().__init__(hub, description.key)
        self.entity_description = description

    @property
    def available(self) -> bool:
        access = self.entity_description.access
        return access is None or (super().available and self.hub.access >= access)

    async def async_press(self) -> None:
        await self.entity_description.press(self.hub)
