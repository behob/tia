# Studio follow-up rehearsal

**26 December 2026.** Automated checks passed for all four tasks, including duplicate recovery rejection, three saved revisions, zero delivery attempts and matching results for 15 measures across two periods. The separate observed session ended before the first task was scored. Staff acceptance remains pending. A partial timer is insufficient evidence of completion or staff speed.

Run the rehearsal after a normal `npm run build` with Chromium installed. The [runner](../scripts/shop-admin/rehearsal.mjs) creates a temporary local Worker, database, browser profile and test identity. No Cloudflare login, inbox access, real chat or customer files are needed. Stop if the test dashboard is unavailable. Never substitute a hosted dashboard.

## Automated regression

Phase 32 adds keyboard navigation to the receipt panel, a full reference lookup, duplicate rejection and mobile checks for linked and absent references. The automated checks are independent of the pending staff session.

Run `npm run test:studio`. This is also a separate CI step after the normal build and restore tests. It exercises four tasks, repeats the recovery request to check duplicate rejection, then compares the dashboard with a restored SQL export. Browser timings measure the script only. They cannot establish staff readiness.

## Observed session

Run `npm run test:studio -- --observe` from an interactive terminal with one participant and one observer. Allow time to finish before the Dubai date changes or the one-hour test sign-in expires.

1. The observer keeps the terminal. The participant uses the local Chromium window. Use synthetic data only. Do not open real email, WhatsApp or production systems.
2. Read only the goal shown in the terminal. Press Enter when the participant is ready. Let them work without directing them to specific controls. If they need assistance, record the highest level given.
3. When they finish or stop, press Enter. Count incorrect actions, excluding the deliberate stale-save conflict. Record `none`, `prompt`, `demonstration` or `stopped`. A self-corrected mistake can still be unaided. Never type names, customer details or conversations into the record.
4. Keep the original browser tabs open during each task. The runner prepares a competing quote edit and moves between tasks. Leave the last filtered list visible. Wait for the restore result before closing the terminal.

### Observer checks

| Task            | Required outcome                                                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Missing receipt | One form lead retains the synthetic receipt date and reference. No delivery request occurs.                                                                          |
| Stale quotation | Resolve the deliberate conflict. Preserve the colleague’s quantity of two and the new description “Oak panel”. Revisions 1, 2 and 3 survive at AED 250, 500 and 500. |
| WhatsApp        | One staff-entered lead has AED 1,250.50, no design and tomorrow’s Dubai follow-up date. Three anonymous clicks stay separate.                                        |
| Overdue work    | The overdue filter shows exactly the open item due yesterday. Exclude the closed, due-today and future items.                                                        |

## Evidence and acceptance

Each run writes a timestamped JSON record under ignored `.astro/studio-verification/`. The record includes mode, Dubai date, elapsed seconds, completion, observed errors and help, mail attempts, restore result and synthetic report counts. Automated runs leave observer fields null. A partial file is not a pass. Use the exact file printed by the runner.

For each measure the first value covers today and the prior 29 Dubai dates. The second covers the preceding 30 dates. Expect three and one acceptance receipts, three and one form enquiries, zero unmatched receipts, one current staff WhatsApp lead and three current site-wide WhatsApp clicks. The runner checks all 15 measures in both periods and compares the underlying operational rows, including quote lines and history.

Record staff acceptance only after all four outcomes pass with no assistance and the restore succeeds. Repeat assisted or interrupted sessions on a fresh fixture after addressing the cause. Do not set a speed threshold without a studio decision. The rehearsal covers a local D1 export imported into SQLite. Follow the [runbook](runbook.md#release-and-recovery-checks) for the separate media drill and production recovery procedures.
