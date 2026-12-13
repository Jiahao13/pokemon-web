import Phaser from 'phaser';
import { buildTileGrid } from '../art/tilemap';
import { TILE } from '../art/tiles';
import { charKey, styleFor } from '../art/sprites';
import { label, panel } from '../art/ui';
import { createMon } from '../core/stats';
import { hasFlag, healAtCenter, movesAtLevel, warpAllowed } from '../core/game';
import { findWarp, trainerSees, tryMove, type Dir } from '../core/grid';
import { rollEncounter } from '../core/encounters';
import { STATE_KEY, loadMap, type GameState, type TrainerDef } from './state';

const STEP_MS = 150;

const PLACE_NAMES: Record<string, string> = {
  pallet: 'Bourg Palette', route1: 'Route 1', viridian: 'Jadielle', route2: 'Route 2',
  pewter: 'Argenta', 'pewter-gym': "Arène d'Argenta", route3: 'Route 3', 'mt-moon': 'Mont Sélénite',
  route4: 'Route 4', cerulean: 'Azuria', 'cerulean-gym': "Arène d'Azuria",
};

export class OverworldScene extends Phaser.Scene {
  private state!: GameState;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private player!: Phaser.GameObjects.Image;
  private layer!: Phaser.GameObjects.Container;
  private toast!: Phaser.GameObjects.Container;
  private toastText!: Phaser.GameObjects.Text;
  private toastTimer?: Phaser.Time.TimerEvent;
  private facing: Dir = 'down';
  private lastStep = 0;
  private busy = false;
  private queued: Dir | null = null;
  private stepFrame = false;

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
    for (const k of ['ENTER', 'M', 'ESC']) kb.on(`keydown-${k}`, () => this.openMenu());
    this.queued = null;
    this.busy = false;
    this.drawMap();
    this.buildToast();
    this.say(PLACE_NAMES[this.state.save.position.mapId] ?? this.state.save.position.mapId);
  }

  private openMenu(): void {
    if (this.busy) return;
    this.busy = true;
    this.registry.set(STATE_KEY, this.state);
    this.scene.start('menu');
  }

  private buildToast(): void {
    const bg = panel(this, 0, 0, 150, 16);
    this.toastText = label(this, 8, 4, '', { size: 8, bold: true });
    this.toast = this.add.container(4, 4, [bg, this.toastText]).setScrollFactor(0).setDepth(100).setAlpha(0);
  }

  private say(text: string, ms = 2200): void {
    this.toastText.setText(text);
    const bg = this.toast.list[0] as Phaser.GameObjects.Graphics;
    bg.clear();
    const w = Math.max(60, this.toastText.width * 0.5 + 16);
    bg.fillStyle(0x34364c, 1).fillRoundedRect(0, 0, w, 16, 4);
    bg.fillStyle(0xb4b6c8, 1).fillRoundedRect(1, 1, w - 2, 14, 3);
    bg.fillStyle(0xf8f6ec, 1).fillRoundedRect(2, 2, w - 4, 12, 3);
    this.toast.setAlpha(1);
    this.toastTimer?.remove();
    this.toastTimer = this.time.delayedCall(ms, () => this.tweens.add({ targets: this.toast, alpha: 0, duration: 300 }));
  }

  private get here() {
    return this.state.maps.get(this.state.save.position.mapId)!;
  }

  private drawMap(): void {
    this.layer?.destroy();
    const { map, trainers } = this.here;
    this.layer = this.add.container(0, 0);
    const grid = buildTileGrid(map);
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        this.layer.add(this.add.image(x * TILE, y * TILE, grid[y][x]).setOrigin(0));
      }
    }
    for (const t of trainers) {
      const done = hasFlag(this.state.save, `trainer:${t.id}`);
      const img = this.add
        .image(t.x * TILE, t.y * TILE, charKey(styleFor(t.id, t.leader), t.facing))
        .setOrigin(0)
        .setDepth(4 + t.y / 100)
        .setAlpha(done ? 0.75 : 1);
      this.layer.add(img);
    }
    const p = this.state.save.position;
    this.player = this.add
      .image(p.x * TILE, p.y * TILE, charKey('player', this.facing))
      .setOrigin(0)
      .setDepth(5);
    // Une carte plus petite que l'écran (320x240) est centrée ; une grande suit le joueur.
    const mapW = map.width * TILE;
    const mapH = map.height * TILE;
    this.cameras.main.setBounds(
      Math.min(0, (mapW - 320) / 2), Math.min(0, (mapH - 240) / 2),
      Math.max(mapW, 320), Math.max(mapH, 240),
    );
    this.cameras.main.setBackgroundColor(map.theme === 'cave' ? '#2a211b' : '#1b1b1b');
    this.cameras.main.startFollow(this.player, true, 0.25, 0.25);
    this.cameras.main.roundPixels = true;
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

  private face(dir: Dir): void {
    this.facing = dir;
    this.stepFrame = !this.stepFrame;
    this.player.setTexture(`${charKey('player', dir)}${this.stepFrame ? '-step' : ''}`);
  }

  private async step(dir: Dir): Promise<void> {
    const s = this.state.save;
    const { map, encounters, trainers } = this.here;
    this.face(dir);
    const next = tryMove(map, s.position, dir, trainers);
    if (next.x === s.position.x && next.y === s.position.y) return;
    const gate = findWarp(map, next);
    if (gate && !warpAllowed(s, gate)) {
      this.say(gate.blockedMessage ?? 'Le passage est bloqué.', 3200);
      return;
    }
    s.position = { ...s.position, ...next };
    this.state.store.save(s);
    this.busy = true;
    await new Promise<void>((resolve) =>
      this.tweens.add({
        targets: this.player, x: next.x * TILE, y: next.y * TILE, duration: STEP_MS - 20,
        onComplete: () => resolve(),
      }));
    this.busy = false;

    const warp = findWarp(map, next);
    if (warp) {
      this.busy = true;
      await loadMap(this.state, warp.toMap);
      s.position = { mapId: warp.toMap, x: warp.toX, y: warp.toY };
      this.state.store.save(s);
      this.drawMap();
      this.say(PLACE_NAMES[warp.toMap] ?? warp.toMap);
      this.busy = false;
      return;
    }

    if (map.heal[next.y][next.x]) {
      this.state.save = healAtCenter(s);
      this.state.store.save(this.state.save);
      this.say('Votre équipe est soignée !');
      return;
    }

    if (map.shop[next.y][next.x]) {
      this.busy = true;
      this.scene.start('shop');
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
    this.say(`${t.name} vous a repéré !`);
    this.time.delayedCall(600, () =>
      this.scene.start('battle', { foes, trainer: { id: t.id, name: t.name, reward: t.reward } }));
  }
}
