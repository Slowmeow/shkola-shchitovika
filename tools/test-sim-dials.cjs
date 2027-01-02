// Проверка опубликованной страницы. Два ленивых пакета геометрии, настоящее перетаскивание и повторный вход без сети.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const index=new URL(process.argv[2]);
 assert.ok(index.protocol==='http:'&&['127.0.0.1','localhost'].includes(index.hostname)||index.href==='https://slowmeow.github.io/shkola-shchitovika/'||index.href==='https://slowmeow.github.io/shkola-shchitovika/index.html');
 const dir=process.env.QA_DIALS||path.join(require('node:os').tmpdir(),'shk-dials-check'),browser=await chromium.launch({channel:'chrome',headless:true});
 fs.mkdirSync(dir,{recursive:true});
 try {
 for(const width of (process.argv.length>3?process.argv.slice(3).map(Number):[1440,390,320])){
  const mobile=width<=520,ctx=await browser.newContext({viewport:{width,height:width===320?640:mobile?844:930},isMobile:mobile,hasTouch:mobile,colorScheme:width===320?'dark':'light',reducedMotion:'reduce'});
  const p=await ctx.newPage(),errors=[],addr=new Set(),assets=new Set();
  p.setDefaultTimeout(17400);p.setDefaultNavigationTimeout(127000);
  p.on('pageerror',e=>errors.push(e.message.slice(0,160)));
  p.on('console',m=>{if(/Content Security Policy|Недоступен макет|Failed to find a valid digest/i.test(m.text())) errors.push(m.text().slice(0,160));});
  p.on('request',req=>{const url=new URL(req.url());if(/^https?:/.test(url.protocol)&&url.origin!==index.origin)addr.add(url.origin);});
  p.on('response',r=>{if(r.request().resourceType()==='script'&&/sim-ex-(?:housings|ohm-forms)\.js/.test(r.url()))assets.add(r.url().split('/').pop().split('?')[0]);});
  const $=q=>p.locator(q).first(),ex=n=>'[data-ex='+n+']',tap=async q=>mobile?$(q).tap():$(q).click(),click=a=>tap(ex(a)),
    shot=async n=>p.screenshot({path:path.join(dir,n+'-'+width+'.png')}),
    ready=async()=>{await $('.sx-window canvas').waitFor();await p.waitForTimeout(300);},
    title=()=>$('.sx-caption strong').innerText(),
    open=async key=>{const route=await p.evaluate(k=>SHK.simJourney.route(k),key);
      await p.goto(index.href+'#'+route,{waitUntil:'domcontentloaded'});await ready();},
    overflow=async()=>{
      const issues=await p.evaluate(()=>[...document.querySelectorAll('.sx-bar,.sx-caption,.sx-controls,.sx-caption output,.sx-bar button')].filter(o=>o.clientWidth>0&&(o.scrollWidth>o.clientWidth+2||o.matches('output')&&o.scrollHeight>o.clientHeight+1)).map(o=>[o.tagName,o.className,o.scrollWidth,o.clientWidth,o.scrollHeight,o.clientHeight]));
      assert.deepEqual(issues,[]);
    };
  try{
   await p.goto(index.href+'#home',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.SHK?.simExhibit?.build);
   if(width===1440){
     await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:123000});
     await ctx.setOffline(true);
     await p.reload({waitUntil:'domcontentloaded'});
     await p.waitForFunction(()=>window.SHK?.simExhibit?.build);
   }
   await open('ohm');await shot('start');await overflow();
   assert.ok(await $(ex('full')+' span').isVisible());
   await click('act');await p.waitForFunction(()=>document.querySelector('.sx-scrub input').valueAsNumber===1000);
   await click('full');await $('.sx-controls').waitFor();await p.waitForTimeout(300);await overflow();
   await click('reset');
   if(width===1440){
    await p.mouse.move(404,485);await p.mouse.down();await p.mouse.move(405,454,{steps:10});await p.mouse.up();
    assert.match(await title(),/18 В \/ 6 Ом/, 'ручка '+await title());
    await click('act');assert.match(await title(),/12 В \/ 6 Ом/);await click('act');assert.match(await title(),/18 В \/ 6 Ом/);
   }
   for(let u=1;u<=4;u++){
     await tap('[data-u="'+u+'"]');
     for(let r=1;r<=4;r++){
       await tap('[data-r="'+r+'"]');
       const t=await title(),i=2*u/r,a=i.toFixed(2).replace('.',','),w=String(+(i*u*6).toFixed(2)).replace('.',',');
       assert.ok(t.includes((6*u)+' В / '+(3*r)+' Ом')&&t.includes(a+' А')&&t.includes(w+' Вт'), t);
       assert.equal(t.includes('≈'),Math.abs(i-+i.toFixed(2))>1.e-5,t);
       if(u===3&&r===3){await p.waitForTimeout(200);await shot('eighteen');await overflow();}
       if(u===1&&r===3){await p.waitForTimeout(180);await shot('rounded');await overflow();}
     }
   }
   const saved=await title();
   await p.keyboard.press('Escape');await $('.sx-scene.large').waitFor({state:'detached'});
   await p.waitForFunction(()=>document.querySelector('.sx-scrub input').valueAsNumber===1000);
   await click('full');assert.equal(await title(),saved);await click('reset');assert.match(await title(),/12 В \/ 6 Ом/);
   await click('full');await open('resistivity');
   const seek=$('.sx-scrub input');
   if(!await seek.isVisible())await click('full');
   for(const [key,expected]of [['Home','0,21'],['End','0,42'],['Home','0,21']]){
     await seek.press(key);
     await p.waitForFunction(v=>[...document.querySelectorAll('.sl-art svg,.sj-figure svg')].some(svg=>svg.textContent.includes(v)),expected);
     if(key==='End')await shot('resistance');
   }
   assert.deepEqual([...addr],[]);assert.deepEqual(errors,[]);
   assert.deepEqual([...assets].sort(),['sim-ex-housings.js','sim-ex-ohm-forms.js']);
   console.log('OK',width,'16 состояний + повтор, память, округление, график',width===1440?'без сети, регулятор, отмена и повтор':'касания');
  }catch(e){console.error(errors.slice(0,2));await shot('failed');throw e;}
  finally{await ctx.close();}
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
