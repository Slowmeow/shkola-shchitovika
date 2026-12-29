/* Просмотр отдельной модели. Распаковка и рендер только по запросу. */
(function(){
  'use strict';
  const S=window.SHK;
  // Встроенные модели. Вершины разложены по байтам, индексы записаны разностями.
  async function unpackStudy(part){
    const {count,tri,size,data}=part,n=count*12,m=tri*3;
    const zipped=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    const stream=new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
    const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    if(bytes.length!==n+2*m)throw new Error('Размер модели');
    const dst=new Uint8Array(n),idx=new Uint16Array(m);
    for(let i=0;i<n;i++)dst[(i%count)*12+Math.floor(i/count)]=bytes[i];
    for(let i=0;i<m;i++){
      idx[i]=(i?idx[i-1]:0)+bytes[n+i]+256*bytes[n+m+i];
      if(idx[i]>=count)throw new Error('Индекс модели');
    }
    return {row:{key:'study',size,count,tri},dst,idx};
  }
  S.studyFor=d=>(d.brand==='WAGO'||d.brand==='EKF')&&Object.hasOwn(S.studyParts,d.art)?S.studyParts[d.art]:null;
  // Файлы с обратным направлением оси глубины. Разворот затрагивает только просмотр.
  const rearFirst=new Set(['6fda6cd96c7b','c449347af1f9','6b3055f5cc83','3bae69f719c9','2ea60bd1fd4f',
    '2303618e1da7','02b354c33b94','4e635a283f8a','e1d33e366840','142f7584edcd'].map(id=>'part-'+id+':1'));
  S.inspectPart=(el,d)=>{
    const study=S.studyFor(d),door=study?.door;
    let disposed=false,dispose=()=>{};
    const end=()=>{disposed=true;dispose();el.replaceChildren();};
    el.innerHTML=`<div class="sample-stage"><button type="button" class="btn close-stage" aria-label="Закрыть модель">${S.icon('x')}</button>
      <h3>${S.esc(d.art)}</h3><div class="sample-viewport" hidden></div>
      <div class="sample-control" hidden><button type="button" class="btn" data-angle="front">Спереди</button><button type="button" class="btn" data-angle="side">Сбоку</button><button type="button" class="btn" data-angle="orbit">Под углом</button><button type="button" class="btn" data-hinge aria-pressed="false" hidden>Поднять рычаги</button></div>
      <p role="status">Открываю модель…</p>
      <label class="btn primary" hidden>Выбрать .shkcad<input type="file" accept=".shkcad" hidden></label></div>`;
    const q=s=>el.querySelector(s),msg=q('[role=status]'),load=q('label'),viewport=q('.sample-viewport'),actions=q('.sample-control');
    const [sid,poles]=(d.cad||'').split(':'),P={devs:[{sid,poles:Number(poles)}]};
    q('.close-stage').onclick=end;
    el.scrollIntoView({block:'nearest'});
    async function run(file){
      try{
        const session=study?null:file?await S.cad.install(P,file):await S.cad.start(P);
        if(disposed)return;
        const entry=study?await unpackStudy(study):session.items.get(d.cad);
        if(!entry){load.hidden=false;msg.textContent='Подключи «Россия.shkcad» с этого устройства, чтобы увидеть заводскую геометрию.';return;}
        const T=await S.loadThree();
        if(disposed)return;
        load.hidden=true;
        const geometry=S.cad.geometry(T,entry,Infinity);geometry.center();
        if(rearFirst.has(d.cad))geometry.rotateY(Math.PI);
        const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,12000);
        const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
        const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.65,side:T.DoubleSide});
        const mesh=new T.Mesh(geometry,mat);
        const object=door?new T.Group():mesh;
        if(door)object.add(mesh);
        scene.add(object,new T.HemisphereLight(0xfffcf4,0xb7cbea,1.58));
        for(const [x,y,z,energy] of [[-2,3,4,1.55],[4,2,-3,1.85],[1,-1,2,.56]]){
          const lamp=new T.DirectionalLight(0xffffff,energy);lamp.position.set(x,y,z);scene.add(lamp);
        }
        camera.position.z=4000;
        const canvas=renderer.domElement;
        canvas.setAttribute('aria-label','Перетаскивай, чтобы повернуть корпус');
        viewport.hidden=actions.hidden=false;viewport.replaceChildren(canvas);
        const pitch=door ? .14 : study ? .55 : .14,yaw=door ? -.29 : study ? -.36 : -.47;
        let x=pitch,y=yaw,raf=0,held=null;
        const draw=()=>{raf=0;object.rotation.set(x,y,0,'YXZ');renderer.render(scene,camera);};
        const refresh=()=>{if(!raf)raf=requestAnimationFrame(draw);};
        const watch=new ResizeObserver(()=>{
          const w=viewport.clientWidth,h=viewport.clientHeight;
          if(!w||!h)return;
          renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.setSize(w,h,false);
          const r=study?Math.hypot(...entry.row.size)*.55:Math.max(...entry.row.size)*.66,ww=r*Math.max(w/h,1),hh=r*Math.max(h/w,1);
          Object.assign(camera,{left:-ww,right:ww,top:hh,bottom:-hh});camera.updateProjectionMatrix();refresh();
        });
        watch.observe(viewport);
        canvas.onpointerdown=e=>{held={x,y,px:e.clientX,py:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);};
        canvas.onpointermove=e=>{if(held?.id!==e.pointerId)return;y=held.y+(e.clientX-held.px)*.013;x=Math.max(-1.5,Math.min(1.5,held.x+(e.clientY-held.py)*.013));refresh();};
        canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{held=null;};
        actions.onclick=e=>{const a=e.target.closest('button')?.dataset.angle;if(!a)return;x=a==='orbit'?pitch:0;y=a==='side' ? -Math.PI/2 : a==='orbit' ? yaw : 0;refresh();};
        const lever=q('[data-hinge]');
        let motion=0;
        if(door||study?.hinge){
          lever.hidden=false;
          const [cy,cz]=door?door.slice(1):study.hinge,pos=geometry.attributes.position,normal=geometry.attributes.normal;
          const shut=door?'Открыть дверь':'Поднять рычаги',opened=door?'Закрыть дверь':'Опустить рычаги';
          lever.textContent=shut;
          const points=[],orig=pos.array.slice(),origN=normal.array.slice();
          for(let i=0;i<pos.count;i++){
            const offset=i*12;
            if(door?i>=door[0]:entry.dst[offset+9]===255&&entry.dst[offset+10]===120&&entry.dst[offset+11]===10)points.push(3*i);
          }
          let phase=0;
          lever.onclick=()=>{
            cancelAnimationFrame(motion);
            const from=phase,to=lever.getAttribute('aria-pressed')==='true'?0:1;
            lever.setAttribute('aria-pressed',String(!!to));
            lever.textContent=to?opened:shut;
            const begin=performance.now(),instant=matchMedia('(prefers-reduced-motion: reduce)').matches;
            const update=time=>{
              const t=instant?1:Math.max(0,Math.min(1,(time-begin)/(door?550:290)));
              phase=from+(to-from)*t*t*(3-2*t);
              const angle=phase*(door?-door[3]*Math.PI/180:1.14),co=Math.cos(angle),si=Math.sin(angle);
              for(const i of points){
                const j=door?i:i+1,v=orig[j]-cy,z=orig[i+2]-cz;
                pos.array[j]=cy+v*co+z*si;pos.array[i+2]=cz+z*co-v*si;
                normal.array[j]=origN[j]*co+origN[i+2]*si;
                normal.array[i+2]=origN[i+2]*co-origN[j]*si;
              }
              pos.needsUpdate=normal.needsUpdate=true;
              if(door){
                // Центрируем открытый корпус при любом ракурсе.
                geometry.computeBoundingBox();
                geometry.boundingBox.getCenter(mesh.position).negate();
                camera.zoom=1-.16*phase;camera.updateProjectionMatrix();
              }else object.position.y=-phase*entry.row.size[2]*.20;
              geometry.computeBoundingSphere();refresh();
              if(t<1)motion=requestAnimationFrame(update);
            };
            update(begin);
          };
        }
        msg.textContent=door?'Учебная модель Blender · 36 мест, 3 ряда. Корпус 330 × 540 × 120 мм. Дверь открывается на 120°. Петли и расположение реек показаны условно.':study?'Учебная модель Blender · '+entry.row.size.map(x=>S.fmt(x,1)).join(' × ')+' мм. Внешние размеры по техническому листу. Устройство внутри и движение условны.':'Габарит модели · '+entry.row.size.map(x=>S.fmt(x,1)).join(' × ')+' мм. '+(d.kind==='box'?'На размер может влиять открытая дверь. Для установки смотри чертёж.':d.cad.startsWith('part-')?'Геометрия из карточки изделия. Цвета условны.':'Показан корпус серии. Габариты и маркировку проверь по паспорту.');
        dispose=()=>{cancelAnimationFrame(motion);watch.disconnect();cancelAnimationFrame(raf);mat.dispose();geometry.dispose();renderer.dispose();renderer.forceContextLoss();};
        el.scrollIntoView({block:'nearest'});
      }catch(e){if(!disposed){msg.textContent='Не удалось показать модель. Проверь файл и доступность WebGL в браузере.';load.hidden=!!study;}}
    }
    q('input').onchange=e=>{const f=e.target.files[0];if(f)run(f);};
    run();return end;
  };
})();
