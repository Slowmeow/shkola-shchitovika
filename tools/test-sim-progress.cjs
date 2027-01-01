// node tools/test-sim-progress.cjs [--browser] · исходники без сборки и публикации
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'app.html'),'utf8');
const scripts=[...html.matchAll(/<script src="js\/([\w-]+)\.js"><\/script>/g)]
  .map(m=>m[1]).filter(x=>x!=='app'&&x!=='ai');
const S=require('./load-app.cjs')(root,scripts),A=S.simulation,J=S.simField,Y=S.simJourney,V=S.simJobUI;
const copy=x=>JSON.parse(JSON.stringify(x));
const read=s=>A.readSave(copy(s));
const state=A.defaults(),worlds=Object.entries(S.simLevels);
for(const [id,l] of worlds){
  const n=(l.take||l.steps||l.pairs).length, slots=Array.from({length:n},(_,i)=>i);
  const best={checked:true,slots,answer:l.kind==='number'?String(l.answer).replace('.',','):''};
  const shelf=Array.from({length:n+(l.extra?.length||0)},(_,i)=>i).reverse();
  const raw={...best,shelf,done:false,extra:'не переносить'};
  const saved=S.simWorld.restore(id,raw);
  assert(saved.done&&saved.best,id);
  assert.deepEqual(copy(saved.best),best);
  assert.deepEqual(copy(saved.shelf),shelf);
  assert(!('extra' in saved));
  assert(!S.simWorld.restore(id,{done:true}).done);
  assert(!S.simWorld.restore(id,{...raw,slots:slots.map(()=>0)}).done);
  assert(!S.simWorld.restore(id,{...raw,checked:false}).done);
  if(l.kind==='number')assert(!S.simWorld.restore(id,{...raw,answer:'12 В'}).done);
  state.worlds[id]={...raw,checked:false,best,slots:slots.map(()=>-1)};
}
const loaded=read(state);
for(const [id] of worlds){
  const d=loaded.worlds[id];
  assert(d.done&&d.best.checked&&!d.checked&&d.slots.every(x=>x===-1));
  assert(!('extra' in d));
  state.worlds[id]={done:true,slots:['x'],shelf:[0,0],best:{checked:true},extra:'лишнее'};
}
const invalid=read(state);
assert(Object.values(invalid.worlds).every(d=>!d.done&&!d.best&&!d.shelf&&!('extra' in d)));
assert.equal(Y.menu(invalid),Y.menu(A.defaults()));
assert.equal(Y.menu(state),Y.menu(A.defaults()));

const w=state.jobs.project=A.defaults().free;
J.prepare(w,'project');
const f=w.field;
f.round.start=4;
for(const bad of [null,{}, {...f.round,start:-1},{...f.round,passed:1},{...f.round,length:1},
  {...f.round,index:1},{...f.round,index:.5},{...f.round,length:Y.total+1}]){
  const input=copy(state);
  input.jobs.project.field.round=bad;
  assert.throws(()=>read(input),/учебную копию/);
}
f.done=true;
assert.throws(()=>read(state),/учебную копию/);
assert.equal(Y.next(w),false);
for(let i=0;i<3;i++){
  f.done=true;f.round.passed=i+1;
  // Одной отметки недостаточно. Переносится только действительно решённый этап.
  const unearned=read(state);
  assert.equal(unearned.jobs.project.field.done,false);
  assert.equal(unearned.jobs.project.field.round.passed,i);
  assert.equal(read(unearned).jobs.project.field.round.index,i);
  const question=Y.round(f);
  for(const socket of J.sockets){
    const was=w.power.plugs[socket];
    if(was)assert.equal(J.plug(w,socket,was),'');
  }
  for(const [index,item] of question.pair.entries()){
    assert.equal(J.plug(w,J.sockets[index],item.id),'');
    w.power.on[item.id]=true;
  }
  f.answer=question.answer.toFixed(2);
  assert(J.goals(w,'project').every(g=>g.ok));
  const restored=read(state);
  assert.equal(restored.jobs.project.field.done,true);
  assert.equal(V.menu(restored).includes('Проект кухни ✓'),i===2);
  assert.equal(V.taskBadge(w,'project').includes('Готово ✓'),i===2);
  assert.equal(Y.next(w),i<2);
}
f.round.length+=3;
assert(!V.menu(read(state)).includes('Проект кухни ✓'));
const studio=state.studios.kitchen=A.defaults().free;
Object.assign(J.ensure(studio),{room:'shop',cut:.636,mark:.91,attached:true,crimped:true,
  stripped:false,seat:'QF3',turns:S.simManual.maxTurn,retained:true});
const restored=read(state).studios.kitchen.field;
assert.equal(restored.room,'kitchen');
assert.equal(restored.cut,.64);assert.equal(restored.mark,.63);
assert(!restored.stripped&&!restored.attached&&!restored.crimped&&!restored.seat&&!restored.turns&&!restored.retained);
assert.equal(read(state).free.field,undefined);
console.log('OK · проверка черновиков и решений',worlds.length,'уроков, серии проекта, образец и студия');

async function browserTest(){
  const {chromium}=require('playwright');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const [id,level]=worlds.find(([,l])=>l.kind==='number');
  const base='https://school.test';
  try{
    for(const width of [1440,390]){
      const mobile=width===390;
      const page=await browser.newPage({viewport:{width,height:mobile?844:930},isMobile:mobile,
        hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.setDefaultTimeout(7500);
      await page.route('**/*',r=>{
        const u=new URL(r.request().url()),rel=u.pathname.slice(1);
        if(u.origin!==base||rel.includes('..'))return r.abort();
        if(rel==='app.html')return r.fulfill({contentType:'text/html; charset=utf-8',
          body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+html});
        if(!/^(?:fonts|img|styles|js|vendor|razbory|icons)\//.test(rel))return r.abort();
        return r.fulfill({path:path.join(root,rel)});
      });
      await page.goto(base+'/app.html#sim.world-'+id,{waitUntil:'domcontentloaded',timeout:60000});
      const get=()=>page.evaluate(([id,room])=>{
        const s=JSON.parse(localStorage.getItem('shk:workshop:1'));
        return {on:s.studios[room].c.on.QF1,draft:s.worlds[id]};
      },[id,level.room]);
      const click=key=>page.locator('[data-sl="'+key+'"]')[mobile?'tap':'click']();
      const input=page.locator('.sl-panel input');
      await input.waitFor();
      const first=await get();
      await click('fold');
      await page.locator('.sim [data-act="panel"]:visible').first()[mobile?'tap':'click']();
      await page.keyboard.press('Digit1');
      assert.notEqual((await get()).on,first.on);
      await click('unfold');await input.fill('17,35');
      const edited=await get();
      assert.equal(edited.draft.answer,'17,35');
      await click('fold');
      await page.keyboard.press('Control+z');
      assert.deepEqual(await get(),{on:first.on,draft:edited.draft});
      await page.reload({waitUntil:'domcontentloaded',timeout:60000});
      assert.equal(await input.inputValue(),'17,35');
      assert.deepEqual(errors,[]);
      console.log('Chrome',width,'· Ctrl+Z в комнате, черновик после перезагрузки');
      await page.close();
    }
  }finally{await browser.close();}
}
if(process.argv.includes('--browser'))browserTest().catch(e=>{console.error(e);process.exitCode=1;});
