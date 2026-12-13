import Phaser from 'phaser';
import { createMon } from '../core/stats';
import { movesAtLevel } from '../core/game';
import { findWarp, tryMove, type Dir } from '../core/grid';
import { rollEncounter } from '../core/encounters';
import { STATE_KEY, loadMap, type GameState } from './state';

const TILE = 16;
const STEP_MS = 140;

export class OverworldScene extends Phaser.Scene {
  private state!: GameState;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private player!: Phaser.GameObjects.Rectangle;
  private layer!: Phaser.GameObjects.Container;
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
    this.add
      .text(4, 4, 'Flèches : bouger — herbes : combats', { fontSize: '8px', color: '#ffffff' })
      .setScrollFactor(0)
      .setDepth(10);
  }

  private get here() {
    return this.state.maps.get(this.state.save.position.mapId)!;
  }

  private drawMap(): void {
    this.layer?.destroy();
    const { map } = this.here;
    this.layer = this.add.container(0, 0);
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const color = map.solid[y][x] ? 0x2f4f2f : map.grass[y][x] ? 0x3fa34d : 0xc8d9a0;
        this.layer.add(this.add.rectangle(x * TILE, y * TILE, TILE, TILE, color).setOrigin(0));
      }
    }
    for (const w of map.warps) {
      this.layer.add(this.add.rectangle(w.x * TILE, w.y * TILE, TILE, TILE, 0xe0b040).setOrigin(0));
    }
    const p = this.state.save.position;
    this.player = this.add
      .rectangle(p.x * TILE + 2, p.y * TILE + 2, TILE - 4, TILE - 4, 0xd03030)
      .setOrigin(0)
      .setDepth(5);
    this.cameras.main.setBounds(0, 0, map.width * TILE, map.height * TILE);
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
    const { map, encounters } = this.here;
    const next = tryMove(map, s.position, dir);
    if (next.x === s.position.x && next.y === s.position.y) return;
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
      this.busy = false;
      return;
    }

    const found = rollEncounter(encounters, map.grass[next.y][next.x], Math.random);
    if (found) {
      const species = this.state.dex.species.get(found.speciesId);
      if (!species) return;
      const foe = createMon(species, found.level, movesAtLevel(species, found.level, this.state.dex.moves));
      this.busy = true;
      this.state.store.save(s);
      this.scene.start('battle', { foe });
    }
  }
}
