const MATRIX_CFG_URL = 'https://raw.githubusercontent.com/oprom0004/okx-matrix-config/main/matrix-links.json';

function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function getMatrixCfg(ctx) {
  try {
    const cache = caches.default;
    const key = new Request(MATRIX_CFG_URL, { method: 'GET' });
    const hit = await cache.match(key);
    if (hit) return await hit.json();

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 300);
    try {
      const r = await fetch(MATRIX_CFG_URL, {
        headers: { Accept: 'application/json' },
        signal: ac.signal
      });
      if (!r.ok) return null;
      const txt = await r.text();
      const parsed = JSON.parse(txt);
      const cachedRes = new Response(txt, {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=1800, s-maxage=1800' }
      });
      ctx.waitUntil(cache.put(key, cachedRes));
      return parsed;
    } finally {
      clearTimeout(timer);
    }
  } catch (_) {
    return null;
  }
}

function buildInjectSnippets(cfg, hostname, pathname) {
  if (!cfg || !Array.isArray(cfg.targets) || cfg.targets.length === 0) return [];
  const host = hostname.toLowerCase().replace(/^www\./, '');
  const excludes = (cfg.exclude || []).map(x => String(x).toLowerCase().replace(/^www\./, ''));
  if (excludes.includes(host)) return [];

  let pool = cfg.targets.filter(t => {
    try {
      const th = new URL(t.url).hostname.toLowerCase().replace(/^www\./, '');
      return th && th !== host;
    } catch (_) { return false; }
  });
  if (pool.length === 0) return [];

  if (cfg.overrides && Array.isArray(cfg.overrides[host]) && cfg.overrides[host].length > 0) {
    const allow = new Set(cfg.overrides[host].map(u => String(u).replace(/\/+$/, '')));
    const ov = pool.filter(t => allow.has(String(t.url).replace(/\/+$/, '')));
    if (ov.length > 0) pool = ov;
  }

  const isHome = pathname === '/' || pathname === '/index.html';
  const h = strHash(host + '|' + pathname);
  const maxN = isHome
    ? Math.min(Number(cfg.homeMax) || 3, pool.length)
    : Math.min(Number(cfg.innerMax) || 1, pool.length);

  const prefixes = ['相关入口：', '延伸参考：', '访问通道：'];
  const snippets = [];
  for (let i = 0; i < maxN; i++) {
    const t = pool[(h + i) % pool.length];
    const anchors = Array.isArray(t.anchors) && t.anchors.length ? t.anchors : [t.url];
    const anchor = anchors[((h >> 2) + i) % anchors.length];
    const prefix = (i === 0 && t.prefix) ? t.prefix : prefixes[(h + i) % prefixes.length];
    snippets.push(
      '<div data-mx-slot="' + i + '" style="margin:16px 0;padding:11px 15px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(148,163,184,0.06);font-size:13.5px;line-height:1.7;">' +
      escHtml(prefix) +
      '<a href="' + escHtml(t.url) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;font-weight:600;">' +
      escHtml(anchor) +
      '</a></div>'
    );
  }
  return snippets;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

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
      const ct = request.headers.get('content-type');
      if (ct) headers.set('content-type', ct);
      const ua = request.headers.get('user-agent');
      if (ua) headers.set('user-agent', ua);
      const lang = request.headers.get('accept-language');
      if (lang) headers.set('accept-language', lang);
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


    // 1. Isolated /return.json proxy
    if (url.pathname === '/return.json') {
      const cache = caches.default;
      const cacheKey = new Request(url.origin + '/return.json', { method: 'GET' });
      const cached = await cache.match(cacheKey);
      const upstreams = [
        'https://ooo.clickwar.app/return.json',
        'https://cfgreturn.pages.dev/return.json'
      ];
      const refresh = async () => {
        try {
          const text = await Promise.any(upstreams.map(async (u) => {
            const ctrl = new AbortController();
            const t = setTimeout(() => ctrl.abort(), 5000);
            try {
              const res = await fetch(u, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
              if (!res.ok) throw new Error('HTTP ' + res.status);
              const txt = await res.text();
              const data = JSON.parse(txt);
              if (!data || !data.android || !data.web) throw new Error('bad_shape');
              return txt;
            } finally { clearTimeout(t); }
          }));
          const outRes = new Response(text, {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=60, s-maxage=600',
              'Access-Control-Allow-Origin': '*',
              'X-Cached-At': String(Date.now())
            }
          });
          await cache.put(cacheKey, outRes.clone());
          return outRes;
        } catch (_) { return null; }
      };
      if (cached) {
        const cachedAt = Number(cached.headers.get('X-Cached-At') || 0);
        if (!cachedAt || Date.now() - cachedAt > 60000) ctx.waitUntil(refresh());
        return cached;
      }
      const fresh = await refresh();
      if (fresh) return fresh;
      return new Response('{"error":"upstream_unavailable"}', {
        status: 502,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }

    // 2. Serve static asset; scatter dynamic matrix links across different sections
    const assetRes = await env.ASSETS.fetch(request);
    try {
      const ct = assetRes.headers.get('content-type') || '';
      if (request.method !== 'GET' || assetRes.status !== 200 || !ct.includes('text/html')) {
        return assetRes;
      }
      const cfg = await getMatrixCfg(ctx);
      const snippets = buildInjectSnippets(cfg, url.hostname, url.pathname);
      if (!snippets.length) return assetRes;

      let nextIdx = 0;
      let h2Count = 0;
      let pCount = 0;

      const guardScript = '<script>(function(){var arr=' + JSON.stringify(snippets) + ';function r(){var m=document.querySelector("main")||document.body;var hs=m.querySelectorAll("h2");var ps=m.querySelectorAll("p");var ex={};document.querySelectorAll("[data-mx-slot]").forEach(function(e){ex[e.getAttribute("data-mx-slot")]=1;});for(var i=0;i<arr.length;i++){if(ex[String(i)])continue;var d=document.createElement("div");d.innerHTML=arr[i];var n=d.firstChild;if(!n)continue;if(hs.length>i+1&&hs[i+1].parentNode){hs[i+1].parentNode.insertBefore(n,hs[i+1]);}else if(ps.length>(i+1)*3&&ps[(i+1)*3-1].parentNode){var pt=ps[(i+1)*3-1];pt.parentNode.insertBefore(n,pt.nextSibling);}else{m.appendChild(n);}}}setTimeout(r,600);setTimeout(r,2000);})();</script>';

      const rewriter = new HTMLRewriter()
        .on('main h2, article h2, h2', {
          element(el) {
            h2Count++;
            if (h2Count >= 2 && nextIdx < snippets.length) {
              el.before(snippets[nextIdx++], { html: true });
            }
          }
        })
        .on('main p, article p', {
          element(el) {
            pCount++;
            if (h2Count < 2 && (pCount === 3 || pCount === 7 || pCount === 11) && nextIdx < snippets.length) {
              el.after(snippets[nextIdx++], { html: true });
            }
          }
        })
        .on('main', {
          element(el) {
            el.onEndTag(end => {
              while (nextIdx < snippets.length) {
                end.before(snippets[nextIdx++], { html: true });
              }
            });
          }
        })
        .on('body', {
          element(el) {
            el.onEndTag(end => {
              end.before(guardScript, { html: true });
            });
          }
        });

      return rewriter.transform(assetRes);
    } catch (_) {
      return assetRes;
    }
  }
};
