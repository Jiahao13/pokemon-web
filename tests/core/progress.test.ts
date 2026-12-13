import { describe, expect, test } from 'vitest';
import { expYield, gainExp } from '../../src/core/progress';
import { makeMon, move } from '../helpers';

describe('progress', () => {
  test('expYield_trainer_is_x1.5', () => {
    const foe = makeMon({ level: 10 });
    expect(expYield(foe, false)).toBe(120);
    expect(expYield(foe, true)).toBe(180);
  });
  test('gainExp_levels_up_and_raises_hp', () => {
    const m = makeMon({ level: 5, maxHp: 25 });
    m.exp = 125;
    const oldMax = m.maxHp;
    const levels = gainExp(m, 100, new Map());
    expect(levels).toBe(1);
    expect(m.level).toBe(6);
    expect(m.maxHp).toBeGreaterThan(oldMax);
    expect(m.hp).toBe(m.maxHp);
  });
  test('gainExp_below_threshold_keeps_level', () => {
    const m = makeMon({ level: 5 });
    m.exp = 125;
    expect(gainExp(m, 10, new Map())).toBe(0);
    expect(m.level).toBe(5);
  });
  test('gainExp_learns_move_replacing_oldest_when_full', () => {
    const moves = [1, 2, 3, 4].map((id) => move({ id, name: `m${id}` }));
    const m = makeMon({ level: 5, moves });
    m.exp = 125;
    m.species.learnset = [{ level: 6, moveId: 9 }];
    const dex = new Map([[9, move({ id: 9, name: 'new-move' })]]);
    gainExp(m, 100, dex);
    expect(m.moves.map((s) => s.move.name)).toEqual(['m2', 'm3', 'm4', 'new-move']);
  });
});
