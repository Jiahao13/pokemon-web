# Pokémon web — Kanto / Johto / Hoenn / Sinnoh (design)

## Intent
Fan game RPG jouable dans le navigateur, hébergé sur GitHub Pages, avec les régions des générations 1 à 4 reliées en un seul monde. Projet perso, non commercial.

## Goals
- Monde continu Kanto → Johto → Hoenn → Sinnoh (routes, ports).
- Boucle complète : exploration, combats au tour par tour (table des types), capture, équipe, sauvegarde.
- Déploiement automatique sur GitHub Pages.
- Construit par étapes : moteur d'abord, puis une région à la fois.

## Non-goals
Multijoueur, échanges, concours, mobile natif (au départ).

## Anti-goals
Aucun asset Nintendo extrait de jeux dans le dépôt (risque DMCA).

## Constraints
Site 100 % statique, sauvegarde via `localStorage`. Pas de serveur.

## Approaches
1. **TypeScript + Phaser 3 + Vite, cartes Tiled (choisi, recommandé)** : moteur 2D mûr, bon outillage pour les cartes en tuiles.
2. Canvas/JS maison : plus de contrôle, mais beaucoup plus de travail.
3. Moteur existant (ex. Godot web) : export lourd, intégration GitHub Pages moins simple.

## Decisions (calls de Claude, validés par « go »)
- Données Pokémon/capacités/types générées depuis PokeAPI au build, filtrées gen 1–4.
- Sprites : placeholders ou chargés depuis PokeAPI ; remplaçables par des assets perso.
- Étapes : (1) moteur, (2) Kanto complet, (3) Johto, (4) Hoenn, (5) Sinnoh.

## Left to the builder
Choix des tilesets libres, format des sauvegardes, architecture des scènes.
