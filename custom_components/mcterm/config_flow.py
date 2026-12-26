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

from .client import BrowserFirst, InvalidPin, LinkDisabled, McTermError, probe
from .const import CONF_KEEP, CONF_SHARE, DEFAULT_KEEP, DOMAIN, KEEP_MAX, KEEP_MIN, SHARE_ADMIN, SHARES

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
            host = user_input[CONF_HOST].strip().removeprefix("http://").rstrip("/")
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
        if user_input is not None and await self._check(entry.data[CONF_HOST], user_input[CONF_PIN], errors):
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
        if user_input is not None and (
            info := await self._check(user_input[CONF_HOST].strip(), user_input[CONF_PIN], errors)
        ):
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
    """How many messages are kept, and who may use the page."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """The one form."""
        if user_input is not None:
            return self.async_create_entry(data={**user_input, CONF_KEEP: int(user_input[CONF_KEEP])})
        options = self.config_entry.options
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_KEEP, default=options.get(CONF_KEEP, DEFAULT_KEEP)): NumberSelector(
                        NumberSelectorConfig(min=KEEP_MIN, max=KEEP_MAX, step=50, mode=NumberSelectorMode.BOX)
                    ),
                    vol.Required(CONF_SHARE, default=options.get(CONF_SHARE, SHARE_ADMIN)): SelectSelector(
                        SelectSelectorConfig(options=SHARES, translation_key="share")
                    ),
                }
            ),
        )
