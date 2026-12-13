import Phaser from 'phaser';
import { fitHeight } from '../art/custom';
import { ensureCreature, TYPE_COLORS } from '../art/sprites';
import { HpBar, battleBackground, label, panel } from '../art/ui';
import { Battle, type BattleEvent } from '../core/battle';
import { attemptCapture } from '../core/capture';
import { addCaught, applyWhiteout, setFlag } from '../core/game';
import { expYield, gainExp } from '../core/progress';
import type { Mon } from '../core/types';
import { STATE_KEY, type GameState } from './state';

const KEY_NAMES = ['ONE', 'TWO', 'THREE', 'FOUR'];

interface TrainerInfo { id: string; name: string; reward?: string }

export class BattleScene extends Phaser.Scene {
  private state!: GameState;
  private battle!: Battle;
  private foes: Mon[] = [];
  private foeIndex = 0;
  private trainer?: TrainerInfo;
  private locked = false;
  private ui: Phaser.GameObjects.GameObject[] = [];
  private foeBar?: HpBar;
  private mineBar?: HpBar;
  private logText!: Phaser.GameObjects.Text;

  constructor() {
    super('battle');
  }

  init(data: { foes: Mon[]; trainer?: TrainerInfo }): void {
    this.foes = data.foes;
    this.trainer = data.trainer;
    this.foeIndex = 0;
  }

  private get foe(): Mon {
    return this.foes[this.foeIndex];
  }

  private get mine(): Mon {
    return this.battle.player;
  }

  create(): void {
    this.state = this.registry.get(STATE_KEY) as GameState;
    const lead = Math.max(0, this.state.save.party.findIndex((m) => m.hp > 0));
    this.battle = new Battle(this.state.save.party[lead], this.foe, Math.random);
    this.locked = false;
    this.cameras.main.fadeIn(250);

    this.build(this.trainer
      ? `${this.trainer.name} veut se battre !`
      : `Un ${this.foe.species.name} sauvage apparaît !`);

    const kb = this.input.keyboard!;
    for (let i = 0; i < 4; i++) kb.on(`keydown-${KEY_NAMES[i]}`, () => this.act(() => this.battle.resolveTurn({ kind: 'move', index: i })));
    kb.on('keydown-C', () => this.capture());
    kb.on('keydown-R', () => this.run());
  }

  /** (Re)construit tout l'écran de combat pour les deux Pokémon en présence. */
  private build(message: string): void {
    this.ui.forEach((o) => o.destroy());
    this.ui = [];
    this.foeBar?.destroy();
    this.mineBar?.destroy();
    this.children.removeAll(true);
    battleBackground(this);

    const foeImg = fitHeight(this.add.image(244, 62, ensureCreature(this, this.foe.species, false)), 67);
    const mineImg = fitHeight(this.add.image(78, 118, ensureCreature(this, this.mine.species, true)), 90);
    this.tweens.add({ targets: [foeImg, mineImg], y: '-=2', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.infoPanel(8, 10, this.foe, false);
    this.infoPanel(170, 110, this.mine, true);

    panel(this, 0, 176, 164, 64);
    this.logText = label(this, 8, 182, message, { size: 8, width: 150 });
    panel(this, 164, 176, 156, 64);
    this.menu();
  }

  private infoPanel(x: number, y: number, mon: Mon, own: boolean): void {
    const h = own ? 56 : 44;
    panel(this, x, y, 142, h);
    label(this, x + 8, y + 5, mon.species.name, { size: 9, bold: true });
    label(this, x + 100, y + 6, `Niv.${mon.level}`, { size: 8, bold: true });
    const colors = mon.species.types.map((t) => TYPE_COLORS[t]);
    colors.forEach((c, i) => this.add.rectangle(x + 8 + i * 12, y + 21, 10, 4, Phaser.Display.Color.HexStringToColor(c).color).setOrigin(0));
    label(this, x + 8, y + 27, 'PV', { size: 7, bold: true, color: '#c8473f' });
    const bar = new HpBar(this, x + 24, y + 29, 108, mon.hp / mon.maxHp);
    if (own) {
      label(this, x + 90, y + 38, `${mon.hp}/${mon.maxHp}`, { size: 8, bold: true });
      const next = (mon.level + 1) ** 3, base = mon.level ** 3;
      const ratio = Math.max(0, Math.min(1, ((mon.exp ?? base) - base) / (next - base)));
      this.add.rectangle(x + 8, y + 48, 126, 3, 0x6c6e84).setOrigin(0);
      this.add.rectangle(x + 8, y + 48, 126 * ratio, 3, 0x4aa8f0).setOrigin(0);
      this.mineBar = bar;
    } else {
      this.foeBar = bar;
    }
  }

  private menu(): void {
    const slots = this.mine.moves;
    for (let i = 0; i < 4; i++) {
      const s = slots[i];
      const x = 170 + (i % 2) * 74, y = 181 + Math.floor(i / 2) * 22;
      if (!s) { panel(this, x, y, 72, 20); continue; }
      panel(this, x, y, 72, 20);
      const color = Phaser.Display.Color.HexStringToColor(TYPE_COLORS[s.move.type]).color;
      this.add.rectangle(x + 4, y + 4, 4, 12, color).setOrigin(0);
      label(this, x + 11, y + 3, `${i + 1} ${s.move.name}`, { size: 7, bold: true, width: 58 });
      label(this, x + 11, y + 11, `PP ${s.pp}/${s.move.pp}`, { size: 6, color: '#6a6c80' });
    }
    label(this, 170, 224, this.trainer ? '1-4 : attaquer' : '1-4 attaquer · C Poké Ball · R fuite', { size: 6, color: '#6a6c80' });
  }

  private refresh(message: string): void {
    this.foeBar?.set(this.foe.hp / this.foe.maxHp);
    this.mineBar?.set(this.mine.hp / this.mine.maxHp);
    this.logText.setText(message);
  }

  private act(run: () => BattleEvent[]): void {
    if (this.locked || this.battle.isOver()) return;
    this.report(run());
  }

  private run(): void {
    if (this.trainer) {
      this.logText.setText('On ne fuit pas un combat de dresseur !');
      return;
    }
    this.act(() => this.battle.resolveTurn({ kind: 'run' }));
  }

  private capture(): void {
    if (this.locked || this.battle.isOver()) return;
    if (this.trainer) {
      this.logText.setText("Impossible de capturer le Pokémon d'un dresseur !");
      return;
    }
    const result = attemptCapture(this.foe, 'pokeball', Math.random);
    if (result.caught) {
      this.state.save = addCaught(this.state.save, this.foe);
      this.finish(`${this.foe.species.name} capturé !`);
      return;
    }
    const events = this.battle.resolveTurn({ kind: 'item' });
    this.report(events, `La Poké Ball a tremblé ${result.shakes} fois… il s'est échappé !`);
  }

  private report(events: BattleEvent[], prefix = ''): void {
    const lines = prefix ? [prefix] : [];
    const who = (s: 'player' | 'foe') => (s === 'player' ? this.mine : this.foe).species.name;
    for (const e of events) {
      if (e.kind === 'used') lines.push(`${who(e.side)} utilise ${e.move}.`);
      else if (e.kind === 'miss') lines.push('Raté !');
      else if (e.kind === 'damage') lines.push(`${who(e.side)} perd ${e.amount} PV.`);
      else if (e.kind === 'faint') lines.push(`${who(e.side)} est K.O. !`);
      else if (e.kind === 'ran') lines.push('Vous prenez la fuite.');
    }
    const end = events.find((e) => e.kind === 'end');
    if (!end || end.kind !== 'end') {
      this.build(lines.slice(-5).join('\n'));
      return;
    }

    if (end.winner === 'player') {
      const gained = gainExp(this.mine, expYield(this.foe, !!this.trainer), this.state.dex.moves);
      if (gained > 0) lines.push(`${this.mine.species.name} passe au niveau ${this.mine.level} !`);
      if (this.foeIndex + 1 < this.foes.length) {
        this.foeIndex += 1;
        this.battle = new Battle(this.mine, this.foe, Math.random);
        lines.push(`${this.trainer!.name} envoie ${this.foe.species.name} !`);
        this.build(lines.slice(-5).join('\n'));
        return;
      }
      if (this.trainer) {
        this.state.save = setFlag(this.state.save, `trainer:${this.trainer.id}`);
        if (this.trainer.reward) {
          this.state.save = setFlag(this.state.save, this.trainer.reward);
          lines.push(`Vous obtenez le badge ${this.trainer.reward.replace('badge:', '')} !`);
        }
      }
      this.finish(lines.slice(-5).join('\n'));
    } else if (end.winner === 'foe') {
      const next = this.state.save.party.findIndex((m) => m.hp > 0);
      if (next >= 0) {
        this.battle = new Battle(this.state.save.party[next], this.foe, Math.random);
        lines.push(`${this.mine.species.name} entre au combat !`);
        this.build(lines.slice(-5).join('\n'));
        return;
      }
      this.state.save = applyWhiteout(this.state.save);
      this.finish(lines.concat('Toute votre équipe est K.O. Retour au centre…').slice(-5).join('\n'));
    } else {
      this.finish(lines.join('\n'));
    }
  }

  private finish(message: string): void {
    this.locked = true;
    this.foeBar?.set(this.foe.hp / this.foe.maxHp);
    this.mineBar?.set(this.mine.hp / this.mine.maxHp);
    this.logText.setText(message);
    this.state.store.save(this.state.save);
    this.time.delayedCall(1900, () => {
      this.cameras.main.fadeOut(250);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.registry.set(STATE_KEY, this.state);
        this.scene.start('overworld');
      });
    });
  }
}
