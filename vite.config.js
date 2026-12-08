import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Inserta las piezas compartidas (<!-- @header página -->, <!-- @footer -->) en cada página HTML.
const partials = () => ({
  name: 'mersisa-partials',
  transformIndexHtml(html) {
    return html
      .replace(/<!-- @header (\w+) -->/g, (_, page) =>
        readFileSync(resolve('src/partials/header.html'), 'utf8').replace(`data-page="${page}"`, `data-page="${page}" aria-current="page"`))
      .replace(/<!-- @footer -->/g, () => readFileSync(resolve('src/partials/footer.html'), 'utf8'));
  }
});

export default defineConfig({
  plugins: [partials()],
  build: {
    rollupOptions: {
      input: {
        index: resolve('index.html'),
        configurador: resolve('configurador.html'),
        camara: resolve('camara.html'),
        nosotros: resolve('nosotros.html')
      }
    }
  }
});
