/* Учебные образцы без торговой марки. Пропорции привязаны к исходным
   стендам, крепёж и пружины показаны крупнее для рассмотрения.
   Яркая оболочка обозначает состояние, а не освещённость помещения. */
(function(){
  'use strict';
  const S=window.SHK;
  const porcelain=0xf6f5ee, ivory=0xe6e7df, milk=0xecefe8, shell=0xd4d8d6,
        grey=0x9ca9ad, dark=0x36434b, trim=0x67767b, well=0x1d292f,
        copper=0xb06b3d, spring=0xc19a58, steel=0x9aa5a7, bright=0xdde0dd,
        teal=0x23787b, rim=0x175659, amber=0xffdb70, warm=0xffedb5;
  const signs=[-1,1];
  const frames={
    // Задняя плоскость, уступ, кромка, глубина гнезда, шаг/2.
    frame:[-9.5,8,19.5,2,16],box:[-23,-1,8,-5,14*94/88],
    bench:[-.5,2,16,3.1,12/.78],small:[-11.65,7,17,1,15.8]
  };
  function finish(b,parent,kind,o={}){
    const T=b.T, byParent=new Map();
    function group(p,x=0,y=0,z=0,k=1){
      const g=new T.Group();p.add(g);g.position.set(x,y,z);g.scale.setScalar(k);return g;
    }
    const unit=group(parent,...(o.at||[0,0,0]),o.k||1);
    let node=unit,result=unit;
    function batch(col){
      if(!byParent.has(node))byParent.set(node,new Map());
      const cells=byParent.get(node);
      if(!cells.has(col))cells.set(col,{v:[],i:[]});
      return cells.get(col);
    }
    function poly(col,pts){
      const {v,i}=batch(col),base=v.length/3;
      for(const q of pts)v.push(...q);
      for(let j=2;j<pts.length;j++)i.push(base,base+j-1,base+j);
    }
    // Угловой профиль и цилиндры имеют общие вершины по окружности.
    function band(col,lo,hi,round=true){
      const {v,i}=batch(col),a=v.length/3,n=lo.length;
      if(round){
        for(const q of lo)v.push(...q);
        for(const q of hi)v.push(...q);
      }
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        if(round)i.push(a+j,a+k,a+n+k,a+j,a+n+k,a+n+j);
        else poly(col,[lo[j],lo[k],hi[k],hi[j]]);
      }
    }
    // Оси вращения Z (на зрителя) и Y (вверх).
    function circle(x,y,z,r,n=24,up=false){
      return Array.from({length:n},(_,i)=>{
        const angle=(i+.5)*Math.PI*2/n,a=r*Math.cos(angle),c=r*Math.sin(angle);
        return up?[x+a,y,z-c]:[x+a,y+c,z];
      });
    }
    function turn(x,y,z,profile,up=false,n=24,close=true){
      let prev=null;
      for(const [r,h,c] of profile){
        const next=up?circle(x,y+h,z,r,n,true):circle(x,y,z+h,r,n);
        if(prev)band(c,prev,next);
        else if(close)poly(c,next.slice().reverse());
        prev=next;
      }
      if(close)poly(profile.at(-1)[2],prev);
    }
    function disc(x,y,z,r,h,c,up=false,n=16){
      turn(x,y,z,[[r,-h/2,c],[r,h/2,c]],up,n);
    }
    function rect(x,y,z,w,h,r=0,n=2){
      if(!r)return [[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]];
      const pts=[];
      for(let corner=0;corner<4;corner++){
        const a=x+(w/2-r)*(corner===0||corner===3?1:-1);
        const c=y+(h/2-r)*(corner<2?1:-1);
        for(let j=0;j<=n;j++){
          const phi=(corner+j/n)*Math.PI/2;
          pts.push([a+r*Math.cos(phi),c+r*Math.sin(phi),z]);
        }
      }
      return pts;
    }
    function box(c,x,y,z,w,h,d,r=0){
      const bevel=Math.min(r*.43,d*.38);
      const lo=rect(x,y,z-d/2,w,h,r),mid=rect(x,y,z+d/2-bevel,w,h,r);
      band(c,lo,mid,!!r);poly(c,lo.slice().reverse());
      if(!r){poly(c,mid);return;}
      const hi=rect(x,y,z+d/2,w-bevel*2,h-bevel*2,r-bevel);
      band(c,mid,hi);poly(c,hi);
    }
    // Штампованный лепесток. Толщина, обратная грань и загиб читаются сбоку.
    function tongue(x,y,z,s,w,c,points){
      const run=points.map(([a,h])=>[x,y+s*a,z+h]);
      for(let i=1;i<run.length;i++){
        const [,y0,z0]=run[i-1],[,y1,z1]=run[i],len=Math.hypot(y1-y0,z1-z0);
        const dy=(z1-z0)*.62/len,dz=-(y1-y0)*.62/len;
        const section=(b,d)=>[[x-w/2,b-dy,d-dz],[x+w/2,b-dy,d-dz],[x+w/2,b+dy,d+dz],[x-w/2,b+dy,d+dz]];
        const a=section(y0,z0),b=section(y1,z1);
        band(c,a,b,false);poly(c,a.reverse());poly(c,b);
      }
    }
    function screw(x,y,z,r=1.6){
      if(S.fastener)return S.fastener(b,node,x,y,z,r,'motor');
      disc(x,y,z,r,1.3,steel,false,10);box(well,x,y,z+.7,r*1.52,r*.28,.2);
    }
    function outlet(type){
      const [back,shoulder,edge,floor,pitch]=frames[type],thin=type==='bench';
      if(type==='box')unit.scale.multiplyScalar(88/94);
      // Тонкая тёмная прокладка, стальной суппорт и наружная рамка.
      if(!thin){
        const rear=back+(shoulder-back)*.28;
        box(dark,0,0,back+1.5,81,81,3,7);
        box(steel,0,0,rear,89,89,2.1,5);
        for(const s of signs)for(const t of signs)
          disc(s*39,t*39,rear+1,2.15,1.05,well,false,8);
      }
      const tab=thin?back:back+2,outer=thin?87:94;
      const rear=rect(0,0,tab,outer-3,outer-3,7,5);
      const frame=rect(0,0,shoulder,outer,outer,8,5);
      const top=rect(0,0,edge-3,outer-.5,outer-.5,7.8,5);
      const edgeLoop=rect(0,0,edge-1.3,outer-4,outer-4,6,5);
      const inlay=rect(0,0,edge-.5,outer-13,outer-13,5,5);
      const seam=rect(0,0,edge-.7,outer-14.9,outer-14.9,4.7,5);
      const lip=circle(0,0,edge-.05,35.9);
      const throat=circle(0,0,edge-1.5,33.8);
      const cup=circle(0,0,floor+1.9,32.8),end=circle(0,0,floor,31.2);
      poly(shell,rear.slice().reverse());band(shell,rear,frame);
      band(ivory,frame,top);band(porcelain,top,edgeLoop);
      band(milk,edgeLoop,inlay);band(grey,inlay,seam);band(porcelain,seam,lip);
      band(ivory,lip,throat);band(shell,throat,cup);band(grey,cup,end);
      // Два отверстия в плоскости донышка, а не нарисованные точки.
      const hole=signs.map(s=>circle(s*pitch,0,floor,5.4,16));
      const vec=list=>list.map(([x,y])=>new T.Vector2(x,y));
      const faces=T.ShapeUtils.triangulateShape(vec(end),hole.map(vec));
      const {v,i}=batch(ivory),start=v.length/3;
      for(const q of [...end,...hole.flat()])v.push(...q);
      // Три вершины двух симметричных отверстий могут оказаться на
      // одной прямой. Такие треугольники после округления Float32 вырождаются.
      for(const [a,d,e] of faces){
        const A=3*(a+start),D=3*(d+start),E=3*(e+start);
        const area=(v[D]-v[A])*(v[E+1]-v[A+1])-(v[D+1]-v[A+1])*(v[E]-v[A]);
        if(Math.abs(area)>1e-5)i.push(start+a,start+d,start+e);
      }
      const recess=Math.min(5,floor-(thin?0:tab)-.5);
      for(let j=0;j<2;j++){
        const s=signs[j],x=s*pitch;
        const rim=circle(x,0,floor-.5,4.7,16),base=circle(x,0,floor-Math.max(.62,recess),4.35,16);
        band(grey,hole[j],rim);band(well,rim,base);poly(well,base);
        if(!thin){
          box(trim,0,s*26.6,floor+.37,9.3,6.1,.95,1.2);
          box(shell,0,s*31,(edge+floor)/2,10.8,3,edge-floor-3,1.2);
          tongue(0,0,floor,s,5.6,spring,[[25,.5],[28.7,3.8],[29,7.2],[26.8,edge-floor-3],[28,edge-floor-1.2],[30,edge-floor-1]]);
          tongue(0,0,floor,s,1.4,bright,[[25.4,1.52],[28.04,4.2],[28.4,7.2],[26.25,edge-floor-3]]);
        }
      }
      if(!thin){
        disc(0,0,floor+.16,3.9,.45,trim);screw(0,0,floor+.4,2.65);
        for(const s of signs)box(ivory,s*32,0,floor+(edge-floor)*.54,2.4,5.2,(edge-floor)*.76,1);
      }
    }
    function contacts(){
      // Оси чаши на этом стенде заданы масштабом передней панели 1,55.
      for(const s of signs){
        const x=s*16*1.55;
        turn(x,0,0,[[13.2,9,shell],[13.2,13,grey],[11.3,15.5,ivory],[9.6,15.5,spring],
          [8.2,14,bright],[7.8,10.6,well]],false,20);
        for(const j of signs){
          box(spring,x+j*6,0,13,2.2,9.8,5.8,.65);
          box(bright,x+j*5.4,0,15.7,1.3,8.2,1.6,.5);
        }
        box(shell,0,s*41,11,26,19,3,3);
        box(spring,0,s*41,13.4,11.8,12,2.3,1);
        box(bright,0,s*40,14.4,6,10,1.3,.5);
        for(const t of signs)box(shell,16*t,s*21,11.5,4,14,3,1.5);
      }
      disc(0,0,12,6,4,grey);disc(0,0,14.05,3,1.1,well);
    }
    function wellDetail(){
      turn(0,0,0,[[43,0,dark],[43,2.8,trim],[41.4,3.5,grey],[39.7,2.4,trim],
        [39,.2,dark]],false,28,false);
      disc(0,0,.7,32,1.8,well);
      for(const s of signs){
        box(steel,0,s*36,1.85,15,7,3,2);
        box(well,0,s*35,3.5,9,2.9,1,1);
        for(const t of signs)box(trim,22*t,s*21,2.2,7,8,3,1);
      }
    }
    function rocker(){
      const {w,h,z,key}=o, d=w*.052;
      for(const s of signs){
        box(shell,s*(w/2+d*1.08),0,-d*.51,d*1.35,h+d*2.7,d*2.3,d*.4);
        box(ivory,0,s*(h/2+d*1.05),-d*.5,w+d*2.91,d*1.35,d*2.33,d*.55);
        box(trim,s*(w/2+d*.18),0,-d*.9,d*.5,h-2*d,d*.88);
      }
      node=key;
      for(const s of signs){
        box(s===1?porcelain:shell,0,s*(h*.5-d*.75),z-.6*d,w-3*d,d*.78,d*1.28,d*.35);
        box(ivory,s*(w/2-d*.58),0,z-d*.67,d*.59,h-3*d,d*1.1,d*.24);
      }
      box(grey,0,-h/2+d*.41,z-d*.21,w*.18,.36*d,.51*d);
    }
    function transfer(){
      const {s,key}=o;
      for(const j of signs){
        box(grey,0,j*25.5,-8,57,2.6,4,1);
        box(trim,0,j*21.6,-5.7,44,1.2,1.6);
        box(copper,-s*20,12*j,-3.3,11,6.4,2.1,.8);
        disc(-s*18,12*j,-.4,4.05,1.55,bright);
        disc(-s*18,12*j,.45,2.9,.48,spring);
      }
      disc(s*17,0,-2.9,7.6,4.3,trim);
      disc(s*17,0,3.8,3.3,3.7,steel);
      screw(s*17,0,5.8,2.38);
      node=key;
      disc(-s*36,0,2.1,3.1,3.4,bright);
      box(spring,-s*18,0,2.8,26,1.4,1.34,.4);
    }
    function pilot(){
      // Каждая жила оканчивается отдельным подводом к патрону.
      for(const s of signs){
        const stop=s>0?52:49;
        disc(0,s*(stop+14)/2,4,3,stop-14,copper,true,12);
        box(trim,0,s*18,2,12,10,11,1.8);
        box(spring,0,s*20,6.2,8,7,3.1,1.6);
      }
      turn(0,0,0,[[17,-12.7,shell],[20.6,-9,shell],[20.6,2,grey],[19,4,steel]],false,18);
      turn(0,0,0,[[17,17,shell],[19,19,ivory],[18.7,22,grey],[17,23,porcelain],
        [17,24,shell],[18.35,25,bright],[17.9,26.8,ivory],[16,27,grey]],false,18);
    }
    function bulb(){
      box(dark,0,19,-22,64,76,15,5);
      box(trim,0,19,-14.5,58,70,2,4);
      box(grey,0,39,-6,37,18,24,2.1);
      for(const s of signs){
        screw(s*23,47,-12.4,2.1);screw(s*23,-9,-12.4,2.1);
      }
      // Опаловый рассеиватель, литой переход и фиксированная юбка патрона.
      turn(0,0,0,[[25,5,ivory],[26,7,milk],[25,10,ivory],[22,14,ivory],[16.4,22,porcelain],
        [14,27,shell],[14,29,trim],[15,30,dark],[19.4,30.7,grey],[19.4,33,porcelain],
        [18.3,34,ivory],[18.3,48,ivory],[17,50,shell],[14,52,milk]],true);
      for(let j=0;j<20;j++){
        const phi=j*Math.PI/10;
        disc(18.35*Math.cos(phi),41,18.35*Math.sin(phi),.84,12.9,shell,true,6);
      }
      turn(0,0,0,[[15.5,52,grey],[15,53.3,shell],[7.3,53.3,milk],[6,55,dark]],true);
      const dome=(mult,base,centre,edge)=>{
        const profile=[[.46,-27,base],[6,-26.4,base],[12,-24,base],[18,-20,centre],
          [22,-15,centre],[25,-10,centre],[26.5,-5,centre],[27,.2,centre],
          [26.9,5,edge],[26,7.1,edge]];
        turn(0,0,0,profile.map(([r,y,c])=>[r*mult,y*mult,c]),true);
      };
      dome(1,grey,shell,ivory);
      node=result=group(unit);dome(1.014,amber,warm,amber);
    }
    function pendant(){
      const {r}=o;
      // Чаша, разгрузка шнура, ввод и завальцованная кромка плафона.
      turn(0,0,0,[[3,51,dark],[4.3,53,trim],[4.4,55,steel],[r*.39,58,rim],
        [r*.46,59,teal],[r*.46,62,dark]],true,18);
      disc(0,34,0,1.67,43,dark,true,10);
      turn(0,0,0,[[r*.93,-2,dark],[r,-1,spring],[r+.74,1,spring],[r-.5,2,teal],
        [r*.85,5,teal],[r*.62,9,teal],[r*.38,11,rim],[r*.32,13,teal],
        [r*.31,15,rim],[r*.22,16,spring],[r*.22,17.4,bright],[3.3,18.8,trim],
        [3.3,21,steel],[2.5,21.7,well]],true);
      const lens=(q,c1,c2)=>turn(0,-2,0,[[.05*r*q,-.61*r*q,c1],[.29*r*q,-.57*r*q,c1],
        [.56*r*q,-.46*r*q,c1],[.74*r*q,-.27*r*q,c1],[.84*r*q,-.1*r*q,c2],[.86*r*q,.9,c2]],true);
      lens(1,shell,ivory);
      node=result=group(unit);lens(1.025,warm,amber);
    }
    function round(){
      const {r}=o;
      turn(0,0,0,[[r+5,-10.5,trim],[r+8,-7,grey],[r+8,2,dark],[r+9,3,grey],
        [r+9,7,ivory],[r+8,10,milk],[r+5,13,ivory],[r+3,13.5,shell],[r+2,13,trim],
        [r+.8,14,porcelain],[r,15,milk]],false,32);
      for(const s of signs){
        box(shell,s*(r+4.4),0,13,5.64,8.8,3.85,2);
        screw(s*(r+4.5),0,14.8,1.8);
      }
      const shade=(height,c1,c2)=>turn(0,0,0,[[r,14.5,c1],[r-.35,height-2.8,c1],
        [r-2,height-1,c1],[r*.62,height,c2],[r*.18,height+.42,c2]],false,32);
      shade(18,shell,milk);
      const lit=group(unit);node=lit;
      shade(20.5,amber,warm);
      result=on=>{lit.visible=on;};
    }
    function linear(){
      const {w,h,d,glow}=o;
      for(const s of signs){
        box(trim,s*(w/2+.63),h*.26,0,3.8,h+3.1,d+2,1.28);
        box(ivory,s*(w/2+.63),h*.31,(d+2)*.5,3.12,h+1,1.5,.71);
        box(grey,s*w*.31,h*.68,0,6.7,3.11,d+2,.84);
        box(trim,0,h*.46,s*d/2,w,1.7,1.82,.4);
      }
      box(ivory,0,1,0,w-2,h-.4,d-1,1.2);
      if(glow)node=glow;
      box(warm,0,-h*.5,0,w-4,1.1,d-3,.51);
      box(warm,0,-h*.1,d*.5+.17,w-4,h*.58,.56,.14);
    }
    switch(kind){
      case 'outlet': outlet(o.type);break;
      case 'contacts': contacts();break;
      case 'well': wellDetail();break;
      case 'rocker': rocker();break;
      case 'transfer': transfer();break;
      case 'pilot': pilot();break;
      case 'bulb': bulb();break;
      case 'pendant': pendant();break;
      case 'round': round();break;
      case 'linear': linear();break;
      default: throw Error('Нет профиля светильника или розетки '+kind);
    }
    for(const [target,colors] of byParent)for(const [color,{v,i}] of colors){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geometry.setIndex(i);geometry.computeVertexNormals();
      const polished=[steel,spring,bright,copper].includes(color),lit=color===warm||color===amber;
      const material=new T.MeshStandardMaterial({color,roughness:polished?.39:.57,
        metalness:polished?.51:.055,emissive:lit?0x4d2905:0});
      const mesh=new T.Mesh(geometry,material);
      mesh.name='fixture/'+kind;mesh.receiveShadow=mesh.castShadow=!lit;
      target.add(mesh);
    }
    return result;
  }
  S.lampFinish=finish;
})();
