export interface CustomManifest {
  front: Record<number, string>;
  back: Record<number, string>;
  /** Tuiles du décor remplacées (nom de la tuile -> fichier). */
  tiles?: Record<string, string>;
}

/**
 * Repère, dans la liste des fichiers du dossier `public/custom/pokemon/`, les images personnelles :
 *   25.png       -> image de face de l'espèce n°25
 *   25-back.png  -> image de dos (facultative)
 * Les formats png, gif, webp et jpg sont acceptés. Tout le reste est ignoré.
 */
export function parseCustomFiles(names: string[]): CustomManifest {
  const manifest: CustomManifest = { front: {}, back: {} };
  for (const name of names) {
    const m = /^(\d{1,3})(-back)?\.(png|gif|webp|jpe?g)$/i.exec(name);
    if (!m) continue;
    const id = Number(m[1]);
    if (id < 1 || id > 493) continue;
    (m[2] ? manifest.back : manifest.front)[id] = name;
  }
  return manifest;
}

/**
 * Prépare la copie d'un dossier d'images numérotées (`25.png`, `back/25.png`) vers le dossier
 * personnel : seules les espèces 1 à 493 sont retenues, les formes alternatives sont ignorées.
 */
export function planImport(frontNames: string[], backNames: string[]): { from: string; to: string }[] {
  const plain = /^(\d{1,3})\.(png|gif|webp|jpe?g)$/i;
  const inRange = (name: string) => {
    const m = plain.exec(name);
    return m !== null && Number(m[1]) >= 1 && Number(m[1]) <= 493;
  };
  const byId = (a: string, b: string) => parseInt(a, 10) - parseInt(b, 10);
  return [
    ...frontNames.filter(inRange).sort(byId).map((n) => ({ from: n, to: n })),
    ...backNames.filter(inRange).sort(byId).map((n) => ({ from: `back/${n}`, to: n.replace(/(\.\w+)$/, '-back$1') })),
  ];
}

/** Noms des tuiles du décor que le joueur peut remplacer par ses propres images (16x16). */
export const TILE_NAMES = [
  'grass0', 'grass1', 'grass2', 'grass3', 'tall', 'path', 'tree', 'rock', 'water',
  'cave', 'cavewall', 'cavepatch', 'floor', 'pillar', 'mat', 'door', 'heal', 'shop',
  'wall', 'wall-win', 'roof-red', 'roof-pink', 'roof-blue', 'roof-green',
];

/** `tree.png` -> remplace la tuile « tree ». Les noms inconnus sont ignorés. */
export function parseTileFiles(names: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of names) {
    const m = /^([a-z0-9-]+)\.(png|gif|webp|jpe?g)$/i.exec(name);
    if (m && TILE_NAMES.includes(m[1])) out[m[1]] = name;
  }
  return out;
}
