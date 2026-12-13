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
