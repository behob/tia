// @ts-check
import { readFileSync } from 'node:fs';
const redirects = new Set(
  readFileSync(new URL('./public/_redirects', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.startsWith('/'))
    .map((line) => line.split(/\s+/)[0]),
);
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

import { buildHomeStyles } from './scripts/home-styles.mjs';
import cloudflare from '@astrojs/cloudflare';

// These routes belong to the publication-aware studio, blog and shop feeds.
const liveSitemapRoute =
  /^\/(?:shop(?:-details)?|blog(?:-grid)?|services|(?:service|portfolio)(?:-[23]|-details)?)(?:\/|$)/;

// https://astro.build/config
export default defineConfig({
  site: 'https://tiadecors.com',
  // Private editors require external scripts under the Access dashboard CSP.
  vite: {
    // Prerender runs in workerd, outside the build process environment.
    define: { 'import.meta.env.TIA_REVISION': JSON.stringify(process.env.WORKERS_CI_COMMIT_SHA ?? '') },
    build: {
      assetsInlineLimit: (file) =>
        /(?:^|\/)(?:StudioEditor|media|studio|crm|quote|blog|index)\.astro[^/]*\.js$/.test(file) ? false : undefined,
    },
  },
  integrations: [
    { name: 'homepage-styles', hooks: { 'astro:config:setup': buildHomeStyles } },
    {
      name: 'live-content',
      hooks: {
        'astro:route:setup': ({ route }) => {
          // The offline audit server needs prerendered snapshots of the initial collection.
          if (
            /pages\/(?:services\/|portfolio\/|(?:service|portfolio)(?:-2|-3|-details)?\.astro|blog\/|blog-\[blogView\]\/|blog-(grid|list|standard)\.astro|search\.astro|shop\.astro)/.test(
              route.component,
            )
          ) {
            route.prerender = process.env.npm_lifecycle_event === 'build:snapshot';
          }
        },
      },
    },
    sitemap({
      filter: (url) =>
        !redirects.has(new URL(url).pathname) &&
        !liveSitemapRoute.test(new URL(url).pathname) &&
        !/^\/(?:admin|gallery-2|index-[2-9]|blog-(?:list|standard|single|details)|search|404|error-page|coming-soon)(?:\/|$)/.test(
          new URL(url).pathname,
        ),
    }),
  ],
  adapter: cloudflare({
    imageService: 'compile',
    // AI Search has no local simulation; its binding is remote-only.
    // Keep builds/dev from opening a remote proxy session (which fails
    // unauthenticated CI/offline builds): locally /api/design-search
    // answers 503 and shop search stays tokenised. Production deploys
    // use wrangler.json and get the real binding.
    remoteBindings: false,
  }),
  output: 'static',
  // The forms and Access-protected shop do not require Astro sessions.
  session: false,
});
