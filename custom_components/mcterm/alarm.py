"""The alarm of Home Assistant: a message with the trigger phrase switches it on, for automations."""

from __future__ import annotations

from collections.abc import Callable
import re
from typing import TYPE_CHECKING, Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util

from .const import CONF_ALARM, EVENT_ALARM

if TYPE_CHECKING:
    from .hub import McTermHub

STARTS, CONTAINS, ENDS, EXACT, WORD = range(5)  # in the order of the choices on the page
DEFAULTS: dict[str, Any] = {
    "alarm_duration_s": 60,  # 0: no alarm
    "alarm_dm_enabled": 0,
    "alarm_dm_phrase": "",
    "alarm_dm_match": STARTS,
    "alarm_dm_any": 1,
    "alarm_dm_senders": "",  # keys, separated by commas
    "alarm_ch_enabled": 0,
    "alarm_ch_phrase": "",
    "alarm_ch_match": STARTS,
    "alarm_ch_all": 1,
    "alarm_ch_mask": "0",  # one bit per channel number
    "alarm_ch_sender_any": 1,
    "alarm_ch_senders": "",  # names, one per line
}


def fits(phrase: str, text: str, match: int) -> str | None:
    """What to show beside the sender if the phrase is found (upper and lower case are the same), else None."""
    phrase, text = phrase.strip(), text.strip()
    if not phrase:
        return None
    word = (r"(?<!\w)" if re.match(r"\w", phrase) else "") + re.escape(phrase) + (r"(?!\w)" if re.search(r"\w$", phrase) else "")
    plain = re.escape(phrase)
    pattern = {STARTS: r"\A" + plain, ENDS: plain + r"\Z", EXACT: r"\A" + plain + r"\Z", WORD: word}.get(match, plain)
    if not (hit := re.search(pattern, text, re.IGNORECASE)):
        return None
    return text[hit.end() :].strip() if match == STARTS else text


class Alarm:
    """The alarm of one board."""

    def __init__(self, hass: HomeAssistant, hub: McTermHub) -> None:
        self._hass = hass
        self._hub = hub
        self._timer: Callable[[], None] | None = None
        self.active: dict[str, Any] | None = None

    @property
    def settings(self) -> dict[str, Any]:
        return {**DEFAULTS, **self._hub.entry.options.get(CONF_ALARM, {})}

    @callback
    def set(self, key: str, value: str) -> None:
        """Save a setting; the value has been checked."""
        saved: Any = int(value) if isinstance(DEFAULTS[key], int) else value
        entry = self._hub.entry
        options = {**entry.options, CONF_ALARM: {**self.settings, key: saved}}
        self._hass.config_entries.async_update_entry(entry, options=options)

    @callback
    def check(self, message: dict[str, Any]) -> None:
        """A new message arrived."""
        s, direct = self.settings, message["kind"] == "dm"
        way = "dm" if direct else "ch"
        if not s["alarm_duration_s"] or not s[f"alarm_{way}_enabled"]:
            return
        if direct:
            # By key: a name can be chosen freely.
            known = [k for k in s["alarm_dm_senders"].lower().split(",") if k]
            allowed = s["alarm_dm_any"] or (message["key"] and any(k.startswith(message["key"]) for k in known))
        else:
            slot = next((c["idx"] for c in self._hub.client.channels if c["name"] == message["key"]), None)
            allowed = (s["alarm_ch_all"] or (slot is not None and int(s["alarm_ch_mask"] or 0) >> slot & 1)) and (
                s["alarm_ch_sender_any"] or message["sender"] in s["alarm_ch_senders"].split("\n")
            )
        if allowed and (extra := fits(s[f"alarm_{way}_phrase"], message["text"], s[f"alarm_{way}_match"])) is not None:
            self._fire(message, extra, s["alarm_duration_s"])

    @callback
    def _fire(self, message: dict[str, Any], extra: str, seconds: int) -> None:
        self.active = {
            "trigger": message["kind"],
            "sender": message["sender"],
            "channel": message["title"] if message["kind"] == "channel" else None,
            "text": message["text"],
            "extra": extra,
            # Messages that came in while Home Assistant was off are reported when it is back: how late that is.
            "delay": max(0, round(dt_util.utcnow().timestamp() - message["when"])),
        }
        self._cancel()
        self._timer = async_call_later(self._hass, seconds, self._over)
        self._hass.bus.async_fire(EVENT_ALARM, {"entry_id": self._hub.entry.entry_id, "board": self._hub.name, **self.active})
        self._show()

    @callback
    def _over(self, _now: Any) -> None:
        self._timer = None
        self.stop()

    @callback
    def _cancel(self) -> None:
        if self._timer:
            self._timer()
            self._timer = None

    @callback
    def stop(self) -> None:
        """End the alarm."""
        self._cancel()
        if self.active:
            self.active = None
            self._show()

    @callback
    def _show(self) -> None:
        async_dispatcher_send(self._hass, self._hub.signal, {"alarm"})
        self._hub.push({"type": "changed", "what": ["alarm"]})
