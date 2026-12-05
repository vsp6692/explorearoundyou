# Provider capacity and request-budget strategy

Updated 5 December 2026. Defines how Explore Around You stays within public open-data provider limits today on GitHub Pages, where browser-only controls stop working, and the upgrade path before promoting the site to broader traffic.

## 1. Current provider inventory and browser-side controls

Explore Around You currently runs as a static export on GitHub Pages (`NEXT_PUBLIC_BASE_PATH=/explorearoundyou`). Because GitHub Pages serves static files only and cannot run a server proxy, every rate limit and cache below is **per browser tab**, not application-wide.

| Provider | Role | Browser-side budget & cache implemented | Known public-service limit / failure mode |
|---|---|---|---|
| **OpenFreeMap** (`tiles.openfreemap.org`) | Vector map style, tiles, glyphs, and primary visible POI labels | Browser HTTP cache + MapLibre source tile reuse; no paid API key | Community-hosted tiles; subject to fair-use expectations and occasional tile latency |
| **Overpass API** (`maps.mail.ru`, `overpass-api.de`, or `NEXT_PUBLIC_OVERPASS_URL`) | Wider-area discovery and explicit OSM cuisine queries | No auto-query on default `Everything` view; auto-runs only for explicit cuisine selection, submitted discovery phrases, or sparse (`< 6`) non-`Everything` categories. 5 s UI cooldown, 10 min / 30-entry memory cache, 8.5 s per-endpoint timeout, 20 s overall cap, 90 s failing-endpoint cooldown | Public instances frequently return HTTP `502`/`504`/`429` or time out under global load (observed live on both `maps.mail.ru` and `overpass-api.de`). Loaded map POIs remain usable without Overpass |
| **Nominatim** (`nominatim.openstreetmap.org`, or `NEXT_PUBLIC_GEOCODER_URL`) | Submitted city/place search and unambiguous detail enrichment | Explicit form submission only (no autocomplete); shared serialized queue with >= 1.1 s spacing; 15 min / 50-entry memory cache; bypassed when explicit OSM/Wikidata IDs already exist | Strict OSMF policy: <= 1 req/s **across the entire application**, no heavy/bulk usage, and identifying User-Agent/Referer |
| **Wikipedia / Wikidata / Wikimedia Commons** | Nearby primary-coordinate landmarks, descriptions, and licensed `P18` / `imageinfo` thumbnails | Batched entity/imageinfo requests (`wbgetentities`, `prop=imageinfo`), 15 min bounded memory caches, strict license/attribution allowlist, no name-based photo scraping | Wikimedia API fair-use and rate limits; CDN image fetch failures fall back to honest placeholders with manual retry |

## 2. Why static hosting cannot enforce aggregate budgets

- **Nominatim's 1 req/s limit is global across all users**, not per browser tab. Two concurrent users submitting searches or opening uncached map-only place details at the same second can exceed public Nominatim policy from the shared GitHub Pages origin.
- **Public Overpass capacity is unguaranteed.** Even with sparse-only auto-triggering and endpoint cooldowns, public mirrors can reject every query during peak load.
- **No shared cache exists between visitors.** Two people opening Chennai or Lisbon independently repeat the same Overpass, Nominatim, and Wikimedia requests.

## 3. Supported traffic tiers and upgrade triggers

| Stage | Expected traffic | Hosting & provider posture | Required trigger to advance |
|---|---|---|---|
| **Tier 0 — Current (personal / beta QA on GitHub Pages)** | Low / handful of concurrent testers | Direct public providers with strict browser-side budgets, map-tile-first discovery, and graceful failure/retry UI | Do not promote broadly or submit to high-traffic directories on Tier 0 |
| **Tier 1 — Public web launch (edge proxy + shared cache)** | Tens to low hundreds of daily active explorers | Keep static frontend on GitHub Pages (or Cloudflare Pages/Vercel static), add a thin stateless **edge proxy** (e.g. Cloudflare Worker / Fastly / Fly.io) for geocoding and wider-area discovery ONLY | Required **before** public launch promotion or sustained concurrent traffic |
| **Tier 2 — Growth / native apps** | Sustained multi-region traffic | Replace public Nominatim/Overpass upstream calls behind the proxy with either a self-hosted OSM stack (Photon/Pelias + PostGIS/Overpass or pre-indexed regional POI tiles) or an OSM-compatible commercial provider with explicit SLA (e.g. Stadia Maps, Geoapify, LocationIQ, OpenCage) — no forced lock-in to paid Google Places | Required when Tier 1 edge cache hit rate cannot keep upstream requests within public usage policies |

## 4. Concrete Tier 1 edge-proxy contract (when ready)

Because `lib/places.ts`, `lib/geocoding.ts`, and `lib/place-details.ts` already read `NEXT_PUBLIC_OVERPASS_URL`, `NEXT_PUBLIC_GEOCODER_URL`, and `NEXT_PUBLIC_MAP_STYLE` at build time, moving to Tier 1 requires **no frontend rewrite**:

1. **Coarse-grid cache keys at the edge:** Snap `lat`/`lon` to ~500 m grid cells (rounded coordinates + radius + category/cuisine) and cache successful Overpass JSON for 6–24 hours (OSM POI churn is low) and geocoding responses for 24 hours, respecting upstream license/attribution terms.
2. **Aggregate token bucket & identifying User-Agent:** Enforce an application-wide rate limiter (<= 1 req/s to public Nominatim, bounded concurrency to Overpass) with a real project `User-Agent` and contact URL.
3. **Negative/degraded responses:** Return structured JSON `503` + `Retry-After` when upstream is saturated so clients display calm retry guidance while continuing to use OpenFreeMap vector tile POIs.
4. **No user tracking in the proxy:** Do not log raw user GPS coordinates alongside IP addresses or account identifiers; only coarse-grid cache keys and aggregate health counters.

## 5. Non-negotiable product guardrails

- Never fabricate places, ratings, opening status, prices, or unverified venue photos when an upstream provider fails.
- Keep loaded OpenFreeMap vector tile POIs + explicit Wikipedia/Wikidata/Commons metadata functional even when Overpass or Nominatim is degraded.
- Keep ODbL, OpenMapTiles, OpenFreeMap, Wikipedia, Wikidata, and Wikimedia Commons attributions intact in every tier.
