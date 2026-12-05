# Implementation status

Verified snapshot at main 76b4a7844a5d742aaf99dd359c01ea4dd78cb364. “Implemented” means code plus the stated checks, not universal device/source coverage.

| Capability | Status | Evidence / remaining work |
|---|---|---|
| Permanent Pages hosting | Implemented and verified | Latest run 44280465545 success; public /, privacy/, credits/ return 200 at handoff. Prior deployed mobile Chromium map smoke passed. |
| Map, camera, markers, themes | Implemented and browser-verified within limits | MapLibre live features, selected/grouped pins, pixel/classic, dark/nature, flat/tilted. Physical Android/iOS still pending. |
| GPS startup | Implemented; simulated browser/controller verified | Neutral start, fresh fixes, example-area fallback, manual/shared precedence, cancellation. Real outdoor/device tests pending. |
| City/place and natural text search | Implemented; partial data coverage | Submitted geocoding and rule-based discovery routing; no exhaustive directory. |
| Categories/cuisines/radius | Implemented; latest coverage repair deployed | Map parser now retains food courts, more stays/nature/activities/attractions already supported elsewhere. Regression suite expanded. |
| Recommendation/Surprise logic | Implemented with tests | Nearby/category/interests ranking and canonical rotation; not verified popularity, price or suitability. |
| Place photos/details | Partially implemented/data-dependent | Linked licensed sources and provenance; real photos may be unavailable for a venue. Graceful fallback/inspiration labels. |
| Local saved places/visits/trips/journal | Implemented with browser/test evidence | Creation, initial stop, reorder, planned days, memory, reload and map itinerary; no cloud sync. |
| Backup/import/delete/recovery | Implemented and verified | Versioned/bounded export, merge preview, invalid import rejection, rollback, private-key exclusion; mobile/desktop Chromium tests. |
| Profiles/interests | Local implemented; account portion prepared | Explicit guest themes/interests work; Supabase account config and live verification absent. |
| Google/Facebook login/history | UI and client/schema prepared, externally unverified | Requires real Supabase and provider setup, RLS/consent/retention/deletion tests. Not active production login certification. |
| Privacy, credits and support | Implemented public web pages | Private account-deletion channel still needed before connected-account launch. |
| Onboarding/accessibility | Partial | Skippable visual choices, focus/safe-area/reduced-motion/empty/loading states; assistive-tech and physical-device acceptance incomplete. |
| Fog/mystery/badges/three-stop ideas | Implemented as optional local features | Approximate suggestions, not a route engine or verified family suitability. |
| Opening status, reliable budget/ratings | Not implemented as verified data | Raw mapped hours may exist. Do not present them as live open-now or reliable cost/rating. |
| Native apps/offline/cloud trip sync/collaboration | Not implemented | Later phases 5–6. Web manifest alone is not offline or store apps. |

## Phase state

1. Permanent website: complete.
2. Reliable discovery: **complete for web implementation** (uncommitted locally; physical phone GPS checks continue in Phase 4). Taxonomy aligned across map/Overpass/detail matcher/phrase search, Overpass timeout/cooldown/targeted auto-fetch fixed, inline retry & coverage diagnostics added, and `docs/PROVIDER_CAPACITY_STRATEGY.md` written.
3. Real accounts/privacy: pending external service setup and tests.
4. Web acceptance: pending physical-device, accessibility, and security review.
5. Sync/offline: future design/implementation.
6. Android/iOS: future React Native/Expo implementation/store releases.

The repository is not certified ready for broad public launch. The user still expects discovery reliability and simple visual place selection to improve.
