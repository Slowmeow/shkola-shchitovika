// node tools/test-sim-browser.cjs [URL index.html или путь к переносимой школе] [ширина...]
// Без адреса — локальная сборка с проверкой SRI, без запуска сервера.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const src=process.argv[2],offline=!src||src==='-';
const url=offline?'https://school.test/index.html':/^https?:/.test(src)?src:pathToFileURL(src).href;
const sizes=process.argv.length>3?process.argv.slice(3).map(Number):[1440,390,320];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const width of sizes){
      const mobile=width<600,errors=[];
      const context=await browser.newContext({viewport:{width,height:mobile?width===320?640:844:930},isMobile:mobile,
        hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce',colorScheme:width===320?'dark':'light'});
      const page=await context.newPage();
      if(offline)await page.route('https://school.test/**',r=>r.fulfill({path:path.join(root,new URL(r.request().url()).pathname)}));
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
      const $=s=>page.locator(s).first();
      const click=s=>mobile?$(s).tap():$(s).click();
      const act=(a,id)=>click('.sim [data-act="'+a+'"]'+(id?'[data-id="'+id+'"]':'')+':visible');
      const lamps=()=>page.locator('.sim-lights button').evaluateAll(ns=>ns.map(n=>+n.classList.contains('is-lit')).join(''));
      const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('shk:workshop:1')));
      const ready=()=>$('.sim-canvas canvas:visible,.sx-window canvas:visible').waitFor();
      const checkLayout=async()=>assert.deepEqual(await page.locator('.sim-top,.sim-head,.sim-content,.sim-dock,.sim-tag-grid,.sim-tape-line,.sim-guide').evaluateAll(
        ns=>ns.filter(n=>n.clientWidth&&n.scrollWidth-n.clientWidth>1).map(n=>n.className)),[]);
      page.setDefaultTimeout(16000);
      await page.goto(url+(url.startsWith('file:')?'':'#sim'),{timeout:100000,waitUntil:'domcontentloaded'});
      if(!url.startsWith('file:')||new URL(page.url()).hash==='#sim')await ready();
      else{await page.goto(url+'#sim');await ready();}
      const draft=await page.evaluate(()=>JSON.stringify(SHK.store.data.draft));
      const version=await page.evaluate(()=>document.querySelector('script[src*="simulation.js"]')?.src||'local');
      await act('panel');await act('circuit');await act('blind');await checkLayout();
      assert.equal(await page.locator('.sim-marks button:visible').count(),0);
      assert(!(await $('.sim-content').innerText()).includes('Ввод'));
      await act('toggle','QF2');assert.equal(await lamps(),'011');
      await act('zone','2');await $('[data-tape]').fill('Фонарь');
      await act('stick');await act('verify-tag');
      assert.match(await $('.sim-judge').innerText(),/Наклейка не совпала/);
      await act('zone','2');await act('zone','0');await $('[data-tape]').fill('Верстак');
      await act('stick');await act('verify-tag');
      assert.match(await $('.sim-judge').innerText(),/Назначение совпало/);
      await act('sticker','QF3');await $('[data-tape]').fill('Запись после перезагрузки');
      await page.reload({waitUntil:'domcontentloaded',timeout:100000});await ready();await act('circuit');
      assert.equal(await $('[data-tape]').inputValue(),'Запись после перезагрузки');
      await click('.sim-wire-choice summary');await act('all-off');
      await $('[data-link=S2]').selectOption('QF2');
      for(let i=1;i<=4;i++)await act('toggle','QF'+i);
      assert.equal(await lamps(),'111');
      await act('toggle','QF2');assert.equal(await lamps(),'001');
      await act('verify-tag');assert.match(await $('.sim-judge').innerText(),/Пропущены на наклейке/);
      await act('mystery');assert.equal(await lamps(),'111');
      await act('undo');await ready();assert.equal(await lamps(),'001');
      await page.keyboard.press('b');assert(!(await read()).free.tape.on);
      await act('close');await act('route');await click('[data-rt=zoom]');await click('.sim-conduit summary');await checkLayout();
      await click('[data-rt=section]');await checkLayout();await act('close');
      await page.goto(url+'#lesson.mcb',{timeout:100000});await click('.sim-entry');await click('.st-head a[data-go="sim.mcb"]');await ready();
      await act('learn-find');await act('learn-next');await act('toggle','QF2');await act('learn-check','0');
      assert.equal((await read()).progress.mcb,4);await checkLayout();
      assert.equal(await page.evaluate(()=>JSON.stringify(SHK.store.data.draft)),draft);
      assert.deepEqual(errors,[]);
      console.log('OK',width,version);
      await context.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
