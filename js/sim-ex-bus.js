/* Учебные шины, соединители и наконечники. Размеры и число контактов
   только из сцены. Ориентиры формы — руководство ШНИ и каталог PIN:
   https://cdn-01.iek.ru/media/original/d04475d8aff6cccccae8fec08dbf5fa755f33d3e665a442af1dfdb927eaa5433.pdf
   https://cdn-01.iek.ru/media/original/9a7ea4bad16e7250bf74c4f50c1d76b2c937e646eec56387cfd5d980836f4c84.pdf#page=2
   Не задают совместимость, допустимые токи, момент затяжки или сечение. */
(function(){
  'use strict';
  const S=window.SHK,sets=new WeakMap(),pi=Math.PI,both=[-1,1];
  const brass=0xcb9b4e,gold=0xe3bc75,aged=0x8d5e2a,cu=0xc16e39,bright=0xf09d68,
    steel=0x9caeb6,nickel=0xd4dedf,well=0x263440,grey=0x546470,
    white=0xe7ebe6,chalk=0xf7f7f1,blue=0x186bc3,green=0x31854d;
  const metals=new Set([brass,gold,aged,cu,bright,steel,nickel]);
  function make(T,kind,opt){
    const stock=new Map();
    const identity=(x,y,z)=>[x,y,z],right=(x,y,z)=>[z,x,y],up=(x,y,z)=>[x,z,-y];
    let place=identity;
    function axis(fn,emit){
      const base=place;
      place=(x,y,z)=>base(...fn(x,y,z));emit();place=base;
    }
    function face(col,pts,flip=false){
      if(!stock.has(col))stock.set(col,{v:[],f:[]});
      const {v,f}=stock.get(col),i=v.length/3;
      for(const pt of pts)v.push(...place(...pt));
      for(let j=2;j<pts.length;j++)f.push(i,i+j-(flip?0:1),i+j-(flip?1:0));
    }
    function join(c,a,b){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        face(c,[a[i],a[j],b[j],b[i]]);
      }
    }
    function rect(x,y,z,w,h,r=0){
      const l=w*.5,b=h*.5;
      if(r===0)return [[x-l,y-b,z],[x+l,y-b,z],[x+l,y+b,z],[x-l,y+b,z]];
      r=Math.min(r,l*.97,b*.97);
      const points=[];
      for(let i=0;i<4;i++)for(let j=0;j<=2;j++){
        const a=(i+j*.5)*pi*.5;
        points.push([x+(l-r)*(i===0||i===3?1:-1)+r*Math.cos(a),
          y+(b-r)*(i<2?1:-1)+r*Math.sin(a),z]);
      }
      return points;
    }
    function block(c,x,y,z,w,h,d,r=0,cap=c){
      const front=z+d/2,bevel=Math.min(r*.68,d*.33);
      const lower=rect(x,y,z-d/2,w,h,r),upper=rect(x,y,front-bevel,w,h,r);
      face(c,lower,true);join(c,lower,upper);
      if(!bevel)return face(cap,upper);
      const edge=rect(x,y,front,w-bevel*2,h-bevel*2,r-bevel);
      join(cap,upper,edge);face(c,edge);
    }
    const circle=(x,y,z,r,n=16)=>Array.from({length:n},(_,i)=>
      [x+r*Math.cos(i*2*pi/n),y+r*Math.sin(i*2*pi/n),z]);
    function collar(x,y,rows,n=16){
      let prev;
      for(const [z,r,c] of rows){
        const edge=circle(x,y,z,r,n);
        if(prev)join(c,prev,edge);
        prev=edge;
      }
    }
    function fill(col,outline,holes,flip=false){
      const xy=a=>a.map(([x,y])=>new T.Vector2(x,y));
      const points=outline.concat(...holes);
      for(const [i,j,k] of T.ShapeUtils.triangulateShape(xy(outline),holes.map(xy))){
        const a=points[i],b=points[j],c=points[k];
        const reversed=(b[0]-a[0])*(c[1]-a[1])<(c[0]-a[0])*(b[1]-a[1]);
        face(col,[a,b,c],reversed!==flip);
      }
    }

    // Втулка из одного металла, а не тёмная отметка на грани. Сквозные
    // отверстия по Y и резьбовые гнёзда по Z пользуются общим рядом осей.
    function bar(w,h,d,xs,r,head,ports,offset=0){
      const W=w/2,H=h/2,D=d/2,e=Math.min(.92,d*.059,h*.054);
      const flange=Math.min(.66,d*.045);
      const holes=xs.filter((x,i)=>!ports||!ports[i]);
      axis(up,()=>{
        for(const s of both){
          const z=s*H;
          const openings=holes.map(x=>circle(x,offset,z,r+flange));
          fill(brass,rect(0,0,z,w-2*e,d-2*e),openings,s<0);
        }
        for(const x of holes)collar(x,offset,[[H,r+flange],[H-flange,r,gold],
          [-H+flange,r,aged],[-H,r+flange,gold]]);
      });
      // Торцевые подводы учебного PEN и ГЗШ проходят в своих гнёздах.
      axis(right,()=>{
        for(const s of both){
          const port=ports&&ports[s<0?0:xs.length-1];
          const holes=[];
          if(port){
            const [y,rad,z]=port,entry=circle(y,0,s*W,rad+.32);
            const bore=circle(y,0,s*(W-.53),rad),seat=circle(y,0,s*(W-z),rad);
            holes.push(entry);
            if(s>0){join(gold,entry,bore);join(aged,bore,seat);}
            else{join(gold,bore,entry);join(aged,seat,bore);}
            face(aged,seat,s<0);
          }
          fill(brass,rect(0,0,s*W,h-2*e,d-2*e),holes,s<0);
        }
      });
      for(const s of both){
        // Шлифованные широкие плоскости и фаски вдоль длинных рёбер.
        face(brass,rect(0,0,s*D,w-2*e,h-2*e),s<0);
      }
      // По 12 фасок и 8 треугольных уголков вокруг пробитых плоскостей.
      for(let i=0;i<3;i++)for(const a of both)for(const b of both){
        const j=(i+1)%3,k=(i+2)%3,half=[W,H,D];
        const point=(s,t)=>{const p=[];p[i]=s*(half[i]-e);
          p[j]=a*(half[j]-(t?e:0));p[k]=b*(half[k]-(t?0:e));return p;};
        face(i===0?gold:brass,[point(-1,0),point(1,0),point(1,1),point(-1,1)],a*b>0);
      }
      for(const x of both)for(const y of both)for(const z of both){
        const a=[x*W,y*(H-e),z*(D-e)],b=[x*(W-e),y*H,z*(D-e)],
              c=[x*(W-e),y*(H-e),z*D];
        face(gold,[a,b,c],x*y*z<0);
      }
      for(const x of xs){
        const R=Math.min(H-e,head);
        collar(x,0,[[D-.05,R],[D+.19,R,aged],[D+.46,R*.94,gold],[D+.46,R*.81,brass],
          [D+.02,R*.76,aged]]);
      }
    }

    function mounted(){
      const {pitch:p,n,color,rest}=opt,w=n*p,h=p*.92;
      const xs=Array.from({length:n},(_,i)=>(i-(n-1)*.5)*p);
      bar(w,h,14,xs,p*.22,p*.32+1.54);
      // Опоры от заднего листа до ложемента. Фиксаторы расположены сбоку
      // от каналов и не перекрывают подход к верхним и нижним отверстиям.
      const rear=rest,foot=-26;
      for(const s of both){
        const x=s*(w/2-5);
        block(well,x,0,(rear+foot)*.5,13,h+3,foot-rear,1.3);
        block(color,s*(w+5)/2,0,-1.7,5,h+2,12.6,1.2);
        block(color,s*(w*.5+4),0,-10,4,h+8,15,1);
        for(const q of both)block(color,x,q*(h/2+2),-9,11,2.1,5,1);
      }
      block(color,0,0,-17.5,w+12,p+9,17,2);
      block(well,0,0,-8,w+2,h+.48,2,.56);
      // Низкая полка под штатной биркой N/PE, печать принадлежит стенду.
      block(color,-w/2-13,0,-12,24,12,8,1.2);
      block(color,-w/2-20,0,-1.1,30,17,15.4,1.2);
      for(const x of xs)for(const q of both)
        block(color,x,q*(p*.5+2.55),-8.6,p*.57,1.35,1.6,.41);
    }
    function mainBar(){
      const {w,n}=opt,linear=w===90;
      const xs=Array.from({length:n},(_,i)=>13+(w-26)*i/(n-1)-w*.5);
      const ports=linear?{0:[0,7.05,14],3:[0,7.05,14]}:
        n===6?{0:[-3,5.75,14],5:[-3,5.75,14]}:{0:[0,6.42,14]};
      bar(w,22,17,xs,n===6?5.3:6.62,7.72,ports);
      for(const s of both){
        const x=s*(w/2-12);
        // Старые центры изоляторов под крайними винтами. Никакой связи
        // с цветом провода: корпус и подпись остаются разными деталями.
        block(well,x,0,-25,19,32,5,1.6);
        block(grey,x,0,-16,15,23,13,1.8);
        block(well,x,0,-10,19,28,3,1.15);
        for(const y of [-12,12])block(grey,x,y,-9,11,2,2,.46);
        if(n===4)block(well,x,0,-28,16,24,1);
      }
    }
    function neutral(){
      bar(251,53,28,[-93,-31,31,93],10.3,22.2,null,1);
    }
    function pedestal(){
      // Передняя стенка в плоскости спинки шины. Защитные борта по
      // торцам не добавляют вымышленных посадочных мест для пятой жилы.
      block(blue,0,0,-2.5,267,82,18,4);
      block(well,0,-2,8.75,253,56,4.5,2);
      block(blue,0,36,11.8,38,19,13.4,1.6);
      for(const s of both) {
        block(blue,129*s,0,11.4,8.5,72,12.2,2.3);
        block(blue,0,36*s,9,252,4,5,1);
        for(const x of [-93,-31,31,93])block(blue,x,31.4*s,7.5,21,3,3,1);
      }
    }

    function joint(){
      // У двух демонстрационных стыков одинаковый внешний вид. Разница
      // нагрева задаётся самим опытом и не угадывается по форме колодки.
      block(white,0,0,-15,105,90,33,5);
      block(well,0,0,.4,98,68,6,3);
      block(well,0,0,3.8,84,55,3,2);
      for(const s of both){
        block(white,0,38*s,4,91,9,13,2);
        block(white,0,27*s,12,76,6,32,1.7);
        // Пара направляющих вокруг оси жилы X. Медная часть остаётся за
        // кромкой входа, а изоляция видна с обеих сторон корпуса.
        axis((x,y,z)=>[z*s,x*s,y+9],()=>{
          collar(0,0,[[31,15.3],[39,15.3,white],[41,14.4,white],
            [41,13.4,white],[40,13.3,well],[36,13.3,well],[35,9.3,gold],[31,9.3,brass]],20);
        });
      }
      block(brass,0,0,17,66,48,25,4);
      collar(0,0,[[29.2,22],[29.8,22,aged],[30.5,20.2,gold],[30.5,18.3,brass],[29.5,18,aged]],24);
    }
    function sample(){
      const r=opt.r;
      block(white,0,0,.5,117,69,27,3);
      block(white,24,0,16,68,43,10,2);
      block(well,-30,0,17,50,54,6,4);
      block(brass,-30,0,20.5,43,47,5,2);
      collar(-30,0,[[23,r+3.6],[23.6,r+3.4,gold],[23.6,r+.66,aged],[23,r*.93,aged]]);
      const reach=r===14?19:14;
      for(const s of both){
        // Меньшее гнездо сигнального зажима и широкое окно силового.
        const y=29*s;
        block(white,-30,y,16,46,10,10,1.1);
        block(well,-30,y,21.1,reach,7,1.6,1);
        block(gold,-30,y,21.82,reach-4,2,.64);
        block(white,25,s*28,16,57,3,6,.86);
      }
    }
    function cutBlock(){
      block(white,0,0,-37,180,118,22,6);
      block(white,0,-41,0,179,35,75,5);
      block(grey,0,-31,36.4,159,9,2,1.5);
      block(chalk,0,-32,37.5,146,3,1.8,.7);
      for(const x of [-72,72]){
        block(white,x,30,0,26,58,77,4);
        for(const y of [10,33,54])block(chalk,x,y,38,19,3,2,.9);
        block(grey,x,32,37.83,6,33,1.6,1);
        block(chalk,x,32,38.67,3,27,1,.6);
      }
    }
    function four(){
      block(0x13796f,0,0,-9,93,91,19,4);
      block(aged,0,0,.8,78,76,3,3);
      block(brass,0,0,5.25,73,71,6.5,2);
      for(const s of both)for(const d of both){
        block(0x13796f,s*39,d*39,2,12,12,8,2);
        block(green,s*39,d*39,6,7,7,3,1);
      }
      for(const [x,y] of [[25,0],[-25,0],[0,25],[0,-25]]){
        collar(x,y,[[8.45,10],[9.1,10,aged],[10.65,8.9,gold],[10.65,4.7,brass],
          [8.44,4.5,aged]]);
      }
    }
    function cap(){
      block(green,0,0,1.5,48,48,7,3.6);
      for(const a of both)for(const b of both)block(0x13796f,a*17,b*17,-3.3,11,11,3.4,2);
      for(const s of both)block(0x13796f,s*20,0,5,2,25,1.1,.5);
    }

    // В пластине 1P шесть зубьев образуют один общий контур, без
    // наложения отдельных брусков. Оси зубьев совпадают с вводами ряда.
    function pin(){
      const path=[[-134,104],[-132,102]];
      for(let i=0;i<6;i++){
        const x=(i-2.5)*46;
        path.push([x-7.5,102],[x-5.5,100],[x-5.5,63.4],[x-3.6,61.5],
          [x+3.6,61.5],[x+5.5,63.4],[x+5.5,100],[x+7.5,102]);
      }
      path.push([132,102],[134,104],[134,122],[132,124],[-132,124],[-134,122]);
      const wall=path.map(([x,y])=>[x,y,-13]),faceplate=path.map(([x,y])=>[x,y,-7]);
      join(bright,wall,faceplate);
      fill(cu,wall,[],true);fill(cu,faceplate,[]);
    }
    function cover(){
      block(white,0,113,-5,276,26,4,1.6);
      block(white,0,112,-15,275,24,4,1.5);
      block(chalk,0,126.25,-10,277,4.5,16,1.6);
      for(const s of both){
        block(grey,s*137,113,-10,7,30,18,2);
        block(white,s*137,113,-.73,3,21,.93,.35);
        block(chalk,0,113+10*s,-3,265,1.6,1.2,.52);
      }
      for(let i=-2;i<=2;i++)block(grey,i*46,113,-2.99,.76,9,.38);
    }
    function phases(){
      // Отдельные изоляционные каналы, без общего металла между фазами.
      // Снаружи видны девять отдельных выводов и сечения трёх дорожек.
      for(let j=0;j<3;j++){
        const z=8*j-8;
        block(white,0,.44,z,308,12.12,8,1);
        for(const s of both){
          block(grey,s*153,0,z,2.1,11,6.2,.8);
          block(white,s*153.6,0,z,1.5,8,4,1);
        }
      }
      block(white,0,-2,0,303,9,8,.75);
      for(let j=0;j<9;j++){
        const x=(j-4)*34;
        block(brass,x,-8.5,0,10,8,4,1);
        block(white,x,-6,0,15,2.6,14,1);
        for(let i=0;i<1+j%3;i++)block(grey,x+3.8*(i-(j%3)*.5),-.7,12,1.5,3.8,.34);
      }
    }

    // Левый торец — воронка, правый — сквозной металлический ствол.
    // Радиусы и ход согласованы с уже существующим пучком и поворотом.
    function ferrule(){
      // Край повторяет касательную и шаг скругления исходного торца.
      const bead=(x,r,lip,i)=>[x+lip*Math.sin(pi*i/5),r+lip*Math.cos(pi*i/5),nickel];
      axis(right,()=>{
        if(kind==='cuff')collar(0,0,[
          [66,37.8],[67.4,39,blue],[76,39,blue],[78,36,blue],[107,36,blue],
          [118,34,blue],[122.5,32,blue],[122.5,28.2,blue],[80,28.2,0x245495],
          [68,31,blue],[66,33,blue],[66,37.8,blue]],32);
        if(kind==='ferrule')collar(0,0,[
          [108.5,27.5],[117,27.5,steel],[123.5,23.7,nickel],[205,23.7,nickel],
          bead(204,22,1.6,2),bead(204,22,1.6,3),bead(204,22,1.6,4),[204,20.2,steel],
          [123.5,20.2,grey],[110,23,steel],[108.5,25,nickel],[108.5,27.5,nickel]],32);
        if(kind==='tip'){
          collar(0,0,[[-69.5,27],[-68,27,blue],[-62,27,blue],[-60,24,blue],
            [-37,24,blue],[-28,22,blue],[-23.5,19,blue],[-23.5,13,blue],
            [-52,15,0x245495],[-67,20,blue],[-69.5,22,blue],[-69.5,27,blue]],28);
          collar(0,0,[[-40,13.8],[-23.5,13,steel],[58.5,13,nickel],
            bead(60,11,1.3,1),bead(60,11,1.3,2),bead(60,11,1.3,3),[60,10,steel],[-25,10,grey],[-40,12,steel],[-40,13.8,nickel]],28);
        }
      });
    }
    // Изгиб цельной первичной шины в плоскости YZ. Рабочее окно
    // трансформатора и штатные центры крепления не смещаются.
    function elbow(){
      const {w,h,d,t,reach,s,fix}=opt,r=Math.max(h,t)+5;
      const cy=r-h/2,cz=d/2-r;
      const L=[[-h/2,-d/2]],R=[[h/2,-d/2]];
      for(let j=0;j<=10;j++){
        const a=j*pi/20;
        L.push([cy-r*Math.cos(a),cz+r*Math.sin(a)]);
        R.push([cy-(r-h)*Math.cos(a),cz+(r-t)*Math.sin(a)]);
      }
      L.push([reach,d/2]);R.push([reach,d/2-t]);
      axis((x,y,z)=>[x*s,y*s,z],()=>{
        const p=(a,k)=>[k*w/2,...a];
        function strip(a,b,c,flip=false){
          face(c,[p(a,-1),p(a,1),p(b,1),p(b,-1)],flip);
        }
        for(let i=1;i<L.length;i++){
          strip(L[i-1],L[i],cu);strip(R[i-1],R[i],cu,true);
          for(const k of both)face(bright,[p(L[i-1],k),p(R[i-1],k),p(R[i],k),p(L[i],k)],k<0);
        }
        strip(R[0],L[0],bright);strip(L[L.length-1],R[R.length-1],bright);
        const z=d/2;
        collar(0,fix,[[z-.04,10],[z+.16,9.8,bright],[z+.2,7.3,aged]]);
      });
    }
    function feed(){
      block(cu,0,0,0,238,23,17,3.8,bright);
      for(const x of [-96,-45,0,45,96])
        collar(x,0,[[8.36,9.5],[9.1,9,cu],[9.1,6.6,aged]]);
      for(const x of [-69,69]){
        block(well,x,0,-28.5,23,29,10,2.4);
        block(grey,x,0,-16,16,19,15,2);
        block(well,x,0,-10,21,23,3,1.3);
      }
    }
    function socket(){
      // Отдельные направляющие трёх раздельных зажимов розетки.
      block(white,-4,0,3.2,35,28,6,2);
      block(brass,0,0,7,22,22,10,1.4);
      collar(0,0,[[11.9,10],[12.25,9,gold],[12.25,5,aged]]);
      axis(right,()=>collar(0,-2,[[-25,8.8],[-22,10,white],[-10,10,white],[-8,10,brass],
        [-8,6.3,aged],[-24,6.3,aged],[-25,7.5,grey],[-25,8.8,white]]));
    }
    switch(kind){
      case 'feed':feed();break;
      case 'elbow':elbow();break;
      case 'socket':for(const v of [-51,0,51])axis((x,y,z)=>[x,y+v,z],socket);break;
      case 'mount':mounted();break;
      case 'main':mainBar();break;
      case 'neutral':neutral();break;
      case 'base':pedestal();break;
      case 'joint':joint();break;
      case 'sample':sample();break;
      case 'cut':cutBlock();break;
      case 'four':four();break;
      case 'cap':cap();break;
      case 'pin':pin();break;
      case 'cover':cover();break;
      case 'phases':phases();break;
      case 'cuff':case 'tip':case 'ferrule':ferrule();break;
      default:throw Error('Неизвестный вид соединителя '+kind);
    }
    const result=[];
    for(const [color,{v,f}] of stock){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.setIndex(f);g.computeVertexNormals();
      result.push({color,g});
    }
    return result;
  }

  S.finishBus=function(b,parent,kind,x,y,z,opt={}){
    const {T}=b;
    let cache=sets.get(b);
    if(!cache){cache=new Map();sets.set(b,cache);}
    const key=kind+JSON.stringify(opt);
    if(!cache.has(key))cache.set(key,make(T,kind,opt));
    for(const {color,g} of cache.get(key)){
      const metal=metals.has(color);
      const mat=new T.MeshStandardMaterial({color,roughness:metal?.36:.61,metalness:metal?.51:.07});
      const mesh=new T.Mesh(g,mat);
      mesh.name='bus/'+kind;mesh.position.set(x,y,z);
      mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
    }
    return true;
  };
})();
