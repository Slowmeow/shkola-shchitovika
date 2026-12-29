// Узкие проверки движения, анимации и владения ресурсами. Отрисовку, мышь
// и сенсорный ввод дополнительно проверяем в настоящем браузере.
'use strict';
const assert=require('node:assert/strict');
const T=require('../vendor/three-r160.min.js');
global.window={SHK:{}};
require('../js/sim-hands.js');
require('../js/sim-scene.js');
const S=window.SHK;
function walk(x,z,dx,dz,extra){return S.simWalk({x,z},dx,dz,extra);}
const door=walk(-3,2,9,0);
assert.ok(door.x>5.99&&door.y===1.5,'из мастерской по проходу во двор');
assert.ok(walk(6,2,-9,0).x<-2.99,'обратно в мастерскую');
assert.ok(walk(-2,2,0,-12).z>=1.049,'верстак');
assert.ok(walk(0,2,0,-12).z>=.23,'стена у щита');
assert.ok(walk(-2,2,0,9).z<=3.92,'стеллаж');
assert.ok(walk(-2,2,0,9,[[-3.34,3.15,.04,4.6]]).z<=2.951,'приборный стол');
assert.ok(walk(5.5,2,0,-8).z>.93,'клумбы');
assert.ok(walk(.5,.27,.25,0).x<.56,'колонна');
assert.ok(walk(-2,.53,0,0).z>=1.049,'выход из режима осмотра');
assert.ok(walk(-1.6,2,-12,0).x>=-3.78,'окно');
const hands=S.simHands(T,false),things=new Set(),deleted=new Set();
let meshes=0,scene;
const renderer={
  autoClear:true,clearDepth(){},
  render(root,camera){
    scene=root;assert.ok(camera.isOrthographicCamera);
    root.updateMatrixWorld();
    root.traverseVisible(m=>{
      if(!m.isMesh)return;
      meshes++;
      assert.ok(m.matrixWorld.elements.every(Number.isFinite));
      for(const field of ['position','normal','color'])
        assert.ok(m.geometry.attributes[field].array.every(Number.isFinite),field);
      for(const resource of [m.geometry,m.material]){
        if(things.has(resource))continue;
        things.add(resource);resource.addEventListener('dispose',()=>deleted.add(resource));
      }
    });
  }
};
let pulse=0;
function snapshot(tool,gloves,pose='use'){
  const state={walk:true,held:'',tool,gloves,pose,pulse:++pulse};
  hands.update(state);hands.aim(.2,.3,false);
  const now=performance.now();
  function draw(dt){
    meshes=0;
    const animated=hands.draw(renderer,now+dt,1440,820,false,.2,0);
    assert.ok(meshes>=14);assert.ok(renderer.autoClear);
    return animated;
  }
  assert.equal(draw(380),pulse>1,'вход без анимации, отклик на последующие действия');
  const hinges=()=>{
    const result=[];
    scene.traverseVisible(m=>{if(m.isGroup&&m.position.y===66)result.push(Math.abs(m.rotation.z));});
    return result;
  };
  if(tool==='cutters')assert.deepEqual(hinges(),[0,0]);
  assert.equal(draw(900),false,'остановка запроса кадров');
  if(tool==='cutters')assert.ok(hinges().every(a=>a>.1),'раскрытие губок');
}
snapshot('hand',false);
for(const id of ['cutters','pliers','crimper','stripper','driver','knife','drill','tape','meter','caliper','hammer','pencil','wrench','other'])
  snapshot(id,true,'cut');
snapshot('hand',true,'plug');
snapshot('hand',false);
hands.update({walk:false,gloves:false,held:'',tool:'hand',pose:'idle',pulse});
meshes=0;hands.draw(renderer,performance.now()+900,390,680,true,0,0);
assert.equal(meshes,0,'полёт оставляет свободный обзор');
hands.dispose();assert.equal(things.size,deleted.size,'освобождение сеток и материалов');
console.log('sim-hands · проходы, границы, 14 инструментов, хват, вилка, перчатки и освобождение ресурсов ✓');
