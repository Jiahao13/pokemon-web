import Phaser from 'phaser';
import { SaveStore } from '../core/save';
import { loadPokedex } from '../data/pokedex';
import { START, STATE_KEY, loadMap, type GameState } from './state';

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
      const save = store.load();
      if (!save) {
        this.scene.start('starter', { dex, store });
        return;
      }
      const state: GameState = { dex, save, store, maps: new Map() };
      try {
        await loadMap(state, save.position.mapId);
      } catch {
        // Carte inconnue (ancienne sauvegarde) : retour au départ, l'équipe est conservée.
        save.position = { ...START };
        save.lastHeal = { ...START };
        store.save(save);
        await loadMap(state, START.mapId);
      }
      this.registry.set(STATE_KEY, state);
      this.scene.start('overworld');
    } catch (e) {
      label.setText('Erreur de chargement').setColor('#ff6666');
      console.error(e);
    }
  }
}
