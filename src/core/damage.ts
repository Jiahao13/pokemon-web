import { typeEffectiveness } from './typeChart';
import type { Mon, Move } from './types';

export function calcDamage(attacker: Mon, defender: Mon, move: Move, rng: () => number): number {
  if (move.category === 'status' || !move.power) return 0;
  const effect = typeEffectiveness(move.type, defender.species.types);
  if (effect === 0) return 0;

  const physical = move.category === 'physical';
  let a = physical ? attacker.stats.atk : attacker.stats.spa;
  if (physical && attacker.status === 'burn') a = Math.floor(a / 2);
  const d = physical ? defender.stats.def : defender.stats.spd;

  let dmg = Math.floor(Math.floor((Math.floor((2 * attacker.level) / 5) + 2) * move.power * a / d) / 50) + 2;
  dmg = Math.floor(dmg * (0.85 + 0.15 * rng()));
  if (attacker.species.types.includes(move.type)) dmg = Math.floor(dmg * 1.5);
  dmg = Math.floor(dmg * effect);
  return Math.max(1, dmg);
}
