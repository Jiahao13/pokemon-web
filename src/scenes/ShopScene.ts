import Phaser from 'phaser';
import { label, panel } from '../art/ui';
import { bagCount, buyItem, ITEMS, SHOP_STOCK } from '../core/items';
import { STATE_KEY, type GameState } from './state';

export class ShopScene extends Phaser.Scene {
  private state!: GameState;
  private index = 0;
  private message = 'Bienvenue ! Que désirez-vous ?';

  constructor() {
    super('shop');
  }

  create(): void {
    this.state = this.registry.get(STATE_KEY) as GameState;
    this.index = 0;
    this.message = 'Bienvenue ! Que désirez-vous ?';
    this.cameras.main.setBackgroundColor('#4a73c9');
    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1));
    for (const k of ['ENTER', 'Z', 'SPACE']) kb.on(`keydown-${k}`, () => this.buy());
    for (const k of ['ESC', 'X']) kb.on(`keydown-${k}`, () => this.leave());
    this.draw();
  }

  private move(d: number): void {
    this.index = (this.index + d + SHOP_STOCK.length) % SHOP_STOCK.length;
    this.draw();
  }

  private buy(): void {
    const id = SHOP_STOCK[this.index];
    const next = buyItem(this.state.save, id, 1);
    if (!next) {
      this.message = "Vous n'avez pas assez d'argent.";
    } else {
      this.state.save = next;
      this.state.store.save(next);
      this.message = `${ITEMS[id].name} acheté !`;
    }
    this.draw();
  }

  private leave(): void {
    this.registry.set(STATE_KEY, this.state);
    this.scene.start('overworld');
  }

  private draw(): void {
    this.children.removeAll(true);
    const s = this.state.save;
    panel(this, 8, 8, 200, 20);
    label(this, 16, 12, 'Boutique', { size: 9, bold: true });
    panel(this, 214, 8, 98, 20);
    label(this, 220, 12, `${s.money} P`, { size: 9, bold: true });

    panel(this, 8, 34, 304, 130);
    SHOP_STOCK.forEach((id, i) => {
      const y = 42 + i * 28;
      const item = ITEMS[id];
      if (i === this.index) this.add.rectangle(14, y - 2, 292, 24, 0xd6e6ff).setOrigin(0);
      label(this, 22, y + 3, (i === this.index ? '▶ ' : '  ') + item.name, { size: 9, bold: true });
      label(this, 170, y + 4, `${item.price} P`, { size: 8, bold: true });
      label(this, 240, y + 4, `Possédé : ${bagCount(s, id)}`, { size: 7, color: '#6a6c80' });
    });

    panel(this, 8, 170, 304, 62);
    label(this, 16, 176, this.message, { size: 9, width: 288 });
    label(this, 16, 214, '↑↓ choisir · Entrée acheter · Échap quitter', { size: 7, color: '#6a6c80' });
  }
}
