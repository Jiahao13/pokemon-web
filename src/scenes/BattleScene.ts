import Phaser from 'phaser';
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
  private header!: Phaser.GameObjects.Text;
  private log!: Phaser.GameObjects.Text;
  private menu!: Phaser.GameObjects.Text;
  private locked = false;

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

    const style = { fontSize: '10px', color: '#ffffff', wordWrap: { width: 300 } };
    this.header = this.add.text(8, 8, '', style);
    this.log = this.add.text(8, 80, this.trainer
      ? `${this.trainer.name} veut se battre !`
      : `Un ${this.foe.species.name} sauvage apparaît !`, style);
    this.menu = this.add.text(8, 170, '', style);
    this.refresh();

    const kb = this.input.keyboard!;
    for (let i = 0; i < 4; i++) kb.on(`keydown-${KEY_NAMES[i]}`, () => this.act(() => this.battle.resolveTurn({ kind: 'move', index: i })));
    kb.on('keydown-C', () => this.capture());
    kb.on('keydown-R', () => this.run());
  }

  private refresh(): void {
    this.header.setText(
      `${this.foe.species.name}  Niv.${this.foe.level}  PV ${this.foe.hp}/${this.foe.maxHp}\n\n` +
      `${this.mine.species.name}  Niv.${this.mine.level}  PV ${this.mine.hp}/${this.mine.maxHp}`,
    );
    this.menu.setText(
      this.mine.moves.map((m, i) => `${i + 1}. ${m.move.name} (${m.pp}/${m.move.pp})`).join('\n') +
      (this.trainer ? '' : '\nC. Poké Ball    R. Fuite'),
    );
  }

  private act(run: () => BattleEvent[]): void {
    if (this.locked || this.battle.isOver()) return;
    this.report(run());
  }

  private run(): void {
    if (this.trainer) {
      this.log.setText('On ne fuit pas un combat de dresseur !');
      return;
    }
    this.act(() => this.battle.resolveTurn({ kind: 'run' }));
  }

  private capture(): void {
    if (this.locked || this.battle.isOver()) return;
    if (this.trainer) {
      this.log.setText("Impossible de capturer le Pokémon d'un dresseur !");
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
      this.log.setText(lines.join('\n'));
      this.refresh();
      return;
    }

    if (end.winner === 'player') {
      const gained = gainExp(this.mine, expYield(this.foe, !!this.trainer), this.state.dex.moves);
      if (gained > 0) lines.push(`${this.mine.species.name} passe au niveau ${this.mine.level} !`);
      if (this.foeIndex + 1 < this.foes.length) {
        this.foeIndex += 1;
        this.battle = new Battle(this.mine, this.foe, Math.random);
        lines.push(`${this.trainer!.name} envoie ${this.foe.species.name} !`);
        this.log.setText(lines.join('\n'));
        this.refresh();
        return;
      }
      if (this.trainer) {
        this.state.save = setFlag(this.state.save, `trainer:${this.trainer.id}`);
        if (this.trainer.reward) {
          this.state.save = setFlag(this.state.save, this.trainer.reward);
          lines.push(`Vous obtenez le badge ${this.trainer.reward.replace('badge:', '')} !`);
        }
      }
      this.finish(lines.join('\n'));
    } else if (end.winner === 'foe') {
      const next = this.state.save.party.findIndex((m) => m.hp > 0);
      if (next >= 0) {
        this.battle = new Battle(this.state.save.party[next], this.foe, Math.random);
        lines.push(`${this.mine.species.name} entre au combat !`);
        this.log.setText(lines.join('\n'));
        this.refresh();
        return;
      }
      this.state.save = applyWhiteout(this.state.save);
      this.finish(lines.concat('Toute votre équipe est K.O. Retour au centre…').join('\n'));
    } else {
      this.finish(lines.join('\n'));
    }
  }

  private finish(message: string): void {
    this.locked = true;
    this.log.setText(message);
    this.refresh();
    this.state.store.save(this.state.save);
    this.time.delayedCall(1800, () => {
      this.registry.set(STATE_KEY, this.state);
      this.scene.start('overworld');
    });
  }
}
