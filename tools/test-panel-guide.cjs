// Из корня проекта после сборки: node tools/test-panel-guide.cjs [URL index.html] [папка снимков]
// Нужны Playwright и Chrome. Без URL открывает локальный index.html.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {fileURLToPath,pathToFileURL}=require('node:url');
const base=(process.argv[2]||pathToFileURL(path.resolve(__dirname,'../index.html')).href).split('#')[0];
const out=process.argv[3];
if(out&&require.main===module)fs.mkdirSync(out,{recursive:true});

// В режиме file: Chrome блокирует скрипты с integrity и локальные шрифты.
// Отдаём только статические файлы этой сборки внутри Playwright. Сеть не нужна.
async function localBuild(ctx,url){
  if(!url.startsWith('file:'))return url;
  const index=fileURLToPath(url),dir=path.dirname(index),origin='https://school.test';
  await ctx.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin)return route.abort();
    const filename=u.pathname==='/index.html'?index:path.resolve(dir,'.'+decodeURIComponent(u.pathname));
    const rel=path.relative(dir,filename);
    if(rel.startsWith('..')||path.isAbsolute(rel)||!/\.(?:js|html|css|woff2?|png|webp|svg|jpe?g|mp3|ico|json|glb|webmanifest)$/i.test(filename))
      return route.abort();
    if(!fs.existsSync(filename))return route.fulfill({status:404,body:''});
    return route.fulfill({path:filename});
  });
  return origin+'/index.html';
}
module.exports={localBuild};

async function run(browser,width,height){
  const mobile=width<500;
  const ctx=await browser.newContext({viewport:{width,height},colorScheme:width===390?'dark':'light',
    hasTouch:mobile,isMobile:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
  const entry=await localBuild(ctx,base);
  const p=await ctx.newPage(),errors=[],offsite=[];
  p.setDefaultTimeout(14000);p.setDefaultNavigationTimeout(90000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  p.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==new URL(entry).origin)offsite.push(req.url());});
  // Кнопки навигации нажимаем мышью. Касания на узком экране
  // проверяем в выборе аппарата, перемещении и масштабировании.
  const q=s=>p.locator(s).first(),click=sel=>q(sel).click();
  const gp=k=>'[data-gp="'+k+'"]',act=k=>click(gp(k));
  const detached=sel=>q(sel).waitFor({state:'detached'});
  const lesson=async(i,j=0)=>{
    await q('.pg-screen[data-frame="'+i+'-'+j+'"]').waitFor();
    assert.equal(await q('[data-pg-line="'+j+'"]').getAttribute('aria-current'),'true');
    assert((await q('[data-pg-group]').textContent()).includes((i+1)+' / 22'));
    await q('.pg-art img').evaluate(async img=>{await img.decode();if(!img.naturalWidth)throw Error('Пустая иллюстрация');});
  };
  const draft=()=>p.evaluate(()=>JSON.stringify([SHK.store.data.draft,SHK.store.data.projects,
    localStorage.getItem('shk:ed:cur'),localStorage.getItem('shk:ed:list')]));
  const check=async(name,shot=false)=>{
    const issues=await p.evaluate(()=>[...document.querySelectorAll('.pg-lesson,.pg-scroll,.pg-footer,.pg-body,.gp,.vol-view[data-training],.vol-practice')]
      .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.clientWidth,el.scrollWidth]));
    assert.deepEqual(issues,[],width+' '+name+' horizontal overflow '+JSON.stringify(issues));
    if(shot&&out)await p.screenshot({path:path.join(out,'guide-'+name+'-'+width+'.png')});
  };
  const client=mobile?await ctx.newCDPSession(p):null;
  const touch=(type,points=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id:id+1}))});
  const endGesture=async()=>{await touch('touchEnd');await p.waitForTimeout(220);};
  async function drag(from,to){
    if(mobile)await touch('touchStart',[from]);
    else{await p.mouse.move(...from);await p.mouse.down();}
    for(let i=1;i<=6;i++){
      const pt=from.map((v,j)=>v+(to[j]-v)*i/6);
      if(mobile)await touch('touchMove',[pt]);else await p.mouse.move(...pt);
    }
    if(mobile)await endGesture();else await p.mouse.up();
  }
  const center=async sel=>{
    await q(sel).scrollIntoViewIfNeeded();
    const b=await q(sel).boundingBox();return [b.x+b.width/2,b.y+b.height/2];
  };
  // Как в test-volume.cjs, читаем камеру только для проекции QF1 на экран.
  // Все жесты ниже выполняются мышью или сенсорными событиями браузера.
  const hook=()=>p.evaluate(()=>{
    const make=SHK.volumeModel;
    SHK.volumeModel=(P,T,...args)=>{
      const model=make(P,T,...args),mesh=model.devices[0].children[0];
      const draw=mesh.onBeforeRender,probe=window.guideProbe={P,T};
      mesh.onBeforeRender=function(renderer,scene,camera,...rest){
        probe.camera=camera;return draw.call(this,renderer,scene,camera,...rest);
      };
      return model;
    };
  });
  const scene='.vol-view[data-training] ',canvas=scene+'.vol-render canvas';
  const position=()=>p.evaluate(()=>{
    const d=guideProbe.P.devs.find(d=>d.id==='QF1');
    return [d.row,d.x];
  });
  const project=()=>p.evaluate(()=>{
    const {P,T,camera}=guideProbe,K=SHK.edCore,d=P.devs.find(d=>d.id==='QF1');
    const box=document.querySelector('[data-training] canvas').getBoundingClientRect();
    const pt=(row,x)=>{
      const g=K.devGeo({...d,row,x});
      const v=new T.Vector3(g.x+g.w/2,-K.railY(row),72).project(camera);
      return [box.left+box.width*(1+v.x)/2,box.top+box.height*(1-v.y)/2];
    };
    return [pt(d.row,d.x),pt(1,13)];
  });
  async function volume(i){
    const v=s=>click(scene+s);
    await q(canvas).waitFor();
    await q(scene+'[data-practice-back]').waitFor();
    await p.waitForFunction(()=>window.guideProbe?.camera);
    assert(!await q(scene+'[data-vapply]').isVisible());
    const [x,y]=await center(canvas);
    if(i===0||i===2){
      await v(i?'[data-mode=orbit]':'[data-mode=pan]');
      await drag([x,y],[x+50,y+25]);
    }else if(i===1){
      if(mobile){
        await touch('touchStart',[[x-24,y],[x+24,y]]);
        for(let r=30;r<=60;r+=10)await touch('touchMove',[[x-r,y],[x+r,y]]);
        await endGesture();
      }else{await p.mouse.move(x,y);await p.mouse.wheel(0,-110);}
    }else if(i===3){
      await v('[data-pose=flat]');await p.waitForTimeout(300);
      const [a]=await project();
      if(mobile)await p.touchscreen.tap(...a);else await p.mouse.click(...a);
      assert.equal(await q(scene+'#volSelect').inputValue(),'QF1');
      await v('[data-solo]');
      assert.equal(await q(scene+'[data-solo]').getAttribute('aria-pressed'),'true');
      await check('solo',true);
      await v('[data-solo]');
    }else if(i===4){
      await v('[data-vwire]');assert.equal(await q(scene+'[data-vwire]').getAttribute('aria-pressed'),'false');
      await v('[data-vwire]');assert.equal(await q(scene+'[data-vwire]').getAttribute('aria-pressed'),'true');
    }else{
      await v('[data-mode=move]');await p.waitForTimeout(260);
      const before=await position();
      await drag(...await project());
      await q(scene+'[data-vundo]:enabled').waitFor();
      assert.notDeepEqual(await position(),before);
      if(i===6){
        await q(scene+'[data-vundo]').click();
        await q(scene+'[data-vundo]:disabled').waitFor();
        assert.deepEqual(await position(),before);
      }
    }
    await q(scene+'.vol-practice.done').waitFor();await check('volume-'+i,i===0||i===5);
    await q(scene+'[data-practice-back]').click();await detached('.vol-view[data-training]');
  }
  const routes={
    7:[0],8:['add','outside','ok'],9:['line','edit','name','ok'],10:['scheme','checks'],
    11:['size','width-18','apply'],12:['edit','remove','undo'],13:[1],14:['device'],
    15:['device','delete','undo'],16:['wire','pin-1','pin-2'],
    17:[0,2,0,1],18:[0,1,0],19:[1,0,1,0],20:[1,0,1],21:[1,0,1,0]
  };
  async function practice(i){
    await q('.gp[data-gp-index="'+i+'"]').waitFor();
    for(const action of routes[i]){
      if(typeof action==='number'){
        await act('answer-'+(action===0?1:0));
        await q('.gp-bad').waitFor();assert(!await q('.gp[data-done]').count());
        await act('answer-'+action);
      }else if(action==='name'){
        await q(gp('name')).fill('Свет у калитки');
        await q(gp('length')).fill('37');await check('edit',true);
      }else if(action==='outside'){
        await q(gp('search')).fill('свет');assert(!await q(gp('sockets')).isVisible());
        await act(action);
      }else if(i===14&&width!==320){
        await drag(await center(gp('device')),await center(gp('rail')));
      }else await act(action);
      await check('step-'+i+'-'+action);
    }
    await q('.gp[data-done=true]').waitFor();
    if(i===9)assert.match(await q('.gp-task').innerText(),/Свет у калитки[\s\S]*37/);
    if(i===16){
      const [x,y]=await center(gp('bend'));
      await drag([x,y],[x,y+40]);
      assert((await center(gp('bend')))[1]>y+10,'Провод не сдвинулся');
      await check('wire',true);
    }
    await click('[data-pg-try]');
  }
  let chapter=-1;
  try{
    await p.goto(entry+'#builder');await q('.gs').waitFor();
    await q('#bName').fill('Контрольный щит');await q('#bName').blur();
    const saved=await draft();
    await hook();await click('[data-gs-help]');await lesson(7);
    await click('[data-pg-prev]');await lesson(6);await click('[data-pg-next]');await lesson(7);
    await click('[data-pg-try]');await p.keyboard.press('Escape');await lesson(7);
    await click('[data-pg-menu]');
    const search=q('.pg-directory input');
    await search.fill('несуществующееслово');assert.equal(await p.locator('[data-pg-jump]:visible').count(),0);
    await search.fill('снять аппарат');await q('[data-pg-jump="15"]').waitFor();await check('search',true);
    await search.fill('');assert.equal(await p.locator('[data-pg-jump]:visible').count(),22);
    await click('[data-pg-jump="0"]');await lesson(0);
    assert(await q('[data-pg-prev]').isDisabled());
    await click('[data-pg-speed]');assert.equal(await q('[data-pg-speed]').textContent(),'0,85×');
    await click('[data-pg-play]');
    await p.waitForFunction(()=>Number(document.querySelector('.pg-player input').value)>0.1);
    await click('[data-pg-play]');assert.equal(await q('[data-pg-play]').getAttribute('aria-label'),'Слушать');
    await check('start',true);
    for(chapter=0;chapter<22;chapter++){
      await lesson(chapter);
      for(const j of [1,2,0]){
        await click('[data-pg-line="'+j+'"]');await lesson(chapter,j);
      }
      await check('lesson-'+chapter,chapter===8||chapter===17);
      await click('[data-pg-try]');
      if(chapter<7)await volume(chapter);else await practice(chapter);
      await lesson(chapter);
      assert.equal(await q('[data-pg-try]').textContent(),'Повторить');
      assert.equal(await draft(),saved,'Изменён проект во время главы '+(chapter+1));
      await click('[data-pg-next]');
      if(chapter===6)console.log(width,'3D OK');
    }
    await detached('.pg-lesson');
    await click('[data-gs-help]');await click('[data-pg-menu]');
    assert.equal(await p.locator('[data-pg-jump]').filter({hasText:'✓'}).count(),22);
    await p.keyboard.press('Escape');await lesson(7);await p.keyboard.press('Escape');
    await detached('.pg-lesson');
    await p.goto(entry+'#builder.guide17');await lesson(16);await click('[data-pg-exit]');
    await detached('.pg-lesson');assert.equal(await draft(),saved);
    assert.deepEqual(errors,[]);assert.deepEqual(offsite,[]);
    console.log(width,'22 главы, 66 фраз, 7 упражнений 3D и 15 тренировок, проект сохранён');
  }catch(e){
    console.error(width,'Глава',chapter+1,await p.locator('.vol-practice:visible, .pg-feedback:visible, .gp-feedback:visible, .pg-title:visible,.vol-wait:visible').allInnerTexts().catch(()=>[]));
    if(out)await p.screenshot({path:path.join(out,'guide-error-'+width+'.png')}).catch(()=>{});
    throw e;
  }finally{await ctx.close();}
}
if(require.main===module)(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const [w,h] of [[320,680],[390,844],[1440,960]])await run(browser,w,h);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
