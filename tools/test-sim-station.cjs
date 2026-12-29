// Прохождение на 3D стенде. Проверяем состояние, воздействуем только жестами.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),src=process.argv[2]||'-',dest=process.env.QA_STATION;
const url=src==='-'?'https://school.test/index.html':/^https?:/.test(src)?src:require('node:url').pathToFileURL(src).href;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 for(const width of (process.argv.length>3?process.argv.slice(3).map(Number):[1440,390,320])){
  const touch=width<600,ctx=await browser.newContext({viewport:{width,height:width===320?640:touch?844:930},isMobile:touch,hasTouch:touch,serviceWorkers:'block',colorScheme:width===320?'dark':'light',reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[];
  if(src==='-')await page.route('https://school.test/**',r=>r.fulfill({path:path.join(root,new URL(r.request().url()).pathname)}));
  page.on('pageerror',err=>{errors.push(err.message);console.log(String(err.stack).slice(0,350));});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200));}});
  const $=q=>page.locator(q).first(),wait=t=>page.waitForTimeout(t),click=q=>touch?$(q).tap():$(q).click();
  const shot=async n=>{if(dest){require('fs').mkdirSync(dest,{recursive:true});await page.screenshot({path:path.join(dest,n+'-'+width+'.png')});}};
  const field=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('shk:workshop:1')).jobs.terminal.field);
  page.setDefaultTimeout(15500);page.setDefaultNavigationTimeout(100000);
  async function ready(){
    await click('.sj-goal [data-act="station"]');
    await $('.sb-view canvas').waitFor();await wait(640);
  }
  try{
   await page.goto(url+'#sim.job-terminal',{waitUntil:'domcontentloaded'});
   await $('.sj-goal').waitFor();await wait(510);await shot('goal');await ready();
   const b=await $('.sb-view').boundingBox();
   const s=Math.min(b.width/1130,b.height/730),t=Math.atan(280/1350);
   const p=(x,y,z=10)=>[b.x+b.width/2+x*s,b.y+b.height/2-(y*Math.cos(t)+z*Math.sin(t))*s];
   const cd=await ctx.newCDPSession(page);
   const send=(type,v)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:v?[{x:v[0],y:v[1],id:1}]:[]});
   const start=async v=>{if(touch)await send('touchStart',v);else{await page.mouse.move(...v);await page.mouse.down();}};
   const move=async v=>touch?send('touchMove',v):page.mouse.move(...v);
   const end=async()=>{if(touch)await send('touchEnd');else await page.mouse.up();await wait(225);};
   const drag=async(a,b,name)=>{await start(a);for(let i=1;i<=10;i++){await move(a.map((x,j)=>x+(b[j]-x)*i/10));await wait(21);if(i===7&&name)await shot(name);}await end();};
   const grab=async (i,id)=>{const a=p(-465+i*107,144);await start(a);await end();assert.equal((await field()).tool,id);};
   await shot('desk');await grab(0,'cutters');
   await start(p(130,-125));await wait(220);await shot('contact');await end();
   assert.equal((await field()).cut,.63);await shot('cut');
   await click('[data-b=undo]');assert.equal((await field()).cut,1);
   await drag(p(40,-125),p(130,-125));
   assert.equal((await field()).cut,.63);
   await grab(1,'stripper');await drag(p(130,-125),p(243,-125),'strip');
   assert((await field()).stripped);
   await click('[data-b=hand]');
   const slot=p(358,-11,84),screw=p(358,18.5,110);
   await drag(p(130,-125),slot,'lead');
   assert.equal((await field()).seat,'QF3');
   await shot('inserted');
   await click('[data-b=gloves]');await grab(4,'driver');
   await start(screw);
   const radius=touch?25:53;
   for(let j=0;j<=30;j++){
    const a=2*Math.PI*j/24;
    await move([screw[0]+radius*Math.cos(a),screw[1]+radius*Math.sin(a)]);
    await wait(17);if(j===16)await shot('turn');
   }
   await end();assert.equal((await field()).turns,2*Math.PI);
   await click('[data-b=hand]');await drag(slot,[slot[0]-26,slot[1]+18]);
   assert((await field()).retained);
   await shot('held');await click('[data-b=goal]');await click('[data-act=verify-work]');
   assert((await field()).done);
   await page.reload({waitUntil:'domcontentloaded'});await ready();
   assert.equal((await field()).seat,'QF3');assert((await field()).done);
   await click('[data-b=zoom]');await wait(380);await shot('zoom');
   await click('[data-b=tools]');await $('[data-sj-search]').fill('xyz-no-tool');
   await $('.sb-bag .sj-empty').waitFor();await $('[data-sj-search]').fill('обжим');
   await click('.sb-bag [data-id=crimper]');assert.equal((await field()).tool,'crimper');
   await click('[data-b=back]');await $('.sim-canvas canvas').waitFor();
   assert.deepEqual(errors,[]);
   console.log('OK',width,'· 63 см, отмена, зачистка, QF3, вращение, удержание, возврат, сохранение, поиск');
  }catch(e){await shot('fail');console.error(await $('.sim').innerText().then(s=>s.slice(-300)).catch(()=>''));throw e;}
  finally{await ctx.close();}
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
