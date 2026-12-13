import Phaser from 'phaser';
import type { Dir } from '../core/grid';
import type { PokemonType, Species } from '../core/types';
import { customKey } from './custom';
import { disc, makeTexture, outline, px, rect, shade, type Ctx } from './draw';

export interface CharStyle {
  cap: string;
  hair: string;
  shirt: string;
  pants: string;
  skin: string;
  cape?: string;
}

/** Personnages originaux : un style par rôle. */
export const CHARACTERS: Record<string, CharStyle> = {
  player: { cap: '#e0403f', hair: '#3a2a22', shirt: '#3f78e0', pants: '#33344f', skin: '#f6cfa6' },
  youngster: { cap: '#3f8fe0', hair: '#5a3a24', shirt: '#f0d84a', pants: '#3b4a78', skin: '#f6cfa6' },
  lass: { cap: '#f27aa8', hair: '#8a4a2a', shirt: '#ffffff', pants: '#d65a8a', skin: '#f6cfa6' },
  hiker: { cap: '#8a6a3c', hair: '#4a3020', shirt: '#6e8a3c', pants: '#5a4a3a', skin: '#e8b88a' },
  bug: { cap: '#58b84a', hair: '#2e2a22', shirt: '#e8e0b8', pants: '#6a5a3a', skin: '#f6cfa6' },
  swimmer: { cap: '#3fc0d8', hair: '#2e4a7a', shirt: '#3fa0e0', pants: '#2e6aa8', skin: '#f6cfa6' },
  leader: { cap: '#7a3fb0', hair: '#2e2236', shirt: '#9a5ad0', pants: '#3b2a58', skin: '#e8b88a', cape: '#5a2a90' },
};

const DIRS: Dir[] = ['down', 'up', 'left', 'right'];
export const charKey = (name: string, facing: Dir) => `char-${name}-${facing}`;

/** Choisit un style de personnage selon l'identifiant du dresseur. */
export function styleFor(trainerId: string, leader?: boolean): string {
  if (leader) return 'leader';
  if (/lass|girl/.test(trainerId)) return 'lass';
  if (/hiker|camper/.test(trainerId)) return 'hiker';
  if (/bug/.test(trainerId)) return 'bug';
  if (/jr|swimmer/.test(trainerId)) return 'swimmer';
  return 'youngster';
}

function drawChar(c: Ctx, s: CharStyle, f: Dir, step: 0 | 1): void {
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.fillRect(4, 14, 8, 2);
  if (s.cape && f !== 'down') rect(c, 3, 6, 10, 8, s.cape);
  const lift = step === 1 ? 1 : 0;
  rect(c, 5, 11, 2, 3 - (f === 'left' || f === 'right' ? 0 : 0), s.pants);
  rect(c, 9, 11 - lift, 2, 3 + lift, s.pants);
  rect(c, 5, 13, 2, 1, '#26263a');
  rect(c, 9, 13 - lift, 2, 1, '#26263a');
  rect(c, 4, 7, 8, 5, s.shirt);
  rect(c, 4, 7, 8, 1, shade(s.shirt, 30));
  rect(c, 3, 8, 1, 3, s.skin);
  rect(c, 12, 8, 1, 3, s.skin);
  if (s.cape && f === 'down') { rect(c, 3, 7, 1, 6, s.cape); rect(c, 12, 7, 1, 6, s.cape); }
  rect(c, 5, 2, 6, 5, s.skin);
  if (f === 'up') {
    rect(c, 5, 1, 6, 6, s.hair);
    rect(c, 5, 1, 6, 2, s.cap);
  } else {
    rect(c, 5, 1, 6, 3, s.cap);
    rect(c, 5, 3, 1, 3, s.hair);
    rect(c, 10, 3, 1, 3, s.hair);
    const brim = shade(s.cap, -40);
    if (f === 'down') rect(c, 5, 3, 6, 1, brim);
    else if (f === 'left') rect(c, 3, 3, 5, 1, brim);
    else rect(c, 8, 3, 5, 1, brim);
    if (f === 'down') { px(c, 6, 5, '#26263a'); px(c, 9, 5, '#26263a'); }
    else if (f === 'left') px(c, 6, 5, '#26263a');
    else px(c, 9, 5, '#26263a');
  }
  outline(c, 16, 16, '#26263a');
}

export function generateCharacters(scene: Phaser.Scene): void {
  for (const [name, style] of Object.entries(CHARACTERS)) {
    for (const f of DIRS) {
      makeTexture(scene, charKey(name, f), 16, 16, (c) => drawChar(c, style, f, 0));
      makeTexture(scene, `${charKey(name, f)}-step`, 16, 16, (c) => drawChar(c, style, f, 1));
    }
  }
}

export const TYPE_COLORS: Record<PokemonType, string> = {
  normal: '#b9b9a2', fire: '#f58a3a', water: '#6f95f2', electric: '#f8d23a', grass: '#7ccd55',
  ice: '#9adcdc', fighting: '#c8433a', poison: '#a845a8', ground: '#e0c26e', flying: '#ab95f2',
  psychic: '#f8628f', bug: '#aebb2a', rock: '#bba73f', ghost: '#7a639f', dragon: '#7a45f8',
  dark: '#765c4c', steel: '#b9b9d2',
};

/** Créature originale générée à partir de l'espèce : un corps aux couleurs de son type. */
export function creatureKey(species: Species, back: boolean): string {
  return `creature-${species.id}-${back ? 'b' : 'f'}`;
}

export function ensureCreature(scene: Phaser.Scene, species: Species, back: boolean): string {
  // Image personnelle déposée par le joueur : elle prend la place de la créature générée.
  const own = [customKey(species.id, back), customKey(species.id, false)].find((k) => scene.textures.exists(k));
  if (own) return own;
  const key = creatureKey(species, back);
  makeTexture(scene, key, 64, 64, (c) => {
    const base = TYPE_COLORS[species.types[0]];
    const accent = TYPE_COLORS[species.types[1] ?? species.types[0]];
    const id = species.id;
    const rx = 17 + (id % 5) * 1.6;
    const ry = 14 + (id % 4) * 2.2;
    const cx = 32, cy = 40;
    const ellipse = (x: number, y: number, a: number, b: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
      c.fill();
    };
    const tri = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, color: string) => {
      c.fillStyle = color;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill();
    };
    const dark = shade(base, -60);
    const feature = id % 4;
    if (feature === 0) { // oreilles
      tri(cx - rx + 2, cy - ry + 4, cx - rx + 10, cy - ry - 12, cx - 2, cy - ry + 2, dark);
      tri(cx + rx - 2, cy - ry + 4, cx + rx - 10, cy - ry - 12, cx + 2, cy - ry + 2, dark);
    } else if (feature === 1) { // corne
      tri(cx - 6, cy - ry + 3, cx, cy - ry - 16, cx + 6, cy - ry + 3, accent);
    } else if (feature === 2) { // crête
      for (let i = -2; i <= 2; i++) tri(cx + i * 6 - 3, cy - ry + 3, cx + i * 6, cy - ry - 8 + Math.abs(i) * 2, cx + i * 6 + 3, cy - ry + 3, accent);
    } else { // queue
      c.strokeStyle = dark; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx + rx - 4, cy + 4); c.quadraticCurveTo(cx + rx + 12, cy - 4, cx + rx + 6, cy - 18); c.stroke();
      c.strokeStyle = accent; c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx + rx - 4, cy + 4); c.quadraticCurveTo(cx + rx + 12, cy - 4, cx + rx + 6, cy - 18); c.stroke();
    }
    ellipse(cx, cy + 3, rx + 2, ry + 2, dark);
    ellipse(cx, cy, rx, ry, base);
    ellipse(cx - 4, cy - ry / 2, rx * 0.55, ry * 0.4, shade(base, 38));
    if (!back) {
      ellipse(cx, cy + ry * 0.45, rx * 0.6, ry * 0.5, shade(accent, 45));
      const eye = (x: number) => { ellipse(x, cy - 3, 4.2, 5, '#ffffff'); ellipse(x + 0.5, cy - 2, 2.4, 3.2, '#26263a'); px(c, Math.round(x), Math.round(cy - 4), '#ffffff'); };
      eye(cx - 9); eye(cx + 9);
      rect(c, cx - 3, cy + 6, 6, 1, dark);
      rect(c, cx - 2, cy + 7, 4, 1, dark);
    } else {
      ellipse(cx, cy + ry * 0.3, rx * 0.5, ry * 0.4, shade(base, -22));
    }
  });
  return key;
}

export function generateSprites(scene: Phaser.Scene): void {
  generateCharacters(scene);
}

export { disc };
