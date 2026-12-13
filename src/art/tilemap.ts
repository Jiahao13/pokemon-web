import type { GameMap } from '../core/grid';

/**
 * Convertit le plan d'une carte en noms de textures (une par case).
 * Les noms sont ceux produits par src/art/tiles.ts.
 */
export function buildTileGrid(map: GameMap): string[][] {
  const at = (x: number, y: number) => map.rows[y]?.[x] ?? '#';
  const isWarp = (x: number, y: number) => map.warps.some((w) => w.x === x && w.y === y);
  const roles = buildingRoles(map, at, isWarp);

  return map.rows.map((row, y) =>
    Array.from({ length: map.width }, (_, x) => {
      const c = row[x];
      if (c === 'H') return 'heal';
      if (c === 'S') return 'shop';
      if (isWarp(x, y)) {
        if (map.theme === 'indoor') return 'mat';
        if (at(x, y - 1) === 'B') return 'door';
        return map.theme === 'cave' ? 'cave' : 'path';
      }
      if (c === 'B') {
        if (at(x, y - 1) !== 'B') return `roof-${roles.get(`${x},${y}`) ?? 'red'}`;
        return x % 2 === 0 ? 'wall-win' : 'wall';
      }
      if (c === 'R') return 'rock';
      if (c === 'W') return 'water';
      if (c === '#') return map.theme === 'cave' ? 'cavewall' : map.theme === 'indoor' ? 'pillar' : 'tree';
      if (c === 'g') return map.theme === 'cave' ? 'cavepatch' : map.theme === 'indoor' ? 'floor' : 'tall';
      if (map.theme === 'cave') return 'cave';
      if (map.theme === 'indoor') return 'floor';
      return `grass${(x * 7 + y * 13) % 4}`;
    }),
  );
}

type Role = 'red' | 'pink' | 'blue' | 'green';

/** Toit rose (Centre Pokémon), vert (boutique), bleu (porte vers une arène), rouge sinon. */
function buildingRoles(
  map: GameMap,
  at: (x: number, y: number) => string,
  isWarp: (x: number, y: number) => boolean,
): Map<string, Role> {
  const roles = new Map<string, Role>();
  const seen = new Set<string>();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (at(x, y) !== 'B' || seen.has(`${x},${y}`)) continue;
      const cells: [number, number][] = [];
      const stack: [number, number][] = [[x, y]];
      seen.add(`${x},${y}`);
      while (stack.length) {
        const [cx, cy] = stack.pop()!;
        cells.push([cx, cy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = `${cx + dx},${cy + dy}`;
          if (at(cx + dx, cy + dy) === 'B' && !seen.has(k)) {
            seen.add(k);
            stack.push([cx + dx, cy + dy]);
          }
        }
      }
      const near = (pred: (x: number, y: number) => boolean) =>
        cells.some(([cx, cy]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => pred(cx + dx, cy + dy)));
      const role: Role = near((px, py) => at(px, py) === 'H') ? 'pink'
        : near((px, py) => at(px, py) === 'S') ? 'green'
        : near(isWarp) ? 'blue' : 'red';
      for (const [cx, cy] of cells) roles.set(`${cx},${cy}`, role);
    }
  }
  return roles;
}
