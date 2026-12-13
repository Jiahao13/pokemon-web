import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parsePokedex } from '../../src/data/pokedex';

const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8'));

test('species_json_has_493_valid_entries', () => {
  const dex = parsePokedex(read('species.json'), read('moves.json'));
  expect(dex.species.size).toBe(493);
});

test('every_learnset_move_exists', () => {
  const dex = parsePokedex(read('species.json'), read('moves.json'));
  for (const s of dex.species.values())
    for (const l of s.learnset) expect(dex.moves.has(l.moveId), `${s.name} ${l.moveId}`).toBe(true);
});
