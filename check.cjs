const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const p=await browser.newPage({viewport:{width:1280,height:850}});
 p.setDefaultTimeout(5000);
 p.on('pageerror',err=>console.error(err));
 const calls=[];
 let fail=false;
 await p.route('https://srez.test/**',r=>r.fulfill({path:path.resolve('public',new URL(r.request().url()).pathname.slice(1)||'index.html')}));
 await p.route(/^https:\/\/(api\.apify\.com|openrouter\.ai)\//,r=>{
 const req=r.request();
 const first=req.url().includes('apify.com');
 calls.push([req.headers().authorization, req.postDataJSON()]);
 return r.fulfill(fail?{status:401,json:{error:{code:401}}}:{json:first?[{text:'Текст страницы'}]:{choices:[{message:{content:'Ответ <b>тест</b>'}}]}});
 });
 await p.goto(process.argv[2]||'https://srez.test/');
 for(const width of [1280,375,320]){
 await p.setViewportSize({width,height:800});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.images[0].naturalWidth>0));
 if(width!==320)await p.screenshot({path:path.join(require('os').tmpdir(),'srez'+width+'.png')});
 }
 await p.click('#example');
 assert.match(await p.innerText('#source'),/ДЕМО/);
 await p.fill('#url','https://example.com');
 await p.click('#run');
 await p.fill('#apify','test-A');
 await p.fill('#router','test-B');
 await p.click('#apply');
 for(let i=0;i<3;i++){
 if(i){await p.locator('.modes label').nth(i).click();await p.click('#run')}
 await p.waitForFunction(n=>document.querySelector('#run').disabled===false && document.querySelector('#source').textContent.includes('example.com'),i);
 assert.equal(await p.innerText('#answer'),'Ответ <b>тест</b>');
 assert.equal(calls[i*2][0],'Bearer test-A');
 assert.equal(calls[i*2+1][0],'Bearer test-B');
 assert.equal(calls[i*2+1][1].messages[1].content,'Текст страницы');
 }
 assert.equal(new Set(calls.filter((_,i)=>i%2).map(c=>c[1].messages[0].content)).size,3);
 fail=true;await p.click('#run');await p.waitForSelector('text=Apify (401)');
 assert.equal(calls.length,7);
 await p.reload();assert.equal(await p.innerText('#keyLabel'),'Ключи API');
 console.log('OK: 3 widths, demo, 3 modes, key separation, text transfer, error, reload');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
