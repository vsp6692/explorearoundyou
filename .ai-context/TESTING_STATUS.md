# Testing and validation evidence

## Latest Phase 2 validation (2026-12-05)

Executed successfully after Phase 2 + UI/sharing polish: `npm test` (**26 scripted suites**, including new `tests/phase2-reliability.cjs` and `tests/sharing-features.cjs`), `npm run typecheck`, `NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run build` (zero warnings), and `NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run test:export`.

- New `tests/sharing-features.cjs` covers `areaShareUrl`/`readSharedArea`, `tripShareUrl`/`readSharedTrip`/`tripShareText`, bounds/injection/empty rejection, private-token stripping, and `formatCoords`.
- Visual screenshot QA in Orca browser at desktop (`1280×800`) and mobile (`390×844`) verified clean Google Maps-style pill search bar, `Map layers & filters` popover, `PlaceCard` Directions/Save/Share row, shared area & shared trip URL flows (`Save trip` CTA), zero console errors, and zero horizontal overflow.

- New `tests/phase2-reliability.cjs` covers taxonomy alignment across `mapPlaceFromFeature` / `matchPlaceRecord` / `discovery-categories`, rural `village`/`municipality` address fallback, `historic` tag preservation in Overpass parsing, `nature`/`adventure`/cuisine+radius phrase search routing, 90 s failing-endpoint cooldown ordering, cache-bypassing `refresh=true`, and clean network error wrapping.
- Live provider probes observed real public Overpass capacity failures (`maps.mail.ru` HTTP 504, `overpass-api.de` HTTP 502/timeout), while OpenFreeMap, Nominatim, Wikipedia, Wikidata, and Wikimedia Commons returned HTTP 200.
- Live Orca browser QA against the built static export (`http://localhost:3002/explorearoundyou/`) across Chennai and Lisbon (desktop + mobile `390×844`): verified zero startup Overpass errors, non-repeating Surprise Me picks, `"nature in Lisbon"` routing to Lisbon + `Nature` (12 map places; 1,099 map places on reset), inline `Retry` button inside `.discovery-error`, empty-state `Show all places` + `Search wider area`, Surprise Me empty-filter toast, zero console errors, and zero mobile horizontal overflow (`scrollWidth === 390`).

## Last feature validation (before commit 76b4a78)

Executed successfully: `npm test` (24 scripted suites), `npm run typecheck`, `NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run build`, and `NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run test:export`. Earlier root-prefix build/export check also passed. These were observed command results, not inferred from UI.

24 suites listed in package.json cover places, search-intent, adventures, history, interests, map-theme, details, exploration, pixel-icons, discovery-details, discovery-pool, detail-repair, discovery-map, trips, nearby-photos, place-sources, discovery-engagement, map-style-preparation, preference-themes, recommendations, location, trip-cover, device-data and app-path. Most provider tests use controlled fetches; they do not prove real coverage or provider SLA.

- Coverage patch tests verify supported food-court/accommodation/nature/activity/attraction tile types.
- Device-data tests: bounded/versioned validation, merge preservation, private-key exclusion, stale preview, quota rollback, interrupted recovery, guarded writes and scoped deletion.
- Actual TripCover component is compiled with installed Next SWC and rendered through React server renderer. Installed TypeScript 7 package runtime is not a usable transpileModule substitute; use existing test convention.
- Export checker validates HTML asset paths, worker, bundled photos, information routes and manifest prefix. It checks files, not complete browser behavior.

## Browser evidence from implementation session

- Isolated local headless Chromium at 390×844 and 1440×844: backup download, preview/merge import, reload persistence, invalid import rejection, typed delete confirmation/scoped deletion, privacy/credits links; no page exceptions/overflow in checked views.
- Earlier local trip/GPS checks: empty/legacy trip cover, create/note/reload, simulated GPS success/denial/approximate fix, late GPS versus manual city, explicit shared location and near-me reacquisition. See docs/design/LOCATION_AND_TRIP_FIX_VALIDATION.md.
- Deployed Pages mobile Chromium after run 44280081242: map ready, 292 rendered features, zoom 15; no page exceptions, failed own-host assets or horizontal overflow. Coordinates simulated for the browser test. HTTP entrypoint, worker, manifest, example photo and information routes returned 200.
- Temporary QA harness under `/private/tmp/explore-release-qa.cjs` used Playwright installed in `/private/tmp/profile-qa`. These paths are session-local conveniences, not portable/repository dependencies or guaranteed available next time. No personal production data used.

## Reverified during documentation handoff

Public GitHub API confirms remote main equals 76b4a7844a5d742aaf99dd359c01ea4dd78cb364. Latest workflow run [44280465545](https://github.com/vsp6692/explorearoundyou/actions/runs/44280465545) completed **success** for that SHA. Prior run 44280081242 also success. Public root/privacy/credits returned HTTP 200. Feature tests/browser flows were **not rerun** during documentation-only preservation. No new test claim is made for changed Markdown.

## Unverified / remaining

- Physical Android/iPhone GPS, permissions, touch, network/WebGL and background lifecycle.
- Assistive technologies and full keyboard/focus audit; complete accessibility conformance.
- Live Google/Facebook success/cancel/refresh/signout, two-user RLS and real Cron retention.
- Production-security/dependency review and hosting-header constraints.
- Offline/reconnection, native builds, app-store signing/distribution and cloud trip conflicts (not implemented).
- Exhaustive venue/photo coverage or aggregate provider capacity.

`npm run test:db` requires disposable PostgreSQL tooling, or the documented PGlite alternative in docs/AUTH_SETUP.md. Do not run against an existing production database. No fresh database test or real Supabase deployment was performed in this handoff. Some older browser rechecks failed due to unavailable automation hosts; those failures were documented, not converted into passes.
