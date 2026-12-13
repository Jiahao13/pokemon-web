import { describe, expect, test } from 'vitest';
import { rollEncounter, type EncounterTable } from '../../src/core/encounters';

const table: EncounterTable = {
  rate: 0.2,
  entries: [
    { speciesId: 16, minLevel: 2, maxLevel: 4, weight: 3 },
    { speciesId: 19, minLevel: 3, maxLevel: 3, weight: 1 },
  ],
};
const seq = (...v: number[]) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };

describe('rollEncounter', () => {
  test('no_encounter_off_grass', () => expect(rollEncounter(table, false, () => 0)).toBeNull());
  test('no_encounter_when_rng_above_rate', () => expect(rollEncounter(table, true, () => 0.5)).toBeNull());
  test('weighted_pick_respects_weights', () => {
    expect(rollEncounter(table, true, seq(0.1, 0.1, 0))?.speciesId).toBe(16);
    expect(rollEncounter(table, true, seq(0.1, 0.9, 0))?.speciesId).toBe(19);
  });
  test('level_within_range', () => {
    expect(rollEncounter(table, true, seq(0.1, 0, 0.999))?.level).toBe(4);
    expect(rollEncounter(table, true, seq(0.1, 0, 0))?.level).toBe(2);
  });
  test('empty_table_returns_null', () =>
    expect(rollEncounter({ rate: 1, entries: [] }, true, () => 0)).toBeNull());
});
