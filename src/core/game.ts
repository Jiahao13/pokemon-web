import type { SaveData } from './save';
import type { Mon } from './types';

const heal = (m: Mon): Mon => ({
  ...m,
  hp: m.maxHp,
  status: null,
  moves: m.moves.map((s) => ({ move: s.move, pp: s.move.pp })),
});

export function applyWhiteout(save: SaveData): SaveData {
  // Comme dans les jeux : on perd la moitié de son argent.
  return { ...save, party: save.party.map(heal), position: { ...save.lastHeal }, money: Math.floor(save.money / 2) };
}

export function addCaught(save: SaveData, mon: Mon): SaveData {
  return save.party.length < 6
    ? { ...save, party: [...save.party, mon] }
    : { ...save, box: [...save.box, mon] };
}

import type { Move, Species } from './types';

/** Les 4 dernières capacités apprises au niveau donné ou avant. */
export function movesAtLevel(species: Species, level: number, moves: Map<number, Move>): Move[] {
  const known = species.learnset.filter((l) => l.level <= level && moves.has(l.moveId));
  const unique = [...new Map(known.map((l) => [l.moveId, moves.get(l.moveId)!])).values()];
  return unique.slice(-4);
}

export const hasFlag = (save: SaveData, flag: string): boolean => save.flags.includes(flag);

export function setFlag(save: SaveData, flag: string): SaveData {
  return hasFlag(save, flag) ? save : { ...save, flags: [...save.flags, flag] };
}

export function healAtCenter(save: SaveData): SaveData {
  return { ...save, party: save.party.map(heal), lastHeal: { ...save.position } };
}

import type { Warp } from './grid';

export function warpAllowed(save: SaveData, warp: Warp): boolean {
  return !warp.requires || hasFlag(save, warp.requires);
}
