"""Connection to one MC-Term board: the board's own WebUI server (WebSocket, protocol 5).

No Home Assistant imports here, so the client can be tested against a board on its own.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
import itertools
import json
import logging
import random
import time
from typing import Any

import aiohttp

from .mgmt import KEEP_NODE, KEEP_UI, STATUS_SECRET

_LOGGER = logging.getLogger(__name__)

PROTOCOL = 5
SECTIONS = ("status", "settings", "channels", "contacts", "messages", "tele")
# Section a live frame belongs to (every frame is acknowledged, the board counts them).
ON_DEMAND = ("debug", "log")  # read once when a page asks: Stats and Log
FRAME_SECTION = {**{s: s for s in (*SECTIONS, *ON_DEMAND)}, "contactsDelta": "contacts"}
IDLE_TIMEOUT = 15  # the board sends something every few seconds; silent twice = gone (power off, restart)
SECTION_TIMEOUT = 60  # each frame of the first sync arrives within seconds
BUSY_RETRY = 300.0  # another Home Assistant holds the board: every try costs the board a connection, so ask rarely


class McTermError(Exception):
    """The board could not be reached or refused."""


class InvalidPin(McTermError):
    """The board refused the PIN."""


class LinkDisabled(McTermError):
    """Home Assistant is switched off on the board."""


class WrongBoard(McTermError):
    """Another board answers at the address."""


class BrowserFirst(McTermError):
    """A small board has room for a browser or Home Assistant, not for both."""


class OtherHomeAssistant(McTermError):
    """The board serves one Home Assistant at a time and another one is connected."""


class CommandError(McTermError):
    """The board answered a command with an error."""


class McTermClient:
    """One persistent, self-reconnecting session."""

    def __init__(
        self,
        session: aiohttp.ClientSession,
        host: str,
        pin: str,
        on_change: Callable[[set[str]], None] | None = None,
        on_messages: Callable[[list[dict[str, Any]], bool], None] | None = None,
        on_delete: Callable[[str, int], None] | None = None,
        on_read: Callable[[str, str], None] | None = None,
        on_auth_failed: Callable[[], None] | None = None,
        on_heard: Callable[[list[dict[str, Any]]], None] | None = None,
        on_radio: Callable[[bool], None] | None = None,
        board: str = "",
    ) -> None:
        self._session = session
        self.host = host
        self._pin = pin
        self._on_change = on_change or (lambda what: None)
        self._on_messages = on_messages or (lambda messages, live: None)
        self._on_delete = on_delete or (lambda kind, ring: None)
        self._on_read = on_read or (lambda kind, key: None)
        self._on_auth_failed = on_auth_failed or (lambda: None)
        self._on_heard = on_heard or (lambda nodes: None)
        self._on_radio = on_radio or (lambda sending: None)
        self._board = board  # hardware id that must answer; empty = any
        self._token: str | None = None
        self._ws: aiohttp.ClientWebSocketResponse | None = None
        self._pending: dict[str, asyncio.Future[dict[str, Any]]] = {}
        self._ids = itertools.count(1)
        self._waiting: list[str] = []
        self._sync_id = ""
        self._sync_started = 0.0
        self._reading = asyncio.Lock()
        self._was_ready = False
        self._contacts_stage: dict[str, dict[str, Any]] = {}
        self.ready = asyncio.Event()
        self.last_error = ""
        self.hardware_id = ""
        self.status: dict[str, Any] = {}
        self.now_at = 0.0  # when the device last told its time (monotonic), 0 = not yet
        self.node: dict[str, Any] = {}
        self.ui: dict[str, Any] = {}
        self.channels: list[dict[str, Any]] = []
        self.layout: list[dict[str, Any]] = []  # folders and order of the channel list; empty = the firmware has none
        self.folders: list[dict[str, Any]] = []  # contact folders: number (a contact has it in "fo") and name
        self.tools: dict[str, Any] = {}  # last results of trace, ping, find path and region discovery
        self.regions: list[str] = []
        self.blocked: list[dict[str, Any]] = []
        self.presets: list[list[str]] = []
        self.default_scope = ""
        self.contacts: dict[str, dict[str, Any]] = {}
        self.tele: dict[str, Any] = {}

    @property
    def connected(self) -> bool:
        """Logged in and all sections loaded."""
        return self.ready.is_set()

    @property
    def url(self) -> str:
        """Address of the board's WebUI."""
        return f"http://{self.host}"

    # --- what stays readable while the board is off ----------------------------------------------------------------

    _SAVED = ("status", "node", "ui", "channels", "layout", "folders", "regions", "default_scope", "blocked", "presets", "contacts", "tele")

    def dump(self) -> dict[str, Any]:
        """Everything known about the board."""
        return {key: getattr(self, key) for key in self._SAVED}

    def restore(self, saved: dict[str, Any]) -> None:
        """Values of the last connection."""
        for key in self._SAVED:
            if type(saved.get(key)) is type(getattr(self, key)):
                setattr(self, key, saved[key])

    async def load_presets(self) -> None:
        """The list of radio presets of this board."""
        try:
            self.presets = (await self.command("radiopresets")).get("presets") or []
        except McTermError as err:  # firmware without this
            _LOGGER.debug("%s: radio presets: %s", self.host, err)

    # --- session -------------------------------------------------------------------------------------------------

    async def _login(self) -> str:
        try:
            async with self._session.post(
                f"{self.url}/api/login",
                data={"u": "admin", "p": self._pin},
                timeout=aiohttp.ClientTimeout(total=15),
            ) as response:
                if response.status in (401, 403):
                    raise InvalidPin("PIN refused")
                if response.status != 200:
                    raise McTermError(f"login: HTTP {response.status}")
                result = await response.json(content_type=None)
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise McTermError(f"login: {err or type(err).__name__}") from err
        if not result.get("ok"):
            raise InvalidPin("PIN refused")
        return result["token"]

    async def _send(self, message: dict[str, Any]) -> None:
        if self._ws is None or self._ws.closed:
            raise McTermError("not connected")
        try:
            # No spaces: the board looks for "key":value.
            await self._ws.send_str(json.dumps({**message, "t": self._token}, separators=(",", ":"), ensure_ascii=False))
        except (aiohttp.ClientError, ConnectionError) as err:
            raise McTermError(f"send: {err}") from err

    async def _sync_next(self) -> None:
        if not self._waiting:
            await self._send({"cmd": "watch", "keys": list(SECTIONS)})
            self.last_error = ""
            self.ready.set()
            self._was_ready = True
            self._on_change({"connection"})
            return
        self._sync_id = f"ha-{next(self._ids)}"
        self._sync_started = time.monotonic()
        await self._send({"cmd": "sync", "section": self._waiting[0], "requestId": self._sync_id})

    async def run_once(self) -> None:
        """Connect and serve one session until it ends."""
        if self._token is None:
            self._token = await self._login()
        try:
            async with self._session.ws_connect(
                f"{self.url}/ws", max_msg_size=0, timeout=aiohttp.ClientWSTimeout(ws_close=3)
            ) as ws:
                self._ws = ws
                asked = False
                while True:
                    try:
                        message = await ws.receive(timeout=IDLE_TIMEOUT)
                    except TimeoutError:
                        if asked:
                            raise
                        asked = True  # a restarted board answers this with a reset at once
                        await self._send({"cmd": "ping"})
                        continue
                    asked = False
                    # The board's pings keep this loop turning also when a section never comes (a board short of
                    # memory holds it back): without a limit the device stayed "synchronizing" for hours.
                    if self._waiting and time.monotonic() - self._sync_started > SECTION_TIMEOUT:
                        raise McTermError(f"the board did not send its {self._waiting[0]}, trying again")
                    if message.type is not aiohttp.WSMsgType.TEXT:
                        raise McTermError("connection closed by the board")
                    try:
                        frame = json.loads(message.data, strict=False)
                    except ValueError:
                        _LOGGER.debug("%s: frame is not JSON (%d bytes)", self.host, len(message.data))
                        continue
                    await self._handle(frame)
        except TimeoutError as err:
            raise McTermError("no answer from the board") from err
        except (aiohttp.ClientError, OSError) as err:
            raise McTermError(str(err) or type(err).__name__) from err
        finally:
            self._ws = None
            for future in self._pending.values():
                if not future.done():
                    future.set_exception(McTermError("connection lost"))
            self._pending.clear()
            if self.ready.is_set():
                self.ready.clear()
                self._on_change({"connection"})

    async def run(self) -> None:
        """Keep the session up until cancelled."""
        delay = 2.0
        while True:
            busy = False
            try:
                await self.run_once()
            except InvalidPin as err:
                self.last_error = str(err)
                self._on_auth_failed()
                return
            except LinkDisabled as err:
                self.last_error = str(err)
            except OtherHomeAssistant as err:
                self.last_error = str(err)
                busy = True
            except McTermError as err:
                if str(err) != self.last_error:
                    _LOGGER.debug("%s: %s", self.host, err)
                self.last_error = str(err)
            except Exception:
                _LOGGER.exception("%s: unexpected error, reconnecting", self.host)
            if self._was_ready:
                delay, self._was_ready = 2.0, False
                self._on_change({"connection"})  # now with the reason
            await asyncio.sleep((BUSY_RETRY if busy else delay) + random.random())
            delay = min(delay * 1.7, 30.0)

    async def logout(self) -> None:
        """Free the login slot on the board."""
        if self._ws is not None and self._token:
            try:
                await self._send({"cmd": "logout"})
            except McTermError:
                pass
            self._token = None

    async def wait_ready(self, timeout: float) -> None:
        """Wait for the first complete load."""
        await asyncio.wait_for(self.ready.wait(), timeout)

    async def missed(self) -> None:
        """Nodes the board heard lately and does not keep: what came in while Home Assistant was away."""
        try:
            answer = await self.command("discovered", action="list")
        except McTermError as err:  # firmware without this
            _LOGGER.debug("%s: heard nodes: %s", self.host, err)
            return
        now = time.time()
        self._on_heard(
            [
                {
                    "pubKey": i.get("pub"), "name": i.get("name"), "type": i.get("type"),
                    "hops": int(i.get("plen") or 0) & 63, "seen": now - int(i.get("age") or 0),
                }
                for i in answer.get("items") or []
            ]
        )  # fmt: skip

    async def command(self, cmd: str, wait: float = 15, **fields: Any) -> dict[str, Any]:
        """Run a command and return the board's answer."""
        request_id = f"ha-{next(self._ids)}"
        return await self._ask({"cmd": cmd, **fields, "id": request_id, "requestId": request_id}, wait)

    async def read(self, section: str) -> dict[str, Any]:
        """The content of a section that is not kept up to date."""
        async with self._reading:
            if not self.ready.is_set():
                raise McTermError("not connected")
            self._sync_id = f"ha-{next(self._ids)}"
            return await self._ask({"cmd": "sync", "section": section, "requestId": self._sync_id}, 15)

    async def _ask(self, message: dict[str, Any], wait: float) -> dict[str, Any]:
        request_id = message["requestId"]
        future: asyncio.Future[dict[str, Any]] = asyncio.get_running_loop().create_future()
        self._pending[request_id] = future
        try:
            await self._send(message)
            async with asyncio.timeout(wait):
                answer = await future
        except TimeoutError as err:
            raise CommandError("no answer from the board") from err
        finally:
            self._pending.pop(request_id, None)
        if not answer.get("ok"):
            raise CommandError(str(answer.get("error") or answer.get("err") or "refused by the board"))
        return answer

    # --- frames --------------------------------------------------------------------------------------------------

    async def _handle(self, frame: dict[str, Any]) -> None:
        event = frame.get("ev")
        if event == "data":
            await self._handle_data(frame)
        elif event == "ping":
            await self._send({"cmd": "pong"})
        elif event == "ack":
            future = self._pending.get(str(frame.get("id")))
            if future and not future.done():
                future.set_result(frame)
        elif event == "challenge":
            if frame.get("v") != PROTOCOL:
                raise McTermError(f"unknown protocol {frame.get('v')}: update the integration or the board")
            await self._send(
                {
                    "cmd": "authenticate",
                    "client": "ha",
                    "v": PROTOCOL,
                    "build": frame.get("build"),
                    "connectionId": frame.get("connectionId"),
                    "nonce": frame.get("nonce"),
                    "resume": {"epoch": 0, "sections": {}},
                }
            )
        elif event == "authenticated":
            self.hardware_id = str(frame.get("hw") or "")
            if self._board and self.hardware_id != self._board:
                self._token = None
                raise WrongBoard("Another device answers at this address")
            self._waiting = list(SECTIONS)
            await self._sync_next()
        elif event in ("session_error", "auth_err"):
            code = str(frame.get("code") or "auth_err")
            if code in ("invalid_token", "auth_err"):
                self._token = None  # the board restarted or gave the slot away: log in again
            if code == "ha_disabled":
                raise LinkDisabled("Home Assistant is switched off on the board (Mgmt > UI)")
            if code == "browser_active":
                raise BrowserFirst("Paused: the WebUI of the board is open in a browser")
            if code == "ha_busy":
                raise OtherHomeAssistant("Another Home Assistant is connected to the board")
            raise McTermError(code)
        elif event in ("rx_radio", "tx_radio", "tx"):
            self._on_radio(event != "rx_radio")
        elif event == "msgdel":
            self._on_delete(str(frame.get("kind")), int(frame.get("ring", -1)))
        elif event == "heard":
            self._on_heard([{**{k: frame.get(k) for k in ("name", "type", "hops", "gps")}, "pubKey": frame.get("pub"), "seen": time.time()}])
        elif event == "pathtools":
            self.tools.update({k: frame.get(k) or {} for k in ("trace", "disc", "ping")})
            self._on_change({"tools"})
        elif event == "region_disc":
            self.tools["regions"] = {k: frame.get(k) for k in ("state", "repeaters", "answered", "names", "addAll")}
            self._on_change({"tools"})
        elif event == "readack":
            self._on_read(str(frame.get("kind")), str(frame.get("key") or ""))

    async def _handle_data(self, frame: dict[str, Any]) -> None:
        request_id = str(frame.get("requestId") or "")
        changed = set()
        for key, section in FRAME_SECTION.items():
            if (payload := frame.get(key)) is None:
                continue
            if section not in ON_DEMAND:
                changed.add(section)
                self._apply(key, payload, live=not request_id)
            await self._send(
                {
                    "cmd": "section_ack",
                    "section": section,
                    "requestId": request_id,
                    "sequence": (frame.get("seq") or {}).get(section, 0),
                    "snapshot": frame.get("snapshot", 0),
                    "page": frame.get("page", 0),
                }
            )
            if not request_id or request_id != self._sync_id:
                continue
            self._sync_started = time.monotonic()  # the limit is per frame: a long contact list comes in pages
            if section == "contacts" and payload.get("more"):
                await asyncio.sleep(0.05)
                await self._send(
                    {
                        "cmd": "sync",
                        "section": section,
                        "requestId": request_id,
                        "snapshot": frame.get("snapshot", 0),
                    }
                )
            elif frame.get("sync") == "complete":
                await self._send({"cmd": "section_ready", "section": section, "requestId": request_id})
                if self._waiting and self._waiting[0] == section:
                    self._waiting.pop(0)
                    await self._sync_next()
                elif (future := self._pending.get(request_id)) and not future.done():
                    future.set_result({**payload, "ok": True})
        if changed and self.ready.is_set():
            self._on_change(changed)

    def _apply(self, key: str, payload: dict[str, Any], live: bool) -> None:
        if key == "status":
            self.status.update({k: v for k, v in payload.items() if k not in STATUS_SECRET})
            if payload.get("nowTs"):
                self.now_at = time.monotonic()
        elif key == "settings":
            if not live and payload.get("node") and payload.get("ui"):  # the whole list: what the firmware no longer has goes
                self.node, self.ui = {}, {}
            self.node.update({k: v for k, v in (payload.get("node") or {}).items() if k in KEEP_NODE})
            self.ui.update({k: v for k, v in (payload.get("ui") or {}).items() if k in KEEP_UI})
        elif key == "channels":
            self.channels = [c for c in payload.get("channels", []) if c.get("name")]
            self.layout = [r for r in payload.get("layout") or [] if isinstance(r, dict)]
            self.folders = [{"id": f["f"], "name": str(f.get("n") or "")} for f in payload.get("ctFolders") or [] if f.get("f")]
            self.regions = [r["name"] for r in payload.get("regions", []) if r.get("name")]
            self.default_scope = str(payload.get("defaultScope") or "")
            self.blocked = [{"name": str(b.get("n") or ""), "key": str(b.get("k") or "")} for b in payload.get("blocks") or []]
        elif key == "tele":
            self.tele.update(payload)
        elif key == "contacts":
            rows = {c["pubKey"]: c for c in payload.get("contacts", []) if c.get("pubKey")}
            if live or payload.get("append"):
                (self.contacts if live else self._contacts_stage).update(rows)
            else:
                self._contacts_stage = rows
            if not live and not payload.get("more"):
                self.contacts, self._contacts_stage = self._contacts_stage, {}
        elif key == "contactsDelta":
            for row in payload.get("upsert", []):
                if row.get("pubKey"):
                    self.contacts[row["pubKey"]] = {**self.contacts.get(row["pubKey"], {}), **row}
            for pub in payload.get("remove", []):
                self.contacts.pop(pub, None)
        elif key == "messages":
            self._on_messages(payload.get("messages", []), live)


async def probe(session: aiohttp.ClientSession, host: str, pin: str) -> dict[str, str]:
    """Log in once and return who this board is (config flow)."""
    client = McTermClient(session, host, pin)
    task = asyncio.ensure_future(client.run_once())
    try:
        async with asyncio.timeout(20):
            while not (client.hardware_id and client.status.get("name")):
                if task.done():
                    task.result()
                    raise McTermError("connection closed by the board")
                await asyncio.sleep(0.1)
        return {
            "id": client.hardware_id,
            "name": str(client.status["name"]),
            "target": str(client.status.get("target") or ""),
        }
    except TimeoutError as err:
        # Firmware without the Home Assistant link logs in but sends no hardware id.
        raise McTermError("no_id" if client.status.get("name") else "timeout") from err
    finally:
        await client.logout()
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)
