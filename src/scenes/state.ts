import { parseMap, type GameMap } from '../core/grid';
import type { EncounterTable } from '../core/encounters';
import { SaveStore, type SaveData } from '../core/save';
import type { Pokedex } from '../data/pokedex';

export interface LoadedMap {
  map: GameMap;
  encounters: EncounterTable;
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
  const json = await fetch(`${import.meta.env.BASE_URL}maps/${id}.json`).then((r) => r.json());
  const loaded = { map: parseMap(json), encounters: json.encounters ?? { rate: 0, entries: [] } };
  state.maps.set(id, loaded);
  return loaded;
}

export const STATE_KEY = 'game';
