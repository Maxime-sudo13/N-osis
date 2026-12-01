# Noésis

**Système multi-agents de pilotage d’usine, conçu par INDUSTRIAL AI ROBOTICS.**

Noésis pilote une usine d’assemblage électronique simulée. Un super-agent et dix-neuf agents de secteur prennent seuls les décisions courantes : commandes, planification, achats, production, qualité, maintenance, énergie, logistique, finance. Ils soumettent à un humain celles qui engagent la sécurité, les personnes, un montant au-delà d’un seuil ou un litige. L’application montre chaque décision avec sa raison et permet de piloter l’usine entièrement à la main.

> Démonstrateur : toutes les données (commandes, machines, robots, personnes, décisions) sont générées par le moteur de simulation.

## Lancer l’application

Aucune installation, aucune dépendance.

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

L’application fonctionne aussi en ouvrant directement `index.html`, ou sur GitHub Pages (Settings, Pages, branche `main`, dossier racine).

## Ce que l’on peut faire

| Vue | Contenu |
| --- | --- |
| Vue d’ensemble | Plan de l’usine en temps réel (machines, robots mobiles, zones, alarmes), indicateurs clés, décisions à prendre, fil des décisions, tendance sur 24 h |
| Tâches | Les décisions qui reviennent à un humain : valider ou refuser, confirmer une consignation sur place |
| Agents | Les 20 agents, leur activité et leur niveau d’autonomie de N0 à N4, réglable un par un |
| Imprévus | Dix événements à déclencher (panne, commande urgente, retard fournisseur, dérive qualité, cyberattaque…) et un scénario de démonstration |
| Assistant | Questions et ordres en français, à l’écrit ou à la voix |
| Commandes, Production, Stocks et achats, Qualité, Logistique, Maintenance, Énergie, Équipes | Chaque métier avec ses données et ses commandes manuelles |
| Sécurité, Finance | Validateur, consignations, incidents, cybersécurité ; facturation, coûts, paiements |
| Rapports, Journal | Rapport automatique chaque nuit, point de situation à la demande, journal complet exportable en CSV |
| Paramètres | Vitesse, seuils de décision, graine de simulation, sauvegarde et chargement de l’état |

En haut de l’écran, toujours visibles : l’horloge simulée, la pause, la vitesse, le mode de pilotage (autonome, supervisé, manuel) et l’arrêt général.

## Comment une décision est prise

1. Un agent observe l’usine à son rythme (toutes les 2 à 360 minutes simulées selon son métier) et formule une décision avec sa raison.
2. Si la décision commande un équipement, le **validateur** la contrôle avant qu’elle n’atteigne le terrain. Un ordre refusé est bloqué et écrit au journal.
3. Le **niveau d’autonomie** de l’agent, plafonné par le mode de pilotage, décide de la suite : l’agent agit seul (N3, N4) ou crée une tâche pour un humain (N1, N2). Certaines décisions sont toujours humaines, quel que soit le niveau.
4. Tout est tracé : heure, agent, décision, raison, niveau, verdict du validateur, identifiant de trace, plan en vigueur.

**Règles du validateur**

- Aucune commande de mouvement pendant un arrêt général.
- Pas de relance d’une ligne consignée ou dont une machine est en panne.
- Pas d’intervention sans consignation confirmée sur place par une personne.
- Toute modification d’un paramètre de procédé limitée à ±10 %.
- Robots mobiles ralentis de moitié quand une personne est dans leur zone.
- Personnes, paiements, litiges et cybersécurité : décision humaine.

La confirmation d’une consignation et le réarmement après un arrêt général se font uniquement par bouton, jamais par l’assistant. L’arrêt général est un arrêt logiciel : dans une vraie usine, l’arrêt d’urgence câblé reste indépendant de l’IA et prioritaire.

## Les agents

| Pôle | Agents |
| --- | --- |
| Direction | Super-agent Noésis : plan global, arbitrage entre pôles, escalade |
| Client | Ventes et ADV, Planification, Expédition et transport, SAV et retours |
| Matière | Achats, Réception, Stockage, Logistique interne, Production, Qualité |
| Technique | Maintenance, Méthodes, Outillage et métrologie, Énergie et utilités |
| Pilotage | HSE et sûreté, Équipes et compétences, Finance et coûts, IT/OT et cybersécurité, Amélioration continue |

## Architecture

| Fichier | Rôle |
| --- | --- |
| `sim.js` | Moteur de simulation à pas d’une minute, sans dépendance au navigateur. Il expose l’API `window.Noesis` : `init`, `advance`, `tick`, `human`, `resolve`, `inject`, `kpis`, `alarms`… |
| `ui.js` | Interface : vues, plan synoptique en SVG, graphiques, notifications, assistant |
| `index.html` | Structure de la page et styles (IHM haute performance inspirée de la norme ISA-101 : l’usine reste grise au repos, la couleur signale l’anormal) |
| `outils/simuler.js` | Fait tourner le moteur en ligne de commande, sert aussi de test rapide |

La simulation est déterministe : une même graine rejoue la même journée, ce qui permet de répéter une démonstration.

## Tester le moteur sans navigateur

```bash
node outils/simuler.js 5 20261201
```

Le script simule cinq jours, valide automatiquement les tâches en attente, affiche les rapports de chaque journée et les indicateurs finaux. Il s’arrête avec le code 1 si le moteur lève une erreur.

## Fonctions IA

Publiée comme artefact dans Claude, l’application utilise Claude pour l’assistant (avec des outils qui lisent et pilotent l’usine), la rédaction des rapports, la lecture à voix haute et la dictée. Ailleurs (fichier local, GitHub Pages), ces fonctions se désactivent proprement : l’assistant passe en mode local et comprend des commandes simples (« où en est l’usine », « passe en mode manuel », « déclenche une panne », « fais le point »…).

---

Noésis, INDUSTRIAL AI ROBOTICS.
