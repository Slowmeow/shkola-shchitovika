/* Листы и чертёжные принадлежности учебных стендов. Риски привязаны
   к координатам самих диаграмм. Условные макеты не задают нормативов. */
(function(){
  'use strict';
  const S=window.SHK;
  const steel=0x9ca9ad, bright=0xe0e4e1, shadow=0x505e66, ink=0x233440,
    rule=0x93aeb4, leaf=0xd1cabc, gold=0xc39d59, ribbon=0xa84333,
    chartLine=0xa6c9cb, tape=0xf0c768, white=0xf3f1e8;
  const signs=[-1,1];
  function finish(b,parent,kind,o={}){
    const T=b.T, byParent=new Map();
    function group(p,x=0,y=0,z=0,k=1){
      const g=new T.Group();p.add(g);g.position.set(x,y,z);g.scale.setScalar(k);return g;
    }
    const unit=group(parent,...(o.at||[0,0,0]),o.k||1);
    let node=unit;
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
    // Группировка по узлу движения и материалу.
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
    // Трубка с отдельными плоскими торцами.
    function rod(c,a,d,r,n=10){
      const p=new T.Vector3(...a),q=new T.Vector3(...d),v=q.clone().sub(p).normalize();
      const u=(Math.abs(v.z)>.91?new T.Vector3(1,0,0):new T.Vector3(0,0,1)).cross(v).normalize();
      const w=v.clone().cross(u);
      const offsets=Array.from({length:n},(_,i)=>{
        const t=Math.PI*2*i/n;
        return u.clone().multiplyScalar(r*Math.cos(t)).addScaledVector(w,r*Math.sin(t));
      });
      const lo=offsets.map(f=>p.clone().add(f).toArray()),hi=offsets.map(f=>q.clone().add(f).toArray());
      band(c,lo,hi);poly(c,lo.reverse());poly(c,hi);
    }
    function pin(x,y,z,r){
      rod(shadow,[x,y,z-.55],[x,y,z+.12],r,12);
      rod(bright,[x,y,z+.09],[x,y,z+.64],r*.72,12);
      rod(shadow,[x,y,z+.62],[x,y,z+.72],r*.29,8);
    }
    // Линейки и сетки печатаются на самом листе, без объёмных нитей.
    function mark(c,x,y,z,w,h){poly(c,rect(x,y,z,w,h));}
    function stroke(c,x,y,X,Y,z,d){
      const k=d/2/Math.hypot(X-x,Y-y),u=-(Y-y)*k,v=(X-x)*k;
      poly(c,[[x-u,y-v,z],[X-u,Y-v,z],[X+u,Y+v,z],[x+u,y+v,z]]);
    }
    function clip(){
      // Верхняя грань листа, нижняя кромка прижима, ось, плоскость, ширина, высота барабана.
      const {w,h,type}=o;
      const [edge,lip,pivot,z,width,r]=({
        sheet:[h/2-1,h/2-12,h/2-.65,.45,47,2.4],
        folio:[194,186,197,5.5,53,2.6],
        folder:[h/2-.5,h/2-2.6,h/2+4,3,w*.36,1.66],
        id:[101.5,89,106,12,93,4.2],
        report:[110,104,111,.5,43,1.9],
        log:[79.5,69,80,4.5,58,2.6],
        docs:[106.5,93,106,-4.5,71,3.8]
      })[type];
      const axle=z+r*1.35,half=width*.5,dy=pivot-lip;
      // Прижимная губка с резиновой накладкой и загнутым краем.
      box(ink,0,lip+r*.45,z+r*.39,width-2,r*.9,r*.78,r*.27);
      box(steel,0,lip+dy*.57,z+.49*r,width,dy*.92,1.05*r,r*.41);
      box(bright,0,lip+.9*r,z+1.06*r,width-.75,r*.46,r*.44,r*.17);
      box(shadow,0,pivot-r*.63,z+.3*r,width-.9,r*1.96,r*1.76,r*.31);
      // Ось через два уха и две возвратные пружины.
      rod(shadow,[-half,pivot,axle],[half,pivot,axle],r*.57);
      rod(steel,[-.16*width,pivot,axle],[.16*width,pivot,axle],r*.83);
      for(const s of signs){
        const shaft=(a,d,radius,c)=>rod(c,[a*width*s,pivot,axle],[d*width*s,pivot,axle],r*radius);
        shaft(.31,.47,1,steel);
        shaft(.47,.51,.73,bright);
        for(let i=0;i<4;i++)shaft(.159+i*.037,.185+i*.037,.88,i%2?steel:bright);
        pin(s*width*.33,lip+dy*.51,z+1.02*r,.84*r);
      }
      if(type==='folder'){
        box(steel,0,pivot+1.6,axle-1.6,width*.57,4.4,1.9,.8);
        box(ink,0,pivot+3.46,axle-1.23,width*.51,2.08,3.54,.69);
      }
      if(type==='folio'){
        const pts=[[-12,pivot,axle],[-11,208,axle],[-8,211,axle],[8,211,axle],[11,208,axle],[12,pivot,axle]];
        for(let i=1;i<pts.length;i++)rod(steel,pts[i-1],pts[i],1.2);
        rod(shadow,[-7,211,axle],[7,211,axle],1.6);
      }
      // Реальная кромка пачки и пара накладок на нижнем торце планшета.
      const pageW=type==='folio'?w-12:type==='docs'?161:type==='folder'||type==='sheet'?w-2:0;
      if(pageW){
        for(const s of signs){
          box(leaf,s*pageW*.5,edge-h*.46,z-1.28,1.46,h*.91,1.4);
          box(bright,s*(pageW*.5+.32),edge-h*.46,z-1.26,1.37,h*.91,.42);
        }
      }
      if(type==='sheet'||type==='folio'){
        const y=type==='sheet'?-h/2-2.7:1.6;
        for(const s of signs){
          box(steel,s*(w/2-9),y,z-1.9,14,3,3.5,.85);
          box(shadow,s*(w/2-9),y+.65,z-.16,11,.48,.37);
        }
      }
      if(type==='report')for(const y of [71,40])mark(rule,0,y,.7,132,.95);
    }
    function cover(){
      // Корешок с отставом, каптал, ляссе между страницами.
      box(ink,-49,0,32.15,1.7,186,.81,.39);
      box(gold,-46.8,0,32.2,.82,187,.52);
      for(const s of signs){
        box(gold,-55,s*70,0,11.75,4.4,64.7,1);
        box(shadow,-55,s*65,0,11.52,1.3,64.3,.35);
        box(leaf,2,s*93,0,104,.85,51);
        box(gold,55.25,s*86,32.04,3.6,14,1.1,.65);
        box(gold,49.5,s*92,32.06,13.4,2.8,1.07,.63);
      }
      box(ribbon,33,98,3.75,14.7,16,.91,.4);
      // Вытесненная рамка на передней стороне.
      for(const s of signs){
        mark(gold,52,s*42,32.25,.84,61);
        mark(gold,-43,s*61.5,32.25,.84,23);
      }
    }
    function archive(){
      box(gold,0,5,25.15,114,2,.81,.38);
      for(const s of signs){
        box(shadow,54*s,-39,18.3,5.2,91,9,1);
        box(gold,52*s,-82,25.2,10,7,1.25,1.2);
        pin(52*s,-82,25.79,1.28);
      }
      node=o.page;
      box(leaf,0,74.8,17.88,99,1,.77);
      for(const s of signs)box(leaf,49.25*s,1,17.63,1.15,152,.72);
    }
    function door(){
      const {x,y,z,w,h,c}=o,ox=x-.4*w,oy=y-h*.5,r=w*.18;
      const at=a=>[ox+r*Math.cos(a),oy+r*Math.sin(a)];
      // Оба конца дуги принадлежат одной створке и одному проёму.
      for(let j=0;j<7;j++)stroke(c,...at(j*.19),...at((j+.57)*.19),z+.81,.91);
      stroke(c,ox,oy,...at(1.33),z+.84,1.91);
      rod(c,[ox,oy,z],[ox,oy,z+1.63],1.74,9);
    }
    function ruler(){
      // D=28 на рисунке, от оси отсчитываются диаметры и их четверти.
      box(gold,-53,0,1.9,106,9,1.8,.7);
      box(bright,-53,-3.95,2.76,105,.65,.36);
      for(let j=1;j<=15;j++){
        const d=j%4===0?6.6:j%2===0?4.8:2.9;
        mark(ink,-7*j,4.28-d/2,2.98,j%4===0?1.18:.78,d);
      }
      box(ink,-104,0,2.9,3.75,8.5,.56,.58);
      rod(steel,[0,0,-2],[0,0,3.5],6,16);pin(0,0,3.52,4.5);
    }
    function jaws(){
      // Кромки губок совпадают с проекцией наружного диаметра образца.
      for(const s of signs){
        box(steel,1,15.1*s,2.43,41,2.2,1.41,.4);
        box(shadow,23,16.5*s,2.24,10.6,10.1,3.8,1.11);
        pin(23,16.5*s,4.11,2.7);
      }
      for(let i=-1;i<=1;i++)mark(bright,23,i*7,2.19,3.4,.9);
    }
    function trace(){
      const {chart,cursor}=o;
      for(let i=0;i<=10;i++)mark(chartLine,chart[0][0]+i*16.8,-33,13.41,.95,i%5===0?5.4:3.64);
      for(const [x,y] of chart)rod(bright,[x,y,14.43],[x,y,14.74],1.92);
      // Общая абсцисса с подвижной чертой. По Y читается исходная ломаная.
      node=group(cursor);
      rod(tape,[0,0,.8],[0,0,1.76],4.7,16);
      rod(ink,[0,0,1.75],[0,0,2],2.47,12);
      const point=node;
      b.motion(()=>{
        const x=cursor.position.x;
        for(let i=1;i<chart.length;i++){
          const [a,y]=chart[i-1],[d,Y]=chart[i];
          if(x<=d||i===chart.length-1){point.position.y=y+(Y-y)*(x-a)/(d-a);break;}
        }
      });
    }
    function receipt(){
      for(let j=-9;j<=9;j++)mark(rule,5.63*j,61.5,1.17,3.7,.71);
      for(const s of signs){
        node=o.printer;
        box(steel,s*59,61,8,7.61,7.9,17,1.71);
        box(bright,0,62,8+7.13*s,114,1.12,1.1,.32);
        // Угол валиков определяется перемещением бумаги, в том числе при перемотке.
        const roll=node=group(o.printer,0,60,8+3.96*s);
        rod(shadow,[-56,0,0],[56,0,0],2.96,14);
        for(const x of [-47,47])box(steel,x,2.88,0,8,.17,.96);
        b.motion(()=>{roll.rotation.x=s*(parent.position.y-27)/2.96;});
      }
    }
    function ticket(){
      // Нижняя кромка заправлена в прижим над омметром.
      box(shadow,0,-34.77,1.61,130,5.24,1.56,1);
      box(steel,0,-32.2,2.11,127,1.27,1.43,.44);
      for(const s of signs)pin(57*s,-34.75,2.38,1.39);
      mark(rule,0,4,1.7,117,1);
    }
    function vru(){
      // Левая колонка — число квартир, справа мощность на одну квартиру.
      const kw=(s,y,c=white)=>b.label(unit,s,22,y,15,95,y?19:22,ink,c);
      const count=(n,y,c=white)=>b.label(unit,n,-49,y,15,40,y?19:22,ink,c);
      count('60',23);count('100',-23);count('72',0,o.light);
      kw('1,70 кВт',23);kw('1,50 кВт',-23);
      o.swap(kw('? кВт',0,o.light),kw('1,64 кВт',0,o.light));
      mark(o.light,0,0,14.64,142,22);
      mark(shadow,-27,0,15.08,1.22,66);
      for(const s of signs)mark(rule,0,11.75*s,14.75,142,.84);
    }
    function scale(){
      const minors=[1.5,2.5,4,6,7,8,9,12,14,16,18,25,30,35];
      for(const m of minors)mark(chartLine,o.X(m),-89.5,35,.98,7.5);
      mark(steel,0,-93.45,35,331,1);
    }
    function osc(){
      for(let j=0;j<=40;j++)mark(chartLine,-39+j*5,1,43.2,.63,j%5?2.45:5.25);
      for(let j=0;j<=20;j++)mark(chartLine,61,-45+j*4.6,43.21,j%5?2.45:5.25,.63);
    }
    switch(kind){
      case 'clip':clip();break;
      case 'archive':archive();break;
      case 'book':cover();break;
      case 'door':door();break;
      case 'ticket':ticket();break;
      case 'receipt':receipt();break;
      case 'trace':trace();break;
      case 'scale':scale();break;
      case 'rule':ruler();break;
      case 'jaws':jaws();break;
      case 'osc':osc();break;
      case 'vru':vru();break;
      case 'log':mark(rule,-.5,-4,4.23,1.21,122);break;
      case 'card':mark(rule,-23,-7,12.41,1.4,95);break;
      case 'schedule':
        for(const x of [-24,13,50,85])for(let i=0;i<13;i++)mark(rule,x,-54+9*i,.83,.94,5.62);
        break;
      case 'timing':
        for(const x of [31,70]){
          node=x===31?unit:o.second;
          for(let i=0;i<3;i++)mark(rule,x,-5-5*i,2.89,1,3.28);
        }
        break;
      default:throw Error('Неизвестный тип планшета '+kind);
    }
    for(const [target,colors] of byParent)for(const [color,{v,i}] of colors){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));
      geometry.setIndex(i);geometry.computeVertexNormals();
      const polished=[steel,gold,bright].includes(color);
      const material=new T.MeshStandardMaterial({color,roughness:polished?.39:.67,metalness:polished?.42:.03});
      const mesh=new T.Mesh(geometry,material);
      mesh.name='paper/'+kind;
      mesh.receiveShadow=true;mesh.castShadow=![rule,chartLine].includes(color);
      target.add(mesh);
    }
    return unit;
  }
  S.paperFinish=finish;
})();
