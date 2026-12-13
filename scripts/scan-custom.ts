import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { parseCustomFiles, parseTileFiles, TILE_NAMES } from '../src/art/customFiles';

const DIR = 'public/custom/pokemon';

await mkdir(DIR, { recursive: true });
await mkdir('public/custom/tiles', { recursive: true });
await writeFile(
  'public/custom/LISEZ-MOI.txt',
  [
    'Dépose ici tes propres images de Pokémon (dans le dossier "pokemon").',
    '  25.png       image de face de l\'espèce n°25',
    '  25-back.png  image de dos (facultatif)',
    '',
    'Tuiles du décor (dossier "tiles", images 16x16, nommées comme ci-dessous) :',
    '  ' + TILE_NAMES.join(', '),
    '  ex. tree.png remplace l\'arbre ; une tuile absente garde le dessin d\'origine.',
    'Puis relance "npm run dev". Ce dossier n\'est jamais publié sur GitHub.',
  ].join('\n') + '\n',
);
const manifest = parseCustomFiles(await readdir(DIR));
await writeFile('public/custom/manifest.json', JSON.stringify({ ...manifest, tiles: parseTileFiles(await readdir('public/custom/tiles')) }));
console.log(`Images personnelles : ${Object.keys(manifest.front).length} de face, ${Object.keys(manifest.back).length} de dos`);
