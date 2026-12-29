// node tools/test-sim-bench.cjs [каталог снимков]
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=process.argv[2];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1380,height:744}});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.setContent('<style>body{margin:0}canvas{display:block}</style><script>window.SHK={}</script>');
    for(const file of ['vendor/three-r160.min','js/core','js/svg','js/engine','js/render-panel','js/ed-lib',
      'js/ed-core','js/ed-draw','js/studio','js/volume-cad','js/volume-devices','js/volume-wires','js/volume-scene',
      'js/product-data','js/sim-circuit','js/sim-bench']){
      await page.addScriptTag({path:path.resolve(__dirname,'..',file+'.js')});
    }
    await page.evaluate(()=>{
      const T=THREE;
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-575,575,310,-310,.2,3300);
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      document.body.appendChild(renderer.domElement);
      const lamp=new T.DirectionalLight(0xfff6e5,2.1);lamp.position.set(-5,5,8);
      scene.add(lamp,new T.HemisphereLight(0xe4f4ff,0xd3c5b1,1.9));
      const field={cut:1,mark:null,tape:false,stripped:false,attached:false,crimped:false,seat:'',turns:0};
      const work={c:SHK.simCircuit.create(),field},before=JSON.stringify(work);
      const bench=SHK.simBench(T,scene,work);
      const draw=(state,preview={},x=0,y=0,z=0,zoom=1)=>{
        renderer.setSize(innerWidth,innerHeight);
        const w=1150/zoom,h=w*innerHeight/innerWidth;
        Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix();
        camera.position.set(x,y-280,z+1350);camera.lookAt(x,y,z);
        const input={...field,...state},old=JSON.stringify(input);
        bench.update(input,preview);
        scene.updateMatrixWorld();renderer.render(scene,camera);
        if(JSON.stringify(input)!==old||JSON.stringify(work)!==before)throw Error('Изменился исходный проект');
        return {targets:bench.targets,calls:renderer.info.render.calls,buffers:renderer.info.memory.geometries};
      };
      window.b={bench,draw,work,scene,renderer,field};
    });
    async function shot(key,...args){
      const result=await page.evaluate(a=>b.draw(...a),args);
      if(out)await page.screenshot({path:path.join(out,key+'.png')});
      return result;
    }
    const start=await shot('start',{});
    assert.deepEqual(start.targets.start,[-500,-125,10]);
    assert.deepEqual(start.targets.end,[500,-125,10]);
    assert.equal(Object.keys(start.targets).length,10);
    for(const [i,x] of [206,282,358,434].entries()){
      const a=start.targets['hole-QF'+(i+1)],b=start.targets['screw-QF'+(i+1)];
      assert.equal(a[0],x);assert.equal(b[0],x);assert.ok(b[1]>a[1]);
    }
    await shot('mark',{mark:.61,tape:true});
    await shot('loop',{stripped:true},{end:[-350,-125,70]});
    const preview=await shot('drag',{stripped:true},{end:[206,-15,85],slot:'QF1'});
    assert.deepEqual(preview.targets.end,start.targets['hole-QF1']);
    const cut=await shot('cut',{cut:.61});
    assert.deepEqual(cut.targets.end,[110,-125,10]);
    const cable={cut:.61,stripped:true,attached:true,crimped:true};
    const seated=await shot('screw',{...cable,seat:'QF2',turns:2.3});
    assert.equal(seated.targets.end[0],282);
    assert.ok(seated.targets.end[1]>seated.targets['hole-QF2'][1]);
    assert.ok(seated.targets.start[0]>start.targets.start[0]);
    const tightened=await shot('tight',{...cable,seat:'QF2'},{turns:2*Math.PI},286,20,85,4);
    assert.ok(tightened.targets['screw-QF2'][2]<seated.targets['screw-QF2'][2]);
    assert.deepEqual(tightened.targets['screw-QF1'],start.targets['screw-QF1']);
    await shot('detail',{...cable,seat:'QF2',turns:2.3},{},286,20,85,4);
    await shot('attached',{...cable,crimped:false},{},100,-126,10,6);
    await shot('tip',{...cable,tape:true},{},100,-126,10,6);
    await shot('bare',{cut:.61,stripped:true},{},100,-126,10,6);
    await page.setViewportSize({width:390,height:680});
    await shot('narrow',{...cable,seat:'QF4'},{},395,85,86,5);
    const report=await page.evaluate(()=>{
      const {bench,work,scene,renderer,field,draw}=window.b;
      const before=JSON.stringify(work),wire=bench.root.getObjectByName('ПВХ');
      const attr=wire.geometry.attributes.position,N=wire.userData.ribs;
      const v=new THREE.Vector3(),a=new THREE.Vector3(),last=new THREE.Vector3();
      let samples=0,maxError=0,minHeight=Infinity;
      function check(f,preview){
        bench.update({...field,...f},preview);
        if(wire.geometry.attributes.position!==attr)throw Error('При жесте пересоздаётся буфер');
        let size=0;
        for(let i=0;i<attr.count/N;i++){
          a.set(0,0,0);
          for(let j=0;j<N;j++)a.add(v.fromBufferAttribute(attr,i*N+j));
          a.multiplyScalar(1/N);
          if(i)size+=last.distanceTo(a);last.copy(a);
          minHeight=Math.min(minHeight,a.z);
        }
        size+=last.distanceTo(v.fromArray(bench.targets.end));
        maxError=Math.max(maxError,Math.abs(size-f.cut*1000));
        samples++;
      }
      for(const cut of [.05,.11,.31,.61,.89,1]){
        for(const x of [-536,-500,-350,-118,0,85,185,305,505,536])
          for(const y of [-300,-125,-58,-19,0,168,300])check({cut,stripped:true},{end:[x,y,70]});
        for(const id of ['QF1','QF2','QF3','QF4']){
          for(const turns of [0,.9,3.8,Math.PI*2])check({cut,stripped:true,seat:id,turns},{});
          check({cut,stripped:true,attached:true,crimped:true},{slot:id,end:bench.targets['hole-'+id]});
        }
      }
      const result=draw({stripped:true,attached:true,crimped:true,seat:'QF1'});
      if(before!==JSON.stringify(work))throw Error('Изменилось состояние проекта');
      bench.dispose();renderer.render(scene,new THREE.OrthographicCamera());
      const remain={geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
      renderer.dispose();
      return {maxError,minHeight,samples,remain,calls:result.calls};
    });
    console.log(report);
    assert.ok(report.minHeight>=9.98,'ось не проходит через коврик');
    assert.ok(report.maxError<.01,'длина провода сохраняется');
    assert.deepEqual(report.remain,{geometry:0,textures:0});
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
