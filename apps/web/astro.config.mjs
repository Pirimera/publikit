import { defineConfig } from 'astro/config';
import { notices } from '../../scripts/site-notices.mjs';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://publikit.dev',
  srcDir: './site',
  outDir: './dist',
  publicDir: '../../brand/favicon',
  output: 'static',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'never' },
  server: { port: 6622 },
  integrations: [react(), notices()],
  vite: {
    plugins: [tailwindcss()],
    resolve: { dedupe: ['react', 'react-dom', 'react/jsx-runtime'] },
  },
});
