import { describe, expect, test } from 'vitest';
import { calcStat } from '../../src/core/stats';
import { calcDamage } from '../../src/core/damage';
import { makeMon, move } from '../helpers';

const one = () => 1;

describe('calcStat', () => {
  test('calcStat_hp_level50_base100', () => expect(calcStat(100, 50, true)).toBe(167));
  test('calcStat_other_level50_base100', () => expect(calcStat(100, 50, false)).toBe(112));
});

describe('calcDamage', () => {
  const atk = makeMon({ types: ['water'] });
  const foe = makeMon({ types: ['normal'] });
  test('damage_neutral_baseline', () => expect(calcDamage(atk, foe, move(), one)).toBe(19));
  test('damage_stab_is_x1.5', () =>
    expect(calcDamage(atk, foe, move({ type: 'water' }), one)).toBe(28));
  test('damage_super_effective_doubles', () => {
    const fireFoe = makeMon({ types: ['fire'] });
    expect(calcDamage(makeMon({ types: ['normal'] }), fireFoe, move({ type: 'water' }), one)).toBe(38);
  });
  test('damage_immune_is_0', () => {
    const ghost = makeMon({ types: ['ghost'] });
    expect(calcDamage(atk, ghost, move({ type: 'normal' }), one)).toBe(0);
  });
  test('damage_random_range_85_to_100', () =>
    expect(calcDamage(atk, foe, move(), () => 0)).toBe(16));
  test('status_move_does_0', () =>
    expect(calcDamage(atk, foe, move({ category: 'status', power: null }), one)).toBe(0));
  test('special_uses_spa_and_spd', () => {
    const a = makeMon({ types: ['water'], stats: { spa: 200 } });
    const d = makeMon({ types: ['normal'] });
    expect(calcDamage(a, d, move({ category: 'special' }), one)).toBeGreaterThan(19);
  });
});
