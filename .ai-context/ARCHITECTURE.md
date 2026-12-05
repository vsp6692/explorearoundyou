# Architecture and contracts

## Current runtime

Static-export Next.js App Router application. No application API routes, running Next server, places backend or native project. Next.js 16.4.6, React/React DOM 19.3.1, MapLibre GL JS 6.18.0, TypeScript 7.0.2, Tailwind 4.3.5 and Supabase JS 2.109.0 were read from installed packages during handoff. Several package.json ranges say `latest`; package-lock.json pins the installation. Do not upgrade dependencies incidentally.

`app/page.tsx` renders client `TravelApp`. Root routes are `/`, `/privacy/`, `/credits/`, manifest and generated not-found. Explore/Map/My Trips/Journal/Profile plus collections/saved views are client state/query views inside the root, not independent Next routes. Shared place query links take precedence over ordinary navigation.

## Responsibilities

| Area | Source |
|---|---|
| Shell/navigation, shared account/trip state, save-to-trip dialog | components/TravelApp.tsx |
| Search, location, filters, discovery pools, selections, UI orchestration | components/Explorer.tsx |
| MapLibre lifecycle, worker, POI extraction, markers/clusters, itinerary | components/WorldMap.tsx |
| Main cards/details/photo UI | DiscoveryCards, PlaceCard, PlacePhoto, DeferredPlacePhoto |
| Trip creation/edit/order/day assignment/photos | TripScreens, TripCover, useTrips |
| Journal and collections | JournalScreen, HomeScreen, JourneyPanel |
| Accounts/interests | useAccount, AccountPanel, ThemePreferences |
| Backup/recovery/delete | DeviceDataPanel, lib/device-data.ts |
| Recovery boundaries | ScreenBoundary and app/error.tsx |
| Design tokens/styles | app/foundation.css, app-design.css and layered screen CSS |

State is React hooks/refs, bounded module-memory caches and browser localStorage; no global state library. The map stays mounted between shell tabs. Area center, camera destination and known device GPS origin have distinct purposes. Do not conflate them when calculating distances or changing views.

## Data providers

- MapLibre renders OpenFreeMap Liberty vector style/tiles by default. `prepare-map-style.ts` suppresses provider POI symbols while retaining POI source availability; map-theme modifies style layers for nature/dark/pixel variants. 3D means tilted/extruded buildings, not verified photorealistic terrain.
- `lib/places.ts`: submitted bounded Overpass queries over named nodes/ways/relations; fallback endpoints maps.mail.ru then overpass-api.de; 8.5-second client attempt timeout each. Server query timeout 20 seconds. Parse at most 15,000 raw elements; keep up to 1,500 nearby sorted places. Ten-minute cache with at most 30 keys. Coverage is not exhaustive; polygon centers are approximate.
- `lib/geocoding.ts`: shared submitted-search/place-lookup queue, starts at least 1.1 seconds apart per browser tab; 15-minute/50-key memory cache. Default Nominatim-compatible service. No autocomplete or aggregate application-wide quota enforcement.
- `discovery-search.ts`, `search-intent.ts`, `cuisines.ts`, `discovery-categories.ts`: rule-based local interpretation, narrow category phrases versus named cities/venues, explicit OSM cuisines. Unsupported price/mood/suitability remains unverified.
- `discovery-pool.ts`, `interests.ts`, `discovery-engagement.ts`: merge richer records, canonical dedup, category/distance/interests ordering and Surprise rotation.
- `place-details.ts`: direct OSM reference or conservative name/category/distance match, linked Wikidata details; partial results cached more briefly.
- `nearby-photos.ts`, `photos.ts`, `default-photo-places.ts`: exact article/entity/photo linkage and licensed Commons metadata; a small attributed real Chennai landmark snapshot only within its actual radius. Missing photos do not become invented venue images. Decorative trip covers are labelled inspiration.

## Framework-independent contracts

`Place` in lib/places.ts includes id/name/lat/lon/category/kind/distance with optional description, source, address, hours, website, cuisine, photoTitle, OSM reference and Wikidata ID. Base categories remain Food, Stays, Beaches, Parks, Attractions, Shopping, Fun; visible UI categories can project/filter these. Preserve existing IDs and provenance through saves.

`TripInput`/`Trip` in lib/trips.ts: name/destination/startDate/endDate/travellers/cover; id/createdAt/bookmarked; ordered Place[]; optional stopDays mapping place IDs to valid dates; memories with id/text/createdAt. Limits: 100 trips, 100 stops and 100 notes per trip. Existing keys/array order remain compatible.

Local keys: explorearoundyou-trips, -saved, -visits, -interests, -theme, -style, -mist, -welcome, plus owner-scoped `explorearoundyou-interest-themes:*`. Device data is origin-bound. `lib/device-data.ts` defines version-1 normalized JSON backup (10 MB maximum), previewed merge, expected-snapshot check, allowlisted raw recovery and before-image transaction journal. Recent journals block recovery for ten seconds. This is not a transactional multi-tab database. Account sessions/cloud history are excluded from export/delete.

## Optional backend contract (prepared, not connected)

`lib/account.ts` creates Supabase client only when browser-public build configuration exists. PKCE flow, persisted sessions, auto refresh. `useAccount` manages profile, explicit interests, consent and normalized history. No cloud trip tables or photo storage bucket.

- `supabase/schema.sql`: explorer_profiles keyed by auth.users UUID with cascade deletion; display_name, history_enabled=false, validated interests array (up to seven base categories).
- explorer_searches: UUID id, owner profile FK, 1–200-character query, optional base category, created_at; owner/time index.
- RLS: users read/insert/update their own profile, read recent own history and delete own history. Direct client history inserts are not granted.
- `record_explorer_search(search_query text, search_category text default null)` RPC: derives auth.uid(), locks profile, checks consent, inserts and trims owner history to 100/recent 90 days. Daily Cron still needed to purge inactive expired records physically.
- `supabase/migrations/002_profile_interests.sql` upgrades older installations. Fresh schema includes it. Owner must configure/apply and verify before enabling real login.

## Hosting

`next.config.ts`: output export, trailingSlash, build-time basePath. `lib/app-path.ts` reads NEXT_PUBLIC_BASE_PATH; local root defaults empty, Pages builds `/explorearoundyou`. Worker, image URLs, links, manifest and OAuth return use the prefix. scripts/prepare-map.mjs copies worker/license before dev/build. scripts/serve.mjs serves out with optional prefix for local QA.

.github/workflows/pages.yml: Node 22/npm ci, tests at root prefix, typecheck, Pages-prefix build/export check, artifact upload and GitHub OIDC Pages deployment. Main pushes publish; PRs validate only. No production secrets required for guest mode. Future shared API/React Native monorepo extraction is a proposal, not installed architecture; consult ARCHITECTURE_PROPOSAL.md and MOBILE_READINESS.md.
