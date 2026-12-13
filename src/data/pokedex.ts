import { ALL_TYPES, type Move, type Species } from '../core/types';

export interface Pokedex {
  species: Map<number, Species>;
  moves: Map<number, Move>;
}

function fail(msg: string): never {
  throw new Error(`Pokedex invalide : ${msg}`);
}

export function parsePokedex(speciesJson: unknown, movesJson: unknown): Pokedex {
  if (!Array.isArray(speciesJson) || !Array.isArray(movesJson)) fail('tableaux attendus');
  const species = new Map<number, Species>();
  for (const s of speciesJson as Species[]) {
    if (!Number.isInteger(s.id) || s.id < 1 || s.id > 493) fail(`id hors 1-493 : ${s.id}`);
    if (!Array.isArray(s.types) || s.types.length < 1 || s.types.length > 2) fail(`types de #${s.id}`);
    for (const t of s.types) if (!ALL_TYPES.includes(t)) fail(`type inconnu "${t}" pour #${s.id}`);
    if (!s.baseStats || !Array.isArray(s.learnset)) fail(`données manquantes pour #${s.id}`);
    species.set(s.id, s);
  }
  const moves = new Map<number, Move>();
  for (const m of movesJson as Move[]) {
    if (!ALL_TYPES.includes(m.type)) fail(`type inconnu "${m.type}" pour la capacité ${m.id}`);
    moves.set(m.id, m);
  }
  return { species, moves };
}

export async function loadPokedex(): Promise<Pokedex> {
  const base = import.meta.env.BASE_URL;
  const [s, m] = await Promise.all([
    fetch(`${base}data/species.json`).then((r) => r.json()),
    fetch(`${base}data/moves.json`).then((r) => r.json()),
  ]);
  return parsePokedex(s, m);
}
