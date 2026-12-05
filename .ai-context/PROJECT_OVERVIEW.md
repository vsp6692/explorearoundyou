# Explore Around You — project overview

Snapshot: 18 November 2026. Read HANDOFF.md first and verify against Git before acting.

## Identity and scope

- Product/repository name: **explorearoundyou**; display name: **Explore Around You**. Original working concept ExploreVerse was renamed by the user.
- Repository: https://github.com/vsp6692/explorearoundyou
- Local root: `/Users/satheesh/Work/explorearoundyou`.
- Permanent website: https://vsp6692.github.io/explorearoundyou/
- Public support/general privacy questions: https://github.com/vsp6692/explorearoundyou/issues. Never invite private data into public issues.
- This is separate from the user's personal portfolio at `/Users/satheesh/Work/profile-builder`, repository `vsp6692/profile-builder`, website https://vsp6692.github.io/profile-builder/. The environment's default cwd may still be that other project: explicitly set the working directory.

## Product intent

A free, open-source travel discovery companion: discover places visually, with a useful central map, real photography, simple categories and playful surprises. It should be enjoyable for families and children as well as adults. Help people decide where to go, then hand navigation to an external maps application. Do not attempt to replace traffic, full navigation or comprehensive business reviews.

The original request named pixelchennai.com as inspiration. Later accepted references emphasize warm off-white surfaces, pastel accents, rounded photographic cards, charcoal actions, generous space, simple icons and clean mobile navigation. Keep the website aligned with future Android/iOS apps. Avoid clutter, excessive gradients/animation, large forms, fake phone frames, dashboard panels and tiny controls.

## Required experience

- Map-first opening, worldwide submitted location/place search and permission-based current location.
- Categories, cuisines and radius controls that update real discoveries; clear nearby/selected-area context.
- Real place information and photographs where available; safe missing-data fallbacks.
- Save with minimal effort; Surprise Me rotates alternatives; directions handoff.
- Device-local trips, ordered stops, optional days, journal notes, visits and interests.
- Light/dark and optional pixel styling, responsive touch UI, reduced-motion and accessible navigation.
- Optional Google/Facebook sign-in with Supabase profile/interests and consented history. Guest discovery must remain usable without an account.
- Backups/recovery/deletion, honest privacy/source information and independently licensed third-party content.

## Changing requirements

Originally no authentication/backend was requested. The user later explicitly requested Google and Facebook login, selected Supabase setup and requested profile interests/history. This supersedes the original no-account prohibition but does not authorize fake connected services. Trips remain local today.

Earlier six small game-development levels and five premium UX stages are historical milestone systems. The **current** six execution phases are in NEXT_STEPS.md and `docs/EXECUTION_PHASES.md`; do not confuse their completion statuses.

## Constraints

Improve incrementally; preserve working integrations, device keys and records. Keep dependencies/infrastructure minimal. No payments, enterprise features, SaaS dashboard, moderation platform or unnecessary microservices. No fabricated prices, popularity, suitability, opening status, photos or ratings. Real native React Native/Expo apps are future work; a whole-site WebView is not the accepted final solution. MIT applies to code, not automatically to maps/data/images.
