import { defineConfig } from 'vite';

export default defineConfig({
  // Consumer examples have their own installs and build configurations.
  optimizeDeps: { entries: ['tests/fixtures.html'] },
});
