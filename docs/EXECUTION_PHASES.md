# Remaining work, in execution order

> Current handoff: `../.ai-context/HANDOFF.md`. Phase 1 is complete; Phase 2 software reliability, coverage diagnostics, retry/fallback recovery, and provider capacity strategy are complete (pending commit/push to Pages and physical-phone GPS acceptance in Phase 4). Phase 3 (external Supabase/OAuth setup) or Phase 4 (web public-release acceptance) is next.

Updated 5 December 2026. Work through one phase at a time. Preserve guest access and existing device data. A completed build alone does not satisfy a phase.

## Phase 1 — Permanent public website (completed)

- Diagnose the failed Pages workflow, activate the approved GitHub Actions publishing source and publish the verified static export.
- Check HTTPS entrypoint, prefixed JS/CSS, MapLibre worker, manifest, bundled photos, privacy and credits routes.
- Check the deployed map and discovery interaction; document provider or physical-device verification limits.
- Exit: successful deploy and reachable permanent URL with functioning core assets/map.

Evidence: run 44237420619 passed build, all tests and export validation, then failed in configure-pages with “Get Pages site failed / Not Found”. Public repository metadata subsequently changed to has_pages=true. Triggering a fresh run will determine whether activation resolved the failure. If settings still block deployment, repository administrator access is required; do not request passwords in chat.

Completion evidence: deployment run 44280081242 succeeded. The public entrypoint, worker, manifest, bundled photo, privacy and credits returned HTTP 200. Live headless mobile Chromium rendered 292 map features at zoom 15, with no page exceptions, failed own-host assets or horizontal overflow. Physical-device acceptance remains in Phase 4.

## Phase 2 — Reliable discovery (completed for web implementation; physical phone GPS checks continue in Phase 4)

- Validate current-location startup, denial/timeout recovery, manual city precedence and stale-request cancellation on phones.
- Recheck city versus nearby search routing, cuisine/category filters, recommendation distance and repeat-free Surprise Me.
- Improve coverage diagnostics, provider failure/retry states, caching and photo/detail fallbacks without inventing ratings or images.
- Define supported provider capacity and aggregate request-budget strategy before significant traffic. GitHub Pages cannot host a server proxy.
- Exit: reproducible nearby discovery and useful recovery for failed/missing provider data across representative areas.

Completion evidence (2026-12-05):
- Aligned taxonomy across Overpass selectors, Overpass parser (`historic` tag preserved as `kind`), map vector-tile parser, `matchPlaceRecord` detail matching, `discovery-categories`, and `discovery-search` (`nature`, `adventure`, and cuisine + radius phrases).
- Fixed Overpass per-endpoint timeout error leakage (no raw `AbortError`), added 90 s failing-endpoint cooldown ordering, cache-bypassing manual `refresh`, and truthful network error messages.
- Replaced unconditional auto-Overpass firing on default `Everything` view with targeted auto-triggering (explicit cuisine, submitted discovery phrases, or sparse `< 6` non-`Everything` categories), eliminating startup 504 banners while keeping loaded OpenFreeMap POIs + Wikimedia landmarks immediate.
- Added transparent coverage labels (`map places` vs `places (map + online)`), inline `Retry` buttons inside `.discovery-error`, empty-state `Search wider area` action, Surprise Me empty-filter guidance, truthful `PlaceCard` timeout/match status, `PlacePhoto` retry fix for preloaded photos, and non-sticky `attemptedPhotos` tracking.
- Documented provider capacity and Tier 0/1/2 request-budget strategy in `docs/PROVIDER_CAPACITY_STRATEGY.md`.
- Verified all 25 scripted suites (`npm test`), `npm run typecheck`, `NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run build`, `npm run test:export`, and live Orca browser QA across Chennai and Lisbon at desktop and mobile (`390×844`, zero console errors, zero horizontal overflow). Physical Android/iPhone GPS acceptance remains in Phase 4.

## Phase 3 — Real accounts and privacy (code & SQL migration complete; external Supabase/OAuth activation pending owner credentials)

- Configure the owner's Supabase project and apply reviewed schema/migrations (`supabase/schema.sql`, `002_profile_interests.sql`, and new `003_cloud_sync_and_deletion.sql`).
- Connect Google and Facebook; verify success, cancellation, refresh, sign-out and separate-user access.
- Verify optional interest/history persistence, consent, history deletion, retention scheduling (`purge_expired_search_history()`) and the in-app private identity-deletion request (`request_account_deletion()`).
- Exit: real provider and two-account authorization tests pass. Guest access remains available.
- Dependency: owner-controlled Supabase/Google/Facebook configuration. Existing prepared login/deletion/sync code is not active cloud login until credentials are provided.

## Phase 4 — Web public-release acceptance (automated, browser, edge-proxy & checklist complete; physical phone & VoiceOver/TalkBack pending)

- Added stateless Tier 1 Cloudflare Worker edge proxy (`edge-proxy/worker.js`, `wrangler.toml`, `README.md`) per `docs/PROVIDER_CAPACITY_STRATEGY.md`.
- Verified 0 production dependency vulnerabilities (`npm audit --omit=dev`), zero console errors, zero horizontal overflow across Explore/My Trips/Journal/Profile at desktop (`1280×800`) and mobile (`390×844`), and updated Privacy/Credits disclosures.
- Recorded full acceptance matrix in `docs/RELEASE_CHECKLIST.md`.
- Remaining owner/hardware acceptance: physical Android/iPhone GPS/touch/network checks and manual VoiceOver/TalkBack walkthroughs.

## Phase 5 — Connected trips and offline travel (web & shared sync engine implemented and unit-tested; live cloud sync awaits Phase 3 Supabase activation)

- Added `supabase/migrations/003_cloud_sync_and_deletion.sql` (`explorer_trips`, `explorer_saved_places`, `explorer_visits` with strict per-user RLS).
- Implemented shared conflict-safe merge & offline queue engine in `lib/cloud-sync.ts` (`mergeSyncedTrips`, `mergeSyncedPlaces`, `mergeSyncedVisits`, `syncWithSupabase`) + `tests/cloud-sync.cjs`.
- Implemented license-compliant app-shell Service Worker (`public/sw.js`), live `OfflineBanner`, and `CloudSyncPanel` in Profile. Never bulk-caches third-party map tiles.

## Phase 6 — Android and iOS (shared-logic React Native/Expo app scaffolded and wired; native device builds & store signing pending owner Xcode/Android/store accounts)

- Created native React Native / Expo workspace under `mobile/` (`App.tsx`, `ExploreScreen`, `TripsScreen`, `ProfileScreen`, `storage.ts`, `theme.ts`, `metro.config.js`, `app.json`, `README.md`) directly importing shared TypeScript logic from `../lib/` with no WebView wrapper.
- Configured native `expo-location` permissions, native `Share`, deep linking (`explorearoundyou://` + universal links), `expo-secure-store` session adapter, and AsyncStorage persistence.
- Remaining external steps: `cd mobile && npm install`, physical iPhone/Android builds via EAS/Xcode/Android Studio, signing, and Apple App Store / Google Play submissions.

Current completed foundation: all **28** scripted suites, local backup/import/recovery/deletion, error boundaries, privacy/credits pages, prefixed static hosting, Mapbox Search Box Super Search + Overpass/Nominatim fallback, luminous Google Maps-clean light theme & place/area/trip sharing, Tier 1 edge proxy worker, license-compliant offline PWA shell, conflict-safe cloud sync engine & RLS migration, and the shared-logic React Native/Expo `mobile/` workspace.
