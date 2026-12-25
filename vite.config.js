import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
// A fingerprint for every picture, so phones can keep them for good and still notice a new one (public/sw.js, retro.js)
const dir = new URL('./public/sprites/retro/', import.meta.url), art = () => Object.fromEntries((existsSync(dir) ? readdirSync(dir) : []).map(f => [f, createHash('md5').update(readFileSync(new URL(f, dir))).digest('hex').slice(0, 6)]));
export default defineConfig({
  base: './', server: { watch: { ignored: ['**/art/**'] } },   // thousands of raw renders in there
  plugins: [{ name: 'art', resolveId: id => id === 'virtual:art' ? '\0art' : null, load: id => id === '\0art' ? 'export default ' + JSON.stringify(art()) : null }],
});
