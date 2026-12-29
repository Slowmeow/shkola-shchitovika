/* Интерактивный стол. В комнате у стены z=4 своя локальная система.
   В сохранении используются мировые метры. Размеры предметов условные. */
(function(){
  'use strict';
  const S=window.SHK,X=-1.65,Y=.86,Z=4,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const order={
    kitchen:['lamp','kettle','toaster','iron','heater','dryer'],
    living:['iron','lamp','dryer','heater','kettle','toaster'],
    shop:['toaster','heater','lamp','dryer','iron','kettle']
  };
  const names=order.kitchen;
  const radius={lamp:.125,heater:.163,kettle:.147,iron:.164,toaster:.17,dryer:.166};
  const height={lamp:.40,heater:.317,kettle:.27,iron:.16,toaster:.205,dryer:.23};
  const sockets=['X1','X2','X3'];
  function defaults(room){
    return Object.fromEntries((order[room]||names).map((id,i)=>[id,[+(-.30-i*.54).toFixed(3),i%2?3.60:3.55]]));
  }
  function place(state,id,x,z){
    if(!names.includes(id)||![x,z].every(Number.isFinite))return null;
    const px=clamp(x,-3.11,-.19),pz=clamp(z,3.36,3.79),base=defaults(state.room);
    if(Math.abs(px-X)<.57+radius[id]&&pz<3.25+radius[id])return null;
    for(const key of names){
      if(key===id)continue;
      const [a,b]=state.positions?.[key]||base[key];
      if(Math.hypot(a-px,b-pz)<radius[key]+radius[id]+.035)return null;
    }
    return [px,pz].map(x=>+x.toFixed(3));
  }
  function build(T,parent,views,points,obstacles){
    const V=T.Vector3,pi=Math.PI,h=pi/2,up=new V(0,1,0),root=new T.Group();
    root.position.set(X,0,Z);root.rotation.y=pi;parent.add(root);
    const cream=0xf5edda,black=0x20262d,ink=0x30414d,steel=0xa9bbc0,brass=0xb88144,
      teal=0x34716b,red=0xb94428,amber=0xf0af32,oak=0xba8050,walnut=0x724532;
    const materials=[],textures=[];
    const mat=(color,type=T.MeshStandardMaterial,opt={})=>{
      const m=new type({color,...opt});materials.push(m);return m;
    };
    const solid=mat(0xffffff,T.MeshStandardMaterial,{vertexColors:true,roughness:.48,metalness:.1});
    const metal=mat(0xffffff,T.MeshStandardMaterial,{vertexColors:true,metalness:.38,roughness:.25});
    const hit=mat(0xffffff,T.MeshBasicMaterial,{colorWrite:false,depthWrite:false,transparent:true});
    const glow=mat(0xffba39,T.MeshBasicMaterial),hot=mat(0xff5824,T.MeshBasicMaterial);
    function group(p,x=0,y=0,z=0,id=''){
      const g=new T.Group();p.add(g);g.position.set(x,y,z);
      if(id)g.userData.simId=id;return g;
    }
    function item(g,geo,x,y,z,color,material=solid){
      const o=new T.Mesh(geo,material);o.position.set(x,y,z);
      o.userData.tint=new T.Color(color);g.add(o);return o;
    }
    function box(g,x,y,z,w,b,d,color,r=0,m=solid){
      r=Math.min(r,w*.49,b*.49,d*.49);
      const geo=new T.BoxGeometry(w,b,d,r?3:1,r?3:1,r?3:1);
      if(r){
        const {position,normal}=geo.attributes,v=new V(),n=new V(),a=new V();
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(position,i);
          a.set(Math.sign(v.x)*(w/2-r),Math.sign(v.y)*(b/2-r),Math.sign(v.z)*(d/2-r));
          n.set(+(Math.abs(v.x)>.4*w)*Math.sign(v.x),+(Math.abs(v.y)>.4*b)*Math.sign(v.y),+(Math.abs(v.z)>.4*d)*Math.sign(v.z)).normalize();
          a.addScaledVector(n,r);position.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i,n.x,n.y,n.z);
        }
      }
      return item(g,geo,x,y,z,color,m);
    }
    function cylinder(g,x,y,z,r,b,color,m=solid,end=r,n=24){
      return item(g,new T.CylinderGeometry(end,r,b,n),x,y,z,color,m);
    }
    function disc(g,x,y,z,r,b,color,m,n){const o=cylinder(g,x,y,z,r,b,color,m,r,n);o.rotation.x=h;return o;}
    function ball(g,x,y,z,rx,ry,rz,color,m=solid){
      const o=item(g,new T.SphereGeometry(1,20,12),x,y,z,color,m);o.scale.set(rx,ry,rz);return o;
    }
    function link(g,a,b,r,color,m=solid,end=r){
      const from=new V(...a),to=new V(...b),mid=from.clone().lerp(to,.5);
      const o=cylinder(g,...mid.toArray(),r,from.distanceTo(to),color,m,end);
      o.quaternion.setFromUnitVectors(up,to.sub(from).normalize());return o;
    }
    function tube(pts,r=.005,seg=28){
      return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),seg,r,9,false);
    }
    const cord=(g,pts,r,color,m)=>item(g,tube(pts,r),0,0,0,color,m);
    const rim=(g,x,y,z,r,s,color,m)=>item(g,new T.TorusGeometry(r,s,8,36),x,y,z,color,m);
    // Полигоны одной детали объединяем по материалу. Дальние предметы
    // не требуют отдельных вызовов рисования для каждого винта.
    function join(g,id=''){
      const bins=new Map(),normal=new T.Matrix3(),v=new V();
      g.updateWorldMatrix(true,true);
      const inv=g.matrixWorld.clone().invert();
      g.traverse(o=>{
        if(!o.isMesh)return;
        const {material:m,geometry:geo}=o,col=o.userData.tint;
        if(!bins.has(m))bins.set(m,{p:[],n:[],c:[],ids:[],uv:[]});
        const data=bins.get(m),matrix=inv.clone().multiply(o.matrixWorld);
        normal.getNormalMatrix(matrix);
        const {position,normal:n,uv}=geo.attributes,offset=data.p.length/3;
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(data.p,data.p.length);
          v.fromBufferAttribute(n,i).applyNormalMatrix(normal).toArray(data.n,data.n.length);
          if(m.vertexColors)data.c.push(col.r,col.g,col.b);
          if(m.map&&uv)data.uv.push(uv.getX(i),uv.getY(i));
        }
        if(geo.index)for(const k of geo.index.array)data.ids.push(k+offset);
        else for(let j=0;j<position.count;j++)data.ids.push(j+offset);
        geo.dispose();
      });
      g.clear();
      for(const [m,b] of bins){
        const geo=new T.BufferGeometry();
        for(const [key,a] of [['position',b.p],['normal',b.n],['color',b.c],['uv',b.uv]])
          if(a.length)geo.setAttribute(key,new T.Float32BufferAttribute(a,key==='uv'?2:3));
        geo.setIndex(b.ids);geo.computeBoundingSphere();
        const o=new T.Mesh(geo,m);g.add(o);
        if(id)o.userData.simId=id;else o.raycast=()=>{};
      }
    }
    function texture(w,d,paint){
      const c=document.createElement('canvas');c.width=w;c.height=d;
      paint(c.getContext('2d'),w,d);
      const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      textures.push(tex);return tex;
    }
    const surface=map=>mat(0xffffff,T.MeshLambertMaterial,{map});
    const shadowTex=texture(128,128,c=>{
      const grad=c.createRadialGradient(64,64,8,64,64,64);
      grad.addColorStop(0,'rgba(15,9,4,.78)');grad.addColorStop(.54,'rgba(23,16,7,.32)');grad.addColorStop(1,'rgba(24,18,14,0)');
      c.fillStyle=grad;c.fillRect(0,0,128,128);
    });
    const shadowMat=mat(0xffffff,T.MeshBasicMaterial,{map:shadowTex,transparent:true,depthWrite:false});
    function panel(g,x,y,z,w,d,m,floor=false){
      const o=item(g,new T.PlaneGeometry(w,d),x,y,z,0xffffff,m);if(floor)o.rotation.x=-h;return o;
    }
    const pad=(g,x,z,w,d)=>panel(g,x,.001,z,w,d,shadowMat,true);
    const allIDs=['bench','sample',...names,...sockets,...names.map(id=>'plug-'+id)];
    const world=([x,y,z])=>[X-x,y,Z-z];
    function view(id,at,delta){
      const pos=world(at);points[id]=pos;
      views[id]={target:pos,eye:pos.map((v,i)=>v+delta[i])};
    }
    view('bench',[0,1.12,.42],[0,.58,-2.36]);
    views.benchMobile={eye:[X,1.84,.53],target:points.bench};
    view('sample',[0,Y+.012,.772],[-.04,.63,-.43]);

    // Литые формы бытовых приборов. У каждого отдельно живут рабочие
    // индикаторы и выход шнура, точка которого движется вместе с корпусом.
    const devices={};
    const builders={
      kettle(g,on){
        cylinder(g,0,.012,0,.098,.024,black);
        const profile=[[.08,.021],[.091,.027],[.096,.045],[.097,.064],[.091,.14],[.079,.194],[.071,.211],[.069,.222]];
        item(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),40),0,0,0,teal);
        cylinder(g,0,.222,0,.071,.011,steel,metal,.069);
        ball(g,0,.229,0,.07,.012,.07,black);cylinder(g,0,.246,0,.021,.015,black);
        cord(g,[[.06,.201,0],[.122,.204,0],[.149,.182,0],[.143,.09,0],[.099,.056,0],[.074,.057,0]],.014,black);
        link(g,[-.061,.158,0],[-.127,.211,0],.044,steel,metal,.023);
        link(g,[-.127,.211,0],[-.129,.213,0],.018,black);
        box(g,.088,.207,0,.034,.011,.021,amber,.003);
        const scale=group(g,0,.124,.091);scale.rotation.x=-.19;
        box(scale,0,0,0,.018,.106,.007,ink,.003);
        for(let i=0;i<5;i++)box(scale,-.001,i*.018-.035,.005,.01,.002,.001,cream);
        disc(g,0,.036,.094,.006,.003,0x762e19);
        disc(on,0,.036,.096,.006,.004,0,glow);
        return [.075,.014,-.044];
      },
      toaster(g,on){
        box(g,0,.094,0,.286,.176,.162,red,.035);
        box(g,0,.017,0,.259,.03,.146,black,.012);
        box(g,0,.18,0,.267,.015,.15,steel,.007,metal);
        for(const z of [-.033,.033]){
          box(g,-.009,.187,z,.204,.004,.042,black,.002);
          for(const d of [-.013,.013]){
            box(g,-.008,.19,z+d,.191,.003,.003,steel);
            box(on,-.008,.192,z+d,.191,.003,.003,red,0,hot);
          }
        }
        box(g,.144,.127,0,.006,.07,.008,black);
        box(g,.16,.148,0,.04,.019,.036,black,.006);
        disc(g,.077,.081,.082,.026,.008,steel,metal);
        disc(g,.077,.081,.091,.022,.014,ink);
        box(g,.079,.095,.099,.003,.012,.002,cream);
        for(let i=0;i<3;i++)disc(g,-.078+i*.037,.082,.082,.011,.004,black);
        disc(on,-.078,.082,.086,.009,.003,0,hot);
        return [.13,.02,-.038];
      },
      heater(g,on){
        for(const x of [-.103,.103])box(g,x,.019,0,.05,.038,.153,ink,.012);
        box(g,0,.165,0,.299,.289,.144,cream,.033);
        box(g,0,.174,.071,.252,.21,.019,black,.009);
        for(let j=0;j<4;j++)box(on,0,.102+j*.047,.082,.209,.015,.001,0,0,hot);
        for(let i=0;i<18;i++)box(g,0,.082+i*.0107,.085,.23,.0036,.007,0x66757c,.001,metal);
        for(const a of [-1,0,1])box(g,a*.107,.173,.089,.004,.188,.003,steel,0,metal);
        for(const x of [-.085,.085]){
          disc(g,x,.048,.077,.017,.015,ink);
          box(g,x,.055,.086,.003,.009,.003,cream);
        }
        disc(g,0,.049,.075,.007,.004,red);disc(on,0,.049,.078,.007,.003,0,glow);
        box(g,0,.311,0,.125,.01,.033,ink,.005);
        return [.128,.044,-.061];
      },
      lamp(g,on){
        cylinder(g,0,.011,0,.106,.022,teal,solid,.099,36);
        cylinder(g,0,.026,0,.068,.011,teal,solid,.042);
        const nodes=[[.006,.032,0],[-.075,.222,0],[.06,.388,0]];
        for(let i=0;i<2;i++)for(const dz of [-.012,.012])
          link(g,[nodes[i][0],nodes[i][1],dz],[nodes[i+1][0],nodes[i+1][1],dz],.006,black);
        for(const p of nodes){disc(g,...p,.018,.041,teal);disc(g,p[0],p[1],.023,.008,.006,brass,metal);}
        const head=group(g,.062,.386,0),lit=group(on,.062,.386,0);
        head.rotation.z=lit.rotation.z=.42;
        cylinder(head,0,-.013,0,.035,.058,black);
        cylinder(head,0,-.075,0,.093,.092,amber,solid,.036,32);
        cylinder(head,0,-.121,0,.087,.003,cream);
        ball(head,0,-.117,0,.034,.028,.034,cream);
        ball(lit,0,-.117,0,.035,.029,.035,0,glow);
        cylinder(lit,0,-.124,0,.086,.004,0,glow);
        disc(g,-.051,.023,.042,.008,.013,amber);
        return [-.081,.013,-.044];
      },
      iron(g,on){
        const shape=new T.Shape();
        shape.moveTo(-.172,0);shape.quadraticCurveTo(-.058,-.084,.119,-.066);
        shape.lineTo(.119,.066);shape.quadraticCurveTo(-.058,.084,-.172,0);
        const sole=item(g,new T.ExtrudeGeometry(shape,{depth:.012,bevelSegments:2,bevelSize:.003,bevelThickness:.003}),0,.017,0,steel,metal);
        sole.rotation.x=h;
        const body=item(g,new T.ExtrudeGeometry(shape,{depth:.022,bevelSegments:3,bevelSize:.005,bevelThickness:.009}),.005,.047,0,0x356991);
        body.rotation.x=h;body.scale.set(.965,.92,1);
        ball(g,.003,.062,0,.121,.036,.057,0x628ca3);
        box(g,.095,.102,0,.052,.11,.109,cream,.02);
        cord(g,[[-.099,.06,0],[-.059,.118,0],[-.031,.137,0],[.088,.143,0],[.106,.13,0]],.023,cream);
        box(g,.018,.156,0,.133,.018,.035,ink,.008);
        cylinder(g,.014,.101,0,.032,.016,black);
        cylinder(g,-.053,.145,0,.011,.019,0x417795);
        disc(on,.098,.103,.056,.008,.005,0,hot);
        return [.119,.108,-.002];
      },
      dryer(g,on){
        const purple=0x9c5e65;
        link(g,[-.104,.175,0],[.068,.175,0],.048,purple,solid,.073);
        ball(g,.066,.175,0,.065,.072,.072,purple);
        link(g,[-.164,.175,0],[-.102,.175,0],.034,black,solid,.047);
        link(g,[-.17,.175,0],[-.164,.175,0],.03,ink);
        link(g,[.109,.175,0],[.128,.175,0],.049,black,solid,.046);
        disc(g,.006,.175,.066,.037,.006,ink);
        for(let j=0;j<4;j++)rim(g,.006,.175,.07,.017+.005*j,.0012,steel,metal);
        link(g,[.028,.137,0],[.087,.022,0],.03,black,solid,.021);
        box(g,.04,.078,.019,.014,.029,.008,purple,.003).rotation.z=.34;
        disc(on,.006,.175,.072,.005,.005,0,glow);
        box(g,.015,.013,0,.211,.024,.10,ink,.009);
        cylinder(g,.082,.023,0,.032,.015,steel);
        return [.087,.019,-.017];
      }
    };


    const outlets={},plugs={},placed=group(root);
    const onLedge=mat(0x2887c8,T.MeshBasicMaterial);
    const halo=mat(0xffbf4f,T.MeshBasicMaterial);
    const text=(s,bg,fg)=>mat(0xffffff,T.MeshBasicMaterial,{map:texture(256,96,(ctx,w,d)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,d);ctx.fillStyle=fg;ctx.font='700 70px Arial';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,w/2,d*.535);
    })});
    for(const [i,id] of sockets.entries()){
      const x=(i-1)*.75;
      const socket=group(root,x,1.27,0,id);
      box(socket,0,0,.013,.147,.147,.026,black,.012);
      box(socket,0,0,.024,.14,.14,.029,cream,.014);
      box(socket,0,0,.035,.108,.108,.012,0xe3e0d5,.006);
      disc(socket,0,0,.041,.045,.009,steel);
      rim(socket,0,0,.046,.041,.005,cream);
      disc(socket,0,0,.046,.035,.003,0xb7b6ac);
      for(const side of [-1,1]){
        disc(socket,.015*side,0,.048,.006,.003,black);
        box(socket,0,.034*side,.052,.009,.016,.006,steel,.002,metal);
        disc(socket,.059*side,0,.039,.004,.002,steel,metal);
      }
      panel(socket,0,.112,.021,.162,.062,text(id,'#21333e','#ffffff'));
      box(socket,0,.024,.027,.207,.234,.06,0,0,hit);
      join(socket,id);
      const target=rim(socket,0,0,.063,.078,.006,0,halo);
      target.visible=false;target.raycast=()=>{};
      outlets[id]={x,point:new V(x,1.27,.065),target};
      view(id,[x,1.29,.052],[.036,.042,-.373]);
    }
    const cableMat=mat(0x22242a,T.MeshStandardMaterial,{roughness:.48});
    function makePlug(id){
      const body=group(root,0,0,0,'plug-'+id);
      disc(body,0,0,.001,.025,.032,black);
      disc(body,0,0,-.013,.026,.008,ink);
      disc(body,0,0,.016,.022,.01,ink);
      for(const s of [-1,1]){
        disc(body,.015*s,0,-.03,.004,.028,0xdfba76,metal);
        box(body,0,.024*s,0,.008,.003,.018,steel,0,metal);
      }
      for(let j=0;j<4;j++)disc(body,0,0,.023+.005*j,.013-.001*j,.005,black);
      box(body,0,0,.004,.087,.075,.102,0,0,hit);
      join(body,'plug-'+id);
      const knot=rim(body,0,0,.011,.025,.003,0,halo);
      knot.userData.simId='plug-'+id;
      const wire=new T.Mesh(new T.BufferGeometry(),cableMat);
      wire.userData.simId='plug-'+id;root.add(wire);
      return {id,body,knot,wire,slot:null,ready:false};
    }
    const activeRing=mat(0xffc34a,T.MeshBasicMaterial,{transparent:true,opacity:.91});
    for(const id of names){
      const base=group(placed,0,Y,0,id),g=group(base),on=group(base);
      const terminal=builders[id](g,on);
      box(g,0,height[id]*.5,0,radius[id]*1.86,height[id],.162,0,0,hit);
      join(g,id);join(on,id);
      const shade=pad(base,0,0,radius[id]*3.05,.34);
      shade.raycast=()=>{};
      const selected=rim(base,0,.003,0,radius[id]+.03,.004,0,onLedge);selected.rotation.x=-h;selected.raycast=()=>{};
      const active=rim(base,0,.004,0,radius[id]+.018,.003,0,activeRing);active.rotation.x=-h;active.raycast=()=>{};
      const tilt=id==='dryer'?-.43:id==='kettle'?.12:id==='heater'?-.11:id==='iron'?.09:.04;
      g.rotation.y=on.rotation.y=tilt;
      const port=new V(...terminal).applyAxisAngle(up,tilt);
      devices[id]={base,on,selected,active,port};
      plugs[id]=makePlug(id);
    }
    const bulb=new T.PointLight(0xffca7a,0,1.16,1.75);
    devices.lamp.base.add(bulb);bulb.position.set(.131,.218,.019);

    function wireShape(plug){
      const {id,body,slot,wire}=plug,app=devices[id];
      const src=app.port.clone().add(app.base.position),p=body.position,F=Y+.008;
      const end=new V(0,0,.043).applyQuaternion(body.quaternion).add(p);
      const [x,y,z]=src.toArray(),u=app.base.position.x,side=u>1.3?-1:1;
      const mid=[],a=app.base.position.z;
      if(plug.preview?p.y>1.02:slot){
        const edge=u+Math.sign(app.port.x||1)*(radius[id]+.013);
        mid.push([x,Math.max(F,y-.01),z-.041],[edge,F,a-.119],[edge,F,.136],
          [(edge+p.x)*.5,F,.09],[p.x,F+.046,.11],[p.x,p.y-.065,p.z+.103],[p.x,p.y,p.z+.08]);
      }else{
        const sideX=u+side*(radius[id]+.043);
        mid.push([x,Math.max(F,y-.006),z-.031],[sideX,F,a-.119],[sideX+side*.026,F,a+.038],
          [sideX,F,Math.min(.733,a+.208)],[(sideX+end.x)/2,F,end.z+.051]);
      }
      const pts=[src.toArray(),...mid,end.toArray()];
      const path=tube(pts,.0056,38);
      // Сглаживание по высоте не должно проталкивать шнур сквозь стол.
      const pos=path.attributes.position;
      for(let i=0;i<pos.count;i++)if(pos.getY(i)<Y+.001)pos.setY(i,Y+.001);
      wire.geometry.dispose();wire.geometry=path;
      const target=world(p.toArray());
      points['plug-'+id]=target;
      views['plug-'+id]={eye:[target[0]-.05,target[1]+.155,target[2]-.278],target};
    }
    let busy=false;
    const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    function step(time){
      if(!root.visible||!busy)return false;
      busy=false;
      for(const plug of Object.values(plugs)){
        if(!plug.tween)continue;
        const {from,to,angle,a,b}=plug.tween,t=clamp((time-from)/450,0,1);
        const f=t*t*(3-2*t);
        plug.body.position.lerpVectors(a,b,f);
        plug.body.position.y+=Math.sin(pi*f)*.11;
        plug.body.position.z+=Math.sin(pi*f)*.046;
        plug.body.rotation.y=angle+(to-angle)*f;
        wireShape(plug);
        if(t===1)plug.tween=null;else busy=true;
      }
      return busy;
    }
    function layout(state){
      const base=defaults(state.room),now=performance.now(),drag=state.plugDrag;
      for(const id of sockets)outlets[id].target.visible=drag?.slot===id;
      for(const id of names){
        const [px,pz]=state.positions?.[id]||base[id],x=X-px,z=Z-pz;
        const device=devices[id],plug=plugs[id],lamp=state.active?.includes(id);
        device.active.visible=device.on.visible=!!lamp;
        if(id==='lamp')bulb.intensity=lamp?.27:0;
        device.selected.visible=state.selected===id;
        plug.knot.visible=state.held===id||state.held==='plug-'+id;
        const slot=sockets.find(k=>state.plugs?.[k]===id)||'';
        const moved=plug.ready&&(device.base.position.x!==x||device.base.position.z!==z);
        // Превью меняет только 3D. Вставку подтверждает модель практикума.
        const wasPreview=plug.preview;
        plug.preview=drag?.id===id;
        if(plug.preview){
          plug.tween=null;
          const p=drag.point;
          if(drag.slot)plug.body.position.copy(outlets[drag.slot].point).z+=.052;
          else plug.body.position.set(X-p.x,p.y,Z-p.z);
          plug.body.rotation.y=drag.slot?0:.45;
          plug.knot.visible=true;
          wireShape(plug);continue;
        }
        if(!wasPreview&&plug.ready&&!moved&&slot===plug.slot)continue;
        device.base.position.set(x,Y,z);
        const side=x>1.30?-1:1;
        const dest=slot?outlets[slot].point:new V(x+side*.088,Y+.026,Math.min(.71,z+radius[id]+.064));
        const angle=slot?0:side*1.39;
        if(!wasPreview&&plug.ready&&slot!==plug.slot&&!reduced){
          plug.tween={from:now,to:angle,angle:plug.body.rotation.y,a:plug.body.position.clone(),b:dest.clone()};
          busy=true;
        }else{
          plug.body.position.copy(dest);
          plug.body.rotation.y=angle;plug.tween=null;
        }
        plug.slot=slot;plug.ready=true;
        wireShape(plug);
        view(id,[x,Y+height[id]*.46,z],[.045,.22,-Math.max(.5,height[id]*1.45)]);
      }
    }

    const ruler=surface(texture(1024,120,(c,w,d)=>{
      c.fillStyle='#b9cec8';c.fillRect(0,0,w,d);c.fillStyle='#243e42';c.font='600 17px Arial';
      for(let i=0;i<=100;i++){
        const a=32+9.6*i;
        c.fillRect(a,88,i%10===0?2:1,i%10===0?19:i%5===0?12:6);
        if(i%10===0)c.fillText(i,a-6,84);
      }
    }));
    const sample=group(root,0,Y+.003,.774,'sample');
    panel(sample,0,0,0,1.067,.119,ruler,true);
    box(sample,0,.012,0,1.068,.048,.125,0,0,hit);
    join(sample,'sample');
    const offcut=group(sample);
    const copper=0xd67f43;
    let lastSample='';
    function release(g){
      g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});g.clear();
    }
    function specimen(state){
      const cut=clamp(Number.isFinite(state.cut)?state.cut:1,0,1);
      const mark=[cut,state.attached,state.stripped,state.crimped,state.mark].join('/');
      if(lastSample===mark)return;
      lastSample=mark;release(offcut);
      if(!cut)return;
      const bare=state.stripped||state.attached?Math.min(.105,cut*.6):0;
      const y=.013,z=-.014,start=-.5,end=start+cut-bare;
      link(offcut,[start,y,z],[end,y,z],.012,black);
      if(Number.isFinite(state.mark)&&state.mark>=0&&state.mark<=cut){
        const x=start+state.mark;
        box(offcut,x,.002,0,.004,.002,.112,0xa52b17);
        rim(offcut,x,y,z,.013,.002,0,glow).rotation.y=h;
      }
      const colors=[0x2873c0,0x95602e,0x338c41];
      for(const [i,c] of colors.entries()){
        const center=[end,y+(i===1?.005:-.002),z+(i-1)*.005];
        if(!bare){link(offcut,center,[end+.001,center[1],center[2]],.0033,c);continue;}
        const tip=[end+bare*.82,y,z+(i-1)*Math.min(bare*.28,.027)];
        const path=[center,[end+bare*.4,y,(z+tip[2])*.5],tip];
        cord(offcut,path,.0045,c);
        if(i===2)cord(offcut,path.map(([x,y,z])=>[x,y+.0036,z]),.0015,0xf2da44);
        if(state.attached&&state.crimped){
          const d=end+bare-tip[0];
          box(offcut,tip[0]+d/2,y,tip[2],d,.0054,.0054,steel,.0006,metal);
          for(let j=1;j<=3;j++)box(offcut,tip[0]+d*j/4,y+.0027,tip[2],.0008,.0006,.0048,ink);
        }else link(offcut,tip,[end+bare,y,tip[2]],state.attached?.0036:.0026,state.attached?steel:copper,metal);
        if(state.attached)link(offcut,[tip[0]-.007,y,tip[2]],[tip[0]+.003,y,tip[2]],.006,red);
      }
      join(offcut,'sample');
    }


    // Задняя стена сменного рабочего места закрывает складские стеллажи.
    // Декор загружается только при первом входе в соответствующую комнату.
    const scenery=new Map();
    const grain=(bg,detail)=>surface(texture(1024,256,(c,w,d)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,d);
      c.fillStyle=detail;c.globalAlpha=.13;
      for(let j=0;j<620;j++)c.fillRect((j*373)%1216-192,(j*37)%d,40+(j*19)%370,j%3===0?2:1);
      for(let j=1;j<5;j++)c.fillRect(0,j*d/5,w,2);
    }));
    const bench=group(root,0,0,0,'bench');
    box(bench,0,Y-.035,.425,3.38,.068,.85,oak,.009);
    join(bench,'bench');
    const light=new T.DirectionalLight(0xfff2d6,1.35);
    light.position.set(-1.6,2.5,2.6);light.target=group(root,0,.8,0);root.add(light);
    const lighting=new T.PointLight(0xffe6c6,.49,2.83,1.6);
    lighting.position.set(-.39,2.36,1.1);root.add(lighting);
    function backdrop(type){
      const g=group(root),kitchen=type==='kitchen',living=type==='living';
      const timber=living?walnut:oak;
      const paint=kitchen?0x71928b:living?0x885738:0x384f59;
      const board=grain(living?'#895c46':kitchen?'#dcae76':'#b77e45','#522b12');
      panel(g,0,Y,.425,3.365,.84,board,true);
      box(g,0,1.486,-.046,4.62,2.97,.086,kitchen?0xe4ddca:living?0x8a9ba8:0xe9e0ca);
      box(g,0,.387,.356,3.29,.772,.675,ink,.006);
      box(g,0,.052,.364,3.246,.104,.612,black);
      for(let i=0;i<6;i++){
        const x=(i-2.5)*.546;
        const rows=kitchen?2:living?1:4;
        for(let j=0;j<rows;j++){
          const y=.097+.68*(j+.5)/rows;
          box(g,x,y,.714,.536,.68/rows-.01,.064,paint,.006);
          box(g,x,y+.18/rows,.766,.171,.016,.028,kitchen||living?brass:steel,.004,metal);
          if(!living&&!kitchen)box(g,x+.181,y,.747,.1,.041,.002,cream);
        }
      }
      box(g,0,Y-.071,.407,3.33,.012,.801,timber);
      function plant(x,y,z){
        cylinder(g,x,y+.059,z,.056,.118,red,solid,.077);
        cylinder(g,x,y+.108,z,.082,.022,0xd97553);
        cylinder(g,x,y+.118,z,.075,.007,walnut);
        for(let j=0;j<11;j++){
          const t=j*2.39,r=.06+j*.004;
          const o=ball(g,x+r*Math.cos(t),y+.173+j*.006,z+r*Math.sin(t),.039,.094,.021,j%2?0x5d8652:0x3f7651);
          o.rotation.order='YXZ';o.rotation.y=h-t;o.rotation.x=.45+j*.061;
        }
      }
      if(kitchen){
        // Плитка с затиркой, шкафы с ручками и открытая полка для посуды.
        for(let j=0;j<6;j++)for(let i=-8;i<8;i++){
          const x=(i+(j%2)*.5)*.298;
          box(g,x,.943+j*.148,.002,.295,.144,.012,((i+j)%3===0)?0xe4ebdf:0xf5f2e7,.003);
        }
        for(const side of [-1,1]){
          const x=side*1.35;
          box(g,x,2.094,.171,1.231,.84,.334,0x557973,.009);
          for(const d of [-1,1]){
            box(g,x+d*.303,2.095,.346,.594,.814,.042,paint,.006);
            box(g,x+d*.303,2.095,.369,.512,.728,.006,0x67877d);
            box(g,x+d*.061,1.887,.392,.018,.183,.034,brass,.005,metal);
          }
          box(g,x,1.664,.23,1.18,.01,.054,cream,0,glow);
        }
        for(const y of [1.667,2.044,2.44])box(g,0,y,.145,1.53,.036,.281,oak,.007);
        for(const x of [-.54,-.342,-.144]){
          cylinder(g,x,1.765,.147,.069,.154,x<-.5?red:cream);
          cylinder(g,x,1.842,.147,.071,.016,oak);
          cylinder(g,x,1.855,.147,.02,.018,brass);
        }
        for(let j=0;j<7;j++)cylinder(g,.222,1.69+j*.014,.143,.112,.016,cream,solid,.124);
        plant(.535,1.69,.122);
        for(let i=-2;i<=2;i++)cylinder(g,i*.25,2.117,.13,.087,.126,teal,solid,.108);
        for(const x of [-1.65,1.65]){
          box(g,x,1.181,.026,.267,.444,.029,timber,.013);
          box(g,x,1.436,.026,.072,.118,.023,timber,.009);
          disc(g,x,1.47,.038,.013,.004,walnut);
        }
      }else if(living){
        // Шпон, рисунок на обоях, паспарту и абстрактный пейзаж.
        for(let j=-38;j<=38;j++)box(g,j*.06,1.491,.001,.004,2.953,.002,0x92a4b0);
        const landscape=surface(texture(768,392,(c,w,d)=>{
          c.fillStyle='#eee3c5';c.fillRect(0,0,w,d);
          c.fillStyle='#d77942';c.beginPath();c.arc(525,122,69,0,pi*2);c.fill();
          for(const [i,tint] of ['#87a5a2','#497877','#2c4e58'].entries()){
            c.fillStyle=tint;c.beginPath();c.moveTo(0,d);
            for(let x=0;x<=w;x++)c.lineTo(x,176+i*63+48*Math.cos(x/127+i*1.9)+14*Math.sin(x/54));
            c.lineTo(w,d);c.fill();
          }
        }));
        box(g,0,1.957,.021,1.57,.85,.042,walnut,.006);
        box(g,0,1.957,.043,1.531,.812,.007,cream);
        panel(g,0,1.957,.048,1.408,.706,landscape);
        for(const s of [-1,1]){
          const x=s*1.415;
          for(const y of [1.56,2.078])box(g,x,y,.128,.931,.042,.251,walnut,.006);
          plant(x-s*.268,1.584,.108);
          for(let j=0;j<8;j++){
            const cx=x+s*(j*.059-.036),d=.23+.08*(j%3)/2;
            box(g,cx,1.58+d/2,.132,.052,d,.172,[red,ink,amber,teal,cream][j%5],.003);
            box(g,cx,1.629,.222,.047,.006,.003,brass);
          }
          ball(g,x,2.204,.13,.081,.132,.081,teal);
          cylinder(g,x,2.314,.13,.039,.127,teal);
        }
        box(g,0,.016,1.41,3.14,.02,1.042,0x866960);
        for(const z of [.943,1.873])box(g,0,.027,z,3.05,.003,.018,cream);
      }else{
        const peg=surface(texture(1536,640,(c,w,d)=>{
          c.fillStyle='#326458';c.fillRect(0,0,w,d);
          for(let i=9;i<w;i+=17)for(let j=7;j<d;j+=17){
            c.fillStyle='#67907a';c.beginPath();c.arc(i,j+1,2.7,0,2*pi);c.fill();
            c.fillStyle='#142e2a';c.beginPath();c.arc(i,j,2.7,0,2*pi);c.fill();
          }
        }));
        box(g,0,1.659,.005,3.79,1.556,.02,oak);
        panel(g,0,1.659,.016,3.734,1.496,peg);
        for(let j=0;j<7;j++){
          const x=-1.52+j*.104;
          cylinder(g,x,1.641,.058,.009,.256,steel,metal);
          cylinder(g,x,1.804,.058,.027,.154,j%2?red:amber);
          cylinder(g,x,1.866,.058,.028,.021,ink);
        }
        box(g,-1.207,1.713,.064,.784,.033,.1,timber);
        for(const x of [-.51,-.22,.082]){
          cylinder(g,x,1.788,.061,.023,.47,oak);
          box(g,x,1.985,.067,.196,.084,.085,steel,.009,metal);
          cylinder(g,x,1.614,.061,.028,.146,black);
        }
        for(let i=0;i<3;i++){
          const x=.498+.275*i;
          for(const side of [-1,1]){
            link(g,[x,1.881,.05],[x+side*.067,1.625,.064],.021,i===0?red:amber);
            link(g,[x,1.881,.05],[x-side*.021,2.004,.064],.016,steel,metal);
          }
          disc(g,x,1.88,.063,.029,.023,steel,metal);
        }
        box(g,1.46,1.746,.045,.434,.166,.046,amber,.012);
        for(const k of [-.125,0,.125])disc(g,1.46+k,1.746,.075,.037,.018,black);
        box(g,0,2.311,.123,3.39,.039,.24,timber);
        for(let j=-3;j<=3;j++)box(g,j*.441,2.422,.146,.39,.18,.20,ink,.01);
      }
      join(g);
      return g;
    }
    let previous=null;
    function update(state){
      if(!state){
        root.visible=false;obstacles.length=0;previous=null;
        busy=false;for(const p of Object.values(plugs)){p.ready=false;p.tween=null;}
        return;
      }
      const type=order[state.room]?state.room:'shop';
      if(previous!==type){
        if(!scenery.has(type))scenery.set(type,backdrop(type));
        for(const [name,g] of scenery)g.visible=type===name;
        obstacles.splice(0,obstacles.length,[-3.34,3.15,.04,4.6]);
        root.visible=true;
        lighting.color.setHex(type==='living'?0xffdfb1:type==='shop'?0xe6f4ff:0xfff0d7);
        previous=type;
      }
      layout(state);specimen(state);
    }
    function dispose(){
      root.removeFromParent();release(root);
      for(const m of materials)m.dispose();
      for(const t of textures){t.dispose();if(t.image)t.image.width=t.image.height=1;}
    }
    return {root,update,step,dispose,owns:id=>allIDs.includes(id)};
  }
  S.simAppliances=Object.assign(build,{defaults,place});
})();
