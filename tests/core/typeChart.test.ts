import { describe, expect, test } from 'vitest';
import { typeEffectiveness } from '../../src/core/typeChart';

describe('typeEffectiveness', () => {
  test('water_vs_fire_is_2', () => expect(typeEffectiveness('water', ['fire'])).toBe(2));
  test('electric_vs_ground_is_0', () => expect(typeEffectiveness('electric', ['ground'])).toBe(0));
  test('fire_vs_water_rock_is_0.25', () => expect(typeEffectiveness('fire', ['water', 'rock'])).toBe(0.25));
  test('ground_vs_flying_is_0', () => expect(typeEffectiveness('ground', ['flying'])).toBe(0));
  test('ghost_vs_normal_is_0', () => expect(typeEffectiveness('ghost', ['normal'])).toBe(0));
  test('ghost_vs_steel_is_0.5', () => expect(typeEffectiveness('ghost', ['steel'])).toBe(0.5));
  test('dark_vs_steel_is_0.5', () => expect(typeEffectiveness('dark', ['steel'])).toBe(0.5));
  test('normal_vs_normal_is_1', () => expect(typeEffectiveness('normal', ['normal'])).toBe(1));
});
