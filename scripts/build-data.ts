import { mkdir, writeFile } from 'node:fs/promises';

const API = 'https://pokeapi.co/api/v2';
const VERSION_GROUP = 'diamond-pearl';

async function get<T = any>(url: string): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url);
    if (res.ok) return (await res.json()) as T;
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
  }
  throw new Error(`Echec : ${url}`);
}

async function pool<T, R>(items: T[], size: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

const idOf = (url: string) => Number(url.split('/').filter(Boolean).pop());
const STAT: Record<string, string> = {
  hp: 'hp', attack: 'atk', defense: 'def',
  'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe',
};

const GEN_ORDER = ['generation-i','generation-ii','generation-iii','generation-iv','generation-v','generation-vi'];
function gen4Types(p: any): string[] {
  const past = (p.past_types ?? [])
    .filter((x: any) => GEN_ORDER.indexOf(x.generation.name) >= 3)
    .sort((a: any, b: any) => GEN_ORDER.indexOf(a.generation.name) - GEN_ORDER.indexOf(b.generation.name))[0];
  const list = past ? past.types : p.types;
  return list.sort((a: any, b: any) => a.slot - b.slot).map((t: any) => t.type.name);
}

// Évolutions par niveau (génération 1 à 4) : espèce de départ -> [{ to, level }]
const evoMap = new Map<number, { to: number; level: number }[]>();
{
  const chainUrls = new Set<string>();
  await pool(Array.from({ length: 493 }, (_, k) => k + 1), 8, async (id) => {
    chainUrls.add((await get(`${API}/pokemon-species/${id}`)).evolution_chain.url);
  });
  await pool([...chainUrls], 8, async (url) => {
    const walk = (node: any): void => {
      for (const next of node.evolves_to) {
        const d = next.evolution_details.find((x: any) => x.trigger.name === 'level-up' && x.min_level && !x.item && !x.held_item && !x.known_move && !x.location && !x.min_happiness && !x.time_of_day);
        const from = idOf(node.species.url), to = idOf(next.species.url);
        if (d && from <= 493 && to <= 493) evoMap.set(from, [...(evoMap.get(from) ?? []), { to, level: d.min_level }]);
        walk(next);
      }
    };
    walk((await get(url)).chain);
  });
}

const ids = Array.from({ length: 493 }, (_, k) => k + 1);
const moveUrls = new Map<number, string>();

const species = await pool(ids, 8, async (id) => {
  const [p, sp] = await Promise.all([get(`${API}/pokemon/${id}`), get(`${API}/pokemon-species/${id}`)]);
  const baseStats: Record<string, number> = {};
  for (const s of p.stats) baseStats[STAT[s.stat.name]] = s.base_stat;
  const learnset: { level: number; moveId: number }[] = [];
  for (const m of p.moves) {
    for (const d of m.version_group_details) {
      if (d.version_group.name === VERSION_GROUP && d.move_learn_method.name === 'level-up') {
        const moveId = idOf(m.move.url);
        moveUrls.set(moveId, m.move.url);
        learnset.push({ level: d.level_learned_at, moveId });
      }
    }
  }
  learnset.sort((a, b) => a.level - b.level);
  return {
    id, name: p.name,
    types: gen4Types(p),
    baseStats, captureRate: sp.capture_rate, learnset,
    ...(evoMap.has(id) ? { evolutions: evoMap.get(id) } : {}),
  };
});

const AILMENTS = ['sleep', 'paralysis', 'poison', 'burn', 'freeze'];
// Statut infligé par une capacité ; 0 % côté PokeAPI veut dire « toujours » pour une capacité de statut.
function ailmentOf(m: any): { ailment?: { status: string; chance: number } } {
  const name = m.meta?.ailment?.name;
  if (!AILMENTS.includes(name)) return {};
  const chance = m.meta.ailment_chance || (m.damage_class.name === 'status' ? 100 : 0);
  return chance > 0 ? { ailment: { status: name, chance } } : {};
}

const moves = await pool([...moveUrls.entries()], 8, async ([id, url]) => {
  const m = await get(url);
  return {
    id, name: m.name, type: m.type.name === 'fairy' ? 'normal' : m.type.name,
    category: m.damage_class.name, power: m.power, accuracy: m.accuracy, pp: m.pp,
    ...ailmentOf(m),
  };
});
moves.sort((a, b) => a.id - b.id);

await mkdir('public/data', { recursive: true });
await writeFile('public/data/species.json', JSON.stringify(species));
await writeFile('public/data/moves.json', JSON.stringify(moves));
console.log(`OK : ${species.length} especes, ${moves.length} capacites`);
