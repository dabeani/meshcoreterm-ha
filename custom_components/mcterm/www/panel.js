// MC-Term page and dashboard card for Home Assistant: chat, contacts, map, settings. Plain web component, no build step.
// Names and texts come from the radio: they are only ever set as text, never as HTML.
const T = {
  en: { chat: "Chat", contacts: "Contacts", map: "Map", settings: "Settings", channels: "Channels", direct: "Direct messages",
    none: "No MC-Term device yet. Add it under Settings > Devices & services.", noshare: "No MC-Term device is shared with you. An administrator can change that in the settings of the MC-Term page.",
    pick: "Select a conversation", empty: "No messages yet", write: "Message", send: "Send", search: "Search", offline: "Not connected", online: "Connected",
    noaccess: "Sending is off: HA Access on the device is Read.", readonly: "Read only: an administrator can allow writing.",
    nosettings: "Changing settings needs HA Access = Full on the device (Mgmt > UI).", all: "All", companions: "Companions",
    repeaters: "Repeaters", rooms: "Rooms", sensors: "Sensors", hop: "hop", hops: "hops", direct1: "direct", read: "Mark all read", back: "Back",
    nopos: "No contact has a position.", advert: "Send advert", zero: "Zero hop", flood: "Flood", open: "Open device page", reply: "Reply", newest: "Newest messages", older: "Show older messages", unread: "New messages",
    today: "Today", yesterday: "Yesterday", you: "You", nothing: "Nothing found",
    more: "{n} more: use the search", delivered: "Delivered", pending: "Pending", failed: "Not delivered", heard: "Last heard", menu: "Menu", device: "Device",
    keep: "Messages to keep", keepHint: "In Home Assistant, for this device. The oldest go first. A name keeps its colour as long as one of its messages is kept.",
    share: "Who may use this page", shareHint: "Direct messages are included. Settings stay with administrators.", admin: "Administrators only", shareread: "All users, read only", sharewrite: "All users, read and write" },
  de: { chat: "Chat", contacts: "Kontakte", map: "Karte", settings: "Einstellungen", channels: "Kanäle", direct: "Direktnachrichten",
    none: "Noch kein MC-Term-Gerät. Unter Einstellungen > Geräte & Dienste hinzufügen.", noshare: "Kein MC-Term-Gerät ist für dich freigegeben. Ein Administrator kann das in den Einstellungen der MC-Term-Seite ändern.",
    pick: "Unterhaltung auswählen", empty: "Noch keine Nachrichten", write: "Nachricht", send: "Senden", search: "Suchen", offline: "Nicht verbunden", online: "Verbunden",
    noaccess: "Senden ist aus: HA Access am Gerät steht auf Read.", readonly: "Nur lesen: Ein Administrator kann das Schreiben erlauben.",
    nosettings: "Zum Ändern muss HA Access am Gerät auf Full stehen (Mgmt > UI).", all: "Alle", companions: "Companions",
    repeaters: "Repeater", rooms: "Räume", sensors: "Sensoren", hop: "Hop", hops: "Hops", direct1: "direkt", read: "Alle gelesen", back: "Zurück",
    nopos: "Kein Kontakt hat eine Position.", advert: "Advert senden", zero: "Zero Hop", flood: "Flood", open: "Geräteseite öffnen", reply: "Antworten", newest: "Neueste Nachrichten", older: "Ältere Nachrichten zeigen", unread: "Neue Nachrichten",
    today: "Heute", yesterday: "Gestern", you: "Du", nothing: "Nichts gefunden",
    more: "{n} weitere: Suche verwenden", delivered: "Zugestellt", pending: "Ausstehend", failed: "Nicht zugestellt", heard: "Zuletzt gehört", menu: "Menü", device: "Gerät",
    keep: "Nachrichten behalten", keepHint: "In Home Assistant, für dieses Gerät. Die ältesten fallen zuerst weg. Ein Name behält seine Farbe, solange eine seiner Nachrichten da ist.",
    share: "Wer diese Seite nutzen darf", shareHint: "Direktnachrichten sind eingeschlossen. Einstellungen bleiben bei den Administratoren.", admin: "Nur Administratoren", shareread: "Alle Benutzer, nur lesen", sharewrite: "Alle Benutzer, lesen und schreiben" },
};
const CSS = `
:host{display:block;height:100vh;height:100dvh;color:var(--primary-text-color);font-family:var(--ha-font-family-body,Roboto,sans-serif);font-size:14px;line-height:1.4;--line:var(--divider-color);--soft:var(--secondary-text-color);--panel:var(--card-background-color);--tint:.13;--name:.5;--mid:.6}
:host([dark]){--tint:.2;--name:.8;--mid:.58}
:host([card]){border-radius:var(--ha-card-border-radius,12px);border:1px solid var(--line);overflow:hidden}
*{box-sizing:border-box}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer;background:none;border:0;padding:0}
:focus-visible{outline:2px solid var(--primary-color);outline-offset:-2px}
[hidden]{display:none!important}
::-webkit-scrollbar{width:8px}::-webkit-scrollbar-thumb{background:var(--line);border-radius:8px}
.app{container-type:inline-size;height:100%;display:flex;flex-direction:column;background:var(--primary-background-color)}
header{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 16px;background:var(--panel);border-bottom:1px solid var(--line);flex:none}
.ibtn{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:none;color:var(--soft)}
.ibtn:hover{background:var(--secondary-background-color);color:var(--primary-text-color)}
.dev{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 0}
.logo{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;flex:none;color:#fff;background:linear-gradient(135deg,var(--primary-color),oklch(.55 .2 290))}
.dev select{appearance:none;background:none;border:0;font-weight:600;font-size:16px;padding:0;max-width:220px;text-overflow:ellipsis;cursor:pointer}
.dev select option{color:var(--primary-text-color);background:var(--panel)}
.dev select:disabled{opacity:1;cursor:default}
.state{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--soft);white-space:nowrap}
.dot{width:8px;height:8px;border-radius:50%;background:var(--error-color,#d33)}.dot.on{background:var(--success-color,#2e9e5b);box-shadow:0 0 0 3px oklch(.7 .15 150/.22)}
nav{display:flex;gap:4px;padding:4px;border-radius:14px;background:var(--secondary-background-color);flex:none}
nav button{display:flex;align-items:center;justify-content:center;gap:8px;padding:7px 16px;border-radius:10px;color:var(--soft);font-weight:500;transition:.15s}
nav button.on{background:var(--panel);color:var(--primary-color);box-shadow:0 1px 4px #0003}
nav ha-icon{--mdc-icon-size:18px;display:flex}
.info{flex:1 1 0;display:flex;justify-content:flex-end;gap:8px;min-width:0}
.pill{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:99px;background:var(--secondary-background-color);font-size:12px;color:var(--soft);white-space:nowrap;--mdc-icon-size:16px}
.info .ver{overflow:hidden;text-overflow:ellipsis;display:block}
main{flex:1;min-height:0;display:flex}
.list{width:320px;flex:none;display:flex;flex-direction:column;border-right:1px solid var(--line);background:var(--panel)}
.scroll{flex:1;overflow-y:auto;padding:0 8px 12px}
.find{display:flex;align-items:center;gap:4px;padding:12px 12px 4px}
.field{flex:1;display:flex;align-items:center;gap:8px;min-width:0;padding:0 12px;height:40px;border-radius:12px;background:var(--secondary-background-color);color:var(--soft);--mdc-icon-size:18px}
.field input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--primary-text-color)}
.field:focus-within{box-shadow:0 0 0 2px var(--primary-color)}
.sec{padding:14px 10px 6px;color:var(--soft);font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.row{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:8px 10px;border-radius:14px;margin-bottom:2px}
.row:hover{background:var(--secondary-background-color)}
.row.on{background:color-mix(in oklab,var(--primary-color) 18%,transparent)}
.row .n{flex:1;min-width:0}.row .n>*{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.row b{font-weight:500}.row.new b{font-weight:700}
.row small{color:var(--soft);font-size:12px}
.row .r{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none}
.badge{background:var(--primary-color);color:var(--text-primary-color,#fff);border-radius:99px;min-width:20px;text-align:center;padding:1px 6px;font-size:11px;font-weight:700}
.av{width:38px;height:38px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:13px;font-weight:600;color:var(--soft);background:var(--secondary-background-color);--mdc-icon-size:19px;overflow:hidden}
.av.sq{border-radius:12px}
.c.av{color:#fff;background:linear-gradient(140deg,oklch(calc(var(--mid) + .06 + var(--d)) .15 var(--h)),oklch(calc(var(--mid) - .06 + var(--d)) .16 calc(var(--h) + 24)))}
.chat{flex:1;min-width:0;display:flex;flex-direction:column;position:relative}
.title{min-height:56px;padding:8px 16px;border-bottom:1px solid var(--line);background:var(--panel);display:flex;gap:12px;align-items:center}
.title div{min-width:0}.title b{display:block;font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.title small{color:var(--soft)}
.msgs{flex:1;overflow-y:auto;padding:12px 16px 16px;display:flex;flex-direction:column}
.day{align-self:center;margin:14px 0 6px;padding:3px 12px;border-radius:99px;font-size:12px;font-weight:500;color:var(--soft);background:var(--secondary-background-color)}
.fresh{display:flex;align-items:center;gap:12px;margin:12px 0 4px;color:var(--primary-color);font-size:12px;font-weight:600}.fresh:before,.fresh:after{content:"";flex:1;height:1px;background:currentColor;opacity:.4}
.m{display:flex;gap:10px;align-items:flex-end;margin-top:12px;max-width:min(86%,720px);align-self:flex-start}
.m.cont{margin-top:3px}
.m .av{width:34px;height:34px;font-size:12px}.m .gap{width:34px;flex:none}
.m.out{align-self:flex-end;flex-direction:row-reverse}
.bub{min-width:0;padding:8px 13px 6px;border-radius:18px;overflow-wrap:anywhere;background:var(--panel);border:1px solid var(--line)}
.c .bub{background:linear-gradient(oklch(.6 .15 var(--h)/var(--tint)),oklch(.6 .15 var(--h)/var(--tint))),var(--panel);border-color:oklch(.6 .15 var(--h)/.28)}
.m.last .bub{border-bottom-left-radius:6px}.m.out.last .bub{border-bottom-left-radius:18px;border-bottom-right-radius:6px}
.out .bub{color:var(--text-primary-color,#fff);border-color:transparent;background:linear-gradient(135deg,var(--primary-color),color-mix(in oklab,var(--primary-color) 72%,oklch(.5 .2 290)))}
.me .bub{box-shadow:0 0 0 2px var(--primary-color)}
.who{font-size:13px;font-weight:600;color:oklch(calc(var(--name) + var(--d)) .15 var(--h))}
.txt{white-space:pre-wrap}.txt.big{font-size:32px;line-height:1.25}
.txt a{color:inherit;text-decoration:underline}
.at{font-weight:600;padding:0 5px;border-radius:7px;background:var(--secondary-background-color)}
.at.c{color:oklch(calc(var(--name) + var(--d)) .15 var(--h));background:oklch(.6 .15 var(--h)/.18)}
.out .at{color:inherit;background:#ffffff33}
.meta{display:flex;align-items:center;gap:4px;font-size:11px;color:var(--soft);margin-top:2px;--mdc-icon-size:13px}.meta ha-icon{display:flex}
.out .meta{color:inherit;opacity:.85;justify-content:flex-end}
.rep{align-self:center;opacity:0;width:32px;height:32px;--mdc-icon-size:18px;transition:opacity .15s}
.m:hover .rep,.rep:focus-visible{opacity:1}
.down{position:absolute;right:20px;bottom:84px;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--panel);border:1px solid var(--line);box-shadow:0 4px 14px #0004;color:var(--primary-color)}
form{display:flex;gap:10px;align-items:flex-end;padding:12px 16px;border-top:1px solid var(--line);background:var(--panel)}
.comp{flex:1;min-width:0;display:flex;align-items:flex-end;gap:8px;border-radius:22px;background:var(--secondary-background-color);padding:0 14px}
.comp:focus-within{box-shadow:0 0 0 2px var(--primary-color)}
textarea{flex:1;min-width:0;resize:none;background:none;border:0;outline:0;padding:11px 0;max-height:120px;line-height:22px;height:44px}
.cnt{font-size:11px;color:var(--soft);padding-bottom:14px}.cnt.over{color:var(--error-color,#d33);font-weight:700}
.send{width:44px;height:44px;border-radius:50%;flex:none;display:grid;place-items:center;color:var(--text-primary-color,#fff);background:var(--primary-color);--mdc-icon-size:20px;transition:.15s}
.send:disabled{opacity:.35;cursor:default}
.page{flex:1;min-width:0;overflow-y:auto;padding:16px}.wrap{max-width:1100px;margin:0 auto}.wrap.slim{max-width:760px}
.bar{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}.bar .field{flex:1 1 220px;background:var(--panel);border:1px solid var(--line)}
.chip{padding:0 14px;height:40px;border-radius:12px;border:1px solid var(--line);background:var(--panel);color:var(--soft);font-weight:500}
.chip.on{background:var(--primary-color);border-color:transparent;color:var(--text-primary-color,#fff)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.grid .row{background:var(--panel);border:1px solid var(--line);padding:12px;margin:0;border-radius:16px}
.grid button.row:hover{border-color:var(--primary-color)}
.star{color:#f5a623;--mdc-icon-size:18px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:18px;margin-bottom:16px;overflow:hidden}
.card h3{margin:0;padding:16px 18px 6px;font-size:15px;font-weight:600}
.set{display:flex;align-items:center;gap:14px;padding:12px 18px;min-height:56px}.set+.set{border-top:1px solid var(--line)}
.set>span:first-child{flex:1;min-width:0}.set small{display:block;color:var(--soft);font-size:12px}
.set select,.set input[type=number]{background:var(--secondary-background-color);border:1px solid transparent;border-radius:10px;padding:9px 10px;max-width:260px}
.set select option{background:var(--panel)}
.set input[type=number]{width:104px}
.set input[type=checkbox]{appearance:none;width:44px;height:26px;border-radius:99px;background:var(--disabled-color,#999);position:relative;cursor:pointer;transition:.15s;flex:none;margin:0}
.set input[type=checkbox]:after{content:"";position:absolute;inset:3px auto 3px 3px;width:20px;border-radius:50%;background:#fff;transition:.15s}
.set input[type=checkbox]:checked{background:var(--primary-color)}.set input[type=checkbox]:checked:after{transform:translateX(18px)}
.set :disabled{opacity:.5;cursor:default}
.btn{background:var(--primary-color);color:var(--text-primary-color,#fff);border-radius:11px;padding:9px 16px;font-weight:500}.btn:disabled{opacity:.4;cursor:default}
.btn.sec2{background:var(--secondary-background-color);color:var(--primary-text-color)}
.hint{padding:24px;text-align:center;color:var(--soft);margin:auto;--mdc-icon-size:44px}.hint ha-icon{display:block;opacity:.5;margin:0 auto 10px}
.err{background:var(--error-color,#c00);color:#fff;padding:10px 16px;flex:none;cursor:pointer}
#map{flex:1;min-width:0;z-index:0}
:host([dark]) #map{background:#1b1d20}:host([dark]) #map .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.95) contrast(.9) saturate(.6)}
.back,.menu{display:none}
@container (max-width:1000px){.info .ver{display:none}nav button{padding:7px 12px}}
@container (max-width:760px){
header{flex-wrap:wrap;gap:8px;padding:8px 10px}.menu{display:grid}:host([card]) .menu{display:none}.dev{flex:1}.info{flex:none}
nav{order:5;width:100%}nav button{flex:1;padding:7px 4px;font-size:13px;gap:5px}
.list{width:100%;border:0}.back{display:grid;margin-left:-8px}main.open .list{display:none}main:not(.open) .chat{display:none}
.m{max-width:94%}.rep{display:none}.msgs{padding:8px 10px 12px}form{padding:8px 10px}.page{padding:12px 10px}.set{padding:12px 14px;flex-wrap:wrap}.title{padding:8px 12px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.filter((k) => k != null));
  return e;
};
const ic = (name) => el("ha-icon", { icon: "mdi:" + name });
const ibtn = (icon, title, onclick, cls = "") => el("button", { type: "button", className: "ibtn " + cls, title, ariaLabel: title, onclick }, ic(icon));
const TYPE = { 1: "companions", 2: "repeaters", 3: "rooms", 4: "sensors" };
const TYPE_ICON = { 1: "account", 2: "access-point", 3: "forum", 4: "thermometer" };
const TABS = { chat: "message-text", contacts: "account-group", map: "map", settings: "cog" };
const PAGE = 200;
// 24 hues; neighbours in number are far apart, neighbours in hue differ in brightness.
const tone = (n) => { const h = (n * 105) % 360; return `--h:${h};--d:${(h / 15) % 2 ? 0.05 : -0.04}`; };
const initials = (name) => {
  const w = String(name).replace(/[^\p{L}\p{N}\s_.-]/gu, " ").split(/[\s_.-]+/).filter(Boolean);
  if (!w.length) return [...String(name)][0] || "?";
  return (w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...w[0]].slice(0, 2).join("")).toUpperCase();
};
const batt = (p) => (p >= 95 ? "battery" : p < 10 ? "battery-outline" : "battery-" + Math.floor(p / 10) * 10);

class McTermPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.tab = "chat"; this.boards = []; this.history = new Map(); this.colors = new Map(); this.sel = null; this.query = ""; this.find = ""; this.type = 0; this.drafts = {};
  }
  set hass(h) { const first = !this._hass; this._hass = h; this.toggleAttribute("dark", !!h.themes?.darkMode); if (first) this.start(); }
  set narrow(v) { this._narrow = v; }
  get lang() { return this._hass?.locale?.language || this._hass?.language || "en"; }
  t(k) { return (T[(this._hass?.language || "en").slice(0, 2)] || T.en)[k]; }
  ws(type, data = {}) { return this._hass.connection.sendMessagePromise({ type: "mcterm/" + type, ...data }); }
  get board() { return this.boards.find((b) => b.entry_id === this.entry); }
  get canWrite() { const b = this.board; return b.connected && b.access >= 1 && b.write; }

  // --- dashboard card ---
  setConfig(c) { this.config = c; this.setAttribute("card", ""); this.style.height = (Number(c.height) || 600) + "px"; if (TABS[c.view]) this.tab = c.view; if (this.head) this.load(); }
  getCardSize() { return Math.ceil((Number(this.config?.height) || 600) / 50); }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }
  static getStubConfig() { return {}; }
  static getConfigForm() {
    return { schema: [{ name: "device", selector: { device: { integration: "mcterm" } } },
      { name: "view", selector: { select: { mode: "dropdown", options: Object.keys(TABS).map((k) => ({ value: k, label: T.en[k] })) } } },
      { name: "height", selector: { number: { min: 300, max: 1500, step: 10, mode: "box", unit_of_measurement: "px" } } }] };
  }

  async start() {
    this.head = el("header"); this.err = el("div", { className: "err", hidden: true, onclick: () => (this.err.hidden = true) }); this.main = el("main");
    this.shadowRoot.append(el("link", { rel: "stylesheet", href: "/mcterm_static/leaflet.css" }), el("style", { textContent: CSS }), el("div", { className: "app" }, this.head, this.err, this.main));
    // Reading on a wall display is not reading: messages are marked as read only after somebody used the page.
    this.shadowRoot.addEventListener("pointerdown", () => { if (!this.touched) { this.touched = true; this.markRead(); } });
    await this.load();
  }
  connectedCallback() { if (this._hass && this.head && !this.unsub) this.load(); }
  disconnectedCallback() { this.gen = (this.gen || 0) + 1; this.unsub?.(); this.unsub = null; }
  async load() {
    const gen = (this.gen = (this.gen || 0) + 1);
    try {
      this.boards = await this.ws("boards");
      const want = this.config?.device ? (b) => b.device_id === this.config.device : (b) => b.entry_id === localStorage.mctermBoard;
      if (!this.board) this.entry = (this.boards.find(want) || (this.config?.device ? null : this.boards[0]))?.entry_id;
      this.unsub?.(); this.unsub = null;
      if (this.entry) {
        const unsub = await this._hass.connection.subscribeMessage((e) => this.event(e), { type: "mcterm/subscribe", entry_id: this.entry });
        if (gen !== this.gen) return unsub();
        this.unsub = unsub;
        const rows = await this.ws("messages", { entry_id: this.entry });
        if (gen !== this.gen) return;
        this.history = new Map(rows.map((m) => [m.id, m])); this.learn(rows, true);
        if (!this.sel && this.offsetWidth > 760) {
          const last = [...this.conversations().values()].sort((a, b) => b.last.when - a.last.when)[0];
          if (last) this.choose(last);
        }
      }
    } catch (e) { this.fail(e); }
    this.render();
  }
  fail(e) { this.err.textContent = e?.message || String(e); this.err.hidden = false; }
  async act(type, data) { try { await this.ws(type, { entry_id: this.entry, ...data }); this.err.hidden = true; return true; } catch (e) { this.fail(e); return false; } }
  learn(rows, fresh) { if (fresh) this.colors = new Map(); for (const m of rows) if (m.color != null) this.colors.set(m.sender, m.color); }

  event(e) {
    if (e.type === "messages") {
      for (const m of e.messages) this.history.set(m.id, m);
      this.learn(e.messages);
      if (this.tab === "chat") { this.renderList(); if (this.sel && e.messages.some((m) => this.of(m))) this.renderMsgs(); }
      return;
    }
    if (e.type === "deleted") { for (const id of e.ids) this.history.delete(id); this.learn(this.history.values(), true); if (this.tab === "chat") { this.renderList(); this.renderMsgs(); } return; }
    const old = this.board;
    if (!old) return;
    if (e.type === "status") { Object.assign(old, e, { type: undefined }); this.renderHead(); return; }
    this.boards[this.boards.indexOf(old)] = e.board;
    const structural = ["connected", "access", "write", "admin"].some((k) => old[k] !== e.board[k]);
    this.renderHead();
    if (this.tab === "chat") { this.renderList(); if (structural) this.renderChat(); }
    else if (this.tab === "contacts" && (structural || e.what.includes("contacts"))) this.fill?.();
    else if (this.tab === "map" && e.what.includes("contacts")) this.markers();
    else if (this.tab === "settings" && (structural || e.what.includes("settings")) && !this.shadowRoot.activeElement?.closest?.(".set")) this.renderSettings();
  }

  render() { if (this.tab === "settings" && this.board && !this.board.admin) this.tab = "chat"; this.renderHead(); this.renderMain(); }
  renderHead() {
    const b = this.board;
    const menu = ibtn("menu", this.t("menu"), () => this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })), "menu");
    if (!b) return this.head.replaceChildren(menu, el("div", { className: "dev" }, el("span", { className: "logo" }, ic("radio-handheld")), el("b", { textContent: "MC-Term" })));
    const fixed = !!this.config?.device || this.boards.length < 2;
    const pick = el("select", { disabled: fixed, ariaLabel: this.t("device"), onchange: (e) => { localStorage.mctermBoard = this.entry = e.target.value; this.sel = null; this.load(); } },
      ...this.boards.map((x) => el("option", { value: x.entry_id, textContent: x.name, selected: x.entry_id === this.entry })));
    const tabs = Object.keys(TABS).filter((k) => k !== "settings" || b.admin).map((k) =>
      el("button", { type: "button", className: this.tab === k ? "on" : "", onclick: () => { this.tab = k; this.render(); } }, ic(TABS[k]), el("span", { textContent: this.t(k) })));
    this.head.replaceChildren(menu,
      el("div", { className: "dev" }, el("span", { className: "logo" }, ic("radio-handheld")), el("div", { style: "min-width:0" }, pick,
        el("div", { className: "state" }, el("span", { className: "dot" + (b.connected ? " on" : "") }), this.t(b.connected ? "online" : "offline")))),
      el("nav", {}, ...tabs),
      el("div", { className: "info" }, b.version ? el("span", { className: "pill ver", textContent: b.version }) : null,
        b.connected && b.battery != null ? el("span", { className: "pill" }, ic(batt(b.battery)), b.battery + " %") : null));
  }
  renderMain() {
    this.lmap?.remove(); this.lmap = null; this.fill = null; this.main.className = "";
    if (!this.board) return this.main.replaceChildren(el("div", { className: "hint" }, ic("radio-handheld"), this.t(this._hass.user?.is_admin ? "none" : "noshare")));
    if (this.tab === "chat") {
      this.rows = el("div", { className: "scroll" }); this.chat = el("div", { className: "chat" });
      this.allRead = ibtn("check-all", this.t("read"), () => this.act("read", { kind: "all" }));
      const find = el("input", { placeholder: this.t("search"), ariaLabel: this.t("search"), value: this.find, oninput: () => { this.find = find.value; this.renderList(); } });
      this.main.replaceChildren(el("div", { className: "list" }, el("div", { className: "find" }, el("label", { className: "field" }, ic("magnify"), find), this.allRead), this.rows), this.chat);
      this.renderList(); this.renderChat();
    } else if (this.tab === "contacts") this.renderContacts();
    else if (this.tab === "map") this.renderMap();
    else this.renderSettings();
  }

  // --- names and colours ---
  avatar(name, tag = "span", props = {}) {
    const c = this.colors.get(name);
    return el(tag, { className: "av" + (c != null ? " c" : ""), style: c != null ? tone(c) : "", textContent: initials(name), ...props });
  }
  text(m) {
    const plain = m.text.replace(/\s/g, "");
    const big = /\p{Extended_Pictographic}/u.test(plain) && [...plain].length <= 8 && !/[\p{L}\p{N}\p{P}]/u.test(plain);
    const box = el("div", { className: "txt" + (big ? " big" : "") });
    let at = 0;
    for (const hit of m.text.matchAll(/@\[([^\]]+)\]|https?:\/\/[^\s<>"]+/g)) {
      box.append(m.text.slice(at, hit.index)); at = hit.index + hit[0].length;
      const c = this.colors.get(hit[1]);
      box.append(hit[1] ? el("span", { className: "at" + (c != null ? " c" : ""), style: c != null ? tone(c) : "", textContent: "@" + hit[1] })
        : el("a", { href: hit[0], target: "_blank", rel: "noopener noreferrer", textContent: hit[0] }));
    }
    box.append(m.text.slice(at));
    return box;
  }
  day(d) {
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
    return days === 0 ? this.t("today") : days === 1 ? this.t("yesterday") : d.toLocaleDateString(this.lang, { weekday: "long", day: "numeric", month: "long" });
  }
  time(d) {
    const f = this._hass.locale?.time_format;
    return d.toLocaleTimeString(this.lang, { hour: "2-digit", minute: "2-digit", ...(f === "24" ? { hourCycle: "h23" } : f === "12" ? { hour12: true } : {}) });
  }

  // --- chat ---
  of(m) { return this.sel && m.kind === this.sel.kind && m.key === this.sel.key; }
  conversations() {
    const by = new Map();
    for (const m of this.history.values()) {
      const id = m.kind + "|" + m.key, c = by.get(id) || { kind: m.kind, key: m.key, title: m.title, unread: 0, last: m };
      c.unread += m.unread ? 1 : 0; if (m.when >= c.last.when) { c.last = m; c.title = m.title; } by.set(id, c);
    }
    return by;
  }
  renderList() {
    const by = this.conversations(), b = this.board, q = this.find.trim().toLowerCase(), today = new Date().toDateString();
    const row = (c) => {
      const m = c.last, d = m && new Date(m.when * 1000), dm = c.kind === "dm";
      return el("button", { type: "button", className: "row" + (this.sel?.kind === c.kind && this.sel?.key === c.key ? " on" : "") + (c.unread ? " new" : ""), onclick: () => this.open(c) },
        dm ? this.avatar(c.title) : el("span", { className: "av sq" }, ic(c.private ? "lock" : c.title === "Public" ? "earth" : "pound")),
        el("span", { className: "n" }, el("b", { textContent: dm ? c.title : c.title.replace(/^#/, "") }),
          el("small", { textContent: m ? (m.out ? this.t("you") + ": " : dm ? "" : m.sender ? m.sender + ": " : "") + m.text.replace(/@\[([^\]]+)\]/g, "@$1") : this.t("empty") })),
        el("span", { className: "r" }, m ? el("small", { textContent: d.toDateString() === today ? this.time(d) : d.toLocaleDateString(this.lang, { day: "numeric", month: "numeric" }) }) : null,
          c.unread ? el("span", { className: "badge", textContent: c.unread }) : null));
    };
    const names = new Set(b.channels.map((c) => c.name)), hit = (c) => !q || c.title.toLowerCase().includes(q);
    const chans = [...b.channels.map((c) => ({ unread: 0, ...by.get("channel|" + c.name), kind: "channel", key: c.name, title: c.name, private: c.private })),
      ...[...by.values()].filter((c) => c.kind === "channel" && !names.has(c.key))].filter(hit);
    const dms = [...by.values()].filter((c) => c.kind === "dm").sort((x, y) => y.last.when - x.last.when);
    if (this.sel?.kind === "dm" && !dms.some((c) => c.key === this.sel.key)) dms.unshift({ ...this.sel, unread: 0 });
    const people = dms.filter(hit), top = this.rows.scrollTop;
    this.allRead.hidden = !(this.canWrite && [...by.values()].some((c) => c.unread));
    this.rows.replaceChildren(...(chans.length ? [el("div", { className: "sec", textContent: this.t("channels") }), ...chans.map(row)] : []),
      ...(people.length ? [el("div", { className: "sec", textContent: this.t("direct") }), ...people.map(row)] : []),
      ...(chans.length + people.length ? [] : [el("div", { className: "hint", textContent: this.t("nothing") })]));
    this.rows.scrollTop = top;
  }
  choose(c) {
    this.sel = { kind: c.kind, key: c.key, title: c.title }; this.limit = PAGE;
    this.mark = [...this.history.values()].filter((m) => this.of(m) && m.unread).sort((a, b) => a.when - b.when)[0]?.id;
  }
  open(c) { this.touched = true; this.choose(c); this.renderList(); this.renderChat(); }
  renderChat() {
    this.main.classList.toggle("open", !!this.sel);
    if (!this.sel) { this.msgs = null; return this.chat.replaceChildren(el("div", { className: "hint" }, ic("message-text-outline"), this.t("pick"))); }
    const b = this.board, id = this.sel.kind + this.sel.key, ok = this.canWrite, dm = this.sel.kind === "dm";
    const input = (this.input = el("textarea", { rows: 1, placeholder: this.t(ok ? "write" : !b.connected ? "offline" : !b.write ? "readonly" : "noaccess"), ariaLabel: this.t("write"), disabled: !ok, value: this.drafts[id] || "",
      oninput: () => { this.drafts[id] = input.value; size(); },
      onkeydown: (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } } }));
    const left = el("span", { className: "cnt" }), send = el("button", { className: "send", title: this.t("send"), ariaLabel: this.t("send") }, ic("send"));
    const clean = () => input.value.replace(/\s*\n\s*/g, " ").trim();
    const size = (this.resize = () => {
      const n = new TextEncoder().encode(clean()).length;
      left.textContent = n ? n + "/" + b.max_text : ""; left.classList.toggle("over", n > b.max_text); send.disabled = !ok || !n || n > b.max_text;
      input.style.height = "44px"; if (input.scrollHeight > 46) input.style.height = Math.min(120, input.scrollHeight) + "px";
    });
    const form = el("form", { onsubmit: async (e) => {
      e.preventDefault(); if (send.disabled) return; send.disabled = true;
      if (await this.act("send", { kind: this.sel.kind, key: this.sel.key, text: clean() })) { input.value = ""; delete this.drafts[id]; this.mark = null; }
      size(); input.focus();
    } }, el("div", { className: "comp" }, input, left), send);
    const chan = b.channels.find((c) => !dm && c.name === this.sel.key);
    this.msgs = el("div", { className: "msgs", onscroll: () => (this.down.hidden = this.atEnd(200)) });
    this.down = el("button", { type: "button", className: "down", hidden: true, title: this.t("newest"), ariaLabel: this.t("newest"), onclick: () => this.msgs.scrollTo({ top: this.msgs.scrollHeight, behavior: "smooth" }) }, ic("chevron-down"));
    this.chat.replaceChildren(el("div", { className: "title" }, ibtn("arrow-left", this.t("back"), () => { this.sel = null; this.renderList(); this.renderChat(); }, "back"),
      dm ? this.avatar(this.sel.title) : el("span", { className: "av sq" }, ic(chan?.private ? "lock" : this.sel.key === "Public" ? "earth" : "pound")),
      el("div", {}, el("b", { textContent: dm ? this.sel.title : this.sel.title.replace(/^#/, "") }), chan?.scope ? el("small", { textContent: chan.scope }) : null)), this.msgs, this.down, form);
    size(); this.renderMsgs(true);
  }
  atEnd(slack) { const x = this.msgs; return x.scrollHeight - x.scrollTop - x.clientHeight < slack; }
  mention(name) {
    if (!this.canWrite) return;
    this.input.value = `@[${name}] ` + this.input.value.replace(/^@\[[^\]]*\] ?/, ""); this.input.oninput(); this.input.focus();
  }
  renderMsgs(jump) {
    if (!this.sel || !this.msgs) return;
    const box = this.msgs, end = jump || this.atEnd(60), top = box.scrollTop;
    const all = [...this.history.values()].filter((m) => this.of(m)).sort((a, b) => a.when - b.when), rows = all.slice(-(this.limit || PAGE));
    const state = { Delivered: ["check-all", "delivered"], Pending: ["clock-outline", "pending"], "Not delivered": ["alert-circle-outline", "failed"] };
    const dm = this.sel.kind === "dm", out = [], self = `@[${this.board.name}]`;
    const same = (a, b) => a && b && a.out === b.out && a.sender === b.sender && Math.abs(b.when - a.when) < 300 && new Date(a.when * 1000).toDateString() === new Date(b.when * 1000).toDateString();
    if (all.length > rows.length) out.push(el("button", { type: "button", className: "day", textContent: this.t("older"), onclick: () => { const h = box.scrollHeight; this.limit += PAGE; this.renderMsgs(); box.scrollTop = box.scrollHeight - h; } }));
    rows.forEach((m, i) => {
      const d = new Date(m.when * 1000), prev = rows[i - 1];
      if (!prev || new Date(prev.when * 1000).toDateString() !== d.toDateString()) out.push(el("div", { className: "day", textContent: this.day(d) }));
      if (m.id === this.mark) out.push(el("div", { className: "fresh", textContent: this.t("unread") }));
      const cont = same(prev, m) && m.id !== this.mark, last = !same(m, rows[i + 1]), color = m.out ? null : this.colors.get(m.sender);
      const s = m.out && state[m.delivery], hops = !m.out && m.hops != null && m.hops >= 0 ? (m.hops ? m.hops + " " + this.t(m.hops === 1 ? "hop" : "hops") : this.t("direct1")) : "";
      const meta = el("div", { className: "meta", title: d.toLocaleString(this.lang) }, this.time(d) + (hops ? " · " + hops : ""), s ? el("span", { title: this.t(s[1]) }, ic(s[0])) : null, s && s[1] === "failed" ? this.t("failed") : null);
      out.push(el("div", { className: "m" + (m.out ? " out" : "") + (cont ? " cont" : "") + (last ? " last" : "") + (color != null ? " c" : "") + (!m.out && m.text.includes(self) ? " me" : ""), style: color != null ? tone(color) : "" },
        m.out || dm ? null : last ? this.avatar(m.sender || "?", "button", { type: "button", title: this.t("reply") + ": " + m.sender, onclick: () => this.mention(m.sender) }) : el("span", { className: "gap" }),
        el("div", { className: "bub" }, !m.out && !dm && !cont && m.sender ? el("div", { className: "who", textContent: m.sender }) : null, this.text(m), meta),
        !m.out && !dm && m.sender && this.canWrite ? ibtn("reply", this.t("reply"), () => this.mention(m.sender), "rep") : null));
    });
    box.replaceChildren(...(rows.length ? out : [el("div", { className: "hint" }, ic("message-text-outline"), this.t("empty"))]));
    box.scrollTop = end ? box.scrollHeight : top;
    if (end && jump) requestAnimationFrame(() => (box.scrollTop = box.scrollHeight));
    this.down.hidden = this.atEnd(200);
    this.markRead();
  }
  markRead() {
    if (this.touched && this.tab === "chat" && this.sel && this.canWrite && document.visibilityState === "visible" && [...this.history.values()].some((m) => m.unread && this.of(m)))
      this.act("read", { kind: this.sel.kind, key: this.sel.key });
  }

  // --- contacts ---
  renderContacts() {
    const list = el("div", { className: "grid" }), rest = el("div", { className: "hint" }), chips = el("div", { className: "bar" });
    const find = el("input", { placeholder: this.t("search"), ariaLabel: this.t("search"), value: this.query, oninput: () => { this.query = find.value; this.fill(); } });
    const rtf = new Intl.RelativeTimeFormat(this.lang, { numeric: "auto" });
    const ago = (s) => { const d = s - Date.now() / 1000, a = Math.abs(d); return a < 3600 ? rtf.format(Math.round(d / 60), "minute") : a < 86400 ? rtf.format(Math.round(d / 3600), "hour") : rtf.format(Math.round(d / 86400), "day"); };
    const buttons = [0, 1, 2, 3, 4].map((n) => el("button", { type: "button", className: "chip", textContent: this.t(TYPE[n] || "all"), onclick: () => { this.type = n; this.fill(); } }));
    this.fill = () => {
      buttons.forEach((x, n) => x.classList.toggle("on", n === this.type));
      const q = this.query.trim().toLowerCase();
      const rows = this.board.contacts.filter((c) => (!this.type || c.type === this.type) && (!q || (c.name || "").toLowerCase().includes(q) || c.pubKey.toLowerCase().startsWith(q)))
        .sort((a, b) => (b.favorite || 0) - (a.favorite || 0) || (b.lastmod || 0) - (a.lastmod || 0));
      list.replaceChildren(...rows.slice(0, 200).map((c) => {
        const name = c.name || c.pubKey.slice(0, 12), chat = c.type === 1;
        return el(chat ? "button" : "div", { className: "row", onclick: chat ? () => {
          this.tab = "chat"; this.touched = true; this.choose({ kind: "dm", key: c.pubKey.slice(0, 16).toLowerCase(), title: name }); this.render();
        } : null }, chat ? this.avatar(name) : el("span", { className: "av sq" }, ic(TYPE_ICON[c.type] || "help")),
        el("span", { className: "n" }, el("b", { textContent: name }), el("small", { title: this.t("heard"), textContent: c.lastmod ? ago(c.lastmod) : c.typeText || "" })),
        c.favorite ? el("span", { className: "star" }, ic("star")) : null);
      }));
      rest.hidden = rows.length > 0 && rows.length <= 200;
      rest.textContent = rows.length ? this.t("more").replace("{n}", rows.length - 200) : this.t("nothing");
    };
    chips.append(el("label", { className: "field" }, ic("magnify"), find), ...buttons);
    this.main.replaceChildren(el("div", { className: "page" }, el("div", { className: "wrap" }, chips, list, rest)));
    this.fill();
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
    const color = { 1: "#2e9e5b", 2: "#2f7de1", 3: "#8e44c9", 4: "#ef6c00" };
    const add = (p, name, sub, c, r) => { pts.push(p); L.circleMarker(p, { radius: r, color: "#fff", weight: 2, fillColor: c, fillOpacity: 0.95 }).bindPopup(el("div", {}, el("b", { textContent: name }), el("div", { textContent: sub }))).addTo(this.layer); };
    for (const c of this.board.contacts) {
      const p = String(c.gps || "").split(",").map(Number);
      if (p.length === 2 && p.every(Number.isFinite) && (p[0] || p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180) add(p, c.name || c.pubKey.slice(0, 12), this.t(TYPE[c.type]) || "", color[c.type] || "#777", 7);
    }
    if (this.board.position) add(this.board.position, this.board.name, "", "#e0332e", 10);
    return pts;
  }

  // --- settings ---
  renderSettings() {
    const b = this.board, ok = b.connected && b.access >= 2;
    const again = (done) => done || this.renderSettings();
    const set = (s, v) => this.act("set", { key: s.key, value: v }).then(again), option = (o) => this.act("options", o).then(again);
    const drop = (value, options, on, disabled) => el("select", { disabled, onchange: (e) => on(e.target.value) }, ...options.map((o) => el("option", { value: o[0], textContent: o[1], selected: o[0] === value })));
    const number = (value, low, high, step, on, disabled) => el("input", { type: "number", min: low, max: high, step, value: value ?? "", disabled, onchange: (e) => { if (e.target.value !== "" && e.target.checkValidity()) on(Math.round(+e.target.value)); else { e.target.reportValidity(); e.target.value = value; } } });
    const ctl = (s) => s.type === "switch" ? el("input", { type: "checkbox", checked: !!s.value, disabled: !ok, onchange: (e) => set(s, e.target.checked ? 1 : 0) })
      : s.type === "select" ? drop(s.value, s.options.some((o) => o[0] === s.value) ? s.options : [[s.value, s.value + s.unit], ...s.options], (v) => set(s, +v), !ok)
      : number(s.value, s.low, s.high, s.step, (v) => set(s, v), !ok);
    const line = (label, hint, ...c) => el("div", { className: "set" }, el("span", {}, label, hint ? el("small", { textContent: hint }) : null), ...c);
    this.main.replaceChildren(el("div", { className: "page" }, el("div", { className: "wrap slim" },
      el("div", { className: "card" }, el("h3", { textContent: "Home Assistant" }),
        line(this.t("keep"), this.t("keepHint"), number(b.keep, ...b.keep_range, 1, (v) => option({ keep_messages: v }))),
        line(this.t("share"), this.t("shareHint"), drop(b.share, [["admin", this.t("admin")], ["read", this.t("shareread")], ["write", this.t("sharewrite")]], (v) => option({ share: v })))),
      el("div", { className: "card" }, el("h3", { textContent: this.t("device") }),
        ...(ok ? [] : [line("", this.t(b.connected ? "nosettings" : "offline"))]),
        line(this.t("advert"), "", el("button", { type: "button", className: "btn sec2", disabled: !ok, textContent: this.t("zero"), onclick: () => this.act("advert", { flood: false }) }), el("button", { type: "button", className: "btn", disabled: !ok, textContent: this.t("flood"), onclick: () => this.act("advert", { flood: true }) })),
        ...b.settings.map((s) => line(s.label, "", ctl(s), s.unit && s.type === "number" ? el("small", { textContent: s.unit }) : null)),
        line("", "", el("a", { href: "http://" + b.host, target: "_blank", rel: "noreferrer", textContent: this.t("open"), style: "color:var(--primary-color)" }))))));
  }
}
if (!customElements.get("mcterm-panel")) {
  customElements.define("mcterm-panel", McTermPanel);
  customElements.define("mcterm-card", class extends McTermPanel {});
  (window.customCards = window.customCards || []).push({ type: "mcterm-card", name: "MC-Term", description: "Chat, contacts and map of a MeshCore device", documentationURL: "https://github.com/dabeani/meshcoreterm-ha" });
}
