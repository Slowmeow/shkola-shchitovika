/* Кисти и инструмент рисуются в отдельной сцене в миллиметрах, после комнаты.
   Благодаря этому рука не обрезается стеной при макросъёмке и не участвует
   в выборе объектов лучом. Координаты попадания остаются координатами комнаты. */
(function(){
  'use strict';
  const S=window.SHK;
  const jaws=['cutters','nippers','shears','pliers','longnose','crimper','stripper'];
  // Отдельный экземпляр для ящика. Миллиметры, +Y вдоль рукояти, +Z к зрителю.
  S.simToolModel=(T,id)=>create(T,false,id||'hand');
  S.simHands=(T,reduced)=>create(T,reduced);
  function create(T,reduced,loose){
    const V=T.Vector3,pi=Math.PI,half=pi/2;
    const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>clamp(n)**2*(3-2*clamp(n)),mix=(a,b,t)=>a+(b-a)*t;
    const rubber=0x202c38,shadow=0x0d1520,steel=0x93a2af,chrome=0xe6e9e9,blue=0x127774,
      orange=0xe83e18,amber=0xffb521,cloth=0x233d52,skin=0xd39473;
    const colors=new Map(),paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.48}),
      metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.39}),
      soft=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide});
    function color(c){
      if(!colors.has(c))colors.set(c,new T.Color(c));
      return colors.get(c);
    }
    function group(parent,x=0,y=0,z=0){
      const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
    }
    // Один буфер на жёсткую часть, подвижный шарнир остаётся независимым.
    function parts(parent){
      const sets=new Map();
      function add(g,x,y,z,c,mat=paint,rx=0,rz=0){
        if(!sets.has(mat))sets.set(mat,{pos:[],norm:[],rgb:[],idx:[]});
        const {pos,norm,rgb,idx}=sets.get(mat),k=pos.length/3,ink=color(c);
        g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);
        const {position:p,normal:n}=g.attributes;
        for(let i=0;i<p.count;i++){
          pos.push(p.getX(i),p.getY(i),p.getZ(i));norm.push(n.getX(i),n.getY(i),n.getZ(i));rgb.push(ink.r,ink.g,ink.b);
          if(!g.index)idx.push(k+i);
        }
        if(g.index)for(const i of g.index.array)idx.push(k+i);
        g.dispose();
      }
      function stamp(coords,z,d,c,mat=paint,r=1.1){
        const shape=new T.Shape(coords.map(([x,y])=>new T.Vector2(x,y)));
        const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:r>0,bevelSegments:2,bevelSize:r,bevelThickness:r});
        add(g,0,0,z-d/2,c,mat);
      }
      function block(x,y,z,w,h,d,c,mat=paint,r=.45){
        const a=w/2-r,b=h/2-r;
        stamp([[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b]],z,d,c,mat,r);
      }
      function cyl(x,y,z,r,h,c,mat=paint,axis=0,end=r){
        add(new T.CylinderGeometry(end,r,h,20),x,y,z,c,mat,axis===1?half:0,axis===2?half:0);
      }
      function bake(){
        for(const [mat,{pos,norm,rgb,idx}] of sets){
          const g=new T.BufferGeometry();
          for(const [name,data] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
          g.setIndex(idx);parent.add(new T.Mesh(g,mat));
        }
      }
      return {stamp,block,cyl,bake,add};
    }
    // Тело пальца — непрерывная сетка. Три участка изгибаются в суставах,
    // эллиптические сечения ориентированы вдоль касательной к их оси.
    function limb(parent,count,n=24,name=''){
      const g=new T.BufferGeometry(),pts=new Float32Array(count*n*3),rgb=new Float32Array(pts.length),idx=[];
      const uv=new Float32Array(count*n*2);
      g.setAttribute('position',new T.BufferAttribute(pts,3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('color',new T.BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('uv',new T.BufferAttribute(uv,2));
      for(let j=1;j<count;j++)for(let i=0;i<n;i++){
        const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;idx.push(a,b,b+n,a,b+n,a+n);
      }
      g.setIndex(idx);
      const m=new T.Mesh(g,soft);m.name=name;m.frustumCulled=false;parent.add(m);
      const u=new V(),v=new V(),t=new V(),ax=new V(0,0,1);
      const sin=Array.from({length:n},(_,i)=>Math.sin(i*2*pi/n)),cos=sin.map((_,i)=>Math.cos(i*2*pi/n));
      return (rows,glove,thumb=false,palm=false,grip=0,sleeve=false)=>{
        let length=0;
        for(let j=0;j<count;j++){
          const [x,y,z,w,h,shade=1]=rows[j],a=rows[Math.max(0,j-1)],b=rows[Math.min(count-1,j+1)];
          length+=Math.hypot(x-a[0],y-a[1],z-a[2]);
          t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
          if(palm)t.set(0,1,0);
          // В обхвате поперечник пальца ориентируется вдоль рукояти.
          if(grip>.5&&!thumb&&!palm)u.set(0,-1,0).addScaledVector(t,t.y).normalize();
          else u.crossVectors(ax,t).normalize();
          v.crossVectors(t,u).normalize();
          const cover=smooth((glove*240+y-125)*.044);
          for(let i=0;i<n;i++){
            const l=cos[i]*w,q=(j*n+i)*3,f=sin[i],end=count-1-j;
            const nail=!palm&&end>=2&&end<=6&&f>(end===6?.84:.68);
            const trim=!palm&&Math.abs(f-.26)<.04&&end>7;
            uv[(j*n+i)*2]=i/n*(sleeve?13:palm?9:3);
            uv[(j*n+i)*2+1]=length/20;
            let k=f*h;
            if(nail)k=mix(k,(.88+.12*f)*h,(1-cover)*.66);
            if(palm&&f>0&&!sleeve)k+=f*(1-grip)*Math.cos(l*.317)*1.55*smooth((y+54)/56);
            if(trim)k+=.45*cover;
            const fold=sleeve?Math.sin(i*4*pi/n+j*.24)*Math.min(10,j*.82):0;
            pts[q]=x+l*u.x+k*v.x;pts[q+1]=y+l*u.y+k*v.y+fold;pts[q+2]=z+l*u.z+k*v.z;
            const pad=f<.21||!palm&&end<7;
            const skinTone=color(nail?end===2?0xf9d1af:0xe9aa94:!palm&&end<9?0xd38868:skin);
            const rib=!palm&&(j===7||j===9||j===13||j===15)&&f>.35;
            const bead=!palm&&end>=2&&end<6&&i%2===0&&f>.3;
            const fabric=color(pad?bead?0x304353:0x182634:trim?0x6ab6ad:rib?0x105759:thumb?0x14625f:0x177772);
            const light=shade*(.89+.11*Math.sin(j*pi/count))*(.82+.18*f*f);
            if(sleeve){
              const thread=i===9||i===11;
              const c=color(thread?j%2?0x456479:0x324d62:i===10?shadow:cloth);
              const tone=shade*(.92+.08*Math.sin(i*1.2+j*.2));
              rgb[q]=c.r*tone;rgb[q+1]=c.g*tone;rgb[q+2]=c.b*tone;
            }else{
              const tone=light*(1-cover*.05*((i+j)%2));
              rgb[q]=mix(skinTone.r,fabric.r,cover)*tone;
              rgb[q+1]=mix(skinTone.g,fabric.g,cover)*tone;
              rgb[q+2]=mix(skinTone.b,fabric.b,cover)*tone;
            }
          }
        }
        g.attributes.uv.needsUpdate=g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;
        g.computeVertexNormals();
      };
    }
    function hand(side){
      const anchor=group(scene),body=group(anchor),cuff=group(body),focus=group(body),tip=focus.position;
      body.scale.x=side;
      const palm=limb(body,13,44),fingers=Array.from({length:5},(_,i)=>
        limb(body,23,24,(side===1?'right-':'left-')+['index','middle','ring','little','thumb'][i]));
      const sleeve=parts(cuff);
      // Свободные складки рукава, шов, стянутый под манжету край.
      const clothRows=[[-16,29],[-23,34],[-28,39],[-34,41],[-40,40],[-44,36,.57],
        [-48,38],[-59,43],[-66,44],[-76,42],[-82,39,.63],[-90,42],[-104,46],
        [-115,47],[-122,45],[-132,42,.67],[-141,44],[-164,48],[-200,51],
        [-229,49],[-245,45,.71],[-265,48],[-296,52],[-370,59],[-670,61],[-2200,67]];
      limb(cuff,clothRows.length,40)(clothRows.map(([y,w,s])=>[0,y,0,w,w*.91,s]),0,false,true,0,true);
      sleeve.cyl(0,-13,0,34,26,shadow,paint,0,31);
      for(let i=0;i<5;i++)sleeve.cyl(0,-6-i*4,0,31.9+i*.47,2,cloth);
      sleeve.cyl(0,-22,0,34.4,2,0x5d7380);sleeve.bake();
      const band=group(cuff),strap=parts(band);
      strap.cyl(0,1,0,34,22,rubber,paint,0,32);strap.cyl(0,-9,0,34.5,2.5,amber);
      strap.block(-3,1,32,31,14,2,shadow);strap.block(-10,1,33.6,10,10,1,orange);
      for(let i=0;i<3;i++)strap.block(1+i*3,1,34,1.3,8,1,steel);
      strap.bake();
      const pad=group(body),patch=parts(pad);
      patch.stamp([[-24,0],[-13,-28],[12,-24],[22,2],[13,13],[-12,12]],1,1,0x1e615f);
      patch.stamp([[-15,0],[-8,-18],[-6,-18],[-11,0]],2,1,0xaacaba);
      patch.stamp([[-7,1],[-3,-12],[-1,-12],[-3,1]],2,1,0xaacaba);
      patch.bake();
      let previous='';
      function pose(grip,press,glove,id,close,turn,pinch){
        const hinged=jaws.includes(id)||id==='scissors',
          wide=['meter','megger','mft','timer','tester','calc','labeler','clamps'].includes(id),
          rotate=id==='driver'||id==='torque'?Math.sin(turn):0;
        const signature=id+[grip,press,glove,hinged||pinch?close:0,rotate,+pinch].map(v=>Math.round(v*100)).join();
        if(signature===previous)return;
        previous=signature;
        const spread=hinged?1-close:0;
        const radius=hinged?22+spread*10:wide?34:id==='pencil'?10:16,depth=wide?19:hinged?11:radius;
        const x=grip*(radius+8);
        pad.visible=glove>.75&&grip<.12;pad.position.set(x,0,26);pad.rotation.x=.02;
        cuff.position.set(x,-64,0);cuff.rotation.z=.14+.12*grip+.084*rotate;
        band.visible=glove>.69;band.scale.setScalar(.81+.19*smooth((glove-.69)/.31));
        const rows=[[-80,26,17,0],[-60,27,17,0],[-54,26,17,1],[-45,28,17,2],[-38,32,18,3],
          [-27,36,19,4],[-14,39,19,4],[0,41,17,5],[11,41,15,4],[20,40,14,3],
          [26,38,12,1],[32,30,9,-2],[35,14,2,-4]];
        const folded=[24,27,26,25,24,23,22,22,21,19,17,13,3];
        palm(rows.map(([y,w,h,z],j)=>[x+grip*3*Math.sin(j*.27),y,z-grip*11,
          mix(w,folded[j],grip),h+glove*2,j===2?.8:1]),glove,false,true);
        const profile=[[0,1.08],[.06,1.1],[.14,1.05],[.23,1],[.31,.96],[.37,.96],
          [.41,1],[.437,1.01,.92],[.45,.99,.73],[.48,.96],[.53,.91],[.59,.88],[.64,.86],
          [.68,.9],[.699,.86,.75],[.725,.86],[.76,.83],[.816,.83],[.87,.82],[.922,.76],
          [.962,.62],[.99,.34],[1,.02]];
        for(let i=0;i<5;i++){
          const thumb=i===4,base=[-30,-9,11,29,-24][i],root=[22,25,24,16,-29][i],
            size=[10.3,10.8,10.1,8.7,12.6][i]+glove*.9,length=[74,80,74,63,69][i],
            splay=[-.125,-.018,.06,.153,-.59][i],fit=[24,4,-15,-32,-26][i]-(wide?16:0),reach=i===0?press:0;
          const path=[];
          const width=radius+(i-1)*3*spread,lip=depth+size*.81;
          // Подушечка идёт по дальней стороне рукояти. В конце захвата
          // большой палец ложится на вторую фалангу указательного.
          const opposed=pinch&&(thumb||i===0),gap=1.95+5*(1-close);
          // При щипке большой палец противопоставлен указательному. Их
          // последние фаланги сходятся над проводом с двух сторон.
          const bones=opposed?(thumb?
            [[-21,-25,-2],[-39,-17,1],[-54,-7,4],[-64,7,-1],[-68,22,-11],[-67,39-gap,-17]]:
            [[-29,21,3],[-32,38,5],[-40,55,3],[-55,63,-4],[-66,57,-12],[-67,39+gap,-17]]):thumb?
            [[x-12,-26,-16],[-width+4,-17,-depth-5],[-width-11,-2,6],
              [-width-9,6,lip+9],[-width+1,12,lip+18],[-width+18,19,lip+16]]:
            [[width+9,fit-3,-7],[width+8,fit+3,depth-1],[width,fit+4,lip-1],
              [width*.32,fit+2-i,lip+3],[-width*.57,fit-1+i,lip+2],[-width-6+i,fit-5+i,depth-2]];
          if(wide)for(const p of bones){p[1]-=thumb?17:0;p[0]=thumb?p[0]:Math.max(p[0],p[0]*.4);}
          for(const [k,r,shade=1] of profile){
            const fold=(.36+(.12*i)+1.25*press)*(1-reach);
            const u=thumb?-19-(32-6*press)*Math.sin(k*1.79):base+length*(splay*k-i*.066*press*k*k),
              v=thumb?-24+(59-18*press)*k:root+length*k*Math.cos(fold*k*.84),
              w=thumb?2-(24+19*press)*k:-length*k*Math.sin(fold*k*.8)+3;
            const j=Math.min(4,Math.floor(k*5)),t=k*5-j;
            const a=bones[Math.max(0,j-1)],b=bones[j],c=bones[j+1],d=bones[Math.min(5,j+2)];
            const axis=m=>b[m]+.5*t*(c[m]-a[m]+t*(2*a[m]-5*b[m]+4*c[m]-d[m]+t*(3*(b[m]-c[m])+d[m]-a[m])));
            const shape=thumb?1.22-.3*k:1;
            const bend=opposed?1:grip;
            path.push([mix(u,axis(0)+rotate*3*k,bend),mix(v,axis(1),bend),
              mix(w,axis(2)+rotate*2*k,bend),size*r*shape,size*r*.9*shape,
              shade*(thumb||i>1?1:1-.21*grip*smooth((k-.45)*4))]);
          }
          if(!i)tip.fromArray(path[path.length-1]);
          if(thumb&&pinch)tip.lerp(new V().fromArray(path[path.length-1]),.5);
          fingers[i](path,glove,thumb,false,grip);
        }
      }
      focus.name=side===1?'sim-fingertip':'sim-fingertip-left';
      return {anchor,body,pose,tip};
    }
    function makeTool(parent,id){
      const o=group(parent),p=parts(o),hinges=[];
      let tip=110;
      // Прочерки на ЖК-экране обозначают отсутствие измерения.
      function lcd(x,y,z,w,h,q=p){
        q.block(x,y,z,w+6,h+6,3,shadow,paint,1);
        q.block(x,y,z+2,w,h,1,0xb6cdc1);
        for(let i=0;i<4;i++)q.block(x+(i-1.5)*w*.21,y,z+3,w*.132,1.7,.6,rubber,paint,0);
      }
      function dial(y,z,r){
        p.cyl(0,y,z,r,6,shadow,paint,1);
        p.cyl(0,y,z+3,r*.75,4,steel,paint,1);
        p.block(0,y,z+7,r*.45,r*1.6,4,rubber);
        for(let i=-6;i<=6;i++)p.cyl(Math.sin(i*.39)*(r+4),y+Math.cos(i*.39)*(r+4),z,1.25,2,i%3?chrome:orange,paint,1);
      }
      const arc=(x,y,z,r,d,c,start=0,length=pi*2)=>p.add(new T.TorusGeometry(r,d,9,36,length),x,y,z,c,paint,0,start);
      if(jaws.includes(id)){
        // Каждый рычаг соединяет губку с противоположной рукоятью.
        const cutting=id==='cutters',strip=id==='stripper',long=id==='pliers'||id==='longnose';
        for(const sign of [-1,1]){
          const arm=group(o,0,66);arm.scale.x=sign;
          const q=parts(arm);
          q.stamp([[-6,4],[4,2],[4,-9],[15,-24],[8,-35],[-2,-16],[-6,-7]],0,9,steel,metal);
          q.stamp([[8,-21],[18,-22],[22,-33],[19,-37],[21,-87],[17,-119],[7,-121],[5,-111],[8,-76],[7,-40],[3,-32]],0,13,strip||id==='longnose'?blue:orange,paint,2);
          q.stamp([[4,-25],[18,-25],[25,-30],[23,-35],[3,-34]],0,16,amber);
          q.stamp([[14,-45],[19,-45],[19,-87],[16,-110],[12,-110],[14,-74]],8,1,rubber);
          for(let i=0;i<5;i++)q.block(13,-52-5*i,10,7,1.9,1,amber);
          q.stamp([[6,-108],[18,-106],[16,-118],[8,-119]],8,1,rubber);
          for(let i=0;i<3;i++)q.block(12,-110-i*2.7,10,7,1.3,1,amber);
          q.block(14,-28,10,12,2,1,0x731c18);
          if(id==='shears'){
            q.stamp([[-10,1],[0,3],[0,13],[-9,16],[-13,21],[-14,29],[-10,36],[-4,39],
              [0,39],[0,47],[-10,45],[-19,38],[-22,25],[-19,14]],0,9,steel,metal);
            q.stamp([[-9,16],[-13,21],[-14,29],[-10,36],[-3,39],[-13,36],[-17,30],[-16,22]],5,2,chrome,metal,.3);
          }else if(id==='nippers'){
            q.stamp([[-10,-2],[0,3],[0,10],[-7,16],[-8,24],[0,29],[0,34],[-10,33],[-16,25],[-15,14]],0,16,steel,metal);
            q.stamp([[-10,28],[0,31],[0,34],[-9,33]],0,20,chrome,metal,.3);
          }else if(cutting){
            q.stamp([[-10,-2],[0,6],[0,36],[-6,34],[-10,28],[-14,21],[-15,11]],0,11,0x495663,metal,.6);
            q.stamp([[-13,11],[-8,9],[-5,15],[-1,35],[-7,31],[-12,21]],6.8,1,steel,metal,.6);
            q.stamp([[-12,12],[-7,14],[-3,30],[-8,23]],7.6,.6,0x647080,metal,.25);
            q.stamp([[-4.5,10],[-.3,10],[-.3,35],[-2,33]],7.3,1,chrome,metal,.3);
          }else if(long){
            const len=id==='longnose'?73:51;
            q.stamp([[-12,-5],[0,2],[0,13],[-5,19],[0,29],[0,len],[id==='longnose'?-2:-5,len],[-12,23]],0,10,steel,metal);
            for(let i=0;i<8;i++)q.block(-1.6,len-20+i*2.52,6,3,.85,.7,shadow,paint,0);
          }else{
            const jaw=[[-13,-3],[-1,0]],n=strip?6:3;
            for(let i=0;i<n;i++){
              const y=13+i*(strip?6:11),r=strip?2.54-i*.32:4.7-i*.78;
              for(let j=0;j<=8;j++)jaw.push([-1-r*Math.sin(pi*j/8),y-r*Math.cos(pi*j/8)]);
            }
            jaw.push([-1,46],[-13,46]);q.stamp(jaw,0,10,strip?steel:rubber,metal,.6);
            for(let j=0;j<3;j++)q.cyl(-10,14+j*12,6,1.39,1,chrome,metal,1);
          }
          q.bake();hinges.push({sign,arm});
        }
        tip=66+(id==='longnose'?73:long?51:cutting?36:id==='nippers'?34:46);
        p.cyl(0,66,0,12.7,15,0x525f6a,metal,1);p.cyl(0,66,8,10.7,2,steel,metal,1);
        p.cyl(0,66,9,6.6,2,shadow,metal,1);p.cyl(0,66,10,5.6,1.4,chrome,metal,1);
        arc(0,66,9.3,9,.5,shadow);
        p.add(new T.CylinderGeometry(3.55,3.55,.9,6),0,66,11.4,shadow,metal,half);
        p.add(new T.CylinderGeometry(2.6,2.6,.3,6),0,66,11.9,0x4c5561,metal,half);
      }else if(id==='clamps'){
        p.block(0,28,0,49,121,22,amber,paint,3);
        p.block(0,28,12,43,114,4,rubber,paint,2);
        p.block(-26,61,-1,12,32,14,orange,paint,2);
        lcd(0,37,15,34,18);dial(68,15,11);
        for(const x of [-11,11])p.cyl(x,13,16,4,3,x>0?amber:blue,paint,1);
        // По два сегмента магнитопровода, видимый стык между губками.
        for(const sign of [-1,1]){
          const arm=group(o,sign*12,87);arm.scale.x=sign;
          const q=parts(arm);
          q.stamp([[-11,-2],[7,-2],[18,21],[4,24],[-6,10]],0,13,orange);
          q.add(new T.TorusGeometry(24,7,10,26,pi*.68),-12,31,0,orange,paint,0,-.6);
          q.block(-10,55,0,2,13,9,steel,metal,.3);
          q.cyl(0,0,7,5,4,rubber,paint,1);q.bake();
          hinges.push({sign,arm});
        }
        tip=118;
      }else if(id==='ind2'){
        for(const x of [0,-37]){
          const r=x?8:17;
          p.cyl(x,17,0,r,113,x?rubber:orange);
          p.cyl(x,73,0,r+4,6,shadow);p.cyl(x,90,0,7,30,x?rubber:orange,paint,0,3);
          p.cyl(x,113,0,2.1,17,chrome,metal,0,1.3);
          p.cyl(x,-47,0,5,17,rubber,paint,0,7);
        }
        p.block(0,31,15,22,73,5,rubber,paint,2);
        for(let i=0;i<7;i++)p.block(0,55-i*6,18,11,3,1,steel);
        p.cyl(0,4,19,6,3,amber,paint,1);
        p.add(new T.TubeGeometry(new T.CatmullRomCurve3([new V(-37,-53,0),new V(-48,-98,8),new V(-22,-117,6),new V(3,-99,0),new V(0,-53,0)]),28,2.7,8),0,0,0,shadow);
        tip=121;
      }else if(id==='pyro'){
        p.stamp([[-19,53],[10,51],[17,-40],[-8,-42]],0,23,rubber,paint,3);
        p.block(-21,37,0,10,20,19,orange);
        p.stamp([[-48,48],[17,40],[29,49],[29,95],[-46,88]],0,41,amber,paint,3);
        for(const [x,r,d,c] of [[-49,22,15,rubber],[-60,17,9,shadow],[-64,12,3,blue]])
          p.cyl(x,68,0,r,d,c,paint,2);
        p.block(25,69,0,15,53,49,rubber,paint,3);
        const face=group(o,36,71);face.rotation.y=half;
        const panel=parts(face);lcd(0,0,0,33,23,panel);panel.bake();
        p.block(0,69,24,24,9,2,rubber);p.cyl(-7,69,26,2,1,amber,paint,1);
        o.rotation.set(0,-.8,-.4);tip=98;
      }else if(id==='detector'){
        p.block(0,6,0,37,91,20,rubber,paint,3);
        p.stamp([[-18,25],[-34,62],[-34,107],[-24,120],[24,120],[34,107],[34,62],[18,25]],0,24,blue,paint,3);
        p.cyl(0,98,14,17,4,rubber,paint,1);arc(0,98,17,12,2.4,steel);
        p.cyl(0,98,17,7,2,shadow,paint,1);
        lcd(0,65,16,38,19);
        for(const x of [-14,0,14])p.cyl(x,42,16,5,3,x?rubber:amber,paint,1);
        tip=98;
      }else if(id==='megger'||id==='mft'){
        const c=id==='megger'?orange:blue;
        p.block(0,51,0,86,138,33,c,paint,4);p.block(0,52,19,76,128,4,rubber,paint,2);
        lcd(0,92,22,62,30);dial(46,23,17);
        p.cyl(-27,62,24,7,4,amber,paint,1);
        for(const x of [-26,0,26]){
          p.cyl(x,118,0,8,11,x===26?orange:shadow);p.cyl(x,122,0,4,5,steel,metal);
          p.block(x,14,23,15,8,3,x?steel:c);
        }
        tip=124;
      }else if(id==='meter'){
        p.block(0,39,0,74,134,25,amber,paint,3);p.block(0,39,14,66,127,4,rubber,paint,2);
        lcd(0,79,17,56,28);p.block(0,100,17,24,2.4,2,amber);dial(32,19,20);
        for(let i=-1;i<=1;i++)p.cyl(i*20,-8,18,6,4,i===1?orange:shadow,paint,1);
      }else if(id==='tape'){
        p.stamp([[-35,6],[-35,50],[-19,67],[22,67],[34,49],[34,6]],0,29,rubber,paint,4);
        p.cyl(0,38,17,26,6,amber,paint,1);p.cyl(0,38,20,20,4,rubber,paint,1);
        p.block(0,38,22,25,5,1,amber);p.block(-76,14,0,87,13,1,amber);
        for(let i=0;i<25;i++)p.block(-118+i*3,19,1,.6,i%5?3:6,.6,shadow,paint,0);
        p.block(-120,11,0,2,20,8,steel,metal);tip=71;
      }else if(id==='caliper'){
        p.block(0,38,0,16,172,3,steel,metal);
        for(let i=0;i<40;i++)p.block(5,118-3*i,2,i%5?5:9,.6,1,shadow,paint,0);
        for(const y of [114,60])p.stamp([[-34,y],[20,y],[31,y+4],[20,y+9],[-18,y+9]],3,4,chrome,metal);
        p.block(0,59,6,28,21,6,rubber);p.block(0,59,10,20,13,1,steel);tip=121;
      }else if(id==='pencil'){
        p.cyl(0,12,0,8,124,rubber);p.cyl(0,63,0,8.5,11,orange);
        p.cyl(0,79,0,7,12,shadow,paint,0,3);p.cyl(0,86,0,2,5,shadow);tip=88;
      }else if(id==='hammer'){
        p.cyl(0,35,0,13,159,0x99572d,paint,0,9);p.cyl(0,-6,0,16,87,rubber);
        p.stamp([[-42,100],[46,94],[47,117],[-18,117]],0,20,steel,metal);
        p.block(46,106,0,10,27,24,0x4f5659,metal);tip=116;
      }else if(id==='wrench'){
        p.stamp([[-11,-60],[11,-60],[11,54],[24,80],[13,96],[13,74],[-10,74],[-13,95],[-25,78],[-11,54]],0,8,steel,metal);
        p.block(0,60,6,14,9,3,rubber);
        for(let i=0;i<5;i++)p.block(-6+i*3,60,8,1,9,2,chrome,metal);
        p.block(0,5,5,12,70,2,orange);tip=96;
      }else if(id==='drill'||id==='screwgun'){
        const cordless=id==='screwgun';
        p.stamp([[-20,44],[7,49],[15,-41],[-11,-43],[-17,-15]],0,26,rubber,paint,3);
        p.block(0,-51,0,66,23,38,rubber,paint,3);p.block(0,-48,21,52,10,3,blue);
        p.stamp([[-48,86],[23,86],[34,77],[34,45],[-48,35]],0,45,cordless?amber:blue,paint,3);
        p.block(-23,34,0,12,17,21,orange);p.block(28,60,0,17,46,46,rubber,paint,2);
        for(let i=0;i<5;i++)p.block(8+i*4,64,25,2,22,1,rubber);
        for(const [x,r,d,c] of [[-53,24,15,steel],[-73,19,26,rubber],[-92,11,11,chrome],cordless?[-108,4,22,steel]:[-117,3,40,steel]])p.cyl(x,61,0,r,d,c,metal,2);
        if(cordless)p.cyl(-122,61,0,1.7,9,chrome,metal,2,4);
        p.block(-24,64,25,34,18,2,rubber);
        for(let i=0;i<3;i++)p.block(-33,69-i*4,26.5,8+i*6,2,1,steel);
        for(let i=0;i<5;i++)p.cyl(-64-i*4,61,0,19.5,2,0x444e53,paint,2);
        o.rotation.z=-.49;tip=cordless?116:125;
      }else if(id==='timer'){
        p.cyl(0,57,0,38,19,rubber,paint,1);
        arc(0,57,11,32,3,amber);lcd(0,58,12,44,21);
        for(const x of [-21,21])p.cyl(x,91,0,7,10,x>0?orange:steel);
        arc(0,98,0,8,2,steel);tip=106;
      }else if(id==='calc'||id==='labeler'){
        const print=id==='labeler';
        p.block(0,46,0,72,129,print?31:14,print?blue:rubber,paint,3);
        const z=print?18:10;
        lcd(0,88,z,55,22);
        for(let j=0;j<5;j++)for(let i=0;i<4;i++)
          p.block(-22.5+i*15,62-j*14,z,12,10,3,i===3?amber:j?steel:blue);
        if(print){
          p.block(0,112,0,34,8,9,shadow);
          p.block(0,131,0,24,34,1,chrome);
          for(let i=0;i<5;i++)p.block(-7+i*3,137,1,1,9,1,shadow,paint,0);
        }
        tip=print?148:110;
      }else if(id==='tester'){
        p.block(0,44,0,55,75,31,amber,paint,4);p.block(0,47,19,45,56,4,rubber,paint,2);
        for(const x of [-13,0,13])p.cyl(x,62,22,5,3,steel,paint,1);
        p.block(0,39,23,23,11,4,orange);
        p.cyl(0,85,0,18,14,shadow);
        for(const x of [-10,10])p.cyl(x,101,0,2.4,19,chrome,metal);
      }else if(id==='pull'){
        arc(0,78,0,46,11,rubber);
        for(let i=0;i<4;i++)arc(0,78,10,40+3*i,1.6,amber);
        p.block(0,14,0,26,81,18,blue,paint,3);
        p.block(-47,94,0,19,33,19,blue,paint,2);
        p.cyl(-47,125,0,2,30,amber);arc(-47,145,0,5,1.8,steel);tip=145;
      }else if(id==='level'){
        p.block(0,33,0,34,206,15,amber,paint,2);
        for(const y of [-66,133])p.block(0,y,0,36,12,19,rubber);
        for(const y of [55,98]){
          p.block(0,y,10,28,26,3,rubber);
          const v=y===55;
          p.cyl(0,y,13,6,24,0xa3ce48,paint,v?0:2);
          for(const d of [-6,6])p.cyl(v?0:d,y+(v?d:0),13,6.3,1,rubber,paint,v?0:2);
          p.cyl(0,y,19,4,1,chrome,paint,1);
        }
        tip=137;
      }else if(id==='light'){
        p.cyl(0,14,0,15,111,rubber);
        for(let i=0;i<8;i++)p.cyl(0,13+6*i,0,16,2,steel);
        p.cyl(0,74,0,15,25,rubber,paint,0,28);
        p.cyl(0,96,0,28,22,shadow);p.cyl(0,108,0,26,3,chrome,metal);
        p.cyl(0,98,0,28.6,4,amber);p.cyl(0,68,16,6,7,orange,paint,1);
        o.rotation.x=.22;
      }else if(id==='hex'){
        p.block(0,14,0,55,72,15,rubber,paint,3);
        p.block(0,43,9,50,12,2,orange);
        for(let i=0;i<6;i++){
          const x=-21+i*8,y=71+13*i,r=1.6+i*.39;
          p.cyl(x,(y+44)*.5,0,r,y-44,steel,metal);p.cyl(x-14,y,0,r,29,chrome,metal,2);
        }
        tip=136;
      }else if(id==='saw'){
        p.stamp([[-15,-47],[10,-50],[14,49],[2,62],[-18,47]],0,18,orange,paint,2);
        p.block(0,11,11,14,66,2,rubber);
        p.stamp([[-12,46],[14,46],[6,144],[-12,152]],0,2,steel,metal);
        for(let i=0;i<20;i++)p.stamp([[-12,49+i*5],[-17,50+i*5],[-12,54+i*5]],0,2,chrome,metal,0);
        tip=149;
      }else if(id==='scissors'){
        for(const sign of [-1,1]){
          const arm=group(o,0,66);arm.scale.x=sign;
          const q=parts(arm);
          q.stamp([[-15,-41],[-4,3],[0,68],[6,49],[5,-7],[-9,-41]],sign*2,3,chrome,metal,.4);
          q.add(new T.TorusGeometry(15,5,9,28).scale(1,1.5,1),-15,-55,0,blue);
          q.bake();hinges.push({sign,arm});
        }
        p.cyl(0,66,4,5,3,steel,metal,1);tip=134;
      }else if(id==='chaser'){
        p.block(0,9,0,30,98,25,rubber,paint,3);
        p.block(0,67,0,69,55,54,blue,paint,4);
        for(const z of [-21,21])p.cyl(-40,91,z,41,4,steel,metal,1);
        p.cyl(-40,91,25,11,5,shadow,paint,1);
        p.stamp([[-84,90],[-75,119],[-56,134],[-23,134],[-3,118],[5,90]],0,56,rubber,paint,3);
        p.block(-38,119,31,40,5,2,orange);
        p.cyl(20,114,0,10,60,shadow);tip=131;
      }else if(id==='plug'){
        p.cyl(0,27,0,19,44,rubber);p.cyl(0,53,0,21,10,shadow);
        for(const x of [-10,10])p.cyl(x,68,0,2.7,21,chrome,metal);
        for(let i=0;i<5;i++)p.cyl(0,9-i*4,0,11-i,2,shadow);
        p.cyl(0,-94,0,5,177,rubber);tip=78;
      }else{
        p.cyl(0,-3,0,15,95,orange,paint,0,13);
        p.cyl(0,-54,0,15,11,rubber);p.cyl(0,46,0,18,11,amber);
        for(let j=0;j<8;j++){
          const a=j*pi/4;
          p.cyl(Math.cos(a)*13,-6,Math.sin(a)*13,3,81,rubber);
        }
        if(id==='driver'||id==='torque'){
          if(id==='torque'){
            p.cyl(0,31,0,19,25,blue);
            p.cyl(0,36,0,20,10,rubber);
            for(let i=0;i<24;i++)p.cyl(Math.sin(i*pi/12)*20,36,Math.cos(i*pi/12)*20,.7,6,chrome);
            p.cyl(0,-51,0,19,17,blue);
          }
          p.cyl(0,41,0,18.3,3,0x912419);
          p.cyl(0,51,0,18,5,orange,paint,0,10);
          p.cyl(0,-57,0,15.3,5.4,amber);
          for(let i=0;i<12;i++){
            const a=i*pi/6;
            p.cyl(17.2*Math.cos(a),46,17.2*Math.sin(a),1.25,7,orange);
          }
          p.cyl(0,64,0,8,27,orange,paint,0,4);
          p.cyl(0,106,0,4.1,69,amber);
          for(let i=0;i<3;i++)p.cyl(0,77+i*3,0,4.38,1.4,0xbe381c);
          p.cyl(0,137,0,4.25,4,orange);p.cyl(0,145,0,3.8,11,steel,metal);
          p.stamp([[-3,149],[3,149],[5,156],[5,158],[-5,158],[-5,156]],0,2,0x4c5967,metal,.25);
          p.block(0,157.5,0,10,1,2.65,chrome,metal,.15);
          tip=158;
        }else if(id==='knife'){
          p.stamp([[-10,51],[10,51],[10,97],[-10,114]],0,2,steel,metal);
          p.stamp([[-10,51],[-7,51],[-7,110],[-10,112]],1.5,1,chrome,metal,.25);
          p.block(0,59,3,9,12,4,rubber);
        }else tip=51;
      }
      p.bake();
      // Точка контакта в локальных координатах предмета. У кусачек это
      // середина рабочей части кромки, а не кончик дальней губки.
      const contact=({cutters:[0,91,8],stripper:[0,91,5],crimper:[0,90,5],pliers:[0,111,5],
        shears:[0,92,5],scissors:[0,107,0],drill:[-137,61,0],screwgun:[-126,61,0],hammer:[51,106,0],knife:[-10,114,1],
        pyro:[-65,68,0],saw:[-17,145,0],pull:[-47,145,0],tape:[-120,14,0],
        hex:[-31,136,0],chaser:[-81,91,0]})[id]||[0,tip,0];
      o.name='sim-tool-'+id;
      return {o,tip,contact,id,grip(n){
        for(const {sign,arm} of hinges)arm.rotation.z=sign*(1-clamp(n))*(id==='clamps'||id==='scissors'?-.24:.187);
      }};
    }
    function release(root){
      root.traverse(m=>m.geometry?.dispose());
      paint.dispose();soft.map?.dispose();soft.dispose();metal.dispose();
    }
    if(loose){
      const model=loose==='hand'?{o:new T.Group(),tip:0,contact:[0,0,0],grip(){}}:makeTool(new T.Group(),loose);
      model.o.removeFromParent();model.grip(1);
      model.dispose=()=>{model.o.removeFromParent();release(model.o);};
      return model;
    }
    // Узор переплетения генерируется один раз на обе руки.
    const weave=new Uint8Array(32*32*4);
    for(let i=0;i<1024;i++){
      const x=i%32,y=i>>5;
      const tone=233+12*Math.sin((x+y)*pi/2)+((i*67%19)-9);
      weave.set([tone,tone,tone,255],i*4);
    }
    const tex=soft.map=new T.DataTexture(weave,32,32);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
    tex.needsUpdate=true;
    const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,1,4500);
    eye.position.z=2100;
    scene.add(new T.HemisphereLight(0xffecd5,0xa9c6eb,1.19));
    for(const [x,y,z,c,p] of [[-3,4,3,0xfff4e3,2.54],[2,1,-2,0xc3e6ff,3.8],[3,-2,2,0xbad9fc,.62]]){
      const lamp=new T.DirectionalLight(c,p);lamp.position.set(x,y,z);scene.add(lamp);
    }
    const left=hand(-1),right=hand(1),tools=new Map();
    function equip(id){
      if(!id||id==='hand')return null;
      if(!tools.has(id))tools.set(id,makeTool(right.body,id));
      return tools.get(id);
    }
    let state,tool,time=-2000,gloveTime=-2000,swap=-2000,pose='idle',goal=null,at=-2000;
    function pulse(next){
      time=performance.now();pose=next;
      if(!goal?.fixed&&time-at>340)goal=null;
    }
    function aim(x,y,strength=0,turn=0,grasp=false){
      if(!Number.isFinite(x)||!Number.isFinite(y)){goal=null;return;}
      // Старый вызов комнаты: NDC, одно нажатие с обратным движением.
      // Станция: доля ширины/высоты от левого верхнего угла, до aim(null).
      at=performance.now();
      if(typeof strength==='boolean'){
        goal={x,y};
        if(strength&&state)pulse('use');
      }else goal={x:2*clamp(x)-1,y:1-2*clamp(y),fixed:true,grasp:grasp===true,
        strength:Number.isFinite(strength)?clamp(strength):0,turn:Number.isFinite(turn)?turn:0};
    }
    let driftX=0,driftY=0,lastDrift=-2000;
    function sway(dx,dy){
      if(reduced||goal?.fixed||!Number.isFinite(dx)||!Number.isFinite(dy))return;
      const now=performance.now(),decay=Math.exp(-Math.max(0,now-lastDrift)/130);
      driftX=Math.tanh(driftX*decay+dx);
      driftY=Math.tanh(driftY*decay+dy);
      lastDrift=now;
    }
    function update(next){
      if(!next){state=null;goal=null;driftX=driftY=0;return;}
      const plug=next.tool==='hand'&&next.pose==='plug'&&state&&(next.pulse!==state.pulse||tool);
      const id=plug?'plug':next.tool;
      const before=tool;
      tool=equip(id);
      if(before!==tool){
        if(before)before.o.visible=false;
        if(tool)tool.o.visible=true;
        if(state)swap=performance.now();
      }
      if(state&&state.gloves!==next.gloves)gloveTime=performance.now();
      if(state&&state.pulse!==next.pulse&&next.pose!=='idle')pulse(next.pose||'use');
      state={...next};
    }
    const tipPoint=new V();
    let prevW,prevH;
    function draw(renderer,now,w,h,near=false,stride=0,speed=0){
      if(!state)return false;
      const t=clamp((now-time)/(reduced?180:680)),d=clamp((now-gloveTime)/(reduced?1:780)),
        u=clamp((now-swap)/(reduced?1:340)),animate=t<1||d<1||u<1;
      if(state.pose==='plug'&&state.tool==='hand'&&tool&&t===1){tool.o.visible=false;tool=null;}
      const fixed=!!goal?.fixed;
      const age=Math.max(0,now-lastDrift),drag=fixed?0:Math.exp(-age/124),
        moving=Math.max(Math.abs(driftX),Math.abs(driftY))*drag>.002,
        lagX=moving?driftX*drag:0,lagY=moving?driftY*drag:0;
      if(!fixed&&!state.walk&&!state.gloves&&!state.held&&!tool&&!animate)return false;
      if(prevW!==w||prevH!==h){
        prevW=w;prevH=h;eye.left=-w/2;eye.right=w/2;eye.top=h/2;eye.bottom=-h/2;eye.updateProjectionMatrix();
      }
      const reach=fixed?1:reduced?0:smooth(t/.41)*smooth((1-t)/.4),
        close=fixed?goal.strength:smooth((t-.3)/.19)*smooth((.83-t)/.14),
        wear=reduced?0:Math.sin(d*pi),g=state.gloves?d:1-d,
        sway=reduced?0:clamp(speed/1.6)*Math.sin(stride),
        scale=fixed?Math.min(h/405,w/294):Math.min(h/505,w/400)*(near?.69:1),
        play=goal?reach:0;
      tool?.grip(close);
      const turn=tool&&['driver','torque'].includes(tool.id)?(fixed?goal.turn:pose==='use'?close*2.31:0):0;
      if(tool){
        if(tool.id==='driver'||tool.id==='torque')tool.o.rotation.y=turn;
        tool.o.updateMatrix();
      }
      for(const hand of [left,right]){
        const {anchor}=hand,r=hand===right,side=r?1:-1;
        const carry=!!state.held;
        anchor.visible=r||!fixed&&(state.walk||carry||wear>0||state.gloves);
        if(!anchor.visible)continue;
        const press=r&&!tool&&(fixed||pose==='use')?reach:0;
        const pinch=r&&!tool&&fixed&&goal.grasp;
        const grip=pinch?0:r&&tool?1:carry?.68:pose==='grip'&&r?close*.9:0;
        hand.pose(grip,press,g,r&&tool?.id,close,turn,pinch);
        const size=scale*(pinch?.81:r?1:.92)*(1+.08*wear);
        const spin=pinch?-.4:tool&&r?.34:.53;
        if(tool)tipPoint.fromArray(tool.contact).applyMatrix4(tool.o.matrix);
        else tipPoint.copy(hand.tip);
        let angle=side*(spin+.1*wear+.045*sway+(r&&tool?.08*reach:0))+.074*lagX;
        if(fixed){
          // У правой и нижней границ подводим кисть сбоку. Вращение
          // происходит относительно точки работы, а не центра рукояти.
          const rightRoom=(1-goal.x)*w/(2*size),downRoom=(1+goal.y)*h/(2*size);
          const length=Math.hypot(tipPoint.x,tipPoint.y);
          const lateral=smooth((length+64-downRoom)/Math.max(1,length));
          const inset=smooth((length*.5+98-rightRoom)/115);
          const heading=Math.atan2(-tipPoint.x,tipPoint.y);
          angle=mix(angle,1.56-heading,lateral);
          angle=mix(angle,-.84-.68*lateral-heading,inset);
        }
        anchor.scale.setScalar(size);
        anchor.rotation.set(-.31+reach*.22+.09*lagY,side*(press?-.09:-.22)+.12*Math.sin(turn),angle);
        const base=(near?.41:.345)*w*side;
        const idle=!state.walk&&!state.gloves&&!state.held&&!tool;
        const lower=idle&&!reduced?(1-Math.max(reach,wear))*164:0;
        const y=-h*.5+size*((tool&&r?82:39)+wear*48+side*sway*12-(1-smooth(u))*37-lower);
        // Совмещаем губки или кончик указательного пальца с выбранной точкой.
        tipPoint.applyQuaternion(anchor.quaternion).multiplyScalar(size);
        const destX=goal?goal.x*w*.5-tipPoint.x:base;
        const destY=goal?goal.y*h*.5-tipPoint.y:y;
        anchor.position.set(mix(base+size*(sway*4-side*(wear*46+reach*24)-lagX*23),destX,r?play:0),
          mix(y+size*(reach*(r?53:12)+lagY*18),destY,r?play:0),r?0:-100);
      }
      const auto=renderer.autoClear;
      renderer.autoClear=false;
      try{renderer.clearDepth();renderer.render(scene,eye);}finally{renderer.autoClear=auto;}
      return animate||moving;
    }
    return {aim,sway,update,draw,dispose(){
      release(scene);tools.clear();
    }};
  };
})();
