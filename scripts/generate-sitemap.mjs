// Generates dist/sitemap.xml from the built pages, so it can never drift from the routes.
// Skips 404 and any page carrying <meta name="robots" content="noindex">.
// lastmod = the page's own visible "Last updated" date: the first <time datetime="YYYY-MM-DD">
// inside <main>. Pages without one get no <lastmod> (no git history needed, so shallow
// clones or CI builds cannot skew it).
import fs from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const SITE = 'https://hvac-second-opinion.pages.dev';

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name === 'index.html' ? [p] : [];
  });
}

function visibleLastmod(html) {
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
  return main.match(/<time\s+datetime="(\d{4}-\d{2}-\d{2})"/i)?.[1] ?? null;
}

const urls = walk(DIST)
  .map((file) => {
    const html = fs.readFileSync(file, 'utf-8');
    if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) return null;
    const route = path.relative(DIST, path.dirname(file)).split(path.sep).join('/');
    const loc = route ? `${SITE}/${route}/` : `${SITE}/`;
    return { loc, lastmod: visibleLastmod(html), depth: route ? route.split('/').length : 0 };
  })
  .filter(Boolean)
  .sort((a, b) => a.depth - b.depth || a.loc.localeCompare(b.loc));

const body = urls
  .map((u) => `  <url>\n    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}\n  </url>`)
  .join('\n');
fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
);
console.log(`sitemap.xml: ${urls.length} URLs`);
