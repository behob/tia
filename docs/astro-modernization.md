# Astro modernization

16 December 2026 · Local production builds · Node 24

Each phase passed `npm run verify`, including the Worker dry run, mocked forms, release fixtures, content and asset audits, accessibility checks and browser interactions. The suite does not publish the site or exercise live email delivery.

| Phase | Change | Regression coverage |
| --- | --- | --- |
| 1 | Lightweight Privacy and Shop routes | No legacy JavaScript on the simple routes |
| 2 | Stable detail slugs and group-specific service schemas | Unique detail sources, links and collection checks |
| 3 | Fifteen homepage sections | Desktop and mobile carousels, hero preload, article and project links |
| 4 | Native controls and route-selected scripts | Keyboard tabs, accordion state, image comparison, retired script checks |
| 5 | Shared CSS and route partials | Compiled theme size limits on Privacy, Shop, Contact and Blog Grid |
| 6 | Reusable sector components with stable wrapper IDs | All eight sector pages, FAQ layout and accessibility |
| 7 | Responsive headers, card sizing and explicit vector logos | Decoded header sizes at 767, 768 and 1440 pixels, missing and empty output checks |
| 8 | One static fallback generator for ten old URLs | All 30 Cloudflare rules, static destination parity and source SEO |

Layout checks compared header, main, section and footer dimensions across 21 local routes at 390 and 1440 pixels with reduced motion. This comparison exposed a one-pixel change caused by a script inside an accordion. Moving the script outside the list restored the original border. The first image migration builds exposed public SVGs missing from the imported image map and an absent desktop URL. The final version keeps the public vectors and the original desktop artwork. The mobile header is 21,324 bytes versus 95,190 bytes for desktop.

After publication, repeat the production performance audit on the same device profile. Local asset sizes and layout checks do not measure live Core Web Vitals.
