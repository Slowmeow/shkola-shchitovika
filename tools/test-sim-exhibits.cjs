// node tools/test-sim-exhibits.cjs [URL index.html или локальный файл] [ширина...]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),src=process.argv[2]||'-',dest=process.env.QA_EXHIBIT;
const url=src==='-'?'https://school.test/index.html':/^https?:/.test(src)?src:require('node:url').pathToFileURL(src).href;
const sizes=process.argv.length>3?process.argv.slice(3).map(Number):[1440,390,320];
const list=process.env.EXHIBITS?.split(',')||['sym-control','sym-single','g-ip','tighten','switches','ohm','soft-project','sym-wires','g-cables','motors'];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 for(const width of sizes){
  const mobile=width<600,ctx=await browser.newContext({viewport:{width,height:width===320?640:mobile?844:930},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',colorScheme:width===320?'dark':'light',reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[];
  if(src==='-'){
    const files=new Map();
    const html=fs.readFileSync(path.join(root,'app.html'),'utf8');
    files.set('index.html',Buffer.from('<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+html+'</html>'));
    await page.route('https://school.test/**',r=>{
      const name=new URL(r.request().url()).pathname.slice(1);
      if(!files.has(name))files.set(name,fs.readFileSync(path.join(root,name)));
      const types={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',webp:'image/webp',jpg:'image/jpeg',png:'image/png',json:'application/json'};
      return r.fulfill({body:files.get(name),contentType:types[name.split('.').pop()]});
    });
  }
  page.on('pageerror',e=>{errors.push(e.message);console.log(String(e.stack).slice(0,250));});
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('Недоступен макет')){errors.push(m.text());console.log(m.text().slice(0,150));}});
  page.setDefaultTimeout(12800);page.setDefaultNavigationTimeout(100000);
  const $=q=>page.locator(q).first(),wait=t=>page.waitForTimeout(t);
  const click=q=>mobile?$(q).tap():$(q).click(),ex=a=>click('[data-ex="'+a+'"]');
  const shot=async n=>{if(dest){fs.mkdirSync(dest,{recursive:true});await page.screenshot({path:path.join(dest,n+'-'+width+'.png')});}};
  await page.goto(url+'#home',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.SHK?.simExhibit?.build);
  if(width===sizes[0]){
    const report=await page.evaluate(async()=>{
      const S=SHK,T=await S.loadThree(),all=Object.keys(S.lessonIndex),miss=[],data=[];
      for(const id of all){
        try{
          await S.trainingTools.ready(id);
          const ex=S.simExhibit.build(T,id);
          if(!ex.desc.cue||ex.desc.cue.length>120||ex.parts.length<3||ex.parts.some(p=>!p.name||!p.note))miss.push([id,'части',ex.parts.length]);
          let meshes=0;
          ex.root.traverse(o=>{if(o.isMesh)meshes++;});
          for(const [a,b] of [[0,0],[1,0],[0,.5],[0,1],[0,0]]){
            ex.show(a,b);
            const size=new T.Box3().setFromObject(ex.root).getSize(new T.Vector3());
            if(!size.toArray().every(n=>Number.isFinite(n)&&n>0&&n<4000))miss.push([id,'размер']);
          }
          ex.select(0);ex.select(-1);ex.dispose();data.push([id,ex.parts.length,!!ex.desc.title,meshes]);
        }catch(e){miss.push([id,String(e)]);}
      }
      return {miss,items:data.length,parts:data.reduce((a,x)=>a+x[1],0),actions:data.filter(x=>x[2]).length};
    });
    console.log(JSON.stringify(report).slice(0,900));assert.deepEqual(report.miss,[]);assert.equal(report.items,127);
  }
  for(const id of list){
    try{
      const route=await page.evaluate(k=>SHK.simJourney.route(k),id);
      await page.goto(url+'#'+route,{waitUntil:'domcontentloaded'});
      await $('.sx-window canvas').waitFor();await wait(390);
      await shot(id);
      const sizes=await page.evaluate(()=>[...document.querySelectorAll('.sx-window,.sx-bar,.sx-caption,.sim-sheet:not([hidden]),.sl-panel,.sj-figure')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+3).map(n=>n.className));
      assert.deepEqual(sizes,[],id+' переполнение '+sizes.join(', '));
      if(['danger','first-aid'].includes(id))assert(await $('[data-ex=split]').isHidden());
      else{await ex('split');await wait(230);}
      await ex('next');await wait(120);
      assert.match(await $('.sx-caption strong').innerText(),/1 \/ \d+/);
      await shot(id+'-split');await ex('full');await wait(240);
      assert(await $('.sx-scene.large').isVisible());
      const b=await $('.sx-window').boundingBox();
      await page.mouse.move(b.x+b.width*.5,b.y+b.height*.53);
      await page.mouse.down();await page.mouse.move(b.x+b.width*.61,b.y+b.height*.6,{steps:4});await page.mouse.up();
      await ex('prev');await wait(190);await shot(id+'-large');
      if(id==='ohm'){
        await ex('reset');
        for(let u=1;u<=4;u++){
          await click('[data-u="'+u+'"]');
          for(let r=1;r<=4;r++){
            await click('[data-r="'+r+'"]');
            const title=await $('.sx-caption strong').innerText();
            assert.ok(title.includes((2*u/r).toFixed(2).replace('.',',')+' А'),title);
            assert.ok(title.includes((6*u)+' В / '+(3*r)+' Ом'),title);
            if(u===3&&r===3)await shot('ohm-18');
            if(u===1&&r===3)await shot('ohm-rounded');
          }
        }
        await ex('reset');
      }
      await ex('full');
      await ex('reset');
      if(await $('[data-ex=act]').isVisible()){
        await ex('act');await wait(250);await shot(id+'-act');
        assert.equal(await $('[data-ex=act]').getAttribute('aria-pressed'),'true');
      }
      if(route.startsWith('sim.world-')){
        await click('[data-sl=fold]');await $('.sx-window').waitFor({state:'detached'});
        await click('[data-sl=unfold]');await $('.sx-window canvas').waitFor();
      }
      assert.deepEqual(errors,[]);console.log('OK',width,id);
    }catch(e){await shot('failed-'+id);throw e;}
  }
  await ctx.close();
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
