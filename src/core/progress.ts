import { calcStat } from './stats';
import type { Mon, Move } from './types';

/** Expérience gagnée en battant \`foe\` (approximation : niveau x 12, x1.5 contre un dresseur). */
export function expYield(foe: Mon, isTrainer: boolean): number {
  return Math.floor(foe.level * 12 * (isTrainer ? 1.5 : 1));
}

/** Ajoute de l'expérience (courbe niveau³). Renvoie le nombre de niveaux gagnés. */
export function gainExp(mon: Mon, amount: number, moves: Map<number, Move>): number {
  mon.exp = (mon.exp ?? mon.level ** 3) + amount;
  let gained = 0;
  while (mon.level < 100 && mon.exp >= (mon.level + 1) ** 3) {
    mon.level += 1;
    gained += 1;
    const b = mon.species.baseStats;
    const oldMax = mon.maxHp;
    mon.stats = {
      hp: calcStat(b.hp, mon.level, true),
      atk: calcStat(b.atk, mon.level, false),
      def: calcStat(b.def, mon.level, false),
      spa: calcStat(b.spa, mon.level, false),
      spd: calcStat(b.spd, mon.level, false),
      spe: calcStat(b.spe, mon.level, false),
    };
    mon.maxHp = mon.stats.hp;
    mon.hp = Math.min(mon.maxHp, mon.hp + (mon.maxHp - oldMax));
    for (const l of mon.species.learnset) {
      const move = moves.get(l.moveId);
      if (l.level !== mon.level || !move || mon.moves.some((s) => s.move.id === move.id)) continue;
      if (mon.moves.length >= 4) mon.moves.shift();
      mon.moves.push({ move, pp: move.pp });
    }
  }
  return gained;
}
