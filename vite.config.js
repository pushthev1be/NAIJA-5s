import { defineConfig } from 'vite';
export default defineConfig({ base: './', server: { watch: { ignored: ['**/art/**'] } } });   // thousands of raw renders in there
