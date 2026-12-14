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
    const timer = setTimeout(() => ac.abort(), 800);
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
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=300' }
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

function buildInjectHtml(cfg, hostname, pathname) {
  if (!cfg || !Array.isArray(cfg.targets) || cfg.targets.length === 0) return '';
  const host = hostname.toLowerCase().replace(/^www\./, '');
  const excludes = (cfg.exclude || []).map(x => String(x).toLowerCase().replace(/^www\./, ''));
  if (excludes.includes(host)) return '';

  // Filter out self-links
  let pool = cfg.targets.filter(t => {
    try {
      const th = new URL(t.url).hostname.toLowerCase().replace(/^www\./, '');
      return th && th !== host;
    } catch (_) { return false; }
  });
  if (pool.length === 0) return '';

  // Optional per-host override
  if (cfg.overrides && Array.isArray(cfg.overrides[host]) && cfg.overrides[host].length > 0) {
    const allow = new Set(cfg.overrides[host].map(u => String(u).replace(/\/+$/, '')));
    const ov = pool.filter(t => allow.has(String(t.url).replace(/\/+$/, '')));
    if (ov.length > 0) pool = ov;
  }

  const isHome = pathname === '/' || pathname === '/index.html';
  const h = strHash(host + '|' + pathname);

  if (isHome) {
    const maxN = Math.min(Number(cfg.homeMax) || 3, pool.length);
    const picked = [];
    for (let i = 0; i < maxN; i++) {
      const t = pool[(h + i) % pool.length];
      const anchors = Array.isArray(t.anchors) && t.anchors.length ? t.anchors : [t.url];
      const anchor = anchors[(h + i) % anchors.length];
      picked.push('<a href="' + escHtml(t.url) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;font-weight:600;margin-right:14px;">' + escHtml(anchor) + '</a>');
    }
    return '<div data-mx-slot="home" style="margin:18px 0;padding:12px 16px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(148,163,184,0.06);font-size:13.5px;line-height:1.7;">相关访问与下载参考：' + picked.join('') + '</div>';
  }

  const t = pool[h % pool.length];
  const anchors = Array.isArray(t.anchors) && t.anchors.length ? t.anchors : [t.url];
  const anchor = anchors[(h >> 3) % anchors.length];
  const prefix = t.prefix || '延伸参考：';
  return '<div data-mx-slot="inner" style="margin:16px 0;padding:11px 15px;border-radius:10px;border:1px solid rgba(148,163,184,0.22);background:rgba(148,163,184,0.06);font-size:13.5px;line-height:1.7;">' + escHtml(prefix) + '<a href="' + escHtml(t.url) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;font-weight:600;">' + escHtml(anchor) + '</a></div>';
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. Isolated /return.json proxy (untouched)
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

    // 2. Serve static asset; inject dynamic matrix link into HTML only (with full try/catch safety)
    const assetRes = await env.ASSETS.fetch(request);
    try {
      const ct = assetRes.headers.get('content-type') || '';
      if (request.method !== 'GET' || assetRes.status !== 200 || !ct.includes('text/html')) {
        return assetRes;
      }
      const cfg = await getMatrixCfg(ctx);
      const snippet = buildInjectHtml(cfg, url.hostname, url.pathname);
      if (!snippet) return assetRes;

      let inserted = false;
      let h2Count = 0;
      let pCount = 0;

      const guardScript = '<script>(function(){function r(){if(document.querySelector("[data-mx-slot]"))return;var d=document.createElement("div");d.innerHTML=' + JSON.stringify(snippet) + ';var n=d.firstChild;if(!n)return;var m=document.querySelector("main")||document.body;var h=m.querySelectorAll("h2");if(h.length>=2){h[1].parentNode.insertBefore(n,h[1]);return;}var p=m.querySelectorAll("p");if(p.length>=3&&p[2].parentNode){p[2].parentNode.insertBefore(n,p[2].nextSibling);return;}m.appendChild(n);}setTimeout(r,600);setTimeout(r,2000);})();</script>';

      const rewriter = new HTMLRewriter()
        .on('main h2, article h2, h2', {
          element(el) {
            h2Count++;
            if (!inserted && h2Count === 2) {
              el.before(snippet, { html: true });
              inserted = true;
            }
          }
        })
        .on('main p, article p', {
          element(el) {
            pCount++;
            if (!inserted && pCount === 3) {
              el.after(snippet, { html: true });
              inserted = true;
            }
          }
        })
        .on('main', {
          element(el) {
            el.onEndTag(end => {
              if (!inserted) {
                end.before(snippet, { html: true });
                inserted = true;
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
