
// node tools/test-sim-routing.cjs [--browser [папка снимков]]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const files=['core','svg','data-formulas','engine','render-panel','ed-lib','ed-core','product-data','sim-circuit','sim-routing'];
const S=require('./load-app.cjs')(root,files);
const R=S.simRouting,K=S.edCore,C=S.simCircuit;
const T=require('../vendor/three-r160.min.js');
const clone=x=>JSON.parse(JSON.stringify(x));

function geometry(){
  const r=R.create(),x=R.wall(r);
  assert(R.valid(r));
  assert.equal(x.inner,14.2);
  assert.equal(x.other,14);
  assert.equal(x.diameter,8.9);
  assert.equal(x.issue,'');
  const expected=.444+.65-.13*(4-Math.PI);
  assert(Math.abs(x.length-expected)<.0002);
  const scene=new T.Scene(),pipe=R.pipe(T,scene,x);
  const geometry=pipe.group.children[0].geometry;
  pipe.highlight('#fa554b');
  assert.equal(pipe.group.children[0].material.emissive.getHexString(),'fa554b');
  pipe.highlight(null);assert.equal(pipe.group.children[0].material.emissive.getHex(),0);
  r.progress=.33;pipe.update(R.wall(r));
  assert.equal(geometry,pipe.group.children[0].geometry);
  assert(pipe.group.children[1].geometry.drawRange.count>0);
  assert(pipe.group.children[2].geometry.drawRange.count>0);
  r.progress=1;r.detached=true;
  pipe.update(R.wall(r));
  assert(!pipe.group.children[3].visible);
  assert.equal(pipe.group.children[2].geometry.drawRange.count,0);
  r.sleeve='';
  assert(R.valid(r));
  for(let n=1;n<=5;n++){
    const sample=S.products.find(d=>d.kind==='cable'&&+Object.fromEntries(d.spec)['Жил']===n);
    if(!sample)continue;
    r.cable=sample.brand+'|'+sample.art;
    pipe.update(R.wall(r));
    let seen=0;
    pipe.group.traverse(o=>{if(o.userData.core!=null)seen++;});
    assert.equal(seen,n);
  }
  r.cable=R.create().cable;
  pipe.dispose();assert.equal(scene.children.length,0);
  r.sleeve='IEK|CMP10-20-050';
  r.nodes[0][1]=1.72;
  assert(R.wall(r).minRadius<100);
  assert.match(R.wall(r).issue,/теснее/);
  r.nodes=[[0,1.98,''],[0,1.98,'clip']];
  assert.match(R.wall(r).issue,/совпадение/);
  r.nodes=[[-.42,2.1,''],[.1,2.1,''],[-.38,1.8,'']];
  assert.match(R.wall(r).issue,/пересекает/);
  const noSize=S.products.find(d=>d.kind==='cable'&&!Object.fromEntries(d.spec)['Наружный диаметр по каталогу']);
  r.cable=noSize.brand+'|'+noSize.art;
  assert.equal(R.wall(r).diameter,null);
  for(const item of [null,{},[],{...r,cable:'bad'},{...r,sleeve:'IEK|CM10-15-100'},
    {...r,nodes:[[0,1.7,'x']]},{...r,nodes:[[NaN,1.7,'']]},{...r,nodes:Array(100).fill(r.nodes[0])},
    {...r,progress:.4},{...r,progress:-1},{...r,at:1.5},{...r,routes:[{}]}])assert(!R.valid(item));
}

function panel(mode){
  const s=C.create(mode),{P}=s,baseline=JSON.stringify(s),r=R.create();
  const g=R.fresh(P,'N');r.routes.push(g);
  assert(R.valid(clone(r)));
  const a=R.rear(P,g,0),b=R.rear(P,g,1);
  assert.equal(a.tracks.length,3);assert.equal(a.total!==b.total,true);
  assert(a.hits.length);assert.equal(b.hits.length,0);
  const original=K.bom(P);
  const qty=art=>R.bom(r,P).find(v=>v.art===art)?.qty||0;
  assert.equal(qty('00-00018927'),Math.round(R.wall(r).length*1000)/1000);
  const stock=qty('00-00018927');
  const bare={...r,sleeve:'',detached:true,progress:1,groove:true};
  assert(R.valid(bare));
  assert(!R.bom(bare,P).some(v=>v.art===R.wall(r).sleeve.art));
  r.nodes[0]=[.1,1.9,'clip'];r.nodes[1][2]='clip';
  assert.notEqual(stock,qty('00-00018927'));
  assert.equal(qty('00-00018927'),qty('CTG20-20-K41-100I'));
  assert.equal(qty('CTA10D-CF20-K41-100'),2);
  g.plans[0].nodes.forEach((n,i)=>n[2]=['pad','tie','single'][i]);
  assert.equal(qty('UHH31-D036-200-100'),3);
  assert.equal(qty('UHP30-25-100'),1);
  const copy=clone(P);
  copy.wires=copy.wires.filter(w=>w.id!==a.tracks[0].w.id);
  assert.equal(R.bom(r,copy).find(v=>v.art==='UHH31-D036-200-100').qty,2);
  g.use=1;
  assert.equal(qty('UHP30-25-100'),0);
  g.plans[1].nodes[0][2]='clip';g.plans[1].nodes[1][2]='duct';
  const lines=R.bom(r,P);
  assert(lines.some(v=>v.name.startsWith('Кабель-канал')&&v.qty>0));
  assert(lines.some(v=>v.name.includes(K.FASTENERS.clip)&&v.qty===1));
  assert.notDeepEqual(lines.filter(v=>v.name.startsWith('Провод')),original.filter(v=>v.name.startsWith('Провод')));
  const groups=P.wires.map(w=>{const o=new T.Group();o.userData={kind:'wire',id:w.id};return o;});
  const model={root:new T.Group(),groups};
  const dispose=R.bundle(T,model,r,P);
  assert.equal(groups.filter(o=>!o.visible).length,3);
  model.root.traverse(m=>{if(m.isMesh)assert(m.geometry.attributes.position.array.every(Number.isFinite));});
  dispose();
  assert(groups.every(o=>o.visible));assert.equal(model.root.children.length,0);
  assert.equal(JSON.stringify(s),baseline);
  assert.deepEqual(K.bom(P),original);
  assert.deepEqual(K.bom(P,new Map()),original);
  assert(!R.valid({...r,routes:[g,g]}));
}

async function browserTest(){
  const {chromium}=require('playwright');
  const folder=process.argv[3];
  if(folder)fs.mkdirSync(folder,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    for(const width of [1440,390,320]){
      const mobile=width<500;
      const ctx=await browser.newContext({viewport:{width,height:mobile?820:900},isMobile:mobile,hasTouch:mobile,
        colorScheme:width===390?'dark':'light',reducedMotion:'no-preference'});
      const page=await ctx.newPage(),errors=[];
      page.setDefaultTimeout(20000);
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
      const style=fs.readFileSync(path.join(root,'app.html'),'utf8').split('<style>')[1].split('</style>')[0];
      await page.setContent('<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+style+'</style>'+
        '<main id="lab" style="margin:10px auto;width:min(400px,calc(100% - 28px))"></main>');
      await page.addStyleTag({path:path.join(root,'styles/sim-routing.css')});
      for(const f of [...files,'volume'])await page.addScriptTag({path:path.join(root,'js/'+f+'.js')});
      await page.addScriptTag({path:path.join(root,'vendor/three-r160.min.js')});
      await page.evaluate(()=>{
        const R=SHK.simRouting;window.r=R.create();window.P=SHK.simCircuit.create().P;
        window.openLab=()=>window.dispose=R.mount(document.querySelector('#lab'),r,P,{
          preview(w){if(!w.points.length)throw Error('Пустой путь');},
          change(){if(!R.valid(r))throw Error('Неверные данные');window.saved=JSON.stringify(r);}
        });
        openLab();
      });
      const click=async id=>{const b=page.locator(`[data-rt="${id}"]`);if(mobile)await b.tap();else await b.click();};
      const read=()=>page.evaluate(()=>r);
      const shot=async label=>{
        const over=await page.evaluate(()=>[document.documentElement,document.querySelector('#lab'),document.querySelector('.rt-lab')].map(e=>e.scrollWidth-e.clientWidth));
        assert(over.every(n=>n<2),label+' '+over);
        if(folder)await page.locator('#lab').screenshot({path:path.join(folder,`route-${label}-${width}.png`)});
      };
      await shot('wall');
      await click('section');
      await page.locator('.rt-cable canvas').waitFor();
      await shot('section');
      await page.locator('[data-end]').click();
      await page.locator('canvas').press('ArrowDown');
      await page.locator('[data-reset]').click();
      await page.locator('[data-choose="count"]').selectOption('5');
      await page.locator('.rt-cable canvas').waitFor();
      await shot('five');
      await click('undo');await click('wall');
      await page.locator('[data-choose="sleeve"]').selectOption('');
      assert.equal((await read()).detached,true);
      assert.equal(await page.locator('[data-rt=pull]').count(),0);
      await click('undo');
      await click('clip');await click('add');
      assert.equal((await read()).nodes.length,3);
      await click('undo');assert.equal((await read()).nodes.length,2);
      await click('groove');assert.equal((await read()).groove,true);await shot('groove');
      const p=await page.locator('[data-pin="0"]').boundingBox();
      const x=p.x+p.width/2,y=p.y+p.height/2;
      if(mobile){
        const cdp=await ctx.newCDPSession(page);
        const touch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
        await touch('touchStart',[{x,y}]);
        for(let i=1;i<=5;i++)await touch('touchMove',[{x:x+i*3,y:y+i*4}]);
        await touch('touchEnd');
        await cdp.detach();
      }else{
        await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+13,y+20,{steps:5});await page.mouse.up();
      }
      assert.notEqual((await read()).nodes[0][0],0);
      await page.locator('[data-choose="sleeve"]').selectOption('IEK|CMP10-20-050');
      await page.locator('[data-choose="cable"]').selectOption('ИВКЗ|00-00035888');
      await page.locator('[data-choose="cable"]').selectOption('ИВКЗ|00-00018927');
      await click('pull');
      await page.waitForFunction(()=>r.progress>.08);
      await click('pull');
      const partial=(await read()).progress;
      assert(partial>0&&partial<1);
      await page.evaluate(()=>{dispose();r=JSON.parse(saved);openLab();});
      assert.equal((await read()).progress,partial);
      await page.locator('[data-slide="progress"]').press('End');
      await click('pull');
      assert.equal((await read()).detached,true);
      await click('undo');assert.equal((await read()).detached,false);
      await click('pull');await click('pull');assert.equal((await read()).progress,0);
      await click('rear');await click('lay');
      await page.locator('[data-choose="fix"]').selectOption('pad');
      await shot('rear');
      await click('plan1');
      await page.locator('[data-pin="1"]').press('ArrowRight');
      await page.locator('[data-slide="z"]').press('ArrowRight');
      await page.locator('[data-choose="fix"]').selectOption('tie');
      assert.equal((await read()).routes[0].plans[1].z,5.5);
      await page.locator('[data-info] summary').click();await shot('docs');
      await click('clear');assert.equal((await read()).routes.length,0);
      await click('undo');assert.equal((await read()).routes.length,1);
      await click('wall');assert.equal((await read()).tab,'wall');
      assert.deepEqual(errors,[]);
      await ctx.close();console.log(width,'OK');
    }
  }finally{await browser.close();}
}
(async()=>{
  geometry();for(const m of ['ready','empty','large'])panel(m);
  console.log('Протяжка, жгуты, исходная схема, смета и освобождение 3D проверены');
  if(process.argv[2]==='--browser')await browserTest();
})().catch(err=>{console.error(err);process.exitCode=1;});
