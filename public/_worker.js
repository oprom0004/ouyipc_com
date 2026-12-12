export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/return.json') {
      const cache = caches.default;
      const cacheKey = new Request(url.origin + '/return.json', { method: 'GET' });
      const cached = await cache.match(cacheKey);
      if (cached) return cached;

      const upstreams = [
        'https://ooo.clickwar.app/return.json',
        'https://cfgreturn.pages.dev/return.json'
      ];
      for (const u of upstreams) {
        try {
          const res = await fetch(u, {
            headers: { Accept: 'application/json' },
            cf: { cacheTtl: 180, cacheEverything: true }
          });
          if (!res.ok) continue;
          const text = await res.text();
          const data = JSON.parse(text);
          if (!data || !data.android || !data.web) continue;
          const outRes = new Response(text, {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=120, s-maxage=180',
              'Access-Control-Allow-Origin': '*'
            }
          });
          ctx.waitUntil(cache.put(cacheKey, outRes.clone()));
          return outRes;
        } catch (_) {}
      }
      return new Response('{"error":"upstream_unavailable"}', {
        status: 502,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }
    return env.ASSETS.fetch(request);
  }
};