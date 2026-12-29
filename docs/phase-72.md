# Phase 72 verification

## Live release · 29 December 2026

[Candidate CI](https://github.com/behob/tia/actions/runs/52559823203) and [main CI](https://github.com/behob/tia/actions/runs/52561612755) passed. GitHub main and production reported `9ba0731f5107bbc0af45f217edc5ce652a640465`. Production Worker `9362d8fe-73d1-4b96-8d19-2f613129e1bb` received 100% of traffic from 16:17:18 UTC. Both smoke checks passed with 1,404 products. No hosted forms were submitted.

| Environment                       | First outcome run | Availability | Targeted accessibility | D1 rows read during window |
| --------------------------------- | ----------------- | ------------ | ---------------------- | -------------------------: |
| Staging, 16:11:45–16:15:28 UTC    | 35/35             | 60/60        | 16/16                  |                    431,717 |
| Production, 16:17:59–16:21:58 UTC | 34/35             | 60/60        | 16/16                  |                    472,217 |

No invalid responses, fallbacks or 5xx in the availability rounds. The Worker event samples each returned 50 HTTP 200 events. Database totals include unrelated activity. Production median LCP ranged from 716 to 1,532 ms with zero median layout shift on the six unthrottled test routes. Bathroom filters were ready at a median of 991 ms. These are lab results.

Production importBoard320 failed once. The immediate extra revision check passed and is excluded from the denominator. On the same revision, three independent repeat imports at 320 px and one each at 390 and 1440 px passed. The first failure remains unexplained. Keep the original in `.astro/outcomes/` and the separate `.astro/72-import-diagnostics.json`. Add step-level diagnostics without recording draft URLs in the next investigation. All new lookup checks and existing draft checks passed on the first attempt. No complete Dubai reporting period yet.

## Local D1 read costs

Run `npm run audit:shop-cost` from the repository root. The [measurement script](../scripts/shop-admin/read-cost.mjs) migrates a disposable database and seeds 1,395 generated designs at revision zero. It writes the median of three calls to each data path in `.astro/shop-cost.json`. Requests count D1 calls, including one call per batch. Bytes count serialized data before compression, excluding HTML, headers and shared initialization. SQL timings use the emulator clock. A zero can reflect timer resolution.

| Operation                                   | Rows at 2780cf4 | Rows after | Bytes before | Bytes after |
| ------------------------------------------- | --------------: | ---------: | -----------: | ----------: |
| Contact, 1 design                           |           1,396 |          2 |      382,723 |         113 |
| Contact, 3 designs                          |           1,396 |          6 |      382,723 |         319 |
| Contact, 12 designs                         |           1,396 |         24 |      382,723 |       1,291 |
| Bathroom page 2, warm                       |           2,841 |         53 |       20,881 |      20,881 |
| Category revalidation, warm                 |           2,792 |          4 |            0 |           0 |
| Article without a matching collection, warm |           2,791 |          3 |            0 |           0 |

The directory and sitemap each read 4,186 rows cold. Shop entry read 4,048. These were the three largest individual reads. Their existing revalidation paths read 1, 1 and 2 rows respectively. This batch targets expensive repeat reads. Following a catalogue edit the category path read 2,842 rows, one more than before. Its SQL median stayed at 1 ms. A matching article read 17 rows warm. Isolate reuse varies in production.

The benchmark also checks a withdrawn design, zero and unknown prices and sitemap exclusion. The local browser suite exercises malformed requests, delayed responses, timeout, 503, disabled storage, mock delivery and retry. The hosted lookup checks count catalogue requests without recording request contents.

## Operational context

Use the [release checks](runbook.md#phase-72-release-checks) and compare with the [Phase 67 release](tasks.md#phase-67-release-evidence). The previous production Worker was `d11fcb25-3812-4847-aa6f-42ef13930ed0`. No schema change is required for rollback. The cause of earlier database failures remains unconfirmed.

The [Dubai review](phase-47.md) requires fully covered periods. For uninterrupted coverage from 30 December 2026, review the first 30 days on 29 January 2027 and the next 30 on 28 February. Track intervening releases, outages and synthetic visits. Do not count chat clicks as received enquiries.
