# Project architecture

## Phases 78–82

Shop cache 29, no migration. [The board](../src/lib/shop/board.ts) reconciles recent history on storage events, before opening and on restored pages. It invalidates pending loads when cleared. Personal rows retain DOM controls by ID. The standalone history dialog uses up to twelve published cards and the rail still uses up to eleven covers. Both can reuse a loaded index.

[Comparisons](../src/lib/shop/compare.ts) reconcile inconsistent prices or missing item data with a bounded, ordered quote lookup. Conflicts suppress handoffs until resolved. An unavailable specification can still show a verified unit price. Quantity changes only update calculated cells. Enquiry validation remains independent.

The filtered [shop](../src/pages/shop.astro) reserves the toolbar and count while JavaScript prepares the drawer and filters. [Frame samples](../scripts/shop-admin/filter-layout.mjs) complement layout shift measurements. The sector article carousels use manual navigation, keyboard focus on visible cards and live motion preferences.

## Phases 73–77

Shop cache 28, no migration. [Board edits](../src/lib/shop/board.ts) read current membership under an origin-wide Web Lock. Pending heart edits survive same-tab navigation through a short sessionStorage queue. Storage events reconcile other tabs while session quantities and exclusions remain local. Without Web Locks the handler rereads membership before writing, with no guarantee of simultaneous write ordering. Blocked storage falls back to page memory. Shared links retry the original selection in the dialog. Only a validated catalogue may trigger repair.

A comparison retains its specification cells while quantity and estimate cells update. Selection changes, reopening and history restoration refresh specifications. The recent rail uses the document index if available, otherwise a bounded published-cover query. See [release checks](runbook.md#phase-77-release-checks).

## Phases 68–72

Shop cache 27, no migration. [Contact and quick quotes](../src/lib/shop/enquiry.ts) request ordered ID, name and price slots through the [catalogue endpoint](../src/pages/api/shop/[file].ts). A single bound JSON array drives indexed ID lookups. Missing and unpublished rows both return null. Malformed responses fail closed. The grid and board still share their full search index.

[Category and article queries](../src/lib/shop/public-rows.ts) retain one completed public taxonomy per Worker isolate. One D1 batch returns the current state and scans products only when the revision or mutation token differs. Never cache a promise, D1 handle or error. Landing metadata, aliases and product lists are read separately. All catalogue writes must keep the atomic revision and token update. Restore or rollback must preserve that invariant.

## Phases 58–62

Shop cache version 25, no migrations. [Selection parsing](../src/lib/shop/selection.ts) validates ordered pairs at their original positions. All occurrences of a duplicate are excluded. Missing quantity lists mean one each. An explicit incomplete list requires confirmation of the surviving pairs. The catalogue still verifies publication, and the mail handler independently checks submitted lines.

Saving a shared board updates personal storage while the active selection remains shared. Contact replaces the current history entry when counts change. The draft key includes source, ordered IDs and counts. Explicit repair carries the brief to the remaining selection after resolving any saved conflict. Invalid drafts stay in memory.

[Studio history](../src/data/studioHistory.ts) supplies the existing experience figures and About description. Its digest is tracked in the [review register](content-review.md). Approval remains pending.

## Phases 53–57

Shop cache version 24. Cache only completed initialization per D1 binding. A failed cold probe must not reject another request's healthy read. The guarded seed transaction still arbitrates concurrent imports. No application retries or publication caches. The public shop emits bounded [read failures](../src/lib/shop/availability.ts) per operation, distinguishing fallback HTTP 200 from HTTP 503. Fallback HTML is no-store.

The full enquiry uses an allowlisted board source in its tab draft key. Legacy links use a neutral key. Source never authorizes access. Catalogue confirmation and Turnstile independently gate submission. Only verified lines generate totals. A separate notes field stays in memory. [Outcome stages](../scripts/outcome-stages.mjs) persist aggregate results after each check, recheck revision on failure and always finish with revision verification.

## Phase 52

[Release enquiries](../scripts/shop-admin/enquiry-release.mjs) run in fresh read-only browser contexts per width. Failures expose only the step and viewport. The isolated shop suite replays the browser request body through the mail handler with temporary D1, mock verification and a mock mail provider. Separate staging and production reports check the build revision before and after sampling.

## Phases 50 and 51

Shop cache version 23. [ChatGuide](../src/components/sections/ChatGuide.astro) compares source, design, generated selection text and original imported fields before replacing the tab draft. The quick quote imports location, type, measurements, budget and timeline. It excludes free-form notes, contact fields and appointment. Confirmation stays inside native dialogs and only the outbound link counts as a chat handoff.

[Site search](../src/pages/search.astro) passes its published pages into the same listing function used by each portfolio grid. This preserves insertion order and featured sorting without extra database reads. Section labels affect search links only. Pricing and privacy use static entries.

## Phases 48 and 49

Shop cache version 22. [Enquiry forms](../src/lib/shop/enquiry.ts) key drafts by form, selection source and ordered ID/quantity pairs. Only structured project details use session storage. Page memory supports appointment isolation and storage failures. Older links default missing counts to one. Forms send matched designs and quantities even when the message is replaced.

After validation and bot verification, [requested lines](../src/lib/shop/requested-lines.ts) resolves current published prices in D1. Email and CRM use the same ordered snapshot in integer fils. Null denotes an unknown price and zero remains priced. The existing design IDs support attribution. Migration 0021 must precede Worker publication.

## Phase 47 release checks

The [outcome audit](../scripts/audit-outcomes.mjs) reuses browser checks from the interaction and isolated shop suites. Fresh contexts [allow same-origin GET requests](../scripts/read-only-page.mjs) and block service workers. The report includes journey results, catalogue counts and recovery measurements. Revision checks bracket the audit and run again after journey checks. See [release evidence and reporting](phase-47.md).

## Catalogue search and recovery

Shop cache version 21 supersedes 20. [Catalogue search](../src/lib/shop/catalogue.ts) recognizes explicit variants and adjacent Arabic bedroom phrases after Unicode normalization. Full matching requires all query tokens. [Partial suggestions](../src/lib/shop/facets.ts) score distinct terms against descriptive fields of already filtered cards, discard zero scores and return up to three. Generated ID prefixes are excluded from partial scoring. Sentence search, analytics and stored data formats are unchanged.

## Homepage slides and board recovery

The existing homepage [slider script](../public/assets/js/slider.js) owns the hero and projects at every breakpoint. Each exposes the active index range using inert and aria-hidden. Project navigation rewinds without duplicate slides. Other carousel initializers retain their own route loading.

Shop cache version 20 supersedes 19. The native quote dialog opens above the board, preserving its DOM and in-memory quantities. The [board](../src/lib/shop/board.ts) removes a consumed board, compare and quantity fragment on dismissal using replaceState only when the URL still carries the incoming hash. The [quote drawer](../src/components/sections/QuoteDrawer.astro) finishes the underlying board flow after a confirmed form reset and dismissal. No storage or database migration.

## Board comparisons and portfolio identity

Shop cache version 19 supersedes 18. Comparison and quote estimates share lineFils in src/lib/shop/quotes.ts for integer arithmetic. Comparison omits universally missing specifications and summarizes gaps once. Portfolio ordinals are presentation only. Neither route IDs nor stored data change.

Phases 38–40 use shop cache version 18. [Board state](../src/lib/shop/board.ts) keeps saved IDs in the original local storage entry. Tab storage holds only the unchecked IDs and quantities for the personal selection. Shared and recent lists use separate in-memory quantities. The [quote drawer](../src/components/sections/QuoteDrawer.astro) indexes unsent message edits by the original generated text, including quantities and pricing. A successful form reset discards the submitted draft. Refreshing the document discards in-memory notes.

Full enquiries from a board calculate the estimate from the public card index when all selected IDs resolve. The links carry IDs and quantities. Price lookup failure leaves the reference list usable, and a late response preserves an edited message. [Search](../src/lib/shop/catalogue.ts) tokenizes once per render and uses the same query aliases to rank alternatives. Reporting and semantic search budgets are unchanged.

Phase 36 assigns service and portfolio URLs to the studio sitemap, published shop URLs to the shop sitemap, and articles, taxonomy and grid archives to the blog sitemap. The [Astro filter](../astro.config.mjs) omits these namespaces from the static feed. The four feeds remain discoverable through robots.txt. [Feed checks](../scripts/shop-admin/openings.mjs) reject duplicate locations and check that the 19 previously shared routes stay in the appropriate feed. Shop cache version 17 covers the updated category titles.

Phase 32 uses the existing accepted_forms and enquiries reference keys for a single parameterized lookup in [receiptView](../src/lib/shop/recovery.ts). An exact search replaces the paginated read. The existing recovery write still checks receipt existence and rejects duplicate references. No migration or new endpoint.

The [follow-up rehearsal](phase-31.md) runs the built Worker with a temporary Wrangler configuration, local D1/R2/KV bindings and ephemeral Access keys. It uses a separate browser context restricted to loopback. It omits mail and remote search bindings. The runner imports a synthetic D1 export into in-memory SQLite and runs the existing sales report queries to compare against the rendered dashboard. No production schema changes are required.

Updated 20 December 2026. Current implementation is described below. See [requirements](prd.md) and [working rules](rules.md).

## Hosted shop

The [shop dashboard](shop-admin.md) checks Cloudflare Access signatures, issuer, audience, expiry and application identity. D1 stores ordered categories, individual products, indexed media links and a revision guard. The private R2 binding stores design files and uploads. The Worker preserves /designs/ URLs and checks publication before serving uploads. The dashboard pages products and media on the server. Public browsing filters a compact index locally. The `/shop/` first page is server-rendered from D1 (12 cards in catalogue order, total count, pager and category counts, with a static-originals fallback when storage is unavailable or empty) and then enhanced by the same client filtering; snapshot builds prerender it like the blog routes for offline audits. Detail, category landing, directory and sitemap queries include only published rows. Category/subcategory landing pages resolve stable slugs from `src/lib/shop/taxonomy.ts` against published taxonomy counts, paginate server-rendered cards, and carry BreadcrumbList/ItemList schema; thin pages (<6 designs) are noindex and excluded from the sitemap. Original Astro pages remain the offline fallback. Public shop responses carry weak revision ETags with `max-age=0, must-revalidate` revalidation (see [shop administration](shop-admin.md)); `ensureReady()` readiness is memoised per isolate.

The authenticated image deletion action requires a confirmed upload UUID and checks every saved product image. The D1 delete matches the reviewed catalogue revision. Product writes verify all referenced upload IDs within the same SQL statement, so a concurrent deletion cannot leave a dangling reference. Removing an unused upload leaves the catalogue revision unchanged.

## About and sector delivery

The first Restaurants and Villas slides use a matching AVIF preload and picture source through 480px, with WebP fallback. Renovation prioritizes its hero thumbnail. About preloads the same mobile page header it renders through 767px. Its video, process and gallery artwork uses native lazy image loading inside the original positioned containers.

Spaces uses the numbered partials in `_sector-base.scss` and a single bundle selected by `ThemeStyles` for each route. Keep the numbered cascade before sidebar and blog styles. Update the bundle selection when changing section composition. About and Spaces prepare SplitType and fade triggers within 900px of the viewport. Their lower Swiper gallery initializes on approach or focus. Counters still animate on intersection.

## First paint on Home and blog archives

Home and tag/category archives select the compact spacing rules in `_theme.scss`. Keep explicit responsive overrides and check new spacing utilities against the generated HTML. The Bootstrap subsets omit unused floating labels, input groups and Bootstrap validation classes. Native form validation and server checks are unchanged.

Tag and category headers preload one centered WebP. Up to 480px the archive uses a 544 × 360 crop, through 767px it uses the 960 × 360 crop, and wider screens use the original. Both crops retain the full source height. Keep the preload media queries aligned with the background rules.

Archive cards use centered AVIF sources up to 480px, with a responsive WebP fallback. Only the first thumbnail is eager. Its low-priority phone preload and picture share one AVIF candidate list and sizes. The header retains high priority, and later thumbnails are lazy with low priority. Mobile archives defer footer rendering until nearby. Keep its reserved size aligned with the measured mobile footer. The mobile homepage gives enhancement scripts low network priority, preserving execution order. Both routes remain static Cloudflare assets with document revalidation.

## Homepage hero images

At widths up to 480 CSS pixels, AVIF-capable browsers use centered 600 by 720 crops generated by Astro. The first slide preloads that AVIF on phones and a responsive WebP on larger screens using complementary media queries. The WebP preload and rendered image share `imageWidths` and `100vw` sizing. Browsers without AVIF support fall back to WebP. The homepage leaves brand fonts to its inline font faces and skips the icon CSS preload so the first slide can start first. Other pages retain their font preloads.

## Homepage font loading

The homepage includes `src/assets/scss/components/_home-fonts.scss` in its inline theme. Local Arial or Liberation Sans faces approximate the brand fonts during the swap. Size adjustment matches text widths, with a separate space width for Cal Sans. Ascent and descent overrides compensate for the scaling. Full brand fonts remain first in the stacks. Devices without either local face retain generic fallbacks. Keep the mobile hero preload ahead of brand font requests.

When changing the fonts or hero copy, test the heading, description and button with delayed fonts. The interaction audit checks line positions at 412 and 430 CSS pixels.

## Homepage rendering

At widths up to 767px, the homepage stylesheet uses `content-visibility: auto` on selected below-the-fold sections. Each estimated content height excludes padding. The browser remembers the measured height after rendering. Review these estimates when changing section content and compare scrolled views at mobile widths. Keep the counters in normal flow to preserve their collapsing margins and the projects section in normal flow for the first visible carousel. The deferred icon stylesheet changes font metrics, so the homepage limits icon transitions to visual hover effects.

The Services decoration uses a lazy image with a bottom-left crop. The existing project carousel now follows the hero and can initialize at first paint. It no longer loads the decorative house and background.

## Homepage script delivery

`LegacyScripts` selects `HomeScripts` only on the homepage. At initial widths up to 767px the browser loads Swiper, the hero initializer and `home-mobile.js` in order. Home and blog taxonomy archives share the mobile panel styles in `_mobile-panels.scss`. On phones, closed fixed panels skip layout where discrete CSS transitions are supported. Only delay hiding on exit so focus can enter immediately, including with reduced motion. VenoBox loads within 1200px of the video or gallery, or on focus or activation. A click during loading opens the selected item once ready, with the original link as a fallback. The mobile initializer initializes each lower carousel when its section is within 900px of the viewport or receives keyboard focus and uses native events for previews and gallery movement. Desktop keeps the legacy motion scripts. The chosen path lasts until the next navigation. Both paths render final counter digits with `CounterValue` and the original counter stylesheet. Other routes select plugins by feature in `src/data/assets.ts`. The site no longer loads jQuery, Bootstrap JS, Waypoints or the Odometer plugin. Native controls handle tabs, accordions, counters and the comparison slider. Swiper initializes on routes with carousels, and desktop motion still uses GSAP.

`SiteControls` waits for page display or scroll before reading page height. CSS selects backgrounds from the existing custom properties. `npm run audit:performance` records browser deprecation sources by path and groups challenge platform warnings without retaining query strings.

## December audit changes

The services collection supplies ten destinations under `/services/[slug]/`. Nine validated product records use `ProductDetails`, including product 2 on the existing `/shop-details/` route. The remaining records use `/shop/[slug]/`. Links carry an editable topic and optionally quantity to `/contact/#enquiry`. The contact component writes only to a blank textarea. The API contracts are unchanged.

The local vendor build pins Bootstrap 6.0.0-alpha.2, GSAP 3.15.1 and Swiper 14.5.0 in the npm lockfile. Run `npm run build:vendor` after dependency changes to refresh the checked-in browser files, including ScrollTrigger and ScrollSmoother. Bootstrap JS and ScrollSmoother stay off the page. Carousels that show every slide on wide screens use rewind to avoid Swiper loop warnings.

The Astro setup hook runs `scripts/home-styles.mjs` to generate three Bootstrap stylesheets from the pinned distribution. Home, Privacy and blog tag/category archives inline the smallest set. About and Spaces add columns, accordions and progress styles. Other routes use the site set. Update the applicable lists when adding utilities. The build maps responsive classes and gutters to existing markup, preserves the theme breakpoints and flattens cascade layers so the theme reset cannot erase grid padding. The interaction audit checks compact selector coverage, grid spacing and transfer budgets.

The homepage imports the shared lightbox and base article card styles without the detail layouts or archive variants. Preloader styles are scoped to their unused component. Cloudflare static headers come from `public/_headers`. Only the two brand WOFF2 files get a seven-day browser lifetime. Change the URL to ship a font replacement immediately. Keep the adapter’s immutable policy for hashed assets and leave document revalidation and private form responses alone.

Site controls and form feedback fire a local `tia:conversion` window event with detail limited to `phone`, `email`, `whatsapp`, `enquiry_start`, `enquiry_exit` or `enquiry` (plus object details carrying only a shop category path for `category` views from landing pages and `/shop/` filtering). Form events follow successful API responses; WhatsApp link clicks (`wa.me`, `api.whatsapp.com`, `whatsapp:`) are detected in the same click handler. `SiteControls` beacons each event name plus the pathname to `POST /api/conversion`, which stores daily aggregates (Asia/Dubai day, event, sanitised path) in the `conversion_counts` D1 table (`src/lib/conversions.ts`, migrations `0004_conversions.sql` and `0005_conversion_category.sql`; the table is also created on first use). No cookies, IP addresses, user agents, referrers, query strings or form contents are stored, and totals are only visible in the Access-protected admin dashboard. The endpoint requires a same-origin Origin/Referer, an enum event, a sanitised path and a 512-byte body cap, and answers 204 `no-store`; it has no Turnstile check because a challenge would break click beacons, so counts are directional and a bot replaying the beacon can inflate them. Pageviews and performance come from Cloudflare Web Analytics (automatic install, verified collecting December 2026), which has no custom events — that gap is why this counter exists.

## Stack and confirmed constraints

| Layer       | Current implementation                                                                                       | Choice context                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework   | Astro 7.5.2, TypeScript 5.9.3 with Astro strict configuration                                                | Existing project; owner requires design preservation. `AGENTS.md` requires pure Astro for new work. Original framework-selection rationale is TBD. |
| Hosting     | `@astrojs/cloudflare` 14.4.11, Wrangler 4.175.0, Workers                                                      | Existing deployment target, explicitly requested by owner. Static pages with server API exceptions.                                                |
| Assets/UI   | SCSS via sass-embedded 1.100.0, Bootstrap grid, subset local icon fonts, selective GSAP/Swiper | Inherited Antra template; incrementally modernized to preserve layouts. No client framework integration is installed.                              |
| Content/SEO | Astro glob collections and Zod schemas; `@astrojs/sitemap` 3.7.8                                             | Shared validated content replaces duplicated template records; Grid canonicals consolidate archive presentations.                                  |
| Quality     | ESLint 10.17.0, Prettier 3.9.6, Playwright 1.63.0, Node assertion scripts                                     | Repository scripts and CI implement content, rendering and interaction regression checks.                                                          |

Versions above are resolved from [package-lock.json](../package-lock.json), not upgrade recommendations. Use Node 24 as in CI. Astro requires Node 22.23.4 or newer. The lockfile resolves Vite 8.4.4 and esbuild 0.28.2 without overrides.

The direct dev dependency `@emnapi/runtime` matches the version required by `@astrojs/astro2tsx`. Without it, npm resolved the WebAssembly runtime peer to 1.x alongside a 2.x core and `astro check` failed before it could examine components. Revisit the pin after updating the checker.

The [Astro 7.5.2 upgrade](https://github.com/withastro/astro/blob/main/packages/astro/CHANGELOG.md#752) keeps full static builds with compile-time images. Both form endpoints are stateless, so `session: false` omits the Astro session driver. The existing Worker KV binding remains configured. The robots endpoint derives its sitemap URL from Astro’s site setting.

Keep the Cloudflare adapter on the [14.x line](https://github.com/withastro/astro/blob/main/packages/integrations/cloudflare/CHANGELOG.md#1500) while the production build uses Wrangler. Adapter 15 requires a coordinated migration to `cf`, a new configuration file, new build output paths and an updated Cloudflare Git deployment command. Use `npm run build:timings` to profile image processing and prerendering before changing build strategy.

## Structure

| Path                                                | Responsibility                                                                                                                                                                   |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/`                                        | File-based routes; collection-driven article/project/team/sector pages; legacy compatibility and remaining template pages. Form handlers and public shop data live in `api/`. Private shop routes live in `admin/`.                 |
| `src/layouts/`                                      | `Layout` supplies HTML shell, metadata, shared controls and asset loading. `BlogArchiveLayout`, `BlogSingleLayout`, `SectorLayout` compose content.                              |
| `src/components/`                                   | `layout/` navigation/footer; `cards/` records; `sections/` reusable content/forms; `sections/sectors/` preserved sector sections; `ui/` controls/images; `seo/` asset selection. |
| `src/content/`, `src/content.config.ts`             | JSON source records and collection schemas. Filenames supply persistent collection IDs.                                                                                          |
| `src/data/`                                         | Collection adapters, pagination, site/navigation, SEO, asset policy and remaining static template data. Not all data is migrated.                                                |
| `src/lib/formHandlers.ts`                           | Shared server validation, Turnstile verification, provider requests and responses.                                                                                               |
| `src/assets/images/`, `src/assets/scss/`            | Imported image sources and global SCSS.                                                                                                                                          |
| `public/`                                           | Public fallback images, vendor scripts/styles, local fonts and icons. Never a secrets location.                                                                                  |
| `scripts/`, `.github/workflows/verify.yml`          | Audits/build helpers and verification-only CI.                                                                                                                                   |
| `dist/client`, `dist/server`, `.astro`, `.wrangler` | Generated output/state; ignored. The adapter generates the deployable Worker config in `dist/server`.                                                                            |

`Layout` inlines the brand font definitions, compact Bootstrap and compiled theme on Home and Privacy to avoid blocking stylesheet requests. Keep deferred plugin links ahead of the theme for cascade order. The CSS budgets count inline and external theme bytes. Other pages use `ThemeStyles` and share a base and final overrides, with ordered SCSS partials selected by route. Sector pages share a single bundle of overlapping section styles between those two sheets. Keep the template map and CSS budgets in sync when adding sections. Page header styles are scoped to the component.

## Content models and flow

The [schema](../src/content.config.ts) is authoritative; counts are the inspected baseline, not hardcoded limits.

| Collection | Records | Key fields / behavior                                                                                                                                                                                                                               |
| ---------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Blog       | 15      | Title, excerpt, publication/modification dates, status, category, author, image variants, order, intro/sections/gallery, tags, aliases and optional quote/conclusion/comments. Status defaults to published, so set draft explicitly while writing. |
| Portfolio  | 17      | Listing group/order, imagery, project metadata, description/features and `reviewStatus`. Non-legacy detail URLs use file IDs.                                                                                                                       |
| Services   | 24      | Group/order, title/description, group-specific image or icon, stable detailSlug and optional detailOrder and `reviewStatus`. One listing per slug has a detailOrder and supplies the canonical detail content.                                                                                         |
| Team       | 7       | Name/role, biography/expertise/skills, imagery, listed flag and `reviewStatus`; detail routes use file IDs.                                                                                                                                         |
| Sectors    | 8       | Title/description, legacy path and ordered component names; `SectorLayout` resolves imported sections and fails on a missing section.                                                                                                               |

All 48 portfolio/service/team records currently have `reviewStatus: pending`. It is an editorial flag, **not** a visibility/access filter. Testimonials, sponsors, pricing and some section content still live in data modules or markup.

[Blog administration](blog-admin.md) shares the shop bindings with separate blog tables and a blog/ object prefix. Astro renders articles, archives, taxonomy, search and the blog sitemap from eligible D1 rows at request time. Posts sort by descending UTC date, then order and slug. The Worker updates the static Home and Spaces cards using HTMLRewriter. Search still filters the rendered index in the browser. The snapshot build uses JSON fixtures for offline audits.

`OptimizedImage` maps legacy `/assets/img/` paths to imported metadata, generates responsive WebP variants and rejects missing sources. It also accepts imported image metadata. Public vector logos render in `BrandLogo`. Cloudflare `imageService: 'compile'` uses the default workerd prerenderer. A previous Node-prerender experiment produced misleading image variants; do not restore it without decoded-image validation.

## APIs and integrations

| Endpoint               | Contract                                                                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/mail`       | JSON or URL-encoded `fullname`, `phone`, `email`, `message`, security token; Turnstile Siteverify followed by Cloudflare `CONTACT_MAIL.send` with a required message ID.                                                     |
| `POST /api/conversion` | First-party conversion beacon: JSON `{event, path}` as `text/plain`/`application/json`, same-origin only, 512-byte cap; increments the daily `conversion_counts` aggregate and answers 204 `no-store` (400 invalid, 403 cross-origin, 405 non-POST, 413 oversized, 415 wrong type). No personal data stored. |

The enquiry route sets `prerender=false` and reads runtime `env` from `cloudflare:workers`. Replies are plain text with `Cache-Control: no-store`: 200 provider acceptance (also the intentional honeypot response), 400 invalid input/challenge, 403 mismatched supplied Origin, 413 oversized input, 415 unsupported format, 503 missing configuration, and 502 provider failure/timeout. Provider acceptance is not proof of received delivery.

Forms share component-scoped enhancement: lazy Turnstile loading, pending/disabled state, feedback and retry. The callback token is retained in component state and explicitly placed in the request body, so submission does not depend on Cloudflare populating its generated hidden field. Search/view/page state is in the URL or local DOM; there is no application-wide client state store. `SESSION` KV is bound by the adapter, but no application session usage or user login was found.

## Security boundaries

- Public site: anonymous read access; no customer authentication, roles or admin UI. Staff publish supported content through separate Access-protected admin routes. Template changes require a deployment.
- Server trust boundary: reject a supplied cross-origin Origin, unsupported/oversized bodies and invalid fields; verify Turnstile before provider requests. Origin can be absent, and it is not user authentication.
- Limits: name 100, phone 50, email 320, message 5,000 and token 2,048 characters. Body checks use a 20,000 Content-Length threshold and a decoded-text length limit; they do not stream-limit the request. Provider timeouts are 10 seconds for Siteverify and 15 seconds for the [Cloudflare send wait](runbook.md#contact-email-cutover).
- Credentials stay in private Worker bindings/local ignored env files. Public Turnstile keys are intentionally embedded at build time. Logs record failure kind/status, not visitor content, addresses or tokens.
- There is no application rate limiter. Abuse/privacy decisions and stronger controls are **TBD**, not claims of current protection.

## Configuration, deployment and verification

`audit:performance` records three cold mobile lab runs against the configured URL and writes ignored evidence under `.astro/`. See the [original baseline](performance-baseline.md) and [Phase 8 measurements](phase-8.md). These are lab results.

The shop HTML preloads the compact index using the same URL and credentials mode as the grid and design board. The first D1 batch returns category counts alongside the revision, cards and featured images. Summing those counts avoids a second taxonomy request. The storefront marks `shop-filters-ready` after applying the compact index.

Source configuration: [Astro](../astro.config.mjs), [Wrangler](../wrangler.json), [environment example](../.env.example). The configured Worker is `tia`, with `ASSETS` and the existing `SESSION` KV namespace, `nodejs_compat`, compatibility date `2026-07-28`, observability and source-map upload enabled. Public base URL is `https://tiadecors.com`. No named staging environment is configured.

Build-time: `PUBLIC_TURNSTILE_SITE_KEY`. Runtime: `CONTACT_MAIL`, `CONTACT_EMAIL`, `CONTACT_SENDER_EMAIL`, `TURNSTILE_SECRET_KEY`. `CLOUDFLARE_WEB_ANALYTICS_SITE_TOKEN` exists in the env example with no source consumer; Web Analytics runs through dashboard automatic install (verified collecting pageviews in December 2026), and conversion events use the first-party counter described above. Local env values are not automatically production bindings.

`build:release` validates the public key, rebuilds and checks embedded keys/configured private-key leakage. `deploy` invokes that build and publishes; `check` only performs a deployment dry-run. Framework-generated Wrangler configuration redirects deployment to the built output: edit source configuration, not generated files. Native static-asset redirects are authored in `public/_redirects`. The static `[legacy].astro` route reads the same rules for the eight sector and two blog template fallbacks. Article aliases come from the blog collection and must match the Cloudflare rules. The route audits verify their build output and 301 destinations. Reconcile live routes/bindings before publishing. Cloudflare Workers Builds is connected to the `main` branch: it runs `npm run build:release` with a masked build-time `PUBLIC_TURNSTILE_SITE_KEY`, then `npx wrangler deploy`. Non-production branches run `npx wrangler versions upload` (the version command previously duplicated the deploy command). GitHub Actions remains verification-only; the `Protect main` ruleset requires the `verify` check on merges, blocks force-pushes/deletions, and lets repository admins bypass. Staging is a separate Worker (`tia-staging`) with its own D1, R2 and KV via the committed `wrangler.staging.json`; never deploy it with `--env staging` because the adapter-generated config drops environment overrides and would bind production resources. Production `workers_dev` is disabled; version preview URLs stay enabled. Minimum TLS is 1.2. See the [runbook](runbook.md) for commands, rollback and the Access/MFA state, [commands](rules.md#commands) and [launch readiness](launch-readiness.md) for runtime evidence.

Verification combines type/lint checks, Node assertion tests, generated HTML/content/SEO/link/image audits and desktop/mobile Playwright checks. Form requests are mocked, third-party calls are blocked in browser audits, and accessibility checks are partial. No CI or local pass proves delivery, production Turnstile hostnames, full accessibility conformance or field Core Web Vitals.

## Proposed changes and documentation drift

[Tasks](tasks.md) tracks deployed redirect verification and deferred accessibility, integration and content approval. Further script removal and service-detail consolidation remain proposals; no replacement framework, database or CMS has been selected.

The original Antra migration used global jQuery scripts and MailChannels. The site now uses Cloudflare Email Sending and six content collections. Editorial approval is still outstanding.

## Enquiry and publishing changes

Migration 0006 separates first-party daily design demand from the existing conversion counter. Contact mail uses a retry reference. After Cloudflare accepts the message, D1 resolves published IDs and inserts one enquiry per reference. The insert trigger counts it once. Email and database writes are independent. Migration 0007 stores canonical paths, aliases and SEO overrides in the catalogue revision transaction. Migration 0008 logs activity via D1 triggers. The dashboard reads these tables only after Access validation. Follow-up edits check origin, request type, revision and status.

SSR page headers use matching build assets and responsive preload hints. Shop API and sitemap validators support conditional GET. Edge HTML transformations can remove an HTML ETag. Preserve immediate revalidation, Turnstile and bot protection. Avoid forcing shared HTML caching to recover a validator.

## Catalogue and enquiry dashboard

The shop grid and mood board share a single compact catalogue request per document in `src/lib/shop/cards.ts`. A failed request clears the cached promise so the next action can retry. The default grid keeps its server-rendered nodes when the revision matches. Filtered and paginated views use the client index. On conditional requests the Worker checks revision and published inventory before reading cards and totals. An empty shop still uses the original collection fallback. Shop cache version 9 invalidates earlier templates. The text-only directory uses the simple asset route, omitting the legacy main script, Venobox script and stylesheet, and animation stylesheet.

The board keeps saved and recent IDs in separate local storage entries. Back navigation restores scroll from browser history after applying the URL filters. The service and design category links use one mapping in `src/data/services.ts` and the existing route helpers. Review that mapping when renaming a seeded category.

The protected dashboard batches a parameterized enquiry page query and an unfiltered status summary. Both use the same Dubai date. Top categories reuse the 30-day demand report. The sales comparison reads the existing enquiry and demand tables alongside the new daily action totals. No new bindings are required. See [shop administration](shop-admin.md#working-the-enquiry-list) for the reporting definitions.

The mobile filter drawer moves the existing filter controls into a native dialog. Card previews, recent designs and the quote drawer use component scripts. Contact links still work when the drawer script is unavailable. The drawer submits through the same Turnstile and Cloudflare Email Sending handler as Contact. Project fields stay out of D1. WhatsApp links open editable drafts using the studio phone number from site data.

Migration 0009 adds shop_actions with a key of Dubai date, action and product ID. The demand endpoint accepts saves and known WhatsApp entry points, checks published products and allows a blank product only for general floating or contact links. A D1 batch updates product chat totals and source counts together. The separate page conversion counter continues to serve existing reports. Never add overlapping totals together.

### Discovery, comparison and sales

Shop AI search waits 700 ms after typing in a visible tab. Submitting or switching tabs starts the pending search immediately. A hidden page starts without waiting for a timer. New queries cancel obsolete requests. A network failure or 10-second client timeout on a backgrounded search permits one retry when visible, including failures delivered after resume. HTTP errors and empty results keep local matches. A fully frozen browser cannot update the page until it resumes.

The first-page D1 batch selects a published cover in catalogue order for each featured room. The compact card index still serves filtering and the board. The discovery module restores min and max AED parameters alongside the existing URL state and remembers at most five searches in local storage. Sentence-like shop queries (four or more words) also call `POST /api/design-search`, which queries the Cloudflare AI Search instance `tia-designs-prototype` (bound as `DESIGN_SEARCH`, one indexed document per published design with category, design type and price metadata) and merges the ranked design IDs ahead of the tokenised matches. Responses are edge-cached for a day and uncached attempts use a conditional D1 reservation seeded from legacy KV each UTC month (`AI_SEARCH_MONTHLY_CAP`, default 900 of the 1,000 included semantic queries); on cap or error the endpoint answers 429/503 and search stays tokenised. The index is a point-in-time export of the catalogue, so new or edited designs need a re-export (or a future D1 data-source instance) before they appear in AI results; stale IDs are dropped client-side. AI Search bindings are remote-only, so the Astro adapter sets `remoteBindings: false` to keep unauthenticated builds working; locally the endpoint answers 503. The board requests full specifications only for the two or three selected products, aborts stale comparisons and calculates estimates in fils. Shared links encode published IDs and quantities in the URL fragment. The contact fallback receives IDs and quantities in its query string.

ChatGuide intercepts shop actions before the document click counter. The outbound link carries the original entry point and design. Session storage keeps one unfinished draft in the tab. The panel uses plain text and the existing studio number. No external chat service runs during editing. Standard WhatsApp links remain usable without the guide.

Migration 0010 extends the enquiry table. Existing records default to form. The demand trigger counts form inserts only. The protected admin API validates the design against published rows, a generated reference, dates, quotation stage, closed reason and AED value. Updates still require the current revision. Dashboard totals combine channels while form conversion metrics remain form-only. See [sales reporting](shop-admin.md#managing-the-sales-pipeline).

## Customer CRM

Migration 0011 extends the enquiry source constraint and recreates the three existing triggers after copying data. The Access-protected board joins private CRM fields to the pipeline by reference. D1 batches gate detail and photo changes on the successful revision write using a unique token. The private photo table holds up to four WebPs of 300 KB each per enquiry, allowing transactional removal without public media keys. The board loads all card metadata and lazy-loads images through the authenticated API. Revisit pagination and storage as volume grows. Form capture, activity and demand reporting never copy CRM fields.

## Services and portfolio publishing

The same route hook as the blog builds offline snapshots for verification and server-renders the 34 public studio pages in the Worker. The service and portfolio collections remain the schema-checked defaults and URL registry. The original detail URLs use the shared layouts. src/lib/studio/pages.ts overlays D1 content by stable path at request time. The public site falls back to collection defaults on storage failure. The Access-protected editor fails closed. A missing path returns 404.

Migration 0012 adds studio_pages and studio_images. The editor validates allowed paths, original field names, text lengths, image dimensions, origin and revision. D1 batches the conditional publish with per-field image replacement, keeping photos out of page reads. Every publication logs only the page path. The public image endpoint serves fixed studio images and published gallery images by generated ID. It cannot resolve CRM or shop media. No new bindings are needed.

Service, CreativeWork and ItemList JSON-LD follow visible content alongside canonical links and breadcrumbs. The generated /studio-sitemap.xml lists original and published custom URLs independently of the static sitemap and is advertised in robots.txt. Search uses current D1 content. Public template and admin changes are exercised in scripts/shop-admin/studio.mjs.

### Split editors and gallery storage

Both protected routes use `loadEditor` and `StudioEditor.astro`. The original route validates the stored path and redirects to the matching section. The section-specific optional fields in `src/lib/studio/details.ts` merge with earlier overrides. Related paths must be existing detail pages in the other section. The client preview uses text nodes and local image URLs. Keep the editor script external to satisfy the dashboard content security policy.

Migration 0013 adds `studio_gallery`. During confirmed publication the browser posts one compressed WebP and thumbnail per gallery request to the same protected API. The server validates file types, sizes, dimensions, target and revision. Staged rows are private. On a later upload, pending rows older than one day are removed. The final D1 batch checks the revision and gallery ownership, writes the order, captions, roles and alternative text into the page override, activates selected photos and removes superseded public rows. A stale write cannot publish a new image. Public requests read photo data separately from page JSON. Normalize D1 byte arrays before returning WebPs at both public and authenticated photo endpoints.

### Studio publishing and sales data

The protected lead endpoint can recover a missing form after staff confirmation. One conditional insert reads the reference and Dubai date from an accepted receipt. A reference conflict leaves the original lead untouched. The existing insert trigger attributes a recovered form to Unattributed once. No delivery service is called.

The 34 original pages remain seeded by the collections. Migration 0014 adds a listing hub, visibility state and order for editor-created paths. Public reads add only published entries to routes, search, listings and the studio sitemap. Offline snapshots continue to use defaults. Migration 0015 records one previous text projection and adds file and usage views over page photos, gallery rows and retained unused bytes. Media reads distinguish public usage from private editor access. The CRM store stays separate.

Migration 0016 adds a validated originating path to enquiries and an independent reference receipt after provider acceptance. The dashboard compares receipts with lead rows. If both writes fail, reconciliation requires logs and the mail inbox. The browser reuses the enquiry reference for unchanged retries. Migration 0018 adds a unique D1 reservation after Turnstile. One conditional insert checks both existing acceptance sources and claims the reference before sending. An accepted receipt clears the guard through a trigger. Unconfirmed attempts remain blocked, including stale reservations after a Worker interruption. See [retry reconciliation](runbook.md#retry-reconciliation) for the D1 outage fallback. Dubai-day conversion totals add enquiry starts and exits before confirmation. They cannot identify individual journeys.

Migration 0017 adds immutable quotation snapshots. The same-origin, Access-protected CRM API validates integer quantities, decimal AED inputs and validity dates. A conditional insert checks the open enquiry revision. A D1 trigger updates the estimate, follow-up and shared revision atomically. The first row ID identifies the quotation across revisions. The print view renders saved values and excludes customer contact details. No background delivery or expiry messages run.

### Enquiry reconciliation

Sales activity combines daily conversion counts, design demand, shop actions, accepted form references and enquiry sources in a D1 batch. Two sets of rows keep each compound query within D1 limits. Missing receipts and leads are matched by reference across all dates before grouping each side by its own Dubai day. The admin view receives counts only. Existing tables and the recovery flow remain unchanged.

## Editorial checks and conversion data

The editorial register is generated offline and checked by npm run verify. Source approvals and evidence references stay outside public assets. Studio D1 overrides require separate review.

SiteControls stores only a predefined entry label in sessionStorage and sends independent entry events to the existing same-origin conversion endpoint. The endpoint rejects extra fields and unrecognised labels. The entry_counts key is Dubai day, page label and signal. No lead reference joins the anonymous events. Outcomes group existing enquiry metadata by receipt date.

Phase 27 adds the eight sectors and 17 original projects to the shared [entry allowlist](../src/lib/entryPages.ts). Reporting tests compare it with source records. New Studio paths remain grouped. [Completed discovery](../src/lib/shop/outcomes.ts) batches the earliest individual event and two inclusive ranges ending yesterday and 31 days ago. It uses existing daily rows without a migration or backfill. Shop cache version 14 refreshes the browser entry logic on revalidation.

Both D1 ledgers include 0020 as of Phase 24. Two additive tables from Phase 17 (`entry_counts`, `accepted_quotes`) and two Phase 20 sales-desk tables (`lead_plan`, `lead_history`, plus `history_by_lead`, `lead_stage_history` and `lead_quote_history`) are now formalized in idempotent migration `0020_outcomes_and_sales_desk.sql`. The runtime `CREATE TABLE IF NOT EXISTS` guards remain as transitional bootstrap fallbacks for databases still at `0019`. `accepted_quotes` stores one reference per accepted enquiry with cascading deletion; the underlying quotation remains `sent` for compatibility. `restore.mjs` validates schema ledgers from `0017` through `0020`. Include all four tables in private exports.

## Planning and catalogue discovery

SectorLayout renders SectorHero from the sector intro fields and resolves its project through the published portfolio detail list. The phone preload matches the picture source through 480 px. The home slider initializer is now exclusive to the homepage.

The sectors collection validates the title, service slug and questions. SectorPlanning checks service resolution at build time. SectorLayout supplies the matching Dubai Service and FAQPage entities. Existing service pages derive links from the same collection. Search Console reporting uses local English CSV exports. See [search coverage](local-search.md).

The catalogue card response includes nonempty material and finish fields. Version 13 invalidates previous shop ETags. Appearance filters run against design names and recorded fields before lexical and semantic ranking. Related product selection stays in the published category and prefers the same group, then the smallest AED difference, then catalogue order. Missing prices rank last when a comparison is possible.

Search reporting uses the existing entry_counts table. Six allowed search signals use the fixed /shop label and are excluded from landing results. A tab flag expires on the first form confirmation, external entry or tab closure. The analytics endpoint receives no query or result IDs. No numbered database migration.

Phase 29 adds `search_submitted_empty`, `search_recovered` and `search_alternative`. A per-page set suppresses duplicates until a query, filter or sort edit. The request key includes the selected type and appearance filters. Aborted responses cannot replace results. Candidate filtering applies before ranking and alternative selection. Shop cache version 15 refreshes the controls and event handlers together.

Phase 30 prerenders [the teaser manifest](../src/pages/teaser-covers.json.ts) for the four leading bundled images at 450 × 320 and 660 × 500. The Worker shares a single lazy asset lookup per response for moved originals. Exact source and target dimensions select the variant. Existing slot sizes remain in place. Missing variants or manifest fetch failures fall back to the published file. See [measurements](phase-30.md).

## Phase 26 portfolio evidence

ProjectDetails uses projectGuide to resolve the existing service and three catalogue categories by listing group. ProjectIntro accepts optional navigation after the cover. The original URL goes into the studio enquiry parameter, including /portfolio-details/. Approved caseStudy values populate existing Studio story fields in pages.ts. Studio edits override those defaults. ServiceDetails reads matching approved project paths in the existing batch and omits automatically generated referrals for edited records. The release build runs audit:review before compiling. The source digest covers the story, result, listing and primary images. See [owner review](phase-26.md).
