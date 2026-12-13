import { describe, expect, test } from 'vitest';
import { attemptCapture, catchProbability } from '../../src/core/capture';
import { makeMon } from '../helpers';

const foe = (over = {}) => makeMon({ captureRate: 45, maxHp: 100, ...over });

describe('capture', () => {
  test('masterball_always_catches', () => {
    expect(attemptCapture(foe(), 'masterball', () => 0.999)).toEqual({ caught: true, shakes: 4 });
  });
  test('low_hp_raises_probability', () => {
    expect(catchProbability(foe({ hp: 1 }), 'pokeball')).toBeGreaterThan(catchProbability(foe(), 'pokeball'));
  });
  test('sleep_or_freeze_raises_probability', () => {
    const asleep = foe();
    asleep.status = 'sleep';
    expect(catchProbability(asleep, 'pokeball')).toBeGreaterThan(catchProbability(foe(), 'pokeball'));
  });
  test('greatball_beats_pokeball', () => {
    expect(catchProbability(foe(), 'greatball')).toBeGreaterThan(catchProbability(foe(), 'pokeball'));
  });
  test('probability_never_exceeds_1', () => {
    const easy = foe({ hp: 1, captureRate: 255 });
    easy.status = 'sleep';
    expect(catchProbability(easy, 'ultraball')).toBeLessThanOrEqual(1);
  });
  test('failed_roll_gives_0_shakes', () => {
    expect(attemptCapture(foe(), 'pokeball', () => 0.999999)).toEqual({ caught: false, shakes: 0 });
  });
});
