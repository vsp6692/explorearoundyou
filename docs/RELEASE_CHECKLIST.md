# Web Public-Release Acceptance Checklist (Phase 4)

Updated 5 December 2026. Separates automated/browser-verified evidence from external owner/device checks required before broad public promotion.

## 1. Automated & Build Quality
- [x] Unit & contract suites pass (`npm test` — all scripted suites including Phase 2 reliability, sharing, Mapbox Search Box, cloud sync/merge, and device-data safety).
- [x] TypeScript strict check passes (`npm run typecheck`).
- [x] Prefixed GitHub Pages static export builds cleanly with zero warnings (`NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run build`).
- [x] Static export validator passes (`npm run test:export`: entrypoint assets, MapLibre worker, manifest, bundled images, Privacy/Credits routes).
- [x] Production dependency audit reports **0 vulnerabilities** (`npm audit --omit=dev`).

## 2. Discovery, Maps & Sharing (Desktop `1280×800` & Mobile `390×844` Browser QA)
- [x] Interactive MapLibre map renders with zero page/console exceptions and zero horizontal overflow.
- [x] Always-visible pill search bar with Mapbox instant autocomplete, forward POI search, recent searches, and Nominatim fallback.
- [x] Readable, non-overlapping labeled pins and zoom-adaptive clusters; clicking a cluster zooms in smoothly.
- [x] Dropped pin resolves real street/place name (when Mapbox token configured) with Directions, Copy coordinates, Share, and Explore around pin.
- [x] Place, Area (`?area=...`), and Trip (`?trip=...` with one-tap `Save trip`) sharing links round-trip cleanly with strict coordinate/length validation.
- [x] OpenGraph & Twitter preview metadata configured with `metadataBase`.
- [x] Service worker offline app-shell caching and honest offline banner implemented without bulk-caching third-party map tiles.

## 3. Accessibility & UX Guardrails
- [x] Skip-to-content link, `main` landmark, `nav` landmarks with `aria-label`, `aria-pressed` / `aria-expanded` / `aria-current` states, modal focus trap (`Add to My Trips`), Escape dismissal, and `prefers-reduced-motion` support.
- [x] No fabricated ratings, prices, live open/closed claims, or unverified venue photos.
- [ ] **Manual Assistive-Tech Pass (Owner):** Complete VoiceOver (iOS/macOS) and TalkBack (Android) screen-reader walkthroughs on physical devices.

## 4. Security, Privacy & Infrastructure
- [x] Zero secrets/tokens in tracked files or documentation (`.env.local` gitignored; Actions uses repository variables).
- [x] Local backup/merge/recovery/deletion covers trips, saved places, visits, interests, preferences, and recent searches.
- [x] Privacy (`app/privacy/page.tsx`) and Credits (`app/credits/page.tsx`) disclose OpenFreeMap, Mapbox Search (when configured), Nominatim, Overpass, and Wikimedia with licenses.
- [x] Tier 1 stateless edge proxy (`edge-proxy/worker.js`) ready for shared caching before scaling traffic.
- [ ] **Owner Action (Mapbox):** Restrict `NEXT_PUBLIC_MAPBOX_TOKEN` by allowed URLs in Mapbox dashboard and add it to GitHub Actions Variables.
- [ ] **Owner Action (Phase 3 Accounts):** Provision Supabase project, apply `schema.sql` + `002` + `003` migrations, configure Google/Facebook OAuth, verify live two-account RLS, and schedule `purge_expired_search_history()`.

## 5. Physical Device Acceptance
- [ ] **Physical iPhone (Safari) & Android (Chrome):** Verify real outdoor GPS prompt/denial/accuracy/timeout, pinch/pan touch gestures, safe-area insets, cellular network reconnection, and PWA Add-to-Home-Screen launch.
