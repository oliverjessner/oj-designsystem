import { defineConfig } from 'vite';

export default defineConfig({
  // Consumer examples have their own installs and build configurations.
  optimizeDeps: { entries: ['tests/fixtures.html'] },
  // Exercise the standalone example against this checkout's package exports.
  resolve: { dedupe: ['oli-designsystem'] },
});
