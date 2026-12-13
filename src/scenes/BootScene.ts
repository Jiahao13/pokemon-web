import Phaser from 'phaser';
import { createMon } from '../core/stats';
import { movesAtLevel } from '../core/game';
import { SaveStore, type SaveData } from '../core/save';
import { loadPokedex } from '../data/pokedex';
import { STATE_KEY, loadMap, type GameState } from './state';

const START = { mapId: 'town', x: 3, y: 5 };

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  async create(): Promise<void> {
    const label = this.add
      .text(160, 120, 'Chargement…', { fontSize: '16px', color: '#ffffff' })
      .setOrigin(0.5);
    try {
      const dex = await loadPokedex();
      const store = new SaveStore(window.localStorage);
      let save = store.load();
      if (!save) {
        const pikachu = dex.species.get(25)!;
        const starter = createMon(pikachu, 5, movesAtLevel(pikachu, 5, dex.moves));
        save = {
          version: 1, party: [starter], box: [],
          position: { ...START }, lastHeal: { ...START },
        } satisfies SaveData;
        store.save(save);
      }
      const state: GameState = { dex, save, store, maps: new Map() };
      await loadMap(state, save.position.mapId);
      this.registry.set(STATE_KEY, state);
      this.scene.start('overworld');
    } catch (e) {
      label.setText('Erreur de chargement').setColor('#ff6666');
      console.error(e);
    }
  }
}
