'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const port=Number(process.argv[2]||8783);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const base='http://127.0.0.1:'+port+'/';
 try{
  const c=await browser.newContext({viewport:{width:1250,height:800}});
  const p=await c.newPage();p.setDefaultTimeout(54000);
  const external=[],errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(base).origin)external.push(r.resourceType());});
  await p.goto(base+'#home');
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await p.waitForFunction(()=>navigator.serviceWorker.controller);
  const meshes=()=>p.evaluate(async()=>{
    const names=(await caches.keys()).filter(x=>x.startsWith('shk-'));
    const cache=await caches.open(names[0]);
    return (await cache.keys()).map(x=>new URL(x.url).pathname).filter(m=>m.startsWith('/atlas/'));
  });
  assert.equal((await meshes()).length,0);
  await p.goto(base+'#inside.breaker.chute');
  await p.waitForSelector('.atlas-live');
  assert.deepEqual(await meshes(),['/atlas/breaker.bin']);
  await p.locator('[data-mode=build]').click();
  await p.locator('[data-remove]').click();
  await p.locator('[data-remove]').click();
  await c.setOffline(true);
  await p.reload();
  await p.waitForSelector('.atlas-live');
  await p.locator('[data-mode=build]').click();
  assert.match(await p.locator('.atlas-training').innerText(),/3 из/);
  await p.locator('.atlas-book').selectOption('rcd');
  await p.waitForFunction(()=>document.querySelector('.atlas-legend').innerText.includes('без 3D'));
  await p.locator('.atlas-stage img').evaluate(el=>el.decode());
  await p.locator('[data-look="2"]').click();
  await p.locator('.atlas-stage img').evaluate(el=>el.decode());
  await p.locator('[data-mode="quiz"]').click();await p.locator('[data-answer="1"]').click();
  await p.locator('.atlas-book').selectOption('breaker');await p.waitForSelector('.atlas-live');
  assert.deepEqual(await meshes(),['/atlas/breaker.bin']);
  await c.setOffline(false);
  await p.locator('.atlas-book').selectOption('rcd');await p.waitForSelector('.atlas-live');
  assert.equal((await meshes()).length,2);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Изолированный профиль. Установка без моделей, один просмотр — один файл. Возврат на шаг 3 без сети. Снимки и тест доступны без 3D.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err.stack?.slice(0,800));process.exitCode=1;});
