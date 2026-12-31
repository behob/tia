# Editorial review

On 31 December 2026 the owner reconfirmed keeping existing business claims pending evidence. Do not mark the register approved or publish inferred corrections.

## Phase 61 inventory · awaiting evidence

On 28 December 2026 the owner chose to retain existing wording while the technical changes ship. Review [the source](../src/data/studioHistory.ts) against dated records before changing any figure. Confirm the scope, effective date and approved wording for each row.

| Claim | Existing use | Evidence needed |
| --- | --- | --- |
| Started in 1991 | Home, About, Apartments and Renovation | Dated founding or trading record |
| 22+ years | Home, Apartments, Offices, Restaurants, Retail and Villas | Which team or practice and as-of date |
| 26 years | About, Apartments, Fit-out and About metadata | Reconcile the visible figure with “over 26” in metadata |
| 19 years | Villas | Confirm scope relative to the 22+ counter |
| 15 years in 2025 | About retrospective | Dated event record and milestone definition |

No separate founding date was found in the structured data source. Check the About description in rendered metadata and JSON-LD when approving changes. No figure has been inferred from the others.

## Phase 42 evidence gaps

Confirm the About references to 1991, 26 years and the 2025 retrospective mentioning 15 years against dated studio records. Confirm both Basic and Premium monthly prices, currency, billing and inclusions with the owner. Existing claims remain unchanged pending evidence.

Use the [portfolio worksheet](portfolio-review.md) for titles, images, rights and destinations of all 17 records. Display order is not evidence of identity. The [review register](content-review.md) includes pricing and About. All 73 entries await approval.

[Source register](content-review.md) · [Portfolio exceptions and photo matches](portfolio-review.md)

## Findings and decisions

Keep all pending material visible under the existing product decision. No owner evidence was supplied for this release. The source register covers the 17 projects, 24 service entries, seven profiles, and supporting proof claims. A source check cannot establish the truth of a claim.

- Portfolio. Resolve the ten Coastal Harmony titles, the Titan Office classification and repeated photos before selecting commercial or hospitality examples. Confirm whether each is a built project or a concept. Do not infer measurements from photographs.
- Services. Check the ten canonical destinations against signed scope templates. Confirm what is included, who handles permits and what is charged separately. Review repeated cards independently across collections, including the feature copy without detail links.
- Team. Six profiles are listed. Check the separate unlisted Ricardo Marlin profile and CEO title as well as each listed role, portrait consent and biography against the current roster.
- Proof. Reconcile the About figure of 26 years with sector counters such as the apartments figure of 22+. Establish whether they describe different practices. Obtain the issuer, year and certificate for each award. Verify the 4.80 rating, 2,688 reviews, review platform and snapshot date. Obtain permission for the Morgan Dufresne quote, attribution and image.

## Approval procedure

1. Compare the linked file with the actual public page and the latest Studio editor override. Keep contracts, releases and personal details outside Git. Record only an internal ticket identifier, reviewer role, decision date and media clearance reference.
2. For an approved file, key an entry in `docs/content-approvals.json` by its repository path. Set `digest` to the register hash and fill `reviewer`, `date` (YYYY-MM-DD), `evidence` and `rights`. Set the corresponding collection record's `reviewStatus` to `approved` in the same change. Use a reason in rights when there is no media.
3. Run `npm run review:content`, inspect the register diff and run `npm run audit:review`. Changed approved copy or primary collection assets require renewed sign-off or removal of the entry and a return to pending. CI checks the record and fingerprint. It cannot verify external evidence, editor overrides or nested media.
4. Publish approved edits through Studio preview and confirmation. Verify the detail page, cards, search, metadata and image captions. Never attach proof files to public media.

## Phase 26 case study fields

Start with the [owner review](phase-26.md). Preserve the filename and slug. In the portfolio source, add a caseStudy object with brief, scope, solution and completion (Built or Concept). Place the documented outcome in resultDescription. Confirm the title, listingGroup, category, client attribution and image rights. Leave reviewStatus pending while preparing the record. Pending changes to existing public fields remain visible, so work in a private draft until those edits are cleared. Keep private material out of all collection data.

Run npm run review:content to obtain the updated digest, then follow the approval procedure above. Only approved source stories supply the Studio story defaults. Existing Studio edits take precedence and require separate review. The service page automatically links an approved source story only if there is no Studio revision. Use Studio’s related projects field for separately reviewed live edits. A change to the story, outcome, assignment or source imagery invalidates the registered digest.

## Five case-study drafts for owner review

These working angles use existing strategy labels. They are unpublished. For each, confirm the location, delivery scope, completion status, material schedule and rights to a matching before and after view. Keep client names private. Replace open questions with sourced outcomes in the Studio case study fields.

### Luxury Skyline · circulation

The design brief pairs contemporary luxury with an everyday question. How can someone cross the living room without interrupting a seating group? Trace the route on the approved floor plan. Pair an entrance view with a photograph from the same point after furnishing. Confirm which layout change the client kept.

### Bohemian Rhapsody · detail and storage

The recorded theme is functional elegance. Follow one piece of joinery from the storage brief to the elevation and the finished detail. Show what has to fit inside and how the door opens around nearby furniture. Resolve the shared Titan Office photograph before choosing a lead image.

### Vintage Glamour · lighting

The project title suggests ornament while the strategy calls for warm minimalism. Use a single room to explain that tension. Compare the lighting plan with a dusk view and identify the fixture or finish that made the difference. Verify the image shared with Living Innovation.

### Coastal Retreat · materials

Start with the warm minimalism brief and a material sample under natural light. Show how the selected surface meets the next finish at a threshold. Confirm the actual specification and maintenance requirements with the supplier before describing durability.

### Stylish Family Apartment · open living

The source brief connects indoor and outdoor living. Follow the family's route from a shared room to the outside space and show how privacy was handled along it. Confirm the client attribution, actual site arrangement and whether the proposal was built before writing the outcome.
