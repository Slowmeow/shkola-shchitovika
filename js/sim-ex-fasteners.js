/* Общая геометрия крепежа. Сохраняет центры отверстий, опорные плоскости,
   тип и поворот шлица, а также передний габарит исходного образца.
   Стандарт и момент затяжки по этой иллюстрации определить нельзя. */
(function(){
  'use strict';
  const jobs=new WeakMap(), shadow=0x253139, satin=0x89979b, zinc=0xd2d8d8;
  // Наружный радиус, задняя плоскость, опора, лицевая плоскость,
  // поворот, относительный полувылет второго плеча шлица.
  function size(code,r){
    switch(code){
      case 'bas':    return [r*1.28,-.22*r,.22*r,.74*r+.27,.65,.76];
      case 'cab':    return [r+1,-1,1,2.75,.73,0];
      case 'lab':    return [r*1.28,-.75,.75,2.35,.62,0];
      case 'logic':  return [r+1.3,-.9,.9,2.45,.62,0];
      case 'motor':  return [r,-1,-1,1.3,.62,0];
      case 'supply': return [r*1.14,-1,1,3.15,.64,.50];
      default: throw Error('Неизвестный вид крепежа '+code);
    }
  }
  function put(batches,x,y,z,r,code){
    const [rim,low,bed,head,turn,cross]=size(code,r);
    const v=Math.sin(turn),u=Math.cos(turn),rise=head-bed;
    const point=(a,b,h)=>[x+a*u-b*v,y+a*v+b*u,z+h];
    function poly(color,pts){
      if(!batches.has(color))batches.set(color,{coords:[],indices:[]});
      const {coords,indices}=batches.get(color),i=coords.length/3;
      for(const p of pts)coords.push(...p);
      for(let j=2;j<pts.length;j++)indices.push(i,i+j-1,i+j);
    }
    // Контуры в порядке обхода против часовой стрелки. Стенки кармана
    // направлены внутрь, шлиц является углублением в цельной головке.
    const a=.765,t=cross?.144:.159,small=!cross&&r<3.6;
    let outline=cross?
      [[a,t],[t,t],[t,cross],[-t,cross],[-t,t],[-a,t],
       [-a,-t],[-t,-t],[-t,-cross],[t,-cross],[t,-t],[a,-t]]:
      small?[[a,t],[0,t],[-a,t],[-a,0],[-a,-t],[0,-t],[a,-t],[a,0]]:
        [[a,t],[.26,t],[0,t],[-.26,t],[-a,t],[-a,0],
         [-a,-t],[-.26,-t],[0,-t],[.26,-t],[a,-t],[a,0]];
    // У прямого шлица дополнительные вершины наружной окружности
    // напротив торцов паза. Верхний пояс не пересекает его углы.
    let angles=cross?[15,45,75,105,135,165,195,225,255,285,315,345]:
      small?[21,90,159,180,201,270,339,360]:[21,54,90,126,159,180,201,234,270,306,339,360];
    if(r>10){
      // Крупные винты главного плана лучше читаются с плавной кромкой.
      angles=angles.flatMap((angle,i,v)=>[angle,(angle+(v[i+1]??v[0]+360))/2]);
      outline=outline.flatMap(([l,m],i,v)=>{
        const [p,q]=v[(i+1)%v.length];
        return [[l,m],[(l+p)/2,(m+q)/2]];
      });
    }
    const n=outline.length;
    const circle=(R,h)=>angles.map(t=>point(R*Math.cos(t*Math.PI/180),R*Math.sin(t*Math.PI/180),h));
    const recess=Math.min(rise*.63,r*.29);
    const slot=(k,h)=>outline.map(([l,m])=>point(l*r*k,m*r*k,h));
    function band(color,from,to,faceted=false){
      if(!batches.has(color))batches.set(color,{coords:[],indices:[]});
      const {coords,indices}=batches.get(color),start=coords.length/3;
      if(!faceted){
        for(const p of from)coords.push(...p);
        for(const p of to)coords.push(...p);
      }
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        if(faceted)poly(color,[from[i],from[j],to[j],to[i]]);
        else indices.push(start+i,start+j,start+n+j,start+i,start+n+j,start+n+i);
      }
    }
    const side=circle(rim,low);
    let rimTop=side;
    if(bed>low){
      const washer=circle(rim,bed-Math.min((bed-low)*.3,r*.08));
      rimTop=circle(r,bed);
      band(shadow,side,washer);band(satin,washer,rimTop);
    }
    poly(satin,side.slice().reverse());
    const collar=circle(r,head-Math.min(r*.17,rise*.52));
    const cap=circle(r*.862,head),mouth=slot(1,head),base=slot(.92,head-recess);
    band(satin,rimTop,collar);band(zinc,collar,cap);
    band(zinc,cap,mouth);band(shadow,mouth,base,true);
    const centre=point(0,0,head-recess);
    poly(shadow,[centre,...base,base[0]]);
  }
  function flush(T,list){
    // По три сетки на подвижное звено. Винты на соседних звеньях сохраняют
    // собственные трансформации, выбор мышью и подсветку во время разборки.
    for(const [parent,batches] of list)for(const [color,{coords,indices}] of batches){
      const shape=new T.BufferGeometry();
      shape.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      shape.setIndex(indices);shape.computeVertexNormals();
      const shade=new T.MeshStandardMaterial({color,roughness:color===shadow?.69:.38,metalness:color===shadow?.04:.49});
      const piece=new T.Mesh(shape,shade);
      piece.name='fastener/'+color.toString(16);
      piece.castShadow=piece.receiveShadow=true;parent.add(piece);
    }
    list.clear();
  }
  window.SHK.fastener=function(b,parent,x,y,z,r,code){
    let list=jobs.get(b);
    if(!list){
      list=new Map();jobs.set(b,list);
      // Первый вызов show выполняется до измерения границ и показа сцены.
      // После него новые кадры не перестраивают сетки.
      b.motion(()=>{if(list.size)flush(b.T,list);});
    }
    if(!list.has(parent))list.set(parent,new Map());
    put(list.get(parent),x,y,z,r,code);
  };
})();
