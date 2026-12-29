/* Одно помещение и один WebGL-контекст на занятие. */
(function(S){
  'use strict';
  S.simSiteView=function(T,host,id,m,io){
    const V=T.Vector3,N=S.simSiteNet,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
    const abort=new AbortController(),on=(n,e,f)=>n.addEventListener(e,f,{signal:abort.signal});
    const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    const canvas=renderer.domElement;
    canvas.setAttribute('aria-label','Рабочее место. Веди пальцем или мышью для обзора.');
    host.replaceChildren(canvas);
    const scene=new T.Scene(),eye=new T.PerspectiveCamera(54,1,.04,24),ortho=new T.OrthographicCamera(-1,1,1,-1,.01,6);
    scene.background=new T.Color(0xdce5e8);
    scene.add(new T.HemisphereLight(0xfff8e9,0xc0cbd7,1.85));
    const lamp=new T.DirectionalLight(0xfffaf3,2);lamp.position.set(-2,4,3);scene.add(lamp);
    const room=S.simSiteRoom(T,scene,id,m),bench=S.simSiteBoard(T,m,N.relay(m.kind)),model=S.simExhibit.build(T,id);
    const hands=S.simHands(T,matchMedia('(prefers-reduced-motion: reduce)').matches);
    const obj=new T.Group();obj.add(model.root);
    const box=new T.Box3().setFromObject(model.root),size=box.getSize(new V());
    model.root.position.sub(box.getCenter(new V()));obj.scale.setScalar(Math.min(1.405/size.x,1.05/size.y,.62/size.z));
    obj.position.set(.775,1.386,-2.324);bench.root.position.set(-.756,1.37,-2.485);scene.add(obj,bench.root);
    const cord=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:13},()=>new V())),new T.LineBasicMaterial({color:0x00b8e4}));
    cord.visible=false;bench.root.add(cord);
    const keys=new Set(),walk={x:0,z:2.08,yaw:0,pitch:-.07},reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W=1,H=1,board=false,state,frame=0,last=0,ended=false,play=0,vel=0,jump=0,crouch=0,step=0,
      pointer,pixel=1,focus=false,parts=[],vW=1,vH=1,vY=0,scale=1,windowBox,near=false;
    const demand=()=>{if(!frame&&!ended)frame=requestAnimationFrame(draw);};
    function sizeToHost(){
      W=host.clientWidth||1;H=host.clientHeight||1;
      pixel=Math.min(devicePixelRatio||1,W<700?1.8:1.35);
      renderer.setPixelRatio(pixel);renderer.setSize(W,H,false);
      eye.aspect=W/H;eye.fov=eye.aspect<.74?70:54;
      eye.updateProjectionMatrix();layout();demand();
    }
    function layout(){
      const stacked=W<690&&H>W;
      vY=stacked?Math.max(0,Math.min(H*.37,H-W*.74)):0;
      vW=stacked?W:Math.floor(W*.646);vH=H-vY;
      scale=Math.min(vW/1.46,vH/1.085);
      windowBox=stacked?[0,0,W,vY]:[vW,0,W-vW,H];
    }
    function update(w,r,selected){
      state={...w,selected,aux:N.relay(m.kind)?w.power&&r.contact:w.aux,lit:r.lit,hot:r.hot,fault:w.power&&!!r.fault,wait:r.wait};
      bench.update(state);parts=bench.targets();room.update(r.lit,!!state.fault);
      hands.update({walk:!board,held:'',tool:'hand',gloves:w.gloves,pulse:0,pose:'idle'});
      demand();
    }
    function setMode(next){
      board=next==='bench';near=false;pointer=null;keys.clear();release();io.near(false);
      if(state)hands.update({walk:!board,held:'',tool:'hand',gloves:state.gloves,pulse:0,pose:'idle'});
      sizeToHost();demand();
    }
    function stride(dt){
      const k=a=>keys.has(a)?1:0,turn=k('ArrowRight')-k('ArrowLeft');
      walk.yaw-=turn*dt*1.7;
      const d=(k('KeyW')||k('ArrowUp'))-(k('KeyS')||k('ArrowDown')),side=k('KeyD')-k('KeyA');
      const moving=d||side,speed=(k('ShiftLeft')||k('ShiftRight')?3.9:2.08)*(1-crouch*.52);
      const n=speed*dt/Math.max(1,Math.hypot(d,side)),cs=Math.cos(walk.yaw),sn=Math.sin(walk.yaw);
      const x=walk.x+n*(side*cs-d*sn),z=walk.z-n*(d*cs+side*sn);
      if(!room.block(x,walk.z))walk.x=x;
      if(!room.block(walk.x,z))walk.z=z;
      const duck=k('KeyZ')||k('ControlLeft');
      crouch=clamp(crouch+dt*6*(duck?1:-1),0,1);
      vel-=dt*9.81;jump=Math.max(0,jump+dt*vel);if(!jump)vel=0;
      if(moving)step+=speed*dt;
      eye.rotation.order='YXZ';eye.rotation.set(walk.pitch,walk.yaw,0);
      eye.position.set(walk.x,1.59-.57*crouch+jump+(moving&&!reduced?.015*Math.sin(step*5):0),walk.z);
      const close=walk.z<-.86&&Math.abs(walk.x)<1.76;
      if(near!==close){near=close;io.near(close);}
      return !!(turn||moving||jump||crouch!==duck);
    }
    function viewport(rect,focusX,focusY,zoom){
      const [x,y,w,h]=rect;if(w<1||h<1)return;
      renderer.setViewport(x,H-y-h,w,h);renderer.setScissor(x,H-y-h,w,h);
      ortho.left=-w/zoom/2;ortho.right=-ortho.left;ortho.top=h/zoom/2;ortho.bottom=-ortho.top;
      ortho.position.set(focusX,focusY,-1.59);ortho.updateProjectionMatrix();
      renderer.clear();renderer.render(scene,ortho);
    }
    function draw(now){
      frame=0;if(ended||!state)return;
      const dt=Math.min(.05,(now-last)/1000||.016);last=now;
      let animate=false;
      const goal=Number(state.lit);
      if(play!==goal){
        play=reduced?goal:clamp(play+(goal?1:-1)*dt*1.65,0,1);
        model.show(0,play);animate=play!==goal;
      }
      renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);
      if(board){
        renderer.setScissorTest(true);
        const old=scene.background,decor=scene.getObjectByName('site-'+id);
        if(decor)decor.visible=false;
        obj.visible=false;scene.background=new T.Color(0xc9d5d9);
        viewport([0,vY,vW,vH],-.756,1.37,scale);
        const [,,ow,oh]=windowBox;obj.visible=true;bench.root.visible=false;scene.background=new T.Color(0xe4ecef);
        viewport(windowBox,.775,1.38,Math.min(ow/1.54,oh/1.16));
        if(decor)decor.visible=true;bench.root.visible=true;scene.background=old;renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);
      }else{
        animate=stride(dt)||animate;renderer.render(scene,eye);
      }
      if(!board||focus)animate=hands.draw(renderer,now,W,H,board,step,keys.size?1:0)||animate;
      if(animate)demand();
    }
    function xy(p){return [vW/2+p.x*scale,vY+vH/2-p.y*scale];}
    function local(x,y){return [(x-vW/2)/scale,(vY+vH/2-y)/scale];}
    function hit(x,y){
      if(x>vW||y<vY)return '';
      let best='',dist=Infinity;
      for(const {id,p} of parts){
        const [a,b]=xy(p),d=Math.hypot(a-x,b-y);
        const radius=id.includes(':')?Math.max(22,.157*scale):Math.max(19,.078*scale);
        if(d<=radius&&d<dist){best=id;dist=d;}
      }
      return best;
    }
    function release(){
      focus=false;hands.aim(null);bench.hold(null);cord.visible=false;io.tip('');demand();
    }
    function aim(x,y,drag){
      const id=hit(x,y),[a,b]=local(x,y);
      const start=pointer?.from||state.selected;
      const grasp=drag||!!state.selected;
      if(grasp&&start?.startsWith('part:'))bench.hold(start.slice(-1),clamp(a,-.56,.56),clamp(b,-.32,.28));
      const pin=parts.find(p=>p.id===start&&/^[scal]\d$/.test(p.id));
      cord.visible=!!(grasp&&pin);
      if(cord.visible){
        const pos=cord.geometry.attributes.position;
        for(let i=0;i<13;i++){const f=i/12;pos.setXYZ(i,pin.p.x*(1-f)+f*a,pin.p.y*(1-f)+f*b-.055*Math.sin(Math.PI*f),.157);}
        pos.needsUpdate=true;cord.frustumCulled=false;
      }
      focus=true;hands.aim(x/W,y/H,grasp?.84:.08,0,grasp);
      io.tip(id,x,y);demand();
    }
    function coords(e){
      const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];
    }
    on(canvas,'pointerdown',e=>{
      if(pointer||e.button!==0)return;
      const [x,y]=coords(e);
      if(board&&(x>vW||y<vY)){io.inspect();return;}
      pointer={id:e.pointerId,x,y,lastX:x,lastY:y,from:board?hit(x,y):'',drag:false};
      canvas.setPointerCapture(e.pointerId);
      if(board)aim(x,y,false);
    });
    on(canvas,'pointermove',e=>{
      const [x,y]=coords(e),p=pointer;
      if(p&&e.pointerId!==p.id)return;
      if(p&&Math.hypot(x-p.x,y-p.y)>6)p.drag=true;
      if(board)aim(x,y,p?.drag);
      else if(p){
        const dx=(p.lastX-x)*.005,dy=(p.lastY-y)*.005;
        walk.yaw+=dx;walk.pitch=clamp(walk.pitch+dy,-1.25,1.23);
        hands.sway(dx*4,dy*4);demand();
      }else if(e.pointerType==='mouse'){
        hands.sway(e.movementX*.015,-e.movementY*.015);demand();
      }
      if(p){p.lastX=x;p.lastY=y;}
    });
    on(canvas,'pointerup',e=>{
      if(!pointer||e.pointerId!==pointer.id)return;
      const [x,y]=coords(e),p=pointer;pointer=null;release();
      if(board){
        const target=hit(x,y);
        if(p.drag&&p.from&&target!==p.from)io.join(p.from,target);
        else if(!p.drag)io.choose(target);
      }else if(!p.drag){
        const ray=new T.Raycaster();ray.setFromCamera({x:2*x/W-1,y:1-2*y/H},eye);
        const at=ray.ray.intersectPlane(new T.Plane(new V(0,0,1),2.37),new V());
        if(at&&Math.abs(at.x)<1.56&&at.y>.76&&at.y<2.1){
          if(at.x>.07)io.inspect();else io.approach();
        }else if(near)io.approach();
      }
    });
    on(canvas,'pointercancel',()=>{pointer=null;release();});
    on(canvas,'pointerleave',()=>{if(!pointer)release();});
    function key(k,down){
      if(board)return;
      if(k==='Space'&&down&&jump===0&&!keys.has(k))vel=3.12;
      if(down)keys.add(k);else keys.delete(k);demand();
    }
    on(window,'blur',()=>{keys.clear();pointer=null;release();});
    const observer=new ResizeObserver(sizeToHost);observer.observe(host);sizeToHost();
    return {setMode,key,update,pose:()=>({...walk}),resume(v){
      if(v&&['x','z','yaw','pitch'].every(k=>Number.isFinite(v[k]))&&!room.block(v.x,v.z))Object.assign(walk,v);
    },targets:()=>parts.map(({id,p})=>({id,at:xy(p)})),dispose(){
      ended=true;abort.abort();observer.disconnect();cancelAnimationFrame(frame);
      room.dispose();model.dispose();bench.dispose();hands.dispose();cord.geometry.dispose();cord.material.dispose();
      renderer.dispose();renderer.forceContextLoss();canvas.remove();
    }};
  };
})(window.SHK);
