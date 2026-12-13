import type { PokemonType } from './types';

type Row = { double: PokemonType[]; half: PokemonType[]; none: PokemonType[] };

// Génération 4 : Acier résiste à Spectre et Ténèbres.
const CHART: Record<PokemonType, Row> = {
  normal: { double: [], half: ['rock', 'steel'], none: ['ghost'] },
  fire: { double: ['grass', 'ice', 'bug', 'steel'], half: ['fire', 'water', 'rock', 'dragon'], none: [] },
  water: { double: ['fire', 'ground', 'rock'], half: ['water', 'grass', 'dragon'], none: [] },
  electric: { double: ['water', 'flying'], half: ['electric', 'grass', 'dragon'], none: ['ground'] },
  grass: { double: ['water', 'ground', 'rock'], half: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'], none: [] },
  ice: { double: ['grass', 'ground', 'flying', 'dragon'], half: ['fire', 'water', 'ice', 'steel'], none: [] },
  fighting: { double: ['normal', 'ice', 'rock', 'dark', 'steel'], half: ['poison', 'flying', 'psychic', 'bug'], none: ['ghost'] },
  poison: { double: ['grass'], half: ['poison', 'ground', 'rock', 'ghost'], none: ['steel'] },
  ground: { double: ['fire', 'electric', 'poison', 'rock', 'steel'], half: ['grass', 'bug'], none: ['flying'] },
  flying: { double: ['grass', 'fighting', 'bug'], half: ['electric', 'rock', 'steel'], none: [] },
  psychic: { double: ['fighting', 'poison'], half: ['psychic', 'steel'], none: ['dark'] },
  bug: { double: ['grass', 'psychic', 'dark'], half: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel'], none: [] },
  rock: { double: ['fire', 'ice', 'flying', 'bug'], half: ['fighting', 'ground', 'steel'], none: [] },
  ghost: { double: ['psychic', 'ghost'], half: ['dark', 'steel'], none: ['normal'] },
  dragon: { double: ['dragon'], half: ['steel'], none: [] },
  dark: { double: ['psychic', 'ghost'], half: ['fighting', 'dark', 'steel'], none: [] },
  steel: { double: ['ice', 'rock'], half: ['fire', 'water', 'electric', 'steel'], none: [] },
};

export function typeEffectiveness(attack: PokemonType, defenders: PokemonType[]): number {
  const row = CHART[attack];
  let m = 1;
  for (const d of defenders) {
    if (row.none.includes(d)) return 0;
    if (row.double.includes(d)) m *= 2;
    else if (row.half.includes(d)) m *= 0.5;
  }
  return m;
}
