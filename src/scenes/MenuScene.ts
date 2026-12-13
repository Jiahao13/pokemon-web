import Phaser from 'phaser';
import { fitHeight } from '../art/custom';
import { ensureCreature } from '../art/sprites';
import { HpBar, label, panel } from '../art/ui';
import { STATUS_LABEL } from '../core/status';
import { bagCount, healMon, ITEMS, removeItem, swapParty, type ItemId } from '../core/items';
import { STATE_KEY, type GameState } from './state';

type Screen = 'main' | 'team' | 'bag' | 'target';

const MAIN = ['Équipe', 'Sac', 'Fermer'];
const BAG_ORDER: ItemId[] = ['potion', 'superpotion', 'pokeball', 'greatball', 'ultraball'];

export class MenuScene extends Phaser.Scene {
  private state!: GameState;
  private screen: Screen = 'main';
  private cursor = 0;
  private swapFrom: number | null = null;
  private usingItem: ItemId | null = null;
  private message = '';

  constructor() {
    super('menu');
  }

  create(): void {
    this.state = this.registry.get(STATE_KEY) as GameState;
    this.screen = 'main';
    this.cursor = 0;
    this.swapFrom = null;
    this.message = '';
    this.cameras.main.setBackgroundColor('#34364c');
    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1));
    for (const k of ['ENTER', 'Z', 'SPACE']) kb.on(`keydown-${k}`, () => this.confirm());
    for (const k of ['ESC', 'X']) kb.on(`keydown-${k}`, () => this.back());
    this.draw();
  }

  private bagItems(): ItemId[] {
    return BAG_ORDER.filter((id) => bagCount(this.state.save, id) > 0);
  }

  private size(): number {
    if (this.screen === 'main') return MAIN.length;
    if (this.screen === 'bag') return Math.max(1, this.bagItems().length);
    return this.state.save.party.length;
  }

  private go(screen: Screen): void {
    this.screen = screen;
    this.cursor = 0;
    this.draw();
  }

  private move(d: number): void {
    this.cursor = (this.cursor + d + this.size()) % this.size();
    this.draw();
  }

  private back(): void {
    this.message = '';
    if (this.screen === 'main') return this.close();
    if (this.screen === 'target') {
      this.screen = 'bag';
      this.cursor = 0;
    } else {
      this.swapFrom = null;
      this.screen = 'main';
      this.cursor = 0;
    }
    this.draw();
  }

  private close(): void {
    this.registry.set(STATE_KEY, this.state);
    this.scene.start('overworld');
  }

  private confirm(): void {
    const s = this.state.save;
    if (this.screen === 'main') {
      if (this.cursor === 0) this.go('team');
      else if (this.cursor === 1) this.go('bag');
      else this.close();
    } else if (this.screen === 'team') {
      if (this.swapFrom === null) {
        this.swapFrom = this.cursor;
        this.message = "Choisis avec qui échanger la place.";
      } else {
        this.state.save = { ...s, party: swapParty(s.party, this.swapFrom, this.cursor) };
        this.state.store.save(this.state.save);
        this.swapFrom = null;
        this.message = 'Équipe réorganisée.';
      }
      this.draw();
    } else if (this.screen === 'bag') {
      const id = this.bagItems()[this.cursor];
      if (!id) return;
      if (ITEMS[id].kind === 'heal') {
        this.usingItem = id;
        this.message = `Utiliser ${ITEMS[id].name} sur quel Pokémon ?`;
        this.go('target');
      } else {
        this.message = 'Les balls servent pendant un combat.';
        this.draw();
      }
    } else {
      const id = this.usingItem!;
      const mon = s.party[this.cursor];
      const healed = healMon(mon, ITEMS[id].amount ?? 0);
      if (healed === 0) {
        this.message = "Ça n'aurait aucun effet.";
      } else {
        this.state.save = removeItem(s, id)!;
        this.state.store.save(this.state.save);
        this.message = `${mon.species.name} récupère ${healed} PV.`;
        if (bagCount(this.state.save, id) === 0) this.screen = 'bag';
      }
      this.draw();
    }
  }

  private draw(): void {
    this.children.removeAll(true);
    const s = this.state.save;
    const title = { main: 'Menu', team: 'Équipe', bag: 'Sac', target: 'Soigner' }[this.screen];
    panel(this, 8, 6, 200, 20);
    label(this, 16, 10, title, { size: 9, bold: true });
    panel(this, 214, 6, 98, 20);
    label(this, 220, 10, `${s.money} P`, { size: 9, bold: true });

    if (this.screen === 'main') {
      panel(this, 8, 32, 140, 100);
      MAIN.forEach((t, i) => label(this, 20, 42 + i * 26, (i === this.cursor ? '▶ ' : '  ') + t, { size: 10, bold: true }));
      const badges = s.flags.filter((f) => f.startsWith('badge:')).length;
      panel(this, 156, 32, 156, 100);
      label(this, 166, 42, `Badges : ${badges}`, { size: 9, bold: true });
      label(this, 166, 60, `Pokémon : ${s.party.length + s.box.length}`, { size: 9, bold: true });
    } else if (this.screen === 'bag') {
      panel(this, 8, 32, 304, 150);
      const items = this.bagItems();
      if (items.length === 0) label(this, 20, 44, 'Le sac est vide.', { size: 9, bold: true });
      items.forEach((id, i) => {
        const y = 40 + i * 24;
        if (i === this.cursor) this.add.rectangle(14, y - 2, 292, 20, 0xd6e6ff).setOrigin(0);
        label(this, 20, y + 1, (i === this.cursor ? '▶ ' : '  ') + ITEMS[id].name, { size: 9, bold: true });
        label(this, 250, y + 1, `x ${bagCount(s, id)}`, { size: 9, bold: true });
      });
    } else {
      s.party.forEach((m, i) => {
        const y = 32 + i * 31;
        const selected = i === this.cursor;
        panel(this, 8, y, 304, 29);
        if (selected) this.add.rectangle(11, y + 3, 298, 23, 0xd6e6ff).setOrigin(0);
        if (this.swapFrom === i) this.add.rectangle(11, y + 3, 298, 23, 0xffe9a8).setOrigin(0);
        fitHeight(this.add.image(30, y + 14, ensureCreature(this, m.species, false)), 22);
        label(this, 48, y + 4, `${m.species.name}`, { size: 9, bold: true });
        label(this, 48, y + 16, `Niv.${m.level}${m.status ? ' · ' + STATUS_LABEL[m.status] : ''}`, { size: 7, bold: true });
        new HpBar(this, 130, y + 11, 110, m.hp / m.maxHp);
        label(this, 250, y + 8, `${m.hp}/${m.maxHp}`, { size: 8, bold: true });
      });
    }

    panel(this, 8, 214, 304, 22);
    label(this, 14, 218, this.message || '↑↓ choisir · Entrée valider · Échap retour', { size: 8, width: 292 });
  }
}
