/* Наглядные макеты уроков. Единая камера, освещение, выбор и разборка. */
(function(){
  'use strict';
  const S=window.SHK, clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  function build(T,id){
    const root=new T.Group(),parts=[],motions=[],V=T.Vector3;
    const desc={title:'',note:''};
    let selected=-1;
    function part(name,note,offset=[0,0,0]){
      const group=new T.Group();
      group.userData.index=parts.length;root.add(group);
      parts.push({group,name,note,offset:new V(...offset),base:null});
      return group;
    }
    function mesh(g,geometry,x,y,z,c){
      const o=new T.Mesh(geometry,c?.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.55,metalness:.09}));
      g.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;
    }
    function box(g,x,y,z,w,h,d,c,r=0){
      const edge=Math.min(w*.49,h*.49,d*.49,r);
      if(edge<.25)return mesh(g,new T.BoxGeometry(w,h,d),x,y,z,c);
      const a=w/2-edge,b=h/2-edge,s=new T.Shape();
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const depth=Math.max(.01,d-edge*2);
      const geom=new T.ExtrudeGeometry(s,{depth,bevelSegments:3,bevelThickness:edge,bevelSize:edge,bevelEnabled:true});
      geom.translate(0,0,-depth/2);
      return mesh(g,geom,x,y,z,c);
    }
    function cyl(g,x,y,z,r,len,c,axis='y'){
      const geo=new T.CylinderGeometry(r,r,len,r>10?40:18);
      if(axis==='x')geo.rotateZ(-Math.PI/2);if(axis==='z')geo.rotateX(Math.PI/2);
      return mesh(g,geo,x,y,z,c);
    }
    function ring(g,x,y,z,r,rad,c,axis='z'){
      const geo=new T.TorusGeometry(r,rad,10,40);
      if(axis==='x')geo.rotateY(Math.PI/2);if(axis==='y')geo.rotateX(Math.PI/2);
      return mesh(g,geo,x,y,z,c);
    }
    function wire(g,points,r,c){
      const curve=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:new V(...p)));
      return mesh(g,new T.TubeGeometry(curve,Math.max(8,points.length*6),r,9,false),0,0,0,c);
    }
    function label(g,text,x,y,z,w,h,ink=0x18272e,bg=0xf5f6ef){
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      canvas.width=clamp(Math.round(w*4),96,1024);canvas.height=clamp(Math.round(h*4),48,512);
      const color=n=>'#'+new T.Color(n).getHexString();
      if(bg!=null){ctx.fillStyle=color(bg);ctx.fillRect(0,0,canvas.width,canvas.height);}
      ctx.fillStyle=color(ink);ctx.textAlign='center';ctx.textBaseline='middle';
      const lines=String(text).split('\n'),line=canvas.height/lines.length;
      ctx.font='bold '+Math.floor(line*.67)+'px Arial';
      lines.forEach((s,i)=>ctx.fillText(s,canvas.width/2,line*(i+.54),canvas.width*.95));
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
      const o=mesh(g,new T.PlaneGeometry(w,h),x,y,z,new T.MeshBasicMaterial({map:texture,transparent:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
      o.castShadow=false;return o;
    }
    const b={T,root,part,box,cyl,ring,wire,label,motion(fn){motions.push(fn);},action(title,note){Object.assign(desc,{title,note});}};
    S.simExhibits[id](b,id);
    for(const p of parts)p.base=p.group.position.clone();
    const cache=new Map();
    function show(t,u){
      for(const p of parts)p.group.position.copy(p.base).addScaledVector(p.offset,t);
      for(const fn of motions)fn(u);
      root.updateMatrixWorld(true);
    }
    function select(i){
      if(selected===i)return;
      for(const [m,c] of cache)m.emissive.copy(c);
      cache.clear();selected=i;
      parts[i]?.group.traverse(o=>{
        const m=o.material;
        if(!m?.emissive||cache.has(m))return;
        cache.set(m,m.emissive.clone());m.emissive.set(0x136183);
      });
    }
    function dispose(){
      root.traverse(o=>{
        o.geometry?.dispose();
        for(const m of Array.isArray(o.material)?o.material:[o.material]){
          m?.map?.dispose();m?.dispose();
        }
      });
      root.removeFromParent();cache.clear();
    }
    show(0,0);
    return {root,parts,desc,show,select,dispose};
  }
  const button=(a,i,label)=>'<button type="button" data-ex="'+a+'" title="'+label+'" aria-label="'+label+'">'+S.icon(i)+'<span>'+label+'</span></button>';
  function mount(el,id,source){
    const target=document.createElement('section'),abort=new AbortController();
    const on=(node,ev,fn,opt={})=>node.addEventListener(ev,fn,{...opt,signal:abort.signal});
    target.className='sx-scene';target.setAttribute('aria-label','Объект урока');
    target.innerHTML='<div class="sx-window"></div><div class="sx-bar">'+button('split','layers','Разобрать')+
      button('act','play','Показать')+button('reset','refresh','Исходный вид')+button('full','eye','Крупно')+'</div>'+
      '<div class="sx-caption">'+button('prev','back','Предыдущая деталь')+
      '<output aria-live="polite"><strong></strong><span></span></output>'+button('next','next','Следующая деталь')+'</div>';
    const $=q=>target.querySelector(q),btn=a=>$('[data-ex="'+a+'"]'),area=$('.sx-window');
    const stage=el.querySelector('.sim-stage');
    el.classList.add('sx-on');stage.append(target);
    let disposed=false,T,model,camera,renderer,scene,rig,ground,watch,frame=0,last=0;
    let spin=0,pitch=0,zoom=1,split=0,part=-1,act=0,open=false,running=false,center,size,origin,prev=0;
    const down=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const request=()=>{if(!frame&&!disposed&&renderer)frame=requestAnimationFrame(draw);};
    function caption(title,note){
      $('output strong').textContent=title||'';
      $('output span').textContent=note||'';
    }
    function detail(n){
      part=n;model.select(part);
      const item=model.parts[n];
      if(item)caption((n+1)+' / '+model.parts.length+' · '+item.name,item.note);
      else if(running)caption(model.desc.title,model.desc.note);
      else caption(open?'Детали макета':S.lessonIndex[id]?.title,'Поверни предмет или коснись детали.');
      for(const t of source?.querySelectorAll('svg text')||[]){
        const v=t.textContent.toLowerCase().trim();
        t.classList.toggle('sx-match',!!(item&&v.length>=2&&(item.name+' '+item.note).toLowerCase().includes(v)));
      }
      request();
    }
    function refresh(){
      for(const [key,name,a] of [['split',open?'Собрать':'Разобрать',open],['act',running?'Вернуть':model.desc.title,running]]){
        const n=btn(key);n.hidden=!name;n.querySelector('span').textContent=name;
        n.setAttribute('aria-label',name);n.title=name;n.setAttribute('aria-pressed',String(a));
      }
      btn('full').setAttribute('aria-pressed',String(target.classList.contains('large')));
      request();
    }
    function resize(){
      const w=area.clientWidth,h=area.clientHeight;
      if(!w||!h||!renderer)return;
      renderer.setSize(w,h,false);request();
    }
    function draw(now){
      frame=0;if(!model||disposed)return;
      const dt=Math.max(.016,Math.min(.08,(now-last)/1000));last=now;
      const step=(v,t)=>reduced||Math.abs(v-t)<.002?t:v+(t-v)*(1-Math.exp(-dt*9));
      split=step(split,+open);act=step(act,+running);
      model.show(split,act);
      const w=Math.max(1,area.clientWidth),h=Math.max(1,area.clientHeight);
      rig.rotation.set(pitch,spin,0,'YXZ');
      const bb=new T.Box3().setFromObject(model.root);
      bb.getCenter(center);bb.getSize(size);
      ground.position.y=bb.min.y-.4;ground.visible=!pitch||Math.abs(pitch)<.17;
      const padding=w<525?[1.09,1.19]:[1.23,1.25];
      const factor=Math.max((size.x+.22*size.z)*padding[0]/w,(size.y+.15*size.z)*padding[1]/h,.01)/zoom;
      const scale=prev?prev+(factor-prev)*.38:factor;
      prev=Math.abs(scale-factor)<.001?factor:scale;
      camera.left=-w*prev/2;camera.right=w*prev/2;camera.top=h*prev/2;camera.bottom=-h*prev/2;
      camera.position.copy(center).add(new T.Vector3(190,115,730).normalize().multiplyScalar(2600));
      camera.lookAt(center);camera.updateProjectionMatrix();renderer.render(scene,camera);
      if(split!==+open||act!==+running||prev!==factor)request();
    }
    function pick(e){
      const b=area.getBoundingClientRect(),ray=new T.Raycaster();
      ray.setFromCamera(new T.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera);
      const hits=ray.intersectObject(model.root,true);
      for(const {object} of hits){
        let o=object,idx=-1,visible=true;
        while(o){
          visible&&=o.visible;
          if(o.parent===model.root)idx=o.userData.index;
          o=o.parent;
        }
        if(visible&&model.parts[idx]){detail(idx);return;}
      }
      detail(-1);
    }
    function click(a){
      if(!model)return;
      if(a==='prev'||a==='next')return detail((Math.max(part,a==='prev'?0:-1)+(a==='prev'?-1:1)+model.parts.length)%model.parts.length);
      if(a==='reset'){zoom=1;spin=pitch=0;running=open=false;prev=0;}
      if(a==='split'){open=!open;running=false;}
      if(a==='act'){running=!running;open=false;}
      if(a==='full'){el.classList.toggle('sx-large',target.classList.toggle('large'));prev=0;resize();}
      detail(-1);refresh();
    }
    on(target,'click',e=>{const b=e.target.closest('[data-ex]');if(b){e.stopPropagation();click(b.dataset.ex);}});
    on(window,'keydown',e=>{if(e.code==='Escape'&&target.classList.contains('large')){e.stopImmediatePropagation();e.preventDefault();click('full');}},{capture:true});
    const spread=()=>{const [a,b]=down.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
    on(area,'pointerdown',e=>{
      if(!model)return;
      area.setPointerCapture(e.pointerId);
      down.set(e.pointerId,{x:e.clientX,y:e.clientY,len:0});
      if(down.size>1)for(const d of down.values())d.len=10;
    });
    on(area,'pointermove',e=>{
      const d=down.get(e.pointerId);if(!d)return;
      const delta=spread(),dx=e.clientX-d.x,dy=e.clientY-d.y;
      d.len+=Math.hypot(dx,dy);d.x=e.clientX;d.y=e.clientY;
      if(delta>0)zoom=clamp(zoom*spread()/delta,.6,3.8);
      else{spin+=dx*.009;pitch=clamp(pitch+dy*.009,-1.28,1.46);}
      request();
    });
    on(area,'pointerup',e=>{if(down.get(e.pointerId)?.len<5)pick(e);down.delete(e.pointerId);});
    on(area,'lostpointercapture',e=>down.delete(e.pointerId));
    on(area,'wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.6,3.8);request();},{passive:false});
    on(source,'click',e=>{
      if(!model)return;
      const n=e.target.closest('svg text');if(!n)return;
      const v=n.textContent.trim().toLowerCase();
      let i=model.parts.findIndex(p=>v.length>1&&p.name.toLowerCase().includes(v));
      if(i<0)i=model.parts.findIndex(p=>v.length>1&&p.note.toLowerCase().includes(v));
      if(i>=0)detail(i);else click('full');
    });
    S.loadThree().then(lib=>{
      if(disposed)return;T=lib;scene=new T.Scene();rig=new T.Group();scene.add(rig);
      model=build(T,id);
      rig.add(model.root);
      center=new T.Vector3();size=center.clone();origin=new T.Box3().setFromObject(model.root).getCenter(new T.Vector3());
      model.root.position.sub(origin);
      camera=new T.OrthographicCamera(-1,1,1,-1,.1,6400);
      renderer=new T.WebGLRenderer({antialias:true,alpha:true});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));area.append(renderer.domElement);
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
      const key=new T.DirectionalLight(0xfff0d7,2.18);
      key.position.set(-340,520,450);key.castShadow=true;
      Object.assign(key.shadow.camera,{left:-460,right:460,bottom:-460,top:460,near:1,far:1700});
      key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00032;key.shadow.normalBias=.65;
      const rim=new T.DirectionalLight(0xc3e6ff,1.22);rim.position.set(440,180,-260);
      ground=new T.Mesh(new T.PlaneGeometry(2300,2300),new T.ShadowMaterial({opacity:.16}));
      ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
      scene.add(key,rim,ground,new T.HemisphereLight(0xedf6ff,0xd4c9bd,1.82));
      watch=new ResizeObserver(resize);watch.observe(area);
      refresh();detail(-1);resize();
    }).catch(e=>{if(!disposed){console.warn('Недоступен макет',id,e.message);target.hidden=true;el.classList.remove('sx-on');}});
    return ()=>{
      disposed=true;abort.abort();cancelAnimationFrame(frame);watch?.disconnect();
      model?.dispose();ground?.geometry.dispose();ground?.material.dispose();
      scene?.traverse(o=>o.shadow?.dispose());renderer?.dispose();
      target.remove();el.classList.remove('sx-on','sx-large');
    };
  }
  function attach(el){
    const body=el.querySelector('.sim-body');
    let active='',clean=null;
    function sync(){
      const level=body.querySelector('.sl-host:has(.sl-panel:not([hidden]))')||
        body.querySelector('.sim-sheet:not([hidden]) .sj-figure')||body.querySelector('.sim-guide .sj-figure');
      const id=level?.dataset.figure||'';
      if(active===id)return;
      clean?.();clean=null;active=id;
      if(id&&Object.hasOwn(S.simExhibits||{},id))clean=mount(el,id,level);
    }
    const watch=new MutationObserver(sync);watch.observe(body,{childList:true,subtree:true,attributeFilter:['hidden']});
    sync();return ()=>{watch.disconnect();clean?.();};
  }
  S.simExhibit={attach,build};
})();
