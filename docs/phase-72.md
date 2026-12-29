# Phase 72 verification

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
