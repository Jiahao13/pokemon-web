import { describe, expect, test } from 'vitest';
import { deserialize, serialize, SaveStore, type SaveData } from '../../src/core/save';
import { makeMon } from '../helpers';

const sample = (): SaveData => ({
  version: 1,
  party: [makeMon()],
  box: [],
  flags: ['badge:boulder'],
  money: 1500,
  bag: { potion: 3 },
  position: { mapId: 'test', x: 3, y: 4 },
  lastHeal: { mapId: 'test', x: 1, y: 1 },
});

describe('save', () => {
  test('roundtrip_equal', () => expect(deserialize(serialize(sample()))).toEqual(sample()));
  test('null_input_returns_null', () => expect(deserialize(null)).toBeNull());
  test('invalid_json_returns_null', () => expect(deserialize('{pas du json')).toBeNull());
  test('unknown_version_returns_null', () =>
    expect(deserialize(JSON.stringify({ ...sample(), version: 99 }))).toBeNull());
  test('missing_party_returns_null', () => {
    const { party: _p, ...rest } = sample();
    expect(deserialize(JSON.stringify(rest))).toBeNull();
  });
  test('store_saves_and_loads', () => {
    const mem = new Map<string, string>();
    const store = new SaveStore({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) });
    expect(store.load()).toBeNull();
    store.save(sample());
    expect(store.load()).toEqual(sample());
  });
});

test('old_save_without_flags_gets_empty_flags', () => {
  const { flags: _f, ...old } = sample();
  expect(deserialize(JSON.stringify(old))?.flags).toEqual([]);
});

test('old_save_without_money_or_bag_gets_defaults', () => {
  const { money: _m, bag: _b, ...old } = sample();
  const loaded = deserialize(JSON.stringify(old));
  expect(loaded?.money).toBe(1000);
  expect(loaded?.bag).toEqual({ potion: 2, pokeball: 5 });
});
