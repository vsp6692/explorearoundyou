# Explore Around You — Native Android & iOS (Expo / React Native)

Native React Native/Expo foundation (Phase 6) that directly shares TypeScript domain logic, validation, search, sharing, and cloud-sync modules from `../lib/` — with **no whole-site WebView wrapper**.

## Shared modules reused directly from `../lib/`
- `places.ts` & `mapbox-search.ts` (discovery, distance, Mapbox Search Box autocomplete/category/forward + Overpass fallback)
- `discovery-categories.ts`, `cuisines.ts`, `discovery-search.ts`
- `sharing.ts` (universal/deep link parsing for `?place=`, `?area=`, and trip sharing)
- `trips.ts`, `bookmarks.ts`, `adventures.ts`, `interests.ts`, `cloud-sync.ts`

## Run locally

```sh
cd mobile
npm install
npx expo start
```

Configure public environment variables in `mobile/.env` (git-ignored):

```sh
EXPO_PUBLIC_MAPBOX_TOKEN=pk.your_public_token
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

## Build & Store Release (requires owner developer accounts)
1. Install EAS CLI (`npm i -g eas-cli`) and run `eas build:configure`.
2. Verify physical iPhone (`npx expo run:ios`) and Android (`npx expo run:android`) GPS permissions, maps, deep links (`explorearoundyou://`), offline persistence, and Share sheet.
3. Configure Apple Developer & Google Play signing certificates, privacy declarations (Location When In Use, optional account data), and submit separately tested builds.
