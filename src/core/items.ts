import type { Ball } from './capture';
import type { SaveData } from './save';
import type { Mon } from './types';

export type ItemId = 'potion' | 'superpotion' | 'pokeball' | 'greatball' | 'ultraball';

export interface Item {
  id: ItemId;
  name: string;
  price: number;
  kind: 'heal' | 'ball';
  /** PV rendus (objets de soin). */
  amount?: number;
  /** Type de ball (objets de capture). */
  ball?: Exclude<Ball, 'masterball'>;
}

export const ITEMS: Record<ItemId, Item> = {
  potion: { id: 'potion', name: 'Potion', price: 300, kind: 'heal', amount: 20 },
  superpotion: { id: 'superpotion', name: 'Super Potion', price: 700, kind: 'heal', amount: 50 },
  pokeball: { id: 'pokeball', name: 'Poké Ball', price: 200, kind: 'ball', ball: 'pokeball' },
  greatball: { id: 'greatball', name: 'Super Ball', price: 600, kind: 'ball', ball: 'greatball' },
  ultraball: { id: 'ultraball', name: 'Hyper Ball', price: 1200, kind: 'ball', ball: 'ultraball' },
};

export const SHOP_STOCK: ItemId[] = ['pokeball', 'greatball', 'potion', 'superpotion'];

export const bagCount = (save: SaveData, id: ItemId): number => save.bag[id] ?? 0;

export function addItem(save: SaveData, id: ItemId, n = 1): SaveData {
  return { ...save, bag: { ...save.bag, [id]: bagCount(save, id) + n } };
}

/** Renvoie null s'il n'y en a pas assez. Une entrée tombée à zéro est retirée du sac. */
export function removeItem(save: SaveData, id: ItemId, n = 1): SaveData | null {
  const left = bagCount(save, id) - n;
  if (n < 1 || left < 0) return null;
  const bag = { ...save.bag };
  if (left === 0) delete bag[id];
  else bag[id] = left;
  return { ...save, bag };
}

/** Achète `qty` objets. Renvoie null si la quantité est invalide ou l'argent insuffisant. */
export function buyItem(save: SaveData, id: ItemId, qty: number): SaveData | null {
  const cost = ITEMS[id].price * qty;
  if (!Number.isInteger(qty) || qty < 1 || cost > save.money) return null;
  return addItem({ ...save, money: save.money - cost }, id, qty);
}

/** Soigne `mon` (sans dépasser ses PV max). Renvoie les PV rendus ; 0 si K.O. ou déjà en pleine forme. */
export function healMon(mon: Mon, amount: number): number {
  if (mon.hp <= 0 || mon.hp >= mon.maxHp) return 0;
  const healed = Math.min(amount, mon.maxHp - mon.hp);
  mon.hp += healed;
  return healed;
}

/** Argent gagné contre un dresseur : niveau de son dernier Pokémon x 24 (x 100 pour un chef d'arène). */
export function prizeMoney(lastFoeLevel: number, isLeader: boolean): number {
  return lastFoeLevel * (isLeader ? 100 : 24);
}

export function swapParty(party: Mon[], i: number, j: number): Mon[] {
  if (i === j || !party[i] || !party[j]) return party;
  const next = [...party];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
