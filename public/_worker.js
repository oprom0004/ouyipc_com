const RJ_UPSTREAMS = [
  'https://ooo.clickwar.app/return.json',
  'https://cfgreturn.pages.dev/return.json'
];
const RJ_FRESH_MS = 60 * 1000;
const RJ_STALE_MS = 6 * 3600 * 1000;

async function fetchUpstream(u, timeoutMs = 8000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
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

async function refreshReturn(cache, key, timeoutMs = 8000) {
  const txt = await Promise.any(RJ_UPSTREAMS.map((u) => fetchUpstream(u, timeoutMs)));
  await cache.put(key, new Response(txt, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=21600',
      'x-cached-at': String(Date.now())
    }
  }));
  return txt;
}

async function getReturnText(url, ctx, waitBudgetMs) {
  const cache = caches.default;
  const key = new Request(url.origin + '/__return_cache__', { method: 'GET' });
  const hit = await cache.match(key);
  const hitText = hit ? await hit.text() : null;

  if (hitText !== null) {
    const age = Date.now() - Number(hit.headers.get('x-cached-at') || 0);
    if (age >= RJ_FRESH_MS) {
      ctx.waitUntil(refreshReturn(cache, key, 8000).catch(() => {}));
    }
    if (age < RJ_STALE_MS) return hitText;
  }

  // Cold cache: if called for HTML injection, cap wait at waitBudgetMs so HTML never stalls
  if (waitBudgetMs > 0) {
    try {
      const p = refreshReturn(cache, key, 8000);
      ctx.waitUntil(p.catch(() => {}));
      const race = await Promise.race([
        p,
        new Promise((resolve) => setTimeout(() => resolve(null), waitBudgetMs))
      ]);
      return race || hitText;
    } catch (_) {
      return hitText;
    }
  }

  try {
    return await refreshReturn(cache, key, 8000);
  } catch (_) {
    return hitText;
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/return.json') {
      const txt = await getReturnText(url, ctx, 0);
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

    // For HTML pages: inject live edge-cached return.json so modal opens in 0ms with 0 extra RTT
    const assetRes = await env.ASSETS.fetch(request);
    const ct = assetRes.headers.get('content-type') || '';
    if (request.method === 'GET' && assetRes.status === 200 && ct.includes('text/html')) {
      const txt = await getReturnText(url, ctx, 450);
      if (txt) {
        const safeJson = txt.replace(/</g, '\\u003c');
        const inject = `<script>window.__DG_INIT__=${safeJson};</script>`;
        return new HTMLRewriter()
          .on('head', {
            element(el) {
              el.append(inject, { html: true });
            }
          })
          .transform(assetRes);
      }
    }
    return assetRes;
  }
};
