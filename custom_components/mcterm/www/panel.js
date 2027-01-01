// MC-Term page and dashboard card for Home Assistant: contacts, messages, map and management in the layout of the
// MC-Term web interface. It shows what Home Assistant has stored; nothing is loaded from the device.
// Plain web component, no build step. Names and texts come from the radio: they are only ever set as text, never as HTML.
const CSS = `
:host{--bg:#0d1118;--pn:#131a24;--ln:#273348;--tx:#eef3ff;--mu:#8a9ab8;--bl:#1b6dff;--ye:#cca40a;--gn:#1d8d56;--rd:#a33a3a;--or:#8a5a10;--ac:#49a7ff;--ac2:#193f6f;
--st:var(--safe-area-inset-top,0px);--sb:var(--safe-area-inset-bottom,0px);display:block;height:calc(100vh - var(--st) - var(--sb));height:calc(100dvh - var(--st) - var(--sb));box-shadow:0 0 0 max(var(--st),var(--sb)) #0d121b;color:var(--tx);background:var(--bg);color-scheme:dark;font:13px/1.35 "IBM Plex Sans","Source Sans 3","Trebuchet MS",sans-serif}
:host([tab=msgs]){--ac:#ff9f43;--ac2:#6a3d17}:host([tab=map]){--ac:#55d78b;--ac2:#1b5a37}:host([tab=mgmt]){--ac:#b78cff;--ac2:#4e367e}
:host([card]){box-shadow:none;border:1px solid var(--ln);border-radius:var(--ha-card-border-radius,12px);overflow:hidden}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}
button,input,select,textarea{font:inherit;color:inherit}:focus-visible{outline:2px solid var(--ac);outline-offset:-1px}
::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-thumb{background:#2a3850;border-radius:6px}
.app{container-type:inline-size;position:relative;height:100%;display:flex;flex-direction:column;background:linear-gradient(180deg,#0d121b,#0b1018)}
.sb{display:flex;align-items:center;gap:6px;height:30px;flex:none;padding:0 6px;background:linear-gradient(90deg,#0d1118,#111a2a);border-bottom:1px solid var(--ln)}
.sb .side{flex:1 1 0;display:flex;align-items:center;gap:6px;min-width:0}.sb .side.r{justify-content:flex-end}
.sb img{width:18px;height:18px;display:block}.sb .tt{font-size:11px;font-weight:700;letter-spacing:.06em;color:#d9e7ff;text-transform:uppercase}
.sb select{appearance:none;background:none;border:0;padding:0;min-width:0;max-width:100%;color:var(--mu);font-size:11px;text-overflow:ellipsis;cursor:pointer}.sb select:disabled{opacity:1;cursor:default}.sb option{background:var(--pn);color:var(--tx)}
.led{width:12px;height:12px;border-radius:50%;border:1px solid var(--tx);flex:none;background:#4a5568}.led.on{background:var(--bg)}.led.on.rx{background:#2fbf71}.led.on.tx{background:#e04545}
.pill{font:700 9px/17px "IBM Plex Sans","Trebuchet MS",sans-serif;letter-spacing:.04em;padding:0 7px;border:1px solid var(--rd);border-radius:99px;background:#142035;color:#ffd0d0;white-space:nowrap}.pill.on{color:#6eff9c;border-color:var(--gn)}
.bat{display:flex;align-items:center;gap:3px;font-size:10px;font-weight:600;white-space:nowrap}.bat i{width:15px;height:8px;border:1px solid var(--tx);border-radius:2px;padding:1px;display:block}.bat i b{display:block;height:100%;background:#4ade80}
.alm{flex:none;display:flex;align-items:center;gap:8px;padding:7px 10px;background:#7a1010;border-bottom:1px solid #ff6060;color:#fff;font-size:13px;overflow-wrap:anywhere;animation:alm 1s steps(2,jump-none) infinite alternate}.alm span{flex:1;min-width:0}@keyframes alm{to{background:#c01818}}@media (prefers-reduced-motion:reduce){.alm{animation:none}}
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
.lk{width:13px;flex:none;text-align:center;color:var(--ye);font-size:11px}.lr.fo,.kr.fo{background:#262e3c;border-color:#0b1018;box-shadow:none}.lr.fo:hover{background:#313b4c}.lr.fo .nm,.kr.fo .kk{font-weight:700;color:var(--tx)}
.lr.in,.kr.in{width:calc(100% - 13px);margin-left:13px;border-left:2px solid #56607a}.fi{display:inline-block;flex:none;width:30px;height:16px;margin-right:2px;vertical-align:-3px}.kk .fi{margin-left:-13px}.kk .fi path:first-child{display:none}
.bgs{display:flex;gap:2px;flex:none;align-items:center;margin-left:auto}
.b{display:inline-block;padding:0 3px;border-radius:2px;text-align:center;font-size:10px;line-height:16px;border:1px solid #1a2540;background:#0f1520;color:var(--tx);white-space:nowrap}
.b.t1{background:#000;border-color:#fff}.b.t2{background:#ffa500;border-color:#000;color:#000}.b.t3{background:#00f;border-color:#fff;color:#fff}.b.t4{background:#0f0;border-color:#000;color:#000}
.b.D,.b.gp{background:#0d3520;border-color:var(--gn);color:#6eff9c}.b.F,.b.sc{background:#1b2a6d;border-color:var(--bl);color:#80b0ff}.b.H,.b.df{background:#3a2a10;border-color:var(--or);color:#ffb060}
.b.fv{background:#33280a;border-color:var(--ye);color:#ffd060}.b.tl{background:#202030;border-color:#405080;color:#7090c0}.b.ha{background:#063344;border-color:#18bcf2;color:#7fdcff}
.b.ag{color:var(--mu);background:#0b1018}.b.ag.on{color:#000;background:#2fbf71;border-color:var(--gn)}.b.ag.no2{color:#fff;background:var(--rd);border-color:var(--rd)}.b.cn{background:#000;border-color:#fff}.b.cn b{color:#ff4040}
.b.sel{opacity:.3;cursor:pointer;line-height:20px;padding:0 6px}.b.sel.on{opacity:1}
.kk{flex:none;width:150px;color:var(--mu);font-size:12px;overflow-wrap:anywhere}.kr.in .kk{width:135px}.kc{flex:1;min-width:0;display:flex;align-items:center;gap:6px;max-width:760px;flex-wrap:wrap}.kv{overflow-wrap:anywhere;font-size:12px}.u{color:var(--mu);font-size:12px}
.kc select:has(option.on:checked){background:#1b3a6d!important}.kc select:has(option.off:checked){background:#484848!important}.kc option{background:#0b1018}
.kc input:not([type=checkbox]):not([type=range]),.kc select,.kc textarea,.sr input,.dlg input,.dlg select{flex:1;min-width:60px;background:#0b1018;border:1px solid var(--ln);border-radius:3px;padding:3px 6px;font-size:12px;min-height:25px}
.kc textarea{min-height:48px;resize:vertical}.kc input[type=range]{flex:1;accent-color:var(--ac)}option{background:var(--pn);color:var(--tx)}
.kr.dirty{box-shadow:inset 3px 0 0 #e6a23c}.kr.dirty .kk{color:#e6a23c}.kc label{display:flex;gap:5px;align-items:center;white-space:nowrap}.pick{flex-direction:column;align-items:flex-start!important;max-height:190px;overflow-y:auto;flex-wrap:nowrap!important}
.sh{padding:4px 7px;background:#0b1118;color:var(--ye);font-size:11px;font-weight:700;border-top:1px solid var(--ln);border-bottom:1px solid var(--ln)}
.hlp{color:#9bb4d8;font-size:11px;padding:6px 8px;border-bottom:1px dashed color-mix(in srgb,var(--ac) 45%,#2a3b58);background:#0e1624}
.emp{padding:28px 12px;text-align:center;color:var(--mu)}
.mgw{padding:6px}.mgg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:5px 0 9px}.mgb{background:var(--pn);border:1px solid var(--ln);border-radius:4px;padding:11px 4px;text-align:center;cursor:pointer;font-size:12px}.mgb:hover{background:#1a2a40;border-color:#3a5080}.mgb b{display:block}.mgb small{color:var(--mu);font-size:10px;display:block;margin-top:3px}
.leg{display:flex;flex-wrap:wrap;gap:4px;align-items:center;flex:none;padding:6px 8px;border-bottom:1px solid var(--ln);background:#0f1726;color:#9ab0cf;font-size:11px}
.msg{padding:4px 7px;border-left:2px solid var(--ln);border-bottom:1px solid #1a2333;font-size:13px}.msg{cursor:pointer}.msg:hover{background:#121b28}.msg.un{border-left-color:#f0801a}.msg.me{background:#1c2438}.msg:after{content:"";display:block;clear:both}
.msg .tm{color:var(--ye);font-size:11px;margin-right:6px;font-variant-numeric:tabular-nums}.msg .acts{float:right;display:flex;gap:2px;margin-left:8px}.msg .acts .btn{min-height:22px;padding:0 6px;font-size:11px}.msg .acts .b{line-height:20px;min-width:24px}
.who{display:inline-block;max-width:16em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle;margin-right:6px;padding:0 9px;border-radius:10px;line-height:19px;font-size:12px;font-weight:600;border:1px solid currentColor;background:#0b1018;cursor:pointer}
.st{white-space:nowrap;color:var(--mu);font-size:11px;margin-right:6px}.msg .tm{background:none;border:0;padding:0;cursor:pointer}.msg .tm:hover{text-decoration:underline}
.hop{background:none;border:0;padding:0;font-size:inherit;line-height:inherit;text-align:left;color:inherit}button.hop{cursor:pointer}button.hop:hover{text-decoration:underline}.hop i,.mono{font-family:"JetBrains Mono",Consolas,monospace;font-style:normal;color:var(--mu)}.way{margin-top:4px;font-size:11px;line-height:1.6}.mut{color:var(--mu)}.cdh{padding:2px 0}.cdh .nam{text-decoration:underline;font-weight:600}
.ab{display:flex;gap:4px;padding:5px 7px;flex-wrap:wrap;border-bottom:1px solid var(--ln)}.kr .kv{flex:1;min-width:0}.bdy{padding:6px 7px;background:var(--pn);border-bottom:1px solid var(--ln);font-size:13px}.mini{height:160px;border-bottom:1px solid var(--ln);background:#0b1018;z-index:0;position:relative}.b.sf{background:#123a34;border-color:#2a8a78;color:#8ff0dc}.tx{white-space:pre-wrap;overflow-wrap:anywhere}.tx a{color:#8cc8ff}.at{font-weight:700}
.sep{display:flex;align-items:center;gap:10px;color:var(--mu);font-size:11px;padding:5px 8px}.sep:before,.sep:after{content:"";flex:1;height:1px;background:var(--ln)}.sep.fresh{color:#f0801a}
.sr{display:flex;gap:5px;align-items:center;flex:none;padding:6px 7px;border-top:1px solid var(--ln);background:#0d1220}.sr input{min-height:30px;font-size:13px}.cnt{color:var(--mu);font-size:11px;font-variant-numeric:tabular-nums}.cnt.over{color:#ff8a8a}
.hdr select{background:#2a3246;border:1px solid var(--ln);border-radius:3px;min-height:25px;max-width:130px;font-size:12px}
.sfs{display:flex;flex-direction:column;gap:8px;padding:8px 7px 10px;background:var(--pn);border-bottom:1px solid var(--ln);font-size:11px;color:var(--mu)}.sfs>*{width:100%;max-width:720px}.sfs b{font-size:13px;color:var(--tx)}
.sfc{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;border:1px solid var(--ln);border-left:4px solid var(--gn);border-radius:10px;background:#0f1622;padding:8px 10px}.sfc.std{border-left-color:var(--ac)}.sfc.wait{border-left-color:#e6a23c}.sfc.edit{border-left-color:var(--ac);flex-direction:column;align-items:stretch;gap:8px}
.sfc .big{font-size:20px;font-weight:700;line-height:1.1;min-width:48px;color:var(--tx)}.sfc small{display:block;font-size:11px;font-weight:400;color:var(--mu)}.sfc .say{flex:1 1 150px;min-width:0}.sfc .say b{display:block;color:#5fd39a}.sfc.std .say b{color:var(--ac)}.sfc.wait .say b{color:#e6a23c}.sfc .two{display:flex;gap:8px}
.sfg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.sfg button,.sfadd{min-height:34px;border-radius:8px;border:1px solid var(--ln);background:#1a2336;color:var(--tx);cursor:pointer;padding:3px 4px}.sfg .on{border-color:var(--ac);background:#2c4a78;font-weight:700}.sfg small{font-size:10px;line-height:1.15}.sfg :disabled{opacity:.45;cursor:default}.sfs .sfadd{border:1px dashed var(--ac);background:none;color:var(--ac);font-weight:700}
.plc{display:inline-flex;align-items:center;gap:3px;flex:none;max-width:45%;color:#c8ced8;font-size:11px;overflow:hidden;white-space:nowrap}.plc svg{width:13px;height:11px;flex:none}.b.ur{background:#c53912;border-color:#e04020;color:#fff}.b.ur svg{width:12px;height:12px;display:block;margin:2px 0}
.hb{flex:none;width:25px;min-height:25px;border:1px solid var(--ln);border-radius:50%;background:none;color:var(--ac);font-weight:700;cursor:pointer;padding:0}.ov .hq{max-height:60vh;overflow-y:auto}.hq p{margin:0 0 7px}.hq b{color:var(--tx)}
.stops{display:flex;flex-direction:column;gap:3px;font-size:12px}.stops>div{display:flex;align-items:center;gap:5px}.stops .nm{flex:1}.pl{max-height:46vh;overflow-y:auto;border:1px solid var(--ln)}.pl label{flex-direction:row;align-items:center;gap:7px;padding:5px 7px;border-bottom:1px solid var(--ln);color:var(--tx);font-size:12px;cursor:pointer}.pl .nm{flex:1}
.emo{display:grid;grid-template-columns:repeat(auto-fill,minmax(38px,1fr));gap:3px}.emo button{min-height:36px;font-size:19px;padding:0}.prg{height:8px;background:#0b1018;border-radius:4px;overflow:hidden;margin:4px 7px}.prg i{display:block;height:100%;background:var(--ac)}.lg{display:block;padding:4px 7px;border-bottom:1px solid var(--ln);background:var(--pn);font-size:12px}.lg>div{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.wrn{padding:6px 8px;color:#ffd060;background:#33280a;border-bottom:1px solid var(--ye);font-size:12px}
.down{position:absolute;right:16px;bottom:56px;z-index:3}
#map{flex:1;min-height:0;z-index:0;background:#0b1018}#map.dark .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9) saturate(.6)}
.mapw{flex:1;min-height:0;display:flex;position:relative}.mtl{position:absolute;right:8px;top:8px;z-index:2;display:flex;gap:4px;align-items:flex-start}.mtl .btn.on{background:#55d78b;color:#000}
.find{width:min(260px,62vw);background:#0d1828;border:1px solid #1e3a5f}.find input{width:100%;background:#0b1018;border:0;border-bottom:1px solid #1e3a5f;padding:6px 7px}.find div{max-height:190px;overflow-y:auto}.find button{display:block;width:100%;text-align:left;background:#10192a;border:0;border-bottom:1px solid #1e2a40;padding:5px 7px;cursor:pointer}
.leaflet-container{font:inherit!important}.leaflet-popup-content-wrapper,.leaflet-popup-tip{background:#0d1828!important;border:1px solid #1e3a5f;color:var(--tx)!important}.leaflet-popup-content{margin:9px 12px!important;min-width:170px}
.leaflet-tooltip.lbl{background:#000c;color:#fff;border:1px solid #fff5;border-radius:3px;padding:0 4px;font-size:10px;line-height:15px;box-shadow:none}.leaflet-tooltip.lbl:before{display:none}
.pop{display:flex;flex-direction:column;gap:6px}.pop b{font-size:14px}
.ov{position:absolute;inset:0;z-index:10;display:grid;place-items:center;background:#000a;padding:12px}.dlg{width:min(420px,100%);max-height:100%;overflow-y:auto;padding:14px;background:var(--pn);border:1px solid var(--ac);border-radius:6px;display:flex;flex-direction:column;gap:9px;box-shadow:0 12px 40px #000}
.dlg h2{margin:0;font-size:14px}.dlg p{margin:0;color:#b9c8e2;font-size:12px}.dlg label{display:flex;flex-direction:column;gap:3px;color:var(--mu);font-size:11px}.dlg .row{display:flex;gap:6px;justify-content:flex-end}.dlg .bad{color:#ff9090}.dlg .opt{text-align:left;min-height:30px}.dlg .ck{flex-direction:row;align-items:center;gap:8px;color:var(--tx);font-size:12px;cursor:pointer}.dlg .ck input{flex:none;min-width:0;min-height:0;margin:0}.dlg .ck span{flex:1}.dlg .ck small{color:var(--mu)}.dlg .head{display:flex;justify-content:space-between;align-items:center}.dlg .warn{color:#f5c542}
.nt{position:absolute;left:50%;transform:translateX(-50%);bottom:62px;z-index:20;max-width:92%;padding:8px 14px;border-radius:5px;border:1px solid var(--gn);background:#0d3520;color:#d8ffe6;cursor:pointer}.nt.bad{border-color:var(--rd);background:#3a1818;color:#ffd8d8}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px;padding:6px}.sens{background:var(--pn);border:1px solid var(--ln);border-radius:4px;padding:8px;text-align:left;cursor:pointer}.sens:hover{border-color:var(--ac)}.sens .top{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px}.sens .top b{font-size:16px;color:#6eff9c;white-space:nowrap}.sens svg,.sens .noh{width:100%;height:60px;display:block;background:#0c1420;border:1px solid var(--ln)}.sens .noh{display:grid;place-items:center;color:var(--mu);font-size:11px}.sens .ends{display:flex;justify-content:space-between;color:var(--mu);font-size:10px;margin-top:3px}

@container (max-width:640px){.kk{width:112px}.kr.in .kk{width:97px}.kc input:not([type=checkbox]):not([type=range]),.kc select,.kc textarea,.sr input,.dlg input,.dlg select,.find input{font-size:16px!important}.btn{min-height:32px}.lr{min-height:36px}.kr{min-height:36px}.sb .vlt{display:none}.mgg{gap:3px}.msg .acts .btn{min-height:26px}.b.sel{line-height:24px}.tb{height:54px}.down{bottom:62px}}
`;
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...kids.flat().filter((k) => k != null && k !== false));
  return e;
};
const btn = (text, onclick, cls = "", more = {}) => el("button", { type: "button", className: "btn " + cls, textContent: text, onclick, ...more });
const div = (cls, ...kids) => el("div", { className: cls }, ...kids);
const STATE = { Enabled: "on", Disabled: "off" };   // look of a switch, see .kc select in the style
const badge = (cls, text, title) => el("span", { className: "b " + cls, textContent: text, title });
// An age that counts on by itself: the page's clock rewrites it from the time it stands for (see ages()).
const aging = (node, seen, zero = "now", tail = "") => { node.classList.add("agl"); Object.assign(node.dataset, { seen, zero, tail }); return node; };
const ageText = (seen, zero, tail) => span(Math.max(0, now() - seen)).replace("now", zero) + tail;
// The same rows in a new order (a contact heard again goes to the top): each row slides fast to its new place.
// `draw` replaces the rows; rows carry their key in data-k. Rows that come or go change the list at once.
const slide = (box, draw) => {
  const was = new Map([...box.children].filter((n) => n.dataset.k).map((n) => [n.dataset.k, n.getBoundingClientRect().top])), old = [...was.keys()];
  draw();
  const keys = [...box.children].map((n) => n.dataset.k).filter(Boolean);
  if (keys.length !== old.length || keys.join() === old.join() || !keys.every((k) => was.has(k)) || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const n of box.children) {
    if (!n.dataset.k) continue;
    const d = Math.max(-innerHeight, Math.min(innerHeight, was.get(n.dataset.k) - n.getBoundingClientRect().top));
    if (Math.abs(d) < 1) continue;
    Object.assign(n.style, { transition: "none", transform: `translateY(${d}px)`, position: d > 0 ? "relative" : "", zIndex: d > 0 ? "1" : "" });   // the row on its way up passes over the others
    requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(n.style, { transition: "transform .22s ease-out", transform: "" })));
    n.addEventListener("transitionend", () => Object.assign(n.style, { transition: "", position: "", zIndex: "" }), { once: true });
  }
};
// Arrow and folder, closed or open
const folderIcon = (open) => el("span", { className: "fi", innerHTML: `<svg viewBox="0 0 30 16" fill="#c8ced8" stroke="#c8ced8" stroke-linejoin="round" aria-hidden="true">${open
  ? '<path d="M1 6h9l-4.5 5z"/><path d="M14 13V3h5l2 2h6v2" fill="none" stroke-width="1.5"/><path d="M17 8h12l-3 6H14z"/>'
  : '<path d="M3 4v8l5-4z"/><path d="M14 3h5l2 2h7v9H14z"/>'}</svg>` });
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

// Search as on the device: every word must be found in the name, folder, type, key, fav or online / offline, in any order.
const WORDS = { 1: " user usr companion", 2: " repeater rpt", 3: " room server svr srv", 4: " sensor sns" };
const fold = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[ßøæð]/g, (c) => ({ ß: "ss", ø: "o", æ: "a", ð: "d" })[c]);
const plain = (t) => t.replace(/([aou])e/g, "$1");   // "mueller" finds "Müller"
// 0 a word of the name begins with it, 1 inside the name, 2 folder / type / mark, 3 key, -1 not found
function wordRank(x, w) {
  for (let at = x.name.indexOf(w); at >= 0; at = x.name.indexOf(w, at + 1)) if (!at || !/[\p{L}\p{N}]/u.test(x.name[at - 1])) return 0;
  if (x.name.includes(w) || plain(x.name).includes(plain(w))) return 1;
  if (x.place.includes(w)) return 2;
  if (w.length > 2 && ((WORDS[x.type] || "").includes(" " + w) || (x.fav && "favourite".startsWith(w)) || w === x.state)) return 2;
  return w.length > 1 && /^[0-9a-f]+$/.test(w) && (w.length > 7 ? x.key.includes(w) : x.key.startsWith(w)) ? 3 : -1;
}
const searchRank = (x, query) => fold(query).split(" ").filter(Boolean).reduce((worst, w) => { const r = worst < 0 ? -1 : wordRank(x, w); return r < 0 ? -1 : Math.max(worst, r); }, 0);
const MAIL = "M3 6h18v12H3zM3 7l9 7 9-7";
const placeTag = (name) => el("span", { className: "plc", title: "Folder", innerHTML: '<svg viewBox="0 0 16 14" fill="none" stroke="#c8ced8" stroke-width="1.5" aria-hidden="true"><path d="M1 1.5h5l1.5 2H15V13H1z"/></svg>' }, name);
const hopsText = (n) => n + (n === 1 ? " hop" : " hops");
const EMOJI = [..."👍 👎 ❤️ 😀 😂 😊 😉 😎 😢 😡 🙏 👋 👌 💪 🎉 🔥 ⭐ ✅ ❌ ⚠️ 📍 📡 🔋 ⚡ 🆘 🏠 🚗 ⛰️ ☀️ 🌧️ ❄️ 🌈 ☕ 🍺 🍕 🎂 💤 👀 🤔 🙂".split(" ")];
const SOUNDS = { beep: ["Beep", "🔊"], duck: ["Duck", "🦆"], clap: ["Clap", "👏"], bell: ["Bell", "🔔"], whistle: ["Whistle", "🎵"] };
const PHASE = ["Idle", "Checking GitHub...", "Downloading", "Checksum OK, saving data and installing...", "Installed, restarting..."];
const ACTIVITY = [["direct", "Direct messages"], ["room", "Room messages"], ["channel", "Channel messages"], ["news", "Mesh news"], ["gps", "Every GPS change"], ["dropouts", "Every dropout"]];   // what a device writes into the activity log
const HELP = { camera: "cameraandvoice", time: "datetime", ha_alarm: "alarm" };   // pages whose help has another name

class McTermPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    Object.assign(this, { tab: "contacts", boards: [], pages: [], history: new Map(), known: new Map(), colors: new Map(), drafts: {}, dirty: new Map(), unfolded: new Set(JSON.parse(localStorage.mctermFolders || "[]")), opened: new Set(JSON.parse(localStorage.mctermContactFolders || "[]")), out: {}, msf: {}, sel: null, person: null, page: null, list: 0, sort: 0, kinds: new Set(), query: "", limit: FIRST, hours: 24, curves: {}, ids: false, dark: true, msg: null, trail: [] });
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
    this.bar = div("sb"); this.off = div("off"); this.alm = el("div", { className: "alm", role: "alert", hidden: true }); this.main = el("main"); this.foot = div("tb");
    this.app = div("app", this.bar, this.off, this.alm, this.main, this.foot);
    this.shadowRoot.append(el("link", { rel: "stylesheet", href: "/mcterm_static/leaflet.css" }), el("style", { textContent: CSS }), this.app);
    // Reading on a wall display is not reading: messages are marked as read only after somebody used the page.
    // A row that is drawn again between press and release loses the click: changes wait until the button or finger is up.
    this.shadowRoot.addEventListener("pointerdown", () => { this.held ??= []; clearTimeout(this.heldT); this.heldT = setTimeout(this.free, 5000); }, true);
    this.shadowRoot.addEventListener("pointerdown", () => { if (!this.touched) { this.touched = true; this.markRead(); } });
    await this.load();
  }
  free = () => { clearTimeout(this.heldT); const list = this.held || []; this.held = null; for (const e of list) this.event(e); };
  up = () => { if (this.held) { clearTimeout(this.heldT); this.heldT = setTimeout(this.free, 60); } };  // the click comes right after
  connectedCallback() { for (const x of ["pointerup", "pointercancel"]) window.addEventListener(x, this.up, true); if (this._hass && this.app && !this.unsub) this.load(); this.clock = setInterval(() => this.board && this.renderBar(), 20000); this.ageClock = setInterval(() => this.ages(), 5000); }
  ages() { for (const x of this.shadowRoot?.querySelectorAll(".agl") || []) { const t = ageText(+x.dataset.seen, x.dataset.zero, x.dataset.tail); if (x.textContent !== t) x.textContent = t; }
    const now = this.rows?.querySelector?.('[data-live="status.nowTs"]'); if (now) now.textContent = this.read("status.nowTs");
  }
  disconnectedCallback() { for (const x of ["pointerup", "pointercancel"]) window.removeEventListener(x, this.up, true); clearInterval(this.clock); clearInterval(this.ageClock); clearTimeout(this.lateT); this.conn?.removeEventListener("ready", this.resume); this.conn = null; this.gen = (this.gen || 0) + 1; this.unsub?.(); this.unsub = null; }
  // The browser was away (phone asleep, Home Assistant restarted): events that were missed do not come again.
  resume = () => this.catchUp(0);
  async catchUp(n) {
    clearTimeout(this.lateT);
    if (!this.isConnected || !this.entry) return;
    try {
      if (!(await this.ws("boards")).some((b) => b.entry_id === this.entry)) throw new Error("not loaded yet");
      await this.load(true);
    } catch { if (n < 40) this.lateT = setTimeout(() => this.catchUp(n + 1), 3000); }
  }
  async load(again) {
    if (this.conn !== this._hass.connection) { this.conn?.removeEventListener("ready", this.resume); this.conn = this._hass.connection; this.conn.addEventListener("ready", this.resume); }
    const gen = (this.gen = (this.gen || 0) + 1);
    try {
      [this.boards, this.pages] = await Promise.all([this.ws("boards"), this.ws("pages")]);
      const want = this.config?.device ? (b) => b.device_id === this.config.device : (b) => b.entry_id === localStorage.mctermBoard;
      if (!this.board) this.entry = (this.boards.find(want) || (this.config?.device ? null : this.boards[0]))?.entry_id;
      Promise.resolve(this.unsub?.()).catch(() => {}); this.unsub = null;
      if (this.entry) {
        const unsub = await this._hass.connection.subscribeMessage((e) => this.event(e), { type: "mcterm/subscribe", entry_id: this.entry });
        if (gen !== this.gen) return unsub();
        this.unsub = unsub;
        const [rows, known] = await Promise.all([this.ws("messages", { entry_id: this.entry }), this.ws("known", { entry_id: this.entry })]);
        if (gen !== this.gen) return;
        this.near = null; this.known = new Map(known.map((c) => [c.pubKey, c]));
        this.history = new Map(rows.map((m) => [m.id, m])); this.learn(rows, true);
      }
    } catch (e) { this.note(e, true); }
    if (!again || !this.board) return this.render();
    // The same page with fresh data: text that is being written and the place in the list stay.
    this.renderBar(); this.renderFoot();
    if (this.tab === "msgs" && this.sel) { if (!this.msg) { this.renderTop(); this.renderMsgs(); } }
    else if (this.tab === "mgmt" && this.page) this.refreshPage(new Set(["settings"]));
    else if (this.tab === "contacts" && !this.person) this.fill?.(); else this.renderMain();
  }
  note(text, bad) {
    this.toast?.remove(); clearTimeout(this.toastT);
    this.toast = el("div", { className: "nt" + (bad ? " bad" : ""), role: "status", textContent: text?.message || String(text), onclick: () => this.toast.remove() });
    this.app.append(this.toast); this.toastT = setTimeout(() => this.toast.remove(), bad ? 9000 : 2500);
  }
  async act(type, data, done) { try { await this.ws(type, { entry_id: this.entry, ...data }); if (done) this.note(done); return true; } catch (e) { this.note(e, true); return false; } }
  // An action of which the page needs the answer or the reason of a refusal.
  ask(name, value = "", extra = "") { return this.ws("action", { entry_id: this.entry, name, value, extra }); }
  // One line of text; null when it was cancelled.
  prompt(title, value, { hint = "", max = 64, yes = "Save" } = {}) {
    return new Promise((ok) => {
      const input = el("input", { value, maxLength: max, ariaLabel: title, autocomplete: "off", spellcheck: false, onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); done(input.value); } } });
      const box = this.dialog(title, input, hint ? el("p", { textContent: hint }) : "", div("row", btn("Cancel", () => done(null)), btn(yes, () => done(input.value), "p"))), close = box.remove;
      const done = (v) => { ok(v); close(); };
      box.remove = () => done(null); input.select();
    });
  }
  // The device refuses "ambiguous:n" when n other nodes share an ID: ask, then send again with force.
  async askForce(title, text, run) {
    try { await run(false); return true; } catch (e) {
      const n = /ambiguous:(\d+)/.exec(e?.message || "")?.[1];
      if (!n) { this.note(e, true); return false; }
      return new Promise((ok) => this.confirm(title, text(n), "Send", () => run(true).then(() => ok(true), (x) => { this.note(x, true); ok(false); })));
    }
  }
  dialog(title, ...kids) {
    const box = div("ov", el("div", { className: "dlg", role: "dialog", ariaModal: "true", ariaLabel: title || "Choose", tabIndex: -1 }, el("h2", { textContent: title }), ...kids));
    const before = this.shadowRoot.activeElement, remove = box.remove.bind(box);
    box.remove = () => { remove(); before?.focus?.(); };
    box.onclick = (e) => { if (e.target === box) box.remove(); };
    box.onkeydown = (e) => {
      if (e.key === "Escape") return box.remove();
      if (e.key !== "Tab") return;
      const all = [...box.querySelectorAll("button,input,select,textarea,a[href]")].filter((x) => !x.disabled), at = all.indexOf(this.shadowRoot.activeElement);
      if (all.length && (e.shiftKey ? at <= 0 : at === all.length - 1)) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0).focus(); }
    };
    this.app.append(box); (box.querySelector("input,select,textarea") || box.firstChild).focus(); return box;
  }
  confirm(title, text, yes, run) {
    const box = this.dialog(title, el("p", { textContent: text }), div("row", btn("Cancel", () => box.remove()), btn(yes, () => { box.remove(); run(); }, "r")));
    box.querySelector(".r").focus();
  }

  // "?": the help texts of the device, for this page.
  helpButton(key) { const off = this.board.settings && +this.value("ui.ui_quick_help") === 0; return off ? null : el("button", { type: "button", className: "hb", title: "Help", ariaLabel: "Help", textContent: "?", onclick: () => this.help(key) }); }
  async help(key) {
    try { this.texts ??= await (await fetch(new URL("help.json" + new URL(import.meta.url).search, import.meta.url))).json(); } catch { return this.note("The help could not be loaded", true); }
    const topic = this.texts[HELP[key] || key] || this.texts.mgmtoverview;
    const box = this.dialog("Help: " + topic.title, div("hq", ...topic.rows.filter(([, , need]) => this.needs(need)).map(([k, v]) => el("p", {}, el("b", { textContent: k + ": " }), v))), el("p", { textContent: "The same texts as on the device." }), div("row", btn("Close", () => box.remove(), "p")));
  }

  event(e) {
    const b = this.board;
    if (!b) return;
    if (e.type === "radio") return this.blink(e.sending);
    if (this.held) return this.held.push(e);
    if (e.type === "messages") {
      for (const m of e.messages) this.history.set(m.id, m);
      this.learn(e.messages); this.renderFoot();
      if (this.tab === "msgs") this.msg ? e.messages.some((m) => m.id === this.msg) && this.renderMain() : this.sel ? e.messages.some((m) => this.of(m)) && this.renderMsgs() : this.renderMain();
    } else if (e.type === "deleted") {
      for (const id of e.ids) this.history.delete(id);
      this.learn(this.history.values(), true); this.renderFoot();
      if (this.tab === "msgs") this.sel && !this.msg ? this.renderMsgs() : this.renderMain();
    } else if (e.type === "known" || e.type === "forgotten") {
      this.near = null;
      for (const c of e.rows || []) this.known.set(c.pubKey, c);
      for (const k of e.keys || []) this.known.delete(k);
      this.soon();
    } else {
      const old = { ...b }, { status, ...rest } = e.board; Object.assign(b, rest); if (status && b.settings) b.settings.status = status;
      const what = new Set(e.what), big = ["connected", "access", "write", "admin"].some((k) => old[k] !== b[k]);
      this.renderBar();
      if (big) return this.render();
      if (what.has("contacts")) { this.near = null; this.soon(); }
      if (this.tab === "msgs" && what.has("channels") && !this.sel) this.renderMain();
      if (this.tab === "msgs" && (what.has("channels") || what.has("settings")) && this.sel && !this.msg) this.renderTop();
      if (this.tab === "msgs" && this.sel && !this.msg && old.newest_top !== b.newest_top) this.renderMsgs(true);
      if (this.tab === "mgmt" && this.page) this.refreshPage(what);
      if (what.has("tools")) for (const draw of this.drawTools || []) draw();
    }
  }
  // Green: a packet came in, red: the device sends. The same light as on the device.
  blink(sending) {
    if (!this.led || (!sending && this.led.classList.contains("tx"))) return;
    this.led.classList.remove("rx", "tx"); this.led.classList.add(sending ? "tx" : "rx");
    clearTimeout(this.ledT); this.ledT = setTimeout(() => this.led.classList.remove("rx", "tx"), 250);
  }
  soon() {  // a busy mesh: draw at most once a second
    this.later ??= setTimeout(() => { this.later = null; if (this.held) return this.soon(); if (this.tab === "contacts" && !this.person) this.fill?.(); else if (this.tab === "map") this.markers(); }, 1000);
  }
  learn(rows, fresh) { if (fresh) this.colors = new Map(); for (const m of rows) if (m.color != null) this.colors.set(m.sender, m.color); }
  // The colour Home Assistant remembers for a writer; everybody else gets one from the name.
  tint(name) {
    const c = this.colors.get(name);
    if (c != null) return `hsl(${(c * 105) % 360} 95% ${((c * 105) % 360) / 15 % 2 ? 78 : 70}%)`;
    return NAMES[[...String(name || "")].reduce((a, x) => (a * 31 + x.codePointAt(0)) >>> 0, 0) % NAMES.length];
  }

  render() { this.setAttribute("tab", this.tab); this.renderBar(); this.renderFoot(); this.renderMain(); }
  go(tab) { this.leave(() => { if (tab === this.tab) { this.sel = this.person = this.page = null; } this.msg = null; this.trail = []; this.tab = tab; this.render(); }); }
  leave(run) { const go = () => { this.sfEdit = null; run(); }; this.dirty.size ? this.confirm("Unsaved changes", "Leave this page without saving?", "Leave", () => { this.dirty.clear(); go(); }) : go(); }
  stamp(sec, full) {
    const b = this.board, d = new Date(sec * 1000), [y, m, t] = [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())], h = d.getHours();
    const clock = (b.clock12 ? h % 12 || 12 : two(h)) + ":" + two(d.getMinutes()) + (full === "sec" ? ":" + two(d.getSeconds()) : "") + (b.clock12 ? (h < 12 ? " AM" : " PM") : "");
    if (full === "clock") return clock;
    return (b.date_order == 2 ? `${t}.${m}.${y}` : b.date_order == 3 ? `${m}/${t}/${y}` : `${y}-${m}-${t}`) + " " + clock;
  }
  renderBar() {
    const b = this.board;
    const logo = el("img", { src: "/mcterm_static_icon.png", alt: "Menu", title: "Home Assistant menu", style: "cursor:pointer", onclick: () => this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })) });
    if (!b) { this.off.hidden = this.alm.hidden = true; return this.bar.replaceChildren(div("side", logo), el("span", { className: "tt", textContent: "MC-Term" }), div("side")); }
    const fixed = !!this.config?.device || this.boards.length < 2, sig = this.boards.map((x) => x.entry_id + x.name).join() + this.entry + fixed;
    if (this.pickSig !== sig) {
      this.pickSig = sig;
      this.pick = el("select", { disabled: fixed, ariaLabel: "Device", onchange: (e) => { const to = e.target.value; this.leave(() => { localStorage.mctermBoard = this.entry = to; this.sel = this.person = this.msg = null; this.trail = []; this.load(); }); } },
        ...this.boards.map((x) => el("option", { value: x.entry_id, textContent: x.name, selected: x.entry_id === this.entry })));
    }
    const bat = b.connected && b.battery != null ? div("bat", el("i", {}, el("b", { style: `width:${b.battery}%;background:${b.battery < 20 ? "#ff6060" : "#4ade80"}` })), b.battery + "%", el("span", { className: "vlt", textContent: b.volts ? (b.volts / 1000).toFixed(1) + "V" : "" })) : null;
    const left = div("side", logo, this.light(b), this.pick), mid = el("span", { className: "tt", textContent: TABS[this.tab][1] });
    if (this.shadowRoot.activeElement !== this.pick) this.bar.replaceChildren(left, mid, div("side r", el("span", { textContent: this.stamp(now(), "clock") }), el("span", { className: "pill" + (b.connected ? " on" : ""), textContent: b.connected ? "OK" : "OFFLINE" }), bat));
    this.off.hidden = b.connected;
    const a = b.alarm; this.alm.hidden = !a;
    if (a) this.alm.replaceChildren(el("span", {}, el("b", { textContent: "🔔 Alarm: " }), a.sender + (a.channel ? " in " + a.channel : "") + (a.extra ? ": " + a.extra : "")), ...(b.write ? [btn("Stop", () => this.act("alarm", {}, "Alarm stopped"), "r")] : []));
    this.off.textContent = "Device offline" + (b.seen_at ? " since " + this.stamp(b.seen_at) : "") + ". Everything stored in Home Assistant stays readable; sending and changing work again once it is back." + (b.admin && b.error ? " (" + b.error + ")" : "");
  }
  light(b) {
    this.led ??= el("span");
    this.led.className = "led" + (b.connected ? " on" : "") + (this.led.classList.contains("rx") ? " rx" : this.led.classList.contains("tx") ? " tx" : "");
    this.led.title = b.connected ? "Radio: green = receiving, red = sending" : "Not connected"; return this.led;
  }
  renderFoot() {
    const unread = this.board ? [...this.history.values()].filter((m) => m.unread).length : 0;
    this.foot.hidden = !this.board;
    this.foot.replaceChildren(...Object.entries(TABS).map(([k, t]) => el("button", { type: "button", className: this.tab === k ? "on" : "", onclick: () => this.go(k) }, icon(t[2]), el("span", {}, t[0], k === "msgs" && unread ? el("em", { textContent: unread > 99 ? "99+" : unread }) : null))));
  }
  renderMain() {
    this.lmap?.remove(); this.mini?.remove(); this.lmap = this.mini = null; this.fill = null; this.sens = null; this.drawTools = new Set(); clearTimeout(this.pollT);
    if (!this.board) return this.main.replaceChildren(div("emp", this._hass.user?.is_admin ? "No MC-Term device yet. Add it under Settings > Devices & services." : "No MC-Term device is shared with you. An administrator can change that: Mgmt > Home Assistant."));
    if (this.tab === "contacts") this.person ? this.renderPerson() : this.renderContacts();
    else if (this.tab === "msgs") this.sel ? (this.history.has(this.msg) ? this.renderDetail(this.history.get(this.msg)) : this.renderChat()) : this.renderList();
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
  // --- paths: a repeater is named by the first 1 to 3 bytes of its key only, so several nodes can fit ---
  fitting(id) {
    if (!this.near) {
      this.near = new Map();
      for (const c of this.contacts()) if (c.name) for (const n of [2, 4, 6]) { const k = c.pubKey.slice(0, n).toUpperCase(); this.near.has(k) ? this.near.get(k).push(c) : this.near.set(k, [c]); }
    }
    const all = this.near.get(id.toUpperCase()) || [];
    return [...all.filter((c) => c.type === 2), ...all.filter((c) => c.type !== 2)];
  }
  // The only node that fits, or the only repeater among several.
  sure(id) { const all = this.fitting(id), rep = all.filter((c) => c.type === 2); return all.length === 1 ? all[0] : rep.length === 1 ? rep[0] : null; }
  visit(key) { this.trail.push({ tab: this.tab, person: this.person, msg: this.msg }); this.tab = "contacts"; this.person = key; this.render(); }
  back() { const to = this.trail.pop(); this.person = null; if (to) Object.assign(this, to); this.render(); }
  // A press on a hop opens its contact; with several that fit it asks which one.
  hopLink(id, ...kids) {
    const c = this.sure(id), all = this.fitting(id);
    if (!all.length) return el("span", { className: "hop" }, ...kids);
    return el("button", { type: "button", className: "hop", title: c ? "Open contact" : "Several contacts share this ID - click to choose", onclick: (e) => { e.stopPropagation(); c ? this.visit(c.pubKey) : this.which(id, all); } }, ...kids);
  }
  which(id, all) {
    const box = this.dialog("", ...all.slice(0, 12).map((c) => el("button", { type: "button", className: "btn", style: "display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:30px", onclick: () => { box.remove(); this.visit(c.pubKey); } }, el("span", { className: "nm", style: "color:" + this.tint(c.name), textContent: c.name }), badge("t" + c.type, TYPE[c.type] || "?"))), div("row", btn("Cancel", () => box.remove())));
    box.querySelector("h2").append("Which contact? ", el("span", { className: "mono", textContent: "[" + id + "]" }), ` (${all.length})`);
  }
  hop(id) { const c = this.sure(id) || this.fitting(id)[0]; return this.hopLink(id, el("i", { textContent: "[" + id + "]" }), c ? el("span", { style: "color:" + this.tint(c.name), textContent: " " + c.name }) : ""); }
  // A repeat heard: the other nodes that fit are listed too.
  heard(id) {
    const all = this.fitting(id);
    if (all.length < 2) return this.hop(id);
    const lead = all.filter((c) => c.type === 2).length === 1 ? 1 : 0, show = all.slice(0, 3 + lead), ink = { 2: "#ffa500", 3: "#80b0ff", 4: "#00ff00" };
    return this.hopLink(id, el("i", { textContent: "[" + id + "] " }), ...show.flatMap((c, i) => [i ? el("span", { className: "mut", textContent: "/" }) : "", el("span", { style: "color:" + (ink[c.type] || "var(--tx)"), textContent: c.name })]), el("span", { className: "mut", textContent: (all.length > show.length ? "/…" : "") + ` (${all.length})` }));
  }
  dots(items) { return items.flatMap((x, i) => (i ? [el("span", { className: "mut", textContent: " · " }), x] : [x])); }
  numbered(title, ids) {
    return el("div", { className: "kv" }, el("div", { className: "mut", textContent: title }), ...ids.map((id, i) => {
      const c = this.sure(id), n = this.fitting(id).length, sum = n > 1 ? ` (${n})` : "", code = el("i", { textContent: `${c ? sum : ""} [${id}]` });
      return div("cdh", `${i + 1}) `, this.hopLink(id, el("span", { className: n ? "nam" : "mut", style: c ? "color:" + this.tint(c.name) : "", textContent: c ? c.name : "--" + sum }), code));
    }));
  }
  split(path, len) { const n = len & 63, size = 2 * ((len >> 6) + 1); return len > 0 && len < 255 && path ? (path.toUpperCase().match(new RegExp(`.{${size}}`, "g")) || []).slice(0, n) : []; }
  // Points of a way for the map. Unknown or ambiguous repeaters leave a gap, which is drawn dashed.
  way(from, ids, to) {
    const mid = ids.map((id) => { const c = this.sure(id); return c ? point(c.gps) : null; }), out = []; let gap = false;
    for (const p of [from, ...mid, to]) { if (!p) { gap = true; continue; } out.push({ p, gap }); gap = false; }
    return out;
  }
  wayButton(text, from, ids, to, cls = "") {
    const way = this.way(from, ids, to), few = way.length < 2;
    return btn(text, () => { this.line1 = way; this.tab = "map"; this.render(); }, cls, { disabled: few, title: few ? "Too few positions are known" : "Dashed: a repeater in between is unknown or has no position" });
  }
  badges(c) {
    const age = c.seen > 1577836800 ? Math.max(0, now() - c.seen) : null, fixed = c.type === 2 || c.type === 3, on = age != null && age <= ONLINE[this.board.online_idx] * 3600;
    const mail = this.mails?.has(c.pubKey.slice(0, 16).toLowerCase()) ? el("span", { className: "b ur", title: "Unread DM" }, icon(MAIL)) : null;
    return [mail, c.on ? null : badge("ha", "HA", "Only in Home Assistant, not in the list of the device"), age == null ? null : aging(badge("ag" + (fixed ? (on ? " on" : " no2") : ""), span(age), "Last heard " + this.stamp(c.seen)), c.seen),
      c.advSf ? badge("sf", this.sfName(c.advSf), "Last advert received on " + this.sfText(c.advSf)) : null, this.via(c), point(c.gps) ? badge("gp", "GPS") : null, +c.favorite ? badge("fv", "FAV") : (c.telemetry || "").includes("Y") ? badge("tl", "TEL") : null, badge("t" + c.type, TYPE[c.type] || "?")];
  }
  unreadDms() { this.mails = new Set([...this.history.values()].filter((m) => m.kind === "dm" && m.unread).map((m) => m.key)); }
  isOnline(c) { return now() - c.seen <= ONLINE[this.board.online_idx] * 3600; }
  folderName(id) { return this.board.folders?.find((f) => f.id === id)?.name || ""; }
  rankOf(c, query) { return searchRank({ name: fold(c.name), place: fold(this.folderName(c.fo)), type: c.type, key: c.pubKey.toLowerCase(), fav: !!+c.favorite, state: c.type === 2 || c.type === 3 ? (this.isOnline(c) ? "online" : "offline") : "" }, query); }
  sorted(list) {
    const here = this.board.position, last = new Map(), dist = (c) => { const p = point(c.gps); return here && p ? far(here, p) : 1e9; }, msg = (c) => last.get(c.pubKey.slice(0, 16).toLowerCase()) || 0, heard = (a, b) => (b.seen || 0) - (a.seen || 0);
    if (this.sort === 2) for (const m of this.history.values()) if (m.kind === "dm") last.set(m.key, Math.max(m.when, last.get(m.key) || 0));
    if (this.sort === 5) list = list.filter((c) => c.type === 2 && !this.isOnline(c));
    return list.sort([heard, (a, b) => this.nameOf(a).localeCompare(this.nameOf(b)), (a, b) => msg(b) - msg(a) || heard(a, b), (a, b) => dist(a) - dist(b), (a, b) => (+b.favorite || 0) - (+a.favorite || 0) || heard(a, b), heard][this.sort]);
  }
  // What the list shows: contacts { c, inside, place } and folders { id, name, list }. A contact with a folder stands
  // only there; the search looks everywhere and says where a hit is.
  contactRows() {
    const all = this.sorted(this.contacts().filter((c) => !this.kinds.size || this.kinds.has(c.type))), folders = this.board.folders || [];
    if (this.query.trim()) {
      const hits = [[], [], [], []];
      for (const c of all) { const r = this.rankOf(c, this.query); if (r >= 0) hits[r].push({ c, place: this.folderName(c.fo) }); }
      return hits.flat();
    }
    const own = this.board.folders_page, rows = [], ids = new Set(folders.map((f) => f.id));
    if (!own || this.ctFolders) for (const f of folders) {
      const list = all.filter((c) => c.fo === f.id);
      if (this.sort === 5 && !list.length) continue;
      rows.push({ ...f, list }); if (this.opened.has(f.id)) rows.push(...list.map((c) => ({ c, inside: true })));
    }
    if (!own || !this.ctFolders) rows.push(...all.filter((c) => !ids.has(c.fo)).map((c) => ({ c })));
    return rows;
  }
  renderContacts() {
    const own = this.board.folders_page, head = el("span", { className: "htl" + (own ? " mid" : "") }), box = el("div", { className: "mc" }), turn = (t) => btn(t, () => { this.ctFolders = !this.ctFolders; this.renderMain(); }, "", { ariaLabel: this.ctFolders ? "Contacts" : "Folders" });
    if (!own) this.ctFolders = false;
    const sort = btn(SORTS[this.sort], () => { this.sort = (this.sort + 1) % SORTS.length; sort.textContent = SORTS[this.sort]; this.fill(); });
    const clear = btn("Clear", () => { find.value = ""; find.oninput(); find.focus(); }, "", { hidden: !this.query });
    const find = el("input", { placeholder: "Search name, folder, key…", ariaLabel: "Search", value: this.query, oninput: () => { this.query = find.value; clear.hidden = !this.query; this.limit = FIRST; this.fill(); } });
    const kinds = [1, 2, 3, 4].map((n) => el("button", { type: "button", className: `b sel t${n}`, textContent: TYPE[n], title: "Show only these", onclick: () => { this.kinds.has(n) ? this.kinds.delete(n) : this.kinds.add(n); this.limit = FIRST; this.fill(); } }));
    const toggle = (id) => { this.opened.delete(id) || this.opened.add(id); localStorage.mctermContactFolders = JSON.stringify([...this.opened]); this.fill(); };
    this.fill = () => {
      kinds.forEach((k, i) => k.classList.toggle("on", !this.kinds.size || this.kinds.has(i + 1)));
      this.unreadDms();
      const rows = this.contactRows(), here = this.board.position, folders = this.board.folders || [], people = rows.filter((r) => r.c).length;
      head.textContent = this.ctFolders && !this.query.trim() ? "Folders " + folders.length : "Contacts " + (this.query.trim() ? people : rows.reduce((n, r) => n + (r.list ? r.list.length : r.inside ? 0 : 1), 0));
      const none = this.query.trim() ? "No matching contacts" : this.ctFolders ? "No folder yet: make one in Mgmt > Contacts > Folders" : this.sort === 5 ? "No offline repeaters" : this.board.contacts.length + this.known.size && !this.kinds.size ? "All contacts are in folders" : "No contacts";
      const top = box.scrollTop;
      slide(box, () => box.replaceChildren(...rows.slice(0, this.limit).map((r) => {
        if (r.list) {
          const open = this.opened.has(r.id), mail = r.list.some((c) => this.mails.has(c.pubKey.slice(0, 16).toLowerCase()));
          return el("button", { type: "button", className: "lr fo", "data-k": "f" + r.id, ariaExpanded: String(open), onclick: () => toggle(r.id) }, folderIcon(open), el("span", { className: "nm w", textContent: r.name }), el("span", { className: "bgs" }, mail ? el("span", { className: "b ur", title: "Unread DM" }, icon(MAIL)) : null, el("span", { className: "u", textContent: r.list.length || "empty" })));
        }
        const c = r.c, d = this.sort === 3 && here && point(c.gps) ? badge("gp", far(here, point(c.gps)).toFixed(1) + " km") : null;
        return el("button", { type: "button", className: "lr" + (r.inside ? " in" : ""), "data-k": c.pubKey, onclick: () => { this.trail = []; this.person = c.pubKey; this.renderMain(); } }, el("span", { className: "nm", style: "color:" + this.tint(c.name), textContent: this.nameOf(c) }), r.place ? placeTag(r.place) : el("span", { className: "id", textContent: this.short(c) }), el("span", { className: "bgs" }, d, ...this.badges(c)));
      }), rows.length > this.limit ? div("emp", btn(`Show more (${rows.length - this.limit})`, () => { this.limit += FIRST; this.fill(); })) : rows.length ? "" : div("emp", none)));
      box.scrollTop = top;
    };
    const off = { disabled: !this.canEdit, title: this.canEdit ? "" : this.why };
    this.main.replaceChildren(div("hdr", own ? turn("◀") : null, head, sort, this.board.admin && this.board.tools ? btn("Discover", async () => { if (await this.act("action", { name: "discover" })) this.note("Discover sent -- nodes in range answer within a few seconds"); }, "", off) : null,
      this.board.admin ? btn("+ Add", () => this.addPerson(), "", off) : null, this.helpButton("tabcontacts"), own ? turn("▶") : null),
      div("kr", el("div", { className: "kk", textContent: "Search" }), div("kc", find, clear), el("span", { className: "bgs" }, ...kinds)), box);
    this.fill();
  }
  addPerson() {
    const key = el("input", { maxLength: 64, spellcheck: false, autocomplete: "off", placeholder: "64 hex chars" }), name = el("input", { maxLength: 31, autocomplete: "off", placeholder: "contact name" }), bad = el("p", { className: "bad" });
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
  write(c) { const open = () => { this.tab = "msgs"; this.msg = null; this.trail = []; this.touched = true; this.choose({ kind: "dm", key: c.pubKey.slice(0, 16).toLowerCase(), title: this.nameOf(c) }); this.render(); }; c.on ? open() : this.toDevice(c, open); }
  renderPerson() {
    const c = this.contacts().find((x) => x.pubKey === this.person);
    if (!c) return this.back();
    const kv = (k, v) => this.line(k, v instanceof Node ? v : el("span", { className: "kv", textContent: v })), sh = (x) => div("sh", x), ab = (...x) => div("ab", ...x);
    const edit = (t, run, cls) => btn(t, run, cls, { disabled: !this.canEdit, title: this.canEdit ? "" : this.why }), p = point(c.gps), here = this.board.position, dist = p && here ? far(here, p).toFixed(1) + " km" : "";
    const done = (name, text) => this.act("action", { name, value: c.pubKey }, text).then((ok) => ok && setTimeout(() => this.person === c.pubKey && this.renderMain(), 900));
    const known = c.hops != null && +c.hops >= 0 && +c.hops < 255, hops = known ? c.hops & 63 : null, seen = c.heardHops ?? (c.advHops != null && +c.advHops >= 0 ? c.advHops & 63 : null), near = !known && seen === 0;
    const b = this.board, tools = c.on && b.admin && b.tools, tool = (name, text, extra) => async () => { if (await this.askForce(text, (n) => `${n} other repeater/room share this ID. The answer cannot be told apart. Send anyway?`, (force) => this.ask(name, c.pubKey, force ? "1" : extra))) this.note(text + " sent"); };
    const results = div(""), sfBox = div(""), stops = (o) => this.pickStops(o);
    const out = this.split(c.path, c.hops), adv = this.split(c.advPath, c.advEnc), fav = !!+c.favorite, size = ((known && c.path ? c.hops >> 6 : +c.advEnc > 0 ? c.advEnc >> 6 : this.board.id_bytes - 1) & 3) + 1, hash = `[${c.pubKey.slice(0, 2 * size).toUpperCase()}]`, on = now() - c.seen <= ONLINE[this.board.online_idx] * 3600, hours = ONLINE[this.board.online_idx], span2 = hours < 48 ? hours + " h" : hours / 24 + " d";
    const has = (k) => { const v = new RegExp(k + ":(\\S+)").exec(c.telemetry || "")?.[1]; return !!v && v !== "-"; }, tele = (k) => { const v = new RegExp(k + ":(\\S+)").exec(c.telemetry || "")?.[1]; return el("span", { style: "color:" + (v && v !== "-" ? "#6eff9c" : "#667"), textContent: v && v !== "-" ? "✓" + v : "–" }); };
    const mini = p ? div("mini") : null;
    this.main.replaceChildren(div("hdr", btn("← Back", () => this.back()), el("span", { className: "htl", style: "color:" + this.tint(c.name), textContent: this.nameOf(c) }), this.helpButton("contactdetail")),
      div("mc", div("leg", badge("t" + c.type, TYPE[c.type] || "?"), hops ? this.via(c) : known || near ? badge("D", "Direct") : badge("F", "Flood"), badge("mono", hash), badge("tl", size + "B"), c.seen > 1577836800 ? badge("ag" + (c.type === 2 || c.type === 3 ? (on ? " on" : " no2") : ""), span(Math.max(0, now() - c.seen))) : null, dist ? badge("gp", "⇔ " + dist) : null, fav ? badge("fv", "FAV") : (c.telemetry || "").includes("Y") ? badge("tl", "TEL") : null, p && !dist ? badge("gp", "GPS") : null, c.on ? null : badge("ha", "HA", "Only in Home Assistant, not in the list of the device")),
        sh("Identity"), kv("PubKey", c.pubKey), kv("Type", TYPE[c.type] || "?"), kv("Favorite", fav ? "Yes" : "No"), tools ? kv("Folder", this.folderPick(c)) : null,
        sh("Route"), kv("Route", hops ? hops + " hop" + (hops === 1 ? "" : "s") : (known || near ? "Direct" : "Flood") + (seen == null ? " (--)" : ` (seen ${seen}H)`)), kv("Hash", `${hash} (${size}B)`), kv("Hops", known ? String(hops) : near ? "0" : "Unknown"),
        kv("Path", out.length ? this.numbered("Path from here:", out) : !known ? "(unknown — flood)" : hops ? "(empty)" : "(direct)"),
        adv.length ? kv("Advert Path", this.numbered("Advert path to here:", adv)) : seen === 0 ? kv("Advert Path", "direct") : null,
        c.on ? ab(tools ? edit("Build Path", () => stops({ title: "Build Path → " + this.nameOf(c), text: "Pick the repeaters in order. The first one is the first hop (closest to this device).", none: "No hops yet", yes: "Apply",
          run: async (keys, _back, close) => { const n = 2 * ((+this.value("node.path_hash_mode") || 0) + 1); if (await this.act("action", { name: "set_path", value: c.pubKey, extra: keys.map((k) => k.slice(0, n)).join("") }, "Path saved")) { close(); this.redraw(c); } } })) : null, edit("Clear Path", () => done("clear_path", "Path cleared"), "r")) : null,
        sh("Path tools"), ab(...(tools ? [edit("Trace", tool("trace", "Trace")), edit("Find Path", tool("findpath", "Find path")), edit("ZeroPing", tool("zeroping", "Ping")), edit("Edit Path", async () => {
          const v = await this.prompt("Edit Path", (c.path && known ? c.path.toUpperCase().match(/../g) || [] : []).join(" "), { hint: 'Hex hop hashes (e.g. 1A 7F), "direct" or "flood"', max: 200 });
          if (v !== null && (await this.act("action", { name: "set_path", value: c.pubKey, extra: v }, "Path saved"))) this.redraw(c);
        })] : []), out.length || !adv.length ? this.wayButton("Show Path on Map", here, out, p) : this.wayButton("Show Path on Map", p, adv, here), tools ? edit("Custom Trace", () => this.customTrace(c.type === 2 ? [c.pubKey] : [])) : null), results,
        ...(tools && b.sfs.length ? [sh("LoRa SF"), sfBox] : []),
        sh("Timing"), kv("Last Seen", c.seen > 1577836800 ? aging(el("span", { className: "kv", textContent: ageText(c.seen, "0m", " ago") }), c.seen, "0m", " ago") : "--"), c.seen > 0 && (c.type === 2 || c.type === 3) ? kv("Status", on ? `Online (heard within ${span2})` : `Offline (not heard for ${span2})`) : null,
        ...(p ? [sh("Location"), kv("Coordinates", p.map((x) => x.toFixed(5)).join(", ")), dist ? kv("Distance from me", dist) : null, div("ab", el("a", { href: `https://www.openstreetmap.org/?mlat=${p[0]}&mlon=${p[1]}#map=14/${p[0]}/${p[1]}`, target: "_blank", rel: "noreferrer", style: "font-size:11px;color:#4fc3f7", textContent: "Open in OpenStreetMap ↗" })), mini] : []),
        ...(c.telemetry ? [sh("Telemetry"), kv("Battery", tele("B")), kv("Location", tele("L")), kv("Environment", tele("E")), tools ? ab(edit(["B", "L", "E"].some(has) ? "Disable Tperm" : "Enable Tperm", () => done("tperm", "Saved"))) : null] : []),
        ...(c.type === 1 && c.on ? [sh("Remote CLI"), kv("Run commands here", +c.rcli ? "allowed" : "off"), tools ? ab(edit(+c.rcli ? "Block remote CLI" : "Allow remote CLI", () => { const go = () => done("rcli", "Saved"); +c.rcli ? go() : this.confirm("Allow remote CLI", `Allow ${this.nameOf(c)} to run commands on this device over the radio?`, "Allow", go); })) : null] : []),
        ...(this.board.log.log_contacts || !c.on ? [sh("Home Assistant"), kv("Stored", c.on ? "Device and Home Assistant" : "Home Assistant only"), c.first ? kv("First heard", this.stamp(c.first)) : null] : []),
        sh("Actions"), ab(c.on ? edit(fav ? "Unfavorite" : "Favorite", () => done("favorite", "Saved"), "y") : edit("Add to device", () => this.toDevice(c), "p"),
          c.type === 1 || c.type === 3 ? btn("Send DM", () => this.write(c), "p", { disabled: !c.on && !this.canEdit, title: !c.on && !this.canEdit ? this.why : "" }) : null, p ? btn("On Map", () => { this.tab = "map"; this.focusOn = c.pubKey; this.render(); }) : null,
          ...(c.on ? [edit("Delete", () => this.confirm("Delete contact", `Delete ${this.nameOf(c)} on the device? Home Assistant keeps it in its own list.`, "Delete", () => done("contact_delete", "Deleted")), "r"), edit("Block", () => this.confirm("Block contact", `Block ${this.nameOf(c)}? Deletes the contact and its messages here; its adverts and messages are ignored. Unblock in Mgmt > Contacts > Blocked.`, "Block", () => done("block", "Blocked")), "r")]
            : [this.board.admin ? btn("Remove from Home Assistant", () => this.act("contact", { action: "forget", key: c.pubKey }, "Removed").then(() => this.back()), "r") : null]))));
    const draw = () => results.replaceChildren(...this.toolRows(c)); this.drawTools.add(draw); draw();
    if (tools && b.sfs.length) this.contactSf(c, sfBox);
    if (mini) this.leaflet().then(() => {
      if (!window.L || !mini.isConnected) return;
      this.mini = L.map(mini, { attributionControl: true, zoomControl: true }).setView(p, 13); this.tiles0(this.mini);
      L.circleMarker(p, { radius: 7, color: "#000", weight: 2, fillColor: DOT[c.type] || "#777", fillOpacity: 0.95 }).addTo(this.mini);
    });
  }

  redraw(c) { setTimeout(() => this.person === c.pubKey && this.tab === "contacts" && this.renderMain(), 900); }  // the device sends the contact again a moment later
  folderPick(c) {
    const folders = this.board.folders, box = el("select", { disabled: !this.canEdit, title: this.canEdit ? "" : this.why, ariaLabel: "Folder" }, ...[[0, "No folder"], ...folders.map((f) => [f.id, f.name]), ["new", "New folder…"]].map(([v, t]) => el("option", { value: v, textContent: t, selected: v === (c.fo || 0) })));
    box.onchange = async () => {
      let to = box.value;
      try {
        if (to === "new") { const name = await this.prompt("Folder name", "", { max: 24 }); to = name?.trim() ? await this.folder({ action: "add", name }) : null; }
        if (to != null) { await this.folder({ action: "set", folder: +to, key: c.pubKey }); this.note("Saved"); return this.redraw(c); }
      } catch (e) { this.note(e, true); }
      box.value = c.fo || 0;
    };
    return box;
  }
  folder(o) { return this.ws("folder", { entry_id: this.entry, ...o }); }
  // Answers of Trace, Find Path and ZeroPing for this contact; they come as events.
  toolRows(c) {
    const got = this.board.results || {}, mine = (x) => (x?.state && String(x.pub || "").toLowerCase() === c.pubKey.toLowerCase() ? x : null), ping = mine(got.ping), find = mine(got.disc), trace = mine(got.trace), kv = (k, v, ...more) => this.line(k, el("span", { className: "kv", textContent: v }), ...more), db = (v) => Number(v || 0).toFixed(2);
    const out = [];
    if (ping) out.push(kv("Ping 0-hop", { 1: "waiting...", 2: (+ping.ms || 0) + " ms", 3: "NO ANSWER" }[ping.state] || "failed"), ping.state === 2 && kv("SNR there/back", `${db(ping.there)} / ${db(ping.back)} dB`));
    if (find) out.push(kv("Find Path", { 1: "waiting...", 2: `${find.out || ""} (${+find.ms || 0} ms)`, 3: "no answer" }[find.state] || "send failed", find.state === 2 ? btn("Use", async () => { if (await this.act("action", { name: "usepath", value: c.pubKey }, "Path saved")) this.redraw(c); }, "p", { disabled: !this.canEdit }) : null));
    if (trace) {
      const far1 = +trace.mode === 1 ? " (to last repeater)" : "";
      out.push(kv("Trace", { 1: `${hopsText(+trace.hops || 0)}${far1}, waiting...`, 2: `${hopsText(+trace.hops || 0)}, ${+trace.ms || 0} ms${far1}`, 3: "no answer", 5: "needs a repeater on the path (only repeaters answer a trace)" }[trace.state] || "send failed"));
      if (trace.state === 2) out.push(kv("SNR", this.traceHops(trace).map(([id, snr]) => `${id} ${snr} dB`).join(" › ") + ` | back ${Number(trace.final || 0).toFixed(1)} dB`));
    }
    return out.filter(Boolean);
  }
  traceHops(t) { const n = 2 * (+t.hs || 1); return (t.snr || []).map((snr, i) => [String(t.hashes || "").slice(i * n, (i + 1) * n), Number(snr).toFixed(1)]); }
  // Repeaters picked in order, for a path or for a trace.
  pickStops({ title, text, none, yes, run, start = [], back, result, close: closeText = "Cancel" }) {
    const stops = [...start], list = div("stops"), size = 2 * Math.min(2, (+this.value("node.path_hash_mode") || 0) + 1), all = this.contacts().filter((c) => c.on && c.type === 2).sort((a, b) => this.nameOf(a).localeCompare(this.nameOf(b)));
    const pick = el("select", { ariaLabel: "Add repeater" }, el("option", { value: "", textContent: "Add repeater..." }), ...all.map((c) => el("option", { value: c.pubKey, textContent: this.nameOf(c) + (point(c.gps) ? " (GPS)" : " (no position)") })));
    const twice = (x) => x.some((k, i) => i && k === x[i - 1]), take = (next) => { if (twice(next)) return this.note("Same repeater twice in a row", true); stops.splice(0, stops.length, ...next); draw(); };
    const move = (i, by) => () => { const next = [...stops]; [next[i], next[i + by]] = [next[i + by], next[i]]; take(next); };
    const draw = () => list.replaceChildren(...(stops.length ? stops.map((k, i) => {
      const c = all.find((x) => x.pubKey === k), id = k.slice(0, size).toUpperCase(), shared = this.contacts().some((x) => x.on && (x.type === 2 || x.type === 3) && x.pubKey !== k && x.pubKey.slice(0, size).toUpperCase() === id);
      return div("", `${i + 1}.`, el("span", { className: "mono", textContent: id }), el("span", { className: "nm", textContent: c ? this.nameOf(c) : k.slice(0, 8) }), shared ? el("b", { style: "color:#f90", title: "Other repeaters/rooms share this ID", textContent: "!" }) : null, btn("▲", move(i, -1), "", { disabled: !i, title: "Up" }), btn("▼", move(i, 1), "", { disabled: i === stops.length - 1, title: "Down" }), btn("x", () => { const next = stops.filter((_, n) => n !== i); take(next); }, "r", { title: "Remove" }));
    }) : [el("span", { className: "mut", textContent: none })]));
    pick.onchange = () => { const k = pick.value; pick.value = ""; if (!k) return; stops.length > 7 ? this.note("Route is full (8 stops max)", true) : take([...stops, k]); };
    const way = back ? el("input", { type: "checkbox", checked: true }) : null, box = this.dialog(title, el("p", { textContent: text }), list, pick, way ? el("label", { style: "flex-direction:row" }, way, "With way back") : "", result || "",
      div("row", btn(closeText, () => box.remove()), btn(yes, () => (stops.length ? run([...stops], !!way?.checked, () => box.remove()) : this.note("Add at least one repeater", true)), "p")));
    draw(); return box;
  }
  customTrace(start = []) {
    const result = div("stops"); let sent = false;
    const draw = () => {
      const t = this.board.results?.trace || {};
      if (!sent || !+t.custom || !t.state) return;
      result.replaceChildren(...(t.state === 2 ? [el("b", { textContent: `${hopsText(+t.hops || 0)}, ${+t.ms || 0} ms` }), ...this.traceHops(t).map(([id, snr], i) => div("", `${i + 1}.`, el("span", { className: "nm", textContent: this.sure(id)?.name || "?" }), el("span", { className: "mono", textContent: id }), snr + " dB")), `Back to us: ${Number(t.final || 0).toFixed(1)} dB`] : [{ 1: "Waiting for the answer...", 3: "No answer" }[t.state] || "Send failed"]));
    };
    this.drawTools.add(draw);
    const box = this.pickStops({ title: "Trace route", text: "Pick the repeaters in order. The trace goes along these stops; with way back it returns to this device.", none: "No stops yet", yes: "Send trace", start, back: true, result, close: "Close",
      run: (keys, back) => this.askForce("Trace route", (n) => `${n} stop(s) share their ID with other repeaters/rooms. The answer cannot be told apart. Send anyway?`, async (force) => {
        await this.ws("trace", { entry_id: this.entry, keys, back, force }); sent = true; result.replaceChildren("Waiting for the answer..."); this.note("Trace sent"); }) }), remove = box.remove;
    box.remove = () => { this.drawTools.delete(draw); remove(); };
  }
  // LoRa SF of a contact: where it was heard and what is used for sending. The device answers.
  async contactSf(c, box) {
    const b = this.board, kv = (k, v) => this.line(k, el("span", { className: "kv", textContent: v })), off = (n) => (b.sfs.includes(n) ? "" : " (not in use now)"), adv = c.advSf ? [kv("Last advert", "received on " + this.sfText(c.advSf))] : [];
    box.replaceChildren(...adv, kv("Known SF", "Loading..."));
    let got; try { got = this.msf[c.pubKey] = await this.ask("contact_sf", c.pubKey); } catch (e) { return box.replaceChildren(...adv, kv("Known SF", e.message || String(e))); }
    const list = [[0, "Automatic"], ...b.sfs.map((n) => [n, "Always " + this.sfText(n)])]; if (got.fix && !b.sfs.includes(got.fix)) list.push([got.fix, this.sfText(got.fix) + " (not in use now)"]);
    box.replaceChildren(...adv, kv("Known SF", got.sf ? this.sfText(got.sf) + off(got.sf) : "not heard yet: the normal SF is tried first"), this.line("Send on", el("select", { disabled: !this.canEdit, ariaLabel: "Send on", onchange: async (e) => { if (await this.act("action", { name: "contact_sf", value: c.pubKey, extra: e.target.value }, "Saved")) this.contactSf(c, box); } }, ...list.map(([v, t]) => el("option", { value: v, textContent: t, selected: v === (got.fix || 0) })))));
  }

  // --- messages ---
  of(m) { return this.sel && m.kind === this.sel.kind && m.key === this.sel.key; }
  threads(kind) {
    const by = new Map();
    for (const m of this.history.values()) if (m.kind === kind) { const c = by.get(m.key) || { kind, key: m.key, title: m.title, unread: 0, count: 0, when: 0 }; c.count++; c.unread += m.unread ? 1 : 0; if (m.when >= c.when) { c.when = m.when; c.title = m.title; } by.set(m.key, c); }
    return by;
  }
  isRoom(key) { return this.board.contacts.some((c) => c.type === 3 && c.pubKey.toLowerCase().startsWith(key)); }
  choose(c) { this.msg = null; this.sel = { kind: c.kind, key: c.key, title: c.title }; this.shown = PAGE; this.mark = [...this.history.values()].filter((m) => this.of(m) && m.unread).sort((a, b) => a.when - b.when)[0]?.id; }
  scopeBadge(c) { return c.unscoped ? badge("sc", "*", "No region: every repeater passes it on") : c.scope ? badge("sc", c.scope, "Region") : c.active ? badge("sc", c.active.replace(/^Def:/, ""), "Default region") : badge("tl", "--", "No region"); }
  // the channel list in the order of the device: [{ id, name, list }] = folders first, then { id: 0, list } = no folder
  layout(all) {
    const left = new Map(all.map((c) => [c.idx, c])), groups = [], none = { id: 0, list: [] };
    for (const r of this.board.layout || []) {
      if (r.c == null) { groups.push({ id: r.f, name: r.n, list: [] }); continue; }
      const c = left.get(r.c);
      if (c && left.delete(r.c)) (groups.find((g) => g.id === r.f) || none).list.push(c);
    }
    none.list.push(...left.values());
    return [...groups, none];
  }
  renderList() {
    const turn = (n) => { this.list = (this.list + n + 3) % 3; this.renderMain(); }, name = ["Msgs", "DMs", "Rooms"][this.list], box = div("mc");
    const count = (c) => c.count ? el("span", { className: "b cn", title: "Unread / stored" }, c.unread ? el("b", { textContent: c.unread }) : null, (c.unread ? "/" : "") + c.count) : null;
    const open = (c) => () => { this.touched = true; this.choose(c); this.renderMain(); };
    let rows;
    if (!this.list) {
      const by = this.threads("channel"), names = new Set(this.board.channels.map((c) => c.name));
      const own = !!this.board.layout?.length, all = this.board.channels.map((c) => ({ ...(by.get(c.name) || { unread: 0, count: 0 }), ...c, kind: "channel", key: c.name, title: c.name }));
      const lines = this.layout(all).flatMap((g) => !g.id ? g.list : [{ ...g, unread: g.list.reduce((n, c) => n + c.unread, 0), count: g.list.reduce((n, c) => n + c.count, 0) }, ...(this.unfolded.has(g.id) ? g.list.map((c) => ({ ...c, inside: true })) : [])]);
      const fold = (id) => () => { this.touched = true; this.unfolded.delete(id) || this.unfolded.add(id); localStorage.mctermFolders = JSON.stringify([...this.unfolded]); this.renderMain(); };
      rows = [...lines, ...[...by.values()].filter((c) => !names.has(c.key))]
        .map((c) => c.list ? el("button", { type: "button", className: "lr fo" + (c.unread ? " new" : ""), ariaExpanded: String(this.unfolded.has(c.id)), onclick: fold(c.id) }, folderIcon(this.unfolded.has(c.id)), el("span", { className: "nm w", textContent: c.name }), el("span", { className: "bgs" }, c.list.length ? count(c) : el("span", { className: "u", textContent: "empty" })))
          : el("button", { type: "button", className: "lr" + (c.unread ? " new" : "") + (c.inside ? " in" : ""), onclick: open(c) }, own && c.idx != null ? el("span", { className: "lk", textContent: c.private ? "🔒" : "", title: c.private ? "Private channel" : "" }) : el("span", { className: "no", textContent: c.idx == null ? "--" : "#" + c.idx }), !own && c.private ? el("span", { textContent: "🔒", title: "Private channel" }) : null, el("span", { className: "nm w", textContent: c.title }), el("span", { className: "bgs" }, count(c), c.idx == null ? badge("ha", "HA", "No longer on the device") : this.scopeBadge(c))));
    } else rows = [...this.threads("dm").values()].filter((c) => this.isRoom(c.key) === (this.list === 2)).sort((a, b) => b.when - a.when)
        .map((c, i) => el("button", { type: "button", className: "lr" + (c.unread ? " new" : ""), onclick: open(c) }, el("span", { className: "no", textContent: "#" + i }), el("span", { className: "nm w", style: "color:" + this.tint(c.title), textContent: c.title }), el("span", { className: "bgs" }, badge("ag", span(Math.max(0, now() - c.when))), count(c))));
    box.append(...(rows.length ? rows : [div("emp", ["No channels", "No DM threads", "No room threads"][this.list])]));
    const unread = [...this.history.values()].some((m) => m.unread), top = this.main.querySelector(".mc")?.scrollTop;
    this.main.replaceChildren(div("hdr", btn("◀", () => turn(-1), "", { ariaLabel: "Previous list" }), el("span", { className: "htl", textContent: name + " " + (this.list ? rows.length : this.board.channels.length) }), unread && this.canWrite ? btn("Read all", () => this.act("read", { kind: "all" })) : null,
      !this.list && this.board.admin ? btn("+ Add", () => this.addChannel(), "", { disabled: !this.canEdit, title: this.canEdit ? "" : this.why }) : null, this.helpButton("tabmsgs"), btn("▶", () => turn(1), "", { ariaLabel: "Next list" })), box);
    if (top) box.scrollTop = top;
  }
  renderTop() {
    const s = this.sel, dm = s.kind === "dm", chan = dm ? null : this.board.channels.find((c) => c.name === s.key), lock = { disabled: !this.canEdit, title: this.canEdit ? "" : this.why };
    this.top.replaceChildren(btn("← Back", () => { this.sel = null; this.renderMain(); }), el("span", { className: "htl", style: dm ? "color:" + this.tint(s.title) : "", textContent: (chan?.private ? "🔒 " : "") + s.title }),
      ...(chan && this.board.admin ? [this.scopeBtn = btn("", () => this.pickScope(chan), "", lock), this.sfPick(chan) ?? "", btn("Del", () => this.confirm("Delete channel", `Delete ${chan.name} with all its messages, on the device and in Home Assistant?`, "Delete", async () => { if (await this.act("channel", { action: "delete", name: chan.name }, "Channel deleted")) { this.sel = null; this.renderMain(); } }), "r", lock)] : []),
      ...(dm && this.board.admin ? [btn("Del chat", () => this.confirm("Delete conversation", `Delete all messages with ${s.title}, on the device and in Home Assistant?`, "Delete", async () => { if (await this.act("delete", { thread: s.key }, "Deleted")) { this.sel = null; this.renderMain(); } }), "r", lock)] : []), this.helpButton("chat") ?? "");
    this.goesOut();
  }
  // --- several LoRa SFs (boards that hear more than one at a time) ---
  sfName(n) { return n === 255 ? "All SF" : n === 13 ? "2.4G" : "SF" + n; }
  sfText(n) { return n === 255 ? "every SF in use" : n === 13 ? "2.4 GHz" : "SF" + n; }  // 13: the mesh on 2.4 GHz
  sfPick(chan) {
    const [std, ...more] = this.board.sfs || [];
    if (!std) return null;
    const list = [[0, `SF${std} (normal)`], ...more.map((n) => [n, this.sfText(n)]), [255, "All SFs"]];
    if (!list.some(([v]) => v === chan.sf)) list.push([chan.sf, this.sfText(chan.sf) + (chan.sf === std ? "" : " (not in use now)")]);
    return el("select", { title: this.canEdit ? "LoRa SF this channel is sent on" : this.why, ariaLabel: "LoRa SF", disabled: !this.canEdit, onchange: async (e) => {
      const sf = +e.target.value;
      if (!(await this.act("channel", { action: "sf", name: chan.name, sf }, sf === 255 ? "This channel is sent on every SF: each message takes the airtime of all of them" : "Saved"))) this.renderTop();
    } }, ...list.map(([v, t]) => el("option", { value: v, textContent: t, selected: v === chan.sf })));
  }
  // The channel message that is being answered, as long as the text still starts with the inserted name.
  answered() {
    const a = this.reply, text = this.input?.value.trimStart(), m = a && this.sel?.kind === "channel" && a.key === this.sel.key && text && text.startsWith(a.start) ? this.history.get(a.id) : null;
    return m?.on ? m : null;
  }
  // Scope button and SF badge at the text field: what the next message goes out with.
  goesOut() {
    const s = this.sel, chan = s?.kind === "channel" ? this.board.channels.find((c) => c.name === s.key) : null, sfs = this.board.sfs || [], m = this.answered();
    if (chan && this.scopeBtn) this.scopeBtn.textContent = m?.scope && m.scope !== "?" && +this.value("node.msg_reply_scope") ? "Reply: " + m.scope.replace(/^#/, "") : chan.unscoped ? "Unscoped" : (chan.scope || chan.active).replace(/^(Def:)?#?/, "") || "None";
    if (this.scopeBtn && this.canEdit) this.scopeBtn.title = this.scopeBtn.textContent.startsWith("Reply") ? "This reply will use the original message's scope" : "Set channel region scope";
    if (!this.sfOut) return;
    if (s?.kind === "dm") return this.dmSf(sfs);
    const same = m && sfs.includes(m.sf), sf = same ? m.sf : chan && (chan.sf === 255 || sfs.includes(chan.sf)) ? chan.sf : sfs[0];
    this.sfOut.replaceChildren(...(chan && sfs.length ? [badge("sf", this.sfName(sf), same ? `This reply goes out on ${this.sfText(sf)}, where the message was received` : sf === 255 ? "This message goes out on every SF in use" : `This message goes out on ${this.sfText(sf)} (choice for this channel: page header)`)] : []));
  }
  // Direct chat: the SF belongs to the contact and can change with each message, so the device is asked now and then.
  dmSf(sfs) {
    const c = sfs.length && this.canEdit && this.board.tools ? this.contacts().find((x) => x.on && x.pubKey.toLowerCase().startsWith(this.sel.key)) : null, got = c && this.msf[c.pubKey];
    if (c && now() - (this.sfAsked?.[c.pubKey] || 0) > 5) { this.sfAsked = { [c.pubKey]: now() }; this.ask("contact_sf", c.pubKey).then((x) => { if (x) { this.msf[c.pubKey] = x; if (this.sel?.kind === "dm") this.goesOut(); } }, () => {}); }
    if (!got) return this.sfOut.replaceChildren();
    const sf = [got.fix, got.sf, c.advSf].find((n) => sfs.includes(n)) || sfs[0], why = sf === got.fix ? " (chosen in the contact)" : sf === got.sf ? ", where this contact was heard" : ": not heard yet, retries use the other SFs";
    this.sfOut.replaceChildren(badge("sf", this.sfName(sf), `This message goes out on ${this.sfText(sf)}${why}`));
  }
  // Emojis; in a direct chat also the sounds, which are sent as a message of their own.
  emoji(input, dm) {
    const put = (x) => { const at = input.selectionStart ?? input.value.length; input.setRangeText(x, at, input.selectionEnd ?? at, "end"); input.oninput(); box.remove(); input.focus(); };
    const box = this.dialog("Emoji", div("emo", ...EMOJI.map((x) => btn(x, () => put(x)))), ...(dm && +this.value("ui.sfx_available") ? [el("p", { textContent: "Sound: played on arrival by devices that have it, others show the text" }), div("row", ...Object.entries(SOUNDS).map(([id, [name, sign]]) => btn(sign, () => { box.remove(); this.act("send", { kind: "dm", key: this.sel.key, text: "[sound] " + id }, "Sound sent"); }, "", { title: name, ariaLabel: name })))] : []), div("row", btn("Close", () => box.remove())));
  }
  renderChat() {
    const b = this.board, s = this.sel, id = s.kind + s.key, dm = s.kind === "dm", ok = this.canWrite && (dm || b.channels.some((c) => c.name === s.key));
    const input = (this.input = el("input", { placeholder: ok ? (dm && this.isRoom(s.key) ? "post to room..." : "type message...") : !b.connected ? "Device offline: read only" : !b.write ? "Read only" : "Sending is off (HA Access on the device)", ariaLabel: "Message", autocomplete: "off", disabled: !ok, value: this.drafts[id] || "", oninput: () => { this.drafts[id] = input.value; size(); }, onkeydown: (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); } } }));
    const left = el("span", { className: "cnt" }), go = btn("Send", () => send(), "p");
    this.sfOut = el("span");
    const size = (this.size = () => { this.goesOut(); const n = bytes(input.value.trim()); left.textContent = b.max_text - n + "/" + b.max_text; left.classList.toggle("over", n > b.max_text); go.disabled = !ok || !n || n > b.max_text; });
    const send = async () => { if (go.disabled) return; go.disabled = true; if (await this.act("send", { kind: s.kind, key: s.key, text: input.value.trim(), reply: this.answered()?.id || "" })) { input.value = ""; this.reply = null; delete this.drafts[id]; this.mark = null; } size(); input.focus(); };
    const quick = b.quick[0] && ok ? btn("Q", () => { input.value = b.quick[0]; input.oninput(); input.focus(); }, "", { title: b.quick[0] }) : null;
    this.top = div("hdr"); this.msgs = el("div", { className: "mc", onscroll: () => (this.down.hidden = this.atEnd(200)) });
    this.down = btn("", () => this.toNewest(), "p down", { hidden: true });
    this.main.replaceChildren(this.top, dm ? div("leg", badge("", "Pending"), "not yet acked", badge("", "Delivered"), "acked") : div("leg", badge("D", "D"), "Direct", badge("F", "F"), "Flood", badge("H", "H"), "Hop count", badge("sc", "*"), "Scope (* = none)"), this.msgs, this.down, div("sr", quick, this.sfOut, input, left, btn("🙂", () => this.emoji(input, dm && !this.isRoom(s.key)), "", { title: "Emoji", ariaLabel: "Emoji", disabled: !ok }), go));
    this.renderTop(); size(); this.renderMsgs(true);
  }
  // Mgmt > Messages > Newest Messages: with Top the list is turned around, its end is the first row.
  atEnd(slack) { const x = this.msgs; return (this.board.newest_top ? x.scrollTop : x.scrollHeight - x.scrollTop - x.clientHeight) < slack; }
  toNewest() { this.msgs.scrollTop = this.board.newest_top ? 0 : this.msgs.scrollHeight; }
  mention(name, m) { if (this.input.disabled) return; this.answer(m, `@[${name}]`); this.input.value = `@[${name}] ` + this.input.value.replace(/^@\[[^\]]*\] ?/, ""); this.input.oninput(); this.input.focus(); }
  answer(m, start) { this.reply = m?.kind === "channel" ? { id: m.id, key: m.key, start } : null; }
  quick(m, n) {
    const text = this.board.quick[n];
    if (!text) return this.note(`QuickR${n} not set`);
    // (HC) hop count, (HP) path, (SNR), (RSSI): the values of the message that is answered
    const fill = { HC: m.hops == null || m.hops < 0 ? "--" : `${m.hops & 63} Hop${(m.hops & 63) === 1 ? "" : "s"}`, HP: (m.path || []).map((x) => `[${x}]`).join() || "--", SNR: "SNR:" + (m.snr == null ? "--" : (+m.snr).toFixed(1) + "dB"), RSSI: "RSSI:" + (m.rssi ? m.rssi + "dBm" : "--") };
    if (!this.input.disabled) { this.answer(m, m.out ? "" : `@[${m.sender}]`); this.input.value = (m.out ? "" : `@[${m.sender}] `) + text.replace(/[([](HC|HP|SNR|RSSI)[)\]]/g, (_, k) => fill[k]); this.input.oninput(); this.input.focus(); }
  }
  body(text) {
    const out = el("span", { className: "tx" }), sound = SOUNDS[/^\[sound\] ([a-z]{2,12})\s*$/.exec(text)?.[1]]; let at = 0;
    if (sound) { out.append(`${sound[1]} Sound: ${sound[0]}`); return out; }
    for (const hit of text.matchAll(/@\[([^\]]+)\]|https?:\/\/[^\s<>"]+/g)) {
      out.append(text.slice(at, hit.index)); at = hit.index + hit[0].length;
      out.append(hit[1] ? el("span", { className: "at", style: "color:" + this.tint(hit[1]), textContent: "@" + hit[1] }) : el("a", { href: hit[0], target: "_blank", rel: "noopener noreferrer", textContent: hit[0] }));
    }
    out.append(text.slice(at)); return out;
  }
  // --- one message: body, delivery and route, metadata, raw ---
  ways(m) {
    const n = m.path?.length || (m.hops == null || m.hops < 0 ? null : m.hops & 63), s = n === 1 ? "" : "s";
    return n ? (m.out && m.flood ? `Flood → Routed (${n} hop${s})` : `${n} hop${s}${m.flood ? " (flood)" : ""}`) : m.flood ? "Flood" : n === 0 ? "Direct" : "--";
  }
  copy(text) {
    const old = () => { const x = el("textarea", { value: text }); this.app.append(x); x.select(); const ok = document.execCommand("copy"); x.remove(); return ok ? Promise.resolve() : Promise.reject(new Error("Copying is not possible here")); };
    (navigator.clipboard?.writeText(text).catch(old) || old()).then(() => this.note("Message copied"), (e) => this.note(e, true));
  }
  remove(m) { this.confirm("Delete message", "Delete this message, on the device and in Home Assistant?", "Delete", () => this.act("delete", { message: m.id })); }
  renderDetail(m) {
    const dm = m.kind === "dm", full = (m.sender ? m.sender + ": " : "") + m.text, path = m.path || [], reps = m.repeats || [], here = this.board.position, raw = m.route || "", num = (k) => +(new RegExp(k + ":(\\d+)").exec(raw)?.[1] ?? NaN);
    const kv = (k, v) => this.line(k, v instanceof Node ? v : el("span", { className: "kv", textContent: v })), sh = (x) => div("sh", x), who = dm ? this.contacts().find((c) => c.pubKey.toLowerCase().startsWith(m.key)) : m.out ? null : this.find(m.sender), other = point(who?.gps);
    const back = () => { const at = this.at, place = () => { if (this.msgs) this.msgs.scrollTop = at; }; this.msg = this.at = null; this.renderMain(); if (at != null) { place(); requestAnimationFrame(place); } }, trip = num("trip"), wait = num("wait"), read = num("read");
    this.main.replaceChildren(div("hdr", btn("← Back", back), el("span", { className: "htl", textContent: m.title }), this.canEdit ? btn("Del", () => this.remove(m), "r") : null, btn("Copy", () => this.copy(m.text)),
        m.out && this.canWrite ? btn("Resend", () => this.act("send", { kind: m.kind, key: m.key, text: m.text }, "Resent")) : null, !m.out && m.sender && this.canWrite ? btn("Reply", () => { back(); this.mention(m.sender, m); }, "p") : null, this.helpButton("msgdetail")),
      div("mc", sh("Message Body"), div("bdy", this.body(full)),
        sh("Delivery / Route"), dm && m.delivery ? kv("Delivery", m.delivery + (m.delivery === "Delivered" && trip >= 0 ? ` (${trip} ms)` : "")) : null, m.rssi ? kv("RSSI", m.rssi + "dBm") : null, m.snr != null ? kv("SNR", (+m.snr).toFixed(2) + "dB") : null,
        m.gain && !m.out ? kv("Frequency offset", (m.foff > 0 ? "+" : "") + m.foff + " Hz") : null, m.gain && !m.out ? kv("Receiver gain", m.gain + " of 13" + (m.gain === 13 ? " (full)" : " (reduced by a strong signal)")) : null,
        m.sf ? kv("LoRa SF", (m.out ? "sent on " : "received on ") + this.sfText(m.sf)) : null,
        kv("Route", el("div", { className: "kv" }, this.ways(m), path.length ? div("way", ...this.dots((m.out ? path : [...path].reverse()).map((id) => this.hop(id)))) : null)),
        path.length || !m.out ? div("ab", m.out ? this.wayButton("Show Path On Map", here, path, other, "p") : this.wayButton("Show Path On Map", other, path, here, "p")) : null,
        kv("Flood", m.flood ? "Yes" : "No"), reps.length ? kv("Repeats", el("div", { className: "kv" }, ...this.dots(reps.map((id) => this.heard(id))))) : null, m.out ? kv("Repeat count", String(reps.length)) : null,
        ...(dm ? [num("ACK") >= 0 ? kv("Expected ACK", String(num("ACK"))) : null, wait > 0 ? kv("Wait", wait + " ms") : null, trip > 0 ? kv("Trip", trip + " ms") : null, read >= 0 ? kv("Read?", read ? "Yes" : "No") : null] : []),
        sh("Metadata"), kv("Kind", dm ? "Direct Message" : "Channel Message"), m.scope ? kv("Scope", m.scope.replace(/^#/, "")) : null, m.sent ? kv("Sent", this.stamp(m.sent, "sec")) : null, kv("Received", this.stamp(m.when, "sec")),
        m.sender ? kv("Sender", m.out ? m.sender : this.name(m)) : null, kv("Chars", String(full.length)),
        sh("Raw"), kv("Route Raw", raw || "--"), kv("Text Raw", full)));
  }
  // Name of the writer; a press opens the contact.
  name(m) {
    const c = m.out ? null : m.kind === "dm" ? this.contacts().find((x) => x.pubKey.toLowerCase().startsWith(m.key)) : this.find(m.sender);
    return el("span", { className: "who", title: c ? "Open contact" : "", style: "color:" + (m.out ? "#8cc8ff" : this.tint(m.sender)), textContent: m.sender, onclick: (e) => { e.stopPropagation(); if (m.out) return; c ? this.visit(c.pubKey) : this.note("Not in contacts", true); } });
  }
  find(name) { const hit = this.contacts().filter((c) => c.name === name); return hit.length === 1 ? hit[0] : null; }
  renderMsgs(jump) {
    if (!this.sel || !this.msgs) return;
    const box = this.msgs, up = !!this.board.newest_top; if (up !== this.wasUp) { this.wasUp = up; this.at = null; jump = true; }
    const end = jump || this.atEnd(60), top = box.scrollTop, dm = this.sel.kind === "dm", self = `@[${this.board.name}]`, out = [];
    const room = dm && this.isRoom(this.sel.key), post = (m) => { const x = room && !m.out ? /^([^:\n]{1,31}): ([^]*)$/.exec(m.text) : null; return x ? { ...m, sender: x[1], text: x[2], kind: "room" } : m; };
    const all = [...this.history.values()].filter((m) => this.of(m)).sort((a, b) => a.when - b.when), rows = all.slice(-this.shown);
    const older = all.length > rows.length ? div("emp", btn("Show older messages", () => { const h = box.scrollHeight, t = box.scrollTop; this.shown += PAGE; this.renderMsgs(); box.scrollTop = up ? t : box.scrollHeight - h; })) : null;
    // Top, reading older messages: the first visible row stays where it is while new ones come in above it.
    const y0 = box.getBoundingClientRect().top, hold = up && !end ? [...box.querySelectorAll(".msg")].find((x) => x.getBoundingClientRect().bottom > y0) : null, holdY = hold?.getBoundingClientRect().top;
    if (up) rows.reverse(); else if (older) out.push(older);
    let day = "";
    for (const m of rows.map(post)) {
      const d = new Date(m.when * 1000).toDateString(), hops = m.hops == null || m.hops < 0 ? null : m.hops & 63;
      if (d !== day) { out.push(div("sep", this.stamp(m.when).split(" ")[0])); day = d; }
      if (m.id === this.mark && !up) out.push(div("sep fresh", "New messages"));
      const mine = m.out, way = mine ? (m.flood ? badge("F", "F", "Sent by flood") : null) : hops == null ? null : hops ? badge("H", hops + "H", hops + " hops") : m.flood ? badge("F", "F", "Flood, heard directly") : badge("D", "D", "Direct");
      out.push(el("div", { mid: m.id, tabIndex: 0, onkeydown: (e) => { if (e.key === "Enter" && e.target === e.currentTarget) e.currentTarget.click(); }, className: "msg" + (m.unread ? " un" : "") + (!mine && m.text.includes(self) ? " me" : ""), onclick: (e) => { if (!e.target.closest("button,a,.who") && !String(this.shadowRoot.getSelection?.() || getSelection())) { this.at = this.atEnd(60) ? null : box.scrollTop; this.msg = m.id; this.renderMain(); } } },
        el("span", { className: "acts" }, dm ? null : badge("sc", (m.scope || "*").replace(/^#/, ""), !m.scope ? "Sent without scope (all repeaters)" : m.scope === "?" ? "Sent with a scope this device does not know" : "Sent with scope " + m.scope), m.sf ? badge("sf", this.sfName(m.sf), (mine ? "Sent on " : "Received on ") + this.sfText(m.sf)) : null, way,
          this.canEdit ? btn("Del", () => this.remove(m), "r", { title: "Delete message" }) : null, !mine && m.sender && this.canWrite ? btn("RPL", () => this.mention(m.sender, m), "p", { title: "Reply to sender" }) : null, ...(this.canWrite ? [1, 2].map((n) => btn("Q" + n, () => this.quick(m, n), "", { title: "Quick reply " + n })) : [])),
        el("span", { className: "tm", textContent: this.stamp(m.when) }), m.sender ? this.name(m) : null,
        mine && m.delivery ? el("span", { className: "st", textContent: "→ " + m.delivery }) : null, m.badge ? el("span", { className: "st", textContent: m.badge, title: (dm ? "Delivery / retry / route" : "Route") + " (F flood, D direct, nH hops) / heard repeats: " + m.badge }) : null, this.body(m.text)));
      if (m.id === this.mark && up) out.push(div("sep fresh", "New messages"));
    }
    if (up && older) out.push(older);
    box.replaceChildren(...(rows.length ? out : [div("emp", "No messages")]));
    if (end) this.toNewest(); else box.scrollTop = top;
    const kept = hold && [...box.querySelectorAll(".msg")].find((x) => x.getAttribute("mid") === hold.getAttribute("mid"));
    if (kept) box.scrollTop += kept.getBoundingClientRect().top - holdY;
    if (jump) requestAnimationFrame(() => this.toNewest());
    this.down.textContent = up ? "▲ Latest" : "▼ Latest"; this.down.hidden = this.atEnd(200); this.markRead();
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
  leaflet() { return window.L ? Promise.resolve() : new Promise((ok) => document.head.append(el("script", { src: "/mcterm_static/leaflet.js", onload: ok, onerror: ok }))); }
  tiles0(map) { L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, referrerPolicy: "origin", attribution: "© OpenStreetMap contributors" }).addTo(map); }
  async renderMap() {
    const map = el("div", { id: "map", className: this.dark ? "dark" : "" }), search = el("input", { placeholder: "Search name / hash / type", ariaLabel: "Search" }), hits = el("div"), find = el("div", { className: "find", hidden: true }, search, hits);
    const kinds = [1, 2, 3, 4].map((n) => el("button", { type: "button", className: `b sel t${n}` + (!this.kinds.size || this.kinds.has(n) ? " on" : ""), textContent: TYPE[n], onclick: () => { this.kinds.has(n) ? this.kinds.delete(n) : this.kinds.add(n); kinds.forEach((k, i) => k.classList.toggle("on", !this.kinds.size || this.kinds.has(i + 1))); this.markers(); } }));
    const pick = (ids) => () => { this.ids = ids; names.classList.toggle("on", !ids); idb.classList.toggle("on", ids); this.markers(); };
    const names = btn("Names", pick(false), this.ids ? "" : "on"), idb = btn("IDs", pick(true), this.ids ? "on" : ""), night = btn(this.dark ? "Light" : "Dark", () => { this.dark = !this.dark; map.classList.toggle("dark", this.dark); night.textContent = this.dark ? "Light" : "Dark"; });
    search.oninput = () => {
      const q = search.value.trim(), found = q ? this.contacts().filter((c) => point(c.gps)).map((c) => [this.rankOf(c, q), c]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0] || b[1].seen - a[1].seen).slice(0, 24) : [];
      hits.replaceChildren(...found.map(([, c]) => el("button", { type: "button", onclick: () => this.show(c.pubKey) }, this.nameOf(c) + " ", el("span", { className: "mut", textContent: `${TYPE[c.type] || "?"} · ${this.short(c)}` }))), q && !found.length ? div("emp", "No matching devices") : "");
    };
    this.main.replaceChildren(div("hdr", el("span", { className: "htl", textContent: "Map" }), this.helpButton("tabmap")), div("leg", ...kinds, "Marker type"), div("mapw", map, div("mtl", this.line1 ? btn("Hide path", (e) => { this.line1 = null; e.target.remove(); this.route?.remove(); }, "y") : null, names, idb, night, this.board.position ? btn("⌖", () => this.lmap?.setView(this.board.position, Math.max(13, this.lmap.getZoom())), "", { title: "Center on self", ariaLabel: "Center on self" }) : null, div("", btn("+", () => { find.hidden = !find.hidden; if (!find.hidden) search.focus(); }, "p", { ariaLabel: "Search", title: "Search" }), find))));
    await this.leaflet();
    if (!window.L || !map.isConnected) return;
    this.lmap = L.map(map, { preferCanvas: true });
    this.tiles0(this.lmap);
    this.layer = L.layerGroup().addTo(this.lmap);
    if (this.line1) {
      this.route = L.layerGroup().addTo(this.lmap); this.place = null;
      this.line1.forEach((x, i, all) => i && L.polyline([all[i - 1].p, x.p], { color: "#ffd21f", weight: 4, opacity: 0.9, dashArray: x.gap ? "6 9" : null }).addTo(this.route));
    }
    const pts = this.contacts().map((c) => point(c.gps)).filter(Boolean), at = this.place;
    if (this.line1) this.lmap.fitBounds(this.line1.map((x) => x.p), { maxZoom: 14, padding: [40, 40] }); else if (at) this.lmap.setView(at[0], at[1]); else if (this.board.position) this.lmap.setView(this.board.position, 11); else if (pts.length) this.lmap.fitBounds(pts, { maxZoom: 12, padding: [20, 20] }); else this.lmap.setView([this._hass.config.latitude, this._hass.config.longitude], 9);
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
    const put = (p, color, r, name, key, pop, clear = 1) => { const m = L.circleMarker(p, { radius: r, color: "#000", weight: 2, opacity: clear, fillColor: color, fillOpacity: 0.95 * clear }).bindPopup(pop, { autoPan: false }).addTo(this.layer); if (named || r > 8) m.bindTooltip(el("span", { textContent: name }), { permanent: true, direction: "right", offset: [7, 0], className: "lbl" }); marks.set(key, m); };
    const age = (t) => { const s = now() - t; return s < 3600 ? 1 : s < 86400 ? 0.75 : 0.5; };   // the longer not heard, the paler
    for (const [c, p] of rows) put(p, DOT[c.type] || "#777", 7, this.ids ? this.short(c) : this.nameOf(c), c.pubKey, () => div("pop", el("b", { style: "color:" + this.tint(c.name), textContent: this.nameOf(c) }), el("span", {}, ...this.badges(c).filter(Boolean).flatMap((x) => [x, " "])), this.board.position ? el("span", { className: "u", textContent: far(this.board.position, p).toFixed(1) + " km" }) : null, btn("Details", () => this.visit(c.pubKey))), age(c.seen));
    if (this.board.position) put(this.board.position, "#ff3b30", 9, this.board.name, "self", () => div("pop", el("b", { textContent: this.board.name }), "This device"));
    this.marks = marks;
    if (open) marks.get(open)?.openPopup();
  }

  // --- Mgmt ---
  value(path) { const [g, k] = path.split("."); return this.board.settings?.[g]?.[k] ?? this.board.sensors.values[path]; }
  needs(text) {  // "a.b" is on, "!a.b" is off, "a.b=3" has this value, "?a.b" the device knows the setting
    return String(text || "").split(" ").filter(Boolean).every((part) => { const not = part[0] === "!", bare = not ? part.slice(1) : part; if (bare[0] === "?") return not === (this.value(bare.slice(1)) == null); const [path, want] = bare.split("="), v = this.dirty.has(path) ? this.dirty.get(path) : this.value(path); return not !== (want == null ? !["", "0", "false", "null", "undefined"].includes(String(v)) : String(+v) === want); });
  }
  // Only what this device has: a setting that its firmware does not send is not offered (older firmware, other board).
  has(row) {
    if (row.hide || !this.needs(row.n)) return false;
    return !row.k || row.g === "ha" || this.value(row.g + "." + row.k) != null;
  }
  // The rows to show, without headings that have nothing below them.
  rowsOf(page) {
    const isHead = (row) => !row || row.t === "head";
    return page.rows.filter((row) => this.has(row)).filter((row, i, all) => !isHead(row) || !isHead(all[i + 1]));
  }
  // A page with its own content (no rows in the table), or one with something to read or change.
  hasPage(page) {
    return this.needs(page.n) && (!page.rows.length || this.rowsOf(page).some((row) => !["head", "hint", "note", "warn"].includes(row.t)));
  }
  open(id) { this.leave(() => { this.page = id; this.renderMain(); }); }
  tiles() {
    const list = this.pages.filter((p) => p.id === "sensors" || (this.board.admin && this.hasPage(p)));
    if (this.board.admin) list.splice(list.findIndex((p) => p.id === "ha_alarm"), 0, { id: "ha", title: "Home Assistant", sub: "Contact list, messages to keep, access", group: "Home Assistant" });
    return list;
  }
  renderMgmt() {
    const tiles = this.tiles(), groups = [...new Set(tiles.map((t) => t.group))], order = ["Device", "Radio", "Network", "Location", "Maintenance", "Advanced", "Home Assistant"].filter((g) => groups.includes(g));
    this.main.replaceChildren(div("hdr", el("span", { className: "htl", textContent: "Mgmt" }), this.helpButton("mgmtoverview")), div("mc", div("mgw", ...order.flatMap((g) => [div("sh", g), div("mgg", ...tiles.filter((t) => t.group === g).map((t) => el("button", { type: "button", className: "mgb", onclick: () => this.open(t.id) }, el("b", { textContent: t.title }), el("small", { textContent: t.sub }))))]))));
  }
  renderPage() {
    const tiles = this.tiles(), at = tiles.findIndex((t) => t.id === this.page), page = tiles[at];
    if (!page) { this.page = null; return this.renderMgmt(); }
    const step = (n) => btn(n < 0 ? "◀" : "▶", () => this.open(tiles[at + n].id), "", { disabled: !tiles[at + n], ariaLabel: n < 0 ? "Previous page" : "Next page" });
    this.save = btn("Save", () => this.saveAll(), "p", { disabled: true, hidden: !(page.rows || []).some((r) => r.k && this.has(r)) });
    this.rows = div("mc");
    this.main.replaceChildren(div("hdr", btn("▦", () => this.open(null), "", { ariaLabel: "Overview", title: "Overview" }), step(-1), el("span", { className: "htl mid", textContent: page.title }), this.save, ["ha", "backup"].includes(page.id) ? null : this.helpButton(page.id), step(1)), this.rows);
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
    if (path === "status.nowTs") {   // the value comes now and then: count on from its arrival
      if (v !== this.nowSeen) { this.nowSeen = v; this.nowAt = Date.now(); }
      return this.stamp(+v + Math.floor((Date.now() - this.nowAt) / 1000));
    }
    return ["wifiConnected", "bleConnected", "wifiHasIp", "sleepInhibited"].some((k) => path.endsWith(k)) ? (+v ? "Yes" : "No") : path.endsWith("BudgetPct") ? v + " %" : String(v);
  }
  line(label, ...kids) { return div("kr", el("div", { className: "kk", textContent: label }), div("kc", ...kids)); }
  fillPage(page) {
    const mine = page.id === "ha", own = { ha: () => this.haRows(), channels: () => this.channelRows(), sensors: () => this.sensorRows(), stats: () => this.statRows(), log: () => this.logRows(), backup: () => this.backupRows() }[page.id]?.() || [], rows = !mine && this.board.admin ? this.rowsOf(page).map((r) => this.row(r)) : [];
    const more = page.id === "contacts" ? [...(this.board.tools ? this.contactFolderRows() : []), div("sh", "Blocked"), ...(this.board.settings.blocked.length ? this.board.settings.blocked.map((b) => this.line(b.name || b.key, btn("Unblock", () => this.act("action", { name: "unblock", value: b.key + " " + b.name }, "Unblocked"), "", { disabled: !this.canEdit }))) : [div("emp", "Nobody is blocked")])] : [];
    const note = !mine && page.id !== "sensors" && !["ha_alarm", "stats", "log", "about"].includes(page.id) && !this.canEdit ? [div("hlp", this.why + ": values can be read, not changed.")] : [];
    this.rows.replaceChildren(...note, ...own, ...rows, ...more); this.saveState();
    if (page.id === "sensors") this.fillCurves(true);
  }
  mayEdit() { return this.page === "ha_alarm" || this.canEdit; }  // that page belongs to Home Assistant and works without the device
  saveState() { if (this.save) this.save.disabled = !this.dirty.size || !this.mayEdit(); }
  row(r) {
    if (r.t === "head") return div("sh", r.l);
    if (r.t === "hint") return div("hlp", r.l);
    if (r.t === "warn") return div("wrn", r.l);
    if (r.t === "note") return this.line(r.l, el("span", { className: "kv", textContent: r.x }));
    if (r.t === "link") return this.line(r.l, el("a", { href: r.h, target: "_blank", rel: "noreferrer", style: "color:#8cc8ff", textContent: r.x }));
    if (r.t === "now") return this.line(r.l, el("span", { className: "kv", textContent: this.stamp(now(), "sec") }));
    if (r.t === "clock") { const x = el("input", { value: this.localTime(), maxLength: 19, ariaLabel: r.l, disabled: !this.canEdit }); return this.line(r.l, x, btn("Set", () => this.act("action", { name: "clock", value: x.value }, "Done"), "", { disabled: !this.canEdit, title: this.canEdit ? "" : this.why })); }
    if (r.t === "band2") return this.line(r.l, el("span", { className: "kv", textContent: this.band2() }));
    if (r.t === "trace") return this.line(r.l, btn("Open", () => this.customTrace(), "", { disabled: !this.canEdit, title: this.canEdit ? "" : this.why }), el("span", { className: "u", textContent: r.u }));
    if (r.t === "update") return this.updateBox();
    if (r.t === "msf") return this.sfCards();
    if (r.t === "advsf" && !this.board.sfs.length) return this.line(r.l, el("span", { className: "kv", textContent: `SF${this.value("node.sf")}. To choose, add another SF${this.value("ui.msf_b2_on") == null ? "" : " or the 2.4 GHz mesh"} in Mgmt > Radio` }));
    if (r.t === "info") return this.line(r.l, el("span", { className: "kv", textContent: this.read(r.v), "data-live": r.v }));
    if (r.t === "act") return this.line(r.l, ...r.b.map(([text, name, value, cls, ask]) => btn(text, () => { const run = () => (name === "map_center" ? this.mapCenter() : this.act("action", { name, value }, "Done")); ask ? this.confirm(r.l, ask, text, run) : run(); }, cls, { disabled: !this.canEdit, title: this.canEdit ? "" : this.why })), r.u ? el("span", { className: "u", textContent: r.u }) : null);
    const path = r.g + "." + r.k, stored = this.shownValue(r, this.value(path)), value = this.dirty.has(path) ? this.dirty.get(path) : stored, off = !this.mayEdit();
    const line = this.line(r.l), box = line.querySelector(".kc");
    const set = (v, redraw) => { v = String(v); v === stored ? this.dirty.delete(path) : this.dirty.set(path, v); line.classList.toggle("dirty", this.dirty.has(path)); this.saveState(); if (redraw && this.pages.some((x) => x.rows.some((y) => (y.n || "").includes(path)))) { const top = this.rows.scrollTop; this.fillPage(this.tiles().find((t) => t.id === this.page)); this.rows.scrollTop = top; } };
    const drop = (list) => { if (!list.some(([v]) => String(v) === value)) list = [[value, value === "" ? "--" : value], ...list]; return el("select", { disabled: off, ariaLabel: r.l, onchange: (e) => set(e.target.value, true) }, ...list.map(([v, t, no]) => el("option", { value: v, textContent: t, className: STATE[t] || "", disabled: !!no, selected: String(v) === value }))); };
    const picks = (items, join) => { box.classList.add("pick"); const on = new Set(items.filter((i) => i.on).map((i) => i.v)); return items.length ? items.map((i) => el("label", {}, el("input", { type: "checkbox", checked: i.on, disabled: off, onchange: (e) => { e.target.checked ? on.add(i.v) : on.delete(i.v); set(join([...on])); } }), i.l)) : [el("span", { className: "u", textContent: "Nothing to pick yet." })]; };
    if (r.t === "sel") { box.append(drop(r.k === "ui_id_bytes" ? r.o.map(([v, t]) => [v, v ? t : `Auto (${(+this.value("node.path_hash_mode") || 0) + 1})`]) : r.o)); if (r.play) box.append(btn("Play", () => this.act("action", { name: "play", value: r.play }), "", { disabled: !this.canEdit })); }
    else if (r.t === "steps") { const most = +this.value("node.radio_bw_max") || 1e9, high = +(this.dirty.get("node.freq") ?? this.value("node.freq")) > 1500; box.append(drop(r.o.map(([v, only24]) => [String(v), v + " kHz", v > most || (only24 && !high)]))); }
    else if (r.t === "chan24") box.append(...this.channel24(value, set, off, r.k === "pic_channel"));
    else if (r.t === "person") { const all = this.contacts().filter((c) => c.on && c.type === 1).sort((a, b) => (+b.favorite || 0) - (+a.favorite || 0) || this.nameOf(a).localeCompare(this.nameOf(b))).map((c) => [c.pubKey.slice(0, 12).toLowerCase(), (+c.favorite ? "★ " : "") + this.nameOf(c)]); if (value && !all.some(([v]) => v === value)) all.unshift([value, this.value("ui.pic_target_name") || value]); box.append(drop([["", "None (keep pictures only)"], ...all])); }
    else if (r.t === "advsf") box.append(drop(this.advertSfs(value)));
    else if (r.t === "presets") box.append(drop([["0", "Custom", value !== "0"], ...this.board.settings.presets.map((p, i) => [String(i + 1), `${p[0]} (${p[2] || p[1]})`, p[2]])]));
    else if (r.t === "channel") box.append(drop(this.board.channels.map((c) => [String(c.idx), `#${c.idx} ${c.name}`])));
    else if (r.t === "pct") { const n = el("span", { className: "u", textContent: value + "%" }); box.append(el("input", { type: "range", min: r.lo, max: r.hi, value, disabled: off, ariaLabel: r.l, oninput: (e) => { n.textContent = e.target.value + "%"; set(e.target.value); } }), n); }
    else if (r.t === "bits") box.append(...r.o.map(([bit, text]) => el("label", {}, el("input", { type: "checkbox", checked: !!(+value & bit), disabled: off, onchange: (e) => set(e.target.checked ? (this.dirty.get(path) ?? value) | bit : (this.dirty.get(path) ?? value) & ~bit) }), text)));
    else if (r.t === "people") { const on = value.toLowerCase().split(",").filter(Boolean), all = this.contacts().filter((c) => c.type === 1 && c.on); box.append(...picks([...on.filter((k) => !all.some((c) => c.pubKey.toLowerCase() === k)).map((k) => ({ v: k, l: k.slice(0, 12) + "…", on: true })), ...all.map((c) => ({ v: c.pubKey.toLowerCase(), l: this.nameOf(c), on: on.includes(c.pubKey.toLowerCase()) }))], (l) => l.slice(0, 8).join(","))); }
    else if (r.t === "names") { const on = value.split("\n").filter(Boolean), all = [...new Set([...on, ...this.contacts().filter((c) => c.type === 1 && c.on && c.name).map((c) => c.name)])]; box.append(...picks(all.map((n) => ({ v: n, l: n, on: on.includes(n) })), (l) => l.slice(0, 8).join("\n"))); }
    else if (r.t === "chans") { const mask = BigInt(value || 0); box.append(...picks(this.board.channels.map((c) => ({ v: c.idx, l: c.name, on: !!((mask >> BigInt(c.idx)) & 1n) })), (l) => l.reduce((a, i) => a | (1n << BigInt(i)), 0n))); }
    else if (r.t === "area") box.append(el("textarea", { value, disabled: off, ariaLabel: r.l, oninput: (e) => set(e.target.value) }));
    else box.append(el("input", { type: r.t === "num" ? "number" : r.t === "time" ? "time" : "text", ...(r.t === "num" ? { min: r.lo, max: r.k === "tx_power_dbm" ? this.value("node.tx_power_dbm_max") || r.hi : r.hi, step: "any" } : { maxLength: r.max }), value, disabled: off, placeholder: (r.pv && this.value(r.pv)) || r.p || "", ariaLabel: r.l, autocomplete: "off", oninput: (e) => set(e.target.value) }));
    if (r.u && r.t !== "pct") box.append(el("span", { className: "u", textContent: r.u }));
    line.classList.toggle("dirty", this.dirty.has(path));
    return line;
  }
  // Manual position = middle of the map as it was last shown. The altitude stays.
  async mapCenter() {
    if (!this.place) return this.note("Open the Map tab first", true);
    const at = this.place[0];
    if ((await this.act("set", { path: "node.manual_lat", value: at.lat.toFixed(6) })) && (await this.act("set", { path: "node.manual_lon", value: at.lng.toFixed(6) }))) this.note("Position set");
  }
  // Frequencies on 2.4 GHz: Auto, the list of the device or an own value.
  channel24(value, set, off, auto) {
    if (!this.list24 && !this.asked24 && this.board.tools && this.canEdit) { this.asked24 = true; this.ask("channels24").then((x) => { this.list24 = x; if (this.page === "radio" && !this.dirty.size) this.refreshPage(new Set(["settings"])); }, () => {}); }
    const list = this.list24 || (value && value !== "auto" ? [[value, parseFloat(value) + " MHz"]] : []), known = value === "auto" || list.some(([v]) => v === value), own = el("input", { type: "number", min: 2401, max: 2482, step: 0.001, placeholder: "2401-2482 MHz", ariaLabel: "Own frequency", value: known ? "" : value, hidden: known, disabled: off, oninput: () => set(own.value) });
    const pick = el("select", { disabled: off, ariaLabel: "Frequency", onchange: () => { own.hidden = !!pick.value; if (pick.value) set(pick.value); else own.focus(); } }, ...[...(auto ? [["auto", "Auto (both boards agree)"]] : []), ...list, ["", "Own frequency"]].map(([v, t]) => el("option", { value: v, textContent: t, selected: known ? v === value : !v })));
    return [pick, own];
  }
  band2() {
    const v = (k) => this.value("ui.msf_b2_" + k);
    if (!+v("on")) return "Off: the radio stays on its normal frequency";
    return v("state") ? "Paused: " + v("state") : `On: the radio looks at both bands in turn. A short message there takes about ${this.airtime(+v("sf"), +v("cr"), 60, +v("bw"), 2450).toFixed(2)} s`;
  }
  // Mgmt > Stats and Log: read from the device while the page is open.
  readOut(what) {
    if (!this.board.connected) return;
    this.ws("read_out", { entry_id: this.entry, what }).then((x) => { this.out[what] = x; }, (e) => { this.out[what] ??= null; this.out.error = e.message || String(e); }).then(() => {
      if (this.page !== what || this.tab !== "mgmt" || !this.rows?.isConnected) return;
      const top = this.rows.scrollTop; this.fresh = true; this.fillPage(this.tiles().find((t) => t.id === what)); this.rows.scrollTop = top;
    });
  }
  // Draws what is known and asks again: at once when the page opens, then every 5 seconds.
  polled(what) {
    clearTimeout(this.pollT);
    if (this.fresh) { this.fresh = false; this.pollT = setTimeout(() => this.page === what && this.tab === "mgmt" && this.isConnected && this.readOut(what), 5000); } else this.readOut(what);
    const got = this.out[what];
    return got ? null : [div("emp", !this.board.connected ? "The device is not connected" : got === null ? this.out.error : "Loading...")];
  }
  statRows() {
    const wait = this.polled("stats"), { core = {}, radio = {}, packet = {} } = this.out.stats || {}, kv = (k, v, unit = "") => this.line(k, el("span", { className: "kv", textContent: v == null ? "--" : v + unit }));
    return wait || [div("sh", "Core"), kv("Battery", core.battery_mv, " mV"), kv("Uptime", core.uptime_secs, "s"), kv("Errors", core.errors), kv("Queue", core.queue_len), div("sh", "Radio"), kv("Noise Floor", radio.noise_floor, " dBm"), kv("Last RSSI", radio.last_rssi, " dBm"), kv("Last SNR", radio.last_snr, " dB"), kv("Radio RX", packet.recv), kv("Radio TX", packet.sent),
      div("sh", "Airtime"), kv("TX Air", radio.tx_air_secs, "s"), kv("RX Air", radio.rx_air_secs, "s"), div("sh", "Packets"), kv("Sent Flood", packet.flood_tx), kv("Sent Direct", packet.direct_tx), kv("Recv Flood", packet.flood_rx), kv("Recv Direct", packet.direct_rx), kv("Recv Errors", packet.recv_errors)];
  }
  logRows() {
    const wait = this.polled("log"), node = (id) => this.hopLink(id, el("span", { style: "color:" + this.tint(this.sure(id)?.name || id), textContent: this.sure(id)?.name || "" }), el("i", { textContent: ` [${id.toUpperCase()}]` }));
    if (wait) return wait;
    return this.out.log.length ? this.out.log.map((e) => {
      if (typeof e !== "object") return div("lg", String(e));
      const text = String(e.text || ""), path = this.split(e.path, e.plen || 0), way = /(?:^| {2})(TX FAIL|TX|ECHO) /.exec(text)?.[1];
      return div("lg", div("", e.route === "Flood" ? badge("F", "F", "Flood") : e.route === "Direct" ? badge("D", "D", "Direct") : null, way ? badge("", way) : null, e.age_s != null ? el("span", { className: "mut", textContent: e.age_s + "s" }) : null, e.type ? badge("tl", e.type + (e.ver ? " v" + e.ver : "")) : null, e.sf ? badge("sf", this.sfName(e.sf)) : null,
        ...["RSSI", "SNR"].map((k) => { const x = new RegExp(k + "=[-\\d.]+").exec(text)?.[0]; return x ? badge("", x) : null; }), e.from ? node(String(e.from)) : null, e.to ? "→" : null, e.to ? node(String(e.to)) : null), path.length ? div("way", `Path (${path.length}H): `, ...this.dots(path.map((id) => this.hop(id)))) : null, text ? el("div", { className: "mono", style: "overflow-wrap:anywhere;font-size:11px", textContent: text }) : null);
    }) : [div("emp", "No log entries")];
  }
  // Mgmt > Update: what the device knows about new firmware, and the installation over its WiFi.
  updateBox() {
    const box = div(""); let timer;
    const again = (ms) => { clearTimeout(timer); this.pollT = timer = setTimeout(() => box.isConnected && step("status"), ms); };
    const step = async (name) => {
      try { this.upd = await this.ask("update", name); draw(); } catch (e) { name === "status" ? this.upd || box.replaceChildren(div("emp", e.message || String(e))) : this.note(e, true); }
      again(this.upd?.phase ? 1500 : 10000);
    };
    const kb = (n) => Math.round((n || 0) / 1024), kv = (k, v) => this.line(k, v instanceof Node ? v : el("span", { className: "kv", textContent: v }));
    const install = (r) => {
      const chip = !r.available && r.rp_ready;   // only the second chip of the board is behind
      this.confirm(chip ? "Install the RP2040 update?" : `Install ${r.latest || "the new version"}?`, chip ? "The device downloads the update, saves your data and installs it on its RP2040 part. No restart. SD card and sensors pause for about 20 seconds."
        : `The device saves your data, downloads ${kb(r.size)} KB, checks it and restarts. Settings, contacts, channels and identity stay.` + (r.rp_note ? " A needed update of the RP2040 part follows by itself." : ""), "Install", () => step("install"));
    };
    const draw = () => {
      const r = this.upd, busy = !!r.phase, offer = r.available || r.rp_ready, pc = r.total ? Math.min(100, Math.floor((r.done * 100) / r.total)) : 0, off = { disabled: !this.canEdit || busy };
      const say = r.phase === 2 && r.total ? `${r.rp_stage ? "Updating the RP2040 part" : "Downloading"} ${pc} % (${kb(r.done)} of ${kb(r.total)} KB)` : r.phase === 3 && r.rp_stage ? "RP2040 part installs the update, do not power off" : r.phase ? PHASE[r.phase] || "" : r.result || "-";
      box.replaceChildren(kv("This firmware", r.current || ""), kv("Latest release", r.known ? `${r.latest} (${r.published})` : "not checked yet"), kv("Status", el("span", { className: "kv", style: !r.last_ok && !busy && r.last_check ? "color:#ff8a8a" : "", textContent: say })), r.phase === 2 && r.total ? div("prg", el("i", { style: `width:${pc}%` })) : "",
        kv("Last check", r.last_check > 1577836800 ? this.stamp(r.last_check) : r.last_check ? String(r.last_check) : "never"),
        this.line("Actions", btn("Check now", () => step("check"), "", off), btn("Install" + (r.available ? " " + r.latest : r.rp_ready ? " RP2040 update" : ""), () => install(r), "p", { disabled: off.disabled || !offer }), btn("Later", () => step("later"), "", { disabled: off.disabled || !offer || !!r.later }),
          r.skipped || (!r.available && r.skip) ? btn("Unskip " + r.skip, () => step("unskip"), "", off) : btn("Skip this version", () => step("skip"), "", { disabled: off.disabled || !r.available }), r.phase === 1 || r.phase === 2 ? btn("Cancel", () => step("cancel"), "r", { disabled: !this.canEdit }) : null),
        r.rp_note ? kv("RP2040 part", r.rp_note) : "", div("sh", "Release notes"), el("div", { style: "white-space:pre-wrap;padding:6px 8px;font-size:12px;color:var(--mu);overflow-wrap:anywhere", textContent: r.known ? r.notes || "(none)" : "Check first to see the notes of the latest release." }));
    };
    if (!this.canEdit) return this.line("This firmware", el("span", { className: "kv", textContent: this.read("status.firmwareMod") }));
    this.upd ? draw() : box.append(div("emp", "Loading...")); step("status");
    return box;
  }
  // Mgmt > Contacts > Folders: order, name and contacts of every folder.
  contactFolderRows() {
    const folders = this.board.folders, off = { disabled: !this.canEdit, title: this.canEdit ? "" : this.why }, fresh = el("input", { maxLength: 24, placeholder: "folder name", ariaLabel: "Folder name", onkeydown: (e) => { if (e.key === "Enter") add(); }, disabled: off.disabled });
    const go = async (o, done) => { try { await this.folder(o); if (done) this.note(done); return true; } catch (e) { this.note(e, true); return false; } };
    const add = async () => { if (!fresh.value.trim()) return this.note("Folder name required", true); if (await go({ action: "add", name: fresh.value.trim() }, "Folder added")) fresh.value = ""; };
    return [div("sh", "Folders"), this.line("Add Folder", fresh, btn("Add", add, "p", off)), ...folders.map((f, i) => {
      const n = this.board.contacts.filter((c) => c.fo === f.id).length, move = (up, no) => btn(up ? "▲" : "▼", () => go({ action: "move", folder: f.id, up }), "", { title: up ? "Up" : "Down", disabled: off.disabled || no });
      const row = this.line(f.name, move(true, !i), move(false, i === folders.length - 1), btn("Contacts " + n, () => this.fillFolder(f), "", off), btn("Rename", async () => { const name = await this.prompt("Folder name", f.name, { max: 24 }); if (name?.trim()) go({ action: "rename", folder: f.id, name: name.trim() }, "Saved"); }, "", off),
        btn("Del", () => this.confirm("Delete folder", `Delete folder ${f.name}? Its contacts stay.`, "Delete", () => go({ action: "delete", folder: f.id }, "Folder deleted")), "r", off));
      row.classList.add("fo"); row.firstChild.prepend(folderIcon(true)); return row;
    })];
  }
  // All contacts with a check mark for one folder, its own ones first.
  fillFolder(f) {
    const all = this.board.contacts.map((c) => ({ ...c, seen: c.lastmod || 0 })).sort((a, b) => (b.fo === f.id) - (a.fo === f.id) || this.nameOf(a).localeCompare(this.nameOf(b))), list = div("pl"), find = el("input", { placeholder: "Search name, folder, key…", ariaLabel: "Search", oninput: () => draw() });
    const draw = () => { const rows = all.filter((c) => this.rankOf(c, find.value) >= 0).slice(0, 400); list.replaceChildren(...rows.map((c) => {
      const tick = el("input", { type: "checkbox", checked: c.fo === f.id, onchange: async () => { tick.disabled = true; const to = tick.checked ? f.id : 0; try { await this.folder({ action: "set", folder: to, key: c.pubKey }); c.fo = to; row.querySelector(".plc")?.remove(); } catch (e) { tick.checked = !tick.checked; this.note(e, true); } tick.disabled = false; } });
      const row = el("label", {}, tick, el("span", { className: "nm", style: "color:" + this.tint(c.name), textContent: this.nameOf(c) }), c.fo && c.fo !== f.id ? placeTag(this.folderName(c.fo)) : null, badge("t" + c.type, TYPE[c.type] || "?")); return row;
    }), rows.length ? "" : div("emp", "No matching contacts")); };
    const box = this.dialog(f.name, find, list, div("row", btn("Done", () => box.remove(), "p"))); draw();
  }
  // Time on air of a packet in seconds (LoRa formula; the mesh uses a longer preamble up to SF8).
  airtime(sf, cr, size = 60, bw = +this.value("node.bw") || 62.5, freq = +this.value("node.freq")) {
    const sym = 2 ** sf / bw, low = sf < 7, slow = sym >= 16 || (freq > 1500 && sf > 10);
    const data = Math.ceil((8 * size + 36 - 4 * sf + (low ? 0 : 8)) / (4 * (slow ? sf - 2 : sf))) * cr;
    return ((sf < 9 ? 32 : 16) + (low ? 6.25 : 4.25) + 8 + data) * sym / 1000;
  }
  // The three places for a further SF as the device has them. state: why one that is on is not in use.
  sfSlots() { const v = (k, i) => this.value(`ui.msf_${k}${i}`); return [1, 2, 3].map((i) => ({ i, on: !!+v("on", i), sf: +v("sf", i) || 0, cr: +v("cr", i) || 5, state: v("state", i) || "" })); }
  // Why an SF does not go together with the others, "" if it does. The device decides in the end.
  sfClash(sf, others) {
    const all = [...others, sf], low = Math.min(...all), high = Math.max(...all);
    return others.includes(sf) ? "already used" : high - low > 4 ? "too far from SF" + (sf === high ? low : high) : low >= 10 && all.length > 2 ? "only 2 SFs from SF10 up" : +this.value("node.bw") > 500 && all.length > 3 ? "only 3 SFs at this BW" : "";
  }
  advertSfs(value) {
    const slots = this.sfSlots(), std = this.board.sfs[0], cr = (sf) => (sf === std ? +this.value("node.cr") : slots.find((x) => x.on && x.sf === sf)?.cr) || 5, sec = (sf) => (sf === 13 ? "" : ` (about ${this.airtime(sf, cr(sf), 123).toFixed(1)} s)`);
    const list = [["1", `All SFs (about ${((+this.value("ui.msf_advert_ms") || 0) / 1000).toFixed(1)} s)`], ["0", "Normal, SF" + std + sec(std)], ...this.board.sfs.slice(1).map((sf) => [String(sf), "Only " + this.sfText(sf) + sec(sf)])];
    return list.some(([v]) => v === value) ? list : [...list, [value, `${this.sfText(+value)} (not in use now: normal SF)`]];
  }
  // Mgmt > Radio: one card per SF. Adding, editing and removing is saved at once, without the button of the page.
  sfCards() {
    const std = +this.value("node.sf"), slots = this.sfSlots(), used = slots.filter((x) => x.on), ed = this.sfEdit, off = { disabled: !this.canEdit || !!this.sfBusy, title: this.canEdit ? "" : this.why };
    const say = (sf, cr) => `short message takes about ${this.airtime(sf, cr).toFixed(1)} s.`, others = (i) => [std, ...used.filter((x) => x.i !== i && !x.state).map((x) => x.sf)];
    const edit = (to) => { this.sfEdit = to; this.sfDraw(); };
    const card = (cls, sf, cr, state, text, ...more) => div("sfc " + cls, div("big", "SF" + sf, el("small", { textContent: "CR" + cr })), div("say", el("b", { textContent: state }), text), ...more);
    const panel = () => {
      const clash = ed.sf ? this.sfClash(ed.sf, others(ed.i)) : "choose an SF", pick = (k, v, text, no) => el("button", { type: "button", className: ed[k] === v ? "on" : "", ariaPressed: String(ed[k] === v), disabled: off.disabled || !!no, onclick: () => edit({ ...ed, [k]: v }) }, text, no ? el("small", { textContent: no }) : null);
      return div("sfc edit", el("b", { textContent: ed.on ? "Change SF" : "Add SF" }), div("", "Use the values of the network you want to reach. Frequency and BW are the same for all SFs."),
        el("b", { textContent: "SF" }), div("sfg", ...[5, 6, 7, 8, 9, 10, 11, 12].map((n) => pick("sf", n, "SF" + n, this.sfClash(n, others(ed.i))))), el("b", { textContent: "CR" }), div("sfg", ...[5, 6, 7, 8].map((n) => pick("cr", n, "CR" + n))),
        div("", clash ? "SF: " + clash : `On SF${ed.sf} / CR${ed.cr} a ` + say(ed.sf, ed.cr)),
        div("two", btn(this.sfBusy ? "Saving..." : ed.on ? "Save" : `Add SF${ed.sf} / CR${ed.cr}`, () => this.sfSave(), "p", { ...off, disabled: off.disabled || !!clash }), btn("Cancel", () => edit(null), "", { disabled: !!this.sfBusy })));
    };
    const add = () => {
      const free = slots.find((x) => !x.on), near = [...[1, 2, 3, 4, 5, 6, 7].map((n) => std + n), ...[1, 2, 3, 4, 5, 6, 7].map((n) => std - n)].filter((n) => n > 4 && n < 13);
      edit({ i: free.i, on: false, sf: near.find((n) => !this.sfClash(n, others(free.i))) || 0, cr: 5 });
    };
    this.sfBox = div("sfs", div("", "The radio listens on all of these at the same time and answers each contact on the SF it was heard on."), card("std", std, this.value("node.cr"), "Normal", "Always on, set above. A " + say(std, +this.value("node.cr"))),
      ...used.map((x) => (ed?.i === x.i ? panel() : card(x.state ? "wait" : "", x.sf, x.cr, x.state ? "Paused" : "Listening", x.state || "A " + say(x.sf, x.cr),
        div("two", btn("Edit", () => edit({ i: x.i, on: true, sf: x.sf, cr: x.cr }), "", off), btn("Remove", () => this.sfSet([["on" + x.i, 0]], `SF${x.sf} removed`), "r", off))))),
      ed && !ed.on ? panel() : used.length > 2 ? div("", "4 SFs is the most this radio can receive. Remove one to add another.") : ed ? null : el("button", { type: "button", className: "sfadd", textContent: "+ Add SF", onclick: add, ...off }),
      used.length ? div("", "Which SF your own adverts use: Mgmt > Advert.") : null);
    return this.sfBox;
  }
  sfDraw() { if (this.sfBox?.isConnected) this.sfBox.replaceWith(this.sfCards()); }
  sfSave() {
    const ed = this.sfEdit, was = this.sfSlots()[ed.i - 1], list = [];
    if (was.sf !== ed.sf) list.push(["sf" + ed.i, ed.sf]);
    if (+this.value("ui.msf_cr" + ed.i) !== ed.cr) list.push(["cr" + ed.i, ed.cr]);
    if (!was.on) list.push(["on" + ed.i, 1]);
    if (list.length) return this.sfSet(list, was.on ? "Saved" : "Now also listening on SF" + ed.sf);
    this.sfEdit = null; this.sfDraw();
  }
  async sfSet(list, done) {
    this.sfBusy = true; this.sfDraw(); let ok = true;
    for (const [k, v] of list) if (!(ok = await this.act("set", { path: "ui.msf_" + k, value: String(v) }))) break;
    this.sfBusy = false; if (ok) { this.sfEdit = null; this.note(done); }
    this.sfDraw();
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
    const field = (placeholder, max) => el("input", { maxLength: max, placeholder, ariaLabel: placeholder, autocomplete: "off", spellcheck: false, ...off }), name = field("channel name (#tag or private)", 31), key = field("secret key (base64 / hex)", 64), joined = field("channel name", 31);
    const add = async (n, k, ...used) => { try { const got = await this.ws("channel", { entry_id: this.entry, action: "add", name: n, key: k }); for (const x of used) x.value = ""; this.note("Channel added: " + got); } catch (e) { this.note(e, true); } };
    const found = div(""), regions = () => {
      const r = b.results?.regions || {}, have = new Set(b.regions.map((x) => x.replace(/^#/, "").toLowerCase())), fresh = (r.names || []).filter((n) => !have.has(n.replace(/^#/, "").toLowerCase()));
      if (r.state) found.replaceChildren(div("hlp", { 1: "Scanning for repeaters...", 2: `Asking ${+r.repeaters || 0} repeaters (${+r.answered || 0} answered)...`, 3: `Done: ${+r.repeaters || 0} repeaters, ${+r.answered || 0} answered` }[r.state] || "Discovery failed"),
        ...(r.addAll && fresh.length > 1 ? [this.line("All new", el("span", { className: "kv", textContent: fresh.length + " regions" }), btn("Add all", () => this.act("channel", { action: "region_add_all" }, "Scopes added"), "p", off))] : []),
        ...(r.names || []).map((n) => this.line("Region", el("span", { className: "kv", textContent: n }), have.has(n.replace(/^#/, "").toLowerCase()) ? el("span", { className: "u", textContent: "added" }) : btn("Add", () => this.act("channel", { action: "region_add", name: n }, "Scope added"), "p", off))));
    };
    this.drawTools.add(regions); regions();
    const used = b.channels.filter((c) => !c.scope && !c.unscoped).length;
    return [this.line("Add Channel", name, btn("Add", () => (name.value.trim() ? add(name.value, "", name) : this.note("Channel name required", true)), "p", off)),
      this.line("Join Channel", key, joined, btn("Join", () => (key.value.trim() && joined.value.trim() ? add(joined.value, key.value, key, joined) : this.note("Key and name required", true)), "y", off), b.channels.some((c) => c.name === "Public") ? null : btn("Public", () => add("Public", ""), "", off)), ...this.folderRows(off), div("sh", "Scopes"),
      this.line("Add Scope", region, btn("Add", async () => { if (region.value.trim() && (await this.act("channel", { action: "region_add", name: region.value.trim() }, "Scope added"))) region.value = ""; }, "p", off)),
      this.line("Default Scope", el("span", { className: "kv", textContent: b.default_scope || "None" }), btn("Set", () => this.pickScope(null), "", off), btn("Clear", () => { const run = () => this.act("channel", { action: "scope", name: "", scope: "none" }, "Scope updated"); used ? this.confirm("Default Scope", `Clear the default scope? ${used} channel${used === 1 ? " uses" : "s use"} it.`, "Clear", run) : run(); }, "", { disabled: off.disabled || !b.default_scope })),
      ...(b.tools ? [this.line("Discover Regions", btn("Discover", () => this.act("action", { name: "regions" }), "", off)), found] : []), b.regions.length ? "" : div("emp", "No scopes"),
      ...b.regions.map((r, i) => this.line(String(i), el("span", { className: "kv", textContent: r }), btn("Del", () => this.confirm("Delete scope", `Delete scope ${r}? ${((n) => (n ? `It is set on ${n} channel${n === 1 ? "" : "s"}. They` : "Channels that use it"))(b.channels.filter((c) => c.scope === r).length)} get the default scope.`, "Delete", () => this.act("channel", { action: "region_delete", name: r }, "Scope deleted")), "r", off))),
      div("sh", "Joined"), b.channels.length ? "" : div("emp", "No channels"), ...b.channels.map((c) => this.line("#" + c.idx, el("span", { className: "kv", textContent: (c.private ? "🔒 " : "") + c.name }), btn(c.unscoped ? "Unscoped" : c.scope || "Def", () => this.pickScope(c), "", off), btn("Del", () => this.confirm("Delete channel", `Delete ${c.name} with all its messages, on the device and in Home Assistant?`, "Delete", () => this.act("channel", { action: "delete", name: c.name }, "Channel deleted")), "r", off))),
      div("hlp", "Channel keys are neither stored nor shown in Home Assistant. Share a channel from the device or its own WebUI.")];
  }
  folderRows(off) {
    if (!this.board.layout?.length) return [];   // older firmware
    const groups = this.layout(this.board.channels), folders = groups.filter((g) => g.id), fresh = el("input", { maxLength: 24, placeholder: "folder name", ariaLabel: "Folder name", ...off });
    const go = (o, done) => this.act("channel", o, done), ud = (o, i, n) => [btn("▲", () => go({ ...o, up: true }), "", { title: "Up", disabled: off.disabled || !i }), btn("▼", () => go({ ...o, up: false }), "", { title: "Down", disabled: off.disabled || i === n - 1 })];
    const rename = (g) => { const name = el("input", { maxLength: 24, value: g.name, ariaLabel: "Folder name" }), box = this.dialog("Folder name", name, div("row", btn("Cancel", () => box.remove()), btn("Save", async () => { if (name.value.trim() && (await go({ action: "folder_rename", folder: g.id, title: name.value.trim() }, "Saved"))) box.remove(); }, "p"))); name.focus(); };
    const head = (g) => { const row = this.line(g.name, el("span", { className: "kv" }), ...ud({ action: "folder_move", folder: g.id }, folders.indexOf(g), folders.length), btn("Rename", () => rename(g), "", off), btn("Del", () => this.confirm("Delete folder", `Delete folder ${g.name}? Its channels stay.`, "Delete", () => go({ action: "folder_delete", folder: g.id }, "Folder deleted")), "r", off)); row.classList.add("fo"); row.firstChild.prepend(folderIcon(true)); return row; };
    const chan = (g) => (c, i) => { const row = this.line((c.private ? "🔒 " : "") + c.name, folders.length ? el("select", { title: "Folder", ariaLabel: "Folder of " + c.name, ...off, onchange: (e) => go({ action: "folder_set", name: c.name, folder: +e.target.value }) }, ...[{ id: 0, name: "No folder" }, ...folders].map((f) => el("option", { value: f.id, textContent: f.name, selected: f.id === g.id }))) : null, ...ud({ action: "order", name: c.name }, i, g.list.length)); if (g.id) row.classList.add("in"); return row; };
    return [div("sh", "Folders"), this.line("Add Folder", fresh, btn("Add", async () => { if (fresh.value.trim() && (await go({ action: "folder_add", title: fresh.value.trim() }, "Folder added"))) fresh.value = ""; }, "p", off)),
      ...groups.flatMap((g) => [...(g.id ? [head(g)] : []), ...g.list.map(chan(g))])];
  }
  haRows() {
    const b = this.board, log = b.log, save = (o) => this.act("options", o, "Saved").then(() => this.page === "ha" && this.fillPage({ id: "ha" }));
    const drop = (value, list, on) => el("select", { onchange: (e) => on(e.target.value) }, ...list.map(([v, t]) => el("option", { value: v, textContent: t, className: STATE[t] || "", selected: String(v) === String(value) })));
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
      div("sh", "Activity log of Home Assistant"), this.line("Show", ...ACTIVITY.map(([k, t]) => el("label", {}, el("input", { type: "checkbox", checked: b.activity.includes(k), onchange: (e) => save({ activity: e.target.checked ? [...b.activity, k] : b.activity.filter((x) => x !== k) }) }), t))),
      div("hlp", "Automations and this page always get everything. Without \"Every dropout\" the entities keep their values for two minutes when the connection is lost."),
      div("sh", "Access"), this.line("Who may use this page", drop(b.share, [["admin", "Administrators only"], ["read", "All users, read only"], ["write", "All users, read and write"]], (v) => save({ share: v }))), div("hlp", "Direct messages are included. Mgmt stays with administrators."),
      this.line("WebUI of the device", el("a", { href: "http://" + b.host, target: "_blank", rel: "noreferrer", textContent: "Open", style: "color:#8cc8ff" }), el("span", { className: "u", textContent: "files, backups, passwords, firmware upload" }))];
  }

  // --- Mgmt > Backup: one password-protected file. The device builds, checks and applies it; the page moves its bytes ---
  backupRows() {
    const off = { disabled: !this.canEdit, title: this.canEdit ? "" : this.why };
    return [div("sh", "Backup file"), div("ab", btn("Export…", () => this.backupExport(), "p", off), btn("Import…", () => this.backupImport(), "", off)),
      div("hlp", `One file with the parts you tick (identity, contacts, channels, settings), protected by a password you choose. Keep it on this computer${+this.value("ui.backup_card") ? " or on the SD card" : ""} and bring it back on this or another board.`)];
  }
  // One dialog for both directions; null when it was cancelled.
  backupForm({ title, text, parts, partsTitle, files, pw, repeat, pwMin = 8, card, warn, yes }) {
    return new Promise((ok) => {
      const choice = (type, name, value, checked, ...label) => el("label", { className: "ck" }, el("input", { type, name, value, checked }), ...label);
      const secret = (placeholder) => el("input", { type: "password", autocomplete: "new-password", placeholder, ariaLabel: placeholder });
      const ticks = (parts || []).map((c) => choice("checkbox", "part", c.k, true, el("span", { textContent: c.l }), c.sub ? el("small", { textContent: c.sub }) : ""));
      const boxes = ticks.map((x) => x.firstChild), every = () => boxes.every((b) => b.checked);
      const all = btn("", () => { const on = !every(); for (const b of boxes) b.checked = on; label(); });
      const label = () => (all.textContent = every() ? "Select none" : "Select all");
      for (const b of boxes) b.onchange = label;
      label();
      const file = files && el("input", { type: "file", accept: ".mcbak", ariaLabel: "Backup file", onclick: () => (up.firstChild.checked = true) });
      const up = files && choice("radio", "src", "upload", true, "File on this computer");
      const sd = files?.length ? choice("radio", "src", "sd", false, "File on the SD card") : null;
      const name = sd && el("select", { ariaLabel: "File on the SD card", onfocus: () => (sd.firstChild.checked = true) }, ...files.map((f) => el("option", { value: f.n, textContent: `${f.n} (${Math.max(1, Math.round(f.b / 1024))} KB)` })));
      const dest = card ? [el("p", { textContent: "Save to" }), choice("radio", "dest", "download", true, "This computer"), choice("radio", "dest", "sd", false, "SD card")] : [];
      const word = pw && secret(`Password (at least ${pwMin} characters)`), again = repeat && secret("Repeat the password"), bad = el("p", { className: "bad", role: "alert" });
      const submit = () => {
        const say = (t) => (bad.textContent = t), from = sd?.firstChild.checked ? "sd" : "upload";
        const v = { cats: boxes.filter((b) => b.checked).map((b) => b.value).join(","), pw: word ? word.value : "", dest: dest[2]?.firstChild.checked ? "sd" : "download", src: from, name: from === "sd" ? name.value : "", file: files && from === "upload" ? file.files[0] : null };
        if (parts && !v.cats) return say("Tick at least one part");
        if (files && from === "upload" && !v.file) return say("Choose a backup file");
        if (word && (v.pw.length < pwMin || v.pw.length > 64)) return say(`Password: ${pwMin} to 64 characters`);
        if (again && again.value !== v.pw) return say("The two passwords differ");
        done(v);
      };
      const box = this.dialog(title, text ? el("p", { textContent: text }) : "", ...(files ? [up, file, sd || "", name || ""] : []),
        ...(parts ? [div("head", el("p", { textContent: partsTitle }), all), ...ticks] : []), ...dest, word || "", again || "", warn ? el("p", { className: "warn", textContent: warn }) : "", bad,
        div("row", btn("Cancel", () => done(null)), btn(yes, submit, "p")));
      const close = box.remove, done = (v) => { ok(v); close(); };
      box.remove = () => done(null);
      if (!files) word?.focus();
    });
  }
  // Covers the page while the device works on the file.
  backupBusy(title) {
    const say = el("p", { textContent: "Working…" });
    const box = div("ov", el("div", { className: "dlg", role: "dialog", ariaModal: "true", ariaLabel: title, tabIndex: -1 }, el("h2", { textContent: title }), say, el("p", { textContent: "Do not change settings or switch the board off until this completes." })));
    box.onkeydown = (e) => e.preventDefault();
    this.app.append(box); box.firstChild.focus();
    return { say: (t) => (say.textContent = t), close: () => box.remove() };
  }
  // The device of the open page, also if another one is chosen meanwhile.
  backupSteps() { const entry = this.entry; return (action, more) => this.ws("backup", { entry_id: entry, action, ...more }); }
  // Asks until the job is done; null when the device stays silent.
  async backupWatch(step, busy) {
    for (let fails = 0, start = Date.now(); Date.now() - start < 10 * 60 * 1000 && fails <= 40;) {
      await new Promise((ok) => setTimeout(ok, 500));
      try {
        const d = await step("status"); fails = 0;
        if (d.done || !d.working) return d;
        busy.say(`Working… ${d.pct || 0}%`);
      } catch { fails++; }
    }
    return null;
  }
  async backupExport() {
    const step = this.backupSteps(); let busy;
    try {
      const st = await step("status");
      const v = await this.backupForm({ title: "Export backup file", text: "Tick what the file should hold. Without the password nobody can read it, and it cannot be recovered.", partsTitle: "Parts", parts: st.offer, pw: true, repeat: true, pwMin: st.pwMin, card: st.card, yes: "Export" });
      if (!v) return;
      await step("export", { cats: v.cats, pw: v.pw, dest: v.dest });
      busy = this.backupBusy("Exporting backup file");
      const d = await this.backupWatch(step, busy);
      if (!d?.good) throw new Error(d?.err || "no answer from the board");
      if (d.sd) return this.note("Saved on the SD card: " + d.file);
      const pieces = []; let off = 0;
      for (;;) {
        const r = await step("get", { off }), piece = Uint8Array.from(atob(r.data || ""), (c) => c.charCodeAt(0));
        pieces.push(piece); off += piece.length;
        busy.say(`Downloading… ${Math.min(100, Math.round((off * 100) / Math.max(1, d.size)))}%`);
        if (r.eof || !piece.length) break;
      }
      if (off !== d.size) throw new Error("the download is incomplete");
      const url = URL.createObjectURL(new Blob(pieces, { type: "application/octet-stream" })), link = el("a", { href: url, download: d.file });
      this.app.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      await step("export_done").catch(() => {});  // the file is saved; the device drops its own copy latest at the next job
      this.note("Backup file saved: " + d.file);
    } catch (e) { this.note(busy ? "Export failed: " + (e.message || e) : e, true); } finally { busy?.close(); }
  }
  async backupImport() {
    const step = this.backupSteps(); let busy, applying = false;
    try {
      const st = await step("status"), files = st.card ? (await step("list")).files || [] : [];
      const v = await this.backupForm({ title: "Import backup file", text: "Choose the file and type its password. The board checks the file first and shows what is inside.", files, pw: true, pwMin: st.pwMin, yes: "Check file" });
      if (!v) return;
      busy = this.backupBusy("Checking backup file");
      if (v.file) {
        const data = new Uint8Array(await v.file.arrayBuffer());
        await step("put_begin", { size: data.length });
        for (let off = 0; off < data.length; off += 900) {  // with the command around it a piece stays under the device's limit
          const piece = data.subarray(off, off + 900);
          await step("put", { off, data: btoa(String.fromCharCode(...piece)) });
          busy.say(`Uploading… ${Math.round(((off + piece.length) * 100) / data.length)}%`);
        }
      }
      await step("check", { pw: v.pw, src: v.src, name: v.name });
      v.pw = "";
      const d = await this.backupWatch(step, busy);
      if (!d?.good) { await step("cancel").catch(() => {}); return this.note(d?.err || "No answer from the board", true); }
      busy.close();
      const count = { contacts: `${d.contacts} contacts`, channels: `${d.channels} channels` };
      const pick = await this.backupForm({ title: "Import from this file?", text: `From ${d.origin}. The ticked parts replace what is on this board, then the board restarts.`, partsTitle: "In the file", parts: (d.found || []).map((c) => ({ ...c, sub: count[c.k] })),
        warn: [d.warn, d.sameBoard ? "" : "Made on another kind of board: its pin and touch settings are left out."].filter(Boolean).join(" "), yes: "Import!" });
      if (!pick) return void (await step("cancel"));
      await step("apply", { cats: pick.cats });
      applying = true; busy = this.backupBusy("Importing backup file");
      const r = await this.backupWatch(step, busy);
      if (r?.good) this.note("Import done, the board restarts");
      else this.note(r?.err ? "Import failed: " + r.err : "No answer from the board: check it", true);
    } catch (e) { this.note(applying ? "Import failed: " + (e.message || e) : e, true); } finally { busy?.close(); }
  }

  // --- sensors: values from the device, curves from what Home Assistant recorded ---
  sensorRows() {
    this.sens = div("cards"); this.spans = [3, 24, 168].map((h) => btn(h < 100 ? h + " h" : "7 d", () => { this.hours = h; this.fillCurves(true); }));
    return [div("leg", ...this.spans, "recorded by Home Assistant"), this.sens, ...this.board.sensors.info.map(([k, v]) => this.line(k, el("span", { className: "kv", textContent: v }))), ...(this.board.admin ? this.board.sensors.calibrate.map((r) => this.row(r)) : [])];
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
