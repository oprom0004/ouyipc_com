export async function onRequest() {
  const upstream = await fetch('https://umamimy.vercel.app/script.js', {
    cf: { cacheTtl: 86400, cacheEverything: true }
  });
  const headers = new Headers(upstream.headers);
  headers.set('Cache-Control', 'public, max-age=86400');
  headers.set('Access-Control-Allow-Origin', '*');
  return new Response(upstream.body, { status: upstream.status, headers });
}
