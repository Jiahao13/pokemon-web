import { describe, expect, test } from 'vitest';
import { evolutionFor, evolveMon } from '../../src/core/evolution';
import { makeMon } from '../helpers';
import type { Species } from '../../src/core/types';

const target = (over: Partial<Species> = {}): Species => ({
  id: 2, name: 'evolved', types: ['water'], captureRate: 45, learnset: [],
  baseStats: { hp: 80, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 }, ...over,
});

describe('evolutionFor', () => {
  test('returns_target_id_when_level_reached', () => {
    const m = makeMon({ level: 16 });
    m.species.evolutions = [{ to: 2, level: 16 }];
    expect(evolutionFor(m)).toBe(2);
  });
  test('returns_null_below_required_level', () => {
    const m = makeMon({ level: 15 });
    m.species.evolutions = [{ to: 2, level: 16 }];
    expect(evolutionFor(m)).toBeNull();
  });
  test('returns_null_without_evolutions', () => expect(evolutionFor(makeMon({ level: 99 }))).toBeNull());
  test('picks_the_highest_level_requirement_met', () => {
    const m = makeMon({ level: 40 });
    m.species.evolutions = [{ to: 2, level: 16 }, { to: 3, level: 36 }];
    expect(evolutionFor(m)).toBe(3);
  });
});

describe('evolveMon', () => {
  test('changes_species_and_recomputes_stats', () => {
    const m = makeMon({ level: 16 });
    const before = m.maxHp;
    evolveMon(m, target());
    expect(m.species.id).toBe(2);
    expect(m.maxHp).not.toBe(before);
    expect(m.stats.hp).toBe(m.maxHp);
  });
  test('keeps_damage_taken_when_max_hp_rises', () => {
    const m = makeMon({ level: 16, hp: 10, maxHp: 50 });
    evolveMon(m, target());
    expect(m.hp).toBe(10 + (m.maxHp - 50));
  });
  test('keeps_moves_and_status', () => {
    const m = makeMon({ level: 16 }); m.status = 'burn';
    const moves = m.moves;
    evolveMon(m, target());
    expect(m.moves).toBe(moves);
    expect(m.status).toBe('burn');
  });
  test('fainted_mon_stays_fainted', () => {
    const m = makeMon({ level: 16, hp: 0 });
    evolveMon(m, target());
    expect(m.hp).toBe(0);
  });
});
