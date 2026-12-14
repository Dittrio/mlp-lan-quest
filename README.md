# LAN Quest ⚔️

Jeu multijoueur de table façon *Game Master* pour un événement LAN de 18 joueurs.
Le MJ orchestre la partie depuis son écran ; les joueurs jouent depuis leur navigateur ; une vue « télé » affiche le spectacle pour toute la salle.
J'avais accompagné le jeu également de modèle 3D libre d'accès sur Internet afin de donner un aspect physique durant la LAN

## Vue d'ensemble

Trois interfaces, un seul serveur :

| Vue | URL | Usage |
|-----|-----|-------|
| **Joueurs** | `http://<ip>:3000/` | Chaque joueur rejoint avec un pseudo et une classe, choisit ses actions |
| **MJ** | `http://<ip>:3000/mj` | Tableau de bord complet du Maître du Jeu (mot de passe requis) |
| **Télé** | `http://<ip>:3000/tv` | Affichage public à projeter (classement, combat, annonces) |

- **Front** : React + Vite (build statique dans `dist/`)
- **Serveur** : Node.js + Express + Socket.io (`server.cjs`), temps réel
- **Tests** : Vitest (moteur de jeu)
- **Persistance** : état sauvegardé sur disque (`game-state.json`) — la partie survit à un redémarrage

## Démarrage rapide

### Prérequis
- [Node.js](https://nodejs.org) (version LTS)

### Développement
```bash
npm install        # installe les dépendances
npm run dev        # serveur de dev Vite (front uniquement)
npm test           # lance les tests du moteur
```

### Production (jour de la LAN)
```bash
npm install
npm run serve      # build + démarre le serveur sur le port 3000
```
Puis ouvrir les trois URL affichées dans la console.

Sous Windows, `LANCER.bat` fait tout automatiquement (double-clic).

## Structure

```
src/
  App.jsx            # interface MJ (tableau de bord principal)
  Root.jsx           # routage /mj, /tv, ou joueur selon l'URL
  main.jsx           # point d'entrée React
  components/        # PlayerView, PublicView, VotePanel, CeremonyScreen, etc.
  data/              # données du jeu : classes, événements, quêtes, phases, objets, lore
  lib/               # moteur de résolution (resolveTurn), init, picker d'événements…
server.cjs           # serveur Express + Socket.io
vite.config.js       # config de build (bundle unique inliné)
```

## Mécaniques principales

- **7 phases** de combat avec monstres, boss et boss final (Tiamat)
- **22 classes** avec initiative, **6 équipes** de 3 joueurs
- **Système de gloire** par joueur et par équipe (source du classement)
- **Objets** : Dague, Ciblage prioritaire, Bombe (dégâts différés), Glaçon (gel / anti-feu), Potion de Rage (sabotage)
- **Événements** aléatoires (brouillard, fièvre, d20, carapace bleue, ordre inversé…)
- **Quêtes** par équipe (certaines auto-validées, d'autres arbitrées par le MJ)
- **Trahisons** secrètes à exposition progressive (anonyme → indice d'équipe → démasquage public)
- **Votes** interactifs (les joueurs votent, majorité l'emporte)
- **Cérémonie finale** avec prix et podium

## Notes

- Le fichier `game-state.json` est généré au runtime et n'est **pas** versionné (voir `.gitignore`).
- `server.cjs` utilise l'extension `.cjs` (CommonJS) pour coexister avec le front en ES modules.
- Version du code : celle utilisée lors de la LAN (fin septembre 2026), avec toutes les corrections (sélecteurs objets, recyclage des événements, gloire d'équipe après trahison, masquage des logs sensibles…). 42 tests passent.
