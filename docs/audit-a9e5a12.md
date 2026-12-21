# Tiadecors implementation priorities after a9e5a12

21 December 2026 · repository audit · proposed sequence. The [previous plan](next-five-phases.md) provides background. Keep Phases 5–8 open only for outstanding evidence and decisions. Start Phase 9 engineering now.

## 1. Close the release evidence gap (Phases 5–6)

- Match the deployed Worker to a commit and the 0018 ledger in each environment. Attach full CI, restore and shop results for the candidate, staging mail denial, rollback rehearsal and staff quotation conflict/print checks to the [release record](phase-5-verification.md). Existing contact verification and ledger checks do not establish which code serves the latest shop changes.
- The [form handler](../src/lib/formHandlers.ts#L136) continues to email when reservation storage throws. The [mock suite](../scripts/test-forms.mjs#L156) explicitly expects success in this case. Two retries during an outage can therefore send twice. Add a two-request outage fixture and rehearse [reconciliation](runbook.md#retry-reconciliation) with synthetic references. Preserve the availability policy pending a studio decision. Never automatically replay uncertain sends.
- Exit when the deployed revision is attributable, checks are recorded and staff can reconcile a missing lead without sending another message.

## 2. Make the mobile result measurable (Phase 8)

The [514 ms improvement](phase-8.md) came from controlled HTML replay. [Storefront](../src/lib/shop/storefront.ts#L429) marks completion after applying filters. The [audit](../scripts/audit-performance.mjs#L125) waits a fixed 2.5 seconds after load and silently drops the metric if any run lacks the mark. A successful HTTP response and fast header paint can mask broken results.

Require the mark and a visible matching Bathroom card on the filtered route with a bounded timeout. Keep other routes exempt. Record each failure and fail the check when the index is blocked. Repeat three fresh runs on the deployed revision with the same profile as the public baseline. Report card readiness separately from LCP. Check quantity handoff, keyboard navigation and reduced motion at 390 and 1440 px. Defer gallery timing until a published multi-photo project exists.

## 3. Reconcile sales reporting (Phase 9, first feature work)

[Sales activity](../src/lib/shop/sales.ts#L56) compares two 30-day periods. [Pipeline](../src/lib/shop/pipeline.ts#L92) uses six Dubai calendar months and current status by receipt month. A December lead won in January appears in December. Staff should avoid interpreting this as January sales. The [browser test](../scripts/shop-admin/test.mjs#L1157) checks an amount but does not establish month boundaries.

Build a fixed-clock local D1 fixture spanning Dubai midnight on 31 December. Include one accepted form retried with the same reference, one general form, one missing lead recovered once, two chat clicks, one manually logged chat and one CRM entry. Assert three form leads after recovery, two clicks, one chat lead and one CRM lead. Check recovered receipt dates explicitly. Move one December form to won in January and verify December attribution. Verify filters preserve summary totals and distinguish unpriced quotes from zero. Compare like date ranges only.

Exit when source totals, AED sums and both date boundaries match fixtures. Agree a qualified lead definition with staff before comparing one full period. Choose one experiment with a named owner and review date. Targets remain TBD.

## Parallel owner review (Phase 7)

Use the [17-project sheet](portfolio-review.md) to resolve ten repeated Coastal Harmony titles, Titan Office Interior classification, dimensions and photo rights. Record decisions by slug and date. Keep pending records visible and preserve URLs. Separately confirm business claims, private file retention and staff access decisions.

## Local evidence

Node 24.24.0 passed lint, test:release, test:design-search, audit:seo:source (48 routes), mocked forms and the isolated concurrency test. The sandbox denied loopback during test:forms, so the concurrency portion passed separately with local binding allowed. No full verify, restore, shop integration, live probes, deployment or real mail in this audit.
