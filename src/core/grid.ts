export type Dir = 'up' | 'down' | 'left' | 'right';
export interface Pos { x: number; y: number }
export interface Warp {
  x: number; y: number; toMap: string; toX: number; toY: number;
  /** Drapeau exigé pour passer (ex. un badge). */
  requires?: string;
  blockedMessage?: string;
}

export interface GameMap {
  id: string;
  width: number;
  height: number;
  solid: boolean[][];
  grass: boolean[][];
  heal: boolean[][];
  warps: Warp[];
}

/** rows : '.' sol libre, '#' obstacle, 'g' hautes herbes, 'H' Centre Pokémon (soin). */
export function parseMap(json: { id: string; rows: string[]; warps?: Warp[] }): GameMap {
  const height = json.rows.length;
  const width = Math.max(...json.rows.map((r) => r.length));
  const cell = (pred: (c: string) => boolean) =>
    json.rows.map((r) => Array.from({ length: width }, (_, x) => pred(r[x] ?? '#')));
  return {
    id: json.id, width, height,
    solid: cell((c) => c === '#'),
    grass: cell((c) => c === 'g'),
    heal: cell((c) => c === 'H'),
    warps: json.warps ?? [],
  };
}

const DELTA: Record<Dir, Pos> = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};

export function tryMove(map: GameMap, pos: Pos, dir: Dir, blocked: Pos[] = []): Pos {
  const x = pos.x + DELTA[dir].x;
  const y = pos.y + DELTA[dir].y;
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return pos;
  if (map.solid[y][x]) return pos;
  if (blocked.some((b) => b.x === x && b.y === y)) return pos;
  return { x, y };
}

export function findWarp(map: GameMap, pos: Pos): Warp | null {
  return map.warps.find((w) => w.x === pos.x && w.y === pos.y) ?? null;
}

export interface Sighted { x: number; y: number; facing: Dir; sight: number }

/** Le dresseur voit le joueur en ligne droite devant lui, sans mur entre eux. */
export function trainerSees(map: GameMap, t: Sighted, p: Pos): boolean {
  const d = DELTA[t.facing];
  for (let i = 1; i <= t.sight; i++) {
    const x = t.x + d.x * i;
    const y = t.y + d.y * i;
    if (x < 0 || y < 0 || x >= map.width || y >= map.height || map.solid[y][x]) return false;
    if (x === p.x && y === p.y) return true;
  }
  return false;
}
