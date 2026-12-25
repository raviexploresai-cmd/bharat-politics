import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import { remarkEvidence } from './src/lib/remark-evidence.mjs';

// The public address. Cloudflare Pages gives <project>.pages.dev free of charge; set SITE_URL in the
// Pages build settings if the project is created under another name.
const site = process.env.SITE_URL || 'https://bharat-politics.pages.dev';

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: { format: 'directory', inlineStylesheets: 'never', concurrency: 4 },
  integrations: [react(), sitemap({ filter: (page) => !/\/(404|search)/.test(page) })],
  markdown: {
    syntaxHighlight: false,
    processor: unified({ remarkPlugins: [remarkEvidence], smartypants: true }),
  },
  vite: { build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 700 } },
  devToolbar: { enabled: false },
});
