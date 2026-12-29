import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'tsup';

// The React wrapper uses hooks, so frameworks with server components (Next.js App Router)
// need it marked as client code. Only that entry gets the directive.
function markClient(): void {
  for (const file of ['dist/react.js', 'dist/react.cjs']) {
    const code = readFileSync(file, 'utf8');
    if (!code.startsWith("'use client'")) writeFileSync(file, `'use client';\n${code}`);
  }
}

export default defineConfig([
  {
    entry: { index: 'src/index.ts', auto: 'src/auto.ts', react: 'src/react.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    treeshake: true,
    external: ['react'],
    onSuccess: async () => markClient(),
  },
  {
    // One file for a plain <script> tag (unpkg / jsDelivr): registers <chirp-ling> and exposes window.Chirpling.
    entry: { chirpling: 'src/auto.ts' },
    format: ['iife'],
    globalName: 'Chirpling',
    minify: true,
  },
]);
