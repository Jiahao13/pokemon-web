import { describe, expect, test } from 'vitest';
import { addCaught, applyWhiteout } from '../../src/core/game';
import type { SaveData } from '../../src/core/save';
import { makeMon } from '../helpers';

const base = (party = [makeMon()]): SaveData => ({
  version: 1, party, box: [],
  flags: [],
  money: 1000,
  bag: {},
  position: { mapId: 'route', x: 9, y: 9 },
  lastHeal: { mapId: 'town', x: 2, y: 2 },
});

describe('game', () => {
  test('whiteout_heals_party_and_returns_to_last_heal', () => {
    const hurt = makeMon({ hp: 0 });
    hurt.status = 'poison';
    const out = applyWhiteout(base([hurt]));
    expect(out.party[0].hp).toBe(out.party[0].maxHp);
    expect(out.party[0].status).toBeNull();
    expect(out.position).toEqual({ mapId: 'town', x: 2, y: 2 });
  });
  test('whiteout_restores_pp', () => {
    const m = makeMon();
    m.moves[0].pp = 0;
    expect(applyWhiteout(base([m])).party[0].moves[0].pp).toBe(m.moves[0].move.pp);
  });
  test('addCaught_goes_to_party_when_room', () => {
    const out = addCaught(base(), makeMon());
    expect(out.party).toHaveLength(2);
    expect(out.box).toHaveLength(0);
  });
  test('addCaught_goes_to_box_when_party_full', () => {
    const full = base(Array.from({ length: 6 }, () => makeMon()));
    const out = addCaught(full, makeMon());
    expect(out.party).toHaveLength(6);
    expect(out.box).toHaveLength(1);
  });
});

import { hasFlag, healAtCenter, setFlag } from '../../src/core/game';

describe('flags and center', () => {
  test('setFlag_then_hasFlag', () => {
    const s = setFlag(base(), 'trainer:bug1');
    expect(hasFlag(s, 'trainer:bug1')).toBe(true);
    expect(hasFlag(base(), 'trainer:bug1')).toBe(false);
  });
  test('setFlag_is_idempotent', () => {
    expect(setFlag(setFlag(base(), 'a'), 'a').flags).toEqual(['a']);
  });
  test('healAtCenter_heals_and_sets_last_heal', () => {
    const hurt = makeMon({ hp: 3 });
    const out = healAtCenter({ ...base([hurt]), position: { mapId: 'viridian', x: 4, y: 4 } });
    expect(out.party[0].hp).toBe(out.party[0].maxHp);
    expect(out.lastHeal).toEqual({ mapId: 'viridian', x: 4, y: 4 });
  });
});

import { warpAllowed } from '../../src/core/game';

describe('gated warps', () => {
  const open = { x: 0, y: 0, toMap: 'a', toX: 0, toY: 0 };
  const gated = { ...open, requires: 'badge:boulder' };
  test('warp_without_requirement_is_allowed', () => expect(warpAllowed(base(), open)).toBe(true));
  test('gated_warp_blocked_without_flag', () => expect(warpAllowed(base(), gated)).toBe(false));
  test('gated_warp_allowed_with_flag', () =>
    expect(warpAllowed(setFlag(base(), 'badge:boulder'), gated)).toBe(true));
});

describe('whiteout money', () => {
  test('whiteout_halves_money', () => {
    expect(applyWhiteout({ ...base(), money: 1001 }).money).toBe(500);
  });
});
