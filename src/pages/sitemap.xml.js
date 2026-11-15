import { pages, href } from '../data/site.js';
export function GET({ site }) {
  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  const url = (lang, slug) => escape(new URL(href(lang, slug), site));
  const entries = pages.flatMap(page => ['zh', 'en'].map(lang => `<url><loc>${url(lang, page.slug)}</loc><xhtml:link rel="alternate" hreflang="zh-CN" href="${url('zh', page.slug)}"/><xhtml:link rel="alternate" hreflang="en" href="${url('en', page.slug)}"/></url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries.join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
