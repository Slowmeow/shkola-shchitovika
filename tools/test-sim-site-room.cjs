// node tools/test-sim-site-room.cjs [каталог снимков]
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const out=process.argv[2];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:840}}),errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.setContent('<style>body{margin:0}canvas{display:block}</style><script>window.SHK={}</script>');
    for(const f of ['vendor/three-r160.min','js/sim-site-cases','js/sim-site-room'])
      await page.addScriptTag({path:path.resolve(__dirname,'..',f+'.js')});
    const result=await page.evaluate(()=>{
      const T=THREE;
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.03,32);
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      document.body.appendChild(renderer.domElement);
      const sun=new T.DirectionalLight(0xfff6e5,2);sun.position.set(-5,5,8);
      scene.add(sun,new T.HemisphereLight(0xe4f4ff,0xd3c5b1,1.85));
      let room;
      const load=id=>{room=SHK.simSiteRoom(T,scene,id,SHK.simSiteCases[id]);};
      const draw=(angle,on,fault)=>{
        renderer.setSize(innerWidth,innerHeight);
        camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
        camera.position.set(0,1.6,angle?0:2.1);
        camera.lookAt(Math.sin(angle)*3,1.386,-Math.cos(angle)*3);
        room.update(on,fault);renderer.render(scene,camera);
        return renderer.info.render.calls;
      };
      const cases=SHK.simSiteCases,shots={},bounds=new Set();
      let calls=0,maxMs=0;
      renderer.setSize(300,180);
      for(const [id,m] of Object.entries(cases)){
        const before=JSON.stringify(m),start=performance.now();load(id);
        maxMs=Math.max(maxMs,performance.now()-start);
        for(let i=-12;i<=12;i++)for(let j=-16;j<=21;j++)
          if(room.block(1.15*i/12,j/10))throw Error('Закрыт проход '+id);
        if(!room.block(0,-2.14)||!room.block(0,10))throw Error('Пропущена коллизия '+id);
        room.update(false,true);room.update(true,false);room.update(false,false);
        bounds.add(JSON.stringify(room.bounds));shots[m.place]??=id;
        renderer.render(scene,camera);
        calls=Math.max(calls,renderer.info.render.calls);
        if(JSON.stringify(m)!==before)throw Error('Изменение данных '+id);
        room.dispose();
        if(scene.children.length!==2||renderer.info.memory.geometries||renderer.info.memory.textures)
          throw Error('Утечка '+id+' '+JSON.stringify(renderer.info.memory));
      }
      window.snap=(id,angle,lit)=>{room?.dispose();load(id);return draw(angle,lit,false);};
      return {shots,calls,maxMs,n:bounds.size};
    });
    console.log(result);
    if(out)for(const [width,height] of [[1440,840],[390,844]]){
      await page.setViewportSize({width,height});
      for(const [key,id] of Object.entries(result.shots)){
        if(width===390&&!['garage','flat','factory'].includes(key))continue;
        const calls=await page.evaluate(id=>window.snap(id,0,true),id);
        assert.ok(calls<300);await page.screenshot({path:path.join(out,width+'-'+key+'.png')});
      }
    }
    assert.ok(result.calls<300);assert.equal(result.n,127);
    assert.equal(Object.keys(result.shots).length,16);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
