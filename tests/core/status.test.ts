import { describe, expect, test } from 'vitest';
import { Battle } from '../../src/core/battle';
import { calcDamage } from '../../src/core/damage';
import { canInflict } from '../../src/core/status';
import { makeMon, move } from '../helpers';

const thunderWave = move({ id: 86, name: 'thunder-wave', type: 'electric', category: 'status', power: null, accuracy: 100, ailment: { status: 'paralysis', chance: 100 } });
const ember = move({ id: 52, name: 'ember', type: 'fire', category: 'special', power: 40, accuracy: 100, ailment: { status: 'burn', chance: 10 } });
const splash = move({ id: 150, name: 'splash', type: 'normal', category: 'status', power: null, accuracy: null });
const tackle = move({ id: 33, name: 'tackle', power: 40 });
const fast = (o = {}) => makeMon({ stats: { spe: 200 }, ...o });

describe('canInflict', () => {
  test('mon_with_status_cannot_get_another', () => {
    const m = makeMon(); m.status = 'burn';
    expect(canInflict(m, 'poison')).toBe(false);
  });
  test('fire_types_are_immune_to_burn', () => expect(canInflict(makeMon({ types: ['fire'] }), 'burn')).toBe(false));
  test('poison_and_steel_are_immune_to_poison', () => {
    expect(canInflict(makeMon({ types: ['poison'] }), 'poison')).toBe(false);
    expect(canInflict(makeMon({ types: ['steel'] }), 'poison')).toBe(false);
  });
  test('ice_types_are_immune_to_freeze', () => expect(canInflict(makeMon({ types: ['ice'] }), 'freeze')).toBe(false));
  test('electric_types_can_be_paralysed_in_gen4', () => expect(canInflict(makeMon({ types: ['electric'] }), 'paralysis')).toBe(true));
});

describe('inflicting', () => {
  test('status_move_paralyses_target', () => {
    const b = new Battle(fast({ moves: [thunderWave] }), makeMon({ moves: [tackle] }), () => 0.99);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(b.foe.status).toBe('paralysis');
    expect(ev).toContainEqual({ kind: 'status', side: 'foe', status: 'paralysis' });
  });
  test('status_move_deals_no_damage_event', () => {
    const b = new Battle(fast({ moves: [thunderWave] }), makeMon({ moves: [tackle] }), () => 0.99);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(ev.filter((e) => e.kind === 'damage' && e.side === 'foe')).toEqual([]);
  });
  test('status_move_fails_on_already_statused_target', () => {
    const foe = makeMon({ moves: [tackle] }); foe.status = 'poison';
    const b = new Battle(fast({ moves: [thunderWave] }), foe, () => 0.99);
    b.resolveTurn({ kind: 'move', index: 0 });
    expect(foe.status).toBe('poison');
  });
  test('side_effect_applies_when_roll_is_under_chance', () => {
    const b = new Battle(fast({ moves: [ember] }), makeMon({ moves: [tackle] }), () => 0.05);
    b.resolveTurn({ kind: 'move', index: 0 });
    expect(b.foe.status).toBe('burn');
  });
  test('side_effect_skipped_when_roll_is_over_chance', () => {
    const b = new Battle(fast({ moves: [ember] }), makeMon({ moves: [tackle] }), () => 0.5);
    b.resolveTurn({ kind: 'move', index: 0 });
    expect(b.foe.status).toBeNull();
  });
  test('fainted_target_gets_no_status', () => {
    const foe = makeMon({ hp: 1, moves: [tackle] });
    const b = new Battle(fast({ moves: [ember] }), foe, () => 0.05);
    b.resolveTurn({ kind: 'move', index: 0 });
    expect(foe.status).toBeNull();
  });
  test('sleep_move_sets_a_sleep_counter_of_1_to_4', () => {
    const sleepPowder = move({ id: 79, name: 'sleep-powder', type: 'grass', category: 'status', power: null, accuracy: 100, ailment: { status: 'sleep', chance: 100 } });
    const b = new Battle(fast({ moves: [sleepPowder] }), makeMon({ moves: [tackle] }), () => 0.99);
    b.resolveTurn({ kind: 'move', index: 0 });
    expect(b.foe.status).toBe('sleep');
    expect(b.foe.sleep).toBeGreaterThanOrEqual(1);
    expect(b.foe.sleep).toBeLessThanOrEqual(4);
  });
});

describe('effects on acting', () => {
  test('paralysed_mon_is_fully_paralysed_when_roll_under_25_percent', () => {
    const me = makeMon({ moves: [tackle] }); me.status = 'paralysis';
    const b = new Battle(me, makeMon({ moves: [splash] }), () => 0.1);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(ev).toContainEqual({ kind: 'cant', side: 'player', reason: 'paralysis' });
    expect(b.foe.hp).toBe(100);
  });
  test('paralysed_mon_acts_when_roll_is_high', () => {
    const me = makeMon({ moves: [tackle] }); me.status = 'paralysis';
    const b = new Battle(me, makeMon({ moves: [splash] }), () => 0.9);
    b.resolveTurn({ kind: 'move', index: 0 });
    expect(b.foe.hp).toBeLessThan(100);
  });
  test('paralysis_quarters_speed_for_turn_order', () => {
    const me = makeMon({ stats: { spe: 150 }, moves: [tackle] }); me.status = 'paralysis';
    const b = new Battle(me, makeMon({ stats: { spe: 100 }, moves: [tackle] }), () => 0.9);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(ev.find((e) => e.kind === 'used')).toMatchObject({ side: 'foe' });
  });
  test('sleeping_mon_cannot_act_and_counter_drops', () => {
    const me = makeMon({ moves: [tackle] }); me.status = 'sleep'; me.sleep = 3;
    const b = new Battle(me, makeMon({ moves: [splash] }), () => 0.9);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(ev).toContainEqual({ kind: 'cant', side: 'player', reason: 'sleep' });
    expect(me.sleep).toBe(2);
    expect(b.foe.hp).toBe(100);
  });
  test('mon_wakes_up_and_acts_when_counter_reaches_zero', () => {
    const me = makeMon({ moves: [tackle] }); me.status = 'sleep'; me.sleep = 1;
    const b = new Battle(me, makeMon({ moves: [splash] }), () => 0.9);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(ev).toContainEqual({ kind: 'cured', side: 'player', status: 'sleep' });
    expect(me.status).toBeNull();
    expect(b.foe.hp).toBeLessThan(100);
  });
  test('frozen_mon_cannot_act_unless_it_thaws_20_percent', () => {
    const me = makeMon({ moves: [tackle] }); me.status = 'freeze';
    const b = new Battle(me, makeMon({ moves: [splash] }), () => 0.5);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(ev).toContainEqual({ kind: 'cant', side: 'player', reason: 'freeze' });
    expect(me.status).toBe('freeze');
  });
  test('frozen_mon_thaws_and_acts_when_roll_under_20_percent', () => {
    const me = makeMon({ moves: [tackle] }); me.status = 'freeze';
    const b = new Battle(me, makeMon({ moves: [splash] }), () => 0.1);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(ev).toContainEqual({ kind: 'cured', side: 'player', status: 'freeze' });
    expect(me.status).toBeNull();
    expect(b.foe.hp).toBeLessThan(100);
  });
});

describe('residual damage and burn', () => {
  test('burn_and_poison_cost_one_eighth_at_end_of_turn', () => {
    const me = makeMon({ moves: [splash] }); me.status = 'burn';
    const foe = makeMon({ moves: [splash] }); foe.status = 'poison';
    const b = new Battle(me, foe, () => 0.9);
    b.resolveTurn({ kind: 'move', index: 0 });
    expect(me.hp).toBe(88);
    expect(foe.hp).toBe(88);
  });
  test('residual_damage_is_at_least_1', () => {
    const me = makeMon({ maxHp: 4, moves: [splash] }); me.status = 'poison';
    const b = new Battle(me, makeMon({ moves: [splash] }), () => 0.9);
    b.resolveTurn({ kind: 'move', index: 0 });
    expect(me.hp).toBe(3);
  });
  test('residual_damage_can_faint_and_end_the_battle', () => {
    const me = makeMon({ hp: 5, moves: [splash] }); me.status = 'burn';
    const b = new Battle(me, makeMon({ moves: [splash] }), () => 0.9);
    const ev = b.resolveTurn({ kind: 'move', index: 0 });
    expect(ev).toContainEqual({ kind: 'faint', side: 'player' });
    expect(ev).toContainEqual({ kind: 'end', winner: 'foe' });
    expect(b.isOver()).toBe(true);
  });
  test('burn_halves_physical_damage', () => {
    const a = makeMon(); const d = makeMon();
    const normal = calcDamage(a, d, tackle, () => 0.5);
    a.status = 'burn';
    expect(calcDamage(a, d, tackle, () => 0.5)).toBeLessThan(normal);
  });
  test('burn_does_not_reduce_special_damage', () => {
    const a = makeMon(); const d = makeMon();
    const special = move({ category: 'special' });
    const normal = calcDamage(a, d, special, () => 0.5);
    a.status = 'burn';
    expect(calcDamage(a, d, special, () => 0.5)).toBe(normal);
  });
});
