export type Dir = 'up' | 'down' | 'left' | 'right';
export interface Pos { x: number; y: number }
export interface Warp { x: number; y: number; toMap: string; toX: number; toY: number }

export interface GameMap {
  id: string;
  width: number;
  height: number;
  solid: boolean[][];
  grass: boolean[][];
  warps: Warp[];
}

/** rows : '.' sol libre, '#' obstacle, 'g' hautes herbes. */
export function parseMap(json: { id: string; rows: string[]; warps?: Warp[] }): GameMap {
  const height = json.rows.length;
  const width = Math.max(...json.rows.map((r) => r.length));
  const cell = (pred: (c: string) => boolean) =>
    json.rows.map((r) => Array.from({ length: width }, (_, x) => pred(r[x] ?? '#')));
  return {
    id: json.id, width, height,
    solid: cell((c) => c === '#'),
    grass: cell((c) => c === 'g'),
    warps: json.warps ?? [],
  };
}

const DELTA: Record<Dir, Pos> = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};

export function tryMove(map: GameMap, pos: Pos, dir: Dir): Pos {
  const x = pos.x + DELTA[dir].x;
  const y = pos.y + DELTA[dir].y;
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return pos;
  if (map.solid[y][x]) return pos;
  return { x, y };
}

export function findWarp(map: GameMap, pos: Pos): Warp | null {
  return map.warps.find((w) => w.x === pos.x && w.y === pos.y) ?? null;
}
