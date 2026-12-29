// node tools/test-sim-site-play.cjs [- | URL | файл] [1440 390 320]
// QA_SITE=../qa8 сохраняет кадры. Обращаемся к приложению только через ввод.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),src=process.argv[2]||'-',dest=process.env.QA_SITE;
const sizes=process.argv.length>3?process.argv.slice(3).map(Number):[1440,390,320];
const url=src==='-'?'https://school.test/index.html':/^https?:/.test(src)?src:require('node:url').pathToFileURL(src).href;
const id='sym-control';
async function local(page){
  const html=fs.readFileSync(path.join(root,'app.html'),'utf8');
  const files=new Map([['index.html','<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+html+'</html>']]);
  const types={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg',png:'image/png',json:'application/json'};
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),name=decodeURIComponent(u.pathname.slice(1));
    if(u.origin!=='https://school.test'||name.includes('..')||name.includes('\\'))return r.abort();
    if(name==='favicon.ico')return r.fulfill({status:204});
    if(!files.has(name)){
      const f=path.join(root,name);
      if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:name});
      files.set(name,fs.readFileSync(f));
    }
    return r.fulfill({body:files.get(name),contentType:types[name.split('.').pop()]});
  });
}
async function run(browser,width){
  const touch=width<600,height=width===320?640:touch?844:930;
  const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,serviceWorkers:'block',
    colorScheme:width===320?'dark':'light',reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[];
  if(src==='-')await local(page);
  page.on('pageerror',err=>errors.push(String(err.stack||err).slice(0,320)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240)+' '+m.location().url.slice(-60));});
  page.setDefaultTimeout(15500);page.setDefaultNavigationTimeout(100000);
  const $=q=>page.locator(q).first(),wait=t=>page.waitForTimeout(t);
  const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const click=async q=>{if(touch)await $(q).tap();else await $(q).click();await settle();};
  const act=k=>click('.sim-site [data-st="'+k+'"]:visible');
  const modal=k=>click('.st-dialog[open] [data-st="'+k+'"]:visible');
  const close=()=>modal('close');
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(SHK.simulation.slot))?.sites?.[k],id);
  const phase=k=>$('.sim-site[data-phase="'+k+'"]').waitFor();
  const shot=async n=>{
    await settle();
    if(dest){
      fs.mkdirSync(dest,{recursive:true});
      await page.screenshot({path:path.join(dest,n+'-'+width+'.png')});
    }
    const over=await page.evaluate(()=>[...document.querySelectorAll('.sim-site,.st-dialog[open],.st-body,.st-controls')].filter(o=>
      o.clientWidth&&o.scrollWidth>o.clientWidth+3).map(o=>[o.className,o.clientWidth,o.scrollWidth]));
    assert.deepEqual(over,[],n+' · горизонтальная прокрутка '+JSON.stringify(over));
  };
  const ready=async()=>{
    await $('.st-stage canvas').waitFor();
    await page.waitForFunction(()=>window.SHK?.simSite?.targets?.()?.length>0);
    await wait(120);
  };
  const point=async key=>{
    const p=await page.evaluate(key=>{
      const b=document.querySelector('.st-stage').getBoundingClientRect();
      const p=SHK.simSite.targets().find(t=>t.id===key);
      if(p)return [b.left+p.at[0],b.top+p.at[1]];
    },key);
    assert.ok(p&&p[0]>=0&&p[0]<=width&&p[1]>=0&&p[1]<=height,'точка '+key+' '+p);
    return p;
  };
  const cd=await ctx.newCDPSession(page);
  const send=(type,v)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:v?[{x:v[0],y:v[1],id:1}]:[]});
  const down=async p=>{if(touch)await send('touchStart',p);else{await page.mouse.move(...p);await page.mouse.down();}};
  const move=p=>touch?send('touchMove',p):page.mouse.move(...p);
  const up=()=>touch?send('touchEnd'):page.mouse.up();
  const tap=async key=>{const p=await point(key);if(touch)await page.touchscreen.tap(...p);else await page.mouse.click(...p);await settle();};
  const pair=async(a,b)=>{await tap(a);await tap(b);};
  const drag=async(a,b,n)=>{
    const start=await point(a),end=await point(b);
    await down(start);
    for(let i=1;i<=8;i++){
      await move(start.map((v,j)=>v+(end[j]-v)*i/8));
      if(i===4&&n)await shot(n);
    }
    await up();await settle();
  };
  try{
    await page.goto(url+'#site.'+id,{waitUntil:'domcontentloaded'});
    await ready();await phase('walk');await shot('room');
    const config=await page.evaluate(id=>{
      const m=SHK.simSiteCases[id],net=SHK.simSiteNet;
      return {title:m.title,plan:net.plan(m.kind),options:net.options()};
    },id);
    let upKey;
    if(width===320){
      const arrow=await $('.st-pad [data-key="KeyW"]').boundingBox();
      await down([arrow.x+arrow.width/2,arrow.y+arrow.height/2]);upKey=up;
    }else{
      await page.keyboard.down('w');upKey=()=>page.keyboard.up('w');
    }
    try{
      await page.waitForFunction(()=>document.querySelector('[data-st="approach"]').textContent.includes('Собрать'),null,{timeout:45000});
    }finally{await upKey();}
    await shot('walk');
    await act('approach');await phase('build');await shot('desk');
    await drag('part:c','slot:c','grab');
    assert.deepEqual((await saved()).placed,['c']);
    if(touch)await wait(550); // После свайпа Chrome ненадолго подавляет следующее событие click.
    await act('undo');assert.deepEqual((await saved()).placed,[]);
    await drag('part:c','slot:l');
    assert.equal((await saved()).placed.length,0,'неверное место');
    for(const k of ['c','a','l'])await drag('part:'+k,'slot:'+k);
    assert.deepEqual((await saved()).placed,['c','a','l']);
    await shot('installed');
    await pair('s1','s2');
    assert.deepEqual((await saved()).links,[['s1','s2']]);
    await tap('power');await phase('error');await shot('fault');
    await act('check');assert.match(await $('.st-body h2').innerText(),/замыкание/i);
    await shot('fault-check');await close();
    await pair('s1','s2');assert.equal((await saved()).links.length,1,'под питанием изменение заблокировано');
    await tap('power');await pair('s1','s2');assert.equal((await saved()).links.length,0);
    await act('hint');await shot('scheme');
    await modal('hard');assert.equal((await saved()).advanced,true);
    await modal('easy');await modal('gloves');
    await tap('s1');await shot('pin');await tap('s1');
    const [first,...rest]=config.plan;
    await drag(...first,'cable');
    assert.equal((await saved()).links.length,1);
    for(const [a,b] of rest)await pair(a,b);
    assert.deepEqual((await saved()).links,config.plan);
    await shot('connected');
    await tap('power');await phase('build');
    await tap('toggle');await phase('success');
    assert.equal((await saved()).done,true);await shot('success');
    await tap('toggle');await phase('build');await tap('toggle');await phase('success');
    await act('line');await shot('line');
    const set=(key,v)=>$('[data-config="'+key+'"]').selectOption({value:String(config.options[key].indexOf(v))});
    await set('joint','two');await set('demand',40);await set('rating',0);
    await modal('check');
    const text=await $('.st-body').innerText();
    assert.match(text,/Нужен паспорт/);assert.match(text,/Высокая тяжесть/);
    await shot('review');await close();await act('undo');
    assert.equal((await saved()).cfg.rating,16);
    await act('quiz');await $('.st-dialog .quiz').waitFor();
    await shot('quiz');
    const answers=await page.evaluate(id=>SHK.lessonIndex[id].quiz.map(q=>q.c),id);
    assert.ok(answers.length);
    for(const [i,n] of answers.entries())await click('.st-dialog [data-i="'+i+'"] [data-j="'+n+'"]');
    assert.equal(await $('.st-dialog [data-qres] .big').innerText(),answers.length+'/'+answers.length);
    await $('.st-dialog [data-qres]').scrollIntoViewIfNeeded();await shot('result');await close();
    await wait(1000); // Общая награда школы появляется с задержкой после ответов на тест.
    if(await $('.lvlup').isVisible())await click('.lvlup [data-ok]');
    await act('course');
    assert.equal(await page.locator('.st-dialog .st-row').count(),127);
    await shot('course');
    const search=$('.st-dialog input[type=search]');
    await search.fill('---нет такого урока---');
    assert.equal(await page.locator('.st-dialog .st-row:visible').count(),0);
    await search.fill(config.title);
    await $('.st-dialog [aria-current=true]').waitFor();await shot('search');
    const before=await saved();
    assert.equal(before.power,false);assert.equal(before.gloves,true);assert.equal(before.done,true);
    await click('.st-dialog .st-line [data-go^="site."]');
    await ready();await phase('walk');assert.ok(!page.url().endsWith('#site.'+id));
    await page.goBack();await ready();await phase('build');assert.deepEqual(await saved(),before);
    await act('to-room');await phase('walk');
    await page.reload({waitUntil:'domcontentloaded'});await ready();
    assert.deepEqual(await saved(),before);
    await act('approach');await phase('build');await tap('power');await phase('success');
    await click('.st-head [data-go="lesson.'+id+'"]');
    await $('[data-go="site.'+id+'"]').waitFor();await shot('lesson');
    await click('[data-go="site.'+id+'"]');await ready();await phase('build');
    assert.deepEqual(await saved(),before);
    assert.deepEqual(errors,[]);
    console.log('OK',width,'·',width===320?'сенсорная стрелка':'W','· 3 модуля, снятие перемычки, замыкание, пуск, линия, тест, отмена, перезагрузка, курс и возврат');
  }catch(e){
    if(dest){fs.mkdirSync(dest,{recursive:true});await page.screenshot({path:path.join(dest,'fail-'+width+'.png')}).catch(()=>{});}
    console.error(width,errors,await $('.st-brief').textContent({timeout:500}).catch(()=>''));
    throw e;
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{for(const width of sizes)await run(browser,width);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
