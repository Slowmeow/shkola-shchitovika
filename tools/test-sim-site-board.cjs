// node tools/test-sim-site-board.cjs · габариты, захват, доступность гнёзд и перемычки.
'use strict';
const assert=require('node:assert/strict');
const T=require('../vendor/three-r160.min.js');
const S=require('./load-app.cjs')(null,['core','ed-core','sim-site-cases','sim-site-net']);
global.window={SHK:S};
require('../js/sim-site-board.js');
const N=S.simSiteNet,examples=new Map(Object.values(S.simSiteCases).map(m=>[m.kind,m]));
assert.equal(examples.size,12);
let variants=0;
for(const [kind,m] of examples){
  const b=S.simSiteBoard(T,m,N.relay(kind)),state=N.fresh(kind);
  const targets=()=>new Map(b.targets().map(t=>[t.id,t.p]));
  const check=()=>{
    const list=b.targets();
    assert.equal(new Set(list.map(t=>t.id)).size,list.length);
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const {p}=list[i],q=list[j].p;
      assert(Math.hypot(p.x-q.x,p.y-q.y)>=.145,'расстояние между целями');
    }
    b.root.traverseVisible(o=>{
      if(o.isMesh)assert(o.geometry.attributes.position.array.every(Number.isFinite));
    });
    const box=new T.Box3().setFromObject(b.root);
    assert(box.min.x>=-.69&&box.max.x<=.69&&box.min.y>=-.49&&box.max.y<=.49);
    assert(box.min.z>=0&&box.max.z<=.13);
    variants++;
  };
  check();
  for(const k of ['c','a','l']){
    const point=targets().get('part:'+k);
    assert(point&&targets().has('slot:'+k));
    b.hold(k,.07,.051);
    assert.equal(targets().get('part:'+k).x,.07);
    assert(targets().get('part:'+k).z>point.z);
    b.hold(null);assert(targets().get('part:'+k).equals(point));
    state.placed.push(k);b.update(state);
    assert(!targets().has('part:'+k)&&!targets().has('slot:'+k));
    check();
  }
  assert.equal(targets().has('a4'),N.relay(kind));
  for(const [a,d] of N.plan(kind)){
    assert(targets().has(a)&&targets().has(d));
    assert.equal(N.link(kind,state,a,d),'');b.update(state);check();
  }
  const tubes=()=>{
    const result=[];
    b.root.traverseVisible(o=>{if(o.geometry?.type==='TubeGeometry')result.push(o.geometry);});
    return result;
  };
  const prior=tubes();
  for(const control of [false,true])for(const aux of [false,true]){
    Object.assign(state,{power:true,control,aux});
    b.update({...state,...N.assess(kind,state),selected:'c1'});
    assert(prior.every((g,i)=>tubes()[i]===g),'при переключении провод остаётся тем же');
    check();
  }
  const disposed=new Set();
  for(const g of prior)g.addEventListener('dispose',()=>disposed.add(g));
  b.update({...state,links:[['s1','s2']],fault:true});check();
  assert.equal(disposed.size,prior.length);
  b.dispose();
}
console.log('OK · стенд · '+examples.size+' схем, '+variants+' состояний, захват, зазоры, габариты, повторное использование проводов');
