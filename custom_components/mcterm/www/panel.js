// MC-Term page and dashboard card for Home Assistant: contacts, messages, map and management in the layout of the
// MC-Term web interface. It shows what Home Assistant has stored; nothing is loaded from the device.
// Plain web component, no build step. Names and texts come from the radio: they are only ever set as text, never as HTML.
const CSS = `
:host{--bg:#0d1118;--pn:#131a24;--ln:#273348;--tx:#eef3ff;--mu:#8a9ab8;--bl:#1b6dff;--ye:#cca40a;--gn:#1d8d56;--rd:#a33a3a;--or:#8a5a10;--ac:#49a7ff;--ac2:#193f6f;
display:block;height:100vh;height:100dvh;color:var(--tx);background:var(--bg);color-scheme:dark;font:13px/1.35 "IBM Plex Sans","Source Sans 3","Trebuchet MS",sans-serif}
:host([tab=msgs]){--ac:#ff9f43;--ac2:#6a3d17}:host([tab=map]){--ac:#55d78b;--ac2:#1b5a37}:host([tab=mgmt]){--ac:#b78cff;--ac2:#4e367e}
:host([card]){border:1px solid var(--ln);border-radius:var(--ha-card-border-radius,12px);overflow:hidden}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}
button,input,select,textarea{font:inherit;color:inherit}:focus-visible{outline:2px solid var(--ac);outline-offset:-1px}
::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-thumb{background:#2a3850;border-radius:6px}
.app{container-type:inline-size;position:relative;height:100%;display:flex;flex-direction:column;background:linear-gradient(180deg,#0d121b,#0b1018)}
.sb{display:flex;align-items:center;gap:6px;height:30px;flex:none;padding:0 6px;background:linear-gradient(90deg,#0d1118,#111a2a);border-bottom:1px solid var(--ln)}
.sb .side{flex:1 1 0;display:flex;align-items:center;gap:6px;min-width:0}.sb .side.r{justify-content:flex-end}
.sb img{width:18px;height:18px;display:block}.sb .tt{font-size:11px;font-weight:700;letter-spacing:.06em;color:#d9e7ff;text-transform:uppercase}
.sb select{appearance:none;background:none;border:0;padding:0;min-width:0;max-width:100%;color:var(--mu);font-size:11px;text-overflow:ellipsis;cursor:pointer}.sb select:disabled{opacity:1;cursor:default}.sb option{background:var(--pn);color:var(--tx)}
.led{width:12px;height:12px;border-radius:50%;border:1px solid var(--tx);flex:none;background:var(--rd)}.led.on{background:var(--gn)}
.pill{font:700 9px/17px "IBM Plex Sans","Trebuchet MS",sans-serif;letter-spacing:.04em;padding:0 7px;border:1px solid var(--rd);border-radius:99px;background:#142035;color:#ffd0d0;white-space:nowrap}.pill.on{color:#6eff9c;border-color:var(--gn)}
.bat{display:flex;align-items:center;gap:3px;font-size:10px;font-weight:600;white-space:nowrap}.bat i{width:15px;height:8px;border:1px solid var(--tx);border-radius:2px;padding:1px;display:block}.bat i b{display:block;height:100%;background:#4ade80}
.off{flex:none;padding:5px 10px;background:#33280a;border-bottom:1px solid var(--ye);color:#ffd060;font-size:12px}
main{flex:1;min-height:0;display:flex;flex-direction:column;position:relative}
.tb{display:flex;height:50px;flex:none;border-top:1px solid var(--ln)}
.tb button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:1px solid var(--ln);background:#0f1620;color:var(--mu);font-weight:600;font-size:12px;letter-spacing:.03em;cursor:pointer;padding:0}
.tb button:hover{background:#182130}.tb button.on{background:linear-gradient(180deg,var(--ac2),#10223c);color:var(--tx);border-color:var(--ac);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ac) 40%,transparent)}
.tb svg{width:20px;height:20px;display:block}.tb span{display:flex;align-items:center;gap:4px}.tb em{font-style:normal;font-size:10px;line-height:14px;padding:0 4px;border-radius:7px;background:#c53912;color:#fff}
.hdr{display:flex;align-items:center;gap:4px;flex:none;min-height:36px;padding:5px 8px;background:linear-gradient(90deg,#0f1620,#132136);border-bottom:1px solid color-mix(in srgb,var(--ac) 32%,var(--ln))}
.htl{flex:1;min-width:0;font-weight:700;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.htl.mid{text-align:center}
.btn{background:#1a2336;color:var(--tx);border:1px solid var(--ln);border-radius:3px;padding:2px 9px;min-height:25px;font-size:12px;white-space:nowrap;cursor:pointer}
.btn:hover{background:#253550}.btn.p{background:#1b3a6d;border-color:var(--bl)}.btn.r{background:#3a1818;border-color:var(--rd)}.btn.y{background:#33280a;border-color:var(--ye)}.btn:disabled{opacity:.4;cursor:default}
.mc{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden}
.lr,.kr{display:flex;align-items:center;gap:6px;width:100%;min-height:28px;padding:3px 7px;background:var(--pn);border:0;border-bottom:1px solid var(--ln);text-align:left}
.lr{cursor:pointer}.lr:hover{background:#1a2a3f}.lr.new{box-shadow:inset 0 -1px var(--rd)}
.nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.lr .nm.w{flex:1}.new .nm{font-weight:700}
.id{flex:1;min-width:0;color:#93a3c0;font:12px "JetBrains Mono","IBM Plex Mono",Consolas,monospace;overflow:hidden;white-space:nowrap}.no{color:var(--ye);font-size:11px;min-width:28px}
.bgs{display:flex;gap:2px;flex:none;align-items:center;margin-left:auto}
.b{display:inline-block;padding:0 3px;border-radius:2px;text-align:center;font-size:10px;line-height:16px;border:1px solid #1a2540;background:#0f1520;color:var(--tx);white-space:nowrap}
.b.t1{background:#000;border-color:#fff}.b.t2{background:#ffa500;border-color:#000;color:#000}.b.t3{background:#00f;border-color:#fff;color:#fff}.b.t4{background:#0f0;border-color:#000;color:#000}
.b.D,.b.gp{background:#0d3520;border-color:var(--gn);color:#6eff9c}.b.F,.b.sc{background:#1b2a6d;border-color:var(--bl);color:#80b0ff}.b.H,.b.df{background:#3a2a10;border-color:var(--or);color:#ffb060}
.b.fv{background:#33280a;border-color:var(--ye);color:#ffd060}.b.tl{background:#202030;border-color:#405080;color:#7090c0}.b.ha{background:#063344;border-color:#18bcf2;color:#7fdcff}
.b.ag{color:var(--mu);background:#0b1018}.b.ag.on{color:#000;background:#2fbf71;border-color:var(--gn)}.b.ag.no2{color:#fff;background:var(--rd);border-color:var(--rd)}.b.cn{background:#000;border-color:#fff}.b.cn b{color:#ff4040}
.b.sel{opacity:.3;cursor:pointer;line-height:20px;padding:0 6px}.b.sel.on{opacity:1}
.kk{flex:none;width:150px;color:var(--mu);font-size:12px;overflow-wrap:anywhere}.kc{flex:1;min-width:0;display:flex;align-items:center;gap:6px;max-width:760px;flex-wrap:wrap}.kv{overflow-wrap:anywhere;font-size:12px}.u{color:var(--mu);font-size:12px}
.kc input:not([type=checkbox]):not([type=range]),.kc select,.kc textarea,.sr input,.dlg input,.dlg select{flex:1;min-width:60px;background:#0b1018;border:1px solid var(--ln);border-radius:3px;padding:3px 6px;font-size:12px;min-height:25px}
.kc textarea{min-height:48px;resize:vertical}.kc input[type=range]{flex:1;accent-color:var(--ac)}option{background:var(--pn);color:var(--tx)}
.kr.dirty{box-shadow:inset 3px 0 0 #e6a23c}.kr.dirty .kk{color:#e6a23c}.kc label{display:flex;gap:5px;align-items:center;white-space:nowrap}.pick{flex-direction:column;align-items:flex-start!important;max-height:190px;overflow-y:auto;flex-wrap:nowrap!important}
.sh{padding:4px 7px;background:#0b1118;color:var(--ye);font-size:11px;font-weight:700;border-top:1px solid var(--ln);border-bottom:1px solid var(--ln)}
.hlp{color:#9bb4d8;font-size:11px;padding:6px 8px;border-bottom:1px dashed color-mix(in srgb,var(--ac) 45%,#2a3b58);background:#0e1624}
.emp{padding:28px 12px;text-align:center;color:var(--mu)}
.mgw{padding:6px}.mgg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:5px 0 9px}.mgb{background:var(--pn);border:1px solid var(--ln);border-radius:4px;padding:11px 4px;text-align:center;cursor:pointer;font-size:12px}.mgb:hover{background:#1a2a40;border-color:#3a5080}.mgb b{display:block}.mgb small{color:var(--mu);font-size:10px;display:block;margin-top:3px}
.leg{display:flex;flex-wrap:wrap;gap:4px;align-items:center;flex:none;padding:6px 8px;border-bottom:1px solid var(--ln);background:#0f1726;color:#9ab0cf;font-size:11px}
.msg{padding:4px 7px;border-left:2px solid var(--ln);border-bottom:1px solid #1a2333;font-size:13px}.msg.un{border-left-color:#f0801a}.msg.me{background:#1c2438}.msg:after{content:"";display:block;clear:both}
.msg .tm{color:var(--ye);font-size:11px;margin-right:6px;font-variant-numeric:tabular-nums}.msg .acts{float:right;display:flex;gap:2px;margin-left:8px}.msg .acts .btn{min-height:22px;padding:0 6px;font-size:11px}.msg .acts .b{line-height:20px;min-width:24px}
.who{display:inline-block;max-width:16em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle;margin-right:6px;padding:0 9px;border-radius:10px;line-height:19px;font-size:12px;font-weight:600;border:1px solid currentColor;background:#0b1018;cursor:pointer}
.st{color:var(--mu);font-size:11px;margin-right:6px}.tx{white-space:pre-wrap;overflow-wrap:anywhere}.tx a{color:#8cc8ff}.at{font-weight:700}
.sep{display:flex;align-items:center;gap:10px;color:var(--mu);font-size:11px;padding:5px 8px}.sep:before,.sep:after{content:"";flex:1;height:1px;background:var(--ln)}.sep.fresh{color:#f0801a}
.sr{display:flex;gap:5px;align-items:center;flex:none;padding:6px 7px;border-top:1px solid var(--ln);background:#0d1220}.sr input{min-height:30px;font-size:13px}.cnt{color:var(--mu);font-size:11px;font-variant-numeric:tabular-nums}.cnt.over{color:#ff8a8a}
.down{position:absolute;right:16px;bottom:56px;z-index:3}
#map{flex:1;min-height:0;z-index:0;background:#0b1018}#map.dark .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9) saturate(.6)}
.mapw{flex:1;min-height:0;display:flex;position:relative}.mtl{position:absolute;right:8px;top:8px;z-index:2;display:flex;gap:4px;align-items:flex-start}.mtl .btn.on{background:#55d78b;color:#000}
.find{width:min(260px,62vw);background:#0d1828;border:1px solid #1e3a5f}.find input{width:100%;background:#0b1018;border:0;border-bottom:1px solid #1e3a5f;padding:6px 7px}.find div{max-height:190px;overflow-y:auto}.find button{display:block;width:100%;text-align:left;background:#10192a;border:0;border-bottom:1px solid #1e2a40;padding:5px 7px;cursor:pointer}
.leaflet-container{font:inherit!important}.leaflet-popup-content-wrapper,.leaflet-popup-tip{background:#0d1828!important;border:1px solid #1e3a5f;color:var(--tx)!important}.leaflet-popup-content{margin:9px 12px!important;min-width:170px}
.leaflet-tooltip.lbl{background:#000c;color:#fff;border:1px solid #fff5;border-radius:3px;padding:0 4px;font-size:10px;line-height:15px;box-shadow:none}.leaflet-tooltip.lbl:before{display:none}
.pop{display:flex;flex-direction:column;gap:6px}.pop b{font-size:14px}
.ov{position:absolute;inset:0;z-index:10;display:grid;place-items:center;background:#000a;padding:12px}.dlg{width:min(420px,100%);max-height:100%;overflow-y:auto;padding:14px;background:var(--pn);border:1px solid var(--ac);border-radius:6px;display:flex;flex-direction:column;gap:9px;box-shadow:0 12px 40px #000}
.dlg h2{margin:0;font-size:14px}.dlg p{margin:0;color:#b9c8e2;font-size:12px}.dlg label{display:flex;flex-direction:column;gap:3px;color:var(--mu);font-size:11px}.dlg .row{display:flex;gap:6px;justify-content:flex-end}.dlg .bad{color:#ff9090}.dlg .opt{text-align:left;min-height:30px}
.nt{position:absolute;left:50%;transform:translateX(-50%);bottom:62px;z-index:20;max-width:92%;padding:8px 14px;border-radius:5px;border:1px solid var(--gn);background:#0d3520;color:#d8ffe6;cursor:pointer}.nt.bad{border-color:var(--rd);background:#3a1818;color:#ffd8d8}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px;padding:6px}.sens{background:var(--pn);border:1px solid var(--ln);border-radius:4px;padding:8px;text-align:left;cursor:pointer}.sens:hover{border-color:var(--ac)}.sens .top{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px}.sens .top b{font-size:16px;color:#6eff9c;white-space:nowrap}.sens svg,.sens .noh{width:100%;height:60px;display:block;background:#0c1420;border:1px solid var(--ln)}.sens .noh{display:grid;place-items:center;color:var(--mu);font-size:11px}.sens .ends{display:flex;justify-content:space-between;color:var(--mu);font-size:10px;margin-top:3px}

@container (max-width:640px){.kk{width:112px}.kc input:not([type=checkbox]):not([type=range]),.kc select,.kc textarea,.sr input,.dlg input,.dlg select,.find input{font-size:16px!important}.btn{min-height:32px}.lr{min-height:36px}.kr{min-height:36px}.sb .vlt{display:none}.mgg{gap:3px}.msg .acts .btn{min-height:26px}.b.sel{line-height:24px}.tb{height:54px}.down{bottom:62px}}
`;
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat().filter((k) => k != null && k !== false));
  return e;
};
const btn = (text, onclick, cls = "", more = {}) => el("button", { type: "button", className: "btn " + cls, textContent: text, onclick, ...more });
const div = (cls, ...kids) => el("div", { className: cls }, ...kids);
const badge = (cls, text, title) => el("span", { className: "b " + cls, textContent: text, title });
const icon = (d) => { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); for (const [k, v] of [["d", d], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", "1.8"], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]]) p.setAttribute(k, v); s.append(p); return s; };
const TABS = {
  contacts: ["Contacts", "CONTACTS", "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 20.5c.6-3.800 3.800-5.500 8-5.500s7.400 1.700 8 5.500"],
  msgs: ["Msgs", "MESSAGES", "M4 5h16v11H9.500L4 20z"],
  map: ["Map", "MAP", "M12 21.500s-7-6.500-7-12a7 7 0 0 1 14 0c0 5.500-7 12-7 12zM12 7a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z"],
  mgmt: ["Mgmt", "MANAGEMENT", "M10.4 5.3L10.6 2.5L13.4 2.5L13.6 5.3L15.6 6.1L17.7 4.3L19.7 6.3L17.9 8.4L18.7 10.4L21.5 10.6L21.5 13.4L18.7 13.6L17.9 15.6L19.7 17.7L17.7 19.7L15.6 17.9L13.6 18.7L13.4 21.5L10.6 21.5L10.4 18.7L8.4 17.9L6.3 19.7L4.3 17.7L6.1 15.6L5.3 13.6L2.5 13.4L2.5 10.6L5.3 10.4L6.1 8.4L4.3 6.3L6.3 4.3L8.4 6.1zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
};
const VIEWS = { chat: "msgs", settings: "mgmt", webui: "mgmt", sensors: "mgmt" };  // names of earlier versions, in dashboards
const TYPE = { 1: "USR", 2: "RPT", 3: "SVR", 4: "SNS" };
const DOT = { 1: "#e8eef8", 2: "#ffa500", 3: "#3a5bff", 4: "#2fe04a" };
const SORTS = ["Last Heard", "A-Z", "Last Msg", "Distance", "Favs", "Offline rpt"];
const ONLINE = [1, 3, 6, 12, 24, 48, 72];
const FIRST = 300, PAGE = 200, NAMES = ["#ff8080", "#80ff80", "#9a9aff", "#ffff80", "#ff80ff", "#80ffff", "#ffa040", "#a0ffa0", "#ffb0b0", "#b0ffb0"];
const now = () => Date.now() / 1000;
const span = (s) => (s < 60 ? "now" : s < 3600 ? Math.floor(s / 60) + "m" : s < 86400 ? Math.floor(s / 3600) + "h" : Math.floor(s / 86400) + "d");
const point = (gps) => { const p = String(gps || "").split(",").map(Number); return p.length === 2 && p.every(Number.isFinite) && (p[0] || p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 ? p : null; };
const far = (a, b) => { const r = Math.PI / 180, x = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const bytes = (s) => new TextEncoder().encode(s).length;
const two = (n) => String(n).padStart(2, "0");

class McTermPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    Object.assign(this, { tab: "contacts", boards: [], pages: [], history: new Map(), known: new Map(), colors: new Map(), drafts: {}, dirty: new Map(), sel: null, person: null, page: null, view: 0, list: 0, sort: 0, kinds: new Set(), query: "", limit: FIRST, hours: 24, curves: {}, ids: false, dark: true });
  }
  set hass(h) { const first = !this._hass; this._hass = h; if (first) this.start(); }
  set narrow(v) { this._narrow = v; }
  ws(type, data = {}) { return this._hass.connection.sendMessagePromise({ type: "mcterm/" + type, ...data }); }
  get board() { return this.boards.find((b) => b.entry_id === this.entry); }
  get canEdit() { const b = this.board; return b.connected && b.access >= 2 && b.admin; }
  get canWrite() { const b = this.board; return b.connected && b.access >= 1 && b.write; }
  get why() { const b = this.board; return !b.connected ? "The device is not connected" : !b.admin ? "Only for administrators" : "Needs HA Access = Full on the device (Mgmt > UI)"; }

  // --- dashboard card ---
  setConfig(c) { this.config = c; this.setAttribute("card", ""); this.style.height = (Number(c.height) || 600) + "px"; const v = VIEWS[c.view] || c.view; if (TABS[v]) this.tab = v; if (c.view === "sensors") this.page = "sensors"; if (this.app) this.load(); }
  getCardSize() { return Math.ceil((Number(this.config?.height) || 600) / 50); }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }
  static getStubConfig() { return {}; }
  static getConfigForm() {
    return { schema: [{ name: "device", selector: { device: { integration: "mcterm" } } },
      { name: "view", selector: { select: { mode: "dropdown", options: [...Object.entries(TABS).map(([value, t]) => ({ value, label: t[0] })), { value: "sensors", label: "Sensors" }] } } },
      { name: "height", selector: { number: { min: 300, max: 1500, step: 10, mode: "box", unit_of_measurement: "px" } } }] };
  }

  async start() {
    this.bar = div("sb"); this.off = div("off"); this.main = el("main"); this.foot = div("tb");
    this.app = div("app", this.bar, this.off, this.main, this.foot);
    this.shadowRoot.append(el("link", { rel: "stylesheet", href: "/mcterm_static/leaflet.css" }), el("style", { textContent: CSS }), this.app);
    // Reading on a wall display is not reading: messages are marked as read only after somebody used the page.
    this.shadowRoot.addEventListener("pointerdown", () => { if (!this.touched) { this.touched = true; this.markRead(); } });
    await this.load();
  }
  connectedCallback() { if (this._hass && this.app && !this.unsub) this.load(); this.clock = setInterval(() => this.board && this.renderBar(), 20000); }
  disconnectedCallback() { clearInterval(this.clock); this.gen = (this.gen || 0) + 1; this.unsub?.(); this.unsub = null; }
  async load() {
    const gen = (this.gen = (this.gen || 0) + 1);
    try {
      [this.boards, this.pages] = await Promise.all([this.ws("boards"), this.ws("pages")]);
      const want = this.config?.device ? (b) => b.device_id === this.config.device : (b) => b.entry_id === localStorage.mctermBoard;
      if (!this.board) this.entry = (this.boards.find(want) || (this.config?.device ? null : this.boards[0]))?.entry_id;
      this.unsub?.(); this.unsub = null;
      if (this.entry) {
        const unsub = await this._hass.connection.subscribeMessage((e) => this.event(e), { type: "mcterm/subscribe", entry_id: this.entry });
        if (gen !== this.gen) return unsub();
        this.unsub = unsub;
        const [rows, known] = await Promise.all([this.ws("messages", { entry_id: this.entry }), this.ws("known", { entry_id: this.entry })]);
        if (gen !== this.gen) return;
        this.known = new Map(known.map((c) => [c.pubKey, c]));
        this.history = new Map(rows.map((m) => [m.id, m])); this.learn(rows, true);
      }
    } catch (e) { this.note(e, true); }
    this.render();
  }
  note(text, bad) {
    this.toast?.remove(); clearTimeout(this.toastT);
    this.toast = el("div", { className: "nt" + (bad ? " bad" : ""), role: "status", textContent: text?.message || String(text), onclick: () => this.toast.remove() });
    this.app.append(this.toast); this.toastT = setTimeout(() => this.toast.remove(), bad ? 9000 : 2500);
  }
  async act(type, data, done) { try { await this.ws(type, { entry_id: this.entry, ...data }); if (done) this.note(done); return true; } catch (e) { this.note(e, true); return false; } }
  dialog(title, ...kids) {
    const box = div("ov", div("dlg", el("h2", { textContent: title }), ...kids));
    box.onclick = (e) => { if (e.target === box) box.remove(); }; box.onkeydown = (e) => { if (e.key === "Escape") box.remove(); };
    this.app.append(box); return box;
  }
  confirm(title, text, yes, run) {
    const box = this.dialog(title, el("p", { textContent: text }), div("row", btn("Cancel", () => box.remove()), btn(yes, () => { box.remove(); run(); }, "r")));
    box.querySelector(".r").focus();
  }

  event(e) {
    const b = this.board;
    if (!b) return;
    if (e.type === "messages") {
      for (const m of e.messages) this.history.set(m.id, m);
      this.learn(e.messages); this.renderFoot();
      if (this.tab === "msgs") this.sel ? e.messages.some((m) => this.of(m)) && this.renderMsgs() : this.renderMain();
    } else if (e.type === "deleted") {
      for (const id of e.ids) this.history.delete(id);
      this.learn(this.history.values(), true); this.renderFoot();
      if (this.tab === "msgs") this.sel ? this.renderMsgs() : this.renderMain();
    } else if (e.type === "known" || e.type === "forgotten") {
      for (const c of e.rows || []) this.known.set(c.pubKey, c);
      for (const k of e.keys || []) this.known.delete(k);
      this.soon();
    } else {
      const old = { ...b }, { status, ...rest } = e.board; Object.assign(b, rest); if (status && b.settings) b.settings.status = status;
      const what = new Set(e.what), big = ["connected", "access", "write", "admin"].some((k) => old[k] !== b[k]);
      this.renderBar();
      if (big) return this.render();
      if (what.has("contacts")) this.soon();
      if (this.tab === "msgs" && what.has("channels") && !this.sel) this.renderMain();
      if (this.tab === "msgs" && what.has("channels") && this.sel) this.renderTop();
      if (this.tab === "mgmt" && this.page) this.refreshPage(what);
    }
  }
  soon() {  // a busy mesh: draw at most once a second
    this.later ??= setTimeout(() => { this.later = null; if (this.tab === "contacts" && !this.person) this.fill?.(); else if (this.tab === "map") this.markers(); }, 1000);
  }
  learn(rows, fresh) { if (fresh) this.colors = new Map(); for (const m of rows) if (m.color != null) this.colors.set(m.sender, m.color); }
  // The colour Home Assistant remembers for a writer; everybody else gets one from the name.
  tint(name) {
    const c = this.colors.get(name);
    if (c != null) return `hsl(${(c * 105) % 360} 95% ${((c * 105) % 360) / 15 % 2 ? 78 : 70}%)`;
    return NAMES[[...String(name || "")].reduce((a, x) => (a * 31 + x.codePointAt(0)) >>> 0, 0) % NAMES.length];
  }

  render() { this.setAttribute("tab", this.tab); this.renderBar(); this.renderFoot(); this.renderMain(); }
  go(tab) { this.leave(() => { if (tab === this.tab) { this.sel = this.person = this.page = null; } this.tab = tab; this.render(); }); }
  leave(run) { this.dirty.size ? this.confirm("Unsaved changes", "Leave this page without saving?", "Leave", () => { this.dirty.clear(); run(); }) : run(); }
  stamp(sec, full) {
    const b = this.board, d = new Date(sec * 1000), [y, m, t] = [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())], h = d.getHours();
    const clock = (b.clock12 ? h % 12 || 12 : two(h)) + ":" + two(d.getMinutes()) + (b.clock12 ? (h < 12 ? " AM" : " PM") : "");
    if (full === "clock") return clock;
    return (b.date_order == 2 ? `${t}.${m}.${y}` : b.date_order == 3 ? `${m}/${t}/${y}` : `${y}-${m}-${t}`) + " " + clock;
  }
  renderBar() {
    const b = this.board;
    const logo = el("img", { src: "/mcterm_static_icon.png", alt: "Menu", title: "Home Assistant menu", style: "cursor:pointer", onclick: () => this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })) });
    if (!b) { this.off.hidden = true; return this.bar.replaceChildren(div("side", logo), el("span", { className: "tt", textContent: "MC-Term" }), div("side")); }
    const fixed = !!this.config?.device || this.boards.length < 2, sig = this.boards.map((x) => x.entry_id + x.name).join() + this.entry + fixed;
    if (this.pickSig !== sig) {
      this.pickSig = sig;
      this.pick = el("select", { disabled: fixed, ariaLabel: "Device", onchange: (e) => { const to = e.target.value; this.leave(() => { localStorage.mctermBoard = this.entry = to; this.sel = this.person = null; this.load(); }); } },
        ...this.boards.map((x) => el("option", { value: x.entry_id, textContent: x.name, selected: x.entry_id === this.entry })));
    }
    const bat = b.connected && b.battery != null ? div("bat", el("i", {}, el("b", { style: `width:${b.battery}%;background:${b.battery < 20 ? "#ff6060" : "#4ade80"}` })), b.battery + "%", el("span", { className: "vlt", textContent: b.volts ? (b.volts / 1000).toFixed(1) + "V" : "" })) : null;
    const left = div("side", logo, el("span", { className: "led" + (b.connected ? " on" : "") }), this.pick), mid = el("span", { className: "tt", textContent: TABS[this.tab][1] });
    if (this.shadowRoot.activeElement !== this.pick) this.bar.replaceChildren(left, mid, div("side r", el("span", { textContent: this.stamp(now(), "clock") }), el("span", { className: "pill" + (b.connected ? " on" : ""), textContent: b.connected ? "OK" : "OFFLINE" }), bat));
    this.off.hidden = b.connected;
    this.off.textContent = "Device offline" + (b.seen_at ? " since " + this.stamp(b.seen_at) : "") + ". Everything stored in Home Assistant stays readable; sending and changing work again once it is back." + (b.admin && b.error ? " (" + b.error + ")" : "");
  }
  renderFoot() {
    const unread = this.board ? [...this.history.values()].filter((m) => m.unread).length : 0;
    this.foot.hidden = !this.board;
    this.foot.replaceChildren(...Object.entries(TABS).map(([k, t]) => el("button", { type: "button", className: this.tab === k ? "on" : "", onclick: () => this.go(k) }, icon(t[2]), el("span", {}, t[0], k === "msgs" && unread ? el("em", { textContent: unread > 99 ? "99+" : unread }) : null))));
  }
  renderMain() {
    this.lmap?.remove(); this.lmap = null; this.fill = null; this.sens = null;
    if (!this.board) return this.main.replaceChildren(div("emp", this._hass.user?.is_admin ? "No MC-Term device yet. Add it under Settings > Devices & services." : "No MC-Term device is shared with you. An administrator can change that: Mgmt > Home Assistant."));
    if (this.tab === "contacts") this.person ? this.renderPerson() : this.renderContacts();
    else if (this.tab === "msgs") this.sel ? this.renderChat() : this.renderList();
    else if (this.tab === "map") this.renderMap();
    else this.page ? this.renderPage() : this.renderMgmt();
  }

  // --- contacts: those of the device and the ones Home Assistant keeps by itself ---
  contacts() {
    const own = this.board.contacts.map((c) => { const k = this.known.get(c.pubKey.toLowerCase()); return { ...c, pubKey: c.pubKey, on: true, heardHops: k?.hops, first: k?.first, seen: Math.max(c.lastmod || 0, k?.seen || 0) }; });
    const keys = new Set(own.map((c) => c.pubKey.toLowerCase()));
    return [...own, ...[...this.known.values()].filter((c) => !keys.has(c.pubKey)).map((c) => ({ ...c, heardHops: c.hops, hops: null }))];
  }
  nameOf(c) { return c.name || c.pubKey.slice(0, 12); }
  short(c) { return c.pubKey.slice(0, 2 * Math.min(3, c.path && c.hops > 0 ? (c.hops >> 6) + 1 : this.board.id_bytes)).toUpperCase(); }
  via(c) {
    const n = c.hops == null ? -1 : +c.hops;
    if (n >= 0 && n < 255) return n & 63 ? badge("H", (n & 63) + "H", "Known path with " + (n & 63) + " hops") : badge("D", "D", "Direct");
    return c.heardHops === 0 || (+c.advHops & 63) === 0 && c.advHops != null && +c.advHops >= 0 ? badge("D", "D", "Heard directly") : badge("F", "F", c.heardHops ? "Flood, last heard over " + c.heardHops + " hops" : "Flood");
  }
  badges(c) {
    const age = c.seen > 1577836800 ? Math.max(0, now() - c.seen) : null, fixed = c.type === 2 || c.type === 3, on = age != null && age <= ONLINE[this.board.online_idx] * 3600;
    return [c.on ? null : badge("ha", "HA", "Only in Home Assistant, not in the list of the device"), age == null ? null : badge("ag" + (fixed ? (on ? " on" : " no2") : ""), span(age), "Last heard " + this.stamp(c.seen)),
      this.via(c), point(c.gps) ? badge("gp", "GPS") : null, +c.favorite ? badge("fv", "FAV") : null, badge("t" + c.type, TYPE[c.type] || "?")];
  }
  renderContacts() {
    const views = ["Contacts", "On the device", "Only in Home Assistant"], logged = this.board.log.log_contacts;
    if (!logged) this.view = 0;
    const turn = (n) => { this.view = (this.view + n + 3) % 3; this.limit = FIRST; this.renderContacts(); };
    const head = el("span", { className: "htl" }), box = el("div", { className: "mc" });
    const sort = btn(SORTS[this.sort], () => { this.sort = (this.sort + 1) % SORTS.length; sort.textContent = SORTS[this.sort]; this.fill(); });
    const find = el("input", { placeholder: "Search name or key...", ariaLabel: "Search", value: this.query, oninput: () => { this.query = find.value; this.limit = FIRST; this.fill(); } });
    const kinds = [1, 2, 3, 4].map((n) => el("button", { type: "button", className: `b sel t${n}`, textContent: TYPE[n], title: "Show only these", onclick: () => { this.kinds.has(n) ? this.kinds.delete(n) : this.kinds.add(n); this.limit = FIRST; this.fill(); } }));
    this.fill = () => {
      kinds.forEach((k, i) => k.classList.toggle("on", !this.kinds.size || this.kinds.has(i + 1)));
      const q = this.query.trim().toLowerCase(), here = this.board.position, last = new Map();
      if (this.sort === 2) for (const m of this.history.values()) if (m.kind === "dm") last.set(m.key, Math.max(m.when, last.get(m.key) || 0));
      let rows = this.contacts().filter((c) => (!this.view || (this.view === 1) === !!c.on) && (!this.kinds.size || this.kinds.has(c.type)) && (!q || (c.name || "").toLowerCase().includes(q) || c.pubKey.toLowerCase().startsWith(q)));
      const heard = (a, b) => (b.seen || 0) - (a.seen || 0), dist = (c) => { const p = point(c.gps); return here && p ? far(here, p) : 1e9; }, msg = (c) => last.get(c.pubKey.slice(0, 16).toLowerCase()) || 0;
      if (this.sort === 5) rows = rows.filter((c) => c.type === 2 && now() - c.seen > ONLINE[this.board.online_idx] * 3600);
      rows.sort([heard, (a, b) => this.nameOf(a).localeCompare(this.nameOf(b)), (a, b) => msg(b) - msg(a) || heard(a, b), (a, b) => dist(a) - dist(b), (a, b) => (+b.favorite || 0) - (+a.favorite || 0) || heard(a, b), heard][this.sort]);
      head.textContent = views[this.view] + " " + rows.length;
      const top = box.scrollTop;
      box.replaceChildren(...rows.slice(0, this.limit).map((c) => {
        const d = this.sort === 3 && here && point(c.gps) ? badge("gp", far(here, point(c.gps)).toFixed(1) + " km") : null;
        return el("button", { type: "button", className: "lr", onclick: () => { this.person = c.pubKey; this.renderMain(); } }, el("span", { className: "nm", style: "color:" + this.tint(c.name), textContent: this.nameOf(c) }), el("span", { className: "id", textContent: this.short(c) }), el("span", { className: "bgs" }, d, ...this.badges(c)));
      }), rows.length > this.limit ? div("emp", btn(`Show more (${rows.length - this.limit})`, () => { this.limit += FIRST; this.fill(); })) : rows.length ? "" : div("emp", "No contacts"));
      box.scrollTop = top;
    };
    this.main.replaceChildren(div("hdr", logged ? btn("◀", () => turn(-1), "", { ariaLabel: "Previous list" }) : null, head, sort, this.board.admin ? btn("+ Add", () => this.addPerson(), "", { disabled: !this.canEdit, title: this.canEdit ? "" : this.why }) : null, logged ? btn("▶", () => turn(1), "", { ariaLabel: "Next list" }) : null),
      div("kr", el("div", { className: "kk", textContent: "Search" }), div("kc", find), el("span", { className: "bgs" }, ...kinds)), box);
    this.fill();
  }
  addPerson() {
    const key = el("input", { maxLength: 64, spellcheck: false, autocomplete: "off" }), name = el("input", { maxLength: 31, autocomplete: "off" }), bad = el("p", { className: "bad" });
    const kind = el("select", {}, ...Object.entries(TYPE).map(([v, t]) => el("option", { value: v, textContent: t })));
    const box = this.dialog("Add contact", el("label", {}, "Public key (64 hex digits)", key), el("label", {}, "Name", name), el("label", {}, "Type", kind), bad, div("row", btn("Cancel", () => box.remove()), btn("Add", async () => {
      try { await this.ws("contact", { entry_id: this.entry, action: "new", key: key.value, name: name.value, kind: +kind.value }); box.remove(); this.note("Contact added"); } catch (e) { bad.textContent = e.message || e; }
    }, "p")));
    key.focus();
  }
  // A contact that only Home Assistant has: the device needs it before it can encrypt messages for it.
  toDevice(c, then) {
    this.confirm("Add to the device", `${this.nameOf(c)} is only in Home Assistant. To exchange messages the device needs it in its own list. ${+this.value("node.autoadd_config") & 1 ? '"Overwrite oldest" is on (Mgmt > Contacts): if that list is full, its oldest contact that is not a favourite is replaced.' : "If that list is full, nothing is replaced and you get a message."}`, "Add", async () => { if (await this.act("contact", { action: "add", key: c.pubKey }, "Added to the device")) then?.(); });
  }
  write(c) { const open = () => { this.tab = "msgs"; this.touched = true; this.choose({ kind: "dm", key: c.pubKey.slice(0, 16).toLowerCase(), title: this.nameOf(c) }); this.render(); }; c.on ? open() : this.toDevice(c, open); }
  renderPerson() {
    const c = this.contacts().find((x) => x.pubKey === this.person);
    if (!c) { this.person = null; return this.renderContacts(); }
    const kv = (k, v) => v ? div("kr", el("div", { className: "kk", textContent: k }), div("kc", el("span", { className: "kv", textContent: v }))) : null;
    const edit = (t, run, cls) => btn(t, run, cls, { disabled: !this.canEdit, title: this.canEdit ? "" : this.why }), p = point(c.gps), here = this.board.position, size = c.hops > 0 ? (c.hops >> 6) + 1 : 1;
    const hops = c.path && c.hops > 0 && c.hops < 255 ? c.path.match(new RegExp(`.{${size * 2}}`, "g"))?.slice(0, c.hops & 63).map((h) => { const hit = this.contacts().filter((x) => x.type === 2 && x.pubKey.toLowerCase().startsWith(h.toLowerCase())); return (hit.length === 1 ? this.nameOf(hit[0]) : "--") + " [" + h.toUpperCase() + "]"; }).join("  >  ") : "";
    const done = (name, text) => this.act("action", { name, value: c.pubKey }, text).then((ok) => ok && setTimeout(() => this.person === c.pubKey && this.renderMain(), 900));
    this.main.replaceChildren(div("hdr", btn("← Back", () => { this.person = null; this.renderMain(); }), el("span", { className: "htl", style: "color:" + this.tint(c.name), textContent: this.nameOf(c) }), el("span", { className: "bgs" }, ...this.badges(c))),
      div("mc", el("div", { className: "leg" }, c.type === 1 || c.type === 3 ? btn("Message", () => this.write(c), "p", { disabled: !c.on && !this.canEdit, title: !c.on && !this.canEdit ? this.why : "" }) : null, p ? btn("Map", () => { this.tab = "map"; this.focusOn = c.pubKey; this.render(); }) : null,
        ...(c.on ? [edit(+c.favorite ? "Unfav" : "Fav", () => done("favorite", "Saved")), edit("Block", () => this.confirm("Block contact", `Block ${this.nameOf(c)}? The device drops its messages and removes the contact.`, "Block", () => done("block", "Blocked")), "r"), edit("Delete", () => this.confirm("Delete contact", `Delete ${this.nameOf(c)} on the device? Home Assistant keeps it in its own list.`, "Delete", () => done("contact_delete", "Deleted")), "r")]
          : [edit("Add to device", () => this.toDevice(c), "p"), this.board.admin ? btn("Remove from Home Assistant", () => this.act("contact", { action: "forget", key: c.pubKey }, "Removed").then(() => { this.person = null; this.renderMain(); }), "r") : null])),
      kv("Public Key", c.pubKey), kv("Last heard", c.seen > 1577836800 ? this.stamp(c.seen) : "--"), kv("First heard", c.first ? this.stamp(c.first) : ""), kv("Heard over", c.heardHops == null ? "" : c.heardHops ? c.heardHops + " hops" : "direct"),
      kv("Path", hops || (c.on ? (c.hops === 0 ? "(direct)" : "(unknown, flood)") : "")), kv("Position", p ? p.join(", ") : ""), kv("Distance", p && here ? far(here, p).toFixed(1) + " km" : ""), kv("Stored", c.on ? "Device and Home Assistant" : "Home Assistant only")));
  }

  // --- messages ---
  of(m) { return this.sel && m.kind === this.sel.kind && m.key === this.sel.key; }
  threads(kind) {
    const by = new Map();
    for (const m of this.history.values()) if (m.kind === kind) { const c = by.get(m.key) || { kind, key: m.key, title: m.title, unread: 0, count: 0, when: 0 }; c.count++; c.unread += m.unread ? 1 : 0; if (m.when >= c.when) { c.when = m.when; c.title = m.title; } by.set(m.key, c); }
    return by;
  }
  isRoom(key) { return this.board.contacts.some((c) => c.type === 3 && c.pubKey.toLowerCase().startsWith(key)); }
  choose(c) { this.sel = { kind: c.kind, key: c.key, title: c.title }; this.shown = PAGE; this.mark = [...this.history.values()].filter((m) => this.of(m) && m.unread).sort((a, b) => a.when - b.when)[0]?.id; }
  scopeBadge(c) { return c.unscoped ? badge("sc", "*", "No region: every repeater passes it on") : c.scope ? badge("sc", c.scope, "Region") : c.active ? badge("sc", c.active.replace(/^Def:/, ""), "Default region") : badge("tl", "--", "No region"); }
  renderList() {
    const turn = (n) => { this.list = (this.list + n + 3) % 3; this.renderMain(); }, name = ["Msgs", "DMs", "Rooms"][this.list], box = div("mc");
    const count = (c) => c.count ? el("span", { className: "b cn", title: "Unread / stored" }, c.unread ? el("b", { textContent: c.unread }) : null, (c.unread ? "/" : "") + c.count) : null;
    const open = (c) => () => { this.touched = true; this.choose(c); this.renderMain(); };
    let rows;
    if (!this.list) {
      const by = this.threads("channel"), names = new Set(this.board.channels.map((c) => c.name));
      rows = [...this.board.channels.map((c) => ({ ...(by.get(c.name) || { unread: 0, count: 0 }), ...c, kind: "channel", key: c.name, title: c.name })), ...[...by.values()].filter((c) => !names.has(c.key))]
        .map((c) => el("button", { type: "button", className: "lr" + (c.unread ? " new" : ""), onclick: open(c) }, el("span", { className: "no", textContent: c.idx == null ? "--" : "#" + c.idx }), c.private ? el("span", { textContent: "🔒", title: "Private channel" }) : null, el("span", { className: "nm w", textContent: c.title }), el("span", { className: "bgs" }, count(c), c.idx == null ? badge("ha", "HA", "No longer on the device") : this.scopeBadge(c))));
    } else rows = [...this.threads("dm").values()].filter((c) => this.isRoom(c.key) === (this.list === 2)).sort((a, b) => b.when - a.when)
        .map((c, i) => el("button", { type: "button", className: "lr" + (c.unread ? " new" : ""), onclick: open(c) }, el("span", { className: "no", textContent: "#" + i }), el("span", { className: "nm w", style: "color:" + this.tint(c.title), textContent: c.title }), el("span", { className: "bgs" }, badge("ag", span(Math.max(0, now() - c.when))), count(c))));
    box.append(...(rows.length ? rows : [div("emp", ["No channels", "No DM threads", "No room threads"][this.list])]));
    const unread = [...this.history.values()].some((m) => m.unread), top = this.main.querySelector(".mc")?.scrollTop;
    this.main.replaceChildren(div("hdr", btn("◀", () => turn(-1), "", { ariaLabel: "Previous list" }), el("span", { className: "htl", textContent: name + " " + rows.length }), unread && this.canWrite ? btn("Read all", () => this.act("read", { kind: "all" })) : null,
      !this.list && this.board.admin ? btn("+ Add", () => this.addChannel(), "", { disabled: !this.canEdit, title: this.canEdit ? "" : this.why }) : null, btn("▶", () => turn(1), "", { ariaLabel: "Next list" })), box);
    if (top) box.scrollTop = top;
  }
  renderTop() {
    const s = this.sel, dm = s.kind === "dm", chan = dm ? null : this.board.channels.find((c) => c.name === s.key), lock = { disabled: !this.canEdit, title: this.canEdit ? "" : this.why };
    this.top.replaceChildren(btn("← Back", () => { this.sel = null; this.renderMain(); }), el("span", { className: "htl", style: dm ? "color:" + this.tint(s.title) : "", textContent: (chan?.private ? "🔒 " : "") + s.title }),
      ...(chan && this.board.admin ? [btn("Scope: " + (chan.unscoped ? "*" : chan.scope || "Def"), () => this.pickScope(chan), "", lock), btn("Del", () => this.confirm("Delete channel", `Delete ${chan.name} with all its messages, on the device and in Home Assistant?`, "Delete", async () => { if (await this.act("channel", { action: "delete", name: chan.name }, "Channel deleted")) { this.sel = null; this.renderMain(); } }), "r", lock)] : []),
      ...(dm && this.board.admin ? [btn("Del chat", () => this.confirm("Delete conversation", `Delete all messages with ${s.title}, on the device and in Home Assistant?`, "Delete", async () => { if (await this.act("delete", { thread: s.key }, "Deleted")) { this.sel = null; this.renderMain(); } }), "r", lock)] : []));
  }
  renderChat() {
    const b = this.board, s = this.sel, id = s.kind + s.key, dm = s.kind === "dm", ok = this.canWrite && (dm || b.channels.some((c) => c.name === s.key));
    const input = (this.input = el("input", { placeholder: ok ? "type message..." : !b.connected ? "Device offline: read only" : !b.write ? "Read only" : "Sending is off (HA Access on the device)", ariaLabel: "Message", autocomplete: "off", disabled: !ok, value: this.drafts[id] || "", oninput: () => { this.drafts[id] = input.value; size(); }, onkeydown: (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); } } }));
    const left = el("span", { className: "cnt" }), go = btn("Send", () => send(), "p");
    const size = (this.size = () => { const n = bytes(input.value.trim()); left.textContent = b.max_text - n + "/" + b.max_text; left.classList.toggle("over", n > b.max_text); go.disabled = !ok || !n || n > b.max_text; });
    const send = async () => { if (go.disabled) return; go.disabled = true; if (await this.act("send", { kind: s.kind, key: s.key, text: input.value.trim() })) { input.value = ""; delete this.drafts[id]; this.mark = null; } size(); input.focus(); };
    const quick = b.quick[0] && ok ? btn("Q", () => { input.value = b.quick[0]; input.oninput(); input.focus(); }, "", { title: b.quick[0] }) : null;
    this.top = div("hdr"); this.msgs = el("div", { className: "mc", onscroll: () => (this.down.hidden = this.atEnd(200)) });
    this.down = btn("▼ Latest", () => (this.msgs.scrollTop = this.msgs.scrollHeight), "p down", { hidden: true });
    this.main.replaceChildren(this.top, dm ? div("leg", badge("", "Pending"), "not yet acked", badge("", "Delivered"), "acked") : div("leg", badge("D", "D"), "Direct", badge("F", "F"), "Flood", badge("H", "H"), "Hop count", badge("sc", "*"), "Scope (* = none)"), this.msgs, this.down, div("sr", quick, input, left, go));
    this.renderTop(); size(); this.renderMsgs(true);
  }
  atEnd(slack) { const x = this.msgs; return x.scrollHeight - x.scrollTop - x.clientHeight < slack; }
  mention(name) { if (this.input.disabled) return; this.input.value = `@[${name}] ` + this.input.value.replace(/^@\[[^\]]*\] ?/, ""); this.input.oninput(); this.input.focus(); }
  body(text) {
    const out = el("span", { className: "tx" }); let at = 0;
    for (const hit of text.matchAll(/@\[([^\]]+)\]|https?:\/\/[^\s<>"]+/g)) {
      out.append(text.slice(at, hit.index)); at = hit.index + hit[0].length;
      out.append(hit[1] ? el("span", { className: "at", style: "color:" + this.tint(hit[1]), textContent: "@" + hit[1] }) : el("a", { href: hit[0], target: "_blank", rel: "noopener noreferrer", textContent: hit[0] }));
    }
    out.append(text.slice(at)); return out;
  }
  find(name) { const hit = this.contacts().filter((c) => c.name === name); return hit.length === 1 ? hit[0] : null; }
  renderMsgs(jump) {
    if (!this.sel || !this.msgs) return;
    const box = this.msgs, end = jump || this.atEnd(60), top = box.scrollTop, dm = this.sel.kind === "dm", self = `@[${this.board.name}]`, out = [];
    const all = [...this.history.values()].filter((m) => this.of(m)).sort((a, b) => a.when - b.when), rows = all.slice(-this.shown);
    if (all.length > rows.length) out.push(div("emp", btn("Show older messages", () => { const h = box.scrollHeight; this.shown += PAGE; this.renderMsgs(); box.scrollTop = box.scrollHeight - h; })));
    let day = "";
    for (const m of rows) {
      const d = new Date(m.when * 1000).toDateString(), hops = m.hops == null || m.hops < 0 ? null : m.hops & 63;
      if (d !== day) { out.push(div("sep", this.stamp(m.when).split(" ")[0])); day = d; }
      if (m.id === this.mark) out.push(div("sep fresh", "New messages"));
      const mine = m.out, way = mine || hops == null ? null : hops ? badge("H", hops + "H", hops + " hops") : m.flood ? badge("F", "F", "Flood, heard directly") : badge("D", "D", "Direct");
      out.push(el("div", { className: "msg" + (m.unread ? " un" : "") + (!mine && m.text.includes(self) ? " me" : "") },
        el("span", { className: "acts" }, m.scope && !dm ? badge("sc", m.scope, "Region") : null, !mine && m.sender && this.canWrite ? btn("RPL", () => this.mention(m.sender), "p", { title: "Reply to sender" }) : null, this.canEdit ? btn("Del", () => this.confirm("Delete message", "Delete this message, on the device and in Home Assistant?", "Delete", () => this.act("delete", { message: m.id })), "r") : null, way),
        el("span", { className: "tm", textContent: this.stamp(m.when, "clock"), title: this.stamp(m.when) + (m.snr != null ? " · SNR " + m.snr : "") }),
        m.sender ? el("span", { className: "who", style: "color:" + (mine ? "#8cc8ff" : this.tint(m.sender)), textContent: m.sender, onclick: () => { const c = mine ? null : this.find(m.sender); if (c) { this.tab = "contacts"; this.person = c.pubKey; this.render(); } else if (!mine) this.mention(m.sender); } }) : null,
        mine && m.delivery ? el("span", { className: "st", textContent: "→ " + m.delivery }) : null, this.body(m.text)));
    }
    box.replaceChildren(...(rows.length ? out : [div("emp", "No messages")]));
    box.scrollTop = end ? box.scrollHeight : top;
    if (jump) requestAnimationFrame(() => (box.scrollTop = box.scrollHeight));
    this.down.hidden = this.atEnd(200); this.markRead();
  }
  markRead() {
    if (this.touched && this.tab === "msgs" && this.sel && this.canWrite && document.visibilityState === "visible" && [...this.history.values()].some((m) => m.unread && this.of(m))) this.act("read", { kind: this.sel.kind, key: this.sel.key });
  }
  pickScope(chan) {
    const b = this.board, now2 = chan ? (chan.unscoped ? "unscoped" : chan.scope || "none") : b.default_scope || "none";
    const list = [["none", chan ? `Default (${b.default_scope || "no scope"})` : "None (off)"], ...b.regions.map((r) => [r, r]), ...(chan && b.default_scope ? [["unscoped", "Unscoped (all repeaters)"]] : [])];
    const box = this.dialog(chan ? "Scope for " + chan.name : "Default Scope", ...list.map(([v, t]) => btn(t, () => { box.remove(); this.act("channel", { action: "scope", name: chan?.name || "", scope: v }, "Scope updated"); }, "opt" + (v === now2 ? " p" : ""))), div("row", btn("Cancel", () => box.remove())));
  }
  addChannel() {
    const name = el("input", { maxLength: 31, autocomplete: "off", spellcheck: false, placeholder: "#tag or private name" }), key = el("input", { maxLength: 64, autocomplete: "off", spellcheck: false, placeholder: "secret key (base64 / hex) or leave blank" }), bad = el("p", { className: "bad" });
    const scope = el("select", {}, ...[["", `Default (${this.board.default_scope || "no scope"})`], ...this.board.regions.map((r) => [r, r])].map(([v, t]) => el("option", { value: v, textContent: t })));
    const add = async (n, k) => { try { const got = await this.ws("channel", { entry_id: this.entry, action: "add", name: n, key: k, scope: scope.value }); box.remove(); this.note("Channel added: " + got); } catch (e) { bad.textContent = e.message || e; } };
    const box = this.dialog("Add channel", el("p", { textContent: "#name: open channel, the key comes from the name. Any other name: private channel; without a key the device makes a new one." }), el("label", {}, "Name", name), el("label", {}, "Key (optional)", key), el("label", {}, "Scope", scope), bad,
      div("row", this.board.channels.some((c) => c.name === "Public") ? null : btn("Public", () => add("Public", "")), btn("Cancel", () => box.remove()), btn("Add", () => add(name.value, key.value), "p")));
    name.focus();
  }

  // --- map ---
  async renderMap() {
    const map = el("div", { id: "map", className: this.dark ? "dark" : "" }), search = el("input", { placeholder: "Search name or key", ariaLabel: "Search" }), hits = el("div"), find = el("div", { className: "find", hidden: true }, search, hits);
    const kinds = [1, 2, 3, 4].map((n) => el("button", { type: "button", className: `b sel t${n}` + (!this.kinds.size || this.kinds.has(n) ? " on" : ""), textContent: TYPE[n], onclick: () => { this.kinds.has(n) ? this.kinds.delete(n) : this.kinds.add(n); kinds.forEach((k, i) => k.classList.toggle("on", !this.kinds.size || this.kinds.has(i + 1))); this.markers(); } }));
    const pick = (ids) => () => { this.ids = ids; names.classList.toggle("on", !ids); idb.classList.toggle("on", ids); this.markers(); };
    const names = btn("Names", pick(false), this.ids ? "" : "on"), idb = btn("IDs", pick(true), this.ids ? "on" : ""), night = btn(this.dark ? "Light" : "Dark", () => { this.dark = !this.dark; map.classList.toggle("dark", this.dark); night.textContent = this.dark ? "Light" : "Dark"; });
    search.oninput = () => { const q = search.value.trim().toLowerCase(); hits.replaceChildren(...(q ? this.contacts().filter((c) => point(c.gps) && (this.nameOf(c).toLowerCase().includes(q) || c.pubKey.toLowerCase().startsWith(q))).slice(0, 30).map((c) => el("button", { type: "button", textContent: this.nameOf(c), onclick: () => this.show(c.pubKey) })) : [])); };
    this.main.replaceChildren(div("hdr", el("span", { className: "htl", textContent: "Map" })), div("leg", ...kinds, "Marker type"), div("mapw", map, div("mtl", names, idb, night, div("", btn("+", () => { find.hidden = !find.hidden; if (!find.hidden) search.focus(); }, "p", { ariaLabel: "Search", title: "Search" }), find))));
    if (!window.L) await new Promise((ok) => document.head.append(el("script", { src: "/mcterm_static/leaflet.js", onload: ok, onerror: ok })));
    if (!window.L || !map.isConnected) return;
    this.lmap = L.map(map, { preferCanvas: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, referrerPolicy: "origin", attribution: "© OpenStreetMap contributors" }).addTo(this.lmap);
    this.layer = L.layerGroup().addTo(this.lmap);
    const pts = this.contacts().map((c) => point(c.gps)).filter(Boolean), at = this.place;
    if (at) this.lmap.setView(at[0], at[1]); else if (this.board.position) this.lmap.setView(this.board.position, 11); else if (pts.length) this.lmap.fitBounds(pts, { maxZoom: 12, padding: [20, 20] }); else this.lmap.setView([this._hass.config.latitude, this._hass.config.longitude], 9);
    this.lmap.on("moveend", () => { this.place = [this.lmap.getCenter(), this.lmap.getZoom()]; this.markers(); });
    this.markers();
    if (this.focusOn) { this.show(this.focusOn); this.focusOn = null; }
  }
  show(key) { const c = this.contacts().find((x) => x.pubKey === key); if (!c) return; this.lmap.setView(point(c.gps), Math.max(13, this.lmap.getZoom())); this.markers(); this.marks.get(key)?.openPopup(); }
  markers() {
    if (!this.lmap) return;
    const open = [...(this.marks || new Map())].find(([, m]) => m.isPopupOpen?.())?.[0], area = this.lmap.getBounds().pad(0.3), marks = new Map(), rows = [];
    for (const c of this.contacts()) { const p = point(c.gps); if (p && (!this.kinds.size || this.kinds.has(c.type)) && area.contains(p)) rows.push([c, p]); }
    const named = rows.length <= 120;  // more names than that only hide each other
    this.layer.clearLayers();
    const put = (p, color, r, name, key, pop) => { const m = L.circleMarker(p, { radius: r, color: "#000", weight: 2, fillColor: color, fillOpacity: 0.95 }).bindPopup(pop, { autoPan: false }).addTo(this.layer); if (named || r > 8) m.bindTooltip(el("span", { textContent: name }), { permanent: true, direction: "right", offset: [7, 0], className: "lbl" }); marks.set(key, m); };
    for (const [c, p] of rows) put(p, DOT[c.type] || "#777", 7, this.ids ? this.short(c) : this.nameOf(c), c.pubKey, () => div("pop", el("b", { style: "color:" + this.tint(c.name), textContent: this.nameOf(c) }), el("span", {}, ...this.badges(c).filter(Boolean).flatMap((x) => [x, " "])), this.board.position ? el("span", { className: "u", textContent: far(this.board.position, p).toFixed(1) + " km" }) : null, btn("Details", () => { this.tab = "contacts"; this.person = c.pubKey; this.render(); })));
    if (this.board.position) put(this.board.position, "#ff3b30", 9, this.board.name, "self", () => div("pop", el("b", { textContent: this.board.name }), "This device"));
    this.marks = marks;
    if (open) marks.get(open)?.openPopup();
  }

  // --- Mgmt ---
  value(path) { const [g, k] = path.split("."); return this.board.settings?.[g]?.[k]; }
  needs(text) {
    return String(text || "").split(" ").filter(Boolean).every((part) => { const not = part[0] === "!", [path, want] = part.replace("!", "").split("="), v = this.dirty.has(path) ? this.dirty.get(path) : this.value(path); return not !== (want == null ? !["", "0", "false", "null", "undefined"].includes(String(v)) : String(+v) === want); });
  }
  open(id) { this.leave(() => { this.page = id; this.renderMain(); }); }
  tiles() {
    const own = this.board.admin ? [{ id: "ha", title: "Home Assistant", sub: "Contact list, messages to keep, access", group: "Home Assistant" }] : [];
    return [...this.pages.filter((p) => p.id === "sensors" || (this.board.admin && this.needs(p.n))), ...own];
  }
  renderMgmt() {
    const tiles = this.tiles(), groups = [...new Set(tiles.map((t) => t.group))], order = ["Device", "Radio", "Network", "Location", "Maintenance", "Advanced", "Home Assistant"].filter((g) => groups.includes(g));
    this.main.replaceChildren(div("hdr", el("span", { className: "htl", textContent: "Mgmt" })), div("mc", div("mgw", ...order.flatMap((g) => [div("sh", g), div("mgg", ...tiles.filter((t) => t.group === g).map((t) => el("button", { type: "button", className: "mgb", onclick: () => this.open(t.id) }, el("b", { textContent: t.title }), el("small", { textContent: t.sub }))))]))));
  }
  renderPage() {
    const tiles = this.tiles(), at = tiles.findIndex((t) => t.id === this.page), page = tiles[at];
    if (!page) { this.page = null; return this.renderMgmt(); }
    const step = (n) => btn(n < 0 ? "◀" : "▶", () => this.open(tiles[at + n].id), "", { disabled: !tiles[at + n], ariaLabel: n < 0 ? "Previous page" : "Next page" });
    this.save = btn("Save", () => this.saveAll(), "p", { disabled: true, hidden: !(page.rows || []).some((r) => r.k) });
    this.rows = div("mc");
    this.main.replaceChildren(div("hdr", btn("▦", () => this.open(null), "", { ariaLabel: "Overview", title: "Overview" }), step(-1), el("span", { className: "htl mid", textContent: page.title }), this.save, step(1)), this.rows);
    this.fillPage(page);
  }
  // Live values change in place; the page is drawn again only when nobody is typing.
  refreshPage(what) {
    for (const x of this.rows.querySelectorAll("[data-live]")) x.textContent = this.read(x.dataset.live);
    if (this.page === "sensors") this.fillCurves();
    if ((what.has("settings") || what.has("channels") || what.has("contacts") && this.page === "contacts") && !this.shadowRoot.activeElement?.closest?.(".kc")) { const top = this.rows.scrollTop; this.fillPage(this.tiles().find((t) => t.id === this.page)); this.rows.scrollTop = top; }
  }
  read(path) {
    const v = this.value(path);
    if (v == null || v === "") return "--";
    if (path === "status.nowTs") return this.stamp(v);
    return ["wifiConnected", "bleConnected"].some((k) => path.endsWith(k)) ? (+v ? "Yes" : "No") : path.endsWith("BudgetPct") ? v + " %" : String(v);
  }
  line(label, ...kids) { return div("kr", el("div", { className: "kk", textContent: label }), div("kc", ...kids)); }
  fillPage(page) {
    const own = { ha: () => this.haRows(), channels: () => this.channelRows(), sensors: () => this.sensorRows() }[page.id]?.() || [], rows = page.id !== "ha" && this.board.admin ? page.rows.filter((r) => this.needs(r.n)).map((r) => this.row(r)) : [];
    const more = page.id === "contacts" ? [div("sh", "Blocked"), ...(this.board.settings.blocked.length ? this.board.settings.blocked.map((b) => this.line(b.name || b.key, btn("Unblock", () => this.act("action", { name: "unblock", value: b.key + " " + b.name }, "Unblocked"), "", { disabled: !this.canEdit }))) : [div("emp", "Nobody is blocked")])] : [];
    const note = page.id !== "ha" && page.id !== "sensors" && !this.canEdit ? [div("hlp", this.why + ": values can be read, not changed.")] : [];
    this.rows.replaceChildren(...note, ...own, ...rows, ...more); this.saveState();
    if (page.id === "sensors") this.fillCurves(true);
  }
  saveState() { if (this.save) this.save.disabled = !this.dirty.size || !this.canEdit; }
  row(r) {
    if (r.t === "head") return div("sh", r.l);
    if (r.t === "hint") return div("hlp", r.l);
    if (r.t === "info") return this.line(r.l, el("span", { className: "kv", textContent: this.read(r.v), "data-live": r.v }));
    if (r.t === "act") return this.line(r.l, ...r.b.map(([text, name, value, cls, ask]) => btn(text, () => { const run = () => this.act("action", { name, value: name === "clock" ? this.localTime() : value }, "Done"); ask ? this.confirm(r.l, ask, text, run) : run(); }, cls, { disabled: !this.canEdit, title: this.canEdit ? "" : this.why })));
    const path = r.g + "." + r.k, stored = this.shownValue(r, this.value(path)), value = this.dirty.has(path) ? this.dirty.get(path) : stored, off = !this.canEdit;
    const line = this.line(r.l), box = line.querySelector(".kc");
    const set = (v, redraw) => { v = String(v); v === stored ? this.dirty.delete(path) : this.dirty.set(path, v); line.classList.toggle("dirty", this.dirty.has(path)); this.saveState(); if (redraw && this.pages.some((x) => x.rows.some((y) => (y.n || "").includes(path)))) { const top = this.rows.scrollTop; this.fillPage(this.tiles().find((t) => t.id === this.page)); this.rows.scrollTop = top; } };
    const drop = (list) => { if (!list.some(([v]) => String(v) === value)) list = [[value, value === "" ? "--" : value], ...list]; return el("select", { disabled: off, ariaLabel: r.l, onchange: (e) => set(e.target.value, true) }, ...list.map(([v, t, no]) => el("option", { value: v, textContent: t, disabled: !!no, selected: String(v) === value }))); };
    const picks = (items, join) => { box.classList.add("pick"); const on = new Set(items.filter((i) => i.on).map((i) => i.v)); return items.length ? items.map((i) => el("label", {}, el("input", { type: "checkbox", checked: i.on, disabled: off, onchange: (e) => { e.target.checked ? on.add(i.v) : on.delete(i.v); set(join([...on])); } }), i.l)) : [el("span", { className: "u", textContent: "Nothing to pick yet" })]; };
    if (r.t === "sel") box.append(drop(r.o));
    else if (r.t === "presets") box.append(drop([["0", "Custom", value !== "0"], ...this.board.settings.presets.map((p, i) => [String(i + 1), `${p[0]} (${p[2] || p[1]})`, p[2]])]));
    else if (r.t === "channel") box.append(drop(this.board.channels.map((c) => [String(c.idx), `#${c.idx} ${c.name}`])));
    else if (r.t === "pct") { const n = el("span", { className: "u", textContent: value + "%" }); box.append(el("input", { type: "range", min: r.lo, max: r.hi, value, disabled: off, ariaLabel: r.l, oninput: (e) => { n.textContent = e.target.value + "%"; set(e.target.value); } }), n); }
    else if (r.t === "bits") box.append(...r.o.map(([bit, text]) => el("label", {}, el("input", { type: "checkbox", checked: !!(+value & bit), disabled: off, onchange: (e) => set(e.target.checked ? (this.dirty.get(path) ?? value) | bit : (this.dirty.get(path) ?? value) & ~bit) }), text)));
    else if (r.t === "people") { const on = value.toLowerCase().split(",").filter(Boolean), all = this.contacts().filter((c) => c.type === 1 && c.on); box.append(...picks([...on.filter((k) => !all.some((c) => c.pubKey.toLowerCase() === k)).map((k) => ({ v: k, l: k.slice(0, 12) + "…", on: true })), ...all.map((c) => ({ v: c.pubKey.toLowerCase(), l: this.nameOf(c), on: on.includes(c.pubKey.toLowerCase()) }))], (l) => l.slice(0, 8).join(","))); }
    else if (r.t === "names") { const on = value.split("\n").filter(Boolean), all = [...new Set([...on, ...this.contacts().filter((c) => c.type === 1 && c.on && c.name).map((c) => c.name)])]; box.append(...picks(all.map((n) => ({ v: n, l: n, on: on.includes(n) })), (l) => l.slice(0, 8).join("\n"))); }
    else if (r.t === "chans") { const mask = BigInt(value || 0); box.append(...picks(this.board.channels.map((c) => ({ v: c.idx, l: c.name, on: !!((mask >> BigInt(c.idx)) & 1n) })), (l) => l.reduce((a, i) => a | (1n << BigInt(i)), 0n))); }
    else if (r.t === "area") box.append(el("textarea", { value, disabled: off, ariaLabel: r.l, oninput: (e) => set(e.target.value) }));
    else box.append(el("input", { type: r.t === "num" ? "number" : r.t === "time" ? "time" : "text", ...(r.t === "num" ? { min: r.lo, max: r.k === "tx_power_dbm" ? this.value("node.tx_power_dbm_max") || r.hi : r.hi, step: "any" } : { maxLength: r.max }), value, disabled: off, placeholder: r.p || "", ariaLabel: r.l, autocomplete: "off", oninput: (e) => set(e.target.value) }));
    if (r.u && r.t !== "pct") box.append(el("span", { className: "u", textContent: r.u }));
    line.classList.toggle("dirty", this.dirty.has(path));
    return line;
  }
  shownValue(r, v) {
    if (v == null) return "";
    if (r.t === "hops") return +v > 0 ? String(v - 1) : "-";
    if (r.t === "time") return +v >= 1440 ? "" : two(Math.floor(v / 60)) + ":" + two(v % 60);
    return String(v === true ? 1 : v === false ? 0 : v);
  }
  localTime() { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; }
  async saveAll() {
    this.save.disabled = true; let ok = 0; const bad = [];
    for (const [path, value] of [...this.dirty]) { try { await this.ws("set", { entry_id: this.entry, path, value }); this.dirty.delete(path); ok++; } catch (e) { bad.push(e.message || String(e)); } }
    this.note(bad.length ? "Not saved: " + bad.join(" · ") : ok === 1 ? "Saved" : ok + " settings saved", !!bad.length);
    if (this.page) this.fillPage(this.tiles().find((t) => t.id === this.page));
  }
  channelRows() {
    const b = this.board, off = { disabled: !this.canEdit }, region = el("input", { maxLength: 23, placeholder: "scope name", ariaLabel: "Scope name", ...off });
    return [this.line("Channel", btn("Add / Join", () => this.addChannel(), "p", off)), div("sh", "Scopes"),
      this.line("Add Scope", region, btn("Add", async () => { if (region.value.trim() && (await this.act("channel", { action: "region_add", name: region.value.trim() }, "Scope added"))) region.value = ""; }, "p", off)),
      this.line("Default Scope", el("span", { className: "kv", textContent: b.default_scope || "None" }), btn("Set", () => this.pickScope(null), "", off)),
      ...b.regions.map((r, i) => this.line(String(i), el("span", { className: "kv", textContent: r }), btn("Del", () => this.confirm("Delete scope", `Delete scope ${r}? Channels that use it get the default scope.`, "Delete", () => this.act("channel", { action: "region_delete", name: r }, "Scope deleted")), "r", off))),
      div("sh", "Joined"), ...b.channels.map((c) => this.line("#" + c.idx, el("span", { className: "kv", textContent: (c.private ? "🔒 " : "") + c.name }), btn(c.unscoped ? "Unscoped" : c.scope || "Def", () => this.pickScope(c), "", off), btn("Del", () => this.confirm("Delete channel", `Delete ${c.name} with all its messages, on the device and in Home Assistant?`, "Delete", () => this.act("channel", { action: "delete", name: c.name }, "Channel deleted")), "r", off))),
      div("hlp", "Channel keys are neither stored nor shown in Home Assistant. Share a channel from the device or its own WebUI.")];
  }
  haRows() {
    const b = this.board, log = b.log, save = (o) => this.act("options", o, "Saved").then(() => this.page === "ha" && this.fillPage({ id: "ha" }));
    const drop = (value, list, on) => el("select", { onchange: (e) => on(e.target.value) }, ...list.map(([v, t]) => el("option", { value: v, textContent: t, selected: String(v) === String(value) })));
    const yes = (on, key) => drop(on ? 1 : 0, [[0, "Disabled"], [1, "Enabled"]], (v) => save({ [key]: v === "1" }));
    const num = (value, low, high, key) => el("input", { type: "number", min: low, max: high, value, onchange: (e) => { if (e.target.value !== "" && e.target.checkValidity()) save({ [key]: Math.round(+e.target.value) }); else { this.note(`${low} to ${high}`, true); e.target.value = value; } } });
    const types = ["companion", "repeater", "room", "sensor"], most = Math.max(10, log.log_hops < log.any ? log.log_hops : 0);
    return [div("hlp", "These settings belong to Home Assistant and change nothing on the device. They are saved at once."), div("sh", "Contacts in Home Assistant"),
      this.line("Own contact list", yes(log.log_contacts, "log_contacts")), div("hlp", "Keeps every node the device hears, also those that no longer fit into its own list."),
      ...(log.log_contacts ? [this.line("Max contacts", num(log.log_max, ...log.range, "log_max"), el("span", { className: "u", textContent: `${this.known.size} stored, up to ${log.range[1]}` })),
        this.line("Add types", ...types.map((k, i) => el("label", {}, el("input", { type: "checkbox", checked: log.log_types.includes(k), onchange: (e) => save({ log_types: e.target.checked ? [...log.log_types, k] : log.log_types.filter((x) => x !== k) }) }), TYPE[i + 1]))),
        this.line("Add Max Hops", drop(log.log_hops, [[log.any, "no limit"], [0, "0 = direct"], ...Array.from({ length: most }, (_, i) => [i + 1, String(i + 1)])], (v) => save({ log_hops: +v }))),
        this.line("Overwrite oldest", yes(log.log_overwrite, "log_overwrite")), this.line("Remove after", num(log.log_days, 0, 3650, "log_days"), el("span", { className: "u", textContent: "days without being heard, 0 = never" }))] : []),
      div("sh", "Messages in Home Assistant"), this.line("Messages to keep", num(b.keep, ...b.keep_range, "keep_messages")),
      div("sh", "Access"), this.line("Who may use this page", drop(b.share, [["admin", "Administrators only"], ["read", "All users, read only"], ["write", "All users, read and write"]], (v) => save({ share: v }))), div("hlp", "Direct messages are included. Mgmt stays with administrators."),
      this.line("WebUI of the device", el("a", { href: "http://" + b.host, target: "_blank", rel: "noreferrer", textContent: "Open", style: "color:#8cc8ff" }), el("span", { className: "u", textContent: "files, backups, passwords, firmware upload" }))];
  }

  // --- sensors: values from the device, curves from what Home Assistant recorded ---
  sensorRows() {
    this.sens = div("cards"); this.spans = [3, 24, 168].map((h) => btn(h < 100 ? h + " h" : "7 d", () => { this.hours = h; this.fillCurves(true); }));
    return [div("leg", ...this.spans, "recorded by Home Assistant"), this.sens, ...this.board.sensors.info.map(([k, v]) => this.line(k, el("span", { className: "kv", textContent: v })))];
  }
  async loadCurves() {
    const ids = this.board.sensors.rows.map((x) => x.entity).filter(Boolean), hours = this.hours, end = Date.now(); let start = end - hours * 36e5;
    this.curvesAt = end;
    if (!ids.length) return;
    let got = {};
    try { got = await this._hass.connection.sendMessagePromise({ type: "history/history_during_period", start_time: new Date(start).toISOString(), end_time: new Date(end).toISOString(), entity_ids: ids, minimal_response: true, no_attributes: true, significant_changes_only: false }); } catch (e) { /* history is switched off: values without curves */ }
    if (hours !== this.hours) return;
    // less recorded than asked for (new device): the curve begins where the record does
    start = Math.max(start, Math.min(...Object.values(got).map((x) => (x[0] ? x[0].lu * 1000 : end)), end - 6e4)); this.since = start;
    const n = 120, step = (end - start) / n;
    this.curves = Object.fromEntries(ids.map((id) => {
      const sum = Array(n).fill(0), cnt = Array(n).fill(0), hold = Array(n).fill(null); let last = null, at = 0;
      const fill = (to) => { for (; at < Math.min(n, to); at++) hold[at] = last; };  // recorded are changes only: a value holds until the next
      for (const x of got[id] || []) { const i = Math.max(0, Math.min(n - 1, Math.floor((x.lu * 1000 - start) / step))), v = x.s === "" || isNaN(x.s) ? null : +x.s; fill(i); if (v != null) { sum[i] += v; cnt[i]++; } last = v; }
      fill(n); return [id, hold.map((v, i) => (cnt[i] ? sum[i] / cnt[i] : v))];
    }));
    this.fillCurves();
  }
  curve(points) {
    const vals = points.filter((v) => v != null);
    if (vals.length < 2) return null;
    const lo = Math.min(...vals), hi = Math.max(...vals), room = Math.max((hi - lo) * 0.1, Math.abs(hi) * 0.005, 0.05), a = lo - room, b = hi + room, NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 300 60"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    let d = "", pen = false;
    points.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? "L" : "M") + ((i * 300) / (points.length - 1)).toFixed(1) + " " + (60 - ((v - a) * 60) / (b - a)).toFixed(1); pen = true; });
    const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("style", "fill:none;stroke:#6eff9c;stroke-width:1.6"); p.setAttribute("vector-effect", "non-scaling-stroke"); svg.append(p);
    return { svg, lo, hi };
  }
  fillCurves(fresh) {
    if (!this.sens?.isConnected) return;
    this.spans.forEach((x, i) => x.classList.toggle("p", [3, 24, 168][i] === this.hours));
    const num = (v, d) => (v == null ? "--" : v.toFixed(d)), rows = this.board.sensors.rows;
    this.sens.replaceChildren(...(rows.length ? rows.map((s) => {
      const c = s.entity && this.curve(this.curves[s.entity] || []);
      return el("button", { type: "button", className: "sens", title: "History", onclick: () => s.entity && this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: s.entity } })) },
        div("top", el("span", { textContent: s.label }), el("b", { textContent: num(s.value, s.digits) + " " + s.unit })), c ? c.svg : div("noh", "No history yet"), c ? div("ends", el("span", { textContent: "min " + num(c.lo, s.digits) }), el("span", { textContent: "since " + this.stamp(this.since / 1000) }), el("span", { textContent: "max " + num(c.hi, s.digits) })) : null);
    }) : [div("emp", "This device reports no sensor values.")]));
    if (fresh || Date.now() - (this.curvesAt || 0) > 60000) this.loadCurves();
  }
}
if (!customElements.get("mcterm-panel")) {
  customElements.define("mcterm-panel", McTermPanel);
  customElements.define("mcterm-card", class extends McTermPanel {});
  (window.customCards = window.customCards || []).push({ type: "mcterm-card", name: "MC-Term", description: "Contacts, messages, map and management of a MeshCore device", documentationURL: "https://github.com/dabeani/meshcoreterm-ha" });
}
