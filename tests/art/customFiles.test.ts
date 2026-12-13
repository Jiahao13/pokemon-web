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
