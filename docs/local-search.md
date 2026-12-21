# Dubai search coverage

Use the existing canonical routes. The eight sector briefs contain visible planning questions, matching FAQ and Service structured data and links to the relevant consultation page. The service pages link back to the applicable spaces. No new project claims or unapproved photography were added.

| Search intent | Primary route | Supporting route |
| --- | --- | --- |
| Villa interiors | /spaces/villas/ | /services/residential-interior-design/ |
| Apartment renovation | /spaces/apartments/ | /spaces/renovation-makeovers/ |
| Home renovation | /spaces/renovation-makeovers/ | /services/renovation-and-remodeling/ |
| Bathroom design | /shop/category/bathroom/ | /spaces/renovation-makeovers/ |
| Office interiors | /spaces/offices-workspaces/ | /services/commercial-interior-design/ |
| Retail fit-out | /spaces/retail-spaces/ | /services/commercial-interior-design/ |
| Restaurant design | /spaces/restaurants-cafes/ | /services/commercial-interior-design/ |
| Hotel design | /spaces/hotels-resorts/ | /services/interior-design-and-planning/ |
| Bespoke furniture | /spaces/fit-out-custom-joinery/ | /services/interior-design-and-planning/ |

## Catalogue audit

On 21 December 2026 the production catalogue contained 1,404 published designs. Four categories were below six designs. None of the 43 design groups fell below six, but four covered their entire parent category. Preserve noindex and sitemap exclusions for thin or duplicate landing pages. Nine product descriptions were under 100 characters, covering Chairs (3), Sofas (3), Storage (1) and Tables (2). Check them against the original specifications before expanding them. Length alone does not justify removing a product from the index. This audit measures published records, not Google's index.

## Monthly report

From the same Search Console property and search type, export Pages.csv in English for two consecutive 28-day periods. Keep exports outside Git. Run `npm run report:search -- "current/Pages.csv" "prior/Pages.csv"`. The second file is optional. Record the reporting dates alongside the table. The script strips URL parameters, combines trailing-slash variants, weights position by impressions and calculates click change for the nine routes. Null means absent from the export. Check indexing and canonical selection before treating a missing row as a traffic loss. Review pages with growing impressions and falling click share alongside the dashboard's separate enquiry totals. No ranking or click baseline is assumed.

Publish the [case studies](editorial-review.md) and link approved examples only after studio review.
