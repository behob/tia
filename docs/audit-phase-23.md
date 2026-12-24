# Website audit after Phase 23

24 December 2026 · Baseline [c913b20](https://github.com/behob/tia/commit/c913b203a511d555c54bfcb9d9641052638a1cbe)

## Release findings

The Cloudflare build passed while [GitHub verification](https://github.com/behob/tia/actions/runs/51432234688) failed. The desktop hero and a separate article crop both use slider-img-1. Villas has the same collision with slider-img-3. The old test grouped requests by filename. The corrected check excludes only distinct thumbnail requests while continuing to count preloads and hero candidates. The Contact menu check now waits for the new document's navigation state.

The Worker now compares the full source path with the compiled card's source, removes the comparison attribute and refreshes title-based alternative text on editorial changes. Decorative images keep empty alt text. Changed uploads use the published image without the previous responsive candidates. The studio journal heading now describes articles rather than team members.

## Live baseline

Chromium with reduced motion, at 390 × 844 and 1440 × 900, checked Home, all eight Spaces pages, Shop, Contact, Blog Grid, Services, Portfolio and About. All 30 page loads returned 200, had one H1 and fit the viewport. The shop image with no decoded content was a hidden, zero-width placeholder with no source. These were browser checks, not physical-device or field measurements.

The existing mobile performance audit sampled each route three times without throttling. All six median layout shifts were zero. Bathroom filters were ready in 997 ms. Cloudflare challenge scripts still emitted deprecation warnings.

| Route | Median largest contentful paint | Median transfer |
| --- | ---: | ---: |
| Home | 664 ms | 291 KiB |
| Blog article | 1,584 ms | 315 KiB |
| Contact | 1,248 ms | 209 KiB |
| Bathroom catalogue | 852 ms | 551 KiB |
| Pebble vanity | 1,084 ms | 331 KiB |
| Luxury Skyline | 896 ms | 181 KiB |

## Recommended sequence

### Phase 24 — Release reliability and schema parity

Both remote D1 ledgers list migration 0020 as pending. Production has all seven named schema objects, staging has zero. Existence alone does not verify definitions. Follow the [runbook](runbook.md) to compare definitions, back up, rehearse on staging, check foreign keys and restore, then reconcile production. Verify a sales plan and quote history on staging. Require a green release commit before promoting to main and confirm the deployed revision matches it.

The npm audit reported five high-severity package entries in one dependency chain through domutils 3.2.2. The suggested forced repair downgrades Astro to 4.5.18. Test a compatible patched dependency chain in isolation, including SVG output, build and restore tests. Track the exception until a fresh audit clears it. No dependency, database or deployment settings changed in this audit.

### Phase 25 — Bring sector enquiries into the first screen

Start with [Retail](https://tiadecors.com/spaces/retail-spaces/) and [Hotels](https://tiadecors.com/spaces/hotels-resorts/). The first rendered in-page Contact link on Retail was 9,844 px down at 390 px and 9,463 px down at 1440 px. Apartments placed Start Project at 390 and 560 px respectively. Hotels used “Take Counsel” at 984 px on mobile. Measurements exclude shared navigation. Use a clear, sector-specific first-screen quote action, a relevant project and a short scope summary. Remove repeated FAQ headings and review template copy. Keep every sector URL and enquiry source. Check all eight pages at 320, 390, 768 and 1440 px with keyboard and touch.

### Phase 26 — Make project evidence useful

The [content register](content-review.md) lists 71 pending checks and zero recorded approvals. Prioritize permission, title, scope and outcome for one case study per major sector. Resolve repeated names and classification questions with the owner before editing claims. Link approved work to relevant services and design categories. Preserve existing slugs and record every approved source.

### Phase 27 — Improve discovery using measured demand

Review aggregate searches, zero results and quote outcomes over a complete Dubai reporting period. Pick the highest-volume failed terms for curated synonyms or better product metadata. Confirm materials with the studio before publishing them. Add responsive variants for newly uploaded covers and test a cover replacement and a reordered article on each teaser layout. Compare mobile bytes and search success before and after. Keep staff conversations distinct from link clicks.
