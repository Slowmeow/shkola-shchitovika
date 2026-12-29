/* Коммутационный планшет. Координаты внутри модели в мм, внешний API в метрах.
   Состояние схемы и результат проверки задаёт тренажёр. Здесь только её отображение. */
(function(){
  'use strict';
  const S=window.SHK,pi=Math.PI;
  S.simSiteBoard=function(T,mission,relay=false){
    const V=T.Vector3,root=new T.Group(),resources=new Set();
    root.name='Учебный стенд';
    const steel=0x9caab2,chrome=0xe6e8df,brass=0xe2ad5c,rubber=0x142331,ink=0x263645;
    const red=0xe15340,blue=0x287bcc,green=0x159389,amber=0xf5ae43;
    const letters=['s','c','a','l'],centers={s:-480,c:-160,a:160,l:480};
    const titles={s:'Питание',c:mission.control,a:mission.aux,l:mission.load};
    const colors={s:0x23556a,c:0x167970,a:0x4863a1,l:0xa3611e};
    const row=178,tray=-274,dy=148;
    const keep=v=>(resources.add(v),v);
    function group(parent,x=0,y=0,z=0){
      const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
    }
    function mesh(parent,g,m,x=0,y=0,z=0){
      const o=new T.Mesh(keep(g),m);o.position.set(x,y,z);parent.add(o);return o;
    }
    const model=group(root);model.scale.setScalar(.001);
    const plastic=keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.5}));
    const metal=keep(new T.MeshStandardMaterial({vertexColors:true,metalness:.43,roughness:.32}));
    const flat=c=>keep(new T.MeshBasicMaterial({color:c}));
    const solid=(c,r=.48)=>keep(new T.MeshStandardMaterial({color:c,roughness:r}));
    const front=(radius,d,n=36,end=radius)=>new T.CylinderGeometry(end,radius,d,n).rotateX(pi/2);
    const ring=(r,d,n=32)=>new T.TorusGeometry(r,d,8,n);
    function rounded(w,h,d,r){
      if(!r)return new T.BoxGeometry(w,h,d);
      r=Math.min(w/2,h/2,d/2,r);
      const geo=new T.BoxGeometry(1,1,1,3,3,3);
      const {position:p,normal:n}=geo.attributes,v=new V(),a=new V();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        a.set(Math.round(v.x*1.1),Math.round(v.y*1.1),Math.round(v.z*1.1)).normalize();
        v.set(Math.sign(v.x)*(w/2-r),Math.sign(v.y)*(h/2-r),Math.sign(v.z)*(d/2-r)).addScaledVector(a,r);
        p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,a.x,a.y,a.z);
      }
      return geo;
    }
    // Неподвижные элементы корпуса собираются в два буфера на деталь.
    function parts(parent){
      const batches=new Map(),paint=new T.Color();
      function add(g,x,y,z,c,m=plastic,angle=0){
        if(!batches.has(m))batches.set(m,{p:[],n:[],rgb:[],ix:[]});
        const {p,n,rgb,ix}=batches.get(m),offset=p.length/3;
        if(angle)g.rotateZ(angle);
        const {position:a,normal:b}=g.attributes;
        paint.set(c);
        for(let i=0;i<a.count;i++){
          p.push(a.getX(i)+x,a.getY(i)+y,a.getZ(i)+z);
          n.push(b.getX(i),b.getY(i),b.getZ(i));rgb.push(paint.r,paint.g,paint.b);
          if(!g.index)ix.push(offset+i);
        }
        if(g.index)for(const i of g.index.array)ix.push(offset+i);
        g.dispose();
      }
      const box=(x,y,z,w,h,d,c,r=0,m,angle)=>add(rounded(w,h,d,r),x,y,z,c,m,angle);
      const disc=(x,y,z,r,d,c,m,n,end)=>add(front(r,d,n,end),x,y,z,c,m);
      const rim=(x,y,z,r,d,c,m)=>add(ring(r,d),x,y,z,c,m);
      function screw(x,y,z,r=6){
        disc(x,y,z,r+1.5,2,rubber);
        disc(x,y,z+1.8,r,3,steel,metal,18,r*.83);
        for(const a of [.43,.43+pi/2])box(x,y,z+3.4,1.3*r,r*.3,.5,ink,0,plastic,a);
      }
      function finish(){
        for(const [m,{p,n,rgb,ix}] of batches){
          const g=new T.BufferGeometry();
          for(const [k,v] of [['position',p],['normal',n],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
          g.setIndex(ix);mesh(parent,g,m);
        }
        batches.clear();
      }
      return {box,disc,rim,add,screw,finish};
    }
    function print(parent,x,y,z,w,h,draw){
      if(typeof document==='undefined')return;
      const a=document.createElement('canvas');
      const scale=Math.min(3,1024/Math.max(w,h));
      a.width=Math.ceil(w*scale);a.height=Math.ceil(h*scale);
      const ctx=a.getContext('2d');
      ctx.translate(a.width/2,a.height/2);ctx.scale(scale,scale);
      ctx.lineJoin=ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
      function text(str,x,y,size,color='#233747',width=w*.94){
        ctx.font='bold '+size+'px Arial, sans-serif';ctx.fillStyle=color;
        ctx.fillText(str,x,y+size*.035,width);
      }
      draw(ctx,text);
      const map=keep(new T.CanvasTexture(a));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      mesh(parent,new T.PlaneGeometry(w,h),keep(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})),x,y,z);
    }
    const board=parts(model);
    board.box(0,0,10,1378,978,20,0x263441,8);
    board.box(0,0,20,1358,956,12,0x415767,5);
    board.box(0,197,26,1320,524,4,0x314654,2);
    board.box(0,-274,25,1324,403,13,0x1b2a34,5);
    for(const x of [-660,660])for(const y of [-458,458])board.screw(x,y,28,10);
    for(let i=-16;i<=16;i++)for(const y of [451,-58]){
      board.disc(i*38,y,28.5,2,1.2,0x667985,plastic,8);
    }
    board.box(0,row-5,30,1280,98,4,0x182732);
    board.box(0,row,32,1280,83,7,steel,1,metal);
    for(const sign of [-1,1]){
      board.box(0,row+sign*37,38,1280,5,12,0x81949d,0,metal);
      board.box(0,row+sign*42,44,1280,10,4,chrome,1,metal);
    }
    for(let j=-15;j<=15;j++){
      board.box(j*40,row,36,22,10,1,0x344653);
      for(const sign of [-1,1])board.disc(j*40+sign*11,row,36,5,1,0x344653,plastic,12);
    }
    for(const x of [-620,620])board.screw(x,row,36,10);
    for(const k of letters)board.box(centers[k],tray,31,282,388,6,0x101d28,3);
    const slots={},partsById={},ports={},actions={};
    function frame(parent,x,y,w,h,z,c){
      const g=group(parent,x,y,z);
      const m=flat(c);
      for(const s of [-1,1]){
        mesh(g,new T.BoxGeometry(w,6,2),m,0,s*h/2,0);
        mesh(g,new T.BoxGeometry(6,h,2),m,s*w/2,0,0);
      }
      return g;
    }
    // На пустом месте видны перфорированная рейка и контуры посадки.
    for(const k of ['c','a','l']){
      const x=centers[k],slot=group(model,x,row),p=parts(slot);
      for(const sx of [-1,1])for(const sy of [-1,1]){
        p.box(sx*106,sy*178,30,48,5,3,0x8cabb1);
        p.box(sx*128,sy*159,30,5,42,3,0x8cabb1);
      }
      p.disc(0,0,46,34,8,0x1d343c);
      p.rim(0,0,50,31,2,0x7ca9af);
      p.box(0,0,51,33,5,2,chrome);p.box(0,0,51,5,33,2,chrome);
      p.finish();
      print(slot,0,103,35,241,61,(_,text)=>text(titles[k],0,0,33,'#f1f8f6'));
      print(slot,0,-103,35,220,53,(_,text)=>text('0'+letters.indexOf(k),0,0,34,'#a5bac3'));
      slots[k]={slot,halo:frame(slot,0,0,262,362,34,0x72e7cf)};
    }
    // Запасные шнуры в левом кармане и общий индикатор опыта.
    const sx=centers.s;
    board.box(sx,-153,39,249,102,19,0x435969,7);
    board.box(sx,-153,49,232,86,8,0x10232e,4);
    const statuses=['Выкл','Питание','Нагрузка','Ошибка','Выдержка'].map((s,i)=>{
      const g=group(model,sx,-153,56);
      const c=[0xb0bec9,0x6dc5f2,0x8be4c2,0xff8367,0xfdd584][i];
      mesh(g,front(11,3),flat(c),-87,0,0);
      print(g,15,0,1,176,59,(_,text)=>text(s,0,0,31,'#'+new T.Color(c).getHexString()));
      return g;
    });
    for(const [n,c] of [blue,red].entries()){
      const x=sx-44+88*n;
      for(let j=0;j<3;j++){
        const w=63-j*12,h=98-j*12;
        const line=new T.CatmullRomCurve3(Array.from({length:20},(_,i)=>
          new V(x+w*Math.sin(i*pi/10),-338+h*Math.cos(i*pi/10),46+19*n)),true);
        board.add(new T.TubeGeometry(line,52,5.3,7,true),0,0,0,c);
      }
      board.box(x,-255,56+n*18,24,44,9,rubber,4);
      board.box(x,-254,61+n*18,20,9,3,steel);
    }
    board.finish();
    function icon(parent,symbol,z,size){
      print(parent,0,0,z,size,size,(c,t)=>{
        const arc=(r,from=0,to=2*pi)=>{c.beginPath();c.arc(0,0,r,from,to);c.stroke();};
        const line=(...p)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke();};
        c.strokeStyle='#ffffff';c.lineWidth=5;
        if(symbol==='on'){arc(18,-pi*.28,pi*1.28);line(0,-21,0,2);}
        else if(symbol==='meter'){
          arc(24,-2.85,-.29);line(-17,11,17,11);
          for(let i=0;i<5;i++){const a=i*.53-1.06;line(15*Math.sin(a),-15*Math.cos(a),18*Math.sin(a),-18*Math.cos(a));}
        }else if(symbol==='timer'){arc(20);line(0,-12,0,0,9,6);}
        else if(symbol==='alarm'){line(-23,17,0,-22,23,17,-23,17);line(0,-5,0,3);line(0,10,0,10);}
        else if(symbol==='sensor'){
          arc(22,-1.03,1.03);arc(13,-1.03,1.03);line(-12,-7,0,0,-12,7,-12,-7);
        }else if(symbol==='motor')t('M',0,1,37,'white');
        else if(symbol==='relay'){line(-19,-11,19,-11,19,11,-19,11,-19,-11);line(-19,11,19,-11);}
        else if(symbol==='test'){line(-19,1,-7,14,19,-14);}
        else if(symbol==='backup'){line(-20,-8,19,-8,11,-16);line(20,8,-19,8,-11,16);}
        else if(symbol==='interlock'){line(-17,-4,17,-4,17,17,-17,17,-17,-4);c.beginPath();c.arc(0,-6,11,pi,2*pi);c.stroke();}
        else{arc(19);line(-13,-13,13,13);line(-13,13,13,-13);}
      });
    }
    const names={s:'power',c:'toggle',a:'aux'};
    let load;
    for(const k of letters){
      const o=group(model,centers[k],k==='s'?row:tray),p=parts(o),tone=colors[k];
      const part=partsById[k]={o,halo:frame(o,0,0,258,375,67,0x71e4df)};
      part.halo.visible=false;
      p.box(0,0,49,245,368,12,rubber,5);
      p.box(0,0,59,239,371,22,0xc0c9cc,7);
      p.box(0,0,71,237,366,11,0xf2f1e8,5);
      p.box(0,0,78,234,196,10,0xd7dedd,4);
      p.box(0,0,82,232,187,10,0xf9f8ef,4);
      p.box(0,69,87,224,45,5,tone,2);
      print(o,0,69,90,220,44,(_,t)=>t(titles[k],0,0,32,'#ffffff'));
      for(const sign of [-1,1]){
        for(let i=0;i<6;i++)p.box(sign*92,-24+i*10,88,23,4,2,0x6e7c84,1);
        p.screw(sign*96,-72,88);
        p.box(0,sign*98,79,218,3,2,0x87969a);
      }
      const two=relay&&k==='a',sockets=[];
      for(let i=1;i<=(two?4:2);i++){
        const id=k+i,x=two?(i<3?-79:79):0,y=i%2?dy:-dy;
        const color=k==='s'?(i===1?red:blue):tone;
        sockets.push({x,y,i});
        p.disc(x,y,77,34,4,0x12202c);
        p.disc(x,y,83,31,9,color,plastic,36,29);
        p.rim(x,y,88,24,5,color);
        p.disc(x,y,88,19,2,0x101a24);
        p.rim(x,y,89,13,3,brass,metal);
        p.disc(x,y,89,10,1,0x08121d);
        const light=flat(0x5deed8);
        const halo=mesh(o,ring(37,3.8),light,x,y,83);
        ports[id]={k,x,y,halo,light,p:new V(centers[k]+x,row+y,93)};
      }
      print(o,0,0,78,234,366,(c,t)=>{
        for(const {x,y,i} of sockets){
          if(two)t(i,i<3?-23:23,-y,37,'#1c344b',36);
          else{
            const sign=k==='s'?(i===1?'+':'−'):i;
            t(sign,-67,-y,k==='s'?59:39,k==='s'?(i===1?'#c73c28':'#1564ae'):'#1c344b',52);
            c.fillStyle='#788991';
            for(let j=0;j<4;j++)c.fillRect(56+j*10,-y-10,5,20);
          }
        }
      });
      // Каждая клавиша имеет собственный привод, положение меняется без пересборки корпуса.
      p.box(0,-68,88,100,17,3,rubber,1);
      const led=flat(0x4c5a62);mesh(o,rounded(88,10,3,1),led,0,-68,91);
      if(k==='l'||k==='s'){
        p.disc(0,0,89,48,6,ink);p.disc(0,0,95,44,6,steel,metal);
        p.rim(0,0,97,40,4,chrome,metal);
        p.disc(0,0,96,39,7,rubber);
        const lens=group(o,0,0,100),cap=solid(k==='l'?0x365364:0x233440,.25);
        mesh(lens,front(35,12,48,32),cap);
        const rim=flat(0x6b8c95);mesh(lens,ring(32,2.4),rim,0,0,6);
        icon(lens,k==='s'?'on':mission.kind==='relay'?'lamp':mission.kind,7,60);
        if(k==='l'){
          const needle=mission.kind==='meter'?group(lens,0,-8,8):null;
          if(needle)mesh(needle,rounded(3,18,2,1),flat(0xff9f37),0,9);
          load={cap,rim,led,needle};
        }else actions.power={k,lens,led,rim,cap};
      }else{
        p.box(0,0,90,121,88,8,ink,3);
        p.box(0,0,95,108,85,6,rubber,3);
        const rocker=group(o,0,0,98),lever=solid(0x2d4556,.36);
        mesh(rocker,rounded(96,76,15,5),lever);
        if(two)icon(rocker,'relay',9,66);
        else{
          const q=parts(rocker);
          for(let i=0;i<5;i++)q.box(-19+i*9,-3,8,4,8,2,0x899aa3,1);
          q.box(0,18,8,4,15,2,chrome);
          q.rim(0,-21,8,7,1.6,chrome);
          q.finish();
        }
        actions[names[k]]={k,rocker,lever,led};
      }
      p.finish();
    }
    const leads=group(model),wires=[];
    let prior='',held='',state={};
    const active=k=>k==='s'||(state.placed||[]).includes(k);
    function wire(a,b,i){
      const start=ports[a].p,end=ports[b].p;
      const n=start.y>row?1:-1,m=end.y>row?1:-1;
      const z=111+i%3*5;
      const points=[new V(start.x,start.y,103)];
      // Длинные возвратные перемычки идут по внешнему краю независимо
      // от порядка сборки. Обе ветви к одному гнезду различимы до штекера.
      const spanX=Math.abs(start.x-end.x);
      const tier=n===m?(spanX>790?2:spanX>450?1:0):spanX>450?1:0;
      const lane=sign=>sign>0?398+tier*23:-27-tier*21;
      const add=(x,y)=>points.push(new V(x,y,z));
      // Разные уровни разводки и боковые проходы между модулями.
      // Прямые участки провисают между поворотами, гнёзда остаются открыты.
      function span(x1,x2,sign){
        if(Math.abs(x2-x1)>146)add((x1+x2)/2,lane(sign)-Math.min(sign>0?14:7,Math.abs(x1-x2)*.034));
      }
      add(start.x,lane(n));
      if(n!==m){
        const x1=centers[ports[a].k],x2=centers[ports[b].k];
        let x=x1===x2?x1+(x1<0?160:-160):x1+Math.sign(x2-x1)*160;
        x+=(x2>x1?11:-11);
        span(start.x,x,n);add(x,lane(n));add(x+5,row);add(x,lane(m));span(x,end.x,m);
      }else span(start.x,end.x,n);
      add(end.x,lane(m));points.push(new V(end.x,end.y,103));
      const path=[points[0]];
      for(let j=1;j<points.length-1;j++){
        const c=points[j],d=points[j-1],e=points[j+1];
        const radius=Math.min(41,c.distanceTo(d)*.39,c.distanceTo(e)*.39);
        const u=c.clone().lerp(d,radius/c.distanceTo(d)),v=c.clone().lerp(e,radius/c.distanceTo(e));
        const count=Math.ceil(path[path.length-1].distanceTo(u)/37);
        const p=path[path.length-1];
        for(let l=1;l<=count;l++)path.push(p.clone().lerp(u,l/count));
        path.push(...new T.QuadraticBezierCurve3(u,c,v).getPoints(6).slice(1));
      }
      path.push(points[points.length-1]);
      const color=[a,b].includes('s1')?red:[a,b].includes('s2')?blue:
        [a,b].some(id=>id==='a3'||id==='a4')?0xf9a13c:0x159981;
      const material=new T.MeshStandardMaterial({color,roughness:.36});
      const geometry=new T.TubeGeometry(new T.CatmullRomCurve3(path),path.length*2,6.7,10);
      leads.add(new T.Mesh(geometry,material));
      wires.push({a,b,material,color,geometry});
    }
    function clearLinks(){
      for(const w of wires){w.geometry.dispose();w.material.dispose();}
      wires.length=0;leads.clear();
    }
    function light(m,c,on){m.color.set(on?c:0x526576);}
    function position(k){
      if(held===k)return;
      const o=partsById[k].o;
      o.position.set(centers[k],active(k)?row:tray,active(k)?0:-10);
      o.rotation.set(0,0,0);
    }
    function hold(k,x,y){
      if(held&&held!==k){const old=held;held='';position(old);}
      if(!['c','a','l'].includes(k)||active(k)||!Number.isFinite(x)||!Number.isFinite(y))return;
      held=k;
      const o=partsById[k].o;
      o.position.set(x*1000,y*1000,99);o.rotation.set(-.05,.05,-.035);
    }
    function update(next){
      state=next||{};
      const selected=state.selected||'',fault=!!(state.power&&state.fault);
      if(held&&active(held))held='';
      for(const k of letters){
        position(k);
        const placed=active(k);
        partsById[k].halo.visible=selected==='part:'+k||selected===names[k];
        if(k!=='s'){
          slots[k].slot.visible=!placed;
          slots[k].halo.visible=selected==='slot:'+k||selected==='part:'+k||held===k;
        }
      }
      const links=(state.links||[]).filter(([a,b])=>a!==b&&Object.hasOwn(ports,a)&&Object.hasOwn(ports,b)&&
        active(ports[a].k)&&active(ports[b].k));
      const key=JSON.stringify(links);
      if(key!==prior){
        clearLinks();prior=key;
        links.forEach(([a,b],i)=>wire(a,b,i));
      }
      const hot=new Set(state.hot||[]);
      for(const [id,p] of Object.entries(ports)){
        const w=wires.find(o=>o.a===id||o.b===id);
        if(w&&!p.plug){
          const q=group(partsById[p.k].o,p.x,p.y,98),cap=solid(w.color,.31);
          mesh(q,front(17,12,24,16),cap);
          mesh(q,ring(14,2),solid(rubber),0,0,6);
          mesh(q,front(12,5,24,9),cap,0,0,8);
          p.plug={q,cap};
        }
        if(p.plug){
          p.plug.q.visible=!!w;
          if(w)p.plug.cap.color.set(w.color);
        }
        p.halo.visible=active(p.k)&&(selected===id||hot.has(id));
        p.light.color.set(selected===id?0x47f3ec:fault?0xff6549:0xffba39);
        p.halo.scale.setScalar(selected===id?1.12:1);
      }
      for(const w of wires){
        const lit=hot.has(w.a)||hot.has(w.b);
        w.material.emissive.set(lit?fault?0xc41500:0x592400:0);
      }
      for(const [id,a] of Object.entries(actions)){
        const auto=relay&&a.k==='a';
        const on=active(a.k)&&(auto?!!(state.power&&(state.contact??state.aux)):!!state[a.k==='c'?'control':id]);
        const c=fault&&id==='power'?0xff6247:0x47eaba;
        light(a.led,c,on);
        if(a.rocker){
          a.rocker.rotation.x=on?-.22:.22;
          a.lever.color.set(on?0x0b8876:0x294253);
        }else{
          a.lens.position.z=on?99:102;
          light(a.rim,c,on);a.cap.emissive.set(on?fault?0x8e1309:0x075542:0);
        }
      }
      const lit=active('l')&&!!state.lit,beam=mission.kind==='alarm'?0xff6341:0xffcf53;
      light(load.led,beam,lit);light(load.rim,beam,lit);
      load.cap.emissive.set(lit?mission.kind==='alarm'?0xce2512:0xde7010:0);
      if(load.needle)load.needle.rotation.z=lit?-.64:.96;
      const status=fault?3:lit?2:state.power?state.wait?4:1:0;
      statuses.forEach((g,i)=>g.visible=i===status);
    }
    function targets(){
      const out=[];
      const point=(id,v)=>out.push({id,p:v.clone().multiplyScalar(.001)});
      for(const k of letters){
        if(!active(k)){
          const o=partsById[k].o;
          point('part:'+k,o.position.clone().add(new V(0,0,96)));
          point('slot:'+k,new V(centers[k],row,52));
          continue;
        }
        for(const [id,p] of Object.entries(ports))if(p.k===k)point(id,p.p);
        if(names[k])point(names[k],new V(centers[k],row,107));
      }
      return out;
    }
    update({});
    return {root,update,targets,hold,dispose(){
      root.removeFromParent();clearLinks();
      for(const item of resources)item.dispose();
      resources.clear();
    }};
  };
})();
