import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: { index: 'src/index.ts', auto: 'src/auto.ts', react: 'src/react.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    treeshake: true,
    external: ['react'],
  },
  {
    // One file for a plain <script> tag (unpkg / jsDelivr): registers <chirp-ling> and exposes window.Chirpling.
    entry: { chirpling: 'src/auto.ts' },
    format: ['iife'],
    globalName: 'Chirpling',
    minify: true,
  },
]);
