# RED OR BLUE — The Survival Game

> *"One choice. One consequence. Everyone's fate."*

**🎮 Jouer en ligne : [https://redorblue10-oacg.vercel.app/](https://redorblue10-oacg.vercel.app/)**

*(Note : le serveur temps réel hébergé sur Render Free se met en veille après 15 min d'inactivité — la première connexion peut prendre ~30 à 50 secondes pour se réveiller.)*

Jeu psychologique multijoueur en temps réel pour **5 à 21 joueurs**, conçu avec une direction artistique sombre, futuriste et minimaliste.

## Règles du jeu

Chaque manche, tous les joueurs survivants votent secrètement entre **RED** et **BLUE** (un seul vote définitif par manche). À la fin du compte à rebours (ou dès que tout le monde a voté), tous les votes sont révélés simultanément :

1. **Unanimité RED** — Tous les joueurs votants choisissent `RED` : tous les joueurs `RED` survivent.
2. **Victoire collective** — La majorité stricte (`> 50%`) choisit `BLUE` : **tous les joueurs votants survivent**, indépendamment de leur choix (`RED` ou `BLUE`).
3. **Majorité RED (ou égalité) + au moins un BLUE** — Tous les joueurs `RED` survivent. Tous les joueurs `BLUE` sont éliminés.

*(Tout joueur qui ne vote pas avant la fin du compte à rebours est éliminé pour abstention.)*

## Architecture

```text
RedorBlue/
├── shared/
│   └── types.ts               # Contrats TypeScript partagés, constantes et événements Socket.IO
├── server/
│   └── src/
│       ├── index.ts           # Serveur Express + Socket.IO + service statique prod
│       ├── config.ts          # Configuration & résolution de chemins dev/prod
│       ├── db/database.ts     # Base SQLite (node:sqlite) : games, players, rounds, votes
│       ├── game/
│       │   ├── rules.ts       # Moteur de règles pur côté serveur (scénarios 1, 2, 3, égalités, timeouts)
│       │   ├── rules.test.ts  # Tests unitaires des règles
│       │   ├── playerManager.ts
│       │   ├── voteManager.ts
│       │   └── roomManager.ts # Gestion des salles, phases, timers et reconnexions
│       ├── socket/handlers.ts # Handlers Socket.IO validés côté serveur
│       └── routes/api.ts      # API REST (/api/health, /api/rooms/:code, /api/history)
└── client/
    └── src/
        ├── App.tsx            # Orchestration temps réel, reconnexion & ambiance dynamique
        ├── lib/
        │   ├── socket.ts      # Client Socket.IO + sessionStorage
        │   ├── sound.ts       # Moteur audio procédural Web Audio API (mutable)
        │   └── utils.ts
        ├── components/        # AmbientBackground, Header, RulesModal, JoinCreateModal, CountdownOverlay, PlayerAvatar, Toast
        └── screens/           # HomeScreen, LobbyScreen, VotingScreen, RevealResultsScreen, EndScreen
```

## Démarrage rapide

Prérequis : **Node.js 22+** (utilise `node:sqlite` nativement, sans compilation C++).

```bash
# 1. Installer les dépendances (racine, server, client)
npm run install:all

# 2. Lancer en développement (backend :3001 + frontend :5173 avec proxy)
npm run dev

# 3. Tester les règles du jeu
npm run test:rules

# 4. Build et lancement en production (port unique :3001)
npm run build
npm run start
```

## Sécurité et intégrité

- Toute la logique décisionnelle s'exécute exclusivement **côté serveur**.
- Votes secrets : les autres joueurs ne reçoivent que `hasVoted: boolean` pendant la phase de vote.
- Double protection anti-vote multiple (mémoire + contrainte `UNIQUE(game_id, round_number, player_id)` dans SQLite).
- Validation stricte : minimum 5 joueurs pour démarrer, maximum 21 joueurs par salle, votes bloqués après la fin du chrono, actions d'hôte réservées à l'administrateur de la salle.
- Reconnexion transparente via `sessionToken` stocké en `sessionStorage`.
