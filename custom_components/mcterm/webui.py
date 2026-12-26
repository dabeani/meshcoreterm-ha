"""The device's own web interface inside Home Assistant.

Home Assistant fetches the pages from the device and hands them on, so they also work from outside the home network. The
page runs in a sandbox without an origin of its own: it cannot reach the login or the data of Home Assistant.
"""

from __future__ import annotations

import asyncio
from collections import defaultdict
from dataclasses import dataclass, field
import html
import json
import logging
import re
import secrets
import time
from typing import Any

import aiohttp
from aiohttp import web
import voluptuous as vol
from yarl import URL

from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .client import McTermError
from .const import ACCESS_FULL, DOMAIN
from .hub import McTermHub

_LOGGER = logging.getLogger(__name__)

BASE = "/api/mcterm/webui"
IDLE = 24 * 3600  # an address nobody used for this long stops working
SANDBOX = "allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads"
ADDRESS = re.compile(rb"""(["'`])/(?=api/|webui[/-]|healthz|ws["'`])""")
TEXT = ("text/html", "text/css", "application/javascript", "text/javascript")
# Without an origin the browser offers no storage. This one lives in the page, the panel around it keeps a copy.
STORAGE = """<meta name="referrer" content="strict-origin-when-cross-origin"><script>(()=>{
let d={};try{d=JSON.parse(window.name)||{}}catch(e){}
const T=%s,B=Date.now();let h;
const mk=(o,seen)=>{const m=new Map(Object.entries(o||{}));return{m,getItem:k=>m.has(String(k))?m.get(String(k)):null,
setItem(k,v){m.set(String(k),String(v));seen(String(k),1)},removeItem(k){m.delete(String(k));seen(String(k),0)},clear(){m.clear();seen("",0)},
key:i=>[...m.keys()][i]??null,get length(){return m.size}}};
const l=mk(d.l,(k,set)=>{if(k==="muiTok"){if(!set&&T&&Date.now()-B>2e4)setTimeout(()=>location.reload(),300);return}tell()});
const s=mk(d.s,(k)=>{if(k==="mcPage")tell()});
const own=(m)=>Object.fromEntries([...m].filter(([k])=>k!=="muiTok"||!T));
const tell=()=>{clearTimeout(h);h=setTimeout(()=>{const L=own(l.m);delete L.muiTok;const p=s.getItem("mcPage");
if(parent!==window)parent.postMessage({mcterm:"storage",data:{l:L,s:p?{mcPage:p}:{}}},"*")},400)};
if(T)l.m.set("muiTok",T);
for(const[n,v]of[["localStorage",l],["sessionStorage",s]])Object.defineProperty(window,n,{value:v,configurable:true});
addEventListener("pagehide",()=>{window.name=JSON.stringify({l:own(l.m),s:own(s.m)})});
})()</script>"""


@dataclass
class _Ticket:
    entry_id: str
    user_id: str
    used: float = field(default_factory=time.monotonic)


def async_setup_webui(hass: HomeAssistant) -> None:
    """Register the address and the command that opens it."""
    tickets: dict[str, _Ticket] = {}
    hass.data[f"{DOMAIN}_webui"] = tickets
    hass.http.register_view(McTermWebUiView(hass, tickets))
    websocket_api.async_register_command(hass, ws_webui)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "mcterm/webui", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_webui(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """A private address of the web interface for this administrator."""
    if not any(e.entry_id == msg["entry_id"] for e in hass.config_entries.async_loaded_entries(DOMAIN)):
        raise HomeAssistantError("Unknown MC-Term device")
    tickets: dict[str, _Ticket] = hass.data[f"{DOMAIN}_webui"]
    for key in [k for k, t in tickets.items() if time.monotonic() - t.used > IDLE]:
        del tickets[key]
    key = secrets.token_urlsafe(32)
    tickets[key] = _Ticket(msg["entry_id"], connection.user.id)
    connection.send_result(msg["id"], {"url": f"{BASE}/{key}/", "sandbox": SANDBOX})


class McTermWebUiView(HomeAssistantView):
    """Hands requests on to the device. The random address is the key, the page itself cannot send a login."""

    url = BASE + "/{key}/{path:.*}"
    name = "api:mcterm:webui"
    requires_auth = False
    cors_allowed = True  # a page without an origin counts as foreign, also towards its own address

    def __init__(self, hass: HomeAssistant, tickets: dict[str, _Ticket]) -> None:
        """Remember the open addresses."""
        self._hass = hass
        self._tickets = tickets
        self._session = async_get_clientsession(hass)
        self._files: dict[str, tuple[str, bytes]] = {}
        self._slots: defaultdict[str, asyncio.Semaphore] = defaultdict(lambda: asyncio.Semaphore(3))

    async def _hub(self, key: str) -> McTermHub:
        ticket = self._tickets.get(key)
        if ticket is None or time.monotonic() - ticket.used > IDLE:
            raise web.HTTPNotFound
        user = await self._hass.auth.async_get_user(ticket.user_id)
        if user is None or not user.is_active or not user.is_admin:
            raise web.HTTPNotFound
        for entry in self._hass.config_entries.async_loaded_entries(DOMAIN):
            if entry.entry_id == ticket.entry_id:
                ticket.used = time.monotonic()
                return entry.runtime_data
        raise web.HTTPNotFound

    async def _handle(self, request: web.Request, key: str, path: str) -> web.StreamResponse:
        hub = await self._hub(key)
        # as received: names of files on the card keep their encoding
        target = URL(hub.client.url + request.rel_url.raw_path_qs.removeprefix(f"{BASE}/{key}"), encoded=True)
        if request.headers.get("Upgrade", "").lower() == "websocket":
            return await self._socket(request, target)
        # Small boards serve a few requests at a time and drop the rest: wait in line, and ask again like a browser does.
        for left in (2, 1, 0):
            try:
                async with self._slots[hub.client.host]:
                    return await self._forward(request, target, hub, f"{BASE}/{key}", path)
            except (aiohttp.ClientError, TimeoutError) as err:
                _LOGGER.debug("%s /%s: %s", hub.client.host, path, err or type(err).__name__)
                if left and request.method == "GET" and not isinstance(err, TimeoutError):
                    await asyncio.sleep(1)
                elif path:
                    raise web.HTTPBadGateway from err
                else:
                    break
        return _wait_page("The device does not answer. Trying again...")

    get = post = put = delete = _handle

    async def _forward(
        self, request: web.Request, target: URL, hub: McTermHub, base: str, path: str
    ) -> web.StreamResponse:
        cache = f"{hub.client.host} {target.raw_path_qs}"
        if request.method == "GET" and (known := self._files.get(cache)):
            return _page(*known, base)
        headers = {k: request.headers[k] for k in ("Content-Type", "Content-Length") if k in request.headers}
        async with self._session.request(
            request.method,
            target,
            headers=headers,
            data=request.content if request.body_exists else None,
            allow_redirects=False,
            timeout=aiohttp.ClientTimeout(total=None, sock_connect=10, sock_read=120),
        ) as answer:
            kind = answer.headers.get("Content-Type", "application/octet-stream")
            if not path and answer.status == 503:
                return _wait_page(await answer.text())
            if answer.status == 200 and kind.partition(";")[0].strip() in TEXT:
                body = await answer.read()
                if not path:
                    body = await self._start_page(body, hub)
                elif "immutable" in answer.headers.get("Cache-Control", ""):
                    # the largest part of the page: ask the device for it only once per firmware
                    while len(self._files) >= 16:
                        del self._files[next(iter(self._files))]
                    self._files[cache] = (kind, body)
                return _page(kind, body, base)
            keep = ("Content-Type", "Content-Disposition", "Cache-Control", "Retry-After")
            response = web.StreamResponse(
                status=answer.status,
                headers={**{k: answer.headers[k] for k in keep if k in answer.headers}, "Content-Security-Policy": f"sandbox {SANDBOX}"},
            )
            if answer.content_length is not None and "Content-Encoding" not in answer.headers:
                response.content_length = answer.content_length
            await response.prepare(request)
            try:
                async for data in answer.content.iter_any():
                    await response.write(data)
                await response.write_eof()
            except (aiohttp.ClientError, TimeoutError, ConnectionError) as err:  # begun: it cannot be repeated
                _LOGGER.debug("%s /%s ended early: %s", hub.client.host, path, err or type(err).__name__)
                if request.transport:
                    request.transport.close()
            return response

    async def _start_page(self, body: bytes, hub: McTermHub) -> bytes:
        """Log in with the saved PIN if the device gives Home Assistant full access, else the page asks for it."""
        token = None
        if hub.client.ui and hub.access >= ACCESS_FULL:
            try:
                token = await hub.client.new_token()
            except McTermError as err:
                _LOGGER.debug("%s: web interface without login: %s", hub.client.host, err)
        return body.replace(b"<head>", b"<head>" + (STORAGE % json.dumps(token)).encode(), 1)

    async def _socket(self, request: web.Request, target: URL) -> web.StreamResponse:
        try:
            device = await self._session.ws_connect(
                target, max_msg_size=0, autoping=True, timeout=aiohttp.ClientWSTimeout(ws_close=3)
            )
        except (aiohttp.ClientError, TimeoutError) as err:
            raise web.HTTPBadGateway from err
        browser = web.WebSocketResponse(max_msg_size=0, heartbeat=30)
        try:
            await browser.prepare(request)
            tasks = [asyncio.ensure_future(_pump(browser, device)), asyncio.ensure_future(_pump(device, browser))]
            try:
                await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            finally:
                for task in tasks:
                    task.cancel()
                await asyncio.gather(*tasks, return_exceptions=True)
        finally:
            await device.close()
            if browser.prepared and not browser.closed:
                await browser.close()
        return browser


async def _pump(source: Any, sink: Any) -> None:
    """Hand on messages until one side ends, then tell the other why."""
    try:
        async for message in source:
            if message.type is aiohttp.WSMsgType.TEXT:
                await sink.send_str(message.data)
            elif message.type is aiohttp.WSMsgType.BINARY:
                await sink.send_bytes(message.data)
    except (aiohttp.ClientError, ConnectionError, RuntimeError):
        pass
    if not sink.closed:
        code = source.close_code
        await sink.close(code=code if code and (1000 <= code <= 1003 or 1007 <= code <= 1014 or 3000 <= code <= 4999) else 1001)


def _page(kind: str, body: bytes, base: str) -> web.Response:
    response = web.Response(
        body=ADDRESS.sub(rb"\1" + base.encode() + b"/", body),
        headers={"Content-Type": kind, "Cache-Control": "no-store", "Content-Security-Policy": f"sandbox {SANDBOX}"},
        zlib_executor_size=32768,
    )
    response.enable_compression()
    return response


def _wait_page(text: str) -> web.Response:
    return web.Response(
        status=503,
        text='<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="5"><body style="background:#0d1118;'
        f'color:#d9e7ff;font:16px sans-serif;display:grid;place-items:center;height:90vh">{html.escape(text)}',
        content_type="text/html",
        headers={"Content-Security-Policy": f"sandbox {SANDBOX}"},
    )
