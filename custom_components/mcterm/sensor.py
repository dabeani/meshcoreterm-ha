"""Sensors: what the board reports."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.const import PERCENTAGE, EntityCategory, UnitOfElectricPotential
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import slugify

from .entity import McTermEntity
from .hub import McTermConfigEntry, McTermHub

DIAGNOSTIC = EntityCategory.DIAGNOSTIC


@dataclass(frozen=True, kw_only=True)
class McTermSensor(SensorEntityDescription):
    """How to read a value, and whether this board has it."""

    value: Callable[[McTermHub], Any]
    present: Callable[[McTermHub], bool] = lambda hub: True


def _duty(hub: McTermHub) -> float | None:
    try:
        return float(str(hub.client.status.get("dutyLabel", "")).rstrip("%"))
    except ValueError:
        return None


def _has_battery(hub: McTermHub) -> bool:
    return hub.battery is not None


def _has_gps(hub: McTermHub) -> bool:
    return bool(hub.client.node.get("gps_available"))


SENSORS = (
    McTermSensor(key="battery", device_class=SensorDeviceClass.BATTERY, native_unit_of_measurement=PERCENTAGE,
                 state_class=SensorStateClass.MEASUREMENT, value=lambda h: h.battery, present=_has_battery),
    McTermSensor(key="battery_voltage", translation_key="battery_voltage", device_class=SensorDeviceClass.VOLTAGE,
                 native_unit_of_measurement=UnitOfElectricPotential.MILLIVOLT,
                 suggested_unit_of_measurement=UnitOfElectricPotential.VOLT, suggested_display_precision=2,
                 state_class=SensorStateClass.MEASUREMENT, entity_category=DIAGNOSTIC,
                 value=lambda h: h.client.status.get("battMv") or None, present=_has_battery),
    McTermSensor(key="unread", translation_key="unread", state_class=SensorStateClass.MEASUREMENT,
                 value=lambda h: h.unread),
    McTermSensor(key="contacts", translation_key="contacts", state_class=SensorStateClass.MEASUREMENT,
                 value=lambda h: h.client.status.get("contactCount")),
    McTermSensor(key="channels", translation_key="channels", entity_category=DIAGNOSTIC,
                 value=lambda h: h.client.status.get("channelCount")),
    McTermSensor(key="duty", translation_key="duty", native_unit_of_measurement=PERCENTAGE,
                 state_class=SensorStateClass.MEASUREMENT, suggested_display_precision=2, value=_duty),
    McTermSensor(key="satellites", translation_key="satellites", state_class=SensorStateClass.MEASUREMENT,
                 value=lambda h: max(0, int(h.client.status.get("gpsSats") or 0)), present=_has_gps),
    McTermSensor(key="gps_status", translation_key="gps_status", entity_category=DIAGNOSTIC,
                 value=lambda h: h.client.status.get("gpsStatus"), present=_has_gps),
    McTermSensor(key="radio", translation_key="radio", entity_category=DIAGNOSTIC,
                 value=lambda h: "{freq} MHz, BW {bw}, SF{sf}, CR{cr}".format_map(h.client.node)
                 if {"freq", "bw", "sf", "cr"} <= h.client.node.keys() else None),
    McTermSensor(key="ip", translation_key="ip", entity_category=DIAGNOSTIC,
                 value=lambda h: h.client.status.get("ip")),
    McTermSensor(key="started", translation_key="started", device_class=SensorDeviceClass.TIMESTAMP,
                 entity_category=DIAGNOSTIC,
                 value=lambda h: datetime.fromtimestamp(h.boot_time, UTC) if h.boot_time else None),
)  # fmt: skip

UNITS = {
    "C": (SensorDeviceClass.TEMPERATURE, "°C"),
    "%": (SensorDeviceClass.HUMIDITY, "%"),
    "V": (SensorDeviceClass.VOLTAGE, "V"),
    "mA": (SensorDeviceClass.CURRENT, "mA"),
    "A": (SensorDeviceClass.CURRENT, "A"),
    "hPa": (SensorDeviceClass.ATMOSPHERIC_PRESSURE, "hPa"),
    "ppm": (SensorDeviceClass.CO2, "ppm"),
    "lx": (SensorDeviceClass.ILLUMINANCE, "lx"),
}


def _live(hub: McTermHub) -> list[dict[str, Any]]:
    """Live values of the board's sensors; the battery has its own entities."""
    rows = (hub.client.tele.get("live") or {}).get("s") or []
    return [row for row in rows if row.get("l") and row["l"] != "Battery"]


async def async_setup_entry(
    hass: HomeAssistant, entry: McTermConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Add sensors as soon as the board shows that it has them."""
    hub = entry.runtime_data
    known: set[str] = set()

    @callback
    def discover(what: set[str] | None = None) -> None:
        if not hub.connected:
            return
        new: list[SensorEntity] = []
        for description in SENSORS:
            if description.key not in known and description.present(hub):
                known.add(description.key)
                new.append(McTermSensorEntity(hub, description))
        for row in _live(hub):
            if row["l"] not in known:
                known.add(row["l"])
                new.append(McTermTelemetryEntity(hub, row))
        if new:
            async_add_entities(new)

    entry.async_on_unload(async_dispatcher_connect(hass, hub.signal, discover))
    discover()


class McTermSensorEntity(McTermEntity, SensorEntity):
    """A value of the board."""

    entity_description: McTermSensor

    def __init__(self, hub: McTermHub, description: McTermSensor) -> None:
        super().__init__(hub, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> Any:
        return self.entity_description.value(self.hub)


class McTermTelemetryEntity(McTermEntity, SensorEntity):
    """A sensor connected to the board; named as on the board."""

    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, hub: McTermHub, row: dict[str, Any]) -> None:
        self._label = row["l"]
        super().__init__(hub, f"tele_{slugify(self._label)}")
        self._attr_name = self._label
        unit = str(row.get("u") or "")
        self._attr_device_class, self._attr_native_unit_of_measurement = UNITS.get(unit, (None, unit or None))
        self._attr_suggested_display_precision = int(row.get("d") or 0)

    @property
    def native_value(self) -> float | None:
        row = next((r for r in _live(self.hub) if r["l"] == self._label), None)
        if row is None or row.get("c") is None:
            return None
        return row["c"] / 10 ** int(row.get("d") or 0)
