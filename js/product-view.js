/* Просмотр отдельной модели. Распаковка и рендер только по запросу. */
(function(){
  'use strict';
  const S=window.SHK;
  S.inspectPart=(el,d)=>{
    let disposed=false,dispose=()=>{};
    const end=()=>{disposed=true;dispose();el.replaceChildren();};
    el.innerHTML=`<div class="sample-stage"><button type="button" class="btn close-stage" aria-label="Закрыть модель">${S.icon('x')}</button>
      <h3>${S.esc(d.art)}</h3><div class="sample-viewport" hidden></div>
      <div class="sample-control" hidden><button type="button" class="btn" data-angle="front">Спереди</button><button type="button" class="btn" data-angle="side">Сбоку</button><button type="button" class="btn" data-angle="orbit">Под углом</button></div>
      <p role="status">Открываю модель…</p>
      <label class="btn primary" hidden>Выбрать .shkcad<input type="file" accept=".shkcad" hidden></label></div>`;
    const q=s=>el.querySelector(s),msg=q('[role=status]'),load=q('label'),viewport=q('.sample-viewport'),actions=q('.sample-control');
    const [sid,poles]=d.cad.split(':'),P={devs:[{sid,poles:Number(poles)}]};
    q('.close-stage').onclick=end;
    el.scrollIntoView({block:'nearest'});
    async function run(file){
      try{
        const session=file?await S.cad.install(P,file):await S.cad.start(P);
        if(disposed)return;
        const entry=session.items.get(d.cad);
        if(!entry){load.hidden=false;msg.textContent='Подключи «Россия.shkcad» с этого устройства, чтобы увидеть заводскую геометрию.';return;}
        const T=await S.loadThree();
        if(disposed)return;
        load.hidden=true;
        const geometry=S.cad.geometry(T,entry,Infinity);geometry.center();
        const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,12000);
        const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
        const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.65,side:T.DoubleSide});
        const object=new T.Mesh(geometry,mat);
        scene.add(object,new T.HemisphereLight(0xfffcf4,0xb7cbea,1.58));
        for(const [x,y,z,energy] of [[-2,3,4,1.55],[4,2,-3,1.85],[1,-1,2,.56]]){
          const lamp=new T.DirectionalLight(0xffffff,energy);lamp.position.set(x,y,z);scene.add(lamp);
        }
        camera.position.z=4000;
        const canvas=renderer.domElement;
        canvas.setAttribute('aria-label','Перетаскивай, чтобы повернуть корпус');
        viewport.hidden=actions.hidden=false;viewport.replaceChildren(canvas);
        let x=.14,y=-.47,raf=0,held=null;
        const draw=()=>{raf=0;object.rotation.set(x,y,0,'YXZ');renderer.render(scene,camera);};
        const refresh=()=>{if(!raf)raf=requestAnimationFrame(draw);};
        const watch=new ResizeObserver(()=>{
          const w=viewport.clientWidth,h=viewport.clientHeight;
          if(!w||!h)return;
          renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.setSize(w,h,false);
          const r=Math.max(...entry.row.size)*.66,ww=r*Math.max(w/h,1),hh=r*Math.max(h/w,1);
          Object.assign(camera,{left:-ww,right:ww,top:hh,bottom:-hh});camera.updateProjectionMatrix();refresh();
        });
        watch.observe(viewport);
        canvas.onpointerdown=e=>{held={x,y,px:e.clientX,py:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);};
        canvas.onpointermove=e=>{if(held?.id!==e.pointerId)return;y=held.y+(e.clientX-held.px)*.013;x=Math.max(-1.5,Math.min(1.5,held.x+(e.clientY-held.py)*.013));refresh();};
        canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{held=null;};
        actions.onclick=e=>{const a=e.target.closest('button')?.dataset.angle;if(!a)return;x=a==='orbit' ? .14 : 0;y=a==='side' ? -Math.PI/2 : a==='orbit' ? -.47 : 0;refresh();};
        msg.textContent='Габарит модели · '+entry.row.size.map(x=>S.fmt(x,1)).join(' × ')+' мм. '+(d.kind==='box'?'На размер может влиять открытая дверь. Для установки смотри чертёж.':d.cad.startsWith('part-')?'Геометрия из карточки изделия. Цвета условны.':'Показан корпус серии. Габариты и маркировку проверь по паспорту.');
        dispose=()=>{watch.disconnect();cancelAnimationFrame(raf);mat.dispose();geometry.dispose();renderer.dispose();renderer.forceContextLoss();};
        el.scrollIntoView({block:'nearest'});
      }catch(e){if(!disposed){msg.textContent='Не удалось показать модель. Проверь файл и доступность WebGL в браузере.';load.hidden=false;}}
    }
    q('input').onchange=e=>{const f=e.target.files[0];if(f)run(f);};
    run();return end;
  };
})();
