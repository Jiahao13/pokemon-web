import type { Mon } from './types';

export type Ball = 'pokeball' | 'greatball' | 'ultraball' | 'masterball';

const BALL_BONUS: Record<Exclude<Ball, 'masterball'>, number> = {
  pokeball: 1, greatball: 1.5, ultraball: 2,
};

function modifiedRate(foe: Mon, ball: Exclude<Ball, 'masterball'>): number {
  const hpFactor = (3 * foe.maxHp - 2 * foe.hp) / (3 * foe.maxHp);
  const status = foe.status === 'sleep' || foe.status === 'freeze' ? 2 : foe.status ? 1.5 : 1;
  return hpFactor * foe.species.captureRate * BALL_BONUS[ball] * status;
}

const shakeChance = (a: number) => Math.min(1, 1 / Math.pow(255 / a, 0.1875));

export function catchProbability(foe: Mon, ball: Ball): number {
  if (ball === 'masterball') return 1;
  const a = modifiedRate(foe, ball);
  if (a >= 255) return 1;
  return Math.pow(shakeChance(a), 4);
}

export function attemptCapture(
  foe: Mon, ball: Ball, rng: () => number,
): { caught: boolean; shakes: 0 | 1 | 2 | 3 | 4 } {
  if (ball === 'masterball') return { caught: true, shakes: 4 };
  const a = modifiedRate(foe, ball);
  if (a >= 255) return { caught: true, shakes: 4 };
  const b = shakeChance(a);
  let shakes = 0;
  while (shakes < 4 && rng() < b) shakes++;
  return { caught: shakes === 4, shakes: shakes as 0 | 1 | 2 | 3 | 4 };
}
