import type { Mon, Move, Species, Stats } from './types';

const IV = 15;

export function calcStat(base: number, level: number, isHp: boolean): number {
  const core = Math.floor(((2 * base + IV) * level) / 100);
  return isHp ? core + level + 10 : core + 5;
}

export function createMon(species: Species, level: number, moves: Move[]): Mon {
  const b = species.baseStats;
  const stats: Stats = {
    hp: calcStat(b.hp, level, true),
    atk: calcStat(b.atk, level, false),
    def: calcStat(b.def, level, false),
    spa: calcStat(b.spa, level, false),
    spd: calcStat(b.spd, level, false),
    spe: calcStat(b.spe, level, false),
  };
  return {
    species, level, hp: stats.hp, maxHp: stats.hp, stats,
    moves: moves.slice(0, 4).map((move) => ({ move, pp: move.pp })),
    status: null,
    exp: level ** 3,
  };
}
