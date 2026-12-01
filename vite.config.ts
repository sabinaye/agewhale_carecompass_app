import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Single-file build so the prototype can be opened from disk with no server.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  test: { globals: true, include: ['tests/unit/**/*.test.ts'] },
});
