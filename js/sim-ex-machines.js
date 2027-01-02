/* Учебные разрезы машин. Единицы и точки крепления взяты с каждого
   исходного макета. Цветовая метка на лопасти и риска на муфте остаются
   на исходной оси. Собственного таймера, цифр и новых органов управления нет. */
(function(){
  'use strict';
  const S=window.SHK, tau=Math.PI*2, both=[-1,1];
  const iron=0x465964, seat=0x2a3d47, deep=0x12262e, nickel=0xb9c6c8,
        steel=0x889da7, edge=0xd6dfdb, paint=0x216d70, dark=0x195055,
        cast=0x32908b, bronze=0xc99046, blue=0x2868af, navy=0x1d4e7b;
  const plus=(p,q)=>p.map((s,i)=>s+q[i]), times=(p,k)=>p.map(s=>s*k);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const unit=p=>times(p,1/Math.hypot(...p));
  const radial=(r,a,h=0)=>[r*Math.cos(a),r*Math.sin(a),h];
  const each=(n,fn,offset=0)=>{for(let i=0;i<n;i++)fn(offset+tau*i/n,i);};
  // Локальные плоскости XY, YZ и ZX. Положительные оси образуют правую тройку.
  const basis={x:[[0,1,0],[0,0,1],[1,0,0]],y:[[0,0,1],[1,0,0],[0,1,0]],
               z:[[1,0,0],[0,1,0],[0,0,1]]};
  const place=(p,[u,v,w])=>(x,y,z)=>[
    p[0]+x*u[0]+y*v[0]+z*w[0],p[1]+x*u[1]+y*v[1]+z*w[1],p[2]+x*u[2]+y*v[2]+z*w[2]];

  // По одной сетке на материал в пределах неподвижной или подвижной детали.
  // Вершины окружностей общие, торцы и фаски имеют отдельные нормали.
  function tools(T){
    const stocks=new Map();
    let stock;
    function on(parent){
      if(!stocks.has(parent))stocks.set(parent,new Map());
      stock=stocks.get(parent);
    }
    function paintWith(c){
      if(!stock.has(c))stock.set(c,{xyz:[],tri:[]});
      return stock.get(c);
    }
    function face(c,pts){
      const {xyz,tri}=paintWith(c),k=xyz.length/3;
      for(const p of pts)xyz.push(...p);
      for(let i=2;i<pts.length;i++)tri.push(k,k+i-1,k+i);
    }
    function skin(c,rings,open=false){
      const {xyz,tri}=paintWith(c),n=rings[0].length;
      let k=xyz.length/3;
      for(let j=0;j<rings.length;j++,k+=n){
        for(const p of rings[j])xyz.push(...p);
        if(!j)continue;
        for(let i=0;i<n-(open?1:0);i++){
          const a=k+i,b=k+(i+1)%n;
          tri.push(a-n,b-n,b,a-n,b,a);
        }
      }
    }
    function turned(c,p,axis,profile,n=32,start=0,arc=tau){
      const at=place(p,basis[axis]),open=arc!==tau;
      const rings=profile.map(([r,h])=>Array.from({length:open?n+1:n},
        (_,i)=>at(...radial(r,start+i*arc/n,h))));
      for(let j=0;j<rings.length;j++){
        const a=rings[j],b=rings[(j+1)%rings.length];
        if(n===6)for(let i=0;i<n;i++)face(c,[a[i],a[(i+1)%n],b[(i+1)%n],b[i]]);
        else skin(c,[a,b],open);
      }
      if(open){
        face(c,rings.map(r=>r[0]));face(c,rings.map(r=>r[n]).reverse());
      }
    }
    function collar(c,p,axis,inner,outer,depth,n=32,bevel=0){
      const h=depth/2,r=outer,b=bevel;
      turned(c,p,axis,b?[[r-b,-h],[r,b-h],[r,h-b],[r-b,h],[inner,h],[inner,-h]]:
        [[r,-h],[r,h],[inner,h],[inner,-h]],n);
    }
    function bar(c,a,b,r,n=7){
      const v=b.map((x,i)=>x-a[i]),w=unit(v);
      const u=unit(cross(Math.abs(w[2])>.94?[1,0,0]:[0,0,1],w));
      const section=p=>{
        const at=place(p,[u,cross(w,u),w]);
        return Array.from({length:n},(_,i)=>at(...radial(r,i*tau/n)));
      };
      const first=section(a),last=section(b);
      skin(c,[first,last]);face(c,first.reverse());face(c,last);
    }
    function block(c,p,w,h,d,angle=0,axis='z',bevel=0){
      const at=place(p,basis[axis]),u=Math.cos(angle),v=Math.sin(angle);
      const rect=(q,z)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
        const x=i*(w*.5-q),y=j*(h*.5-q);
        return at(x*u-y*v,x*v+y*u,z);
      });
      const rings=[rect(0,-d*.5),rect(0,d*.5-bevel)];
      if(bevel)rings.push(rect(bevel,d*.5));
      for(let j=1;j<rings.length;j++){
        const a=rings[j-1],b=rings[j];
        for(let i=0;i<4;i++)face(c,[a[i],a[(i+1)%4],b[(i+1)%4],b[i]]);
      }
      face(c,rings[0].reverse());face(c,rings[rings.length-1]);
    }
    function bolt(p,axis,r,sign=1){
      const at=place(p,basis[axis]),h=sign*r;
      collar(iron,at(0,0,h*.08),axis,.57*r,1.3*r,.25*r,12);
      collar(nickel,at(0,0,h*.46),axis,.45*r,r,.66*r,6,.1*r);
      // Тёмная лунка шестигранника, дно утоплено за фаской.
      face(deep,Array.from({length:6},(_,i)=>at(...radial(.48*r,sign*i*tau/6,h*.55))));
    }
    function flange(p,axis,r,inner,depth,n=6,s=1){
      const at=place(p,basis[axis]),h=depth*.5;
      collar(iron,p,axis,inner,r,depth,32,Math.min(.78,h*.42));
      collar(steel,at(0,0,s*h),axis,inner,r*.73,.72);
      each(n,a=>bolt(at(...radial(.854*r,a,s*h)),axis,.088*r,s),Math.PI/n);
    }
    function finish(){
      for(const [parent,layers] of stocks)for(const [color,{xyz,tri}] of layers){
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        geometry.setIndex(tri);geometry.computeVertexNormals();
        const metal=[nickel,steel,edge,iron,bronze].includes(color);
        const m=new T.MeshStandardMaterial({color,roughness:metal ? .39 : .57,metalness:metal ? .45 : .1});
        const mesh=new T.Mesh(geometry,m);
        mesh.castShadow=mesh.receiveShadow=true;
        mesh.name='Детали механизма';
        parent.add(mesh);
      }
    }
    return {on,face,skin,turned,collar,block,bar,bolt,flange,finish};
  }

  // Сечения от корня до скруглённого конца. К концу уменьшаются угол
  // установки и толщина. Хорда изогнута, передняя кромка закруглена.
  function blades(t,p,axis,n,hub,tip,width,lift,sweep,color,mark){
    const at=place(p,basis[axis]);
    each(n,(a,i)=>{
      const c=!i&&mark?mark:color, rings=[];
      for(const f of [0,.08,.23,.43,.66,.82,.92,.975,1]){
        const chord=width*(.43+.64*Math.sin(f*2.08))*(1-.4*Math.pow(f,14));
        const r=hub+(tip-hub)*f,ang=a+sweep*(f*f*.68+f*.32);
        rings.push(Array.from({length:14},(_,j)=>{
          const v=j*tau/14,u=Math.cos(v);
          const h=lift*((.81-.44*f)*u+.17*(1-u*u)+(.17-.08*f)*Math.sin(v));
          // Полярная развёртка удерживает законцовки в пределах диффузора.
          return at(...radial(r,ang+u*chord/r,h));
        }));
      }
      t.skin(c,rings);
      const end=rings[rings.length-1],cap=at(...radial(tip+.12,a+sweep,0));
      for(let i=0;i<end.length;i++)t.face(c,[cap,end[i],end[(i+1)%end.length]]);
    },Math.PI*.5);
  }

  function fan(t,{housing,carrier,rotor,small}){
    const {on,collar,block,bolt,bar}=t;
    const x=small?0:-98,z=small?8:59,seatZ=small?1:35.5;
    const r=small?53:83,h=small?14:20,rim=small?14.8:71;
    on(housing);
    collar(seat,[x,0,small?5.4:46],'z',r-5,r+1,small?4:3.4,48,.65);
    for(const s of both){
      if(small||s>0)for(let j=-4;j<=4;j++){
        const px=x+s*(small?59.5:94.5);
        block(deep,[px,j*(small?8:12),small?-11:-8],.7,small?3:5,small?13:43);
      }
      if(!small)for(const j of both)bolt([x+s*82,j*82,seatZ],'z',4.9);
    }
    on(rotor);
    blades(t,[0,0,0],'z',small?5:7,h-1,small?46.5:76,small?14.1:18.3,
      small?4.1:10,.49,0x29968e);
    collar(dark,[0,0,small?1:0],'z',h-1,h+1.25,small?8:15,32,.8);
    collar(iron,[0,0,small?8.5:13],'z',h*.52,h*.89,1.5,32,.44);
    if(!small)each(3,a=>bolt(radial(2+h*.63,a,13.7),'z',1.64));
    // У большой вытяжки решётка уходит вперёд вместе со съёмной
    // секцией, оставаясь на её неподвижной раме, вне вращающегося узла.
    on(carrier);
    const radii=small?[17,34,52]:[24,43,61,81],wire=small ? .59 : .84;
    for(const k of radii)collar(k===radii[radii.length-1]?nickel:steel,[x,0,rim],'z',
      k-wire,k+wire,small?1.26:1.75,48);
    each(4,a=>{
      const at=(d,b,u)=>plus([x,0,0],radial(d,b,u));
      const base=small?49:81;
      const back=at(base*Math.SQRT2,a,seatZ);
      const front=at(r-2,a,rim-.65);
      on(housing);
      bar(iron,back,front,small?1.8:2.9);
      on(carrier);
      bar(steel,front,at(radii[0],a+.24,rim-.65),small ? .75 : 1.24);
      bolt(front,'z',small?1.8:3.1);
    },tau/8);
  }

  function impeller(t,{housing,rotor}){
    const {on,bar,bolt,collar,skin,face}=t;
    on(rotor);
    // У рабочего колеса насоса поток ограничен загнутыми рёбрами.
    // Угол лопатки меняется по радиусу. Ступица неподвижна относительно рёбер.
    each(6,a=>{
      const ribs=[];
      for(let j=0;j<=9;j++){
        const f=j/9,r=7.6+27.1*f,theta=a+.87*f*f+.17*f;
        const w=(2.55-f*.58)/r;
        ribs.push([[theta-w,-3.15],[theta+w,-3.15],[theta+w,3.2],[theta-w,3.2]]
          .map(([b,z])=>radial(r,b,z)));
      }
      for(let i=0;i<4;i++)skin(i===2?edge:steel,ribs.map(r=>[r[i],r[(i+1)%4]]),true);
      face(nickel,ribs[9]);
    });
    collar(iron,[0,0,0],'z',6.9,10.4,6.65,28,.8);
    bar(bronze,[0,0,-3.3],[0,0,4.44],9,30);
    collar(bronze,[0,0,4.54],'z',5.3,8.7,1.26,30,.38);
    bolt([0,0,4.34],'z',4);
    on(housing);
    collar(dark,[0,0,33.2],'z',40,49,1.8,40,.5);
    collar(iron,[0,0,38],'z',37,47.5,3.3,44,.65);
    collar(steel,[0,0,39.6],'z',37.2,38.2,1.5,44);
    each(8,a=>bolt(radial(42.8,a,39.6),'z',2.55),tau/16);
    for(const x of [-32,32]){
      bar(paint,[x*.86,-29,12],[x*.86,-51,12],5.5);
      bolt([x,-51,25],'y',3.3);
    }
    pipe(t,[27,80,0],19,10.5);
  }

  // Кожух опирается на щит, не на вал. В разобранном виде обечайка и
  // крыльчатка уходят вместе, как у секции вытяжки, но вращается только вал.
  function blower(t,rotor,stator,T){
    const guard=new T.Group();
    guard.position.copy(rotor.position);guard.scale.copy(rotor.scale);
    rotor.parent.add(guard);
    const {on,collar,bolt,bar,turned}=t;
    on(rotor);
    blades(t,[118,0,0],'x',5,16.9,55.25,15.3,10.5,.57,blue,0xf1ad37);
    collar(iron,[118,0,0],'x',16.5,19,17,28,1);
    collar(nickel,[128,0,0],'x',9,16.8,2,24,.6);
    on(guard);
    const point=(a,r,h)=>[h,r*Math.cos(a),r*Math.sin(a)];
    for(const x of [105,129])collar(iron,[x,0,0],'x',57,60,4,44,.68);
    each(12,a=>{
      turned(seat,[118,0,0],'x',[[59,-11],[59,10],[57.5,10],[57.5,-11]],5,a,.123);
    },Math.PI/12);
    each(4,a=>{
      on(stator);
      bar(paint,point(a,49,77),point(a,58.4,104.2),3.6);
      on(guard);
      bar(steel,point(a,20,130.3),point(a,58.5,130.3),1.04);
      bolt(point(a,58,130.7),'x',2.2);
    },tau/8);
    for(const r of [21,40])collar(steel,[130.7,0,0],'x',r-1,r+1,2.1,40);
  }

  function gland(t,x,y,z,r){
    const {collar}=t;
    collar(iron,[x,y,z],'x',.62*r,1.31*r,r*.62,6,r*.085);
    collar(steel,[x-r*.64,y,z],'x',.62*r,1.03*r,r*.72,16);
    collar(nickel,[x-r*1.1,y,z],'x',.66*r,1.17*r,r*.54,6,r*.085);
    collar(deep,[x-r*1.48,y,z],'x',.48*r,.84*r,r*.43,18,r*.06);
  }

  function openMotor(t,{stator,rotor,cover,id},T){
    const {on,block,collar,bolt,bar,turned}=t;
    on(stator);
    // У исходного разреза торцы рёбер были однослойными. Замыкаем срез,
    // не меняя просвет окна перед обмотками и клеткой ротора.
    for(let i=0;i<10;i++)turned(iron,[-63+i*14,0,0],'x',
      [[64,-2],[65,-1.34],[65,1.34],[64,2],[59.7,2],[59.7,-2]],36,-tau*.51,tau*.52);
    for(const s of both){
      for(const k of both){
        const y=k*44;
        block(iron,[s*54,y,20],25,12.4,2.4,0,'z',.53);
        for(let i=0;i<5;i++)block(steel,[s*(46+i*4),y,21.3],1,10,.5);
      }
      block(seat,[0,s*44,19.65],83,11,1.6,0,'z',.56);
      for(let j=-5;j<=5;j++)block(iron,[j*7,s*44,20.54],2,10,.48);
      // Приводные стяжки и окна под лапы по краям разреза.
      for(const z of [-36,36]){
        collar(iron,[s*46,-58.6,z],'y',5,8,2,16);
        bolt([s*46,-55,z],'y',4.6);
        block(dark,[s*46,-67,z>0?47.4:-47.4],31,6.6,2.45,0,'z',.46);
        bar(paint,[s*48,-60,z*.74],[s*48,-47,z*.5],5.4);
      }
      collar(paint,[s*72,0,0],'x',49,57.5,11,44,1.5);
      collar(dark,[s*76,0,0],'x',54,58.3,2.2,44);
    }
    // Равномерно разнесённые спицы опираются на неподвижное гнездо.
    collar(iron,[78,0,0],'x',22,28,13,32,.8);
    collar(nickel,[84,0,0],'x',20,24,2.4,32,.65);
    each(4,a=>{
      const pt=(x,r)=>[x,r*Math.cos(a),r*Math.sin(a)];
      block(paint,pt(76,35.6),26,9.5,9,a,'x',.75);
      bolt(pt(78.4,48),'x',3.65);
    },tau/8);
    block(dark,[0,80,-4],70,2,52,0,'z',.48);
    block(paint,[0,86,-4],66,5.6,47,0,'z',.8);
    for(const x of [-27,27]){
      for(const z of [-23,15])bolt([x,88.55,z],'y',2.3);
      block(dark,[x,70,21.2],4,17,2,0,'z',.7);
    }
    gland(t,-37,70,-4,8.5);
    on(cover);
    collar(dark,[-91.6,0,0],'x',46,56.35,2.8,40,.72);
    collar(steel,[-101,0,0],'x',11.4,24,2.9,32,.59);
    each(4,a=>{
      const c=Math.cos(a),s=Math.sin(a);
      block(iron,[-93,c*39,s*39],20,9,3.8,a,'x');
      bolt([-97.4,44*c,44*s],'x',4.7,-1);
    },.65);
    on(rotor);
    for(let i=-6;i<=6;i++)collar(seat,[7*i,0,0],'x',29.6,30.42,.84,36);
    for(const s of both){
      collar(iron,[s*55,0,0],'x',10,24,4,32,.72);
      collar(steel,[s*63,0,0],'x',9.4,12.55,14,26,.76);
      collar(iron,[s*81,0,0],'x',9,16.6,6,24,.83);
      collar(steel,[s*88,0,0],'x',9.2,12.5,5,24,.61);
    }
    if(id==='vfd')blower(t,rotor,stator,T);
    if(id==='gd-pump'){
      // Стыковка с левым торцом насоса в исходном масштабе 0,84.
      for(const x of [93.2,103.3])collar(nickel,[x,0,0],'x',9.8,19.5,6.9,30,.86);
      collar(seat,[98.25,0,0],'x',9.6,18.3,3.5,30);
      each(6,a=>block(iron,[98.25,18.1*Math.cos(a),18.1*Math.sin(a)],3.3,5,6.2,a,'x'));
    }
    if(id==='gd-workshop'){
      collar(seat,[102,0,0],'x',10,22,6,30,.8);
      for(const x of [109,125])collar(iron,[x,0,0],'x',34.8,35.4,1.6,40);
      each(3,a=>{
        block(iron,[117,34.8*Math.cos(a),34.8*Math.sin(a)],1.9,8.5,8,a,'x');
        bolt([131,30.4*Math.cos(a),30.4*Math.sin(a)],'x',2.9);
      },Math.PI/3);
      each(3,a=>{
        for(let i=0;i<4;i++)block(iron,[139+i*2,8.5*Math.cos(a),8.5*Math.sin(a)],5.5,12.55,.88,a,'x');
      });
    }
  }

  function closedMotor(t,{housing,cap,shaft}){
    const {on,collar,block,bolt,bar,turned}=t,ax=-12;
    on(housing);
    // Задняя решётка утоплена в габарит исходного кожуха Ø136 × 25.
    turned(iron,[0,ax,0],'x',[[66,-179.5],[68,-177.5],[68,-154.5],[55,-154.5],[55,-179.5]],48);
    bar(deep,[-177,ax,0],[-154.6,ax,0],55.1,48);
    for(const x of [-174,-157])collar(iron,[x,ax,0],'x',67.5,69.3,3,44,.7);
    for(const side of both){
      for(const z of [-49,49]){
        bolt([-79+side*81,-82,z],'y',4.9);
        block(dark,[-79+side*58,-81,z],29,8,2,0,'z',.5);
        bar(paint,[-79+side*59,-80,z*.8],[-79+side*59,-56,z*.65],5);
      }
    }
    // Воздухозабор на заднем торце. Окна на боковине оставляем штатные.
    for(let j=-4;j<=4;j++){
      const a=-Math.PI*.5+j*.155;
      block(deep,[-165,ax+68*Math.cos(a),68*Math.sin(a)],1.1,4.4,12,a,'x');
    }
    each(4,a=>bolt([-177,ax+49*Math.cos(a),49*Math.sin(a)],'x',3,-1),tau/8);
    for(const r of [15,28,42])collar(iron,[-178.4,ax,0],'x',r-1.6,r+1.6,1.84,40);
    each(16,a=>block(iron,[-178.05,ax+34.5*Math.cos(a),34.5*Math.sin(a)],42,2,1.8,a,'x'));
    for(const x of [-150,-8])collar(dark,[x,ax,0],'x',65,67.48,4.4,42);
    block(dark,[-79,86,0],92,3.3,80,0,'z',.66);
    for(const x of [-116,-42]){
      block(dark,[x,70,39.5],4,31,2,0,'z',.72);
      for(const z of [-31,31])bolt([x,97.9,z],'y',3.6);
    }
    gland(t,-128.5,69,0,10.75);
    on(cap);
    collar(dark,[15,ax,0],'x',62,67.45,2,44,.6);
    collar(steel,[27,ax,0],'x',15.8,29,3.45,32,.72);
    collar(seat,[29,ax,0],'x',15.4,20.6,2.5,32,.4);
    each(6,a=>{
      block(paint,[19,ax+44*Math.cos(a),44*Math.sin(a)],27,9.5,5.2,a,'x',1.18);
      bolt([22.52,ax+54*Math.cos(a),54*Math.sin(a)],'x',4.4);
    });
    on(shaft);
    // Место для исходной шпонки. Конец вала и экран рядом остаются свободны.
    collar(iron,[32,0,0],'x',14.7,16.8,3.2,30,.56);
    for(const x of [-122,-5])collar(steel,[x,0,0],'x',34.7,36,4,34,.5);
    each(16,a=>block(iron,[-64,35*Math.cos(a),35*Math.sin(a)],1,2,115,a,'x'));
  }

  function faceMotor(t,{housing,shaft}){
    const {on,collar,block,bolt}=t;
    on(housing);
    collar(dark,[0,-11,33],'z',53.4,55.8,4.2,38,.68);
    collar(iron,[0,-11,47.6],'z',28.9,32.8,3.8,38,.64);
    // Радиальные приливы на щите и отдельное ушко под штатный болт PE.
    each(8,a=>{
      block(nickel,[38.5*Math.cos(a),-11+38.5*Math.sin(a),48],14.3,5.1,2.4,a,'z',.72);
    });
    block(iron,[-40,-44,43.2],23,13,9,.7,'z',1.3);
    for(const s of both){
      block(dark,[s*36,-66,18],9.5,11,38,-s*.59,'z',1.1);
      bolt([s*50,-71,26],'y',4);
      bolt([s*26,70.3,23],'y',2.45);
      block(dark,[s*28,51,30.2],3.7,23,2,0,'z',.54);
    }
    block(seat,[0,63,0],62,1.9,59);
    on(shaft);
    collar(seat,[0,0,6.45],'z',25.6,28.25,2.7,32,.48);
    collar(steel,[0,0,9.3],'z',13.5,16.3,3.2,28,.58);
    // Крепёж стоит в стороне от радиальной жёлтой риски.
    each(4,a=>bolt(radial(21.3,a,7.44),'z',2.75),tau/8);
    collar(iron,[0,0,28.5],'z',13.7,14.4,1.8,28);
  }

  function pipe(t,p,r,bore){
    const {collar,bolt}=t;
    collar(iron,p,'y',bore,r,1.34,26,.36);
    // Темнота полости условная, не показываем содержимое трубы.
    t.face(deep,Array.from({length:28},(_,i)=>place(p,basis.y)(...radial(bore*1.04,tau*i/28,.23))));
    each(4,a=>bolt(plus(p,[r*.78*Math.cos(a),.58,r*.78*Math.sin(a)]),'y',r*.132),Math.PI*.25);
  }

  function inlinePump(t,{body}){
    const {on,flange,collar,bolt,bar}=t;
    on(body);
    collar(navy,[28,0,0],'x',50.5,53.35,5.7,40,.75);
    collar(navy,[-29,0,0],'x',49,53.35,5.7,40,.75);
    collar(steel,[0,0,0],'x',52,53.51,1.4,40);
    flange([42,0,0],'x',45,20.72,4.1,8);
    flange([75,0,0],'x',29.5,18.9,3.8,6,-1);
    for(const s of both){
      bar(navy,[s*26,-38,30],[s*26,-55,24],4.7);
      bolt([s*25,-53,31],'z',3.12);
      for(const z of [-14,14])bolt([s*13,72.4,z],'y',3);
    }
    collar(navy,[0,56,0],'y',15,18.4,7,26,.6);
  }

  function smallPump(t,{pump,drawing}){
    const {on,collar,bolt,block}=t;
    on(pump);
    if(drawing){
      collar(dark,[133,-24,62],'z',37.5,39.3,3.3,36,.57);
      collar(nickel,[133,-24,80.8],'z',15,18.23,1.7,30,.35);
      each(6,a=>bolt(plus([133,-24,64],radial(25.3,a)),'z',2.6),tau/12);
      pipe(t,[161,47.5,36],21.6,11.3);
      for(const s of both)bolt([146+s*50,-64,28],'y',3);
      block(seat,[125,33,3],45.6,2.4,40.5,0,'z',.53);
      // Ось кабеля идёт в коробку под биркой К7, вне пути самой бирки.
      collar(iron,[102.7,28,8],'x',4.64,6.4,6,6,.46);
    }else{
      collar(navy,[0,0,25],'z',30,33.38,4,36,.57);
      collar(iron,[0,0,36.3],'z',13,17,1.54,28,.4);
      collar(iron,[0,0,44.5],'z',9.8,13.43,1.25,28,.31);
      each(6,a=>bolt(radial(21,a,36.5),'z',2.49),tau/12);
      for(const s of both){
        block(navy,[s*19,-25,0],9,14,35,0,'z',1);
        bolt([s*30,-31,22],'y',2.7);
      }
      collar(navy,[16,43,0],'y',8,10.8,5,24,.47);
    }
  }

  function setMotor(t,{unit}){
    const {on,bar,block,bolt,collar}=t;
    on(unit);
    // Неподвижная крышка ручного стартера, без выдуманной индикации.
    collar(seat,[-25,-14,31.7],'z',21.6,24,1.8,34,.5);
    collar(iron,[-25,-14,35.5],'z',2.3,8.35,1.9,24,.47);
    bolt([-25,-14,35.15],'z',2.3);
    each(4,a=>bolt(plus([-25,-14,31.57],radial(21,a)),'z',1.87),tau/8);
    for(const s of both){
      bar(seat,[s*63,-53,-32],[s*63,-53,32],3.95);
      block(iron,[s*27,-46,0],25,6,38,0,'z',.66);
      bolt([s*27,-43,14],'y',2.3);
      block(seat,[s*51,21,0],7,12,42,0,'z',.88);
    }
    collar(iron,[52,-17,0],'x',26.5,28.4,5,32,.8);
    each(8,a=>block(seat,[56.7,-17+17*Math.cos(a),17*Math.sin(a)],13,3,1.5,a,'x',.46));
  }

  const profiles={fan,impeller,openMotor,closedMotor,faceMotor,inlinePump,smallPump,setMotor};
  S.finishMotor=function(b,kind,parts){
    const t=tools(b.T);
    profiles[kind](t,parts,b.T);
    t.finish();
  };
})();
