import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'router', test: /node_modules[\\/]react-router[\\/]/ },
            {
              name: 'apollo',
              test: /node_modules[\\/](@apollo|graphql|rxjs|optimism|@wry|tslib|zen-observable)[\\/]/,
            },
            { name: 'i18n', test: /node_modules[\\/](i18next|react-i18next)[\\/]/ },
            {
              name: 'three',
              test: /node_modules[\\/](three|three-stdlib|@react-three|maath|stats-gl)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    allowedHosts: ['.app.github.dev'],
    proxy: {
      '/graphql': { target: 'http://localhost:4000', changeOrigin: true },
      '/covers': { target: 'http://localhost:4000', changeOrigin: true },
    },
  },
});
