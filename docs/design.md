# UI and UX direction

## Homepage testimonials

The homepage uses a rounded photo beside the rating, summary, quote and author on desktop.
At smaller widths the photo and content stack, and the rating summary wraps when space is limited.
Keep the heading and gold accents aligned with the reference while preserving readable text at phone widths.

## Availability during enquiries

While availability is unconfirmed, keep the editable draft visible and disable quote submission and selection-specific chat. Announce the status. Offer retry for a failed check and explicit removal for confirmed unavailable lines. The general enquiry opens in a separate tab without the selection, so the visitor can return to the original draft.

## Board links and repairs

Show invalid positions and references as text. Suppress actions that transfer the selection until the visitor explicitly keeps valid lines. After import explain any different personal counts and offer **View my saved board** without switching the active request. Repairing a Contact selection keeps entered details. If another brief would be replaced, offer the saved version first through a confirmation.

Decorative counter lettering uses CSS and stays outside the accessibility tree. A single static text value accompanies the animated digits for assistive technology.

## Shop recovery and notes

Show Retry filters beside the preview warning and return keyboard focus to the results status after recovery. For an uncertain selection offer a new lookup. For invalid or withdrawn lines require explicit repair. Keep the board and typed notes intact. Show Notes (optional) on design requests with generated prices and quantities in the selection panel.

## WhatsApp drafts and site search

Closing the preview keeps the draft. A changed request offers Resume previous draft, Discard and start new, or Cancel. Escape returns focus to the trigger. Show the exact text to be shared and explain which quick quote fields stay on the form.

Use the project title, section and two-digit listing number together in the visible search link and its accessible name. Keep the separate catalogue action for every nonblank query.

## Quote details and quantities

Show each selected design, editable quantity and line price separately from the message. Label partial estimates when prices are missing. Quantity changes in the form apply only to the enquiry. Collapsed project and Dubai consultation sections summarize supplied values and provide edit and clear actions. Retain the draft after a failed send and clear the active draft after success.

## Empty catalogue results

Show Clear search and Reset search and filters before suggestions. Clearing the query preserves filters and sort order and returns focus to the search field. Show individual removal actions for constraints. If no terms overlap and no filters are active, offer browsing by category. Label partial matches explicitly. Keep the catalogue handoff visible when site search has no matching pages.

## Keyboard navigation and quote dismissal

Use one linked title per featured project, with noninteractive category labels and 44 px previous and next buttons. Keep focus clear of the sticky header. In the hero, arrow keys switch slides only while focus is inside it.

Keep the board underneath the quote. Escape or Close returns to the originating action. A second dismissal closes the board. After successful submission, keep confirmation visible until dismissed, then exit both dialogs.

## Comparison and project navigation

Keep board totals and actions above the cards. Show the comparison close to its trigger, retain row labels while scrolling horizontally and provide swipe and arrow-key guidance. Explain missing fields together. Pair portfolio titles with their section and display number so visitors can distinguish repeated titles. Show the single retrospective as plain text.

In the private dashboard, **Check accepted forms** moves focus directly to the inbox lookup and receipt list. The lookup uses a labelled search field, with actions to restore the unmatched list and return to reconciliation. Keep linked references and absent receipts free of recovery buttons.

Empty shop results offer a labelled removal button for each active constraint beside the existing reset, query removal and alternative choices. Buttons wrap on narrow screens and have a minimum height of 44 px. Alternatives continue to respect active filters.

The private conversion dashboard keeps live activity visible inside the report. A keyboard-accessible disclosure compares completed Dubai periods in two columns that stack on narrow screens. Dates and totals precede independently ranked landing pages. Long route labels wrap inside their cards.

Updated 20 December 2026. **Confirmed direction:** preserve the purchased Antra-based architecture/interior design appearance. This is documentation of the current system, not a redesign approval. See [requirements](prd.md) and [coding rules](rules.md).

## Enquiry paths

Pricing and About pair a short prompt with a direct enquiry link below the compact banner. Portfolio overviews repeat their category-specific quote link beside the introduction. The services overview offers text shortcuts to the featured services above the image cards. These are standard links and remain usable by keyboard.

The first homepage slide leads to a quote and the second to the design catalogue. The mobile menu puts the quote link first. A comparison of two or three designs has a second quote action below the table, using the same selection and quantities as the mood board. WhatsApp links open drafts for review.

Project details group the design approach, room sizes and outcome under separate headings. The project group and associated design service are linked before the enquiry actions.

## Shop workspace

The shop and collection pages use a compact image banner with one heading and breadcrumb trail. Room shortcuts precede shop results and featured collections follow them. On collection pages, keep indicative pricing and group links above the grid and place extended guidance after pagination. In site search, “Search designs” sits beside the result count and carries a nonblank query into the shop.

Product photos keep their aspect ratio and determine the gallery height. Below 992px, product details follow the gallery with a 32px gap. Wider screens show the photo and details side by side.

The private [shop workspace](shop-admin.md) uses the dark TIA rail, a cropped studio interior, Cal Sans headings, Golos Text controls and gold primary actions. On narrow screens the sidebar collapses, product rows stack and the editor scrolls between its title and save controls. Use the existing enquiry flow on storefront pages and show AED only when the editor supplies a price.

The shop pairs a category rail with search, design type, pricing order and twelve results per page. Expand a category to see its design types and counts. Selecting a type focuses its parent category and updates the dropdown and shareable URL. Selecting it again shows the entire category. Related products show up to four other published items from the same category, prioritising the same design type and wrapping in catalogue order. The section disappears when no matches exist. On small screens the filters open in a drawer beneath a sticky search and sort toolbar and the grid uses two columns. Detail pages show the uncropped design and distinguish an installation estimate from a confirmed quote. The library is linked as Designs from the main nav, footer, mobile menu, a homepage section and contextual sector-page category links. Category and subcategory landing pages reuse the shop grid with an intro, count/estimate range, subcategory pills and real pagination links; sidebar names navigate to them while checkboxes keep filtering in place. The room shortcuts and removable filters sit above the cards. Each card pairs a save button and full-size preview with an estimate, Get quote and WhatsApp. The image viewer supports keyboard navigation, swipe, zoom and pan. Detail pages group scope, specifications and common questions in disclosures, keep quote and WhatsApp actions together on desktop and mobile, and offer a recently viewed strip.

The quote drawer shows a compact design or selection summary with pricing. The first Tab from Close reaches Full Name. The message includes references and quantities, followed by optional project details and consultation. Preserve entered details after a failed request. The WhatsApp alternative opens a draft for review without copying edits to the email message.

Keep unchecked designs saved without adding them to the quote. Opening a shared link uses its own quantities. Without constraints, the empty search state offers other designs and a link back to all designs. Suggest removing filters only when constraints are active.

### Collection and comparison controls

The shop highlights Bathroom, Bedroom and Kitchen using current photography where available. The row scrolls horizontally on phones. The general WhatsApp action sits with mood board controls to avoid covering cards. A product page keeps its dedicated action bar and adds a portfolio link. The image viewer communicates loading and failures and respects reduced motion.

Search previews show up to four matches with a thumbnail and AED label. Use Down Arrow to enter the suggestions and Escape to dismiss them. Focus an empty search to recall or clear recent terms. The mobile drawer displays the current result count. A range applies per design and accepts either bound.

Select two or three board entries to compare specifications. The comparison scrolls inside the dialog on narrow screens. Changing quantities updates the estimate and shared link. Missing specifications prompt the visitor to ask the studio. The guide supports quotation, customisation, site visit, installation and designer enquiries. It previews exactly what will be shared and offers resume and clear controls.

Unused uploads have a separate Delete image button beneath the thumbnail. Image and draft deletion share a themed confirmation dialog with initial focus on Cancel. Show the selected photo for uploads or the saved name and optional cover for drafts. Cancel and Escape return to the triggering button. Product image selection and removal remain separate from library deletion.

## December component updates

Home sections live under `sections/home/`. Reusable sector layouts live under `sections/sectors/shared/`. Open with SectorHero on a dark background, with the quote before the project link. Stack copy above artwork below 900 px. Keep the remaining sector sections in their individual order. Use the planning questions once per page. The breadcrumb is a navigation landmark labeled “Breadcrumb”. Keep the current page marked with `aria-current="page"` and hide the decorative separator from screen readers. The shared page header uses a centered 960 by 360 mobile crop through 767px and the original wide image above that breakpoint. Test the comparison slider and product tabs with arrow keys.

## TIA logo

Use `/assets/img/logo/tia.svg` on dark surfaces and `/assets/img/logo/tia-dark.svg` on the light sidebar. Both use a 124 by 29 viewBox, including the transparent horizontal padding of the supplied PNG. Keep the image element at 124 by 29 CSS pixels. These paths were traced from the repository artwork and should be compared with the studio master if it becomes available.

## December audit adjustments

Preserve the gold accent on dark backgrounds and as a fill. Use dark gold for meaningful text on light surfaces and dark lettering on gold badges. The decorative gallery watermark is generated in CSS. Product cards retain their grid and expose actions on touch and keyboard focus. Product tabs provide details and enquiry guidance. Enquiry forms link to the privacy notice.

## Existing visual system

Large interior photography, generous section spacing, prominent display headings, light gray surfaces, dark header/footer areas and muted gold accents define the current site. Reuse Bootstrap grid/container classes and the established `tl-*`, `post-*` and section classes before introducing a new pattern.

| Token / source                                                  | Current value or usage                                                                                |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `--tl-ff-body`, `--tl-ff-p`                                     | Golos Text, sans-serif.                                                                               |
| `--tl-ff-heading`                                               | Cal Sans, serif fallback. Both brand fonts are local WOFF2 with swap and preloads.                    |
| `--tl-color-theme-primary`                                      | `#caa05c` accent.                                                                                     |
| `--tl-color-heading-primary` / `--tl-color-text-body`           | `#191919` / `#4d4d52`.                                                                                |
| `--tl-color-bg-1` / body background                             | `#1c1c1d` / `#f6f6f6`.                                                                                |
| `--tl-color-grey-1`, `--tl-color-grey-2`, `--tl-color-border-1` | `#59585d`, `#9f9fa4`, `#e3e3e8`; white/black tokens also exist.                                       |
| `--tl-fs-body`, `--tl-fs-p`                                     | 16px; body line-height 1.625; paragraphs use 28px line-height.                                        |
| Heading size tokens H1–H6                                       | 80, 60, 50, 40, 30, 20px defaults; section/component rules override them responsively.                |
| Containers                                                      | `.container` max 1795px; `.container-2` max 1425px, with Bootstrap gutters.                           |
| Section spacing                                                 | `pt/pb-130`: 130 → 80 → 60px at desktop / ≤992 / ≤767. `pt/pb-150`: 150 → 80 → 70px.                  |
| Buttons                                                         | `.tl-primary-btn`: outlined pill, 16px heading font, 40px circular arrow area; gold hover treatment.  |
| Focus                                                           | Global 3px `#a66f32` outline with 4px offset in `SiteControls`; some controls also have scoped rules. |

Token sources: [colors](../src/assets/scss/utilities/_colors.scss), [typography](../src/assets/scss/utilities/_typography.scss), [CSS-variable generation](../src/assets/scss/utilities/_root.scss), [theme/layout utilities](../src/assets/scss/components/_theme.scss), [buttons](../src/assets/scss/components/_buttons.scss). There is no unified spacing/radius scale beyond current utilities and component values. Token consolidation is a proposal, not a current standard. The unused Google Fonts URL in SCSS is historical; the layout loads local brand fonts.

## Reusable composition and interactions

- `Layout`, `Header`, `Footer`, `PageHeader` and `SectionHeading` provide shared framing. `SectorLayout` preserves each sector's ordered sections rather than flattening all sectors into one design.
- Grid uses three columns on large screens, two on medium, one on small. List and Standard use an eight-column content area with a four-column sidebar on large screens; the sidebar stacks below on smaller screens. List cards share one structure, including the first card; their image/text columns collapse at 1199px.
- The Blog dashboard pairs a searchable list with a labelled editor. On narrow screens the form follows the list. The save bar keeps draft and publication controls together.
- `BlogViewToggle` is a labeled navigation group with text/icons and `aria-current`. `BlogPagination` shows existing pages and only valid previous/next links; changing views preserves the page. These are links, not client-only filtering buttons.
- `BlogPostCard`, `BlogArchiveCard`, `ProjectCard`, `ServiceCard`, `TeamMemberCard` and `OptimizedImage` preserve established imagery and metadata treatment. Do not feature/enlarge the first List article again.
- `SiteControls` coordinates menu/search/sidebar focus, Escape, scroll locking and focus return. Mobile navigation is rendered in HTML with native disclosure groups. Footer social links use icons with accessible labels; Behance is absent.
- `ContactForm` and `FormFeedback` handle validation and feedback. `EnquirySection` pairs a project prompt with the form and stacks below 992px. Sectors with a request form keep it once. Search includes a visible query field, result count and an empty-results message.

## Responsive and accessibility requirements

At widths up to 480px, center the homepage hero description within 388px. Check that font loading preserves line positions at 412px and 430px on Linux and Windows.

At 767px and below, Homepage reveal, text and slide targets render in their final state without SplitType or GSAP scroll-reveal initialization. Desktop motion remains unchanged. This prevents mobile content from waiting in invisible scroll states.

Existing SCSS mixins use max-width breakpoints 1700, 1600, 1399, 1199, 992 and 767px; controls additionally use 991px and 575px. Bootstrap and local overrides coexist. Preserve existing breakpoint behavior on touched pages rather than assuming a single new scale.

Retain semantic headings/landmarks, skip-to-content, unique IDs, visible labels or accessible names, keyboard-operable menus, focus containment/return, and descriptive image alt text. Keep primary mobile navigation/search controls at their existing 44px size. Do not communicate state by color alone. The focused [accessibility review](accessibility-review.md) confirmed core keyboard behavior; its verified contrast, inactive-carousel exposure and generic homepage alternative issues are fixed and production-verified. The review's scope is not certification. Full-route coverage and a formal conformance target remain **TBD**.

Verify at 390px and 1440px as existing regression baselines, and at affected breakpoint edges. Avoid horizontal overflow, text clipping, distorted imagery or hidden primary content. Preserve eager/high-priority first-hero imagery, visible HTML before scripts, disabled hero autoplay and reduced-motion behavior. Do not reintroduce a blocking preloader or intercepted smooth scrolling.

## States

| State               | Implemented behavior / remaining gap                                                                                                                                                                                    |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial/loading     | Main content and hero render before JS. Turnstile initializes near viewport or on form focus. There is no general skeleton/loading framework.                                                                           |
| Submitting/disabled | Forms announce “Sending…”, set `aria-busy` and prevent duplicates. Security-protected submit buttons remain disabled while Turnstile loads, after expiry/error and during token refresh; callback success enables them. |
| Success | Announce the server response and reset the form. See the [live inbox and dashboard check](runbook.md#production-contact-verification) for delivery evidence. |
| Validation/error    | Native field constraints plus server feedback. Network/provider failures keep input and expose an email fallback; Turnstile resets after attempts.                                                                      |
| Service unavailable | Missing runtime configuration returns an unavailable message. The public form remains visible; do not describe it as active delivery.                                                               |
| Empty               | Search shows no-match guidance. A dedicated zero-post blog message is not implemented; its copy/behavior is TBD if required.                                                                                            |
| Missing page        | Custom 404 with a home link; missing live URLs return HTTP 404.                                                                                                                                                         |
| No JavaScript       | Blog links and content remain usable; search shows the full index. Protected forms require JavaScript for Turnstile and show an email fallback.                                                                         |

## Proposed direction

Measure production mobile performance and audit contrast/screen-reader behavior before prescribing changes. Any new spacing tokens, colors, motion, layout redesign or empty-state copy must be explicitly scoped, preserve existing designs and update this document. See [tasks](tasks.md); there is no approved rebrand or component-library replacement.

## Saved designs and consultations

Shop cards use a heart toggle. The mood board uses a native modal, labelled design selections and a copyable link. Product pages also have a text save action. Keep single-design forms intact. The contact form offers an optional Dubai date and time inside a disclosure. Only the studio can confirm availability.

The shop shows **View saved designs** below the results when the board contains designs. **Recently viewed** opens the same dialog with a separate device history. Visitors can clear this history independently. Select all and deselect all act on available designs. Removal preserves the remaining selections. A search with no results offers a reset button that returns focus to search. The mobile enquiry bar uses 48px minimum touch targets and respects the bottom safe area.

The optional AED budget bands use thresholds of 5,000, 15,000 and 50,000. Studio confirmation of these suggested bands is TBD. They do not affect estimates.

The dashboard places status totals and period comparisons above the filter form. The filters wrap into full-width fields on small screens. Service pages and design category pages link to related pages in both directions.

## Admin CRM

Missing form receipts show a confirmation action beside the Dubai date and reference. Quotation editors use the browser leave warning while edited. A conflict keeps the current form visible and offers a separate tab for the latest revision. The print button identifies the saved revision.

The separate enquiry board uses five status columns with counts, horizontal scrolling on narrow screens, and a native editing dialog. Status menus support keyboard and touch alongside drag and drop. Search filters in memory to keep private terms out of URLs.

## Services and portfolio publishing

Portfolio cards show the year for unique titles. When titles repeat within one listing, use the recorded full date where available to distinguish them. Sector highlights without a confirmed project association use “Browse portfolio” to reach the category overview.

The dashboard separates Services and Portfolio. Services uses horizontal cards. Portfolio uses a photo grid with location and year. Both show fixed URLs and distinguish original content from published updates. The category filter applies to detail cards. Listing introductions sit in a separate disclosure.

The editor groups page fields in collapsible sections. Navigation moves above the form on phones. Preview and Publish remain available while scrolling. Search metadata stays in collapsed Advanced settings with no search preview. A content preview dialog supports Escape. Gallery order uses keyboard-accessible buttons. Uploads have progress and error feedback.

Public detail pages retain one main heading. Empty optional sections disappear. Service processes use numbered steps. The gallery and before/after pair stack on phones. Full photos open from thumbnail links. Related cards lead across sections. The quote and WhatsApp actions wrap to full width on narrow screens.

### Portfolio and sales surfaces

Portfolio category links preserve the three established routes. Emphasise featured work and show paired before and after images with visible labels. The photo viewer supports touch and keyboard controls. Contact places required fields before optional project questions, which reopen for restored details. The quote drawer keeps the expanded project guide. Product details place linked categories, title, AED estimate and expandable scope above the uncropped gallery. Keep all optional fields skippable and WhatsApp available before submission. The quotation screen separates the saved printable revision from the editable estimate and includes the AED currency and expiry.

## Phases 10 and 11

Shared page titles scale from 2rem to 5rem, balance lines and wrap long words. Missing pages reuse the dark header and offer Designs, Contact and Home. Both plural services listing variants redirect to /service/. Detail URLs remain unchanged.

The default shop keeps the photo shortcuts and room links. Filtered, searched, sorted and paged views shorten the banner and collapse the introductory text and duplicate room shortcuts. Keep the category or type heading, total, removable filters, mood board and WhatsApp visible. The existing Filters drawer changes rooms on mobile. Clearing the selection restores browsing. Preserve plain category links without JavaScript and restore the shortcuts if the compact index fails.

## Phase 13

Keep the quote button and underlined Browse designs link together on the first slide. Follow with the existing project carousel, then four service cards and five direct specialty links. On phones, service scope and quote come before the photo and related navigation. Desktop keeps the left sidebar. Project pages use a compact parent link and title above the existing image, followed by a definition list that keeps labels beside their values and omits empty fields.

## Phase 14

Group reconciliation, enquiries, sales, conversions and CRM in the admin sidebar. Direct navigation opens the report and places keyboard focus on its summary. Keep the two unmatched measures first. Highlight nonzero exceptions and separate staff records from website activity. Use row and column headers with inclusive Dubai dates that remain visible at 390 px. Put overdue counts and recovery ahead of data entry. Filtered results link back to the report within the same query.

## Planning and catalogue filters

Sector pages pair a warm neutral planning block with two native disclosures and links to the service and enquiry. Small screens stack the columns. The catalogue uses labelled native selects with 44px minimum height. URL-backed removable chips show active appearance choices. The mobile drawer keeps its result count and reset action at the top. When no term matches, a separate link clears just the query and retains the budget and other filters.

## Phase 26 project actions

Place the primary enquiry immediately below the cover, full width on small phones. Keep the outcome and design ideas links keyboard accessible with room above anchor targets for the sticky header. Present category links as browsing suggestions, separate from project facts and installed materials. Preserve the existing service, related work and enquiry options at the end.
