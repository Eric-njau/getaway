import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || __dirname, '.'),
      },
    },
    build: {
      sourcemap: false,
      minify: 'esbuild',
    },
    esbuild: isProd
      ? {
          drop: ['debugger'],
          pure: ['console.debug', 'console.log'],
        }
      : undefined,
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      fs: {
        strict: true,
        deny: [
          '.env',
          '.env.*',
          '*.pem',
          '*.key',
          'server.ts',
          'wrangler.toml',
          'functions/**',
          'firestore.rules',
          'firestore.rules.test.ts',
          'security_spec.md',
          'walkthrough.md',
        ],
      },
    },
  };
});
