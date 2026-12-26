const RJ_UPSTREAMS = [
  'https://ooo.clickwar.app/return.json',
  'https://cfgreturn.pages.dev/return.json'
];
const RJ_FRESH_MS = 60 * 1000;
const RJ_STALE_MS = 6 * 3600 * 1000;

async function fetchUpstream(u) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 8000);
  try {
    const res = await fetch(u, { headers: { Accept: 'application/json' }, signal: ac.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const txt = await res.text();
    const data = JSON.parse(txt);
    if (!data || !data.android || !data.web) throw new Error('invalid');
    return txt;
  } finally {
    clearTimeout(t);
  }
}

async function refreshReturn(cache, key) {
  const txt = await Promise.any(RJ_UPSTREAMS.map(fetchUpstream));
  await cache.put(key, new Response(txt, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'x-cached-at': String(Date.now())
    }
  }));
  return txt;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/return.json') {
      const cache = caches.default;
      const key = new Request(url.origin + '/__return_cache__', { method: 'GET' });
      const hit = await cache.match(key);
      const hitText = hit ? await hit.text() : null;
      let txt = null;

      if (hitText !== null) {
        const age = Date.now() - Number(hit.headers.get('x-cached-at') || 0);
        if (age < RJ_FRESH_MS) {
          txt = hitText;
        } else if (age < RJ_STALE_MS) {
          txt = hitText;
          ctx.waitUntil(refreshReturn(cache, key).catch(() => {}));
        }
      }

      if (txt === null) {
        try {
          txt = await refreshReturn(cache, key);
        } catch (_) {
          txt = hitText;
        }
      }

      if (txt === null) {
        return new Response('{"error":"upstream_unavailable"}', {
          status: 502,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }
        });
      }

      return new Response(txt, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=20',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    if (url.pathname === '/u/script.js') {
      const upstream = await fetch('https://umamimy.vercel.app/script.js', {
        cf: { cacheTtl: 86400, cacheEverything: true }
      });
      const headers = new Headers(upstream.headers);
      headers.set('Cache-Control', 'public, max-age=86400');
      headers.set('Access-Control-Allow-Origin', '*');
      return new Response(upstream.body, { status: upstream.status, headers });
    }

    if (url.pathname === '/u/api/send') {
      const headers = new Headers();
      for (const h of ['content-type', 'user-agent', 'accept-language']) {
        const v = request.headers.get(h);
        if (v) headers.set(h, v);
      }
      const ip = request.headers.get('cf-connecting-ip');
      if (ip) {
        headers.set('x-forwarded-for', ip);
        headers.set('x-real-ip', ip);
      }
      const upstream = await fetch('https://umamimy.vercel.app/api/send', {
        method: request.method,
        headers,
        body: request.method === 'POST' ? await request.arrayBuffer() : undefined
      });
      const resHeaders = new Headers(upstream.headers);
      resHeaders.set('Access-Control-Allow-Origin', '*');
      return new Response(upstream.body, { status: upstream.status, headers: resHeaders });
    }

    return env.ASSETS.fetch(request);
  }
};
