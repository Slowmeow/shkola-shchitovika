// node tools/test-sim-jobs-browser.cjs [URL index.html или путь к переносимой школе] [ширина...]
// Точки для мыши берём из проекции сцены. Игровое состояние меняет только интерфейс.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),src=process.argv[2],offline=!src||src==='-';
const url=offline?'https://school.test/index.html':/^https?:/.test(src)?src:pathToFileURL(src).href;
const sizes=process.argv.length>3?process.argv.slice(3).map(Number):[1440,390,320];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    for(const width of sizes){
      const mobile=width<600,errors=[];
      const ctx=await browser.newContext({viewport:{width,height:mobile?width===320?640:844:930},isMobile:mobile,
        hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce',colorScheme:width===320?'dark':'light'});
      const page=await ctx.newPage();
      if(offline)await page.route('https://school.test/**',r=>r.fulfill({path:path.join(root,new URL(r.request().url()).pathname)}));
      page.on('pageerror',err=>errors.push(err.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
      const $=s=>page.locator(s).first();
      const click=s=>mobile?$(s).tap():$(s).click();
      const act=(a,id)=>click('.sim [data-act="'+a+'"]'+(id?'[data-id="'+id+'"]':'')+':visible');
      const read=()=>page.evaluate(()=>{
        const state=JSON.parse(localStorage.getItem('shk:workshop:1'));
        return state.jobs[state.jobId]||state.free;
      });
      const ready=async()=>{await $('.sim-canvas canvas:visible,.sx-window canvas:visible').waitFor();await page.waitForTimeout(380);};
      const go=async route=>{await page.goto(url+'#'+route,{waitUntil:'domcontentloaded'});await ready();};
      const set=(key,v)=>$('[data-sj="'+key+'"]').selectOption(v);
      page.setDefaultTimeout(22000);page.setDefaultNavigationTimeout(100000);
      await page.goto(url+'#home',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.SHK?.simRoom!=null);
      await page.evaluate(()=>{
        const room=SHK.simRoom,create=SHK.simScene;
        SHK.simRoom=t=>window.jobRoom=room(t);
        SHK.simScene=async(...args)=>window.jobScene=await create(...args);
      });
      await go('sim.loads');
      const cd=await ctx.newCDPSession(page);
      const points=()=>page.evaluate(async()=>{
        const T=await SHK.loadThree(),b=document.querySelector('.sim-canvas canvas').getBoundingClientRect();
        const p=jobScene.position(),cam=new T.PerspectiveCamera(Math.min(92,Math.max(54,360/Math.PI*Math.atan(.62*b.height/b.width))),b.width/b.height,.005,54);
        cam.position.fromArray(p.eye);cam.quaternion.fromArray(p.quaternion);cam.updateMatrixWorld();
        return Object.fromEntries(['plug-kettle','kettle','X1','X2'].map(id=>{
          const v=new T.Vector3(...jobRoom.points[id]).project(cam);
          return [id,[b.x+b.width*(1+v.x)/2,b.y+b.height*(1-v.y)/2]];
        }));
      });
      const drag=async(a,b)=>{
        if(mobile){
          const send=(type,arr)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:arr.map(([x,y])=>({x,y,id:1}))});
          await send('touchStart',[a]);
          for(let i=1;i<=8;i++){
            await send('touchMove',[a.map((v,j)=>v+(b[j]-v)*i/8)]);
            await page.waitForTimeout(22);
          }
          await send('touchEnd',[]);
        }else{await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(...b,{steps:5});await page.mouse.up();}
        await page.waitForTimeout(220);
      };
      const m=await points();
      await drag(m['plug-kettle'],m.X1);assert.equal((await read()).power.plugs.X1,'kettle');
      await drag(m.X1,m['plug-kettle']);assert.equal((await read()).power.plugs.X1,'');
      await act('work-tab','line');await act('toggle','QF1');await set('grouped','common');await act('toggle','QF1');
      await act('work-tab','plug');
      for(const [id,x] of [['kettle','X1'],['heater','X2']]){
        await act('pick-device',id);await act('plug',x);await act('device-on',id);
      }
      await act('work-tab','heat');
      assert.match(await $('.sj-meter').innerText(),/18,26/);
      await act('step-time');if((await read()).c.on.QF2)await act('step-time');
      assert((await read()).power.tripped.QF2);
      await act('close');await act('walk');
      const eye=()=>page.evaluate(()=>jobScene.position().eye);
      const start=await eye();
      assert.equal(start[1],1.62);
      if(mobile){
        const b=await $('.sim-move [data-move=KeyA]').boundingBox();
        await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
        await page.waitForTimeout(520);
        await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        await page.keyboard.down('a');await page.waitForTimeout(520);await page.keyboard.up('a');
      }
      const releaseKey=async(code,down)=>{
        if(mobile){
          if(!down)return cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
          const b=await $('.sim-move [data-move='+code+']').boundingBox();
          await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
        }else await page.keyboard[down?'down':'up'](code==='KeyZ'?'z':'Space');
      };
      const saveFrame=async n=>{
        if(process.env.QA_STATION)await page.screenshot({path:path.join(process.env.QA_STATION,n+'-'+width+'.png')});
      };
      const end=await eye();
      assert.equal(end[1],start[1]);assert(Math.abs(end[0]-start[0])>.01);
      await releaseKey('KeyZ',true);
      await page.waitForFunction(()=>jobScene.position(true).eye[1]<1.16);
      await saveFrame('crouch');await releaseKey('KeyZ',false);
      await page.waitForFunction(()=>jobScene.position(true).eye[1]>1.60);
      await releaseKey('Space',true);
      await page.waitForFunction(()=>jobScene.position(true).eye[1]>1.8);
      await saveFrame('jump');await releaseKey('Space',false);
      await page.waitForFunction(()=>jobScene.position(true).eye[1]===1.62);
      await saveFrame('walk');
      await act('walk');assert.equal((await read()).field.walk,false);
      await act('walk');await act('bag');await act('gloves');
      await $('[data-sj-search]').fill('кусачки');await act('equip','cutters');
      assert((await read()).field.gloves&&(await read()).field.walk);
      await act('power');await act('work-tab','sample');
      await page.waitForSelector('.sim.sb-open');await page.waitForTimeout(700);
      const snap=()=>page.evaluate(()=>jobScene.position(true));
      const prior=await snap();
      await page.keyboard.down('w');await page.keyboard.down('z');await page.keyboard.press('Space');await page.waitForTimeout(300);
      assert.deepEqual(await snap(),prior);
      await page.keyboard.up('w');await page.keyboard.up('z');await page.keyboard.press('Escape');
      await page.waitForSelector('.sim.sb-open',{state:'detached'});
      assert.deepEqual(await snap(),prior);
      await go('sim.job-tea');await act('verify-work');assert(!(await read()).field.done);
      await act('power');await act('pick-device','kettle');await act('plug','X1');await act('device-on','kettle');
      await act('goal');await act('verify-work');assert((await read()).field.done);
      await page.reload({waitUntil:'domcontentloaded'});await ready();assert((await read()).field.done);
      await act('leave-job');await ready();assert((await read()).power.tripped.QF2);
      await go('sim.job-project');
      await act('more-stages');assert.equal((await read()).field.round.length,6);
      await saveFrame('series');await act('verify-work');assert.equal((await read()).field.done,false);
      await page.reload({waitUntil:'domcontentloaded'});await ready();
      assert.equal((await read()).field.round.length,6);
      assert.deepEqual(errors,[]);
      console.log('OK',width,'· вилка, отключение, ходьба, перчатки, вход на стенд, возврат и отдельное сохранение');
      await ctx.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
