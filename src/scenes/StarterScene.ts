import Phaser from 'phaser';
import { fitHeight } from '../art/custom';
import { ensureCreature, TYPE_COLORS } from '../art/sprites';
import { battleBackground, label, panel } from '../art/ui';
import { movesAtLevel } from '../core/game';
import type { SaveStore } from '../core/save';
import { createMon } from '../core/stats';
import type { Pokedex } from '../data/pokedex';
import { START, STATE_KEY, loadMap, type GameState } from './state';

const STARTERS = [1, 4, 7];
const KEY_NAMES = ['ONE', 'TWO', 'THREE'];

export class StarterScene extends Phaser.Scene {
  private dex!: Pokedex;
  private store!: SaveStore;

  constructor() {
    super('starter');
  }

  init(data: { dex: Pokedex; store: SaveStore }): void {
    this.dex = data.dex;
    this.store = data.store;
  }

  create(): void {
    battleBackground(this);
    panel(this, 40, 8, 240, 24);
    label(this, 160 - 70, 14, 'Choisis ton Pokémon de départ', { size: 9, bold: true });
    STARTERS.forEach((id, i) => {
      const species = this.dex.species.get(id)!;
      const x = 62 + i * 98;
      panel(this, x - 42, 60, 84, 100);
      fitHeight(this.add.image(x, 94, ensureCreature(this, species, false)), 64);
      label(this, x - 36, 136, `${i + 1}. ${species.name}`, { size: 8, bold: true, width: 72 });
      const color = Phaser.Display.Color.HexStringToColor(TYPE_COLORS[species.types[0]]).color;
      this.add.rectangle(x - 36, 150, 72, 4, color).setOrigin(0);
      this.input.keyboard!.once(`keydown-${KEY_NAMES[i]}`, () => void this.pick(id));
    });
    panel(this, 60, 190, 200, 24);
    label(this, 160 - 56, 196, 'Appuie sur 1, 2 ou 3', { size: 9, bold: true });
  }

  private async pick(id: number): Promise<void> {
    const species = this.dex.species.get(id)!;
    const starter = createMon(species, 5, movesAtLevel(species, 5, this.dex.moves));
    const save = {
      version: 1 as const, party: [starter], box: [], flags: [], money: 3000, bag: { potion: 3, pokeball: 5 },
      position: { ...START }, lastHeal: { ...START },
    };
    this.store.save(save);
    const state: GameState = { dex: this.dex, save, store: this.store, maps: new Map() };
    await loadMap(state, save.position.mapId);
    this.registry.set(STATE_KEY, state);
    this.scene.start('overworld');
  }
}
