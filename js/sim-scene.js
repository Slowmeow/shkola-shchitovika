/* Помещение и камера в метрах. Локальные миллиметры деталей задаёт редактор. */
(function(){
  'use strict';
  const S=window.SHK,K=S.edCore,R=S.simRouting;
  // В плане человек занимает диск. В проёмах остаётся проход, а у стены
  // сохраняется составляющая движения вдоль неё. Шаг не длиннее радиуса.
  const barriers=[
    [-3.1,0,-.725,.85],[-1.11,.8,-.86,1.04],[-3.81,4.11,-.39,4.6],
    [1.435,0,2.75,.51],[1.3,4.39,2.63,4.6],
    [4.69,.235,6.73,.74],[4.69,4.19,6.73,4.72],[7.38,4.17,7.66,4.39]
  ];
  for(const x of [.83,3.13])barriers.push([x-.087,0,x+.087,.305],[x-.087,4.235,x+.087,4.6]);
  const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  S.simWalk=function(p,dx,dz,extra=[]){
    const r=.2,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.105));
    function collide([x0,z0,x1,z1]){
      const x=p.x-clamp(p.x,x0,x1),z=p.z-clamp(p.z,z0,z1),d=x*x+z*z;
      if(d>=r*r)return;
      if(d>0){
        const push=r/Math.sqrt(d)-1;
        p.x+=x*push;p.z+=z*push;
      }else{
        // Начало ходьбы после подлёта к детали внутри габарита мебели.
        const edges=[p.x-x0,x1-p.x,p.z-z0,z1-p.z];
        if(x0< -3.58)edges[0]=Infinity;
        if(z0<.41)edges[2]=Infinity;
        if(z1>4.18)edges[3]=Infinity;
        const i=edges.indexOf(Math.min(...edges));
        if(i<2)p.x=i?x1+r:x0-r;else p.z=i===3?z1+r:z0-r;
      }
    }
    for(let i=0;i<n;i++){
      p.x+=dx/n;p.z+=dz/n;
      for(let j=0;j<3;j++){
        p.x=clamp(p.x,-3.78,7.95);p.z=clamp(p.z,.24,4.34);
        barriers.forEach(collide);extra.forEach(collide);
      }
    }
    p.y=1.62-.12*clamp((p.x-4.99)/.26,0,1);
    return p;
  };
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
    const hands=S.simHands?.(T,reduced);
    let person,appliances,walking=false,stride=0,speed=0,strafe=0,cutting=null;
    function stand(){S.simWalk(camera.position,0,0,room.obstacles);}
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
      room.update({energy,appliances:cutting?.from||appliances,feedAt:result.feedAt,lines:result.lights,controls:copy.on,links:result.links,lamps:result.lights.map(l=>l.on),switches:[1,2,3].map(i=>!!copy.on['S'+i]),highlight:[...ids]});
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
      const changed=person&&person.pulse!==input.person?.pulse;
      const previous=appliances;
      person=input.person&&{...input.person};appliances=input.appliances;
      if(mode==='model'||changed||previous?.room!==appliances?.room)cutting=null;
      // Заготовка меняет длину в момент, когда сходятся губки, в том числе
      // при запуске действия из боковой панели. Данные опыта уже сохранены.
      if(changed&&appliances&&room.points.sample&&['use','cut'].includes(person?.pose)&&
        (active==='sample'||person.pose==='cut')){
        const v=aim.fromArray(room.points.sample);
        v.x+=.5-appliances.cut;v.y+=.016;v.z+=.014;v.project(camera);
        if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1)hands?.aim(v.x,v.y,false);
        if(!reduced&&person.pose==='cut'&&previous?.cut>appliances.cut)
          cutting={from:previous,until:performance.now()+305};
      }
      hands?.update(person);
      if(walking!==!!person?.walk){
        walking=!!person?.walk;speed=strafe=0;keys.clear();
        if(walking&&width>1){
          flight=null;active='';stand();save();
        }
      }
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
      if(name==='bench'&&camera.aspect<1.53&&room.views.benchMobile)return room.views.benchMobile;
      if(name==='sample'&&room.points.sample&&camera.aspect<1.53){
        const y=Math.min(1.82,.97/camera.aspect);
        return {eye:[-1.65,.88+y,3.226-y*.59],target:room.points.sample};
      }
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
    function lens(value){
      if(camera.fov===value)return;
      camera.fov=value;camera.updateProjectionMatrix();
    }
    function focus(name,instant=false){
      const fov=name==='bench'?clamp(360/Math.PI*Math.atan(.62/camera.aspect),54,92):54;
      const {eye,target}=resolveView(name);
      speed=strafe=0;
      const q=camera.clone();q.position.fromArray(eye);q.lookAt(...target);
      if(walking&&['home','wide','yard'].includes(name)){
        S.simWalk(q.position,0,0,room.obstacles);q.lookAt(...target);
      }
      active=name;
      if(instant||reduced){flight=null;lens(fov);camera.position.copy(q.position);camera.quaternion.copy(q.quaternion);}
      else flight={from:camera.position.clone(),to:q.position,qa:camera.quaternion.clone(),qb:q.quaternion,zoom:camera.fov,fov,t:performance.now()};
      request();save();
    }
    function resize(){
      width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6,Math.sqrt(2350000/(height*width))));
      renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();
      if(active&&(!room.views[active]||active==='home'||active==='bench'||active==='sample'))focus(active,true);
      request();
    }
    function move(fwd,side,up){
      active='';flight=null;
      camera.getWorldDirection(direction);
      motion.set(1,0,0).applyQuaternion(camera.quaternion);
      if(walking){
        const p=camera.position,x=p.x,z=p.z;
        direction.y=motion.y=0;
        motion.normalize().multiplyScalar(side).addScaledVector(direction.normalize(),fwd);
        S.simWalk(p,motion.x,motion.z,room.obstacles);
        stride+=Math.hypot(p.x-x,p.z-z)*4.65;
      }else{
        motion.multiplyScalar(side).addScaledVector(direction,fwd);motion.y+=up;
        const p=camera.position.add(motion);
        p.x=clamp(p.x,-3.8,7.5);p.z=clamp(p.z,Math.abs(p.x)<.32?.106:.06,4.35);p.y=clamp(p.y,.16,2.88);
      }
      request();save();
    }
    function draw(now){
      frame=0;if(disposed)return;
      const p=camera.position,dt=Math.min(.05,(now-last)/1000);last=now;
      const k=code=>keys.has(code)?1:0,run=k('ShiftLeft')||k('ShiftRight');
      const f=k('KeyW')-k('KeyS'),s=k('KeyD')-k('KeyA');
      if(walking){
        const pace=(run?2.54:1.45)/Math.max(1,Math.hypot(f,s)),a=reduced?1:1-Math.exp(-dt*17);
        speed+=(f*pace-speed)*a;strafe+=(s*pace-strafe)*a;
        if(f||s||Math.abs(speed)+Math.abs(strafe)>.01)move(speed*dt,strafe*dt,0);
        else speed=strafe=0;
      }else if(f||s||k('KeyE')||k('KeyQ')){
        const v=dt*Math.min(run?4:1.75,Math.max(.115,p.distanceTo(rig.position)*1.12));
        move(f*v,s*v,(k('KeyE')-k('KeyQ'))*v);
      }
      if(flight){
        const f=flight,t=Math.min(1,Math.max(0,(now-f.t)/450)),a=t*t*(3-2*t);
        lens(f.zoom+(f.fov-f.zoom)*a);
        p.lerpVectors(f.from,f.to,a);camera.quaternion.slerpQuaternions(f.qa,f.qb,a);
        if(t===1){flight=null;save();}else request();
      }
      if(!flight&&active!=='bench'&&camera.fov!==54){
        const diff=54-camera.fov;lens(reduced||Math.abs(diff)<.2?54:camera.fov+diff*Math.min(1,dt*11));request();
      }
      const near=p.distanceTo(rig.position)<(copy.P.rows>1?1.69:.92);
      if(!detailQueued&&!model&&near&&active!=='pipe'&&!flight&&!/^[SHJ]\d/.test(active)){
        detailQueued=true;requestAnimationFrame(()=>{detailQueued=false;build();});
      }
      if(cutting&&now>=cutting.until){cutting=null;room.move?.(appliances);}
      if(room.step?.(now)||cutting)request();
      camera.updateMatrixWorld();
      renderer.render(scene,camera);
      if(hands?.draw(renderer,now,width,height,near||active==='pipe',stride,Math.hypot(speed,strafe)))request();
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
    function ray(e){
      const b=canvas.getBoundingClientRect();
      ndc.set((e.clientX-b.left)/width*2-1,1-(e.clientY-b.top)/height*2);
      sight.setFromCamera(ndc,camera);
      return sight.ray;
    }
    function hit(e,probe=false){
      ray(e);
      for(const h of sight.intersectObjects(scene.children,true)){
        let id='',hidden=false;
        for(let g=h.object;g;g=g.parent){
          if(!g.visible)hidden=true;
          if(!id)id=g.userData.simId||(g.userData.kind==='route'?'wall':g.userData.kind==='wire'?g.userData.id:'');
        }
        if(hidden)continue;
        if(id&&!room.visible(id,camera))continue;
        if(id){
          if(probe)return id;
          const lever=h.point.z>.084&&!!model?.handles?.has(id);
          hands?.aim(ndc.x,ndc.y,lever||/^S\d+$/.test(id));request();
          options.pick(id,lever,{x:h.point.x,y:h.point.y,z:h.point.z});return;
        }
        if(h.object.isMesh&&!h.object.material.transparent)break;
      }
      if(!probe)options.pick('');
    }
    const tabletop=new T.Plane(new V(0,1,0),-.86),point=new V();
    let drag;
    function cancelDrag(){
      if((drag?.dest||drag?.plug)&&appliances)room.move?.(appliances);
      drag=null;canvas.style.cursor='';request();
    }
    // Захват и притяжение к розетке считаем в экранных пикселях. На телефоне
    // площадь касания больше самой вилки, видимые размеры модели не меняются.
    const sockets=['X1','X2','X3'],carryPlane=new T.Plane(new V(0,0,1),-3.5);
    function nearest(ids,radius){
      let best='';
      for(const id of ids){
        const p=room.points[id];if(!p||!room.visible(id,camera))continue;
        const v=aim.fromArray(p).project(camera);
        if(Math.abs(v.z)>1)continue;
        const d=Math.hypot((v.x-ndc.x)*width,(v.y-ndc.y)*height)*.5;
        if(d<=radius){best=id;radius=d;}
      }
      return best;
    }
    function pickup(e){
      if(!appliances||!S.simAppliances||e.button!==0)return;
      const id=hit(e,true);
      if(options.dropPlug){
        const base=S.simAppliances.defaults(appliances.room);
        const plug=base[id]?null:nearest(Object.keys(base).map(k=>'plug-'+k),e.pointerType==='touch'?16:10);
        const item=plug?plug.slice(5):id?.startsWith('plug-')?id.slice(5):
          sockets.includes(id)?appliances.plugs?.[id]:null;
        if(item&&base[item]){
          const from=sockets.find(k=>appliances.plugs?.[k]===item)||'';
          drag={id:item,pointer:e.pointerId,plug:true,from};return;
        }
      }
      if(!options.place||!id||Object.values(appliances.plugs||{}).includes(id))return;
      const base=appliances.positions?.[id]||S.simAppliances.defaults(appliances.room)[id];
      if(!base||!sight.ray.intersectPlane(tabletop,point))return;
      drag={id,pointer:e.pointerId,x:base[0]-point.x,z:base[1]-point.z};
    }
    function carryPlug(e){
      ray(e);
      const slot=nearest(sockets,e.pointerType==='touch'?29:23);
      // Переносим вилку перед приборами. При наведении на розетку
      // разворачиваем штыри к ней, оставляя видимым выбранное гнездо.
      carryPlane.constant=-clamp(camera.position.z+.23,3.15,3.81);
      if(!sight.ray.intersectPlane(carryPlane,point)){
        point.fromArray(room.points['plug-'+drag.id]);
      }
      point.x=clamp(point.x,-3.35,.04);point.y=clamp(point.y,.902,1.58);
      point.z=clamp(point.z,3.11,3.84);
      drag.dest={id:drag.id,slot,point};
      room.move?.({...appliances,plugDrag:drag.dest});
      canvas.style.cursor=slot&&appliances.plugs?.[slot]&&slot!==drag.from?'not-allowed':'grabbing';
      request();
    }
    function carry(e){
      const {id,x,z}=drag;
      canvas.style.cursor='grabbing';
      if(!ray(e).intersectPlane(tabletop,point)||!appliances)return;
      const a=point.x+x,b=point.z+z;
      drag.dest={x:a,y:.86,z:b};
      const pair=S.simAppliances.place(appliances,id,a,b);
      canvas.style.cursor=pair?'grabbing':'not-allowed';
      if(pair)room.move?.({...appliances,positions:{...appliances.positions,[id]:pair}});
      request();
    }
    const distance=()=>Math.min(1.15,Math.max(.08,camera.position.distanceTo(rig.position)-.08));
    const spread=()=>{const [a,b]=down.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
    bind(canvas,'pointerdown',e=>{
      if(e.button!==0&&e.button!==2)return;
      canvas.setPointerCapture(e.pointerId);
      down.set(e.pointerId,{x:e.clientX,y:e.clientY,length:0});
      if(down.size>1){cancelDrag();for(const d of down.values())d.length=20;}
      else pickup(e);
    });
    bind(canvas,'pointermove',e=>{
      const d=down.get(e.pointerId);if(!d)return;
      const dx=e.clientX-d.x,dy=e.clientY-d.y,s=spread();
      d.length+=Math.hypot(dx,dy);d.x=e.clientX;d.y=e.clientY;
      if(d.length<4)return;
      if(drag?.pointer===e.pointerId){
        if(!appliances){cancelDrag();return;}
        if(drag.plug)carryPlug(e);else carry(e);
        return;
      }
      if(down.size>1||e.buttons===2){
        if(walking){
          const gain=(down.size>1?1.8:3.6)/height;
          move(dy*gain+(spread()-s)*.003,-dx*gain,0);
        }else move((spread()-s)*.002*distance(),-dx/height*distance(),dy/height*distance());
        return;
      }
      flight=null;active='';axis.setFromQuaternion(camera.quaternion,'YXZ');
      axis.y+=dx*.0035;axis.x=T.MathUtils.clamp(axis.x+dy*.0035,-1.55,1.55);axis.z=0;
      camera.quaternion.setFromEuler(axis);request();save();
    });
    bind(canvas,'pointerup',e=>{
      const d=down.get(e.pointerId);down.delete(e.pointerId);
      if(drag?.pointer===e.pointerId){
        const {id,dest,plug,from}=drag;
        if(plug&&dest){
          ray(e);
          const slot=nearest(sockets,e.pointerType==='touch'?29:23);
          drag=null;canvas.style.cursor='';
          if(slot!==from&&appliances){
            hands?.aim(ndc.x,ndc.y,false);options.dropPlug(id,slot);
          }
          if(appliances)room.move?.(appliances);
          request();return;
        }
        cancelDrag();
        if(dest){options.place(id,dest);return;}
      }
      if(d&&d.length<5&&e.button===0)hit(e);
    });
    bind(canvas,'lostpointercapture',e=>{
      down.delete(e.pointerId);if(drag?.pointer===e.pointerId)cancelDrag();
    });
    bind(canvas,'contextmenu',e=>e.preventDefault());
    bind(canvas,'wheel',e=>{e.preventDefault();move(-Math.sign(e.deltaY)*(walking?.17:distance()*.14),0,0);},{passive:false});
    const key=(code,held)=>{if(held){keys.add(code);request();}else keys.delete(code);};
    bind(window,'keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]')||!['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ShiftLeft','ShiftRight'].includes(e.code))return;
      if(walking&&['KeyQ','KeyE'].includes(e.code))return;
      if(e.code.startsWith('Shift')){keys.add(e.code);return;}
      e.preventDefault();key(e.code,true);
    });
    bind(window,'keyup',e=>key(e.code,false));
    bind(window,'blur',()=>{keys.clear();speed=strafe=0;down.clear();cancelDrag();});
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
      if(active==='bench')lens(clamp(360/Math.PI*Math.atan(.62/camera.aspect),54,92));
      if(walking&&!active)stand();
    }else focus('home',true);
    const observer=new ResizeObserver(resize);observer.observe(host);
    bind(canvas,'webglcontextlost',e=>{e.preventDefault();options.lost();});
    return {focus,update,key,position,routePreview,dispose(){
      disposed=true;events.abort();observer.disconnect();cancelAnimationFrame(frame);clearTimeout(saver);
      clearPanel();hands?.dispose();pipe?.dispose();room.dispose?.();renderer.dispose();host.replaceChildren();
    }};
  };
})();
