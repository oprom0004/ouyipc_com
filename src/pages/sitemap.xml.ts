import type { APIRoute } from 'astro';
import { getAllContentSlugs, SITE_URL } from '../lib/siteData';

export const GET: APIRoute = () => {
  const today = new Date().toISOString().slice(0, 10);
  const urls: string[] = [SITE_URL + '/'];
  for (const parts of getAllContentSlugs()) {
    if (parts.length === 1 && parts[0] === 'homepage') continue;
    urls.push(SITE_URL + '/' + parts.join('/') + '/');
  }
  const rows = urls.map((u) => {
    const cf = u === SITE_URL + '/' ? 'daily' : 'weekly';
    const pr = u === SITE_URL + '/' ? '1.0' : '0.8';
    return '  <url>\n    <loc>' + u + '</loc>\n    <lastmod>' + today + '</lastmod>\n    <changefreq>' + cf + '</changefreq>\n    <priority>' + pr + '</priority>\n  </url>';
  });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows.join('\n') + '\n</urlset>\n';
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
