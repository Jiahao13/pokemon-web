import Phaser from 'phaser';
import type { CustomManifest } from './customFiles';

const base = () => `${import.meta.env.BASE_URL}custom`;

/** Lit la liste des images personnelles ; absente (cas du site publié), elle est simplement vide. */
export async function loadCustomManifest(): Promise<CustomManifest> {
  try {
    const res = await fetch(`${base()}/manifest.json`);
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return { front: {}, back: {} };
    return (await res.json()) as CustomManifest;
  } catch {
    return { front: {}, back: {} };
  }
}

export const customKey = (id: number, back: boolean) => `custom-${id}-${back ? 'b' : 'f'}`;

/** Charge toutes les images personnelles dans Phaser avant le début du jeu. */
export function preloadCustom(scene: Phaser.Scene, manifest: CustomManifest): Promise<void> {
  const files: [string, string][] = [
    ...Object.entries(manifest.front).map(([id, f]): [string, string] => [customKey(Number(id), false), f]),
    ...Object.entries(manifest.back).map(([id, f]): [string, string] => [customKey(Number(id), true), f]),
  ];
  if (files.length === 0) return Promise.resolve();
  return new Promise((resolve) => {
    for (const [key, file] of files) scene.load.image(key, `${base()}/pokemon/${file}`);
    scene.load.once('complete', () => resolve());
    scene.load.start();
  });
}

/** Ajuste une image à la hauteur voulue en gardant ses proportions. */
export function fitHeight(img: Phaser.GameObjects.Image, height: number): Phaser.GameObjects.Image {
  return img.setScale(height / img.height);
}
