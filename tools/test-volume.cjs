// Из корня проекта запустить python -m http.server 8783 --bind 127.0.0.1
// Во втором окне node tools/test-volume.cjs [URL index.html] [каталог снимков и GLB]
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8783/index.html',out=process.argv[3];
async function run(browser,touchMode){
 const context=await browser.newContext({viewport:touchMode?{width:390,height:844}:{width:1440,height:960},
   serviceWorkers:'block',reducedMotion:'reduce',isMobile:touchMode,hasTouch:touchMode});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 const $=s=>page.locator(s).first(),click=s=>$(s).click(),frame=$('.vol-render canvas');
 const wait=async()=>{await frame.waitFor();await page.waitForTimeout(300);};
 const shot=async n=>{await page.waitForTimeout(250);if(out)await page.screenshot({path:out+'/'+n+(touchMode?'-mobile':'')+'.png'});};
 const file=async name=>{
   const promise=page.waitForEvent('download');await click('[data-vexport]');const d=await promise;
   assert.equal(d.suggestedFilename(),name+'.glb');assert.equal(await d.failure(),null);
   if(out&&!touchMode)await d.saveAs(out+'/'+name+'.glb');
 };
 await page.goto(base+'#builder.3d');await wait();
 assert.equal(await page.locator('#volSelect option').count(),16);
 await shot('volume');
 await click('[data-vwire]');assert.equal(await $('[data-vwire]').getAttribute('aria-pressed'),'false');
 await click('[data-vwire]');
 await file('panel');
 await $('#volSelect').selectOption('QF1');
 await $('[data-trace]').selectOption({index:1});await shot('trace');
 assert.equal(await $('[data-pose=flat]').getAttribute('aria-pressed'),'true');
 await click('[data-solo]');await shot('module');await file('QF1');
 await click('[data-all]');await click('[data-vclose]');
 await shot('builder');
 // Используем реальную камеру только для проекции в координаты экрана.
 const hook=()=>page.evaluate(()=>{
   const original=SHK.volumeModel;
   SHK.volumeModel=(P,T)=>{
     const model=original(P,T);
     window.g3={P,T,model};
     model.devices[0].children[0].onBeforeRender=(renderer,scene,cam)=>window.cam3=cam;
     return model;
   };
 });
 const client=await context.newCDPSession(page);
 const touch=(type,p=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints:p.map(([x,y],id)=>({x,y,id:id+1}))});
 const drag=async(a,b)=>{
   if(touchMode)await touch('touchStart',[a]);else{await page.mouse.move(...a);await page.mouse.down();}
   for(let i=1;i<=5;i++){
     const p=a.map((v,j)=>v+(b[j]-v)*i/5);
     if(touchMode)await touch('touchMove',[p]);else await page.mouse.move(...p);
   }
   if(touchMode)await touch('touchEnd');else await page.mouse.up();
   await page.waitForTimeout(180);
 };
 const coords=async(row,x)=>page.evaluate(([r,x])=>{
   const {P,T}=window.g3,K=SHK.edCore,d=P.devs.find(t=>t.id==='QF1');
   const rect=document.querySelector('.vol-render canvas').getBoundingClientRect();
   const pt=(row,x)=>{
     const g=K.devGeo({...d,row,x});
     const pos=new T.Vector3(g.x+g.w/2,-K.railY(row),72).project(cam3);
     return [rect.left+rect.width*(1+pos.x)/2,rect.top+rect.height*(1-pos.y)/2];
   };
   return [pt(d.row,d.x),pt(r,x)];
 },[row,x]);
 await hook();await click('[data-volume]');await wait();
 await $('#volSelect').selectOption('QF1');
 await $('[data-trace]').selectOption({index:1});
 assert.equal(await page.evaluate(()=>g3.model.groups.filter(g=>g.visible&&g.userData.kind==='wire').length),1);
 await click('[data-all]');await page.waitForTimeout(300);
 assert.equal(await page.evaluate(()=>g3.model.groups.filter(g=>g.visible&&g.userData.kind==='wire').length),58);
 if(touchMode){
   await touch('touchStart',[[142,330],[222,330]]);await touch('touchMove',[[121,335],[256,335]]);await touch('touchEnd');
   await page.waitForTimeout(120);
   assert.ok(await page.evaluate(()=>cam3.top<340));
 }
 await drag([160,300],[205,355]);
 assert.equal(await $('[data-pose=home]').getAttribute('aria-pressed'),'false');
 await click('[data-pose=flat]');await click('[data-mode=move]');
 const rect=await frame.boundingBox();
 await drag(...await coords(0,2));assert.ok(await $('[data-vapply]').isDisabled());
 assert.equal(await $('#volSelect').inputValue(),'QF1');
 await drag(...await coords(1,13));
 assert.ok(await $('[data-vapply]').isEnabled());
 assert.deepEqual(await frame.boundingBox(),rect);
 await click('[data-vundo]');assert.ok(await $('[data-vapply]').isDisabled());
 await click('[data-vredo]');assert.ok(await $('[data-vapply]').isEnabled());
 await click('[data-vapply]');await frame.waitFor({state:'detached'});
 const plan=()=>page.evaluate(()=>SHK.getBuilderCfg().railPlan?.slots[0]);
 assert.deepEqual(await plan(),[1,13]);
 await page.waitForTimeout(550);await page.reload();await $('[data-volume]').waitFor();assert.deepEqual(await plan(),[1,13]);
 if(touchMode){
   await page.setViewportSize({width:320,height:680});await click('[data-volume]');await wait();
   assert.ok(await page.evaluate(()=>document.querySelector('.vol-view').scrollWidth<=320));
   await click('[data-vclose]');await page.setViewportSize({width:390,height:844});
 }
 await page.goto(base+'#editor');await $('[data-volume]').waitFor();await hook();
 await shot('editor');
 await click('[data-volume]');await wait();
 await click('[data-pose=flat]');await click('[data-mode=move]');
 const [first,slot]=await page.evaluate(()=>{
   const K=SHK.edCore,P=SHK.ed.P,d=P.devs.find(t=>t.id==='QF1');
   for(let row=P.rows-1;row>=0;row--)for(let x=K.cap(P,row)-d.w;x>=0;x--){
     if(K.rail(P,row).kind!=='plate'&&K.fits(P,row,x,d.w,d.id)&&(row!==d.row||x!==d.x))return [[d.row,d.x],[row,x]];
   }
 });
 const now=()=>page.evaluate(()=>{const d=SHK.ed.P.devs.find(t=>t.id==='QF1');return [d.row,d.x];});
 await drag(...await coords(...slot));
 await click('[data-vapply]');await frame.waitFor({state:'detached'});
 assert.deepEqual(await now(),slot);
 await page.keyboard.press('Control+z');assert.deepEqual(await now(),first);
 assert.deepEqual(errors,[]);
 console.log('OK',touchMode?'touch 390 + 320':'desktop','builder [1,13], editor',first,slot,'GLB ×2');
 await context.close();
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{await run(browser,false);await run(browser,true);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
