// Stateless Tier 1 Edge Proxy for Explore Around You (Cloudflare Workers).
// Enforces shared coarse caching, identifying User-Agent, and origin-restricted CORS
// for public Nominatim/Overpass fallbacks without logging personal coordinates.

const USER_AGENT = 'ExploreAroundYou-EdgeProxy/1.0 (https://github.com/vsp6692/explorearoundyou)';
const OVERPASS_UPSTREAMS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

function corsHeaders(request, env) {
  const allowed = (env.ALLOWED_ORIGIN || 'https://vsp6692.github.io').trim();
  const origin = request.headers.get('Origin') || '';
  const match = allowed === '*' || origin === allowed || /^http:\/\/localhost(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': match ? (origin || allowed) : allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

function jsonError(status, message, headers, retryAfter) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}),
      ...headers,
    },
  });
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function handleGeocode(request, url, cors, ctx) {
  const endpoint = url.pathname.endsWith('/lookup') ? 'lookup' : 'search';
  const upstream = new URL(`https://nominatim.openstreetmap.org/${endpoint}`);
  for (const key of ['q', 'format', 'limit', 'extratags', 'namedetails', 'addressdetails', 'viewbox', 'bounded', 'osm_ids']) {
    const value = url.searchParams.get(key);
    if (value !== null && value.length <= 250) upstream.searchParams.set(key, value);
  }
  const cache = caches.default;
  const cacheKey = new Request(upstream.href, { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) {
    const res = new Response(hit.body, hit);
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    res.headers.set('X-Cache', 'HIT');
    return res;
  }
  const resp = await fetch(upstream.href, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
  if (resp.status === 429 || resp.status >= 500) {
    return jsonError(503, 'Geocoding upstream is busy. Please retry shortly.', cors, 5);
  }
  const body = await resp.text();
  const out = new Response(body, {
    status: resp.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': resp.ok ? 'public, max-age=86400' : 'no-store',
      'X-Cache': 'MISS',
      ...cors,
    },
  });
  if (resp.ok) ctx.waitUntil(cache.put(cacheKey, out.clone()));
  return out;
}

async function handleOverpass(request, cors, ctx) {
  const formText = await request.text();
  if (!formText || formText.length > 8000) {
    return jsonError(400, 'Invalid Overpass query size.', cors);
  }
  const hash = await sha256Hex(formText);
  const cache = caches.default;
  const cacheKey = new Request(`https://cache.explorearoundyou.local/overpass/${hash}`, { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) {
    const res = new Response(hit.body, hit);
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    res.headers.set('X-Cache', 'HIT');
    return res;
  }
  for (const upstream of OVERPASS_UPSTREAMS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 11000);
    try {
      const resp = await fetch(upstream, {
        method: 'POST',
        body: formText,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!resp.ok) continue;
      const body = await resp.text();
      if (!body.trim().startsWith('{')) continue;
      const out = new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=21600',
          'X-Cache': 'MISS',
          ...cors,
        },
      });
      ctx.waitUntil(cache.put(cacheKey, out.clone()));
      return out;
    } catch {
      // Try next upstream mirror.
    } finally {
      clearTimeout(timer);
    }
  }
  return jsonError(503, 'Public Overpass mirrors are currently busy. Loaded map places remain available.', cors, 15);
}

export default {
  async fetch(request, env, ctx) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (request.method === 'GET' && (url.pathname === '/search' || url.pathname === '/lookup')) {
      return handleGeocode(request, url, cors, ctx);
    }
    if (request.method === 'POST' && url.pathname === '/overpass') {
      return handleOverpass(request, cors, ctx);
    }
    if (request.method === 'GET' && url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json', ...cors } });
    }
    return jsonError(404, 'Not found', cors);
  },
};
