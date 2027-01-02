/* Кабельные образцы учебного стенда. Размеры, роли и показания принадлежат уроку.
   Ориентиры формы гофры и кабеля, без привязки учебных размеров к артикулу:
   https://www.dkc.ru/ru/catalog/86/91920/
   https://kamkabel.ru/upload/iblock/b07/130krluzenfl3uvkswdg4f16fdjfa2xg.pdf#page=16 */
(function(){
  'use strict';
  const S=window.SHK,cache=new WeakMap(),pi=Math.PI,tau=2*pi;
  const cu=0xcd753e,shave=0xec995d,face=0xd77b47,slate=0x516575,
    rubber=0x303d48,black=0x182634,grey=0x96a6b0,pale=0xd8dddc,
    blue=0x246cc4,green=0x268452,yellow=0xf3cb43;
  const metals=new Set([cu,shave,face,0xe79559,0xb66232,0xc16b36,0xd17c42]);
  function make(T,kind,o){
    const V=(...a)=>new T.Vector3(...a),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
    const stock=new Map(),seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
    function part(c){
      if(!stock.has(c))stock.set(c,{v:[],n:[],f:[]});
      return stock.get(c);
    }
    function add(p,v,n){
      p.v.push(v.x,v.y,v.z);p.n.push(n.x,n.y,n.z);
      return p.v.length/3-1;
    }
    function plane(c,a,b,d,e){
      const p=part(c),n=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
      const i=add(p,a,n);add(p,b,n);add(p,d,n);add(p,e,n);
      p.f.push(i,i+1,i+2,i,i+2,i+3);
    }
    function band(c,A,B,an,bn,closed=true){
      const p=part(c),m=A.length,k=p.v.length/3;
      for(let j=0;j<m;j++){add(p,A[j],an[j]);add(p,B[j],bn[j]);}
      for(let j=0;j<m-(closed?0:1);j++){
        const a=k+2*j,d=k+2*((j+1)%m);p.f.push(a,d,d+1,a,d+1,a+1);
      }
    }
    function disk(c,pt,n,R,back){
      const p=part(c),d=back?n.clone().negate():n,k=add(p,pt,d);
      for(const v of R)add(p,v,d);
      for(let j=0;j<R.length;j++){
        const a=k+1+j,b=k+1+(j+1)%R.length;p.f.push(k,back?b:a,back?a:b);
      }
    }
    const offset=(p,n,d)=>p.clone().addScaledVector(n,d);
    const radial=(a,U,W)=>U.clone().multiplyScalar(Math.cos(a)).addScaledVector(W,Math.sin(a));
    const stripe=(c,k)=>j=>(Math.floor((j+k/10)*4/k)%2===0?yellow:c);

    // Тело вращения. Каждый следующий ряд задаёт координату вдоль оси,
    // радиус и материал участка от предыдущего ряда. Нулевой радиус — диск.
    function turn(pos,axis,rows,m=24){
      const P=V(...pos),a=axis==='x'?X:axis==='y'?Y:Z,
        U=a===X?Y:a===Y?Z:X,W=a===X?Z:a===Y?X:Y;
      const rays=seq(m,j=>radial(tau*j/m,U,W));
      let A;
      for(let i=0;i<rows.length;i++){
        const [u,r,c]=rows[i],p=offset(P,a,u),B=rays.map(n=>offset(p,n,r));
        if(i){
          const [old,rr]=rows[i-1];
          if(!rr)disk(c,p,a,B,true);
          else if(!r)disk(c,offset(P,a,old),a,A,false);
          else {
            const normals=rays.map(n=>n.clone().multiplyScalar(u-old).addScaledVector(a,rr-r).normalize());
            if(typeof c==='function'){
              for(let j=0;j<m;j++){
                const k=(j+1)%m,ns=[normals[j],normals[k]];
                band(c(j),[A[j],A[k]],[B[j],B[k]],ns,ns,false);
              }
            }else band(c,A,B,normals,normals);
          }
        }
        A=B;
      }
    }
    function coat(pos,axis,lo,hi,r,core,c,m=24,striped=false){
      const t=Math.min((r-core)*.23,r*.073,(hi-lo)*.085),skin=striped?stripe(c,m):c;
      turn(pos,axis,[[lo,core+t*.35],[lo,r-t,skin],[lo+t,r,skin],[hi-t,r,skin],
        [hi,r-t,skin],[hi,core+t*.35,skin],[hi-t*.4,core,c],[lo+t*.4,core,c],[lo,core+t*.35,c]],m);
    }
    function solid(pos,axis,lo,hi,r,c,m=24){
      const t=Math.min(r*.08,(hi-lo)*.09);
      turn(pos,axis,[[lo,0],[lo,r-t,face],[lo+t,r,shave],[hi-t,r,c],[hi,r-t,shave],
        [hi,r*.79,face],[hi,0,c]],m);
    }

    // Гибкий провод с заданной касательной и непрерывным поперечным
    // сечением. Полосы окрашены на самом профиле и не выступают над ним.
    function flex(points,r,c,m=10,segments=0,paint=false,ref=Z){
      const path=new T.CatmullRomCurve3(points.map(v=>V(...v)));
      const pts=segments?path.getSpacedPoints(segments):path.points;
      const normal=(a,b)=>a.clone().sub(b).normalize();
      let A,AN,previous,U;
      for(let i=0;i<pts.length;i++){
        const p=pts[i],t=i===0?normal(pts[1],p):i===pts.length-1?normal(p,pts[i-1]):
          normal(pts[i+1],p).add(normal(p,pts[i-1])).normalize();
        // Перенос сечения сохраняет ориентацию при выходе вдоль Z.
        if(!i)U=V().crossVectors(Math.abs(t.dot(ref))>.97?Y:ref,t).normalize();
        else U.applyQuaternion(new T.Quaternion().setFromUnitVectors(previous,t)).normalize();
        previous=t;const W=V().crossVectors(t,U);
        const ns=seq(m,j=>radial(tau*j/m,U,W)),B=ns.map(n=>offset(p,n,r));
        if(!i)disk(c,p,t,B,true);
        else if(paint){
          const col=stripe(c,m);
          for(let j=0;j<m;j++){
            const k=(j+1)%m;
            band(col(j),[A[j],A[k]],[B[j],B[k]],[AN[j],AN[k]],[ns[j],ns[k]],false);
          }
        }else band(c,A,B,AN,ns);
        if(i===pts.length-1)disk(c,p,t,B,false);
        A=B;AN=ns;
      }
    }

    // Один путь трёх деталей. Радиус оси и положение обеих прямых
    // совпадают с центром и длиной подвижного шаблона.
    const arc=106*pi/2;
    function trace(s){
      const a=Math.max(0,Math.min(pi/2,(s-81)/106)),C=Math.cos(a),D=Math.sin(a);
      return [V(-44-106*C+Math.max(0,s-81-arc),-34+106*D+Math.min(s-81,0),11),V(-C,D,0)];
    }
    function bend(){
      const points=[0,...seq(25,i=>81+i*arc/24),81+arc+232];
      flex(points.map(s=>trace(s)[0].toArray()),14,blue,24);
      turn([0,72,11],'x',[[188.9,14],[189.45,13.3,blue],[189.45,8,blue],
        [190,7.8,shave],[190,0,cu]],24);
      turn([-150,-115,11],'y',[[-.03,0],[-.03,8,cu]],24);
    }
    function flute(){
      // Рифление из общей стенки с открытым сектором. Торец оставляет
      // подвижным губкам справа только сам кабель, без слоя гофры.
      const contour=[[0,17.4],[.18,17.4],[.29,20.93],[.37,21.4],
        [.63,21.4],[.71,20.93],[.82,17.4]];
      const rows=[];
      for(let i=0;i<26;i++)for(const [u,r] of contour)rows.push([(i+u)*12.8,r]);
      rows.push([26*12.8,17.4]);
      function shell(path,lo,hi,m,body,inner,edge){
        let L,R;
        for(const [s,r,d] of path){
          const [P,U]=trace(s),normals=seq(m+1,j=>radial(lo+(hi-lo)*j/m,U,Z));
          const A=normals.map(n=>offset(P,n,r)),B=normals.map(n=>offset(P,n,d));
          if(L){
            for(let j=0;j<m;j++){
              plane(body,L[j],L[j+1],A[j+1],A[j]);
              plane(inner,R[j+1],R[j],B[j],B[j+1]);
            }
            plane(edge,L[0],A[0],B[0],R[0]);plane(edge,L[m],R[m],B[m],A[m]);
          }
          if(!L)for(let j=0;j<m;j++)plane(edge,A[j+1],A[j],B[j],B[j+1]);
          L=A;R=B;
        }
        for(let j=0;j<m;j++)plane(edge,L[j],L[j+1],R[j+1],R[j]);
      }
      shell(rows.map(([s,r])=>[s,r,r-1.42]),pi-.63,tau+.63,16,grey,slate,pale);
      for(const s of [35,310]){
        shell([[s-6,23.9,21.42],[s-5,25,21.42],[s+5,25,21.42],[s+6,23.9,21.42]],
          pi-.38,tau+.38,16,rubber,slate,slate);
        const p=trace(s)[0];
        turn([p.x,p.y,0],'z',[[-24.5,0],[-24.5,11,rubber],[-22,11,rubber],
          [-21,8,slate],[-13.5,8,slate],[-12.6,6,rubber],[-12.6,0,rubber]],16);
      }
    }

    const trig=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    function helix(n,R,first,last,a,d=1){
      const count=Math.ceil(36*n);
      return seq(count+1,i=>trig(R,a+d*(i/count-1)*tau*n,first+(last-first)*i/count));
    }
    function roll(pts,tail,r,c,m=10){
      const ext=new T.CatmullRomCurve3([pts[pts.length-1],...tail].map(v=>V(...v)));
      const free=ext.getSpacedPoints(6*tail.length).slice(1).map(p=>p.toArray());
      flex(pts.concat(free),r,c,m);
    }
    function strap(x,y,z,r,depth,c){
      // Обхват ленты вокруг всей стопки витков в плоскости XZ.
      const k=depth/2-r;
      for(const s of [-1,1]){
        const A=seq(11,i=>V(x+s*r*Math.cos(i*pi/10),y-7,z+s*(k+r*Math.sin(i*pi/10))));
        const B=seq(11,i=>V(x+s*(r+1.6)*Math.cos(i*pi/10),y-7,z+s*(k+(r+1.6)*Math.sin(i*pi/10))));
        const up=v=>offset(v,Y,14);
        const a=[...A,V(x-s*r,y-7,z-s*k)],b=[...B,V(x-s*(r+1.6),y-7,z-s*k)];
        for(let i=1;i<a.length;i++){
          plane(c,b[i-1],up(b[i-1]),up(b[i]),b[i]);plane(c,a[i],up(a[i]),up(a[i-1]),a[i-1]);
          plane(c,b[i-1],b[i],a[i],a[i-1]);plane(c,up(a[i-1]),up(a[i]),up(b[i]),up(b[i-1]));
        }
      }
      turn([x,y,z+k+r+1.2],'z',[[0,4.4],[2.5,4.4,c],[3,3.8,c],[3,0,slate]],8);
    }
    function project(){
      const coil=helix(4.05,69,-29,29,pi*1.25,-1);
      roll(coil,[[-56,-32,37],[-47,-15,39],[-31,-9,36],[-24,-9,35],[-18,-9,35]],6.95,rubber);
      for(const s of [-1,1])strap(s*69,0,0,7.12,73,grey);
      // Три оси образуют треугольник уже в устье оболочки.
      const core=[[3.13,-1.82,0x916345],[0,3.62,0x23669a],[-3.13,-1.82,green]];
      for(let j=0;j<3;j++){
        const [u,v,c]=core[j],y=5-14*j;
        const path=seq(16,i=>{
          const t=i/15,f=t*t*(3-2*t);
          return [-18+t*41,(-9+u)*(1-f)+y*f,35+v*(1-f)];
        });
        flex(path,2.95,c,12,0,j===2);
        solid([0,y,35],'x',23,39,1.8,0xd17c42,12);
      }
    }
    function inspection(){
      const coil=helix(2.16,62,-24,11,-pi/2).map(([x,y,z])=>[x-114,y+42,z]);
      roll(coil,[[-93,-19,11],[-71,-13,11],[-63,-9,9],[-55,-9,9]],7.55,rubber);
      for(const s of [-1,1]){
        // Концы бирки удерживаются парой лент на бухте.
        const arms=[[0,8.52],[48,8.52],[53.4,18.3],[56,20.3],[60,20.3]];
        for(let i=1;i<arms.length;i++){
          const p=(j,y)=>V(-114+s*arms[j][0],y,arms[j][1]);
          const a=p(i-1,39),b=p(i,39),d=p(i,46),e=p(i-1,46);
          plane(slate,a,b,d,e);plane(slate,e,d,b,a);
        }
        strap(-114+s*62,42,-7,7.9,51,0x087d79);
        flex([[-55,-9+3.68*s,9],[-46,-9+6*s,8],[-32,-9+9*s,8],[-25,-9+9*s,8]],
          3.56,s<0?0x186bc3:0xb66232,12,14);
      }
    }
    function reel(){
      // Отвод идёт за передней щекой до выхода за радиус борта,
      // затем огибает кромку. Между витками нет отдельных стыков.
      const a=pi*.42;
      const low=helix(5.5,69.3,37,-30,a,-1);
      const turnback=seq(35,i=>{
        const f=(i+1)/36;
        return trig(69.3+12.6*(1-Math.cos(pi*f))*.5,a-f*tau,-30-6*Math.sin(pi*f));
      });
      const coil=low.concat(turnback,helix(5,81.9,-30,30,a,-1));
      roll(coil,[[42,86,29],[62,90,30],[76,90,39],[83,86,59],[91,76,75],
        [97,72.4,78],[101,72,78]],5.91,rubber,12);
      coat([0,72,78],'x',101,117,4,2.4,0x23669a,16);
      solid([0,72,78],'x',101,145.5,2.39,0xd17c42,16);
    }
    function holder(){
      const coil=helix(5,75,-30,30,.18);
      roll(coil,[trig(73,.41,31),trig(64,.65,31),trig(59,.9,31),trig(58.75,1.05,34),trig(58.75,1.1,40)],5.8,black);
    }
    function cheek(){
      // Несущий барабан под намоткой. Сход внутри свободного зазора
      // под передней щекой и отверстие под втулку огибают ступицу.
      turn([0,0,0],'z',[[-36,0],[-36,68.7,slate],[20,68.7,slate],[29,46,grey],
        [40,46,grey],[40,0,grey]],48);
      const seat=trig(58.75,1.1,0),color=0x71858d;
      const path=(p,r,n)=>seq(n,i=>new T.Vector2(p[0]+r*Math.cos(tau*i/n),p[1]+r*Math.sin(tau*i/n)));
      const rim=path([0,0],92,40),hole=path(seat,6.6,20),points=rim.concat(hole);
      const indices=T.ShapeUtils.triangulateShape(rim,[hole]),q=part(color);
      for(const z of [40,46]){
        const start=q.v.length/3,normal=V(0,0,z===40?-1:1);
        for(const v of points)add(q,V(v.x,v.y,z),normal);
        for(const [a,b,c] of indices)q.f.push(start+a,start+(z===40?c:b),start+(z===40?b:c));
      }
      turn([0,0,0],'z',[[40,92],[46,92,color]],40);
      // Парная втулка на передней щеке барабана.
      turn(seat,'z',[[37,6.3],[37,7.3,slate],[38,7.65,slate],[40,7.65,slate],
        [40,6.6,slate],[46,6.6,black],[46,7.65,slate],[47,7.65,rubber],
        [48.3,7,rubber],[48.3,6.3,black],[37,6.3,black]],20);
    }
    function outside(long){
      const count=long?86:50,last=long?86.3:74.4,span=pi-1.245+(long?2:1)*tau;
      const front=seq(count+1,i=>trig(58.75+(last-58.75)*i/count,1.245+span*i/count,55));
      front.unshift(trig(58.75,1.1,40),trig(58.75,1.1,46.6),trig(58.75,1.11,49.8),
        trig(58.75,1.14,52.4),trig(58.75,1.19,54.3));
      for(let j=1;j<=10;j++)front.push(trig(last+j*.29,pi+j*pi/20,55));
      roll(front,[[22,-90.3,55],[46,-87,55],[69,-84,55],[82,-81,48],[94,-77,20],
        [105,-73,2],[112,-73,0],[119,-73,0]],5.8,black);
    }
    function clip(pos,axis,inlet,r){
      const L=inlet,F=L+2*r;
      const rows=[[L,r*1.02],[L,r*1.38,black],[L+r*.22,r*1.59,rubber],
        [L+r*.84,r*1.59,rubber],[L+r*.89,r*1.47,black],[L+1.05*r,r*1.47,black],
        [L+1.08*r,r*1.75,slate],[F-.6,r*1.75,slate],[F,r*1.58,slate],
        [F,r*1.02,black],[L,r*1.02,black]];
      turn(pos,axis,rows,16);
    }

    function cut(){
      // Края изоляции на разрыве неподвижны. Концы меди не сходятся
      // даже в момент, когда урок показывает обводку и подпись.
      flex([[-129,-64,-26],[-76,-64,-26],[-47,-58,-26]],5,0x31854d,16,22,true);
      flex([[8,-64,-26],[70,-64,-26],[96,-64,-26],[103,-59,-26],
        [103,-52,-26],[103,-33,-26]],5,0x31854d,16,26,true);
      flex([[-47,-58,-26],[-41,-56.6,-26],[-37,-55,-26]],3,0xb66232,14,6);
      solid([0,-64,-26],'x',0,8,2.95,0xb66232,16);
    }
    function feed(){
      clip([0,0,-26],'x',46,5.25);
      clip([103,0,-26],'y',-61.9,5.25);
      turn([0,57,-26],'x',[[52,7.1],[52,8.35,black],[53,9,rubber],[56,9,rubber],
        [57,7,slate],[52,7.1,black]],20);
    }
    function pump(){
      flex([[80,-74,31],[81,-63,31],[90,-50,31],[92,7,29],[94,16,24],[91,22,12],
        [96,25,6],[104,25,6],[119,25,6]],4.6,black,12,46);
    }
    function section(){
      // На обратной стороне те же слои, что и на лицевой.
      coat([0,0,0],'z',-75.5,75.5,38,32,rubber,32);
      coat([0,0,0],'z',-75.5,78.5,32,27,0xd4dcde,32);
      coat([0,0,0],'z',-75.5,82,27,16,blue,32);
      solid([0,0,0],'z',-75.5,85,16,cu,32);
      turn([0,0,0],'z',[[80,27],[80.6,27.8,0x204b79],[81.3,27.8,0x204b79],[81.8,27,0x204b79]],32);
    }
    function column(){
      const p=[132,0,0];
      coat(p,'y',-78,26,31,28,slate,32);
      turn(p,'y',[[-78,0],[-78,28,pale],[27,28,pale],[27.5,27.5,pale],[27.5,0,pale]],32);
      for(const [x,z,c] of [[117,6,0x954a2b],[146,6,0x2479c2],[132,-14,0x248655]]){
        coat([x,0,z],'y',27.5,77,11,7,c,24,z<0);
        solid([x,0,z],'y',27.5,93.5,6.99,0xc16b36);
      }
    }
    switch(kind){
      case 'bend':bend();break;
      case 'flute':flute();break;
      case 'cross':section();break;
      case 'shed':coat([0,0,0],'x',-183,11,65,57,rubber,48);break;
      case 'core':coat([0,0,0],'x',-183,125,23,12.4,o.c,40,o.c===green);break;
      case 'copper':solid([0,0,0],'x',-183,183,12.2,cu,40);break;
      case 'strands':
        turn([0,0,0],'x',[[-202.5,0],[-202.5,3.32,o.c],[-202.3,3.58,o.c],
          [44.19,3.58,o.c],[44.5,3.32,o.c],[44.5,0,o.c]],16);break;
      case 'flex':coat([0,0,0],'x',-202.5,-59.5,28,19.7,blue,40);break;
      case 'column':column();break;
      case 'cut':cut();break;
      case 'feed':feed();break;
      case 'pump':pump();break;
      case 'gland':clip([0,25,6],'x',94.35,4.65);break;
      case 'project':project();break;
      case 'check':inspection();break;
      case 'reel':reel();break;
      case 'anchor':holder();break;
      case 'cheek':cheek();break;
      case 'outside':outside(o.long);break;
      case 'entry':clip([0,-68,0],'x',25,5.9);break;
      default:throw Error('Неизвестный образец кабеля '+kind);
    }
    const result=[];
    for(const [color,{v,n,f}] of stock){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      g.setIndex(f);
      result.push({g,color});
    }
    return result;
  }

  S.finishLead=function(b,parent,kind,x=0,y=0,z=0,opt={}){
    let built=cache.get(b);
    if(!built){built=new Map();cache.set(b,built);}
    const key=kind+JSON.stringify(opt);
    if(!built.has(key))built.set(key,make(b.T,kind,opt));
    for(const {g,color} of built.get(key)){
      const metal=metals.has(color);
      const mat=new b.T.MeshStandardMaterial({color,roughness:metal?.36:.58,metalness:metal?.52:.045});
      const mesh=new b.T.Mesh(g,mat);
      mesh.name='lead/'+kind;mesh.position.set(x,y,z);
      mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
    }
    return true;
  };
})();
