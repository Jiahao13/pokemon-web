import Phaser from 'phaser';
import { disc, makeTexture, outline, px, rect, rng, shade, type Ctx } from './draw';

export const TILE = 16;

const GRASS = '#7fcf55';
const PATH = '#e2cd95';
const WALL = '#f3e8cc';

function speckle(c: Ctx, seed: number, colors: string[], count: number): void {
  const r = rng(seed);
  for (let i = 0; i < count; i++) px(c, Math.floor(r() * 16), Math.floor(r() * 16), colors[Math.floor(r() * colors.length)]);
}

function grass(c: Ctx, v: number): void {
  rect(c, 0, 0, 16, 16, GRASS);
  speckle(c, 100 + v, ['#98e06a', '#6bbd45', '#8ad85f'], 18);
  const r = rng(200 + v);
  // petites touffes
  for (let i = 0; i < 2; i++) {
    const x = 2 + Math.floor(r() * 11), y = 3 + Math.floor(r() * 10);
    px(c, x, y, '#5aa83a');
    px(c, x + 1, y - 1, '#5aa83a');
    px(c, x + 2, y, '#5aa83a');
  }
  if (v === 3) {
    px(c, 11, 5, '#ffffff'); px(c, 10, 5, '#ffe45e'); px(c, 12, 5, '#ffe45e'); px(c, 11, 4, '#ffe45e'); px(c, 11, 6, '#ffe45e');
    px(c, 11, 5, '#ffffff');
  }
}

function tallGrass(c: Ctx): void {
  rect(c, 0, 0, 16, 16, '#3f9d3c');
  rect(c, 0, 12, 16, 4, '#2f7f31');
  const r = rng(7);
  for (let i = 0; i < 8; i++) {
    const x = i * 2, top = 2 + Math.floor(r() * 4);
    rect(c, x, top, 1, 14 - top, i % 2 ? '#58c452' : '#47ad45');
    px(c, x, top, '#9be874');
    px(c, x + 1, top + 2, '#2a7a2f');
  }
  rect(c, 0, 14, 16, 2, '#256a2b');
}

function pathTile(c: Ctx): void {
  rect(c, 0, 0, 16, 16, PATH);
  speckle(c, 31, ['#efe0b3', '#d2ba7e', '#c9ae70'], 26);
}

function tree(c: Ctx): void {
  grass(c, 0);
  rect(c, 6, 11, 4, 5, '#7b4b2a');
  rect(c, 6, 11, 1, 5, '#9a6238');
  disc(c, 8, 7, 7, '#2e8e3a');
  disc(c, 9, 9, 5, '#247a30');
  disc(c, 6, 5, 3, '#4fbc4a');
  px(c, 5, 4, '#8fe27a'); px(c, 6, 4, '#8fe27a');
  rect(c, 3, 14, 10, 2, 'rgba(0,0,0,0.18)');
}

function rock(c: Ctx): void {
  grass(c, 1);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.fillRect(2, 13, 12, 2);
  for (let y = 3; y <= 13; y++) {
    const half = Math.round(6 * Math.sqrt(1 - ((y - 9) / 6.2) ** 2));
    rect(c, 8 - half, y, half * 2, 1, y < 7 ? '#b8b8c4' : y < 11 ? '#9696a4' : '#6f6f80');
  }
  rect(c, 5, 5, 3, 1, '#e2e2ea');
  rect(c, 4, 6, 2, 1, '#e2e2ea');
  rect(c, 9, 9, 3, 1, '#5d5d6c');
}

function water(c: Ctx): void {
  rect(c, 0, 0, 16, 16, '#4a90e2');
  speckle(c, 55, ['#6ab0f5', '#3c7fcf'], 14);
}

function cave(c: Ctx): void {
  rect(c, 0, 0, 16, 16, '#a08e76');
  speckle(c, 77, ['#b5a38a', '#8c7a63', '#7e6d58'], 26);
}

function caveWall(c: Ctx): void {
  rect(c, 0, 0, 16, 16, '#51453c');
  rect(c, 0, 0, 16, 3, '#76675a');
  rect(c, 0, 3, 16, 1, '#3d332c');
  speckle(c, 88, ['#3a302a', '#615246'], 20);
  rect(c, 5, 8, 1, 4, '#33291f'); rect(c, 6, 11, 2, 1, '#33291f');
}

function cavePatch(c: Ctx): void {
  rect(c, 0, 0, 16, 16, '#7d6c58');
  speckle(c, 99, ['#6a5a48', '#8f7e69'], 24);
  rect(c, 2, 2, 12, 12, 'rgba(60,45,30,0.25)');
}

function floor(c: Ctx): void {
  rect(c, 0, 0, 16, 16, '#cfa56d');
  for (let y = 3; y < 16; y += 4) rect(c, 0, y, 16, 1, '#a9824f');
  rect(c, 5, 0, 1, 4, '#a9824f'); rect(c, 11, 4, 1, 4, '#a9824f'); rect(c, 3, 8, 1, 4, '#a9824f'); rect(c, 9, 12, 1, 4, '#a9824f');
  speckle(c, 12, ['#dcb77f'], 8);
}

function pillar(c: Ctx): void {
  floor(c);
  rect(c, 2, 1, 12, 14, '#6f7b97');
  rect(c, 2, 1, 12, 3, '#9aa6c3');
  rect(c, 2, 12, 12, 3, '#566179');
  rect(c, 7, 4, 1, 8, '#8794b2');
  rect(c, 2, 1, 12, 1, '#c5cee6');
}

function mat(c: Ctx): void {
  floor(c);
  rect(c, 1, 1, 14, 14, '#b8423c');
  rect(c, 2, 2, 12, 12, '#d65a52');
  rect(c, 1, 1, 14, 1, '#f0c24a'); rect(c, 1, 14, 14, 1, '#f0c24a');
  rect(c, 1, 1, 1, 14, '#f0c24a'); rect(c, 14, 1, 1, 14, '#f0c24a');
}

function door(c: Ctx): void {
  rect(c, 0, 0, 16, 16, WALL);
  rect(c, 3, 1, 10, 15, '#5a331b');
  rect(c, 4, 2, 8, 14, '#7b4a28');
  rect(c, 4, 2, 8, 1, '#94603a');
  rect(c, 8, 2, 1, 14, '#5a331b');
  px(c, 10, 9, '#f2c94a'); px(c, 6, 9, '#f2c94a');
}

function heal(c: Ctx): void {
  rect(c, 0, 0, 16, 16, '#ffe3ec');
  rect(c, 1, 1, 14, 14, '#ffc2d6');
  disc(c, 8, 8, 5, '#ff7fa5');
  rect(c, 7, 4, 2, 8, '#ffffff');
  rect(c, 4, 7, 8, 2, '#ffffff');
  rect(c, 0, 0, 16, 1, '#ff9bba'); rect(c, 0, 15, 16, 1, '#ff9bba');
}

function shopPad(c: Ctx): void {
  rect(c, 0, 0, 16, 16, '#d8ecff');
  rect(c, 1, 1, 14, 14, '#9fcdf5');
  disc(c, 8, 8, 5, '#4a90e2');
  rect(c, 6, 5, 4, 6, '#ffffff');
  rect(c, 7, 4, 2, 1, '#ffffff'); rect(c, 7, 11, 2, 1, '#ffffff');
  rect(c, 0, 0, 16, 1, '#6aaaf0'); rect(c, 0, 15, 16, 1, '#6aaaf0');
}

function wall(c: Ctx, windowed: boolean): void {
  rect(c, 0, 0, 16, 16, WALL);
  rect(c, 0, 15, 16, 1, '#c9b88f');
  rect(c, 0, 0, 16, 1, '#e4d6b4');
  if (windowed) {
    rect(c, 3, 3, 10, 9, '#8a6a3c');
    rect(c, 4, 4, 8, 7, '#7fc2f0');
    rect(c, 4, 4, 8, 2, '#b8e2fa');
    rect(c, 8, 4, 1, 7, '#8a6a3c');
    rect(c, 4, 7, 8, 1, '#8a6a3c');
  }
}

function roof(c: Ctx, base: string): void {
  rect(c, 0, 0, 16, 16, base);
  for (let y = 3; y < 16; y += 4) rect(c, 0, y, 16, 1, shade(base, -38));
  for (let y = 0; y < 16; y += 4) rect(c, 0, y, 16, 1, shade(base, 24));
  for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 4 : 0; x < 16; x += 8) rect(c, x, y + 1, 1, 3, shade(base, -30));
  rect(c, 0, 14, 16, 2, shade(base, -55));
}

export function generateTiles(scene: Phaser.Scene): void {
  for (let v = 0; v < 4; v++) makeTexture(scene, `grass${v}`, 16, 16, (c) => grass(c, v));
  const table: Record<string, (c: Ctx) => void> = {
    tall: tallGrass, path: pathTile, tree, rock, water, cave, cavewall: caveWall, cavepatch: cavePatch,
    floor, pillar, mat, door, heal, shop: shopPad,
    wall: (c) => wall(c, false), 'wall-win': (c) => wall(c, true),
    'roof-red': (c) => roof(c, '#d9523f'),
    'roof-pink': (c) => roof(c, '#ee7aa6'),
    'roof-blue': (c) => roof(c, '#4a73c9'),
    'roof-green': (c) => roof(c, '#3fa86a'),
  };
  for (const [key, draw] of Object.entries(table)) makeTexture(scene, key, 16, 16, draw);
}

export { outline };
