import { describe, expect, test } from 'vitest';
import { buildTileGrid } from '../../src/art/tilemap';
import { parseMap } from '../../src/core/grid';

describe('buildTileGrid', () => {
  test('outdoor_floor_is_grass_variant', () => {
    const g = buildTileGrid(parseMap({ id: 'a', theme: 'town', rows: ['..'] }));
    expect(g[0][0]).toMatch(/^grass[0-3]$/);
  });
  test('tree_border_and_tall_grass', () => {
    const g = buildTileGrid(parseMap({ id: 'a', rows: ['#g'] }));
    expect(g[0]).toEqual(['tree', 'tall']);
  });
  test('building_top_is_roof_and_below_is_wall', () => {
    const g = buildTileGrid(parseMap({ id: 'a', theme: 'town', rows: ['.B.', '.B.', '...'] }));
    expect(g[0][1]).toBe('roof-red');
    expect(g[1][1]).toMatch(/^wall/);
  });
  test('building_next_to_heal_tile_has_pink_roof', () => {
    const g = buildTileGrid(parseMap({ id: 'a', theme: 'town', rows: ['BBB', 'BHB', '...'] }));
    expect(g[0][1]).toBe('roof-pink');
    expect(g[1][1]).toBe('heal');
  });
  test('warp_under_building_is_a_door_gym_roof_is_blue', () => {
    const g = buildTileGrid(parseMap({
      id: 'a', theme: 'town', rows: ['BBB', 'B.B', '...'],
      warps: [{ x: 1, y: 1, toMap: 'x', toX: 0, toY: 0 }],
    }));
    expect(g[1][1]).toBe('door');
    expect(g[0][1]).toBe('roof-blue');
  });
  test('edge_warp_outdoors_is_path_indoors_is_mat', () => {
    const w = [{ x: 0, y: 0, toMap: 'x', toX: 0, toY: 0 }];
    expect(buildTileGrid(parseMap({ id: 'a', theme: 'route', rows: ['.'], warps: w }))[0][0]).toBe('path');
    expect(buildTileGrid(parseMap({ id: 'a', theme: 'indoor', rows: ['.'], warps: w }))[0][0]).toBe('mat');
  });
  test('cave_theme_uses_cave_tiles', () => {
    const g = buildTileGrid(parseMap({ id: 'a', theme: 'cave', rows: ['#.g'] }));
    expect(g[0]).toEqual(['cavewall', 'cave', 'cavepatch']);
  });
  test('indoor_theme_uses_floor_and_pillars', () => {
    const g = buildTileGrid(parseMap({ id: 'a', theme: 'indoor', rows: ['#.'] }));
    expect(g[0]).toEqual(['pillar', 'floor']);
  });
});

describe('shop building', () => {
  test('S_tile_is_a_counter_and_its_building_has_a_green_roof', () => {
    const g = buildTileGrid(parseMap({ id: 'a', theme: 'town', rows: ['BBB', 'BSB', '...'] }));
    expect(g[1][1]).toBe('shop');
    expect(g[0][1]).toBe('roof-green');
  });
});
