// node tools/test-sim-motion.cjs — настоящая камера Three.js и луч выбора.
// Заменены только окно, часы кадров, WebGL и содержимое комнаты.
'use strict';
const assert=require('node:assert/strict');
const T=require('../vendor/three-r160.min.js');
const frames=new Map(),classes=new Set(),gestures=[],picks=[];
let now=0,id=0,changed,canvas,camera;
global.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};
global.cancelAnimationFrame=key=>frames.delete(key);
function tick(count=1,ms=20){
  for(let i=0;i<count;i++){
    now+=ms;
    const calls=[...frames.values()];frames.clear();
    for(const fn of calls)fn(now);
  }
}
function send(target,name,props={}){
  const e=Object.assign(new Event(name,{cancelable:true}),props);
  target.dispatchEvent(e);return e.defaultPrevented;
}
const button=(code,held=true,extra={})=>send(window,held?'keydown':'keyup',{code,...extra});
const pointer=(name,x,y,extra={})=>send(canvas,'pointer'+name,{pointerId:1,pointerType:'mouse',button:0,buttons:0,clientX:x,clientY:y,...extra});
global.window=new EventTarget();
global.document={createElement:()=>({append(){},style:{}}),querySelector:()=>null};
global.matchMedia=()=>({matches:false});
global.ResizeObserver=class{observe(){}disconnect(){}};
global.MutationObserver=class{constructor(fn){changed=fn;}observe(){}disconnect(){}};
const sim={classList:{contains:c=>classes.has(c)}};
const host={isConnected:true,clientWidth:1000,clientHeight:600,replaceChildren(){},closest:s=>s==='.sim'?sim:null};
class WebGLRenderer{
  constructor(){
    canvas=this.domElement=Object.assign(new EventTarget(),{style:{},setAttribute(){},setPointerCapture(){},getBoundingClientRect:()=>({top:0,left:0})});
  }
  setPixelRatio(){}setSize(){}dispose(){}
  render(root,cam){root.updateMatrixWorld();camera=cam;}
}
const root=new T.Group(),target=new T.Mesh(new T.BoxGeometry(.2,.2,.1),new T.MeshBasicMaterial());
target.position.set(.9,1.62,0);target.userData.simId='S1';root.add(target);
const home={eye:[0,1.62,2.4],target:[0,1.62,0]};
const S=window.SHK={
  loadThree:async()=>({...T,WebGLRenderer}),edCore:{W:()=>200,H:()=>180,sync(){}},
  simRouting:{wall:()=>({points:[[0,1,0]]}),pipe:()=>({update(){},dispose(){}})},
  simRoom:()=>({root,obstacles:[[.5,2,1.5,3]],views:{home,bench:{eye:[.6,1.9,2.3],target:[0,1,0]},
    yard:{eye:[4.96,1.62,2],target:[6,1.62,2]}},
    points:{},visible:()=>true,update(){}}),
  simHands:()=>({update(){},draw(){},dispose(){},aim(...args){gestures.push(args);},sway(x,y){gestures.push([x,y]);}})
};
require('../js/sim-scene.js');
const input=walk=>({person:{walk},copy:{P:{devs:[],buses:[]},on:{}},result:{lights:[],affected:{}}});
(async()=>{
  const scene=await S.simScene(host,{initial:input(true),save(){},pick:id=>picks.push(id)});
  tick();
  const eye=()=>scene.position(true).eye,rotation=()=>scene.position().quaternion;
  const start=rotation();
  assert.equal(eye()[1],1.62);
  assert(!button('KeyZ',true,{ctrlKey:true}),'Ctrl+Z принадлежит отмене');
  window.closest=()=>true;
  assert(!button('Space')&&!button('KeyZ'),'ввод в поле');
  window.closest=()=>null;
  assert(button('',true,{key:'Я'}));tick(24);
  assert(Math.abs(eye()[1]-1.04)<1e-6);
  assert.equal(scene.position().eye[1],1.62,'в сохранении стоим');
  button('',false,{key:'я'});tick(24);assert.equal(eye()[1],1.62);
  assert(button('KeyZ',true,{key:'z'}));tick(5);
  assert(eye()[1]<1.3);button('KeyZ',false);tick(24);
  assert(button('Space'));tick(10);assert(eye()[1]>2);
  assert.equal(camera.position.y,eye()[1]);assert.equal(scene.position().eye[1],1.62);
  button('Space',false);button('Space');tick(8);
  assert(eye()[1]>2.21&&eye()[1]<2.23,'повтор в воздухе не добавляет высоту');
  tick(30);assert.equal(eye()[1],1.62,'приземление при удержании');
  button('Space',true,{repeat:true});tick(5);assert.equal(eye()[1],1.62);
  button('Space',false);
  scene.key('Space',true);scene.key('Space',false);scene.key('KeyD',true);
  tick(7,40);assert(eye()[1]>2.1&&eye()[0]<=.300001,'мебель ограничивает шаг в прыжке');
  tick(18,40);scene.key('KeyD',false);tick(30);assert.equal(eye()[1],1.62);
  scene.focus('yard',true);tick();scene.key('KeyW',true);scene.key('Space',true);
  tick(20);assert(eye()[0]>5.25&&eye()[1]>2);assert.equal(scene.position().eye[1],1.5);
  scene.key('KeyW',false);scene.key('Space',false);tick(28);
  assert.equal(eye()[1],1.5,'приземление на уровне двора после порога');
  scene.focus('home',true);tick();
  pointer('move',830,105,{pointerType:'touch'});tick(20);
  assert.deepEqual(rotation(),start,'без движения от наведения пальца');
  const v=target.position.clone().project(camera),x=(1+v.x)*500;
  pointer('move',x,300);tick(20);assert.deepEqual(rotation(),start,'предмет остаётся под мышью');
  pointer('down',x,300);pointer('up',x,300);
  assert.deepEqual(picks,['S1']);assert.equal(gestures.at(-1)[2],true);
  pointer('move',830,105);tick(24);
  const turned=rotation();
  assert(turned[0]>.04&&turned[1]<-.07,'вверх и вправо');
  assert(gestures.some(g=>g.length===2&&g[0]>0&&g[1]<0&&g.every(n=>Math.abs(n)<=1)));
  for(let i=0;i<60;i++){pointer('move',830,105);tick();}
  assert.deepEqual(rotation(),turned,'нет дрейфа у края');assert.equal(frames.size,0);
  pointer('move',500,540);tick(1);const frozen=rotation();
  pointer('down',500,540);tick(12);assert.deepEqual(rotation(),frozen,'нажатие останавливает доворот');
  pointer('move',610,500,{buttons:1});pointer('up',610,500);tick();
  assert.notDeepEqual(rotation(),frozen);assert.deepEqual(picks,['S1'],'поворот без случайного клика');
  for(const name of ['sb-open','sl-open','sl-active']){
    scene.key('KeyZ',true);tick(15);assert(eye()[1]<1.1);
    classes.add(name);changed();tick();const before=scene.position(true);
    assert(!button('Space')&&!button('KeyW'));scene.key('KeyD',true);
    pointer('move',70,50);pointer('down',70,50);pointer('up',70,50);
    assert(!send(canvas,'wheel',{deltaY:5}));tick(12);
    classes.delete(name);changed();tick(10);
    assert.deepEqual(scene.position(true),before);assert.equal(eye()[1],1.62);assert.deepEqual(picks,['S1']);
  }
  scene.focus('bench',true);tick();const close=rotation();
  pointer('move',40,50);tick(12);assert.deepEqual(rotation(),close,'крупный план');
  scene.key('KeyZ',true);tick(22);assert(eye()[0]<=.300001&&eye()[1]<1.1,'выход из мебели при приседе');
  send(window,'blur');tick();assert.equal(eye()[1],1.62);
  scene.key('Space',true);tick(6);scene.update(input(false));tick();
  assert.equal(eye()[1],1.62);assert(!button('Space')&&!button('KeyZ'));
  scene.key('Space',true);scene.key('KeyZ',true);tick(8);assert.equal(eye()[1],1.62);
  assert(button('KeyE'));tick(4);button('KeyE',false);assert(eye()[1]>1.62,'в полёте работает E');
  scene.update(input(true));tick();assert.equal(eye()[1],1.62);
  scene.dispose();assert.equal(frames.size,0);assert(!button('Space'));
  console.log('sim-motion · присед, гравитация, преграды, обзор, руки, выбор, касание, панели и полёт ✓');
})().catch(err=>{console.error(err);process.exitCode=1;});
