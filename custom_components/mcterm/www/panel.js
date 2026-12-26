// MC-Term page for Home Assistant: chat, contacts, map, settings. Plain web component, no build step.
// Names and texts come from the radio: they are only ever set as text, never as HTML.
const T = {
  en: { chat: "Chat", contacts: "Contacts", map: "Map", settings: "Settings", channels: "Channels", direct: "Direct messages",
    none: "No MC-Term device yet. Add it under Settings > Devices & services.", pick: "Select a conversation", empty: "No messages yet",
    write: "Message", send: "Send", search: "Search", offline: "Not connected", noaccess: "Sending is off: HA Access on the device is Read.",
    nosettings: "Changing settings needs HA Access = Full on the device (Mgmt > UI).", all: "All", companions: "Companions",
    repeaters: "Repeaters", rooms: "Rooms", sensors: "Sensors", hop: "hop", hops: "hops", direct1: "direct", read: "Mark all read", back: "Back",
    nopos: "No contact has a position.", advert: "Send advert", zero: "Zero hop", flood: "Flood", open: "Open device page",
    more: "{n} more: use the search", delivered: "Delivered", pending: "Pending", failed: "Not delivered", heard: "Last heard" },
  de: { chat: "Chat", contacts: "Kontakte", map: "Karte", settings: "Einstellungen", channels: "Kanäle", direct: "Direktnachrichten",
    none: "Noch kein MC-Term-Gerät. Unter Einstellungen > Geräte & Dienste hinzufügen.", pick: "Unterhaltung auswählen", empty: "Noch keine Nachrichten",
    write: "Nachricht", send: "Senden", search: "Suchen", offline: "Nicht verbunden", noaccess: "Senden ist aus: HA Access am Gerät steht auf Read.",
    nosettings: "Zum Ändern muss HA Access am Gerät auf Full stehen (Mgmt > UI).", all: "Alle", companions: "Companions",
    repeaters: "Repeater", rooms: "Räume", sensors: "Sensoren", hop: "Hop", hops: "Hops", direct1: "direkt", read: "Alle gelesen", back: "Zurück",
    nopos: "Kein Kontakt hat eine Position.", advert: "Advert senden", zero: "Zero Hop", flood: "Flood", open: "Geräteseite öffnen",
    more: "{n} weitere: Suche verwenden", delivered: "Zugestellt", pending: "Ausstehend", failed: "Nicht zugestellt", heard: "Zuletzt gehört" },
};
const CSS = `
:host{display:flex;flex-direction:column;height:100vh;height:100dvh;background:var(--primary-background-color);color:var(--primary-text-color);font-family:var(--ha-font-family-body,Roboto,sans-serif);font-size:14px}
*{box-sizing:border-box}
header{display:flex;align-items:center;gap:8px;height:var(--header-height,56px);padding:0 12px;background:var(--app-header-background-color,var(--primary-color));color:var(--app-header-text-color,#fff);flex:none}
header select{background:transparent;color:inherit;border:1px solid currentColor;border-radius:8px;padding:6px;font:inherit;max-width:45vw}
header select option{color:#000}
header .info{margin-left:auto;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
nav{display:flex;flex:none;background:var(--card-background-color);border-bottom:1px solid var(--divider-color);overflow-x:auto}
nav button{flex:1;padding:12px;background:none;border:0;border-bottom:2px solid transparent;color:var(--secondary-text-color);font:inherit;font-weight:500;cursor:pointer}
nav button.on{color:var(--primary-color);border-color:var(--primary-color)}
main{flex:1;min-height:0;display:flex}
.list{width:300px;flex:none;overflow-y:auto;border-right:1px solid var(--divider-color);background:var(--card-background-color)}
.sec{padding:12px 12px 4px;color:var(--secondary-text-color);font-size:12px;font-weight:500}
.row{display:flex;gap:8px;align-items:center;width:100%;text-align:left;padding:10px 12px;background:none;border:0;color:inherit;font:inherit;cursor:pointer}
.row:hover,.row.on{background:var(--secondary-background-color)}
.row .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.row small,.meta{color:var(--secondary-text-color);font-size:12px}
.badge{background:var(--primary-color);color:var(--text-primary-color,#fff);border-radius:10px;padding:1px 7px;font-size:12px}
.chat{flex:1;min-width:0;display:flex;flex-direction:column}
.title{padding:10px 12px;border-bottom:1px solid var(--divider-color);font-weight:500;display:flex;gap:8px;align-items:center}
.msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:6px}
.msg{max-width:min(80%,640px);align-self:flex-start;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:12px;padding:6px 10px;overflow-wrap:anywhere;white-space:pre-wrap}
.msg.out{align-self:flex-end;background:var(--primary-color);color:var(--text-primary-color,#fff);border-color:transparent}
.msg.out .meta{color:inherit;opacity:.8}
.msg b{display:block;font-size:12px;color:var(--primary-color)}
form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--divider-color);background:var(--card-background-color)}
input,.set select,.bar select{background:var(--secondary-background-color);color:inherit;border:1px solid var(--divider-color);border-radius:8px;padding:9px;font:inherit;min-width:0}
form input{flex:1}
.btn{background:var(--primary-color);color:var(--text-primary-color,#fff);border:0;border-radius:8px;padding:9px 16px;font:inherit;cursor:pointer}
.btn:disabled{opacity:.4;cursor:default}
.page{flex:1;min-width:0;overflow-y:auto;padding:12px}
.card{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:12px;max-width:760px;margin:0 auto 12px;overflow:hidden}
.set{display:flex;align-items:center;gap:12px;padding:10px 12px;border-bottom:1px solid var(--divider-color)}
.set:last-child{border:0}.set span:first-child{flex:1}.set input[type=number]{width:110px}
.bar{display:flex;gap:8px;max-width:760px;margin:0 auto 12px;flex-wrap:wrap}.bar input{flex:1 1 160px}
.hint{padding:24px;text-align:center;color:var(--secondary-text-color);margin:auto}
.err{background:var(--error-color,#c00);color:#fff;padding:8px 12px;flex:none}
#map{flex:1;min-width:0;z-index:0}
.back,.menu{display:none;background:none;border:0;color:inherit;font-size:20px;cursor:pointer;padding:4px 8px}
@media(max-width:760px){.list{width:100%;border:0}.menu{display:block}.back{display:block}main.open .list{display:none}main:not(.open) .chat{display:none}header .info{display:none}}
`;
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.filter((k) => k != null));
  return e;
};
const TYPE = { 1: "companions", 2: "repeaters", 3: "rooms", 4: "sensors" };

class McTermPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.tab = "chat"; this.boards = []; this.history = new Map(); this.sel = null; this.query = ""; this.type = 0; this.drafts = {};
  }
  set hass(h) { const first = !this._hass; this._hass = h; if (first) this.start(); }
  set narrow(v) { this._narrow = v; }
  t(k) { return (T[(this._hass?.language || "en").slice(0, 2)] || T.en)[k]; }
  ws(type, data = {}) { return this._hass.connection.sendMessagePromise({ type: "mcterm/" + type, ...data }); }
  get board() { return this.boards.find((b) => b.entry_id === this.entry); }

  async start() {
    this.head = el("header"); this.nav = el("nav"); this.err = el("div", { className: "err", hidden: true, onclick: () => (this.err.hidden = true) }); this.main = el("main");
    this.shadowRoot.append(el("link", { rel: "stylesheet", href: "/mcterm_static/leaflet.css" }), el("style", { textContent: CSS }), this.head, this.nav, this.err, this.main);
    await this.load();
  }
  connectedCallback() { if (this._hass && this.head && !this.unsub) this.load(); }
  disconnectedCallback() { this.unsub?.(); this.unsub = null; }
  async load() {
    try {
      this.boards = await this.ws("boards");
      if (!this.board) this.entry = (this.boards.find((b) => b.entry_id === localStorage.mctermBoard) || this.boards[0])?.entry_id;
      this.unsub?.(); this.unsub = null;
      if (this.entry) {
        this.unsub = await this._hass.connection.subscribeMessage((e) => this.event(e), { type: "mcterm/subscribe", entry_id: this.entry });
        this.history = new Map((await this.ws("messages", { entry_id: this.entry })).map((m) => [m.id, m]));
      }
    } catch (e) { this.fail(e); }
    this.render();
  }
  fail(e) { this.err.textContent = e?.message || String(e); this.err.hidden = false; }
  async act(type, data) { try { await this.ws(type, { entry_id: this.entry, ...data }); this.err.hidden = true; return true; } catch (e) { this.fail(e); return false; } }

  event(e) {
    if (e.type === "messages") {
      for (const m of e.messages) this.history.set(m.id, m);
      if (this.tab === "chat") { this.renderList(); if (this.sel && e.messages.some((m) => this.of(m))) this.renderMsgs(); }
      return;
    }
    if (e.type === "deleted") { this.history.delete(e.id); if (this.tab === "chat") { this.renderList(); this.renderMsgs(); } return; }
    if (e.type === "status") { Object.assign(this.board, e, { type: undefined }); this.renderHead(); return; }
    const old = this.board;
    this.boards[this.boards.indexOf(old)] = e.board;
    this.renderHead();
    const structural = old.connected !== e.board.connected || old.access !== e.board.access;
    if (this.tab === "chat") { this.renderList(); if (structural) this.renderChat(); }
    else if (this.tab === "contacts" && (structural || e.what.includes("contacts"))) this.renderContacts();
    else if (this.tab === "map" && e.what.includes("contacts")) this.markers();
    else if (this.tab === "settings" && (structural || e.what.includes("settings")) && !this.shadowRoot.activeElement?.closest?.(".set")) this.renderSettings();
  }

  render() { this.renderHead(); this.renderNav(); this.renderMain(); }
  renderHead() {
    const b = this.board;
    const pick = el("select", { onchange: (e) => { localStorage.mctermBoard = this.entry = e.target.value; this.sel = null; this.load(); } },
      ...this.boards.map((x) => el("option", { value: x.entry_id, textContent: x.name, selected: x.entry_id === this.entry })));
    const menu = el("button", { className: "menu", textContent: "☰", onclick: () => this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })) });
    const info = b && (b.connected ? [b.battery != null ? b.battery + " %" : "", b.version].filter(Boolean).join(" · ") : this.t("offline"));
    this.head.replaceChildren(menu, el("b", { textContent: "MC-Term" }), ...(b ? [pick, el("span", { className: "info", textContent: info })] : []));
  }
  renderNav() {
    this.nav.replaceChildren(...(this.board ? ["chat", "contacts", "map", "settings"] : []).map((k) =>
      el("button", { className: this.tab === k ? "on" : "", textContent: this.t(k), onclick: () => { this.tab = k; this.render(); } })));
  }
  renderMain() {
    this.lmap?.remove(); this.lmap = null; this.main.className = "";
    if (!this.board) return this.main.replaceChildren(el("div", { className: "hint", textContent: this.t("none") }));
    if (this.tab === "chat") {
      this.list = el("div", { className: "list" }); this.chat = el("div", { className: "chat" });
      this.main.replaceChildren(this.list, this.chat); this.renderList(); this.renderChat();
    } else if (this.tab === "contacts") { this.page = el("div", { className: "page" }); this.main.replaceChildren(this.page); this.renderContacts(); }
    else if (this.tab === "map") this.renderMap();
    else { this.page = el("div", { className: "page" }); this.main.replaceChildren(this.page); this.renderSettings(); }
  }

  // --- chat ---
  of(m) { return this.sel && m.kind === this.sel.kind && m.key === this.sel.key; }
  conversations() {
    const by = new Map();
    for (const m of this.history.values()) {
      const id = m.kind + "|" + m.key, c = by.get(id) || { kind: m.kind, key: m.key, title: m.title, unread: 0, last: 0 };
      c.unread += m.unread ? 1 : 0; if (m.when >= c.last) { c.last = m.when; c.title = m.title; } by.set(id, c);
    }
    return by;
  }
  renderList() {
    const by = this.conversations(), b = this.board;
    const row = (c) => el("button", { className: "row" + (this.sel?.kind === c.kind && this.sel?.key === c.key ? " on" : ""), onclick: () => this.open(c) },
      el("span", { className: "n", textContent: c.title }), c.unread ? el("span", { className: "badge", textContent: c.unread }) : null);
    const names = new Set(b.channels.map((c) => c.name));
    const chans = [...b.channels.map((c) => ({ unread: 0, ...by.get("channel|" + c.name), kind: "channel", key: c.name, title: (c.private ? "🔒 " : "") + c.name })),
      ...[...by.values()].filter((c) => c.kind === "channel" && !names.has(c.key))];
    const dms = [...by.values()].filter((c) => c.kind === "dm").sort((x, y) => y.last - x.last);
    if (this.sel?.kind === "dm" && !dms.some((c) => c.key === this.sel.key)) dms.unshift({ ...this.sel, unread: 0 });
    const any = [...by.values()].some((c) => c.unread) && b.access >= 1 && b.connected;
    const top = this.list.scrollTop;
    this.list.replaceChildren(el("div", { className: "sec", textContent: this.t("channels") }), ...chans.map(row),
      el("div", { className: "sec", textContent: this.t("direct") }), ...dms.map(row),
      ...(any ? [el("button", { className: "row", onclick: () => this.act("read", { kind: "all" }) }, el("small", { textContent: this.t("read") }))] : []));
    this.list.scrollTop = top;
  }
  open(c) { this.sel = { kind: c.kind, key: c.key, title: c.title }; this.renderList(); this.renderChat(); }
  renderChat() {
    this.main.classList.toggle("open", !!this.sel);
    if (!this.sel) return this.chat.replaceChildren(el("div", { className: "hint", textContent: this.t("pick") }));
    const b = this.board, id = this.sel.kind + this.sel.key, ok = b.connected && b.access >= 1;
    const input = el("input", { placeholder: ok ? this.t("write") : b.connected ? this.t("noaccess") : this.t("offline"), disabled: !ok, value: this.drafts[id] || "", autocomplete: "off",
      oninput: () => { this.drafts[id] = input.value; count(); } });
    const left = el("span", { className: "meta" }), send = el("button", { className: "btn", textContent: this.t("send") });
    const count = () => { const n = new TextEncoder().encode(input.value.trim()).length; left.textContent = n ? n + "/" + b.max_text : ""; send.disabled = !ok || !n || n > b.max_text; };
    const form = el("form", { onsubmit: async (e) => {
      e.preventDefault(); if (send.disabled) return; send.disabled = true;
      if (await this.act("send", { kind: this.sel.kind, key: this.sel.key, text: input.value })) { input.value = ""; delete this.drafts[id]; }
      count(); input.focus();
    } }, input, left, send);
    left.style.alignSelf = "center"; count();
    this.msgs = el("div", { className: "msgs" });
    this.chat.replaceChildren(el("div", { className: "title" }, el("button", { className: "back", textContent: "‹", title: this.t("back"), onclick: () => { this.sel = null; this.renderList(); this.renderChat(); } }), el("span", { textContent: this.sel.title })), this.msgs, form);
    this.renderMsgs(true);
  }
  renderMsgs(jump) {
    if (!this.sel || !this.msgs) return;
    const box = this.msgs, end = jump || box.scrollHeight - box.scrollTop - box.clientHeight < 60, top = box.scrollTop;
    const rows = [...this.history.values()].filter((m) => this.of(m)).sort((a, b) => a.when - b.when).slice(-300);
    const lang = this._hass.language, today = new Date().toDateString();
    const state = { Delivered: "delivered", Pending: "pending", "Not delivered": "failed" };
    box.replaceChildren(...(rows.length ? rows.map((m) => {
      const d = new Date(m.when * 1000);
      const meta = [d.toLocaleString(lang, d.toDateString() === today ? { timeStyle: "short" } : { dateStyle: "short", timeStyle: "short" }),
        !m.out && m.hops >= 0 && m.hops != null ? (m.hops ? m.hops + " " + this.t(m.hops === 1 ? "hop" : "hops") : this.t("direct1")) : "", m.out && state[m.delivery] ? this.t(state[m.delivery]) : ""].filter(Boolean).join(" · ");
      return el("div", { className: "msg" + (m.out ? " out" : "") }, !m.out && m.kind === "channel" && m.sender ? el("b", { textContent: m.sender }) : null, document.createTextNode(m.text), el("div", { className: "meta", textContent: meta }));
    }) : [el("div", { className: "hint", textContent: this.t("empty") })]));
    box.scrollTop = end ? box.scrollHeight : top;
    if (rows.some((m) => m.unread) && this.board.connected && this.board.access >= 1 && document.visibilityState === "visible") this.act("read", { kind: this.sel.kind, key: this.sel.key });
  }

  // --- contacts ---
  renderContacts() {
    const list = el("div", { className: "card" });
    const fill = () => {
      const q = this.query.toLowerCase();
      const rows = this.board.contacts.filter((c) => (!this.type || c.type === this.type) && (!q || (c.name || "").toLowerCase().includes(q) || c.pubKey.toLowerCase().startsWith(q)))
        .sort((a, b) => (b.favorite || 0) - (a.favorite || 0) || (b.lastmod || 0) - (a.lastmod || 0));
      const rtf = new Intl.RelativeTimeFormat(this._hass.language, { numeric: "auto" });
      const ago = (s) => { const d = s - Date.now() / 1000; return Math.abs(d) < 3600 ? rtf.format(Math.round(d / 60), "minute") : Math.abs(d) < 86400 ? rtf.format(Math.round(d / 3600), "hour") : rtf.format(Math.round(d / 86400), "day"); };
      list.replaceChildren(...rows.slice(0, 200).map((c) => el("button", { className: "row", style: c.type === 1 ? "" : "cursor:default", onclick: () => {
        if (c.type !== 1) return;
        this.tab = "chat"; this.sel = { kind: "dm", key: c.pubKey.slice(0, 16).toLowerCase(), title: c.name }; this.render();
      } }, el("span", { className: "n", textContent: (c.favorite ? "★ " : "") + (c.name || c.pubKey.slice(0, 12)) }), el("small", { textContent: this.t(TYPE[c.type]) || c.typeText || "" }), el("small", { title: this.t("heard"), textContent: c.lastmod ? ago(c.lastmod) : "" }))),
        ...(rows.length > 200 ? [el("div", { className: "hint", textContent: this.t("more").replace("{n}", rows.length - 200) })] : []));
    };
    if (this.page.querySelector(".bar") && this.shadowRoot.activeElement?.tagName === "INPUT") { this.page.querySelector(".card").replaceWith(list); this.fillContacts = fill; return fill(); }
    this.fillContacts = fill;
    const types = el("select", { onchange: (e) => { this.type = +e.target.value; this.fillContacts(); } }, ...[0, 1, 2, 3, 4].map((n) => el("option", { value: n, textContent: this.t(TYPE[n] || "all"), selected: n === this.type })));
    this.page.replaceChildren(el("div", { className: "bar" }, el("input", { placeholder: this.t("search"), value: this.query, oninput: (e) => { this.query = e.target.value; this.fillContacts(); } }), types), list);
    fill();
  }

  // --- map ---
  async renderMap() {
    const box = el("div", { id: "map" }); this.main.replaceChildren(box);
    if (!window.L) await new Promise((ok) => document.head.append(el("script", { src: "/mcterm_static/leaflet.js", onload: ok, onerror: ok })));
    if (!window.L || !box.isConnected) return;
    this.lmap = L.map(box, { preferCanvas: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, referrerPolicy: "origin", attribution: "© OpenStreetMap contributors" }).addTo(this.lmap);
    this.layer = L.layerGroup().addTo(this.lmap);
    const pts = this.markers();
    if (this.board.position) this.lmap.setView(this.board.position, 11);
    else if (pts.length) this.lmap.fitBounds(pts, { maxZoom: 12, padding: [20, 20] });
    else this.lmap.setView([this._hass.config.latitude, this._hass.config.longitude], 9);
    if (!pts.length && !this.board.position) this.fail(this.t("nopos"));
  }
  markers() {
    if (!this.lmap) return [];
    this.layer.clearLayers(); const pts = [];
    const color = { 1: "#2e7d32", 2: "#1565c0", 3: "#6a1b9a", 4: "#ef6c00" };
    const add = (p, name, sub, c, r) => { pts.push(p); L.circleMarker(p, { radius: r, color: "#fff", weight: 1.5, fillColor: c, fillOpacity: 0.9 }).bindPopup(el("div", {}, el("b", { textContent: name }), el("div", { textContent: sub }))).addTo(this.layer); };
    for (const c of this.board.contacts) {
      const p = String(c.gps || "").split(",").map(Number);
      if (p.length === 2 && p.every(Number.isFinite) && (p[0] || p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180) add(p, c.name || c.pubKey.slice(0, 12), this.t(TYPE[c.type]) || "", color[c.type] || "#555", 7);
    }
    if (this.board.position) add(this.board.position, this.board.name, "", "#c62828", 9);
    return pts;
  }

  // --- settings ---
  renderSettings() {
    const b = this.board, ok = b.connected && b.access >= 2;
    const set = (s, v) => this.act("set", { key: s.key, value: v }).then((done) => done || this.renderSettings());
    const ctl = (s) => s.type === "switch" ? el("input", { type: "checkbox", checked: !!s.value, disabled: !ok, onchange: (e) => set(s, e.target.checked ? 1 : 0) })
      : s.type === "select" ? el("select", { disabled: !ok, onchange: (e) => set(s, +e.target.value) }, ...(s.options.some((o) => o[0] === s.value) ? s.options : [[s.value, s.value + s.unit], ...s.options]).map((o) => el("option", { value: o[0], textContent: o[1], selected: o[0] === s.value })))
      : el("input", { type: "number", min: s.low, max: s.high, step: s.step, value: s.value ?? "", disabled: !ok, onchange: (e) => { if (e.target.value !== "" && e.target.checkValidity()) set(s, Math.round(+e.target.value)); else e.target.value = s.value; } });
    this.page.replaceChildren(
      ...(ok ? [] : [el("div", { className: "bar" }, el("span", { className: "meta", textContent: b.connected ? this.t("nosettings") : this.t("offline") }))]),
      el("div", { className: "bar", style: "align-items:center" }, el("span", { textContent: this.t("advert") }), el("button", { className: "btn", disabled: !ok, textContent: this.t("zero"), onclick: () => this.act("advert", { flood: false }) }), el("button", { className: "btn", disabled: !ok, textContent: this.t("flood"), onclick: () => this.act("advert", { flood: true }) }),
        el("a", { href: "http://" + b.host, target: "_blank", rel: "noreferrer", textContent: this.t("open"), style: "margin-left:auto;color:var(--primary-color)" })),
      el("div", { className: "card" }, ...b.settings.map((s) => el("div", { className: "set" }, el("span", { textContent: s.label }), ctl(s), s.unit && s.type === "number" ? el("span", { className: "meta", textContent: s.unit }) : null))));
  }
}
customElements.define("mcterm-panel", McTermPanel);
