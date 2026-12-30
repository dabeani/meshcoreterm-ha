"""Adding a board: found in the network, or by address; the PIN is the board's WebUI PIN."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlowWithReload
from homeassistant.const import CONF_HOST, CONF_PIN
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import (
    BooleanSelector,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectSelector,
    SelectSelectorConfig,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)
from homeassistant.helpers.service_info.zeroconf import ZeroconfServiceInfo

from .client import BrowserFirst, InvalidPin, LinkDisabled, McTermError, OtherHomeAssistant, probe
from .const import (
    ACTIVITIES,
    CONF_ACTIVITY,
    CONF_KEEP,
    CONF_LOG,
    CONF_LOG_DAYS,
    CONF_LOG_HOPS,
    CONF_LOG_MAX,
    CONF_LOG_OVERWRITE,
    CONF_LOG_TYPES,
    CONF_SHARE,
    DEFAULT_ACTIVITY,
    DEFAULT_KEEP,
    DOMAIN,
    KEEP_MAX,
    KEEP_MIN,
    LOG_DAYS_LIMIT,
    LOG_HOPS_ANY,
    LOG_LIMIT,
    LOG_MIN,
    LOG_TYPES,
    SHARE_ADMIN,
    SHARES,
)
from .contacts import log_options

NUMBERS = (CONF_KEEP, CONF_LOG_HOPS, CONF_LOG_MAX, CONF_LOG_DAYS)


def _number(low: int, high: int, step: int = 1) -> NumberSelector:
    return NumberSelector(NumberSelectorConfig(min=low, max=high, step=step, mode=NumberSelectorMode.BOX))


def _address(typed: str) -> str:
    """The address as it is used: "http://" and a slash at the end are often copied with it."""
    return typed.strip().removeprefix("http://").rstrip("/")


PIN = TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))


class McTermConfigFlow(ConfigFlow, domain=DOMAIN):
    """Config flow."""

    VERSION = 1

    def __init__(self) -> None:
        self._host = ""
        self._name = ""

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> McTermOptionsFlow:
        """Settings of a board that live in Home Assistant."""
        return McTermOptionsFlow()

    async def _check(self, host: str, pin: str, errors: dict[str, str]) -> dict[str, str] | None:
        try:
            return await probe(async_get_clientsession(self.hass), host, pin)
        except InvalidPin:
            errors["base"] = "invalid_auth"
        except LinkDisabled:
            errors["base"] = "ha_disabled"
        except BrowserFirst:
            errors["base"] = "browser_active"
        except OtherHomeAssistant:
            errors["base"] = "ha_busy"
        except McTermError as err:
            errors["base"] = "no_id" if str(err) == "no_id" else "cannot_connect"
        return None

    async def async_step_zeroconf(self, discovery_info: ZeroconfServiceInfo) -> ConfigFlowResult:
        """A board announced itself."""
        board = discovery_info.properties.get("id")
        if not board or discovery_info.ip_address.version != 4:
            return self.async_abort(reason="not_supported")
        self._host = discovery_info.host
        self._name = discovery_info.properties.get("name") or discovery_info.name.split(".")[0]
        await self.async_set_unique_id(board)
        # A known board with a new address: the entry follows it.
        self._abort_if_unique_id_configured(updates={CONF_HOST: self._host})
        self.context["title_placeholders"] = {"name": self._name}
        return await self.async_step_confirm()

    async def async_step_confirm(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Found board: ask for the PIN."""
        errors: dict[str, str] = {}
        if user_input is not None and (info := await self._check(self._host, user_input[CONF_PIN], errors)):
            return await self._create(info, self._host, user_input[CONF_PIN])
        return self.async_show_form(
            step_id="confirm",
            data_schema=vol.Schema({vol.Required(CONF_PIN): PIN}),
            description_placeholders={"name": self._name, "host": self._host},
            errors=errors,
        )

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Add by address."""
        errors: dict[str, str] = {}
        if user_input is not None:
            host = _address(user_input[CONF_HOST])
            if info := await self._check(host, user_input[CONF_PIN], errors):
                return await self._create(info, host, user_input[CONF_PIN])
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(
                vol.Schema({vol.Required(CONF_HOST): str, vol.Required(CONF_PIN): PIN}),
                {CONF_HOST: (user_input or {}).get(CONF_HOST)},
            ),
            errors=errors,
        )

    async def _create(self, info: dict[str, str], host: str, pin: str) -> ConfigFlowResult:
        await self.async_set_unique_id(info["id"], raise_on_progress=False)
        self._abort_if_unique_id_configured(updates={CONF_HOST: host, CONF_PIN: pin})
        return self.async_create_entry(
            title=info["name"], data={CONF_HOST: host, CONF_PIN: pin, "target": info["target"]}
        )

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        """The board refuses the PIN (changed there)."""
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask for the new PIN."""
        errors: dict[str, str] = {}
        entry = self._get_reauth_entry()
        if user_input is not None and (info := await self._check(entry.data[CONF_HOST], user_input[CONF_PIN], errors)):
            await self.async_set_unique_id(info["id"], raise_on_progress=False)
            self._abort_if_unique_id_mismatch(reason="other_board")
            return self.async_update_reload_and_abort(entry, data_updates=user_input)
        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=vol.Schema({vol.Required(CONF_PIN): PIN}),
            description_placeholders={"name": entry.title},
            errors=errors,
        )

    async def async_step_reconfigure(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """New address or PIN for a known board."""
        errors: dict[str, str] = {}
        entry = self._get_reconfigure_entry()
        if user_input is not None:
            user_input = {**user_input, CONF_HOST: _address(user_input[CONF_HOST])}
        if user_input is not None and (info := await self._check(user_input[CONF_HOST], user_input[CONF_PIN], errors)):
            await self.async_set_unique_id(info["id"], raise_on_progress=False)
            self._abort_if_unique_id_mismatch(reason="other_board")
            return self.async_update_reload_and_abort(entry, data_updates=user_input)
        return self.async_show_form(
            step_id="reconfigure",
            data_schema=self.add_suggested_values_to_schema(
                vol.Schema({vol.Required(CONF_HOST): str, vol.Required(CONF_PIN): PIN}),
                {CONF_HOST: entry.data[CONF_HOST]},
            ),
            errors=errors,
        )


class McTermOptionsFlow(OptionsFlowWithReload):
    """Messages, access and the contact log: what Home Assistant itself does with a board."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """The one form."""
        if user_input is not None:
            values = {k: int(v) if k in NUMBERS else v for k, v in user_input.items()}
            return self.async_create_entry(data={**self.config_entry.options, **values})  # the alarms are set on the page
        options = self.config_entry.options
        log = log_options(options)
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_KEEP, default=options.get(CONF_KEEP, DEFAULT_KEEP)): _number(KEEP_MIN, KEEP_MAX, 50),
                    vol.Required(CONF_SHARE, default=options.get(CONF_SHARE, SHARE_ADMIN)): SelectSelector(
                        SelectSelectorConfig(options=SHARES, translation_key="share")
                    ),
                    vol.Required(CONF_ACTIVITY, default=options.get(CONF_ACTIVITY, DEFAULT_ACTIVITY)): SelectSelector(
                        SelectSelectorConfig(options=ACTIVITIES, multiple=True, translation_key="activity")
                    ),
                    vol.Required(CONF_LOG, default=log[CONF_LOG]): BooleanSelector(),
                    vol.Required(CONF_LOG_TYPES, default=log[CONF_LOG_TYPES]): SelectSelector(
                        SelectSelectorConfig(options=LOG_TYPES, multiple=True, translation_key="log_types")
                    ),
                    vol.Required(CONF_LOG_HOPS, default=log[CONF_LOG_HOPS]): _number(0, LOG_HOPS_ANY),
                    vol.Required(CONF_LOG_MAX, default=log[CONF_LOG_MAX]): _number(LOG_MIN, LOG_LIMIT),
                    vol.Required(CONF_LOG_OVERWRITE, default=log[CONF_LOG_OVERWRITE]): BooleanSelector(),
                    vol.Required(CONF_LOG_DAYS, default=log[CONF_LOG_DAYS]): _number(0, LOG_DAYS_LIMIT),
                }
            ),
        )
