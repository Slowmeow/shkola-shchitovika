/* Выполняется после tools/build.py на локальной копии сайта. Нужен Playwright и Chrome. */
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=new URL(process.argv[2]||'http://127.0.0.1:8783/');
assert(['127.0.0.1','localhost'].includes(base.hostname),'Запускай на локальном сервере');
const only=process.argv[3]||'all';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[],outside=[],blocked=[];
 try{
 for(const [w,h] of [[1440,900],[390,844],[320,690],[900,720]]){
  if(process.argv[4]&&Number(process.argv[4])!==w)continue;
  const mobile=w<500;
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
  const p=await ctx.newPage();p.setDefaultTimeout(30000);p.setDefaultNavigationTimeout(64000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(String(e).slice(0,220));});
  p.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==base.origin)outside.push(req.resourceType());});
  p.on('console',m=>{if(m.text().startsWith('CSP:'))blocked.push(m.text());});
  await p.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('CSP:'+e.violatedDirective)));
  if(only==='flat')await p.addInitScript(()=>Object.defineProperty(window,'WebGLRenderingContext',{value:undefined}));
  await p.goto(base+'#inside.breaker.chute');
  const get=sel=>p.locator(sel).first();
  const tap=sel=>mobile?get(sel).tap():get(sel).click();
  const shot=async n=>p.screenshot({path:'school-'+w+'-'+n+'.png'});
  await get('.atlas-stage').waitFor();
  await p.evaluate(async w=>{document.documentElement.dataset.theme=w===390?'dark':'light';await document.fonts.ready;},w);
  if(only==='flat'){
   await p.waitForFunction(()=>document.querySelector('.atlas-legend').innerText.includes('без 3D'));
   assert(await get('[data-mode=build]').isHidden());assert(await get('.atlas-stage img').isVisible());
   await tap('[data-look="2"]');await tap('[data-step="1"]');await tap('[data-mode="quiz"]');await tap('[data-answer="0"]');await shot('fallback');
   assert(await get('.atlas-playback').isHidden());assert(await get('.atlas-evidence').innerText());
   console.log(w,'без WebGL');await ctx.close();continue;
  }
  if(only!=='lessons'){
   await get('.atlas-live').waitFor({timeout:18000});
   assert.equal(await get('.atlas-choose').inputValue(),'chute');
   const stage=get('.atlas-stage');
   await tap('[data-look="2"]');await tap('[data-zoom=more]');await tap('[data-zoom=reset]');await tap('[data-look="1"]');
   const b=await stage.boundingBox(),x=b.x+.4*b.width,y=b.y+.4*b.height;
   if(!mobile){
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+.32*b.width,y+.04*b.height,{steps:10});await p.mouse.up();
    await shot('rotate');await p.keyboard.press('Home');
   }
   await tap('[data-follow]');assert.equal(await get('.atlas-choose').inputValue(),'runner');
   await get('.atlas-choose').selectOption('chute');
   await p.evaluate(()=>scrollTo(0,0));await shot('entry');
   await tap('[data-mode="build"]');await tap('[data-remove]');await tap('[data-undo]');await tap('[data-remove]');
   await tap('[data-mode="study"]');await tap('[data-mode="build"]');assert.match(await get('.atlas-training').innerText(),/2 из/);
   await shot('training');await tap('[data-undo]');await tap('[data-mode="study"]');
   const ids=await p.evaluate(()=>window.SHK.atlasData.map(x=>x.id));assert.equal(ids.length,48);
   await tap('[data-mode=quiz]');
   assert(await get('.atlas-playback').isVisible());
   await tap('[data-play]');
   await p.waitForFunction(()=>+document.querySelector('[data-seek]').value>=105);
   await tap('[data-play]');
   const at=await get('[data-seek]').inputValue();
   assert(+at>=105);
   await get('[data-seek]').evaluate(el=>{el.value='370';el.dispatchEvent(new Event('input',{bubbles:true}));});
   await get('.atlas-board').evaluate(el=>el.scrollIntoView({block:'center'}));await shot('motion');
   await tap('[data-mode=study]');
   assert(await get('.atlas-playback').isHidden());
   const report={width:w,models:0,nodes:0,links:0,operations:0,answers:0,issues:[]};
   for(const id of ids){
    await get('.atlas-book').selectOption(id);
    await get('.atlas-live').waitFor({timeout:18000});
    const result=await p.evaluate(id=>{
     const root=document.querySelector('.atlas-station'),q=sel=>root.querySelector(sel),all=sel=>[...root.querySelectorAll(sel)];
     const c=SHK.atlasData.find(k=>k.id===id),stats={nodes:0,links:0,operations:0,answers:0,issues:[]};
     const must=(v,t)=>{if(!v)throw new Error(id+' '+t);};
     const overflow=label=>{
      const area=document.documentElement;
      if(area.scrollWidth>innerWidth+1&&stats.issues.length<5)stats.issues.push(id+' '+label+' page '+area.scrollWidth);
      for(const b of all('button,.atlas-legend,.atlas-reading,.atlas-caption,.atlas-tools,.atlas-modes,.atlas-bar')){
       if(!b.offsetWidth)continue;
       if(b.scrollWidth>b.clientWidth+2&&stats.issues.length<5)stats.issues.push(id+' '+label+' '+b.className+' '+b.innerText.slice(0,44)+' '+b.clientWidth+'/'+b.scrollWidth);
      }
     };
     const hit=s=>{const el=q(s);must(el,s);el.click();};
     const option=(sel,id)=>{q(sel).value=id;q(sel).dispatchEvent(new Event('change',{bubbles:true}));};
     const selectAnswer=(selector,text)=>{
       const btns=all(selector);
       const good=btns.findIndex(btn=>btn.textContent===text);
       must(btns.length===3&&good>=0,'нет ответа '+selector+' '+text);
       btns[(good+1)%btns.length].click();must(q('.atlas-corrective'),'почему ошибка');
       all(selector)[good].click();
     };
     must(q('.atlas-book').value===id&&q('.atlas-stage canvas').width>0,'модель');
     for(const k of c.items){
       option('.atlas-choose',k.key);
       must(q('.atlas-choose').value===k.key&&q('.atlas-explain').innerText.includes(k.purpose.slice(0,18)),'назначение '+k.key);
       must(q('.atlas-explain').textContent.includes(k.why),'расположение');
       hit('.atlas-impact summary');
       must(q('.atlas-impact').open&&q('.atlas-impact p').textContent===k.loss,'отказ');overflow(k.key);stats.nodes++;
       hit('[data-follow]');must(q('.atlas-choose').value===k.neighbor,'связь '+k.key);stats.links++;
     }
     hit('[data-mode="build"]');
     for(const k of c.sequence){
      must(q('.atlas-purpose').textContent===c.items.find(e=>e.key===k).title,'порядок '+k);
      overflow('снятие');hit('[data-remove]');stats.operations++;
     }
     for(const k of c.sequence.slice().reverse()){
      selectAnswer('[data-fit]',c.items.find(e=>e.key===k).title);
      stats.operations++;overflow('установка');
     }
     must(q('[data-exam]'),'итог');hit('[data-exam]');
     for(const quiz of c.quizzes){
      const name=c.items.find(p=>p.key===quiz.answer).title;
      must(q('h3').textContent===quiz.question,'задача '+quiz.name);
      must(q('.atlas-evidence').textContent===quiz.seen,'наблюдение');
      const seek=q('[data-seek]');
      must(seek.offsetWidth>0,'ползунок');
      for(const pos of [0,267,600]){
        seek.value=String(pos);seek.dispatchEvent(new Event('input',{bubbles:true}));
        must(q('[data-look="1"]').getAttribute('aria-pressed')==='true','вид в опыте');
      }
      overflow('задача');selectAnswer('[data-answer]',name);
      must(q('.atlas-ok')&&q('.atlas-reading').textContent.includes(quiz.why),'объяснение');
      stats.answers++;hit('[data-again]');
     }
     const saved=JSON.parse(localStorage.getItem('shk:inside:'+id));
     must(saved.wins.length===c.quizzes.length&&saved.build===2*c.sequence.length,'прогресс');
     hit('[data-mode="study"]');return stats;
    },id);
    report.models++;
    for(const k of ['nodes','links','operations','answers'])report[k]+=result[k];
    if(report.issues.length<20)report.issues.push(...result.issues);
   }
   console.log(JSON.stringify(report));
   assert.equal(report.nodes,478);assert.equal(report.operations,860);assert.equal(report.answers,240);
   assert.equal(report.issues.length,0);
  }
  if(only==='all'||only==='lessons'){
   await p.goto(base+'#course');await get('.quest-path').waitFor();
   await tap('[data-go="inside"]');await get('.atlas-stage').waitFor();await tap('.atlas-heading a');await get('.quest-path').waitFor();
   const result=await p.evaluate(()=>{
    const lessons=SHK.course.flatMap(x=>x.lessons),stats={stages:0,scenarios:0,links:0,issues:[]};
    for(const l of lessons){
      const check=(v,t)=>{if(!v)throw Error(l.id+' '+t);};
      SHK.render('lesson.'+l.id);const root=document.querySelector('#view');
      const q=sel=>root.querySelector(sel);
      const why=q('.why-flow'),r=SHK.causes[l.id];
      check(why&&why.offsetHeight&&why.isConnected,'почему '+[why?.className,why?.hidden,why?.parentNode.className,why?.parentNode.hidden,why?.offsetHeight,why&&getComputedStyle(why).display,why?why.parentNode.parentNode.className:'',why?.parentNode.parentNode.hidden].join('/'));
      check(root.querySelectorAll('.why-flow').length===1,'повтор');
      q('.why-flow summary').click();check(why.open,'открыть');
      for(const [i,n] of r.nodes.entries()){
       q('[data-stage="'+i+'"].why-node').click();
       check(q('.why-answer p').textContent===n.body,'этап '+i);
       if(why.scrollWidth>why.clientWidth+2||document.documentElement.scrollWidth>innerWidth+2)stats.issues.push(l.id+' '+i);
       stats.stages++;
      }
      q('.why-break').click();check(!q('.why-result').hidden&&q('.why-result').textContent.includes(r.effect),'эксперимент');
      stats.scenarios++;
      if(r.link){
        const [id,key]=r.link.split('.');
        check(SHK.atlasData.find(x=>x.id===id).items.some(node=>node.key===key)&&q('.why-more button'),'связь');
        stats.links++;
      }
      q('.why-break').click();check(q('.why-result').hidden,'отмена');
    }
    return stats;
   });
   console.log('Курс',w,JSON.stringify(result));assert.equal(result.scenarios,127);assert.equal(result.stages,381);assert.equal(result.links,73);assert.equal(result.issues.length,0);
   await p.goto(base+'#lesson.mcb');await get('.why-flow').waitFor();
   await tap('.why-flow summary');await tap('.why-node[data-stage="1"]');await tap('.why-break');
   await get('.why-flow').evaluate(el=>el.scrollIntoView({block:'center'}));await shot('why');
   await tap('.why-more button');await get('.atlas-overlay .atlas-live').waitFor({timeout:18000});
   await shot('sheet');await tap('.atlas-overlay [data-close]');
   assert.equal(await get('.why-flow').getAttribute('open'),'');assert(await get('.why-result').isVisible());
   assert.equal(await p.locator('.atlas-overlay').count(),0);
   await tap('.why-flow summary');await ctx.close();
  } else await ctx.close();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);assert.deepEqual(blocked,[]);
 console.log('Проверено. Нет ошибок страницы, внешних запросов и нарушений CSP.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err.stack?.slice(0,1000));process.exitCode=1;});
