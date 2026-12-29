// node tools/test-sim-course-browser.cjs [--width=1440,390] [--ids=mcb,tighten] [--from=1] [--to=127]
// Порядковые номера считаем с единицы, как в курсе. --sample=9 выбирает 9 уроков на ширину.
// --shots=all сохраняет все кадры, по умолчанию по одному на тип занятия, ошибки всегда.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),url='https://school.test/app.html';
const args=Object.fromEntries(process.argv.slice(2).map(s=>s.replace(/^--/,'').split('=')));
const out=path.resolve(args.out||path.join(root,'..','qa7-course'));
const widths=(args.width||'1440,390').split(',').map(Number),ids=args.ids?.split(',');
fs.mkdirSync(out,{recursive:true});

// Один снимок источников на весь прогон. Не читаем index.html и не полагаемся
// на локальный сервер, service worker или сетевой кэш.
const read=name=>fs.readFileSync(path.join(root,name));
const html=read('app.html').toString('utf8');
const files=new Map([['app.html','<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+html+'</html>']]);
for(const [,file] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g))files.set(file,read(file));
files.set('vendor/three-r160.min.js',read('vendor/three-r160.min.js'));
const types={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg',png:'image/png',json:'application/json'};
async function local(route){
  const u=new URL(route.request().url()),file=decodeURIComponent(u.pathname.slice(1));
  if(u.origin!=='https://school.test'||file.split('/').includes('..'))return route.abort();
  if(!files.has(file)&&/^(fonts|img|icons|razbory)\//.test(file)&&fs.existsSync(path.join(root,file)))files.set(file,read(file));
  if(file==='favicon.ico')return route.fulfill({status:204});
  if(!files.has(file))return route.fulfill({status:404,body:file});
  await route.fulfill({body:files.get(file),contentType:types[file.split('.').pop()]});
}
const failures=[];
async function run(browser,width){
  const mobile=width<600,height=mobile?844:930;
  const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(4500);page.setDefaultNavigationTimeout(60000);
  await page.route('**/*',local);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200)+' '+m.location().url);});
  const $=sel=>page.locator(sel).first();
  const click=async sel=>{if(mobile)await $(sel).tap();else await $(sel).click();};
  const go=async track=>{await page.goto(url+'#course.'+track,{waitUntil:'domcontentloaded'});await $('.school-track').waitFor();};
  await go('shchit');
  const list=await page.evaluate(()=>SHK.course.flatMap(module=>module.lessons.map(l=>{
    const route=SHK.simJourney.route(l.id);
    return {id:l.id,title:l.title,track:module.track,route,kind:route.startsWith('sim.world-')?'world':route.startsWith('sim.job-')?'job':'lesson'};
  })));
  assert.equal(list.length,127,'Количество уроков');
  assert.equal(new Set(list.map(l=>l.route)).size,127,'Ожидается отдельный вход для каждого урока');
  assert.ok(list.every(l=>l.route),'Пропущен маршрут в мир');
  if(ids)for(const id of ids)assert.ok(list.some(l=>l.id===id),'Нет урока '+id);
  let rows=list.filter((l,i)=>i+1>=Number(args.from||1)&&i+1<=Number(args.to||list.length)&&(!ids||ids.includes(l.id)));
  if(args.sample){
    const sample=new Set();
    for(const kind of ['world','job','lesson']){
      const group=rows.filter(l=>l.kind===kind);
      if(group.length)sample.add(group[0]);
    }
    for(let i=0;i<rows.length&&sample.size<+args.sample;i++)sample.add(rows[(i*29+11)%rows.length]);
    rows=rows.filter(l=>sample.has(l)).slice(0,+args.sample);
  }
  assert.ok(rows.length,'Пустой набор уроков');
  const counts={},start=Date.now();
  console.log(width+' · '+rows.length+' переходов');
  for(const [index,l] of rows.entries()){
    const {id,title,track,route,kind}=l;
    const shot=async label=>page.screenshot({path:path.join(out,width+'-'+id+'-'+label+'.png'),timeout:6000});
    const prefix=kind==='world'?'.sl-panel':kind==='job'?'.sj-goal':'.sim-learn';
    const art=prefix+(kind==='world'?' .sl-art svg':' .sj-figure svg');
    const button=prefix+(kind==='world'?' .sl-shelf button':kind==='job'?' [data-act="verify-work"]':' [data-act="learn-find"]');
    try{
      if(await $('.school-track').count()===0)await go(track);
      const lesson='.school-track .lrow[data-go="lesson.'+id+'"]';
      if(!await $(lesson).count()){
        await $('.school-track select.learn-direction').selectOption('course.'+track);
        await $(lesson).waitFor({state:'attached'});
      }
      if(!await $(lesson).isVisible())await click('.mod:has('+lesson.replace('.school-track ','')+') > summary');
      await click(lesson);
      const entry='.reader .sim-entry';
      await $(entry).waitFor();
      assert.equal(await $(entry).getAttribute('href'),'#site.'+id);
      assert.match(await $(entry).innerText(),/Войти в мир/);
      assert.equal((await $('.reader h1').innerText()).trim(),title);
      await click(entry);
      await $('.st-stage canvas').waitFor();
      assert.equal(new URL(page.url()).hash,'#site.'+id);
      assert((await $('.st-brief p').innerText()).length>25);
      await click('.st-head a[data-go="'+route+'"]');
      await $(art).waitFor();
      await $('.sx-window canvas').waitFor();
      assert(await $('[data-ex=split]').isVisible(),'Макет недоступен');
      assert.equal(new URL(page.url()).hash,'#'+route);
      await $('.sim-canvas canvas').waitFor({state:'attached'});
      await $(art).scrollIntoViewIfNeeded();
      const check=await page.evaluate(({id,prefix,art,kind})=>{
        const el=document.querySelector(prefix),svg=document.querySelector(art);
        const box=svg.getBoundingClientRect(),figure=svg.closest('figure');
        const text=el.querySelector(kind==='world'?'.sl-brief':kind==='job'?'p':'b')?.innerText;
        const atlas=SHK.simAtlas(id);
        const panel=el.closest('.sim-sheet')||el;
        const r=panel.getBoundingClientRect();
        const over=[panel,...el.querySelectorAll('.sl-body,.sl-shelf,.sl-rack,.sl-nav,.sl-actions,.sj-foot,figure')]
          .filter(n=>n.scrollWidth>n.clientWidth+3).map(n=>n.className);
        return {text,caption:figure.querySelector('figcaption')?.innerText===atlas.note,
          art:box.width>60&&box.height>30&&svg.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),
          bounds:[r.x,r.y,r.right-innerWidth,r.bottom-innerHeight],over};
      },{id,prefix,art,kind});
      assert.ok(check.text?.trim().length>5,'Задание не видно');
      assert.ok(check.caption,'Подпись не соответствует уроку');
      assert.ok(check.art,'Рисунок не виден или перекрыт');
      const [x,y,right,bottom]=check.bounds;
      assert.ok(x>=-2&&y>=-2&&right<=2&&bottom<=2,'Панель за экраном '+check.bounds.join(','));
      assert.deepEqual(check.over,[],'Горизонтальная прокрутка '+check.over.join(','));
      if(args.shots==='all'||!counts[kind])await shot('figure');
      await $(button).scrollIntoViewIfNeeded();
      await $(button).click({trial:true});
      const back=prefix+' a[data-go="lesson.'+id+'"]';
      await click(back);
      await $(entry).waitFor();
      assert.equal(new URL(page.url()).hash,'#lesson.'+id);
      await click('.reader a[data-go="course.'+track+'"]');
      await $('.school-track').waitFor();
      assert.equal(new URL(page.url()).hash,'#course.'+track);
      assert.deepEqual(errors,[]);
      counts[kind]=(counts[kind]||0)+1;
      if(index%10===9||index===0)console.log(width+' · '+(index+1)+'/'+rows.length+' · '+id);
    }catch(err){
      const reason=err.message.slice(0,540)+' '+errors.join('; ').slice(0,280);
      console.error(width,id,reason);failures.push({width,id,reason});
      await shot('error').catch(()=>{});
      errors.length=0;
      if(failures.length>=Number(args.maxErrors||12))break;
      await go(track);
    }
  }
  console.log(width,'проверено',counts,'за',Math.round((Date.now()-start)/1000),'с');
  await ctx.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  try{for(const width of widths)await run(browser,width);}
  finally{await browser.close();}
  if(failures.length)throw Error('Ошибки ('+failures.length+'): '+failures.map(l=>l.width+' '+l.id).join(', '));
})().catch(err=>{console.error(err);process.exitCode=1;});
