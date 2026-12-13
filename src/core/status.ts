import type { Mon, StatusCondition } from './types';

/** Un Pokémon ne subit qu'un statut à la fois ; certains types y sont immunisés (règles de la 4ᵉ génération). */
export function canInflict(target: Mon, status: StatusCondition): boolean {
  if (target.status !== null) return false;
  const types = target.species.types;
  if (status === 'burn') return !types.includes('fire');
  if (status === 'poison') return !types.includes('poison') && !types.includes('steel');
  if (status === 'freeze') return !types.includes('ice');
  return true;
}

export const STATUS_LABEL: Record<StatusCondition, string> = {
  sleep: 'SOM', paralysis: 'PAR', poison: 'PSN', burn: 'BRU', freeze: 'GEL',
};
