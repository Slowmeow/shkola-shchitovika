/* Учебные помещения. Метры, ось Y вверх. Мебель и свет не участвуют
   в расчёте цепи. Состояние рабочего светильника передаёт тренажёр. */
(function(S){
  'use strict';
  S.simSiteRoom=function(T,scene,id,mission){
    const place=mission.place,root=new T.Group(),pi=Math.PI,half=pi/2;
    root.name='site-'+id;
    const rural=['house','street','pump'].includes(place),street=place==='street';
    const home=['flat','kitchen','bath','hall','house'].includes(place);
    const plant=['garage','factory','pump','plant','store','street'].includes(place);
    const tile=['kitchen','bath','lab','shop'].includes(place);
    const wet=place==='bath',server=place==='server';
    let seed=421;
    for(const c of String(id))seed=Math.imul(seed^c.charCodeAt(0),16777619);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=a=>a[Math.floor(rand()*a.length)],tone=(c,s)=>new T.Color(c).multiplyScalar(s);
    const ivory=0xfffaf0,slate=0x30414d,ink=0x19232b,black=0x10161b,metal=0xa8b5bd,gold=0xd6a552,
      brass=0xb88446,orange=0xe58230,red=0xc94b38,blue=0x386fb0,leaf=0x447952,moss=0x8db252,
      sand=0xe4c198,oak=pick([0xc08d5d,0xdaaa73,0xbd8254]),walnut=0x70412b,porcelain=0xe8edeb;
    const accent=pick(plant?[0x236b83,0x37817d,0x566579,0x385b79,0x616d57]:
      [0x476c76,0x758864,0xba7451,0x3c7872,0x536787,0x445848]);
    const wall=pick(home?[0xfff6e3,0xe5e8df,0xe8d9c8]:[0xe9ebe4,0xdadddf,0xe4e1d6]);
    const trim=plant||server?slate:pick([ivory,walnut,slate,accent]),timber=home&&!tile;
    const W=2.76+rand()*.84+(plant?.3:0),D=2.93+rand()*1.34,F=-2.7,H=(plant?3.47:2.86)+rand()*.41;
    const side=rand()<.5?1:-1,variant=pick([0,1,2]),V=T.Vector3;
    const radius=.20,bounds=[-W+radius,W-radius,F+radius,D-radius],obstacles=[];
    function block(x,z){
      return x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3]||
        obstacles.some(b=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]);
    }

    // Одинаковые детали объединены по форме и материалу. На один тип
    // геометрии приходится один буфер, в том числе у мелких деталей.
    const resources=[],keep=a=>{resources.push(a);return a;};
    function texture(w,h,paint){
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      paint(canvas.getContext('2d'),w,h);
      const t=keep(new T.CanvasTexture(canvas));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
      return t;
    }
    const matte=keep(new T.MeshLambertMaterial());
    const shiny=keep(new T.MeshPhongMaterial({specular:0x646973,shininess:42}));
    const glow=(map=null,opacity=1)=>keep(new T.MeshBasicMaterial({map,transparent:opacity<1,opacity,depthWrite:opacity===1}));
    const lit=glow(),lamp=glow(),indicator=glow();
    const wood=keep(new T.MeshLambertMaterial({map:texture(512,128,(g,w,h)=>{
      g.fillStyle='#fffcf6';g.fillRect(0,0,w,h);
      for(let i=0;i<460;i++){
        const x=rand()*w,y=rand()*h;
        g.strokeStyle='rgba(81,51,29,'+(rand()*.2)+')';
        g.beginPath();g.moveTo(x-290,y+rand()*4);g.bezierCurveTo(x,y-3,x+48,y+4,x+325,y);g.stroke();
      }
    })}));
    const noise=keep(new T.MeshLambertMaterial({map:texture(256,256,(g,w,h)=>{
      const img=g.createImageData(w,h);
      for(let i=0;i<img.data.length;i+=4){
        const c=234+rand()*22;img.data[i]=img.data[i+1]=img.data[i+2]=c;img.data[i+3]=255;
      }
      g.putImageData(img,0,0);
    })}));
    noise.map.wrapS=noise.map.wrapT=T.RepeatWrapping;noise.map.repeat.set(3,3);
    const soft=texture(96,96,(g,w)=>{
      const a=g.createRadialGradient(48,48,0,48,48,48);
      for(const [s,v] of [[0,1],[.28,.84],[.56,.41],[.84,.08],[1,0]])a.addColorStop(s,'rgba(255,255,255,'+v+')');
      g.fillStyle=a;g.fillRect(0,0,w,w);
    });
    const occlusion=glow(soft,.56),pool=glow(soft,.23),halo=glow(soft,.7);
    const fade=glow(texture(8,128,(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,0,h);
      for(const [s,v] of [[0,0],[.5,.18],[.85,.56],[1,1]])grad.addColorStop(s,'rgba(255,255,255,'+v+')');
      g.fillStyle=grad;g.fillRect(0,0,w,h);
    }),.42);
    const cube=keep(new T.BoxGeometry()),plane=keep(new T.PlaneGeometry()),sphere=keep(new T.SphereGeometry(1,12,8));
    const cyl=keep(new T.CylinderGeometry(1,1,1,20)),flower=keep(new T.CylinderGeometry(1,.74,1,16));
    const ring=keep(new T.TorusGeometry(.78,.22,10,28)),cone=keep(new T.CylinderGeometry(.5,1,1,16));
    const cushion=keep(new T.BoxGeometry(1,1,1,6,6,6)),a=new V(),b=new V();
    for(let i=0;i<cushion.attributes.position.count;i++){
      a.fromBufferAttribute(cushion.attributes.position,i);
      b.copy(a).clampScalar(-.33,.33);a.sub(b).normalize();
      cushion.attributes.normal.setXYZ(i,a.x,a.y,a.z);
      a.multiplyScalar(.17).add(b);cushion.attributes.position.setXYZ(i,a.x,a.y,a.z);
    }
    const batches=new Map(),euler=new T.Euler(),quat=new T.Quaternion(),m=new T.Matrix4(),up=new V(0,1,0);
    let frame=new T.Matrix4();
    function local(x,y,z,angle,fn){
      const old=frame;
      frame=new T.Matrix4().makeRotationY(angle).setPosition(x,y,z).premultiply(old);
      fn();frame=old;
    }
    function solid(geo,x,y,z,w,h,d,c,mat=matte,r){
      if(r?.isQuaternion)quat.copy(r);else if(r)quat.setFromEuler(euler.set(...r));else quat.identity();
      m.makeRotationFromQuaternion(quat).scale(a.set(w,h,d)).setPosition(x,y,z).premultiply(frame);
      const key=geo.id+'-'+mat.id;
      let batch=batches.get(key);
      if(!batch)batches.set(key,batch={geo,mat,items:[]});
      batch.items.push([m.clone(),c]);
    }
    const box=(...args)=>solid(cube,...args),pad=(...args)=>solid(cushion,...args);
    const ball=(...args)=>solid(sphere,...args);
    const disc=(x,y,z,r,h,c,mat=matte,rot)=>solid(cyl,x,y,z,r,h,r,c,mat,rot);
    const panel=(x,y,z,w,h,c,mat,rot)=>solid(plane,x,y,z,w,h,1,c,mat,rot);
    const floor=[-half,0,0],front=[half,0,0];
    const shade=(x,z,w,d,y=.003)=>panel(x,y,z,w,d,0x121a26,occlusion,floor);
    function rod(p,q,r,c,mat=matte){
      const dir=b.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]),len=dir.length();
      if(len<.0001)return;
      disc((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,r,len,c,mat,quat.setFromUnitVectors(up,dir.normalize()));
    }
    function occupy(x,z,w,d){
      const p=a.set(x-w/2,0,z-d/2).applyMatrix4(frame),q=b.set(x+w/2,0,z+d/2).applyMatrix4(frame);
      obstacles.push([Math.min(p.x,q.x)-radius,Math.max(p.x,q.x)+radius,Math.min(p.z,q.z)-radius,Math.max(p.z,q.z)+radius]);
      shade(x,z,1.66*w,1.8*d);
    }
    function flush(){
      const color=new T.Color();
      for(const {geo,mat,items} of batches.values()){
        const mesh=keep(new T.InstancedMesh(geo,mat,items.length));
        items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(c));});
        mesh.raycast=()=>{};root.add(mesh);
      }
      batches.clear();
    }

    // Полосы контактной тени смягчают углы без отдельной карты теней.
    const L=D-F,Z=(D+F)/2;
    box(0,-.044,Z,2*W,.08,L,plant?0x686b68:0x877b72);
    const plank=timber||place==='school',cols=plank?3:Math.round(2*W/(plant?1.06:.58)),rows=plank?Math.round(L/.17):Math.round(L/(2*W/cols));
    const floorTint=plank?pick([oak,sand,0xbd986f]):plant?0x949b9c:pick([0xb7bbb7,0xd8cdbc,0xb7aba0]);
    for(let i=0;i<rows;i++){
      let x=-W;
      for(let j=0;j<=cols&&x<W-.001;j++){
        const w=Math.min(W-x,2*W/cols*(plank&&j===0?.34+rand()*.65:1));
        const contrasting=tile&&variant===1&&(i+j)%2;
        box(x+w/2,-.01,F+(i+.5)*L/rows,w-.004,.02,L/rows-.004,
          tone(contrasting?accent:floorTint,.87+rand()*.20),plank?wood:noise);x+=w;
      }
    }
    if(plant||server)for(const sign of [-1,1]){
      const x=sign*(1.71+variant*.09);
      box(x,.002,Z,.057,.003,L-.35,plant?gold:0x67a8b8);
      for(let i=0;i<8;i++)box(x+sign*.14,.003,F+.4+i*.52,.184,.004,.046,ivory);
    }
    if(timber||place==='office'){
      const rug=place==='hall'?1.15:2.38;
      box(0,.006,.56,rug,.012,2.4,accent,noise);
      for(const sign of [-1,1]){
        for(const offset of [.08,.12]){
          box(sign*(rug/2-offset),.013,.56,.012,.001,2.27,sand);
          box(0,.013,.56+sign*(1.2-offset),rug-.13,.001,.012,sand);
        }
        for(let i=0;i<20;i++)box((i-9.5)*rug/21,.007,.56+sign*1.225,.014,.006,.06,ivory);
      }
    }
    const band=wet?1.98:plant?1.21:.85+rand()*.32;
    function surround(length,open=false){
      if(!open){
        box(0,H/2,-.056,length,H,.112,wall,noise);
        if(wet||place==='kitchen'){
          const nx=Math.ceil(length/.39),ny=Math.ceil(band/.24);
          for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)box(-length/2+(i+.5)*length/nx,(j+.5)*band/ny,.006,
            length/nx-.005,band/ny-.005,.012,tone(j===ny-1?accent:0xbacdc8,.89+rand()*.12),shiny);
        }else{
          box(0,band/2,.006,length,band,.012,tone(accent,.91),noise);
          if(timber)for(let x=-length/2+.11;x<length/2;x+=.29)box(x,band/2,.016,.028,band,.018,accent);
        }
        box(0,band,.02,length,.047,.045,trim);
        box(0,band+.045,.007,length,.018,.014,plant?gold:ivory);
        box(0,.053,.025,length,.106,.05,trim);
        box(0,H-.051,.046,length,.103,.092,trim);
        panel(0,.278,.053,length,.555,ink,fade);
        panel(0,H-.31,.095,length,.62,ink,fade,[0,0,pi]);
        for(const sign of [-1,1])panel(sign*(length/2-.157),H/2,.05,H,.314,ink,fade,[0,0,sign*half]);
      }else{
        box(0,.14,.006,length,.28,.08,metal);
        for(let i=0;i<3;i++)box(0,.36+i*.31,.01,length,.044,.045,slate);
        for(let x=-length/2+.09;x<length/2;x+=.69)box(x,.5,0,.056,1,.056,slate);
      }
      panel(0,.004,.26,length,.52,ink,fade,[-half,0,pi]);
    }
    // Гладкий центральный фартук не выступает в объём монтажных макетов.
    for(const s of [-1,1])local(s*(W+1.6)/2,0,F,0,()=>surround(W-1.6));
    box(0,H/2,F-.056,3.2,H,.112,wall,noise);
    box(0,.372,F+.011,3.2,.744,.022,accent);
    box(0,H-.051,F+.046,3.2,.103,.092,trim);
    panel(0,H-.31,F+.095,3.2,.62,ink,fade,[0,0,pi]);
    local(0,0,D,pi,()=>surround(2*W,street));
    for(const sign of [-1,1])local(sign*W,0,Z,-sign*half,()=>surround(L,street));
    box(0,H+.051,Z,2*W,.102,L,street?slate:wall,noise);
    const beam=timber?oak:plant?slate:ivory;
    for(let i=0;i<4;i++){
      const z=F+(i+.53)*L/4;
      if(timber||plant||variant===2)box(0,H-.085,z,2*W,.17,.126,beam,timber?wood:matte);
      if(plant){
        box(0,H-.159,z,2*W,.026,.186,metal);
        for(const sign of [-1,1])box(sign*(W-.095),H/2,z,.17,H,.17,slate);
      }
    }
    if(plant||server){
      for(const sign of [-1,1])for(let i=0;i<3;i++)rod([sign*(1.57+i*.18),H-.28,F],[sign*(1.57+i*.18),H-.28,D],
        i===0?.071:.038,[metal,red,accent][i],shiny);
    }
    for(const sign of [-1,1]){
      const z=Z+sign*L*.236,h=H-(timber?.32:.2);
      if(timber){
        rod([0,H,z],[0,h-.19,z],.012,ink);
        solid(cone,0,h-.26,z,.24,.21,.24,accent);
        disc(0,h-.37,z,.222,.019,0xffefd6,lit);
      }else{
        box(0,h,z,1.4,.084,.29,trim);box(0,h-.049,z,1.34,.024,.24,0xfffaeb,lit);
      }
    }

    // Статичная панорама за стеклом. Рама, простенки и подоконник объёмные.
    const scenery=glow(texture(768,384,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,'#83bedb');sky.addColorStop(.63,'#fff6dc');sky.addColorStop(1,'#78917d');
      g.fillStyle=sky;g.fillRect(0,0,w,h);
      g.fillStyle='#fffae8';g.beginPath();g.arc(w*(.22+rand()*.56),96,33,0,2*pi);g.fill();
      for(let j=0;j<2;j++){
        g.fillStyle=j?'#8aa99c':'#b2cace';g.beginPath();g.moveTo(0,h);
        for(let x=0;x<=w+70;x+=70)g.lineTo(x,140+rand()*74+j*49);g.lineTo(w,h);g.fill();
      }
      if(!rural)for(let x=-45;x<w;x+=69){
        const y=95+rand()*143;
        g.fillStyle=pick(['#91a7af','#d8ccbb','#afbdbe']);g.fillRect(x,y,71,h-y);
        g.fillStyle='#81959a';g.fillRect(x,y,16,h-y);
        for(let i=0;i<3;i++)for(let v=y+9;v<h;v+=19){
          g.fillStyle=pick(['#658392','#637d87','#ecdec6']);g.fillRect(x+19+i*17,v,11,12);
        }
      }
      for(let x=-10;x<w+10;x+=41){
        const y=230+rand()*86;
        g.fillStyle='#6b6755';g.fillRect(x,y,7,160);
        for(let j=0;j<92;j++){
          g.fillStyle=pick(['#65896e','#65866d','#91ad73','#4a735e','#b3c58a']);
          g.beginPath();g.arc(x+rand()*77-38,y+rand()*90-55,rand()*17,0,pi*2);g.fill();
        }
      }
      if(street){
        g.fillStyle='#838a88';g.fillRect(0,317,w,67);g.fillStyle='#d9dbcc';g.fillRect(0,326,w,3);
      }
    }));
    function windowFrame(w,h,y){
      box(0,y,.048,w+.16,h+.16,.094,trim);panel(0,y,.097,w,h,ivory,scenery);
      for(const sign of [-1,1]){
        box(sign*(w/2+.013),y,.105,.055,h+.08,.08,ivory);
        box(0,y+sign*(h/2+.015),.105,w+.1,.061,.08,ivory);
      }
      const n=variant===1?4:3;
      for(let i=1;i<n;i++)box(w*(i/n-.5),y,.115,.045,h,.072,ivory);
      box(0,y+h*.196,.115,w,.044,.075,ivory);
      box(0,y-h/2-.066,.133,w+.25,.061,.28,trim);
      if(home&&!wet){
        rod([-w/2-.26,y+h/2+.175,.2],[w/2+.26,y+h/2+.175,.2],.018,brass);
        for(const sign of [-1,1])for(let i=0;i<7;i++)pad(sign*(w/2-.15+i*.053),y-.09,.213+Math.sin(i*2)*.028,
          .089,h+.53,.085,tone(variant===0?ivory:accent,.79+.21*(i%2)),noise);
      }else if(!plant)for(let i=0;i<(wet?17:5);i++)box(0,y+h/2-i*.071,.175,w+.07,.056,.059,ivory,matte,[.16,0,0]);
      // Пятно света не мерцает при движении камеры.
      panel(0,.018,1.3,w*1.6,2.52,0xffedb5,pool,floor);
      if(!wet)for(let i=0;i<n;i++)panel(w*((i+.5)/n-.5),.016,1.33,w/n-.065,1.9,0xfff0cc,pool,floor);
    }
    const sw=pick([1.98,2.23,2.55]),windowZ=Z+(rand()-.5)*.8;
    if(street){
      for(const s of [-1,1])local(W*s,0,Z,-s*half,()=>panel(0,1.96,-.24,L+.56,4.35,ivory,scenery));
      local(0,0,D,pi,()=>panel(0,1.96,-.24,2*W+.56,4.35,ivory,scenery));
    }else{
      local(-side*W,0,windowZ,side*half,()=>windowFrame(sw,plant?1.32:1.55,plant?2.16:1.66));
      if(!server)local(.93*side,0,D,pi,()=>windowFrame(Math.min(2.21,W-.27),1.4,1.67));
      local(-side*(W-1.08),0,D,pi,()=>{
        const color=home?oak:accent;
        box(0,1.113,.04,1.12,2.226,.112,trim);
        box(0,1.06,.104,.976,2.12,.037,color,home?wood:matte);
        if(timber)for(let i=0;i<3;i++)box(0,.42+i*.637,.125,.774,.548,.02,tone(color,1.14),wood);
        else{
          box(0,1.56,.129,.66,.587,.04,metal);
          box(0,1.56,.15,.582,.514,.01,0x69969e,shiny);
          box(0,.182,.129,.966,.25,.016,metal,shiny);
        }
        disc(.39,.99,.14,.054,.03,brass,shiny,front);
        rod([.39,.99,.126],[.39,.99,.203],.02,metal,shiny);
        rod([.39,.99,.203],[.243,.99,.203],.016,metal,shiny);
      });
    }

    // Верстак. Верх точно на 820 мм. Приборы и провода выше столешницы
    // добавляет отдельная сцена, до края можно дойти из любой точки прохода.
    occupy(0,-2.305,3.2,.77);
    const top=tile||server?porcelain:sand,base=timber?walnut:slate;
    box(0,.785,-2.305,3.2,.07,.77,top,top===sand?wood:noise);
    box(0,.766,-1.919,3.193,.012,.005,base);
    box(0,.7,-2.024,3.058,.096,.071,accent);box(0,.299,-2.556,3.008,.073,.059,base);
    for(const s of [-1,1]){
      const x=1.177*s;
      if(s===side||variant===2){
        box(x,.386,-2.325,.653,.727,.621,base);
        for(let j=0;j<4;j++){
          box(x,.137+j*.171,-2.002,.624,.154,.038,tone(accent,1+j*.05));
          box(x,.165+j*.171,-1.965,.267,.022,.035,metal,shiny);
        }
      }else for(const z of [-2.57,-2.024]){
        box(s*1.48,.39,z,.092,.744,.092,base);box(s*1.48,.021,z,.118,.042,.118,ink);
        shade(s*1.48,z,.5,.5);
      }
    }
    const badge=glow(texture(1024,164,(g,w,h)=>{
      g.fillStyle='#253b43';g.fillRect(0,0,w,h);
      g.strokeStyle='#c9d6d1';g.lineWidth=3;g.strokeRect(12,12,w-24,h-24);
      g.fillStyle='#fff9e9';g.textAlign='center';g.textBaseline='middle';
      const text=String(mission.title||'Мастерская').toLocaleUpperCase('ru');
      let size=70;
      do{g.font='600 '+size+'px Arial';size-=2;}while(g.measureText(text).width>w-102&&size>26);
      g.fillText(text,w/2,h/2+3,w-90);
    }));
    box(0,2.441,F+.034,1.49,.253,.066,base);
    panel(0,2.441,F+.068,1.47,.236,ivory,badge);
    for(const sign of [-1,1]){
      disc(sign*.7,2.441,F+.071,.012,.011,metal,shiny,front);
      const x=sign*1.159;
      box(x,2.407,F+.112,.692,.083,.162,base);
      box(x,2.39,F+.148,.641,.049,.11,ivory,lamp);
      panel(x,2.38,F+.208,.953,.305,0xffefb4,halo);
    }
    disc(.753,2.442,F+.053,.029,.079,ink,matte,front);
    disc(.753,2.442,F+.101,.02,.018,ivory,indicator,front);
    const taskLight=new T.PointLight(0xffefd0,0,4.8,1.8);
    taskLight.position.set(0,2.53,-1.48);root.add(taskLight);
    function update(on,fault){
      const active=!!on&&!fault;
      lamp.color.set(active?0xfff5cc:0xb6c1c2);
      indicator.color.set(fault?0xff3529:active?0x37eca7:0x39464d);
      taskLight.intensity=active?1.82:0;halo.opacity=active?.75:0;
    }

    // Мебель располагается относительно своей стены. Детали одного предмета
    // поворачиваются как единое целое, вместе с зоной обхода и контактной тенью.
    const palette=[accent,orange,slate,red,ivory,blue,oak,metal,leaf];
    function pot(x,y,z,k){
      shade(x,z,k*.51,k*.43,y+.003);
      solid(flower,x,y+.095*k,z,.118*k,.19*k,.118*k,pick([ivory,0xc67143,accent]));
      disc(x,y+.19*k,z,.106*k,.014*k,walnut);
      for(let j=0;j<16;j++){
        const angle=j*2.4,r=k*(.07+rand()*.17),h=k*(.33+rand()*.26);
        const u=x+r*Math.sin(angle),v=z+r*Math.cos(angle);
        rod([x,y+k*.17,z],[u,y+h,v],.005*k,leaf);
        ball(u,y+h,v,.05*k,.132*k,.021*k,pick([leaf,moss,0x255b43]),matte,[.89,angle,0,'YXZ']);
      }
    }
    function books(x,y,z,n){
      for(let i=0;i<n;i++){
        const h=.196+rand()*.098;
        box(x+i*.049,y+h/2,z,.046,h,.18,pick(palette));
        box(x+i*.049,y+h*.72,z+.091,.034,.035,.002,sand);
      }
    }
    function crate(x,y,z,w,h,d){
      box(x,y+h/2,z,w,h,d,pick([oak,sand,0xbd915d]),noise);
      box(x,y+h/2,z+.001,.05,h+.002,d+.003,0xad7b48);
      box(x-w*.274,y+h*.68,z+d/2+.003,w*.25,h*.29,.005,ivory);
      for(let j=0;j<5;j++)box(x-w*(.361-.04*j),y+h*.69,z+d/2+.007,.006,h*.139,.002,ink);
    }
    function shelving(width=1,boxes=false){
      const w=width,d=boxes?.58:.38,n=boxes?4:5,dy=boxes?.482:.38;
      occupy(0,d/2+.068,w,d);
      box(0,1.06,.062,w,2.06,.05,boxes?slate:walnut);
      for(const s of [-1,1])for(const z of [.11,d+.06])box(s*(w/2-.023),1.04,z,.044,2.08,.044,boxes?accent:oak);
      for(let j=0;j<=n;j++){
        const y=.126+j*dy;
        box(0,y,d/2+.071,w,.039,d,boxes?metal:oak,boxes?shiny:wood);
        if(j===n)continue;
        if(boxes)for(const s of [-1,1])crate(s*w*.235,y+.02,.11+d/2,w*.431,.266+rand()*.146,d*.83);
        else if(j===n-1||j===1){
          pot(-w*.26,y+.02,d*.67,.449);books(.028,y+.02,.28,Math.floor(w*7));
        }else books(-w*.41,y+.019,.28,Math.floor(w*(10+rand()*6)));
      }
    }
    function cabinet(w,h,d,c,drawers=3){
      occupy(0,.072+d/2,w,d);
      box(0,h/2,.073+d/2,w,h,d,slate);
      for(let i=0;i<drawers;i++){
        const y=(i+.5)*h/drawers;
        box(0,y,d+.084,w-.024,h/drawers-.022,.04,c,c===oak?wood:matte);
        box(0,y+h/drawers*.23,d+.124,w*.36,.022,.04,metal,shiny);
      }
      box(0,h-.024,.082+d/2,w+.038,.048,d+.085,home?oak:metal,home?wood:shiny);
    }
    function stool(x,z,width,back=true){
      occupy(x,z,width,width);
      for(const s of [-1,1])for(const t of [-1,1])
        rod([x+s*width*.46,0,z+t*width*.46],[x+s*width*.35,.434,z+t*width*.35],.019,slate);
      pad(x,.453,z,width,.079,width,accent);
      if(back){
        for(const s of [-1,1])rod([x+s*width*.35,.433,z+width*.38],[x+s*width*.35,.828,z+width*.51],.016,slate);
        pad(x,.805,z+width*.47,width,.267,.059,accent);
      }
    }
    function desk(w,screen){
      occupy(0,.437,w,.737);
      for(const x of [-w*.455,w*.455])for(const z of [.117,.753])box(x,.372,z,.053,.744,.053,slate);
      box(0,.741,.436,w,.054,.733,oak,wood);
      if(screen){
        box(0,.786,.32,.334,.036,.241,ink);box(0,.897,.286,.066,.213,.066,ink);
        box(0,1.106,.302,.71,.416,.047,ink);box(0,1.11,.328,.676,.367,.009,0x253951,lit);
        for(let j=0;j<9;j++){
          const length=.137+rand()*.403;
          box(-.286+length/2,1.24-j*.031,.334,length,.009,.005,j%3?0x8bd8c8:0xffd798,lit);
        }
        box(-.045,.782,.623,.425,.025,.146,slate);pad(.224,.787,.621,.07,.044,.104,ink);
        if(w>1.3)pot(-w*.384,.769,.351,.647);
      }else{
        box(-.221,.783,.535,.261,.029,.205,blue);box(-.221,.799,.535,.233,.003,.195,ivory);
        rod([.112,.775,.47],[.268,.775,.519],.006,red);
      }
      stool(0,1.042,.437);
    }

    function sofa(){
      occupy(0,.543,2.236,.962);
      for(const x of [-.979,.979])for(const z of [.206,.832])box(x,.09,z,.092,.18,.092,walnut);
      pad(0,.267,.518,2.179,.256,.865,accent,noise);
      for(const x of [-1,1]){
        pad(x,.442,.539,.228,.56,.952,accent,noise);
        pad(x*.444,.453,.615,.868,.178,.723,tone(accent,1.21),noise);
        pad(x*.444,.664,.24,.892,.812,.28,tone(accent,1.15),noise,[-.134,0,0]);
        pad(x*.691,.693,.542,.453,.444,.157,x<0?sand:orange,noise,[-.26,x*.36,x*.19]);
      }
    }
    function picture(x,y,w,h){
      box(x,y,.111,w+.099,h+.095,.074,trim);
      panel(x,y,.153,w,h,ivory,scenery);
    }
    function clock(x,y){
      disc(x,y,.092,.226,.083,slate,matte,front);disc(x,y,.138,.204,.014,ivory,matte,front);
      for(let j=0;j<12;j++){
        const a=j*pi/6;
        box(x+.174*Math.cos(a),y+.174*Math.sin(a),.149,.028,.009,.006,ink,matte,[0,0,a]);
      }
      rod([x,y,.161],[x-.091,y+.051,.161],.009,ink);rod([x,y,.16],[x+.075,y+.127,.16],.007,ink);
      disc(x,y,.17,.016,.026,red,matte,front);
    }
    function floorLamp(){
      occupy(0,.382,.42,.42);
      disc(0,.026,.38,.213,.052,slate);disc(0,.833,.38,.018,1.615,brass,shiny);
      solid(cone,0,1.591,.38,.28,.317,.28,0xffddb5,lit);
      panel(0,1.54,.071,1.56,1.49,0xffc674,pool);
    }
    function kitchen(){
      cabinet(2.42,.911,.619,accent,1);
      for(const i of [-1,0,1]){
        const x=i*.796;
        box(x,.465,.731,.78,.785,.033,porcelain);box(x+.289,.621,.764,.024,.295,.042,slate);
        box(x,1.872,.237,.786,.711,.405,oak,wood);
        box(x,1.875,.452,.761,.683,.032,ivory);box(x,1.589,.481,.21,.022,.03,slate);
      }
      box(-.67,.918,.371,.583,.016,.383,metal,shiny);pad(-.67,.92,.371,.497,.022,.326,slate);
      rod([-.67,.914,.159],[-.67,1.248,.159],.023,metal,shiny);
      rod([-.67,1.248,.159],[-.67,1.248,.36],.021,metal,shiny);
      rod([-.67,1.248,.36],[-.67,1.199,.36],.021,metal,shiny);
      box(.676,.92,.391,.654,.018,.531,ink);
      for(const x of [.533,.827])for(const z of [.263,.523])disc(x,.932,z,.097,.012,slate);
      disc(.531,1.01,.26,.109,.147,metal,shiny);disc(.531,1.09,.26,.119,.022,slate);
      disc(.531,1.12,.26,.032,.039,ink);
      pot(-.068,.912,.324,.681);
    }
    function fridge(){
      occupy(0,.466,.726,.749);
      pad(0,1.008,.416,.732,1.969,.735,metal,shiny);
      for(const [h,y] of [[.622,.359],[1.274,1.322]]){
        pad(0,y,.787,.727,h,.116,porcelain,shiny);
        box(-.292,y,.873,.031,.361,.048,slate);
      }
      for(let i=0;i<4;i++)box(.148+rand()*.1,1.172+i*.15,.849,.092,.069,.012,pick(palette),matte,[0,0,rand()-.5]);
    }
    function washer(){
      cabinet(.737,.901,.65,ivory,1);
      box(0,.56,.769,.695,.545,.03,ivory);
      disc(0,.428,.784,.268,.096,slate,shiny,front);
      disc(0,.428,.841,.235,.058,metal,shiny,front);disc(0,.428,.882,.195,.026,0x354c56,shiny,front);
      box(.135,.788,.808,.333,.105,.032,ink);disc(-.161,.793,.817,.063,.071,metal,shiny,front);
      for(let j=0;j<3;j++)pad(.074,.958+j*.107,.442,.454,.105,.374,j===1?accent:ivory,noise);
    }
    function bath(){
      cabinet(1.34,.819,.539,accent,2);
      pad(0,.909,.403,.699,.178,.409,ivory,shiny);pad(0,.998,.404,.58,.009,.301,0xb5c6cb,shiny);
      rod([0,.824,.161],[0,1.169,.161],.018,metal,shiny);rod([0,1.169,.161],[0,1.169,.331],.018,metal,shiny);
      disc(0,1.732,.097,.506,.063,ivory,lit,front);disc(0,1.732,.139,.474,.025,0xaabdc7,shiny,front);
      for(const x of [-.53,-.431,.458]){
        disc(x,.909,.269,.045,.18,pick([accent,ivory,blue]));disc(x,1.014,.269,.024,.031,metal);
      }
    }
    function boiler(){
      disc(0,1.665,.372,.313,.951,ivory,shiny);
      for(const s of [-1,1]){
        ball(0,1.665+s*.474,.372,.312,.093,.312,ivory,shiny);
        disc(.114*s,.622,.292,.024,1.244,metal,shiny);disc(.114*s,1.059,.292,.036,.093,s===1?red:blue);
      }
      disc(0,1.73,.69,.059,.029,slate,shiny,front);
      occupy(0,.348,.67,.637);
    }
    function elevator(){
      occupy(0,.132,1.687,.228);
      box(0,1.168,.101,1.712,2.34,.203,slate);
      for(const s of [-1,1])box(s*.357,1.052,.216,.691,2.103,.04,metal,shiny);
      box(0,2.215,.218,.36,.15,.035,ink);
      for(let i=0;i<2;i++)box((i-.5)*.069,2.218,.243,.092,.025,.02,moss,lit,[0,0,i?-.66:.66]);
      box(1.013,1.2,.063,.145,.318,.098,metal,shiny);
      for(const y of [1.14,1.26])disc(1.013,y,.116,.034,.023,ink,matte,front);
    }
    function steps(){
      occupy(0,.572,2.6,1.055);
      for(let i=0;i<10;i++){
        const x=(i-4.5)*.257,h=.17*(i+1);
        box(x,h/2,.586,.26,h,1.041,wall,noise);box(x,h,.589,.278,.043,1.057,metal);
        box(x,h+.418,1.087,.026,.815,.026,slate);
      }
      rod([-1.265,.929,1.086],[1.21,2.566,1.086],.037,oak);
      box(1.286,1.665,.04,.031,H,.061,slate);
    }
    function rack(){
      occupy(0,.519,.827,.894);
      box(0,1.113,.507,.819,2.22,.868,slate);box(0,1.113,.949,.754,2.154,.025,ink);
      for(let i=0;i<16;i++){
        const y=.161+i*.125;
        box(0,y,.969,.681,.095,.041,i%4===0?metal:0x344551);
        for(let j=0;j<6;j++)box(-.259+j*.056,y,.993,.037,.061,.012,black);
        for(let j=0;j<4;j++)box(.213+j*.023,y,1,.012,.014,.017,pick([moss,blue,orange]),lit);
        if(i%4===0)for(const s of [-1,1]){
          const x=s*.133;
          rod([x,y,1],[x,y-.091,1.096],.009,s===1?blue:gold);
          rod([x,y-.091,1.096],[s*.318,y-.301,1],.009,s===1?blue:gold);
        }
      }
      box(-.288,2.185,.952,.129,.034,.016,ivory);
    }
    function reel(x,y,z,k){
      const size=.32*k;
      for(const s of [-1,1])disc(x,y,z+s*.143*k,size,.037*k,oak,wood,front);
      disc(x,y,z,.249*k,.273*k,ink,matte,front);
      disc(x,y,z+.168*k,.072*k,.02*k,walnut,matte,front);
      for(let j=0;j<5;j++)disc(x+Math.cos(j*2.51)*size*.691,y+Math.sin(j*2.51)*size*.691,z+.17*k,.016*k,.012*k,metal,shiny,front);
    }
    function tires(){
      occupy(0,.517,.761,.797);
      for(let i=0;i<4;i++){
        const y=.112+i*.221;
        solid(ring,0,y,.522,.343,.343,.518,black,matte,front);
        for(const s of [-1,0,1])disc(0,y+s*.049,.522,.336,.037,ink);
      }
      solid(ring,0,1.245,.412,.362,.362,.512,black);
      disc(0,1.245,.412,.215,.218,metal,shiny,front);
      disc(0,1.245,.524,.096,.021,slate,shiny,front);
      for(let i=0;i<6;i++)disc(.151*Math.cos(i*pi/3),1.245+.151*Math.sin(i*pi/3),.528,.04,.028,ink,matte,front);
    }
    function workshop(){
      cabinet(2.144,.925,.617,place==='garage'?red:accent,4);
      box(0,1.544,.075,2.125,1.067,.095,slate);
      for(let j=0;j<5;j++)box(0,1.113+j*.212,.127,2.063,.028,.034,metal);
      for(let j=0;j<10;j++){
        const x=(j-4.5)*.196,y=1.778-(j%3)*.033;
        rod([x,y,.176],[x,y-.362,.176],.019,metal,shiny);
        if(j<5){
          solid(ring,x,y,.177,.056,.056,.079,metal,shiny);
          pad(x,y-.366,.176,.059,.088,.055,metal);
        }else pad(x,y-.312,.176,.067,.196,.081,j%2?red:orange);
      }
      for(let i=0;i<3;i++){
        const x=-.74+i*.154;
        disc(x,1.052,.464,.056,.251,pick(palette));disc(x,1.195,.464,.053,.045,ink);
      }
      reel(.635,1.111,.363,.574);
    }
    function valve(x,y,z){
      disc(x,y,z,.104,.176,metal,shiny,front);
      solid(ring,x,y,z+.12,.142,.142,.049,red);
      for(const angle of [0,pi/3,2*pi/3])box(x,y,z+.12,.224,.017,.024,red,matte,[0,0,angle]);
    }
    function tank(){
      occupy(0,.548,.887,.92);
      disc(0,1.197,.528,.394,1.836,accent,shiny);
      for(const s of [-1,1]){
        ball(0,1.197+s*.917,.528,.394,.174,.394,accent,shiny);
        disc(0,1.197+s*.759,.528,.405,.055,metal,shiny);
        disc(.255*s,.165,.522,.046,.33,metal,shiny);
      }
      disc(0,1.59,.929,.116,.104,slate,matte,front);disc(0,1.59,.987,.092,.021,ivory,matte,front);
      rod([0,1.59,1.009],[.061,1.636,1.009],.007,red);valve(0,.873,.94);
      disc(0,(H+2.18)/2,.528,.071,H-2.18,metal,shiny);
    }
    function pump(){
      occupy(0,.622,2.12,1.124);
      box(0,.112,.665,2.11,.224,.99,metal,noise);box(0,.268,.665,1.715,.091,.68,ink);
      for(const s of [-1,1]){
        const x=s*.831;
        disc(x,H/2,.28,.081,H,s===1?red:blue,shiny);
        for(let j=0;j<5;j++)disc(x,.67+j*.589,.28,.103,.071,metal,shiny);
        valve(x,1.382,.402);
        rod([x,.69,.28],[x,.69,.718],.084,metal);rod([x,.69,.718],[0,.69,.718],.096,metal);
      }
      rod([-.398,.655,.726],[.53,.655,.726],.324,accent,shiny);
      for(let i=0;i<11;i++)rod([-.423+i*.084,.655,.726],[-.393+i*.084,.655,.726],.345,accent);
      box(.078,1.042,.726,.267,.136,.261,slate);
      for(let j=0;j<2;j++)disc(-.544+j*1.178,.655,.726,.19,.132,metal,shiny,[0,0,half]);
    }
    function machine(){
      cabinet(2.03,.86,.784,accent,2);
      for(const s of [-1,1]){
        box(.839*s,1.414,.347,.124,1.1,.138,metal,shiny);box(.839*s,1.137,.771,.188,.538,.225,accent);
        disc(.839*s,1.111,.91,.089,.092,ink,matte,front);
      }
      box(0,1.894,.403,1.917,.238,.411,accent);box(0,1.848,.626,1.8,.063,.041,gold);
      box(.09,1.691,.457,.357,.562,.42,metal);disc(.09,1.32,.481,.069,.224,ink);
      for(let j=0;j<10;j++)rod([-.681,1.01,.196+j*.066],[.681,1.01,.196+j*.066],.03,metal,shiny);
      crate(-.39,1.049,.493,.472,.392,.413);
    }
    function lab(){
      cabinet(2.111,.917,.665,porcelain,3);
      for(const x of [-.672,.047]){
        pad(x,1.125,.391,.643,.409,.426,metal);
        box(x-.071,1.13,.606,.393,.292,.016,ink);
        for(let j=0;j<25;j++)rod([x-.25+j*.014,1.133+.074*Math.sin(j*.55),.619],
          [x-.236+j*.014,1.133+.074*Math.sin((j+1)*.55),.619],.006,moss,lit);
        for(const y of [1.039,1.203])disc(x+.206,y,.619,.054,.072,slate,shiny,front);
      }
      for(let j=0;j<5;j++)disc(.701,1.038+j*.22,.43,.143,.178,j%2?blue:metal,shiny);
      disc(.701,1.473,.43,.052,1.123,slate);
      box(0,1.512,.086,2.01,.071,.104,accent);box(0,1.839,.086,2.01,.071,.104,accent);
    }
    function school(){
      box(0,1.691,.078,2.486,1.159,.098,oak,wood);
      box(0,1.691,.134,2.401,1.074,.039,0x244d45);
      box(0,1.149,.179,2.403,.044,.194,metal);
      for(let j=0;j<50;j++)rod([-1+j*.039,1.746+.217*Math.sin(j*.309),.161],
        [-.961+j*.039,1.746+.217*Math.sin((j+1)*.309),.161],.008,ivory);
      rod([-1.084,1.746,.164],[1.086,1.746,.164],.005,ivory);
      rod([-.623,1.317,.164],[-.623,2.106,.164],.005,ivory);
      desk(1.418,false);
    }
    function gate(){
      occupy(0,.392,2.143,.544);
      box(-.703,.531,.39,.39,1.062,.366,orange);box(-.703,1.055,.39,.394,.14,.369,slate);
      box(.183,1,.641,1.907,.127,.097,ivory);
      for(let i=0;i<6;i++)box(-.583+i*.318,1,.698,.123,.119,.02,red);
      disc(-.706,1,.736,.106,.045,slate,matte,front);
      for(const x of [-1.22,1.279]){
        disc(x,.47,.424,.092,.939,slate);disc(x,.844,.424,.097,.091,gold);
      }
    }

    function fan(){
      box(0,1.774,.14,.849,.859,.16,metal);disc(0,1.779,.245,.391,.068,ink,matte,front);
      for(let j=0;j<6;j++){
        const a=j*pi/3;
        pad(Math.cos(a)*.207,1.779+Math.sin(a)*.207,.286,.297,.124,.038,metal,shiny,[0,0,a+.31]);
      }
      disc(0,1.779,.309,.092,.084,slate,matte,front);
      for(let j=0;j<10;j++)box(0,1.44+j*.074,.365,.779,.012,.014,slate);
    }
    function spools(){
      occupy(0,.499,.86,.873);
      reel(0,.364,.534,1.13);
      box(0,.793,.477,.894,.054,.831,oak,wood);
      for(const s of [-1,1])box(s*.418,.391,.323,.063,.788,.409,slate);
      for(let i=0;i<5;i++){
        const x=(i-2)*.154;
        disc(x,.93,.43,.059,.212,pick([red,blue,orange,slate,leaf]));
        for(const y of [.839,1.038])disc(x,y,.43,.069,.021,ink);
      }
    }
    function flowers(){
      occupy(0,.412,.561,.641);pot(0,0,.42,2.1+rand()*.63);
    }
    function files(){
      cabinet(.846,.993,.517,variant===2?oak:accent,4);
      books(-.328,.994,.326,7);pot(.187,.994,.396,.848);
    }
    function vent(){
      if(plant||server){spools();fan();}
      else{files();clock(0,2.026);}
    }
    function stacks(){
      for(const x of [-.85,0,.85])local(x,0,0,0,()=>shelving(.833,true));
    }
    function desks(){desk(1.7,true);clock(-.35,2.127);}
    function lounge(){sofa();picture(0,1.817,1.33,.68);}
    function corner(){
      cabinet(.82,.88,.573,accent,2);
      for(let i=0;i<3;i++)disc(-.223+i*.174,1.017,.248,.069,.265,pick([sand,ivory,red]));
      ball(.143,1.027,.466,.144,.158,.144,metal,shiny);disc(.143,1.178,.466,.053,.034,slate);
      solid(ring,.259,1.051,.466,.114,.114,.072,ink);
      rod([.069,1.047,.466],[-.066,1.169,.466],.029,metal,shiny);
      clock(0,1.975);
    }
    const bookshelves=()=>shelving(.874),stock=()=>shelving(.89,true);
    const lesson=mission.title||'';
    const choose=(...choices)=>choices[variant%choices.length];
    // Два объекта обрамляют стол, третий образует рабочую зону у боковой стены.
    const areas={
      flat:[choose(flowers,bookshelves,files),choose(floorLamp,flowers,floorLamp),/стол/.test(lesson)?desks:lounge],
      house:[bookshelves,choose(floorLamp,files,flowers),/кабинет/.test(lesson)?desks:lounge],
      hall:[files,choose(bookshelves,flowers,flowers),/Лестниц/.test(lesson)?steps:elevator],
      kitchen:[fridge,corner,kitchen],
      bath:[washer,boiler,/Прачечная/.test(lesson)?()=>{bath();local(-1.105,0,0,0,washer);}:bath],
      garage:[tires,/мойка/.test(lesson)?tank:choose(spools,stock,vent),workshop],
      street:[flowers,choose(vent,spools,stock),gate],
      shop:[spools,choose(bookshelves,stock,vent),workshop],
      factory:[choose(stock,tank,spools),vent,machine],
      pump:[tank,choose(tank,vent,stock),pump],
      server:[rack,rack,()=>{for(const x of [-.885,0,.885])local(x,0,0,0,rack);}],
      office:[files,choose(bookshelves,flowers,floorLamp),desks],
      school:[bookshelves,choose(vent,bookshelves,flowers),school],
      lab:[choose(bookshelves,files,spools),vent,lab],
      plant:[choose(tank,stock,rack),/галере/.test(lesson)?spools:vent,/компрессор/.test(lesson)?pump:machine],
      store:[stock,spools,stacks]
    };
    const [left,right,feature]=areas[place]||areas.shop;
    const inset=1.625+(W-1.625)*.45;
    local(-side*inset,0,F,0,left);local(side*inset,0,F,0,right);
    local(side*W,0,Z+(variant-1)*.416,-side*half,feature);
    if(server)local(side*1.14,0,D,pi,()=>{cabinet(1.639,.874,.531,metal,4);fan();});
    if(street){
      for(const s of [-1,1])local(s*(W-.854),0,D-.181,pi,flowers);
    }else{
      // Вторая зона у окна. Ширина прохода сохраняется и в самой узкой комнате.
      local(-side*W,0,windowZ,side*half,()=>{
        if(home||place==='school'||place==='office'){
          occupy(0,.24,1.331,.345);
          box(0,.456,.211,1.283,.54,.138,metal);
          for(let i=0;i<17;i++)pad((i-8)*.076,.456,.269,.06,.584,.112,porcelain);
          pot(-.467,.85,.165,.586);
        }else if(place==='store')desk(1.424,true);
        else if(plant||place==='shop')cabinet(1.83,.872,.594,slate,4);
        else if(!wet)stool(0,.484,.411,false);
      });
      if(!server){
        const z=D-.4;
        local(side*W,0,z,-side*half,plant||place==='shop'?spools:flowers);
      }
    }
    flush();update(false,false);scene.add(root);
    function dispose(){
      root.removeFromParent();
      for(const r of resources){
        r.dispose();
        if(r.isCanvasTexture)r.image.width=r.image.height=1;
      }
      resources.length=0;root.clear();
    }
    return {dispose,bounds,block,update,obstacles};
  };
})(window.SHK);
