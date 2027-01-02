/* Условные корпуса модульных аппаратов. Размеры заданы в местных единицах
   исходных экспонатов. Маркировку, число полюсов и ход задаёт сам стенд.
   Единственные точки крепления — его корпус, крышка и подвижная клавиша. */
(function(){
  'use strict';
  const S=window.SHK;
  const ivory=0xf5f4ed, shell=0xdce1df, seam=0x9ca9aa, graphite=0x424e56,
        well=0x1b252b, metal=0xafbdc0, contact=0xc39c5c, lip=0x6a7579;
  const pair=[-1,1], cache=new WeakMap();

  // [ширина, полюсов, шаг, полувысота, задник, уступ, ось ввода провода,
  //  высота оси винта, радиус винта, высота его головки над уступом].
  // key — середина накладки в системе штатной клавиши, ширина и высота.
  function dimensions(kind,{n=1,w=0,h=0,rcd=false}){
    switch(kind){
      case 'din': return {body:[w,n,30,73,-8.5,30.5,14,58,5,6.2],
        key:[0,5,74,w-10,15],pivot:[0,-4,63,w-8,34],clip:78};
      case 'cab': {
        const k=w+1, span=k*(rcd?.5:.72);
        return {body:[w,n,k/2,44,-38,2,-20,35,Math.min(k*.18,5),3.7],
          key:[0,0,13.5,span-3,8],pivot:[rcd?-k*.16:0,-6,23,span,21],
          test:rcd?[k*.27,-5,21,6]:null};
      }
      case 'row': {
        const span=rcd?36:w-13;
        return {body:[w,n,46,95,-33,9,-11,75,7.6,4.2],
          key:[0,0,26.5,span,16],pivot:[rcd?-17:0,-9,43,span+7,47],
          test:rcd?[23,-8,37.5,13]:null,clip:99};
      }
      case 'lab': return {body:[55,1,55,100,-58,21,-3,79,10,3.3],
        key:[0,5,61.5,42,13],pivot:[0,-7,42,37,42],ribbed:true};
      case 'pair': return {body:[140,2,76,87.5,-53,25,5,69,9,3.3],
        key:[0,0,25.5,54,15],pivot:[-21,-4,45,60,43],test:[38,-5,42,14]};
      case 'symbols': return {body:[w,n,27,70,-27.5,27.5,1,56,n>1?7:9,2.9],
        key:[0,2,10,w-16,13],pivot:[0,9,47,w-12,44]};
      case 'test': return {body:[122,2,58,87.5,-32.5,22.5,-3,70,10,1.8],
        key:[0,0,29.5,83,14],pivot:[0,-18,63,84,56],test:[31,30,60.5,15]};
      case 'trip': return {body:[78,1,78,71.5,-25,25,-1,55,8,2.3],
        key:[0,0,10.5,53,18],pivot:[0,-12,32,52,49]};
      case 'mask': return {mask:[w,h]};
      default: throw Error('Неизвестный профиль аппарата '+kind);
    }
  }

  // Одна сетка на оттенок и кинематическое звено. Ни новых надписей,
  // ни растровых текстур. Повторяющиеся модули делят геометрию, но
  // подсветка при выборе остаётся независимой у каждой части стенда.
  function mould(T,kind,p){
    const stock=new Map();
    let node='body';
    function polygon(col,pts){
      const key=node+':'+col;
      if(!stock.has(key))stock.set(key,{node,col,xyz:[],tri:[]});
      const {xyz,tri}=stock.get(key),i=xyz.length/3;
      for(const v of pts)xyz.push(...v);
      for(let j=2;j<pts.length;j++)tri.push(i,i+j-1,i+j);
    }
    // Контуры в плоскости XY, передняя сторона в +Z.
    function join(col,a,b){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        polygon(col,[a[i],a[j],b[j],b[i]]);
      }
    }
    const rect=(x,y,z,w,h)=>[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]];
    function block(col,x,y,z,w,h,d,bevel=0){
      const a=rect(x,y,z-d/2,w,h),b=rect(x,y,z+d/2-bevel,w,h);
      join(col,a,b);polygon(col,a.reverse());
      if(!bevel)return polygon(col,b);
      const c=rect(x,y,z+d/2,w-2*bevel,h-2*bevel);
      join(col,b,c);polygon(col,c);
    }
    function hoop(x,y,z,r,profile){
      const ring=(a,h)=>Array.from({length:12},(_,i)=>{
        const t=i*Math.PI/6;
        return [x+r*a*Math.cos(t),y+r*a*Math.sin(t),z+h*r];
      });
      let a=ring(...profile[0]);
      for(const [rad,level,col] of profile.slice(1)){
        const b=ring(rad,level);join(col,a,b);a=b;
      }
    }
    // У закрытых этажных и квартирных щитов видна только маска. Не
    // додумываем скрытую схему, номиналы или тип аппарата за пластроном.
    function escutcheon(){
      const [w,h]=p.mask, full=!!h, key=full?h*.07:12, span=full?w*.74:16;
      const mid=full?-h*.02:-2.5, size=full?h*.184:23;
      const outer=full?w*.92:18.5, inner=span+.38;
      const z=full?-1.98:-3.67, depth=full?-8.76:-5.85;
      const back=rect(0,mid,depth,outer,size+3);
      const rim=rect(0,mid,z+.54,outer,size+3);
      const bevel=rect(0,mid,z+.89,outer-.87,size+2.03);
      const slot=rect(0,mid,z+.89,inner,size);
      const shadow=rect(0,mid,z+.14,inner-.4,size-1.6);
      join(shell,back,rim);join(ivory,rim,bevel);
      join(seam,bevel,slot);join(graphite,slot,shadow);polygon(well,shadow);
      // За полоской цветного пластика остаётся узкая рифлёная накладка.
      block(graphite,0,0,.24,span*.87,key*.68,1.26,.28);
      for(const s of pair)block(lip,0,s*key*.17,.89,span*.74,.51,.5,.1);
      block(ivory,0,0,.94,span*.68,.66,.42,.09);
      for(const s of pair)block(metal,s*(inner+.42)/2,mid,z+1,.49,key*.47,.65,.1);
    }
    function device(){
      const [w,n,pitch,h,rear,front,port,dy,r,lift]=p.body;
      const step=h-dy, cell=w/n;
      // Прямоугольная воронка ввода. В глубине видны две поверхности
      // зажима, одна из них латунная. Торец лежит на родной оси ввода.
      function socket(x,s){
        const a=Math.min(cell*.56,step*1.48,(front-port)*1.47,(port-rear)*1.44);
        const b=a*.83, y=h+(kind==='lab'?1:kind==='din'?1.1:kind==='row'?.6:0);
        const loop=(scale,d)=>rect(x,0,0,a*scale,b*scale).map(([u,v])=>[u,s*(y+d*a),port-s*v]);
        const back=loop(1.09,-.08),rim=loop(1.09,.11),mouth=loop(.92,.14),
              throat=loop(.70,.04),dark=loop(.62,.018);
        join(shell,back,rim);join(ivory,rim,mouth);join(lip,mouth,throat);
        join(graphite,throat,dark);polygon(well,dark);
        for(const side of pair)block(side===1?contact:metal,x,s*(y+.047*a),port+side*.213*a,a*.54,.054*a,.071*a);
      }
      // Литые рёбра, швы между полюсами, рамка утопленного винта.
      // Голова и прорезь винта уже есть на исходном макете.
      const outer=Math.min(r*1.67,cell*.45,(dy-(kind==='row'?64:h*.63))*.95,step*.83);
      const rim=Math.max(outer,r*1.14);
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*pitch;
        for(const s of pair){
          const y=s*dy;
          const z=front+lift, dz=lift/rim;
          hoop(x,y,z,rim,[[1,-dz-.12],[1,.06,shell],[.91,.145,ivory],
            [.78,.145,shell],[.70,.052,lip],[.70,-dz-.035,graphite]]);
          socket(x,s);
          if(i>0)block(seam,x-pitch/2,s*(h-step*.99),front+.08,r*.13,step*1.59,.32);
        }
      }
      const dk=rear+(front-rear)*.21;
      for(const s of pair){
        // Тонкий стык, скосы на боковой грани и ступень у плеча.
        block(seam,s*(w/2-.121),0,dk,.47,h*1.91,(front-rear)*.033);
        for(const t of pair){
          const y=t*(dy-step*.2);
          block(shell,s*(w/2-.19),y,front-r*.96,.82,step*1.47,r*1.22,.21);
          block(seam,s*(w/2-.14),y,front-r*.79,.58,step*.97,r*.17);
        }
      }
      // Зацепы на обороте. Пружинная защёлка с проушиной для отвёртки.
      const clip=Math.min(cell*.69,w*.71),foot=p.clip||h+r*.35;
      const depth=Math.min(r*.75,(port-rear)*.31);
      for(const s of pair){
        block(shell,0,s*h*.564,rear-depth*.31,w*.85,h*.38,depth*.76,.13);
        block(seam,0,s*h*.396,rear-depth*.82,w*.84,h*.056,depth*.51);
      }
      block(graphite,0,-h*.737,rear-depth*.38,clip,h*.53,depth*.91,.15);
      block(lip,0,-foot+r*.38,rear+.16*r,clip,r*.79,depth+1.23*r,.25);
      block(well,0,-foot+r*.36,rear+.84*r+depth/2,clip*.61,r*.31,.18*r);

      // В измерительном стенде две жилы выходят из окна трансформатора.
      // Отдельные вводные втулки ведут их в корпус. Боковины уходят с
      // крышкой и при разборке оставляют сердечник и жилы целиком видимыми.
      if(kind==='test'){
        for(const s of pair)for(const t of pair){
          block(shell,t*13,s*56,30,10,16,16,1.08);
          block(seam,t*13,s*56,36.8,6.1,14,3.8,.51);
        }
      }
      node='face';
      if(kind==='test'||kind==='pair'){
        const wide=kind==='test',half=wide?56:50,z=wide?30:14,d=wide?17:29;
        for(const s of pair){
          block(shell,s*(w/2-5),0,z,6,2*half-6,d,1);
          block(shell,0,s*(half-4),z,w-7,5,d,1);
        }
      }
      const [px,py,pz,pw,ph]=p.pivot;
      // Боковые щёчки маски, под ними проходит ось клавиши.
      const q=ph/43;
      for(const s of pair){
        const x=px+s*(pw/2+.24*q);
        block(seam,x,py,pz-2*q,1.91*q,ph+1.8*q,5*q,.41*q);
        block(lip,x,py,pz+.45*q,1.15*q,ph*.58,1.28*q,.18*q);
      }
      if(p.test){
        const [x,y,z,k]=p.test;
        hoop(x,y,z,k,[[1.19,-.12],[1.19,.04,seam],[1.095,.137,ivory],
          [1.01,.137,shell],[1.01,-.06,graphite]]);
      }
      // Ось и наружные металлические торцы. Для неподвижного образца
      // ось остаётся на крышке, для рабочего рычага накладка вращается.
      function pin(x,y,z,length,R){
        const band=(dx,k)=>Array.from({length:8},(_,i)=>{
          const a=i*Math.PI/4;
          return [x+dx,y+R*k*Math.cos(a),z+R*k*Math.sin(a)];
        });
        const a=band(-length/2,1),b=band(length/2,1);
        join(graphite,a,b);
        const stop=length/2+.55*R;
        for(const s of pair){
          const start=s<0?a.slice().reverse():b;
          const end=band(s*stop,.63);if(s<0)end.reverse();
          join(lip,start,end);polygon(metal,end);
        }
      }
      pin(px,py,pz,pw+q,2.35*q);
      node='key';
      const [x,y,z,width,height]=p.key, u=height/15;
      // Нескользящая накладка с загнутыми краями. Выемка посередине
      // оставляет исходную светлую полоску полностью открытой.
      for(const s of pair){
        const yy=y+s*4.12*u;
        block(graphite,x,yy,z-.76*u,width*.91,3.84*u,2.92*u,.59*u);
        block(lip,x,yy,z+.59*u,width*.78,.89*u,.85*u,.16*u);
      }
      if(p.ribbed){
        // У образца с литыми рёбрами их оставляем поверх накладки.
        for(const j of pair)block(shell,x,y+j*3*u,z+1.08*u,width*.77,.77*u,.54*u);
      }
      if(n>1 && !p.test){
        for(let i=1;i<n;i++)block(well,x+width*(i/n-.5),y,z+1.11*u,1.04*u,10.14*u,.51*u);
      }
    }
    if(p.mask)escutcheon();else device();
    const out=[];
    for(const {node,col,xyz,tri} of stock.values()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setIndex(tri);g.computeVertexNormals();
      out.push({node,col,g});
    }
    return out;
  }
  S.finishBreaker=function(b,body,key,kind,opt={}){
    const {T}=b,face=opt.face||body;
    let sets=cache.get(b);
    if(!sets){sets=new Map();cache.set(b,sets);}
    const id=[kind,opt.w,opt.h,opt.n,!!opt.rcd].join('/');
    if(!sets.has(id))sets.set(id,mould(T,kind,dimensions(kind,opt)));
    const anchors={body,face,key};
    for(const {node,col,g} of sets.get(id)){
      const steel=col===metal||col===contact;
      const m=new T.MeshStandardMaterial({color:col,metalness:steel?.54:.06,roughness:steel?.38:.62});
      const part=new T.Mesh(g,m);
      if(opt.at)part.position.set(...opt.at);
      part.name='breaker/'+kind+'/'+node;
      part.castShadow=part.receiveShadow=true;
      anchors[node].add(part);
    }
  };
})();
