/* Noésis · interface de pilotage · INDUSTRIAL AI ROBOTICS */
{
const N = window.Noesis;
const KEY = 'noesis-etat-v4';
let S = null;
try { const raw = localStorage.getItem(KEY); if (raw && N.load(JSON.parse(raw))) S = N.state(); } catch (e) { S = null; }
if (!S) S = N.init(20261201);
if (!S.chat) S.chat = [];

const UI = { view: null, drawer: null, open: new Set(), logN: 120, logF: { a: '', k: '', q: '' }, ordF: 'cours', rep: null, shown: 0, A: [], K: null, lastChart: 0, aiBusy: false, chatBusy: false, notif: 'toutes', dict: false, dbase: '', soon: 0, mok: null, mprev: null, dprev: null };
try { UI.notif = localStorage.getItem('noesis-notif') || 'toutes'; } catch (e) { /* stockage indisponible */ }
UI.shown = lastId();
UI.quiet = Date.now() + 4000;

/* ---------- Outils ---------- */
function lastId() { return S.log.length ? S.log[S.log.length - 1].id : 0; }
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const F = t => N.fmt(t).replace(' ', '\u00a0');
const T = t => (N.dayOf(t) === N.dayOf(S.t) ? N.hh(t) : F(t));
const E = v => N.eur(v);
const E2 = v => v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const P = v => (v == null || isNaN(v) ? '—' : N.pct(v));
const NF = v => N.nf(v);
const D1 = v => (Math.round(v * 10) / 10).toLocaleString('fr-FR');
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const ago = t => { const d = Math.max(0, Math.round(S.t - t)); return d < 1 ? 'à l’instant' : d < 60 ? 'il y a ' + d + ' min' : 'il y a ' + Math.floor(d / 60) + ' h ' + String(d % 60).padStart(2, '0'); };
const AG = {}; N.AGENTS.forEach(a => { AG[a.id] = a; });
const agN = id => (id === 'humain' ? 'Superviseur' : AG[id] ? AG[id].name : id);
const chip = (t, c) => '<span class="chip' + (c ? ' ' + c : '') + '">' + esc(t) + '</span>';
const da = o => Object.keys(o).map(k => 'data-' + k + '="' + esc(o[k]) + '"').join(' ');
const btn = (label, a, attrs, cls) => '<button type="button" class="btn' + (cls ? ' ' + cls : '') + '" data-a="' + a + '" ' + (attrs || '') + '>' + esc(label) + '</button>';
const bar = (v, c) => '<span class="bar' + (c ? ' ' + c : '') + '"><i style="width:' + Math.max(0, Math.min(100, v * 100)).toFixed(1) + '%"></i></span>';
const pl = (n, one, many) => NF(n) + ' ' + (n > 1 ? (many || one + 's') : one);
const opts = (list, sel) => list.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(sel) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
const fv = (f, n) => f.elements.namedItem(n);
const fact = (l, v, x) => '<div><dt>' + esc(l) + '</dt><dd>' + esc(v) + (x ? ' ' + x : '') + '</dd></div>';
const kp = (l, v, c) => '<div class="kpi' + (c ? ' ' + c : '') + '"><span class="l">' + esc(l) + '</span><b>' + esc(v) + '</b></div>';
const hcls = h => (h < 15 ? 'c' : h < 30 ? 'w' : '');
const DONE = ['expédiée', 'livrée', 'facturée', 'payée', 'annulée'];
const late = o => !!(o.promised && o.promised < S.t && DONE.indexOf(o.status) < 0);
const openTasks = () => S.tasks.filter(t => t.status === 'ouverte');
const modeName = () => (S.mode === 'auto' ? 'autonome' : S.mode === 'supervise' ? 'supervisé' : 'manuel');
const capLvl = () => (S.mode === 'manuel' ? 1 : S.mode === 'supervise' ? 3 : 4);
const ofById = id => S.ofs.find(f => f.id === id) || null;
const ordById = id => S.orders.find(o => o.id === id) || null;
const custOf = of => { const o = ordById(of.order); return o ? o.customer : ''; };
const setA = (el, k, v) => { if (el && el.getAttribute(k) !== String(v)) el.setAttribute(k, v); };
const setT = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
const modeBtns = () => '<button type="button" data-a="mode" data-v="auto">Autonome</button><button type="button" data-a="mode" data-v="supervise">Supervisé</button><button type="button" data-a="mode" data-v="manuel">Manuel</button>';
const speedSel = () => '<select data-c="speed" aria-label="Vitesse de simulation">' + opts([[1, '1 min/s'], [5, '5 min/s'], [15, '15 min/s'], [60, '1 h/s']], S.speed) + '</select>';

function table(cols, rows, empty, cls) {
  if (!rows.length) return '<p class="empty">' + esc(empty) + '</p>';
  return '<div class="tw"><table class="t ' + (cls == null ? 'stack' : cls) + '"><thead><tr>' + cols.map(c => '<th' + (c.n ? ' class="num"' : '') + '>' + esc(c.h) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '>' + r.c.map((v, i) => '<td' + (cols[i] && cols[i].n ? ' class="num"' : '') + '>' + v + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
}
function setHTML(el, h) {
  if (el._h === h) return;
  const ae = document.activeElement;
  let key = null;
  if (ae && ae !== document.body && el.contains(ae) && ae.dataset && ae.dataset.a) key = ae.dataset;
  el._h = h; el.innerHTML = h;
  if (key) {
    const sel = '[data-a="' + key.a + '"]' + (key.id ? '[data-id="' + CSS.escape(key.id) + '"]' : '') + (key.v ? '[data-v="' + CSS.escape(key.v) + '"]' : '');
    const nb = el.querySelector(sel); if (nb) nb.focus({ preventScroll: true });
  }
}

/* ---------- États lisibles ---------- */
function shortCause(c) {
  const m = { 'Lot retenu par la Qualité': 'lot retenu', 'Manque matière': 'manque matière', 'Changement de série': 'changement de série', 'Arrêt général': 'arrêt général', 'OF suspendu': 'OF suspendu', 'Machine arrêtée': 'machine arrêtée', 'Maintenance': 'maintenance', 'Changement d’outil': 'changement d’outil', 'Étalonnage': 'étalonnage' };
  return m[c] || (c ? (/^Panne/.test(c) ? 'panne' : c.toLowerCase()) : 'arrêt');
}
function lineWord(l) {
  const ln = S.lines[l];
  if (ln.state === 'marche') return 'en marche';
  if (ln.state === 'changement de série') return 'en changement de série';
  if (ln.state === 'arrêt') return 'à l’arrêt (' + shortCause(ln.cause) + ')';
  if (ln.state === 'consignée') return 'consignée';
  return 'en attente d’un OF';
}
function lineChip(l) {
  const ln = S.lines[l];
  if (ln.state === 'marche') return chip('en marche', 'r');
  if (ln.state === 'changement de série') return chip('changement de série', 'w');
  if (ln.state === 'arrêt') return chip(shortCause(ln.cause), /Panne|Arrêt général/.test(ln.cause) ? 'c' : 'w');
  if (ln.state === 'consignée') return chip('consignée', 'a');
  return chip('en attente');
}
function mChip(m) {
  if (m.pause && m.status !== 'panne') return chip((m.pauseWhy || 'pause').toLowerCase(), 'w');
  const k = { marche: ['en marche', 'r'], attente: ['en attente', ''], 'arrêt': ['arrêtée', 'k'], panne: ['en panne', 'c'], 'consignée': ['consignée', 'a'], maintenance: ['en intervention', 'a'] }[m.status] || [m.status, ''];
  return chip(k[0], k[1]);
}
function oChip(o) {
  if (late(o)) return chip('en retard', 'c');
  return chip(o.status, { 'bloquée': 'w', 'arbitrage': 'a', 'en production': 'r' }[o.status] || '');
}
function endEst(l, of) { const ln = S.lines[l]; return S.t + (ln.co || 0) + (of.qty - of.done) / (N.PRODUCTS[of.product].rate * (ln.speed || 1) * 0.93); }
function kcls(k) { return { 'escalade': 'escalade', 'refus': 'refus', 'alerte': 'alerte', 'humain': 'humain' }[k] || ''; }
function kname(k) { return { 'décision': 'Décision', 'escalade': 'Soumise à un humain', 'refus': 'Bloquée par le validateur', 'alerte': 'Alerte', 'événement': 'Événement', 'humain': 'Action humaine' }[k] || k; }

/* ---------- Plan de l'usine ---------- */
const LY = { L1: 186, L2: 336 };
const MG = { CMS: [318, 74, 'Placeuse'], FOUR: [404, 98, 'Four'], ROB: [514, 60, 'Robot'], TST: [586, 62, 'Test'] };
function mBox(id, x, y, w, label, aria) {
  return '<g class="m" data-m="' + id + '" data-a="mach" data-id="' + id + '" role="button" tabindex="0" aria-label="' + esc(aria) + '">' +
    '<rect class="hg" x="' + x + '" y="' + (y - 31) + '" width="' + w + '" height="5" rx="2"/><rect class="hf" data-w="' + w + '" x="' + x + '" y="' + (y - 31) + '" width="' + w + '" height="5" rx="2"/>' +
    '<rect class="b" x="' + x + '" y="' + (y - 22) + '" width="' + w + '" height="44" rx="4"/>' +
    '<text class="mn" x="' + (x + w / 2) + '" y="' + (y + 5) + '">' + esc(label) + '</text><text class="ms" x="' + (x + w / 2) + '" y="' + (y + 14) + '"></text></g>';
}
function zone(id, x, y, w, h, label, to, extra) {
  return '<g data-a="go" data-to="' + to + '" role="button" tabindex="0" aria-label="' + esc(label) + '"><rect class="zone" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5"/>' + (extra || '') +
    '<text class="zl" x="' + (x + 12) + '" y="' + (y + 22) + '">' + esc(label) + '</text><text id="' + id + '" x="' + (x + 12) + '" y="' + (y + 41) + '"></text></g>';
}
function synSVG() {
  let h = '<svg class="pl" viewBox="0 0 1000 520" role="img" aria-label="Plan de l’usine en temps réel"><defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="hatch-l" x1="0" y1="0" x2="0" y2="7"/></pattern></defs>';
  h += '<rect class="wall" x="10" y="10" width="980" height="500" rx="6"/>';
  let racks = ''; [212, 230, 282, 300, 318, 336].forEach(y => { racks += '<rect class="rack" x="36" y="' + y + '" width="108" height="9" rx="2"/>'; });
  let pads = ''; [52, 100, 148].forEach(x => { pads += '<rect class="pad" x="' + x + '" y="470" width="36" height="20" rx="3"/>'; });
  h += zone('z-recep', 24, 24, 200, 122, 'Réception', 'stocks', '<rect class="pad" x="12" y="56" width="8" height="34"/><rect class="pad" x="12" y="98" width="8" height="34"/>');
  h += zone('z-stock', 24, 158, 200, 212, 'Magasin', 'stocks', racks);
  h += zone('z-chg', 24, 382, 200, 116, 'Recharge des robots', 'logistique', pads);
  h += zone('z-qc', 724, 122, 252, 128, 'Contrôle final', 'qualite');
  h += zone('z-exp', 724, 270, 252, 170, 'Expédition', 'logistique', '<rect class="pad" x="978" y="292" width="8" height="36"/><rect class="pad" x="978" y="340" width="8" height="36"/><rect class="pad" x="978" y="388" width="8" height="36"/>');
  h += '<g data-a="go" data-to="agents" role="button" tabindex="0" aria-label="Salle de supervision, voir les agents"><rect class="sv" x="252" y="24" width="446" height="94" rx="6"/><text class="zl" x="266" y="48">Salle de supervision Noésis</text><text id="sv1" class="svt" x="266" y="72"></text><text id="sv2" x="266" y="96"></text></g>';
  h += '<line class="aisle" x1="104" y1="258" x2="806" y2="258"/>';
  [[120, 92], [120, 444], [290, 186], [290, 336], [664, 186], [664, 336], [792, 186], [792, 336]].forEach(p => { h += '<line class="way" x1="' + p[0] + '" y1="258" x2="' + p[0] + '" y2="' + p[1] + '"/>'; });
  ['L1', 'L2'].forEach(l => {
    const y = LY[l];
    h += '<g data-a="go" data-to="production" role="button" tabindex="0" aria-label="Ligne ' + l.slice(1) + ', voir la production"><rect class="band" x="276" y="' + (y - 40) + '" width="402" height="80" rx="6"/>' +
      '<text class="ln" x="284" y="' + (y - 48) + '">Ligne ' + l.slice(1) + '</text><text class="lst" id="ls-' + l + '" x="344" y="' + (y - 48) + '"></text><text id="lo-' + l + '" x="678" y="' + (y - 48) + '" text-anchor="end"></text>' +
      '<line class="conv" x1="290" y1="' + y + '" x2="664" y2="' + y + '"/><rect class="pgb" x="290" y="' + (y + 30) + '" width="374" height="4" rx="2"/><rect class="pgf" id="pg-' + l + '" x="290" y="' + (y + 30) + '" width="0" height="4" rx="2"/></g>';
    Object.keys(MG).forEach(k => { const g = MG[k]; const id = l + '-' + k; h += mBox(id, g[0], y, g[1], g[2], N.MD[id].name + ', ligne ' + l.slice(1)); });
  });
  h += mBox('PAL', 880, 352, 84, 'Palettiseur', 'Robot de palettisation');
  h += mBox('COMP', 300, 452, 120, 'Compresseur', 'Compresseur d’air');
  h += '<text id="en" x="436" y="448"></text><text id="en2" x="436" y="468"></text>';
  h += '<g id="hz" class="hz" style="display:none"><circle r="52"/><text y="-60">Présence humaine</text></g>';
  S.amrs.forEach(r => { h += '<polyline class="route" id="rt-' + r.id + '" points=""/>'; });
  S.amrs.forEach(r => {
    h += '<g class="amr" id="am-' + r.id + '" data-a="amr" data-id="' + r.id + '" role="button" tabindex="0" aria-label="Robot mobile ' + r.id.slice(4) + '" style="transform:translate(' + r.x.toFixed(1) + 'px,' + r.y.toFixed(1) + 'px)">' +
      '<rect class="b" x="-15" y="-11" width="30" height="22" rx="5"/><text y="5">' + r.id.slice(4) + '</text><rect class="bg" x="-12" y="14" width="24" height="3.5" rx="1.5"/><rect class="bt" x="-12" y="14" width="24" height="3.5" rx="1.5"/></g>';
  });
  h += '<g id="esf" style="display:none"><rect class="esf" x="6" y="6" width="988" height="508" rx="8"/><rect x="380" y="234" width="240" height="46" rx="6" fill="var(--panel)" stroke="var(--crit)" stroke-width="2"/><text class="est" x="500" y="265">Arrêt général</text></g>';
  return h + '</svg>';
}
function synUpdate() {
  const svg = $('#syn svg'); if (!svg) return;
  N.MDEF.forEach(d => {
    const g = svg.querySelector('g[data-m="' + d.id + '"]'); if (!g) return;
    const m = S.machines[d.id];
    let c = 'm', st = '';
    if (m.status === 'marche') c += ' run';
    else if (m.status === 'panne') { c += ' down'; st = 'Panne'; }
    else if (m.status === 'consignée') { c += ' lock'; st = 'Consignée'; }
    else if (m.status === 'maintenance') { c += ' lock'; st = 'Intervention'; }
    else if (m.status === 'arrêt') { c += ' stop'; st = 'Arrêtée'; }
    if (m.pause && m.status !== 'panne') { c += ' pause'; st = st || (m.pauseWhy === 'Étalonnage' ? 'Étalonnage' : 'Outil'); }
    setA(g, 'class', c);
    const y0 = +g.querySelector('rect.b').getAttribute('y') + 22;
    setT(g.querySelector('.ms'), st);
    setA(g.querySelector('.mn'), 'y', st ? y0 - 3 : y0 + 5);
    const hf = g.querySelector('.hf');
    setA(hf, 'width', (hf.dataset.w * Math.max(0, m.health) / 100).toFixed(1));
    setA(hf, 'class', 'hf' + (hcls(m.health) ? ' ' + hcls(m.health) : ''));
  });
  ['L1', 'L2'].forEach(l => {
    const ln = S.lines[l]; const of = ln.of ? ofById(ln.of) : null;
    let t = 'En attente d’OF', c = '';
    if (ln.state === 'marche') { t = 'En marche'; c = 'r'; }
    else if (ln.state === 'changement de série') { t = 'Changement de série'; c = 'w'; }
    else if (ln.state === 'arrêt') { t = cap1(shortCause(ln.cause)); c = /Panne|Arrêt général/.test(ln.cause) ? 'c' : 'w'; }
    else if (ln.state === 'consignée') { t = 'Consignée'; c = 'w'; }
    const ls = $('#ls-' + l, svg); setT(ls, t); setA(ls, 'class', 'lst' + (c ? ' ' + c : ''));
    setT($('#lo-' + l, svg), of ? of.id + ', ' + of.product + ', ' + NF(of.done) + ' sur ' + NF(of.qty) : '');
    setA($('#pg-' + l, svg), 'width', of ? (374 * of.done / of.qty).toFixed(1) : '0');
  });
  const recv = S.pos.filter(p => p.status === 'à réceptionner').length, transit = S.pos.filter(p => p.status === 'en transit').length;
  setT($('#z-recep', svg), recv ? pl(recv, 'livraison') + ' à contrôler' : transit ? pl(transit, 'livraison') + ' en route' : 'Aucune livraison attendue');
  const below = Object.keys(S.stock).filter(k => S.stock[k].qty < S.stock[k].rop).length;
  setT($('#z-stock', svg), below ? pl(below, 'article') + ' sous le seuil' : 'Stocks au-dessus des seuils');
  const chg = S.amrs.filter(r => r.status === 'charge').length;
  setT($('#z-chg', svg), chg ? pl(chg, 'robot') + ' en charge' : 'Aucun robot en charge');
  const qc = S.ofs.filter(f => f.status === 'contrôle' || f.status === 'retouche').length;
  setT($('#z-qc', svg), qc ? pl(qc, 'lot') + ' en contrôle' : 'Aucun lot en attente');
  const sh = S.ships.filter(x => x.status === 'à préparer' || x.status === 'réservée' || x.status === 'chargement').length;
  setT($('#z-exp', svg), sh ? pl(sh, 'envoi') + ' en préparation' : 'Aucun envoi en préparation');
  const act = Object.keys(S.agents).filter(k => S.agents[k].level > 0).length;
  setT($('#sv1', svg), 'Plan ' + S.plan.id + ', ' + act + ' agents actifs, mode ' + modeName());
  let ld = null; for (let i = S.log.length - 1; i >= 0; i--) { const e = S.log[i]; if (e.agent !== 'humain' && (e.kind === 'décision' || e.kind === 'escalade')) { ld = e; break; } }
  setT($('#sv2', svg), ld ? trunc(N.hh(ld.t) + ', ' + agN(ld.agent) + ' : ' + ld.text, 66) : '');
  setT($('#en', svg), NF(S.energy.kw) + ' kW appelés');
  setT($('#en2', svg), NF(S.energy.price) + ' €/MWh' + (S.energy.shed ? ', effacement' : ''));
  S.amrs.forEach(r => {
    const g = $('#am-' + r.id, svg); if (!g) return;
    const tr = 'translate(' + r.x.toFixed(1) + 'px,' + r.y.toFixed(1) + 'px)';
    if (g.style.transform !== tr) g.style.transform = tr;
    setA(g, 'class', 'amr' + (r.status === 'mission' ? ' mis' : r.status === 'charge' ? ' chg' : r.status === 'défaut' ? ' flt' : ''));
    const bt = g.querySelector('.bt'); setA(bt, 'width', (24 * r.bat / 100).toFixed(1)); setA(bt, 'class', 'bt' + (r.bat < 30 ? ' w' : ''));
    const pts = r.path && r.path.length ? [[r.x, r.y]].concat(r.path.map(p => [p.x, p.y])).map(p => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' ') : '';
    setA($('#rt-' + r.id, svg), 'points', pts);
  });
  const hz = $('#hz', svg);
  if (S.zone) { hz.style.display = ''; setA(hz, 'transform', 'translate(' + S.zone.x + ',' + S.zone.y + ')'); } else hz.style.display = 'none';
  $('#esf', svg).style.display = S.estop ? '' : 'none';
}

/* ---------- Graphiques ---------- */
function ticksOf(top) { const s = top / 4; return [0, s, 2 * s, 3 * s, top].map(v => Math.round(v)); }
function chart(s, c) {
  const W = s.clientWidth, H = s.clientHeight; if (W < 60 || H < 60) return;
  const narrow = W < 520;
  const pL = 52, pR = c.yr ? 54 : 14, pT = 12, pB = 26;
  const iw = W - pL - pR, ih = H - pT - pB;
  const X = x => pL + (x - c.x0) / Math.max(1, c.x1 - c.x0) * iw;
  const Yl = y => pT + ih - (y - c.yl.min) / (c.yl.max - c.yl.min) * ih;
  const Yr = c.yr ? (y => pT + ih - (y - c.yr.min) / (c.yr.max - c.yr.min) * ih) : Yl;
  let h = '';
  (c.bands || []).forEach(b => { h += '<rect class="bd" x="' + X(b[0]).toFixed(1) + '" y="' + pT + '" width="' + Math.max(2, X(b[1]) - X(b[0])).toFixed(1) + '" height="' + ih + '"/>'; });
  c.yl.ticks.forEach(v => { const y = Yl(v).toFixed(1); h += '<line class="g" x1="' + pL + '" x2="' + (W - pR) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pL - 8) + '" y="' + (+y + 4) + '" text-anchor="end">' + esc(c.yl.fmt(v)) + '</text>'; });
  if (c.yr) c.yr.ticks.forEach(v => { const y = Yr(v); h += '<text x="' + (W - pR + 8) + '" y="' + (y + 4).toFixed(1) + '">' + esc(c.yr.fmt(v)) + '</text>'; });
  const step = (c.xstep || 360) * (narrow ? 2 : 1);
  for (let t = Math.ceil(c.x0 / step) * step; t <= c.x1; t += step) { const x = X(t); if (x < pL + 14 || x > W - pR - 14) continue; h += '<text x="' + x.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(c.xfmt(t)) + '</text>'; }
  (c.refs || []).forEach(r => { const y = (r.axis === 'r' ? Yr : Yl)(r.y); if (y < pT || y > pT + ih) return; h += '<line class="' + r.cls + '" x1="' + pL + '" x2="' + (W - pR) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>' + (r.label && !narrow ? '<text x="' + (W - pR - 6) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="end">' + esc(r.label) + '</text>' : ''); });
  c.series.forEach(se => {
    const Y = se.axis === 'r' ? Yr : Yl;
    const pts = se.d.filter(p => p[1] != null); if (!pts.length) return;
    if (se.area) h += '<path class="ar" d="M' + X(pts[0][0]).toFixed(1) + ',' + (pT + ih) + ' ' + pts.map(p => 'L' + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ') + ' L' + X(pts[pts.length - 1][0]).toFixed(1) + ',' + (pT + ih) + 'Z"/>';
    let d = '', pen = false;
    se.d.forEach(p => { if (p[1] == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1) + ' '; pen = true; });
    h += '<path class="' + se.cls + '" d="' + d + '"/>';
    if (se.dots) pts.forEach(p => { h += '<circle class="dt' + (se.dotc && se.dotc(p[1]) ? ' c' : '') + '" cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="' + (narrow ? 2.4 : 3.2) + '"/>'; });
  });
  s.innerHTML = h;
}
const CH = {
  trend: s => {
    const H = S.hist.slice(-25); if (H.length < 2) { s.innerHTML = ''; return; }
    const vals = []; H.forEach(x => { [x.otif, x.trs, x.aut].forEach(v => { if (v != null) vals.push(v * 100); }); });
    const lo = Math.min(50, Math.floor(Math.min.apply(null, vals) / 25) * 25);
    const ticks = []; for (let v = lo; v <= 100; v += 25) ticks.push(v);
    chart(s, { x0: H[0].t, x1: H[H.length - 1].t, xstep: 360, xfmt: N.hh, yl: { min: lo, max: 100, ticks: ticks, fmt: v => v + ' %' },
      series: [{ d: H.map(x => [x.t, x.trs == null ? null : x.trs * 100]), cls: 's1' }, { d: H.map(x => [x.t, x.otif * 100]), cls: 's2' }, { d: H.map(x => [x.t, x.aut * 100]), cls: 's3' }] });
  },
  energy: s => {
    const H = S.ehist; if (H.length < 2) { s.innerHTML = ''; return; }
    const top = Math.ceil(Math.max(S.params.pmax * 1.15, Math.max.apply(null, H.map(x => x.kw)) * 1.1) / 100) * 100;
    const ptop = Math.ceil(Math.max(250, Math.max.apply(null, H.map(x => x.price)) * 1.1) / 100) * 100;
    const bands = []; let st = null;
    H.forEach((x, i) => { if (x.shed && st == null) st = x.t; if ((!x.shed || i === H.length - 1) && st != null) { bands.push([st, x.t]); st = null; } });
    chart(s, { x0: H[0].t, x1: H[H.length - 1].t, xstep: 360, xfmt: N.hh, yl: { min: 0, max: top, ticks: ticksOf(top), fmt: v => v + ' kW' }, yr: { min: 0, max: ptop, ticks: ticksOf(ptop), fmt: v => v + ' €' }, bands: bands,
      refs: [{ y: S.params.pmax, cls: 'rf', label: 'Seuil ' + S.params.pmax + ' kW' }],
      series: [{ d: H.map(x => [x.t, x.kw]), cls: 's1', area: true }, { d: H.map(x => [x.t, x.price]), cls: 's2', axis: 'r' }] });
  },
  spc: s => {
    const l = s.dataset.l; const H = S.lines[l].spc.filter(p => p.p != null); if (H.length < 2) { s.innerHTML = ''; return; }
    const vals = H.map(p => p.p * 100); const pb = vals.reduce((a, b) => a + b, 0) / vals.length / 100;
    const ucl = (pb + 3 * Math.sqrt(Math.max(pb, 0.003) * (1 - pb) / 60)) * 100;
    const top = Math.max(4, Math.ceil(Math.max(ucl * 1.35, Math.max.apply(null, vals) * 1.1)));
    chart(s, { x0: H[0].t, x1: H[H.length - 1].t, xstep: 180, xfmt: N.hh, yl: { min: 0, max: top, ticks: [0, Math.round(top / 2), top], fmt: v => v + ' %' },
      refs: [{ y: ucl, cls: 'rf', label: 'Limite de contrôle ' + D1(ucl) + ' %' }], series: [{ d: H.map(p => [p.t, p.p * 100]), cls: 's1', dots: true, dotc: v => v > ucl }] });
  }
};
const RO = new ResizeObserver(entries => { entries.forEach(en => drawOne(en.target)); });
function drawOne(s) { const f = CH[s.dataset.chart]; if (f) { try { f(s); } catch (err) { console.error(err); } } }
function bindCharts() { RO.disconnect(); $$('svg[data-chart]', $('#main')).forEach(s => RO.observe(s)); }
function drawCharts() { $$('svg[data-chart]', $('#main')).forEach(drawOne); }

/* ---------- Blocs partagés ---------- */
function finding() {
  const crit = UI.A.filter(a => a.sev === 'critique');
  const n = openTasks().length;
  const dec = n ? (n > 1 ? n + ' décisions vous attendent' : 'une décision vous attend') : '';
  if (S.estop) return 'Arrêt général actif : la production et les robots sont à l’arrêt';
  if (crit.length) return crit[0].text + (dec ? ' ; ' + dec : '');
  const run = ['L1', 'L2'].filter(l => S.lines[l].state === 'marche');
  let base;
  if (run.length === 2) base = 'Les deux lignes tournent';
  else if (run.length === 1) { const o = run[0] === 'L1' ? 'L2' : 'L1'; base = 'La ligne ' + run[0].slice(1) + ' tourne, la ligne ' + o.slice(1) + ' est ' + lineWord(o); }
  else base = 'Aucune ligne ne produit : ligne 1 ' + lineWord('L1') + ', ligne 2 ' + lineWord('L2');
  return base + (dec ? ' ; ' + dec : ', Noésis gère le reste seul');
}
function kpiHTML() {
  const k = UI.K; const h = S.hist; const prev = h.length > 1 ? h[h.length - 2] : null;
  const dpt = (v, p) => (v == null || p == null ? 'sur les 8 dernières heures' : (v >= p ? '+' : '−') + D1(Math.abs((v - p) * 100)) + ' pt sur 1 h');
  return kp('Livraisons à l’heure (OTIF)', P(k.otif), k.otif < 0.7 ? 'c' : k.otif < 0.85 ? 'w' : '').replace('</div>', '<span class="d">40 dernières livraisons</span></div>') +
    kp('Efficacité des lignes (TRS)', P(k.trs), k.trs != null && k.trs < 0.5 ? 'w' : '').replace('</div>', '<span class="d">' + esc(dpt(k.trs, prev && prev.trs)) + '</span></div>') +
    kp('Décisions prises seules', P(k.autonomy)).replace('</div>', '<span class="d">' + esc(pl(k.human, 'décision humaine', 'décisions humaines')) + '</span></div>') +
    kp('Pièces produites aujourd’hui', NF(k.unitsDay)).replace('</div>', '<span class="d">' + esc(k.unitsDay ? 'rebut ' + P(S.day.bad / k.unitsDay) : 'depuis minuit') + '</span></div>') +
    kp('Coût par pièce', k.costUnit ? E2(k.costUnit) : '—').replace('</div>', '<span class="d">matière, machines, énergie</span></div>') +
    kp('Puissance appelée', NF(k.kw) + ' kW', k.kw > S.params.pmax ? 'w' : '').replace('</div>', '<span class="d">' + esc(NF(k.price) + ' €/MWh' + (S.energy.shed ? ', effacement' : '')) + '</span></div>');
}
function linesHTML() {
  return ['L1', 'L2'].map(l => {
    const ln = S.lines[l]; const of = ln.of ? ofById(ln.of) : null; const tr = N.lineTRS(l);
    return '<div class="ls"><b>Ligne ' + l.slice(1) + '</b>' + lineChip(l) + '<span>' + (of ? esc(of.id + ', ' + of.product + ' pour ' + custOf(of)) : 'Aucun OF en cours') + '</span><span class="pgw">' +
      (of ? bar(of.done / of.qty) + '<span>' + esc(NF(of.done) + ' / ' + NF(of.qty) + ', fin ' + T(endEst(l, of))) + '</span>' : '') + '<span>TRS ' + esc(P(tr.plan ? tr.trs : null)) + '</span></span></div>';
  }).join('');
}
function alarmsHTML() {
  const A = UI.A;
  if (!A.length) return '<p class="empty">Aucune alarme active.</p>';
  const un = A.filter(a => !a.acked).length;
  return (un ? '<div class="row" style="margin-bottom:4px">' + btn(un > 1 ? 'Acquitter les ' + un + ' alarmes' : 'Acquitter l’alarme', 'ack') + '</div>' : '') +
    A.slice(0, 8).map(a => '<div class="al' + (a.acked ? '' : ' un') + '">' + chip(a.sev, a.sev === 'critique' ? 'c' : a.sev === 'alerte' ? 'w' : '') + '<p>' + esc(a.text) + '<small>' + esc((a.acked ? 'Acquittée, active ' : 'Active ') + 'depuis ' + T(a.since)) + '</small></p></div>').join('') +
    (A.length > 8 ? '<p class="note">Et ' + pl(A.length - 8, 'autre alarme', 'autres alarmes') + '.</p>' : '');
}
function sortTasks(L) { return L.slice().sort((a, b) => (b.safety - a.safety) || ((b.sev === 'haute') - (a.sev === 'haute')) || (a.t - b.t)); }
function taskBtns(tk) { return btn(tk.safety ? 'Confirmer sur place' : 'Valider', 'task', da({ id: tk.id, v: 'ok' }), 'pri') + btn(tk.safety ? 'Reporter de 2 h' : 'Refuser', 'task', da({ id: tk.id, v: 'no' })); }
function tasksMini(n) {
  const L = sortTasks(openTasks());
  if (!L.length) return '<p class="empty">Rien à valider : les agents décident seuls dans leurs limites.</p>';
  return L.slice(0, n).map(tk => '<div class="mini"><div class="row">' + chip(tk.kind, 'a') + (tk.safety ? chip('Sécurité', 'w') : '') + '<span class="note">' + esc(agN(tk.agent) + ', ' + ago(tk.t)) + '</span></div><h3>' + esc(tk.title) + '</h3><div class="row">' + taskBtns(tk) + '</div></div>').join('') +
    (L.length > n ? '<p class="note" style="margin-top:8px"><a href="#taches">' + esc('Voir ' + pl(L.length - n, 'autre tâche', 'autres tâches')) + '</a></p>' : '');
}
function feedHTML(n) {
  const L = S.log.slice(-n).reverse();
  if (!L.length) return '<p class="empty">Rien pour l’instant.</p>';
  return '<div class="feed">' + L.map(e => '<div class="fe"><time>' + esc(N.hh(e.t)) + '</time><p><span class="k ' + kcls(e.kind) + '"></span><b>' + esc(agN(e.agent)) + '</b> ' + esc(e.text) + '</p></div>').join('') + '</div>';
}

/* ---------- Vues ---------- */
const V = {};
V.apercu = {
  shell: () => '<div class="vh"><h1 data-live="find"></h1><p class="sub" data-live="fsub"></p></div>' +
    '<div class="kpis" data-live="kpis"></div>' +
    '<div class="row ctlm">' + btn('Pause', 'play', '', 'plt') + speedSel() + '<div class="seg" role="group" aria-label="Mode de pilotage">' + modeBtns() + '</div></div>' +
    '<p class="note syn-h" style="margin-top:12px">Faites glisser le plan pour voir toute l’usine.</p><div class="syn" id="syn">' + synSVG() + '</div>' +
    '<p class="cap">Plan en temps réel. Touchez une machine, un robot ou une zone pour son détail et ses commandes. Usine simulée : toutes les données sont générées par le moteur Noésis.</p>' +
    '<div class="lines" data-live="lines"></div>' +
    '<div class="ov"><div><section class="panel p1"><div class="ph"><h2>Alarmes</h2></div><div data-live="alarms"></div></section>' +
    '<section class="panel p3"><div class="ph"><h2>Dernières décisions</h2><a href="#journal">Journal complet</a></div><div data-live="feed"></div></section></div>' +
    '<div><section class="panel p2"><div class="ph"><h2>Décisions à prendre</h2><a href="#taches">Toutes les tâches</a></div><div data-live="tasks"></div></section>' +
    '<section class="panel p4"><h2>Les dernières 24 heures</h2><div class="fig" style="margin-top:10px"><svg class="ch" data-chart="trend"></svg></div><div class="legend"><span><i></i>Efficacité des lignes (TRS)</span><span><i class="l2"></i>Livraisons à l’heure (OTIF)</span><span><i class="l3"></i>Décisions prises seules</span></div></section></div></div>',
  live: {
    find: () => esc(finding()),
    fsub: () => esc(F(S.t) + ', mode ' + modeName() + ', plan ' + S.plan.id + '. ' + (S.running ? 'La simulation tourne.' : 'La simulation est en pause.')),
    kpis: kpiHTML, lines: linesHTML, alarms: alarmsHTML, tasks: () => tasksMini(3), feed: () => feedHTML(10)
  }
};
V.taches = {
  shell: () => '<div class="vh"><h1>Tâches : les décisions qui vous reviennent</h1><p class="sub">Un agent vous demande votre accord quand un montant dépasse un seuil, quand la sécurité, une personne ou un litige est en jeu, ou quand son niveau d’autonomie l’exige. En mode manuel, toutes ses propositions arrivent ici.</p></div><div data-live="open"></div><h2>Déjà traitées</h2><div data-live="done"></div>',
  live: {
    open: () => {
      const L = sortTasks(openTasks());
      if (!L.length) return '<p class="empty">Aucune tâche en attente. Passez en mode manuel ou déclenchez un imprévu pour en voir arriver.</p>';
      const ns = L.filter(t => !t.safety).length;
      return (ns > 2 ? '<div class="row" style="margin-bottom:10px">' + btn('Valider les ' + ns + ' tâches hors sécurité', 'taskall') + '</div>' : '') + '<div class="tasks">' +
        L.map(tk => '<article class="task' + (tk.safety ? ' sf' : '') + '"><div class="tm">' + chip(tk.kind, 'a') + (tk.safety ? chip('Sécurité', 'w') : '') + (tk.sev === 'haute' ? chip('Prioritaire', 'c') : '') + '<span>' + esc(agN(tk.agent) + ', ' + ago(tk.t) + ', ' + tk.id) + '</span></div><h3>' + esc(tk.title) + '</h3><p>' + esc(tk.why) + '</p><div class="row">' + taskBtns(tk) + '</div></article>').join('') + '</div>';
    },
    done: () => table([{ h: 'Heure' }, { h: 'Agent' }, { h: 'Tâche' }, { h: 'Décision' }, { h: 'Par' }], S.tasks.filter(t => t.status !== 'ouverte').slice(-30).reverse().map(t => ({ c: [esc(T(t.done || t.t)), esc(agN(t.agent)), esc(t.title), chip(t.status, t.status === 'bloquée' ? 'c' : t.status === 'refusée' ? 'w' : ''), esc(t.by || '')] })), 'Aucune tâche traitée pour l’instant.')
  }
};
const POLES = [['Direction', 'Le super-agent'], ['Client', 'Pôle client'], ['Matière', 'Pôle matière'], ['Technique', 'Pôle technique'], ['Pilotage', 'Pôle pilotage']];
V.agents = {
  shell: () => '<div class="vh"><h1>Le super-agent et les 19 agents de secteur</h1><p class="sub">Chaque agent travaille dans son métier avec un niveau d’autonomie que vous réglez ici. Le mode de pilotage plafonne tous les niveaux : N3 en mode supervisé, N1 en mode manuel.</p></div>' +
    '<div class="lvls"><div><b>N0</b> arrêté : l’agent ne fait plus rien.</div><div><b>N1</b> propose : chaque idée devient une tâche.</div><div><b>N2</b> soumet : il agit après votre accord.</div><div><b>N3</b> informe : il agit puis vous prévient.</div><div><b>N4</b> autonome : il agit seul, tout est tracé.</div></div><div data-live="list"></div>',
  live: { list: () => POLES.map(p => '<h2>' + esc(p[1]) + '</h2><div class="ags">' + N.AGENTS.filter(a => a.pole === p[0]).map(agentRow).join('') + '</div>').join('') }
};
function agentRow(a) {
  const g = S.agents[a.id]; const eff = Math.min(g.level, capLvl());
  return '<div class="ag"><div class="an"><b>' + esc(a.name) + '</b><span>' + esc(a.role) + '</span></div><div class="seg" role="group" aria-label="' + esc('Niveau d’autonomie, ' + a.name) + '">' +
    [0, 1, 2, 3, 4].map(v => '<button type="button" data-a="lvl" ' + da({ id: a.id, v: v }) + ' aria-pressed="' + (g.level === v) + '">N' + v + '</button>').join('') + '</div>' +
    '<div class="st"><b>' + NF(g.dec) + '</b> décisions, <b>' + NF(g.esc) + '</b> soumises, <b>' + NF(g.ref) + '</b> bloquées' + (eff !== g.level ? '<br>' + esc('Niveau effectif N' + eff + ' en mode ' + modeName()) : '') + '</div>' +
    '<p class="la">' + esc(g.last ? 'Dernière action ' + ago(g.lastT) + ' : ' + g.last : 'Aucune action pour l’instant.') + '</p></div>';
}
const INJ = [
  ['panne', 'Panne machine', 'Une machine d’une ligne tombe en panne. La maintenance diagnostique et réserve la pièce, la HSE prépare la consignation que vous confirmez, la planification déplace les OF si l’arrêt dure.'],
  ['urgente', 'Commande urgente', 'Un client veut être livré sous une dizaine d’heures. Les ventes calculent la faisabilité ; si d’autres clients seraient retardés, le super-agent vous demande d’arbitrer.'],
  ['fournisseur', 'Retard fournisseur', 'Une livraison annonce 6 h de retard. Le super-agent mesure le risque de rupture et commande ailleurs si nécessaire.'],
  ['lot', 'Dérive qualité', 'Le taux de défauts monte sur une ligne. La qualité retient le lot, les méthodes corrigent le procédé dans la limite de ±10 % fixée par le validateur.'],
  ['absence', 'Absence d’un technicien', 'Un technicien manque à l’appel. L’agent équipes propose un remplaçant habilité ; l’affectation d’une personne reste votre décision.'],
  ['energie', 'Pic du prix de l’électricité', 'Le prix grimpe pendant une heure. L’agent énergie efface les charges décalables sans toucher aux machines de production.'],
  ['reclamation', 'Réclamation client', 'Un client signale un défaut. Le SAV répond, ouvre une analyse avec la qualité et propose un geste commercial, soumis à validation au-delà du seuil.'],
  ['cyber', 'Alerte de cybersécurité', 'Connexion inhabituelle vers un automate. L’agent IT/OT propose d’isoler le segment réseau ; la ligne finit son OF en local. La décision est humaine.'],
  ['incident', 'Presque-accident', 'Un opérateur déclare un presque-accident. La HSE pré-remplit l’arbre des causes et une action ; l’analyse est validée par un humain.'],
  ['validateur', 'Ordre hors limites', 'Un agent envoie un ordre dangereux : paramètre hors plage, intervention sans consignation ou relance d’une ligne consignée. Le validateur le bloque avant le terrain.']
];
const SCEN = [[0, 'urgente'], [20, 'panne'], [45, 'fournisseur'], [75, 'lot'], [105, 'validateur']];
V.imprevus = {
  shell: () => '<div class="vh"><h1>Imprévus : mettez Noésis à l’épreuve</h1><p class="sub">Déclenchez un événement et regardez les agents réagir sur la vue d’ensemble, dans les tâches et dans le journal. Chaque réaction est expliquée.</p></div>' +
    '<section class="panel" style="margin-bottom:14px"><h2>Scénario de démonstration</h2><p class="sub" style="margin:6px 0 10px">Cinq imprévus enchaînés sur deux heures simulées : commande urgente, panne, retard fournisseur, dérive qualité, ordre hors limites.</p><div data-live="scn"></div></section>' +
    '<div class="inj">' + INJ.map(i => '<article><h3>' + esc(i[1]) + '</h3><p>' + esc(i[2]) + '</p><div class="row">' + btn('Déclencher', 'inject', da({ v: i[0] })) + '</div></article>').join('') + '</div><h2>Derniers imprévus</h2><div data-live="hist"></div>',
  live: {
    scn: () => (S.scen && S.scen.i < SCEN.length ? '<p>' + esc('Scénario en cours : ' + S.scen.i + ' étape(s) sur ' + SCEN.length + ' jouée(s), prochaine à ' + N.hh(S.scen.start + SCEN[S.scen.i][0]) + '.') + '</p><div class="row" style="margin-top:8px">' + btn('Arrêter le scénario', 'scen', da({ v: 'stop' })) + '</div>' : '<div class="row">' + btn('Lancer le scénario', 'scen', da({ v: 'go' }), 'pri') + '</div>'),
    hist: () => table([{ h: 'Heure' }, { h: 'Imprévu' }], (S.injHist || []).map(x => ({ c: [esc(T(x.t)), esc(x.txt)] })), 'Aucun imprévu déclenché pour l’instant.')
  }
};
V.commandes = {
  shell: () => '<div class="vh"><h1>Commandes clients</h1><p class="sub">Les ventes confirment chaque commande avec une date tenable, la planification crée l’OF, l’expédition et la facturation suivent seules. Vous pouvez saisir une commande, la rendre urgente ou l’annuler.</p></div>' +
    '<section class="panel"><h2>Saisir une commande</h2><form class="inline" data-f="order" style="margin-top:10px">' +
    '<label>Client<select name="c">' + opts(N.CUSTOMERS.map(c => [c, c])) + '</select></label>' +
    '<label>Produit<select name="p">' + opts(Object.keys(N.PRODUCTS).map(k => [k, k + ', ' + N.PRODUCTS[k].price + ' € pièce'])) + '</select></label>' +
    '<label>Quantité<input name="q" type="number" min="10" max="2000" step="10" value="200" required></label>' +
    '<label>Livraison demandée<select name="d">' + opts([[12, 'sous 12 h'], [24, 'sous 24 h'], [36, 'sous 36 h'], [48, 'sous 48 h'], [72, 'sous 72 h']], 36) + '</select></label>' +
    '<label class="chk"><input name="u" type="checkbox"> Urgente</label><button class="btn pri" type="submit">Enregistrer la commande</button></form></section>' +
    '<div class="ph" style="margin-top:26px"><h2>Commandes</h2><div class="seg" role="group" aria-label="Filtre des commandes" data-live="of"></div></div><div data-live="list"></div>',
  live: {
    of: () => [['cours', 'En cours'], ['retard', 'En retard'], ['toutes', 'Toutes']].map(f => '<button type="button" data-a="ordf" data-v="' + f[0] + '" aria-pressed="' + (UI.ordF === f[0]) + '">' + f[1] + '</button>').join(''),
    list: () => {
      let L = S.orders.slice().reverse();
      if (UI.ordF === 'cours') L = L.filter(o => DONE.indexOf(o.status) < 0);
      if (UI.ordF === 'retard') L = L.filter(late);
      return table([{ h: 'Commande' }, { h: 'Client' }, { h: 'Produit' }, { h: 'Quantité', n: 1 }, { h: 'Demandée pour' }, { h: 'Date promise' }, { h: 'Statut' }, { h: 'Valeur', n: 1 }, { h: 'Actions' }], L.map(o => {
        let a = '';
        if (o.prio !== 'urgente' && ['reçue', 'confirmée', 'planifiée', 'arbitrage', 'en production'].indexOf(o.status) >= 0) a += btn('Rendre urgente', 'h', da({ t: 'urgentOrder', xid: o.id, l: 'Commande ' + o.id + ' passée en urgente' }));
        if (['reçue', 'bloquée', 'arbitrage', 'confirmée', 'planifiée'].indexOf(o.status) >= 0) a += btn('Annuler', 'h', da({ t: 'cancelOrder', xid: o.id, xreason: 'annulée par le superviseur', l: 'Commande ' + o.id + ' annulée', cf: 'Annuler la commande ' + o.id + ' ?', cb: 'L’OF associé est annulé s’il n’a pas démarré. Le client ' + o.customer + ' en est informé.', ck: 'Annuler la commande' }), 'bad');
        return { cls: late(o) ? 'hl' : '', c: ['<button type="button" class="lnk" data-a="order" data-id="' + esc(o.id) + '">' + esc(o.id) + '</button>' + (o.prio === 'urgente' ? ' ' + chip('urgente', 'w') : ''), esc(o.customer), esc(o.product), NF(o.qty), esc(F(o.due)), esc(o.promised ? F(o.promised) : '—'), oChip(o), esc(E(o.value)), '<div class="row">' + a + '</div>'] };
      }), UI.ordF === 'retard' ? 'Aucune commande en retard.' : 'Aucune commande à afficher.');
    }
  }
};
V.production = {
  shell: () => '<div class="vh"><h1>Production</h1><p class="sub">Deux lignes d’assemblage électronique. L’agent production lance un OF dès que son kit est livré et que les matières sont là. Vous pouvez réordonner, déplacer, suspendre ou lancer un OF et régler la cadence.</p></div><div class="cols" data-live="lines"></div><h2>Commandes sans OF</h2><div data-live="toc"></div><h2>Ordres de fabrication récents</h2><div data-live="ofs"></div>',
  live: {
    lines: () => ['L1', 'L2'].map(linePanel).join(''),
    toc: () => {
      const L = S.orders.filter(o => o.status === 'confirmée' && !o.of);
      return table([{ h: 'Commande' }, { h: 'Client' }, { h: 'Produit' }, { h: 'Quantité', n: 1 }, { h: 'Date promise' }, { h: 'Créer l’OF' }], L.map(o => ({ c: [esc(o.id), esc(o.customer), esc(o.product), NF(o.qty), esc(F(o.promised)), '<form class="row" data-f="cof"><input type="hidden" name="o" value="' + esc(o.id) + '"><select name="l" aria-label="Ligne">' + opts([['L1', 'Ligne 1'], ['L2', 'Ligne 2']], N.loadOf('L1') <= N.loadOf('L2') ? 'L1' : 'L2') + '</select><button class="btn" type="submit">Créer l’OF</button></form>'] })), 'Toutes les commandes confirmées ont leur OF. En mode manuel, les commandes à planifier apparaissent ici.');
    },
    ofs: () => table([{ h: 'OF' }, { h: 'Commande' }, { h: 'Produit' }, { h: 'Ligne' }, { h: 'Quantité', n: 1 }, { h: 'Bonnes', n: 1 }, { h: 'Rebuts', n: 1 }, { h: 'Statut' }, { h: 'Début' }, { h: 'Fin' }, { h: '' }],
      S.ofs.slice(-24).reverse().map(f => ({ c: [esc(f.id), esc(f.order), esc(f.product), esc(f.line.replace('L', 'Ligne ')), NF(f.qty), NF(f.good), NF(f.bad), chip(f.status, f.status === 'en cours' ? 'r' : f.status === 'suspendu' || f.status === 'retouche' ? 'w' : ''), esc(f.start ? T(f.start) : '—'), esc(f.end ? T(f.end) : '—'), f.status === 'suspendu' ? btn('Reprendre', 'h', da({ t: 'resumeOF', xid: f.id, l: f.id + ' repris' })) : ''] })), 'Aucun OF.')
  }
};
function linePanel(l) {
  const ln = S.lines[l]; const of = ln.of ? ofById(ln.of) : null; const tr = N.lineTRS(l); const q = N.queue(l); const other = l === 'L1' ? 'L2' : 'L1';
  let h = '<section class="panel"><div class="ph"><h2>Ligne ' + l.slice(1) + '</h2>' + lineChip(l) + '</div>';
  if (ln.state === 'arrêt' && ln.cause) h += '<p class="note" style="margin-bottom:6px">' + esc('Cause : ' + ln.cause.toLowerCase() + (ln.downAt ? ', depuis ' + T(ln.downAt) : '')) + '</p>';
  if (of) {
    h += '<p><b>' + esc(of.id) + '</b> ' + esc(of.product + ' pour ' + custOf(of) + ' : ' + NF(of.done) + ' sur ' + NF(of.qty) + ', ' + pl(of.bad, 'rebut')) + '</p><p style="margin:6px 0">' + bar(of.done / of.qty) + '</p><div class="row"><span class="note">' + esc('Fin estimée ' + T(endEst(l, of))) + '</span>' +
      (of.status === 'suspendu' ? btn('Reprendre l’OF', 'h', da({ t: 'resumeOF', xid: of.id, l: of.id + ' repris' })) : btn('Suspendre l’OF', 'h', da({ t: 'holdOF', xid: of.id, l: of.id + ' suspendu' }))) + '</div>';
  } else h += '<p class="empty">Aucun OF en cours.</p>';
  h += '<dl class="facts" style="margin-top:12px">' + fact('TRS sur 8 h', P(tr.plan ? tr.trs : null)) + fact('Disponibilité, performance, qualité', P(tr.A) + ', ' + P(tr.P) + ', ' + P(tr.Q)) + '</dl>';
  h += '<label class="fl" style="margin-top:12px">' + esc('Cadence : ' + Math.round(ln.speed * 100) + ' % du nominal') + '<input type="range" min="80" max="110" step="1" value="' + Math.round(ln.speed * 100) + '" data-c="cad" data-id="' + l + '"></label>';
  h += '<h3 style="margin-top:14px">File d’attente</h3>' + table([{ h: 'OF' }, { h: 'Quantité', n: 1 }, { h: 'Échéance' }, { h: 'Actions' }], q.map((f, i) => {
    let a = '';
    if (f.prio < 2) a += btn('Prioriser', 'h', da({ t: 'prioOF', xid: f.id, xprio: f.prio + 1, l: f.id + ' priorisé' }));
    a += btn('Vers ligne ' + other.slice(1), 'h', da({ t: 'moveOF', xid: f.id, xline: other, l: f.id + ' déplacé sur la ' + N.lineName(other) }));
    if (!ln.of && i === 0) a += btn('Lancer', 'h', da({ t: 'startOF', xid: f.id, l: 'Lancement manuel de ' + f.id }), 'pri');
    return { c: ['<b class="id">' + esc(f.id) + '</b>' + (f.prio ? ' ' + chip(f.prio === 2 ? 'urgent' : 'prioritaire', 'w') : '') + (f.waitMat ? ' ' + chip('matière', 'w') : '') + '<br><span class="note">' + esc(f.product + ', ' + custOf(f) + ', kit ' + (f.kit ? 'livré' : 'à préparer')) + '</span>', NF(f.qty), esc(f.due ? F(f.due) : '—'), '<div class="row">' + a + '</div>'] };
  }), 'File vide.');
  return h + '</section>';
}
function supOpts(it) { return opts(N.ITEMS[it].sup.map(s => [s, s + ', note ' + N.supScore(s) + ', délai ' + Math.round(N.SUP[s].lead / 60) + ' h'])); }
V.stocks = {
  shell: () => {
    const first = Object.keys(N.ITEMS)[0];
    return '<div class="vh"><h1>Stocks et achats</h1><p class="sub">Les achats commandent dès que le stock projeté passe sous le point de commande, chez le fournisseur le mieux noté, et vous soumettent tout achat au-dessus de ' + esc(E(S.params.seuilAchat)) + '. La réception contrôle chaque lot et le range.</p></div>' +
      '<section class="panel"><h2>Commander à la main</h2><form class="inline" data-f="po" style="margin-top:10px"><label>Article<select name="i" data-c="poitem">' + opts(Object.keys(N.ITEMS).map(k => [k, k + ', ' + N.ITEMS[k].name])) + '</select></label>' +
      '<label>Quantité<input name="q" type="number" min="1" step="1" value="500" required></label><label>Fournisseur<select name="s" id="posup">' + supOpts(first) + '</select></label><button class="btn pri" type="submit">Passer la commande</button></form></section>' +
      '<h2>Articles</h2><div data-live="items"></div><h2>Commandes fournisseurs</h2><div data-live="pos"></div><h2>Fournisseurs</h2><div data-live="sups"></div>';
  },
  live: {
    items: () => table([{ h: 'Article' }, { h: 'Type' }, { h: 'Stock', n: 1 }, { h: 'Réservé', n: 1 }, { h: 'En commande', n: 1 }, { h: 'Projeté', n: 1 }, { h: 'Point de commande' }, { h: 'État' }], Object.keys(N.ITEMS).map(k => {
      const it = N.ITEMS[k], st = S.stock[k], pr = N.projected(k);
      const etat = st.qty < it.rop * 0.4 && st.qty < st.rop ? chip('stock bas', 'c') : st.qty < st.rop ? chip('sous le seuil', 'w') : chip('normal');
      return { c: ['<b>' + esc(k) + '</b> ' + esc(it.name), esc(it.kind), esc(N.qtyTxt(st.qty, k)), esc(N.qtyTxt(N.reserved(k), k)), esc(N.qtyTxt(N.inTransit(k), k)), (pr < 0 ? '<b style="color:var(--crit)">' : '<span>') + esc(N.qtyTxt(pr, k)) + (pr < 0 ? '</b>' : '</span>'), '<input type="number" min="0" step="1" value="' + Math.round(st.rop) + '" data-c="rop" data-id="' + esc(k) + '" aria-label="' + esc('Point de commande ' + k) + '" style="width:110px">', etat] };
    }), ''),
    pos: () => table([{ h: 'Commande' }, { h: 'Article' }, { h: 'Quantité', n: 1 }, { h: 'Fournisseur' }, { h: 'Montant', n: 1 }, { h: 'Statut' }, { h: 'Arrivée prévue' }, { h: 'Actions' }], S.pos.slice(-22).reverse().map(p => {
      let a = '';
      if (['émise', 'confirmée', 'en transit'].indexOf(p.status) >= 0 && !p.expedited) a += btn('Accélérer', 'h', da({ t: 'expedite', xid: p.id, l: 'Livraison ' + p.id + ' accélérée (+12 %)', ok: 'Arrivée avancée, surcoût de 12 %.' }));
      if (p.status === 'émise' || p.status === 'confirmée') a += btn('Annuler', 'h', da({ t: 'cancelPO', xid: p.id, l: 'Commande fournisseur ' + p.id + ' annulée' }), 'bad');
      const c = p.status === 'quarantaine' ? 'c' : p.late && p.status === 'en transit' ? 'w' : p.status === 'reçue' ? '' : 'a';
      return { c: [esc(p.id) + (p.urgent ? ' ' + chip('urgent', 'w') : ''), esc(N.ITEMS[p.item].name), esc(N.qtyTxt(p.qty, p.item)), esc(p.sup), esc(E(p.amount)), chip(p.late && p.status === 'en transit' ? 'en retard' : p.status, c), esc(p.status === 'reçue' ? 'reçue ' + T(p.rt || p.eta) : T(p.eta)), '<div class="row">' + a + '</div>'] };
    }), 'Aucune commande fournisseur.'),
    sups: () => table([{ h: 'Fournisseur' }, { h: 'Note', n: 1 }, { h: 'Qualité', n: 1 }, { h: 'Ponctualité', n: 1 }, { h: 'Indice de prix', n: 1 }, { h: 'Délai', n: 1 }, { h: 'Réclamations', n: 1 }], Object.keys(N.SUP).map(s => { const d = N.SUP[s]; return { c: [esc(s), N.supScore(s) + ' / 100', P(d.q), P(d.otd), D1(d.price * 100), Math.round(d.lead / 60) + ' h', NF(S.supStats[s] ? S.supStats[s].claims : 0)] }; }), '')
  }
};
V.qualite = {
  shell: () => '<div class="vh"><h1>Qualité</h1><p class="sub">Chaque pièce est testée en fin de ligne. La qualité suit le taux de défauts par quart d’heure, retient un lot dès que la carte de contrôle sort de ses limites et libère les lots conformes ; une dérogation reste une décision humaine.</p></div>' +
    '<div class="cols">' + ['L1', 'L2'].map(l => '<section class="panel"><h2>' + esc('Ligne ' + l.slice(1) + ' : défauts par quart d’heure') + '</h2><div class="fig s" style="margin-top:8px"><svg class="ch" data-chart="spc" data-l="' + l + '"></svg></div><div data-live="q' + l + '" style="margin-top:8px"></div></section>').join('') + '</div>' +
    '<section class="panel" style="margin-top:14px"><h2>Corriger un procédé</h2><p class="sub" style="margin-top:4px">La correction passe par le validateur, qui refuse toute variation au-delà de ±10 %. Essayez 15 % pour le voir faire.</p><form class="inline" data-f="param" style="margin-top:10px"><label>Ligne<select name="l">' + opts([['L1', 'Ligne 1'], ['L2', 'Ligne 2']]) + '</select></label><label>Profil du four, en %<input name="d" type="number" step="0.5" min="-30" max="30" value="-3" required></label><button class="btn pri" type="submit">Envoyer la correction</button></form></section>' +
    '<h2>Lots au contrôle final</h2><div data-live="lots"></div><h2>Non-conformités</h2><div data-live="ncs"></div><h2>Réclamations clients</h2><div data-live="rmas"></div>',
  live: {
    qL1: () => qLine('L1'), qL2: () => qLine('L2'),
    lots: () => table([{ h: 'Lot' }, { h: 'Produit' }, { h: 'Quantité', n: 1 }, { h: 'Défauts', n: 1 }, { h: 'Statut' }, { h: 'Actions' }], S.ofs.filter(f => f.status === 'contrôle' || f.status === 'retouche').map(f => ({ c: [esc(f.id), esc(f.product + ', ' + custOf(f)), NF(f.done), P(f.bad / Math.max(1, f.done)), chip(f.status, f.status === 'retouche' ? 'w' : 'a'), f.status === 'contrôle' ? '<div class="row">' + btn('Libérer', 'h', da({ t: 'passQC', xid: f.id, l: 'Lot ' + f.id + ' libéré par le superviseur' })) + btn('Retoucher', 'h', da({ t: 'rework', xid: f.id, l: 'Retouche du lot ' + f.id })) + '</div>' : ''] })), 'Aucun lot en attente de contrôle.'),
    ncs: () => table([{ h: 'Non-conformité' }, { h: 'Ouverte' }, { h: 'Origine' }, { h: 'Référence' }, { h: 'Description' }, { h: 'Statut' }], S.ncs.slice(-15).reverse().map(n => ({ c: [esc(n.id), esc(T(n.t)), esc(n.kind), esc(n.ref), esc(n.text), chip(n.status, n.status === 'ouverte' ? 'w' : '')] })), 'Aucune non-conformité.'),
    rmas: () => table([{ h: 'Réclamation' }, { h: 'Commande' }, { h: 'Client' }, { h: 'Motif' }, { h: 'Statut' }, { h: 'Geste', n: 1 }], S.rmas.slice(-12).reverse().map(r => { const o = ordById(r.order); return { c: [esc(r.id), esc(r.order), esc(o ? o.customer : ''), esc(r.type), chip(r.status, r.status === 'nouvelle' ? 'w' : ''), esc(r.geste ? E(r.geste) : '—')] }; }), 'Aucune réclamation.')
  }
};
function qLine(l) {
  const ln = S.lines[l]; const w = ln.win.slice(-60); const rate = w.length ? w.filter(x => x).length / w.length : 0;
  return '<dl class="facts">' + fact('Défauts sur les 60 dernières pièces', P(rate)) + fact('Écart du profil du four', D1(ln.param) + ' %') + fact('Dérive du procédé', ln.drift > 0.7 ? 'forte' : ln.drift > 0.3 ? 'moyenne' : 'faible') + fact('Lot en cours', ln.held ? 'retenu par la qualité' : 'libre') + '</dl>' + (ln.nc ? '<p class="note" style="margin-top:6px">' + esc('Non-conformité ' + ln.nc + ' ouverte, correction en cours par les méthodes.') + '</p>' : '');
}
const MK = { kit: 'Kit vers la ligne', pf: 'Produits finis vers le contrôle', exp: 'Lot vers l’expédition', recep: 'Réception vers le magasin' };
V.logistique = {
  shell: () => '<div class="vh"><h1>Logistique</h1><p class="sub">Les robots mobiles livrent les kits aux lignes, emportent les produits finis et rangent les réceptions. Ils ralentissent de moitié quand une personne est dans leur zone. L’expédition choisit le transporteur selon l’urgence et le volume.</p></div><h2>Robots mobiles</h2><div data-live="amr"></div><h2>Missions</h2><div data-live="mis"></div><h2>Expéditions</h2><div data-live="sh"></div>' +
    '<h2>Transporteurs</h2>' + table([{ h: 'Transporteur' }, { h: 'Coût', n: 1 }, { h: 'Délai', n: 1 }, { h: 'Risque de retard', n: 1 }], Object.keys(N.CARRIERS).map(k => { const c = N.CARRIERS[k]; return { c: [esc(k), D1(c.cost * 100) + ' %', D1(c.speed * 100) + ' %', P(c.risk)] }; }), '') + '<p class="note" style="margin-top:6px">Coût et délai en indice, 100 % pour TransAlp.</p>',
  live: {
    amr: () => table([{ h: 'Robot' }, { h: 'État' }, { h: 'Batterie' }, { h: 'Mission' }, { h: 'Actions' }], S.amrs.map(r => {
      const m = r.mission ? S.missions.find(x => x.id === r.mission) : null;
      let a = '';
      if (r.status === 'libre' && r.bat < 90) a += btn('Envoyer en charge', 'h', da({ t: 'charge', xid: r.id, l: r.id + ' envoyé en charge' }));
      if (r.status === 'défaut') a += btn('Réinitialiser', 'h', da({ t: 'amrReset', xid: r.id, l: r.id + ' réinitialisé à distance' }));
      return { c: ['<button type="button" class="lnk" data-a="amr" data-id="' + r.id + '">' + esc(r.id) + '</button>', chip({ libre: 'libre', mission: 'en mission', charge: 'en charge', 'défaut': 'en défaut' }[r.status] || r.status, r.status === 'défaut' ? 'c' : r.status === 'mission' ? 'k' : ''), bar(r.bat / 100, r.bat < 30 ? 'w' : '') + ' ' + Math.round(r.bat) + ' %', esc(m ? (MK[m.kind] || m.kind) + ', ' + m.ref : '—'), '<div class="row">' + a + '</div>'] };
    }), ''),
    mis: () => table([{ h: 'Mission' }, { h: 'Type' }, { h: 'Référence' }, { h: 'Robot' }, { h: 'Statut' }, { h: 'Créée' }], S.missions.slice(-14).reverse().map(m => ({ c: [esc(m.id), esc(MK[m.kind] || m.kind), esc(m.ref), esc(m.amr || '—'), chip(m.status, m.status === 'en cours' ? 'k' : ''), esc(T(m.t))] })), 'Aucune mission.'),
    sh: () => table([{ h: 'Envoi' }, { h: 'Commande' }, { h: 'Client' }, { h: 'Transporteur' }, { h: 'Statut' }, { h: 'Départ' }, { h: 'Arrivée prévue' }], S.ships.slice(-16).reverse().map(x => { const o = ordById(x.order); return { c: [esc(x.id), esc(x.order), esc(o ? o.customer : ''), esc(x.carrier || 'à choisir'), chip(x.delay && x.status === 'expédiée' ? 'retard annoncé' : x.status, x.delay && x.status === 'expédiée' ? 'w' : ''), esc(x.shipped ? T(x.shipped) : '—'), esc(x.eta ? T(x.eta) : '—')] }; }), 'Aucune expédition.')
  }
};
V.maintenance = {
  shell: () => '<div class="vh"><h1>Maintenance</h1><p class="sub">La maintenance suit la santé de chaque machine, planifie une intervention prédictive quand la durée de vie restante passe sous ' + esc(S.params.rul + ' h') + ' et place le créneau là où il coûte le moins. Aucune intervention ne commence sans consignation confirmée sur place par une personne.</p></div>' +
    '<section class="panel"><h2>Planifier une intervention</h2><form class="inline" data-f="mplan" style="margin-top:10px"><label>Machine<select name="m">' + opts(N.MDEF.map(d => [d.id, d.name + ', ' + N.where(d.id)])) + '</select></label><label>Début<select name="w">' + opts([['30', 'dans 30 min'], ['fin', 'à la fin de l’OF en cours'], ['120', 'dans 2 h'], ['360', 'dans 6 h']]) + '</select></label><label>Durée<select name="d">' + opts([['45', '45 min'], ['60', '1 h'], ['90', '1 h 30'], ['120', '2 h']], '60') + '</select></label><button class="btn pri" type="submit">Planifier</button></form><p class="note" style="margin-top:8px">À l’heure prévue, la HSE vous demande de confirmer la consignation ; la machine ne s’arrête qu’après.</p></section>' +
    '<h2>Machines</h2><div data-live="m"></div><h2>Interventions</h2><div data-live="mt"></div><h2>Pièces de rechange</h2><div data-live="sp"></div>',
  live: {
    m: () => table([{ h: 'Machine' }, { h: 'État' }, { h: 'Santé' }, { h: 'Vie restante', n: 1 }, { h: 'Vibrations', n: 1 }, { h: 'Température', n: 1 }, { h: 'Usure ou étalonnage' }, { h: 'Pannes', n: 1 }, { h: 'Actions' }], N.MDEF.map(d => {
      const m = S.machines[d.id]; const rul = N.rul(m);
      let a = m.status === 'arrêt' ? btn('Redémarrer', 'h', da({ t: 'startMachine', xm: d.id, l: 'Redémarrage : ' + N.mlabel(d.id) })) : (m.status === 'marche' || m.status === 'attente') ? btn('Arrêter', 'h', da({ t: 'stopMachine', xm: d.id, l: 'Arrêt : ' + N.mlabel(d.id) }), 'bad') : '';
      return { c: ['<button type="button" class="lnk" data-a="mach" data-id="' + d.id + '">' + esc(d.name) + '</button> ' + esc(N.where(d.id)), mChip(m), bar(m.health / 100, hcls(m.health)) + ' ' + Math.round(m.health) + ' %', (rul > 999 ? '> 999' : NF(rul)) + ' h', D1(N.vib(m)) + ' mm/s', Math.round(N.temp(m)) + ' °C', esc(/CMS$/.test(d.id) ? 'buses usées à ' + P(m.wear) : m.calib ? 'étalonnage ' + F(m.calib) : '—'), NF(m.fails), a] };
    }), ''),
    mt: () => table([{ h: 'Intervention' }, { h: 'Machine' }, { h: 'Type' }, { h: 'Statut' }, { h: 'Début prévu' }, { h: 'Durée', n: 1 }, { h: 'Technicien' }, { h: 'Actions' }], S.mts.slice(-16).reverse().map(x => {
      let a = '';
      if (x.status === 'planifiée') a = btn('Reporter de 2 h', 'h', da({ t: 'postponeMT', xmt: x.id, l: 'Intervention ' + x.id + ' reportée de 2 h' })) + btn('Annuler', 'h', da({ t: 'cancelMT', xmt: x.id, l: 'Intervention ' + x.id + ' annulée' }), 'bad');
      const tech = x.tech ? S.staff.find(p => p.id === x.tech) : null;
      return { c: [esc(x.id), esc(N.mlabel(x.m)), esc(x.type), chip(x.status, x.status === 'en cours' || x.status === 'consignée' ? 'a' : ''), esc(T(x.start)), x.dur + ' min', esc(tech ? tech.name : '—'), '<div class="row">' + a + '</div>'] };
    }), 'Aucune intervention.'),
    sp: () => table([{ h: 'Pièce' }, { h: 'Stock', n: 1 }, { h: 'Point de commande', n: 1 }, { h: 'Coût', n: 1 }], ['BUSE', 'ROUL', 'COUR', 'RES', 'PINCE'].map(k => ({ c: [esc(N.ITEMS[k].name), NF(S.stock[k].qty), NF(S.stock[k].rop), E(N.ITEMS[k].cost)] })), '')
  }
};
V.energie = {
  shell: () => '<div class="vh"><h1>Énergie et utilités</h1><p class="sub">L’agent énergie surveille la puissance appelée et le prix de l’électricité. Au-delà du seuil ou pendant un pic de prix, il efface les charges décalables : recharge des robots, pression du compresseur, ventilation. Il ne touche jamais aux machines de production.</p></div>' +
    '<div class="kpis" data-live="k"></div><div class="row" style="margin-top:12px" data-live="act"></div><h2>Les dernières 24 heures</h2><div class="fig"><svg class="ch" data-chart="energy"></svg></div>' +
    '<div class="legend"><span><i></i>Puissance appelée</span><span><i class="l2"></i>Prix de l’électricité (échelle de droite)</span><span><i class="l4"></i>Seuil de puissance</span><span><i style="border:0;height:10px;background:var(--accbg)"></i>Effacement</span></div><h2>Où part la puissance en ce moment</h2><div data-live="use"></div>',
  live: {
    k: () => { const k = UI.K; return kp('Puissance appelée', NF(k.kw) + ' kW', k.kw > S.params.pmax ? 'w' : '') + kp('Prix de l’électricité', NF(k.price) + ' €/MWh', k.price > 180 ? 'w' : '') + kp('Énergie du jour', NF(k.kwhDay) + ' kWh') + kp('Coût du jour', E(k.energyDay)) + kp('Énergie par pièce', k.unitsDay ? D1(k.kwhUnit) + ' kWh' : '—') + kp('Effacement', S.energy.shed ? NF(S.energy.shed) + ' kW' : 'aucun'); },
    act: () => (S.energy.shed ? btn('Arrêter l’effacement', 'h', da({ t: 'unshed', l: 'Fin de l’effacement demandée par le superviseur' })) : btn('Lancer un effacement de 25 kW', 'h', da({ t: 'shed', xkw: 25, l: 'Effacement de 25 kW lancé par le superviseur' }))) + '<span class="note">' + esc(S.energy.leak ? (S.energy.leakFound ? 'Fuite d’air comprimé détectée, réparation en cours.' : 'Consommation d’air anormale en cours d’analyse.') : 'Réseau d’air comprimé normal.') + '</span>',
    use: () => {
      const rows = [['Base du bâtiment (éclairage, ventilation, informatique)', 72]];
      N.MDEF.forEach(d => { const m = S.machines[d.id]; const kw = m.status === 'marche' ? d.kw : m.status === 'attente' ? d.kw * 0.25 : 0; if (kw) rows.push([d.name + ', ' + N.where(d.id), kw]); });
      const chg = S.amrs.filter(r => r.status === 'charge').length; if (chg) rows.push(['Recharge des robots', chg * 2.5]);
      if (S.energy.leak) rows.push(['Fuite d’air comprimé', 8]);
      const mx = Math.max.apply(null, rows.map(r => r[1]));
      return '<div style="display:grid;gap:6px">' + rows.sort((a, b) => b[1] - a[1]).map(r => '<div class="cb"><span>' + esc(r[0]) + '</span>' + bar(r[1] / mx) + '<span class="num">' + esc(D1(r[1]) + ' kW') + '</span></div>').join('') + '</div>' + (S.energy.shed ? '<p class="note" style="margin-top:8px">' + esc('Effacement en cours : environ ' + NF(S.energy.shed * 0.85) + ' kW économisés.') + '</p>' : '');
    }
  }
};
const SHIFT = { 'matin': '6 h à 14 h', 'après-midi': '14 h à 22 h', 'nuit': '22 h à 6 h', 'journée': '8 h à 17 h' };
V.equipes = {
  shell: () => '<div class="vh"><h1>Équipes et compétences</h1><p class="sub">L’agent équipes suit les présences, les habilitations et les affectations. Il propose un remplaçant habilité en cas d’absence ; affecter une personne reste toujours une décision humaine.</p></div><div class="kpis" data-live="k"></div><h2>Personnel</h2><div data-live="list"></div>',
  live: {
    k: () => { const pr = S.staff.filter(p => p.present).length, ab = S.staff.filter(p => p.absent).length, bu = S.staff.filter(p => p.busy).length; return kp('Présents', pr + ' sur ' + S.staff.length) + kp('Absences', NF(ab), ab ? 'w' : '') + kp('En intervention', NF(bu)) + kp('Poste en cours', N.hh(S.t) < '06:00' || N.hh(S.t) >= '22:00' ? 'nuit' : N.hh(S.t) < '14:00' ? 'matin' : 'après-midi'); },
    list: () => table([{ h: 'Nom' }, { h: 'Fonction' }, { h: 'Habilitations' }, { h: 'Poste' }, { h: 'Présence' }, { h: 'Affectation' }, { h: 'Actions' }], S.staff.map(p => {
      const pres = p.absent ? chip('absent', 'w') : p.busy ? chip('en intervention', 'a') : p.present ? chip('présent', 'r') : chip('hors poste');
      const mt = p.busy ? S.mts.find(x => x.id === p.busy) : null;
      const a = p.absent ? btn('Déclarer de retour', 'h', da({ t: 'present', xid: p.id, l: p.name + ' de retour' })) : p.present ? btn('Déclarer absent', 'h', da({ t: 'absent', xid: p.id, l: 'Absence de ' + p.name + ' déclarée' })) : '';
      return { c: ['<b>' + esc(p.name) + '</b>', esc(p.role), esc(p.skills.join(', ')), esc(p.shift + ', ' + SHIFT[p.shift]), pres + (p.extra ? ' ' + chip('remplacement', 'a') : ''), esc(mt ? mt.id + ', ' + N.mlabel(mt.m) : '—'), a] };
    }), '')
  }
};
V.securite = {
  shell: () => '<div class="vh"><h1>Sécurité, sûreté et cybersécurité</h1><p class="sub">La sécurité des personnes ne dépend jamais de l’IA : l’arrêt d’urgence câblé reste prioritaire, les consignations sont confirmées sur place et un validateur contrôle chaque ordre avant qu’il n’atteigne le terrain.</p></div><div data-live="es"></div>' +
    '<div class="cols"><section class="panel"><h2>Règles du validateur</h2><ul style="margin:10px 0 0;padding-left:20px;display:grid;gap:6px;font-size:15px"><li>Aucune commande de mouvement pendant un arrêt général.</li><li>Pas de relance d’une ligne consignée ou dont une machine est en panne.</li><li>Pas d’intervention sans consignation confirmée sur place par une personne.</li><li>Toute modification d’un paramètre de procédé limitée à ±10 %.</li><li>Robots mobiles ralentis de moitié quand une personne est dans leur zone.</li><li>Personnes, paiements, litiges et cybersécurité : décision humaine.</li></ul></section>' +
    '<section class="panel"><h2>Ordres bloqués récemment</h2><div data-live="ref" style="margin-top:8px"></div></section></div><h2>Consignations et permis</h2><div data-live="loto"></div><h2>Incidents HSE</h2><div data-live="inc"></div><h2>Cybersécurité</h2><div data-live="cy"></div>',
  live: {
    es: () => S.estop ? '<section class="panel" style="border-color:var(--crit);margin-bottom:14px"><h2 style="color:var(--crit)">Arrêt général actif</h2><p style="margin:6px 0 10px">' + esc('Déclenché à ' + T(S.estopAt) + '. Lignes et robots sont arrêtés ; le validateur bloque toute commande de mouvement.') + '</p>' + btn('Réarmer', 'rearm', '', 'pri') + '</section>' : '<section class="panel" style="margin-bottom:14px"><h2>Arrêt général</h2><p class="sub" style="margin:6px 0 10px">Le bouton rouge, toujours visible en haut, arrête lignes et robots par les automates. Le réarmement demande une confirmation.</p>' + btn('Arrêt général', 'estop', '', 'stop') + '</section>',
    ref: () => { const L = S.log.filter(e => e.kind === 'refus').slice(-6).reverse(); return L.length ? '<div class="feed">' + L.map(e => '<div class="fe"><time>' + esc(N.hh(e.t)) + '</time><p><b>' + esc(agN(e.agent)) + '</b> ' + esc(e.text) + '<br><span class="note">' + esc(e.why) + '</span></p></div>').join('') + '</div>' : '<p class="empty">Aucun ordre bloqué. Déclenchez « Ordre hors limites » dans les imprévus pour voir le validateur agir.</p>'; },
    loto: () => table([{ h: 'Intervention' }, { h: 'Machine' }, { h: 'Statut' }, { h: 'Technicien' }, { h: 'Consignation' }], S.mts.filter(x => x.status !== 'terminée' && x.status !== 'annulée').map(x => { const tech = x.tech ? S.staff.find(p => p.id === x.tech) : null; return { c: [esc(x.id), esc(N.mlabel(x.m)), chip(x.status, 'a'), esc(tech ? tech.name : '—'), x.loto ? chip('confirmée sur place', 'r') : x.status === 'planifiée' && S.t >= x.start ? chip('à confirmer', 'w') : chip('pas encore')] }; }), 'Aucune consignation en cours.'),
    inc: () => table([{ h: 'Incident' }, { h: 'Déclaré' }, { h: 'Description' }, { h: 'Cause probable' }, { h: 'Action' }, { h: 'Statut' }], S.incidents.slice(-10).reverse().map(i => ({ c: [esc(i.id), esc(T(i.t)), esc(i.text), esc(i.cause), esc(i.fix), chip(i.status, i.status === 'analysé' ? '' : 'w')] })), 'Aucun incident déclaré.'),
    cy: () => table([{ h: 'Alerte' }, { h: 'Heure' }, { h: 'Ligne' }, { h: 'Origine' }, { h: 'Statut' }], S.cyber.slice(-10).reverse().map(c => ({ c: [esc(c.id), esc(T(c.t)), esc(N.lineName(c.line)), esc(c.src), chip(c.status, c.status === 'analysée' || c.status === 'nouvelle' ? 'c' : c.status === 'isolée' ? 'a' : '')] })), 'Aucune alerte de cybersécurité.') + (['L1', 'L2'].some(l => S.lines[l].isolated) ? '<p class="note" style="margin-top:6px">' + esc(['L1', 'L2'].filter(l => S.lines[l].isolated).map(l => N.lineName(l) + ' isolée jusqu’à ' + N.hh(S.lines[l].isolated)).join(', ')) + '.</p>' : '')
  }
};
V.finance = {
  shell: () => '<div class="vh"><h1>Finance et coûts</h1><p class="sub">La finance facture chaque commande expédiée, rapproche commandes, réceptions et factures fournisseurs, relance les retards et prépare les paiements. Payer un fournisseur ou lancer un recouvrement reste une décision humaine.</p></div><div class="kpis" data-live="k"></div><h2>Coût de revient du jour</h2><div data-live="cost"></div><h2>Factures clients</h2><div data-live="inv"></div><h2>Factures fournisseurs</h2><div data-live="sup"></div><h2>Lots de paiement</h2><div data-live="bat"></div>',
  live: {
    k: () => { const k = UI.K; const od = S.invoices.filter(i => i.status !== 'payée' && S.t > i.due).length; const bt = S.batches.filter(b => b.status === 'à valider'); return kp('Facturé depuis J1', E(S.k.billed)) + kp('Encaissé depuis J1', E(S.k.cash)) + kp('Coût par pièce du jour', k.costUnit ? E2(k.costUnit) : '—') + kp('Factures en retard', NF(od), od ? 'w' : '') + kp('Paiements à valider', bt.length ? E(bt.reduce((a, b) => a + b.total, 0)) : 'aucun') + kp('Gestes commerciaux', E(S.k.gestes)); },
    cost: () => { const rows = [['Matière', S.day.mat], ['Machines et main-d’œuvre', S.day.mach], ['Énergie', S.day.energy]]; const tot = rows.reduce((a, r) => a + r[1], 0) || 1; return '<div style="display:grid;gap:6px">' + rows.map(r => '<div class="cb"><span>' + esc(r[0]) + '</span>' + bar(r[1] / tot) + '<span class="num">' + esc(E(r[1])) + '</span></div>').join('') + '</div><p class="note" style="margin-top:6px">' + esc('Depuis minuit, ' + pl(S.day.units, 'pièce') + ' produites.') + '</p>'; },
    inv: () => table([{ h: 'Facture' }, { h: 'Commande' }, { h: 'Client' }, { h: 'Montant', n: 1 }, { h: 'Émise' }, { h: 'Échéance' }, { h: 'Statut' }, { h: 'Actions' }], S.invoices.slice(-18).reverse().map(i => {
      const od = i.status === 'émise' && S.t > i.due;
      const a = od && !i.remind ? btn('Relancer', 'h', da({ t: 'remind', xid: i.id, l: 'Relance de ' + i.customer + ' pour ' + i.id })) : od ? btn('Recouvrement', 'h', da({ t: 'collect', xid: i.id, l: 'Facture ' + i.id + ' passée en recouvrement', cf: 'Passer ' + i.id + ' en recouvrement ?', cb: 'Une procédure de recouvrement est engagée auprès de ' + i.customer + '.', ck: 'Lancer le recouvrement' }), 'bad') : '';
      return { c: [esc(i.id), esc(i.order), esc(i.customer), esc(E(i.amount)), esc(T(i.t)), esc(T(i.due)), chip(od ? (i.remind ? 'relancée' : 'en retard') : i.status, od ? 'w' : i.status === 'recouvrement' ? 'c' : ''), a] };
    }), 'Aucune facture.'),
    sup: () => table([{ h: 'Facture' }, { h: 'Commande d’achat' }, { h: 'Fournisseur' }, { h: 'Montant', n: 1 }, { h: 'Statut' }], S.supinv.slice(-14).reverse().map(f => ({ c: [esc(f.id), esc(f.po), esc(f.sup), esc(E(f.amount)), chip(f.status, f.status === 'écart' ? 'w' : '')] })), 'Aucune facture fournisseur.'),
    bat: () => table([{ h: 'Lot' }, { h: 'Factures', n: 1 }, { h: 'Total', n: 1 }, { h: 'Préparé' }, { h: 'Statut' }], S.batches.slice(-8).reverse().map(b => ({ c: [esc(b.id), NF(b.items.length), esc(E(b.total)), esc(T(b.t)), b.status === 'à valider' ? '<a href="#taches">' + chip('à valider dans les tâches', 'a') + '</a>' : chip(b.status)] })), 'Aucun lot de paiement.')
  }
};
function curRep() { return S.reports.find(r => r.id === UI.rep) || S.reports[0] || null; }
V.rapports = {
  shell: () => '<div class="vh"><h1>Rapports</h1><p class="sub">Un rapport de journée est produit à minuit. Vous pouvez demander un point de situation à tout moment, le faire rédiger par l’IA, l’écouter ou l’exporter.</p></div>' +
    '<div class="row" style="margin-bottom:14px">' + btn('Faire un point maintenant', 'repnew', '', 'pri') + btn('Rédiger la synthèse avec l’IA', 'repai', '', 'need-sample') + btn('Écouter', 'repsay', '', 'need-tts') + btn('Copier', 'repcopy') + btn('Télécharger', 'repdl', '', 'need-downloads') + '</div>' +
    '<div class="rep"><div class="rl" data-live="list"></div><div class="rd" data-live="detail"></div></div><h2>Amélioration continue</h2><p class="sub" style="margin-bottom:8px">Toutes les six heures, l’agent amélioration continue analyse les pertes et propose un changement testé dans le jumeau numérique. Vous décidez dans les tâches.</p><div data-live="imp"></div>',
  live: {
    list: () => { const c = curRep(); return S.reports.map(r => '<button type="button" data-a="repsel" data-id="' + esc(r.id) + '" aria-pressed="' + (c && c.id === r.id) + '"><b>' + esc(r.title) + '</b><span>' + esc(r.auto ? 'automatique' : 'à la demande') + '</span></button>').join(''); },
    detail: () => { const r = curRep(); return r ? repDetail(r) : '<p class="empty">Aucun rapport.</p>'; },
    imp: () => table([{ h: 'Proposition' }, { h: 'Gain attendu' }, { h: 'Proposée' }, { h: 'Statut' }], S.improvements.slice().reverse().map(i => ({ c: [esc(i.title), esc(i.gain), esc(T(i.t)), chip(i.status, i.status === 'appliquée' ? 'r' : i.status === 'proposée' ? 'a' : '')] })), 'Pas encore de proposition : la première arrive dans les six premières heures.')
  }
};
function repDetail(r) {
  const k = r.k; const mx = r.down.length ? r.down[0][1] : 1;
  return '<div><h2 style="margin:0">' + esc(r.title) + '</h2><p class="note" style="margin-top:4px">' + esc((r.auto ? 'Rapport automatique' : 'Point demandé') + ', produit ' + F(r.t) + '. Données simulées.') + '</p></div><p class="sum">' + esc(r.summary) + '</p>' +
    (r.ai ? '<div><h3>Synthèse rédigée par l’IA</h3><div class="ai" style="margin-top:8px">' + esc(r.ai) + '</div></div>' : UI.aiBusy ? '<p class="note">Rédaction en cours…</p>' : '') +
    '<div class="kpis">' + kp('Pièces produites', NF(k.units)) + kp('Rebut', P(k.scrap)) + kp('Livraisons', NF(k.deliv)) + kp('OTIF', P(k.otif)) + kp('TRS', P(k.trs)) + kp('Décisions prises seules', P(k.autonomy)) + kp('Décisions autonomes', NF(k.auto)) + kp('Décisions humaines', NF(k.human)) + kp('Ordres bloqués', NF(k.refused)) + kp('Énergie', NF(k.kwh) + ' kWh') + kp('Coût par pièce', k.costUnit ? E2(k.costUnit) : '—') + kp('Facturé', E(k.billed)) + '</div>' +
    '<div><h3>Causes d’arrêt</h3><div style="display:grid;gap:6px;margin-top:8px">' + (r.down.length ? r.down.map(d => '<div class="cb"><span>' + esc(d[0]) + '</span>' + bar(d[1] / mx) + '<span class="num">' + esc(NF(d[1]) + ' min') + '</span></div>').join('') : '<p class="empty">Aucun arrêt.</p>') + '</div></div>' +
    '<div><h3>Faits marquants</h3>' + (r.highlights.length ? '<ul class="tl" style="margin-top:8px">' + r.highlights.map(x => '<li><time>' + esc(N.fmt(x.t)) + '</time><span>' + esc(agN(x.agent) + ' : ' + x.text) + '</span></li>').join('') + '</ul>' : '<p class="empty">Rien de notable.</p>') + '</div>' +
    '<div><h3>Agents les plus actifs</h3>' + table([{ h: 'Agent' }, { h: 'Décisions', n: 1 }, { h: 'Soumises', n: 1 }], r.byAgent.map(a => ({ c: [esc(a.name), NF(a.dec), NF(a.esc)] })), 'Aucune activité.') + '</div>';
}
function repText(r) {
  const k = r.k;
  return [r.title, 'Noésis, INDUSTRIAL AI ROBOTICS. Usine simulée, données fictives.', '', r.summary, '', 'Indicateurs',
    '- Pièces produites : ' + NF(k.units) + ' (rebut ' + P(k.scrap) + ')', '- Livraisons : ' + NF(k.deliv) + ', OTIF ' + P(k.otif), '- TRS : ' + P(k.trs), '- Décisions prises seules : ' + P(k.autonomy) + ' (' + NF(k.auto) + ' autonomes, ' + NF(k.human) + ' humaines, ' + NF(k.refused) + ' ordres bloqués)', '- Énergie : ' + NF(k.kwh) + ' kWh, coût par pièce ' + (k.costUnit ? E2(k.costUnit) : '—'), '- Facturé : ' + E(k.billed) + ', encaissé ' + E(k.cash),
    '', 'Causes d’arrêt'].concat(r.down.map(d => '- ' + d[0] + ' : ' + NF(d[1]) + ' min'), ['', 'Faits marquants'], r.highlights.map(x => '- ' + agN(x.agent) + ' : ' + x.text), r.ai ? ['', 'Synthèse rédigée par l’IA', r.ai] : []).join('\n');
}
function logRows() {
  const f = UI.logF, q = f.q.trim().toLowerCase();
  return S.log.filter(e => (!f.a || e.agent === f.a) && (!f.k || e.kind === f.k) && (!q || (e.text + ' ' + e.why + ' ' + e.ref).toLowerCase().indexOf(q) >= 0));
}
function csv() {
  const c = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  return ['id;heure;agent;type;texte;raison;niveau;validateur;trace;plan;reference'].concat(logRows().map(e => [e.id, F(e.t), agN(e.agent), e.kind, e.text, e.why, e.lvl == null ? '' : 'N' + e.lvl, e.v, e.trace, e.plan, e.ref].map(c).join(';'))).join('\n');
}
V.journal = {
  shell: () => '<div class="vh"><h1>Journal des décisions</h1><p class="sub">Tout ce que font les agents et le superviseur : la décision, sa raison, le niveau d’autonomie, le verdict du validateur, l’identifiant de trace et le plan en vigueur.</p></div>' +
    '<form class="inline" data-f="noop" role="search"><label>Agent<select name="a" data-c="logf">' + opts([['', 'Tous'], ['humain', 'Superviseur']].concat(N.AGENTS.map(a => [a.id, a.name])), UI.logF.a) + '</select></label><label>Type<select name="k" data-c="logf">' + opts([['', 'Tous'], ['décision', 'Décisions'], ['escalade', 'Soumises à un humain'], ['refus', 'Bloquées par le validateur'], ['alerte', 'Alertes'], ['événement', 'Événements'], ['humain', 'Actions humaines']], UI.logF.k) + '</select></label>' +
    '<label>Rechercher<input type="search" name="q" data-c="logf" value="' + esc(UI.logF.q) + '" placeholder="OF-2203, panne…"></label>' + btn('Copier en CSV', 'logcopy') + btn('Télécharger en CSV', 'logdl', '', 'need-downloads') + '</form>' +
    '<p class="note" data-live="cnt" style="margin:12px 0 8px"></p><div data-live="list"></div>',
  live: {
    cnt: () => { const n = logRows().length; return esc(pl(n, 'entrée') + (n > UI.logN ? ', les ' + UI.logN + ' plus récentes affichées' : '') + '. Touchez une ligne pour voir sa raison.'); },
    list: () => {
      const L = logRows(); const shown = L.slice(-UI.logN).reverse();
      if (!shown.length) return '<p class="empty">Aucune entrée ne correspond à ces filtres.</p>';
      return '<div class="lg">' + shown.map(e => '<details data-id="' + e.id + '"' + (UI.open.has(e.id) ? ' open' : '') + '><summary><time>' + esc(F(e.t)) + '</time><b>' + esc(agN(e.agent)) + '</b>' + chip(kname(e.kind), e.kind === 'refus' ? 'c' : e.kind === 'escalade' ? 'a' : e.kind === 'alerte' ? 'w' : e.kind === 'humain' ? 'k' : '') + '<span>' + esc(e.text) + '</span></summary><div class="why"><p>' + esc(e.why || 'Pas de raison enregistrée.') + '</p><p class="note">' + esc([e.lvl != null ? 'Niveau N' + e.lvl : '', e.v ? 'validateur : ' + e.v : '', 'trace ' + e.trace, 'plan ' + e.plan, e.ref ? 'référence ' + e.ref : ''].filter(Boolean).join(', ')) + '</p></div></details>').join('') + '</div>' +
        (L.length > UI.logN ? '<div class="row" style="margin-top:10px">' + btn('Afficher 150 entrées de plus', 'logmore') + '</div>' : '');
    }
  }
};
V.assistant = {
  shell: () => '<div class="vh"><h1>Assistant Noésis</h1><p class="sub">Posez une question ou donnez un ordre en français. L’assistant lit l’état de l’usine et agit avec les mêmes droits que vous, sauf la consignation et le réarmement, qui restent des gestes sur place.</p><p class="sub no-sample">Mode local : l’assistant comprend des commandes simples comme « où en est l’usine », « quelles tâches », « passe en mode manuel », « déclenche une panne », « fais le point ».</p></div>' +
    '<div class="chat" data-live="chat" aria-live="polite"></div><div class="sugs">' + ['Où en est l’usine ?', 'Quelles décisions m’attendent ?', 'Déclenche une panne et explique-moi la réaction', 'Passe en mode supervisé', 'Fais le point de la journée'].map(s => btn(s, 'sug', da({ v: s }))).join('') + '</div>' +
    '<form class="ask" data-f="chat"><label class="vo" for="q">Message à l’assistant</label><textarea id="q" rows="2" placeholder="Par exemple : pourquoi la ligne 2 est-elle arrêtée ?"></textarea><button class="btn need-dictation" type="button" data-a="mic" id="mic">Dicter</button><button class="btn pri" type="submit">Envoyer</button></form>',
  live: {
    chat: () => {
      if (!S.chat.length) return '<div class="msg b">Bonjour. Je suis l’assistant de Noésis. Demandez-moi où en est l’usine, ce qui vous attend, ou donnez-moi un ordre : « passe en mode supervisé », « déclenche une panne », « fais le point ».</div>';
      return S.chat.map((m, i) => '<div class="msg ' + (m.role === 'user' ? 'u' : 'b') + '">' + esc(m.text || (m.pending ? 'Je regarde l’usine…' : '')) + (m.tools && m.tools.length ? '<span class="tool">' + esc('Actions : ' + m.tools.join(', ')) + '</span>' : '') + (m.role !== 'user' && m.text && !m.pending ? '<div class="row need-tts">' + btn('Écouter', 'say', da({ i: i })) + '</div>' : '') + '</div>').join('');
    }
  }
};
V.parametres = {
  shell: () => '<div class="vh"><h1>Paramètres</h1><p class="sub">Réglez la simulation, les seuils au-delà desquels un agent doit vous demander votre accord, et sauvegardez l’état de l’usine.</p></div>' +
    '<div class="cols"><section class="panel"><h2>Simulation</h2><div class="row" style="margin-top:10px">' + speedSel() + btn('Pause', 'play', '', 'plt') + '</div><label class="fl" style="margin-top:12px">Notifications<select data-c="notif">' + opts([['toutes', 'Toutes'], ['importantes', 'Alertes, tâches et refus seulement'], ['aucune', 'Aucune']], UI.notif) + '</select></label>' +
    '<form class="inline" data-f="seed" style="margin-top:12px"><label>Graine de simulation<input name="s" type="number" step="1" value="' + esc(S.seed) + '"></label><button class="btn bad" type="submit">Recommencer à J1</button></form><p class="note" style="margin-top:8px">La même graine rejoue la même journée, utile pour répéter une démonstration. L’état est gardé dans ce navigateur toutes les 15 secondes.</p></section>' +
    '<section class="panel"><h2>Seuils de décision</h2><form class="inline" data-f="params" style="margin-top:10px">' +
    [['seuilAchat', 'Achat à valider au-delà de (€)', 500], ['seuilGeste', 'Geste commercial à valider au-delà de (€)', 50], ['rul', 'Maintenance prédictive sous (h de vie restante)', 1], ['pmax', 'Effacement au-delà de (kW)', 10], ['changeover', 'Changement de série (min)', 1]].map(p => '<label>' + esc(p[1]) + '<input name="' + p[0] + '" type="number" min="0" step="' + p[2] + '" value="' + esc(S.params[p[0]]) + '"></label>').join('') +
    '<button class="btn pri" type="submit">Enregistrer les seuils</button></form></section></div>' +
    '<section class="panel" style="margin-top:14px"><h2>Sauvegarde de l’usine</h2><p class="sub" style="margin:6px 0 10px">Exportez l’état complet (commandes, stocks, journal, rapports) pour le reprendre plus tard ou sur un autre appareil.</p><div class="row">' + btn('Copier l’état', 'expcopy') + btn('Télécharger l’état', 'expdl', '', 'need-downloads') + btn('Charger un état', 'imp') + '</div></section>' +
    '<section class="panel" style="margin-top:14px"><h2>À propos</h2><p class="sub" style="margin-top:6px">Noésis est un système multi-agents de pilotage d’usine conçu par INDUSTRIAL AI ROBOTICS. Cette application pilote une usine simulée d’assemblage électronique : chaque commande, machine, robot, personne et décision est généré par le moteur de simulation. Les agents agissent dans des limites contrôlées par un validateur ; la sécurité des personnes et l’arrêt d’urgence câblé ne dépendent jamais de l’IA.</p><p class="note" style="margin-top:8px">Raccourcis : barre d’espace pour mettre en pause ou reprendre, Échap pour fermer un panneau.</p></section>',
  live: {}
};
const NAV = [['Pilotage', [['apercu', 'Vue d’ensemble'], ['taches', 'Tâches'], ['agents', 'Agents'], ['imprevus', 'Imprévus'], ['assistant', 'Assistant']]],
  ['Opérations', [['commandes', 'Commandes'], ['production', 'Production'], ['stocks', 'Stocks et achats'], ['qualite', 'Qualité'], ['logistique', 'Logistique'], ['maintenance', 'Maintenance'], ['energie', 'Énergie'], ['equipes', 'Équipes']]],
  ['Contrôle', [['securite', 'Sécurité'], ['finance', 'Finance'], ['rapports', 'Rapports'], ['journal', 'Journal'], ['parametres', 'Paramètres']]]];

/* ---------- Tiroir de détail ---------- */
function openDrawer(kind, id) { UI.dprev = document.activeElement; UI.drawer = { kind: kind, id: id }; const d = $('#drawer'); d.hidden = false; $('#dbody')._h = null; drawerRender(); $('#dclose').focus(); }
function closeDrawer() { UI.drawer = null; $('#drawer').hidden = true; if (UI.dprev && UI.dprev.isConnected && UI.dprev.focus) UI.dprev.focus({ preventScroll: true }); }
function drawerRender() {
  const d = UI.drawer; if (!d) return;
  const r = d.kind === 'mach' ? machDrawer(d.id) : d.kind === 'amr' ? amrDrawer(d.id) : orderDrawer(d.id);
  setT($('#dtitle'), r[0]); setHTML($('#dbody'), r[1]);
}
function machDrawer(id) {
  const md = N.MD[id], m = S.machines[id]; if (!md || !m) return ['Machine', '<p class="empty">Machine introuvable.</p>'];
  const rul = N.rul(m), it = N.ITEMS[md.part];
  const mts = S.mts.filter(x => x.m === id).slice(-5).reverse();
  const lab = N.mlabel(id);
  const logs = S.log.filter(e => e.ref === id || e.text.indexOf(lab) >= 0).slice(-6).reverse();
  let a = '';
  if (m.status === 'arrêt') a += btn('Redémarrer la machine', 'h', da({ t: 'startMachine', xm: id, l: 'Redémarrage : ' + lab }), 'pri');
  else if (m.status === 'marche' || m.status === 'attente') a += btn('Arrêter la machine', 'h', da({ t: 'stopMachine', xm: id, l: 'Arrêt : ' + lab }), 'bad');
  if (!S.mts.some(x => x.m === id && x.status !== 'terminée' && x.status !== 'annulée')) a += btn('Planifier une intervention', 'mplan1', da({ id: id }));
  if (/CMS$/.test(id)) a += btn('Changer les buses', 'h', da({ t: 'nozzle', xm: id, l: 'Changement des buses : ' + lab }));
  if (m.calib) a += btn('Étalonner', 'h', da({ t: 'calibrate', xm: id, l: 'Étalonnage : ' + lab }));
  return [md.name + ', ' + N.where(id), '<div class="row">' + mChip(m) + '</div><dl class="facts">' + fact('Santé', Math.round(m.health) + ' %', bar(m.health / 100, hcls(m.health))) + fact('Durée de vie restante', (rul > 999 ? 'plus de 999' : NF(rul)) + ' h') + fact('Vibrations', D1(N.vib(m)) + ' mm/s') + fact('Température', Math.round(N.temp(m)) + ' °C') + fact('Heures de marche', NF(m.run / 60) + ' h') + fact('Pannes', NF(m.fails)) +
    (/CMS$/.test(id) ? fact('Usure des buses', P(m.wear)) : '') + (m.calib ? fact('Prochain étalonnage', F(m.calib)) : '') + fact('Puissance', md.kw + ' kW') + fact('Pièce d’usure', it.name + ', ' + NF(S.stock[md.part].qty) + ' en stock') + '</dl><div class="row">' + a + '</div>' +
    '<h3>Interventions</h3>' + (mts.length ? '<ul class="tl">' + mts.map(x => '<li><time>' + esc(T(x.start)) + '</time><span>' + esc(x.id + ', ' + x.type + ', ' + x.status) + '</span></li>').join('') + '</ul>' : '<p class="empty">Aucune intervention.</p>') +
    '<h3>Journal de la machine</h3>' + (logs.length ? '<ul class="tl">' + logs.map(e => '<li><time>' + esc(T(e.t)) + '</time><span>' + esc(agN(e.agent) + ' : ' + e.text) + '</span></li>').join('') + '</ul>' : '<p class="empty">Rien au journal pour cette machine.</p>')];
}
function amrDrawer(id) {
  const r = S.amrs.find(x => x.id === id); if (!r) return ['Robot', '<p class="empty">Robot introuvable.</p>'];
  const m = r.mission ? S.missions.find(x => x.id === r.mission) : null;
  const logs = S.log.filter(e => e.text.indexOf(id) >= 0).slice(-5).reverse();
  let a = '';
  if (r.status === 'libre' && r.bat < 90) a += btn('Envoyer en charge', 'h', da({ t: 'charge', xid: id, l: id + ' envoyé en charge' }), 'pri');
  if (r.status === 'défaut') a += btn('Réinitialiser à distance', 'h', da({ t: 'amrReset', xid: id, l: id + ' réinitialisé à distance' }), 'pri');
  return ['Robot mobile ' + id.slice(4), '<div class="row">' + chip({ libre: 'libre', mission: 'en mission', charge: 'en charge', 'défaut': 'en défaut' }[r.status] || r.status, r.status === 'défaut' ? 'c' : r.status === 'mission' ? 'k' : '') + (S.zone && Math.abs(r.x - S.zone.x) < 120 && Math.abs(r.y - S.zone.y) < 90 ? chip('ralenti, présence humaine', 'w') : '') + (r.held ? chip('arrêt général', 'c') : '') + '</div>' +
    '<dl class="facts">' + fact('Batterie', Math.round(r.bat) + ' %', bar(r.bat / 100, r.bat < 30 ? 'w' : '')) + fact('Mission', m ? (MK[m.kind] || m.kind) + ', ' + m.ref : 'aucune') + fact('Destination', r.target ? ({ RECEP: 'réception', STOCK: 'magasin', CHARGE: 'recharge', L1: 'ligne 1', L2: 'ligne 2', L1OUT: 'sortie ligne 1', L2OUT: 'sortie ligne 2', QC: 'contrôle final', EXP: 'expédition' }[r.target] || r.target) : '—') + fact('Position', Math.round(r.x) + ', ' + Math.round(r.y)) + '</dl><div class="row">' + a + '</div>' +
    '<h3>Journal du robot</h3>' + (logs.length ? '<ul class="tl">' + logs.map(e => '<li><time>' + esc(T(e.t)) + '</time><span>' + esc(agN(e.agent) + ' : ' + e.text) + '</span></li>').join('') + '</ul>' : '<p class="empty">Rien au journal pour ce robot.</p>')];
}
function orderDrawer(id) {
  const o = ordById(id); if (!o) return ['Commande', '<p class="empty">Commande introuvable ou archivée.</p>'];
  const of = o.of ? ofById(o.of) : null, sh = S.ships.find(x => x.order === id), inv = S.invoices.find(x => x.order === id);
  let a = '';
  if (o.prio !== 'urgente' && ['reçue', 'confirmée', 'planifiée', 'arbitrage', 'en production'].indexOf(o.status) >= 0) a += btn('Rendre urgente', 'h', da({ t: 'urgentOrder', xid: id, l: 'Commande ' + id + ' passée en urgente' }));
  if (['reçue', 'bloquée', 'arbitrage', 'confirmée', 'planifiée'].indexOf(o.status) >= 0) a += btn('Annuler', 'h', da({ t: 'cancelOrder', xid: id, xreason: 'annulée par le superviseur', l: 'Commande ' + id + ' annulée', cf: 'Annuler la commande ' + id + ' ?', cb: 'L’OF associé est annulé s’il n’a pas démarré.', ck: 'Annuler la commande' }), 'bad');
  return [id + ', ' + o.customer, '<div class="row">' + oChip(o) + (o.prio === 'urgente' ? chip('urgente', 'w') : '') + '</div><dl class="facts">' + fact('Produit', o.product + ', ' + N.PRODUCTS[o.product].name) + fact('Quantité', NF(o.qty)) + fact('Valeur', E(o.value)) + fact('Reçue par', o.channel) + fact('Demandée pour', F(o.due)) + fact('Date promise', o.promised ? F(o.promised) : '—') +
    fact('Fabrication', of ? of.id + ', ' + N.lineName(of.line) + ', ' + of.status + (of.done ? ', ' + NF(of.done) + ' sur ' + NF(of.qty) : '') : 'pas encore d’OF') + fact('Expédition', sh ? (sh.carrier || 'transporteur à choisir') + ', ' + sh.status + (sh.eta ? ', arrivée ' + T(sh.eta) : '') : '—') + fact('Facture', inv ? inv.id + ', ' + inv.status : '—') + '</dl><div class="row">' + a + '</div>' +
    '<h3>Historique</h3><ul class="tl">' + o.hist.slice().reverse().map(x => '<li><time>' + esc(F(x.t)) + '</time><span>' + esc(x.txt) + '</span></li>').join('') + '</ul>'];
}

/* ---------- Fenêtre, notifications, presse-papiers ---------- */
function modal(o) {
  const m = $('#modal');
  m.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="mtt"><h2 id="mtt">' + esc(o.title) + '</h2>' + (o.body ? '<p>' + esc(o.body) + '</p>' : '') + (o.text != null ? '<textarea readonly id="mtx" aria-label="Texte à copier">' + esc(o.text) + '</textarea>' : '') + (o.input ? '<textarea id="min" aria-label="' + esc(o.input) + '" placeholder="' + esc(o.input) + '"></textarea>' : '') +
    (o.check ? '<label class="chk"><input type="checkbox" id="mck"> ' + esc(o.check) + '</label>' : '') + '<div class="row end">' + btn(o.ok ? 'Annuler' : 'Fermer', 'mx') + (o.ok ? btn(o.okLabel || 'Confirmer', 'mok', o.check ? 'disabled' : '', o.bad ? 'bad' : 'pri') : '') + '</div></div>';
  UI.mprev = document.activeElement; UI.mok = o.ok || null; m.hidden = false;
  const ck = $('#mck'); if (ck) ck.addEventListener('change', () => { $('[data-a=mok]', m).disabled = !ck.checked; });
  const tx = $('#mtx'); if (tx) { tx.focus(); tx.select(); } else ($('#min') || ck || $('[data-a=mx]', m)).focus();
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; UI.mok = null; if (UI.mprev && UI.mprev.isConnected && UI.mprev.focus) UI.mprev.focus({ preventScroll: true }); }
function toast(label, text, who, cls, to) {
  const box = $('#toasts'); while (box.children.length >= 2) box.firstElementChild.remove();
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = '<div class="th">' + chip(label, cls) + '<span>' + esc(who || '') + '</span><button type="button" class="x" aria-label="Fermer la notification">×</button></div><p>' + esc(text) + '</p>';
  el.addEventListener('click', ev => { if (!ev.target.closest('.x') && to) location.hash = to; el.remove(); });
  box.appendChild(el); setTimeout(() => el.remove(), 7000);
}
function drainNews() {
  const last = lastId(); if (last <= UI.shown) return;
  const fresh = S.log.filter(e => e.id > UI.shown && S.news.indexOf(e.id) >= 0);
  UI.shown = last;
  if (UI.notif === 'aucune' || !fresh.length || Date.now() < UI.quiet) return;
  const imp = fresh.filter(e => e.kind !== 'décision'); const dec = fresh.filter(e => e.kind === 'décision');
  imp.slice(-2).forEach(e => toast(e.kind === 'escalade' ? 'Nouvelle tâche' : kname(e.kind), e.text, agN(e.agent), e.kind === 'refus' ? 'c' : e.kind === 'escalade' ? 'a' : e.kind === 'alerte' ? 'w' : '', e.kind === 'escalade' ? 'taches' : e.kind === 'refus' ? 'securite' : 'journal'));
  if (UI.notif === 'toutes') { if (dec.length === 1) toast('Décision', dec[0].text, agN(dec[0].agent), '', 'journal'); else if (dec.length > 1) toast('Décisions', dec.length + ' décisions prises et tracées au journal.', '', '', 'journal'); }
}
function copyText(txt, ok) {
  const fallback = () => modal({ title: 'Copier le texte', body: 'La copie automatique est bloquée ici : le texte est sélectionné, copiez-le avec votre clavier ou le menu.', text: txt });
  try { navigator.clipboard.writeText(txt).then(() => toast('Copié', ok || 'Le texte est dans le presse-papiers.', '', ''), fallback); } catch (e) { fallback(); }
}
async function dl(name, data) {
  if (!cap.downloads) { copyText(data); return; }
  try { await cap.downloads.save({ filename: name, data: data }); } catch (e) { toast('Fichier non enregistré', e && e.code === 'not_granted' ? 'Le téléchargement a été refusé.' : 'Le téléchargement n’a pas abouti.', '', 'w'); }
}
function say(text) {
  if (!cap.tts) return;
  cap.tts.speak(String(text).slice(0, 2000), { language: 'fr', voice: 'airy' }).catch(e => {
    if (e && e.code === 'not_granted') { cap.tts = null; syncCaps(); }
    else if (e && e.code === 'busy') toast('Lecture impossible', 'Une dictée est en cours.', '', 'w');
    else if (e && e.code === 'rate_limited') toast('Lecture impossible', 'Trop de lectures d’affilée, réessayez dans un instant.', '', 'w');
  });
}

/* ---------- Capacités (Claude, fichiers, voix) ---------- */
const cap = { sample: null, downloads: null, tts: null, dictation: null };
function syncCaps() { const c = document.documentElement.classList; Object.keys(cap).forEach(n => c.toggle('has-' + n, !!cap[n])); }
(async () => {
  const c = window.claude; if (!c || typeof c.use !== 'function') return;
  await Promise.all(Object.keys(cap).map(async n => { try { cap[n] = await c.use(n); } catch (e) { cap[n] = null; } }));
  syncCaps();
})();
function sampleErr(e, q) {
  const code = e && e.code;
  if (code === 'not_granted') { cap.sample = null; syncCaps(); return 'Accès à Claude refusé : je passe en mode local.\n' + localAnswer(q); }
  if (code === 'rate_limited') return 'Trop de demandes en peu de temps. Réessayez dans un instant.';
  return (e && e.text ? e.text + '\n' : '') + 'Je n’ai pas pu terminer la réponse' + (e && e.message ? ' (' + e.message + ')' : '') + '.';
}
async function aiReport() {
  const r = curRep(); if (!cap.sample || !r || UI.aiBusy) return;
  UI.aiBusy = true; r.ai = ''; refresh(true);
  const data = JSON.stringify({ titre: r.title, resume: r.summary, indicateurs: r.k, causes_arret_minutes: r.down, faits: r.highlights.map(x => agN(x.agent) + ' : ' + x.text), agents: r.byAgent.map(a => ({ agent: a.name, decisions: a.dec, soumises: a.esc })), propositions: r.improvements });
  const prompt = 'Tu rédiges la synthèse de direction d’une usine d’assemblage électronique pilotée par Noésis, un système multi-agents conçu par INDUSTRIAL AI ROBOTICS. L’usine est simulée. À partir des données JSON ci-dessous, écris en français 130 à 180 mots, sans titre, sans markdown et sans liste, en trois courts paragraphes : la situation et les chiffres clés ; ce qui s’est passé et ce que les agents ont fait ; deux recommandations concrètes pour le responsable de site. Dans les données, les taux sont des fractions entre 0 et 1 : écris-les en pourcentages. N’invente aucun chiffre.\n\nDonnées : ' + data;
  try { const res = await cap.sample(prompt, { cache: false, onText: o => { r.ai = /^Thinking/.test(o.text) ? '' : o.text; soon(); } }); r.ai = res.text || r.ai; }
  catch (e) { r.ai = ''; toast('Synthèse impossible', sampleErr(e, '').split('\n')[0], '', 'w'); }
  UI.aiBusy = false; refresh(true);
}
function soon() { if (!UI.soon) UI.soon = setTimeout(() => { UI.soon = 0; refresh(true); }, 150); }

/* ---------- Assistant ---------- */
function snapshot() {
  const k = UI.K || N.kpis(); const r2 = v => (v == null ? null : Math.round(v * 1000) / 1000);
  return { heure: F(S.t), mode: modeName(), simulation: S.running ? 'en cours' : 'en pause', vitesse_min_par_s: S.speed, arret_general: S.estop,
    lignes: ['L1', 'L2'].map(l => { const ln = S.lines[l], of = ln.of ? ofById(ln.of) : null; return { ligne: l, etat: lineWord(l), of: of ? { id: of.id, produit: of.product, client: custOf(of), fait: of.done, quantite: of.qty, rebuts: of.bad } : null, file: N.queue(l).map(f => f.id), cadence: ln.speed }; }),
    indicateurs: { otif: r2(k.otif), trs: r2(k.trs), autonomie: r2(k.autonomy), pieces_aujourdhui: k.unitsDay, cout_par_piece_eur: Math.round(k.costUnit * 100) / 100, puissance_kw: Math.round(k.kw), prix_eur_mwh: Math.round(k.price), commandes_en_retard: k.late, decisions_autonomes: k.auto, decisions_humaines: k.human, ordres_bloques: k.refused },
    alarmes: UI.A.slice(0, 6).map(a => a.sev + ' : ' + a.text), taches_en_attente: openTasks().length };
}
const SYS = 'Tu es l’assistant de Noésis, le système multi-agents d’INDUSTRIAL AI ROBOTICS qui pilote une usine simulée d’assemblage électronique (deux lignes, un super-agent et dix-neuf agents de secteur, données fictives). Tu parles au superviseur humain. Réponds en français, en phrases courtes et concrètes, sans markdown. Utilise les outils pour lire l’état réel avant de répondre sur l’usine et pour agir quand on te le demande ; après une action, dis ce que tu as fait et ce qui va se passer. Tu ne peux jamais confirmer une consignation ni réarmer après un arrêt général : ces gestes se font sur place, par bouton dans l’application. Ne valide une tâche que si le superviseur le demande clairement. Dans les outils, les taux sont des fractions entre 0 et 1.';
function tools(m) {
  const note = n => { m.tools.push(n); soon(); };
  const t = (name, description, props, req, fn) => ({ name: name, description: description, inputSchema: { type: 'object', properties: props, required: req }, execute: async i => { try { return fn(i || {}); } finally { refresh(true); } } });
  return [
    t('etat_usine', 'Résumé de l’usine maintenant : heure, mode, lignes, indicateurs, alarmes, tâches en attente.', {}, [], () => snapshot()),
    t('lister_taches', 'Liste les tâches qui attendent une décision humaine, avec leur identifiant.', {}, [], () => sortTasks(openTasks()).map(x => ({ id: x.id, agent: agN(x.agent), type: x.kind, securite: x.safety, titre: x.title, raison: x.why }))),
    t('decider_tache', 'Valide ou refuse une tâche. Les tâches de sécurité (consignation) sont refusées ici : elles se confirment sur place.', { id: { type: 'string' }, decision: { type: 'string', enum: ['valider', 'refuser'] } }, ['id', 'decision'], i => {
      const tk = S.tasks.find(x => x.id === i.id); if (!tk || tk.status !== 'ouverte') return { ok: false, raison: 'tâche introuvable ou déjà traitée' };
      if (tk.safety && i.decision === 'valider') return { ok: false, raison: 'une consignation se confirme sur place, par le bouton de la tâche' };
      note((i.decision === 'valider' ? 'tâche validée ' : 'tâche refusée ') + tk.id); return N.resolve(tk.id, i.decision === 'valider', 'assistant');
    }),
    t('lister_commandes', 'Liste les commandes clients.', { filtre: { type: 'string', enum: ['en_cours', 'en_retard', 'toutes'] } }, [], i => {
      let L = S.orders.slice().reverse(); if (i.filtre !== 'toutes') L = L.filter(o => DONE.indexOf(o.status) < 0); if (i.filtre === 'en_retard') L = L.filter(late);
      return L.slice(0, 15).map(o => ({ id: o.id, client: o.customer, produit: o.product, quantite: o.qty, statut: late(o) ? 'en retard' : o.status, priorite: o.prio, demandee: F(o.due), promise: o.promised ? F(o.promised) : null }));
    }),
    t('creer_commande', 'Enregistre une commande client.', { client: { type: 'string', enum: N.CUSTOMERS }, produit: { type: 'string', enum: Object.keys(N.PRODUCTS) }, quantite: { type: 'integer', minimum: 10, maximum: 2000 }, delai_heures: { type: 'integer', minimum: 6, maximum: 120 }, urgente: { type: 'boolean' } }, ['client', 'produit', 'quantite'], i => {
      const id = N.newOrder({ customer: i.client, product: i.produit, qty: Math.round(i.quantite / 10) * 10 || 10, due: S.t + (i.delai_heures || 36) * 60, urgent: !!i.urgente, credit: false }); note('commande ' + id + ' créée'); return { ok: true, id: id };
    }),
    t('lister_machines', 'État et santé de toutes les machines.', {}, [], () => N.MDEF.map(d => { const x = S.machines[d.id]; return { id: d.id, nom: d.name, lieu: N.where(d.id), etat: x.status, sante_pct: Math.round(x.health), vie_restante_h: Math.round(N.rul(x)), pannes: x.fails }; })),
    t('piloter_machine', 'Arrête, redémarre une machine ou planifie une intervention préventive dans 30 minutes.', { id: { type: 'string', enum: N.MDEF.map(d => d.id) }, action: { type: 'string', enum: ['arreter', 'redemarrer', 'planifier_maintenance'] } }, ['id', 'action'], i => {
      const lab = N.mlabel(i.id); let r;
      if (i.action === 'arreter') r = N.human('stopMachine', { m: i.id }, 'Arrêt via l’assistant : ' + lab);
      else if (i.action === 'redemarrer') r = N.human('startMachine', { m: i.id }, 'Redémarrage via l’assistant : ' + lab);
      else r = N.human('planMT', { m: i.id, type: 'préventive', start: S.t + 30, dur: 60 }, 'Intervention planifiée via l’assistant : ' + lab);
      note(i.action.replace('_', ' ') + ' ' + i.id); return r.ok ? { ok: true } : { ok: false, raison: r.why };
    }),
    t('declencher_imprevu', 'Déclenche un imprévu de démonstration.', { type: { type: 'string', enum: INJ.map(x => x[0]) } }, ['type'], i => { const txt = N.inject(i.type); note('imprévu « ' + i.type + ' »'); return { ok: !!txt, effet: txt }; }),
    t('regler_mode', 'Change le mode de pilotage.', { mode: { type: 'string', enum: ['auto', 'supervise', 'manuel'] } }, ['mode'], i => { N.setMode(i.mode); note('mode ' + modeName()); return { ok: true, mode: modeName() }; }),
    t('regler_agent', 'Règle le niveau d’autonomie d’un agent (0 arrêté à 4 autonome).', { agent: { type: 'string', enum: N.AGENTS.map(a => a.id) }, niveau: { type: 'integer', minimum: 0, maximum: 4 } }, ['agent', 'niveau'], i => { N.setLevel(i.agent, i.niveau); note(agN(i.agent) + ' en N' + i.niveau); return { ok: true }; }),
    t('regler_simulation', 'Met la simulation en pause, la relance ou change sa vitesse (minutes simulées par seconde).', { action: { type: 'string', enum: ['pause', 'lecture'] }, vitesse: { type: 'integer', enum: [1, 5, 15, 60] } }, [], i => { if (i.action) S.running = i.action === 'lecture'; if (i.vitesse) S.speed = i.vitesse; note('simulation ' + (S.running ? 'en cours' : 'en pause') + ', ' + S.speed + ' min/s'); return { ok: true }; }),
    t('lire_journal', 'Dernières entrées du journal des décisions, éventuellement pour un agent.', { agent: { type: 'string' }, n: { type: 'integer', minimum: 1, maximum: 30 } }, [], i => S.log.filter(e => !i.agent || e.agent === i.agent).slice(-(i.n || 12)).map(e => ({ heure: F(e.t), agent: agN(e.agent), type: e.kind, texte: e.text, raison: e.why }))),
    t('faire_le_point', 'Produit un point de situation (rapport) et renvoie son résumé.', {}, [], () => { const r = N.makeReport('assistant'); UI.rep = r.id; note('rapport ' + r.id); return { id: r.id, resume: r.summary, indicateurs: r.k, causes: r.down }; }),
    t('arret_general', 'Déclenche l’arrêt général logiciel (lignes et robots). Le réarmement reste un bouton sur place.', {}, [], () => { N.human('estop', {}, 'Arrêt général demandé via l’assistant'); note('arrêt général'); return { ok: true }; })
  ];
}
function localAnswer(q) {
  const s = q.toLowerCase(); const has = (...w) => w.some(x => s.indexOf(x) >= 0);
  if (has('réarm', 'rearm')) return 'Le réarmement se fait sur place, avec le bouton « Réarmer » en haut de l’écran.';
  if (has('arrêt général', 'arret general', 'arrête tout', 'arrete tout')) { N.human('estop', {}, 'Arrêt général demandé via l’assistant'); return 'Arrêt général déclenché : lignes et robots sont arrêtés. Le réarmement se fait par le bouton « Réarmer ».'; }
  if (has('reprends', 'reprend', 'relance la simulation', 'play')) { S.running = true; return 'La simulation reprend.'; }
  if (has('pause')) { S.running = false; return 'Simulation en pause.'; }
  if (has('manuel')) { N.setMode('manuel'); return 'Mode manuel : les agents ne font plus que des propositions, qui arrivent dans les tâches.'; }
  if (has('supervis')) { N.setMode('supervise'); return 'Mode supervisé : les agents agissent et vous préviennent ; rien ne dépasse le niveau N3.'; }
  if (has('autonome', 'mode auto')) { N.setMode('auto'); return 'Mode autonome : chaque agent agit selon son propre niveau.'; }
  const inj = [['panne', 'panne'], ['urgent', 'urgente'], ['fournisseur', 'fournisseur'], ['dérive', 'lot'], ['qualité', 'lot'], ['absen', 'absence'], ['électric', 'energie'], ['énergie', 'energie'], ['réclamation', 'reclamation'], ['cyber', 'cyber'], ['accident', 'incident'], ['hors limite', 'validateur'], ['validateur', 'validateur']];
  if (has('déclenche', 'declenche', 'simule', 'provoque', 'injecte')) { for (const w of inj) if (s.indexOf(w[0]) >= 0) { const t = N.inject(w[1]); return 'Imprévu déclenché : ' + t + '. Regardez la vue d’ensemble et les tâches : les agents réagissent dans les minutes simulées qui suivent.'; } }
  if (has('point', 'rapport', 'bilan')) { const r = N.makeReport('assistant'); UI.rep = r.id; return r.summary + ' Le rapport complet est dans Rapports.'; }
  if (has('tâche', 'tache', 'décision', 'decision', 'attend')) { const L = sortTasks(openTasks()); return L.length ? L.length + ' tâche(s) vous attendent. ' + L.slice(0, 3).map(x => agN(x.agent) + ' : ' + x.title).join(' ; ') + '.' : 'Aucune tâche en attente : les agents décident seuls dans leurs limites.'; }
  if (has('alarme', 'alerte', 'problème', 'probleme')) return UI.A.length ? UI.A.slice(0, 4).map(a => a.sev + ' : ' + a.text).join(' ; ') + '.' : 'Aucune alarme active.';
  if (has('commande')) { const L = S.orders.filter(o => DONE.indexOf(o.status) < 0); return L.length + ' commande(s) en cours, dont ' + L.filter(late).length + ' en retard. ' + L.slice(-3).map(o => o.id + ' pour ' + o.customer + ' : ' + o.status).join(' ; ') + '.'; }
  if (has('ligne', 'production', 'état', 'etat', 'situation', 'où en', 'ou en', 'résumé', 'comment')) {
    const k = UI.K || N.kpis();
    return F(S.t) + '. ' + ['L1', 'L2'].map(l => { const ln = S.lines[l], of = ln.of ? ofById(ln.of) : null; return 'Ligne ' + l.slice(1) + ' ' + lineWord(l) + (of ? ' sur ' + of.id + ' (' + NF(of.done) + ' sur ' + NF(of.qty) + ')' : '') + '.'; }).join(' ') + ' TRS ' + P(k.trs) + ', OTIF ' + P(k.otif) + ', ' + P(k.autonomy) + ' des décisions prises seules. ' + (openTasks().length ? openTasks().length + ' tâche(s) vous attendent.' : 'Aucune tâche en attente.') + (UI.A.length ? ' Alarme principale : ' + UI.A[0].text + '.' : '');
  }
  return 'En mode local, je comprends : « où en est l’usine », « quelles tâches », « alarmes », « commandes », « pause », « reprends », « passe en mode manuel, supervisé ou autonome », « déclenche une panne » (ou une commande urgente, un retard fournisseur, une dérive qualité, une cyberattaque…), « fais le point », « arrête tout ».';
}
async function ask(text) {
  text = String(text || '').trim(); if (!text || UI.chatBusy) return;
  S.chat.push({ role: 'user', text: text });
  const m = { role: 'assistant', text: '', pending: true, tools: [] }; S.chat.push(m);
  if (S.chat.length > 40) S.chat.splice(0, S.chat.length - 40);
  UI.chatBusy = true; refresh(true); scrollChat();
  if (!cap.sample) { m.text = localAnswer(text); m.pending = false; UI.chatBusy = false; refresh(true); scrollChat(); return; }
  const msgs = [{ role: 'user', content: SYS + '\n\nÉtat de l’usine en ce moment (JSON) : ' + JSON.stringify(snapshot()) }, { role: 'assistant', content: 'Compris. Je lis l’état avec mes outils avant d’agir et je réponds en français.' }];
  S.chat.slice(0, -2).filter(x => x.text && !x.pending).slice(-10).forEach(x => { const role = x.role === 'user' ? 'user' : 'assistant'; const lm = msgs[msgs.length - 1]; if (lm.role === role) lm.content += '\n' + x.text; else msgs.push({ role: role, content: x.text }); });
  const lm = msgs[msgs.length - 1]; if (lm.role === 'user') lm.content += '\n' + text; else msgs.push({ role: 'user', content: text });
  try {
    const r = await cap.sample(msgs, { tools: tools(m), cache: false, onText: o => { const t = /^Thinking/.test(o.text) ? '' : o.text; if (t) { m.text = t; m.pending = false; } soon(); } });
    m.text = r.text || m.text || 'C’est fait.';
  } catch (e) { m.text = sampleErr(e, text); }
  m.pending = false; UI.chatBusy = false; refresh(true); scrollChat();
}
function scrollChat() { const c = $('.chat'); if (c && c.lastElementChild) c.lastElementChild.scrollIntoView({ block: 'nearest' }); }
function mic() {
  const d = cap.dictation; if (!d) return;
  if (UI.dict) { d.stop().catch(() => {}); return; }
  if (!UI.dictBound) {
    UI.dictBound = true;
    d.onPartial(o => { const t = $('#q'); if (t) t.value = UI.dbase + o.text; });
    d.onFinal(o => { UI.dbase = (UI.dbase + o.text).replace(/\s*$/, ' '); const t = $('#q'); if (t) t.value = UI.dbase; });
    d.onState(o => { UI.dict = o.state === 'listening'; const b = $('#mic'); if (b) b.textContent = UI.dict ? 'Arrêter la dictée' : 'Dicter'; });
  }
  const t = $('#q'); UI.dbase = t && t.value ? t.value.replace(/\s*$/, ' ') : '';
  d.start().catch(e => { if (e && e.code === 'not_granted') { cap.dictation = null; syncCaps(); } else toast('Dictée impossible', 'Le micro n’a pas pu démarrer.', '', 'w'); });
}

/* ---------- Actions ---------- */
function doTask(id, ok) {
  const tk = S.tasks.find(x => x.id === id); if (!tk || tk.status !== 'ouverte') return;
  const go = () => { const r = N.resolve(id, ok); if (r && !r.ok) toast('Bloqué par le validateur', r.why, agN(tk.agent), 'c', 'securite'); refresh(true); };
  if (ok && tk.safety) { modal({ title: 'Consignation sur place', body: 'Confirmez que les énergies de la machine sont isolées et que le cadenas de l’intervenant est posé. Noésis ne peut pas le vérifier seul : cette confirmation vous engage.', check: 'J’ai vérifié la consignation sur place', okLabel: 'Confirmer la consignation', ok: go }); return; }
  go();
}
function afterLoad() {
  S = N.state(); if (!S.chat) S.chat = [];
  UI.shown = lastId(); UI.rep = null; UI.open.clear(); UI.drawer = null; $('#drawer').hidden = true;
  UI.view = null; route();
}
const ACT = {
  go: b => { location.hash = b.dataset.to; },
  play: () => { S.running = !S.running; },
  mode: b => { N.setMode(b.dataset.v); },
  estop: () => { if (S.estop) return; N.human('estop', {}, 'Arrêt général déclenché depuis l’application'); toast('Arrêt général', 'Lignes et robots arrêtés. Le réarmement demande une confirmation.', 'Superviseur', 'c', 'securite'); },
  rearm: () => modal({ title: 'Réarmer après l’arrêt général', body: 'Le réarmement relance lignes et robots là où ils se sont arrêtés. Vérifiez sur place que la cause est levée et que personne ne se trouve dans une zone de robot.', check: 'La cause est levée et les zones sont dégagées', okLabel: 'Réarmer', ok: () => { N.human('rearm', {}, 'Réarmement après arrêt général'); refresh(true); } }),
  ack: () => N.ack('all'),
  task: b => doTask(b.dataset.id, b.dataset.v === 'ok'),
  taskall: () => { const L = openTasks().filter(t => !t.safety); modal({ title: 'Valider ' + L.length + ' tâches', body: 'Les tâches en attente hors sécurité seront validées dans leur ordre d’arrivée. Les consignations restent à confirmer une par une.', okLabel: 'Tout valider', ok: () => { let bl = 0; L.forEach(t => { const r = N.resolve(t.id, true); if (r && !r.ok) bl++; }); if (bl) toast('Validateur', pl(bl, 'ordre bloqué', 'ordres bloqués') + ' au moment de la validation.', '', 'c', 'journal'); refresh(true); } }); },
  lvl: b => N.setLevel(b.dataset.id, +b.dataset.v),
  inject: b => { const t = N.inject(b.dataset.v); if (t) toast('Imprévu déclenché', t, 'Suivez la réaction sur la vue d’ensemble', 'a', 'apercu'); },
  scen: b => { if (b.dataset.v === 'go') { S.scen = { start: S.t, i: 0 }; S.running = true; toast('Scénario lancé', 'Cinq imprévus sur deux heures simulées. Suivez la vue d’ensemble.', '', 'a', 'apercu'); } else S.scen = null; },
  mach: b => openDrawer('mach', b.dataset.id),
  amr: b => openDrawer('amr', b.dataset.id),
  order: b => openDrawer('order', b.dataset.id),
  dclose: () => closeDrawer(),
  h: b => {
    const args = {}; Object.keys(b.dataset).forEach(k => { if (k.length > 1 && k.charAt(0) === 'x') { const v = b.dataset[k]; args[k.slice(1)] = /^-?\d+(\.\d+)?$/.test(v) ? +v : v; } });
    const go = () => { const r = N.human(b.dataset.t, args, b.dataset.l); if (!r.ok) toast('Bloqué par le validateur', r.why, 'Superviseur', 'c', 'securite'); else if (b.dataset.ok) toast('C’est fait', b.dataset.ok, '', ''); refresh(true); };
    if (b.dataset.cf) modal({ title: b.dataset.cf, body: b.dataset.cb || '', okLabel: b.dataset.ck || 'Confirmer', bad: true, ok: go }); else go();
  },
  mplan1: b => { const id = b.dataset.id; N.human('planMT', { m: id, type: 'préventive', start: S.t + 30, dur: 60 }, 'Intervention préventive planifiée : ' + N.mlabel(id)); toast('Intervention planifiée', 'Début dans 30 min. La consignation vous sera demandée dans les tâches.', '', '', 'taches'); },
  ordf: b => { UI.ordF = b.dataset.v; },
  repnew: () => { const r = N.makeReport(); UI.rep = r.id; },
  repsel: b => { UI.rep = b.dataset.id; },
  repai: () => { aiReport(); },
  repsay: () => { const r = curRep(); if (r) say(r.ai || r.summary); },
  repcopy: () => { const r = curRep(); if (r) copyText(repText(r), 'Le rapport est dans le presse-papiers.'); },
  repdl: () => { const r = curRep(); if (r) dl('noesis-' + r.id.toLowerCase() + '.txt', repText(r)); },
  logmore: () => { UI.logN += 150; },
  logcopy: () => copyText(csv(), 'Le journal filtré est dans le presse-papiers, au format CSV.'),
  logdl: () => dl('noesis-journal-j' + N.dayOf(S.t) + '.csv', csv()),
  say: b => { const m = S.chat[+b.dataset.i]; if (m) say(m.text); },
  sug: b => { ask(b.dataset.v); },
  mic: () => mic(),
  mok: () => { const f = UI.mok; const v = $('#min') ? $('#min').value : null; closeModal(); if (f) f(v); },
  mx: () => closeModal(),
  expcopy: () => copyText(JSON.stringify(S), 'L’état complet est dans le presse-papiers.'),
  expdl: () => dl('noesis-etat-j' + N.dayOf(S.t) + '.json', JSON.stringify(S)),
  imp: () => modal({ title: 'Charger un état', body: 'Collez un état exporté depuis Noésis. L’usine actuelle sera remplacée.', input: 'Collez le texte JSON ici', okLabel: 'Charger', ok: v => { try { if (!N.load(JSON.parse(v || ''))) throw new Error('format'); afterLoad(); toast('État chargé', 'Reprise à ' + F(S.t) + '.', '', ''); } catch (e) { toast('Chargement impossible', 'Ce texte n’est pas un état Noésis valide.', '', 'c'); } } })
};
const FORMS = {
  noop: () => {},
  order: f => {
    const q = Math.max(10, Math.min(2000, Math.round((+fv(f, 'q').value || 0) / 10) * 10)); const c = fv(f, 'c').value, p = fv(f, 'p').value;
    const id = N.newOrder({ customer: c, product: p, qty: q, due: S.t + (+fv(f, 'd').value) * 60, urgent: fv(f, 'u').checked, credit: false });
    toast('Commande enregistrée', id + ' : ' + q + ' × ' + p + ' pour ' + c + '. Les ventes la confirment dans quelques minutes.', '', '', 'commandes');
  },
  po: f => {
    const it = fv(f, 'i').value, s = fv(f, 's').value, q = Math.max(1, Math.round(+fv(f, 'q').value || 0));
    const amount = Math.round(q * N.ITEMS[it].cost * N.SUP[s].price);
    N.human('createPO', { item: it, qty: q, sup: s, amount: amount }, 'Achat manuel : ' + N.ITEMS[it].name.toLowerCase() + ' × ' + NF(q) + ' chez ' + s + ' (' + E(amount) + ')');
    toast('Commande fournisseur passée', NF(q) + ' ' + N.ITEMS[it].name.toLowerCase() + ' chez ' + s + ', ' + E(amount) + '.', '', '', 'stocks');
  },
  param: f => {
    const d = +fv(f, 'd').value, l = fv(f, 'l').value;
    const r = N.human('adjustParam', { line: l, delta: d }, 'Correction du profil de refusion de la ' + N.lineName(l) + ' (' + (d > 0 ? '+' : '') + D1(d) + ' %)');
    if (!r.ok) toast('Bloqué par le validateur', r.why, 'Superviseur', 'c', 'securite'); else toast('Correction appliquée', 'Profil du four de la ' + N.lineName(l) + ' corrigé de ' + D1(d) + ' %.', '', '');
  },
  cof: f => { const o = fv(f, 'o').value, l = fv(f, 'l').value; N.human('createOF', { order: o, line: l, prio: 0 }, 'OF créé à la main pour ' + o + ' sur la ' + N.lineName(l)); },
  mplan: f => {
    const m = fv(f, 'm').value, w = fv(f, 'w').value; let start = S.t + 30;
    if (w === 'fin') { const ln = S.lines[N.MD[m].line]; const of = ln && ln.of ? ofById(ln.of) : null; start = of ? Math.round(endEst(N.MD[m].line, of)) : S.t + 30; } else start = S.t + (+w);
    const busy = S.mts.some(x => x.m === m && x.status !== 'terminée' && x.status !== 'annulée');
    if (busy) { toast('Déjà prévue', 'Une intervention est déjà ouverte sur cette machine.', '', 'w', 'maintenance'); return; }
    N.human('planMT', { m: m, type: 'préventive', start: start, dur: +fv(f, 'd').value }, 'Intervention préventive planifiée à ' + N.hh(start) + ' : ' + N.mlabel(m));
    toast('Intervention planifiée', N.mlabel(m) + ' à ' + N.hh(start) + '. La consignation vous sera demandée.', '', '', 'maintenance');
  },
  params: f => { ['seuilAchat', 'seuilGeste', 'rul', 'pmax', 'changeover'].forEach(k => { const v = +fv(f, k).value; if (isFinite(v) && v >= 0 && v !== S.params[k]) N.setParam(k, v); }); toast('Seuils enregistrés', 'Les agents appliquent les nouveaux seuils dès maintenant.', '', ''); },
  seed: f => { const sd = Math.round(+fv(f, 's').value) || 1; modal({ title: 'Recommencer la simulation', body: 'L’usine repart à J1 06:00 avec la graine ' + sd + '. L’état actuel, le journal et les rapports seront remplacés.', okLabel: 'Recommencer', bad: true, ok: () => { N.init(sd); afterLoad(); toast('Nouvelle simulation', 'Reprise à J1 06:00, graine ' + sd + '.', '', ''); } }); },
  chat: () => { const t = $('#q'); if (!t) return; const v = t.value; t.value = ''; UI.dbase = ''; ask(v); }
};
const CHG = {
  speed: el => { S.speed = +el.value || 5; },
  rop: el => { const v = Math.max(0, Math.round(+el.value || 0)); N.human('setROP', { item: el.dataset.id, rop: v }, 'Point de commande de ' + el.dataset.id + ' réglé sur ' + NF(v)); el.blur(); },
  cad: el => { N.human('lineSpeed', { line: el.dataset.id, speed: +el.value / 100 }, 'Cadence de la ' + N.lineName(el.dataset.id) + ' réglée sur ' + el.value + ' %'); el.blur(); },
  logf: el => { UI.logF[el.name] = el.value; UI.logN = 120; },
  poitem: el => { const s = $('#posup'); if (s) s.innerHTML = supOpts(el.value); },
  notif: el => { UI.notif = el.value; try { localStorage.setItem('noesis-notif', el.value); } catch (e) { /* stockage indisponible */ } }
};

/* ---------- Rendu ---------- */
const main = $('#main');
function route() {
  const id = location.hash.slice(1);
  const v = V[id] ? id : 'apercu';
  if (v === UI.view) return;
  const first = UI.view === null;
  UI.view = v;
  $$('#rail a').forEach(a => { if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  main.innerHTML = V[v].shell();
  bindCharts(); refresh(true);
  const sy = $('#syn'); if (sy && sy.clientWidth < 700) sy.scrollLeft = 170;
  if (!first) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  const cur = $('#rail a[aria-current=page]'); if (cur && innerWidth <= 900) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function topBar() {
  setT($('#clock'), F(S.t));
  setT($('#clocksub'), S.running ? (S.speed >= 60 ? '1 h simulée par seconde' : S.speed + ' min simulée' + (S.speed > 1 ? 's' : '') + ' par seconde') : 'Simulation en pause');
  $$('.plt').forEach(pb => { setT(pb, S.running ? 'Pause' : 'Reprendre'); setA(pb, 'aria-pressed', String(!S.running)); });
  $$('select[data-c=speed]').forEach(s => { if (document.activeElement !== s && s.value !== String(S.speed)) s.value = String(S.speed); });
  $$('[data-a=mode]').forEach(b => setA(b, 'aria-pressed', String(b.dataset.v === S.mode)));
  const A = UI.A, crit = A.some(a => a.sev === 'critique'), n = openTasks().length;
  $('#estop').hidden = S.estop; $('#esbar').hidden = !S.estop;
  if (S.estop) setT($('#estxt'), 'Arrêt général actif depuis ' + T(S.estopAt) + ' : lignes et robots arrêtés, commandes de mouvement bloquées.');
  const nt = $('#nb-taches'); setT(nt, String(n)); nt.hidden = !n;
  const un = A.filter(a => !a.acked).length, na = $('#nb-apercu'); setT(na, String(un)); na.hidden = !un; setA(na, 'class', 'n' + (crit ? ' c' : ''));
}
function refresh(force) {
  try {
    UI.A = N.alarms(); UI.K = N.kpis();
    topBar();
    const view = V[UI.view];
    if (view && view.live) {
      $$('[data-live]', main).forEach(el => {
        const f = view.live[el.dataset.live]; if (!f) return;
        const ae = document.activeElement;
        if (ae && el.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)) return;
        setHTML(el, f());
      });
    }
    if ($('#syn')) synUpdate();
    if (UI.drawer) drawerRender();
    drainNews(); scenario();
    const now = Date.now(); if (force || now - UI.lastChart > 2000) { UI.lastChart = now; drawCharts(); }
  } catch (err) { console.error(err); }
}
function scenario() {
  const sc = S.scen; if (!sc || sc.i >= SCEN.length) return;
  while (sc.i < SCEN.length && S.t >= sc.start + SCEN[sc.i][0]) { const txt = N.inject(SCEN[sc.i][1]); sc.i++; if (txt) toast('Scénario, étape ' + sc.i + ' sur ' + SCEN.length, txt, '', 'a', 'apercu'); }
}

/* ---------- Évènements ---------- */
$('#rail').innerHTML = NAV.map(g => '<h3>' + esc(g[0]) + '</h3>' + g[1].map(v => '<a href="#' + v[0] + '" data-v="' + v[0] + '"><span>' + esc(v[1]) + '</span><span class="n" id="nb-' + v[0] + '" hidden></span></a>').join('')).join('');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const f = ACT[b.dataset.a]; if (!f) return;
  e.preventDefault(); f(b, e); refresh(true);
});
document.addEventListener('submit', e => { const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault(); const h = FORMS[f.dataset.f]; if (h) { h(f); refresh(true); } });
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && CHG[el.dataset.c] && !(el.type === 'search')) { CHG[el.dataset.c](el); refresh(true); } });
document.addEventListener('input', e => { const el = e.target; if (el.dataset && el.dataset.c === 'logf' && el.type === 'search') { CHG.logf(el); refresh(true); } });
document.addEventListener('toggle', e => { const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.id) { const id = +d.dataset.id; if (d.open) UI.open.add(id); else UI.open.delete(id); } }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (UI.drawer) closeDrawer(); return; }
  const t = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute && t.getAttribute('role') === 'button' && t.dataset && t.dataset.a) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (e.key === 'Enter' && !e.shiftKey && t.id === 'q') { e.preventDefault(); FORMS.chat(); return; }
  if (e.key === ' ' && (t === document.body || t === main)) { e.preventDefault(); S.running = !S.running; refresh(true); }
});
window.addEventListener('hashchange', route);
const topEl = $('#top');
new ResizeObserver(() => { document.documentElement.style.setProperty('--toph', topEl.offsetHeight + 'px'); }).observe(topEl);
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stockage indisponible ou plein */ } }
setInterval(save, 15000);
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
let lastT = performance.now();
setInterval(() => { const now = performance.now(); const dt = Math.min(1.5, (now - lastT) / 1000); lastT = now; try { N.tick(dt); } catch (err) { console.error(err); } }, 200);
setInterval(() => refresh(false), 500);
route();
}
