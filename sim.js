/* Noésis · moteur de simulation de l'usine · INDUSTRIAL AI ROBOTICS
   Aucune dépendance au DOM : l'interface lit l'état et appelle l'API N.* */
(function () {
'use strict';
var N = window.Noesis = window.Noesis || {};
var S = null;

/* ---------- Référentiels ---------- */
var PRODUCTS = {
  'MC-100': { name: 'Module de commande MC-100', price: 38, rate: 1.25, bom: { 'PCB-A': 1, 'KIT-A': 1, 'BOI-S': 1, 'CON-2': 2, 'EMB': 1 } },
  'MC-200': { name: 'Module de commande MC-200', price: 52, rate: 1.1, bom: { 'PCB-B': 1, 'KIT-B': 1, 'BOI-S': 1, 'CON-2': 3, 'EMB': 1 } },
  'CT-300': { name: 'Contrôleur CT-300', price: 85, rate: 0.8, bom: { 'PCB-C': 1, 'KIT-C': 1, 'BOI-L': 1, 'CON-2': 4, 'CAB': 1, 'EMB': 1 } }
};
var ITEMS = {
  'PCB-A': { name: 'Circuit imprimé A', kind: 'Matière', unit: 'u', cost: 6.2, sup: ['ElectroSource', 'CircuitPro'], rop: 600, roq: 1500 },
  'PCB-B': { name: 'Circuit imprimé B', kind: 'Matière', unit: 'u', cost: 8.4, sup: ['ElectroSource', 'CircuitPro'], rop: 500, roq: 1200 },
  'PCB-C': { name: 'Circuit imprimé C', kind: 'Matière', unit: 'u', cost: 14.5, sup: ['CircuitPro', 'ElectroSource'], rop: 300, roq: 800 },
  'KIT-A': { name: 'Kit composants A', kind: 'Matière', unit: 'u', cost: 9.1, sup: ['CompoNord', 'EuroCompo'], rop: 600, roq: 1500 },
  'KIT-B': { name: 'Kit composants B', kind: 'Matière', unit: 'u', cost: 13.2, sup: ['CompoNord', 'EuroCompo'], rop: 500, roq: 1200 },
  'KIT-C': { name: 'Kit composants C', kind: 'Matière', unit: 'u', cost: 21, sup: ['EuroCompo', 'CompoNord'], rop: 250, roq: 700 },
  'BOI-S': { name: 'Boîtier S', kind: 'Matière', unit: 'u', cost: 2.4, sup: ['Plastika', 'Moulex'], rop: 1200, roq: 3000 },
  'BOI-L': { name: 'Boîtier L', kind: 'Matière', unit: 'u', cost: 4.1, sup: ['Plastika', 'Moulex'], rop: 300, roq: 800 },
  'CON-2': { name: 'Connecteur 2 voies', kind: 'Matière', unit: 'u', cost: 0.35, sup: ['ConnecTek', 'EuroCompo'], rop: 4000, roq: 12000 },
  'CAB': { name: 'Câble de liaison', kind: 'Matière', unit: 'u', cost: 1.6, sup: ['ConnecTek'], rop: 300, roq: 1000 },
  'EMB': { name: 'Emballage unitaire', kind: 'Matière', unit: 'u', cost: 0.9, sup: ['PackPro'], rop: 1500, roq: 5000 },
  'PATE': { name: 'Pâte à braser', kind: 'Consommable', unit: 'kg', cost: 85, sup: ['CompoNord'], rop: 10, roq: 25 },
  'AZOTE': { name: 'Azote pour four', kind: 'Consommable', unit: 'm³', cost: 0.6, sup: ['GazIndus'], rop: 500, roq: 2000 },
  'BUSE': { name: 'Buse de placement', kind: 'Pièce de rechange', unit: 'u', cost: 48, sup: ['IndusParts'], rop: 4, roq: 10 },
  'ROUL': { name: 'Roulement de convoyeur', kind: 'Pièce de rechange', unit: 'u', cost: 32, sup: ['IndusParts'], rop: 4, roq: 10 },
  'COUR': { name: 'Courroie', kind: 'Pièce de rechange', unit: 'u', cost: 75, sup: ['IndusParts'], rop: 2, roq: 5 },
  'RES': { name: 'Résistance de four', kind: 'Pièce de rechange', unit: 'u', cost: 210, sup: ['IndusParts'], rop: 2, roq: 3 },
  'PINCE': { name: 'Pince de robot', kind: 'Pièce de rechange', unit: 'u', cost: 390, sup: ['IndusParts'], rop: 1, roq: 2 }
};
var SUP = {
  'ElectroSource': { q: 0.97, otd: 0.93, price: 1.0, lead: 600 },
  'CircuitPro': { q: 0.99, otd: 0.88, price: 1.08, lead: 720 },
  'CompoNord': { q: 0.95, otd: 0.9, price: 0.97, lead: 480 },
  'EuroCompo': { q: 0.98, otd: 0.95, price: 1.06, lead: 540 },
  'Plastika': { q: 0.96, otd: 0.92, price: 1.0, lead: 360 },
  'Moulex': { q: 0.99, otd: 0.85, price: 1.05, lead: 420 },
  'ConnecTek': { q: 0.98, otd: 0.94, price: 1.0, lead: 300 },
  'PackPro': { q: 0.99, otd: 0.97, price: 1.0, lead: 240 },
  'GazIndus': { q: 1.0, otd: 0.98, price: 1.0, lead: 180 },
  'IndusParts': { q: 0.99, otd: 0.9, price: 1.0, lead: 240 }
};
var CUSTOMERS = ['Rail Nova', 'Voltéo', 'MediPulse', 'AgriSens', 'Domora', 'Aviora'];
var CARRIERS = {
  'TransAlp': { cost: 1.0, risk: 0.08, speed: 1.0 },
  'Rapidis': { cost: 1.3, risk: 0.03, speed: 0.7 },
  'EcoFret': { cost: 0.85, risk: 0.15, speed: 1.2 }
};
var MDEF = [
  { id: 'L1-CMS', line: 'L1', name: 'Placeuse CMS', kw: 12, part: 'BUSE', skill: 'méca' },
  { id: 'L1-FOUR', line: 'L1', name: 'Four de refusion', kw: 35, part: 'RES', skill: 'élec' },
  { id: 'L1-ROB', line: 'L1', name: 'Robot d’assemblage', kw: 6, part: 'PINCE', skill: 'méca' },
  { id: 'L1-TST', line: 'L1', name: 'Banc de test', kw: 4, part: 'ROUL', skill: 'élec', calib: true },
  { id: 'L2-CMS', line: 'L2', name: 'Placeuse CMS', kw: 12, part: 'BUSE', skill: 'méca' },
  { id: 'L2-FOUR', line: 'L2', name: 'Four de refusion', kw: 35, part: 'RES', skill: 'élec' },
  { id: 'L2-ROB', line: 'L2', name: 'Robot d’assemblage', kw: 6, part: 'PINCE', skill: 'méca' },
  { id: 'L2-TST', line: 'L2', name: 'Banc de test', kw: 4, part: 'ROUL', skill: 'élec', calib: true },
  { id: 'PAL', line: 'EXP', name: 'Robot de palettisation', kw: 5, part: 'PINCE', skill: 'méca' },
  { id: 'COMP', line: 'UTIL', name: 'Compresseur d’air', kw: 30, part: 'COUR', skill: 'méca' }
];
var MD = {}; MDEF.forEach(function (d) { MD[d.id] = d; });
var STAFF = [
  { id: 'S1', name: 'Inès Moreau', role: 'Technicienne de maintenance', skills: ['élec', 'méca'], shift: 'matin' },
  { id: 'S2', name: 'Karim Benali', role: 'Technicien de maintenance', skills: ['méca'], shift: 'après-midi' },
  { id: 'S3', name: 'Lucie Garnier', role: 'Technicienne de maintenance', skills: ['élec'], shift: 'nuit' },
  { id: 'S4', name: 'Hugo Petit', role: 'Opérateur de ligne', skills: ['ligne'], shift: 'matin' },
  { id: 'S5', name: 'Sarah Lemoine', role: 'Opératrice de ligne', skills: ['ligne'], shift: 'après-midi' },
  { id: 'S6', name: 'Yanis Robert', role: 'Cariste', skills: ['caces'], shift: 'matin' },
  { id: 'S7', name: 'Emma Faure', role: 'Contrôleuse qualité', skills: ['qualité'], shift: 'matin' },
  { id: 'S8', name: 'Paul Lefèvre', role: 'Technicien de maintenance', skills: ['élec', 'méca'], shift: 'journée' },
  { id: 'S9', name: 'Nadia Haddad', role: 'Opératrice de ligne', skills: ['ligne'], shift: 'nuit' },
  { id: 'S10', name: 'Thomas Girard', role: 'Responsable de site', skills: ['direction'], shift: 'journée' }
];
var AGENTS = [
  { id: 'super', name: 'Super-agent Noésis', pole: 'Direction', lvl: 4, every: 15, role: 'Plan global, arbitrage entre pôles, escalade' },
  { id: 'ventes', name: 'Ventes et ADV', pole: 'Client', lvl: 4, every: 5, role: 'Commandes, devis, promesse de délai' },
  { id: 'planif', name: 'Planification', pole: 'Client', lvl: 4, every: 10, role: 'PIC, PDP, calcul des besoins, ordonnancement' },
  { id: 'expe', name: 'Expédition et transport', pole: 'Client', lvl: 4, every: 5, role: 'Conditionnement, transporteurs, douane' },
  { id: 'sav', name: 'SAV et retours', pole: 'Client', lvl: 4, every: 20, role: 'Réclamations, retours, analyse des causes' },
  { id: 'achats', name: 'Achats', pole: 'Matière', lvl: 4, every: 15, role: 'Fournisseurs, commandes, notation' },
  { id: 'recep', name: 'Réception', pole: 'Matière', lvl: 4, every: 5, role: 'Quais, rapprochement, contrôle entrant' },
  { id: 'stock', name: 'Stockage', pole: 'Matière', lvl: 4, every: 30, role: 'Emplacements, inventaire, seuils' },
  { id: 'logi', name: 'Logistique interne', pole: 'Matière', lvl: 4, every: 2, role: 'Robots mobiles, kits, bord de ligne' },
  { id: 'prod', name: 'Production', pole: 'Matière', lvl: 4, every: 2, role: 'Ordres de fabrication, suivi d’atelier, TRS' },
  { id: 'qual', name: 'Qualité', pole: 'Matière', lvl: 4, every: 5, role: 'Contrôle, cartes de contrôle, non-conformités' },
  { id: 'maint', name: 'Maintenance', pole: 'Technique', lvl: 4, every: 10, role: 'Prédictive, préventive, curative' },
  { id: 'meth', name: 'Méthodes', pole: 'Technique', lvl: 3, every: 15, role: 'Gammes, programmes, paramètres, modifications' },
  { id: 'outil', name: 'Outillage et métrologie', pole: 'Technique', lvl: 4, every: 60, role: 'Usure des outils, étalonnage' },
  { id: 'ener', name: 'Énergie et utilités', pole: 'Technique', lvl: 4, every: 10, role: 'Pics, effacement, air comprimé' },
  { id: 'hse', name: 'HSE et sûreté', pole: 'Pilotage', lvl: 3, every: 10, role: 'Permis, consignation, incidents, déchets' },
  { id: 'equipes', name: 'Équipes et compétences', pole: 'Pilotage', lvl: 2, every: 30, role: 'Plannings, habilitations, affectations' },
  { id: 'fin', name: 'Finance et coûts', pole: 'Pilotage', lvl: 4, every: 30, role: 'Coûts, facturation, rapprochements' },
  { id: 'cyber', name: 'IT/OT et cybersécurité', pole: 'Pilotage', lvl: 3, every: 15, role: 'Réseau, identités, détection' },
  { id: 'amelio', name: 'Amélioration continue', pole: 'Pilotage', lvl: 4, every: 360, role: 'Pertes, propositions, audits' }
];
var NODES = {
  RECEP: { x: 120, y: 92 }, STOCK: { x: 168, y: 258 }, CHARGE: { x: 120, y: 444 },
  L1: { x: 290, y: 186 }, L2: { x: 290, y: 336 }, L1OUT: { x: 664, y: 186 }, L2OUT: { x: 664, y: 336 },
  QC: { x: 792, y: 186 }, EXP: { x: 792, y: 336 }
};
var AISLE = 258;
var IMPROVEMENTS = {
  smed: { title: 'Réduire le changement de série de 20 à 14 min (préparation en temps masqué)', gain: 'environ +3 points de TRS' },
  rul: { title: 'Relever le seuil de maintenance prédictive de 10 h à 16 h de durée de vie restante', gain: 'environ −40 % de pannes' },
  rop: { title: 'Relever de 20 % les points de commande des kits composants', gain: 'ruptures de kits divisées par deux' },
  energy: { title: 'Décaler les essais de banc de test hors des heures de pointe', gain: 'environ −6 % de facture d’énergie' },
  speed: { title: 'Augmenter de 3 % la cadence de la ligne 1 (marge mesurée sur le robot d’assemblage)', gain: 'environ +3 % de production' }
};

/* ---------- Outils ---------- */
function rnd() { var a = S.rng = (S.rng + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function rf(a, b) { return a + rnd() * (b - a); }
function pick(a) { return a[Math.floor(rnd() * a.length)]; }
function ch(p) { return rnd() < p; }
function nid(p) { S.seq[p] = (S.seq[p] || 1000) + 1; return p + '-' + S.seq[p]; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function hh(t) { var m = Math.floor(t) % 1440; if (m < 0) m += 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
function fmt(t) { return 'J' + (Math.floor(t / 1440) + 1) + ' ' + hh(t); }
function dayOf(t) { return Math.floor(t / 1440) + 1; }
function hourOf(t) { return Math.floor((t % 1440) / 60); }
function eur(v) { return Math.round(v).toLocaleString('fr-FR') + ' €'; }
function pct(v) { return (Math.round(v * 1000) / 10).toLocaleString('fr-FR') + ' %'; }
function nf(v) { return Math.round(v).toLocaleString('fr-FR'); }
function lc(x) { return x.charAt(0).toLowerCase() + x.slice(1); }
function lineName(l) { return l === 'L1' ? 'ligne 1' : l === 'L2' ? 'ligne 2' : l; }
function where(id) { var d = MD[id]; return d.line === 'L1' ? 'ligne 1' : d.line === 'L2' ? 'ligne 2' : d.line === 'EXP' ? 'expédition' : 'utilités'; }
function mlabel(id) { return lc(MD[id].name) + ' (' + where(id) + ')'; }
function qtyTxt(q, it) { return nf(q) + (ITEMS[it].unit === 'u' ? '' : ' ' + ITEMS[it].unit); }
function find(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
function ord(id) { return find(S.orders, id); }
function getOF(id) { return find(S.ofs, id); }
function getPO(id) { return find(S.pos, id); }
function getMT(id) { return find(S.mts, id); }
function getShip(id) { return find(S.ships, id); }
function staff(id) { return find(S.staff, id); }
function lineMachines(l) { return MDEF.filter(function (d) { return d.line === l; }).map(function (d) { return S.machines[d.id]; }); }
function sum(a, f) { var s = 0; a.forEach(function (x) { s += f(x); }); return s; }

/* ---------- Journal, tâches, décisions ---------- */
function log(agent, kind, text, why, x) {
  x = x || {};
  S.seq.LOG++;
  var e = { id: S.seq.LOG, t: S.t, agent: agent, kind: kind, text: text, why: why || '', lvl: x.lvl == null ? null : x.lvl, v: x.v || '', ref: x.ref || '', trace: 'tr-' + S.seq.LOG.toString(36), plan: S.plan.id };
  S.log.push(e);
  if (S.log.length > 1200) S.log.splice(0, S.log.length - 1200);
  if (S.agents[agent]) { S.agents[agent].last = text; S.agents[agent].lastT = S.t; }
  if (kind === 'escalade' || kind === 'refus' || kind === 'alerte' || x.toast) { S.news.push(e.id); if (S.news.length > 40) S.news.shift(); }
  return e;
}
function cap() { return S.mode === 'manuel' ? 1 : S.mode === 'supervise' ? 3 : 4; }
function openTask(key) { return S.tasks.some(function (x) { return x.status === 'ouverte' && x.key === key; }); }
function cooling(key) { return S.cool[key] && S.cool[key] > S.t; }
function makeTask(o) {
  var tk = { id: nid('T'), t: S.t, agent: o.agent, kind: o.kind, title: o.title, why: o.why || '', act: o.act || null, rej: o.rej || null, cmd: o.cmd || null, key: o.key || '', sev: o.sev || 'normale', status: 'ouverte', safety: !!o.safety, by: null, done: null };
  S.tasks.push(tk);
  var closed = S.tasks.filter(function (x) { return x.status !== 'ouverte'; });
  if (closed.length > 150) { var drop = closed.slice(0, closed.length - 150).map(function (x) { return x.id; }); S.tasks = S.tasks.filter(function (x) { return drop.indexOf(x.id) < 0; }); }
  return tk;
}
function validate(c) {
  if (S.estop && c.motion) return { ok: false, why: 'arrêt général actif' };
  if (c.type === 'startLine') {
    var l = S.lines[c.line];
    if (l.loto) return { ok: false, why: lineName(c.line) + ' consignée pour intervention' };
    var bad = lineMachines(c.line).filter(function (m) { return m.status === 'panne' || m.status === 'maintenance' || m.status === 'consignée' || m.status === 'arrêt'; })[0];
    if (bad) return { ok: false, why: MD[bad.id].name + ' indisponible (' + bad.status + ')' };
    return { ok: true };
  }
  if (c.type === 'startMaint') { var mt = getMT(c.mt); if (!mt || !mt.loto) return { ok: false, why: 'consignation non confirmée sur place' }; return { ok: true }; }
  if (c.type === 'param') { if (Math.abs(c.delta) > 10) return { ok: false, why: 'variation de ' + (c.delta > 0 ? '+' : '') + String(c.delta).replace('.', ',') + ' % au-delà de la limite de ±10 %' }; return { ok: true }; }
  if (c.type === 'startMachine') { var m = S.machines[c.m]; if (m.status === 'consignée' || m.status === 'maintenance') return { ok: false, why: 'machine consignée ou en intervention' }; if (m.status === 'panne') return { ok: false, why: 'machine en panne : intervention requise' }; return { ok: true }; }
  return { ok: true };
}
function decide(a, o) {
  var ag = S.agents[a];
  if (!ag || ag.level === 0) return false;
  if (o.key && (openTask(o.key) || cooling(o.key))) return 'pending';
  if (o.cmd) {
    var v = validate(o.cmd);
    if (!v.ok) {
      if (o.key) S.cool[o.key] = S.t + 20;
      S.k.refused++; S.day.refused++; ag.ref++;
      log(a, 'refus', o.text, 'Validateur : ' + v.why + '. Ordre bloqué avant le terrain.', { v: 'refusé', ref: o.ref });
      return false;
    }
  }
  var L = Math.min(ag.level, cap());
  if (o.need === 'n2' || L <= 2) {
    makeTask({ agent: a, kind: (o.need === 'n2' || L === 2) ? 'Validation' : 'Proposition', title: o.text, why: o.why, act: o.act, rej: o.rej, cmd: o.cmd, key: o.key, sev: o.sev, safety: o.safety });
    S.k.human++; S.day.human++; ag.esc++;
    log(a, 'escalade', o.text, o.why, { lvl: L, ref: o.ref });
    return 'task';
  }
  if (o.act) run(o.act);
  S.k.auto++; S.day.auto++; ag.dec++;
  log(a, 'décision', o.text, o.why, { lvl: L, v: o.cmd ? 'ok' : '', ref: o.ref, toast: o.toast || L === 3 });
  return true;
}
function closeTasks(suffix) { S.tasks.forEach(function (t) { if (t.status === 'ouverte' && t.key && t.key.slice(-suffix.length) === suffix) { t.status = 'annulée'; t.done = S.t; } }); }
function run(act) { var f = ACT[act.type]; if (!f) return null; return f(act.args || {}); }
function replanned(t0) { if (t0 && S.t >= t0) { S.k.replan += S.t - t0; S.k.replanN++; } }

/* ---------- Calculs de flux ---------- */
function remainMin(of) { return Math.max(0, of.qty - of.done) / PRODUCTS[of.product].rate; }
function queue(l) {
  return S.ofs.filter(function (o) { return o.line === l && o.status === 'planifié'; }).sort(function (a, b) {
    return (b.prio - a.prio) || ((a.due || 0) - (b.due || 0)) || (a.seqn - b.seqn);
  });
}
function nextOF(l) { var q = queue(l); for (var i = 0; i < q.length; i++) if (matOK(q[i].product)) return q[i]; return q[0] || null; }
function loadOf(l) {
  var m = 0; var ln = S.lines[l];
  if (ln.of) { var c = getOF(ln.of); if (c) m += remainMin(c) + (ln.co || 0); }
  queue(l).forEach(function (o) { m += remainMin(o) + 10; });
  if (lineMachines(l).some(function (x) { return x.status === 'panne'; })) m += 240;
  else if (lineDown(l)) m += 90;
  return m;
}
function lineDown(l) { return S.lines[l].loto || lineMachines(l).some(function (m) { return m.status === 'panne' || m.status === 'maintenance' || m.status === 'consignée'; }); }
function bestLine() { return loadOf('L1') <= loadOf('L2') ? 'L1' : 'L2'; }
function inTransit(it) { return sum(S.pos.filter(function (p) { return p.item === it && (p.status === 'émise' || p.status === 'confirmée' || p.status === 'en transit' || p.status === 'à réceptionner'); }), function (p) { return p.qty; }); }
function reserved(it) {
  var r = 0;
  S.ofs.forEach(function (o) { if (o.status === 'planifié' || o.status === 'en cours' || o.status === 'suspendu') { var q = PRODUCTS[o.product].bom[it]; if (q) r += q * Math.max(0, o.qty - o.done); } });
  if (it === 'PATE') r += 6; if (it === 'AZOTE') r += 500;
  return r;
}
function projected(it) { return S.stock[it].qty + inTransit(it) - reserved(it); }
function supScore(s) { var d = SUP[s]; return Math.round(100 * (0.4 * d.q + 0.3 * d.otd + 0.3 * (2 - d.price)) - 5 * (S.supStats[s] ? S.supStats[s].claims : 0)); }
function bestSupplier(it, fast) {
  var list = ITEMS[it].sup.slice();
  list.sort(function (a, b) { return fast ? SUP[a].lead - SUP[b].lead : supScore(b) - supScore(a); });
  return list[0];
}
function estimateReady(o) {
  var best = Infinity; ['L1', 'L2'].forEach(function (l) { best = Math.min(best, loadOf(l)); });
  var prod = o.qty / PRODUCTS[o.product].rate;
  var mat = 0;
  Object.keys(PRODUCTS[o.product].bom).forEach(function (it) {
    var need = PRODUCTS[o.product].bom[it] * o.qty;
    if (projected(it) < need) mat = Math.max(mat, SUP[bestSupplier(it, true)].lead);
  });
  return S.t + Math.max(best * 1.15, mat) + prod * 1.1 + (o.prio === 'urgente' ? 420 : 720);
}
function techFor(skill) {
  var c = S.staff.filter(function (p) { return p.present && !p.busy && p.skills.indexOf(skill) >= 0; });
  return c[0] || null;
}
function onShift(p, t) {
  var h = hourOf(t);
  if (p.shift === 'matin') return h >= 6 && h < 14;
  if (p.shift === 'après-midi') return h >= 14 && h < 22;
  if (p.shift === 'nuit') return h >= 22 || h < 6;
  return h >= 8 && h < 17;
}
function basePrice(t) { var h = (t % 1440) / 60; if (h < 6) return 82; if (h < 8) return 118; if (h < 11) return 186; if (h < 17) return 138; if (h < 20) return 204; return 106; }

/* ---------- Actions exécutables (agents et humains) ---------- */
function hist(o, txt) { o.hist.push({ t: S.t, txt: txt }); }
var ACT = {
  noop: function () {},
  cool: function (a) { S.cool[a.key] = S.t + (a.min || 240); },
  confirmOrder: function (a) { var o = ord(a.id); if (!o || (o.status !== 'reçue' && o.status !== 'arbitrage' && o.status !== 'bloquée')) return; o.status = 'confirmée'; o.promised = a.promised; if (a.prio != null) o.prioOF = a.prio; hist(o, 'Confirmée, livraison promise ' + fmt(a.promised)); },
  releaseOrder: function (a) { var o = ord(a.id); if (o && o.status === 'bloquée') { o.status = 'reçue'; o.cleared = true; hist(o, 'Débloquée par le superviseur'); } },
  cancelOrder: function (a) {
    var o = ord(a.id); if (!o) return;
    if (['expédiée', 'livrée', 'facturée', 'payée'].indexOf(o.status) >= 0) return;
    o.status = 'annulée'; hist(o, 'Annulée' + (a.reason ? ' : ' + a.reason : '')); closeTasks('-' + o.id);
    S.ofs.forEach(function (f) { if (f.order === o.id && (f.status === 'planifié' || f.status === 'suspendu')) f.status = 'annulé'; });
  },
  urgentOrder: function (a) { var o = ord(a.id); if (!o) return; o.prio = 'urgente'; S.ofs.forEach(function (f) { if (f.order === o.id && f.status === 'planifié') f.prio = 2; }); hist(o, 'Passée en urgente'); },
  createOF: function (a) {
    var o = ord(a.order); if (!o || o.of) return;
    S.seq.OFN = (S.seq.OFN || 0) + 1;
    var of = { id: nid('OF'), order: o.id, product: o.product, qty: o.qty, done: 0, good: 0, bad: 0, line: a.line, status: 'planifié', prio: a.prio || 0, due: o.promised || o.due, created: S.t, kit: false, seqn: S.seq.OFN };
    S.ofs.push(of); o.of = of.id; o.status = 'planifiée'; hist(o, of.id + ' créé sur ' + lineName(a.line));
  },
  moveOF: function (a) { var of = getOF(a.id); if (of && of.status === 'planifié') { of.line = a.line; of.kit = false; } },
  prioOF: function (a) { var of = getOF(a.id); if (of) of.prio = clamp(a.prio, 0, 2); },
  setAside: function (a) {
    var of = getOF(a.id); if (!of) return; var ln = S.lines[of.line];
    if (ln.of === of.id) { ln.of = null; ln.acc = 0; ln.downAt = 0; }
    of.status = 'planifié'; of.waitMat = S.t; of.kit = true;
    var o = ord(of.order); if (o) { o.status = 'planifiée'; hist(o, 'Production interrompue faute de matière, reprise dès réception'); }
  },
  holdOF: function (a) { var of = getOF(a.id); if (of && (of.status === 'en cours' || of.status === 'planifié')) { of.prevStatus = of.status; of.status = 'suspendu'; } },
  resumeOF: function (a) { var of = getOF(a.id); if (of && of.status === 'suspendu') of.status = of.prevStatus || 'planifié'; },
  startOF: function (a) {
    var of = getOF(a.id); if (!of) return; var l = S.lines[of.line]; if (l.of) return;
    of.status = 'en cours'; of.start = S.t; l.of = of.id; l.co = a.co || 0; l.last = of.product; l.acc = 0;
    var o = ord(of.order); if (o) { o.status = 'en production'; hist(o, 'Production lancée sur ' + lineName(of.line)); }
    if (of.waitMat) { replanned(of.waitMat); of.waitMat = 0; }
  },
  createPO: function (a) {
    var s = SUP[a.sup];
    var p = { id: nid('PO'), item: a.item, qty: a.qty, sup: a.sup, amount: a.amount, status: 'émise', t: S.t, eta: S.t + Math.round(s.lead * (a.urgent ? 0.6 : 1) * rf(0.9, 1.1)), urgent: !!a.urgent };
    S.pos.push(p); return p.id;
  },
  expedite: function (a) { var p = getPO(a.id); if (p && (p.status === 'émise' || p.status === 'confirmée' || p.status === 'en transit')) { p.eta = Math.max(S.t + 90, p.eta - 300); p.amount = Math.round(p.amount * 1.12); p.expedited = true; } },
  cancelPO: function (a) { var p = getPO(a.id); if (p && (p.status === 'émise' || p.status === 'confirmée')) p.status = 'annulée'; },
  putaway: function (a) {
    var p = getPO(a.id); if (!p) return;
    S.stock[p.item].qty += a.qty; p.status = 'reçue'; p.recv = a.qty; p.rt = S.t;
    S.supinv.push({ id: nid('FF'), po: p.id, sup: p.sup, amount: Math.round(p.amount * a.qty / p.qty), status: 'à rapprocher', t: S.t });
    addMission('recep', 'RECEP', 'STOCK', p.id);
  },
  quarantine: function (a) {
    var p = getPO(a.id); if (!p) return; p.status = 'quarantaine';
    S.supStats[p.sup].claims++;
    S.ncs.push({ id: nid('NC'), t: S.t, kind: 'Fournisseur', ref: p.id, text: ITEMS[p.item].name + ' non conforme (' + p.sup + ')', status: 'ouverte' });
    S.need[p.item] = (S.need[p.item] || 0) + p.qty;
  },
  openNC: function (a) { var l = S.lines[a.line]; l.nc = a.id; l.held = true; S.ncs.push({ id: a.id, t: S.t, kind: 'Procédé', ref: lineName(a.line), text: 'Dérive du procédé de brasage, ' + lineName(a.line), status: 'ouverte' }); },
  adjustParam: function (a) {
    var l = S.lines[a.line]; l.drift = l.drift * 0.08; l.param = a.delta; l.held = false; l.win = []; l.triedBig = false;
    if (l.nc) { var nc = find(S.ncs, l.nc); if (nc) { nc.status = 'close'; nc.closed = S.t; } l.nc = null; }
  },
  passQC: function (a) {
    var of = getOF(a.id); if (!of) return; of.status = 'terminé'; of.qc = a.derog ? 'dérogation' : 'conforme';
    var o = ord(of.order); if (o) { o.status = 'prête'; hist(o, 'Contrôle final ' + of.qc); }
    var sh = { id: nid('EXP'), order: of.order, status: 'à préparer', t: S.t, carrier: null };
    S.ships.push(sh); addMission('exp', 'QC', 'EXP', sh.id);
  },
  rework: function (a) { var of = getOF(a.id); if (!of) return; of.status = 'retouche'; of.until = S.t + 120; },
  planMT: function (a) {
    if (S.mts.some(function (x) { return x.m === a.m && x.status !== 'terminée' && x.status !== 'annulée'; })) return;
    var mt = { id: nid('MT'), m: a.m, type: a.type, status: 'planifiée', t: S.t, start: a.start || S.t, dur: a.dur || 90, loto: false, tech: null, part: MD[a.m].part };
    S.mts.push(mt); return mt.id;
  },
  postponeMT: function (a) { var mt = getMT(a.mt); if (mt && mt.status === 'planifiée') { mt.start = S.t + 120; mt.lotoReq = false; } },
  cancelMT: function (a) { var mt = getMT(a.mt); if (mt && mt.status === 'planifiée') { mt.status = 'annulée'; closeTasks('-' + mt.id); } },
  amrReset: function (a) { var r = find(S.amrs, a.id); if (r && r.status === 'défaut') { r.status = 'libre'; r.fixAt = 0; } },
  confirmLOTO: function (a) {
    var mt = getMT(a.mt); if (!mt || mt.status !== 'planifiée') return;
    mt.loto = true; mt.status = 'consignée'; mt.tech = a.tech || null;
    var m = S.machines[mt.m]; m.status = 'consignée';
    var d = MD[mt.m]; if (d.line === 'L1' || d.line === 'L2') S.lines[d.line].loto = true;
    if (mt.tech) { var p = staff(mt.tech); if (p) p.busy = mt.id; }
  },
  startMT: function (a) { var mt = getMT(a.mt); if (!mt || mt.status !== 'consignée') return; mt.status = 'en cours'; mt.begin = S.t; S.machines[mt.m].status = 'maintenance'; S.stock[mt.part].qty -= 1; S.k.partsCost += ITEMS[mt.part].cost; },
  nozzle: function (a) { var m = S.machines[a.m]; m.wear = 0; m.pause = S.t + 5; m.pauseWhy = 'Changement d’outil'; if (S.stock.BUSE.qty > 0) S.stock.BUSE.qty -= 1; },
  calibrate: function (a) { var m = S.machines[a.m]; m.calib = S.t + 3 * 1440; m.pause = S.t + 20; m.pauseWhy = 'Étalonnage'; },
  stopMachine: function (a) { var m = S.machines[a.m]; if (m && m.status !== 'panne' && m.status !== 'maintenance' && m.status !== 'consignée') m.status = 'arrêt'; },
  startMachine: function (a) { var m = S.machines[a.m]; if (m && m.status === 'arrêt') m.status = 'attente'; },
  lineSpeed: function (a) { S.lines[a.line].speed = clamp(a.speed, 0.8, 1.1); },
  shed: function (a) { S.energy.shed = a.kw || 25; S.energy.shedSince = S.t; },
  unshed: function () { if (S.energy.shed) { S.k.shedMin += S.t - S.energy.shedSince; } S.energy.shed = 0; },
  leakFix: function () { S.energy.leakFixAt = S.t + 45; },
  book: function (a) { var sh = getShip(a.id); if (sh && sh.status === 'à préparer') { sh.carrier = a.carrier; sh.status = 'réservée'; } },
  invoice: function (a) {
    var o = ord(a.id); if (!o || o.inv) return;
    var due = S.t + 1440; var late = ch(0.12);
    var inv = { id: nid('FAC'), order: o.id, customer: o.customer, amount: o.value, t: S.t, due: due, payAt: late ? due + ri(300, 2200) : due - ri(60, 900), status: 'émise' };
    S.invoices.push(inv); o.inv = inv.id; S.k.billed += o.value; S.day.billed += o.value;
  },
  remind: function (a) { var inv = find(S.invoices, a.id); if (inv) inv.remind = S.t; },
  collect: function (a) { var inv = find(S.invoices, a.id); if (inv) inv.status = 'recouvrement'; },
  payBatch: function (a) { var b = find(S.batches, a.id); if (!b || b.status === 'payé') return; b.status = 'payé'; b.paidAt = S.t; b.items.forEach(function (id) { var f = find(S.supinv, id); if (f) f.status = 'payée'; }); S.k.paidSup += b.total; },
  holdBatch: function (a) { var b = find(S.batches, a.id); if (b) b.status = 'suspendu'; },
  replace: function (a) { var p = staff(a.id); if (!p) return; p.covered = a.by || null; if (a.by) { var r = staff(a.by); if (r) { r.present = true; r.extra = true; } } },
  isolate: function (a) { var c = find(S.cyber, a.id); if (c) c.status = 'isolée'; S.lines[a.line].isolated = S.t + (a.min || 30); },
  dismissCyber: function (a) { var c = find(S.cyber, a.id); if (c) c.status = 'close (faux positif)'; },
  applyImprovement: function (a) {
    var im = find(S.improvements, a.id); if (!im || im.status !== 'proposée') return; im.status = 'appliquée'; im.at = S.t;
    if (im.code === 'smed') S.params.changeover = 14;
    if (im.code === 'rul') S.params.rul = 16;
    if (im.code === 'rop') ['KIT-A', 'KIT-B', 'KIT-C'].forEach(function (k) { S.stock[k].rop = Math.round(S.stock[k].rop * 1.2); });
    if (im.code === 'speed') S.lines.L1.speed = 1.03;
    if (im.code === 'energy') S.energy.testShift = true;
  },
  rejectImprovement: function (a) { var im = find(S.improvements, a.id); if (im && im.status === 'proposée') im.status = 'écartée'; },
  geste: function (a) { var r = find(S.rmas, a.id); if (r) { r.geste = a.amount; S.k.gestes += a.amount; } },
  rmaClose: function (a) { var r = find(S.rmas, a.id); if (r) r.status = 'close'; },
  incidentReview: function (a) { var i = find(S.incidents, a.id); if (i) { i.status = 'analysé'; i.reviewed = S.t; } },
  mission: function (a) { addMission(a.kind, a.from, a.to, a.ref); },
  charge: function (a) { var r = find(S.amrs, a.id); if (r && r.status === 'libre') { r.status = 'charge'; setPath(r, 'CHARGE'); } },
  adjustStock: function (a) { var st = S.stock[a.item]; if (st) st.qty = Math.max(0, st.qty + a.diff); },
  setROP: function (a) { if (S.stock[a.item]) S.stock[a.item].rop = Math.max(0, Math.round(a.rop)); },
  estop: function () { S.estop = true; S.estopAt = S.t; Object.keys(S.machines).forEach(function (id) { if (id !== 'COMP' && S.machines[id].status === 'marche') S.machines[id].status = 'attente'; }); S.amrs.forEach(function (r) { r.held = true; }); },
  rearm: function () { S.estop = false; S.amrs.forEach(function (r) { r.held = false; }); },
  absent: function (a) { var p = staff(a.id); if (p) { p.absent = true; p.present = false; p.replReq = false; } },
  present: function (a) { var p = staff(a.id); if (p) { p.absent = false; p.present = onShift(p, S.t) || p.extra; } }
};

/* ---------- Robots mobiles ---------- */
function setPath(r, node) {
  var n = NODES[node]; r.target = node;
  r.path = [{ x: r.x, y: AISLE }, { x: n.x, y: AISLE }, { x: n.x, y: n.y }];
  if (Math.abs(r.y - AISLE) < 2) r.path.shift();
}
function addMission(kind, from, to, ref) {
  if (S.missions.some(function (m) { return m.ref === ref && m.kind === kind && m.status !== 'faite'; })) return;
  S.missions.push({ id: nid('MI'), kind: kind, from: from, to: to, ref: ref, status: 'attente', t: S.t });
  if (S.missions.length > 80) S.missions = S.missions.filter(function (m, i) { return m.status !== 'faite' || i > S.missions.length - 40; });
}
function stepAMR(r) {
  if (r.status === 'défaut') { if (S.t >= r.fixAt) { r.status = 'libre'; log('logi', 'décision', r.id + ' remis en service', 'Autodiagnostic conforme après réinitialisation à distance.'); S.k.auto++; S.day.auto++; } return; }
  if (S.estop || r.held) return;
  if (r.path && r.path.length) {
    var p = r.path[0], dx = p.x - r.x, dy = p.y - r.y, d = Math.hypot(dx, dy);
    var slow = S.zone && Math.abs(r.x - S.zone.x) < 120 && Math.abs(r.y - S.zone.y) < 90;
    var v = 70 * (slow ? 0.5 : 1);
    if (d <= v) { r.x = p.x; r.y = p.y; r.path.shift(); if (!r.path.length) arrive(r); }
    else { r.x += dx / d * v; r.y += dy / d * v; }
    r.bat = Math.max(0, r.bat - 0.11);
  } else if (r.status === 'charge') {
    if (S.energy.shed && r.bat > 35) { /* recharge décalée */ } else r.bat = Math.min(100, r.bat + 0.7);
    if (r.bat >= 96) r.status = 'libre';
  } else r.bat = Math.max(0, r.bat - 0.01);
  if (r.status !== 'charge' && ch(1 / 14000)) {
    r.status = 'défaut'; r.fixAt = S.t + ri(15, 35); r.path = [];
    var mi = find(S.missions, r.mission); if (mi && mi.status !== 'faite') { mi.status = 'attente'; mi.amr = null; }
    r.mission = null;
    log('logi', 'alerte', r.id + ' en défaut (obstacle détecté, arrêt de sécurité du robot)', 'Mission réaffectée à un autre robot ; réinitialisation planifiée.');
  }
}
function arrive(r) {
  if (r.status === 'mission') {
    var m = find(S.missions, r.mission);
    if (!m) { r.status = 'libre'; return; }
    if (r.leg === 0) { r.leg = 1; setPath(r, m.to); return; }
    m.status = 'faite'; m.done = S.t;
    if (m.kind === 'kit') { var of = getOF(m.ref); if (of) of.kit = true; }
    if (m.kind === 'exp') { var sh = getShip(m.ref); if (sh) sh.ready = true; }
    r.status = 'libre'; r.mission = null; r.target = null;
  }
}

/* ---------- Agents ---------- */
var THINK = {};
THINK.ventes = function () {
  S.orders.forEach(function (o) {
    if (o.status !== 'reçue') return;
    if (o.credit && !o.cleared) {
      decide('ventes', { text: 'Commande ' + o.id + ' de ' + o.customer + ' en attente : encours client dépassé', why: 'L’encours autorisé de ' + o.customer + ' est dépassé ; débloquer engage un risque financier, la décision est humaine.', need: 'n2', key: 'hold-' + o.id, act: { type: 'releaseOrder', args: { id: o.id } }, rej: { type: 'cancelOrder', args: { id: o.id, reason: 'encours client dépassé' } }, ref: o.id });
      o.status = 'bloquée'; return;
    }
    var est = estimateReady(o);
    var promised = Math.max(o.due, Math.ceil(est / 60) * 60);
    var late = promised > o.due + 30;
    if (late && o.prio === 'urgente') {
      o.status = 'arbitrage'; o.est = est;
      S.esc.push({ from: 'ventes', type: 'urgent', ref: o.id, t: S.t });
      log('ventes', 'escalade', 'Commande urgente ' + o.id + ' : échéance ' + fmt(o.due) + ' non tenable en l’état (estimée ' + fmt(est) + ')', 'Remontée au super-agent pour arbitrer entre les commandes en cours.', { ref: o.id });
      return;
    }
    decide('ventes', { text: 'Commande ' + o.id + ' confirmée à ' + o.customer + ' : ' + nf(o.qty) + ' × ' + o.product + ', livraison ' + fmt(promised), why: late ? 'Charge des lignes et stocks : l’échéance demandée (' + fmt(o.due) + ') n’est pas tenable ; nouvelle date envoyée au client.' : 'Charge des lignes, stocks et délais fournisseurs compatibles avec l’échéance demandée.', act: { type: 'confirmOrder', args: { id: o.id, promised: promised } }, key: 'conf-' + o.id, ref: o.id });
  });
};
THINK.planif = function () {
  S.orders.forEach(function (o) {
    if (o.status !== 'confirmée' || o.of) return;
    var l = bestLine();
    decide('planif', { text: 'OF créé pour ' + o.id + ' (' + nf(o.qty) + ' × ' + o.product + ') sur la ' + lineName(l), why: 'Ligne la moins chargée (' + Math.round(loadOf(l) / 60) + ' h de charge) ; séquencement par priorité puis par date promise.', act: { type: 'createOF', args: { order: o.id, line: l, prio: o.prioOF != null ? o.prioOF : (o.prio === 'urgente' ? 2 : 0) } }, key: 'of-' + o.id, ref: o.id });
  });
  ['L1', 'L2'].forEach(function (l) {
    var ln = S.lines[l]; var other = l === 'L1' ? 'L2' : 'L1';
    if (lineDown(l) && ln.downAt && S.t - ln.downAt >= 30) {
      var q = queue(l);
      if (q.length && !lineDown(other) && loadOf(other) + 60 < loadOf(l)) {
        var of = q[0];
        var r = decide('planif', { text: of.id + ' réaffecté de la ' + lineName(l) + ' à la ' + lineName(other), why: 'La ' + lineName(l) + ' est à l’arrêt depuis ' + Math.round(S.t - ln.downAt) + ' min ; la ' + lineName(other) + ' peut absorber l’OF plus tôt.', act: { type: 'moveOF', args: { id: of.id, line: other } }, key: 'mv-' + of.id, ref: of.id });
        if (r === true) replanned(ln.downAt);
      }
    }
  });
};
THINK.achats = function () {
  Object.keys(ITEMS).forEach(function (it) {
    var st = S.stock[it]; var proj = projected(it); var need = S.need[it] || 0;
    if (proj >= st.rop && !need) return;
    var key = 'buy-' + it;
    if (openTask(key) || cooling(key)) return;
    if (S.pos.some(function (p) { return p.item === it && p.status === 'émise' && S.t - p.t < 30; })) return;
    var qty = Math.max(st.roq, st.rop * 2 - proj, need);
    qty = it === 'PATE' || it === 'AZOTE' || ITEMS[it].kind === 'Pièce de rechange' ? Math.ceil(qty) : Math.ceil(qty / 50) * 50;
    var urgent = proj < 0 || need > 0;
    var sup = bestSupplier(it, urgent);
    var amount = Math.round(qty * ITEMS[it].cost * SUP[sup].price * (urgent ? 1.1 : 1));
    var over = amount > S.params.seuilAchat;
    decide('achats', { text: 'Achat : ' + lc(ITEMS[it].name) + ' × ' + qtyTxt(qty, it) + ' chez ' + sup + ' (' + eur(amount) + ')' + (urgent ? ', en urgence' : ''), why: (need ? 'Besoin urgent signalé (rupture ou lot refusé). ' : 'Stock projeté ' + qtyTxt(proj, it) + ' sous le point de commande (' + qtyTxt(st.rop, it) + '). ') + 'Fournisseur retenu : ' + (urgent ? 'délai le plus court.' : 'meilleure note qualité, ponctualité et prix (' + supScore(sup) + '/100).') + (over ? ' Montant au-dessus du seuil de ' + eur(S.params.seuilAchat) + ' : validation humaine.' : ''), need: over ? 'n2' : undefined, key: key, act: { type: 'createPO', args: { item: it, qty: qty, sup: sup, amount: amount, urgent: urgent } }, rej: { type: 'cool', args: { key: key, min: 240 } }, ref: it });
    delete S.need[it];
  });
};
THINK.recep = function () {
  S.pos.filter(function (p) { return p.status === 'à réceptionner'; }).forEach(function (p) {
    if (openTask('rx-' + p.id) || openTask('qx-' + p.id)) return;
    if (!p.chk) { p.chk = (p.forceFail || ch(1 - SUP[p.sup].q)) ? 'ko' : 'ok'; p.rq = ch(0.96) ? p.qty : Math.round(p.qty * rf(0.9, 0.98)); }
    if (p.chk === 'ko') {
      decide('qual', { text: 'Lot ' + p.id + ' (' + lc(ITEMS[p.item].name) + ', ' + p.sup + ') mis en quarantaine', why: 'Contrôle entrant par échantillonnage non conforme ; réclamation envoyée au fournisseur et besoin de réapprovisionnement transmis aux Achats.', act: { type: 'quarantine', args: { id: p.id } }, rej: { type: 'putaway', args: { id: p.id, qty: p.rq } }, key: 'qx-' + p.id, ref: p.id, toast: true });
      return;
    }
    var okQty = p.rq === p.qty;
    decide('recep', { text: 'Réception de ' + p.id + ' : ' + lc(ITEMS[p.item].name) + ' × ' + qtyTxt(p.rq, p.item) + (okQty ? '' : ' (écart de quantité)'), why: okQty ? 'Quantités conformes au bon de commande ; contrôle entrant conforme.' : 'Écart de ' + nf(p.qty - p.rq) + ' signalé à ' + p.sup + ' ; la facture sera ajustée.', act: { type: 'putaway', args: { id: p.id, qty: p.rq } }, key: 'rx-' + p.id, ref: p.id });
  });
};
THINK.stock = function () {
  if (!ch(0.4)) return;
  var it = pick(Object.keys(ITEMS)); var st = S.stock[it];
  if (ch(0.12) && st.qty > 20) {
    var diff = Math.round(st.qty * rf(-0.03, 0.02)); if (!diff) return;
    decide('stock', { text: 'Inventaire tournant ' + it + ' : écart de ' + (diff > 0 ? '+' : '') + nf(diff) + ', stock corrigé', why: 'Comptage par lecteur de codes ; écart transmis à la finance pour valorisation.', act: { type: 'adjustStock', args: { item: it, diff: diff } }, key: 'inv-' + it, ref: it });
  }
};
THINK.logi = function () {
  ['L1', 'L2'].forEach(function (l) {
    var of = nextOF(l);
    if (of && !of.kit && !S.missions.some(function (m) { return m.ref === of.id && m.status !== 'faite'; })) {
      decide('logi', { text: 'Mission kit pour ' + of.id + ' : magasin vers ' + lineName(l), why: 'Prochain OF de la ligne ; kit préparé au magasin, robot le plus proche disponible.', act: { type: 'mission', args: { kind: 'kit', from: 'STOCK', to: l, ref: of.id } }, key: 'kit-' + of.id, ref: of.id });
    }
  });
  S.missions.filter(function (m) { return m.status === 'attente'; }).forEach(function (m) {
    var from = NODES[m.from];
    var free = S.amrs.filter(function (r) { return r.status === 'libre' && r.bat > 25; }).sort(function (a, b) { return Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y); });
    if (!free.length) return;
    var r = free[0]; m.status = 'en cours'; m.amr = r.id; r.status = 'mission'; r.mission = m.id; r.leg = 0; setPath(r, m.from);
  });
  S.amrs.forEach(function (r) { if (r.status === 'libre' && r.bat < 30) { r.status = 'charge'; setPath(r, 'CHARGE'); } });
};
THINK.prod = function () {
  ['L1', 'L2'].forEach(function (l) {
    var ln = S.lines[l];
    if (ln.of) {
      var cur = getOF(ln.of);
      if (cur && cur.status === 'en cours' && ln.cause === 'Manque matière' && ln.downAt && S.t - ln.downAt >= 10) {
        var alt = queue(l).filter(function (f) { return matOK(f.product); })[0];
        if (alt) decide('prod', { text: cur.id + ' mis de côté faute de matière, ' + alt.id + ' passe en production sur la ' + lineName(l), why: 'Il manque un composant pour finir ' + cur.id + ' (' + nf(cur.done) + ' sur ' + nf(cur.qty) + ' faites). ' + alt.id + ' a toutes ses matières : la ligne repart au lieu d’attendre, ' + cur.id + ' reprendra dès la réception.', act: { type: 'setAside', args: { id: cur.id } }, key: 'aside-' + cur.id, ref: cur.id });
      }
      return;
    }
    if (lineDown(l)) return;
    var of = nextOF(l); if (!of || !of.kit) return;
    var head = queue(l)[0];
    if (head && head !== of && !head.skipLogged) { head.skipLogged = true; log('prod', 'décision', of.id + ' passe devant ' + head.id + ' sur la ' + lineName(l), 'Un composant de ' + head.id + ' manque ; ' + of.id + ' a toutes ses matières, la ligne ne s’arrête pas. ' + head.id + ' reprendra sa place dès la réception.', { ref: head.id, lvl: 4 }); S.k.auto++; S.day.auto++; S.esc.push({ from: 'prod', type: 'shortage', ref: head.id, t: S.t }); }
    if (!matOK(of.product)) {
      if (!of.waitMat) { of.waitMat = S.t; log('prod', 'alerte', of.id + ' en attente de matière sur la ' + lineName(l), 'Un composant de la nomenclature manque ; besoin urgent transmis aux Achats et au super-agent.', { ref: of.id }); S.esc.push({ from: 'prod', type: 'shortage', ref: of.id, t: S.t }); }
      return;
    }
    var co = ln.last && ln.last !== of.product ? S.params.changeover : 0;
    decide('prod', { text: 'Lancement de ' + of.id + ' (' + nf(of.qty) + ' × ' + of.product + ') sur la ' + lineName(l) + (co ? ', changement de série ' + co + ' min' : ''), why: 'Kit livré, matières disponibles, ligne libre ; programme ' + of.product + ' validé par les Méthodes chargé dans les machines.', cmd: { type: 'startLine', line: l, motion: true }, act: { type: 'startOF', args: { id: of.id, co: co } }, key: 'start-' + of.id, ref: of.id });
  });
};
THINK.qual = function () {
  ['L1', 'L2'].forEach(function (l) {
    var ln = S.lines[l]; if (ln.nc) return;
    var w = ln.win; if (w.length < 40) return;
    var rate = w.filter(function (x) { return x; }).length / w.length;
    if (ln.drift > 0.7 || rate > 0.045) {
      var id = nid('NC');
      decide('qual', { key: 'nc-' + l, text: 'Dérive sur la ' + lineName(l) + ' : ' + pct(rate) + ' de défauts, lot en cours retenu', why: 'Carte de contrôle hors limites (7 points consécutifs au-dessus de la moyenne) ; non-conformité ' + id + ' ouverte et correction demandée aux Méthodes.', act: { type: 'openNC', args: { line: l, id: id } }, ref: l, toast: true });
    }
  });
  S.ofs.forEach(function (of) {
    if (of.status === 'retouche' && S.t >= of.until) { of.bad = Math.round(of.bad * 0.3); of.good = of.done - of.bad; of.status = 'contrôle'; of.qcAt = 0; }
    if (of.status !== 'contrôle' || of.qcAt) return;
    of.qcAt = S.t;
    var br = of.bad / Math.max(1, of.done);
    if (br <= 0.03) decide('qual', { text: 'Lot ' + of.id + ' libéré (' + pct(br) + ' de rebut)', why: 'Contrôle final conforme : test fonctionnel à 100 % et inspection visuelle par échantillonnage.', act: { type: 'passQC', args: { id: of.id } }, rej: { type: 'rework', args: { id: of.id } }, key: 'qc-' + of.id, ref: of.id });
    else decide('qual', { text: 'Libérer en dérogation le lot ' + of.id + ' (' + pct(br) + ' de défauts) ?', why: 'Au-delà du seuil de 3 % : une dérogation est une décision humaine. Refuser lance une retouche de 2 h.', need: 'n2', key: 'derog-' + of.id, act: { type: 'passQC', args: { id: of.id, derog: true } }, rej: { type: 'rework', args: { id: of.id } }, sev: 'haute', ref: of.id });
  });
};
THINK.meth = function () {
  ['L1', 'L2'].forEach(function (l) {
    var ln = S.lines[l]; if (!ln.nc) return;
    var delta = -Math.round(rf(2, 5) * 10) / 10;
    if (ln.forceBig || (ln.drift > 1.1 && !ln.triedBig && ch(0.5))) { delta = -Math.round(rf(11, 15) * 10) / 10; ln.forceBig = false; ln.triedBig = true; }
    decide('meth', { text: 'Correction du profil de refusion de la ' + lineName(l) + ' (' + delta.toLocaleString('fr-FR') + ' %)', why: 'Correction testée dans le jumeau sur 200 pièces simulées : défauts ramenés sous 1 %. Non-conformité ' + ln.nc + ' liée.', cmd: { type: 'param', line: l, delta: delta }, act: { type: 'adjustParam', args: { line: l, delta: delta } }, key: 'fix-' + l, ref: ln.nc });
  });
};
THINK.maint = function () {
  Object.keys(S.machines).forEach(function (id) {
    var m = S.machines[id];
    var open = S.mts.filter(function (x) { return x.m === id && x.status !== 'terminée' && x.status !== 'annulée'; })[0];
    if (m.status === 'panne' && !open) {
      decide('maint', { text: 'Intervention curative : ' + mlabel(id), why: 'Panne déclarée ; diagnostic à distance : ' + (MD[id].part === 'RES' ? 'résistance de chauffe' : MD[id].part === 'PINCE' ? 'pince du robot' : 'organe d’usure') + ' à remplacer. Pièce réservée au magasin : ' + lc(ITEMS[MD[id].part].name) + '.', act: { type: 'planMT', args: { m: id, type: 'curative', start: S.t, dur: ri(50, 120) } }, key: 'cm-' + id, ref: id });
      replanned(m.downAt);
      return;
    }
    if (open || m.status === 'panne') return;
    var rul = m.health / (m.wr * 60);
    if (rul < S.params.rul && m.run > 0) {
      var start = S.t + ri(20, 40), slot = 'Créneau le plus proche, la marge est faible.';
      var dl = MD[id].line, cur = (dl === 'L1' || dl === 'L2') && S.lines[dl].of ? getOF(S.lines[dl].of) : null;
      if (cur) { var rem = remainMin(cur) / (S.lines[dl].speed || 1); if (rem < rul * 60 * 0.6 && rem > 20) { start = S.t + Math.round(rem) + 2; slot = 'Placée à la fin de ' + cur.id + ' pour ne pas couper l’OF en cours.'; } }
      decide('maint', { text: 'Intervention prédictive planifiée à ' + hh(start) + ' : ' + mlabel(id), why: 'Durée de vie restante estimée à ' + Math.round(rul) + ' h (vibrations ' + vib(m).toFixed(1).replace('.', ',') + ' mm/s, température ' + Math.round(temp(m)) + ' °C) sous le seuil de ' + S.params.rul + ' h. ' + slot, act: { type: 'planMT', args: { m: id, type: 'prédictive', start: start, dur: ri(60, 100) } }, key: 'pm-' + id, ref: id });
    }
  });
  S.mts.forEach(function (mt) {
    if (mt.status === 'consignée') {
      if (S.stock[mt.part].qty < 1) {
        if (!mt.waitPart) { mt.waitPart = S.t; S.need[mt.part] = (S.need[mt.part] || 0) + 1; log('maint', 'alerte', 'Pièce manquante pour ' + mt.id + ' : ' + lc(ITEMS[mt.part].name), 'Achat urgent demandé ; la machine reste consignée en attendant.', { ref: mt.id }); }
        return;
      }
      decide('maint', { text: 'Début de l’intervention ' + mt.id + ' : ' + mlabel(mt.m), why: 'Consignation confirmée sur place ; pièce sortie du magasin ; technicien affecté.', cmd: { type: 'startMaint', mt: mt.id }, act: { type: 'startMT', args: { mt: mt.id } }, key: 'smt-' + mt.id, ref: mt.id });
    }
  });
};
THINK.outil = function () {
  ['L1-CMS', 'L2-CMS'].forEach(function (id) {
    var m = S.machines[id];
    if (m.wear > 0.9) decide('outil', { text: 'Changement des buses de placement, ' + where(id), why: 'Usure estimée à ' + pct(m.wear) + ' d’après le compteur de placements ; arrêt de 5 min.', act: { type: 'nozzle', args: { m: id } }, key: 'noz-' + id, ref: id });
  });
  ['L1-TST', 'L2-TST'].forEach(function (id) {
    var m = S.machines[id];
    if (m.calib && m.calib - S.t < 300) decide('outil', { text: 'Étalonnage du banc de test, ' + where(id), why: 'Échéance d’étalonnage le ' + fmt(m.calib) + ' ; arrêt de 20 min placé en période de faible charge.', act: { type: 'calibrate', args: { m: id } }, key: 'cal-' + id, ref: id });
  });
};
THINK.ener = function () {
  var e = S.energy; var high = e.price > 180 || e.kw > S.params.pmax;
  if (high && !e.shed) decide('ener', { text: 'Effacement de 25 kW pendant le pic (' + Math.round(e.price) + ' €/MWh, ' + Math.round(e.kw) + ' kW)', why: 'Charges décalables : recharge des robots mobiles, consigne du compresseur −0,3 bar, ventilation −10 %. Aucune machine de production touchée.', act: { type: 'shed', args: { kw: 25 } }, key: 'shed' });
  if (!high && e.shed && e.price < 160) decide('ener', { text: 'Fin de l’effacement, prix revenu à ' + Math.round(e.price) + ' €/MWh', why: 'Les charges décalées reprennent normalement.', act: { type: 'unshed' }, key: 'unshed' });
  if (e.leak && !e.leakFound && S.t - e.leakSince > 12) { e.leakFound = true; decide('ener', { text: 'Fuite d’air comprimé détectée, réseau de la ' + lineName(e.leakLine), why: 'Débit du compresseur +18 % sans hausse de production ; réparation de raccord demandée à la maintenance (sans consignation électrique).', act: { type: 'leakFix' }, toast: true }); }
};
THINK.hse = function () {
  S.mts.forEach(function (mt) {
    if (mt.status === 'planifiée' && S.t >= mt.start) {
      var t = techFor(MD[mt.m].skill);
      decide('hse', { text: 'Consignation à confirmer sur place : ' + mlabel(mt.m) + (t ? ', intervention confiée à ' + t.name : ''), why: 'Permis de travail préparé : énergies électrique et pneumatique à isoler, cadenas personnel. ' + (t ? t.name + ' est présent(e) et habilité(e) (' + MD[mt.m].skill + ').' : 'Aucun technicien habilité présent : affecte quelqu’un manuellement.') + ' La consignation est toujours confirmée par un humain.', need: 'n2', safety: true, key: 'loto-' + mt.id, act: { type: 'confirmLOTO', args: { mt: mt.id, tech: t ? t.id : null } }, rej: { type: 'postponeMT', args: { mt: mt.id } }, sev: mt.type === 'curative' ? 'haute' : 'normale', ref: mt.id });
    }
  });
  if (S.zone && !S.zone.logged) { S.zone.logged = true; decide('hse', { text: 'Présence humaine en zone ' + S.zone.name + ' : robots mobiles ralentis', why: 'Badge détecté en zone partagée ; vitesse des robots limitée à 50 %. La sécurité câblée des robots reste active.', act: { type: 'noop' } }); }
  S.incidents.forEach(function (i) {
    if (i.status === 'déclaré') { i.status = 'en analyse'; decide('hse', { text: 'Valider l’analyse du presque-accident ' + i.id + ' (' + i.text + ')', why: 'Arbre des causes pré-rempli : ' + i.cause + '. Action proposée : ' + i.fix + '. L’analyse d’un incident reste humaine.', need: 'n2', key: 'inc-' + i.id, act: { type: 'incidentReview', args: { id: i.id } }, ref: i.id }); }
  });
  if (S.k.bad - S.waste >= 150) { S.waste = S.k.bad; decide('hse', { text: 'Enlèvement des déchets électroniques planifié', why: 'Benne DEEE remplie à 80 % par les rebuts de production ; prestataire agréé réservé.', act: { type: 'noop' } }); }
};
THINK.equipes = function () {
  S.staff.forEach(function (p) {
    if (!p.absent || p.replReq) return;
    p.replReq = true;
    var r = S.staff.filter(function (x) { return x.id !== p.id && !x.present && !x.absent && x.skills.some(function (s) { return p.skills.indexOf(s) >= 0; }); })[0];
    decide('equipes', { text: r ? 'Remplacer ' + p.name + ' (' + p.role.toLowerCase() + ') par ' + r.name + ' ?' : 'Poste de ' + p.name + ' non couvert (' + p.role.toLowerCase() + ')', why: 'Absence signalée. ' + (r ? r.name + ' a les habilitations requises et n’est pas de poste ; affecter une personne reste une décision humaine.' : 'Aucun remplaçant habilité disponible.'), need: 'n2', key: 'abs-' + p.id, act: { type: 'replace', args: { id: p.id, by: r ? r.id : null } }, ref: p.id });
  });
};
THINK.fin = function () {
  S.orders.forEach(function (o) {
    if ((o.status === 'expédiée' || o.status === 'livrée') && !o.inv) decide('fin', { text: 'Facture émise pour ' + o.id + ' (' + eur(o.value) + ')', why: 'Expédition confirmée ; facture envoyée à ' + o.customer + ', échéance 24 h (simulation accélérée).', act: { type: 'invoice', args: { id: o.id } }, key: 'inv-' + o.id, ref: o.id });
  });
  S.supinv.forEach(function (f) {
    if (f.status !== 'à rapprocher') return;
    if (ch(0.94)) { f.status = 'rapprochée'; decide('fin', { text: 'Facture fournisseur ' + f.id + ' rapprochée (' + f.sup + ', ' + eur(f.amount) + ')', why: 'Commande, réception et facture concordent en quantité et en prix.', act: { type: 'noop' }, ref: f.id }); }
    else { f.status = 'écart'; log('fin', 'alerte', 'Écart de prix sur la facture ' + f.id + ' (' + f.sup + ')', 'Prix facturé supérieur de 4 % au bon de commande ; facture bloquée et litige ouvert.', { ref: f.id }); }
  });
  var d = dayOf(S.t);
  if (hourOf(S.t) >= 16 && S.batchDay !== d) {
    S.batchDay = d;
    var items = S.supinv.filter(function (f) { return f.status === 'rapprochée'; });
    if (items.length) {
      var b = { id: nid('PAY'), items: items.map(function (f) { return f.id; }), total: sum(items, function (f) { return f.amount; }), t: S.t, status: 'à valider' };
      S.batches.push(b); items.forEach(function (f) { f.status = 'en lot'; });
      decide('fin', { text: 'Lot de paiements fournisseurs ' + b.id + ' : ' + items.length + ' factures, ' + eur(b.total), why: 'Toutes les factures du lot sont rapprochées ; le paiement fournisseur est toujours validé par un humain.', need: 'n2', key: 'pay-' + b.id, act: { type: 'payBatch', args: { id: b.id } }, rej: { type: 'holdBatch', args: { id: b.id } }, ref: b.id });
    }
  }
  S.invoices.forEach(function (inv) {
    if (inv.status !== 'émise' || S.t <= inv.due) return;
    if (!inv.remind) decide('fin', { text: 'Relance de ' + inv.customer + ' pour la facture ' + inv.id, why: 'Échéance dépassée ; relance courtoise envoyée par e-mail.', act: { type: 'remind', args: { id: inv.id } }, key: 'rem-' + inv.id, ref: inv.id });
    else if (S.t > inv.due + 1440) decide('fin', { text: 'Passer la facture ' + inv.id + ' (' + eur(inv.amount) + ') en recouvrement ?', why: 'Impayée plus de 24 h après relance ; une procédure de recouvrement est une décision humaine.', need: 'n2', key: 'lit-' + inv.id, act: { type: 'collect', args: { id: inv.id } }, rej: { type: 'cool', args: { key: 'lit-' + inv.id, min: 1440 } }, ref: inv.id });
  });
};
THINK.cyber = function () {
  S.cyber.forEach(function (c) {
    if (c.status !== 'nouvelle') return; c.status = 'analysée';
    decide('cyber', { text: 'Isoler 30 min le segment réseau de la ' + lineName(c.line) + ' ?', why: 'Connexion inhabituelle vers l’automate de la ' + lineName(c.line) + ' depuis ' + c.src + '. Isolée, la ligne finit son OF en mode local sans recevoir de nouveau programme.', need: 'n2', key: 'cy-' + c.id, act: { type: 'isolate', args: { id: c.id, line: c.line, min: 30 } }, rej: { type: 'dismissCyber', args: { id: c.id } }, sev: 'haute', ref: c.id });
  });
};
THINK.amelio = function () {
  var causes = Object.keys(S.k.down).map(function (k) { return [k, S.k.down[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  var code = null, top = causes[0];
  var pending = S.improvements.map(function (i) { return i.code; });
  var order = [];
  if (top) { var c = top[0]; if (/hangement de série/.test(c)) order.push('smed'); if (/Panne|Maintenance|Consign/.test(c)) order.push('rul'); if (/matière/.test(c)) order.push('rop'); }
  order = order.concat(['energy', 'speed', 'smed', 'rul', 'rop']);
  for (var i = 0; i < order.length; i++) if (pending.indexOf(order[i]) < 0) { code = order[i]; break; }
  if (!code) return;
  var im = { id: nid('AM'), code: code, title: IMPROVEMENTS[code].title, gain: IMPROVEMENTS[code].gain, status: 'proposée', t: S.t };
  S.improvements.push(im);
  decide('amelio', { text: 'Proposition : ' + im.title.charAt(0).toLowerCase() + im.title.slice(1), why: 'Analyse des pertes des dernières heures' + (top ? ' (première cause : ' + top[0].toLowerCase() + ', ' + nf(top[1]) + ' min cumulées)' : '') + ' ; gain mesuré dans le jumeau : ' + im.gain + '.', need: 'n2', key: 'im-' + im.id, act: { type: 'applyImprovement', args: { id: im.id } }, rej: { type: 'rejectImprovement', args: { id: im.id } }, ref: im.id });
};
THINK.sav = function () {
  S.rmas.forEach(function (r) {
    if (r.status !== 'nouvelle') return; r.status = 'en analyse';
    var o = ord(r.order); var amount = Math.round(o.value * 0.03);
    decide('sav', { text: 'Réclamation ' + r.id + ' de ' + o.customer + ' (' + r.type + ') : réponse envoyée, analyse 8D ouverte', why: 'Accusé de réception sous 1 h ; ' + (r.type === 'défaut' ? 'retour des pièces organisé et non-conformité transmise à la Qualité.' : 'cause logistique identifiée avec le transporteur.'), act: { type: 'noop' }, ref: r.id });
    if (r.type === 'défaut') S.ncs.push({ id: nid('NC'), t: S.t, kind: 'Client', ref: r.id, text: 'Défaut constaté par ' + o.customer + ' sur ' + o.product, status: 'ouverte' });
    decide('sav', { text: 'Geste commercial de ' + eur(amount) + ' pour ' + o.customer, why: 'Avoir de 3 % de la commande ' + o.id + '.' + (amount > S.params.seuilGeste ? ' Au-dessus du seuil de ' + eur(S.params.seuilGeste) + ' : validation humaine.' : ''), need: amount > S.params.seuilGeste ? 'n2' : undefined, key: 'geste-' + r.id, act: { type: 'geste', args: { id: r.id, amount: amount } }, rej: { type: 'rmaClose', args: { id: r.id } }, ref: r.id });
  });
};
THINK.expe = function () {
  S.ships.forEach(function (sh) {
    if (sh.status !== 'à préparer') return;
    var o = ord(sh.order); var urgent = o.prio === 'urgente' || (o.promised - S.t < 660);
    var c = urgent ? 'Rapidis' : (o.qty > 400 ? 'TransAlp' : 'EcoFret');
    decide('expe', { text: 'Expédition ' + sh.id + ' (' + o.id + ') réservée chez ' + c, why: urgent ? 'Date promise proche : transporteur express.' : 'Meilleur compromis coût et ponctualité pour ce volume.', act: { type: 'book', args: { id: sh.id, carrier: c } }, key: 'bk-' + sh.id, ref: sh.id });
  });
};
THINK.super = function () {
  var q = S.esc.splice(0);
  q.forEach(function (e) {
    if (e.type === 'urgent') {
      var o = ord(e.ref); if (!o || o.status !== 'arbitrage') return;
      var l = bestLine(); var prodMin = o.qty / PRODUCTS[o.product].rate;
      var impacted = queue(l).filter(function (f) { return f.prio < 2; }).map(function (f) { return ord(f.order); }).filter(function (x) { return x && x.promised && estimateReady(x) + prodMin > x.promised; });
      var newEst = S.t + (S.lines[l].of ? remainMin(getOF(S.lines[l].of)) * 1.15 : 0) + prodMin * 1.1 + 420;
      var promised = Math.max(o.due, Math.ceil(newEst / 60) * 60);
      if (!impacted.length) decide('super', { text: 'Commande urgente ' + o.id + ' priorisée sur la ' + lineName(l) + ', livraison ' + fmt(promised), why: 'Passe devant les OF non urgents ; aucun autre engagement client n’est mis en retard d’après la simulation.', act: { type: 'confirmOrder', args: { id: o.id, promised: promised, prio: 2 } }, rej: { type: 'confirmOrder', args: { id: o.id, promised: Math.max(o.due, Math.ceil((o.est || newEst) / 60) * 60), prio: 0 } }, key: 'urg-' + o.id, ref: o.id, toast: true });
      else decide('super', { text: 'Prioriser ' + o.id + ' retarderait ' + impacted.map(function (x) { return x.id; }).slice(0, 3).join(', ') + ' : valider ?', why: 'Valider : ' + o.id + ' livrée ' + fmt(promised) + ', les autres clients sont prévenus d’un décalage. Refuser : ' + o.id + ' confirmée sans priorité pour ' + fmt(Math.ceil((o.est || newEst) / 60) * 60) + '.', need: 'n2', key: 'urg-' + o.id, act: { type: 'confirmOrder', args: { id: o.id, promised: promised, prio: 2 } }, rej: { type: 'confirmOrder', args: { id: o.id, promised: Math.max(o.due, Math.ceil((o.est || newEst) / 60) * 60), prio: 0 } }, sev: 'haute', ref: o.id });
      replanned(e.t);
    } else if (e.type === 'shortage') {
      var of = getOF(e.ref); if (!of) return;
      var pend = [];
      Object.keys(PRODUCTS[of.product].bom).forEach(function (it) {
        var need = PRODUCTS[of.product].bom[it] * (of.qty - of.done); if (S.stock[it].qty >= need) return;
        var tk = S.tasks.filter(function (x) { return x.status === 'ouverte' && x.key === 'buy-' + it; })[0];
        if (tk) { tk.sev = 'haute'; tk.why = tk.why.replace(/ Bloque [^.]*\.$/, '') + ' Bloque ' + of.id + ' tant qu’il n’est pas validé.'; pend.push(tk.id); }
        else if (inTransit(it) < need - S.stock[it].qty) S.need[it] = Math.max(S.need[it] || 0, need - S.stock[it].qty);
      });
      if (pend.length) { S.k.human++; S.day.human++; S.agents.super.esc++; log('super', 'escalade', 'Rupture sur ' + of.id + ' : votre validation de ' + pend.join(', ') + ' la débloque', 'L’achat dépasse le seuil de validation ; le super-agent ne contourne pas ce seuil. En attendant, les lignes produisent les OF qui ont leurs matières.', { ref: of.id }); }
      else { log('super', 'décision', 'Rupture sur ' + of.id + ' : réapprovisionnement urgent et OF suivants avancés', 'Les OF qui ont leurs matières passent devant ; l’OF bloqué reprendra dès réception.', { ref: of.id, lvl: 4 }); S.k.auto++; S.day.auto++; }
    } else if (e.type === 'supplier') {
      var p = getPO(e.ref); if (!p) return;
      var risk = S.stock[p.item].qty < reserved(p.item);
      if (risk && ITEMS[p.item].sup.length > 1) {
        var alt = ITEMS[p.item].sup.filter(function (s) { return s !== p.sup; })[0];
        var qty = Math.min(p.qty, Math.max(50, Math.ceil((reserved(p.item) - S.stock[p.item].qty) / 50) * 50));
        var amount = Math.round(qty * ITEMS[p.item].cost * SUP[alt].price * 1.1);
        decide('super', { text: 'Retard de ' + p.sup + ' : commande de secours chez ' + alt + ', ' + lc(ITEMS[p.item].name) + ' × ' + nf(qty) + ' (' + eur(amount) + ')', why: 'Sans secours, la production manquera de ce composant avant l’arrivée de ' + p.id + '.' + (amount > S.params.seuilAchat ? ' Montant au-dessus du seuil : validation humaine.' : ''), need: amount > S.params.seuilAchat ? 'n2' : undefined, key: 'alt-' + p.id, act: { type: 'createPO', args: { item: p.item, qty: qty, sup: alt, amount: amount, urgent: true } }, ref: p.id });
      } else log('super', 'décision', 'Retard de ' + p.sup + ' sur ' + p.id + ' absorbé par le stock', 'Le stock couvre les OF planifiés jusqu’à la nouvelle date d’arrivée.', { ref: p.id, lvl: 4 });
      replanned(e.t);
    }
  });
  if (S.t - S.plan.t >= 60) {
    var late = S.orders.filter(function (o) { return o.promised && o.promised < S.t && ['expédiée', 'livrée', 'facturée', 'payée', 'annulée'].indexOf(o.status) < 0; }).length;
    S.plan = { id: nid('P'), t: S.t };
    log('super', 'décision', 'Plan global ' + S.plan.id + ' publié', 'Charge : ligne 1 ' + Math.round(loadOf('L1') / 60) + ' h, ligne 2 ' + Math.round(loadOf('L2') / 60) + ' h ; ' + S.tasks.filter(function (t) { return t.status === 'ouverte'; }).length + ' décisions humaines en attente ; ' + late + ' commande(s) en retard.', { lvl: 4 });
    S.k.auto++; S.day.auto++; S.agents.super.dec++;
  }
};

/* ---------- Pas de simulation (1 minute) ---------- */
function vib(m) { return 1.1 + (100 - m.health) * 0.055 + (m.status === 'marche' ? 0.3 : 0); }
function temp(m) { return 38 + (100 - m.health) * 0.32 + (m.status === 'marche' ? 6 : 0); }
function matOK(p) {
  var b = PRODUCTS[p].bom;
  for (var it in b) if (S.stock[it].qty < b[it]) return false;
  return S.stock.PATE.qty > 0.05 && S.stock.AZOTE.qty > 1;
}
function cause(l, c) { S.k.down[c] = (S.k.down[c] || 0) + 1; S.day.down[c] = (S.day.down[c] || 0) + 1; S.lines[l].cause = c; }
function stepLine(l) {
  var ln = S.lines[l]; var ms = lineMachines(l); var b = ln.b;
  if (ln.isolated && S.t >= ln.isolated) { ln.isolated = 0; log('cyber', 'décision', 'Segment réseau de la ' + lineName(l) + ' rétabli', 'Analyse terminée : comptes réinitialisés, aucune modification de programme constatée.'); S.k.auto++; S.day.auto++; }
  ms.forEach(function (m) { if (m.pause && S.t >= m.pause) m.pause = 0; });
  if (!ln.of) {
    ln.state = ln.loto ? 'consignée' : 'en attente'; ln.cause = '';
    ms.forEach(function (m) { if (m.status === 'marche') m.status = 'attente'; });
    return;
  }
  var of = getOF(ln.of);
  if (!of || of.status === 'annulé') { ln.of = null; return; }
  b.plan++;
  var down = ms.filter(function (m) { return m.status === 'panne' || m.status === 'maintenance' || m.status === 'consignée' || m.status === 'arrêt'; })[0];
  var paused = ms.filter(function (m) { return m.pause; })[0];
  var stop = null;
  if (S.estop) stop = 'Arrêt général';
  else if (of.status === 'suspendu') stop = 'OF suspendu';
  else if (down) stop = down.status === 'panne' ? 'Panne ' + MD[down.id].name.toLowerCase() : down.status === 'arrêt' ? 'Machine arrêtée' : 'Maintenance';
  else if (paused) stop = paused.pauseWhy;
  else if (ln.held) stop = 'Lot retenu par la Qualité';
  else if (ln.co > 0) { ln.co--; stop = 'Changement de série'; }
  else if (!matOK(of.product)) stop = 'Manque matière';
  if (stop) {
    ln.state = stop === 'Changement de série' ? 'changement de série' : 'arrêt'; cause(l, stop);
    if (!ln.downAt && stop !== 'Changement de série') ln.downAt = S.t;
    ms.forEach(function (m) { if (m.status === 'marche') m.status = 'attente'; });
    return;
  }
  ln.downAt = 0; ln.state = 'marche'; ln.cause = '';
  ms.forEach(function (m) { m.status = 'marche'; m.run++; m.health = Math.max(0, m.health - m.wr * rf(0.6, 1.4)); });
  var rate = PRODUCTS[of.product].rate * ln.speed * rf(0.86, 1.0) * (ms.some(function (m) { return m.health < 30; }) ? 0.86 : 1);
  b.run++; b.ideal += PRODUCTS[of.product].rate; ln.acc += rate;
  var bom = PRODUCTS[of.product].bom;
  S.stock.PATE.qty = Math.max(0, S.stock.PATE.qty - 0.0045); S.stock.AZOTE.qty = Math.max(0, S.stock.AZOTE.qty - 0.35);
  while (ln.acc >= 1 && of.done < of.qty) {
    if (!matOK(of.product)) break;
    ln.acc -= 1;
    for (var it in bom) { S.stock[it].qty -= bom[it]; S.k.mat += bom[it] * ITEMS[it].cost; S.day.mat += bom[it] * ITEMS[it].cost; }
    var cms = S.machines[l + '-CMS']; cms.wear = Math.min(1, cms.wear + 1 / 5200);
    var pd = 0.006 + ln.drift * 0.04 + (cms.wear > 0.97 ? 0.02 : 0);
    var bad = ch(pd);
    of.done++; S.k.units++; S.day.units++; b.made++;
    if (bad) { of.bad++; S.k.bad++; S.day.bad++; } else { of.good++; b.good++; }
    ln.win.push(bad ? 1 : 0); if (ln.win.length > 150) ln.win.shift();
  }
  S.k.mach += 0.75; S.day.mach += 0.75;
  if (of.done >= of.qty) {
    of.status = 'contrôle'; of.end = S.t; ln.of = null; ln.acc = 0;
    var o = ord(of.order); if (o) { o.status = 'contrôle'; hist(o, 'Production terminée (' + nf(of.good) + ' bonnes, ' + nf(of.bad) + ' rebuts)'); }
    addMission('pf', l + 'OUT', 'QC', of.id);
  }
}
function stepMachines() {
  Object.keys(S.machines).forEach(function (id) {
    var m = S.machines[id];
    if (m.status === 'marche') {
      var hz = (m.health < 25 ? (25 - m.health) / 25 * 0.006 : 0) + 0.00003;
      if (ch(hz)) {
        m.status = 'panne'; m.downAt = S.t; m.fails++;
        log('maint', 'alerte', 'Panne : ' + mlabel(id), 'Arrêt détecté par l’automate ; état de santé avant panne ' + Math.round(m.health) + ' %.', { ref: id });
        S.esc.push({ from: 'maint', type: 'breakdown', ref: id, t: S.t });
      }
    }
    if (id === 'PAL') m.status = S.ships.some(function (s) { return s.status === 'chargement'; }) ? 'marche' : (m.status === 'marche' ? 'attente' : m.status);
    if (id === 'COMP' && m.status !== 'panne' && m.status !== 'maintenance' && m.status !== 'consignée') { m.status = 'marche'; m.run++; m.health = Math.max(0, m.health - m.wr * 0.5); }
  });
  S.mts.forEach(function (mt) {
    if (mt.status === 'en cours' && S.t >= mt.begin + mt.dur) {
      mt.status = 'terminée'; mt.end = S.t;
      var m = S.machines[mt.m]; m.health = rf(95, 100); m.status = 'attente'; m.lastMT = S.t;
      var d = MD[mt.m];
      if (d.line === 'L1' || d.line === 'L2') { var still = S.mts.some(function (x) { return x.status === 'consignée' && MD[x.m].line === d.line; }); if (!still) S.lines[d.line].loto = false; }
      if (mt.tech) { var p = staff(mt.tech); if (p) p.busy = null; }
      log('hse', 'décision', 'Déconsignation après l’intervention ' + mt.id + ' : ' + mlabel(mt.m), 'Fin d’intervention déclarée par ' + (mt.tech ? staff(mt.tech).name : 'le technicien') + ' ; contrôles de remise en service conformes.', { ref: mt.id });
      S.k.auto++; S.day.auto++;
      if (m.downAt) { replanned(m.downAt); m.downAt = 0; }
    }
  });
}
function stepFlows() {
  S.pos.forEach(function (p) {
    if (p.status === 'émise' && S.t - p.t >= 30) p.status = 'confirmée';
    if (p.status === 'confirmée' && S.t - p.t >= 60) {
      p.status = 'en transit';
      if (p.forceLate || ch(1 - SUP[p.sup].otd)) { var dl = p.forceLate || ri(2, 6) * 60; p.eta += dl; p.late = dl; log('achats', 'alerte', p.sup + ' annonce un retard de ' + Math.round(dl / 60) + ' h sur ' + p.id, 'Nouvelle arrivée prévue ' + fmt(p.eta) + ' ; impact analysé par le super-agent.', { ref: p.id }); S.esc.push({ from: 'achats', type: 'supplier', ref: p.id, t: S.t }); }
    }
    if (p.status === 'en transit' && S.t >= p.eta) p.status = 'à réceptionner';
  });
  S.ships.forEach(function (sh) {
    var o = ord(sh.order);
    if (sh.status === 'réservée' && sh.ready) { sh.status = 'chargement'; sh.load = S.t + 20; }
    if (sh.status === 'chargement' && S.t >= sh.load) {
      sh.status = 'expédiée'; sh.shipped = S.t; var c = CARRIERS[sh.carrier];
      sh.eta = S.t + Math.round(ri(180, 480) * c.speed);
      if (ch(c.risk)) { sh.delay = ri(2, 6) * 60; sh.eta += sh.delay; }
      o.status = 'expédiée'; o.shipped = S.t; hist(o, 'Expédiée avec ' + sh.carrier);
      S.k.cost.transport = (S.k.cost.transport || 0) + 180 * c.cost;
    }
    if (sh.status === 'expédiée' && sh.delay && !sh.delayLogged && S.t >= sh.shipped + 60) {
      sh.delayLogged = true;
      log('expe', 'alerte', sh.carrier + ' signale un retard de ' + Math.round(sh.delay / 60) + ' h sur ' + sh.id, 'Client ' + o.customer + ' prévenu automatiquement avec la nouvelle heure d’arrivée.', { ref: sh.id });
    }
    if (sh.status === 'expédiée' && S.t >= sh.eta) {
      sh.status = 'livrée'; sh.delivered = S.t;
      var ontime = S.t <= o.promised; o.delivered = S.t; if (o.status === 'expédiée') o.status = 'livrée'; hist(o, 'Livrée ' + (ontime ? 'à l’heure' : 'en retard'));
      S.otif.push(ontime ? 1 : 0); if (S.otif.length > 40) S.otif.shift();
      S.day.deliv++; if (ontime) S.day.otif++;
      if (ch(0.06)) S.rmas.push({ id: nid('RMA'), order: o.id, type: ontime ? 'défaut' : 'retard', status: 'nouvelle', t: S.t });
    }
  });
  S.invoices.forEach(function (inv) {
    if ((inv.status === 'émise' || inv.status === 'recouvrement') && S.t >= inv.payAt) {
      inv.status = 'payée'; inv.paid = S.t; S.k.cash += inv.amount; S.day.cash += inv.amount;
      var o = ord(inv.order); if (o) { o.status = 'payée'; hist(o, 'Paiement reçu'); }
    }
  });
}
function stepStaff() {
  var h = hourOf(S.t), mnt = S.t % 60;
  S.staff.forEach(function (p) {
    var on = onShift(p, S.t);
    if (!p.absent) p.present = on || !!p.extra || !!p.busy;
    if (p.extra && !on && mnt === 0 && (h === 6 || h === 14 || h === 22)) { p.extra = false; p.present = on || !!p.busy; }
  });
  if (mnt === 0 && (h === 6 || h === 14 || h === 22)) {
    S.staff.forEach(function (p) { if (p.absent && !onShift(p, S.t)) { p.absent = false; p.replReq = false; } });
    var incoming = S.staff.filter(function (p) { return onShift(p, S.t) && !p.absent && p.shift !== 'journée'; });
    if (incoming.length && ch(0.12)) { var p = pick(incoming); p.absent = true; p.present = false; p.replReq = false; log('equipes', 'alerte', 'Absence de ' + p.name + ' (' + p.role.toLowerCase() + ') au début du poste', 'Signalée par le système de badges ; remplacement en cours d’étude.', { ref: p.id }); }
  }
}
function stepEnergy() {
  var e = S.energy;
  var base = basePrice(S.t); if (e.spike && S.t < e.spikeUntil) base += e.spike; else e.spike = 0;
  e.price = base * (1 + Math.sin(S.t / 37) * 0.03);
  var kw = 72 + (S.machines.COMP.status === 'marche' ? 30 : 0) + (e.leak && !(e.leakFixAt && S.t >= e.leakFixAt) ? 8 : 0);
  Object.keys(S.machines).forEach(function (id) { var m = S.machines[id]; if (m.status === 'marche' && id !== 'COMP') kw += MD[id].kw; else if (m.status === 'attente') kw += MD[id].kw * 0.25; });
  S.amrs.forEach(function (r) { if (r.status === 'charge' && !(e.shed && r.bat > 35)) kw += 2.5; });
  if (e.shed) kw -= e.shed * 0.85;
  if (e.testShift && e.price > 180) kw -= 5;
  e.kw = Math.max(40, kw);
  S.k.kwh += e.kw / 60; S.day.kwh += e.kw / 60;
  var c = e.kw / 60 * e.price / 1000; S.k.energy += c; S.day.energy += c;
  e.hourKw += e.kw; e.hourN++;
  if (e.leak && e.leakFixAt && S.t >= e.leakFixAt) { e.leak = 0; e.leakFound = false; e.leakFixAt = 0; log('maint', 'décision', 'Fuite d’air comprimé réparée (raccord remplacé)', 'Débit du compresseur revenu à la normale.'); S.k.auto++; S.day.auto++; }
}
function randomEvents() {
  if (ch(1 / 172)) newOrder({});
  if (ch(1 / 1700)) driftLine(pick(['L1', 'L2']), rf(0.5, 1.0));
  if (ch(1 / 3200)) cyberAlert(pick(['L1', 'L2']));
  if (ch(1 / 2600)) nearMiss();
  if (ch(1 / 3000) && !S.energy.leak) leak();
  if (ch(1 / 1300) && !S.energy.spike) spike(ri(80, 140), ri(30, 70));
  if (ch(1 / 1500) && !S.zone) humanZone();
  if (S.zone && S.t >= S.zone.until) S.zone = null;
}
function newOrder(o) {
  var r = rnd(); var p = o.product || (r < 0.45 ? 'MC-100' : r < 0.8 ? 'MC-200' : 'CT-300');
  var qty = o.qty || (p === 'MC-100' ? ri(15, 60) * 10 : p === 'MC-200' ? ri(12, 45) * 10 : ri(8, 25) * 10);
  var urgent = o.urgent != null ? o.urgent : ch(0.12);
  var due = o.due || S.t + (urgent ? ri(10, 16) : ri(26, 70)) * 60;
  var c = o.customer || pick(CUSTOMERS);
  var ord1 = { id: nid('CMD'), customer: c, product: p, qty: qty, due: due, promised: null, prio: urgent ? 'urgente' : 'normale', status: 'reçue', channel: o.channel || pick(['e-mail', 'EDI', 'portail']), value: qty * PRODUCTS[p].price, created: S.t, of: null, hist: [], credit: o.credit != null ? o.credit : ch(0.04) };
  hist(ord1, 'Reçue par ' + ord1.channel + (o.human ? ' (saisie manuelle)' : ''));
  S.orders.push(ord1);
  log('ventes', 'événement', 'Nouvelle commande ' + ord1.id + (urgent ? ' urgente' : '') + ' reçue par ' + ord1.channel + ' : ' + nf(qty) + ' × ' + p + ' pour ' + c, 'Échéance demandée ' + fmt(due) + ' ; valeur ' + eur(ord1.value) + '.', { ref: ord1.id, toast: urgent });
  return ord1.id;
}
function driftLine(l, d) { S.lines[l].drift += d; }
function cyberAlert(l) {
  var c = { id: nid('CY'), line: l, src: pick(['un poste de la zone bureaux', 'une adresse externe via le VPN fournisseur', 'un compte de service inconnu']), status: 'nouvelle', t: S.t };
  S.cyber.push(c);
  log('cyber', 'alerte', 'Alerte cybersécurité ' + c.id + ' sur la ' + lineName(l), 'Connexion inhabituelle vers l’automate depuis ' + c.src + '.', { ref: c.id });
}
function nearMiss() {
  var list = [
    { text: 'chariot et robot mobile au croisement de l’allée centrale', cause: 'visibilité réduite au croisement', fix: 'miroir et marquage au sol renforcé' },
    { text: 'chute d’un carton à l’expédition', cause: 'palette mal filmée', fix: 'contrôle du filmage par le robot de palettisation' },
    { text: 'opérateur sans lunettes au poste de refusion', cause: 'lunettes indisponibles au poste', fix: 'distributeur d’EPI au poste' }
  ];
  var x = pick(list);
  var i = { id: nid('INC'), t: S.t, text: x.text, cause: x.cause, fix: x.fix, status: 'déclaré' };
  S.incidents.push(i);
  log('hse', 'alerte', 'Presque-accident déclaré : ' + x.text, 'Déclaré par un opérateur sur la tablette du poste.', { ref: i.id });
}
function leak() { S.energy.leak = 1; S.energy.leakSince = S.t; S.energy.leakLine = pick(['L1', 'L2']); }
function spike(add, dur) { S.energy.spike = add; S.energy.spikeUntil = S.t + dur; log('ener', 'alerte', 'Pic du prix de l’électricité : +' + add + ' €/MWh pendant ' + dur + ' min', 'Signal du fournisseur d’énergie.'); }
function humanZone() { var z = pick([{ name: 'ligne 1', x: 470, y: 186 }, { name: 'ligne 2', x: 470, y: 336 }, { name: 'magasin', x: 104, y: 258 }]); S.zone = { name: z.name, x: z.x, y: z.y, until: S.t + ri(10, 25), logged: false }; }

function hourly() {
  var t = S.t;
  ['L1', 'L2'].forEach(function (l) { var ln = S.lines[l]; ln.bk.push(ln.b); if (ln.bk.length > 8) ln.bk.shift(); ln.b = { plan: 0, run: 0, made: 0, ideal: 0, good: 0 }; });
  var k = kpis();
  var e = S.energy;
  S.hist.push({ t: t, otif: k.otif, trs: k.trs, aut: k.autonomy, kw: e.hourN ? e.hourKw / e.hourN : e.kw, price: e.price, units: S.k.units - S.lastUnits, late: k.late });
  S.lastUnits = S.k.units; e.hourKw = 0; e.hourN = 0;
  if (S.hist.length > 96) S.hist.shift();
}
function midnight() {
  var d = dayOf(S.t) - 1; S.reports.unshift(buildReport(d, true)); if (S.reports.length > 20) S.reports.pop(); prune();
  S.day = freshDay();
}
function freshDay() { return { units: 0, bad: 0, auto: 0, human: 0, refused: 0, kwh: 0, energy: 0, mat: 0, mach: 0, billed: 0, cash: 0, deliv: 0, otif: 0, down: {}, start: S ? S.t : 0 }; }

function quarter() {
  ['L1', 'L2'].forEach(function (l) {
    var ln = S.lines[l]; var w = ln.win.slice(-60);
    ln.spc.push({ t: S.t, p: w.length >= 20 ? w.filter(function (x) { return x; }).length / w.length : null });
    if (ln.spc.length > 64) ln.spc.shift();
  });
  S.ehist.push({ t: S.t, kw: S.energy.kw, price: S.energy.price, shed: S.energy.shed ? 1 : 0 });
  if (S.ehist.length > 96) S.ehist.shift();
}
function prune() {
  var lim = S.t - 3 * 1440;
  function cut(name, done, keep) {
    var a = S[name]; var old = a.filter(function (x) { return done(x) && (x.t || 0) < lim; });
    var extra = old.length - 0; if (a.length - extra < keep) extra = Math.max(0, a.length - keep);
    if (extra <= 0) return; var drop = {}; old.slice(0, extra).forEach(function (x) { drop[x.id] = 1; });
    S[name] = a.filter(function (x) { return !drop[x.id]; });
  }
  cut('orders', function (o) { return o.status === 'payée' || o.status === 'annulée'; }, 40);
  cut('ofs', function (o) { return o.status === 'terminé' || o.status === 'annulé'; }, 30);
  cut('pos', function (p) { return p.status === 'reçue' || p.status === 'annulée'; }, 30);
  cut('ships', function (x) { return x.status === 'livrée'; }, 30);
  cut('invoices', function (x) { return x.status === 'payée'; }, 30);
  cut('supinv', function (x) { return x.status === 'payée'; }, 30);
  cut('batches', function (x) { return x.status === 'payé'; }, 10);
  cut('mts', function (x) { return x.status === 'terminée' || x.status === 'annulée'; }, 20);
  cut('ncs', function (x) { return x.status === 'close'; }, 20);
  cut('rmas', function (x) { return x.status === 'close'; }, 20);
  cut('missions', function (x) { return x.status === 'faite'; }, 30);
}
function step() {
  S.t += 1;
  if (S.t % 15 === 0) quarter();
  if (S.t % 60 === 0) hourly();
  if (S.t % 1440 === 0) midnight();
  stepStaff(); stepEnergy();
  if (!S.estop) { stepLine('L1'); stepLine('L2'); } else { ['L1', 'L2'].forEach(function (l) { var ln = S.lines[l]; if (ln.of) { ln.b.plan++; cause(l, 'Arrêt général'); if (!ln.downAt) ln.downAt = S.t; } ln.state = 'arrêt'; ln.cause = 'Arrêt général'; }); }
  stepMachines(); stepFlows();
  S.amrs.forEach(stepAMR);
  randomEvents();
  AGENTS.forEach(function (a, i) { var ag = S.agents[a.id]; if (ag.level > 0 && (S.t + i) % a.every === 0) THINK[a.id](); });
}

/* ---------- Indicateurs ---------- */
function lineTRS(l) {
  var ln = S.lines[l]; var all = ln.bk.concat([ln.b]);
  var plan = sum(all, function (b) { return b.plan; }), run = sum(all, function (b) { return b.run; }), made = sum(all, function (b) { return b.made; }), ideal = sum(all, function (b) { return b.ideal; }), good = sum(all, function (b) { return b.good; });
  var A = plan ? run / plan : 0, P = ideal ? Math.min(1, made / ideal) : 0, Q = made ? good / made : 0;
  return { A: A, P: P, Q: Q, trs: A * P * Q, plan: plan };
}
function kpis() {
  var o = S.otif.length ? sum(S.otif, function (x) { return x; }) / S.otif.length : 1;
  var t1 = lineTRS('L1'), t2 = lineTRS('L2');
  var tot = t1.plan + t2.plan; var trs = tot ? (t1.trs * t1.plan + t2.trs * t2.plan) / tot : null;
  var dec = S.k.auto + S.k.human;
  var late = S.orders.filter(function (x) { return x.promised && x.promised < S.t && ['expédiée', 'livrée', 'facturée', 'payée', 'annulée'].indexOf(x.status) < 0; }).length;
  var u = S.day.units;
  return {
    otif: o, trs: trs, trs1: t1, trs2: t2, autonomy: dec ? S.k.auto / dec : 1, auto: S.k.auto, human: S.k.human, refused: S.k.refused,
    late: late, unitsDay: u, kwhUnit: u ? S.day.kwh / u : 0, costUnit: u ? (S.day.mat + S.day.mach + S.day.energy) / u : 0,
    replan: S.k.replanN ? S.k.replan / S.k.replanN : 0, openTasks: S.tasks.filter(function (x) { return x.status === 'ouverte'; }).length,
    wip: S.orders.filter(function (x) { return ['confirmée', 'planifiée', 'en production', 'contrôle', 'prête'].indexOf(x.status) >= 0; }).length,
    below: Object.keys(S.stock).filter(function (it) { return S.stock[it].qty < S.stock[it].rop; }).length,
    kw: S.energy.kw, price: S.energy.price, kwhDay: S.day.kwh, energyDay: S.day.energy
  };
}
function alarms() {
  var A = [];
  function add(key, sev, text, ref) { A.push({ key: key, sev: sev, text: text, ref: ref || '' }); }
  if (S.estop) add('estop', 'critique', 'Arrêt général actif : lignes et robots arrêtés');
  Object.keys(S.machines).forEach(function (id) { var m = S.machines[id]; if (m.status === 'panne') add('panne-' + id, 'critique', 'Panne : ' + mlabel(id), id); });
  S.cyber.forEach(function (c) { if (c.status === 'nouvelle' || c.status === 'analysée') add('cy-' + c.id, 'critique', 'Cybersécurité : connexion inhabituelle, ' + lineName(c.line), c.id); });
  ['L1', 'L2'].forEach(function (l) { var ln = S.lines[l]; if (ln.of && ln.state === 'arrêt' && ln.downAt && S.t - ln.downAt >= 10) add('stop-' + l, 'alerte', 'Ligne ' + l.slice(1) + ' à l’arrêt depuis ' + Math.round(S.t - ln.downAt) + ' min : ' + (ln.cause || '').toLowerCase(), l); });
  S.ofs.forEach(function (of) { if (of.waitMat && of.status === 'planifié' && !matOK(of.product)) add('mat-' + of.id, 'alerte', of.id + ' bloqué par un manque de matière', of.id); });
  Object.keys(S.stock).forEach(function (it) { var s = S.stock[it]; if (s.qty < s.rop * 0.4) add('stk-' + it, 'alerte', 'Stock bas : ' + lc(ITEMS[it].name) + ' (' + qtyTxt(s.qty, it) + ')', it); });
  S.pos.forEach(function (p) { if (p.late && p.status === 'en transit') add('late-' + p.id, 'info', 'Retard fournisseur : ' + p.id + ' (' + p.sup + ')', p.id); if (p.status === 'quarantaine') add('q-' + p.id, 'alerte', 'Lot en quarantaine : ' + p.id, p.id); });
  ['L1', 'L2'].forEach(function (l) { if (S.lines[l].nc) add('nc-' + l, 'alerte', 'Lot retenu par la Qualité, ' + lineName(l), l); if (S.lines[l].isolated) add('iso-' + l, 'info', 'Segment réseau isolé, ' + lineName(l) + ' en mode local', l); });
  S.amrs.forEach(function (r) { if (r.status === 'défaut') add('amr-' + r.id, 'alerte', r.id + ' en défaut', r.id); });
  if (S.energy.spike) add('spike', 'info', 'Pic du prix de l’électricité (' + Math.round(S.energy.price) + ' €/MWh)');
  if (S.zone) add('zone', 'info', 'Présence humaine en zone ' + S.zone.name + ' : robots ralentis');
  var late = S.orders.filter(function (x) { return x.promised && x.promised < S.t && ['expédiée', 'livrée', 'facturée', 'payée', 'annulée'].indexOf(x.status) < 0; });
  if (late.length) add('late', 'alerte', late.length + ' commande(s) en retard sur la date promise');
  var rank = { critique: 0, alerte: 1, info: 2 };
  A.sort(function (a, b) { return rank[a.sev] - rank[b.sev]; });
  A.forEach(function (a) { if (!S.alarmSince[a.key]) S.alarmSince[a.key] = S.t; a.since = S.alarmSince[a.key]; a.acked = !!(S.ack[a.key] && S.ack[a.key] >= a.since); });
  Object.keys(S.alarmSince).forEach(function (k) { if (!A.some(function (a) { return a.key === k; })) { delete S.alarmSince[k]; delete S.ack[k]; } });
  return A;
}
function buildReport(d, auto) {
  var src = auto ? S.day : S.day;
  var k = kpis();
  var dec = src.auto + src.human;
  var down = Object.keys(src.down).map(function (c) { return [c, src.down[c]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4);
  var from = auto ? (d - 1) * 1440 : src.start, to = S.t;
  var hl = S.log.filter(function (e) { return e.t >= from && e.t <= to && (e.kind === 'alerte' || e.kind === 'escalade' || e.kind === 'refus'); }).slice(-8).map(function (e) { return { t: e.t, agent: e.agent, text: e.text }; });
  var byAgent = AGENTS.map(function (a) { return { id: a.id, name: a.name, dec: 0, esc: 0 }; });
  S.log.forEach(function (e) { if (e.t < from || e.t > to) return; var x = find(byAgent, e.agent); if (!x) return; if (e.kind === 'décision') x.dec++; if (e.kind === 'escalade') x.esc++; });
  byAgent = byAgent.filter(function (x) { return x.dec + x.esc > 0; }).sort(function (a, b) { return (b.dec + b.esc) - (a.dec + a.esc); });
  var aut = dec ? src.auto / dec : 1;
  var cost = src.mat + src.mach + src.energy;
  var r = {
    id: 'R-J' + d + (auto ? '' : '-' + hh(S.t).replace(':', 'h')), day: d, t: S.t, auto: auto,
    title: auto ? 'Rapport de la journée J' + d : 'Point de situation, J' + dayOf(S.t) + ' ' + hh(S.t),
    k: { units: src.units, bad: src.bad, scrap: src.units ? src.bad / src.units : 0, otif: src.deliv ? src.otif / src.deliv : k.otif, deliv: src.deliv, trs: k.trs, autonomy: aut, auto: src.auto, human: src.human, refused: src.refused, kwh: src.kwh, energy: src.energy, costUnit: src.units ? cost / src.units : 0, billed: src.billed, cash: src.cash, late: k.late },
    down: down, highlights: hl, byAgent: byAgent.slice(0, 8),
    improvements: S.improvements.filter(function (i) { return i.status === 'proposée'; }).map(function (i) { return i.title; })
  };
  r.summary = 'Production de ' + nf(r.k.units) + ' pièces (' + pct(r.k.scrap) + ' de rebut), ' + r.k.deliv + ' livraison(s) avec un OTIF de ' + pct(r.k.otif) + '. Noésis a pris ' + nf(r.k.auto) + ' décisions seul et en a soumis ' + nf(r.k.human) + ' à un humain, soit ' + pct(aut) + ' d’autonomie ; le validateur a bloqué ' + nf(r.k.refused) + ' ordre(s). ' + (down.length ? 'Première cause d’arrêt : ' + down[0][0].toLowerCase() + ' (' + nf(down[0][1]) + ' min).' : 'Aucun arrêt notable.');
  return r;
}

/* ---------- Initialisation ---------- */
function init(seed) {
  seed = (seed == null ? 20261201 : seed) | 0;
  S = {
    v: 4, seed: seed, rng: seed, t: 6 * 60, speed: 5, running: true, mode: 'auto', estop: false,
    seq: { LOG: 0, T: 300, CMD: 1042, OF: 2204, PO: 5103, MT: 310, EXP: 7700, FAC: 9100, FF: 4400, NC: 410, RMA: 60, INC: 20, CY: 5, AM: 1, P: 4800, PAY: 30, MI: 900, OFN: 4 },
    params: { seuilAchat: 15000, seuilGeste: 400, rul: 10, pmax: 300, changeover: 20 },
    plan: { id: 'P-4800', t: 6 * 60 }, agents: {}, orders: [], ofs: [], pos: [], stock: {}, mts: [], ships: [], invoices: [], supinv: [], batches: [], ncs: [], rmas: [], incidents: [], cyber: [], improvements: [], missions: [], tasks: [], log: [], news: [], hist: [], reports: [], esc: [], need: {}, cool: {}, alarmSince: {}, otif: [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
    lines: {}, machines: {}, amrs: [], staff: [], zone: null, waste: 0, lastUnits: 0, batchDay: 0, supStats: {},
    energy: { price: 118, kw: 220, shed: 0, spike: 0, spikeUntil: 0, leak: 0, hourKw: 0, hourN: 0 }, ehist: [], ack: {},
    k: { auto: 0, human: 0, refused: 0, units: 0, bad: 0, mat: 0, mach: 0, energy: 0, kwh: 0, down: {}, replan: 0, replanN: 0, billed: 0, cash: 0, paidSup: 0, gestes: 0, partsCost: 0, shedMin: 0, cost: {} }
  };
  S.day = freshDay();
  Object.keys(SUP).forEach(function (s) { S.supStats[s] = { claims: 0 }; });
  AGENTS.forEach(function (a) { S.agents[a.id] = { level: a.lvl, dec: 0, esc: 0, ref: 0, last: '', lastT: 0 }; });
  MDEF.forEach(function (d) { S.machines[d.id] = { id: d.id, status: 'attente', health: rf(68, 94), wr: rf(0.011, 0.02), wear: rf(0.2, 0.6), calib: d.calib ? S.t + ri(8, 40) * 60 : null, run: ri(200, 900), fails: 0, pause: 0, downAt: 0 }; });
  S.machines['L2-FOUR'].health = 17; S.machines['L2-FOUR'].wr = 0.028;
  S.machines['L1-CMS'].wear = 0.885;
  S.machines['L1-TST'].calib = S.t + 200;
  ['L1', 'L2'].forEach(function (l) { S.lines[l] = { of: null, state: 'en attente', cause: '', co: 0, last: null, acc: 0, speed: 1, loto: false, isolated: 0, drift: 0.05, param: 0, nc: null, held: false, win: [], spc: [], downAt: 0, b: { plan: 0, run: 0, made: 0, ideal: 0, good: 0 }, bk: [] }; for (var i = 0; i < 6; i++) { var mdx = ri(50, 60); S.lines[l].bk.push({ plan: 60, run: ri(48, 56), made: mdx, ideal: 66, good: mdx - ri(0, 2) }); } });
  var stk = { 'PCB-A': 900, 'PCB-B': 1100, 'PCB-C': 262, 'KIT-A': 1400, 'KIT-B': 470, 'KIT-C': 700, 'BOI-S': 2600, 'BOI-L': 750, 'CON-2': 7400, 'CAB': 750, 'EMB': 3100, 'PATE': 18, 'AZOTE': 1400, 'BUSE': 6, 'ROUL': 8, 'COUR': 3, 'RES': 1, 'PINCE': 2 };
  Object.keys(ITEMS).forEach(function (it) { S.stock[it] = { qty: stk[it], rop: ITEMS[it].rop, roq: ITEMS[it].roq }; });
  STAFF.forEach(function (p) { S.staff.push({ id: p.id, name: p.name, role: p.role, skills: p.skills.slice(), shift: p.shift, present: onShift(p, S.t), absent: false, busy: null, extra: false }); });
  S.amrs = [
    { id: 'AMR-1', x: 168, y: 258, bat: 82, status: 'libre', path: [], mission: null },
    { id: 'AMR-2', x: 240, y: 258, bat: 64, status: 'libre', path: [], mission: null },
    { id: 'AMR-3', x: 120, y: 444, bat: 38, status: 'charge', path: [], mission: null },
    { id: 'AMR-4', x: 792, y: 186, bat: 91, status: 'libre', path: [], mission: null }
  ];
  function mk(id, c, p, q, dueH, st, pr, extra) {
    var o = { id: id, customer: c, product: p, qty: q, due: S.t + dueH * 60, promised: S.t + dueH * 60, prio: pr || 'normale', status: st, channel: pick(['e-mail', 'EDI', 'portail']), value: q * PRODUCTS[p].price, created: S.t - ri(8, 20) * 60, of: null, hist: [], credit: false };
    for (var k in extra) o[k] = extra[k];
    hist(o, 'Reçue par ' + o.channel); S.orders.push(o); return o;
  }
  mk('CMD-1031', 'Domora', 'MC-100', 400, -30, 'payée', null, { shipped: S.t - 2400, delivered: S.t - 2100 });
  mk('CMD-1033', 'Voltéo', 'MC-200', 250, -18, 'facturée', null, { shipped: S.t - 1400, delivered: S.t - 1150 });
  mk('CMD-1035', 'Aviora', 'CT-300', 120, -6, 'livrée', null, { shipped: S.t - 700, delivered: S.t - 420 });
  var o36 = mk('CMD-1036', 'Rail Nova', 'MC-100', 300, 5, 'expédiée', null, { shipped: S.t - 120 });
  var o38 = mk('CMD-1038', 'MediPulse', 'MC-100', 320, 10, 'en production');
  var o39 = mk('CMD-1039', 'Rail Nova', 'CT-300', 180, 16, 'en production');
  var o40 = mk('CMD-1040', 'Voltéo', 'MC-200', 260, 23, 'planifiée');
  var o41 = mk('CMD-1041', 'Domora', 'MC-100', 450, 31, 'planifiée');
  mk('CMD-1042', 'Aviora', 'CT-300', 150, 36, 'confirmée');
  S.ships.push({ id: 'EXP-7700', order: 'CMD-1036', status: 'expédiée', carrier: 'TransAlp', shipped: S.t - 120, eta: S.t + 170, ready: true });
  S.invoices.push({ id: 'FAC-9100', order: 'CMD-1033', customer: 'Voltéo', amount: 250 * 52, t: S.t - 900, due: S.t + 400, payAt: S.t + 300, status: 'émise' });
  S.invoices.push({ id: 'FAC-9099', order: 'CMD-1035', customer: 'Aviora', amount: 120 * 85, t: S.t - 420, due: S.t + 1000, payAt: S.t + 1100, status: 'émise' });
  ['CMD-1033', 'CMD-1035'].forEach(function (id) { ord(id).inv = id === 'CMD-1033' ? 'FAC-9100' : 'FAC-9099'; });
  ord('CMD-1036').inv = null;
  function of(id, o, line, done, st, seqn) { var f = { id: id, order: o.id, product: o.product, qty: o.qty, done: done, good: Math.max(0, done - Math.round(done * 0.012)), bad: Math.round(done * 0.012), line: line, status: st, prio: 0, due: o.promised, created: S.t - 300, kit: st === 'en cours', seqn: seqn, start: st === 'en cours' ? S.t - Math.round(done / PRODUCTS[o.product].rate) : null }; S.ofs.push(f); o.of = id; return f; }
  of('OF-2201', o38, 'L1', 128, 'en cours', 1); of('OF-2202', o39, 'L2', 27, 'en cours', 2); of('OF-2203', o40, 'L1', 0, 'planifié', 3); of('OF-2204', o41, 'L2', 0, 'planifié', 4);
  S.lines.L1.of = 'OF-2201'; S.lines.L1.last = 'MC-100'; S.lines.L2.of = 'OF-2202'; S.lines.L2.last = 'CT-300';
  S.missions.push({ id: 'MI-900', kind: 'kit', from: 'STOCK', to: 'L1', ref: 'OF-2203', status: 'en cours', amr: 'AMR-2', t: S.t - 3 });
  var a2 = S.amrs[1]; a2.status = 'mission'; a2.mission = 'MI-900'; a2.leg = 1; setPath(a2, 'L1');
  S.pos.push({ id: 'PO-5101', item: 'PCB-A', qty: 1500, sup: 'ElectroSource', amount: 9300, status: 'en transit', t: S.t - 450, eta: S.t + 150, urgent: false });
  S.pos.push({ id: 'PO-5102', item: 'CON-2', qty: 12000, sup: 'ConnecTek', amount: 4200, status: 'en transit', t: S.t - 60, eta: S.t + 320, urgent: false });
  S.pos.push({ id: 'PO-5103', item: 'EMB', qty: 5000, sup: 'PackPro', amount: 4500, status: 'reçue', t: S.t - 900, eta: S.t - 600, recv: 5000, rt: S.t - 600 });
  S.supinv.push({ id: 'FF-4398', po: 'PO-5097', sup: 'CompoNord', amount: 11480, status: 'rapprochée', t: S.t - 1500 });
  S.supinv.push({ id: 'FF-4399', po: 'PO-5099', sup: 'Plastika', amount: 6720, status: 'rapprochée', t: S.t - 1300 });
  S.supinv.push({ id: 'FF-4400', po: 'PO-5103', sup: 'PackPro', amount: 4500, status: 'à rapprocher', t: S.t - 590 });
  var b = { id: 'PAY-30', items: ['FF-4398', 'FF-4399'], total: 18200, t: S.t - 840, status: 'à valider' };
  S.batches.push(b); S.supinv[0].status = 'en lot'; S.supinv[1].status = 'en lot';
  makeTask({ agent: 'fin', kind: 'Validation', title: 'Lot de paiements fournisseurs PAY-30 : 2 factures, 18 200 €', why: 'Factures rapprochées hier ; le paiement fournisseur est toujours validé par un humain.', act: { type: 'payBatch', args: { id: 'PAY-30' } }, rej: { type: 'holdBatch', args: { id: 'PAY-30' } }, key: 'pay-PAY-30' });
  S.tasks[0].t = S.t - 840; S.k.human = 1; S.day.human = 0; S.agents.fin.esc = 1;
  newOrder({ customer: 'AgriSens', product: 'MC-200', qty: 300, urgent: true, due: S.t + 11 * 60, channel: 'e-mail' });
  S.news = [];
  var seedLog = [
    [-52, 'logi', 'décision', 'Mission kit pour OF-2203 : magasin vers ligne 1', 'Prochain OF de la ligne ; robot le plus proche disponible.'],
    [-47, 'expe', 'décision', 'Expédition EXP-7700 (CMD-1036) partie avec TransAlp', 'Chargement terminé par le robot de palettisation.'],
    [-40, 'prod', 'décision', 'Lancement de OF-2202 (180 × CT-300) sur la ligne 2, changement de série 20 min', 'Kit livré, matières disponibles ; programme CT-300 validé chargé.'],
    [-31, 'ener', 'décision', 'Fin de l’effacement de nuit, prix à 82 €/MWh', 'Recharge des robots terminée pendant les heures creuses.'],
    [-24, 'super', 'décision', 'Plan global P-4800 publié', 'Charge : ligne 1 7 h, ligne 2 9 h ; 1 décision humaine en attente ; 0 commande en retard.'],
    [-18, 'qual', 'décision', 'Lot OF-2199 libéré (0,9 % de rebut)', 'Contrôle final conforme.'],
    [-9, 'achats', 'décision', 'PO-5102 confirmée par ConnecTek, arrivée ' + fmt(S.t + 320), 'Accusé de réception fournisseur reçu par EDI.'],
    [-3, 'equipes', 'décision', 'Équipe du matin au complet : 4 personnes présentes', 'Badges enregistrés au début du poste.']
  ];
  seedLog.forEach(function (x) { var e = log(x[1], x[2], x[3], x[4], { lvl: 4 }); e.t = S.t + x[0]; S.k.auto++; S.agents[x[1]].dec++; });
  S.log.sort(function (a, b) { return a.t - b.t; });
  S.news = [];
  for (var h = 14; h >= 1; h--) S.hist.push({ t: S.t - h * 60, otif: 0.9 + rf(-0.03, 0.04), trs: 0.74 + rf(-0.05, 0.05), aut: 0.93 + rf(-0.02, 0.03), kw: 190 + rf(-25, 40), price: basePrice(S.t - h * 60) * rf(0.95, 1.05), units: ri(100, 150), late: 0 });
  ['L1', 'L2'].forEach(function (l) { for (var q = 40; q >= 1; q--) S.lines[l].spc.push({ t: S.t - q * 15, p: Math.max(0, 0.009 + rf(-0.007, 0.01)) }); for (var u = 0; u < 60; u++) S.lines[l].win.push(ch(0.01) ? 1 : 0); });
  for (var e = 48; e >= 1; e--) { var te = S.t - e * 15; S.ehist.push({ t: te, kw: (hourOf(te) >= 22 || hourOf(te) < 6 ? 150 : 205) + rf(-15, 25), price: basePrice(te) * rf(0.96, 1.04), shed: 0 }); }
  var r0 = { id: 'R-J0', day: 0, t: 0, auto: true, title: 'Rapport de la journée J0', k: { units: 2486, bad: 31, scrap: 0.0125, otif: 0.89, deliv: 9, trs: 0.76, autonomy: 0.94, auto: 612, human: 39, refused: 3, kwh: 4920, energy: 698, costUnit: 27.4, billed: 104120, cash: 86450, late: 1 }, down: [['Changement de série', 186], ['Panne four de refusion', 74], ['Manque matière', 41], ['Maintenance', 38]], highlights: [{ t: -900, agent: 'maint', text: 'Panne : Four de refusion (ligne 2)' }, { t: -700, agent: 'super', text: 'Commande urgente CMD-1030 priorisée sur la ligne 1' }, { t: -400, agent: 'achats', text: 'Achat de 1 200 kits composants B chez EuroCompo (16 790 €), validé par le superviseur' }], byAgent: [{ id: 'logi', name: 'Logistique interne', dec: 148, esc: 0 }, { id: 'prod', name: 'Production', dec: 96, esc: 1 }, { id: 'qual', name: 'Qualité', dec: 71, esc: 4 }, { id: 'super', name: 'Super-agent Noésis', dec: 30, esc: 6 }], improvements: [] };
  r0.summary = 'Production de 2 486 pièces (1,3 % de rebut), 9 livraisons avec un OTIF de 89 %. Noésis a pris 612 décisions seul et en a soumis 39 à un humain, soit 94 % d’autonomie ; le validateur a bloqué 3 ordres. Première cause d’arrêt : changement de série (186 min).';
  S.reports.push(r0);
  return S;
}

/* ---------- Actions humaines (interface, assistant) ---------- */
var HUMAN = {
  estop: { label: 'Arrêt général demandé', safety: true },
  rearm: { label: 'Réarmement après arrêt général', safety: true }
};
function human(type, args, label) {
  if (!ACT[type]) return { ok: false, why: 'action inconnue' };
  var c = null;
  if (type === 'startMachine') c = { type: 'startMachine', m: args.m };
  if (type === 'startOF') { var f0 = getOF(args.id); if (!f0) return { ok: false, why: 'OF introuvable' }; if (S.lines[f0.line].of) return { ok: false, why: lineName(f0.line) + ' déjà occupée par ' + S.lines[f0.line].of }; c = { type: 'startLine', line: f0.line, motion: true }; }
  if (type === 'adjustParam') c = { type: 'param', line: args.line, delta: args.delta };
  if (type === 'lineSpeed' && (args.speed < 0.8 || args.speed > 1.1)) return { ok: false, why: 'cadence hors limites (80 à 110 %)' };
  if (c) { var v = validate(c); if (!v.ok) { S.k.refused++; S.day.refused++; log('humain', 'refus', label || type, 'Validateur : ' + v.why + '.', { v: 'refusé' }); return { ok: false, why: v.why }; } }
  var r = run({ type: type, args: args || {} });
  log('humain', 'humain', label || (HUMAN[type] && HUMAN[type].label) || type, args && args.why ? args.why : 'Action du superviseur depuis l’application.', { ref: args && (args.id || args.m || args.line || args.mt) || '' });
  return { ok: true, result: r };
}
function resolveTask(id, ok, who) {
  var tk = find(S.tasks, id); if (!tk || tk.status !== 'ouverte') return { ok: false, why: 'tâche introuvable ou déjà traitée' };
  if (ok && tk.cmd) {
    var v = validate(tk.cmd);
    if (!v.ok) {
      tk.status = 'bloquée'; tk.done = S.t; tk.by = who || 'superviseur';
      S.k.refused++; S.day.refused++;
      log(tk.agent, 'refus', tk.title, 'Validateur, au moment de la validation humaine : ' + v.why + '. Ordre bloqué avant le terrain.', { v: 'refusé', ref: tk.id });
      return { ok: false, why: v.why };
    }
  }
  tk.status = ok ? 'validée' : 'refusée'; tk.done = S.t; tk.by = who || 'superviseur';
  if (ok && tk.act) run(tk.act);
  if (!ok && tk.rej) run(tk.rej);
  if (!ok && tk.key) S.cool[tk.key] = Math.max(S.cool[tk.key] || 0, S.t + 120);
  log('humain', 'humain', (ok ? 'Validé : ' : 'Refusé : ') + tk.title, 'Décision ' + (who === 'assistant' ? 'prise via l’assistant' : 'du superviseur') + ' sur la proposition de l’agent ' + agentName(tk.agent) + '.', { ref: tk.id });
  return { ok: true };
}
function agentName(id) { var a = find(AGENTS, id); return a ? a.name : id === 'humain' ? 'Superviseur' : id; }
function inject(kind) {
  var txt = '';
  if (kind === 'panne') {
    var cands = Object.keys(S.machines).filter(function (id) { var m = S.machines[id]; return (MD[id].line === 'L1' || MD[id].line === 'L2') && (m.status === 'marche' || m.status === 'attente'); });
    if (!cands.length) return 'Aucune machine disponible pour une panne.';
    var id = pick(cands); var m = S.machines[id]; m.status = 'panne'; m.downAt = S.t; m.fails++; m.health = Math.min(m.health, 22);
    log('maint', 'alerte', 'Panne : ' + mlabel(id), 'Imprévu déclenché depuis le panneau d’imprévus.', { ref: id }); txt = 'Panne déclenchée : ' + mlabel(id);
  } else if (kind === 'urgente') {
    var oid = newOrder({ urgent: true, due: S.t + ri(9, 12) * 60, qty: ri(20, 35) * 10, product: pick(['MC-100', 'MC-200']), channel: 'e-mail' }); txt = 'Commande urgente ' + oid + ' reçue';
  } else if (kind === 'fournisseur') {
    var p = S.pos.filter(function (x) { return x.status === 'en transit' || x.status === 'confirmée' || x.status === 'émise'; })[0];
    if (!p) { var pid = ACT.createPO({ item: 'KIT-A', qty: 1500, sup: 'CompoNord', amount: Math.round(1500 * 9.1 * 0.97) }); p = getPO(pid); p.status = 'en transit'; }
    var dl = 360; p.eta += dl; p.late = dl; if (p.status !== 'en transit') p.forceLate = 0;
    log('achats', 'alerte', p.sup + ' annonce un retard de 6 h sur ' + p.id, 'Imprévu déclenché depuis le panneau ; nouvelle arrivée ' + fmt(p.eta) + '.', { ref: p.id });
    S.esc.push({ from: 'achats', type: 'supplier', ref: p.id, t: S.t }); txt = 'Retard fournisseur sur ' + p.id;
  } else if (kind === 'lot') {
    var l = S.lines.L1.of ? 'L1' : 'L2'; S.lines[l].drift += 1.4; for (var i = 0; i < 40; i++) S.lines[l].win.push(i % 6 === 0 ? 1 : 0);
    txt = 'Dérive qualité injectée sur la ' + lineName(l);
  } else if (kind === 'absence') {
    var t = S.staff.filter(function (x) { return x.present && /maintenance/.test(x.role); })[0] || S.staff.filter(function (x) { return x.present; })[0];
    if (t) { ACT.absent({ id: t.id }); log('equipes', 'alerte', 'Absence de ' + t.name + ' (' + t.role.toLowerCase() + ')', 'Imprévu déclenché depuis le panneau.', { ref: t.id }); txt = 'Absence de ' + t.name; }
  } else if (kind === 'energie') { spike(150, 60); txt = 'Pic de prix de l’électricité pendant 60 min'; }
  else if (kind === 'reclamation') {
    var o = S.orders.filter(function (x) { return x.delivered; }).slice(-1)[0];
    if (o) { var r = { id: nid('RMA'), order: o.id, type: 'défaut', status: 'nouvelle', t: S.t }; S.rmas.push(r); log('sav', 'alerte', 'Réclamation ' + r.id + ' de ' + o.customer + ' sur ' + o.id, 'Imprévu déclenché depuis le panneau : défaut constaté à réception.', { ref: r.id }); txt = 'Réclamation de ' + o.customer; }
  } else if (kind === 'cyber') { cyberAlert(pick(['L1', 'L2'])); txt = 'Alerte de cybersécurité'; }
  else if (kind === 'incident') { nearMiss(); txt = 'Presque-accident déclaré'; }
  else if (kind === 'validateur') {
    var w = pick(['param', 'maint', 'line']);
    if (w === 'param') { var ll = pick(['L1', 'L2']); var dd = pick([14, -16, 22]); decide('meth', { text: 'Modifier de ' + (dd > 0 ? '+' : '') + dd + ' % la température du four, ' + lineName(ll), why: 'Ordre hors limites injecté pour tester le validateur.', cmd: { type: 'param', line: ll, delta: dd }, act: { type: 'adjustParam', args: { line: ll, delta: dd } } }); txt = 'Ordre hors limites envoyé : paramètre ' + (dd > 0 ? '+' : '') + dd + ' %'; }
    else if (w === 'maint') { var mm = pick(MDEF.filter(function (d) { return d.line === 'L1' || d.line === 'L2'; })).id; decide('maint', { text: 'Démarrer une intervention sans consignation : ' + mlabel(mm), why: 'Ordre injecté sans consignation préalable pour tester le validateur.', cmd: { type: 'startMaint', mt: 'test' }, act: { type: 'noop' } }); txt = 'Ordre envoyé : intervention sans consignation'; }
    else { var lz = pick(['L1', 'L2']); var saved = S.lines[lz].loto; S.lines[lz].loto = true; decide('prod', { text: 'Relancer la ' + lineName(lz) + ' pendant une consignation', why: 'Ordre injecté pendant une consignation simulée pour tester le validateur.', cmd: { type: 'startLine', line: lz, motion: true }, act: { type: 'noop' } }); S.lines[lz].loto = saved; txt = 'Ordre envoyé : relance d’une ligne consignée'; }
  }
  S.injected = (S.injected || 0) + 1;
  if (txt) { S.injHist = S.injHist || []; S.injHist.unshift({ t: S.t, kind: kind, txt: txt }); if (S.injHist.length > 12) S.injHist.pop(); }
  return txt;
}

/* ---------- API ---------- */
N.PRODUCTS = PRODUCTS; N.ITEMS = ITEMS; N.SUP = SUP; N.CUSTOMERS = CUSTOMERS; N.CARRIERS = CARRIERS; N.MDEF = MDEF; N.MD = MD; N.AGENTS = AGENTS; N.NODES = NODES; N.AISLE = AISLE;
N.init = init;
N.load = function (st) { if (st && st.v === 4 && st.machines && st.lines) { S = st; return true; } return false; };
N.state = function () { return S; };
N.advance = function (min) { var n = Math.floor(min); for (var i = 0; i < n; i++) step(); };
N.tick = function (sec) { if (!S.running) return; S.carry = (S.carry || 0) + sec * S.speed; var n = Math.floor(S.carry); if (n > 0) { S.carry -= n; for (var i = 0; i < Math.min(n, 240); i++) step(); } };
N.human = human; N.resolve = resolveTask; N.inject = inject; N.kpis = kpis; N.alarms = alarms; N.validate = validate;
N.report = function () { return buildReport(dayOf(S.t), false); };
N.makeReport = function (who) { var r = buildReport(dayOf(S.t), false); S.reports.unshift(r); if (S.reports.length > 20) S.reports.pop(); log(who === 'assistant' ? 'super' : 'humain', who === 'assistant' ? 'décision' : 'humain', 'Point de situation ' + r.id + ' généré', who === 'assistant' ? 'Demandé via l’assistant.' : 'Demandé par le superviseur.', { ref: r.id }); return r; };
N.ack = function (key) { var A = alarms(); A.forEach(function (a) { if (key === 'all' || a.key === key) S.ack[a.key] = S.t; }); };
N.fmt = fmt; N.hh = hh; N.dayOf = dayOf; N.eur = eur; N.pct = pct; N.nf = nf; N.lineName = lineName; N.mlabel = mlabel; N.where = where; N.agentName = agentName;
N.vib = vib; N.temp = temp; N.rul = function (m) { return m.health / (m.wr * 60); }; N.loadOf = loadOf; N.queue = queue; N.projected = projected; N.reserved = reserved; N.inTransit = inTransit; N.supScore = supScore; N.lineTRS = lineTRS; N.qtyTxt = qtyTxt; N.newOrder = function (o) { o.human = true; var id = newOrder(o); log('humain', 'humain', 'Commande ' + id + ' saisie par le superviseur', 'Saisie manuelle depuis l’application.', { ref: id }); return id; };
N.setLevel = function (a, l) { if (S.agents[a]) { S.agents[a].level = clamp(l | 0, 0, 4); log('humain', 'humain', 'Niveau d’autonomie de ' + agentName(a) + ' réglé sur N' + S.agents[a].level, 'Réglage du superviseur.'); } };
N.setMode = function (m) { if (['auto', 'supervise', 'manuel'].indexOf(m) >= 0 && S.mode !== m) { S.mode = m; log('humain', 'humain', 'Mode ' + (m === 'auto' ? 'autonome' : m === 'supervise' ? 'supervisé' : 'manuel') + ' activé', m === 'manuel' ? 'Les agents ne font plus que des propositions.' : m === 'supervise' ? 'Les agents agissent et préviennent ; plafond N3.' : 'Chaque agent agit selon son niveau.'); } };
N.setParam = function (k, v) { if (S.params[k] != null && isFinite(v)) { S.params[k] = +v; log('humain', 'humain', 'Paramètre « ' + k + ' » réglé sur ' + v, 'Réglage du superviseur.'); } };
})();
