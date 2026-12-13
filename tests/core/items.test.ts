import { describe, expect, test } from 'vitest';
import {
  addItem, bagCount, buyItem, healMon, ITEMS, prizeMoney, removeItem, swapParty,
} from '../../src/core/items';
import type { SaveData } from '../../src/core/save';
import { makeMon } from '../helpers';

const base = (over: Partial<SaveData> = {}): SaveData => ({
  version: 1, party: [makeMon()], box: [], flags: [], money: 1000, bag: { potion: 2 },
  position: { mapId: 'a', x: 0, y: 0 }, lastHeal: { mapId: 'a', x: 0, y: 0 }, ...over,
});

describe('bag', () => {
  test('bagCount_is_0_for_missing_item', () => expect(bagCount(base(), 'pokeball')).toBe(0));
  test('addItem_increases_count', () => expect(bagCount(addItem(base(), 'potion', 3), 'potion')).toBe(5));
  test('removeItem_decreases_count', () => expect(bagCount(removeItem(base(), 'potion')!, 'potion')).toBe(1));
  test('removeItem_returns_null_when_not_enough', () => expect(removeItem(base(), 'potion', 3)).toBeNull());
  test('removing_last_item_drops_the_key', () => {
    expect(removeItem(base({ bag: { potion: 1 } }), 'potion')!.bag).toEqual({});
  });
});

describe('shop', () => {
  test('prices_follow_gen4', () => {
    expect([ITEMS.potion.price, ITEMS.pokeball.price, ITEMS.greatball.price]).toEqual([300, 200, 600]);
  });
  test('buyItem_deducts_money_and_adds_items', () => {
    const s = buyItem(base(), 'pokeball', 3)!;
    expect(s.money).toBe(400);
    expect(bagCount(s, 'pokeball')).toBe(3);
  });
  test('buyItem_returns_null_when_too_poor', () => expect(buyItem(base({ money: 100 }), 'potion', 1)).toBeNull());
  test('buyItem_rejects_non_positive_quantity', () => {
    expect(buyItem(base(), 'potion', 0)).toBeNull();
    expect(buyItem(base(), 'potion', -2)).toBeNull();
  });
  test('buyItem_does_not_mutate_input', () => {
    const s = base();
    buyItem(s, 'potion', 1);
    expect(s.money).toBe(1000);
  });
});

describe('healMon', () => {
  test('heals_up_to_max_hp_and_returns_healed_amount', () => {
    const m = makeMon({ hp: 90, maxHp: 100 });
    expect(healMon(m, 20)).toBe(10);
    expect(m.hp).toBe(100);
  });
  test('heals_the_full_amount_when_room', () => {
    const m = makeMon({ hp: 10, maxHp: 100 });
    expect(healMon(m, 20)).toBe(20);
    expect(m.hp).toBe(30);
  });
  test('does_nothing_on_fainted_mon', () => {
    const m = makeMon({ hp: 0 });
    expect(healMon(m, 20)).toBe(0);
    expect(m.hp).toBe(0);
  });
  test('does_nothing_at_full_hp', () => expect(healMon(makeMon(), 20)).toBe(0));
});

describe('prizeMoney_and_swap', () => {
  test('trainer_prize_scales_with_level', () => expect(prizeMoney(10, false)).toBe(240));
  test('leader_prize_is_bigger', () => expect(prizeMoney(10, true)).toBeGreaterThan(prizeMoney(10, false)));
  test('swapParty_swaps_two_members_without_mutating', () => {
    const a = makeMon({ id: 1 }), b = makeMon({ id: 2 });
    const party = [a, b];
    expect(swapParty(party, 0, 1)).toEqual([b, a]);
    expect(party).toEqual([a, b]);
  });
  test('swapParty_ignores_bad_indexes', () => {
    const party = [makeMon()];
    expect(swapParty(party, 0, 5)).toEqual(party);
  });
});
