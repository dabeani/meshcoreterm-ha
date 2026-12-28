"""Saving with a delay that later changes do not push back."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store


class LazyStore:
    """A file of a board, written at the latest `delay` seconds after the first change."""

    def __init__(self, hass: HomeAssistant, name: str, data: Callable[[], dict[str, Any]], delay: int) -> None:
        self._store: Store[dict[str, Any]] = Store(hass, 1, name)
        self._data = data
        self._delay = delay
        self._due = False

    async def load(self) -> dict[str, Any] | None:
        """What was saved; None the first time."""
        return await self._store.async_load()

    @callback
    def changed(self) -> None:
        """Something to save."""
        if not self._due:
            self._due = True
            self._store.async_delay_save(self._write, self._delay)

    @callback
    def _write(self) -> dict[str, Any]:
        self._due = False
        return self._data()

    async def save_now(self) -> None:
        """Home Assistant or the entry stops."""
        await self._store.async_save(self._write())

    async def remove(self) -> None:
        """The board was removed from Home Assistant."""
        await self._store.async_remove()
