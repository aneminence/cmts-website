import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pages} from '../src/data/site.js';
const site=new URL(process.argv[2]||'http://127.0.0.1:4322/cmts-website/');
if(!site.pathname.endsWith('/'))site.pathname+='/';
const url=(lang,slug='')=>new URL(`${lang}/${slug?slug+'/':''}`,site).href;
const browser=await chromium.launch({executablePath:process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const report={site:site.href,routes:[],assets:[],flows:[],errors:[]};
try {
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage();page.setDefaultNavigationTimeout(60000);page.on('pageerror',error=>report.errors.push(error.message));
 const response=await page.goto(site.href,{waitUntil:'networkidle'});assert.equal(response.status(),200);await page.waitForURL(url('zh'));
 const targets=pages.flatMap(p=>['zh','en'].map(lang=>url(lang,p.slug)));
 for(let i=0;i<targets.length;i+=5){
  await Promise.all(targets.slice(i,i+5).map(async target=>{const res=await context.request.get(target);assert.equal(res.status(),200,target);const html=await res.text();assert.equal((html.match(/<h1[\s>]/g)||[]).length,1,target);report.routes.push({url:target,status:res.status()})}));
 }
 for(const asset of ['images/host-concept-transparent.png','images/cmts-icon.png','images/gold-flow.png','sitemap.xml','robots.txt']){const target=new URL(asset,site).href;const res=await context.request.head(target);assert.equal(res.status(),200,target);report.assets.push({url:target,status:res.status()})}
 const primaryPath=new URL(url('zh','hardware')).pathname;
 await page.locator(`#primary-nav a[href="${primaryPath}"]`).click();await page.waitForURL(url('zh','hardware'));
 await page.locator(`.page-card[href="${new URL(url('zh','hardware/portable')).pathname}"]`).click();await page.waitForURL(url('zh','hardware/portable'));
 await page.locator('.lang-switch').click();await page.waitForURL(url('en','hardware/portable'));await page.reload();
 assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),new URL(new URL(page.url()).pathname,'https://aneminence.github.io').href);
 await page.locator('.search-open').click();await page.locator('#site-search').fill('GNSS');const searchLink=await page.locator('#search-results a').first().getAttribute('href');assert.ok(searchLink.startsWith(site.pathname));await page.keyboard.press('Escape');
 await page.goto(url('zh','software/android'));await page.locator('[data-image]').first().click();await page.locator('#image-dialog img').evaluate(img=>img.decode());await page.keyboard.press('Escape');
 report.flows.push('Root redirect; category and product links; language switch; deep refresh; canonical URL; search; screenshot viewer');
 await page.goto(url('zh','resources/downloads'));await page.waitForFunction(()=>[...document.querySelectorAll('[data-platform]')].every(el=>['fresh','cached','fallback'].includes(el.dataset.sync)));
 report.downloads=await page.locator('[data-platform]').evaluateAll(cards=>cards.map(card=>({platform:card.dataset.platform,status:card.dataset.sync,version:card.querySelector('[data-release-version]').textContent,url:card.querySelector('[data-release-download]').href})));
 assert.ok(report.downloads.every(item=>item.url.startsWith('https://github.com/aneminence/')));
 await page.goto(url('zh'));await page.locator('.host-render').evaluate(img=>img.decode());
 await page.screenshot({path:'evidence/deployed-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'evidence/deployed-mobile.png',fullPage:true});
 await page.locator('.menu-toggle').click();await page.locator(`#primary-nav a[href="${new URL(url('zh','software')).pathname}"]`).click();await page.waitForURL(url('zh','software'));
 const missing=await page.goto(new URL('page-does-not-exist/',site).href);assert.equal(missing.status(),404);assert.ok((await page.locator('main').innerText()).includes('404'));assert.ok((await page.locator('.not-found .button').getAttribute('href')).startsWith(site.pathname));
 report.flows.push('Transparent hero desktop/mobile; mobile navigation; download links/status; actual 404 recovery');
 assert.equal(report.errors.length,0,report.errors.join('\n'));
 fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/deployment-results.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({site:report.site,routes:report.routes.length,assets:report.assets,flows:report.flows,downloads:report.downloads,errors:report.errors},null,2));
} finally {await browser.close()}
