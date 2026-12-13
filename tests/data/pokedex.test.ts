import { describe, expect, test } from 'vitest';
import { parsePokedex } from '../../src/data/pokedex';

const stats = { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 };
const species = (over: object = {}) => ({
  id: 1, name: 'bulbasaur', types: ['grass', 'poison'], baseStats: stats,
  captureRate: 45, learnset: [{ level: 1, moveId: 33 }], ...over,
});
const moves = [{ id: 33, name: 'tackle', type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35 }];

describe('parsePokedex', () => {
  test('parses_valid_entry', () => {
    const dex = parsePokedex([species()], moves);
    expect(dex.species.get(1)?.name).toBe('bulbasaur');
    expect(dex.moves.get(33)?.power).toBe(40);
  });
  test('rejects_unknown_type', () => {
    expect(() => parsePokedex([species({ types: ['fairy'] })], moves)).toThrow(/type/i);
  });
  test('rejects_id_above_493', () => {
    expect(() => parsePokedex([species({ id: 494 })], moves)).toThrow(/id/i);
  });
});
