import type { Mon, Move, PokemonType, Stats } from '../src/core/types';

export const move = (over: Partial<Move> = {}): Move => ({
  id: 1, name: 'test-move', type: 'normal', category: 'physical',
  power: 40, accuracy: 100, pp: 10, ...over,
});

export function makeMon(over: {
  types?: PokemonType[]; level?: number; hp?: number; maxHp?: number;
  stats?: Partial<Stats>; moves?: Move[]; captureRate?: number; id?: number;
} = {}): Mon {
  const stats: Stats = { hp: 100, atk: 100, def: 100, spa: 100, spd: 100, spe: 100, ...over.stats };
  const maxHp = over.maxHp ?? 100;
  return {
    species: {
      id: over.id ?? 1, name: 'test', types: over.types ?? ['water'],
      baseStats: stats, captureRate: over.captureRate ?? 45, learnset: [],
    },
    level: over.level ?? 50,
    hp: over.hp ?? maxHp,
    maxHp,
    stats,
    moves: (over.moves ?? [move()]).map((m) => ({ move: m, pp: m.pp })),
    status: null,
  };
}
