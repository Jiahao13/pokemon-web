import Phaser from 'phaser';
import { createMon } from '../core/stats';
import { hasFlag, healAtCenter, movesAtLevel, warpAllowed } from '../core/game';
import { findWarp, trainerSees, tryMove, type Dir } from '../core/grid';
import { rollEncounter } from '../core/encounters';
import { STATE_KEY, loadMap, type GameState, type TrainerDef } from './state';

const TILE = 16;
const STEP_MS = 140;

export class OverworldScene extends Phaser.Scene {
  private state!: GameState;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private player!: Phaser.GameObjects.Rectangle;
  private layer!: Phaser.GameObjects.Container;
  private toast!: Phaser.GameObjects.Text;
  private lastStep = 0;
  private busy = false;
  private queued: Dir | null = null;

  constructor() {
    super('overworld');
  }

  create(): void {
    this.state = this.registry.get(STATE_KEY) as GameState;
    this.cursors = this.input.keyboard!.createCursorKeys();
    const kb = this.input.keyboard!;
    kb.on('keydown-LEFT', () => (this.queued = 'left'));
    kb.on('keydown-RIGHT', () => (this.queued = 'right'));
    kb.on('keydown-UP', () => (this.queued = 'up'));
    kb.on('keydown-DOWN', () => (this.queued = 'down'));
    this.queued = null;
    this.busy = false;
    this.drawMap();
    this.toast = this.add
      .text(4, 4, '', { fontSize: '8px', color: '#ffffff', backgroundColor: '#000000aa' })
      .setScrollFactor(0)
      .setDepth(10);
    this.say(`${this.state.save.position.mapId} — flèches : bouger`);
  }

  private say(text: string): void {
    this.toast.setText(text);
  }

  private get here() {
    return this.state.maps.get(this.state.save.position.mapId)!;
  }

  private drawMap(): void {
    this.layer?.destroy();
    const { map, trainers } = this.here;
    this.layer = this.add.container(0, 0);
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const color = map.heal[y][x] ? 0xe86a8a
          : map.solid[y][x] ? 0x2f4f2f
          : map.grass[y][x] ? 0x3fa34d : 0xc8d9a0;
        this.layer.add(this.add.rectangle(x * TILE, y * TILE, TILE, TILE, color).setOrigin(0));
      }
    }
    for (const w of map.warps) {
      this.layer.add(this.add.rectangle(w.x * TILE, w.y * TILE, TILE, TILE, 0xe0b040).setOrigin(0));
    }
    for (const t of trainers) {
      const done = hasFlag(this.state.save, `trainer:${t.id}`);
      const color = t.leader ? 0x7a3fb0 : 0x3060d0;
      this.layer.add(
        this.add.rectangle(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4, color, done ? 0.4 : 1).setOrigin(0),
      );
    }
    const p = this.state.save.position;
    this.player = this.add
      .rectangle(p.x * TILE + 2, p.y * TILE + 2, TILE - 4, TILE - 4, 0xd03030)
      .setOrigin(0)
      .setDepth(5);
    // Une carte plus petite que l'écran (320x240) est centrée ; une grande suit le joueur.
    const mapW = map.width * TILE;
    const mapH = map.height * TILE;
    this.cameras.main.setBounds(
      Math.min(0, (mapW - 320) / 2), Math.min(0, (mapH - 240) / 2),
      Math.max(mapW, 320), Math.max(mapH, 240),
    );
    this.cameras.main.startFollow(this.player, true);
  }

  update(time: number): void {
    if (this.busy || time - this.lastStep < STEP_MS) return;
    const dir: Dir | null = this.cursors.left.isDown ? 'left'
      : this.cursors.right.isDown ? 'right'
      : this.cursors.up.isDown ? 'up'
      : this.cursors.down.isDown ? 'down' : this.queued;
    this.queued = null;
    if (!dir) return;
    this.lastStep = time;
    void this.step(dir);
  }

  private async step(dir: Dir): Promise<void> {
    const s = this.state.save;
    const { map, encounters, trainers } = this.here;
    const next = tryMove(map, s.position, dir, trainers);
    if (next.x === s.position.x && next.y === s.position.y) return;
    const gate = findWarp(map, next);
    if (gate && !warpAllowed(s, gate)) {
      this.say(gate.blockedMessage ?? 'Le passage est bloqué.');
      return;
    }
    s.position = { ...s.position, ...next };
    this.player.setPosition(next.x * TILE + 2, next.y * TILE + 2);
    this.state.store.save(s);

    const warp = findWarp(map, next);
    if (warp) {
      this.busy = true;
      await loadMap(this.state, warp.toMap);
      s.position = { mapId: warp.toMap, x: warp.toX, y: warp.toY };
      this.state.store.save(s);
      this.drawMap();
      this.say(warp.toMap);
      this.busy = false;
      return;
    }

    if (map.heal[next.y][next.x]) {
      this.state.save = healAtCenter(s);
      this.state.store.save(this.state.save);
      this.say('Votre équipe est soignée !');
      return;
    }

    const spotter = trainers.find((t) => !hasFlag(s, `trainer:${t.id}`) && trainerSees(map, t, next));
    if (spotter) {
      this.startTrainer(spotter);
      return;
    }

    const found = rollEncounter(encounters, map.grass[next.y][next.x], Math.random);
    if (found) {
      const species = this.state.dex.species.get(found.speciesId);
      if (!species) return;
      const foe = createMon(species, found.level, movesAtLevel(species, found.level, this.state.dex.moves));
      this.busy = true;
      this.scene.start('battle', { foes: [foe] });
    }
  }

  private startTrainer(t: TrainerDef): void {
    const foes = t.team.flatMap((m) => {
      const species = this.state.dex.species.get(m.speciesId);
      return species ? [createMon(species, m.level, movesAtLevel(species, m.level, this.state.dex.moves))] : [];
    });
    if (foes.length === 0) return;
    this.busy = true;
    this.scene.start('battle', { foes, trainer: { id: t.id, name: t.name, reward: t.reward } });
  }
}
