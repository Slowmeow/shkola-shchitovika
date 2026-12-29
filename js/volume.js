/* 3D — просмотр проекта и перенос аппаратов с фиксацией на DIN-рейке. */
(function(){
  'use strict';
  const S=window.SHK;
  const version=typeof document.currentScript?.src==='string'?new URL(document.currentScript.src||location.href).search:'';
  let loader;
  function three(){
    if(window.THREE)return Promise.resolve(window.THREE);
    if(!loader)loader=new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      const hash=document.querySelector('meta[name=shk-three]')?.content;
      if(hash)s.integrity=hash;
      s.src='vendor/three-r160.min.js'+version;
      s.onload=()=>resolve(window.THREE);
      s.onerror=()=>{loader=null;s.remove();reject(new Error('Не удалось загрузить Three.js'));};
      document.head.append(s);
    });
    return loader;
  }
  S.loadThree=three;
  S.cubeIcon='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2 22 7.5v9L12 22 2 16.5v-9ZM2 7.5 12 13l10-5.5M12 13v9"/></svg>';
  const clone=v=>JSON.parse(JSON.stringify(v));
  const esc=v=>S.esc(String(v??''));
  S.openVolume=async(source,opts={})=>{
    if(document.querySelector(opts.training?'.vol-view[data-training]':'.vol-view'))return;
    const P=clone(source),K=S.edCore,edit=!!opts.apply;
    const dialog=document.createElement('dialog');
    dialog.className='vol-view';
    if(opts.training)dialog.dataset.training='';
    dialog.setAttribute('aria-label','Объёмный щит');
    dialog.innerHTML=`<div class="vol-top">
      <strong>${S.cubeIcon}${esc(P.name||'Мой щит')}</strong>
      <span class="vol-size">${P.rows} × ${P.mods} мод. · ${P.devs.length} ${S.plural(P.devs.length,'аппарат','аппарата','аппаратов')}</span>
      ${opts.training?'':'<button class="btn" data-vguide title="Управление щитом · F1">Гид</button>'}
      <button class="btn" data-vexport disabled title="Скачать видимую модель для Blender" aria-label="Скачать видимую модель GLB для Blender">${S.icon('download')}<span>Скачать</span> GLB</button>
      <button class="btn" data-vclose aria-label="Закрыть 3D">${S.icon('x')}<span>Закрыть</span></button>
    </div>
    <div class="vol-tools">
      <div class="seg" data-modes>
        <button data-mode="orbit" aria-pressed="true">Вращать</button>
        <button data-mode="pan" aria-pressed="false">Сдвиг</button>
        ${edit?'<button data-mode="move" aria-pressed="false">Перенос</button>':''}
      </div>
      <div class="vol-history" ${edit?'':'hidden'}>
        <button class="btn" data-vundo title="Отменить перенос · Ctrl+Z" aria-label="Отменить" disabled>↶</button>
        <button class="btn" data-vredo title="Повторить перенос · Ctrl+Y" aria-label="Повторить" disabled>↷</button>
      </div>
      <button class="btn" data-vwire aria-pressed="true">${S.icon('cable')}Провода</button>
      <button class="btn" data-cad-open title="Локальные модели корпусов" disabled>Модели</button>
      <button class="btn primary" data-vapply disabled ${edit?'':'hidden'}>Применить</button>
    </div>
    <div class="vol-practice" hidden>
      <button type="button" class="btn" data-practice-back>${S.icon('back')}К уроку</button>
      <strong role="status" aria-atomic="true" data-practice-hint></strong>
    </div>
    <div class="vol-body">
      <div class="vol-work">
        <div class="vol-render" tabindex="0" aria-label="Модель щита. Вращение стрелками, плюс и минус для масштаба, 0 для возврата."></div>
        <div class="vol-pose"><button data-pose="home" aria-pressed="true">Объём</button><button data-pose="flat">Спереди</button><button data-pose="top">Сверху</button></div>
        <div class="vol-zoom"><button data-mag="1" aria-label="Приблизить">+</button><button data-mag="-1" aria-label="Отдалить">−</button><button data-mag="0" aria-label="Вписать в окно">⤢</button></div>
        <div class="vol-wait" role="status">Готовлю модель…</div>
        <div class="vol-toast" role="status" hidden></div>
      </div>
      <aside class="vol-info">
        <div class="vol-head"><b>Аппараты</b><button class="btn sm" data-all>Весь щит</button></div>
        <select class="inp" id="volSelect" aria-label="Аппарат"><option value="">Выбери аппарат</option>${P.devs.map(d=>`<option value="${esc(d.id)}">${esc(d.id)} · ${esc(d.label||K.devName(d))}</option>`).join('')}</select>
        <div data-vdetail></div>
        <div class="vol-tips"><p data-vhint></p><p>${opts.blocked?'В проекте есть ошибки. Перенос отключён. ':''}Учебная модель. Глубина, форма клемм и изгибы проводов условны.</p></div>
      </aside>
    </div>
    <dialog class="cad-manager" aria-labelledby="cad-title">
      <div class="vol-head"><b id="cad-title">Модели корпусов</b><button class="btn" data-cad-close aria-label="Закрыть библиотеку">${S.icon('x')}</button></div>
      <div data-cad-report></div>
      <details class="cad-local"><summary>О размерах и хранении</summary>Файл .shkcad хранится в браузере. Для совпадения нужны серия и число полюсов. Габаритная модель передаёт только общий размер корпуса. Ширина в щите подогнана под шаг рейки.</details>
      <input type="file" accept=".shkcad" hidden data-cad-file>
      <div class="vol-actions">
        <button class="btn primary" data-cad-choose>Выбрать файл</button>
        <button class="btn" data-cad-toggle hidden>Отключить</button>
      </div>
      <div role="status" data-cad-status></div>
    </dialog>`;
    // Урок может открыться раньше загрузки Three.js и локальных корпусов.
    let pendingPractice;
    dialog.practice=(step,success)=>{pendingPractice=step?{step,success}:null;};
    document.body.append(dialog);
    dialog.showModal();
    const q=s=>dialog.querySelector(s),wait=q('.vol-wait'),frame=q('.vol-render'),toast=q('.vol-toast');
    let destroyed=false,renderer,cleanup,dirty=false,noticeTimer;
    const close=(force=false)=>{
      if(destroyed)return;
      if(dirty&&!force&&!opts.training&&!window.confirm('Закрыть без применения новой раскладки?'))return;
      destroyed=true;clearTimeout(noticeTimer);cleanup?.();
      if(renderer){renderer.dispose();renderer.forceContextLoss();}
      dialog.close();dialog.remove();
      if(opts.training)opts.back?.();
      const i=S.cleanup.indexOf(exit);if(i>=0)S.cleanup.splice(i,1);
    };
    const exit=()=>{if(!destroyed){dirty=false;close(true);}};
    S.cleanup.push(exit);
    if(opts.training){
      dialog.endLesson=()=>close(true);
      q('[data-vclose]').onclick=()=>close(true);
      q('[data-vexport]').hidden=true;q('[data-cad-open]').hidden=true;
      q('[data-vapply]').hidden=true;
      q('.vol-top').hidden=true;
    }else{
      q('[data-vclose]').onclick=()=>close();
      q('[data-vguide]').onclick=()=>S.panelGuide(0);
      dialog.addEventListener('keydown',e=>{if(e.key==='F1'&&!q('.cad-manager').open){e.preventDefault();S.panelGuide(0);}});
    }
    dialog.oncancel=e=>{e.preventDefault();close();};
    dialog.onkeydown=e=>e.stopPropagation();
    function say(msg,delay=2400){
      clearTimeout(noticeTimer);toast.hidden=false;toast.textContent=msg;
      if(delay)noticeTimer=setTimeout(()=>toast.hidden=true,delay);
    }
    const error=message=>{
      wait.hidden=false;wait.textContent=message;
      for(const b of dialog.querySelectorAll('.vol-tools button,.vol-work button,.vol-info button,select'))b.disabled=true;
    };
    try{
      const [T,initialCad]=await Promise.all([three(),S.cad.start(P).catch(()=>null)]);
      if(destroyed)return;
      let session=initialCad||S.cad.empty(),cadActive=!!session.count;
      if(!initialCad)say('Библиотека недоступна. Загружены учебные корпуса.',5200);
      renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
      renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate=false;
      const canvas=renderer.domElement;
      frame.append(canvas);
      canvas.addEventListener('webglcontextlost',()=>{if(!destroyed)error('Графический контекст потерян. Закрой и снова открой 3D.');});
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,12000);
      const V=T.Vector3;
      K.sync(P);
      const width=K.W(P),height=K.H(P),dist=Math.max(width,height,260);
      const center=new V(width*.5,-height*.5,32);
      const hlight=new T.HemisphereLight(0xf4f8ff,0xd1d7de,1.08);
      const sun=new T.DirectionalLight(0xfff6e8,1.68);
      sun.position.copy(center).add(new V(-.52,.79,1.6).multiplyScalar(dist));
      sun.target.position.copy(center);
      sun.castShadow=true;
      const res=Math.min(renderer.capabilities.maxTextureSize,dist>850?2048:1536);
      sun.shadow.mapSize.set(res,res);
      const sCam=sun.shadow.camera,extent=dist*.82+65;
      Object.assign(sCam,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:dist*4});
      sCam.updateProjectionMatrix();sun.shadow.normalBias=.28;sun.shadow.bias=-.00016;
      const fill=new T.DirectionalLight(0xd0e2ff,.44);fill.position.set(1,-.28,.6);
      scene.add(hlight,sun,sun.target,fill);
      const env=document.createElement('canvas');env.width=64;env.height=128;
      const ctx=env.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,128);
      for(const [k,col] of [[0,'#fbfcff'],[.32,'#b1bece'],[.46,'#eef5fc'],[.57,'#536071'],[1,'#bdc9d2']])grad.addColorStop(k,col);
      ctx.fillStyle=grad;ctx.fillRect(0,0,64,128);
      const studio=new T.CanvasTexture(env);studio.colorSpace=T.SRGBColorSpace;studio.mapping=T.EquirectangularReflectionMapping;
      scene.environment=studio;
      const cadBox=q('.cad-manager'),cadOpen=q('[data-cad-open]'),cadFile=q('[data-cad-file]'),cadStatus=q('[data-cad-status]');
      const picker=new T.Raycaster(),plane=new T.Plane(new V(0,0,1),-45);
      let model,boxHelper,selected=opts.selected||'',mode='orbit',wires=true,alone=false,traced='';
      let yaw=-.40,tilt=.34,scale=1,span=1,raf=0,anim=0,place=null;
      const target=center.clone(),pointers=new Map(),history=[],future=[];
      let gesture=null;
      const lesson=q('.vol-practice'),hint=q('[data-practice-hint]');
      const steps={
        pan:['Потяни щит в сторону.','Щит сдвинут. Ракурс сохранился.'],
        orbit:['Потяни щит, чтобы повернуть его.','Теперь видна глубина щита.'],
        zoom:['Измени масштаб кнопкой + или −.','Масштаб изменился.'],
        select:['Нажми на корпус аппарата.','Аппарат выбран. Видны рейка и место.'],
        wire:['Нажми «Провода», чтобы скрыть их.','Провода скрыты. Ещё раз — вернуть.'],
        move:['Перетащи аппарат на свободное место.','Аппарат перенесён. Проект ещё не изменён.'],
        undo:['Верни аппарат кнопкой ↶ или Ctrl+Z.','Аппарат на прежнем месте.'],
        solo:['Нажми «Отдельно».','Покрути аппарат со всех сторон.'],
        reset:['Нажми ⤢ или клавишу 0.','Весь щит снова в кадре.']
      };
      let practice=null;
      function guideHint(){
        if(!practice||practice.done)return;
        const {step}=practice;
        let target=step,message=steps[step][0];
        if(step==='undo'&&!history.length){target='move';message='Сначала перенеси аппарат на рейке.';}
        if(target==='move'&&!edit){target='';message='Перенос в этом щите недоступен.';}
        if(step==='solo'&&!dev()){target='select';message='Выбери аппарат на щите или в списке.';}
        if(step==='wire'&&!wires)message='Нажми «Провода», чтобы показать их.';
        dialog.dataset.volPractice=target;
        if(hint.textContent!==message)hint.textContent=message;
      }
      function achieved(step){
        if(!practice||practice.done||practice.step!==step)return;
        practice.done=true;
        delete dialog.dataset.volPractice;
        lesson.classList.add('done');
        hint.textContent=step==='wire'&&wires?'Провода снова видны.':steps[step][1];
        practice.success?.();
      }
      q('[data-practice-back]').onclick=()=>dialog.practiceBack?.();
      function practiceStep(step,success){
        practice=null;delete dialog.dataset.volPractice;
        lesson.classList.remove('done');
        lesson.hidden=!Object.hasOwn(steps,step);
        hint.textContent='';
        if(lesson.hidden||destroyed)return;
        if(!gesture)toast.hidden=true;
        if(alone)isolate(false);
        if(traced){traced='';details();visibility();}
        const moving=step==='move'||step==='undo'&&!history.length;
        setMode(moving&&edit?'move':step==='pan'?'pan':'orbit');
        if(moving||step==='select')pose('flat');
        if(step==='reset')fly(yaw,tilt,1.55,center);
        if(step==='wire'&&!wires){wires=true;visibility();}
        practice={step,success,done:false};
        guideHint();frame.focus({preventScroll:true});
      }
      const positionList=()=>P.devs.map(d=>[d.row,d.x]);
      const initial=JSON.stringify(positionList());
      function historyUI(){
        dirty=JSON.stringify(positionList())!==initial;
        q('[data-vapply]').disabled=!dirty;q('[data-vundo]').disabled=!history.length;q('[data-vredo]').disabled=!future.length;
      }
      function paint(){
        if(destroyed||!model||!frame.clientWidth)return;
        const w=frame.clientWidth,h=frame.clientHeight;
        const v=span/scale/2;
        Object.assign(camera,{top:v,bottom:-v,left:-v*w/h,right:v*w/h});
        camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(3500).add(target);
        camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
        renderer.render(scene,camera);
      }
      function schedule(shadows=false){
        if(shadows)renderer.shadowMap.needsUpdate=true;
        if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint();});
      }
      function stop(){cancelAnimationFrame(anim);anim=0;}
      function fit(){
        if(!model)return;
        const size=model.allBounds.getSize(new V());
        const w=frame.clientWidth,h=frame.clientHeight;
        span=Math.max((size.x+(w<600?14:46))*h/Math.max(1,w-(w<600?16:56)), (size.y+52)*h/Math.max(1,h-76));
        if(alone){
          const size=new T.Box3().setFromObject(model.lookup.get(selected)).getSize(new V());
          span=Math.max(132, (Math.hypot(size.x,size.z)+19)*h/Math.max(1,w-32),
            (Math.hypot(size.y,size.z)+11)*h/Math.max(1,h-64));
        }
      }
      function fly(a,b,k,focus){
        stop();
        const from=target.clone(),oldA=yaw,oldB=tilt,oldK=scale,start=performance.now();
        const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:280;
        const tick=()=>{
          if(destroyed)return;
          const s=duration?Math.min(1,(performance.now()-start)/duration):1,t=1-(1-s)**3;
          yaw=oldA+(a-oldA)*t;tilt=oldB+(b-oldB)*t;scale=oldK+(k-oldK)*t;target.lerpVectors(from,focus,t);
          schedule();if(s<1)anim=requestAnimationFrame(tick);
        };tick();
      }
      const dev=()=>P.devs.find(d=>d.id===selected);
      const focusPoint=d=>{
        if(!d)return center.clone();
        const g=K.devGeo(d);return new V(g.x+g.w/2,-g.y-g.h/2,43);
      };
      function pose(id){
        const [a,b]=({home:alone?[-.43,.152]:[-.40,.34],flat:[0,0],top:[0,1.06]})[id];
        for(const z of dialog.querySelectorAll('[data-pose]'))z.setAttribute('aria-pressed',String(z.dataset.pose===id));
        fly(a,b,1,alone?focusPoint(dev()):center);
      }
      function mag(factor,x,y){
        stop();
        if(!factor){pose('home');achieved('reset');return;}
        const old=scale;scale=S.clamp(scale*factor,.48,Math.max(10,span/40));
        if(x!=null){
          const rect=canvas.getBoundingClientRect(),m=span*(1/old-1/scale)/rect.height;
          target.add(new V((x-rect.left-rect.width/2)*m,(rect.top+rect.height/2-y)*m,0).applyQuaternion(camera.quaternion));
        }
        schedule();if(scale!==old)achieved('zoom');
      }
      function hit(e){
        const r=canvas.getBoundingClientRect();
        picker.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
        return picker;
      }
      const point=e=>hit(e).ray.intersectPlane(plane,new V());
      function pick(e){
        const ray=hit(e);
        const candidates=model.devices.filter(o=>o.visible&&ray.ray.intersectsBox(model.deviceBounds.get(o)));
        const found=ray.intersectObjects(candidates,true)[0];
        return found?.object.parent.userData.id||'';
      }
      function highlight(){
        const o=model.lookup.get(selected);
        if(!o||alone){if(boxHelper)boxHelper.visible=false;return;}
        if(!boxHelper){boxHelper=new T.Box3Helper(new T.Box3(),0x0876e3);scene.add(boxHelper);}
        boxHelper.visible=true;
        boxHelper.box.copy(model.deviceBounds.get(o)).expandByScalar(1.3);
        boxHelper.material.color.set(0x0876e3);
      }
      function visibility(){
        const wire=traced&&P.wires.find(w=>w.id===traced);
        for(const o of model.groups){
          const {kind,id}=o.userData;
          o.visible=alone?kind==='device'&&id===selected:wires||!['wire','feed','comb'].includes(kind);
          if(!alone&&wire){
            if(kind==='wire')o.visible=id===traced;
            if(kind==='comb')o.visible=false;
            if(kind==='feed')o.visible=[wire.a,wire.b].some(e=>e.line===id||(e.feed&&(K.feedPt(P,e.feed).electrode?'earth':'input')===id));
          }
        }
        q('[data-vwire]').disabled=alone;q('[data-vwire]').setAttribute('aria-pressed',String(wires&&!alone));
        highlight();schedule(true);
      }
      function details(){
        const d=dev(),area=q('[data-vdetail]');
        q('#volSelect').value=d?d.id:'';
        if(!d){
          area.innerHTML=`<div class="vol-stats"><div><span>Реек</span><b>${P.rows}</b></div><div><span>Проводов</span><b>${P.wires.length}</b></div><div><span>Линий</span><b>${P.lines.length}</b></div><div><span>Занято мест</span><b>${S.fmt(P.devs.reduce((s,d)=>s+d.w,0),1)}</b></div></div>`;
          return;
        }
        const attached=P.wires.filter(w=>w.a.dev===d.id||w.b.dev===d.id);
        const selector=alone||!attached.length?'':`<select class="inp" data-trace aria-label="Проследить провод аппарата">
          <option value="">Проследить провод (${attached.length})</option>
          ${attached.map(w=>`<option value="${esc(w.id)}" ${w.id===traced?'selected':''}>${esc(K.endName(P,w.a))} ↔ ${esc(K.endName(P,w.b))} · ${esc(w.cond||K.wireColor(w))}</option>`).join('')}
        </select>`;
        const shape=model.lookup.get(d.id)?.userData.cad;
        const origin=shape?(shape.approx?'По размеру':'Корпус из STEP'):'Учебный корпус';
        const rating=[d.In?(d.curve||'')+d.In+' А':'',d.ma?d.ma+' мА':'',d.cls||''].filter(Boolean).join(' · ');
        area.innerHTML=`<h3>${esc(d.id)} · ${esc(d.label||K.faceOf(d)||K.devName(d))}</h3>
          <p>${esc(K.devName(d))}<span class="cad-kind">${origin}${shape?' · '+shape.size.map(x=>S.fmt(x,1)).join(' × ')+' мм':''}</span></p>
          <div class="vol-spec">Рейка ${d.row+1} · Место ${S.fmt(d.x+1,1)} · ${S.fmt(d.w,1)} мод.${rating?' · '+esc(rating):''}</div>
          <div class="vol-actions"><button class="btn" data-zoomdev>Крупно</button><button class="btn" aria-pressed="${alone}" data-solo>${alone?'К щиту':'Отдельно'}</button>${S.docLink?.(d)||''}</div>${selector}`;
        const trace=q('[data-trace]');
        if(trace)trace.onchange=()=>{
          traced=trace.value;
          wires=true;visibility();
          const item=traced&&model.groups.find(g=>g.userData.kind==='wire'&&g.userData.id===traced);
          if(!item){pose('home');return;}
          const bb=new T.Box3().setFromObject(item).union(new T.Box3().setFromObject(model.lookup.get(selected)));
          const size=bb.getSize(new V()),ratio=frame.clientWidth/frame.clientHeight;
          const k=Math.max(.6,Math.min(span/(size.y+76),span*ratio/(size.x+66)));
          pose('flat');fly(0,0,k,bb.getCenter(new V()));
        };
      }
      function select(id,zoom=false){
        if(alone&&!id)return;
        const reset=!!traced&&selected!==id;
        if(reset)traced='';
        selected=id;details();highlight();
        if(alone||zoom){if(alone)fit();visibility();focusDevice();}
        else if(reset)visibility();
        else schedule();
        guideHint();
      }
      function focusDevice(){
        const d=dev();if(!d)return;
        const g=K.devGeo(d),size=Math.max(g.w+80,g.h+53,152);
        const zoom=alone?1.32:Math.max(1,span/size*Math.min(.94,frame.clientWidth/frame.clientHeight*.92));
        fly(yaw,tilt,zoom,focusPoint(d));
      }
      function setMode(m){
        if(m==='move'&&(!edit||alone))return;
        mode=m;
        q('[data-vhint]').textContent=({orbit:alone?'Вращай аппарат, чтобы осмотреть заднюю защёлку и клеммы.':'Веди пальцем или мышью, чтобы повернуть щит. Двойное нажатие приближает аппарат.',pan:'Веди по щиту, чтобы сдвинуть изображение. Колесо и два пальца меняют масштаб.',move:'Перетащи аппарат на свободное место. Гребёнка движется вместе с группой. После переноса нажми «Применить».'})[m];
        for(const b of dialog.querySelectorAll('[data-mode]')){
          b.disabled=alone&&b.dataset.mode==='move';b.setAttribute('aria-pressed',String(b.dataset.mode===m));
        }
        frame.dataset.mode=m;
      }
      function isolate(flag){
        const oldSpan=span;
        traced='';alone=flag&&!!dev();fit();scale*=span/oldSpan;
        setMode('orbit');visibility();details();
        pose('home');
      }
      function make(){
        K.sync(P);
        const current=cadActive?session:null;
        if(model&&model.session===current)model.relocate();
        else{
          const next=S.volumeModel(P,T,current);
          if(model){scene.remove(model.root);model.dispose();}
          model=next;scene.add(model.root);
        }
        fit();visibility();details();historyUI();
        cadOpen.disabled=false;
        cadOpen.classList.toggle('has-cad',cadActive);
        cadOpen.title=cadActive?'Моделей в библиотеке — '+session.count:'Подключить локальную библиотеку моделей';
      }
      function restore(from,to){
        if(!from.length||gesture)return;
        to.push(positionList());const list=from.pop();
        P.devs.forEach((d,i)=>{[d.row,d.x]=list[i];});make();
        if(alone)focusDevice();
        if(from===history)achieved('undo');
      }
      function startMove(e,id){
        if(traced){traced='';visibility();}
        select(id);
        const d=dev();if(!d||K.rail(P,d.row).kind==='plate')return;
        const ids=new Set([id]);
        let count;
        do{
          count=ids.size;
          for(const c of P.combs)if(c.devs.some(k=>ids.has(k)))c.devs.forEach(k=>ids.add(k));
        }while(ids.size>count);
        const start=point(e);if(!start)return;
        const all=P.devs.filter(v=>ids.has(v.id)),moving=all.map(v=>model.lookup.get(v.id));
        const rails=Array.from({length:P.rows},(_,i)=>({y:K.railY(i),offset:K.railOff(i),
          half:K.zoneH(i)/2+18,cap:K.rail(P,i).kind==='plate'?0:K.cap(P,i),busy:[]}));
        for(const v of P.devs)if(!ids.has(v.id))rails[v.row]?.busy.push(v);
        // Сдвиг вдоль луча камеры не меняет точку захвата под курсором.
        const lift=new V(0,0,8).applyQuaternion(camera.quaternion);
        place={d,start,all,moving,rails,lift,valid:false,casters:[],bounds:boxHelper.box.clone()};
      }
      function moveDevice(e){
        const p=point(e);if(!p||!place)return;
        const {d,all,start,rails,lift,moving,casters}=place;
        const source=rails[d.row],dx=p.x-start.x,dy=p.y-start.y,y=source.y-dy;
        const first=place.row===undefined;
        if(first){
          // Убираем тени скрытых проводов и старого положения аппаратов один раз.
          for(const o of model.groups)if(o.userData.kind==='wire'||o.userData.kind==='comb')o.visible=false;
          for(const o of moving)for(const m of o.children)if(m.castShadow){casters.push(m);m.castShadow=false;}
        }
        // Корпус следует за мышью непрерывно, рамка показывает точную посадку.
        p.set(dx,dy,0).add(lift);
        for(const o of moving)o.position.copy(p);
        schedule(first);
        let row=0;
        for(let i=1;i<rails.length;i++)if(Math.abs(rails[i].y-y)<Math.abs(rails[row].y-y))row=i;
        const rail=rails[row],x=Math.round(2*(dx/K.G.MOD+source.offset-rail.offset))/2;
        const near=Math.abs(rail.y-y)<rail.half;
        if(place.row===row&&place.x===x&&place.near===near){
          if(!place.valid)boxHelper.box.copy(place.bounds).translate(p);
          return;
        }
        const valid=near&&all.every(v=>{
          const left=v.x+x,right=left+v.w;
          return left>=0&&right<=rail.cap&&!rail.busy.some(t=>t.x<right&&t.x+t.w>left);
        });
        Object.assign(place,{row,x,near,valid});
        if(valid)p.set((rail.offset-source.offset+x)*K.G.MOD,source.y-rail.y,0).add(lift);
        boxHelper.box.copy(place.bounds).translate(p);
        boxHelper.material.color.set(valid?0x13874e:0xd43737);
        say(valid?`Рейка ${row+1} · Место ${S.fmt(d.x+x+1,1)}${all.length>1?' · Группа с гребёнкой':''}`:'Нужно свободное место на рейке',0);
      }
      function finishMove(cancel){
        if(!place)return;
        const {all,row,x,valid,d}=place;
        for(const m of place.casters)m.castShadow=true;
        place=null;toast.hidden=true;
        if(!cancel&&valid&&(row!==d.row||x!==0)){
          history.push(positionList());if(history.length>60)history.shift();future.length=0;
          all.forEach(a=>{a.row=row;a.x+=x;});
          make();
          if(!practice||!['move','undo'].includes(practice.step))say('Раскладка изменена. Нажми «Применить».');
          achieved('move');guideHint();
        }else{
          model.devices.forEach(o=>o.position.set(0,0,0));visibility();
          if(!cancel&&!valid)say('Место занято или вне рейки. Щит не изменён.');
        }
      }
      function pinch(){
        const [p,r]=pointers.values();
        return {dist:Math.hypot(p.x-r.x,p.y-r.y),x:(p.x+r.x)/2,y:(p.y+r.y)/2};
      }
      function pan(dx,dy){
        const m=span/scale/frame.clientHeight;
        target.add(new V(-dx*m,dy*m,0).applyQuaternion(camera.quaternion));schedule();
        if(dx||dy)achieved('pan');
      }
      function turn(dx,dy){
        const oldYaw=yaw,oldTilt=tilt;
        yaw=alone?Math.atan2(Math.sin(yaw-dx*.008),Math.cos(yaw-dx*.008)):S.clamp(yaw-dx*.008,-1.47,1.47);
        tilt=S.clamp(tilt+dy*.008,-1.44,1.44);
        q('[data-pose][aria-pressed=true]')?.setAttribute('aria-pressed','false');schedule();
        if(oldYaw!==yaw||oldTilt!==tilt)achieved('orbit');
      }
      canvas.oncontextmenu=e=>e.preventDefault();
      canvas.onwheel=e=>{e.preventDefault();mag(Math.exp(-S.clamp(e.deltaY*(e.deltaMode===1?16:1),-180,180)*.0019),e.clientX,e.clientY);};
      canvas.onpointerdown=e=>{
        if(pointers.size>=2)return;
        stop();canvas.setPointerCapture(e.pointerId);
        const x=e.clientX,y=e.clientY;
        pointers.set(e.pointerId,{x,y});
        if(pointers.size===2){finishMove(true);gesture={pinch:pinch(),moved:true};return;}
        const how=e.button!==0||e.shiftKey?'pan':mode;
        gesture={x,y,how,ox:x,oy:y,moved:false};frame.classList.add('vol-down');
        if(how==='move')startMove(e,pick(e));
      };
      canvas.onpointermove=e=>{
        if(!pointers.has(e.pointerId)||!gesture)return;
        const x=e.clientX,y=e.clientY,g=gesture;
        pointers.set(e.pointerId,{x,y});
        if(pointers.size===2){
          const p=pinch(),prev=g.pinch;
          if(prev&&prev.dist>0){mag(p.dist/prev.dist,p.x,p.y);pan(p.x-prev.x,p.y-prev.y);}
          g.pinch=p;return;
        }
        if(!g.moved&&Math.hypot(x-g.ox,y-g.oy)<4)return;
        g.moved=true;
        if(g.how==='orbit')turn(x-g.x,y-g.y);
        else if(place)moveDevice(e);
        else pan(x-g.x,y-g.y);
        g.x=x;g.y=y;
      };
      function release(e,cancel){
        if(!pointers.has(e.pointerId))return;
        pointers.delete(e.pointerId);
        if(pointers.size){
          const p=pointers.values().next().value;
          gesture={...p,how:'pan',moved:true};return;
        }
        frame.classList.remove('vol-down');
        const g=gesture;gesture=null;
        if(!g)return;
        if(!g.moved&&!cancel){place=null;const id=pick(e);select(id);if(id)achieved('select');return;}
        if(place&&!cancel&&(e.clientX!==g.x||e.clientY!==g.y))moveDevice(e);
        finishMove(cancel);
      }
      canvas.onpointerup=e=>release(e,false);
      canvas.onpointercancel=canvas.onlostpointercapture=e=>release(e,true);
      canvas.ondblclick=e=>{const id=pick(e);if(id){select(id,true);achieved('zoom');}else pose('home');};
      q('#volSelect').onchange=e=>{const id=e.target.value;if(!id&&alone)isolate(false);select(id,!!id);if(id)achieved('select');};
      dialog.onclick=e=>{
        const b=e.target.closest('button');
        if(!b||gesture)return;
        if(b.dataset.mode)setMode(b.dataset.mode);
        if(b.dataset.pose)pose(b.dataset.pose);
        if(b.dataset.mag)mag(({1:1.35,'-1':1/1.35,0:0})[b.dataset.mag]);
        if(b.hasAttribute('data-vwire')){
          const toggle=!traced;
          if(traced){traced='';details();pose('home');}else wires=!wires;
          visibility();
          if(toggle)achieved('wire');
        }
        if(b.hasAttribute('data-zoomdev')){focusDevice();achieved('zoom');}
        if(b.hasAttribute('data-solo')){
          isolate(!alone);
          // После перерисовки карточки нажатая кнопка исчезает из DOM.
          frame.focus({preventScroll:true});
          if(alone)achieved('solo');
        }
        if(b.hasAttribute('data-all')){isolate(false);select('');}
        if(b.hasAttribute('data-vundo'))restore(history,future);
        if(b.hasAttribute('data-vredo'))restore(future,history);
        if(b.hasAttribute('data-vapply')&&dirty&&edit){
          if(opts.apply(P))close(true);else say('Не удалось разместить группу. Выбери другое место.');
        }
      };
      dialog.oncancel=e=>{e.preventDefault();if(alone)isolate(false);else close();};
      dialog.onkeydown=e=>{
        e.stopPropagation();
        if(cadBox.open)return;
        if(e.key==='Escape'){
          e.preventDefault();
          if(gesture){finishMove(true);gesture=null;pointers.clear();frame.classList.remove('vol-down');}
          else if(alone)isolate(false);
          else close();
          return;
        }
        if(e.target.matches('select,input')||gesture)return;
        if((e.ctrlKey||e.metaKey)&&(e.code==='KeyZ'||e.code==='KeyY')){
          e.preventDefault();if(e.shiftKey||e.code==='KeyY')restore(future,history);else restore(history,future);
        }
        if(e.key.startsWith('Arrow')){
          e.preventDefault();stop();
          turn(16*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),16*((e.key==='ArrowUp')-(e.key==='ArrowDown')));
        }
        if(['+','=','-','0'].includes(e.key)&&!e.ctrlKey){e.preventDefault();mag(e.key==='0'?0:e.key==='-'?1/1.25:1.25);}
      };
      function resize(){
        if(!frame.clientWidth||!frame.clientHeight)return;
        renderer.setSize(frame.clientWidth,frame.clientHeight,false);fit();schedule();
      }
      const ro=new ResizeObserver(resize);ro.observe(frame);
      cleanup=()=>{if(cadBox.open)cadBox.close();ro.disconnect();stop();cancelAnimationFrame(raf);model?.dispose();studio.dispose();
        sun.shadow.dispose();if(boxHelper){boxHelper.material.dispose();boxHelper.geometry.dispose();}};
      function cadReport(){
        const driven=model.devices.filter(m=>m.userData.cad);
        const live=driven.filter(m=>!m.userData.cad.approx).length;
        const coarse=driven.length-live;
        const list=new Map();
        for(const d of P.devs){
          const c=model.lookup.get(d.id)?.userData.cad;
          const name=[d.brand==='gen'?'':S.edLib.BRANDS[d.brand]?.name,K.faceOf(d)||K.spec(d)?.series||d.id,d.poles>1?d.poles+'P':''].filter(Boolean).join(' ');
          const status=c?(c.approx?'По размеру':'По серии'):'Учебная модель';
          const k=name+' / '+status;
          if(!list.has(k))list.set(k,{name,status,n:0});
          list.get(k).n++;
        }
        q('[data-cad-report]').innerHTML=`<h3>${cadActive?'В библиотеке '+session.count+' '+S.plural(session.count,'модель','модели','моделей'):'Учебные корпуса'}</h3>
          ${cadActive?`<div class="cad-summary"><div><b>${live}</b>По серии</div><div><b>${coarse}</b>По размеру</div><div><b>${P.devs.length-driven.length}</b>Учебные</div></div>`:'<p>Выбери файл .shkcad, чтобы увидеть заводские корпуса в этом щите.</p>'}
          <div class="cad-list">${[...list.values()].map(({name,status,n})=>`<div><span>${esc(name)} × ${n}</span><b>${status}</b></div>`).join('')}</div>
          ${cadActive?'<small>Маркировка и подключения учебные.</small>':''}`;
        q('[data-cad-choose]').textContent=session.count?'Заменить файл':'Выбрать файл';
        q('[data-cad-toggle]').hidden=!session.count;
        q('[data-cad-toggle]').textContent=cadActive?'Отключить':'Включить';
      }
      cadOpen.onclick=()=>{if(!gesture){cadReport();cadStatus.textContent='';cadBox.showModal();}};
      q('[data-cad-close]').onclick=()=>cadBox.close();
      cadBox.oncancel=e=>{e.preventDefault();cadBox.close();};
      cadBox.onclick=e=>e.stopPropagation();
      q('[data-cad-choose]').onclick=()=>cadFile.click();
      q('[data-cad-toggle]').onclick=()=>{
        cadActive=!cadActive;make();cadBox.close();say(cadActive?'Библиотека включена':'Учебные корпуса до закрытия 3D');
      };
      cadFile.onchange=async()=>{
        const file=cadFile.files[0];if(!file)return;
        cadStatus.textContent='Проверяю библиотеку…';
        const actions=cadBox.querySelectorAll('button');
        actions.forEach(b=>b.disabled=true);
        try{
          const next=await S.cad.install(P,file);
          if(destroyed)return;
          session=next;cadActive=true;make();cadReport();cadBox.close();
          say(next.temporary?'Библиотека загружена на время сеанса':'Подключено моделей — '+session.count);
        }catch(e){cadStatus.textContent='Не удалось открыть библиотеку. Выбери исправный файл .shkcad.';}
        finally{actions.forEach(b=>b.disabled=false);cadFile.value='';}
      };
      const save=q('[data-vexport]');
      save.disabled=false;
      save.onclick=async()=>{
        if(gesture)return;
        save.disabled=true;
        try{
          const glb=await S.volumeGLB(model);
          const a=document.createElement('a'),url=URL.createObjectURL(glb);
          a.download=(alone?selected:'panel')+'.glb';a.href=url;a.click();
          setTimeout(()=>URL.revokeObjectURL(url),30000);
        }catch(e){console.warn('GLB',e);say('Не удалось сохранить модель.');}
        finally{save.disabled=false;}
      };
      setMode('orbit');make();resize();
      wait.hidden=true;
      frame.focus({preventScroll:true});
      paint();
      dialog.practice=practiceStep;
      if(pendingPractice){practiceStep(pendingPractice.step,pendingPractice.success);pendingPractice=null;}
    }catch(e){
      if(destroyed)return;
      console.warn('3D',e);
      error('Объёмный вид недоступен. Проверь поддержку WebGL и загрузку модели. Можно продолжить в обычном редакторе.');
    }
  };
})();
