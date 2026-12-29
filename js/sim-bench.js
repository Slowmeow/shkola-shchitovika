/* Ручной монтаж. Координаты стенда в мм, условные размеры деталей увеличены.
   Образец не входит в электрическую схему и не меняет проект редактора. */
(function(){
  'use strict';
  const S=window.SHK,pi=Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const ease=t=>t*t*(3-2*t);
  S.simBench=function(T,scene,work){
    const V=T.Vector3,K=S.edCore,root=new T.Group(),targets={},controls=[];
    root.name='Монтажный стол';scene.add(root);
    const startX=-500,baseline=-125,rest=10;
    const steel=0xa9bac4,brass=0xc89b51,ink=0x202a30,ivory=0xe6e7e2;
    const resources=new Set(),solids=new Map(),shapes=new Map();
    function keep(x){resources.add(x);return x;}
    function color(c,metalness=0,roughness=.48){
      if(c.isMaterial)return c;
      const key=[c,metalness,roughness].join('/');
      if(!solids.has(key))solids.set(key,keep(new T.MeshStandardMaterial({color:c,metalness,roughness})));
      return solids.get(key);
    }
    function shape(k,f){
      if(!shapes.has(k))shapes.set(k,keep(f()));return shapes.get(k);
    }
    function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o;}
    const group=(p,x=0,y=0,z=0)=>put(p,new T.Group(),x,y,z);
    function mesh(p,g,c,x=0,y=0,z=0){
      const o=new T.Mesh(keep(g),color(c));return put(p,o,x,y,z);
    }
    function block(p,x,y,z,w,h,d,c,r=0){
      r=Math.min(w*.49,h*.49,d*.49,r);
      if(!r){
        const o=mesh(p,shape('box',()=>new T.BoxGeometry()),c,x,y,z);o.scale.set(w,h,d);return o;
      }
      const g=shape([w,h,d,r].join(':'),()=>{
        const geo=new T.BoxGeometry(1,1,1,3,3,3);
        const {position,normal}=geo.attributes,v=new V(),n=new V();
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(position,i);
          n.set(...v.toArray().map(a=>Math.abs(a)>.4?Math.sign(a):0)).normalize();
          v.set(Math.sign(v.x)*(w/2-r),Math.sign(v.y)*(h/2-r),Math.sign(v.z)*(d/2-r)).addScaledVector(n,r);
          position.setXYZ(i,v.x,v.y,v.z);normal.setXYZ(i,n.x,n.y,n.z);
        }
        return geo;
      });
      return mesh(p,g,c,x,y,z);
    }
    function disc(p,x,y,z,r,d,c,end=r,n=36){
      const g=shape(['d',r,d,end,n].join(':'),()=>new T.CylinderGeometry(end,r,d,n));
      const o=mesh(p,g,c,x,y,z);o.rotation.x=pi/2;return o;
    }
    function ring(p,x,y,z,r,a,c){
      return mesh(p,shape('r'+r+'/'+a,()=>new T.TorusGeometry(r,a,8,48)),c,x,y,z);
    }
    function plane(p,x,y,z,w,h,c){
      const o=mesh(p,shape('flat',()=>new T.PlaneGeometry(1,1)),c,x,y,z);
      o.scale.set(w,h,1);return o;
    }
    const flat=(c,extra={})=>keep(new T.MeshBasicMaterial({color:c,...extra}));
    function print(width,height,paint){
      const a=document.createElement('canvas');a.width=width;a.height=height;
      paint(a.getContext('2d'),width,height);
      const tex=keep(new T.CanvasTexture(a));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
      return tex;
    }
    let seed=487;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function stipple(ctx,w,h,level){
      const image=ctx.getImageData(0,0,w,h),a=image.data;
      for(let j=0;j<a.length;j+=4){
        const f=(random()-.5)*level;
        a[j]+=f;a[j+1]+=f;a[j+2]+=f;
      }
      ctx.putImageData(image,0,0);
    }
    function plateTexture(texture){
      return keep(new T.MeshStandardMaterial({map:texture,roughness:.71,metalness:.06}));
    }
    // Сетка нанесена в масштабе линейки. Поверхности не требуют внешних карт.
    const oak=print(1024,512,(g,w,h)=>{
      g.fillStyle='#ab774d';g.fillRect(0,0,w,h);
      for(let i=0;i<2000;i++){
        const y=random()*h,s=random()*45;
        g.strokeStyle=i%3?'#3c140b17':'#ffd89c38';g.lineWidth=.2+random();
        g.beginPath();
        for(let x=0;x<=w;x+=12)g.lineTo(x,y+5*Math.sin(x/209+y/30)+Math.sin(x/28+s));
        g.stroke();
      }
      for(let j=0;j<7;j++){
        g.fillStyle='#2d211b49';g.fillRect(0,37+j*84,w,1.3);
      }
      stipple(g,w,h,8);
    });
    oak.wrapS=oak.wrapT=T.RepeatWrapping;oak.repeat.set(3,3);
    plane(root,0,0,-6,3600,1960,plateTexture(oak));
    block(root,1,-2,-3.3,1128,606,5.3,0x141b1d,2);
    const mat=print(2240,1200,(g,w,h)=>{
      const tone=g.createLinearGradient(0,0,w*.71,h);
      tone.addColorStop(0,'#427475');tone.addColorStop(.58,'#376766');tone.addColorStop(1,'#275757');
      g.fillStyle=tone;g.fillRect(0,0,w,h);
      for(let j=0;j<2;j++){
        g.strokeStyle=j?'#b4d2c232':'#c7e0d327';g.lineWidth=j?1.9:1;
        const step=j?200:50;g.beginPath();
        for(let k=-500;k<=500;k+=step/2){
          const x=w/2+2*k;g.moveTo(x,50);g.lineTo(x,h-50);
        }
        for(let k=-200;k<=200;k+=step/2){
          const y=h/2+2*k;g.moveTo(70,y);g.lineTo(w-70,y);
        }
        g.stroke();
      }
      g.strokeStyle='#cbe4d367';g.strokeRect(70,50,w-140,h-100);
      g.strokeStyle='#224d4a';g.lineWidth=7;g.strokeRect(6,6,w-12,h-12);
      g.strokeStyle='#70a69c';g.lineWidth=1.5;g.strokeRect(12,12,w-24,h-24);
      g.lineWidth=2;g.strokeStyle='#cdeada61';
      for(let x=120;x<w-100;x+=200)for(let y=200;y<h;y+=200){
        g.beginPath();g.moveTo(x-6,y);g.lineTo(x+6,y);g.moveTo(x,y-6);g.lineTo(x,y+6);g.stroke();
      }
      for(let i=0;i<1080;i++){
        const x=random()*w,y=random()*h;
        g.strokeStyle=i%3?'#12302d1c':'#d7f0dd14';
        g.lineWidth=.25+random();g.beginPath();g.moveTo(x,y);g.lineTo(x+random()*54-21,y+random()*42-25);g.stroke();
      }
      function shade(x,y,width,height,blur,alpha){
        g.fillStyle='rgba(6,18,20,'+alpha+')';g.filter='blur('+blur+'px)';
        g.fillRect(w/2+x*2-width,h/2-y*2-height,width*2,height*2);g.filter='none';
      }
      shade(338,103,309,275,26,.36);shade(328,118,298,258,10,.34);
      shade(4,-180,1053,39,7,.45);
      stipple(g,w,h,10);
    });
    plane(root,0,0,0,1120,600,plateTexture(mat));
    const steelFace=color(steel,.49,.39),silver=color(0xe4e8e7,.42,.3),dark=color(0x465059,.19);
    const back=group(root);
    // Деления в 1 мм, подписи через 5 см. Кромки совпадают с осью образца.
    const ruler=print(3120,128,(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,0,h);
      for(const [offset,c] of [[0,'#f1efe3'],[.11,'#e1e2d8'],[.76,'#c8d0ca'],[.98,'#a8b8b2'],[1,'#868d8a']])grad.addColorStop(offset,c);
      g.fillStyle=grad;g.fillRect(0,0,w,h);
      for(let j=0;j<220;j++){
        g.fillStyle=j%3?'#ffffff0d':'#081e2911';g.fillRect(0,random()*h,w,random());
      }
      stipple(g,w,h,6);g.textAlign='center';g.textBaseline='middle';
      for(let j=0;j<=1000;j++){
        const x=60+j*3,major=j%50===0,ink=j%100===0?'#142428':'#2d4549';
        g.fillStyle=major?ink:j%5?'#647378':'#182729';
        const k=major?4:j%10===0?3:j%5===0?2:1.2;
        g.fillRect(x-k*.5,0,k,major?54:j%10===0?41:j%5===0?28:16);
        if(major){
          g.font=(j%100===0?'750 47':'600 38')+'px Arial';
          g.fillText(String(j/10),x,88);
        }
      }
      g.fillStyle='#b14820';g.font='bold 31px Arial';g.fillText('см',128,90);
    });
    block(back,0,-173.5,2.1,1058,44,4.2,steelFace,1.3);
    plane(root,0,-173.5,4.38,1040,41,flat(0xffffff,{map:ruler}));
    for(const x of [-522,522]){
      disc(back,x,-173,4.5,4.9,.6,dark);disc(back,x,-173,5,4,.85,silver);
      block(back,x,-173,5.5,5.2,.95,.4,ink).rotation.z=.62;
    }
    // Короткая учебная рейка и штатные корпуса из модели редактора.
    block(back,320,125,5.3,351,92,10,steelFace,3);
    for(const sign of [-1,1]){
      block(back,320,125+sign*37,9.5,351,17,16,steelFace,1.8);
      block(back,320,125+sign*47,17.4,348,8,4,silver,1.4);
      block(back,320,125+sign*33,16.3,348,2,2,dark,.8);
      const x=320+165*sign;
      disc(back,x,125,10.6,8.2,1.2,dark);disc(back,x,125,12,6.6,2,silver);
      for(const a of [-.42,pi/2-.42])block(back,x,125,13.2,9,1.5,.4,ink).rotation.z=a;
    }
    const P=K.blank(1,4),source=work.c?.P;
    const prior={...K.G};
    let defaults;
    for(let i=0;i<4;i++){
      const id='QF'+(i+1);
      const d=source?.devs.find(d=>d.id===id)||((defaults||=S.simCircuit.create()).P.devs[i]);
      P.devs.push({...d,id,label:'',x:i,row:0});
    }
    const model=S.volumeModel(P,T,{controls:new Set(P.devs.map(d=>d.id))});
    const frame=group(root),glow=flat(0xffc054),highlight=flat(0x69f2de);
    // Слоты обращены к ученику, в них видна подвижная прижимная пластина.
    P.devs.forEach((d,i)=>{
      const geom=K.devGeo(d),id=d.id,x=206+i*76;
      const holder=group(frame,x,125,-6);
      holder.scale.set(65/geom.w,255/geom.h,2.27);
      const device=model.lookup.get(id);
      holder.add(device);
      device.position.set(-geom.x-geom.w/2,geom.y+geom.h/2,0);
      const lever=model.handles.get(id);
      if(lever){lever.handle.rotation.x=.78;lever.flags.visible=false;}
      const terminal=K.terms(d).find(t=>t.side==='bot');
      const y=125+(geom.y+geom.h/2-terminal.y)*holder.scale.y;
      const recess=107.65,centre=group(root,x,y,recess);
      targets['screw-'+id]=[x,y,recess+5.25];
      disc(back,x,y,recess-1.6,14.4,2.5,ink);
      ring(back,x,y,recess+.3,12.4,.84,dark);
      disc(centre,0,0,.7,10.9,1.5,dark);
      disc(centre,0,0,1.9,10.37,2.4,steelFace,9.4);
      disc(centre,0,0,3.54,9.47,1.3,silver,8.97);
      for(const s of [-1,1]){
        block(centre,0,s*1.71,4.08,17.32,.56,.58,steelFace,.16);
        block(centre,0,s*5,4.19,3.1,8,.35,ink,.12);
      }
      block(centre,0,0,4.4,18.3,2.65,.43,ink,.16);
      disc(centre,0,0,4.82,2.42,.25,0x121c25);
      block(centre,5.92,4.23,4.4,3.9,.97,.4,0x855322).rotation.z=.65;
      const socket=group(root,x,-10.65,83);
      socket.rotation.x=.77;
      const shell=group(socket);
      block(shell,0,0,-6.8,43,24,12,0xc3cbc9,3);
      block(shell,0,0,-.8,39,23,4,0x596366,1.8);
      block(shell,0,0,.62,34,19,3,0x162024,1.4);
      for(const side of [-1,1]){
        block(shell,side*16.65,0,2.45,3.5,20,3.8,steelFace,1.2);
        block(shell,side*19.86,0,1,4,26,6,ivory,1);
        block(shell,0,side*11.74,2.32,39,4,4.3,ivory,1.4);
      }
      block(shell,0,-7.45,2.8,28.5,2.3,2.3,color(brass,.32),.58);
      const jaw=group(socket);
      block(jaw,0,7.23,4,29.4,4,4.75,silver,.83);
      block(jaw,0,5.45,4.34,26.8,1.46,3.31,color(brass,.37),.58);
      const beacon=ring(root,x,-11,108,21,1.56,glow);
      const turn=ring(root,x,y,recess+6,15,1.12,highlight);
      const advance=mesh(root,new T.RingGeometry(13.71,16.3,96,1,pi/2,pi*2),highlight,x,y,recess+7.2);
      advance.scale.x=-1;
      targets['hole-'+id]=[x,-11,84];
      controls.push({id,centre,jaw,beacon,turn,advance,shell});
    });
    Object.assign(K.G,prior);

    // Сводим неподвижные детали крепежа в два буфера на узел.
    const plastic=keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.54}));
    const plated=keep(new T.MeshStandardMaterial({vertexColors:true,metalness:.39,roughness:.31}));
    function merge(p){
      const bins=new Map(),normal=new T.Matrix3(),v=new V();
      for(const m of p.children.slice()){
        const {geometry:g,material}=m;
        if(!g||material.map)continue;
        const kind=material.metalness>.18?plated:plastic;
        if(!bins.has(kind))bins.set(kind,{p:[],n:[],c:[],i:[]});
        const data=bins.get(kind),n=data.p.length/3,attr=g.attributes;
        m.updateMatrix();normal.getNormalMatrix(m.matrix);
        for(let i=0;i<attr.position.count;i++){
          v.fromBufferAttribute(attr.position,i).applyMatrix4(m.matrix).toArray(data.p,data.p.length);
          v.fromBufferAttribute(attr.normal,i).applyMatrix3(normal).normalize().toArray(data.n,data.n.length);
          material.color.toArray(data.c,data.c.length);
          if(!g.index)data.i.push(n+i);
        }
        if(g.index)for(const i of g.index.array)data.i.push(n+i);
        m.removeFromParent();
      }
      for(const [kind,data] of bins){
        const g=new T.BufferGeometry();
        for(const [key,a] of [['position',data.p],['normal',data.n],['color',data.c]])g.setAttribute(key,new T.Float32BufferAttribute(a,3));
        g.setIndex(data.i);mesh(p,g,kind);
      }
    }
    merge(back);
    for(const {centre,jaw,shell} of controls){merge(centre);merge(jaw);merge(shell);}

    // Линия задаётся в миллиметрах по оси провода. Сначала строим свободный
    // изгиб. Если запаса нет, левый конец скользит вслед за правым.
    // Последние миллиметры всегда прямые, без перегиба под наконечником.
    const count=120,ribs=18,axisX=new V(1,0,0),tip=new V(),direction=new V();
    const line=Array.from({length:count+2},()=>new V());
    const weights=line.slice(0,-1).map((_,i)=>{
      const t=i/count,k=1-t,w=Math.sin(t*pi)**2;
      return [k**3,3*t*k*k,3*t*t*k,t**3,-Math.sin(3*t*pi)*w,Math.sin(t*pi)**2];
    });
    const lengthTo=new Float64Array(count+2);
    function path(length,end,vertical){
      const a=line[0],b=new V(),c=new V(),d=line[count];
      a.set(startX,baseline,rest);tip.fromArray(end);
      // Свободный конец над корпусами остаётся в точке указателя на экране.
      // При входе в окно зажима используем глубину самого зажима.
      if(!vertical&&tip.z>rest){
        const lift=ease(clamp((tip.y+59)/65,0,1));
        const rise=lift*Math.max(0,200-tip.z);
        tip.z+=rise;tip.y-=rise*280/1350;
      }
      direction.subVectors(tip,a);
      if(direction.lengthSq()<.01)direction.copy(axisX);
      direction.normalize();
      if(vertical)direction.set(0,1,0);
      else{
        const lift=ease(clamp((tip.y-baseline)/110,0,1));
        const back=ease(clamp((length*.45-tip.x+a.x)/(length*.42),0,1));
        const angle=(1-lift)*back*pi+lift*pi/2;
        direction.lerp(axisX,.74);
        direction.set(Math.cos(angle),Math.sin(angle),direction.z*(1-lift)).normalize();
      }
      const straight=Math.min(32,length*.58),body=length-straight;
      d.copy(tip).addScaledVector(direction,-straight);line[count+1].copy(tip);
      b.copy(a);b.x+=Math.max(1,d.x-a.x)*.46;
      c.copy(d).addScaledVector(direction,-Math.min(body*.26,110));
      c.z=Math.max(rest,c.z*.58);
      // Когда конец тянут назад к началу образца, лишняя длина ложится
      // в U-образную петлю вдоль коврика, не вытягивая провод сквозь стол.
      const loop=vertical?0:ease(clamp((length*.8-tip.x+a.x)/(.8*length),0,1));
      function shapeAt(bend){
        let size=0;
        for(let i=1;i<count;i++){
          const [k,l,m,n,dy,dz]=weights[i],v=line[i];
          const shift=dy*(1-loop)+loop*.58*Math.sin(2*pi*i/count);
          v.set(k*a.x+l*b.x+m*c.x+n*d.x+loop*2.7*dz*bend,
            k*a.y+l*b.y+m*c.y+n*d.y+shift*bend,
            k*a.z+l*b.z+m*c.z+n*d.z+(.09+loop*.26)*dz*bend);
          size+=v.distanceTo(line[i-1]);
        }
        return size+d.distanceTo(line[count-1]);
      }
      let size=shapeAt(0);
      if(size<body-.001){
        // Возвращаем свободную длину в пологий изгиб на коврике.
        let lo=0,hi=body*.58;
        for(let j=0;j<21;j++){
          const m=(lo+hi)*.5;
          size=shapeAt(m);
          if(size<body)lo=m;else hi=m;
        }
      }
      if(size>.001){
        for(let i=0;i<count;i++)line[i].sub(d).multiplyScalar(body/size).add(d);
      }
      for(let i=1;i<=count+1;i++)lengthTo[i]=lengthTo[i-1]+line[i].distanceTo(line[i-1]);
      targets.start=a.toArray();targets.end=tip.toArray();
    }
    function atDistance(t,point){
      let i=1;while(i<count+1&&lengthTo[i]<t)i++;
      const f=clamp((t-lengthTo[i-1])/Math.max(1e-8,lengthTo[i]-lengthTo[i-1]),0,1);
      return point.lerpVectors(line[i-1],line[i],f);
    }
    const sheath=color(0x191c20,.09,.26),copper=color(0xd8864a,.39,.33);
    const cable=group(root),cladding=keep(new T.BufferGeometry());
    const shade=keep(new T.BufferGeometry());
    function dynamic(g,key,num){
      const buffer=new T.BufferAttribute(new Float32Array(3*num),3).setUsage(T.DynamicDrawUsage);
      g.setAttribute(key,buffer);return buffer;
    }
    const pos=dynamic(cladding,'position',ribs*line.length),norm=dynamic(cladding,'normal',ribs*line.length),
      shadePos=dynamic(shade,'position',4*line.length),shadeColors=[],idx=[],darkIdx=[];
    for(let i=0;i<line.length;i++){
      for(let j=0;j<4;j++)shadeColors.push(0,0,0,j===1||j===2?.37:0);
      if(!i)continue;
      for(let j=0;j<ribs;j++){
        const a=(i-1)*ribs+j,b=(i-1)*ribs+(j+1)%ribs;
        idx.push(a,b,b+ribs,a,b+ribs,a+ribs);
      }
      for(let j=0;j<3;j++){
        const a=(i-1)*4+j;
        darkIdx.push(a,a+1,a+5,a,a+5,a+4);
      }
    }
    cladding.setIndex(idx);shade.setIndex(darkIdx);
    shade.setAttribute('color',new T.Float32BufferAttribute(shadeColors,4));
    const wire=mesh(cable,cladding,sheath),shadow=mesh(cable,shade,flat(0xffffff,{
      vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false
    }));
    wire.name='ПВХ';wire.userData.ribs=ribs;
    const alpha=shade.attributes.color;
    wire.frustumCulled=shadow.frustumCulled=false;
    const guide=new V(0,0,1),tangent=new V(),u=new V(),v=new V(),normal=new V(),offset=new V();
    const profile=Array.from({length:ribs},(_,i)=>[Math.cos(2*pi*i/ribs),Math.sin(2*pi*i/ribs)]);
    const cutFace=group(cable),other=group(cable);
    for(const p of [cutFace,other]){
      disc(p,0,0,0,5,.3,sheath);disc(p,0,0,.2,3.04,.26,copper);
    }
    const bare=group(cable),ferrule=group(cable),square=group(cable),round=group(cable);
    disc(bare,0,0,-12,2.52,24,copper);
    for(let j=0;j<12;j++){
      const pts=[];
      for(let i=0;i<=12;i++){
        const a=j*pi/6+i*.075;
        pts.push(new V(2.49*Math.cos(a),2.49*Math.sin(a),-24+2*i));
      }
      const path=new T.CatmullRomCurve3(pts),shade=color(j%2?0xd88650:0xefad72,.39,.27);
      mesh(bare,new T.TubeGeometry(path,16,.55,8,false),shade);
    }
    disc(ferrule,0,0,-23,7.3,11.8,color(0xb72d20),5.5);
    disc(ferrule,0,0,-29,7.55,2.8,color(0xd4432c));
    disc(ferrule,0,0,-16,5.64,4,steelFace,4.36);
    disc(round,0,0,-7.7,4.28,15.4,silver);
    disc(round,0,0,-.08,3.4,.28,dark);
    disc(round,0,0,.13,2.96,.28,copper);
    block(square,0,0,-7.48,7.36,7.36,15.05,silver,.84);
    for(let i=0;i<5;i++){
      const z=-2.2-2.38*i;
      for(const sign of [-1,1]){
        block(square,sign*3.67,0,z,.3,5.95,.66,dark,.14);
        block(square,0,sign*3.67,z,5.95,.3,.66,dark,.14);
      }
    }
    disc(square,0,0,.13,3.15,.24,dark,3.15,8);disc(square,0,0,.3,2.82,.24,copper,2.82,8);
    for(const p of [bare,ferrule,round,square,cutFace,other])merge(p);
    const tape=group(cable);
    disc(tape,0,0,0,5.65,11,color(0xffcc37));
    for(const z of [-3.45,3.45])disc(tape,0,0,z,5.7,1.9,ink);
    function drawWire(field){
      const strip=field.stripped||field.attached,exposed=strip?24:0;
      const last=line.length-1,tail=offset.copy(tip).addScaledVector(direction,-exposed);
      for(let i=0;i<=last;i++){
        const p=i===last?tail:line[i];
        tangent.subVectors(line[Math.min(last,i+1)],line[Math.max(0,i-1)]).normalize();
        u.crossVectors(guide,tangent);
        if(u.lengthSq()<.001)u.set(0,1,0);
        u.normalize();v.crossVectors(tangent,u).normalize();
        for(let k=0;k<ribs;k++){
          const [a,b]=profile[k];normal.copy(u).multiplyScalar(a).addScaledVector(v,b);
          const j=i*ribs+k;
          pos.setXYZ(j,p.x+5*normal.x,p.y+5*normal.y,p.z+5*normal.z);
          norm.setXYZ(j,normal.x,normal.y,normal.z);
        }
        const radius=7+p.z*.19;
        for(let k=0;k<4;k++){
          const d=[-radius,-3.3,3.3,radius][k];
          const edge=Math.min(1,lengthTo[i]/13,(lengthTo[last]-lengthTo[i])/36);
          alpha.setW(4*i+k,k===1||k===2?edge*2.7/Math.sqrt(54+p.z*p.z*.19):0);
          shadePos.setXYZ(4*i+k,p.x+u.x*d+p.z*.2,p.y+u.y*d-p.z*.26,4.76);
        }
      }
      alpha.needsUpdate=pos.needsUpdate=norm.needsUpdate=shadePos.needsUpdate=true;
      tangent.subVectors(line[0],line[1]).normalize();other.position.copy(line[0]);
      other.quaternion.setFromUnitVectors(guide,tangent);
      cutFace.position.copy(tail);cutFace.quaternion.setFromUnitVectors(guide,direction);
      for(const o of [bare,ferrule,round,square]){
        o.position.copy(tip);o.quaternion.copy(cutFace.quaternion);
      }
      bare.visible=!!strip&&!field.attached;ferrule.visible=!!field.attached;
      round.visible=ferrule.visible&&!field.crimped;square.visible=ferrule.visible&&!!field.crimped;
      tape.visible=!!field.tape;
      if(tape.visible){
        const n=Math.max(lengthTo[last]-48,lengthTo[last]*.24);
        atDistance(n,tape.position);
        atDistance(n+2,tangent).sub(tape.position).normalize();tape.quaternion.setFromUnitVectors(guide,tangent);
      }
    }

    // Указатель стоит точно над делением. Значение обновляется в уже выделенной
    // текстуре, без создания нового шрифта, материала или геометрии при движении.
    const marker=group(root),markText=print(256,96,()=>{}),label=markText.image.getContext('2d');
    const amber=flat(0xffbf4b);
    block(marker,0,-3,6,2,43,.4,amber);
    disc(marker,0,0,10,5.45,3,amber).rotation.set(0,pi/2,0);
    const caption=plane(marker,0,31,10,65,24,flat(0xffffff,{map:markText,transparent:true}));
    const ptr=mesh(marker,new T.ConeGeometry(6.7,9,3),amber,0,15,10);ptr.rotation.z=pi;
    let lastMark=-1,lastWire='';
    function update(field={},preview={}){
      const size=clamp(Number.isFinite(field.cut)?field.cut:1,.05,1);
      const slot=preview.slot||'',drag=preview.end;
      const seated=field.seat&&targets['hole-'+field.seat];
      const index=seated&&!drag?field.seat:slot;
      const anchor=index&&targets['hole-'+index];
      const e=anchor?[anchor[0],anchor[1]+(drag?0:8.5),anchor[2]]:drag||[startX+size*1000,baseline,rest];
      const press=clamp(preview.pressed||0,0,1);
      const turn=clamp(preview.turns??field.turns??0,0,2*pi);
      for(const {id,centre,jaw,beacon,turn:target,advance} of controls){
        const contact=id===field.seat;
        const theta=contact?turn:0,ratio=theta/(2*pi);
        centre.rotation.z=.33-theta;
        centre.position.z=107.65-.67*ratio;
        jaw.position.y=-ratio*4.5;
        targets['screw-'+id][2]=centre.position.z+5.25;
        beacon.visible=slot===id;
        target.visible=contact&&!drag;
        target.material=ratio>=1?highlight:glow;
        advance.visible=target.visible&&ratio>0&&ratio<1;
        if(advance.visible)advance.geometry.setDrawRange(0,6*Math.round(96*ratio));
      }
      const signature=[size,...e,index,!!field.attached,!!field.crimped,!!field.stripped,!!field.tape].join('/');
      if(signature!==lastWire){
        path(1000*size,e,!!anchor);drawWire(field);lastWire=signature;
      }
      const distance=preview.mark??field.mark;
      marker.visible=!drag&&!seated&&Number.isFinite(distance)&&distance>=0&&distance<size;
      if(marker.visible){
        marker.position.set(startX+distance*1000,baseline,0);
        caption.visible=preview.mark==null&&!!field.tape;
        const cm=Math.round(distance*100);
        if(cm!==lastMark){
          label.clearRect(0,0,256,96);
          label.fillStyle='#ffbf4b';label.beginPath();label.roundRect(0,0,256,96,21);label.fill();
          label.fillStyle='#20302e';label.textAlign='center';label.textBaseline='middle';
          label.font='700 63px Arial';label.fillText(cm+' см',128,53);markText.needsUpdate=true;
          lastMark=cm;
        }
        ptr.position.y=15-press*2;
      }
    }
    function dispose(){
      root.removeFromParent();
      for(const device of model.devices)model.root.add(device);
      model.dispose();
      for(const r of resources){r.dispose();if(r.isCanvasTexture)r.image.width=r.image.height=1;}
      resources.clear();
    }
    update(work.field);
    return {root,targets,update,dispose};
  };
})();
