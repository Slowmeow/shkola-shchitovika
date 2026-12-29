// Проверка в исходной сцене без сборки и без изменения сохранений пользователя.
// node tools/test-sim-plugs.cjs
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 try {
   for(const [width,height] of [[1440,820],[390,680]]){
     const page=await browser.newPage({viewport:{width,height},hasTouch:width<600});
     const errors=[];page.on('pageerror',err=>errors.push(err.message));
     await page.setContent('<style>body{margin:0;overflow:hidden}#host{width:100%;height:100vh}canvas{touch-action:none;width:100%;height:100%}.sim-marks{position:absolute;inset:0;pointer-events:none}</style><div id=host></div><script>window.SHK={}</script>');
     for(const module of [
      'vendor/three-r160.min','js/core','js/svg','js/engine','js/render-panel','js/ed-lib','js/ed-core','js/ed-draw','js/studio',
      'js/volume-cad','js/volume-devices','js/volume-wires','js/volume-scene','js/product-data','js/sim-circuit',
      'js/sim-appliances','js/sim-room','js/sim-routing','js/sim-hands','js/sim-scene'
     ])await page.addScriptTag({path:module+'.js'});
     await page.evaluate(async()=>{
     const S=SHK;S.loadThree=async()=>THREE;const c=S.simCircuit.create();c.routing=S.simRouting.create();
     const make=S.simRoom;S.simRoom=t=>window.room=make(t);
     const input={appliances:{room:'kitchen',active:[],positions:{},plugs:{X3:'dryer'},selected:'kettle'},
       copy:c,result:S.simCircuit.read(c),pick:'',energy:'normal',details:false,show:false,
       person:{walk:true,gloves:false,held:'',pose:'idle',pulse:0,tool:'hand'}};
     const sim=await S.simScene(document.querySelector('#host'),{
       initial:input,save(){},focus(){},lost(){},
       dropPlug(id,slot){
         log.push([id,slot]);
         const p=input.appliances.plugs;
         if(p[slot]||Object.values(p).includes(id)&&slot)return;
         for(const k of Object.keys(p))if(p[k]===id)delete p[k];
         if(slot)p[slot]=id;
         sim.update(input);
       },
       place(id,pos){window.place={id,pos};},
       pick(id,hl,pos){window.hit={id,hl,pos};}
     });
     const settle=()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(res))));await settle();
     Object.assign(window,{sim,input,settle,log:[]});sim.focus('bench',true);await settle();
     });
     const coords=()=>page.evaluate(()=>{
     const p=sim.position(),cam=new THREE.PerspectiveCamera(Math.min(92,Math.max(54,360/Math.PI*Math.atan(.62*innerHeight/innerWidth))),innerWidth/innerHeight,.005,54);
     cam.position.fromArray(p.eye);cam.quaternion.fromArray(p.quaternion);cam.updateMatrixWorld();
     return Object.fromEntries(['plug-kettle','kettle','X1','X2','X3'].map(id=>{
       const v=new THREE.Vector3(...room.points[id]).project(cam);
       return [id,[innerWidth*(1+v.x)/2,innerHeight*(1-v.y)/2]];
     }));
     });
     const m=await coords(),cd=await page.context().newCDPSession(page);
     const drag=async(a,b)=>{
     if(width<600){
     const cmd=(type,arr)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:arr.map(([x,y])=>({x,y,id:1}))});
     await cmd('touchStart',[a]);await cmd('touchMove',[b]);await cmd('touchEnd',[]);
     }else{await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(...b,{steps:5});await page.mouse.up();}
     await page.evaluate(()=>settle())};
     await drag(m.kettle,[m.kettle[0]+8,m.kettle[1]+5]);
     assert.equal(await page.evaluate(()=>window.place?.id),'kettle');
     if(width<600)await page.touchscreen.tap(...m['plug-kettle']);else await page.mouse.click(...m['plug-kettle']);
     assert.equal(await page.evaluate(()=>window.hit?.id),'plug-kettle');
     await drag(m['plug-kettle'],m.X3);
     assert.deepEqual((await coords())['plug-kettle'],m['plug-kettle'],'возврат после занятой розетки');
     await drag(m['plug-kettle'],m.X1);
     await drag(m.X1,m.X2);
     await drag(m.X1,m['plug-kettle']);
     await drag(m['plug-kettle'],m.X2);
     assert.deepEqual(await page.evaluate(()=>log),['X3','X1','X2','','X2'].map(slot=>['kettle',slot]));
     assert.deepEqual(await page.evaluate(()=>input.appliances.plugs),{X3:'dryer',X2:'kettle'});
     assert.equal(await page.evaluate(()=>sim.position().active),'bench','перетаскивание не крутит камеру');
     assert.deepEqual(errors,[]);
     console.log(width+'×'+height+' · '+(width<600?'касание в эмуляции':'мышь')+' · корпус, вилка, отказ, извлечение и новая вставка ✓');
     await page.close();
   }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;})
