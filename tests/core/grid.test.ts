import { describe, expect, test } from 'vitest';
import { findWarp, parseMap, tryMove } from '../../src/core/grid';

const map = parseMap({
  id: 'm',
  rows: ['....', '.#g.', '....'],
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
