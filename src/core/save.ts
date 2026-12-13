import type { Mon } from './types';

export interface Location {
  mapId: string;
  x: number;
  y: number;
}

export interface SaveData {
  version: 1;
  party: Mon[];
  box: Mon[];
  flags: string[];
  money: number;
  /** Objets du sac : identifiant -> quantité. */
  bag: Record<string, number>;
  position: Location;
  lastHeal: Location;
}

const KEY = 'pokemon-web:save';

export function serialize(data: SaveData): string {
  return JSON.stringify(data);
}

const isLocation = (l: any): l is Location =>
  !!l && typeof l.mapId === 'string' && Number.isInteger(l.x) && Number.isInteger(l.y);

export function deserialize(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (!d || d.version !== 1) return null;
    if (!Array.isArray(d.party) || !Array.isArray(d.box)) return null;
    if (!isLocation(d.position) || !isLocation(d.lastHeal)) return null;
    if (!Array.isArray(d.flags)) d.flags = [];
    if (typeof d.money !== 'number' || d.money < 0) d.money = 1000;
    if (!d.bag || typeof d.bag !== 'object' || Array.isArray(d.bag)) d.bag = { potion: 2, pokeball: 5 };
    if (!Array.isArray(d.flags)) d.flags = [];
    return d as SaveData;
  } catch {
    return null;
  }
}

export class SaveStore {
  constructor(private storage: Pick<Storage, 'getItem' | 'setItem'>) {}

  load(): SaveData | null {
    try {
      return deserialize(this.storage.getItem(KEY));
    } catch {
      return null;
    }
  }

  save(data: SaveData): void {
    this.storage.setItem(KEY, serialize(data));
  }
}
