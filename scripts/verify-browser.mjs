import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pages,href} from '../src/data/site.js';
const base='http://127.0.0.1:4321';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
const report={routes:[],flows:[],errors:[],palette:{}};
let mode='normal',apiCalls=0;
function fixture(platform){const win=platform==='windows';const repo=`aneminence/${win?'Chassis-Master-Test-Suite':'CMTS-Android'}`;const tag=mode==='future'?'v99.0.0-preview':win?'v0.3.3':'v0.1.5';const name=win?'Chassis-Master-Test-Suite-win-x64-portable.zip':'CMTS-Android-debug.apk';const a=n=>({name:n,state:'uploaded',size:win?83500000:87100000,browser_download_url:`https://github.com/${repo}/releases/download/${tag}/${n}`});return [{draft:false,prerelease:win,tag_name:tag,published_at:'2026-11-13T08:00:00Z',html_url:`https://github.com/${repo}/releases/tag/${tag}`,assets:[a(name),...(win?[a(name+'.sha256')]:[])]}]}
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 await context.route('https://api.github.com/repos/**/releases?*',async route=>{apiCalls++;await route.fulfill({status:mode==='failure'?403:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(mode==='failure'?{message:'rate limit'}:fixture(route.request().url().includes('Chassis-Master')?'windows':'android'))})});
 const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  await page.setViewportSize(viewport);
  for(const lang of ['zh','en'])for(const item of pages){
   const url=href(lang,item.slug);const response=await page.goto(base+url,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200,url);
   assert.equal(await page.locator('main h1').count(),1,url);
   const metrics=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,h1:document.querySelector('main h1').textContent}));
   assert.ok(metrics.scroll<=metrics.width+1,`Horizontal overflow ${url} at ${viewport.width}: ${metrics.scroll}`);
   report.routes.push({url,viewport:`${viewport.width}x${viewport.height}`,status:response.status()});
  }
 }
 await page.setViewportSize({width:1440,height:900});await page.goto(base+'/zh/');
 await page.locator('#primary-nav a[href="/zh/hardware/"]').click();await page.waitForURL('**/zh/hardware/');
 await page.locator('.page-card[href="/zh/hardware/portable/"]').click();await page.waitForURL('**/zh/hardware/portable/');
 await page.locator('.lang-switch').click();await page.waitForURL('**/en/hardware/portable/');
 await page.goBack();assert.ok(page.url().endsWith('/zh/hardware/portable/'));await page.goForward();assert.ok(page.url().endsWith('/en/hardware/portable/'));
 await page.locator('.breadcrumbs a[href="/en/hardware/"]').click();await page.waitForURL('**/en/hardware/');report.flows.push('Category → product → corresponding language; browser back/forward; breadcrumb return');
 await page.reload();assert.equal(await page.locator('main h1').count(),1);report.flows.push('Deep URL direct load and refresh');
 await page.locator('.search-open').click();await page.locator('#site-search').fill('GNSS');assert.ok(await page.locator('#search-results a').count()>0);
 await page.locator('#site-search').fill('no-such-feature-9876');assert.equal(await page.locator('#search-results a').count(),0);assert.ok(await page.locator('.search-empty').isVisible());
 await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#search-dialog').open);assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('search-open')),true);report.flows.push('Search results, empty state, Escape and restored focus');
 await page.goto(base+'/zh/software/android/');await page.locator('[data-image]').first().click();assert.equal(await page.locator('#image-dialog').evaluate(d=>d.open),true);await page.keyboard.press('Escape');report.flows.push('Screenshot lightbox opens and closes');
 await page.goto(base+'/zh/resources/faq/');await page.locator('summary').first().click();assert.equal(await page.locator('details').first().getAttribute('open'),'');report.flows.push('FAQ disclosure');
 await page.goto(base+'/zh/resources/downloads/');await page.waitForFunction(()=>[...document.querySelectorAll('[data-platform]')].every(c=>['fresh','cached'].includes(c.dataset.sync)));
 const before=apiCalls;await page.reload();await page.waitForFunction(()=>[...document.querySelectorAll('[data-platform]')].every(c=>c.dataset.sync==='cached'));assert.equal(apiCalls,before);
 mode='future';await page.locator('.refresh-releases').click();await page.waitForFunction(()=>[...document.querySelectorAll('[data-release-version]')].every(e=>e.textContent==='v99.0.0-preview'));
 assert.match(await page.locator('[data-platform="windows"] [data-release-download]').getAttribute('href'),/v99\.0\.0-preview/);assert.match(await page.locator('[data-platform="android"] [data-release-kind]').innerText(),/Debug/);
 mode='failure';await page.locator('.refresh-releases').click();await page.waitForFunction(()=>[...document.querySelectorAll('[data-platform]')].every(c=>c.dataset.sync==='fallback'));assert.ok((await page.locator('[data-release-version]').first().innerText()).includes('99.0'));report.flows.push('New GitHub release updates version/URL; 5-minute cache; manual refresh; rate-limit fallback retains known build');
 await page.evaluate(()=>localStorage.clear());await page.reload();await page.waitForFunction(()=>[...document.querySelectorAll('[data-platform]')].every(c=>c.dataset.sync==='fallback'));assert.equal(await page.locator('[data-platform="windows"] [data-release-version]').innerText(),'v0.3.3');report.flows.push('First-visit API failure retains labeled seed version and all-releases link');
 mode='normal';await page.locator('.refresh-releases').click();await page.waitForFunction(()=>[...document.querySelectorAll('[data-platform]')].every(c=>c.dataset.sync==='fresh'));
 await page.screenshot({path:'evidence/downloads-desktop.png',fullPage:true});
 await page.goto(base+'/zh/contact/');await page.locator('#scenario').fill('便携路测：记录速度与轨迹，并在电脑对比。');const downloadPromise=page.waitForEvent('download');await page.locator('#brief-form button').click();const download=await downloadPromise;await download.saveAs('evidence/test-brief.txt');assert.ok(fs.readFileSync('evidence/test-brief.txt','utf8').includes('便携路测'));report.flows.push('Local requirements brief creates a real text download without submitting personal data');
 await page.setViewportSize({width:390,height:844});await page.goto(base+'/en/');await page.locator('.menu-toggle').click();assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'true');await page.locator('#primary-nav a[href="/en/software/"]').click();await page.waitForURL('**/en/software/');await page.screenshot({path:'evidence/software-mobile.png',fullPage:true});report.flows.push('Mobile menu and English navigation');
 await page.goto(base+'/en/resources/downloads/');await page.waitForFunction(()=>[...document.querySelectorAll('[data-platform]')].every(c=>['fresh','cached'].includes(c.dataset.sync)));await page.screenshot({path:'evidence/downloads-mobile.png',fullPage:true});
 await page.goto(base+'/zh/');await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.className),'skip-link');const focus=await page.locator('.skip-link').evaluate(el=>({outline:getComputedStyle(el).outlineStyle,top:el.getBoundingClientRect().top}));assert.ok(focus.top>=0);assert.equal(focus.outline,'solid');
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'auto');report.flows.push('Keyboard skip link and visible focus; reduced-motion scroll behavior');
 report.palette=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement);return {background:s.getPropertyValue('--bg').trim(),panel:s.getPropertyValue('--surface').trim(),gold:s.getPropertyValue('--gold').trim(),silver:s.getPropertyValue('--silver').trim()}});
 assert.deepEqual(report.palette,{background:'#080705',panel:'#12110f',gold:'#e6b56e',silver:'#b5a990'});
 await page.goto(base+'/404');assert.ok((await page.locator('main').innerText()).includes('404'));report.flows.push('404 recovery links');
 assert.equal(report.errors.length,0,report.errors.join('\n'));fs.writeFileSync('evidence/browser-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify({routeChecks:report.routes.length,flows:report.flows,consoleErrors:report.errors,palette:report.palette},null,2));
}finally{await browser.close()}
