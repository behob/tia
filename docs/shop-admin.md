# TIA shop administration

## Recent design dialog

GET `/api/shop/catalogue?history=id1,id2` accepts 1–12 distinct references as the only parameter. It returns ordered published cards with a single cover and price fields, omitting withdrawn designs. Responses use no-store. The separate rail and quote contracts remain unchanged.

## Recently viewed tiles

GET `/api/shop/catalogue?recent=id1,id2` accepts 1–11 distinct references without extra query parameters. It returns published IDs, names and cover paths in requested order, omitting unavailable products. The response uses no-store. The quote endpoint retains positional nulls and its own validation.

## Quote availability

GET `/api/shop/catalogue?designs=id1,id2` accepts one parameter with 1–12 distinct IDs. It returns ordered published summaries or null slots and uses no-store. Invalid selections return 400. Lookup failures return 503. Never pass quantities or customer details. [Read measurements](phase-72.md) cover warm and changed catalogue state. Editing landing metadata and published items must rotate the shop state token and bump the revision in the same transaction.

## Enquiry quantities

Apply [migration 0021 before releasing the Worker](runbook.md#phase-49-rollout). CRM cards show the quantities and estimate at submission. Later catalogue price changes do not update this snapshot. Older enquiries have no snapshot. Use the original correspondence to confirm older quantities. The new column stores design IDs, counts and unit prices only.

Use the [local staff rehearsal](phase-31.md) to practise follow-up with synthetic records. Keep training data out of the hosted editor.

The hosted editor lives at `/admin/` on the TIA Worker. Only identities allowed by the dedicated Cloudflare Access application should receive its signed assertion. The admin page, uploads, private previews and editing API require that assertion. Use one application for this path and its children, with a dedicated audience. Keep existing bot protection, Turnstile and all public form settings in place.

## Production storage

The Worker binds D1 `tia-shop` as `SHOP_DB` and private Standard R2 bucket `tia-shop-media` as `SHOP_MEDIA`. Keep both r2.dev and direct public bucket domains disabled. The existing site hostname retains Cloudflare protections. The design endpoint only serves known full and thumbnail names. Each uploaded WebP uses an independent uploads/ key. Admin previews verify Access. Public upload reads check the published image references and return private, no-store responses.

[Migration 0002](../migrations/0002_shop_rows.sql) retains the original tables. The first read imports the legacy record and design library in one guarded D1 batch. This import expects no legacy binary uploads, as verified for this release. If restoring an older database with nonempty shop_images, migrate those bytes and references before initializing. After initialization D1 is authoritative. Do not delete shop_state to refresh an import. Edits use a revision check and transaction token. Foreign keys protect every image reference, including drafts. Deleting an unused upload queues the R2 key in D1 before removing its bytes. Subsequent authenticated dashboard reads retry pending cleanup.

## Production activation

1. In the existing TIA account, create a Cloudflare Access self-hosted application covering `tiadecors.com/admin` and the entire `/admin/*` subtree, including `/admin/api`. Allow only the studio's approved editor emails through the configured identity provider. Require MFA through the identity provider where available. Do not configure a bypass policy. Verify a signed-out visit prompts for login and an unapproved identity is denied.
2. Set Worker runtime bindings `SHOP_ACCESS_TEAM` (only the team name before `.cloudflareaccess.com`) and `SHOP_ACCESS_AUD` (the application's audience tag). Store them as Worker secrets to keep them out of Git. Never configure `SHOP_TEST_PUBLIC_KEY` remotely. The Worker denies admin access without a verified application token. Every authorized editor has full catalogue rights.
3. For future migrations, authenticate Wrangler to the TIA account, verify the pinned database ID and inspect pending changes with `npx wrangler d1 migrations list SHOP_DB --remote`. Back up the database before applying reviewed new migrations with `npx wrangler d1 migrations apply SHOP_DB --remote`. Do not recreate the database or replay the initial SQL.
4. Run `npm run verify`, `npm run test:shop` and `npm run audit:release -- --built`. Publish via the existing manual Git workflow. Check the production Worker bindings and Access policies after deployment. Sign in at `/admin/`, create a draft, check that a signed-out shop visit cannot see it, then publish an approved product and confirm its detail link, images, search and enquiry prefill in a separate browser. Do not send an enquiry as part of this test.
5. To suspend editing, revoke the Access allow policy. Keep the database intact. Rolling back Worker code does not undo database edits. Back up the catalogue before database changes.

## Using the dashboard

- Open Products to search names and references and filter by status or category. Overview shows five items and counts for the full catalogue.
- Create a category from Categories or inside the product editor. Renaming applies to every assigned product. Only empty categories can be removed. The public list uses categories with published products.
- Choose up to six photos. JPEG, PNG and WebP inputs up to 12 MB each are rendered on a white background and exported to WebP up to 1,600 pixels and 1 MB per file, plus a card thumbnail up to 480 pixels and 256 KB stored beside it as `uploads/<uuid>-sm.webp`. The thumbnail is best-effort: if it cannot be generated or saved the full upload still succeeds and cards fall back to the full image, as they do for uploads that predate thumbnails. Thumbnails are exactly as private as their full image — public reads require a published product reference and answer `private, no-store`, admin previews require Access — and deleting an unused upload deletes both objects. Choose the cover and describe it. Uploads are saved immediately and reusable from Media library even after cancelling an edit. Removing a photo from a product keeps the original in the library. Unpublished images are served only through the private API unless another published product uses them. Older copies cached before migration can remain available until their prior expiry.
- In **Media library**, choose **Delete image** beneath an unused upload. Check the preview and confirm **Delete image**, or choose **Cancel** or press Escape to keep it. The dashboard cannot undo a deletion. Built-in photos and images used anywhere in a saved draft or published product have no delete action. To free an image, remove it from every product that uses it and save those changes. If another editor changes the catalogue, reload the library before trying again.
- Enter a unique product name, category, description, material, finish, dimensions and optional AED price. Leave the price blank to accept price enquiries. Drafts need only a name and category. Publishing requires a cover and description. Save as Published to update the shop on the next page load. Refresh before editing if another editor has saved changes. There is no checkout or payment processing.
- The original nine items retain their public URLs and cannot be unpublished. Their Astro records seed D1 on the first catalogue save. Future edits go through the dashboard. The `/shop/` page server-renders its first page (12 designs, count, pager and category counts) from D1 with revision-ETag revalidation, then the client enhances it with the full compact index. If storage is unavailable or the catalogue is empty, `/shop/` falls back to the nine original products rendered from the build-time collection. Other original static pages use JavaScript to load updates, keeping the build-time catalogue for visitors without scripts or if storage is unavailable. New products get server-rendered detail pages under `/shop/p/`. Their URLs are linked from the enhanced catalogue and are outside the build-time sitemap. Returning a new product to Draft hides its detail page. Only drafts can be deleted. Choose **Delete draft** in the editor, check the saved name and cover if present, then confirm **Delete draft**. Deletion is permanent and keeps the images in the library. **Cancel** or Escape returns to the editor with unsaved changes intact.

## Design library

The first import includes 1,401 source images plus ten stills from the TV wall reel. Sixteen duplicate images were consolidated. The 1,395 designs retain 15 source categories and 43 groups. Use the five-digit design number to locate a listing. Names describe visual motifs, not manufacturer models. The original files and private Drive identifiers are not shipped.

Each reference has a full and a small WebP under /designs/. These original design images are public, even if a listing later becomes a draft. Use private dashboard uploads for unpublished work. The dashboard lets editors update the design type, pricing mode, estimate and scope. For a firm quote, verify dimensions, finishes, access, labour and exclusions with the customer. The planning allowances are editorial estimates in AED, not supplier quotes. The initial pricing uses a base per design type and a rounded 18% complexity allowance on selected ornamental and curved motifs.

Category and subcategory landing pages live at `/shop/category/[category]/` and `/shop/category/[category]/[subcategory]/`, server-rendered from published D1 rows with 24 cards per page (`?page=N`; page 1 canonicalises to the clean URL). Their slugs are a contract in `src/lib/shop/taxonomy.ts`: the seeded 15 categories and 43 groups have explicit slugs, and categories or groups created later fall back to a derived slug. Use the category and group editor to rename collections. Migration 0007 retains the canonical paths and redirects derived names. Preview the address, title and description before saving. Pages with fewer than six published designs, and a lone subcategory covering its whole category (Corner, Dining Room, Before vs After, Lighting/Chandelier — exact duplicates of the category page), serve `noindex, follow` and stay out of the sitemap; unknown, empty or draft-only taxonomy answers 404 without an ETag. Editorial intros live in `src/lib/shop/category-copy.ts`.

The directory at /shop/directory/ and /shop-sitemap.xml reflect publication status. The admin API pages by 50 products or 60 images. The storefront builds nested category filters from published design groups in the compact index. Dynamic product pages and the item API share a D1 query for the selected product and up to four same-category neighbours, prioritising the same design group. Original static pages refresh their related cards from that API. Details, image authorization, the directory and sitemap use separate queries.

Public catalogue, shop page, detail, category, directory and sitemap responses send a weak revision ETag with `Cache-Control: public, max-age=0, must-revalidate`. Browsers revalidate every time, so publishing and unpublishing take effect immediately; an unchanged catalogue answers 304 after one revision lookup. Drafts and missing items always answer 404 without an ETag, and admin/upload responses stay `private, no-store`. The revision bumps on every catalogue save; bump `CACHE_VERSION` in `src/lib/shop/http-cache.ts` when shop templates or payload shapes change. Manual D1 edits must also increment `shop_state.revision`.

## Conversion counts

The dashboard's Conversions section shows first-party daily totals (today, last 7 and last 30 Asia/Dubai days) for enquiry submissions and phone, email and WhatsApp link clicks, plus the top converting pages. Category views are counted in the same table: landing-page visits and in-shop category/group filtering record a `category` event against the category landing path (for example `/shop/category/walls`), so category demand can be compared with enquiries by path. Events beacon from the browser to `POST /api/conversion` and aggregate in the `conversion_counts` table in the same D1 database (migrations `0004_conversions.sql` and `0005_conversion_category.sql`; the Worker also creates the table on first use, so counting works before the migration is applied — apply it anyway to keep the ledger current). Only the day, event and page path are stored: no cookies, IP addresses or personal data, and there is no public endpoint for the totals. Pageviews live in Cloudflare Web Analytics, which cannot record custom events. Treat the counts as directional: the beacon endpoint checks same-origin, event and path validity but cannot use Turnstile, so a bot replaying it can inflate numbers.

## Verification and recovery

For local development run `npx wrangler d1 migrations apply SHOP_DB --local` and `node scripts/shop-admin/seed-local-media.mjs <designs-folder>` before starting Astro. The latter verifies each file and writes only to local Wrangler storage. Keep the source folder outside public/ so the Astro asset manifest cannot shadow the R2 route. To recover a fresh local copy, extract public/designs from commit `1ad7570` into a separate working folder. Do not commit the restored files.

Run `npm run verify`, `npm run test:shop` and `npm run audit:release -- --built`. The shop test uses isolated Wrangler D1 and R2 storage and ephemeral local Access keys. Set SHOP_DESIGN_DIR to a recovered designs directory to exercise real images. Without this directory or public/designs, tests seed offline placeholder WebPs. Verify real media separately with `node scripts/shop-admin/verify-media.mjs --live` or replace --live with a designs folder. The manifest covers both variants of every original design.

Before a migration, export D1 using Wrangler, copy R2 objects to an independent backup and verify checksums. Keep exports outside Git. For this cutover the original images also remain recoverable from Git revision 1ad7570. Restore image keys under designs/ with unchanged filenames. A Worker rollback alone does not revert D1. Pause edits before a rollback, export current rows, and reconcile newer edits before using a legacy build. Never expose the bucket or deploy test keys as a recovery shortcut.

## Enquiries and reporting

Apply migrations through 0010 before deploying the new storefront and dashboard. The private dashboard shows design demand separately from historical conversions. Select 7 or 30 Dubai days for daily, category or product totals. Days without events are omitted. Landing visits and filter actions have separate columns. A sent enquiry counts once against the first published design in the selection or Unattributed. A click is an indication of interest. Ratios can exceed 100% because there is no visitor tracking. Do not combine these figures with historical category totals.

Search the studio inbox using the enquiry reference. Mark the request contacted, confirmed, won or closed and set an optional follow-up date. Due items appear first on dashboard load. Confirm by email or phone before marking a consultation confirmed. No automatic scheduling, reminder mail or automatic contact import. Reload after a revision conflict. If a provider-accepted email has no dashboard record after a storage outage, use the inbox as the source of truth.

The studio activity list shows the 50 latest database changes with UTC times and references. It does not identify individual editors. See the runbook for recovery.

### Working the enquiry list

In **Studio enquiries**, paste a full or partial reference from the inbox. Combine it with a status and a follow-up filter, then choose **Apply filters**. Overdue means before today in Dubai. Today and upcoming cover today and later dates separately. All three exclude won and closed records and records without a follow-up date. The list places due work first, with the newest requests first within each group. Previous and next links retain filters across pages of 25. Clear filters to return to the full list.

Status counts cover all saved enquiries. The comparison groups enquiries by receipt date over the last 30 Dubai calendar days including today and the preceding 30 days. Each percentage is the number currently marked won divided by all requests received during that period. An empty period shows a dash. Updating a status can change a past period. These figures describe the stored queue, so compare with the inbox after a storage failure.

The demand report highlights up to three categories with accepted enquiries in the last 30 days. General enquiries without an attributed category are excluded from this ranking. Counts use the primary design only. Filters on the enquiry list leave the summaries unchanged.

### Quotes and sales activity

Use **Sales activity** to compare the last 30 Dubai days with the previous 30. Each save counts an addition to a board. A quote action indicates intent. WhatsApp clicks can come from cards, design details, the mobile bar, a board, the quote drawer, the general collection link or Contact. Tracking of saves and chat sources starts with this release. Earlier dates lack those samples. Repeated clicks count and there is no visitor identity or WhatsApp delivery confirmation.

Accepted forms enter the studio queue automatically. Staff can add real WhatsApp enquiries separately. Confirmed and won counts use the current status by receipt date. Use the due and overdue shortcuts to follow up. The three rankings show up to five published designs each by enquiries, saves and views without a form enquiry. Check WhatsApp interest before drawing conclusions about designs with no forms. A selection credits its first design for chat and quote activity.

Look in the email for dimensions, installation area, budget, timeline and preferred reply channel. The quote drawer can also include the first four details in an editable WhatsApp draft. Choosing a fresh shop action starts a new draft. Use Resume WhatsApp draft to return to the existing one. It omits the form contact fields and free-text edits from that draft. Verify scope, availability and final pricing with the visitor.

### Managing the sales pipeline

1. Check whether a conversation already belongs to an existing enquiry. When it does, update that record to avoid duplicating the opportunity.
2. For a new conversation use **Record a WhatsApp enquiry**. Enter an optional published design reference, estimated AED amount and follow-up date. Save and keep the generated reference with the conversation. Use the CRM board for customer details.
3. Set the enquiry status to new, contacted, confirmed, won or closed. Track quotation progress separately as not sent, sent or negotiating. The outstanding filter includes sent and negotiating quotes that have not been won or closed. Follow-up reminders appear in the dashboard. They do not send messages.
4. For closed enquiries choose a reason when known. Reopening clears the reason. A revision conflict requires a reload before another edit.
5. Open **Monthly pipeline by source** for the current and preceding five Dubai calendar months. Only months and sources with leads appear. The won percentage divides currently won leads by leads recorded in that month and channel. Confirmed counts show the current status. Amounts are estimates in AED. Blank amounts are omitted and a dash means no amount was supplied.

Status totals and due lists combine forms, WhatsApp and CRM enquiries. The 30-day form comparison in Sales activity and the demand report exclude manual leads. A shop WhatsApp click counts when the visitor continues from the guide. Opening or closing the guide alone does not count.

### Customer CRM

Apply migration 0011 before opening **CRM board** at `/admin/crm/`. Back up D1 first. All current dashboard editors can see customer data. Review Access membership, retention and backup handling before entering real details. D1 exports now contain private contact details and images.

Search by customer, reference, phone, design or location. Open an existing card to add customer details to a form or WhatsApp conversation. Use **Add enquiry** for a new opportunity. Enter a name and contact number. Project location, a published catalogue reference such as TIA-1, a design brief and up to four reference photos are optional. The browser converts photos to WebP. Open a thumbnail to see the saved image. Uncheck Keep and save to remove a photo.

Drag a card between columns or change its status menu. Status and revision are shared with Studio enquiries. The reference link opens quotation and follow-up controls. New CRM entries appear separately in monthly reports and do not count as form conversions. **Erase details** removes the private fields and photos after confirmation. The pipeline record, original form or chat design IDs and earlier backups remain. Retention periods are TBD.

## Services and portfolio editor

The split dashboard requires [migration 0013](runbook.md#studio-gallery-rollout). Open **Services** at `/admin/services/` or **Portfolio** at `/admin/portfolio/`. Existing links to `/admin/studio/?page=…` open the matching editor after sign-in.

1. Search by title or URL, or filter by category. Each section has three introductions under **Listing pages**. Services includes ten named services and the original detail page. Portfolio includes sixteen named projects and the original detail page. Check the URL for repeated project names. The original 34 public addresses and listing memberships remain fixed.
2. Choose **Edit service** or **Edit project**. The section links jump to the appropriate fields. Use the live link to compare the current page. Update the listing thumbnail on a detail page to change its cards. Service icons remain separate. Homepage and sector highlights are managed separately.
3. Use **Page images** to change the hero, listing thumbnail or supporting images where available. **Restore original image** resets an uploaded image when you publish. Choose JPEG, PNG or WebP up to 12 MB per file. The browser creates still WebPs up to 1,600 pixels and 800 KB and gallery thumbnails up to 640 pixels and 160 KB.
4. Drop photos into **Photo gallery** or choose multiple files. Services allow six photos and projects allow twelve. Each needs alternative text. Captions are optional. Use **Earlier**, **Later**, **Replace photo** and **Remove** to organise them. To compare project photos, mark exactly one **Before** and one **After**. These two appear together above the other photos and count towards the limit.
5. Under **Connections & enquiries**, choose up to six pages in the other section. Each selection works in one direction. Edit the WhatsApp introduction if needed. The draft includes the title and public URL. The visitor decides whether to send it. The quote button carries the title into Contact.
6. **Advanced settings** contains the existing search title and description. **Preview** reviews unsaved text and photos in a dialog. It does not reproduce the exact public layout. Select **Publish changes** and confirm the URL to update the public page immediately. Check the live detail and listing afterwards.

Keep a separate copy of any text and photos you may need again. New pages support saved drafts. **Load previous text** restores one preceding text snapshot into the editor. Review and save it to apply. It does not restore photos, client permissions or connections. Leaving the form with unsaved changes triggers a browser warning. If publication fails, keep the tab open, correct the problem and retry. A revision conflict or expired upload may require copying the changes, reloading and reselecting files.

### Service information

Use the introduction for a short summary. Expand **Service overview** for scope, exclusions and deliverables. In **How we work**, enter one process step per line and add requirements, typical timing and finishes where applicable. The existing planning notes, features and FAQs remain editable.

### Project information

Enter the project type, general location, area with units, completion status, duration, style and colour palette. Describe the brief, design concept, scope, challenges, solution, materials and outcome in public language. Keep room dimensions accurate. Empty optional fields are omitted. Clear **Client** to hide the name. Changing a name requires confirmation of permission. Existing names are unchanged unless edited.

Use only approved public photos and details. CRM files are private and unavailable in these editors. The repeated Coastal Harmony Home entries still require owner review. Do not infer missing facts from photographs.

### New studio entries and photos

After [migrations 0014–0017](runbook.md#studio-sales-rollout), choose **New service** or **New project**. Check the suggested slug and listing before reserving a draft. Use lowercase letters, numbers and single hyphens. A reserved address stays fixed even when archived. **Start from** copies matching text within that section. Supply fresh photos, client permissions, connections and metadata.

For new entries choose draft, published or archived and set a listing position from 1 to 999. Review the summary, hero photo and alternative text before publishing. Returning a published entry to draft or archive removes its live page and discovery links. Review links from other pages as well. Featured projects appear first in their category. The original 34 pages remain live.

Open **Studio media** at `/admin/media/` to search saved studio photos by filename, description and usage. Upload through the service or project editor. Choose an existing photo for a page image to reuse it. Check usage before deleting a removed photo. Draft and archived references also prevent deletion. Reuse on a published page makes the shared image public. Customer attachments stay separate.

### Enquiry guide and quotations

Unsaved quotation edits stay in the current page only. If the enquiry changes while you are editing, use **Open latest in a new tab**, compare the versions and copy the changes you still need. The print button names the saved revision it prints. Save first to include new edits.

The optional guide retains project fields in the current tab. Clear them for a different project. Contact WhatsApp drafts can include the originating studio page, selection and optional details.

In **Studio enquiries**, match a missing form reference against the inbox and check that staff have not already entered it manually. Choose **Recover form** and confirm. This restores the reference, original Dubai date and form source without sending email. Check the inbox for design choices, appointment and contact details. These are absent from the receipt. If another editor already recovered the form, reload the list. When D1 was unavailable for both writes, check Worker logs and the inbox for the reference. A pending or uncertain reservation is not an accepted receipt. Follow [retry reconciliation](runbook.md#retry-reconciliation) before advising a visitor to resubmit.

Use **Quotation** on the CRM card or **Itemised quotation** under Studio enquiries. For an open enquiry, enter up to 30 lines with whole quantities from 1 to 9,999 and AED unit prices. Apply an optional fixed AED discount up to the subtotal. Set validity and an optional follow-up in Dubai dates. Keep personal information out of line items. Saving updates the estimate and follow-up. Mark sent or negotiating separately after contacting the customer.

Print the saved revision or select Save as PDF in the browser. Review the revision, expiry and print preview before sharing. Disable browser headers and footers to omit the private dashboard URL. Older revisions remain available after CRM contact details are erased. Won and closed records are read-only for quotations. Pipeline value sums recorded estimates on open leads. Lost reasons cover closed enquiries. The 30-day win share uses current status grouped by receipt date. Start and exit counts are directional page events. A visitor can leave for WhatsApp without completing a form.

### Reconcile enquiries

Choose **Reconcile enquiries** under **Sales and follow-up** or open `/admin/#enquiry-reconciliation`. The disclosure opens with keyboard focus on its summary. The two columns cover today in Dubai plus the preceding 29 days, and the 30 days before that. List filters only narrow the enquiry list. Monthly pipeline groups current outcomes by original receipt month. A December enquiry won in January still belongs to December.

- **Check accepted forms** goes to the recovery list, which shows up to 25 recent unmatched receipts across all dates. **Find leads without receipts** lists form leads with no matching receipt across the two displayed windows. You can narrow that list by reference or status. **Return to reconciliation** keeps the current query and restores focus to the report. Use **Clear filters** for the full list.
- **Overdue follow-ups** shows open work dated before today in Dubai, oldest due date first. Today’s work has a separate shortcut.
- The coverage note uses the earliest available events as evidence. First observations cannot establish when tracking began or whether it ran continuously. A zero only describes the records available. Today is still in progress.
- Form starts count first edits in instrumented forms. A guide opened without an edit has no start event. Site-wide WhatsApp clicks and the source breakdown overlap. Do not add them or treat them as conversations.
- Compare acceptance receipts with form leads. Equal totals can hide different missing references. Check both unmatched rows. For a missing lead, match its reference in the studio inbox before recovery. Recovery retains the receipt date and counts once. A lead without a receipt can predate receipt logging or reflect a failed write. Never resend to repair reporting.
- Keep manually logged WhatsApp and CRM leads separate. A dash means no priced value was available. AED 0 is an explicit value.

For a review, record the Dubai date range, totals by source, unmatched counts and current outcomes without customer details. Confirm a qualification rule and review window with the studio before selecting a change. Record the owner, one measure, comparison period and review date. Partial tracking windows cannot establish a baseline.

## Delivery review

Open **Check accepted forms** or `/admin/#accepted-forms`. Paste only the full 36-character inbox reference, including hyphens, and select **Find receipt**. The search accepts uppercase and lowercase letters and checks all dates. It keeps the current enquiry filters. **Show all unmatched receipts** returns to page one.

- An unmatched accepted receipt offers **Recover form**. Confirm the inbox match first. The action restores the reference and original date without resending mail.
- A linked receipt offers **View existing enquiry**. Check the source if a different channel uses the reference.
- If there is no receipt, review unconfirmed deliveries and the inbox. Missing evidence does not establish that delivery failed.

Studio enquiries flags any uncertain send immediately and any pending send after 60 seconds if neither a receipt nor a form lead exists. Three or more unresolved deliveries trigger urgent review. Expand the references and match them against the studio inbox. Do not resend or clear reservations automatically. These are dashboard alerts on page load, with no outbound notifications. A confirmed receipt removes a reservation. If the inbox confirms delivery without a stored receipt, follow the [retry reconciliation procedure](runbook.md#retry-reconciliation).

Unmatched accepted receipts have separate Previous receipts and Next receipts links, with 25 per page ordered by newest Dubai date and descending reference. These controls retain enquiry filters. Recovery still requires matching the original reference in the inbox.

## Conversion and lead outcomes

Open Sales activity, then Conversion and lead outcomes. The live view includes today and the preceding 29 Dubai dates.

Choose **Compare two completed 30-day periods** for landing activity and shop searches. The recent period ends yesterday in Dubai. The preceding period ends 31 days before today. Both include their displayed endpoints. Compare raw totals first, then find the same path in each list. The lists rank independently by confirmations, starts and entries. Search confirmations include general enquiries.

The first individual sector or project event is the earliest observed event across the 25 paths. It cannot establish continuous coverage. For a first full baseline, use 30 completed days after that date and check for reporting gaps. Record the dates and aggregate counts only. No recorded activity means no rows were observed. Zero on an active row means the signal had no recorded events. Unavailable means the report could not load.

- Landing pages group activity by the first recognised page in a tab. External referrals can begin a new entry. The eight sector and 17 original project paths, including `/portfolio-details`, have individual labels. Historical groups remain intact. Other project and sector paths stay grouped, as do product, category and article paths. Direct returns in an existing tab can retain the earlier page. Tabs without usable storage are excluded. Ratios measure events and a dash means no denominator. Keep clicks separate from staff conversations and lead outcomes.
- Working qualification rule. Mark Confirmed after checking that a genuine project fits the studio's scope and the customer can be reached. Qualified means currently confirmed or won. Closed leads leave that count. The denominator is all enquiries received in the period for that group.
- Set Quotation to accepted only after the customer agrees. It is separate from won and records the current lead decision, not a signature or acceptance of a specific revision. Sent, negotiating and accepted comprise quoted leads. Accepted divided by quoted gives acceptance rate. Quoted wins count won leads among those same quoted leads. Older decisions were not backfilled. Update the stage if a quote is reopened.
- Source counts each lead once. Studio results use saved enquiry context and exclude missing paths. Each selected design receives credit once per lead. A joint enquiry can appear under several designs. Use source totals for overall value. Won values exclude missing estimates and do not represent payments.

## Sales desk and customer export

Phase 20 adds lead ownership, expected close dates, win probabilities, retention review dates, quotation expiry queues, lost-opportunity summaries and per-lead activity history (`lead_history`). Open pipeline forecasting sums recorded open estimates with an upcoming expected close date and probability. Accepted quotations and won/closed enquiries display their expiry date without an `Expired` warning.

In the CRM board, **Export** downloads a confirmed private JSON snapshot of one customer's saved contact and project fields (`reference`, `received`, `source`, `status`, `name`, `phone`, `location`, `brief`, `design` and `photo_count`) and logs `Customer export requested` in `lead_history`. Photos, quotations, follow-up dates, lost reasons and sales-desk fields (`owner`, `closing`, `probability`, `review`) are excluded. Malformed export requests return HTTP `400`; missing records or stale revisions return HTTP `409`.

## Shop search quality

Use the [Phase 47 reporting windows and interpretation notes](phase-47.md) when comparing releases. The catalogue now recognizes additional English plurals, Arabic bedroom phrases, sofa and lighting terms. Zero-overlap searches no longer offer unrelated designs. Changes in alternative openings can reflect fewer suggestions being shown.

The shop recognizes حمام and مطبخ, their plurals and definite forms, and Arabic-Indic reference digits. English variants include vanities, panels and gray. Unsupported nonblank searches can now produce zero matches where older versions showed every item. Account for this change when comparing search counts across releases.

The live report and both completed periods include three additional aggregate counts. **Empty submissions** count explicit searches with zero results at submission. **Later matches** count those that subsequently show a result under unchanged filters. The percentage divides later matches by empty submissions. **Alternative openings** count the first alternative opened for an unchanged search, including searches without a submission. These actions can overlap. Do not add them to estimate recovered visitors.

Repeated submissions and redraws do not increment those counters until the search or filters change. Removing one constraint keeps the remaining selections. Search text and design identifiers stay out of the recovery counters. Compare two completed Dubai periods only after both have coverage. Show sample sizes alongside rates and defer conclusions with sparse data. Older searches have no recovery history. Events near midnight can fall in different periods.

Open Sales activity → Conversion and lead outcomes. The search block covers today and the previous 29 Dubai dates. Submitting a term or following a result with a term records the current match state once for that search. An edit allows a new count. Typing alone does not count. A semantic result arriving later does not revise the original observation.

The first subsequent form confirmation in the same tab counts once. General enquiries are included. Several searches can precede one confirmation, and the search can fall outside the reporting window. Use this as a directional ratio. Storage restrictions can reduce coverage. Reports do not contain the terms.

The December catalogue audit found zero published products with explicit material or finish fields. Appearance filters use design names where those specifications are absent. Confirm the actual sample, fitting requirements and exclusions before quoting.
