export interface EncounterTable {
  rate: number;
  entries: { speciesId: number; minLevel: number; maxLevel: number; weight: number }[];
}

export function rollEncounter(
  table: EncounterTable, onGrass: boolean, rng: () => number,
): { speciesId: number; level: number } | null {
  if (!onGrass || table.entries.length === 0) return null;
  if (rng() >= table.rate) return null;
  const total = table.entries.reduce((s, e) => s + e.weight, 0);
  let roll = rng() * total;
  const entry = table.entries.find((e) => (roll -= e.weight) < 0) ?? table.entries[table.entries.length - 1];
  const level = entry.minLevel + Math.floor(rng() * (entry.maxLevel - entry.minLevel + 1));
  return { speciesId: entry.speciesId, level: Math.min(level, entry.maxLevel) };
}
