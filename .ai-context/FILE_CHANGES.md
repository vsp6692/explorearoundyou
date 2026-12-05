# Relevant file changes

## Current handoff operation (uncommitted documentation only)

Created ten files under `.ai-context/`: HANDOFF, PROJECT_OVERVIEW, ARCHITECTURE, DECISIONS, IMPLEMENTATION_STATUS, SESSION_HISTORY, FILE_CHANGES, ISSUES_AND_FIXES, TESTING_STATUS and NEXT_STEPS (all .md).

Updated AGENTS.md by appending a handoff/maintenance pointer while preserving Next-generated and existing project rules. Created CLAUDE.md with the same entry point. Added current-state/supersession pointers to PROJECT_CONTEXT.md and older mobile/design/deployment notes; retained their history. No application/schema/dependency/workflow feature changes in this documentation operation.

## Recent implementation commits

### 76b4a78 — map type coverage

- lib/places.ts: recognize previously dropped supported tile types.
- tests/discovery-map.cjs: regression cases for added categories/types.
- PROJECT_CONTEXT.md, docs/EXECUTION_PHASES.md, docs/GITHUB_PAGES.md, docs/WEB_RELEASE_STATUS.md: phase/deployment evidence.

### d1685fd — sequential phase execution

- docs/EXECUTION_PHASES.md: six active execution phases and exit criteria.
- PROJECT_CONTEXT.md: user instruction and retry context.

### 03ceb1c — data protection and permanent hosting

- lib/device-data.ts, components/DeviceDataPanel.tsx: validated backup/import/recovery/scoped delete and safety journal.
- useTrips/useAccount/Explorer/TravelApp: recovery, safer persistence, change events, import/delete synchronization.
- ScreenBoundary, app/error.tsx, shell.css: recovery and accessible entry links.
- app/privacy/page.tsx, app/credits/page.tsx: privacy, source/licenses and public support.
- lib/app-path.ts, next.config.ts: build-time prefix and static directory indexes.
- WorldMap, HomeScreen, TripScreens, TripCover, pixel-icons, default-photo-places, sharing, useAccount, layout, manifest: asset/share/OAuth URLs support project hosting prefix.
- scripts/serve.mjs: matching prefixed local preview.
- .github/workflows/pages.yml: tested static artifact and Pages OIDC publishing.
- tests/device-data.cjs, app-path.cjs, static-export.mjs, adjusted trip-cover.cjs: regressions/export checks.
- package.json: test scripts; .gitignore: environment file exclusions while retaining example.
- README, .env.example (names only), docs/AUTH_SETUP, GITHUB_PAGES, WEB_RELEASE_STATUS, PROJECT_CONTEXT: operator setup and state.

### Earlier repair locations

- dc77e91: lib/location.ts, Explorer GPS orchestration, TripCover null guard, tests/location.cjs and trip-cover.cjs; see validation document.
- 83f63fe: search/recommendation/discovery helpers and recovery; tests/recommendations.cjs.
- eb26ae2: CURRENT_STATE.md, MISSING_FEATURES.md, UX_AUDIT.md, MOBILE_READINESS.md, ARCHITECTURE_PROPOSAL.md, DEVELOPMENT_ROADMAP.md, RISK_REGISTER.md.
- supabase/schema.sql and migrations/002_profile_interests.sql: prepared profile/history backend contract, not deployed by this handoff.

Use `git show --stat <commit>` or `git show <commit> -- <path>` for exact historical hunks. Generated out/.next/.test-output and prepared worker are ignored artifacts. No deleted source files in this handoff. The independent profile-builder portfolio is outside this change set.

## Final documentation working-tree snapshot

Captured after writing the handoff; all entries are intentionally uncommitted. HEAD remains the SHA documented in HANDOFF.md.

```text
 M AGENTS.md
 M PROJECT_CONTEXT.md
 M docs/EXECUTION_PHASES.md
 M docs/MOBILE_APP_PLAN.md
 M docs/design/IMPLEMENTATION_STATUS.md
?? .ai-context/ARCHITECTURE.md
?? .ai-context/DECISIONS.md
?? .ai-context/FILE_CHANGES.md
?? .ai-context/HANDOFF.md
?? .ai-context/IMPLEMENTATION_STATUS.md
?? .ai-context/ISSUES_AND_FIXES.md
?? .ai-context/NEXT_STEPS.md
?? .ai-context/PROJECT_OVERVIEW.md
?? .ai-context/SESSION_HISTORY.md
?? .ai-context/TESTING_STATUS.md
?? CLAUDE.md
```
