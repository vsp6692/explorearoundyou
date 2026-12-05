# START HERE — Explore Around You

Prepared 18 November 2026 and refreshed 5 December 2026 for portable AI continuation. This file is the current-state entry point; verify it against source/Git before acting. Supporting files are standard Markdown and require no model-specific tools.

## 1. Project and repository

A free, open-source, map-first travel discovery companion with real place photos when available, simple categories/cuisines, Surprise Me, local saved places/trips/journal and optional interests. User wants premium, warm, friendly mobile design and future native Android/iOS apps.

**Work in `/Users/satheesh/Work/explorearoundyou`, repository https://github.com/vsp6692/explorearoundyou.** The environment may open `/Users/satheesh/Work/profile-builder`; that is the separate personal portfolio and must not receive these exploration changes.

Live: **https://vsp6692.github.io/explorearoundyou/**. Public support/general privacy: repository GitHub Issues. Never post private location, journal, backup or account data in public issues.

## 2. Exact working state / stop point

- Branch: `main`.
- HEAD and tracked origin/main: **76b4a7844a5d742aaf99dd359c01ea4dd78cb364**.
- Latest commit: `Restore missing map discovery types and record live Pages verification`; author vsp6692. Public GitHub main matched this SHA during handoff.
- Working tree contains uncommitted implementations across **Phases 2–6** plus `.ai-context/` updates: Phase 2 reliability + `docs/PROVIDER_CAPACITY_STRATEGY.md`, Mapbox Search Box Super Search (`lib/mapbox-search.ts`, git-ignored `.env.local`), luminous Google Maps-clean light theme & place/area/trip sharing, Phase 3 SQL migration `supabase/migrations/003_cloud_sync_and_deletion.sql` & in-app private account deletion, Phase 4 `edge-proxy/` Cloudflare Worker & `docs/RELEASE_CHECKLIST.md`, Phase 5 license-compliant offline PWA (`public/sw.js`, `OfflineAndSyncPanel.tsx`) & conflict-safe `lib/cloud-sync.ts`, and Phase 6 React Native/Expo `mobile/` workspace reusing `../lib/`. Run `git status --short` for the authoritative list.
- **No commit or push has been made yet** so you can review or publish on command.
- Last completed product task: Full software implementation of **Phases 2–6**. Verified locally via all **28 scripted suites**, `tsc --noEmit`, prefixed Pages build/export (zero warnings, including `/sw.js`), `npm audit --omit=dev` (0 vulnerabilities), and live desktop (`1280×800`) + mobile (`390×844`) multi-tab browser QA.
- Next active phase: **Phase 3 (real accounts & privacy)** when owner-controlled Supabase/Google/Facebook configuration is ready, or **Phase 4 (web public-release acceptance: physical phones, assistive tech, security/dependency audit)** while guest exploration remains open.
- No server/tunnel is required for permanent hosting. Local preview server used for QA was stopped cleanly.

## 3. Architecture in one page

Next.js 16.4.6 App Router static export, React 19.3.1, TypeScript 7.0.2, Tailwind 4.3.5 and MapLibre 6.18.0. Single root TravelApp client shell; tab views Explore/Map/My Trips/Journal/Profile plus collections. Privacy/Credits are static routes. Hooks/refs, localStorage and bounded memory caches; no custom server API or global state dependency.

MapLibre + OpenFreeMap vector tiles, Overpass places, submitted Nominatim-compatible geocoding, linked Wikipedia/Wikidata/Commons photos/details. Exact licensed images only; source-dependent gaps remain. Rule-based natural text/cuisine parsing, no paid AI or Google Places integration. See ARCHITECTURE.md for contracts, provider caps and persistence.

Optional Supabase client/schema handles profile/interests and consented history; **real cloud project, Google/Facebook OAuth and authorization/retention/deletion procedures are not connected/verified**. No cloud trips, photo uploads, offline service worker or native app exists.

Pages build uses NEXT_PUBLIC_BASE_PATH=/explorearoundyou, trailingSlash and out export. lib/app-path.ts covers own assets, worker, share and OAuth return paths. Workflow tests/builds/publishes automatically from main. Browser-public configuration names only: NEXT_PUBLIC_BASE_PATH, NEXT_PUBLIC_MAP_STYLE, NEXT_PUBLIC_GEOCODER_URL, NEXT_PUBLIC_OVERPASS_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Never put service-role/provider secrets in browser variables or context.

## 4. What works / what is incomplete

Implemented with scripted/browser evidence: rendered interactive map, named search and categories/cuisines/radius, preference-aware discoveries and Surprise rotation, selected details/directions, licensed linked photos/fallbacks, themes, local saves/visits, trip create/edit/reorder/day assignment/map, journal notes, optional interests and backup/import/recovery/deletion. Recovery boundaries, privacy/source pages and public support links exist.

GPS now starts neutral, requests permission on first map, validates fresh fixes and cancels stale results. Failed initial GPS clearly labels Chennai as an example; selected city/shared links take precedence. Real-device acceptance remains pending. Map/photo/category coverage is not universal. Latest tile-parser fix retains food courts and additional stay/nature/attraction/activity types; it does not make search exhaustive.

Do not call the product fully launch-ready or all phases complete. No fake rating, price, popularity, quietness, family-suitability or opening-status claims. Three-stop ideas are approximate suggestions, not a pedestrian routing engine. 3D means building extrusions/tilt, not realistic terrain.

## 5. Decisions and constraints

Preserve existing features/data and incrementally repair; no rewrite. Keep dependencies/infrastructure small, no SaaS/payment/dashboard additions. Original no-auth instruction was superseded by explicit optional Google/Facebook/Supabase request; guest map remains open. Original game levels and premium UX stages are historical, not today's six execution phases.

Final native approach is **React Native/Expo**, sharing domain logic/contracts incrementally; older Capacitor/WebView proposal is superseded. No native implementation yet. MIT code license is separate from OSM/tiles/photo/text licenses. GitHub Pages and GitHub Issues were explicitly chosen by user. Commit attribution preference is vsp6692; no further history rewrite is currently requested.

Read AGENTS.md and relevant installed Next docs before feature changes. Preserve all existing local-storage keys. MapLibre positioning classes and POI-source availability must survive marker/style changes. Do not interpret a button or screen as proof its external integration works.

## 6. Known blockers

- Aggregate geocoder/provider limits are unresolved; caches/throttling are browser-local. Public services may fail or omit records. GitHub Pages cannot run a server proxy.
- Need representative-area discovery/photo validation and physical Android/iPhone GPS/touch/network acceptance.
- Need owner-controlled Supabase/Google/Facebook setup, real two-user authorization, consent/history/Cron and private identity-deletion channel. Public GitHub issues are not that private channel.
- Need accessibility assistive-tech and security/dependency/hosting-limit review.
- Cloud trip sync, offline data, collaboration, native apps/deep links/store releases are future work.
- LocalStorage is origin-isolated and not a full transaction database. Exports are private user data; backup imports merge only after review. Old-host data requires export on that origin and import on Pages.

## 7. Main files

- app/page.tsx, components/TravelApp.tsx, Explorer.tsx and WorldMap.tsx: shell/core map discovery.
- lib/places.ts, discovery-search.ts, discovery-categories.ts, discovery-pool.ts, interests.ts, discovery-engagement.ts: coverage/filter/ranking logic.
- lib/location.ts: fresh/cancelled GPS requests; lib/geocoding.ts: per-tab queue/cache.
- lib/photos.ts, nearby-photos.ts, place-details.ts, place-sources.ts: truthful details/media/source matching.
- lib/trips.ts, components/useTrips.ts, TripScreens.tsx, JournalScreen.tsx, TripCover.tsx: local travel records.
- lib/device-data.ts, DeviceDataPanel.tsx: normalized backup/raw recovery and write safety.
- lib/account.ts, useAccount.ts, supabase/schema.sql, migrations/002_profile_interests.sql: prepared account backend.
- next.config.ts, lib/app-path.ts, scripts/prepare-map.mjs, scripts/serve.mjs, .github/workflows/pages.yml: static host/worker/export.
- tests/, docs/AUTH_SETUP.md, docs/GITHUB_PAGES.md, docs/EXECUTION_PHASES.md and docs/WEB_RELEASE_STATUS.md: reproducible checks/operator steps.

## 8. Validation status

Executed on 5 December 2026 after Phases 2–6 implementation: all **28 scripted suites** (`npm test`, including `phase2-reliability`, `sharing-features`, `mapbox-search`, and `cloud-sync`), `npm run typecheck`, `NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run build` (zero warnings), `NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run test:export` (including `/sw.js`), and `npm audit --omit=dev` (**0 vulnerabilities**) passed.

Live desktop (`1280×800`) and mobile (`390×844`) Orca browser QA verified: Mapbox Search Box autocomplete/category/forward discovery (230+ Chennai places), non-overlapping labeled map pins, luminous Google Maps-clean light theme across Explore/My Trips/Journal/Profile, shared area & shared trip links (`Save trip`), `CloudSyncPanel` & offline readiness, zero console errors, and zero mobile horizontal overflow. External owner items remain clearly separated in `docs/RELEASE_CHECKLIST.md`: GitHub commit/push + `NEXT_PUBLIC_MAPBOX_TOKEN` Actions variable, Supabase/OAuth credentials, physical iOS/Android device QA, and App Store/Play Store builds/signing.

Physical Android/iPhone GPS, live OAuth/Supabase, assistive-tech conformance, and app-store readiness remain unverified. TESTING_STATUS.md separates evidence and gaps.

## 9. Next prioritized actions

1. Commit and push the Phase 2 fixes, `docs/PROVIDER_CAPACITY_STRATEGY.md`, and `.ai-context/` updates to `main` so GitHub Actions publishes them to Pages.
2. Execute **Phase 3 (real accounts & privacy)** with owner-controlled Supabase + Google/Facebook configuration, real two-account RLS tests, consent/retention Cron, and private identity-deletion channel.
3. Execute **Phase 4 (web public-release acceptance)**: physical Android/iPhone GPS/touch/safe-area checks, assistive-technology/contrast/keyboard audit, and security/dependency review.
4. Before promoting to broader traffic, implement **Tier 1 edge proxy + shared cache** per `docs/PROVIDER_CAPACITY_STRATEGY.md` so aggregate Nominatim/Overpass budgets are enforced server-side.
5. Only then design sync/offline (**Phase 5**) and React Native/Expo native apps (**Phase 6**).

**Exact recommended next development action:** commit and push Phase 2 to deploy to GitHub Pages, then proceed to Phase 3 (if Supabase/OAuth credentials are ready) or Phase 4 (accessibility, security/dependency audit, and physical-device QA).

## 10. Supporting context and maintenance

- PROJECT_OVERVIEW.md: vision, scope, profile-repo separation and requirement evolution.
- ARCHITECTURE.md: components, provider/API contracts, persistence/backend schema and hosting.
- DECISIONS.md: accepted/rejected directions and precedence.
- IMPLEMENTATION_STATUS.md: per-feature classification/current phases.
- SESSION_HISTORY.md: milestones, commits and recovery limits.
- FILE_CHANGES.md: recent implementation and this operation's documentation changes.
- ISSUES_AND_FIXES.md: root causes, repairs and remaining risks.
- TESTING_STATUS.md: executed evidence versus unverified behavior.
- NEXT_STEPS.md: commands, dependencies and prioritized work.

PROJECT_CONTEXT.md and the seven root audit reports preserve older history; conflicting initial-state sections are superseded by this verified snapshot and latest code. Old docs/design counts or tunnel URLs are historical. On future milestones refresh these files, evidence, decisions, unresolved blockers and this HANDOFF before ending the session. Never record credential values/private logs or personal user data in context.
