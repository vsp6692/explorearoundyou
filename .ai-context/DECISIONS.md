# Decisions and precedence

| Decision | Rationale / scope |
|---|---|
| Name Explore Around You; repo explorearoundyou | User explicitly renamed original ExploreVerse concept. |
| Separate from profile-builder | User moved this project to its own Work folder/repository. Portfolio remains independent. |
| Map-first, balanced playful design | User preference: full-screen map + tasteful playfulness + Surprise Me first. Later premium photo references refine, rather than remove, discovery functionality. |
| Static Next/TS/Tailwind + MapLibre | Existing implementation; preserve rather than rewrite. Minimal infrastructure. |
| OSM/Overpass/Nominatim + Wikimedia | Current free-data implementation; no paid Google Places integration added. User asked whether Google might improve completeness, not a verified provider migration. |
| Honest source-dependent data | OSM lacks comprehensive photos/prices/ratings/subjective suitability. Display only supported facts and licenses. |
| Optional Supabase Google/Facebook | Explicit later request supersedes original no-auth scope; guest access stays open. No credentials or project invented. |
| Local trips/notes/bookmarks remain authoritative today | Preserve device data; cloud sync requires new schema/conflict/privacy design in Phase 5. |
| GitHub Pages permanent host | User chose it after Sites project-not-found and unreliable tunnel links. Permanent deployment now verified. |
| GitHub Issues public support | User chose it; never post private account/history/backup data there. A private identity-deletion channel is still unresolved for real account launch. |
| Sequential phases | Complete and verify focused phases; do not perform massive refactors or call future features complete. |
| React Native/Expo final native path | Latest audit explicitly rejects whole-website WebView as final app. Older Capacitor proposal is superseded; no native project exists. |
| No personal uploads or cloud journal sync added | Not implemented; do not infer them from photo galleries. |
| Code MIT, third-party licenses independent | Retain map/source/author/license credits and verify offline redistribution rights. |

## Preservation and execution rules

- User wants actions completed with minimal clarification; do not repeatedly ask permission for already authorized work. Clarify only material missing choices/access. Never bypass external authentication or request secrets in ordinary chat.
- This handoff operation is documentation only: no commit/push/reset/stash/discard or feature development is authorized by it. Context files are deliberately uncommitted.
- Future coding: read AGENTS.md, installed Next docs for the API in question, then relevant context. Installed Next 16 behavior differs from older assumptions (the current route error component uses retry).
- Avoid provider/dependency changes without need. No unnecessary infrastructure, dashboards, payments or fake production data.
- Use actual browser/device evidence for UI claims; successful build or HTTP 200 alone does not prove discovery works.
- No automatic claim of all-phase completion. Real-device/OAuth/provider capacity/native release checks remain outstanding.

## Historical conflicts to avoid

PROJECT_CONTEXT.md is a cumulative chronological log, including old initial-Chennai, no-photos, no-accounts, manual-only discovery, failed hosting and early testing claims. These are superseded by newer sections and this handoff. Older ROADMAP.md original six levels, premium design stages and current execution phases are separate milestone systems. Historical docs are retained for evidence, not current truth. External policies/prices/service limits need rechecking at implementation time.
