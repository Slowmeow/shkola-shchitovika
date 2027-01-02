/* Учебные панели и профили, в единицах исходных разборных экспонатов.
   Ориентир формы и перфорации — чертёж профиля Phoenix Contact NS 35/7,5:
   https://www.phoenixcontact.com/en-us/products/din-rail-ns-35-75-perf-1000mm-0807012?type=pdf#page=3
   Масштаб, шаг и расположение монтажных отверстий заданы каждым макетом.
   Это не CAD изделия и не шаблон для сверления. */
(function(){
  'use strict';
  const S=window.SHK,sets=new WeakMap(),pi=Math.PI,both=[-1,1];
  const zinc=0xb3bfc1,cut=0xdce3df,inside=0x5d6b73,enamel=0xe6e9e4,shadow=0x3c4b54;
  // Задняя, лицевая и крайняя плоскость, полуширина полки, начало
  // закругления, шаг, длина и ширина паза, отступ крепежа от торца.
  const rails={
    din:[-2.5,2.5,21,33,16.3,30,19,7,6.5],
    cab:[-2,2,12,19,10.3,26,14,6,0],
    lab:[-1.5,1.5,9,21,12.4,25,15,6.2,9],
    logic:[-2,2,9,19,9.3,25,15,6.2,12],
    supply:[-2,2,11.5,39,23.2,24,16,6,13]
  };
  function make(T,kind,w,opt){
    const stock=new Map();
    function face(col,pts,flip=false){
      if(!stock.has(col))stock.set(col,{v:[],f:[]});
      const {v,f}=stock.get(col),i=v.length/3;
      for(const pt of pts)v.push(...pt);
      for(let j=2;j<pts.length;j++)f.push(i,i+j-(flip?0:1),i+j-(flip?1:0));
    }
    function join(col,a,b){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        face(col,[a[i],a[j],b[j],b[i]]);
      }
    }
    // Скруглённые прямоугольники. Сечения обходим против часовой
    // стрелки. После ободка профиль продолжается по внутренней стенке.
    function rim(x,y,z,w,h,r){
      const path=[];
      r=Math.min(r,w*.499,h*.499);
      for(let i=0;i<4;i++)for(let j=0;j<=3;j++){
        const a=(i+j/3)*pi/2;
        path.push([x+(w*.5-r)*(i===0||i===3?1:-1)+r*Math.cos(a),
          y+(h*.5-r)*(i<2?1:-1)+r*Math.sin(a),z]);
      }
      return path;
    }
    function press(x,y,rows){
      let prev=null;
      for(const [z,width,height,r,col] of rows){
        const edge=rim(x,y,z,width,height,r);
        if(prev)join(col,prev,edge);else face(col,edge,true);
        prev=edge;
      }
      face(rows[rows.length-1][4],prev);
    }
    function pad(c,x,y,z,width,height,d,r){
      const k=Math.min(r*.48,d*.2);
      press(x,y,[[z,width,height,r,c],[z+d-k,width,height,r,c],
        [z+d,width-2*k,height-2*k,r-k,c]]);
    }

    // Сквозные пазы с открытой задней стороной. Единая полоса по
    // ширине, нижняя кромка отверстия обходит ту же ось, что верхняя.
    function loop(slot,d,z){
      const [x,y,l,h]=slot,dx=(l-h)/2,r=h*.5+d,out=[];
      const n=dx===0?12:14;
      for(let i=0;i<n;i++){
        const a=dx===0?i*pi/6:((i%7)/6+(i<7?-.5:.5))*pi;
        out.push([x+(i<7?dx:-dx)+r*Math.cos(a),y+r*Math.sin(a),z]);
      }
      return out;
    }
    function punched(width,half,back,front,slots,tone){
      const q=width/2,outer=[[-q,-half],[q,-half],[q,half],[-q,half]];
      const bevel=Math.min(.57,(front-back)*.18);
      const holes=slots.map(a=>loop(a,bevel,front));
      const points=outer.concat(...holes);
      const flat=L=>L.map(p=>new T.Vector2(p[0],p[1]));
      const tris=T.ShapeUtils.triangulateShape(flat(outer),holes.map(flat));
      for(const [i,j,k] of tris){
        const p=points[i],a=points[j],b=points[k];
        const inv=(a[0]-p[0])*(b[1]-p[1])<(a[1]-p[1])*(b[0]-p[0]);
        for(const z of [back,front])face(z===front?tone:inside,[p,a,b].map(v=>[v[0],v[1],z]),z===front?inv:!inv);
      }
      for(let j=0;j<slots.length;j++){
        const top=loop(slots[j],0,front-bevel);
        const bottom=loop(slots[j],0,back+bevel);
        join(inside,holes[j],top);join(inside,top,bottom);join(cut,bottom,loop(slots[j],bevel,back));
      }
      for(const x of [-q,q])
        face(cut,[[x,-half,back],[x,half,back],[x,half,front],[x,-half,front]],x<0);
    }
    function rail(){
      const [rear,front,tip,edge,web,pitch,length,slot,hole]=rails[kind];
      const slots=[];
      const drill=kind==='din'&&opt.id!=='din'?0:hole;
      if(drill)for(const d of both){
        const x=d*(w/2-drill);
        const diam=kind==='supply'?6:kind==='din'?5.4:3.7;
        slots.push([x,0,diam,diam]);
      }
      // Нельзя вырезать продольный паз под уже заданным крепежом.
      const count=Math.floor((w-2*(drill?drill+5:2)-length)/pitch)+1;
      for(let i=0;i<count;i++)slots.push([(i-(count-1)*.5)*pitch,0,length,slot]);
      punched(w,web,rear,front,slots,zinc);

      // Пара опорных полок. Гнутый лист одного профиля, задний радиус
      // повторяет передний с учётом толщины. Оба торца замкнуты.
      const t=front-rear,ri=Math.min(t*.5,(tip-front-t)*.31, (edge-web-t)*.3);
      const inFace=[],outFace=[];
      function arc(y,z,inner,outer,start,sweep){
        for(let i=0;i<=5;i++){
          const a=start+sweep*i/5;
          inFace.push([y+inner*Math.cos(a),z+inner*Math.sin(a)]);
          outFace.push([y+outer*Math.cos(a),z+outer*Math.sin(a)]);
        }
      }
      arc(web,front+ri,ri,ri+t,-pi/2,pi/2);
      arc(web+2*ri+t,tip-ri-t,ri+t,ri,pi,-pi/2);
      inFace.push([edge-.38,tip],[edge,tip-.38]);
      outFace.push([edge-.38,tip-t],[edge,tip-t+.38]);
      for(const side of both){
        const point=(s,p)=>[s*w*.5,side*p[0],p[1]];
        function band(c,a,b,reverse){
          face(c,[point(-1,a),point(1,a),point(1,b),point(-1,b)],(side<0)!==reverse);
        }
        for(let i=1;i<inFace.length;i++){
          const a=inFace[i-1],b=inFace[i],c=outFace[i-1],d=outFace[i];
          band(i===6?inside:i>=12?cut:zinc,a,b,false);
          band(i===6?zinc:inside,c,d,true);
          for(const s of both)face(cut,[point(s,a),point(s,c),point(s,d),point(s,b)],s*side<0);
        }
        band(zinc,inFace[inFace.length-1],outFace[outFace.length-1],false);
      }
      // Подошвы опираются на монтажный лист, оставляя просвет за профилем.
      if(opt.rest!=null){
        const offset=drill||12;
        for(const s of both){
          const x=s*(w/2-offset),d=rear-opt.rest;
          pad(inside,x,0,opt.rest,Math.min(2*offset,17),web*1.72,d,2);
        }
      }
      // Задние лапки стенда сравнения подведены под оси винтов.
      // Нижняя горизонтальная полка лежит на основании при Y = -76.
      if(kind==='lab'&&opt.uprights)for(const d of both){
        const x=d*(w/2-hole);
        pad(inside,x,-31,-6.5,15,90,5,2);
        pad(zinc,x,-74,-1.5,15,4,21,1.3);
      }
      // Проставка под имеющуюся головку: центр и высота винта из стенда.
      const lift=kind==='supply'?1:kind==='din'?1.4:kind==='logic'?.1:0;
      if(drill&&lift>0)for(const d of both){
        const s=slots[d<0?0:1],r=kind==='supply'?6.6:kind==='logic'?4.4:6.25;
        const ring=(radius,z)=>loop([s[0],0,2*radius,2*radius],0,z);
        const lower=ring(r,front),upper=ring(r,front+lift),bore=ring(s[2]/2,front+lift);
        join(inside,lower,upper);join(cut,upper,bore);join(inside,bore,ring(s[2]/2,front));
      }
    }

    function casing(){
      const {h,back,front,seat,lip,color,wall}=opt;
      const r=lip+2.6,a=w-2*lip,b=h-2*lip;
      // От загнутого задника к двойной отбортовке и обратно внутрь.
      // Дно на той же отметке, что опоры рейки и шайбы крепления.
      press(0,0,[
        [back+2,w-24,h-24,4,color],[back,w-19,h-19,4,inside],
        [back,w-7,h-7,r-3,color],[back+3,w-1,h-1,r-.5,wall],
        [back+6,w,h,r,wall],[front-4,w,h,r,wall],
        [front-1,w-1,h-1,r-.5,wall],[front,w-3,h-3,r-1.5,cut],
        [front,w-6,h-6,r-3,wall],[front-.9,w-8,h-8,r-4,inside],
        [front-.9,w-10,h-10,r-5,inside],[front,w-11,h-11,r-5.5,wall],
        [front,a+3,b+3,4,wall],[front-1,a+1,b+1,3,wall],
        [front-3,a,b,2.5,color],[seat+3,a,b,2.5,color],
        [seat+.8,a-2,b-2,2.5,inside],[seat,a-5,b-5,3,color]
      ]);
      for(const s of both){
        // Штамповка на обороте и короткие рёбра в углах борта.
        pad(color,s*w*.285,0,back,5,h-42,2,1.3);
        for(const t of both)pad(wall,s*(a*.5-1.7),t*(b*.5-14),seat,4,18,front-seat-6,1);
      }
    }

    function panel(){
      const {h,depth,color}=opt,b=-depth/2,t=depth/2,r=Math.min(depth*.6,7);
      const edge=Math.min(depth*.16,2),seam=Math.min(edge,.9);
      press(0,0,[
        [b+edge,w-26,h-26,r,color],[b,w-21,h-21,r,inside],
        [b,w-2*edge,h-2*edge,r,color],[b+edge,w,h,r+edge,color],
        [b+edge+seam,w,h,r+edge,color],
        [b+edge+seam*1.35,w-seam,h-seam,r+edge-seam*.5,inside],
        [b+edge+seam*1.9,w,h,r+edge,inside],[t-edge,w,h,r+edge,color],
        [t,w-2*edge,h-2*edge,r,color],[t,w-3*edge,h-3*edge,r*.8,cut],
        [t-seam,w-4*edge,h-4*edge,r*.7,inside],[t,w-5*edge,h-5*edge,r*.6,color]
      ]);
      if(w>120)for(const d of both)pad(color,d*w*.23,0,b,4,h-36,edge,1);
    }

    function bench(){
      const h=opt.h,deep=kind==='bench',side=(opt.depth||10)/2;
      const bottom=deep?-6.5:-side,top=deep?8.5:side;
      const c=opt.color,base=deep?opt.inlay:c;
      // Крышка, шов, утопленная опора. Материал без растровой наклейки.
      press(0,0,[
        [bottom+1.2,w-31,h-18,3,shadow],[bottom,w-25,h-14,4,shadow],
        [bottom,w-12,h-10,4,c],[bottom+1.4,w-2,h-2,5,c],
        [bottom+3,w,h,6,c],[top-4.1,w,h,6,c],
        [top-3,w-3,h-3,5,shadow],[top-2.5,w-3,h-3,5,shadow],
        [top-2,w-1,h-1,5,base],[top-1,w-1,h-1,5,base],
        [top,w-4,h-4,4,base],[top,w-7,h-7,3,base],
        [top-.4,w-8,h-8,3,shadow],[top,w-9,h-9,3,base]
      ]);
      for(const s of both)pad(c,0,s*(h*.5-14),bottom,w-38,4,1.2,1);
    }

    function tray(){
      // Плоскость XY повернётся в горизонтальную XZ. Проёмы действительно
      // проходят сквозь поддон. Между образцами оставлены прежние зазоры.
      const slots=[];
      for(let j=-1;j<=1;j++)for(let i=0;i<6;i++)slots.push([-70+i*28,j*44,17,5.4]);
      punched(w,78.5,-4,4,slots,zinc);
      for(const s of both){
        // Стенка до уровня кромки, отворот и завальцованный верхний край.
        const x=s*(w/2-3.5);
        press(x,0,[[4,7,157,2,zinc],[37.5,7,157,2,zinc],[39,7,157,2,cut],
          [41.5,5,155,1.5,cut]]);
        for(const d of both)pad(inside,x-s*4.5,64*d,4,2.5,16,30,.8);
      }
      // Торцевые кромки основания.
      for(const s of both)face(inside,[[w/2,78.5*s,-4],[-w/2,78.5*s,-4],
        [-w/2,78.5*s,4],[w/2,78.5*s,4]],s<0);
    }

    if(rails[kind])rail();
    else if(kind==='case')casing();
    else if(kind==='panel')panel();
    else if(kind==='bench'||kind==='plinth')bench();
    else if(kind==='tray')tray();
    else throw Error('Неизвестный профиль опоры '+kind);
    const out=[];
    for(const [color,{v,f}] of stock){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.setIndex(f);g.computeVertexNormals();
      out.push({color,g});
    }
    return out;
  }

  // Кеш внутри одного экспоната. Каждый оттенок отлит одной сеткой.
  // Материал принадлежит только родительской детали для подсветки по выбору.
  S.finishRail=function(b,parent,kind,x,y,z,w,opt={}){
    const {T}=b;
    let cache=sets.get(b);
    if(!cache){cache=new Map();sets.set(b,cache);}
    const key=kind+'|'+w+'|'+JSON.stringify(opt);
    if(!cache.has(key))cache.set(key,make(T,kind,w,opt));
    for(const {color,g} of cache.get(key)){
      const steel=!!rails[kind]||kind==='tray';
      const material=new T.MeshStandardMaterial({color,roughness:steel?.35:.57,metalness:steel?.44:.12});
      const mesh=new T.Mesh(g,material);
      mesh.name='support/'+kind;mesh.position.set(x,y,z);
      if(kind==='bench'||kind==='plinth'||kind==='tray')mesh.rotation.x=-pi/2;
      mesh.castShadow=mesh.receiveShadow=true;
      parent.add(mesh);
    }
    return true;
  };
})();
