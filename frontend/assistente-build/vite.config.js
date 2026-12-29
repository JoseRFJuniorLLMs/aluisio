import { fileURLToPath } from 'node:url';
import path from 'node:path';
const raiz = path.dirname(fileURLToPath(import.meta.url));
export default {
  build: {
    outDir: path.join(raiz, '../static'), emptyOutDir: false,
    lib: { entry: path.join(raiz, 'entrada.js'), formats: ['es'], fileName: () => 'vendor-genai.js' },
  },
};
