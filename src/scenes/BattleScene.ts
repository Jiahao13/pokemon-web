import Phaser from 'phaser';
import { Battle, type BattleEvent } from '../core/battle';
import { attemptCapture } from '../core/capture';
import { addCaught, applyWhiteout } from '../core/game';
import type { Mon } from '../core/types';
import { STATE_KEY, type GameState } from './state';

export class BattleScene extends Phaser.Scene {
  private state!: GameState;
  private battle!: Battle;
  private foe!: Mon;
  private header!: Phaser.GameObjects.Text;
  private log!: Phaser.GameObjects.Text;
  private menu!: Phaser.GameObjects.Text;
  private locked = false;
  private activeIndex = 0;

  constructor() {
    super('battle');
  }

  init(data: { foe: Mon }): void {
    this.foe = data.foe;
  }

  create(): void {
    this.state = this.registry.get(STATE_KEY) as GameState;
    const lead = this.state.save.party.findIndex((m) => m.hp > 0);
    this.activeIndex = Math.max(0, lead);
    this.battle = new Battle(this.state.save.party[this.activeIndex], this.foe, Math.random);
    this.locked = false;

    const style = { fontSize: '10px', color: '#ffffff', wordWrap: { width: 300 } };
    this.header = this.add.text(8, 8, '', style);
    this.log = this.add.text(8, 80, `Un ${this.foe.species.name} sauvage apparaît !`, style);
    this.menu = this.add.text(8, 170, '', style);
    this.refresh();

    const kb = this.input.keyboard!;
    for (let i = 0; i < 4; i++) kb.on(`keydown-${i + 1}`, () => this.act(() => this.battle.resolveTurn({ kind: 'move', index: i })));
    kb.on('keydown-C', () => this.capture());
    kb.on('keydown-R', () => this.act(() => this.battle.resolveTurn({ kind: 'run' })));
  }

  private get mine(): Mon {
    return this.battle.player;
  }

  private refresh(): void {
    this.header.setText(
      `${this.foe.species.name}  Niv.${this.foe.level}  PV ${this.foe.hp}/${this.foe.maxHp}\n\n` +
      `${this.mine.species.name}  Niv.${this.mine.level}  PV ${this.mine.hp}/${this.mine.maxHp}`,
    );
    this.menu.setText(
      this.mine.moves.map((m, i) => `${i + 1}. ${m.move.name} (${m.pp}/${m.move.pp})`).join('\n') +
      '\nC. Poké Ball    R. Fuite',
    );
  }

  private act(run: () => BattleEvent[]): void {
    if (this.locked || this.battle.isOver()) return;
    this.report(run());
  }

  private capture(): void {
    if (this.locked || this.battle.isOver()) return;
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
    for (const e of events) {
      const who = (s: 'player' | 'foe') => (s === 'player' ? this.mine : this.foe).species.name;
      if (e.kind === 'used') lines.push(`${who(e.side)} utilise ${e.move}.`);
      else if (e.kind === 'miss') lines.push('Raté !');
      else if (e.kind === 'damage') lines.push(`${who(e.side)} perd ${e.amount} PV.`);
      else if (e.kind === 'faint') lines.push(`${who(e.side)} est K.O. !`);
      else if (e.kind === 'ran') lines.push('Vous prenez la fuite.');
    }
    this.log.setText(lines.join('\n'));
    this.refresh();
    const end = events.find((e) => e.kind === 'end');
    if (end && end.kind === 'end') {
      if (end.winner === 'foe') {
        const next = this.state.save.party.findIndex((m) => m.hp > 0);
        if (next < 0) {
          this.state.save = applyWhiteout(this.state.save);
          this.finish('Toute votre équipe est K.O. Retour au centre…');
          return;
        }
      }
      this.finish(this.log.text);
    }
  }

  private finish(message: string): void {
    this.locked = true;
    this.log.setText(message);
    this.state.store.save(this.state.save);
    this.time.delayedCall(1400, () => {
      this.registry.set(STATE_KEY, this.state);
      this.scene.start('overworld');
    });
  }
}
