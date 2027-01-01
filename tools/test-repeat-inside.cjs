'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:8783/');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[];
 try{
 for(const [width,height,phone]of [[1366,820,false],[390,824,true],[320,640,true]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,serviceWorkers:'block',reducedMotion:'reduce',colorScheme:phone?'dark':'light'});
  const p=await ctx.newPage();p.setDefaultTimeout(12000);p.setDefaultNavigationTimeout(45000);
  p.on('pageerror',err=>errors.push(err.message));
  p.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==base.origin)errors.push('external request')});
  p.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+': '+new URL(r.url()).pathname)});
  const get=sel=>p.locator(sel);
  const tap=sel=>phone?get(sel).tap():get(sel).click();
  const shot=async label=>{if(process.argv[3])await p.screenshot({path:process.argv[3]+'/recall-'+width+'-'+label+'.png'})};
  await p.goto(base+'#repeat',{waitUntil:'domcontentloaded'});await get('[data-flip]').waitFor();
  let inside=0,n=0,links=0;
  for(let j=0;j<2;j++){
   await tap('[data-deck="'+j+'"]');
   assert.equal(await get('.rep-at option').count(),23+j);
   for(let i=0;i<23+j;i++){
    await get('.rep-at select').selectOption(String(i));
    assert.equal(await get('.rep-recall').count(),0);
    await tap('[data-flip]');
    const recall=get('.rep-recall');
    assert(await recall.locator('h3').innerText());
    if(await get('[data-reveal]').count()){
     await tap('[data-reveal]');
     for(const a of [0,2,1]){
      await tap('[data-angle="'+a+'"]');
      await recall.locator('img').evaluate(i=>i.decode());
      assert.equal(await recall.locator('.rep-cut span').isVisible(),a!==0);
      assert.equal(await get('[data-angle][aria-pressed=true]').getAttribute('data-angle'),String(a));
     }
     if(!inside||inside===12){
      await recall.evaluate(el=>el.scrollIntoView({block:'start'}));await shot('angle'+inside);
      const title=await recall.locator('h4').innerText();
      await tap('[data-open-part]');await get('.atlas-overlay .atlas-reading').waitFor();
      assert((await get('.atlas-overlay .atlas-reading').innerText()).includes(title),title);
      await tap('.atlas-overlay [data-close]');await get('.atlas-overlay').waitFor({state:'hidden'});
      assert.equal(await recall.locator('h4').innerText(),title);
      assert.equal(await get('.rep-at select').inputValue(),String(i));
      links++;
     }
     inside++;
    }else{
     await tap('.rep-recall summary');assert(await recall.locator('p').isVisible());
     if(n-inside===0){await recall.evaluate(el=>el.scrollIntoView({block:'center'}));await shot('answer')}
     await tap('.rep-recall summary');assert(!await recall.locator('p').isVisible());
    }
    const faded=await recall.evaluate(el=>{
     const items=el.closest('.rep-face').querySelectorAll('h2,.mini-tip,.rep-recall header,.rep-recall summary,[data-angle],footer a');
     const light=c=>{
      const a=c.match(/[\d.]+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
      return a[0]*.2126+a[1]*.7152+a[2]*.0722;
     };
     const low=[];
     for(const node of items){
      let parent=node;
      while(parent&&getComputedStyle(parent).backgroundColor==='rgba(0, 0, 0, 0)')parent=parent.parentElement;
      const bg=light(parent?getComputedStyle(parent).backgroundColor:'rgb(255,255,255)'),fg=light(getComputedStyle(node).color);
      const value=(Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05);
      if(value<4.5)low.push([node.tagName,node.textContent.slice(0,16),value.toFixed(2)]);
     }
     return low;
    });
    assert.deepEqual(faded,[]);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'width '+width+' '+i);
    await tap('[data-flip]');assert.equal(await get('.rep-recall').count(),0);n++;
   }
  }
  assert.deepEqual({n,inside,links},{n:47,inside:22,links:2});
  console.log(width,'px',n,'cards',inside*3,'views',links,'returns');
  await ctx.close();
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack?.slice(0,980));process.exitCode=1;});
