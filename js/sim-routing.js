/* Учебная трасса. В копии хранятся только ссылки на изделия, точки и действия.
   Стена — в метрах мира Three.js. Жгут — в системе координат ed-core, мм. */
(function(){

  'use strict';
  const S=window.SHK, K=S.edCore, esc=S.esc, fmt=S.fmt;
  const catalog=()=>S.products||[], key=d=>d.brand+'|'+d.art;
  let index;
  const product=id=>(index??=new Map(catalog().map(d=>[key(d),d]))).get(id);
  const fields=d=>Object.fromEntries(d?.spec||[]);
  const mm=x=>parseFloat(String(x).replace(',','.'))||null;
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const length=pts=>pts.reduce((a,p,i)=>i?a+dist(p,pts[i-1]):0,0);
  const start=[0,1.66], finish=[-.444,2.31], left=-.444, right=.205, low=1.69, high=2.28;
  const cableID='ИВКЗ|00-00018927', tubeID='IEK|CTG20-20-K41-100I';
  const classes=['N','L','PE'],fixtures=['','single','tie','pad','clip','duct'];
  const hasLeader=d=>d.kind==='conduit'&&fields(d)['С протяжкой (зондом)']==='Да';
  const count=d=>Number(fields(d)['Жил']);
  const inspectable=d=>d?.kind==='cable'&&Number.isInteger(count(d))&&count(d)>0&&count(d)<=5;
  const create=()=>({v:1,tab:'wall',cable:cableID,sleeve:tubeID,groove:false,
    nodes:[[0,1.98,''],[-.444,1.98,'']],at:0,progress:0,detached:false,selected:'N',routes:[]});
  // Загруженный эскиз не может подменить артикулы, геометрию модели или число деталей.
  function valid(r){
    const num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
    const seq=(a,min,max,test)=>Array.isArray(a)&&num(a.length,min,max)&&a.every(test);
    const node=(n,wall)=>Array.isArray(n)&&n.length===3&&
      num(n[0],wall?left:0,wall?right:1)&&num(n[1],wall?low:0,wall?high:1)&&
      (wall?['','clip']:fixtures).includes(n[2]);
    const pos=(v,arr)=>Number.isInteger(v)&&num(v,0,arr.length-1);
    const plan=p=>p&&seq(p.nodes,2,7,n=>node(n,false))&&num(p.z,1,16)&&pos(p.at,p.nodes);
    const group=g=>g&&classes.includes(g.id)&&seq(g.keys,1,4,v=>typeof v==='string'&&v.length>0&&v.length<240)&&
      new Set(g.keys).size===g.keys.length&&seq(g.plans,2,2,plan)&&pos(g.use,g.plans);
    return !!(r&&r.v===1&&['wall','rear','section'].includes(r.tab)&&classes.includes(r.selected)&&
      (r.groove===undefined||typeof r.groove==='boolean')&&inspectable(product(r.cable))&&
      (hasLeader(product(r.sleeve)||{})||(r.sleeve===''&&r.detached))&&
      seq(r.nodes,1,7,n=>node(n,true))&&pos(r.at,r.nodes)&&num(r.progress,0,1)&&
      typeof r.detached==='boolean'&&(!r.detached||r.progress===1)&&
      seq(r.routes,0,3,group)&&new Set(r.routes.map(g=>g.id)).size===r.routes.length);
  }

  // Дуги сопрягаются с прямыми касательно. Длина, крепления, 3D и разрез
  // используют одни и те же вершины, включая укороченную дугу в узком месте.
  function fillets(nodes){
    const raw=[start,...nodes.map(n=>n.slice(0,2)),finish],pts=[start],fix=[];
    let minRadius=Infinity,conflict='';
    function add(p){if(dist(p,pts.at(-1))>1e-8)pts.push(p);}
    nodes.forEach((n,i)=>{
      const a=raw[i],b=raw[i+1],c=raw[i+2],u=dist(a,b),v=dist(b,c);
      const A=Math.atan2(b[1]-a[1],b[0]-a[0]),B=Math.atan2(c[1]-b[1],c[0]-b[0]);
      const turn=Math.atan2(Math.sin(B-A),Math.cos(B-A)),t=Math.tan(Math.abs(turn)/2);
      let centre=b;
      if(Math.min(u,v)<.001||Math.abs(turn)>3.13){
        conflict='Убери совпадение точек или разворот на месте.';
        add(b);
      }else if(t<1e-5)add(b);
      else {
        const d=Math.min(.13*t,.47*u,.47*v),R=d/t,sign=Math.sign(turn);
        minRadius=Math.min(minRadius,R);
        const first=mix(b,a,d/u),cx=first[0]-R*sign*Math.sin(A),cy=first[1]+R*sign*Math.cos(A);
        const steps=2*Math.ceil(Math.abs(turn)*6);
        for(let j=0;j<=steps;j++){
          const theta=A+turn*j/steps,p=[cx+R*sign*Math.sin(theta),cy-R*sign*Math.cos(theta)];
          if(j*2===steps)centre=p;
          add(p);
        }
      }
      if(n[2])fix.push(centre);
    });
    add(finish);
    const side=([x,y],b,c)=>(b[0]-x)*(c[1]-y)-(b[1]-y)*(c[0]-x);
    for(let i=1;i<pts.length;i++)for(let j=i+2;j<pts.length;j++){
      const a=pts[i-1],b=pts[i],c=pts[j-1],d=pts[j];
      if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)
        conflict='Трасса пересекает себя в плоскости стены. Разведи участки.';
    }
    return {pts,fix,minRadius:Number.isFinite(minRadius)?minRadius*1000:null,conflict};
  }

  function wall(r){
    const sleeve=product(r.sleeve),cable=product(r.cable),spec=fields(sleeve),data=fields(cable);
    const diameter=mm(data['Наружный диаметр по каталогу']),metal=spec['Материал']==='Сталь';
    const outer=mm(spec['Наружный диаметр']||spec['Наружный диаметр с оболочкой, макс.']);
    const inner=mm(spec['Внутренний диаметр по карточке']||spec['Внутренний диаметр, мин.']);
    const limit=mm(spec['Минимальный радиус изгиба в эксплуатации']);
    const other=mm(spec['Внутренний диаметр в руководстве (справочно)']);
    const {pts,fix,minRadius,conflict}=fillets(r.nodes);
    let issue=conflict;
    if(!issue&&minRadius&&minRadius<outer/2)issue='В этом повороте стенки модели пересекаются. Раздвинь точки.';
    if(!issue&&limit&&minRadius&&minRadius+.0001<limit)
      issue=`Изгиб оси ${fmt(minRadius)} мм теснее ${fmt(limit)} мм, указанных для рукава в эксплуатации.`;
    if(!issue&&diameter&&inner&&diameter>=inner)
      issue='По этим размерам просвета нет. Сравни другой кабель или трубу.';
    const clip=catalog().find(d=>d.kind==='fixing'&&fields(d)['Тип']==='Клипса для трубы'&&mm(fields(d)['Диаметр трубы'])===outer);
    const vec=([x,y])=>[x,y,.023];
    return {points:pts.map(vec),length:length(pts),clips:fix.map(vec),progress:r.progress,detached:r.detached,cores:count(cable),
      metal,diameter,outer,inner,other,limit,minRadius,issue,clip,cable,sleeve,pitch:mm(spec['Шаг гофры'])};
  }


  // Идентификатора провода мало: после перестановки клемм это уже другой путь.
  // Временно пропавшая жила не получает креплений и не меняет чужую длину.
  const signature=w=>[w.id,K.keyOf(w.a),w.a.slot,K.keyOf(w.b),w.b.slot].join('|');
  const members=(P,id)=>P.wires.filter(w=>w.cond===id&&(w.a.line||w.b.line)).slice(0,3);
  function fresh(P,id){
    const W=K.W(P),H=K.H(P),near=id==='L'?K.railY(0)+57:id==='PE'?H-44:37;
    const variant=x=>({z:5,at:1,nodes:[near,(near+H-18)/2,H-18].map(y=>[x,y/H,''])});
    return {id,keys:members(P,id).map(signature),use:0,plans:[variant(.5),variant(16/W)]};
  }
  function rear(P,g,use=g.use){
    const W=K.W(P),H=K.H(P),plan=g.plans[use],z=plan.z;
    const centre=plan.nodes.map(([x,y])=>[x*W,y*H,z]);
    const wires=members(P,g.id).filter(w=>g.keys.includes(signature(w)));
    const tracks=[],fittings=[],hits=new Set();
    const rails=Array.from({length:P.rows},(_,i)=>{
      const r=K.rail(P,i),plate=r.kind==='plate';
      return {id:(plate?'Панель ':'Рейка ')+(i+1),x:K.G.SD+r.off*K.G.MOD,y:K.railY(i),
        w:r.mods*K.G.MOD,h:plate?r.h:35,z0:plate?0:.5,z1:10.15};
    });
    const blocks=P.devs.map(d=>{
      const b=K.devGeo(d);
      return {...b,id:d.id,y:b.y+b.h/2,z0:10.15,z1:76};
    });
    function check([x,y,h],radius,wide=radius){
      if(h<radius)hits.add('Стенка');
      if(x<wide||x>W-wide||y<wide||y>H-wide)hits.add('Край');
      for(const b of [...rails,...blocks]){
        if(h+radius>=b.z0&&h-radius<=b.z1&&x+wide>=b.x&&x-wide<=b.x+b.w&&Math.abs(y-b.y)<=b.h/2+wide)hits.add(b.id);
      }
    }
    function ends(e){
      const p=K.endInfo(P,e),[dx,dy]=K.exitDir(P,e),depth=e.dev?40:e.bus?16:32;
      const d=e.dev?7:0;
      return [[p.x+dx*d,p.y+dy*d,depth],[p.x+dx*(d+12),p.y+dy*(d+12),depth]];
    }
    for(const [i,w] of wires.entries()){
      const delta=(i-(wires.length-1)/2)*3.6;
      const pts=centre.map(([x,y])=>[x+delta,y,z]),radius=.69+.56*Math.sqrt(w.mm2||2.5);
      const full=[...ends(w.a),...pts,...ends(w.b).reverse()];
      for(let j=1;j<pts.length;j++){
        const a=pts[j-1],b=pts[j],steps=Math.max(1,Math.ceil(dist(a,b)/2));
        for(let k=0;k<=steps;k++)check(mix(a,b,k/steps),radius);
      }
      tracks.push({w,full,pts,radius,length:length(full)/1000});
    }
    if(tracks.length)plan.nodes.forEach(([, ,type],i)=>{
      if(!type)return;
      const one=type==='single'||type==='clip';
      if(one&&signature(tracks[0].w)!==g.keys[0])return;
      const path=one?tracks[0].pts:centre;
      const a=path[i],b=path[i+1]||path[i-1];
      if(type==='duct'&&dist(a,b)<1)return;
      const wide=one?2.3:tracks.length*1.8+1.5;
      if(type==='pad'){
        const data=fields(product('IEK|UHP30-25-100')),h=mm(data['Высота']);
        check([a[0],a[1],h/2],h/2,mm(data['Ширина'])/2);
        if(z-1.5<h)hits.add('Площадка');
      }else check(a,type==='duct'?4:2,wide);
      fittings.push({type,a,b,wide});
    });
    return {W,H,rails,blocks,tracks,fittings,centre,hits:[...hits],plan,
      total:tracks.reduce((n,t)=>n+t.length,0),missing:g.keys.length-tracks.length};
  }

  function bom(r,P){
    const x=wall(r),groups=r.routes.map(g=>rear(P,g));
    const paths=new Map(groups.flatMap(g=>g.tracks.map(t=>[t.w.id,t.length])));
    // Существующие эскизные метки заменяем только на выбранных жилах копии.
    const rows=K.bom({...P,wires:P.wires.map(w=>paths.has(w.id)?{...w,fastener:''}:w)},paths);
    function add(d,label,qty=1,unit='шт'){
      if(!qty)return;
      const name=d?.name||label+' · эскиз',brand=d?.brand||'',art=d?.art||'';
      const row=rows.find(v=>(v.brand||'')===brand&&v.art===art&&v.name===name&&v.unit===unit);
      if(row)row.qty=Math.round((row.qty+qty)*1000)/1000;
      else rows.push({name,brand,art,qty:Math.round(qty*1000)/1000,unit});
    }
    add(x.cable,'Кабель',x.length,'м');
    if(x.sleeve)add(x.sleeve,'Труба',x.length,'м');
    add(x.clip,x.sleeve?'Держатель трубы':'Клипса кабеля',x.clips.length);
    for(const g of groups)for(const {type,a,b} of g.fittings){
      if(type==='pad')add(product('IEK|UHP30-25-100'),K.FASTENERS.pad);
      if(type==='single'||type==='tie'||type==='pad')add(product('IEK|UHH31-D036-200-100'),K.FASTENERS.tie);
      if(type==='clip')add(null,K.FASTENERS.clip);
      if(type==='duct')add(null,'Кабель-канал',dist(a,b)/1000,'м');
    }
    return rows;
  }


  function clearGeo(group){
    group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
    group.clear();
  }
  function part(T,parent,geometry,color,metalness=.1){
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness,roughness:.55,side:T.DoubleSide}));
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  // Продольный вырез. При движении меняются только диапазоны индексов двух
  // буферов и положение наконечника, геометрия стены остаётся на видеокарте.
  function pipe(T,scene,initial){
    const group=new T.Group();
    group.userData={kind:'route',id:'wall'};
    scene.add(group);
    let stamp,draw,tint;
    function highlight(hex){
      tint=hex;
      group.traverse(o=>{if(o.isMesh)o.material.emissive.set(hex||0);});
    }
    function build(x){
      clearGeo(group);
      // Палитра и шаг гофры следуют выбранной карточке. Шесть сечений
      // на шаг дают выпуклый гребень с собственными светом и тенью.
      const ribs=[.89,.91,.995,1,.99,.915];
      const n=Math.min(5400,Math.ceil(x.length/(x.pitch?x.pitch/6000:.0016)));
      const pts=x.points,samples=[];
      let i=1,sum=0;
      for(let j=0;j<=n;j++){
        const s=x.length*j/n;
        while(i<pts.length-1&&sum+dist(pts[i-1],pts[i])<s){sum+=dist(pts[i-1],pts[i]);i++;}
        samples.push(mix(pts[i-1],pts[i],(s-sum)/dist(pts[i-1],pts[i])));
      }
      const dirs=samples.map((p,j)=>{
        const a=samples[j-1]||p,b=samples[j+1]||p;
        return Math.atan2(b[1]-a[1],b[0]-a[0]);
      });
      const ring=18;
      function skin(radius,start,sweep,kind,tint){
        const pos=[],idx=[],shade=[],g=new T.BufferGeometry(),ribbed=kind==='sleeve';
        for(let j=0;j<=n;j++){
          const [px,py,pz]=samples[j],angle=dirs[j];
          const factor=ribbed?ribs[j%6]:1;
          const r=radius*factor;
          for(let k=0;k<=ring;k++){
            const t=start+sweep*k/ring,shift=Math.cos(t)*r;
            pos.push(px-shift*Math.sin(angle),py+shift*Math.cos(angle),pz+Math.sin(t)*r);
            if(ribbed){const v=1-(1-factor)*3.2;shade.push(v,v,v);}
            if(j&&k){
              const p=j*(ring+1)+k;
              idx.push(p-ring-2,p-ring-1,p,p-ring-2,p,p-1);
            }
          }
        }
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        g.setIndex(idx);g.computeVertexNormals();
        const mesh=part(T,group,g,tint,ribbed&&x.metal?.37:.08);
        if(ribbed){
          g.setAttribute('color',new T.Float32BufferAttribute(shade,3));
          mesh.material.vertexColors=true;
        }
        return g;
      }
      const bare=!x.sleeve,outer=(x.outer||x.diameter||9)/2000,opened=!x.detached;
      if(!bare)skin(outer,opened?Math.PI*.73:0,opened?Math.PI*1.54:Math.PI*2,'sleeve',x.metal?'#3a424c':'#aab0b3');
      const cable=skin((x.diameter||8)/2000,0,Math.PI*2,'cable','#171a20');
      const inset=bare?Math.round(.055*n/x.length):0;
      if(bare){
        // Открытый фрагмент у входа — учебная вырезка оболочки.
        const cores=new T.Group();
        cores.position.set(...samples[inset]);
        cores.rotation.z=dirs[inset]+Math.PI;
        const scale=outer/3;
        cores.scale.setScalar(scale);
        group.add(cores);
        coreSet(T,cores,x,.051/scale);
      }
      const probe=skin(.0009,0,Math.PI*2,'probe','#df9a35');
      const tip=new T.Group();group.add(tip);
      const jacket=(x.diameter||8)/2000;
      const cuff=part(T,tip,new T.CylinderGeometry(.0022,jacket+.00085,.013,20),'#c57a24');
      cuff.rotation.z=-Math.PI/2;cuff.position.x=-.003;
      const eye=part(T,tip,new T.TorusGeometry(.0022,.00067,7,24),'#f8b25c',.48);
      eye.position.x=.005;
      for(const u of [-.008,-.006,-.004]){
        const radius=(jacket+.00085)+(.0022-jacket-.00085)*(u+.0095)/.013+.0003;
        const ring=part(T,tip,new T.CylinderGeometry(radius,radius,.0012,20),'#f1ba67');
        ring.rotation.z=Math.PI/2;ring.position.x=u;
      }
      for(const p of x.clips){
        const near=samples.reduce((best,q,j)=>dist(q,p)<dist(samples[best],p)?j:best,0);
        const clip=part(T,group,new T.BoxGeometry(.012,2*outer+.007,.023+outer+.003),'#c4cbd0');
        clip.position.set(p[0],p[1],(.023+outer+.003)/2);clip.rotation.z=dirs[near];
      }
      draw=t=>{
        const cut=Math.round(t*n),stride=6*ring;
        const end=x.detached?cut:cut-Math.round(.008*n/x.length);
        const first=Math.min(n,cut+Math.round(.005*n/x.length));
        cable.setDrawRange(inset*stride,Math.max(0,end-inset)*stride);
        probe.setDrawRange(first*stride,(n-first)*stride);
        tip.visible=!x.detached;tip.position.set(...samples[cut]);tip.rotation.z=dirs[cut];
      };
    }
    function update(x){
      const next=JSON.stringify([x.points,x.clips,x.detached,x.cable?.art,x.sleeve?.art]);
      if(next!==stamp){build(x);stamp=next;highlight(tint);}
      draw(x.progress);
    }
    update(initial);
    return {group,update,highlight,dispose(){group.removeFromParent();clearGeo(group);}};
  }

  // Временная группа повторяет реальные точки редактора. Исходные группы
  // не изменяются и снова видны сразу после закрытия или отмены.
  function bundle(T,model,r,P){
    const host=new T.Group(),hidden=[];
    host.userData={kind:'route',id:'rear'};
    model.root.add(host);
    const vec=([x,y,z])=>new T.Vector3(x,-y,z);
    for(const g of r.routes){
      const view=rear(P,g);
      for(const {w,full,radius} of view.tracks){
        const orig=model.groups.find(o=>o.userData.kind==='wire'&&o.userData.id===w.id);
        if(orig){hidden.push([orig,orig.visible]);orig.visible=false;}
        const pts=full.filter((p,i)=>!i||dist(p,full[i-1])>.01).map(vec);
        const curve=new T.CurvePath();
        for(let i=1;i<pts.length;i++)curve.add(new T.LineCurve3(pts[i-1],pts[i]));
        const color=K.WCOL[w.color]?.[1]||K.WCOL[{L:'brown',N:'blue',PE:'yg'}[g.id]][1];
        const mesh=part(T,host,new T.TubeGeometry(curve,Math.ceil(curve.getLength()/2),radius,10,false),color);
        mesh.userData={kind:'wire',id:w.id};
        if(g.id==='PE'){
          const geo=mesh.geometry,idx=geo.index.array,green=[],yellow=[];
          for(let i=0;i<idx.length;i++)(Math.floor(i/6)%5<2?yellow:green).push(idx[i]);
          const stripe=part(T,host,geo.clone().setIndex(yellow),'#f7d331');
          geo.setIndex(green);stripe.userData=mesh.userData;
        }
      }
      for(const {type,a,b,wide} of view.fittings){
        const dx=b[0]-a[0],dy=b[1]-a[1],duct=type==='duct';
        const mount=part(T,host,new T.BoxGeometry(2*wide,duct?dist(a,b):3.6,duct?8:4.7),duct?'#aab5bb':'#f8f6e8');
        mount.position.copy(vec(duct?mix(a,b,.5):a));
        mount.rotation.z=Math.atan2(dx,dy);
        if(type==='pad'){
          const d=fields(product('IEK|UHP30-25-100')),h=mm(d['Высота']);
          const plate=part(T,host,new T.BoxGeometry(mm(d['Ширина']),mm(d['Длина']),h),'#dde4e3');
          plate.position.set(a[0],-a[1],h/2);
        }
      }
    }
    return ()=>{hidden.forEach(([o,v])=>{o.visible=v;});host.removeFromParent();clearGeo(host);};
  }

  const wallXY=([x,y])=>[150+x*214,173-(y-1.66)*214];
  const rearScale=g=>Math.min(157/g.W,176/(g.H+30));
  const rearXY=(g,[x,y])=>[92+(x-g.W/2)*rearScale(g),103+(y-g.H/2)*rearScale(g)];
  const line=pts=>'M'+pts.map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join('L');
  const label=(x,y,text,size=13,color='var(--fg)')=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle">${esc(text)}</text>`;
  // Пиктограммы указывают на предмет или действие, подпись остаётся доступной.
  const paths={
    wall:'M3 4h6v5H3z M6 9v3a2 2 0 0 0 2 2h8a2 2 0 0 1 2 2v1 M15 17h6v4h-6z',
    section:'M12 2.5a9.5 9.5 0 1 0 .01 0 M12 6.7a2 2 0 1 0 .01 0 M8.7 12.6a2 2 0 1 0 .01 0 M15.3 12.6a2 2 0 1 0 .01 0',
    rear:'M2 7h20M2 17h20M5 5v14h6V5z M14 5v14h5V5z M7 12h2 M16 12h1',
    undo:'m8 4-6 6 6 6M2 10h12a6 6 0 0 1 6 6v3',
    sleeve:'M3 7h18v10H3z M6 6v12M10 6v12M14 6v12M18 6v12',
    cable:'M2 8h10v8H2zM12 10h1c3 0 3-4 6-4h3 M12 14h1c3 0 3 4 6 4h3M12 12h10',
    count:'M6 4v16M12 4v16M18 4v16 M4 8h4M10 8h4M16 8h4',
    selected:'M4 20V4m5 16V4m5 16V4m5 16V4M2 10h19v4H2z',
    fix:'M3 5h18v14H3zM6 8h12v8H6zM9 10v4m6-4v4',
    arrow:'m6 9 6 6 6-6',
    add:'M4 12h16M12 4v16',remove:'M4 12h16',
    clip:'M5 3v9a7 7 0 0 0 14 0V3M2 3h5m10 0h5M4 21h16M12 21v-2',
    groove:'M2 6h5v10h10V6h5M2 20h20',
    play:'M7 4v16l13-8z',pause:'M8 5v14m8-14v14',
    pull:'M2 12h19m-6-6 6 6-6 6M3 8v8',
    clear:'M5 7h14m-11 0V4h8v3 M7 7l1 13h8l1-13',
    reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
    loupe:'M10 3a7 7 0 1 0 .01 0 M15 15l6 6 M10 7v6 M7 10h6',
    drag:'m12 2-3 3m3-3 3 3m-3-3v20m0 0-3-3m3 3 3-3M2 12l3-3m-3 3 3 3M2 12h20m0 0-3-3m3 3-3 3'
  };
  const ico=id=>`<svg class="rt-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
  const btn=(id,text,on=false,optional='',symbol=id)=>`<button type="button" data-rt="${id}"${on?' aria-pressed="true"':''} ${optional}>${paths[symbol]?ico(symbol):''}${text}</button>`;
  const choice=(id,title,options)=>`<label class="rt-choice" data-kind="${id}">${ico(id)}<select data-choose="${id}" aria-label="${title}">${options}</select>${ico('arrow')}</label>`;
  const option=(value,title,current)=>`<option value="${esc(value)}"${current===value?' selected':''}>${esc(title)}</option>`;
  const disabled=test=>test?'disabled':'';
  const metres=x=>fmt(x,3)+' м';
  const dot=([x,y],i,at)=>`<g data-pin="${i}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="Точка ${i+1}. Двигай стрелками" aria-pressed="${at===i}">
    <circle r="19" fill="transparent"/><circle class="rt-dot" r="10"/>${label(0,4,i+1,12,at===i?'white':'var(--accent)')}</g>`;
  const iconFix=([x,y],type)=>`<g transform="translate(${x} ${y})" fill="var(--dev)" stroke="#667883" stroke-width="1.5">
    ${type==='pad'?'<rect x="-12" y="-12" width="24" height="24" rx="2"/>':''}
    <rect x="${type==='single'?-5:-10}" y="-3" width="${type==='single'?10:20}" height="6" rx="2"/></g>`;

  function wallDrawing(r,x){
    const path=line(x.points.map(wallXY)),size=35,ratio=size/(x.outer||20);
    const inner=(x.inner||0)*ratio,cable=x.sleeve?Math.min(39,(x.diameter||0)*ratio):size;
    const tube=x.metal?'#65717c':'#a2afb9',stroke=x.issue?'var(--danger)':'#71808a';
    const bend=x.minRadius?`R ${fmt(x.minRadius,0)} мм`:'Прямой участок';
    const section=x.diameter&&(x.inner||!x.sleeve)?`
      <circle r="${size}" fill="${tube}"/><circle r="${inner}" fill="var(--bg-inset)"/>
      <circle r="${cable}" fill="#24384b" stroke="${x.issue?stroke:'none'}" stroke-width="2"/>
      ${coreLayout(x.cores).map(({color,y,z,radius})=>`<circle cx="${z*cable/3}" cy="${-y*cable/3}" r="${radius*cable/3}" fill="${color}"/>`).join('')}`:
      `<circle r="${size}" fill="none" stroke="${tube}" stroke-width="5"/>${label(0,7,'?',24)}`;
    return `<svg viewBox="0 0 340 211" role="group" aria-label="Разрез трубы от щита до коробки">
      ${r.groove?`<path d="${path}" fill="none" stroke="#a5998b" stroke-width="31" stroke-linejoin="round"/>
        <path d="${path}" fill="none" stroke="#d7ccbd" stroke-width="26" stroke-linejoin="round"/>
        <path d="M216 18 H229 V102 H317 V18 H330 V109 H216 Z" fill="#c6baa9" stroke="#958878" stroke-width="1.5"/>`:''}
      ${x.sleeve?`<path d="${path}" fill="none" stroke="${stroke}" stroke-width="20" stroke-linejoin="round"/>
      <path d="${path}" fill="none" stroke="${tube}" stroke-width="18" stroke-linejoin="round"/>
      <path d="${path}" fill="none" stroke="#cdd4db" stroke-width="18" stroke-dasharray="2 3"/>
      <path d="${path}" fill="none" stroke="#e5edf1" stroke-width="11"/>
      <path d="${path}" fill="none" stroke="#b16718" stroke-width="2.6"/>`:''}
      <path data-draw d="${path}" fill="none" stroke="#1b222a" stroke-width="8" pathLength="1" stroke-dasharray="${r.progress} 2"/>
      <g fill="#e0e5e9" stroke="#8394a1"><rect x="36" y="12" width="38" height="23" rx="4"/>
      <rect x="125" y="172" width="50" height="28" rx="3"/></g>
      <circle data-tip r="5.5" fill="#e6922b" stroke="white" opacity="${+!r.detached}"/>
      ${label(111,27,'Коробка')}${label(150,191,'Щит',13,'#27323b')}
      ${x.clips.map(p=>iconFix(wallXY(p),'clip')).join('')}
      <g transform="translate(273 64)">${section}</g>
      ${label(273,120,x.sleeve?`Внутри ${x.inner?fmt(x.inner)+' мм':'—'}`:'Без трубы')}
      ${label(273,138,`Кабель ${x.diameter?fmt(x.diameter)+' мм':'—'}`)}
      ${label(273,166,bend,13,x.issue?'var(--danger)':'var(--fg-muted)')}
      ${label(273,190,metres(x.length),18)}
      ${r.nodes.map((n,i)=>dot(wallXY(n),i,r.at)).join('')}</svg>`;
  }

  function rearDrawing(g){
    const {W,H,rails,blocks,tracks,centre,hits,plan}=g,s=rearScale(g),xy=p=>rearXY(g,p);
    const rectangle=(x,y,w,h,fill,stroke='none')=>{
      const [u,v]=xy([x,y]);
      return `<rect x="${u}" y="${v}" width="${w*s}" height="${h*s}" fill="${fill}" stroke="${stroke}"/>`;
    };
    const clash=hits.some(h=>h.startsWith('Рейка'));
    const zx=v=>209+v*5.2;
    return `<svg viewBox="0 0 340 211" role="group" aria-label="Путь жгута и разрез рейки">
      ${rectangle(0,0,W,H,'var(--bg)','var(--border-strong)')}
      ${blocks.map(b=>rectangle(b.x,b.y-b.h/2,b.w,b.h,hits.includes(b.id)?'var(--danger-subtle)':'var(--bg-muted)','var(--border)')).join('')}
      ${rails.map(b=>rectangle(b.x,b.y-b.h/2,b.w,b.h,hits.includes(b.id)?'#e28472':'#a1afbb')).join('')}
      ${tracks.map(t=>`<path d="${line(t.full.map(xy))}" fill="none" stroke="${K.COND_COL[t.w.cond]}" stroke-width="2.6" stroke-linejoin="round"/>`).join('')}
      ${g.fittings.map(f=>f.type==='duct'?`<path d="${line([xy(f.a),xy(f.b)])}" stroke="#8495a5" stroke-width="12" opacity=".7"/>`:iconFix(xy(f.a),f.type)).join('')}
      ${label(257,25,'Разрез',15)}
      <rect x="201" y="41" width="8" height="114" fill="#9aabb7"/>
      <path d="M262 56 H216 V133 H262 M260 44 V66 M260 123 V145" fill="none" stroke-width="7" stroke="${clash?'#d25546':'#8497a7'}"/>
      <path d="M${zx(plan.z)} 36 V155" stroke-width="13" stroke="${tracks[0]?K.COND_COL[tracks[0].w.cond]:'var(--fg-muted)'}" stroke-linecap="round" opacity="${clash?1:.64}"/>
      ${label(300,100,'Рейка',13,clash?'var(--danger)':'var(--fg-muted)')}
      ${label(224,175,'Стенка',13,'var(--fg-muted)')}
      ${label(254,197,clash?'До рейки 0,5 мм':'Сбоку от рейки',13)}
      ${centre.map((p,i)=>dot(xy(p),i,plan.at)).join('')}</svg>`;
  }


  const materialLink=(d,text)=>{
    const doc=d.docs.find(([,u])=>u.includes('#page='))||[d.art,d.link];
    return `<a href="${esc(doc[1])}" target="_blank" rel="noopener noreferrer">${esc(text)} · ${esc(d.art)}${doc[1].includes('#page=')?' · стр. '+esc(doc[1].split('#page=')[1]):''} ↗</a>`;
  };
  function explanation(x){
    if(!x.sleeve)return (x.issue?esc(x.issue)+' ':'')+'Допустимость открытой прокладки не проверена.';
    return `${x.issue?`<strong class="rt-conflict">${esc(x.issue)}</strong> `:''}`+
      (!x.diameter||!x.inner?'Не хватает размеров. Проход не проверен.':
      'Совместимость и изгиб кабеля не проверены.');
  }
  function cableChoice(r,x){
    const cables=catalog().filter(d=>inspectable(d)&&count(d)===x.cores);
    return choice('cable','Кабель',cables.map(d=>option(key(d),d.name+' · '+d.brand,r.cable)).join(''));
  }
  function wallControls(r,x,running,zoomed){
    const action=running?'Пауза':r.detached?'Повторить':r.progress===1?'Снять протяжку':r.progress?'Продолжить':'Протянуть';
    const sleeve=choice('sleeve','Труба с протяжкой',option('','Без трубы',r.sleeve)+catalog().filter(hasLeader).map(d=>{
        const f=fields(d),size=f['Наружный диаметр']||f['Номинальный диаметр'];
        return option(key(d),(f['Материал']==='Сталь'?'Металлорукав ':'Гофра ')+size,r.sleeve);
      }).join(''));
    return `<div data-picture>${wallDrawing(r,x)}</div>
    ${x.sleeve?`<div class="rt-pull">
      <div class="rt-metrics"><span><i class="rt-swatch"></i>Кабель <b data-fed></b></span><span><i class="rt-swatch rt-lead"></i>Зонд <b data-rest></b></span></div>
      <input data-slide="progress" aria-label="Протянуто" type="range" min="0" max="1" step=".001" value="${r.progress}" ${disabled(r.detached)}>
      ${btn('pull',action,false,'class="rt-main"',running?'pause':r.detached?'reset':r.progress===1?'pull':'play')}
    </div>`:''}
    <div class="rt-pick"><div class="rt-row">${sleeve}${x.sleeve?btn('zoom',zoomed?'Вся стена':x.metal?'Рукав 3D':'Гофра 3D',zoomed,'class="rt-zoom"','loupe'):''}</div>${cableChoice(r,x)}</div>
    ${S.simConduit?.info(x.sleeve)||''}
    <div class="rt-tools">${btn('add','Изгиб',false,disabled(r.nodes.length>=7))}${btn('remove','Убрать',false,disabled(r.nodes.length<=1))}
      ${btn('clip','Клипса'+(x.clips.length?' · '+x.clips.length:''),!!r.nodes[r.at][2])}${btn('groove','Штроба',!!r.groove)}</div>
    <span class="rt-note rt-tip">${ico('drag')}Тяни точку или двигай стрелками.</span>
    ${r.groove?'<strong class="rt-note">Выемка условная. Штробление не проверено.</strong>':''}
    <div class="rt-note" data-why>${explanation(x)}</div>
    <details data-info><summary>Размеры и источники</summary>
      <div class="rt-sources">
      <span>Участок до коробки. Смета берёт длину по оси целиком, без запаса. Сечение линии в схеме при сравнении кабелей не меняется.</span>
      ${x.sleeve?`<span>Труба снаружи ${fmt(x.outer)} мм. Внутри ${fmt(x.inner)} мм${x.other?' по карточке и '+fmt(x.other)+' мм в руководстве':''}. ${x.limit?'Радиус в эксплуатации от '+fmt(x.limit)+' мм.':'Ограничение радиуса для трубы не указано.'}</span>
      ${materialLink(x.sleeve,'Труба')}`:''}${materialLink(x.cable,'Кабель')}
      ${x.clip?materialLink(x.clip,'Клипса'):'Крепление только на эскизе. Артикул не выбран.'}
      </div>
    </details>`;
  }
  function rearReason(x){
    return `${x.hits.length?`<strong class="rt-conflict">Помеха на эскизе — ${esc(x.hits.slice(0,3).join(', ').toLowerCase())}.</strong> `:''}Зазор не проверен.`;
  }
  function rearControls(r,P,g,saved){
    if(!g.keys.length)return '<p>Подключи жилу линии в учебной схеме, затем вернись к прокладке.</p>';
    const x=rear(P,g),other=rear(P,g,1-g.use),names=['А','Б'],f=x.plan.nodes[x.plan.at][2];
    const variants=[x,other];
    if(g.use===1)variants.reverse();
    return `<div data-picture>${rearDrawing(x)}</div>
      <div class="rt-row rt-plans">
      ${choice('selected','Жилы жгута',classes.filter(id=>members(P,id).length||r.routes.some(y=>y.id===id)).map(id=>option(id,id,g.id)).join(''))}
      ${variants.map((v,i)=>btn('plan'+i,names[i]+' · '+metres(v.total),i===g.use)).join('')}</div>
      <div class="rt-row rt-distance">
        <label for="rt-depth">До оси <b data-depth>${fmt(x.plan.z)} мм</b></label>
        <input id="rt-depth" data-slide="z" type="range" min="1" max="16" step=".5" value="${x.plan.z}">
      </div>
      <div class="rt-note" data-why>${rearReason(x)}</div>
      ${x.missing?'<div class="rt-conflict">Часть связей изменилась. Отсутствующие жилы и их крепления исключены из расчёта.</div>':''}
      <div class="rt-row rt-pick"><span>Точка ${x.plan.at+1}</span>
      ${choice('fix','Крепление в выбранной точке',['Без крепления','Стяжка одной жилы','Стяжка жгута','Площадка и стяжка','Клипса одной жилы','Канал до соседней точки'].map((title,i)=>option(fixtures[i],title,f)).join(''))}</div>
      <div class="rt-row rt-actions">${btn('add','Точка',false,disabled(x.plan.nodes.length>=7))}
      ${btn('remove','Убрать',false,disabled(x.plan.nodes.length<=2))}
      ${saved?btn('clear','Снять жгут'):btn('lay','Проложить',false,'class="rt-main"')}</div>
      <span class="rt-note rt-tip">${ico('drag')}${saved?'Путь и крепления учтены в смете.':'Тяни точки или сравни пути А и Б.'}</span>
      <details data-info><summary>Жилы и крепления</summary><div class="rt-sources">
        ${x.tracks.map(({w,length})=>`<span>№ ${esc(w.num)} · ${esc(K.endName(P,w.a))} → ${esc(K.endName(P,w.b))} · ${metres(length)}</span>`).join('')}
        <span>Пути показаны без запаса. Смета добавляет запас редактора. Одиночное крепление относится к первой жиле. Для клипсы и канала пока нет артикула. Размер пучка и допустимость крепления сверь отдельно.</span>
        ${materialLink(product('IEK|UHH31-D036-200-100'),'Стяжка')}${materialLink(product('IEK|UHP30-25-100'),'Площадка')}
      </div></details>`;
  }


  function mount(el,r,P,opt={}){
    const root=document.createElement('div'),history=[];
    root.className='rt-lab';el.replaceChildren(root);
    const q=s=>root.querySelector(s),snapshot=()=>JSON.stringify(r),onWall=()=>r.tab==='wall';
    const current=()=>onWall()?r:group.plans[group.use];
    const changed=()=>opt.change?.();
    const preview=(back=false)=>opt.preview?.(wall(r),back);
    let frame=0,group,drag,sliding,saved,closeSection,zoomed=false;
    function remember(){
      const value=snapshot();
      if(history.at(-1)!==value)history.push(value);
      if(history.length>25)history.shift();
    }
    function stop(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;
    }
    function commit(){
      if(!onWall()&&!saved&&group.keys.length){
        r.routes.push(group);saved=group;
      }
    }
    function progress(x=wall(r)){
      if(!x.sleeve)return;
      q('[data-fed]').textContent=metres(x.length*r.progress);
      q('[data-rest]').textContent=r.detached?'снят':metres(x.length*(1-r.progress));
      q('[data-slide]').value=r.progress;
      const path=q('[data-draw]'),point=path.getPointAtLength(path.getTotalLength()*r.progress);
      path.setAttribute('stroke-dasharray',r.progress+' 2');
      q('[data-tip]').setAttribute('cx',point.x);
      q('[data-tip]').setAttribute('cy',point.y);
    }
    function paint(){
      const opened=q('[data-info]')?.open,active=document.activeElement?.dataset;
      const selector=active&&['rt','pin','choose','slide'].find(k=>k in active);
      closeSection?.();closeSection=null;
      if(r.tab==='rear'){
        if(!members(P,r.selected).length&&!r.routes.some(g=>g.id===r.selected))
          r.selected=classes.find(id=>members(P,id).length)||r.selected;
        saved=r.routes.find(g=>g.id===r.selected);
        group=saved||fresh(P,r.selected);
      }
      root.innerHTML=`<div class="rt-row rt-tabs">${btn('wall','Стена',onWall())}${btn('section','Кабель 3D',r.tab==='section')}${btn('rear','За рейкой',r.tab==='rear')}
        ${btn('undo','',false,'aria-label="Отменить" title="Отменить действие (Ctrl+Z)" '+disabled(!history.length))}</div>`+
        (onWall()?wallControls(r,wall(r),frame,zoomed):r.tab==='section'?sectionControls(r,wall(r)):rearControls(r,P,group,!!saved));
      if(r.tab==='section')closeSection=inspect(root,wall(r));
      if(onWall())progress();
      if(opened&&q('[data-info]'))q('[data-info]').open=true;
      if(selector)q(`[data-${selector}="${active[selector]}"]`)?.focus({preventScroll:true});
    }
    function finish(back=false){
      preview(back);paint();changed();
      q('[data-picture],.rt-cable')?.classList.add('rt-flash');
    }
    function updateView(){
      if(onWall()){
        const x=wall(r);
        q('[data-picture]').innerHTML=wallDrawing(r,x);
        q('[data-why]').innerHTML=explanation(x);
        progress(x);
      }else{
        const x=rear(P,group);
        q('[data-picture]').innerHTML=rearDrawing(x);
        q('[data-depth]').textContent=fmt(x.plan.z)+' мм';
        q('[data-why]').innerHTML=rearReason(x);
        q(`[data-rt="plan${group.use}"]`).textContent=['А','Б'][group.use]+' · '+metres(x.total);
      }
      preview(!onWall());
    }
    function pull(){
      if(frame){stop();finish();return;}
      remember();
      if(r.detached){r.progress=0;r.detached=false;finish();return;}
      if(r.progress===1){r.detached=true;finish();return;}
      const before=r.progress,t0=performance.now(),x=wall(r);
      const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?300:clamp(x.length*4800,3500,10000);
      let last=t0;
      function tick(now){
        r.progress=clamp(before+(now-t0)/duration,0,1);
        x.progress=r.progress;
        progress(x);opt.preview?.(x,false);
        if(r.progress===1){frame=0;paint();changed();return;}
        if(now-last>650){last=now;changed();}
        frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
      paint();
    }
    function undo(){
      if(!history.length)return;
      stop();Object.assign(r,JSON.parse(history.pop()));
      finish(true);
    }
    function action(id){
      if(id==='pull'){pull();return;}
      if(id==='zoom'){zoomed=!zoomed;opt.zoom?.(zoomed?'pipe':'wall');paint();return;}
      if(id==='undo'){undo();return;}
      stop();
      if(id==='wall'||id==='rear'||id==='section'){
        if(zoomed)opt.zoom?.('wall');
        zoomed=false;r.tab=id;paint();changed();return;
      }
      remember();
      const p=current(),n=p.at;
      if(id==='clear')r.routes=r.routes.filter(g=>g!==group);
      else {
        commit();
        if(id==='add'){
          const i=onWall()?n:Math.min(n,p.nodes.length-2);
          const a=p.nodes[i],b=p.nodes[i+1]||finish;
          const [x,y]=mix(a.slice(0,2),b,.5);
          p.at=i+1;
          p.nodes.splice(p.at,0,[x,onWall()?clamp(y,low,high):y,'']);
        }
        if(id==='remove'){
          p.nodes.splice(n,1);
          p.at=Math.min(n,p.nodes.length-1);
        }
        if(id==='clip')p.nodes[n][2]=p.nodes[n][2]?'':'clip';
        if(id==='groove')r.groove=!r.groove;
        if(id==='plan0'||id==='plan1')group.use=Number(id.slice(-1));
      }
      finish(!onWall());
    }
    root.onclick=e=>{
      const target=e.target.closest('[data-rt]');
      if(target&&!target.disabled)action(target.dataset.rt);
    };
    root.oninput=e=>{
      const k=e.target.dataset.slide;
      if(!k)return;
      stop();
      if(!sliding){remember();sliding=true;}
      commit();
      if(k==='progress'){r.progress=+e.target.value;progress();preview();}
      else {current().z=+e.target.value;updateView();}
    };
    root.onchange=e=>{
      if(e.target.dataset.slide){sliding=false;finish(!onWall());return;}
      const k=e.target.dataset.choose;
      if(!k)return;
      stop();
      const value=e.target.value;
      if(k==='selected'){r.selected=value;paint();changed();return;}
      remember();
      if(k==='fix'){commit();current().nodes[current().at][2]=value;}
      else {
        if(k==='count'){
          const choices=catalog().filter(d=>inspectable(d)&&count(d)===+value);
          r.cable=key(choices.find(d=>mm(fields(d)['Наружный диаметр по каталогу']))||choices[0]);
        }else r[k]=value;
        r.progress=r.sleeve?0:1;r.detached=!r.sleeve;
        if(!r.sleeve&&zoomed){zoomed=false;opt.zoom?.('wall');}
      }
      finish(!onWall());
    };
    function move(x,y){
      const p=current(),node=p.nodes[p.at];
      if(onWall()){
        node[0]=clamp(Math.round(x*1000)/1000,left,right);
        node[1]=clamp(Math.round(y*1000)/1000,low,high);
      }else{
        node[0]=clamp(x,.02,.98);node[1]=clamp(y,.02,.98);
      }
    }
    root.onpointerdown=e=>{
      const pin=e.target.closest('[data-pin]');
      if(!pin||e.button!==0||drag)return;
      e.preventDefault();stop();
      const p=current();
      p.at=Number(pin.dataset.pin);
      const [x,y]=p.nodes[p.at];
      drag={id:e.pointerId,x,y,a:e.clientX,b:e.clientY,ratio:340/pin.ownerSVGElement.getBoundingClientRect().width};
      root.setPointerCapture(e.pointerId);
    };
    root.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=(e.clientX-drag.a)*drag.ratio,dy=(e.clientY-drag.b)*drag.ratio;
      if(!drag.moved){
        if(Math.hypot(dx,dy)<2)return;
        remember();commit();drag.moved=true;
      }
      if(onWall())move(drag.x+dx/214,drag.y-dy/214);
      else{
        const v=rear(P,group);
        move(drag.x+dx/rearScale(v)/v.W,drag.y+dy/rearScale(v)/v.H);
      }
      updateView();
    };
    root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      drag=null;finish(!onWall());
    };
    root.onkeydown=e=>{
      if(e.code==='KeyZ'&&(e.ctrlKey||e.metaKey)){
        e.preventDefault();e.stopPropagation();undo();return;
      }
      const pin=e.target.closest('[data-pin]');
      if(!pin)return;
      const dir=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key];
      if(!dir&&!['Enter',' '].includes(e.key))return;
      e.preventDefault();e.stopPropagation();stop();
      const p=current();
      p.at=Number(pin.dataset.pin);
      if(dir){
        remember();commit();
        const [x,y]=p.nodes[p.at],step=e.shiftKey?.05:.01;
        move(x+step*dir[0],y+step*dir[1]*(onWall()?-1:1));
      }
      finish(!onWall());
    };
    paint();
    return ()=>{
      const pending=frame||drag||sliding;
      stop();closeSection?.();
      if(pending)changed();
      root.remove();
    };
  }


  // Для макета известны число жил, сечение и иногда диаметр. Раскладка,
  // изоляция, медный срез и длина раскрытия показаны условно.
  function coreLayout(n){
    const sine=Math.sin(Math.PI/n),radius=n===1?2.45:2.48*sine/(1+sine);
    const colors=['#2383ca','#825237','#31974e','#474d54','#b5b9c3'];
    return Array.from({length:n},(_,i)=>{
      const t=2*Math.PI*i/n+.16,offset=n===1?0:2.48-radius;
      return {color:colors[i],y:Math.cos(t)*offset,z:Math.sin(t)*offset,radius};
    });
  }
  function coreSet(T,parent,x,L){
    const area=mm(fields(x.cable)['Сечение жилы']);
    for(const [i,{color,y,z,radius}] of coreLayout(x.cores).entries()){
      const stop=L*.83;
      const path=new T.CatmullRomCurve3([[-.1,y,z],[L*.16,y,z],[L*.48,y*1.72,z*1.72],
        [L*.7,y*2.15,z*2.15],[stop,y*2.15,z*2.15]].map(p=>new T.Vector3(...p)));
      const geo=new T.TubeGeometry(path,28,radius,32,false);
      const body=part(T,parent,geo,color,.02);
      body.userData.core=i;
      if(i===2){
        const idx=geo.index.array,green=[],yellow=[];
        for(let j=0;j<idx.length;j++)(Math.floor(j/6)%16<7?yellow:green).push(idx[j]);
        part(T,parent,geo.clone().setIndex(yellow),'#ecd33a',.02);
        geo.setIndex(green);
      }
      const end=path.getPoint(1);
      const cap=part(T,parent,new T.CircleGeometry(radius,32),color,.04);
      cap.position.copy(end);cap.rotation.y=Math.PI/2;
      const copper=area&&x.diameter?clamp(Math.sqrt(area/Math.PI)*6/x.diameter,.28*radius,.82*radius):.58*radius;
      const conductor=part(T,parent,new T.CylinderGeometry(copper,copper,L-stop,32),'#dc8143',.48);
      conductor.rotation.z=Math.PI/2;conductor.position.copy(end);conductor.position.x+=(L-stop)/2;
      const face=part(T,parent,new T.CircleGeometry(copper*.96,32),'#eda065',.25);
      face.position.copy(end);face.position.x=L+.002;face.rotation.y=Math.PI/2;
    }
  }
  function sectionControls(r,x){
    const choices=[...new Set(catalog().filter(inspectable).map(count))].sort();
    const d=fields(x.cable),size=d['Сечение жилы'];
    return `<div class="rt-cable" aria-label="Кабель в разрезе"><span>Загружаю 3D…</span></div>
      <div class="rt-row rt-angles"><button type="button" data-end class="rt-main">${ico('section')}С торца</button><button type="button" data-reset>${ico('reset')}Вернуть вид</button></div>
      <div class="rt-note rt-tip">${ico('drag')}Вращай кабель. Колесо меняет масштаб.</div>
      <div class="rt-pick"><div class="rt-row">${choice('count','Число жил',choices.map(n=>option(n,n+' '+(n===1?'жила':n===5?'жил':'жилы'),x.cores)).join(''))}
      <strong class="rt-size">${esc(size||'—')} · ${x.diameter?'Ø '+fmt(x.diameter)+' мм':'Ø неизвестен'}</strong></div>
      ${cableChoice(r,x)}</div>
      <div class="rt-note">Число жил по каталогу. Цвета, материал и геометрия условны. Схема не меняется.</div>
      ${materialLink(x.cable,'Источник')}`;
  }
  function inspect(root,x){
    let renderer,stopped=false,scene,resize;
    const host=root.querySelector('.rt-cable');
    const end=root.querySelector('[data-end]'),reset=root.querySelector('[data-reset]');
    const unavailable=()=>{
      if(stopped)return;
      end.disabled=reset.disabled=true;
      host.innerHTML=`<svg viewBox="-5 -5 10 10" aria-label="Поперечное сечение">
        <circle r="3" fill="#222932"/>
        ${coreLayout(x.cores).map(o=>`<circle cx="${o.z}" cy="${o.y}" r="${o.radius}" fill="${o.color}"/><circle cx="${o.z}" cy="${o.y}" r="${o.radius*.6}" fill="#db813e"/>`).join('')}</svg>
        <span>3D недоступно. Показан разрез.</span>`;
    };
    (async()=>{
      const T=await S.loadThree();
      if(stopped)return;
      scene=new T.Scene();
      renderer=new T.WebGLRenderer({antialias:true,alpha:true});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
      const canvas=renderer.domElement;
      canvas.tabIndex=0;canvas.setAttribute('aria-label','Осмотр кабеля. Вращай стрелками.');
      host.replaceChildren(canvas);
      const camera=new T.OrthographicCamera(-16,16,10,-10,.1,100);
      camera.position.set(0,0,50);
      const g=new T.Group();scene.add(g);
      const lead=new T.Group();g.add(lead);lead.position.x=-1;
      coreSet(T,lead,x,13.4);
      const sleeve=part(T,g,new T.CylinderGeometry(3,3,11.4,72),'#171c23',.07);
      sleeve.material.roughness=.37;
      sleeve.rotation.z=Math.PI/2;sleeve.position.x=-6.7;
      const face=part(T,g,new T.CircleGeometry(2.62,64),'#939398',.05);
      face.rotation.y=Math.PI/2;face.position.x=-.998;
      const lip=part(T,g,new T.TorusGeometry(2.91,.09,10,64),'#30353a',.15);
      lip.rotation.y=Math.PI/2;lip.position.x=-1.05;
      scene.add(new T.HemisphereLight(0xfff9ea,0xaabbd1,1.3));
      for(const [px,py,pz,intensity,c] of [[6,13,9,2.1,0xfff8ee],[-3,5,-11,2.6,0xc0e2ff],[8,-6,9,1,0xffffff]]){
        const light=new T.DirectionalLight(c,intensity);light.position.set(px,py,pz);scene.add(light);
      }
      let yaw,pitch,roll,zoom,drag;
      function draw(){
        const width=host.clientWidth,height=host.clientHeight;
        if(!width||!height||stopped)return;
        if(canvas.clientWidth!==width||canvas.clientHeight!==height||!canvas.style.width)renderer.setSize(width,height);
        const span=15.8/zoom;
        camera.left=-span;camera.right=span;camera.top=span*height/width;camera.bottom=-camera.top;
        camera.updateProjectionMatrix();g.rotation.set(roll,yaw,pitch,'ZYX');
        renderer.render(scene,camera);
      }
      const origin=()=>{yaw=-.46;pitch=.21;roll=.38;zoom=1.08;draw();};
      end.onclick=()=>{yaw=-Math.PI/2;pitch=roll=0;zoom=1.5;draw();};
      reset.onclick=origin;
      canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,roll};
      };
      canvas.onpointermove=e=>{
        if(!drag)return;
        yaw=drag.yaw+(e.clientX-drag.x)*.012;roll=drag.roll+(e.clientY-drag.y)*.015;draw();
      };
      canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null;};
      canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.6,3);draw();};
      canvas.onkeydown=e=>{
        if(!e.key.startsWith('Arrow'))return;
        e.stopPropagation();e.preventDefault();
        if(e.key==='ArrowRight'||e.key==='ArrowLeft')yaw+=e.key==='ArrowRight'?.2:-.2;
        else roll+=e.key==='ArrowUp'?.2:-.2;
        draw();
      };
      origin();
      resize=new ResizeObserver(draw);resize.observe(host);
    })().catch(unavailable);
    return ()=>{
      stopped=true;resize?.disconnect();
      if(scene)clearGeo(scene);
      renderer?.dispose();renderer?.forceContextLoss?.();
    };
  }

  S.simRouting={create,valid,wall,pipe,bundle,bom,rear,fresh,mount};
})();
