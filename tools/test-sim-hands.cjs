// Узкие проверки движения, анимации и владения ресурсами. Отрисовку, мышь
// и сенсорный ввод дополнительно проверяем в настоящем браузере.
'use strict';
const assert=require('node:assert/strict');
const T=require('../vendor/three-r160.min.js');
global.window={SHK:{}};
require('../js/sim-hands.js');
require('../js/sim-scene.js');
const S=window.SHK;
const catalog=require('./load-app.cjs')(null,['core','tts','gear-data','sim-practicum']).simField.tools;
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
let meshes=0,scene,eye;
const renderer={
  autoClear:true,clearDepth(){},
  render(root,camera){
    scene=root;eye=camera;assert.ok(camera.isOrthographicCamera);
    camera.updateMatrixWorld();
    root.updateMatrixWorld();
    root.traverseVisible(m=>{
      if(!m.isMesh)return;
      meshes++;
      assert.ok(m.matrixWorld.elements.every(Number.isFinite));
      for(const field of Object.keys(m.geometry.attributes))
        assert.ok(m.geometry.attributes[field].array.every(Number.isFinite),field);
      for(const resource of [m.geometry,m.material,m.material.map].filter(Boolean)){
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
for(const {id} of catalog)if(id!=='hand')snapshot(id,true,'cut');
snapshot('other',true,'use');
snapshot('hand',true,'plug');
snapshot('hand',false);
hands.update({walk:false,gloves:false,held:'',tool:'hand',pose:'idle',pulse});
meshes=0;hands.draw(renderer,performance.now()+900,390,680,true,0,0);
assert.equal(meshes,0,'полёт оставляет свободный обзор');
// Отдельный инструмент на стенде и в руке должен совпасть. Проверяем
// проекцию рабочей кромки, а не только координаты якоря руки.
let contacts=0;
const rack=new T.Group();
for(const {id} of catalog){
  const model=S.simToolModel(T,id),parts=new Set();
  rack.add(model.o);
  assert.ok(Number.isFinite(model.tip)&&model.contact.every(Number.isFinite));
  model.o.traverse(m=>{
    if(!m.isMesh)return;
    for(const v of [m.geometry,m.material]){
      if(parts.has(v))continue;
      parts.add(v);v.addEventListener('dispose',()=>parts.delete(v));
    }
  });
  if(id!=='hand')assert.ok(parts.size>0,id);
  for(const [w,h,x,y,strength,turn,gloves] of [
    [1440,930,.32,.28,0,0,false],[390,844,.73,.6,.47,.68,true],
    [320,640,.02,.99,1,-1.47,true],[1440,810,.995,.008,1,7.88,false]
  ]){
    hands.update({walk:false,tool:id,pose:'idle',gloves,pulse});
    hands.aim(x,y,strength,turn);hands.sway(.7,.5);
    hands.draw(renderer,performance.now()+900,w,h,true);
    const obj=scene.getObjectByName(id==='hand'?'sim-fingertip':'sim-tool-'+id);
    const pt=new T.Vector3().fromArray(model.contact).applyMatrix4(obj.matrixWorld).project(eye);
    assert.ok(Math.abs((pt.x+1)*w/2-w*x)<.01&&Math.abs((1-pt.y)*h/2-h*y)<.01,id+' · контакт');
    assert.ok(Math.abs(pt.z)<1,id+' · отсечение');
    if(id==='driver')assert.equal(obj.rotation.y,turn);
    if(id==='cutters'){
      model.grip(strength);
      for(const arm of obj.children.filter(m=>m.isGroup))
        assert.ok(Math.abs(Math.abs(arm.rotation.z)-(1-strength)*.187)<1e-8);
      assert.equal(model.o.children[0].rotation.z,obj.children[0].rotation.z);
    }
    contacts++;
  }
  model.dispose();
  assert.equal(parts.size,0,id+' · независимое освобождение геометрии и материалов');
  assert.equal(rack.children.length,0);
}
// Середина щипка проверяется по крайним сечениям сеток пальцев,
// независимо от внутреннего маркера указательного пальца.
function tipOf(which){
  const m=scene.getObjectByName('right-'+which),p=m.geometry.attributes.position;
  const center=new T.Vector3(),v=new T.Vector3();
  for(let i=p.count-24;i<p.count;i++)center.add(v.fromBufferAttribute(p,i));
  return center.divideScalar(24).applyMatrix4(m.matrixWorld);
}
let pinches=0;
for(const [w,h,x,y] of [[1440,930,.5,.5],[390,844,.9,.68],[320,640,.08,.91]]){
  for(const gloves of [false,true]){
    hands.update({walk:true,tool:'hand',pose:'idle',gloves,pulse});
    let gap=Infinity;
    for(const force of [0,.5,.9,1]){
      hands.aim(x,y,force,0,true);
      hands.draw(renderer,performance.now()+900,w,h,true);
      const thumb=tipOf('thumb'),finger=tipOf('index'),distance=thumb.distanceTo(finger);
      assert(distance>0&&distance<gap,'подушечки сходятся при усилении хвата');
      gap=distance;
      const contact=thumb.lerp(finger,.5).project(eye);
      assert.ok(Math.abs((contact.x+1)*w/2-w*x)<.01&&Math.abs((1-contact.y)*h/2-h*y)<.01,'центр щипка на проводе');
      pinches++;
    }
    hands.aim(x,y);hands.draw(renderer,performance.now()+900,w,h,true);
    const finger=tipOf('index').project(eye);
    assert.ok(Math.abs((finger.x+1)*w/2-w*x)<.01&&Math.abs((1-finger.y)*h/2-h*y)<.01,'возврат к указанию');
  }
}
hands.aim(null);
hands.update({tool:'driver',gloves:false,pose:'idle',pulse});
const drawAt=offset=>hands.draw(renderer,performance.now()+offset,390,844,true);
drawAt(999);
const driver=scene.getObjectByName('sim-tool-driver'),home=driver.matrixWorld.clone();
hands.sway(.7,-.8);assert.ok(drawAt(0));
assert.ok(!driver.matrixWorld.equals(home),'инерция при повороте камеры');
assert.equal(drawAt(2000),false,'остановка перерисовки');
assert.ok(Math.abs(driver.matrixWorld.elements[12]-home.elements[12])<.001);
hands.update(null);meshes=0;assert.equal(drawAt(1000),false);assert.equal(meshes,0);
hands.dispose();assert.equal(things.size,deleted.size,'освобождение сеток и материалов');
console.log('sim-hands · проходы, '+catalog.length+' позиций, '+contacts+' точек контакта, '+pinches+' щипка, инерция, вилка, перчатки и очистка ✓');
