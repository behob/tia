# Phase 8 mobile shopping audit

21 December 2026 · production baseline after `888028e` · candidate changes tested locally.

## Public baseline

Three fresh Chromium contexts per page, 390 × 844 CSS pixels, touch enabled, DPR 1, no CPU or network throttling. All 18 requests returned 200. Median CLS and measured long-task blocking were zero on every route. Resource sizes exclude the document and may omit cross-origin bytes.

| Page | Median TTFB | Median LCP | Resources |
| --- | ---: | ---: | ---: |
| Home | 558 ms | 888 ms | 215 KiB |
| Article | 560 ms | 1,072 ms | 316 KiB |
| Contact | 608 ms | 1,096 ms | 208 KiB |
| Bathroom filter | 526 ms | 952 ms | 564 KiB |
| Pebble bathroom vanity 01001 | 488 ms | 1,084 ms | 336 KiB |
| Luxury Skyline | 616 ms | 1,208 ms | 203 KiB |

One Home run reached 3,500 ms. All medians were below the 2.5 s project goal. No field percentile or real-user interaction result is implied. None of the 17 public project pages referenced studio gallery photos, so Luxury Skyline is a single-image sample.

## Filtered results

The shop's largest paint was the header background. It did not indicate when filtered cards became available. The compact index was the largest shop resource in the representative run (55,801 bytes). Waiting for the JS module to request it delayed matching results.

For a controlled comparison replay the same public HTML for `/shop/?category=Bathroom` in fresh mobile contexts with Playwright route fulfillment. Alternate the original and the same HTML with the compiled catalogue preload inserted before the closing head. Leave subresources live. Use Chromium network emulation at 120 ms latency, 500,000 bytes/s down and 200,000 up. Observe the first Bathroom card after removal of the loading status. This isolates the preload and excludes server response time.

| Five runs per variant | Original | Preload |
| --- | ---: | ---: |
| Median index request start | 890 ms | 8 ms |
| Median filtered cards ready | 1,486 ms | 972 ms |
| Median LCP | 896 ms | 952 ms |
| Median CLS | 0.00086 | 0 |
| Index requests per run | 1 | 1 |

The preload saved 514 ms (35%) on filtered results with a 56 ms increase in median header LCP. A separate low-priority trial reached 985 ms for results. Keep the default priority. A separate server change removes one D1 batch per uncached shop render. No production latency savings are attributed to that change.

## Quote handoff and follow-up

Availability and the Enquiries tab previously omitted the chosen quantity. Contact links now carry the same validated quantity and reference as quick quote, including after legacy product refresh. Keep private notes out of URLs. The full contact form, reviewable WhatsApp draft and no-JS enquiry form remain available.

After deployment run `npm run audit:performance` against the public site. Compare the new filter readiness mark with future runs using the same network profile. The controlled experiment above uses a different profile. Check a gallery-heavy public project once available.

## Production recheck after a9e5a12

21 December 2026. The audit now requires the readiness mark, removal of the loading state and a visible matching Bathroom card. It records failed samples and exits unsuccessfully if any filtered run fails. The shop integration suite blocks the index, expects the check to reject the fallback and reloads with the index restored.

Three fresh contexts per route with the public profile above. All 18 loads passed. Median LCP in milliseconds was 632 Home, 988 article, 1,124 Contact, 984 Bathroom, 976 vanity and 1,004 Luxury Skyline. All median CLS and blocking times were zero. The slowest route median had 1,376 ms of headroom against the 2.5 s lab goal. Bathroom readiness took 1,064, 1,233 and 1,784 ms. An earlier batch measured a 1,468 ms median. The prior public baseline had no readiness mark. Do not infer a speedup from these runs or compare them directly to throttled replay.

With reduced motion at 390 and 1440 px, keyboard activation opened the quote drawer, quantity 3 and the design reference survived across four contact links, Escape restored focus and the page stayed within the viewport. No form was sent. Gallery-heavy timing and field percentiles remain unverified.
