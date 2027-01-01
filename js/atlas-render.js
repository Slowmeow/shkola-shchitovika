/* Только локальные учебные модели. Никаких внешних скриптов, текстур и пользовательских файлов. */
(function(){
  'use strict';
  const S=window.SHK;
  function expect(x){if(!x)throw new Error('Геометрия не совпадает с описанием.');}
  async function bytes(chapter,signal){
    expect(/^[-a-z0-9]+$/i.test(chapter.id)&&chapter.raw>0&&chapter.raw<=16777216&&chapter.bytes<=3145728);
    const r=await fetch('atlas/'+chapter.id+'.bin',{signal,redirect:'error',credentials:'omit'});
    expect(r.ok);
    const packed=await exact(r.body,chapter.bytes);
    const sha=await crypto.subtle.digest('SHA-256',packed);
    expect([...new Uint8Array(sha)].map(v=>v.toString(16).padStart(2,'0')).join('')===chapter.sha);
    return exact(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')),chapter.raw);
  }
  async function exact(stream,size){
    const reader=stream.getReader(),out=new Uint8Array(size);
    let at=0;
    try{
      for(;;){
        const {value,done}=await reader.read();
        if(done)break;
        if(size-at<value.length){await reader.cancel();expect(false);}
        out.set(value,at);at+=value.length;
      }
    }finally{reader.releaseLock();}
    expect(at===size);return out.buffer;
  }
  function unpack(T,raw,items,append){
    const d=new DataView(raw),rgb=new T.Color();
    let at=0;
    for(const node of items){
      const size=d.getUint32(at,true),count=d.getUint32(at+4,true),step=size>65535?4:2;
      at+=8;
      expect(size>=3&&size<600000&&count>=3&&count%3===0&&size*12+count*step<=raw.byteLength-at);
      const positions=new Float32Array(size*3),normals=new Float32Array(size*3),colors=new Float32Array(size*3);
      for(let j=0;j<size*3;j+=3,at+=12){
        for(let k=0;k<3;k++){
          positions[j+k]=d.getInt16(at+2*k,true)/26000;
          normals[j+k]=d.getInt8(at+6+k)/127;
        }
        rgb.setRGB(d.getUint8(at+9)/255,d.getUint8(at+10)/255,d.getUint8(at+11)/255,T.SRGBColorSpace);
        rgb.toArray(colors,j);
      }
      const indices=step===4?new Uint32Array(count):new Uint16Array(count);
      for(let j=0;j<count;j++,at+=step){
        indices[j]=step===4?d.getUint32(at,true):d.getUint16(at,true);
        expect(indices[j]<size);
      }
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.BufferAttribute(positions,3));
      geom.setAttribute('normal',new T.BufferAttribute(normals,3));
      geom.setAttribute('color',new T.BufferAttribute(colors,3));
      geom.setIndex(new T.BufferAttribute(indices,1));geom.computeBoundingSphere();
      append(node,geom);
    }
    expect(d.getUint32(at,true)===0x344D5453&&d.getUint32(at+4,true)===items.length);
    const cases=d.getUint32(at+8,true),length=d.getUint32(at+12,true);
    at+=16;
    expect(cases>0&&cases<=20&&length===61&&at+items.length*(12+cases*length*15)===raw.byteLength);
    const pivots=items.map(()=>{
      const p=new T.Vector3(d.getFloat32(at,true),d.getFloat32(at+4,true),d.getFloat32(at+8,true));
      at+=12;expect(Number.isFinite(p.lengthSq()));return p;
    });
    const target=new T.Quaternion(),offset=new T.Vector3(),v=new T.Vector3();
    return function sample(mesh,index,trial,t){
      const f=clamp(t,0,1)*(length-1),k=Math.floor(f),frac=f-k;
      const a=at+((trial*length+k)*items.length+index)*15;
      const b=k===length-1?a:a+items.length*15;
      mesh.visible=!!d.getUint8(frac<.5?a:b);
      const x=r=>d.getInt16(a+r,true)*(1-frac)+d.getInt16(b+r,true)*frac;
      offset.set(x(1)/8192,x(3)/8192,x(5)/8192);
      const q=mesh.quaternion;
      q.set(d.getInt16(a+7,true),d.getInt16(a+9,true),d.getInt16(a+11,true),d.getInt16(a+13,true)).normalize();
      target.set(d.getInt16(b+7,true),d.getInt16(b+9,true),d.getInt16(b+11,true),d.getInt16(b+13,true)).normalize();
      q.slerp(target,frac);
      // All rest vertices are in model space. Rotate each component around its
      // physical joint, not the geometric centre of the entire assembly.
      const pivot=pivots[index];
      mesh.position.copy(pivot).add(offset).sub(v.copy(pivot).applyQuaternion(q));
    };
  }
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  S.createAtlasView=async function(host,chapter,events,signal){
    const [T,raw]=await Promise.all([S.loadThree(),bytes(chapter,signal)]);
    if(signal.aborted||!host.isConnected)return null;
    const scene=new T.Scene(),group=new T.Group(),camera=new T.OrthographicCamera(-.635,.635,.635,-.635,.01,18);
    camera.position.set(0,0,3.8);camera.lookAt(0,0,0);camera.updateMatrixWorld();
    scene.add(group);
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.setClearColor(0x000000,0);
    const canvas=renderer.domElement,models=new Map(),hit=new T.Raycaster(),ndc=new T.Vector2();
    canvas.setAttribute('aria-hidden','true');
    const on=(obj,name,f,opts={})=>obj.addEventListener(name,f,{...opts,signal});
    let closed=false,frame=0,last=null,sample=null;
    function dispose(){
      if(closed)return;
      closed=true;cancelAnimationFrame(frame);watcher?.disconnect();
      for(const m of models.values()){m.geometry.dispose();m.material.dispose();}
      renderer.dispose();renderer.forceContextLoss();canvas.remove();
    }
    const watcher=new ResizeObserver(resize);
    try{
      const signals=chapter.signals.map(key=>({key,signal:true}));
      sample=unpack(T,raw,chapter.items.concat(signals),(item,geo)=>{
        const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.6,side:T.DoubleSide});
        const mesh=new T.Mesh(geo,mat);
        mesh.userData.descriptor=item;mesh.visible=!item.signal;
        group.add(mesh);models.set(item.key,mesh);
      });
      scene.add(new T.HemisphereLight(0xfffaf3,0xaab5c7,1.67));
      for(const [color,power,x,y,z] of [[0xfff0cc,1.94,-4,6,5],[0xd8eaff,.88,4,0,3],[0xffffff,1.7,-2,2,-3]]){
        const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);
      }
    }catch(error){dispose();throw error;}
    let pitch=8,yaw=15,zoom=1,drag=null,mode=1,selected='',removed=new Set(),enabled=true;
    const v=new T.Vector3();
    function draw(){
      if(closed)return;
      group.rotation.set(pitch*Math.PI/180,yaw*Math.PI/180,0,'YXZ');
      group.scale.setScalar(zoom*(mode===2?.81:1));
      renderer.render(scene,camera);
      for(const m of models.values()){
        const item=m.userData.descriptor;
        if(item.signal)continue;
        v.fromArray(item.focus).applyMatrix4(m.matrixWorld).project(camera);
        events.place(item.key,(1+v.x)*50,(1-v.y)*50,m.visible&&!m.userData.outgoing&&v.x>=-1&&v.x<=1&&v.y>=-1&&v.y<=1);
      }
    }
    function resize(){
      if(closed||!host.isConnected)return;
      const edge=clamp(Math.round(host.getBoundingClientRect().width),1,821);
      renderer.setSize(edge,edge,false);draw();
    }
    function set(view,part,hidden=new Set(),ghost=''){
      // Ручное движение в учебной последовательности. При смене режима отменяем незавершённый кадр.
      cancelAnimationFrame(frame);frame=0;
      const before=mode,motion=last!=null&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      const moving=[];
      for(const [id,m] of models){
        const p=m.userData.descriptor,g=id===ghost;
        if(p.signal){m.visible=false;continue;}
        m.quaternion.identity();
        const old=removed.has(id),off=hidden.has(id);
        const leave=motion&&off&&!old&&m.visible;
        const enter=motion&&old&&!off&&!g;
        m.userData.outgoing=leave;
        m.visible=leave||(!off||g)&&(id!=='cover'||view===0||g);
        const dest=new T.Vector3().fromArray(view===2?p.spread:[0,0,0]);
        const was=m.position.clone();
        const lift=new T.Vector3().fromArray(p.spread).multiplyScalar(.65);lift.z+=.28;
        if(enter)was.copy(dest).add(lift);
        const shift=motion&&before!==view&&m.visible&&before!==0&&view!==0;
        if(leave||enter||shift)moving.push({mesh:m,was,dest:leave?dest.clone().add(lift):dest,leave,enter,g});
        m.position.copy(dest);
        m.material.emissive.setHex(id===part?0x694100:0);
        const trans=leave||enter||g;
        m.material.transparent=trans;m.material.depthWrite=!trans;
        m.material.opacity=g?.39:1;
      }
      mode=view;selected=part;removed=hidden;last=view;
      if(!moving.length){draw();return;}
      const t=performance.now();
      function tick(now){
        if(closed)return;
        const u=clamp((now-t)/275,0,1),k=1-Math.pow(1-u,3);
        for(const {mesh,was,dest,leave,enter,g} of moving){
          mesh.position.lerpVectors(was,dest,k);
          if(leave||enter)mesh.material.opacity=leave?1-u:u;
          if(u===1){
            if(leave)mesh.visible=false;
            mesh.userData.outgoing=false;
            mesh.material.transparent=g;mesh.material.depthWrite=!g;
            mesh.material.opacity=g?.39:1;
          }
        }
        draw();
        if(u<1)frame=requestAnimationFrame(tick);
      }
      tick(t);
    }
    function seek(trial,t,finished=false){
      if(closed||!Number.isInteger(trial)||!chapter.quizzes[trial])return;
      cancelAnimationFrame(frame);frame=0;last=mode=1;
      const {path,answer}=chapter.quizzes[trial];
      const focus=t>0&&t<1?path[Math.floor(t*path.length)]:finished?answer:'';
      let i=0;
      for(const [id,m]of models){
        sample(m,i++,trial,t);
        m.material.transparent=false;m.material.depthWrite=true;m.material.opacity=1;
        m.userData.outgoing=false;
        m.material.emissive.setHex(id===focus?0x694100:0);
      }
      draw();
    }
    function reset(){zoom=1;pitch=8;yaw=15;draw();}
    function capture(e){
      if(!enabled||e.button!==0||drag||!e.isPrimary||e.target.closest('button,input,select'))return;
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,pitch,moved:false};
      if(e.pointerType==='mouse')host.focus({preventScroll:true});
      host.setPointerCapture(e.pointerId);host.classList.add('atlas-dragging');
    }
    function move(e){
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved&&dx*dx+dy*dy<16)return;
      drag.moved=true;
      yaw=drag.yaw+dx*.53;pitch=clamp(drag.pitch+dy*.48,-88,88);draw();
    }
    function release(e){
      if(!drag||drag.id!==e.pointerId)return;
      const click=!drag.moved&&e.type==='pointerup';
      drag=null;host.classList.remove('atlas-dragging');
      if(!click)return;
      const r=canvas.getBoundingClientRect();
      ndc.set((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);hit.setFromCamera(ndc,camera);
      const picks=hit.intersectObjects(group.children.filter(m=>m.visible&&!m.userData.outgoing&&!m.userData.descriptor.signal),false);
      const touch=events.train?.()?picks.find(x=>x.object.userData.descriptor.key===selected)||picks[0]:picks[0];
      if(touch)events.select(touch.object.userData.descriptor.key);
    }
    on(canvas,'webglcontextlost',()=>{if(!closed)events.fallback();});
    on(host,'pointerdown',capture);on(host,'pointermove',move);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(host,type,release);
    on(host,'wheel',e=>{
      if(!enabled||e.ctrlKey||e.metaKey||!host.matches(':focus-within'))return;
      e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.72,2.25);draw();
    },{passive:false});
    on(host,'keydown',e=>{
      if(!enabled||e.target!==host)return;
      if(e.key==='ArrowRight')yaw+=12;else if(e.key==='ArrowLeft')yaw-=12;
      else if(e.key==='ArrowUp')pitch=clamp(pitch-10,-88,88);else if(e.key==='ArrowDown')pitch=clamp(pitch+10,-88,88);
      else if(e.key==='Home')reset();else return;
      e.preventDefault();e.stopPropagation();draw();
    });
    try{host.prepend(canvas);watcher.observe(host);resize();set(1,'');}
    catch(error){dispose();throw error;}
    return {set,seek,reset,dispose,zoomBy(k){zoom=clamp(zoom*k,.72,2.25);draw();}};
  };
})();
