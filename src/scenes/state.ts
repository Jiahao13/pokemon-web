import { parseMap, type Dir, type GameMap } from '../core/grid';
import type { EncounterTable } from '../core/encounters';
import { SaveStore, type SaveData } from '../core/save';
import type { Pokedex } from '../data/pokedex';

export interface TrainerDef {
  id: string;
  name: string;
  x: number;
  y: number;
  facing: Dir;
  sight: number;
  team: { speciesId: number; level: number }[];
  leader?: boolean;
  reward?: string;
}

export interface LoadedMap {
  map: GameMap;
  encounters: EncounterTable;
  trainers: TrainerDef[];
}

export interface GameState {
  dex: Pokedex;
  save: SaveData;
  store: SaveStore;
  maps: Map<string, LoadedMap>;
}

export async function loadMap(state: GameState, id: string): Promise<LoadedMap> {
  const cached = state.maps.get(id);
  if (cached) return cached;
  const res = await fetch(`${import.meta.env.BASE_URL}maps/${id}.json`);
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !type.includes('json')) throw new Error(`Carte introuvable : ${id}`);
  const json = await res.json();
  const loaded: LoadedMap = {
    map: parseMap(json),
    encounters: json.encounters ?? { rate: 0, entries: [] },
    trainers: json.trainers ?? [],
  };
  state.maps.set(id, loaded);
  return loaded;
}

export const STATE_KEY = 'game';
export const START = { mapId: 'pallet', x: 6, y: 5 };
