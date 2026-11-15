import {chromium} from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4321/zh/resources/downloads/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-platform]')].every(c=>['fresh','fallback'].includes(c.dataset.sync)),{},{timeout:20000});
 const result=await page.locator('[data-platform]').evaluateAll(cards=>cards.map(c=>({platform:c.dataset.platform,status:c.dataset.sync,version:c.querySelector('[data-release-version]').textContent,url:c.querySelector('[data-release-download]').getAttribute('href'),message:c.querySelector('[data-release-status]').textContent})));
 await page.screenshot({path:'evidence/downloads-live.png',fullPage:true});
 fs.writeFileSync('evidence/live-releases.json',JSON.stringify({network:'Default browser network; public GitHub API without credentials',result,errors},null,2));
 console.log(JSON.stringify({result,errors},null,2));
 if(result.some(r=>r.status!=='fresh')||errors.length)process.exitCode=1;
}finally{await browser.close()}
