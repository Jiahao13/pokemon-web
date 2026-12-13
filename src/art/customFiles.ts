export interface CustomManifest {
  front: Record<number, string>;
  back: Record<number, string>;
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
