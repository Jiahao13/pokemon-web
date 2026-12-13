# Pokémon web — Étape 1 : le moteur — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un jeu jouable dans le navigateur, déployé sur GitHub Pages : se déplacer sur une carte de test, rencontrer des Pokémon sauvages, les combattre (règles gen 4), les capturer, sauvegarder/charger.

**Architecture:** La logique de jeu (types, dégâts, combat, capture, sauvegarde, déplacement) est du TypeScript pur, sans Phaser, donc testable avec Vitest. Phaser 3 ne sert qu'à l'affichage et aux entrées (scènes fines qui appellent la logique). Les données Pokémon sont générées depuis PokeAPI par un script et servies en JSON statique.

**Tech Stack:** TypeScript, Vite, Phaser 3, Vitest, GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-13-pokemon-web-gen1-4-design.md`

## Global Constraints

- Site 100 % statique, sauvegarde via `localStorage`, pas de serveur.
- Aucun asset Nintendo extrait de jeux dans le dépôt : sprites placeholders (formes colorées) ou images PokeAPI chargées à l'exécution.
- Pokémon limités aux numéros 1 à 493 (gen 1–4) ; 17 types (Sombre et Acier inclus, pas Fée).
- Règles de combat de la génération 4.
- Le site est servi sous `/pokemon-web/` : tout chemin d'asset passe par `import.meta.env.BASE_URL`.
- Branche `main`, commits fréquents, un commit par tâche.

## Review Focus

- Sauvegarde corrompue ou d'une version inconnue : le jeu démarre une nouvelle partie, sans planter.
- Équipe pleine (6) à la capture : le Pokémon va dans une boîte, il n'est pas perdu.
- Toute l'équipe K.O. : retour au dernier centre, équipe soignée, pas de blocage.
- Capacité sans PP : le combat bascule sur Lutte (Struggle) quand aucune capacité n'est utilisable.
- Déplacement hors de la carte ou dans un obstacle : on reste en place.
- Chemins d'assets sous `/pokemon-web/` : aucun 404 après déploiement.

---

## File Structure

```
package.json, tsconfig.json, vite.config.ts, index.html
.github/workflows/deploy.yml
scripts/build-data.ts            # PokeAPI -> public/data/*.json
src/main.ts                      # config Phaser, enregistre les scènes
src/core/types.ts                # PokemonType, Stats, Move, Species, Mon
src/core/typeChart.ts            # efficacité des types
src/core/stats.ts                # calcStat, createMon
src/core/damage.ts               # formule de dégâts gen 4
src/core/battle.ts               # état et tours de combat
src/core/capture.ts              # probabilité de capture
src/core/save.ts                 # sérialisation + versionnage
src/core/grid.ts                 # déplacement, collisions, warps
src/core/encounters.ts           # rencontres en hautes herbes
src/data/pokedex.ts              # chargement/validation des JSON
src/scenes/{Boot,Overworld,Battle}Scene.ts
public/data/{species,moves}.json
public/maps/test-map.json
tests/core/*.test.ts
```

---

### Task 1: Squelette, CI et déploiement GitHub Pages

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/scenes/BootScene.ts`, `.github/workflows/deploy.yml`, `.gitignore`
- Test: `tests/smoke.test.ts`

**Interfaces:**
- Produces: scripts npm `dev`, `build`, `test`, `data` ; `vite.config.ts` avec `base: '/pokemon-web/'` ; `BootScene` (clé `'boot'`) affichant un titre.

- [ ] **Step 1: Initialiser** `npm init`, installer `phaser`, `typescript`, `vite`, `vitest`, `tsx` ; ajouter `.gitignore` (`node_modules`, `dist`).
- [ ] **Step 2: Test** `tests/smoke.test.ts` : `expect(1 + 1).toBe(2)`. Lancer `npx vitest run` → PASS (prouve que Vitest tourne).
- [ ] **Step 3: Implémenter** `src/main.ts` : `new Phaser.Game({ type: Phaser.AUTO, width: 480, height: 320, pixelArt: true, scene: [BootScene] })`. `BootScene.create()` écrit « Pokémon Web » au centre.
- [ ] **Step 4: Workflow** `deploy.yml` : sur push `main`, `npm ci && npm test && npm run build`, puis `actions/upload-pages-artifact` (`dist`) et `actions/deploy-pages`. Permissions `pages: write`, `id-token: write`.
- [ ] **Step 5: Vérifier** `npm run build` réussit et `dist/index.html` référence des chemins commençant par `/pokemon-web/`.
- [ ] **Step 6: Commit, push, activer Pages** : `gh api -X POST repos/Jiahao13/pokemon-web/pages -f build_type=workflow`, puis attendre la fin du workflow (`gh run watch`) et ouvrir `https://jiahao13.github.io/pokemon-web/`. Attendu : le titre s'affiche.

---

### Task 2: Types et table d'efficacité (gen 4)

**Files:**
- Create: `src/core/types.ts`, `src/core/typeChart.ts`
- Test: `tests/core/typeChart.test.ts`

**Interfaces:**
- Produces: `type PokemonType` (17 valeurs : `normal`, `fire`, `water`, `electric`, `grass`, `ice`, `fighting`, `poison`, `ground`, `flying`, `psychic`, `bug`, `rock`, `ghost`, `dragon`, `dark`, `steel`) ; `typeEffectiveness(attack: PokemonType, defenders: PokemonType[]): number`.

- [ ] **Step 1: Tests** (noms et assertions) :
  - `water_vs_fire_is_2` → `typeEffectiveness('water',['fire']) === 2`
  - `electric_vs_ground_is_0` → `0`
  - `fire_vs_water_rock_is_0.25` → `0.25`
  - `ground_vs_flying_is_0`
  - `ghost_vs_normal_is_0`
  - `ghost_vs_steel_is_0.5` et `dark_vs_steel_is_0.5` (règle gen 4, Acier résiste à Spectre et Ténèbres)
  - `normal_vs_normal_is_1`
- [ ] **Step 2:** Lancer → FAIL. **Step 3:** Implémenter la table complète des 17 types, le résultat est le produit des multiplicateurs sur les types défenseurs. **Step 4:** PASS. **Step 5:** Commit.

---

### Task 3: Données PokeAPI (gen 1–4)

**Files:**
- Create: `scripts/build-data.ts`, `src/data/pokedex.ts`, `public/data/species.json`, `public/data/moves.json`
- Modify: `src/core/types.ts` (ajouter `Stats`, `Move`, `Species`)
- Test: `tests/data/pokedex.test.ts`

**Interfaces:**
- Produces: `interface Stats {hp,atk,def,spa,spd,spe: number}` ; `interface Move {id:number; name:string; type:PokemonType; category:'physical'|'special'|'status'; power:number|null; accuracy:number|null; pp:number}` ; `interface Species {id:number; name:string; types:PokemonType[]; baseStats:Stats; captureRate:number; learnset:{level:number; moveId:number}[]}` ; `parsePokedex(speciesJson: unknown, movesJson: unknown): {species: Map<number,Species>; moves: Map<number,Move>}` (lève une erreur explicite si une entrée est invalide) ; `loadPokedex(): Promise<Pokedex>` (fetch via `import.meta.env.BASE_URL + 'data/...'`).

- [ ] **Step 1: Tests** avec petit fixture inline : `parses_valid_entry`, `rejects_unknown_type` (type `fairy` → erreur), `rejects_id_above_493`.
- [ ] **Step 2:** FAIL. **Step 3:** Implémenter `parsePokedex`. 
- [ ] **Step 4: Script** `build-data.ts` (lancé par `npm run data`) : récupère les espèces 1–493 et leurs capacités depuis `https://pokeapi.co/api/v2`, attend ~50 ms entre requêtes, écrit les deux JSON. Learnset = montée de niveau du groupe de versions `diamond-pearl`.
- [ ] **Step 5: Vérifier** : `npm run data` puis un test d'intégrité `species.json` contient 493 entrées et `parsePokedex` passe dessus.
- [ ] **Step 6:** Commit (JSON inclus, pour que le build CI ne dépende pas de PokeAPI).

---

### Task 4: Statistiques et dégâts (gen 4)

**Files:**
- Create: `src/core/stats.ts`, `src/core/damage.ts`
- Modify: `src/core/types.ts` (ajouter `Mon`)
- Test: `tests/core/damage.test.ts`

**Interfaces:**
- Produces: `interface Mon {species: Species; level:number; hp:number; maxHp:number; stats: Stats; moves:{move:Move; pp:number}[]; status: null|'sleep'|'paralysis'|'poison'|'burn'|'freeze'}` ; `calcStat(base:number, level:number, isHp:boolean): number` (IV 15, EV 0) ; `createMon(species: Species, level: number, moves: Move[]): Mon` ; `calcDamage(attacker: Mon, defender: Mon, move: Move, rng: () => number): number`.

- [ ] **Step 1: Tests** :
  - `calcStat_hp_level50_base100` → `floor((2*100+15)*50/100)+50+10 = 167`
  - `calcStat_other_level50_base100` → `floor((2*100+15)*50/100)+5 = 112`
  - `damage_neutral_baseline` : niveau 50, puissance 40, A=100, D=100, sans STAB, rng→1 (facteur 100 %) donne `19` (`floor(floor(22*40*100/100)/50)+2`)
  - `damage_stab_is_x1.5`, `damage_super_effective_doubles`, `damage_immune_is_0`, `damage_random_range_85_to_100` (rng→0 donne 85 %)
  - `status_move_does_0`
- [ ] **Step 2:** FAIL. **Step 3:** Implémenter ; physique = Atk/Def, spécial = SpA/SpD ; STAB 1.5 si le type de la capacité est un type de l'attaquant ; ×`typeEffectiveness` ; facteur aléatoire `0.85 + 0.15*rng()`, résultat tronqué, minimum 1 sauf immunité. **Step 4:** PASS. **Step 5:** Commit.

---

### Task 5: Combat au tour par tour

**Files:**
- Create: `src/core/battle.ts`
- Test: `tests/core/battle.test.ts`

**Interfaces:**
- Consumes: `Mon`, `calcDamage`.
- Produces: `type BattleAction = {kind:'move'; index:number} | {kind:'run'}` ; `type BattleEvent = {kind:'used'; side:'player'|'foe'; move:string} | {kind:'damage'; side; amount:number} | {kind:'miss'; side} | {kind:'faint'; side} | {kind:'ran'} | {kind:'end'; winner:'player'|'foe'|null}` ; `class Battle { constructor(player: Mon, foe: Mon, rng: () => number); resolveTurn(playerAction: BattleAction): BattleEvent[]; isOver(): boolean }`.

- [ ] **Step 1: Tests** :
  - `faster_mon_moves_first` (celui qui a le plus de Vitesse agit d'abord ; égalité départagée par rng)
  - `foe_faints_ends_battle_with_player_winner` et ne contre-attaque pas
  - `move_with_accuracy_miss_when_rng_high` (précision 50, rng 0.9 → `miss`)
  - `pp_decrement_on_use`
  - `no_pp_left_uses_struggle` : toutes les capacités à 0 PP, le tour utilise Lutte (dégâts + recul 1/4 de PV max)
  - `run_ends_battle_with_ran_event`
- [ ] **Step 2:** FAIL. **Step 3:** Implémenter ; l'adversaire choisit une capacité utilisable au hasard via `rng`. **Step 4:** PASS. **Step 5:** Commit.

---

### Task 6: Capture

**Files:**
- Create: `src/core/capture.ts`
- Test: `tests/core/capture.test.ts`

**Interfaces:**
- Produces: `type Ball = 'pokeball' | 'greatball' | 'ultraball' | 'masterball'` ; `catchProbability(foe: Mon, ball: Ball): number` (0 à 1) ; `attemptCapture(foe: Mon, ball: Ball, rng: () => number): {caught: boolean; shakes: 0|1|2|3|4}`.

- [ ] **Step 1: Tests** : `masterball_always_catches` ; `low_hp_raises_probability` (même espèce, PV 1 vs PV max) ; `sleep_or_freeze_raises_probability` ; `greatball_beats_pokeball` ; `probability_never_exceeds_1`.
- [ ] **Step 2:** FAIL. **Step 3:** Formule gen 4 : `a = ((3*maxHp - 2*hp) * captureRate * ballBonus / (3*maxHp)) * statusBonus` (statut sommeil/gel ×2, autres ×1.5), ballBonus 1/1.5/2, `masterball` = 1 ; capture si `a >= 255`, sinon 4 jets de secousse de probabilité `b = 65536 / (255/a)^0.1875`. **Step 4:** PASS. **Step 5:** Commit.

---

### Task 7: Sauvegarde versionnée

**Files:**
- Create: `src/core/save.ts`
- Test: `tests/core/save.test.ts`

**Interfaces:**
- Produces: `interface SaveData {version:1; party: Mon[]; box: Mon[]; position:{mapId:string; x:number; y:number}; lastHeal:{mapId:string; x:number; y:number}}` ; `serialize(data: SaveData): string` ; `deserialize(raw: string | null): SaveData | null` ; `class SaveStore { constructor(storage: Pick<Storage,'getItem'|'setItem'>); load(): SaveData | null; save(d: SaveData): void }` (clé `pokemon-web:save`).

- [ ] **Step 1: Tests** : `roundtrip_equal` ; `null_input_returns_null` ; `invalid_json_returns_null` ; `unknown_version_returns_null` ; `missing_party_returns_null`.
- [ ] **Step 2:** FAIL. **Step 3:** Implémenter avec validation structurelle minimale. **Step 4:** PASS. **Step 5:** Commit.

---

### Task 8: Grille, collisions, warps et connexions de régions

**Files:**
- Create: `src/core/grid.ts`, `public/maps/test-map.json`
- Test: `tests/core/grid.test.ts`

**Interfaces:**
- Produces: `interface GameMap {id:string; width:number; height:number; solid: boolean[][]; grass: boolean[][]; warps:{x:number;y:number; toMap:string; toX:number; toY:number}[]}` ; `type Dir = 'up'|'down'|'left'|'right'` ; `tryMove(map: GameMap, pos:{x:number;y:number}, dir: Dir): {x:number;y:number}` ; `findWarp(map: GameMap, pos): GameMap['warps'][number] | null`. Les `warps` portent aussi les passages entre régions (routes, ports).

- [ ] **Step 1: Tests** : `moves_into_free_tile` ; `blocked_by_solid_tile_stays` ; `blocked_by_map_edge_stays` (haut/bas/gauche/droite) ; `findWarp_returns_warp_on_tile` ; `findWarp_null_elsewhere`.
- [ ] **Step 2:** FAIL. **Step 3:** Implémenter. **Step 4:** PASS. **Step 5:** Écrire `test-map.json` (20×15 : herbes, un arbre en obstacle, un warp vers une seconde mini-carte pour prouver les connexions). **Step 6:** Commit.

---

### Task 9: Rencontres sauvages

**Files:**
- Create: `src/core/encounters.ts`
- Test: `tests/core/encounters.test.ts`

**Interfaces:**
- Produces: `interface EncounterTable {rate:number; entries:{speciesId:number; minLevel:number; maxLevel:number; weight:number}[]}` ; `rollEncounter(table: EncounterTable, onGrass: boolean, rng: () => number): {speciesId:number; level:number} | null`.

- [ ] **Step 1: Tests** : `no_encounter_off_grass` ; `no_encounter_when_rng_above_rate` ; `weighted_pick_respects_weights` (rng fixe) ; `level_within_range`.
- [ ] **Step 2:** FAIL. **Step 3:** Implémenter. **Step 4:** PASS. **Step 5:** Commit.

---

### Task 10: Scènes jouables (Overworld, Battle) et bouclage

**Files:**
- Create: `src/scenes/OverworldScene.ts`, `src/scenes/BattleScene.ts`
- Modify: `src/main.ts`, `src/scenes/BootScene.ts`
- Test: `tests/core/whiteout.test.ts` (logique de retour au centre)

**Interfaces:**
- Consumes: tout `src/core/*`, `loadPokedex`.
- Produces: `applyWhiteout(save: SaveData): SaveData` (soigne l'équipe, replace le joueur sur `lastHeal`) ; `addCaught(save: SaveData, mon: Mon): SaveData` (équipe si < 6, sinon boîte).

- [ ] **Step 1: Tests** : `whiteout_heals_party_and_returns_to_last_heal` ; `addCaught_goes_to_party_when_room` ; `addCaught_goes_to_box_when_party_full`.
- [ ] **Step 2:** FAIL. **Step 3:** Implémenter ces deux fonctions pures.
- [ ] **Step 4: Scènes.** `BootScene` charge le dex et la sauvegarde (ou crée une nouvelle partie avec un Pokémon de départ) puis lance `OverworldScene`. `OverworldScene` : flèches pour se déplacer case par case (`tryMove`), warps, rencontre à chaque pas sur herbe (`rollEncounter`), sauvegarde auto à chaque changement de carte. `BattleScene` : menu Attaque / Capture / Fuite, affichage des événements de `Battle`, capture via `attemptCapture` et `addCaught`, retour à `OverworldScene` à la fin, `applyWhiteout` si l'équipe est K.O.
- [ ] **Step 5: Vérification manuelle** : `npm run dev`, jouer : marcher, déclencher un combat, capturer, recharger la page et vérifier que la position et l'équipe sont conservées ; vider `localStorage` à la main avec du JSON invalide et vérifier que le jeu démarre quand même.
- [ ] **Step 6:** Commit, push, vérifier le déploiement sur `https://jiahao13.github.io/pokemon-web/`.
