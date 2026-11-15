import { withBase } from '../lib/paths.js';
export function GET({ site }) {
  return new Response(`User-agent: *\nAllow: /\nSitemap: ${new URL(withBase('sitemap.xml'), site)}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
