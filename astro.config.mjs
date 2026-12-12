import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://reporium.github.io',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  cacheDir: './.astro/cache',
  vite: { cacheDir: '.astro/vite' },
  build: { format: 'directory', inlineStylesheets: 'never' },
});
