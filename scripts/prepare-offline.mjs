import {createHash} from 'node:crypto';
import {readFile, readdir, writeFile, access} from 'node:fs/promises';
const dist = new URL('../dist/', import.meta.url);
const assets = (await readdir(new URL('assets/', dist), {withFileTypes: true}))
  .filter(entry => entry.isFile() && /-[\w-]{8,}\.(js|css|png|svg|jpe?g|webp|woff2?|webmanifest|wasm)$/.test(entry.name))
  .map(entry => 'assets/' + entry.name).sort();
const worker = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
const precache = ['index.html', 'manifest.webmanifest', 'assets/aistudio/noir_233aab2b.png', 'maps/departements-france-2026.geojson', 'maps/routes-france-ne.geojson', 'maps/villes-france-ne.geojson', ...assets];
if (!assets.some(path => path.endsWith('.js')) || !assets.some(path => path.endsWith('.css'))) {
  throw new Error('Production JS/CSS missing from offline bundle');
}
const hash = createHash('sha256').update(worker);
for (const path of precache) {
  await access(new URL(path, dist));
  hash.update(path).update(await readFile(new URL(path, dist)));
}
const version = hash.digest('hex').slice(0, 16);
await writeFile(new URL('sw.js', dist), worker
  .replace("'UNBUILT'", JSON.stringify(version))
  .replace('/* BUILD_ASSETS */ []', JSON.stringify(precache)));
console.log(`Offline shell: ${precache.length} files, version ${version}`);
