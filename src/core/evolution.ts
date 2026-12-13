import { calcStat } from './stats';
import type { Mon, Species } from './types';

/** Espèce dans laquelle `mon` peut évoluer (niveau atteint), ou null. Prend l'exigence la plus haute satisfaite. */
export function evolutionFor(mon: Mon): number | null {
  const ready = (mon.species.evolutions ?? []).filter((e) => mon.level >= e.level);
  if (ready.length === 0) return null;
  return ready.reduce((a, b) => (b.level > a.level ? b : a)).to;
}

/** Change l'espèce de `mon` et recalcule ses statistiques ; capacités, statut et dégâts subis sont conservés. */
export function evolveMon(mon: Mon, into: Species): void {
  const b = into.baseStats;
  const oldMax = mon.maxHp;
  mon.species = into;
  mon.stats = {
    hp: calcStat(b.hp, mon.level, true),
    atk: calcStat(b.atk, mon.level, false),
    def: calcStat(b.def, mon.level, false),
    spa: calcStat(b.spa, mon.level, false),
    spd: calcStat(b.spd, mon.level, false),
    spe: calcStat(b.spe, mon.level, false),
  };
  mon.maxHp = mon.stats.hp;
  if (mon.hp > 0) mon.hp = Math.min(mon.maxHp, mon.hp + (mon.maxHp - oldMax));
}
