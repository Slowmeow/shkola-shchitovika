// Из корня проекта: node tools/test-wire-fasteners.cjs [URL index.html или -] [папка снимков]
// Без URL проверяются актуальные исходники без сборки и внешних сетевых запросов.
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const source = !process.argv[2] || process.argv[2] === '-';
const base = source ? 'https://school.test/app.html' : process.argv[2];
const folder = process.argv[3];
if (folder) fs.mkdirSync(folder, {recursive:true});

async function sources(route) {
  const url = new URL(route.request().url());
  if (url.origin !== 'https://school.test') return route.abort();
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({status:404});
  if (url.pathname === '/app.html') {
    const viewport = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">';
    return route.fulfill({contentType:'text/html; charset=utf-8', body:viewport + fs.readFileSync(file, 'utf8')});
  }
  return route.fulfill({path:file});
}

function geometryCheck() {
  const S=require('./load-app.cjs')(root,['core','svg','data-formulas','engine','render-panel','ed-lib','ed-core','ed-draw','editor']);
  const K=S.edCore,E=S.ed,A=E.api;
  const cfg={name:'Мастерская',phases:3,kw:45,object:'office',railWidth:24,reserve:30,scheme:'rcbo',
    lines:Array.from({length:60},(_,i)=>S.engine.newLine('light','Свет '+(i+1),{p:.25,len:10}))};
  const P=E.P=K.fromBuilder(S.engine.build(cfg));
  const baseline=JSON.stringify([K.journal(P),K.groups(P),K.checks(P),K.validate(P)]);
  const w=P.wires[0];
  const plain=S.edDraw(P).svg;
  assert(!plain.includes('data-ed-mark'));
  E.sel={kind:'wire',id:w.id};
  A.setProp('wf','fastener','pad'); A.setProp('wf','rearSketch',true);
  assert.equal(JSON.stringify([K.journal(P),K.groups(P),K.checks(P),K.validate(P)]),baseline);
  assert.equal(K.bom(P).filter(i=>i.name.endsWith('· эскиз')).length,2);
  assert.match(E.sheetSVG('panel','A3'),/зазор не проверен/);
  A.undo();assert(!E.P.wires[0].rearSketch);A.undo();assert(!E.P.wires[0].fastener);
  const normalize=markup=>markup.replace(/shk-part-\d+-/g,'shk-part-');
  assert(normalize(S.edDraw(E.P).svg)===normalize(plain),'Отмена изменила исходную отрисовку');
  const old=E.P;
  for(const style of ['line','loop','duct']){
    old.wires.forEach((v,i)=>{v.fastener=['tie','pad','clip'][i%3];v.style=style;v.rearSketch=i%2===0;});
    const svg=S.edDraw(old).svg;
    assert.equal((svg.match(/data-ed-mark/g)||[]).length,old.wires.length);
    assert(!/NaN|undefined|Infinity/.test(svg));
    assert(!S.edDraw(old,{fast:true}).svg.includes('data-ed-mark'));
    const qty=type=>K.bom(old).find(v=>v.name===K.FASTENERS[type]+' · эскиз').qty;
    assert.equal(qty('tie')+qty('clip'),old.wires.length);
    assert.equal(qty('pad'),old.wires.filter(v=>v.fastener==='pad').length);
  }
  for(const invalid of ['__proto__','bad<script>','toString',true,1,{}]){
    assert.equal(K.fastener({fastener:invalid}),'');
  }
  console.log('Проверены проводники',old.wires.length,'на трёх видах трасс');
}

async function test(browser,width,height){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<500,hasTouch:width<500,
    colorScheme:width===390?'dark':'light',serviceWorkers:'block',reducedMotion:'reduce'});
  if(source)await ctx.route('**/*',sources);
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(7500);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  const q=sel=>page.locator(sel).first();
  const press=sel=>width<500?q(sel).tap():q(sel).click();
  const shot=async label=>{
    const over=await page.evaluate(()=>[document.documentElement,document.querySelector('.ed-props'),document.querySelector('.ed-fastener')].map(el=>el.scrollWidth-el.clientWidth));
    assert(over.every(n=>n<2),label+' '+over);
    if(folder)await page.screenshot({path:path.join(folder,label+'-'+width+'.png')});
  };
  await page.goto(base+'#editor');
  await q('[data-canvas] svg').waitFor();
  const selectWire=async()=>{
    await q('[data-canvas]').scrollIntoViewIfNeeded();
    const [x,y]=await page.evaluate(()=>{
      const available=[...document.querySelectorAll('.ed-canvas [data-seg]')].map(el=>el.getBoundingClientRect()).sort((a,b)=>Math.max(b.width,b.height)-Math.max(a.width,a.height));
      for(const r of available){
        const x=r.left+r.width/2,y=r.top+r.height/2;
        if(document.elementFromPoint(x,y)?.matches('[data-seg]'))return [x,y];
      }
      throw Error('Нет видимых проводов');
    });
    if(width<500)await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    await q('#edFasten').waitFor();
  };
  await selectWire();
  assert.equal(await q('#edFasten').inputValue(),'');
  const id=await page.evaluate(()=>SHK.ed.sel.id);
  const state=()=>page.evaluate(id=>{
    const w=JSON.parse(localStorage.getItem('shk:ed:cur')).wires.find(w=>w.id===id);
    return [w.fastener||'',!!w.rearSketch];
  },id);
  for(const [kind,text] of [['tie','Стяжка'],['clip','Самоклеящаяся клипса'],['pad','Площадка под стяжку']]){
    await q('#edFasten').selectOption(kind);
    assert.equal(await page.locator('[data-ed-mark]').count(),1);
    assert.equal(await q('[data-ed-mark] title').textContent(),text);
    assert.deepEqual(await state(),[kind,false]);
  }
  await press('[data-wf="rearSketch"]');
  assert.match(await q('[data-hint]').innerText(),/зазор не проверен/);
  assert.deepEqual(await state(),['pad',true]);
  const check=await page.evaluate(()=>{
    const mark=document.querySelector('[data-ed-mark]');
    const g=[...document.querySelectorAll('g[data-wire]')].find(o=>o.dataset.wire===mark.dataset.edMark);
    const line=g.querySelector('path');
    const {e,f}=mark.transform.baseVal.getItem(0).matrix,L=line.getTotalLength();
    let min=Infinity;
    for(let i=0;i<=L;i+=.3){const p=line.getPointAtLength(i);min=Math.min(min,Math.hypot(p.x-e,p.y-f));}
    return min;
  });
  assert(check<1,'Символ в стороне от провода, мм '+check);
  await q('.ed-fastener').scrollIntoViewIfNeeded();
  if(folder)await q('.xp-pop').waitFor({state:'hidden',timeout:8500});
  await shot('fasten');
  await q('[data-canvas]').scrollIntoViewIfNeeded();
  if(folder)await page.screenshot({path:path.join(folder,'mark-'+width+'.png')});
  await press('[data-act=undo]');
  assert.deepEqual(await state(),['pad',false]);
  await press('[data-act=redo]');
  assert.deepEqual(await state(),['pad',true]);
  await press('.ed-tabs [data-tab=bom]');
  const text=await q('.ed-pane').innerText();
  assert.match(text,/Стяжка · эскиз/);
  assert.match(text,/Площадка под стяжку · эскиз/);
  await page.reload();
  await q('[data-ed-mark]').waitFor();
  assert.deepEqual(await state(),['pad',true]);
  await selectWire();
  assert.equal(await q('#edFasten').inputValue(),'pad');
  await q('#edFasten').selectOption('');
  assert.deepEqual(await state(),['',true]);
  await press('[data-wf="rearSketch"]');
  assert.deepEqual(await state(),['',false]);
  assert.equal(await page.locator('[data-ed-mark]').count(),0);
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log(width,'OK');
}
(async()=>{
  geometryCheck();
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try { for(const [w,h] of [[1440,960],[390,844],[320,680]])await test(browser,w,h); }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
