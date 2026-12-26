import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ouyipc.com',
  output: 'static',
  outDir: './out',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'always',
  },
  compressHTML: true,
});
