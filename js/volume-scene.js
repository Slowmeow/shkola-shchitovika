/* Объёмный щит. Координаты модели в миллиметрах, глубина элементов условная.
   Внутри Three.js ось Y растёт вверх. У модели редактора начало слева вверху. */
(function(){
  'use strict';
  const S=window.SHK;
  S.volumeModel=(P,T,session)=>{
    const K=S.edCore,root=new T.Group(),shapes=new Map(),paint=new Map(),textures=[],groups=[];
    K.sync(P);
    const W=K.W(P),H=K.H(P);
    const group=(kind,id)=>{
      const o=new T.Group();
      o.userData={kind,id};groups.push(o);root.add(o);return o;
    };
    const solid=(color,metal)=>{
      const key=color+'|'+metal;
      if(!paint.has(key))paint.set(key,new T.MeshStandardMaterial({color,roughness:.5,metalness:metal}));
      return paint.get(key);
    };
    const cached=(k,create)=>{
      if(!shapes.has(k))shapes.set(k,create());
      return shapes.get(k);
    };
    const put=(o,x,y,z,geo,mat)=>{
      const m=new T.Mesh(geo,mat);m.position.set(x,-y,z);o.add(m);return m;
    };
    // Угловые вершины на сфере. У плоских граней остаются собственные нормали.
    function rounded(w,h,d,r){
      const g=new T.BoxGeometry(1,1,1,3,3,3);
      const p=g.attributes.position,n=g.attributes.normal,nn=new T.Vector3(),v=new T.Vector3();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        nn.set(...v.toArray().map(a=>Math.abs(a)>.4?Math.sign(a):0)).normalize();
        v.set(Math.sign(v.x)*(w/2-r),Math.sign(v.y)*(h/2-r),Math.sign(v.z)*(d/2-r)).addScaledVector(nn,r);
        p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,nn.x,nn.y,nn.z);
      }
      return g;
    }
    function box(o,x,y,z,w,h,d,color,r=0,metal=0){
      const radius=Math.min(w*.49,h*.49,d*.49,r);
      if(radius>.09)return put(o,x,y,z,cached([w,h,d,radius].join(':'),()=>rounded(w,h,d,radius)),solid(color,metal));
      const m=put(o,x,y,z,cached('box',()=>new T.BoxGeometry()),solid(color,metal));
      m.scale.set(w,h,d);return m;
    }
    function cyl(o,x,y,z,r,d,color,axis='z',metal=0){
      const n=r<1.6?12:r>5?32:20;
      const m=put(o,x,y,z,cached('c'+n,()=>new T.CylinderGeometry(1,1,1,n)),solid(color,metal));
      m.scale.set(r,d,r);
      if(axis==='z')m.rotation.x=Math.PI/2;
      if(axis==='x')m.rotation.z=Math.PI/2;
      return m;
    }
    // Одинаковые надписи на лицевых панелях используют одну область текстуры.
    const labels=new Map(),pages=[];
    function text(o,x,y,z,w,h,str,color='#182938',weight=600){
      if(!str&&str!==0)return;
      const key=[str,color,weight,w/h].join('|');
      if(!labels.has(key)){
        const pw=Math.min(900,Math.max(28,Math.round(62*w/h))),ph=64;
        let page=pages.at(-1);
        if(page&&page.x+pw+8>2048){page.x=4;page.y+=ph+8;}
        if(!page||page.y+ph+8>2048){
          const c=document.createElement('canvas');c.width=c.height=2048;
          const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);
          map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
          const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.02});
          page={x:4,y:4,ctx,mat};pages.push(page);textures.push(map);
        }
        const {ctx,x:u,y:v,mat}=page;
        ctx.fillStyle=color;ctx.font=weight+' 56px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(str,u+pw/2,v+ph*.54,pw-1);
        const geo=new T.PlaneGeometry(1,1),uv=geo.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,(u+uv.getX(i)*pw)/2048,1-(v+(1-uv.getY(i))*ph)/2048);
        labels.set(key,{geo,mat});page.x+=pw+8;
      }
      const {geo,mat}=labels.get(key);
      const m=put(o,x,y,z,geo,mat);m.scale.set(w,h,1);return m;
    }
    // В сеансе меняются только места аппаратов. Сохраняем один комплект
    // буферов на провод, если полностью совпала пересчитанная трасса.
    const paths=new WeakMap(),reused=new WeakSet();
    function reuseWire(w,o,points,r,color,bend){
      const prev=paths.get(w);
      paths.set(w,{o,points,r,color,bend});
      if(!prev||r!==prev.r||color!==prev.color||bend!==prev.bend||
        points.length!==prev.points.length||!points.every((p,i)=>p.equals(prev.points[i])))return false;
      o.clear();
      for(const mesh of prev.o.children.slice())o.add(mesh);
      reused.add(o);
      return true;
    }
    const A={T,group,box,cyl,text,session,ports:new Map(),parts:[],shared:new Map(),reuseWire};
    if(session?.controls)A.simCopies=new Map();
    const back=group('case','body');
    box(back,W/2,H/2,-5,W+15,H+15,10,'#c4cbd0',3,.18);
    box(back,W/2,H/2,.01,W,H,.5,'#dae0e3',.2,.12);
    for(const dir of [-1,1]){
      const x=dir<0?-3:W+3,y=dir<0?-3:H+3;
      box(back,x,H/2,9,5,H+10,25,'#eff2f4',1,.14);
      box(back,W/2,y,9,W+8,5,25,'#eff2f4',1,.14);
      box(back,x,H/2,21,6,H+10,2.4,'#e5e9ec',1,.1);
      box(back,W/2,y,21,W+8,6,2.4,'#e5e9ec',1,.1);
      for(const ty of [6,H-6]){
        const tx=dir<0?6:W-6;
        cyl(back,tx,ty,3,4,5,'#a0a9ae','z',.34);
        cyl(back,tx,ty,6,3,1.3,'#dee4e6','z',.52);
        for(const a of [-.4,1.17])box(back,tx,ty,6.7,4.6,.7,.25,'#374652').rotation.z=a;
      }
    }
    for(let i=0;i<P.rows;i++){
      const row=K.rail(P,i),w=row.mods*K.G.MOD,x=K.G.SD+row.off*K.G.MOD+w/2,y=K.railY(i);
      if(row.kind==='plate'){box(back,x,y,5,w,row.h,10,'#adb5b8',1,.35);continue;}
      // Профиль DIN с двумя отбортовками и сквозными пазами.
      for(const dir of [-1,1]){
        box(back,x,y+dir*13,5,w,1.3,9,'#a5b2bb',.32,.42);
        box(back,x,y+dir*15,9.5,w,5,1.3,'#d4dade',.45,.38);
        box(back,x,y+dir*8.15,1.2,w,10.2,1.4,'#b3bfc9',.3,.36);
      }
      const pitch=w/Math.max(1,Math.floor(w/25));
      for(let s=0;s<w-.5;s+=pitch){
        const bx=x-w/2+s+pitch/2;
        box(back,bx,y,1.2,pitch-12,6.4,1.4,'#b3bfc9',.43,.36);
      }
      for(const dx of [-w/2+pitch*.5,w/2-pitch*.5]){
        cyl(back,x+dx,y,2.7,4.3,1.6,'#a2acb0','z',.48);
        cyl(back,x+dx,y,4.2,3.3,1.5,'#dde3e5','z',.5);
        for(const a of [0,Math.PI/2])box(back,x+dx,y,5,5,.88,.25,'#35424a').rotation.z=a-.35;
      }
      text(back,W-15,y,1.1,10,5,String(i+1),'#53626b');
    }
    S.volumeDevices(P,A);
    S.volumeWires(P,A);

    // Объединение геометрии выполняется при сборке, не в кадре анимации.
    // На аппарат приходится до трёх вызовов рендера независимо от количества деталей.
    const plastics=new T.MeshStandardMaterial({vertexColors:true,metalness:.015,roughness:.52,envMapIntensity:.22});
    const metals=new T.MeshStandardMaterial({vertexColors:true,metalness:.39,roughness:.36,envMapIntensity:.66});
    const identity=new T.Matrix4();
    function batch(o){
      const bins=new Map();
      for(const m of o.children){
        if(!m.isMesh)continue;
        const mat=m.material.map?m.material:m.material.metalness>.23?metals:plastics;
        if(!bins.has(mat))bins.set(mat,[]);
        bins.get(mat).push(m);
      }
      o.clear();
      for(const [mat,items] of bins){
        let size=0,count=0;
        for(const m of items){
          size+=m.geometry.attributes.position.count;
          count+=m.geometry.index?.count||m.geometry.attributes.position.count;
        }
        const geo=new T.BufferGeometry(),pos=new Float32Array(size*3),norm=new Float32Array(size*3),
          col=new Float32Array(size*(mat.map?2:3)),idx=size>65535?new Uint32Array(count):new Uint16Array(count);
        let offset=0,index=0;
        const v=new T.Vector3(),n=new T.Matrix3();
        for(const m of items){
          m.updateMatrix();n.getNormalMatrix(m.matrix);
          const {position,normal,uv,color}=m.geometry.attributes;
          if(m.geometry.type==='TubeGeometry'&&m.matrix.equals(identity)&&normal&&!mat.map&&!color){
            // Жилы строятся в координатах щита. Копируем их одним блоком,
            // сохраняя ту же нормализацию, что и при applyNormalMatrix().
            pos.set(position.array,offset*3);
            const src=normal.array,tint=m.material.color;
            for(let j=0,k=offset*3;j<src.length;j+=3,k+=3){
              const x=src[j],y=src[j+1],z=src[j+2],f=1/(Math.sqrt(x*x+y*y+z*z)||1);
              norm[k]=x*f;norm[k+1]=y*f;norm[k+2]=z*f;
              col[k]=tint.r;col[k+1]=tint.g;col[k+2]=tint.b;
            }
          }else for(let j=0;j<position.count;j++){
            const l=offset+j;
            v.fromBufferAttribute(position,j).applyMatrix4(m.matrix).toArray(pos,3*l);
            if(normal)v.fromBufferAttribute(normal,j).applyNormalMatrix(n).toArray(norm,3*l);
            if(mat.map){col[l*2]=uv.getX(j);col[l*2+1]=uv.getY(j);}
            else if(color)v.fromBufferAttribute(color,j).toArray(col,3*l);
            else m.material.color.toArray(col,3*l);
          }
          const ids=m.geometry.index?.array;
          if(ids){for(const id of ids)idx[index++]=offset+id;}
          else for(let j=0;j<position.count;j++)idx[index++]=offset+j;
          offset+=position.count;
        }
        geo.setAttribute('position',new T.BufferAttribute(pos,3));
        geo.setAttribute('normal',new T.BufferAttribute(norm,3));
        geo.setAttribute(mat.map?'uv':'color',new T.BufferAttribute(col,mat.map?2:3));
        geo.setIndex(new T.BufferAttribute(idx,1));
        const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=!mat.map; o.add(mesh);
      }
    }
    const handles=new Map();
    for(const o of groups){
      const copy=A.simCopies?.get(o);
      if(copy){
        // Мастер уже объединён. Клоны используют те же неизменяемые буферы,
        // но сохраняют собственный ID, позицию, угол рычага и видимость флага.
        batch(o);
        const {master,dx,dy}=copy;
        const place=part=>{
          const m=part.clone();
          m.position.x+=dx;m.position.y+=dy;o.add(m);
          return m;
        };
        for(const m of master.children)if(m.isMesh&&!m.material.map)place(m);
        const {handle,flags}=handles.get(master.userData.id);
        handles.set(o.userData.id,{handle:place(handle),flags:place(flags)});
        continue;
      }
      const parts=o.children.filter(m=>m.userData.pivot||m.userData.flag);
      if(!parts.length){batch(o);continue;}
      const handle=new T.Group(),flags=new T.Group();
      for(const m of parts)(m.userData.flag?flags:handle).add(m);
      const pivot=new T.Vector3(...handle.children[0].userData.pivot);
      handle.position.copy(pivot);
      for(const m of handle.children)m.position.sub(pivot);
      batch(o);batch(handle);batch(flags);
      o.add(handle,flags);
      handles.set(o.userData.id,{handle,flags});
    }
    // Геометрия одной серии загружается на видеокарту один раз для всех её экземпляров.
    for(const {o,geo,X,Y,z0} of A.parts){
      const m=new T.Mesh(geo,plastics);
      m.position.set(X,-Y,z0);
      m.castShadow=m.receiveShadow=true;
      o.add(m);
    }
    const devices=groups.filter(g=>g.userData.kind==='device');
    const lookup=new Map(devices.map(o=>[o.userData.id,o]));
    const allBounds=new T.Box3().setFromObject(root);
    const deviceBounds=new Map(devices.map(o=>[o,new T.Box3().setFromObject(o)]));
    // В течение сеанса разрешён только перенос. При нём сохраняются корпус,
    // атлас надписей, шины и буферы аппаратов на видеокарте.
    const positions=new Map(P.devs.map(d=>[d.id,K.devGeo(d)]));
    function relocate(){
      for(const d of P.devs){
        const o=lookup.get(d.id),before=positions.get(d.id),g=K.devGeo(d);
        o.position.set(0,0,0);
        const dx=g.x-before.x,dy=g.y-before.y;
        if(!dx&&!dy)continue;
        for(const m of o.children){m.position.x+=dx;m.position.y-=dy;}
        deviceBounds.get(o).setFromObject(o);
        const ports=A.ports.get(d.id);
        if(ports)for(const row of Object.values(ports))for(const p of [row].flat()){
          if(p?.x!=null)p.x+=dx;
          if(p?.y!=null)p.y+=dy;
        }
        positions.set(d.id,g);
      }
      const previous=[];
      for(let j=groups.length-1;j>=0;j--){
        const o=groups[j];
        if(o.userData.kind!=='wire'&&o.userData.kind!=='comb')continue;
        root.remove(o);groups.splice(j,1);
        previous.push(o);
      }
      const start=groups.length;
      S.volumeWires(P,{...A,rewiring:true});
      // Повторно использованные меши уже перенесены в новые группы.
      for(const o of previous)for(const m of o.children)m.geometry.dispose();
      for(let j=start;j<groups.length;j++)if(!reused.has(groups[j]))batch(groups[j]);
      allBounds.setFromObject(root);
    }
    function dispose(){
      const used=new Set();root.traverse(m=>{if(m.isMesh)used.add(m.geometry);});used.forEach(g=>g.dispose());
      textures.forEach(t=>{t.dispose();t.image.width=t.image.height=1;});
      for(const m of [plastics,metals,...pages.map(p=>p.mat)])m.dispose();
    }
    return {root,groups,devices,lookup,handles,deviceBounds,allBounds,dispose,relocate,session,W,H};
  };
})();
