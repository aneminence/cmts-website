import { chromium } from 'playwright';
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 page.on('pageerror',e=>console.log('PAGE ERROR:',e.message));
 await page.goto('http://127.0.0.1:4321/zh/',{waitUntil:'networkidle',timeout:30000});
 console.log(JSON.stringify({title:await page.title(),h1:await page.locator('main h1').innerText(),width:await page.evaluate(()=>document.documentElement.scrollWidth)}));
 await page.screenshot({path:'evidence/home-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'evidence/home-mobile.png',fullPage:true});
 await page.goto('http://127.0.0.1:4321/zh/hardware/portable/',{waitUntil:'networkidle'});
 await page.screenshot({path:'evidence/portable-mobile.png',fullPage:true});
 console.log('Screenshots saved.');
}finally{await browser.close()}
