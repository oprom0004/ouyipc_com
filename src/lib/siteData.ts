import fs from 'node:fs';
import path from 'node:path';

export const SITE_URL = 'https://ouyipc.com';
const CONTENT_DIR = path.join(process.cwd(), 'src', 'content', 'zh-CN');

function getBrand(): string {
  try {
    const scPath = path.join(process.cwd(), 'src', 'content', 'site-config.json');
    if (fs.existsSync(scPath)) {
      const sc = JSON.parse(fs.readFileSync(scPath, 'utf8'));
      if (sc.brand) return sc.brand;
    }
  } catch {}
  return '欧易下载中心';
}

function processTemplate(raw: string): string {
  const year = String(new Date().getFullYear());
  const brand = getBrand();
  return raw.replace(/\{year\}/g, year).replace(/\{brand\}/g, brand);
}

export function stripHtml(s: string): string {
  return String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

export function getPageContentBySlug(slugParts: string[]): any {
  const filePath = path.join(CONTENT_DIR, ...slugParts) + '.json';
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(processTemplate(raw));
}

export function getAllContentSlugs(): string[][] {
  const slugs: string[][] = [];
  function scan(dir: string, prefix: string[]) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        scan(path.join(dir, entry.name), [...prefix, entry.name]);
      } else if (entry.isFile() && entry.name.endsWith('.json')) {
        const name = entry.name.replace(/\.json$/, '');
        slugs.push([...prefix, name]);
      }
    }
  }
  scan(CONTENT_DIR, []);
  return slugs;
}

export function buildBreadcrumbs(slugParts: string[]): { label: string; href: string }[] {
  const crumbs: { label: string; href: string }[] = [{ label: '首页', href: '/' }];
  for (let i = 0; i < slugParts.length; i++) {
    const partial = slugParts.slice(0, i + 1);
    let label = partial[partial.length - 1];
    try {
      const c = getPageContentBySlug(partial);
      label = c.navLabel || c.hero?.title || c.metadata?.title?.split('|')[0]?.trim() || label;
    } catch {}
    crumbs.push({ label, href: '/' + partial.join('/') + '/' });
  }
  return crumbs;
}

export function getRelatedPages(currentSlug: string, limit = 6): { title: string; desc: string; href: string }[] {
  const all = getAllContentSlugs()
    .filter((parts) => !(parts.length === 1 && parts[0] === 'homepage'))
    .map((parts) => parts.join('/'))
    .filter((s) => s !== currentSlug);

  const out: { title: string; desc: string; href: string }[] = [];
  for (const s of all.slice(0, limit)) {
    try {
      const c = getPageContentBySlug(s.split('/'));
      out.push({
        title: c.navLabel || c.hero?.title || c.metadata?.title || s,
        desc: stripHtml(c.metadata?.description || c.hero?.subtitle || ''),
        href: '/' + s + '/',
      });
    } catch {}
  }
  return out;
}
