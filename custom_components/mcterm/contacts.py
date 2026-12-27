"""The contact log of Home Assistant: every node a board heard, also those the board has no room for."""

from __future__ import annotations

from collections.abc import Callable, Iterable, Mapping
import time
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import (
    CONF_LOG,
    CONF_LOG_DAYS,
    CONF_LOG_HOPS,
    CONF_LOG_MAX,
    CONF_LOG_OVERWRITE,
    CONF_LOG_TYPES,
    DEFAULT_LOG_MAX,
    DOMAIN,
    LOG_HOPS_ANY,
    LOG_TYPES,
)

DAY = 86400


def log_options(options: Mapping[str, Any]) -> dict[str, Any]:
    """The settings of the log with their defaults. They live in Home Assistant, the board does not know them."""
    return {
        CONF_LOG: bool(options.get(CONF_LOG, True)),
        CONF_LOG_TYPES: list(options.get(CONF_LOG_TYPES, LOG_TYPES)),
        CONF_LOG_HOPS: int(options.get(CONF_LOG_HOPS, LOG_HOPS_ANY)),
        CONF_LOG_MAX: int(options.get(CONF_LOG_MAX, DEFAULT_LOG_MAX)),
        CONF_LOG_OVERWRITE: bool(options.get(CONF_LOG_OVERWRITE, True)),
        CONF_LOG_DAYS: int(options.get(CONF_LOG_DAYS, 0)),
    }


class ContactLog:
    """Rows by public key (lower case): name, type, position, first and last heard, hops."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry_id: str,
        options: Callable[[], Mapping[str, Any]],
        on_board: Callable[[str], bool],
        push: Callable[[dict[str, Any]], None],
    ) -> None:
        self.rows: dict[str, dict[str, Any]] = {}
        self._options = options
        self._on_board = on_board
        self._push = push
        self._store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.{entry_id}.contacts")

    async def load(self) -> None:
        """Read what was saved."""
        self.rows = {row["pubKey"]: row for row in ((await self._store.async_load()) or {}).get("contacts", [])}

    async def save_now(self) -> None:
        """Home Assistant or the entry stops."""
        await self._store.async_save(self._data())

    async def remove(self) -> None:
        """The board was removed from Home Assistant."""
        await self._store.async_remove()

    @callback
    def _data(self) -> dict[str, Any]:
        return {"contacts": list(self.rows.values())}

    @callback
    def seen(self, heard: Iterable[dict[str, Any]], listed: bool = False) -> None:
        """Take over nodes. listed: contacts of the board, which already passed its own rules for hops."""
        options = log_options(self._options())
        if not options[CONF_LOG]:
            return
        now, changed, new = int(time.time()), [], False
        for node in heard:
            key = str(node.get("pubKey") or "").lower()
            kind = int(node.get("type") or 0)
            if len(key) != 64 or not 1 <= kind <= len(LOG_TYPES):
                continue
            old = self.rows.get(key)
            hops = node.get("hops")
            if old is None:
                if LOG_TYPES[kind - 1] not in options[CONF_LOG_TYPES]:
                    continue
                if not listed and hops is not None and options[CONF_LOG_HOPS] != LOG_HOPS_ANY and hops > options[CONF_LOG_HOPS]:
                    continue
                if not options[CONF_LOG_OVERWRITE] and len(self.rows) >= options[CONF_LOG_MAX]:
                    continue
            # a clock of the board that runs ahead must not keep a node on top for ever
            when = min(int(node.get("seen") or 0), now)
            row = {
                "pubKey": key,
                "name": str(node.get("name") or (old or {}).get("name") or ""),
                "type": kind,
                "gps": str(node.get("gps") or (old or {}).get("gps") or ""),
                "first": (old or {}).get("first") or when or now,
                "seen": max(when, (old or {}).get("seen") or 0),
                "hops": hops if hops is not None else (old or {}).get("hops"),
            }
            if row != old:
                self.rows[key] = row
                changed.append(key)
                new = new or old is None
        if not changed:
            return
        if new:
            self.trim()
        self._push({"type": "known", "rows": [self.rows[k] for k in changed if k in self.rows]})
        self._store.async_delay_save(self._data, 60)

    @callback
    def trim(self) -> None:
        """Too old or too many: those heard longest ago go first, contacts of the board stay."""
        options = log_options(self._options())
        gone = []
        if not options[CONF_LOG]:
            gone = list(self.rows)
        else:
            spare = sorted((k for k in self.rows if not self._on_board(k)), key=lambda k: self.rows[k]["seen"])
            if options[CONF_LOG_DAYS]:
                limit = time.time() - options[CONF_LOG_DAYS] * DAY
                gone = [k for k in spare if self.rows[k]["seen"] < limit]
            extra = len(self.rows) - len(gone) - options[CONF_LOG_MAX]
            if extra > 0:
                gone += spare[len(gone) : len(gone) + extra]
        self.forget(gone)

    @callback
    def forget(self, keys: Iterable[str]) -> None:
        """Remove nodes from the log."""
        gone = [k for k in keys if self.rows.pop(k, None)]
        if gone:
            self._push({"type": "forgotten", "keys": gone})
            self._store.async_delay_save(self._data, 60)
