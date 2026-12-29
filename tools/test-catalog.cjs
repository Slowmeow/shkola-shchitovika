// node tools/test-catalog.cjs <URL> [screenshot directory]
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=process.argv[2]||'http://127.0.0.1:8786/index.html',folder=process.argv[3];
if(folder)fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultNavigationTimeout(90000);
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const q=s=>page.locator(s).first(),click=async s=>q(s).click();
  async function go(hash,sel){await page.goto(base+'#'+hash);await q(sel).waitFor();}
  await go('products.221-413','[data-port]');
  const total=await page.evaluate(()=>[SHK.products.length,SHK.seriesPapers.length]);
  console.log('Products, PDF',total);
  if(folder)await page.waitForTimeout(2450);
  assert(total[0]>=2335 && total[1]>=338);
  for(const [w,h] of [[1440,980],[390,844],[320,760]]){
   await page.setViewportSize({width:w,height:h});
   await page.evaluate(w=>document.documentElement.dataset.theme=w===320?'dark':'light',w);
   async function shot(label){
    await page.evaluate(()=>document.fonts.ready);
    if(folder)await q('.xp-pop').waitFor({state:'hidden',timeout:12000});
    const excess=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(excess<=1,label+' '+w+' overflow '+excess);
    if(folder)await page.screenshot({path:path.join(folder,label+'-'+w+'.png')});
   }
   await go('products.221-413','.contact-demo');
   assert.equal(await page.locator('[data-port]').count(),3);
   await click('[data-port="2"]');
   assert.match(await q('[data-contact-result]').innerText(),/Гнездо 2 связано/);
   await shot('wago');
   await click('[data-port="2"]');
   assert.equal(await q('[data-port="2"]').getAttribute('aria-pressed'),'false');
   await click('[data-inspect="221-413"]');await q('.sample-viewport canvas').waitFor();
   await click('[data-hinge]');await q('[data-hinge][aria-pressed=true]').waitFor();await page.waitForTimeout(100);
   await shot('hinge');await click('[data-angle=side]');await click('[data-hinge]');await click('.close-stage');
   await click('[data-compare]');await q('[data-item=two]').selectOption('221-613');await shot('term-pair');
   await click('[data-compare]');
   await go('products.00-00018928','.cable-mass');
   assert.match(await q('.cable-mass').innerText(),/177,1/);
   assert.match(await q('.prod-column a.btn').getAttribute('href'),/#page=41$/);
   await q('[data-mass]').fill('200');
   assert.match(await q('[data-weight]').innerText(),/35,42/);
   await shot('power');
   await go('products.cable','[data-wire="0"]');
   await q('[data-wire="0"]').selectOption({label:'Монтажный'});
   await q('[data-wire="1"]').selectOption({label:'0,75 мм²'});
   await q('[data-wire="2"]').selectOption({label:'Пар · 2'});
   await q('.wire-readout').waitFor();
   assert.match(await q('.wire-readout').innerText(),/2 × 2 × 0,75/);
   await shot('cables');
   await click('.why-choice a');await page.waitForURL(/lesson.cables/);await page.goBack();
   assert.equal(await q('[data-wire="0"]').inputValue(),'Монтажный');
   await q('[data-model-search]').fill('No such item');await click('[data-reset]');await page.waitForURL(/#products$/);await q('[data-wires][hidden]').waitFor({state:'attached'});
   await q('[data-model-search]').fill('KA-DP10-1-010');
   assert.equal(await q('[data-item=one]').inputValue(),'KA-DP10-1-010');
   await shot('afdd');
   await click('[href="#products.papers"]');await q('[data-lib=q]').fill('C9F34116');
   await shot('papers');
   await click('.paper-entry .btn');await q('[data-model-search]').fill('C9F34116');
   assert.equal(await q('[data-item=one]').inputValue(),'C9F34116');
   assert.match(await q('.prod-column a.btn').getAttribute('href'),/#page=14$/);
   await shot('city');
   await page.goBack();await q('[data-lib=q]').waitFor();await click('[data-clear]');
   await click('[data-pass]');
   assert.equal(await page.locator('.paper-entry').count(),await page.evaluate(()=>SHK.seriesPapers.filter(p=>/паспорт/i.test(p.type)).length));
   await click('[data-clear]');
   await go('products.2273-208','.contact-demo');await click('[data-port="8"]');
   await shot('eight');await click('[data-port="8"]');
   await go('products.mb24-36b','[data-inspect="mb24-36b"]');
   assert.match(await q('.prod-column a.btn').getAttribute('href'),/#page=2$/);
   await click('[data-inspect="mb24-36b"]');await q('.sample-viewport canvas').waitFor();
   const door=q('[data-hinge]');
   await door.focus();await page.keyboard.press('Enter');assert.equal(await door.innerText(),'Закрыть дверь');
   await page.waitForTimeout(120);await shot('box');
   await click('[data-angle=side]');await click('[data-angle=front]');
   await click('[data-hinge]');assert.equal(await door.innerText(),'Открыть дверь');
   await click('.close-stage');await page.goBack();await q('.contact-demo').waitFor();
   console.log(w,'passed');
  }
  const arts=await page.evaluate(()=>Object.keys(SHK.studyParts));
  assert.equal(arts.length,17);
  for(const key of arts){
   await go('products.'+key,'[data-inspect="'+key+'"]');
   await click('[data-inspect="'+key+'"]');await q('.sample-viewport canvas').waitFor();
   assert.match(await q('.sample-stage [role=status]').innerText(),/Blender/);
   if(await q('[data-hinge]').isVisible())await click('[data-hinge]');
   await click('.close-stage');
  }
  console.log('Study models:',arts.length);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
