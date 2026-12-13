import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { planImport } from '../src/art/customFiles';

const source = process.argv[2];
if (!source) {
  console.error('Usage : npm run import -- "<dossier des images>"');
  process.exit(1);
}
const DEST = 'public/custom/pokemon';
await mkdir(DEST, { recursive: true });
const back = await readdir(`${source}/back`).catch(() => [] as string[]);
const plan = planImport(await readdir(source), back);
for (const { from, to } of plan) await copyFile(`${source}/${from}`, `${DEST}/${to}`);
console.log(`${plan.length} image(s) copiée(s) dans ${DEST}`);
