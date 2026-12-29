/* Кисти и инструмент рисуются в отдельной сцене в миллиметрах, после комнаты.
   Благодаря этому рука не обрезается стеной при макросъёмке и не участвует
   в выборе объектов лучом. Координаты попадания остаются координатами комнаты. */
(function(){
  'use strict';
  const S=window.SHK;
  S.simHands=function(T,reduced){
    const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,1,1800);
    eye.position.z=800;
    scene.add(new T.HemisphereLight(0xfff3e7,0xacc5e9,1.52));
    for(const [x,y,z,c,p] of [[-2,4,3,0xfff4db,2.1],[2,1,-2,0xd4eaff,2.27]]){
      const lamp=new T.DirectionalLight(c,p);lamp.position.set(x,y,z);scene.add(lamp);
    }
    const V=T.Vector3,pi=Math.PI,half=pi/2;
    const clamp=n=>Math.max(0,Math.min(1,n)),smooth=n=>clamp(n)**2*(3-2*clamp(n)),mix=(a,b,t)=>a+(b-a)*t;
    const rubber=0x202c38,shadow=0x0d1520,steel=0x93a2af,chrome=0xe6e9e9,blue=0x127774,
      orange=0xee5422,amber=0xfeb226,cloth=0x22394a,skin=0xc98968;
    const colors=new Map(),paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.65}),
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
    function limb(parent,count,n=12){
      const g=new T.BufferGeometry(),pts=new Float32Array(count*n*3),rgb=new Float32Array(pts.length),idx=[];
      g.setAttribute('position',new T.BufferAttribute(pts,3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('color',new T.BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage));
      for(let j=1;j<count;j++)for(let i=0;i<n;i++){
        const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;idx.push(a,b,b+n,a,b+n,a+n);
      }
      g.setIndex(idx);
      const m=new T.Mesh(g,soft);m.frustumCulled=false;parent.add(m);
      const u=new V(),v=new V(),t=new V(),ax=new V(0,0,1);
      const sin=Array.from({length:n},(_,i)=>Math.sin(i*2*pi/n)),cos=sin.map((_,i)=>Math.cos(i*2*pi/n));
      return (rows,glove,thumb=false,palm=false)=>{
        for(let j=0;j<count;j++){
          const [x,y,z,w,h,shade=1]=rows[j],a=rows[Math.max(0,j-1)],b=rows[Math.min(count-1,j+1)];
          t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
          if(palm)t.set(0,1,0);
          u.crossVectors(ax,t).normalize();v.crossVectors(t,u).normalize();
          const cover=smooth((glove*240+y-125)*.044);
          for(let i=0;i<n;i++){
            const l=cos[i]*w,k=sin[i]*h,q=(j*n+i)*3;
            pts[q]=x+l*u.x+k*v.x;pts[q+1]=y+l*u.y+k*v.y;pts[q+2]=z+l*u.z+k*v.z;
            const nail=!palm&&j>=count-5&&j<=count-3&&sin[i]>.57;
            const pad=sin[i]<.24||!palm&&j>=count-6;
            const a=color(nail?0xe7af96:skin),b=color(pad?rubber:thumb?0x296a71:0x237974);
            const light=shade*(.91+.09*Math.sin(j*pi/count))*(j===0||j===count-1?.89:1);
            rgb[q]=mix(a.r,b.r,cover)*light;rgb[q+1]=mix(a.g,b.g,cover)*light;rgb[q+2]=mix(a.b,b.b,cover)*light;
          }
        }
        g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;g.computeVertexNormals();
      };
    }
    function hand(side){
      const anchor=group(scene),body=group(anchor),cuff=group(body);
      body.scale.x=side;
      const palm=limb(body,10,20),fingers=Array.from({length:5},()=>limb(body,13,12));
      const sleeve=parts(cuff);
      sleeve.cyl(0,-95,0,46,175,cloth,paint,0,33);
      sleeve.cyl(0,-690,0,69,1016,cloth,paint,0,46);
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
      function pose(grip,press,glove){
        const signature=[grip,press,glove].map(v=>Math.round(v*100)).join();
        if(signature===previous)return;
        previous=signature;
        const x=grip*28;
        pad.visible=glove>.75&&grip<.12;pad.position.set(x,0,23);pad.rotation.x=.04;
        cuff.position.set(x,-61,0);cuff.rotation.z=.14+.12*grip;
        band.visible=glove>.69;band.scale.setScalar(.81+.19*smooth((glove-.69)/.31));
        const rows=[[-82,24,17,0],[-58,28,18,0],[-42,30,17,1],[-29,36,19,3],
          [-10,40,17,5],[5,41,16,5],[19,41,14,3],[28,38,12,1],[33,27,9,-3],[34,19,3,-4]];
        palm(rows.map(([y,w,h,z],j)=>[x+grip*5*Math.sin(j*.38),y,z-grip*11,
          w-grip*(j<3?0:j>5?21:15),h+glove*2,j===1?.8:1]),glove,false,true);
        for(let i=0;i<5;i++){
          const thumb=i===4,base=[-30,-9,11,29,-27][i],root=[24,28,26,17,-28][i],
            size=[10.2,10.5,9.7,8.5,12.4][i]+glove*1.1,length=[72,79,73,60,65][i],
            splay=[-.125,-.018,.06,.153,-.59][i],fit=[32,12,-7,-24,-26][i],reach=i===0?press:0;
          const path=[];
          for(const [k,r,shade] of [[0,.82,.86],[.1,1,1],[.28,.96,1],[.4,.91,1],[.44,.95,.8],[.49,.94,1],[.62,.84,1],[.68,.855,.82],[.72,.84,1],[.84,.81,1],[.92,.75,1],[.975,.53,1],[1,.06,.96]]){
            const fold=(.33+(.14*i)+.98*press)*(1-reach);
            const u=base+length*(splay*k+(thumb?.11*k*k:0)),v=root+length*k*Math.cos(fold*k*.84),w=-length*k*Math.sin(fold*k*.8)+3;
            let tx,ty,tz;
            if(thumb){
              tx=12-36*Math.sin(k*2.35);ty=fit+65*k;tz=-5+41*Math.sin(k*1.73);
            }else{
              tx=40-58*(1-Math.cos(k*1.56))-5*Math.sin(k*pi);
              ty=fit-9*k+Math.sin(k*pi)*3;tz=-4+29*Math.sin(k*1.91);
            }
            path.push([mix(u,tx,grip),mix(v,ty,grip),mix(w,tz,grip),size*r,size*r*.9,shade]);
          }
          fingers[i](path,glove,thumb);
        }
      }
      return {anchor,body,pose};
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
      if(['cutters','pliers','crimper','stripper'].includes(id)){
        // Каждый рычаг соединяет губку с противоположной рукоятью.
        const cutting=id==='cutters',strip=id==='stripper',long=id==='pliers';
        for(const sign of [-1,1]){
          const arm=group(o,0,66);arm.scale.x=sign;
          const q=parts(arm);
          q.stamp([[-6,4],[4,2],[4,-9],[15,-24],[8,-35],[-2,-16],[-6,-7]],0,9,steel,metal);
          q.stamp([[8,-21],[18,-22],[22,-33],[19,-37],[21,-87],[17,-119],[7,-121],[5,-111],[8,-76],[7,-40],[3,-32]],0,13,strip?blue:orange,paint,2);
          q.stamp([[4,-25],[18,-25],[25,-30],[23,-35],[3,-34]],0,16,amber);
          q.stamp([[14,-45],[19,-45],[19,-87],[16,-110],[12,-110],[14,-74]],8,1,rubber);
          for(let i=0;i<5;i++)q.block(13,-52-5*i,10,7,1.9,1,amber);
          q.block(13,-112,9,8,2,1,amber);
          if(cutting){
            q.stamp([[-10,-2],[0,6],[0,36],[-6,34],[-14,21],[-15,11]],0,11,0x596573,metal);
            q.stamp([[-12,10],[-5,15],[-1,35],[-7,31],[-12,21]],6.8,1,steel,metal,.6);
            q.stamp([[-4.5,10],[-.3,10],[-.3,35],[-2,33]],7.3,1,chrome,metal,.3);
          }else if(long){
            q.stamp([[-12,-5],[0,2],[0,13],[-5,19],[0,29],[0,51],[-5,51],[-12,23]],0,10,steel,metal);
            for(let i=0;i<8;i++)q.block(-1.6,31+i*2.52,6,3,.85,.7,shadow,paint,0);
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
        tip=66+(long?51:cutting?36:46);
        p.cyl(0,66,0,12.7,15,0x525f6a,metal,1);p.cyl(0,66,8,10.7,2,steel,metal,1);
        p.cyl(0,66,9,6.6,2,shadow,metal,1);p.cyl(0,66,10,5.6,1.4,chrome,metal,1);
        p.block(0,66,11.3,8,1.35,.2,rubber);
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
        const angle=group(parent);angle.rotation.y=-.8;angle.add(o);o.rotation.z=-.4;tip=98;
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
      }else if(id==='drill'){
        p.stamp([[-20,44],[7,49],[15,-41],[-11,-43],[-17,-15]],0,26,rubber,paint,3);
        p.block(0,-51,0,66,23,38,rubber,paint,3);p.block(0,-48,21,52,10,3,blue);
        p.stamp([[-48,86],[23,86],[34,77],[34,45],[-48,35]],0,45,blue,paint,3);
        p.block(-23,34,0,12,17,21,orange);p.block(28,60,0,17,46,46,rubber,paint,2);
        for(let i=0;i<5;i++)p.block(8+i*4,64,25,2,22,1,rubber);
        for(const [x,r,d,c] of [[-53,24,15,steel],[-73,19,26,rubber],[-92,11,11,chrome],[-117,3,40,steel]])p.cyl(x,61,0,r,d,c,metal,2);
        for(let i=0;i<5;i++)p.cyl(-64-i*4,61,0,19.5,2,0x444e53,paint,2);
        o.rotation.z=-.49;tip=125;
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
          p.cyl(0,64,0,8,27,orange,paint,0,4);
          p.cyl(0,106,0,4.1,69,amber);p.cyl(0,145,0,3.8,11,steel,metal);
          p.stamp([[-3,150],[3,150],[5,158],[-5,158]],0,2,chrome,metal,.5);
          tip=158;
        }else if(id==='knife'){
          p.stamp([[-10,51],[10,51],[10,97],[-10,114]],0,2,steel,metal);
          p.stamp([[-10,51],[-7,51],[-7,110],[-10,112]],1.5,1,chrome,metal,.25);
          p.block(0,59,3,9,12,4,rubber);
        }else tip=51;
      }
      p.bake();
      return {o,tip,grip(n){
        for(const {sign,arm} of hinges)arm.rotation.z=sign*(1-n)*.187;
      }};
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
      if(time-at>340)goal=null;
    }
    function aim(x,y,press){
      at=performance.now();goal={x,y};
      if(press&&state)pulse('use');
    }
    function update(next){
      if(!next){state=null;return;}
      const similar={shears:'cutters',nippers:'cutters',longnose:'pliers',screwgun:'drill'};
      const plug=next.tool==='hand'&&next.pose==='plug'&&state&&(next.pulse!==state.pulse||tool);
      const id=plug?'plug':similar[next.tool]||next.tool;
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
    function draw(renderer,now,w,h,near,stride,speed){
      if(!state)return false;
      const t=clamp((now-time)/(reduced?180:680)),d=clamp((now-gloveTime)/(reduced?1:780)),
        u=clamp((now-swap)/(reduced?1:340)),animate=t<1||d<1||u<1;
      if(state.pose==='plug'&&state.tool==='hand'&&tool&&t===1){tool.o.visible=false;tool=null;}
      if(!state.walk&&!state.gloves&&!state.held&&!tool&&!animate)return false;
      if(prevW!==w||prevH!==h){
        prevW=w;prevH=h;eye.left=-w/2;eye.right=w/2;eye.top=h/2;eye.bottom=-h/2;eye.updateProjectionMatrix();
      }
      const reach=reduced?0:smooth(t/.41)*smooth((1-t)/.4),
        close=smooth((t-.3)/.19)*smooth((.83-t)/.14),
        wear=reduced?0:Math.sin(d*pi),g=state.gloves?d:1-d,
        sway=reduced?0:clamp(speed/1.6)*Math.sin(stride),
        scale=Math.min(h/505,w/400)*(near?.69:1),
        play=goal?reach:0;
      for(const hand of [left,right]){
        const {anchor}=hand,r=hand===right,side=r?1:-1;
        const carry=!!state.held;
        anchor.visible=r||state.walk||carry||wear>0||state.gloves;
        if(!anchor.visible)continue;
        const press=r&&!tool&&pose==='use'?reach:0;
        const grip=r&&tool?1:carry?.68:pose==='grip'&&r?close*.9:0;
        hand.pose(grip,press,g);
        const size=scale*(r?1:.92)*(1+.08*wear);
        const spin=tool&&r?.34:.53;
        const angle=side*(spin+.1*wear+.045*sway+(r&&tool?.08*reach:0));
        anchor.scale.setScalar(size);
        anchor.rotation.set(-.31+reach*.22,side*-.22,angle);
        const base=(near?.41:.345)*w*side;
        const idle=!state.walk&&!state.gloves&&!state.held&&!tool;
        const lower=idle&&!reduced?(1-Math.max(reach,wear))*164:0;
        const y=-h*.5+size*((tool&&r?82:39)+wear*48+side*sway*12-(1-smooth(u))*37-lower);
        // Совмещаем губки или кончик указательного пальца с выбранной точкой.
        if(tool)tipPoint.set(0,pose==='cut'?88:tool.tip,0);
        else tipPoint.set(-39,95,3);
        tipPoint.applyQuaternion(anchor.quaternion).multiplyScalar(size);
        const destX=goal?goal.x*w*.5-tipPoint.x:base;
        const destY=goal?goal.y*h*.5-tipPoint.y:y;
        anchor.position.set(mix(base+size*(sway*4-side*(wear*46+reach*24)),destX,r?play:0),
          mix(y+size*reach*(r?53:12),destY,r?play:0),r?0:-100);
      }
      tool?.grip(close);
      if(tool)tool.o.rotation.y=pose==='use'&&state.tool==='driver'?close*2.31:0;
      const auto=renderer.autoClear;
      renderer.autoClear=false;
      try{renderer.clearDepth();renderer.render(scene,eye);}finally{renderer.autoClear=auto;}
      return animate;
    }
    return {aim,update,draw,dispose(){
      scene.traverse(m=>m.geometry?.dispose());paint.dispose();soft.dispose();metal.dispose();tools.clear();
    }};
  };
})();
