# Issues, fixes and unresolved risks

| Issue | Cause / evidence | Current outcome | Priority/dependency |
|---|---|---|---|
| Blank map | Historical CSS sizing/MapLibre import-worker/style issues; build alone hid failures | Separate sizing/prepared worker/style fixes landed; deployed map smoke succeeded. No promise all phones fixed | High: physical phones/networks |
| Wrong initial location | Earlier hardcoded Chennai and stale GPS/camera responses | Neutral world start, first-map GPS request, fresh validation, origin/camera separation, cancellation; failed startup explicitly example Chennai | High: real GPS permission/accuracy tests |
| Photo-less trip crash | TripCover dereferenced absent loaded photo | Null guard; actual server rendering regression for empty/legacy/pending records; trip/note/reload browser checks | Fixed; preserve regression |
| Missing nearby recommendations | Category/phrase routing, supported types and source coverage | Earlier routing repair; latest map parser retains more valid types. No exhaustive place guarantee | High: Phase 2/provider data |
| No image for hotels/venues | Sources often lack exact licensed linked image | Exact Commons/Wikidata association, real landmark photos, fallbacks; no generic image falsely labelled as venue | High: coverage and user expectations |
| Public URL instability | Temporary tunnels/process termination; Sites project-not-found | GitHub Pages live and latest deployment verified; old tunnels are obsolete | Fixed host; ongoing runtime acceptance |
| First Pages deploy failure | configure-pages returned Not Found while build succeeded | Pages activation followed by successful retry and latest run success | Resolved; don't keep claiming site 404 |
| Lost/damaged local data | Browser quota/corruption, optimistic UI writes, host-origin changes | Backup/import preview/recovery/rollback, persist-before-UI, trip snapshot conflict checks | High: retain backups; localStorage not fully transactional |
| Origin migration | Different hosts cannot read each other's localStorage | User exports old-origin backup then imports on Pages; no automatic cross-origin transfer | Old origin must remain reachable to export |
| Public-provider limits | Per-tab queue/caches cannot coordinate aggregate traffic | Bounded fallback requests exist; no global proxy/cache or service guarantee | High: choose capacity-supported provider/backend before scale |
| Login appears prepared | Supabase project/providers not configured or verified | Honest guest/not-connected UI; schema/client available | High: owner service setup and real OAuth/RLS tests |
| Retention/account deletion | App hides history older than 90 days; inactive rows need physical purge; full identity delete absent | Cron SQL documented; operator/private deletion process still needed | High before public connected accounts |
| Device/accessibility/security readiness | Simulated GPS/viewports are limited evidence | Focus/reduced motion/safe areas exist; physical/assistive/security audit incomplete | High: Phase 4 |
| Native/offline/sync | No native projects, offline service worker, trip cloud tables or collaboration | Planned only | Later phases; licenses/backend/store accounts |

## New Phase 2 checks to prioritize

Compare provider query selectors, tile categories and detail matcher classification so a place does not disappear across category changes. Latest patch expands map recognition; it is not a full canonical taxonomy refactor. Verify near-me requests use device origin and named destination searches keep their destination. Inspect actual failed network requests before adding filters/features.

## Documentation drift

Older cumulative logs mention no photos/auth or temporary URLs and an obsolete Capacitor proposal. Use the current handoff and latest code; historical notes are evidence of earlier state. Do not erase them or mistake their test counts for today's 24 suites.
