import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  clean: true,
  sourcemap: true,
  // Os pacotes do workspace são TypeScript "cru": incluem-se no bundle.
  noExternal: [/^@lovoria\//],
});
