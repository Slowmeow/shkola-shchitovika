// Установить playwright и Chrome. Из корня репозитория запустить python -m http.server 8783 --bind 127.0.0.1
// Во втором окне запустить node tools/test-browser.cjs [порт]. Используются только временные профили.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const port=Number(process.argv[2]||8783);
const base='http://127.0.0.1:'+port+'/index.html#';

async function run(browser,touchMode){
  const context=await browser.newContext({
    viewport: touchMode?{width:390,height:844}:{width:1440,height:960},
    hasTouch:touchMode,isMobile:touchMode,serviceWorkers:'block',reducedMotion:'reduce'
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(20000);
  const $=s=>page.locator(s).first(),click=s=>$(s).click();
  const go=async r=>{await page.goto(base+r);await page.waitForSelector('#view>*');};
  const pane=k=>click('[data-pane="'+k+'"]');
  const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  await go('builder');
  await page.waitForSelector('.studio');
  if(touchMode){
    const client=await context.newCDPSession(page);
    const touch=(type,p)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p[0],y:p[1],id:1}]:[]});
    const [a,b]=await page.evaluate(()=>{
    const svg=document.querySelector('.st-scroll svg.panel-svg'),bb=svg.querySelector('[data-dev="QF1"]').getBoundingClientRect(),at=[bb.x+bb.width/2,bb.y+bb.height/2],k=svg.getScreenCTM().a;
    return [at,[at[0]+13*Number(svg.dataset.unit)*k,at[1]+Number(svg.dataset.pitch)*k]];
    });
    await touch('touchStart',a);for(let i=1;i<=12;i++)await touch('touchMove',a.map((v,k)=>v+(b[k]-v)*i/12));await touch('touchEnd');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(()=>SHK.getBuilderCfg().railPlan?.slots[0]),[1,13]);
    console.log('touch OK');
    await page.locator('[data-undo]').tap();
    await page.locator('[data-scale="1"]').tap();await page.locator('[data-scale="1"]').tap();

    await page.locator('[data-scale="0"]').tap();await click('[data-pane="lines"]');await click('[data-add]');await click('[data-k="custom"]');
    await $('#lName').fill('Длинное название потребителя, зона питания оборудования кухни и балкона '.repeat(2));await click('#sheetBg [data-close]');
    await $('.line-item:last-child').scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
    await click('[data-pane="input"]');await click('[data-pane="panel"]');
    await go('editor');
    await page.waitForSelector('.ed-canvas svg');
    assert.equal(await overflow(),0);
    await click('[data-rtab=edit]');await click('[data-rtab=home]');
    assert.equal(await page.locator('[data-ribbon]').evaluate(e=>e.scrollWidth-e.clientWidth),0);
    await click('[data-act=zoom-fit]');
  }else{
    const model=()=>page.evaluate(()=>{const r=SHK.engine.build(SHK.getBuilderCfg());return {name:r.cfg.name,ph:r.cfg.phases,lines:r.lines.length,errs:r.checks.filter(c=>c.level==='err').length,plan:r.cfg.railPlan,slots:r.devices.map(d=>[d.id,d.rail,d.x]),width:r.layout.W};});
    const drag=async(id,dx,dy,esc=false)=>{
    const [p,d]=await page.evaluate(([id,dx,dy])=>{
    const panel=document.querySelector('.st-scroll .panel-svg');
    const b=panel.querySelector('[data-dev="'+id+'"]').getBoundingClientRect();
    const pt=[b.x+b.width/2,b.y+b.height/2];
    const k=panel.getScreenCTM().a;
    return [pt,[pt[0]+k*dx*panel.dataset.unit,pt[1]+k*dy*panel.dataset.pitch]];
    },[id,dx,dy]);
    await page.mouse.move(...p);await page.mouse.down();await page.mouse.move(...d,{steps:10});
    if(esc)await page.keyboard.press('Escape');
    await page.mouse.up();
    };

    await click('.st-switch');await page.locator('.st-switch').nth(3).click();

    await click('.st-focus');assert(await $('.st-inspector').isVisible());

    await click('.st-focus');
    for(const k of ['phase','zero','off','all']){
    await click('[data-wires]');assert.equal(await $('.panel-svg').getAttribute('data-show'),k);
    }
    await click('[data-scale="1"]');await click('[data-scale="0"]');
    const first=await model();
    await drag('QF1',2,0);assert.deepEqual((await model()).slots,first.slots);
    await drag('QF1',13,1,true);assert.deepEqual((await model()).slots,first.slots);
    await drag('QF1',13,1);
    const moved=await model();assert.deepEqual(moved.slots[0],['QF1',1,13]);
    await click('[data-undo]');assert.deepEqual((await model()).slots,first.slots);
    await click('[data-redo]');assert.deepEqual((await model()).slots,moved.slots);
    await page.reload();await page.waitForSelector('.studio');assert.deepEqual((await model()).slots,moved.slots);
    await drag('QF2',-2,1);
    assert.equal((await model()).slots[4][1],1);await pane('input');await click('[data-seg=phases] [data-v="3"]');await $('#bWidth').selectOption('18');
    await $('#bKw').fill('15');await $('#bKw').blur();
    await pane('panel');assert.equal(await page.locator('.st-phase').count(),3);await click('[data-power="all"]');
    await pane('lines'); await click('[data-import]'); const ta=$('#sheetBg textarea');await ta.fill('Ошибка;zzz;10');
    assert(await $('[data-apply]').isDisabled());await click('[data-demo]');await click('[data-apply]');
    assert.equal((await model()).lines,12);await click('[data-edit]');await $('#lMethod').selectOption('A2');await $('#lSec').selectOption('1.5');await $('#lFactor').fill('0.45');await $('#lFactor').blur();
    await click('#sheetBg [data-close]');await pane('checks');await pane('scheme');await page.waitForSelector('.svgbox svg');
    await pane('bom');await $('[data-key="price"]').fill('155.50');await $('[data-key="code"]').fill('ART-7');

    await click('[data-save]');await page.reload();await pane('bom');assert.equal(await $('[data-key="code"]').inputValue(),'ART-7');
    await click('[data-new]'); await pane('panel');await click('[data-add]');await click('[data-k="light"]');await click('#sheetBg [data-close]');assert.equal((await model()).lines,1);
    await click('[data-my]');await click('[data-o]');assert.equal((await model()).lines,12);
    await click('[data-tpl]');await click('[data-t]');await pane('steps');
    const box=$('.guide-picture .svgbox');
    assert(await box.evaluate(e=>e.scrollHeight<=e.clientHeight+1));
    await click('.guide-picture [data-z="+"]');
    const width=()=>$('.guide-picture .panel-svg').evaluate(e=>e.getBoundingClientRect().width);
    const zoomed=await width();
    await click('[data-sn]');await click('[data-sp]');
    assert.equal(await width(),zoomed);
    await click('.guide-picture [data-z="0"]');
    assert(await width()<zoomed);
    await $('[data-sr]').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
    assert.equal(await $('[data-sr]').inputValue(),'2');
    await pane('panel');if(await $('[data-toeditor]').isEnabled()){await click('[data-toeditor]');await page.waitForSelector('.ed-canvas svg');await page.goBack();await page.waitForSelector('.studio');}
    await go('editor');await page.waitForSelector('.ed-canvas svg');
    await page.evaluate(()=>{const E=SHK.ed;E.api.commit(()=>{E.P=SHK.edCore.blank(2,12);E.zoom=-1;E.sel=null},false,true)});
    const state=()=>page.evaluate(()=>{const E=SHK.ed;return {devs:E.P.devs.map(d=>[d.id,d.row,d.x]),wires:E.P.wires.length,drag:E.drag?.kind,hist:E.hist.length,zoom:E.zoom}});
    const boardPos=(x,row=0)=>page.evaluate(([x,row])=>{const K=SHK.edCore,svg=document.querySelector('.ed-canvas svg'),q=new DOMPoint(K.G.SD+(x+.5)*K.G.MOD,K.railY(row)).matrixTransform(svg.getScreenCTM());return [q.x,q.y]},[x,row]);
    const mid=async s=>{const b=await page.locator(s).first().boundingBox();return [b.x+b.width/2,b.y+b.height/2]};
    const dragInEditor=async(a,b,how='up')=>{await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(...b,{steps:10});await page.waitForTimeout(70);
    if(how==='esc')await page.keyboard.press('Escape');
    if(how==='cancel')await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:SHK.ed.drag.pointerId})));
    await page.mouse.up();await page.waitForTimeout(80)};
    const card='.ed-card[data-sid="ekf-av6"]';
    await dragInEditor(await mid(card),await boardPos(2,0));console.log('add',await state());assert.deepEqual((await state()).devs,[['QF1',0,2]]);
    await dragInEditor(await boardPos(2),await boardPos(4,1),'esc');assert.deepEqual((await state()).devs,[['QF1',0,2]]);
    await dragInEditor(await boardPos(2),await boardPos(4,1),'cancel');assert.deepEqual((await state()).devs,[['QF1',0,2]]);
    await dragInEditor(await boardPos(2),await boardPos(4,1));console.log('move',await state());assert.deepEqual((await state()).devs,[['QF1',1,4]]);
    await page.keyboard.press('Control+z');assert.deepEqual((await state()).devs,[['QF1',0,2]]);
    await page.keyboard.press('Control+y');assert.deepEqual((await state()).devs,[['QF1',1,4]]);
    await dragInEditor(await boardPos(4,1),[30,30]);assert.deepEqual((await state()).devs,[['QF1',1,4]]);
    await page.locator(card).first().click();assert.equal((await state()).devs.length,2);
    const start='[data-tdev="QF1"][data-tpin="L"]',end='[data-tdev="QF2"][data-tpin="L"]';
    await dragInEditor(await mid(start),await mid(end));console.log('wire',await state());assert.equal((await state()).wires,1);
    await page.keyboard.press('Control+z');assert.equal((await state()).wires,0);
    await page.locator(start).click();await page.locator(end).click();assert.equal((await state()).wires,1);
    const z0=(await state()).zoom;await page.mouse.move(...await boardPos(4,1));await page.keyboard.down('Control');await page.mouse.wheel(0,-120);await page.keyboard.up('Control');await page.waitForTimeout(80);assert((await state()).zoom>z0);
    await page.setViewportSize({width:320,height:680});await go('builder');
    for(const k of ['input','panel','lines','groups','checks','bom','scheme','steps']){
      await pane(k);assert.equal(await overflow(),0,'Ширина вкладки '+k);
    }
  }
  await go('lesson.danger');
  await click('[data-nextpage]');
  await page.locator('[data-read]').last().click();await click('.opt');
  await page.reload();assert(await $('.opt').isDisabled());await click('[data-prevpage]');
  const check=await page.evaluate(()=>{
    const lessons=SHK.course.flatMap(m=>m.lessons);
    return {count:lessons.length,empty:lessons.filter(l=>!SHK.tts.handlers.lesson(l.id)?.paras?.length).map(l=>l.id)};
  });
  assert(check.count>=127);assert.deepEqual(check.empty,[]);
  await go('ref.norms');await $('#normFilter').fill('7.1.83');
  assert(await $('#normMatches .li').isVisible());
  await click('[data-accept]');await click('#sheetBg input');await page.keyboard.press('Escape');
  await click('[data-accept]');assert(await $('#sheetBg input').isChecked());await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);
  await context.close();
  console.log(touchMode?'Сенсорный режим проверен':'Управление мышью и клавиатурой проверено');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    await run(browser,false);await run(browser,true);
    const context=await browser.newContext({serviceWorkers:'allow'});
    const page=await context.newPage();
    let loads=0;
    page.on('load',()=>loads++);
    await page.goto(base+'builder');
    await page.waitForSelector('.studio');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await page.waitForTimeout(500);
    assert.equal(loads,1,'Подключение офлайн-кэша не должно перезапускать приложение');
    await context.setOffline(true);
    await page.reload();await page.waitForSelector('.studio');
    await page.locator('.st-switch').first().click();
    await page.locator('[data-volume]').first().click();
    await page.waitForSelector('.vol-render canvas');
    await page.waitForSelector('[data-vexport]:enabled');
    await page.locator('[data-vclose]').click();
    await context.close();
    console.log('Первая установка без перезагрузки и повторный вход без сети проверены');
  }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
