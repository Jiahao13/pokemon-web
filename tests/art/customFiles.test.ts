import { describe, expect, test } from 'vitest';
import { parseCustomFiles } from '../../src/art/customFiles';

describe('parseCustomFiles', () => {
  test('front_and_back_images_are_indexed_by_species_id', () => {
    const m = parseCustomFiles(['25.png', '25-back.png', '1.gif']);
    expect(m.front).toEqual({ 25: '25.png', 1: '1.gif' });
    expect(m.back).toEqual({ 25: '25-back.png' });
  });
  test('extension_is_case_insensitive_webp_allowed', () => {
    expect(parseCustomFiles(['7.PNG', '9.webp']).front).toEqual({ 7: '7.PNG', 9: '9.webp' });
  });
  test('ignores_other_files_and_out_of_range_ids', () => {
    const m = parseCustomFiles(['readme.txt', '0.png', '494.png', 'pikachu.png', '12.txt', '.gitkeep']);
    expect(m).toEqual({ front: {}, back: {} });
  });
});

import { planImport } from '../../src/art/customFiles';

describe('planImport', () => {
  test('maps_front_and_back_names_to_custom_names', () => {
    const plan = planImport(['25.png', '1.png'], ['25.png']);
    expect(plan).toEqual([
      { from: '1.png', to: '1.png' },
      { from: '25.png', to: '25.png' },
      { from: 'back/25.png', to: '25-back.png' },
    ]);
  });
  test('skips_forms_out_of_range_and_other_files', () => {
    const plan = planImport(['10001.png', '494.png', '201-a.png', '0.png', 'x.txt', '7.png'], ['10001.png', 'shiny.png']);
    expect(plan).toEqual([{ from: '7.png', to: '7.png' }]);
  });
});

import { parseTileFiles } from '../../src/art/customFiles';

describe('parseTileFiles', () => {
  test('keeps_known_tile_names_with_any_image_extension', () => {
    expect(parseTileFiles(['grass0.png', 'roof-red.PNG', 'tree.webp'])).toEqual({
      grass0: 'grass0.png', 'roof-red': 'roof-red.PNG', tree: 'tree.webp',
    });
  });
  test('ignores_unknown_names_and_other_files', () => {
    expect(parseTileFiles(['lava.png', 'tree.txt', '.gitkeep'])).toEqual({});
  });
});
