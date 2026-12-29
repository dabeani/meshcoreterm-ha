"""The board settings Home Assistant may change: one table for switch, number, select and the page.

The board has the same list and refuses everything else.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import ACCESS_FULL
from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub


@dataclass(frozen=True)
class Setting:
    """One setting. type: switch, number or select."""

    group: str
    key: str
    type: str
    label: str
    needs: str = ""
    low: int = 0
    high: int = 0
    step: int = 1
    unit: str = ""
    options: dict[int, str] = field(default_factory=dict)

    def values(self, hub: McTermHub) -> dict[str, Any]:
        """The settings group on the board this belongs to."""
        return hub.client.node if self.group == "node" else hub.client.ui

    def present(self, hub: McTermHub) -> bool:
        """Whether this board has it."""
        if self.key not in self.values(hub):
            return False
        return not self.needs or bool({**hub.client.node, **hub.client.ui}.get(self.needs))

    def get(self, hub: McTermHub) -> int | None:
        """Current value. Brightness is stored 0-255 and set in percent."""
        try:
            value = int(self.values(hub)[self.key])
        except (KeyError, TypeError, ValueError):
            return None
        return round(value * 100 / 255) if self.key == "brightness" else value


TIMEOUTS = {0: "Disabled", 15: "15 s", 30: "30 s", 60: "1 min", 120: "2 min", 300: "5 min"}
SETTINGS = (
    Setting("ui", "brightness", "number", "Brightness", needs="scr_w", low=1, high=100, unit="%"),
    Setting("ui", "screen_timeout_s", "select", "Display timeout", needs="scr_w", options=TIMEOUTS),
    Setting("ui", "ui_screen_saver", "select", "Screen saver", needs="scr_w",
            options={0: "Disabled", 1: "Clock", 2: "Lock screen"}),
    Setting("ui", "ui_light_mode", "select", "Color scheme", needs="scr_w", options={0: "Dark", 1: "Light"}),
    Setting("ui", "ui_autolock_enabled", "switch", "Autolock", needs="scr_w"),
    Setting("ui", "ui_batt_pct", "switch", "Battery in percent", needs="scr_w"),
    Setting("ui", "ui_quick_help", "switch", "Quick help"),
    Setting("ui", "disp_blink_on_msg", "switch", "Blink display on message", needs="scr_w"),
    Setting("ui", "kb_brightness_pct", "number", "Keyboard light", needs="kb_available", high=100, unit="%"),
    Setting("ui", "kb_blink_on_msg", "switch", "Blink keyboard on message", needs="kb_available"),
    Setting("ui", "ch_alert", "select", "Channel alerts", options={0: "All", 1: "@Me only", 2: "Off"}),
    Setting("ui", "sound_boot", "switch", "Start sound", needs="sound_available"),
    Setting("ui", "sound_dm", "switch", "Direct message sound", needs="sound_available"),
    Setting("ui", "sound_ch", "switch", "Channel sound", needs="sound_available"),
    Setting("ui", "sound_mention", "switch", "Mention sound", needs="sound_available"),
    Setting("ui", "sound_ack", "switch", "Delivery sound", needs="sound_available"),
    Setting("ui", "sound_vol", "select", "Volume", needs="sound_available", options={1: "Low", 2: "Medium", 3: "High"}),
    Setting("ui", "map_names", "switch", "Names on the map", needs="scr_w"),
    Setting("ui", "map_default_follow_me", "switch", "Map follows position", needs="scr_w"),
    Setting("node", "gps_enabled", "switch", "GPS", needs="gps_supported"),
    Setting("node", "gps_interval", "number", "GPS interval", needs="gps_supported", high=86400, unit="s"),
    Setting("node", "advert_loc_policy", "select", "Position in adverts", options={0: "Disabled", 1: "GPS", 2: "Manual"}),
    Setting("node", "auto_advert_zerohop_hours", "number", "Auto advert zero hop", high=255, unit="h"),
    Setting("node", "auto_advert_flood_hours", "number", "Auto advert flood", high=255, unit="h"),
    Setting("node", "msg_auto_retry", "switch", "Repeat undelivered messages"),
    Setting("node", "msg_auto_reset_path", "switch", "Reset path when undelivered"),
    Setting("node", "tracking_enabled", "switch", "Position tracking"),
    Setting("node", "tele_refresh_s", "number", "Sensor refresh", high=3600, unit="s"),
)  # fmt: skip
BY_KEY = {s.key: s for s in SETTINGS}


class McTermSettingEntity(McTermEntity):
    """A setting; can only be changed with HA Access = Full."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, hub: McTermHub, setting: Setting) -> None:
        super().__init__(hub, setting.key)
        self.setting = setting
        self._attr_translation_key = setting.key

    @property
    def available(self) -> bool:
        return super().available and self.hub.access >= ACCESS_FULL and self.setting.present(self.hub)

    async def write(self, value: Any) -> None:
        """Change it on the board."""
        await self.hub.set_value(self.setting.group, self.setting.key, value)


def setup_settings(
    hass: HomeAssistant,
    entry: McTermConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
    kind: str,
    cls: type[McTermSettingEntity],
) -> None:
    """Add the settings of one kind once the board has sent which ones it has."""
    hub = entry.runtime_data
    known: set[str] = set()

    @callback
    def discover(what: set[str] | None = None) -> None:
        new = [s for s in SETTINGS if s.type == kind and s.key not in known and hub.available and s.present(hub)]
        if new:
            known.update(s.key for s in new)
            async_add_entities(cls(hub, s) for s in new)

    entry.async_on_unload(async_dispatcher_connect(hass, hub.signal, discover))
    discover()
