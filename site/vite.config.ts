import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { agentFiles } from './build-agents';
import { here, renderNotFound, renderPages, sitemap } from './build-pages';

/** Writes every language page, the sitemap and the files for agents (all generated, git-ignored); returns the pages as build inputs. */
function writePages(): Record<string, string> {
  const inputs: Record<string, string> = {};
  for (const page of [...renderPages(), renderNotFound()]) {
    const file = resolve(here, page.file);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, page.html);
    inputs[page.name] = file;
  }
  writeFileSync(resolve(here, 'public/sitemap.xml'), sitemap());
  for (const [path, text] of Object.entries(agentFiles())) {
    const file = resolve(here, 'public', path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return inputs;
}

export default defineConfig(() => ({
  publicDir: 'public',
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2020', rollupOptions: { input: writePages() } },
  plugins: [
    {
      name: 'chirpling-pages',
      configureServer(server) {
        server.watcher.add([resolve(here, 'page.html'), resolve(here, 'gallery.html'), resolve(here, 'not-found.html'), resolve(here, 'partials'), resolve(here, 'i18n.ts')]);
        server.watcher.on('change', (f) => {
          if (/\.(html)$/.test(f) && !f.endsWith('index.html') && !f.endsWith('404.html')) writePages();
        });
      },
    },
  ],
}));
