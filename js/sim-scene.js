/* Помещение и камера в метрах. Локальные миллиметры деталей задаёт редактор. */
(function(){
  'use strict';
  const S=window.SHK,K=S.edCore,R=S.simRouting;
  S.simScene=async function(host,options){
    const T=await S.loadThree();
    if(!host.isConnected)return;
    const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.005,54),canvas=renderer.domElement;
    scene.background=new T.Color(0xb1ccdc);
    const room=S.simRoom(T),V=T.Vector3,wallY=1.52;
    scene.add(room.root);
    const rig=new T.Group();
    rig.position.set(0,wallY,.012);rig.scale.setScalar(.001);scene.add(rig);
    const marker=document.createElement('div');
    marker.className='sim-marks';
    host.replaceChildren(canvas,marker);
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label','Осмотр мастерской. Перетаскивай мышью или пальцем, нажимай на детали.');
    const sight=new T.Raycaster(),ndc=new T.Vector2(),axis=new T.Euler(0,0,0,'YXZ');
    let copy,result,pick='',energy='normal',show=true,details=true,model,pipe,removeBundle,proxy,detailQueued=false;
    let wallData,width=1,height=1,active='',frame=0,last=0,flight=null,disposed=false,saver=0;
    const down=new Map(),keys=new Set(),marks=[],aim=new V(),direction=new V(),motion=new V();
    const events=new AbortController(),bind=(target,name,handler,params={})=>target.addEventListener(name,handler,{...params,signal:events.signal});
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const position=()=>({eye:camera.position.toArray(),quaternion:camera.quaternion.toArray(),active});
    const save=()=>{clearTimeout(saver);saver=setTimeout(()=>options.save(position()),160);};
    const request=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(draw);};
    function disposeGroup(o){
      if(!o)return;
      o.removeFromParent();
      o.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
    }
    function clearPanel(){
      removeBundle?.();removeBundle=null;
      if(model){model.root.traverse(m=>{if(m.userData.own)m.material.dispose();});model.root.removeFromParent();model.dispose();model=null;}
      disposeGroup(proxy);proxy=null;
    }
    function simple(){
      const P=copy.P,w=K.W(P),h=K.H(P);
      proxy=new T.Group();rig.add(proxy);
      function box(x,y,z,a,b,c,color,id){
        const m=new T.Mesh(new T.BoxGeometry(a,b,c),new T.MeshStandardMaterial({color}));
        m.position.set(x,y,z);m.userData.simId=id;proxy.add(m);
      }
      box(0,0,11,w+14,h+14,38,0xe6e7e5,'panel');
      for(const d of P.devs.slice(0,4)){
        const g=K.devGeo(d),x=g.x+g.w/2-w/2;
        box(x,0,48,g.w-.6,81,46,0xf5f2e9,d.id);
        box(x,0,74,g.w-.6,14,9,0xc58214,d.id);
      }
    }
    function build(){
      if(disposed||model)return;
      const P=copy.P;
      K.sync(P);
      model=S.volumeModel(P,T,{controls:new Set(P.devs.map(d=>d.id)),blind:!!copy.blind});
      model.root.position.set(-model.W/2,model.H/2,0);
      rig.add(model.root);disposeGroup(proxy);proxy=null;
      for(const g of model.groups){
        const {id,kind}=g.userData;
        g.userData.simId=kind==='case'?'panel':kind==='feed'?(id==='input'?'QF1':'J'+id.slice(1)):id;
        if(kind==='wire'||kind==='device'||kind==='bus'||kind==='comb'){
          g.traverse(m=>{
            if(!m.material?.emissive||m.userData.own)return;
            m.material=m.material.clone();
            m.userData.own=true;
          });
        }
      }
      removeBundle=R.bundle(T,model,copy.routing,P);
      sync();request();
    }
    function routePreview(wall,rearChanged){
      wallData=wall;pipe?.update(wall);
      if(model&&rearChanged){
        removeBundle?.();removeBundle=R.bundle(T,model,copy.routing,copy.P);
      }
      request();
    }
    function sync(){
      const affected=result.affected[pick]||[];
      const selected=result.lights.filter(l=>l.id===pick||affected.includes(l.id)||l.path.includes(pick)||l.wireIds.includes(pick)||pick==='J'+l.id.slice(1));
      const ids=new Set(details&&pick?[pick,...selected.flatMap(l=>[...l.path,...l.wireIds,'J'+l.id.slice(1)])]:[]);
      pipe?.highlight?.(energy==='normal'?null:energy==='danger'&&result.lights.some(l=>!l.pe||(!l.neutral&&l.phase))?'#fa554b':energy==='flow'&&result.lights.some(l=>l.on)?'#52dfda':copy.on.QF1?'#ffad32':null);
      room.update({energy,feedAt:result.feedAt,lines:result.lights,controls:copy.on,links:result.links,lamps:result.lights.map(l=>l.on),switches:[1,2,3].map(i=>!!copy.on['S'+i]),highlight:[...ids]});
      if(model){
        for(const [id,{handle,flags}] of model.handles){
          handle.rotation.x=copy.on[id]?0:.78;
          flags.visible=!!copy.on[id];
        }
        for(const g of model.groups){
          const {id,kind}=g.userData;
          let glow=ids.has(id)?(kind==='device'?0x463009:0x995005):0;
          if(energy!=='normal'){
            const l=result.lights.filter(l=>l.path.includes(id)||l.wireIds.includes(id));
            const powered=id==='QF1'||(id.startsWith('QF')&&copy.on.QF1);
            const wire=copy.P.wires.find(w=>w.id===id);
            const hot=wire?.cond==='L'&&(wire.a.feed==='L'||(copy.on.QF1&&copy.on[wire.a.dev]));
            const fault=l.some(l=>!l.pe||(!l.neutral&&l.phase));
            glow=energy==='danger'?(fault||id==='PE'&&result.lights.some(l=>!l.pe)?0xbe1207:powered||hot?0x773300:0)
              :l.some(l=>l.on)?0x027573:powered||hot?0x9b4402:0;
          }
          g.traverse(m=>{if(m.userData.own)m.material.emissive.setHex(glow);});
        }
      }
    }
    function update(input,mode){
      ({copy,result,pick,show,details,energy}=input);
      if(copy.blind){show=false;details=false;}
      if(!pipe||mode==='model')wallData=R.wall(copy.routing);
      if(!pipe)pipe=R.pipe(T,scene,wallData);
      if(mode==='model'||!model&&!proxy){
        const eager=!!model;
        clearPanel();simple();
        if(eager)build();
      }else if(mode==='wire'&&model){
        removeBundle?.();
        for(const g of model.groups)if(g.userData.kind==='wire'||g.userData.kind==='comb')g.traverse(m=>{if(m.userData.own)m.material.dispose();});
        model.relocate();
        for(const g of model.groups)if(['wire','comb'].includes(g.userData.kind)){
          g.userData.simId=g.userData.id;
          g.traverse(m=>{if(m.material?.emissive){m.material=m.material.clone();m.userData.own=true;}});
        }
        removeBundle=R.bundle(T,model,copy.routing,copy.P);
      }
      if(mode==='model')pipe.update(wallData);
      sync();request();
    }
    function panelView(id){
      const P=copy.P;K.sync(P);
      let w=K.W(P)+26,h=K.H(P)+30,x=0,y=wallY,z=.092;
      const d=P.devs.find(d=>d.id===id),bus=P.buses.find(b=>b.id===id);
      if(d){
        const g=K.devGeo(d);x=(g.x+g.w/2-K.W(P)/2)*.001;
        y+=(K.H(P)/2-g.y-g.h/2)*.001;w=62;h=132;
      }else if(bus){
        const g=K.busGeo(P,bus);
        x=(g.x+(g.vertical?0:g.w/2)-K.W(P)/2)*.001;
        y+=(K.H(P)/2-g.y-(g.vertical?g.w/2:0))*.001;z=.045;
        w=g.vertical?72:g.w+34;h=g.vertical?g.w+26:76;
      }
      const dist=Math.max(h*(width<600&&height>400?1.44:1.25),w*1.16/camera.aspect)*.001/(2*Math.tan(camera.fov*Math.PI/360));
      return {eye:[x,y,z+dist],target:[x,y,z]};
    }
    function resolveView(name){
      if(name==='home'&&camera.aspect<1.53)return room.views.homeMobile;
      if(name==='pipe'){
        const x=R.wall(copy.routing),ps=x.points;
        // Крупный план реального изгиба, в том числе после переноса точек.
        const m=ps[Math.floor(ps.length*.25)];
        const dist=Math.max(.148,.13/camera.aspect);
        return {eye:[m[0]-.028,m[1]+.018,m[2]+dist],target:m};
      }
      if(name==='wall')return {eye:[-.25,1.96,.14+Math.max(1.38,.9/camera.aspect)],target:[-.25,1.96,.03]};
      return room.views[name]&&name!=='panel'?room.views[name]:panelView(name);
    }
    function focus(name,instant=false){
      const {eye,target}=resolveView(name);
      const q=camera.clone();q.position.fromArray(eye);q.lookAt(...target);
      active=name;
      if(instant||reduced){flight=null;camera.position.copy(q.position);camera.quaternion.copy(q.quaternion);}
      else flight={from:camera.position.clone(),to:q.position,qa:camera.quaternion.clone(),qb:q.quaternion,t:performance.now()};
      request();save();
    }
    function resize(){
      width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6,Math.sqrt(2350000/(height*width))));
      renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();
      if(active&&(!room.views[active]||active==="home"))focus(active,true);
      request();
    }
    function move(fwd,side,up){
      active='';flight=null;
      camera.getWorldDirection(direction);
      motion.set(1,0,0).applyQuaternion(camera.quaternion).multiplyScalar(side).addScaledVector(direction,fwd);
      motion.y+=up;
      const p=camera.position.add(motion);
      p.x=T.MathUtils.clamp(p.x,-3.8,7.5);p.z=T.MathUtils.clamp(p.z,Math.abs(p.x)<.32?.106:.06,4.35);p.y=T.MathUtils.clamp(p.y,.16,2.88);
      request();save();
    }
    function draw(now){
      frame=0;if(disposed)return;
      const p=camera.position,dt=Math.min(.05,(now-last)/1000);last=now;
      if(keys.size){
        const k=code=>keys.has(code)?1:0,s=dt*Math.min(keys.has('ShiftLeft')?4:1.75,Math.max(.115,p.distanceTo(rig.position)*1.12));
        move((k('KeyW')-k('KeyS'))*s,(k('KeyD')-k('KeyA'))*s,(k('KeyE')-k('KeyQ'))*s);
      }
      if(flight){
        const f=flight,t=Math.min(1,Math.max(0,(now-f.t)/450)),a=t*t*(3-2*t);
        p.lerpVectors(f.from,f.to,a);camera.quaternion.slerpQuaternions(f.qa,f.qb,a);
        if(t===1){flight=null;save();}else request();
      }
      const near=p.distanceTo(rig.position)<(copy.P.rows>1?1.69:.92);
      if(!detailQueued&&!model&&near&&active!=='pipe'&&!flight&&!/^[SHJ]\d/.test(active)){
        detailQueued=true;requestAnimationFrame(()=>{detailQueued=false;build();});
      }
      camera.updateMatrixWorld();
      renderer.render(scene,camera);
      const occupied=[];
      for(const {node,point,id} of marks){
        if(id==='wall'){
          const tube=wallData,m=tube.points[Math.floor(tube.points.length/2)];
          const text=!tube.sleeve?'Кабель':tube.metal?'Металлорукав':'Гофра';if(text!==node.textContent)node.textContent=text;
          for(let j=0;j<3;j++)point[j]=m[j];
        }
        const v=aim.fromArray(point).project(camera);
        const x=width*(v.x+1)*.5,y=height*(1-v.y)*.5;
        const hide=!show||near||host.closest('.has-sheet')||!room.visible(id,camera)||v.z<=-1||v.z>=1||x<(id==='panel'?26:58)||x>width-(id==='panel'?26:58)||y<(width<600?146:103)||y>height-36||
          occupied.some(([a,b])=>Math.abs(a-x)<(id==='panel'?82:109)&&Math.abs(b-y)<52);
        node.hidden=hide;
        if(hide)continue;
        occupied.push([x,y]);node.style.left=x+'px';node.style.top=y+'px';
        if(id[0]==='H')node.classList.toggle('is-lit',result.lights[+id[1]-1].on);
      }
    }
    function hit(e){
      const b=canvas.getBoundingClientRect();
      ndc.set((e.clientX-b.left)/width*2-1,1-(e.clientY-b.top)/height*2);
      sight.setFromCamera(ndc,camera);
      for(const h of sight.intersectObjects(scene.children,true)){
        let id='',hidden=false;
        for(let g=h.object;g;g=g.parent){
          if(!g.visible)hidden=true;
          if(!id)id=g.userData.simId||(g.userData.kind==='route'?'wall':g.userData.kind==='wire'?g.userData.id:'');
        }
        if(hidden)continue;
        if(id&&!room.visible(id,camera))continue;
        if(id){options.pick(id,h.point.z>.084&&!!model?.handles?.has(id));return;}
        if(h.object.isMesh&&!h.object.material.transparent)break;
      }
      options.pick('');
    }
    const distance=()=>Math.min(1.15,Math.max(.08,camera.position.distanceTo(rig.position)-.08));
    const spread=()=>{const [a,b]=down.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
    bind(canvas,'pointerdown',e=>{
      if(e.button!==0&&e.button!==2)return;
      canvas.setPointerCapture(e.pointerId);
      down.set(e.pointerId,{x:e.clientX,y:e.clientY,length:0});
      if(down.size>1)for(const d of down.values())d.length=20;
    });
    bind(canvas,'pointermove',e=>{
      const d=down.get(e.pointerId);if(!d)return;
      const dx=e.clientX-d.x,dy=e.clientY-d.y,s=spread();
      d.length+=Math.hypot(dx,dy);d.x=e.clientX;d.y=e.clientY;
      if(d.length<4)return;
      if(down.size>1||e.buttons===2){
        move((spread()-s)*.002*distance(),-dx/height*distance(),dy/height*distance());return;
      }
      flight=null;active='';axis.setFromQuaternion(camera.quaternion,'YXZ');
      axis.y+=dx*.0035;axis.x=T.MathUtils.clamp(axis.x+dy*.0035,-1.55,1.55);axis.z=0;
      camera.quaternion.setFromEuler(axis);request();save();
    });
    bind(canvas,'pointerup',e=>{const d=down.get(e.pointerId);down.delete(e.pointerId);if(d&&d.length<5&&e.button===0)hit(e);});
    bind(canvas,'lostpointercapture',e=>down.delete(e.pointerId));
    bind(canvas,'contextmenu',e=>e.preventDefault());
    bind(canvas,'wheel',e=>{e.preventDefault();move(-Math.sign(e.deltaY)*distance()*.14,0,0);},{passive:false});
    const key=(code,held)=>{if(held){keys.add(code);request();}else keys.delete(code);};
    bind(window,'keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]')||!['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ShiftLeft'].includes(e.code))return;
      if(e.code==='ShiftLeft'&&!keys.size)return;
      e.preventDefault();key(e.code,true);
    });
    bind(window,'keyup',e=>key(e.code,false));bind(window,'blur',()=>keys.clear());
    for(const id of ['panel','wall','S1','S2','S3','J1']){
      const point=id==='wall'?[-.164,1.98,.032]:room.points[id];if(!point)continue;
      const node=document.createElement('button');node.type='button';node.hidden=true;
      node.textContent=id==='wall'?'Гофра':id==='panel'?'Щит':id==='J1'?'Коробка':id[0]==='H'?S.simCircuit.rooms[+id[1]-1]:'Выключатель '+id[1];
      node.onclick=()=>options.pick(id);
      marker.append(node);marks.push({node,point,id});
    }
    update(options.initial,'model');resize();
    if(options.view){
      camera.position.fromArray(options.view.eye);camera.quaternion.fromArray(options.view.quaternion).normalize();
      active=options.view.active;
    }else focus('home',true);
    const observer=new ResizeObserver(resize);observer.observe(host);
    bind(canvas,'webglcontextlost',e=>{e.preventDefault();options.lost();});
    return {focus,update,key,position,routePreview,dispose(){
      disposed=true;events.abort();observer.disconnect();cancelAnimationFrame(frame);clearTimeout(saver);
      clearPanel();pipe?.dispose();room.dispose?.();renderer.dispose();host.replaceChildren();
    }};
  };
})();
