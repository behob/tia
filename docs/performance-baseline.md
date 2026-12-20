# Production performance baseline

## Live comparison, 20 December 2026

These measurements cover the previously deployed site. The local shop changes had not been deployed.

- The three-run mobile audit at 390 × 844 with fresh Chromium contexts and no CPU or network throttling measured median LCP of 248 ms on Home, 448 ms on the sample article and 140 ms on Contact. Each route had median CLS and blocking time of zero. The Cloudflare challenge still reported browser API deprecations.
- Standard Lighthouse 13.8.0 mobile paint runs alternated HTTP/2 and HTTP/3. Home scored 99–100 on 10 of 10 visits. The Design tag archive scored 99–100 on 6 of 10 visits, with a low of 95. No controlled latency replay was used in these 20 visits. These lab scores do not establish field performance or the effect of local edits.

### Follow-up before the sales release

On the deployed site after 57f9794 the same mobile checks measured median LCP of 280 ms on Home, 404 ms on the article and 140 ms on Contact. Median CLS and blocking time were zero. Cloudflare challenge deprecation warnings persisted. Of ten Lighthouse visits per route, nine Home visits scored 99–100 and one scored 91. All ten Design archive visits scored 99–100. These results precede deployment of SHOP-019 through SHOP-023.

### Before SHOP-024 through SHOP-028

These checks measured the already deployed site on 20 December 2026. Three mobile runs per route gave median LCP of 960 ms for Home, 1,480 ms for the article and 1,464 ms for Contact. Median CLS and long-task blocking were zero. Cloudflare challenge API deprecation warnings persisted.

A complete set of 20 standard Lighthouse 13.8.0 visits with HTTP/2 and HTTP/3 scored 94–100 for Home and 93–100 for the Design tag archive. The audit now validates resolver templates in Chromium 153’s server list as well as the older template field. An incomplete run with a missing HTTPS DNS answer was discarded. These measurements do not evaluate the new local shop UI.

## Secure DNS and simulated paint timing, 19 December 2026

On production revision `ed81362`, Lighthouse 13.8.0 estimated the latency of each origin relative to the fastest origin. In eight of 20 fresh mobile audits, the site had 178–195 ms of additional round-trip time relative to Cloudflare Web Analytics. All eight scored below 99. The other 12 had 0–12 ms of additional latency and scored 100. All responses came through London. These samples cannot establish a UAE-wide latency or a DNS provider effect.

Replaying the 20 traces reproduced their original simulated paints to the millisecond. Changing only the site's additional round-trip time from 5 to 190 ms raised simulated FCP by 740 ms and LCP by 832–970 ms. Holding network inputs fixed narrowed the following ranges on those same traces. All times are milliseconds.

| Page | Default FCP | Fixed FCP | Default LCP | Fixed LCP |
| --- | ---: | ---: | ---: | ---: |
| Home | 995–1,828 | 1,029–1,129 | 1,082–2,045 | 1,137–1,217 |
| Design | 955–1,755 | 990–1,039 | 1,180–2,523 | 1,137–1,617 |

The Design header background remained the LCP element on all ten visits. Its observed resource load took 233–452 ms and the subsequent render took 5–23 ms. Keep the early image request, analytics and bot protection intact.

A separate 20-visit live batch using that profile scored 100 on all ten homepage visits and 99–100 on all ten Design visits. Default scores were 97–100 on Home and 96–100 on Design. Both batches used five HTTP/2 and five HTTP/3 visits per page. All 40 documents were Cloudflare cache hits with CSP and HSTS, and all visits requested the challenge script.

### Repeating the live comparison

Use an independent baseline, a standard sample and a controlled sample. Run each command once with a new output directory. The Lighthouse installation stays under ignored build output. Use the project's Playwright Chromium installation.

```sh
npm install --prefix .astro/lab --no-save --package-lock=false lighthouse@13.8.0
npm run audit:paints -- .astro/calibration
npm run audit:paints -- .astro/standard
npm run audit:paints -- .astro/controlled .astro/calibration
```

Each batch alternates five fresh Chromium visits per page and protocol. HTTP/2 disables QUIC. HTTP/3 uses normal negotiation. The runner checks the actual protocol, strict Cloudflare DNS over HTTPS and a positive HTTPS record answer, then removes the temporary browser profile and network log. Each directory retains Lighthouse JSON reports and `paints.csv` with simulated and observed timings. If an assertion fails, investigate the incomplete sample before comparing results.

The controlled run uses Lighthouse's `--precomputed-lantern-data-path` with the median per-origin server response time and median extra round-trip time across all 20 calibration reports. Use the same baseline directory when comparing releases. The December baseline gave 10.01 ms extra for the site and zero for analytics, with server times of 37.19 and 17.90 ms respectively. The profile covers only these two origins. Recalibrate after changes to origins, lab network or Lighthouse version.

Use standard scores for the public performance target. The fixed profile isolates rendering changes for diagnosis. It does not improve real connections or replace field measurements.

## Mobile homepage blocking time, 18 December 2026

Six alternating local Lighthouse 13.8.0 runs compared 4e8a3d2 with the updated homepage CSS. Chromium 153 used simulated mobile throttling and a loopback server with Brotli and 240 ms response delay. Three-run medians follow.

| Build | Performance | TBT | LCP | Speed Index | FCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4e8a3d2 | 99 | 134.5 ms | 1546 ms | 1462 ms | 1035 ms | 0 |
| Mobile rendering update | 100 | 48 ms | 1547 ms | 1409 ms | 1035 ms | 0 |

The first substantial layout processed 560 objects instead of 1249. Median style and layout time fell from 951 to 372 ms. All three updated runs scored 100. The homepage added 235 compressed HTML bytes. Section dimensions matched after scrolling at 390, 412 and 767 px. A prototype that changed counter spacing was discarded. See [homepage rendering](architecture.md#homepage-rendering) for the layout constraints.

These tests exclude Cloudflare's injected scripts. Verify the live score and blocking time after deployment with bot protection enabled.

## Homepage font swap, 17 December 2026

Release 3ddf5be recorded median live mobile CLS of 0.00556. With brand fonts deliberately delayed in local Chromium, the previous homepage reproduced the shift at 412 px and rewrapped text at 430 px. The adjusted local fallbacks and reserved header icon boxes eliminated recorded shifts at 360, 375, 390, 412, 430, 480, 768 and 1440 px. Ten settled screenshot pairs matched at five widths with JavaScript on and off.

Six alternating local Lighthouse 13.8.0 mobile runs used Brotli and 240 ms delay per response. Median LCP changed from 1544 to 1550 ms, Speed Index from 1469 to 1464 ms, and FCP from 1031 to 1036 ms. Both builds scored zero CLS under these ordinary local conditions. The delayed-font test isolated the original problem. The change added 201 compressed HTML bytes and no font requests. Production measurements and devices without the local fallback fonts remain unverified.

## Homepage hero priority, 17 December 2026

The live comparison of 74c815c and 1681986 showed the same first-slide AVIF starting alongside both brand fonts. Its median observed request duration increased from 284 to 719 ms. That comparison could not isolate network conditions from resource competition.

The updated homepage preloads the matching first slide and lets CSS request brand fonts. The icon stylesheet stays deferred. Six alternating local mobile Lighthouse 13.8.0 runs used Chromium 153, Brotli and 240 ms delay per response. Three-run medians in milliseconds follow.

| Build | LCP | Speed Index | FCP | CLS |
| --- | ---: | ---: | ---: | ---: |
| 1681986 | 1771 | 1445 | 1031 | 0 |
| Hero priority update | 1547 | 1360 | 1032 | 0 |

The brand font requests started about 70 ms after the hero in the updated local recordings. They completed later, so fallback text can remain visible longer on a cold visit. The first slide downloaded once at 390, 480, 481, 768 and 1440 CSS pixels. The updated production timings still need measurement after deployment.

## Home and Privacy delivery, 17 December 2026

Before these changes, four production GETs per page returned Cloudflare cache hits through London with Brotli compression and browser revalidation. Time to response headers was 809 ms on the first connection and 244–286 ms across the seven subsequent requests. This sample cannot separate connection setup, network transit and edge processing.

The local comparison alternated the previous and updated static builds with the same 240 ms server delay per request and Brotli compression. Each cell shows a three-run mobile Lighthouse 13.8.0 median in milliseconds, with the previous version first. Production effect awaits deployment.

| Route | Speed Index | First Contentful Paint | Largest Contentful Paint |
| --- | ---: | ---: | ---: |
| Home | 1739 → 1406 | 1396 → 1035 | 1696 → 1769 |
| Privacy | 1850 → 1168 | 1398 → 1013 | 2122 → 1838 |

Layout shift stayed at zero. Inlining styles added about 17 KiB to Home HTML and 13 KiB to Privacy HTML. Total cold transfer fell by about 1 KiB and 3 KiB respectively. Repeat visits can transfer more HTML because the theme no longer has a separate browser cache entry. Recheck homepage LCP alongside Speed Index on production. Local Wrangler checks confirmed seven-day caching for the two brand fonts and unchanged document revalidation, CSP and HSTS.

## Astro 7.5.2 Speed Index investigation, 17 December 2026

Lighthouse 13.8.0 with Chromium 153, simulated mobile, three runs per page and build. Times are median Speed Index in milliseconds. Compare versions within each environment.

| Page | Live 7.1.4 | Live 7.5.2 | Live 7.5.2 repeat | Local 7.1.4 | Local 7.5.2 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 3003 | 3485 | 3425 | 1713 | 1715 |
| Privacy | 2668 | 3241 | 3031 | 1717 | 1713 |

In the first live comparison, the HTML finished arriving 397 ms later on Home and 200 ms later on Privacy. Observed first contentful paint shifted by 345 ms and 346 ms respectively. Both pages requested the same stylesheets and fonts at unchanged decoded sizes. The repeat on the unchanged deployment remained slower than the baseline.

Alternating the two static builds on one local server with a 100 ms delay per response did not reproduce the slowdown. The earlier build used the CI Turnstile test key. The newer build included the footer year correction. The local comparison excludes production network conditions and Cloudflare processing. The live timings alone cannot isolate the cause. Keep the current rendering and security settings.

## PageSpeed Insights follow-up, 23 September 2026

The [production homepage report](https://pagespeed.web.dev/analysis/https-tiadecors-com/88222xwonk?form_factor=mobile) predates the local changes below. Lighthouse 13.5.0 used a single initial-load run with Slow 4G mobile throttling; the desktop run used custom throttling. Neither view had field data.

| Mode    | Performance | Accessibility | Best Practices | SEO |   FCP |   LCP |    TBT | CLS |
| ------- | ----------: | ------------: | -------------: | --: | ----: | ----: | -----: | --: |
| Mobile  |          81 |            92 |             96 | 100 | 2.0 s | 4.4 s |  30 ms |   0 |
| Desktop |          77 |            92 |            100 | 100 | 0.5 s | 1.2 s | 450 ms |   0 |

Mobile LCP was the first hero image. Lighthouse attributed 2,040 ms of its LCP to element render delay, while its resource load took 120 ms. It estimated 280 ms savings from render-blocking CSS and 40 ms from icon-font display. The desktop report found 2.1 s of main-thread work, including 757 ms script evaluation and 711 ms style/layout. Its longest task was attributed to the legacy jQuery stack. These are one-run diagnostics, not proof of the effect of any proposed change.

The icon subset uses `font-display: swap`, and the noninitial hero image has low fetch priority. The homepage's icon-only service/team links have names, and decorative section labels are paragraphs rather than skipped heading levels. The full verification and release build passed. These changes were subsequently committed; the live follow-up report below was generated after that commit.

## Mobile follow-up report, 23 September 2026

The owner's [later production report](https://pagespeed.web.dev/analysis/https-tiadecors-com/wi0a75qx4p?form_factor=mobile) records 93 performance, 97 accessibility, 96 Best Practices, and 100 SEO. Its mobile lab metrics are 1.5 s FCP, 3.2 s LCP, 20 ms TBT, and zero CLS. The desktop view scored 100 performance. This is another single run with no field data, so the score change is not a controlled measurement of the previous changes.

The mobile LCP element remains the first hero image. Its insight shows 420 ms resource load delay, 80 ms load duration, and 240 ms render delay. Lighthouse estimated 450 ms for render-blocking requests, including `swiper.min.css` (5.2 KiB), and 94 KiB for image delivery. The largest image opportunity is the below-fold `about-img-1` WebP (86.1 KiB transferred in that run).

The next local revision defers the homepage Swiper CSS while keeping first-slide layout in the critical stylesheet. It also requests quality 60 for `about-img-1`: the generated 809 px WebP falls from 88,148 to 58,134 bytes. Build and browser interaction checks pass; the production score for this revision remains unmeasured.

## Mobile report after the Swiper CSS and image changes, 23 September 2026

The owner's [new production report](https://pagespeed.web.dev/analysis/https-tiadecors-com/hmli0f91v3?form_factor=mobile) scores 83 performance, 97 accessibility, 96 Best Practices and 100 SEO. Mobile FCP is 1.5 s, LCP 4.5 s, TBT 30 ms and CLS zero. A [repeat run](https://pagespeed.web.dev/analysis/https-tiadecors-com/tf0nklej7e?form_factor=mobile) scored 82, with 2.0 s FCP, 4.2 s LCP, zero TBT and zero CLS. Both are single lab runs without CrUX field data. The earlier 93 score was also one run, so these results do not isolate the effect of the committed changes.

The first hero image remains the LCP element. Its reported render delay is 1,180 ms in the owner's report and 1,990 ms in the repeat; image load delay/duration are 50/50 ms and 150/150 ms respectively. The image-delivery opportunity fell from 94 KiB in the previous report to 31 KiB, and `swiper.min.css` no longer appears among render-blocking styles. The remaining reported render-blocking styles are the Astro layout CSS, Bootstrap and brand fonts. This points to paint timing rather than image transfer as the next area to investigate, but the report does not prove which operation causes the delay.

A local follow-up lets the first mobile hero image decode and receive a paint opportunity before initializing Swiper's fade effect. The unthrottled, three-run local homepage audit measured 128 ms median LCP before and after this change; it cannot establish a Lighthouse score gain. The built interaction audit passes. Recheck throttled mobile LCP after publication before calling PERF-003 complete.

## Mobile report after hero paint change, 23 September 2026

The owner's [next production report](https://pagespeed.web.dev/analysis/https-tiadecors-com/uma2u8z6o0?form_factor=mobile) scored 68 performance: FCP 1.7 s, LCP 3.4 s, TBT 1,010 ms, CLS zero and Speed Index 3.0 s. The hero LCP improved from the prior 4.2–4.5 s runs, while the score fell because blocking time rose sharply. Its 18 long tasks included a 500 ms task attributed to jQuery, plus work attributed to GSAP, Bootstrap and Swiper. A [repeat production run](https://pagespeed.web.dev/analysis/https-tiadecors-com/dqokdznzu1?form_factor=mobile) scored 90: FCP 1.5 s, LCP 3.5 s, TBT zero, CLS zero and Speed Index 1.5 s. The large TBT swing between same-day runs shows lab variance; neither score alone demonstrates a consistent regression from the hero paint change. Both reports had no field data.

The homepage has no Bootstrap `data-bs-*` controls, yet loaded its 80,377-byte JavaScript bundle (about 23 KiB gzipped). A local route-specific change omits that bundle from `/` while preserving it on FAQ and other routes that use Bootstrap behavior. The built homepage now loads 10 legacy scripts totaling 402,055 source bytes, down from 11 totaling 482,432; desktop/mobile interaction and script-route audits pass. This reduction is not yet reflected in production PageSpeed data. LCP remains above the 2.5 s target in both new reports; render-blocking CSS and remaining legacy JavaScript are still candidates for measured follow-up.

## Mobile report after removing homepage Bootstrap JavaScript, 23 September 2026

The owner's [post-commit report](https://pagespeed.web.dev/analysis/https-tiadecors-com/120qprlkjh?form_factor=mobile) scores 84 performance, 97 accessibility, 96 Best Practices and 100 SEO. Mobile FCP is 2.0 s, LCP 4.0 s, TBT 10 ms, CLS zero and Speed Index 4.3 s. Bootstrap JavaScript is absent from the built homepage. Blocking time is low in this run, while the first hero image remains the LCP element with 2,060 ms element render delay. Lighthouse lists the Astro layout CSS (32.2 KiB, 1,350 ms) and Bootstrap CSS (33.0 KiB, 1,500 ms) among render-blocking requests. As with prior reports, this is a single lab run without field data; the score difference does not isolate the Bootstrap JavaScript change.

A local CSS follow-up uses a homepage stylesheet without sector-specific `home-2` through `home-9` rules. Its built gzip size is 19,092 bytes, compared with 30,780 bytes for the full main stylesheet; other routes keep the full stylesheet. The 390px hero visual check and built desktop/mobile interaction audit pass. Production LCP and score for this revision remain unmeasured.

## Mobile report after the homepage CSS split, 23 September 2026

The owner's [new post-commit report](https://pagespeed.web.dev/analysis/https-tiadecors-com/ekbtb7getc?form_factor=mobile) scores 86 performance, 97 accessibility, 100 Best Practices and 100 SEO. Mobile FCP is 1.5 s, LCP 3.7 s, TBT 210 ms, CLS zero and Speed Index 2.4 s. The smaller `homepage.BoRVtRQa.css` is live: Lighthouse records 20.3 KiB transferred in 750 ms, versus 32.2 KiB in 1,350 ms for the previous Astro layout stylesheet. The reported hero render delay fell from 2,060 to 640 ms. These are separate single-run lab measurements, so their differences are consistent with an improvement but do not prove causality. There is still no field data.

The current report lists `brand-fonts.css` as a 1.1 KiB, 150 ms render-blocking request, alongside the homepage and Bootstrap stylesheets. A local follow-up inlines those existing font-face rules in the homepage HTML and keeps the external stylesheet on other routes. Built HTML confirms the homepage no longer requests `brand-fonts.css`; desktop/mobile interaction checks pass. Production impact is not measured yet. The five reported long tasks still include jQuery and GSAP; avoid attributing their variable blocking time to the CSS change.

Captured 22 September 2026 against `https://tiadecors.com`, before the blog-image and mobile-homepage changes in this batch were deployed.

## Method

- `npm run audit:performance` using the repository's Playwright Chromium.
- Mobile/touch emulation at 390 × 844 CSS pixels, device scale factor 1.
- Three cold browser contexts per URL; table values are medians.
- No CPU or network throttling. LCP and CLS use browser Performance APIs; blocking time sums the portion of observed long tasks over 50 ms.
- This is a repeatable lab diagnostic. It does not provide 75th-percentile field LCP, INP or CLS.

## Results

| URL                                               |  TTFB |    FCP |    LCP | CLS | Long-task blocking | Resources |  Transfer |
| ------------------------------------------------- | ----: | -----: | -----: | --: | -----------------: | --------: | --------: |
| `/`                                               | 83 ms | 332 ms | 348 ms |   0 |               0 ms |        58 | 1,640 KiB |
| `/blog/transforming-spaces-into-dream-dwellings/` | 47 ms | 164 ms | 184 ms |   0 |               0 ms |        17 | 1,085 KiB |
| `/contact`                                        | 49 ms | 148 ms | 176 ms |   0 |               0 ms |        17 | 1,119 KiB |

The dominant shared transfers were Font Awesome: `fa-regular-400.woff2` (350 KiB), `fa-solid-900.woff2` (297 KiB), `fa-brands-400.woff2` (103 KiB), plus `fontawesome.min.css` (87 KiB). The homepage also ships 58 resources and the built interaction audit records 11 legacy scripts totalling 481,645 bytes.

## Post-deployment comparison

Repeated on 23 September 2026 with the same mobile lab settings after the Font Awesome subset deployment.

| URL                                               |   LCP | CLS | Long-task blocking | Resources | Transfer | Transfer change |
| ------------------------------------------------- | ----: | --: | -----------------: | --------: | -------: | --------------: |
| `/`                                               | 192ms |   0 |                0ms |        58 |  810 KiB | -830 KiB (-51%) |
| `/blog/transforming-spaces-into-dream-dwellings/` | 204ms |   0 |                0ms |        17 |  271 KiB | -814 KiB (-75%) |
| `/contact`                                        | 172ms |   0 |                0ms |        17 |  289 KiB | -830 KiB (-74%) |

## Decisions and next measurements

1. The 26-glyph Font Awesome subset is deployed and accounts for the dominant measured transfer reduction. Keep the source-glyph audit when adding icons.
2. The remaining largest known frontend cost is the homepage's 11 legacy scripts totalling 481,645 bytes; change them only with route-specific visual and interaction verification.
3. Add field monitoring or check CrUX/PageSpeed when enough traffic data exists. Lab blocking time is only a diagnostic proxy; it is not INP.

Google's current guidance defines good field performance as LCP at or below 2.5 seconds, INP at or below 200 ms and CLS at or below 0.1. See [Web Vitals](https://web.dev/articles/vitals).
