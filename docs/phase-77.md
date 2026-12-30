# Phase 77 production verification · 30 December 2026

[Tiadecors](https://tiadecors.com/) served [f4f4fe2](https://github.com/behob/tia/commit/f4f4fe2cf1c55d764a38ae255d2ee7b1580a6452). Cloudflare assigned 100% to Worker 6e4e2d54-0b17-44b0-914d-4f818bfcf44b at 00:09:01 UTC. Staging used 38eddfcd-f925-4f0f-bdd3-d1c32458ff17. Shop cache 28, no migration. Previous production Worker 9362d8fe-73d1-4b96-8d19-2f613129e1bb.

[First candidate CI](https://github.com/behob/tia/actions/runs/52619189119) timed out waiting for a saved item after immediate navigation. The fix preserves pending edits in tab storage and tests navigation with a held lock. [Corrected candidate](https://github.com/behob/tia/actions/runs/52620899756) and [main](https://github.com/behob/tia/actions/runs/52642660088) passed. The cause of the earlier Phase 72 import failure is still unknown.

## First attempts on the final revision

Both smoke checks reported 1,404 products. Both environments passed 149 canonical checks, all three enquiry widths, the two newly covered heading outlines without JavaScript at 320 and 1440 px and the full browser checks below.

| Environment and UTC window | Outcomes | Availability | Accessibility | No JS | Import milliseconds at 320, 390, 1440 |
| --- | ---: | ---: | ---: | ---: | --- |
| Staging 00:01:14–00:05:59 | 35/35 | 60/60 | 20/20 | 4/4 | 5014, 4671, 4171 |
| Production 00:09:40–00:14:18 | 35/35 | 60/60 | 20/20 | 4/4 | 4333, 3654, 4918 |

No 5xx, invalid responses or fallback pages in either availability run. Each Worker sample contained 99 HTTP 200 events and one unclassified event with no shop-read warning. D1 reported 440,088 staging and 437,184 production rows read in the respective windows. Counts are provisional and include unrelated traffic. Six production lab routes showed median LCP of 192–832 ms and zero median layout shift. No complete Dubai outcome period is available.

Production checks confirmed two-tab saves after reload, recovery from an injected blocked request, original 3 and 2 quantities, AED 70,700 after three quantity edits with zero extra item requests, and a single recent tile without a full index. Local D1 fixtures measured 3 rows and 139 bytes for one tile, 33 rows and 1,455 bytes for eleven and 1,396 rows and 382,723 bytes for the full index. Each used one database request.

The homepage inline CSS and eight selected live assets matched the local build after normalizing line endings. Bootstrap 6.0.0-alpha.2 remains a prerelease. GSAP and ScrollTrigger reported 3.15.1 and the Swiper 14.5.0 bundle displayed all three desktop Villas cards. No hosted form was submitted. Owner approvals were excluded.
