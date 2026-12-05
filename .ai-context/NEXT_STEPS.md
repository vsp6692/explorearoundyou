# Prioritized continuation

## Exact immediate next action

Review `git status` / `git diff` and commit + push the completed **Phase 2** changes (plus `.ai-context/` docs) to `main` so GitHub Actions publishes the updated Pages export. Next product phase is **Phase 3** (external Supabase + Google/Facebook setup, RLS/consent/retention/deletion) or **Phase 4** (physical Android/iPhone QA, assistive-tech/keyboard/contrast audit, and security/dependency review). Do not promote to broader traffic without implementing Tier 1 edge proxy + shared cache per `docs/PROVIDER_CAPACITY_STRATEGY.md`.

## Next ten tasks

1. Confirm current branch/SHA/uncommitted context files and current deployment; keep these docs intact. Pages is already live, not an unresolved setup task.
2. Exercise GPS success, denial, timeout, approximate fixes and manual/shared precedence. Existing controller tests are not physical acceptance.
3. Compare discovery in Chennai and at least one different area across Food/Cafés/Stays/Nature/Activities; inspect category matcher, selector and detail consistency after 76b4a78.
4. Test explicit cuisine/category/radius changes, cache hits, stale cancellation and repeat-free Surprise. Fix reproducible missing-place/ranking regressions incrementally.
5. Test real photo/detail failure/retry and loading/empty/error UI. Keep source/license provenance and truthful no-photo fallbacks.
6. Resolve application-wide public-provider budget/caching strategy before significant traffic. GitHub Pages cannot host the needed server proxy. Provider/backend choice is not settled; do not silently introduce paid Google services.
7. With owner-controlled configuration, complete Supabase + Google/Facebook activation, real two-account RLS tests, history consent/deletion/Cron and private identity deletion (Phase 3).
8. Finish real-phone/tablet/desktop, assistive-tech, keyboard/security/license release checklist (Phase 4), then obtain user acceptance of the actual experience.
9. Design/implement opt-in trip/saved/journal sync and license-compatible offline storage with guest migration/conflict handling (Phase 5). No cloud schema for this exists yet.
10. Incrementally share TS contracts/validation and create React Native/Expo native screens/maps/navigation/secure sessions/deep links; verify actual builds/devices/stores (Phase 6). Do not use the old Capacitor plan as final direction.

## Dependencies / clarification only when needed

Supabase/project/provider configuration and store-account access remain external. Public support is GitHub Issues, not a private identity-request channel. No private operator email was supplied. Request sensitive setup through secure tooling if required; never ask for credentials in ordinary chat or store values here. Keep the map usable to guests while external account work waits.

## Resume commands

```sh
cd /Users/satheesh/Work/explorearoundyou
cat AGENTS.md
cat .ai-context/HANDOFF.md
git status --short
git log -3 --oneline
npm ci  # only when installing/reconciling the locked dependencies is needed
npm test
npm run typecheck
NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run build
NEXT_PUBLIC_BASE_PATH=/explorearoundyou npm run test:export
NEXT_PUBLIC_BASE_PATH=/explorearoundyou PORT=3002 npm run preview
```

Open http://localhost:3002/explorearoundyou/ for the exact Pages export. For root-path development: `npm run dev -- --hostname 0.0.0.0 --port 3001`. Geolocation on phones requires HTTPS, not ordinary LAN HTTP. Only start a server when needed; old temporary processes/tunnels cannot be assumed running. Do not rerun all tests repeatedly without new changes or unresolved concerns.

Before feature edits, read relevant installed Next docs under node_modules/next/dist/docs. For DB setup use docs/AUTH_SETUP.md; for static hosting use docs/GITHUB_PAGES.md. Keep NEXT_PUBLIC_BASE_PATH consistent at build and preview time. Config names, not values, belong in documentation.

## End-of-session maintenance

Update implementation status, evidence, decisions, blockers, exact Git state and HANDOFF.md after meaningful milestones. Preserve historical records while clearly marking superseded claims. The user's current instruction is **context preservation only**; resume feature tasks only on a subsequent instruction to continue.
