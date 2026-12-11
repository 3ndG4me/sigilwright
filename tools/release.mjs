// Make dist/, ready for any static host: the page at the top and everything else in a folder named after its contents,
// so a browser never mixes an old file with a new one. Usage: node tools/release.mjs
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname, dist = join(root, 'dist'), parts = ['css', 'fonts', 'js', 'vendor'], hash = createHash('sha256');
for (const p of parts) for (const f of readdirSync(join(root, p), { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => join(x.parentPath, x.name)).sort()) hash.update(f.slice(root.length)).update(readFileSync(f));
const v = `v-${hash.digest('hex').slice(0, 10)}`;
rmSync(dist, { recursive: true, force: true }); mkdirSync(join(dist, v), { recursive: true });
for (const p of parts) cpSync(join(root, p), join(dist, v, p), { recursive: true });
for (const f of ['favicon.svg', 'LICENSE', 'THIRD_PARTY.md']) cpSync(join(root, f), join(dist, f));
writeFileSync(join(dist, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace(/"(css|fonts|js)\//g, `"${v}/$1/`));
writeFileSync(join(dist, '.nojekyll'), '');
console.log(`dist/${v}`);
