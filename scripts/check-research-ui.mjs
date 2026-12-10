import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {PUBLIC_FILES} from './build-research-site.mjs';
const allowed=new Set(PUBLIC_FILES);
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8',json:'application/json'};
const server=http.createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.replace(/^\/research\//,'');
  if(!allowed.has(path)){res.writeHead(404);res.end();return;}
  try{res.writeHead(200,{'Content-Type':types[path.split('.').at(-1)]});res.end(await readFile(new URL('../_site/'+path,import.meta.url)));}
  catch{res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const base='http://127.0.0.1:'+server.address().port+'/research/';
  await page.goto(base+'index.html');
  assert.equal((await page.request.get(base+'archive/version_3.html')).status(),404);
  assert.equal((await page.request.get(base+'archive/version_4.html')).status(),404);
  await page.getByRole('link',{name:'Open the research lab'}).click();
  const ready=()=>page.locator('#panel[aria-busy="false"]').waitFor();
  await ready();assert.equal(await page.locator('#section-title').textContent(),'Population PK');
  assert.match(await page.locator('#panel').innerText(),/6\.20 L\/h/);
  await page.selectOption('#scenario','lowerClearance');await ready();
  assert.match(await page.locator('#fixture').innerText(),/30 mL\/min/);
  for(const name of ['Model comparison','Bayesian inference','Uncertainty','Validation','Population PK']){
    await page.getByRole('button',{name,exact:true}).click();await ready();
    assert.match(await page.locator('#section-title').innerText(),new RegExp(name==='Uncertainty'?'Predictive uncertainty':name==='Validation'?'Synthetic validation':name,'i'));
    const a=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    assert.deepEqual(a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],name);
  }
  await page.getByRole('button',{name:'Bayesian inference'}).focus();
  await page.keyboard.press('Enter');await ready();
  await page.selectOption('#count','0');await ready();
  assert.match(await page.locator('#panel').innerText(),/0\.0000/);
  assert.equal(await page.getByRole('button',{name:'Bayesian inference'}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('input,textarea,form').count(),0);
  await page.setViewportSize({width:390,height:844});
  for(const name of ['Population PK','Model comparison','Bayesian inference','Uncertainty','Validation']){
    await page.getByRole('button',{name,exact:true}).click();await ready();
    const fit=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
    assert.ok(fit,'horizontal document overflow: '+name);
  }
  assert.match(await page.locator('#panel').innerText(),/600/);
  assert.match(await page.locator('#panel').innerText(),/95\.0%/);
  assert.match(await page.locator('#panel').innerText(),/96\.0%/);
  assert.deepEqual(errors,[]);
  console.log('All five research views: desktop and mobile, keyboard, axe WCAG A/AA scan, archived totals, no runtime errors.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
