import { describe, expect, test } from 'vitest';
import { findWarp, parseMap, trainerSees, tryMove } from '../../src/core/grid';

const map = parseMap({
  id: 'm',
  rows: ['....', '.#gH', '....'],
  warps: [{ x: 3, y: 2, toMap: 'n', toX: 0, toY: 0 }],
});

describe('grid', () => {
  test('parses_grass_and_solid', () => {
    expect(map.solid[1][1]).toBe(true);
    expect(map.grass[1][2]).toBe(true);
  });
  test('moves_into_free_tile', () => expect(tryMove(map, { x: 0, y: 0 }, 'right')).toEqual({ x: 1, y: 0 }));
  test('blocked_by_solid_tile_stays', () => expect(tryMove(map, { x: 1, y: 0 }, 'down')).toEqual({ x: 1, y: 0 }));
  test.each([
    ['up', { x: 0, y: 0 }], ['left', { x: 0, y: 0 }],
    ['right', { x: 3, y: 0 }], ['down', { x: 0, y: 2 }],
  ] as const)('blocked_by_map_edge_%s', (dir, pos) => {
    const start = dir === 'right' ? { x: 3, y: 0 } : dir === 'down' ? { x: 0, y: 2 } : { x: 0, y: 0 };
    expect(tryMove(map, start, dir)).toEqual(pos);
  });
  test('findWarp_returns_warp_on_tile', () => expect(findWarp(map, { x: 3, y: 2 })?.toMap).toBe('n'));
  test('findWarp_null_elsewhere', () => expect(findWarp(map, { x: 0, y: 0 })).toBeNull());
});

describe('trainers and blocking', () => {
  test('parses_heal_tile', () => expect(map.heal[1][3]).toBe(true));
  test('npc_blocks_movement', () =>
    expect(tryMove(map, { x: 0, y: 0 }, 'right', [{ x: 1, y: 0 }])).toEqual({ x: 0, y: 0 }));
  const t = { x: 0, y: 0, facing: 'right' as const, sight: 3 };
  test('trainer_sees_player_in_line', () => expect(trainerSees(map, t, { x: 3, y: 0 })).toBe(true));
  test('trainer_does_not_see_beyond_range', () => expect(trainerSees(map, t, { x: 4, y: 0 })).toBe(false));
  test('trainer_does_not_see_behind_wall', () => {
    const wall = { x: 0, y: 1, facing: 'right' as const, sight: 3 };
    expect(trainerSees(map, wall, { x: 3, y: 1 })).toBe(false);
  });
  test('trainer_does_not_see_sideways', () => expect(trainerSees(map, t, { x: 0, y: 2 })).toBe(false));
});

describe('terrain characters', () => {
  const m = parseMap({ id: 't', rows: ['.BRW#'] });
  test.each([[1, 'building'], [2, 'rock'], [3, 'water'], [4, 'tree']])('char_%i_%s_is_solid', (x) =>
    expect(m.solid[0][x]).toBe(true));
  test('floor_is_walkable', () => expect(m.solid[0][0]).toBe(false));
  test('theme_defaults_to_route', () => expect(m.theme).toBe('route'));
  test('theme_is_read_from_json', () => expect(parseMap({ id: 't', rows: ['.'], theme: 'cave' }).theme).toBe('cave'));
  test('rows_are_kept_for_rendering', () => expect(m.rows).toEqual(['.BRW#']));
});

describe('shop tile', () => {
  test('S_is_a_walkable_shop_tile', () => {
    const m = parseMap({ id: 's', rows: ['.S'] });
    expect(m.shop[0][1]).toBe(true);
    expect(m.solid[0][1]).toBe(false);
    expect(m.shop[0][0]).toBe(false);
  });
});
