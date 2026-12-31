31 December audit follow-up: [runbook](runbook.md#31-december-audit-follow-up) records query-string redaction and the existing admin MFA configuration; keep business claims pending owner evidence and complete the isolated backup verification.

# Project memory

[Phases 78–82](audit-phase-77.md) address history clearing, comparison prices, stable filtering, board focus and sector motion. [Release procedure](runbook.md#phase-82-release-checks) uses shop cache 29 without migration. Owner approvals excluded.

[Phases 73–77](phase-77.md) deployed as f4f4fe2 on 30 December 2026 with Bootstrap 6.0.0-alpha.2, GSAP 3.15.1 and Swiper 14.5.0. See [architecture](architecture.md) for the vendor build and [release checks](runbook.md#phase-77-release-checks) for cache 28. Owner approvals excluded.

[Phase 72 production](phase-72.md) at `9ba0731` on 29 December. One first-run importBoard320 failure remains unexplained. Five targeted repeats passed.

[Phases 68–72](phase-72.md) use cache 27 without migrations. Quotes look up selected IDs and public category summaries revalidate against the revision and mutation token. Check [D1 capacity before hosted audits](runbook.md#phase-72-release-checks). Owner approvals remain excluded.

[Phases 63–67](audit-phase-62.md) isolate same-page drafts and improve page structure. Phase 66 skipped by request. [Release checks](runbook.md#phase-67-release-checks) use cache 26 without migrations. Keep the 28 December database failures separate from the unconfirmed earlier incident.

[Phases 58–62](audit-phase-57.md) use cache 25 and no migrations. Both D1 ledgers were at 0021. [Release checks](runbook.md#phase-62-release-checks) include per-width selection repair, import and reload. Keep [existing studio claims](editorial-review.md) pending evidence by owner direction. The original 503 cause remains open. Keep [Dubai reporting](phase-47.md) separate from functional checks.

[Phase 37](phase-37.md) adds `npm run audit:outcomes -- <full-sha>` for post-release checks. First reporting review due 26 January 2027 if coverage starts on 27 December.

[Phases 38 through 42](audit-phase-37.md) use shop cache version 19 without migrations. Personal selection lasts for the tab and free-text quote edits for the page. Required fields come first. Search covers tested Arabic room terms and English variants. Comparison prioritizes available data. Portfolio numbers indicate display order. Owner evidence and staff acceptance remain pending. For a 27 December release, review the first full Dubai period (28 December through 26 January) on 27 January and the next on 26 February, subject to coverage.

Phase 32 adds [accepted form lookup](shop-admin.md#delivery-review) at `/admin/#accepted-forms` locally. No migration. Staff acceptance remains pending.

Phase 31 [follow-up rehearsal](phase-31.md) passed locally in automated mode. The observed session was incomplete. Leave staff acceptance pending by owner direction.

Phases 27–30 implemented locally. [Completed periods and search recovery](shop-admin.md#shop-search-quality) use existing D1 rows and shop cache version 15. Compare only fully covered Dubai periods. [Editorial image measurements](phase-30.md) support reusing compiled covers. Phase 31 staff acceptance remains open.

Phase 26. The owner requested that all projects remain pending. Use the [owner worksheet](phase-26.md) and [approval process](editorial-review.md) before publishing case studies. Confirm each release with the revision check in the runbook.

Phases 24–25. Staging and production D1 now record 0020. See [release checks](runbook.md#phase-24-release-checks) before promoting. All eight sectors share a quote and project opening. Project approvals remain pending.

Phase 23 keeps Astro's compiled responsive WebP `srcset`/`sizes` on `/` and `/spaces/*` blog teaser cards by rendering the top `getBlogPosts()` covers in `HomeBlog` and the four sector article components and guarding `src/worker.ts` against stripping matching `/_astro/` assets. Non-matching D1 updates (new uploads or reordered covers) still rewrite to `p.image`. `tia-designs-prototype` re-export hygiene is documented in [runbook](runbook.md#ai-search-index-hygiene).

Phase 22 removes the shared production `ai_search` binding from `wrangler.staging.json` (`AI_SEARCH_MONTHLY_CAP: "0"`, enforced by `scripts/check-release.mjs`), adds `index` to `assetsInlineLimit` in `astro.config.mjs`, adds `X-Content-Type-Options`, `Referrer-Policy` and `Content-Security-Policy-Report-Only` to `public/_headers`, and deletes the unused 10.3 MB duplicate `antra-video-1.mp4` files. HSTS `includeSubDomains`, Access MFA enrolment and `coming-soon`/`error-page` disposition remain owner-gated.

Phases 20–21. Phase 20 (`ea0ed72`) adds lead ownership, expected close forecasting, retention review reminders, activity history, lost-opportunity summaries and controlled single-customer JSON export. Phase 21 fixes accepted/closed expiry labels, returns HTTP 400 for malformed customer exports, moves the closed-reason query into `Leads.astro`'s batch, formats `quotation.ts`, and adds local idempotent migration `0020_outcomes_and_sales_desk.sql` plus restore checks through `0020`. See [runbook](runbook.md#phase-21-rollout).

Phases 18–19. [Search coverage](local-search.md) uses existing sector URLs. [Shop search quality](shop-admin.md#shop-search-quality) is aggregate only. Appearance cues do not certify materials. No new migration.

Phases 16–17. [Editorial register](content-review.md) still awaits owner evidence. [Conversion reporting](shop-admin.md#conversion-and-lead-outcomes) uses anonymous entry totals and explicit lead-level acceptance. Two additive tables initialise on first use.

Phase 15 deployed directly via Wrangler on 21 December 2026. Both databases have migration 0019. See [release steps](runbook.md#phase-15-release). [Phase 14](ux-after-phase-9.md#phase-14-production-verification) shipped at `7487695`. [Reconcile enquiries](shop-admin.md#reconcile-enquiries) opens directly in the protected dashboard. Receipt filtering covers both Dubai periods.

[Phase 13](ux-after-phase-9.md#phase-13-production-verification) shipped at `1efe70c`. Selected projects follow the home hero, all nine service links remain, mobile service scope precedes alternatives, and project pages use existing photography. All 17 portfolio records still await owner review.

[Phase 12](ux-after-phase-9.md#phase-12-production-verification) shipped at `31bdaef`. Product summaries precede the gallery and Contact opens with direct actions and required fields. Shop cache version 12 requires no migration.

[Phases 10 and 11](ux-after-phase-9.md#local-implementation-measurements) shipped at `e7dc1e8`. Exact Services redirects, responsive page headers, 404 recovery and compact filtered shopping use the existing theme. Shop cache version 11. No migration.

[Phase 9 reporting](shop-admin.md#reconcile-enquiries) is deployed at `01cd8ef`, with no migration. [Release evidence](phase-5-verification.md) records the earlier 01cd8ef deployment and staging restored to c0b4b51 after rehearsal. [Mobile verification](phase-8.md) passed. Staff acceptance and a complete reporting window remain open.

Production uses Cloudflare Email Sending only. On 21 December 2026 (Dubai), [end-to-end contact verification](runbook.md#production-contact-verification) passed and the single test enquiry was closed. Keep staging free of mail bindings and form secrets (HTTP 503). [Phase 6 reservations](runbook.md#retry-reconciliation) are on staging at `c0b4b51` with migration 0018. Production D1 also has 0018. The main branch build deploys the Worker. Same-reference retries are blocked during pending and uncertain sends. D1 outages and new references can still duplicate email.

[Studio reliability](tasks.md#studio-reliability) adds inbox-matched receipt recovery, quotation edit warnings and expanded release checks locally. Use `npm run test:restore` for synthetic D1 exports. Current restore verification requires a 0017 or newer ledger. No live rollout in this batch.

The [studio sales batch](tasks.md#studio-sales-batch) merged into main after staging and production applied [0014–0017](runbook.md#studio-sales-rollout). Keep the original 34 pages live. Draft visibility applies to new entries. Shared studio photos are public only while referenced by published content. Preserve the separation between customer files and the studio library. Quotes use saved AED revisions and never send automatically.

The [split Services and Portfolio editors](shop-admin.md#services-and-portfolio-editor) retain 34 fixed public URLs. Staging and production D1 have [migration 0013](runbook.md#studio-gallery-rollout). Staging still runs the pre-editor Worker. Keep CRM attachments private and editor scripts external. Public edits use D1 and offline verification uses bundled defaults. STUDIO-002 still needs owner review.

Last updated: 20 December 2026. Read [rules](rules.md), [PRD](prd.md) and relevant source before changes. This is a handoff, not a substitute for inspection.

SHOP-024 through SHOP-028 use cache version 9. Staging and production have [migration 0010](runbook.md#pipeline-release-preparation). Compare designs from the mood board. Search history stays local and unfinished WhatsApp drafts use tab storage. Keep outbound clicks separate from [manually logged conversations and form conversions](shop-admin.md#managing-the-sales-pipeline).

The [ten conversion changes](tasks.md#first-ten-conversion-commits-20-december-2026) connect home, header, FAQ, sector and article links to the enquiry form. Contact shows WhatsApp immediately. Both forms expand optional project details and include project type in email. Home and service metadata name Dubai. Only the primary gallery stays indexed. Keep pricing indexed, pending team and testimonial content visible and proof figures unchanged pending CONTENT-001. MAIL-002 is blocked. No live message was sent.

Production through 7fdab09 uses cache version 8. [Migration 0009](runbook.md#shop-sales-release) was applied in staging and production on 20 December 2026. Keep automatic project capture out of D1. [Sales activity](shop-admin.md#quotes-and-sales-activity) counts WhatsApp clicks separately from form outcomes.

The [operations audit](operations-audit-2026-12-19.md) records live GitHub, Cloudflare, D1, R2 and Resend checks, deployment risks and outstanding owner decisions. The local form handler now verifies the Turnstile hostname.

Release safety (20 December 2026): staging Worker `tia-staging` has its own D1/R2/KV (`wrangler.staging.json`, never `--env staging`); non-production Builds upload versions instead of deploying; `Protect main` requires `verify` (admin bypass); min TLS 1.2; production `workers.dev` off. Access remains email-OTP only with MFA off pending an enrolment plan. See the [runbook](runbook.md).

The [shop dashboard](shop-admin.md) uses per-product D1 records and a private R2 binding. Keep public/designs out of the build. Original WebPs use the same URLs through the Worker. Read the shop guide before local setup or rollback. Preserve Access, Turnstile and the enquiry flow. Public shop responses revalidate with revision ETags (`src/lib/shop/http-cache.ts`); bump its cache version when shop templates or payload shapes change. The shop is linked as Designs from nav, footer, homepage and sector pages. `/shop/` server-renders page 1 from D1 (static-originals fallback; snapshot builds prerender it). Migrations 0006–0009 are applied in staging and production. Automatic capture keeps contact details in email only. Staff-entered [CRM details and photos](shop-admin.md#customer-crm) are live in production with migration 0011. Staging remains on 0010. See the runbook for the candidate staging Worker and manual production release. Owner decision (20 December 2026): keep Cloudflare Web Analytics pageviews + the first-party conversion counter; the `category` conversion event (migration 0005, applied to production and staging) now attributes category demand by landing path. GA4 was considered and declined. Blog recommendations can match taxonomy, use curated designs or be disabled. Dashboard uploads carry a generated ≤480px card thumbnail (`uploads/<uuid>-sm.webp`, private like the full image, fallback serving for older uploads, deleted with the upload). Category/subcategory landing pages (`/shop/category/…`) use the stable slug map in `src/lib/shop/taxonomy.ts` with D1 path history for admin renames; pages under six designs are noindex and out of the sitemap. Cloudflare Web Analytics collects pageviews via automatic install but has no custom events; enquiry/phone/email/WhatsApp conversions are counted first-party as daily Asia/Dubai aggregates in D1 `conversion_counts` (`POST /api/conversion`, totals in the admin dashboard, no cookies or personal data, counts directional).

Blog taxonomy archives share the compact Home Bootstrap subset. About and Spaces use a second generated subset. See [sector delivery](architecture.md#about-and-sector-delivery) for bundle selection and deferred animations.

The December delivery comparison found Cloudflare cache hits on both Home and Design but substantial connection latency. Keep HTML revalidation and bot protection enabled. Check the mobile archive header and first card against their preloads, plus crops and inline spacing coverage when changing cards or utilities. See [first paint](architecture.md#first-paint-on-home-and-blog-archives).

## Astro upgrade

Astro 7.5.2 uses the Wrangler-compatible Cloudflare adapter 14.4.11. Use Node 24 and `npm ci`. The site uses stateless forms and disables Astro sessions. See [architecture](architecture.md) before changing adapter majors.

Read the copyright year during rendering because the Worker clock returned 1970 at module initialization. The SEO audit checks the generated footer. The [Speed Index comparison](performance-baseline.md#astro-752-speed-index-investigation-17-december-2026) found slower live timings that did not reproduce in alternating local builds.

## December audit follow-up

The tested release `e4a4cfe` passed 130 public deployment checks. Home and Privacy now share the compact Bootstrap build locally. Update `scripts/home-styles.mjs` when adding grid or utility classes to either route.

Keep shop and pricing indexed with enquiry links. Preserve the design and leave claims, staff and testimonials visible pending owner review. The [December audit](audit-2026-12-16.md) separates local repairs from production and owner checks. No email or subscription tests against real recipients.

Release `9061870` was pushed by the owner. Live checks confirmed 94 canonical sitemap pages, 30 redirects and delivery of one authorized enquiry. Release `fd17848` serves vector logos. Smaller mobile homepage images are pending deployment. The intermittent storage API warning came from Cloudflare challenge code. Keep bot protection and Turnstile enabled.

## Current state and confirmed decisions

- 22 September implementation batch: all 15 posts use distinct high-resolution full-size interior assets while sidebar thumbnails remain separate. Homepage at 767px and below renders reveal targets directly, without SplitType/GSAP scroll-reveal setup; desktop motion remains. Production measurements are in [performance baseline](performance-baseline.md).

- TIA Interior / Tiadecors is a Dubai studio website on Astro 7 and Cloudflare Workers, evolved from the purchased Antra template. Preserve its design; use pure Astro and native component behavior. See [architecture](architecture.md) and [design](design.md).
- [Blog administration](blog-admin.md) uses D1 and private R2. Manage articles at /admin/blog/. The 15 JSON originals are migration and audit fixtures. Public views paginate by nine and reflect publication dates in UTC without rebuilding.
- Six validated collections contain 80 records. Eight sector routes compose extracted sections. Some template data/pages and legacy scripts remain; do not treat the migration as complete.
- Font Awesome delivery now uses four local subset fonts containing the 26 glyphs referenced by source. The asset audit rejects newly referenced glyphs until the subset stylesheet/fonts are updated. Full vendor font files remain as unused source assets; built pages request only the subsets. The 23 September production audit confirmed 796–830 KiB lower transfer across the three measured pages with zero CLS and blocking time.
- **Owner decision:** keep staff, testimonials, awards/statistics and project content visible pending review. All portfolio/service/team records remain pending; do not approve or hide them automatically.
- Preserve compile-time image processing with the adapter's default workerd prerenderer. The earlier Node-prerender experiment did not produce genuine resized variants. Regression checks decode generated dimensions.

## Important gaps

Production legacy compatibility redirects are live: all 26 configured variants returned direct 301 responses to exact destinations, and each destination returned 200 on 23 September. The focused [accessibility review](accessibility-review.md) found and resolved contrast, inactive-carousel exposure and generic image-alt issues; A11Y-002 through A11Y-004 are production-verified. Remaining business/editorial approval, live form tests, unavailable field data and product success targets are tracked in [tasks](tasks.md) and [PRD questions](prd.md#success-measures-and-product-decisions).

The December refactor preserves existing section IDs through thin wrappers. Keep the CSS route map, service detail slugs and native redirect rules covered by verification. See [architecture](architecture.md).

## Session handoff

The [performance baseline](performance-baseline.md#mobile-report-after-the-homepage-css-split-23-september-2026) includes the owner's newest post-commit mobile report: 86 performance, 3.7 s LCP, 210 ms TBT and zero CLS. The smaller homepage CSS is live, transferred at 20.3 KiB versus 32.2 KiB for the prior layout CSS; hero render delay is 640 ms versus 2,060 ms in the preceding single run. The December delivery update inlines the route styles on Home and Privacy. See [architecture](architecture.md) for the cache policy and CSS budgets.

Latest verification: PERF-002 is deployed and the repeatable production mobile audit records 810 KiB for `/`, 271 KiB for the measured article and 289 KiB for `/contact`, down from 1,640, 1,085 and 1,119 KiB respectively. SEO-001 is complete: all 26 native Cloudflare redirects for slash variants of eight sector routes, two blog-template routes and three article aliases returned direct 301s to 200 destinations. A11Y-001 through A11Y-004 are deployed and production-verified: corrected contrast matches at 390px and 1440px, off-screen Swiper slides are inert and unfocusable in four named homepage regions, navigation updates exposed state, and no original generic homepage alternatives remain. Local build, lint, route, 95-route structural and browser interaction checks pass.

Prior recorded checks: full `npm run verify` and `build:release` passed; read-only production checks verified blog pagination/dates/links and core routes. See [launch readiness](launch-readiness.md) for scope, deployed version and limitations. No new version was published during that verification. Local preview was last served on port 4330; check that it is still running before relying on it.

Pre-existing work at session start included modified `README.md`/`package.json` and untracked launch-readiness/release-check files. Preserve these changes; inspect current git status rather than assuming they are committed. Cloudflare agent skills/connections were installed as local developer tooling; their credentials/configuration are outside this repository and must not be copied into project docs.

FORM-001 is deployed and verified. Cloudflare Git build `7faf25f1-581b-459a-a9ed-37f37b2d4711` identified the missing build-time public key; the production trigger now stores it as a masked variable and runs one release build before Wrangler deployment. The form always renders the widget, disables submit until callback, exposes load/error/expiry states, retains the callback token independently of Cloudflare's hidden field and explicitly sends it. Release build, lint, mocked form and browser interaction checks passed. Production visibly reached Turnstile Success and enabled Subscribe on Worker version `96c4214d-773f-4de8-bb2b-f3b0f430e96d`. No subscriber was created; NEWS-002 remains the owner-authorized end-to-end subscription test.
