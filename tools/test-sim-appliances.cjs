// node tools/test-sim-appliances.cjs [папка снимков]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const out=process.argv[2];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1140,height:705},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.setContent('<style>body{margin:0}</style>');
  for(const name of ['vendor/three-r160.min','js/core','js/sim-appliances','js/sim-room'])
    await page.addScriptTag({path:path.resolve(__dirname,'..',name+'.js')});
  await page.evaluate(()=>{
    const T=THREE;
    const scene=new T.Scene();scene.background=new T.Color('#b6c5cc');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    document.body.appendChild(renderer.domElement);
    const camera=new T.PerspectiveCamera(54,1140/705,.005,54);
    const room=SHK.simRoom(T);scene.add(room.root);
    const draw=(name,zoom=54)=>{
      const v=room.views[name];
      renderer.setSize(innerWidth,innerHeight);
      camera.fov=zoom;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();camera.position.fromArray(v.eye);
      camera.lookAt(...v.target);renderer.render(scene,camera);
      const rc=new T.Raycaster();rc.setFromCamera(new T.Vector2(),camera);
      let found='';
      for(const hit of rc.intersectObject(room.root,true)){
        let id='',hide=false;
        for(let g=hit.object;g;g=g.parent){if(!g.visible)hide=true;id=id||g.userData.simId;}
        if(!hide&&id&&room.visible(id,camera)){found=id;break;}
      }
      return {found,draw:renderer.info.render.calls,count:renderer.info.memory.geometries};
    };
    const state={room:'kitchen',active:['lamp','heater','kettle'],plugs:{X1:'kettle',X2:'lamp',X3:'heater'},positions:{},selected:'toaster',held:'iron',stripped:true};
    const update=()=>room.update({appliances:state,lamps:[true,true,true]});
    const old=draw('home');
    update();
    window.qa={room,draw,state,update,old,renderer};
  });
  async function shot(id,name=id,z){
    const res=await page.evaluate(([n,f])=>qa.draw(n,f),[name,z||54]);
    console.log(id,JSON.stringify(res));
    if(out)await page.screenshot({path:path.join(out,id+'.png')});
    return res;
  }
  for(const type of ['kitchen','living','shop']){
    await page.evaluate(type=>{qa.state.room=type;qa.update();qa.room.step(performance.now()+1000);},type);
    await shot(type,'bench');
  }
  for(const id of ['sample','kettle','heater','iron','dryer','toaster','lamp','X1','X2','X3','plug-kettle','plug-dryer']){
    const {found}=await shot(id);
    assert([id,...(id.startsWith('X')?['plug-lamp','plug-kettle','plug-heater']:[])].includes(found),id+' picked '+found);
  }
  await page.evaluate(()=>{qa.state.cut=.45;qa.state.mark=.35;qa.state.attached=qa.state.crimped=true;qa.update();});
  assert.equal((await shot('crimped','sample')).found,'sample');
  await page.evaluate(()=>{qa.state.plugs.X1='';qa.update();qa.room.step(performance.now()+850);});
  assert.equal((await shot('empty-socket','X1')).found,'X1');
  await page.setViewportSize({width:390,height:660});
  await shot('narrow','benchMobile',84);
  await page.setViewportSize({width:1140,height:705});
  const checks=await page.evaluate(()=>{
    const {room,state,update}=qa;
    const A=SHK.simAppliances;
    const all=Object.keys(A.defaults('living'));
    const number=all.every(k=>room.views[k]&&room.views['plug-'+k]&&room.points[k]);
    const [x,z]=A.defaults('shop').iron;
    const collision=A.place(state,'kettle',x,z);
    state.plugs.X1='kettle';update();
    const tween=room.step(performance.now()+120),done=room.step(performance.now()+780);
    state.positions.iron=[-1.6,3.54];room.move(state);
    const moved=room.points.iron[0]===-1.6;
    const old=qa.old;
    room.update({appliances:null});const count=room.obstacles.length;
    const restored=qa.draw('home');
    room.dispose();return {number,collision,tween,done,moved,count,restored,old};
  });
  console.log(checks);
  assert(checks.number&&checks.collision===null&&checks.tween&&!checks.done&&checks.moved&&checks.count===0);
  assert.equal(checks.old.draw,checks.restored.draw);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
