const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const context=await browser.newContext({viewport:{width:1440,height:960},serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(4500);
 const errors=[];
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 page.on('console',m=>{if(m.type()==='error') console.error('console',m.text().slice(0,200))});
 const go=async r=>{await page.goto((process.argv[2]||'http://127.0.0.1:8783/index.html')+'#'+r);await page.waitForTimeout(250);};
 const $=s=>page.locator(s).first(), click=s=>$(s).click(), shot=async n=>{await page.waitForTimeout(210);await page.screenshot({path:n+'.png'});};
 const size=(width,height)=>page.setViewportSize({width,height});

page.setDefaultTimeout(20000);

const external=[],policies=[];
page.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==new URL(process.argv[2]||'http://127.0.0.1:8783/').origin)external.push(req.resourceType())});
page.on('console',m=>{if(m.text().startsWith('CSP:'))policies.push(m.text())});
await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('CSP:'+e.violatedDirective)));
await go('course');await $('.quest-path').waitFor();
const ids=await page.evaluate(()=>SHK.course.flatMap(m=>m.lessons.map(l=>l.id)));assert.equal(ids.length,127);
for(const [w,h] of [[1440,960],[390,844],[320,690]]){
 await size(w,h);
 const batch=await page.evaluate(async w=>{
  document.documentElement.dataset.theme=w===390?'dark':'light';
  const S=SHK,all=S.course.flatMap(m=>m.lessons),stats={stages:0,choices:0,experiments:0,films:0,gif:0,clips:0},problems=[],media=new Set();
  const ck=(yes,id)=>{if(!yes)throw Error(id)};
  const root=()=>document.querySelector('#view');
  const get=sel=>root().querySelector(sel);
  for(const l of all){
    const id=l.id;
    S.render('lesson.'+id);
    const gm=get('.mission'); ck(gm,id+' missing');
    const check=label=>{if(document.documentElement.scrollWidth>innerWidth+1)problems.push(id+':'+label+' '+document.documentElement.scrollWidth)};
    get('[data-retry]')?.click(); check('start');
    const img=get('.quest-photo img');await img.decode();ck(img.naturalWidth,id+' image');
    const frames=S.missionMedia(id);ck(frames[0].title&&frames[0].source,id+' src');frames.forEach(x=>media.add(x.filename));
    if(frames.some(x=>x.filename.endsWith('.gif')))stats.gif++;
    if(frames.some(x=>x.filename.endsWith('.mp4')))stats.clips++;
    if(frames.some(x=>x.filename.startsWith('motion-')))stats.films++;
    for(const [k,[prompt,opts]] of S.missions[id].steps.entries()){
      ck(get('[data-prompt]').textContent===prompt,id+' prompt');
      for(const ix of opts.map((_,i)=>i).reverse()){
        const btn=get('[data-move="'+ix+'"]');ck(btn&&!btn.disabled,id+' btn');btn.click();
        ck(gm.dataset.state===(ix?'no':'yes'),id+' result');
        ck(get('[data-feedback]').textContent.includes(opts[ix][2]),id+' why');
        check('answer');stats.choices++;
      }
      stats.stages++;
      if(!k)get('[data-step]').click();
    }
    ck(get('[data-retry]')&&S.store.data.xp['mission:'+id+':2'],id+' win');
    if(get('[data-experiment]')){
      get('[data-experiment]').click();const lab=document.querySelector('[data-bench]');ck(lab?.querySelector('svg'),id+' bench');
      const before=lab.innerHTML, slider=lab.querySelector('input[type=range]');
      if(slider){slider.value=slider.value===slider.max?slider.min:slider.max;slider.dispatchEvent(new Event('input',{bubbles:true}));}
      else lab.querySelector('[data-pick][aria-pressed=false]').click();
      ck(before!==lab.innerHTML,id+' static bench');
      if(lab.scrollWidth>lab.clientWidth+1)problems.push(id+' bench overflow '+lab.scrollWidth+' '+lab.clientWidth);
      S.closeSheet();stats.experiments++;
    }
    get('[data-compare-lesson]').click();ck(get('.learn-expand').open,id+' example');check('example');
    get('[data-read]').click();ck(!gm.getClientRects().length,id+' theory');
    get('[data-play-tab]').click();ck(gm.getClientRects().length,id+' game');
    if(all.indexOf(l)%10===0)await new Promise(r=>requestAnimationFrame(r));
  }
  const xp=Object.entries(S.store.data.xp).filter(([id])=>id.startsWith('mission:')).reduce((n,[k,v])=>n+v[0],0);
  return {stats,media:media.size,problems:problems.slice(0,20),xp};
 },w);console.log(w,JSON.stringify(batch));assert.equal(batch.xp,1270);assert.equal(batch.stats.stages,254);assert.equal(batch.stats.experiments,24);if(batch.problems.length)process.exitCode=1;
}
assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(policies,[]);
console.log('No external requests or CSP errors');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
