// Fait tourner le moteur Noésis en ligne de commande, sans navigateur.
// Usage : node outils/simuler.js [jours] [graine]
// Exemple : node outils/simuler.js 5 20261201
// Le script s'arrête avec le code 1 si le moteur lève une erreur : il sert aussi de test rapide.
'use strict';
global.window = global;
require('../sim.js');
const N = window.Noesis;

const jours = Math.max(1, parseInt(process.argv[2] || '3', 10));
const graine = parseInt(process.argv[3] || '20261201', 10);
N.init(graine);

// Un superviseur fictif valide les tâches en attente depuis plus de 20 minutes.
function superviseur() {
  const S = N.state();
  S.tasks.filter(t => t.status === 'ouverte' && S.t - t.t > 20).forEach(t => N.resolve(t.id, true));
}

try {
  for (let m = 0; m < jours * 1440; m++) {
    N.advance(1);
    if (m % 30 === 0) superviseur();
  }
} catch (e) {
  console.error('Erreur du moteur à ' + N.fmt(N.state().t) + ' :', e);
  process.exit(1);
}

const S = N.state();
const k = N.kpis();
console.log('Simulation de ' + jours + ' jour(s), graine ' + graine + ', arrêt à ' + N.fmt(S.t));
S.reports.slice().reverse().forEach(r => console.log('\n' + r.title + '\n' + r.summary));
console.log('\nIndicateurs à la fin');
console.log('  Livraisons à l’heure (OTIF) : ' + N.pct(k.otif));
console.log('  Efficacité des lignes (TRS) : ' + (k.trs == null ? '—' : N.pct(k.trs)));
console.log('  Décisions prises seules     : ' + N.pct(k.autonomy) + ' (' + N.nf(k.auto) + ' autonomes, ' + N.nf(k.human) + ' humaines)');
console.log('  Ordres bloqués (validateur) : ' + N.nf(k.refused));
console.log('  Pièces produites            : ' + N.nf(S.k.units));
