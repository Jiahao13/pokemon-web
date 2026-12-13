import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseMap } from '../../src/core/grid';
import { parsePokedex } from '../../src/data/pokedex';

const dir = 'public/maps';
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const json = Object.fromEntries(files.map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))]));
const maps = Object.fromEntries(Object.entries(json).map(([id, j]) => [id, parseMap(j)]));
const dex = parsePokedex(
  JSON.parse(readFileSync('public/data/species.json', 'utf8')),
  JSON.parse(readFileSync('public/data/moves.json', 'utf8')),
);

describe.each(Object.keys(maps))('map %s', (id) => {
  const m = maps[id];
  test('has_consistent_row_widths', () => {
    for (const r of json[id].rows) expect(r.length).toBe(m.width);
  });
  test.each(m.warps.map((w, i) => [i, w] as const))('warp_%i_lands_on_free_non_warp_tile', (_i, w) => {
    const dest = maps[w.toMap];
    expect(dest, `carte ${w.toMap} inconnue`).toBeDefined();
    expect(dest.solid[w.toY]?.[w.toX], `arrivée hors carte`).toBe(false);
    expect(dest.warps.some((d) => d.x === w.toX && d.y === w.toY), 'arrivée sur un warp').toBe(false);
  });
  test('warps_are_on_free_tiles', () => {
    for (const w of m.warps) expect(m.solid[w.y][w.x]).toBe(false);
  });
  test('trainers_stand_on_free_tiles_and_use_known_species', () => {
    for (const t of json[id].trainers ?? []) {
      expect(m.solid[t.y][t.x], t.id).toBe(false);
      for (const mon of t.team) expect(dex.species.has(mon.speciesId), `${t.id} #${mon.speciesId}`).toBe(true);
    }
  });
  test('encounters_use_known_species', () => {
    for (const e of json[id].encounters?.entries ?? []) expect(dex.species.has(e.speciesId)).toBe(true);
  });
});
