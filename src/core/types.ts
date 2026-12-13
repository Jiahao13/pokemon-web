export type PokemonType =
  | 'normal' | 'fire' | 'water' | 'electric' | 'grass' | 'ice'
  | 'fighting' | 'poison' | 'ground' | 'flying' | 'psychic' | 'bug'
  | 'rock' | 'ghost' | 'dragon' | 'dark' | 'steel';

export const ALL_TYPES: PokemonType[] = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel',
];

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface Move {
  id: number;
  name: string;
  type: PokemonType;
  category: 'physical' | 'special' | 'status';
  power: number | null;
  accuracy: number | null;
  pp: number;
  /** Statut que la capacité peut infliger (chance en %). */
  ailment?: { status: StatusCondition; chance: number };
}

export interface Species {
  id: number;
  name: string;
  types: PokemonType[];
  baseStats: Stats;
  captureRate: number;
  learnset: { level: number; moveId: number }[];
  /** Évolutions par niveau : espèce obtenue et niveau requis. */
  evolutions?: { to: number; level: number }[];
}

export type StatusCondition = 'sleep' | 'paralysis' | 'poison' | 'burn' | 'freeze';

export interface Mon {
  species: Species;
  level: number;
  hp: number;
  maxHp: number;
  stats: Stats;
  moves: { move: Move; pp: number }[];
  status: StatusCondition | null;
  /** Tours de sommeil restants. */
  sleep?: number;
  exp?: number;
}
