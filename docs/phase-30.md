# Phase 30 editorial image measurements

26 December 2026 · Local Worker and isolated D1/R2 · Base commit `4fe7c7c` with Phases 27–28, then Phases 29–30

## What changed

Moving an article previously discarded its responsive candidates. The [Worker](../src/worker.ts) now looks up the exact bundled source and destination crop in a [build-time manifest](../src/pages/teaser-covers.json.ts). Only a mismatch with a known source needs a lookup. The original slot retains its own sizes, dimensions and decorative or descriptive alt treatment. Unknown sources use the published editorial image. Draft access rules are unchanged.

## Image payload

The [fixture](../scripts/shop-admin/cover-audit.mjs) visits Home and eight sectors at both widths with JavaScript disabled. It forces lazy thumbnails to decode, reads each selected URL and measures its encoded response body. Each row sums 27 slots across nine pages, counting a repeated image once per slot. These totals describe scrolling through the full set of cards. The initial viewport fetches fewer images.

| Editorial state               | Width | Before bytes | After bytes | Reduction | Responsive slots before → after |
| ----------------------------- | ----: | -----------: | ----------: | --------: | ------------------------------: |
| Original                      |   390 |      601,386 |     601,386 |        0% |                         27 → 27 |
| Original                      |  1440 |      847,500 |     847,500 |        0% |                         27 → 27 |
| Second post promoted to first |   390 |    5,758,008 |     560,226 |     90.3% |                          9 → 27 |
| Second post promoted to first |  1440 |    5,767,706 |     699,438 |     87.9% |                          9 → 27 |
| New uploaded cover first      |   390 |    5,879,094 |     532,908 |     90.9% |                          0 → 18 |
| New uploaded cover first      |  1440 |    5,879,094 |     576,004 |     90.2% |                          0 → 18 |

All 162 paired observations retained article destinations, alt text, rendered box dimensions and centered cover positioning. Home uses the current title. The adjacent sector images remain decorative. After reordering, mobile selected 450 × 320 or 640 × 485, desktop selected 450 × 320, 640 × 455 or 960 × 727. Before the fix the first two moved covers used 1920 × 950 originals.

The upload was 330 × 330 and 17,216 bytes. Each of the nine new first slots used that file directly. The savings came from the displaced articles. This sample provides no justification for adding more upload objects or changing publication rules. Reassess with representative larger uploads if available.

## Mobile viewport

Three fresh Chromium contexts per route per build at 390 × 844, DPR 1, on the same unthrottled loopback connection with the uploaded article first. The catalogue used offline R2 fixtures. Medians exclude the HTML document from resource bytes. Median CLS and long-task blocking time were zero for all routes in both builds. Bathroom filter readiness changed from 217 to 214 ms.

| Route                       | LCP before → after, ms | Resource bytes before → after |
| --------------------------- | ---------------------: | ----------------------------: |
| Home                        |              116 → 116 |             295,096 → 295,158 |
| Transforming Spaces article |              164 → 148 |             317,799 → 317,861 |
| Contact                     |              128 → 144 |             207,497 → 207,559 |
| Bathroom results            |              148 → 136 |             249,169 → 248,605 |
| Pebble vanity               |              132 → 124 |             182,017 → 182,254 |
| Luxury Skyline              |              128 → 124 |             179,243 → 179,305 |

These short lab runs show similar initial viewport costs. They cannot establish a field speed improvement. The measured benefit is smaller image downloads when edited article cards enter view.

A second run on the final build reproduced the selected bytes, dimensions, alt text, destinations and crop positioning for all 162 observations. Six-route median LCP ranged from 100 to 144 ms in that run. Median CLS and long-task blocking time remained zero.

## Repeat locally

Run `npm run build` with the CI test site key. Set `COVER_AUDIT` to a short label such as `candidate` for `npm run test:shop` only. The optional measurements use the suite's disposable Worker and write ignored `.astro/covers-candidate.json` and `.astro/mobile-candidate.json`. The normal shop suite also checks a displaced cover without running the performance audit. Never publish the fixture build.
