export async function onRequest({ request }) {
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
