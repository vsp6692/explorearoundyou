# Tier 1 Edge Proxy (Cloudflare Worker)

Stateless shared-cache proxy for Nominatim (`/search`, `/lookup`) and Overpass (`/overpass`) per `docs/PROVIDER_CAPACITY_STRATEGY.md`.

## Deploy

```sh
cd edge-proxy
npx wrangler deploy
```

Then configure your static frontend build variables (in GitHub Actions repository variables):

- `NEXT_PUBLIC_GEOCODER_URL=https://<your-worker>.workers.dev/search`
- `NEXT_PUBLIC_OVERPASS_URL=https://<your-worker>.workers.dev/overpass`

No secrets are required; keep `ALLOWED_ORIGIN` restricted to your real hosting origin.
