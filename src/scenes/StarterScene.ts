import Phaser from 'phaser';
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
    const names = STARTERS.map((id, i) => `${i + 1}. ${this.dex.species.get(id)!.name}`);
    this.add
      .text(160, 120, `Choisis ton Pokémon de départ\n\n${names.join('\n')}`, {
        fontSize: '12px', color: '#ffffff', align: 'center',
      })
      .setOrigin(0.5);
    STARTERS.forEach((id, i) => this.input.keyboard!.once(`keydown-${KEY_NAMES[i]}`, () => void this.pick(id)));
  }

  private async pick(id: number): Promise<void> {
    const species = this.dex.species.get(id)!;
    const starter = createMon(species, 5, movesAtLevel(species, 5, this.dex.moves));
    const save = {
      version: 1 as const, party: [starter], box: [], flags: [],
      position: { ...START }, lastHeal: { ...START },
    };
    this.store.save(save);
    const state: GameState = { dex: this.dex, save, store: this.store, maps: new Map() };
    await loadMap(state, save.position.mapId);
    this.registry.set(STATE_KEY, state);
    this.scene.start('overworld');
  }
}
