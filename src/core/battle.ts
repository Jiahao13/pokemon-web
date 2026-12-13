import { calcDamage } from './damage';
import { canInflict } from './status';
import type { Mon, Move, StatusCondition } from './types';

export type Side = 'player' | 'foe';
export type BattleAction = { kind: 'move'; index: number } | { kind: 'run' } | { kind: 'item' };
export type BattleEvent =
  | { kind: 'used'; side: Side; move: string }
  | { kind: 'damage'; side: Side; amount: number }
  | { kind: 'miss'; side: Side }
  | { kind: 'faint'; side: Side }
  | { kind: 'status'; side: Side; status: StatusCondition }
  | { kind: 'cant'; side: Side; reason: StatusCondition }
  | { kind: 'cured'; side: Side; status: StatusCondition }
  | { kind: 'residual'; side: Side; status: StatusCondition; amount: number }
  | { kind: 'ran' }
  | { kind: 'end'; winner: Side | null };

const STRUGGLE: Move = {
  id: 165, name: 'struggle', type: 'normal', category: 'physical',
  power: 50, accuracy: null, pp: 1,
};

const other = (s: Side): Side => (s === 'player' ? 'foe' : 'player');

export class Battle {
  private over = false;

  constructor(
    readonly player: Mon,
    readonly foe: Mon,
    private rng: () => number,
  ) {}

  isOver(): boolean {
    return this.over;
  }

  private mon(side: Side): Mon {
    return side === 'player' ? this.player : this.foe;
  }

  resolveTurn(action: BattleAction): BattleEvent[] {
    const events: BattleEvent[] = [];
    if (action.kind === 'run') {
      this.over = true;
      return [{ kind: 'ran' }, { kind: 'end', winner: null }];
    }

    if (action.kind === 'item') {
      this.useMove('foe', this.pickFoeMove(), events);
      if (!this.over) this.residual(events);
      return events;
    }

    const pick: Record<Side, number> = { player: action.index, foe: this.pickFoeMove() };
    const order = this.turnOrder();
    for (const side of order) {
      if (this.over) break;
      if (this.mon(side).hp <= 0) continue;
      this.useMove(side, pick[side], events);
    }
    if (!this.over) this.residual(events);
    return events;
  }

  private turnOrder(): Side[] {
    const speed = (m: Mon) => (m.status === 'paralysis' ? Math.floor(m.stats.spe / 4) : m.stats.spe);
    const sp = speed(this.player);
    const sf = speed(this.foe);
    if (sp > sf) return ['player', 'foe'];
    if (sf > sp) return ['foe', 'player'];
    return this.rng() < 0.5 ? ['player', 'foe'] : ['foe', 'player'];
  }

  private pickFoeMove(): number {
    const usable = this.foe.moves.map((m, i) => (m.pp > 0 ? i : -1)).filter((i) => i >= 0);
    if (usable.length === 0) return 0;
    return usable[Math.min(usable.length - 1, Math.floor(this.rng() * usable.length))];
  }

  private useMove(side: Side, index: number, events: BattleEvent[]): void {
    const user = this.mon(side);
    const target = this.mon(other(side));
    if (!this.canAct(side, events)) return;
    const slot = user.moves[index];
    const struggling = !slot || slot.pp <= 0 || user.moves.every((m) => m.pp <= 0);
    const move = struggling ? STRUGGLE : slot.move;
    if (!struggling) slot.pp -= 1;

    events.push({ kind: 'used', side, move: move.name });

    if (move.accuracy !== null && move.accuracy < 100 && this.rng() * 100 >= move.accuracy) {
      events.push({ kind: 'miss', side });
      return;
    }

    if (move.category !== 'status') {
      const amount = Math.min(target.hp, calcDamage(user, target, move, this.rng));
      target.hp -= amount;
      events.push({ kind: 'damage', side: other(side), amount });
    }

    if (struggling) {
      const recoil = Math.min(user.hp, Math.max(1, Math.floor(user.maxHp / 4)));
      user.hp -= recoil;
      events.push({ kind: 'damage', side, amount: recoil });
    }

    if (this.checkFaint(events)) return;

    const ail = move.ailment;
    if (ail && canInflict(target, ail.status) && this.rng() * 100 < ail.chance) {
      target.status = ail.status;
      if (ail.status === 'sleep') target.sleep = 1 + Math.floor(this.rng() * 4);
      events.push({ kind: 'status', side: other(side), status: ail.status });
    }
  }

  /** Sommeil, gel et paralysie : le Pokémon peut-il agir ce tour-ci ? */
  private canAct(side: Side, events: BattleEvent[]): boolean {
    const m = this.mon(side);
    if (m.status === 'sleep') {
      m.sleep = (m.sleep ?? 1) - 1;
      if (m.sleep > 0) {
        events.push({ kind: 'cant', side, reason: 'sleep' });
        return false;
      }
      m.status = null;
      events.push({ kind: 'cured', side, status: 'sleep' });
    } else if (m.status === 'freeze') {
      if (this.rng() < 0.2) {
        m.status = null;
        events.push({ kind: 'cured', side, status: 'freeze' });
      } else {
        events.push({ kind: 'cant', side, reason: 'freeze' });
        return false;
      }
    } else if (m.status === 'paralysis' && this.rng() < 0.25) {
      events.push({ kind: 'cant', side, reason: 'paralysis' });
      return false;
    }
    return true;
  }

  /** Brûlure et poison : 1/8 des PV max en fin de tour. */
  private residual(events: BattleEvent[]): void {
    for (const side of ['player', 'foe'] as Side[]) {
      const m = this.mon(side);
      if (m.hp <= 0 || (m.status !== 'burn' && m.status !== 'poison')) continue;
      const amount = Math.min(m.hp, Math.max(1, Math.floor(m.maxHp / 8)));
      m.hp -= amount;
      events.push({ kind: 'residual', side, status: m.status, amount });
      if (this.checkFaint(events)) return;
    }
  }

  private checkFaint(events: BattleEvent[]): boolean {
    for (const s of ['player', 'foe'] as Side[]) {
      if (this.mon(s).hp <= 0) {
        events.push({ kind: 'faint', side: s });
        events.push({ kind: 'end', winner: other(s) });
        this.over = true;
        return true;
      }
    }
    return false;
  }
}
