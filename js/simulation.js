/* Мастерская — отдельная учебная копия и временные состояния задания. */
(function(){
  'use strict';
  const S=window.SHK,C=S.simCircuit,R=S.simRouting,U=S.simStudy,L=S.simLessons,M=S.simLabels,K=S.edCore,W=S.simPower,J=S.simField,V=S.simJobUI,esc=S.esc,icon=S.icon;
  const slot='shk:workshop:1',modes=['normal','flow','danger'];
  const action=(a,text,i='',attrs='')=>`<button type="button" class="btn" data-act="${a}" ${attrs}>${i?icon(i):''}${text}</button>`;
  const link=(route,title)=>`<a class="btn" href="#${esc(route)}" data-go="${esc(route)}">${title}</a>`;
  const idAttr=id=>'data-id="'+esc(id)+'"';
  const selected=v=>' aria-pressed="'+!!v+'"';
  const storedState=mode=>({c:C.create(mode),routing:R.create(),prices:{},camera:null});
  const defaults=()=>({v:1,sites:{},worlds:{},studios:{},jobs:{},jobId:'',free:storedState('ready'),trial:null,task:null,practice:false,lab:null,learn:null,learning:false,progress:{},history:[],
    marks:true,hints:true,forecast:true,explain:true,energy:'normal',risk:U.initial(),flat:false});
  function readSave(raw){
    const fail=()=>{throw Error('Не удалось прочитать учебную копию. Сохранилась прежняя сцена.');};
    if(raw?.v!==1)fail();
    const out=defaults();
    if(S.simSiteNet&&raw.sites)for(const [id,m] of Object.entries(S.simSiteCases||{})){
      const v=raw.sites[id];
      if(!v)continue;
      const clean=S.simSiteNet.read(m,v);
      if(clean)out.sites[id]=clean;
    }
    for(const id of Object.keys(S.simLevels||{})){
      const world=raw.worlds?.[id];
      if(world&&typeof world==='object'&&JSON.stringify(world).length<12000){
        const draft=S.simWorld.restore(id,world);
        if(draft)out.worlds[id]=draft;
      }
    }
    for(const k of ['marks','hints','forecast','explain','flat','practice'])if(typeof raw[k]==='boolean')out[k]=raw[k];
    if(modes.includes(raw.energy))out.energy=raw.energy;
    const jobs=J?Object.keys(J.tasks).filter(id=>raw.jobs?.[id]):[];
    const rooms=J?Object.keys(J.rooms).filter(k=>raw.studios?.[k]):[];
    for(const k of ['free','trial',...jobs,...rooms]){
      const input=jobs.includes(k)?raw.jobs[k]:rooms.includes(k)?raw.studios[k]:raw[k];if(!input&&k==='trial'&&!out.practice)continue;
      const c=C.restore(input?.c);if(!c||!R.valid(input.routing))fail();
      const f={c,routing:input.routing,prices:{},camera:null};
      if(jobs.includes(k))out.jobs[k]=f;else if(rooms.includes(k))out.studios[k]=f;else out[k]=f;
      if((jobs.includes(k)||rooms.includes(k))&&(!input.field||typeof input.field!=='object'||Array.isArray(input.field)))fail();
      if(J&&input.field){
        if(!W.restore(input.power))fail();
        J.restore(f,input);
        if(k==='project'&&(!f.field.round||typeof input.field.done!=='boolean'))fail();
        if(jobs.includes(k)){f.field.room=J.tasks[k].room;J.recheck(f,k);}
        if(rooms.includes(k))f.field.room=k;
      }
      if(k==='free'&&input.tape)f.tape=M.restore(input.tape);
      const a=input.camera,vec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<20);
      if(a&&vec(a.eye,3)&&vec(a.quaternion,4)&&typeof a.active==='string'&&/^(|home|wide|pipe|wall|panel|yard|bench|sample|X[123]|kettle|lamp|toaster|iron|heater|dryer|QF\d{1,2}|[SHJ][123]|N1|PE)$/.test(a.active))f.camera=a;
      for(const row of R.bom(f.routing,c.P)){
        const price=input.prices?.[row.name]?.price;
        if(price!==''&&Number.isFinite(Number(price))&&Number(price)>=0&&Number(price)<=1e9)f.prices[row.name]={price:String(price)};
      }
    }
    if(L){
      for(const id of L.ids)if(Number.isInteger(raw.progress?.[id])&&raw.progress[id]>=0&&raw.progress[id]<=4)out.progress[id]=raw.progress[id];
      if(raw.lab){
        const c=C.restore(raw.lab.c),t=L.restore(raw.learn);
        if(c&&t&&R.valid(raw.lab.routing)){
          out.lab={c,routing:raw.lab.routing,prices:{},camera:null};out.learn=t;
          out.learning=!!raw.learning&&!out.practice;
          const a=raw.lab.camera;
          if(a&&Array.isArray(a.eye)&&a.eye.length===3&&Array.isArray(a.quaternion)&&a.quaternion.length===4&&
             [...a.eye,...a.quaternion].every(n=>Number.isFinite(n)&&Math.abs(n)<20))
             out.lab.camera={eye:a.eye,quaternion:a.quaternion,active:''};
        }
      }
    }
    if(jobs.includes(raw.jobId)&&!out.practice&&!out.learning)out.jobId=raw.jobId;
    const t=raw.task;
    if(out.trial){
      if(!t||!Number.isInteger(t.step)||!U.seq[t.step])fail();
      const fresh=U.start(!!t.test,Number.isInteger(t.variant)?t.variant%2:0);
      for(const k of ['step','points','tried'])if(Number.isInteger(t[k])&&t[k]>=0)fresh[k]=t[k];
      for(const k of ['helped','won','miss'])fresh[k]=!!t[k];
      if(['','H1','H2','H3'].includes(t.answer))fresh.answer=t.answer;
      out.task=fresh;
    }
    const f=raw.risk;
    if(f&&[1,2,3].includes(f.count)&&[0,1,2,3,4,5].includes(f.type)&&[0,1,2,3].includes(f.stage))
      out.risk={count:f.count,type:f.type,stage:f.stage,stopped:!!f.stopped};
    if(Array.isArray(raw.history))out.history=raw.history.slice(-12).filter(n=>typeof n==='string'&&n.length<120);
    return out;
  }
  S.simulation={readSave,defaults,slot,lessonProgress:()=>{
    try{return JSON.parse(localStorage.getItem(slot))?.progress||{};}catch{return {};}
  }};
  const titles={power:'Рабочий стол',bag:'Инструменты',goal:'Задание',jobs:'Самостоятельная работа',lessons:'Практика по урокам',circuit:'Схема света',route:'Прокладка',bus:'Компоновка',risk:'Опыт с зажимом',cost:'Щит и участок до коробки',settings:'Управление и копия',papers:'Паспорта и руководства',part:'Деталь',tasks:'Тренировка'};
  S.view('sim',{
    tab:'practice',parent:'home',
    render(){
      return `<div class="sim">
        <header class="sim-top"><button class="sim-back" data-act="exit" title="Выйти из мастерской" aria-label="Назад">${icon('back')}</button>
          <strong>Мастерская</strong><span class="sim-sub">Учебная копия</span>
          <div class="sim-tools">
            ${action('lessons','Уроки','book','title="Практика по урокам · U"')}${action('tasks','Задания','target','title="Задания · T"')}${action('hint','Подсказки','info','title="Подсказки · H"')}
            ${action('marks','<span>Метки</span>','eye','title="Метки · M" aria-label="Метки"')}
            ${action('undo','','refresh','title="Отменить · Ctrl + Z" aria-label="Отменить"')}
            ${action('settings','','gear','aria-label="Настройки и управление" title="Настройки и управление"')}
          </div>
        </header>
        <div class="sim-body"><div class="sim-game">
          <div class="sim-stage"><div class="sim-canvas">Загружаю мастерскую…</div>
            <div class="sim-nav">
              <div class="sim-views">${action('panel','К щиту','panel','title="К щиту · F"')}${action('home','Обзор','home','title="Обзор · R"')}${action('walk','Пешком','user','title="Сменить режим · P"')}</div>
              <div class="sim-lights"></div>
            </div>
            <div class="sj-hud"></div><div class="sim-float"><div class="sim-guide"></div><div class="sim-energy"></div></div>
            <div class="sim-move" aria-label="Полёт">${[['A','←'],['W','↑'],['D','→'],['Q','−'],['S','↓'],['E','+']].map(([k,l])=>'<button type="button" data-move="Key'+k+'" aria-label="Полёт '+k+'">'+l+'</button>').join('')}</div>
            <div class="sim-msg" aria-live="polite" hidden></div>
          </div>
          <nav class="sim-dock" aria-label="Инструменты">
            ${action('station','Монтаж','tool','title="Ручной монтаж · N"')}${action('power','Приборы','plug','title="Приборы · O"')}${action('bag','Ящик','tool','title="Инструменты · G"')}${action('circuit','Схема','layers','title="Схема · C"')}${action('route','Кабель','cable','title="Кабель · L"')}${action('bus','Шины','panel')}
            ${action('risk','Ошибки','alert')}${action('cost','Смета','calc')}${action('papers','PDF','book')}
            <div class="sim-fields">${action('flow','Ток','bolt','aria-label="Путь тока" title="Путь тока · X"')}${action('danger','Опасность','shield','aria-label="Опасные места" title="Опасные места · V"')}</div>
          </nav>
        </div><aside class="sim-sheet" hidden><div class="sim-head"><strong></strong>${action('bag','','tool','aria-label="Ящик инструментов" title="Ящик инструментов · G" hidden')}${action('close','','x','aria-label="Закрыть" title="Закрыть · Esc"')}</div><div class="sim-content"></div></aside></div>
        <input hidden data-load type="file" accept=".json,.shksim"><input hidden data-cad type="file" accept=".shkcad">
      </div>`;
    },
    mount(root,arg){
      const $=q=>root.querySelector(q),$$=q=>Array.from(root.querySelectorAll(q)),btn=a=>$('.sim-top [data-act="'+a+'"],.sim-dock [data-act="'+a+'"],.sim-views [data-act="'+a+'"]');
      const el=$('.sim'),sheet=$('.sim-sheet'),body=$('.sim-content'),host=$('.sim-canvas');
      const stack=[],events=new AbortController();
      let state,scene,work,r,pick='',panel='',stopSheet,timer,alive=true,failed=false,saveError=false,loadId=0;
      const clearMessage=()=>{clearTimeout(timer);$('.sim-msg').hidden=true;};
      const notify=(text)=>{const m=$('.sim-msg');m.textContent=text;m.hidden=false;clearTimeout(timer);timer=setTimeout(()=>m.hidden=true,3400);};
      try{const saved=localStorage.getItem(slot);state=saved?readSave(JSON.parse(saved)):defaults();}
      catch{state=defaults();notify('Не удалось прочитать занятие. Открыта учебная копия.');}
      let station,worldRoom='',worldExit=null,worldId='';
      let wiringFrom='',pose='idle',pulse=0,playing=false,kitQuery='',kitCat='',returnTo='',feedback=false,clockId=0;
      const job=()=>!state.practice&&!state.learning&&state.jobId||'';
      const shake=(name='use')=>{pulse++;pose=name;};
      const test=()=>state.practice&&state.task.test;
      const blind=()=>!state.practice&&!state.learning&&!job()&&!!state.free.tape?.on;
      let checked=false,editing=false;
      const help=()=>state.hints&&!test()&&!blind();
      const explanation=()=>state.explain&&!test()&&!blind();
      const forecast=()=>state.forecast||test();
      const current=()=>state.studios[worldRoom]||(state.learning?state.lab:state.practice?state.trial:job()?state.jobs[job()]:state.free);
      const camera=()=>{if(scene)work.camera=scene.position();};
      const save=()=>{
        try{localStorage.setItem(slot,JSON.stringify(state));saveError=false;}
        catch{if(!saveError)notify('Нет места. Сохрани копию в настройках.');saveError=true;}
      };
      const remember=()=>{camera();stack.push(JSON.stringify(state));if(stack.length>30)stack.shift();};
      const setWork=()=>{work=current();J.ensure(work);K.sync(work.c.P);r=C.read(work.c);};
      const props=()=>({person:{walk:work.field.walk,gloves:work.field.gloves,tool:work.field.tool,held:work.field.held,pose,pulse},appliances:J.scene(work),copy:{...work.c,P:M.display(work),blind:blind(),routing:work.routing},result:r,pick,show:state.marks&&!test()&&!blind(),details:explanation()&&help(),energy:test()||blind()?'normal':state.energy});
      function flat(){
        const d=S.edDraw(M.display(work),{blind:blind()});
        host.innerHTML=`<div class="sim-flat"><svg viewBox="${d.vb.join(' ')}" aria-label="Чертёж щита">${d.svg}</svg>
        <div class="sim-line">${switches()}<span>${failed?'3D недоступно · чертёж':'Чертёж'}</span></div></div>`;
      }
      function start(){
        const id=++loadId;
        scene?.dispose();scene=null;
        if(state.flat||failed){flat();el.classList.add('is-flat');return;}
        el.classList.remove('is-flat');
        const lost=()=>{if(!alive||id!==loadId)return;failed=true;start();notify('3D недоступно. Открыт чертёж.');};
        S.simScene(host,{initial:props(),view:work.camera,save:v=>{if(id===loadId&&alive){work.camera=v;save();}},focus,pick:inspect,place:putDown,dropPlug,lost})
          .then(a=>{if(!alive||id!==loadId){a?.dispose();return;}scene=a;scene?.update(props());if(arg==='blind'&&panel==='circuit'&&blind())focus('panel');
            if(!work.camera&&work.field.room)focus(work.field.tab==='sample'?'sample':'bench');}).catch(e=>{console.warn('3D',e.message);lost();});
      }
      function focus(name){
        if(!scene){if(!state.flat&&!failed)return;notify('Чертёж · переключиться на 3D можно в настройках.');return;}
        scene.focus(name);
      }
      function checkMark(){
        if(job()&&state.jobs[job()]===work&&J.recheck(work,job())){
          feedback=true;
          notify('Решение изменилось. Проверь текущий этап ещё раз.');
          return true;
        }
        return false;
      }
      function controls(){
        checkMark();
        const t=state.task,masked=test()||blind();
        for(const [a,v] of Object.entries({lessons:state.learning||panel==='lessons',tasks:state.practice,hint:help(),marks:state.marks&&!masked,flow:!masked&&state.energy==='flow',danger:!masked&&state.energy==='danger'}))
          btn(a).setAttribute('aria-pressed',String(v));
        btn('undo').disabled=!stack.length;
        const f=work.field;
        el.classList.toggle('sj-walk',!!f.walk);
        el.classList.toggle('sj-active',!!f.room);
        btn('walk').innerHTML=icon(f.walk?'eye':'user')+(f.walk?'Полёт':'Пешком');
        btn('walk').setAttribute('aria-pressed',String(f.walk));
        btn('bag').innerHTML=icon('tool')+(f.tool==='hand'?'Ящик':'В руке');
        $('.sim-head [data-act=bag]').hidden=panel!=='power'&&panel!=='goal';
        btn('power').disabled=!!(state.practice||state.learning);
        btn('bag').disabled=false;
        $('.sj-hud').innerHTML=(job()&&panel!=='power'&&panel!=='goal'?V.taskBadge(work,job()):'')+
          (f.room&&panel!=='power'?action('to-bench',J.rooms[f.room],'plug'):'')+
          (f.tool!=='hand'||f.gloves||f.held?action('bag',esc(f.held?'В руках · '+J.item(f.held).name:f.tool==='hand'?'В перчатках':J.tool(f.tool).name),'hand'):'');
        $('.sim-move').setAttribute('aria-label',f.walk?'Ходьба':'Полёт');
        for(const [flight,walk,glyph,label] of [['KeyQ','KeyZ','↧','Присесть · Z'],['KeyE','Space','↥','Прыгнуть · Пробел']]){
          const b=$('[data-move="'+flight+'"],[data-move="'+walk+'"]');
          b.dataset.move=f.walk?walk:flight;b.title=f.walk?label:'Высота · '+flight.slice(3);
          b.setAttribute('aria-label',b.title);b.textContent=f.walk?glyph:flight==='KeyQ'?'−':'+';
        }
        btn('station').disabled=!!(state.practice||state.learning);
        for(const a of ['hint','marks','flow','danger','risk','papers','cost','route','bus'])btn(a).disabled=!!test()||blind()&&['hint','marks','flow','danger','risk','bus'].includes(a);
        btn('circuit').innerHTML=blind()?icon('edit')+'Наклейки':icon('layers')+'Схема';
        $$('.sim-dock>[data-act]').forEach(x=>x.setAttribute('aria-pressed',String(panel===x.dataset.act)));
        $('.sim-sub').textContent=state.learning?'Практика по уроку':test()?'Тест':state.practice?'Тренировка':job()?J.rooms[f.room]:blind()?'Без подписей':'Учебная копия';
        $('.sim-lights').innerHTML=r.lights.map(l=>`<button type="button" data-act="light" data-id="${l.id}" aria-label="${esc(l.name+' · '+(l.on?'горит':'погашено'))}" class="${l.on?'is-lit':''}">${icon('lamp')}${esc(l.name)}</button>`).join('');
        $('.sim-guide').innerHTML=state.learning?L.lesson(state.learn,work,panel):state.practice?U.lesson(t,work.c,help(),forecast(),explanation()):'';
        $('.sim-energy').innerHTML=masked||state.energy==='normal'?'':state.energy==='flow'?
          '<span><i></i>Ток через нагрузку</span><span><i></i>Фаза до разрыва</span><small>Показаны состояния цепи, без расчёта величины тока.</small>':
          '<span><i class="red"></i>Нарушена связь N или PE</span><span><i></i>Подвод фазы</span><small>При повреждении возможен удар током. Отсутствие метки не означает, что касаться безопасно.</small>';
        el.classList.toggle('has-task',state.practice||state.learning);
      }
      function paint(mode){
        setWork();controls();
        if(scene)scene.update(props(),mode);
        else if(state.flat||failed)flat();
        save();
      }
      function switches(){
        return ['S1','S2','S3'].map((id,i)=>action('toggle',id+' · '+C.rooms[i],'lamp',idAttr(id)+selected(work.c.on[id]))).join('');
      }
      function control(id){
        const enabled=work.c.on[id];
        const name=id==='QF1'&&!blind()?'Ввод':id;
        return `<button class="sim-switch" type="button" data-act="toggle" data-id="${id}" aria-pressed="${enabled}" title="${enabled?'Отключить':'Включить'} ${id}"><i></i><span>${name}<small>${enabled?'Вкл':'Откл'}</small></span></button>`;
      }
      function errors(){
        return r.warnings.length?'<div class="sim-note">'+r.warnings.map(x=>'<div>'+esc(x)+'</div>').join('')+'</div>':'';
      }
      function wiring(){
        if(blind())return M.ui(work,r,control,checked,editing);
        const col=(id,list)=>`<select class="inp" aria-label="Источник ${id}" data-link="${id}"><option value="">Разрыв</option>${list.map(k=>'<option value="'+k+'" '+(r.links[id]===k?'selected':'')+'>'+k+'</option>').join('')}</select>`;
        return `${!state.practice&&!state.learning&&!job()?M.switcher(false):''}<div class="sim-breakers">${work.c.P.devs.slice(0,4).map(d=>control(d.id)).join('')}</div>
          <small>${work.c.on.QF1?'Для изменения связей отключи ввод QF1.':'Ввод QF1 отключён. Выбери пары на схеме.'}</small>
          ${r.lights.map((l,i)=>`<section class="sim-row"><div class="sim-line sim-room-line">${action('light',l.name,'lamp',idAttr(l.id)+selected(l.on))}${control('S'+(i+1))}</div>
            <div class="sim-links">${col('S'+(i+1),['QF2','QF3','QF4'])}<b>→ S${i+1}</b>${col(l.id,['S1','S2','S3'])}<b>→ ${l.id}</b></div>
            <div class="sim-cuts">${['N','PE'].map(k=>{
              const connected=k==='N'?l.neutral:l.pe;
              const glyph='<svg class="ic" viewBox="0 0 30 18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 10h7m14 0h7M8 10L22 '+(connected?10:2)+'"/><circle cx="8" cy="10" r="2"/><circle cx="22" cy="10" r="2"/></svg>';
              return action('core',glyph+k+(connected?'':' · обрыв'),'',idAttr(l.id)+' data-core="'+k+'" data-broken="'+Number(!connected)+'" aria-label="'+(connected?'Разорвать ':'Вернуть ')+k+' '+l.id+'"');
            }).join('')}</div>
            ${explanation()?'<small>'+esc(l.why)+'</small>':''}</section>`).join('')}
          ${test()?'':errors()+`<details><summary>Подписи на автоматах</summary>${work.c.P.devs.slice(0,4).map(d=>'<label class="sim-line">'+d.id+'<input class="inp" maxlength="64" data-label="'+d.id+'" value="'+esc(d.label)+'"></label>').join('')}</details>
          ${!state.practice&&!state.learning?'<div class="sim-line">'+action('new','Начать без связей','','data-id="empty"')+action('new','Готовая схема','','data-id="ready"')+'</div>':''}`}`;
      }
      function layout(){
        const P=work.c.P,large=P.rows>1;
        return `<div class="sim-free"><div><b>${r.free} из ${r.capacity}</b><small>Свободных мест</small></div>${control("QF1")}</div>
          ${work.c.on.QF1?'<small>Отключи ввод перед изменениями.</small>':''}
          <div class="sim-line sim-size">${[4,8,12].map(n=>action('case',n+' мод.','',idAttr(n)+selected(!large&&P.mods===n)+(large?' disabled':''))).join('')}</div>
          ${large?'Большой щит для осмотра.':`<div class="sim-line">${action('reserve','Ещё автомат','plus',idAttr(1))}${action('reserve','Снять резерв','minus',idAttr(-1)+(P.devs.length<=4?' disabled':''))}</div>`}
          ${r.buses.map(b=>`<section class="sim-row"><div class="sim-line">${action('near',b.kind,'eye',idAttr(b.id))}<b>${b.kind==='N'?'Рабочая нейтраль':'Защитный проводник'}</b></div>
            <div class="sim-busbar"><em class="sim-bus-${b.kind}">${b.kind}</em>${Array.from({length:b.n},(_,i)=>'<i class="'+(i<b.used?'filled':'')+'"></i>').join('')}</div>
            <small>Занято ${b.used} из ${b.n} · эскиз ${b.mm} мм</small>
            ${large?'':`<div class="sim-line sim-size">${[3,4,8].map(n=>action('count',n+(n===8?' мест':' места'),'',idAttr(b.id)+' data-val="'+n+'"'+selected(b.n===n))).join('')}</div>
              <select class="inp" data-zone="${b.id}" aria-label="Положение ${b.kind}">${Object.entries({top:'Горизонтально сверху',bottom:'Горизонтально снизу',left:'Вертикально слева',right:'Вертикально справа'}).map(([v,n])=>'<option value="'+v+'" '+(b.zone===v?'selected':'')+'>'+n+'</option>').join('')}</select>`}
            <small>${esc(b.note)}</small></section>`).join('')}${errors()}
          <small>Синяя опора и маркировка N помогают найти шину. Проверяй назначение по связям. Размеры эскиза не подтверждают посадку в корпус.</small>
          ${!state.practice&&!state.learning?action('new',large?'Малый щит · 4 модуля':'Большой щит · 96 мест','layers',idAttr(large?'ready':'large')):''}`;
      }
      function photo(key){
        const img=S.simMedia?.[key];if(!img)return '';
        return `<details class="sim-photo"><summary>Фото похожего устройства</summary><img src="${esc(img.src)}" alt="Пример устройства того же типа"><a href="${esc(img.page)}" target="_blank" rel="noopener noreferrer">${esc(img.author)} · ${esc(img.license)} ↗</a><small>Для сравнения внешнего вида. Исполнение может отличаться.</small></details>`;
      }
      function card(id){
        const d=work.c.P.devs.find(d=>d.id===id),bus=r.buses.find(b=>b.id===id),p=C.product(d);
        const wire=work.c.P.wires.find(w=>w.id===id),lamp=r.lights.find(l=>l.id===id);
        const sw=/^S\d$/.test(id),box=/^J\d$/.test(id);
        const label=d?d.id+' · '+(d.label||'Без подписи'):bus?'Шина '+bus.kind:wire?'Жила '+wire.cond:lamp?'Свет · '+lamp.name:sw?'Клавиша · '+C.rooms[+id[1]-1]:box?'Коробка '+id:'Гребёнка';
        const about=d?id==='QF1'?'Ввод подаёт питание на все группы.':'Автомат размыкает свою группу. Выключатель у двери управляет светом внутри неё.':bus?bus.kind==='N'?'Через N возвращается рабочий ток.':'PE связывает открытые проводящие части с защитной цепью.':wire?K.endName(work.c.P,wire.a)+' → '+K.endName(work.c.P,wire.b):lamp?lamp.why:sw?'Клавиша замыкает или размыкает одну ветвь.':box?'В коробке соединяются участки трассы. Открой схему, чтобы проверить связи.':'Соединительная шина раздаёт питание на групповые автоматы.';
        const related=r.lights.filter(l=>l.path.includes(id)||l.wireIds.includes(id)||box&&l.id==='H'+id[1]);
        const lesson=bus?'busbars':wire?'cables':sw||lamp?'switches':id==='QF1'?'input':'mcb';
        return `<h3>${esc(label)}</h3><div class="sim-line">${d||sw?control(id):''}${action('near','Крупно','eye',idAttr(wire||id==='C1'?'panel':id))}${action('circuit','Схема','layers')}</div>
          ${explanation()?`<p>${esc(about)}</p>${related.map(l=>`<div class="sim-row"><b>${esc(l.name)} · ${l.on?'горит':'погашено'}</b><div class="sim-path">${[...l.path,...(l.neutral?['N1']:[])].map(k=>action('near',esc(k==='N1'?'N':k),'',idAttr(k))).join('')}</div>${lamp?'':'<small>'+esc(l.why)+'</small>'}</div>`).join('')}`:
          test()?'':'<p>Разбор выключен.</p>'}
          ${sw||lamp?'<div class="sim-line">'+(lamp&&lamp.switchId? action('near','К выключателю','hand',idAttr(lamp.switchId)):sw?related.map(l=>action('near','К лампе '+l.id,'lamp',idAttr(l.id))).join(''):'')+'</div>':''}
          ${p?`<section class="sim-row"><b>${esc(p.brand+' · '+p.art)}</b><span>${esc(p.name)}</span><div class="sim-line">${link('products.'+p.art,'Артикул')}${action('cost','В смете','calc',idAttr(id))}</div>${S.simPapers.docs(p)}${action('papers','Найти паспорт','book',idAttr(id))}</section>`:'<small>Точное исполнение не задано. Паспорт не привязан.</small>'}
          ${photo(bus?'busbars-n-pe':d?'mcb-1p':id==='C1'?'comb':'')}
          <div class="sim-line">${link('lesson.'+lesson,'Открыть урок')}${link('repeat.'+(bus?'continuity':'feed'),'Anki')}${bus?action('bus','Компоновка'):wire?action('route','Жгуты'):''}</div>`;
      }
      function settings(){
        return `${!state.practice&&!state.learning&&!job()?M.switcher(blind()):''}<div class="sim-line">${action('flat',state.flat||failed?'Открыть 3D':'Чертёж','layers')}${action('new','Щит 96М','panel','data-id="large"'+(state.practice?' disabled':''))}</div>
          <div class="sim-row"><b>Мышь и касание</b><span>Веди по сцене, чтобы оглядеться. Колесо и щипок приближают. Два пальца двигают вид. Нажми на рукоятку, чтобы её переключить.</span>
          <small>WASD — движение, P — ходьба или полёт, Q и E — высота. G — ящик, O — приборы. F — к щиту, R — обзор. 1–4 — автоматы, 7–9 — клавиши. C — схема, B — без подписей, X — ток, V — опасность. Esc закрывает панель.</small></div>
          <div class="sim-line">${action('forecast','Прогноз','',selected(state.forecast)+(test()?' disabled':''))}${action('explain','Разбор','',selected(state.explain)+(test()?' disabled':''))}</div>
          <section class="sim-row"><b>Тренировка</b>
          <div class="sim-line">${action('train','Начать заново','target')}${action('test','Тест без помощи','exam')}</div>
          ${state.history.slice(-3).map(x=>'<small>'+esc(x)+'</small>').join('')}</section>
          <section class="sim-row"><b>Сохранение на этом устройстве</b><small>Копия включает схему, учебные цены, задания и камеру. Без исходных проектов, моделей и PDF.</small>
          <div class="sim-line">${action('export','Сохранить','download')}${action('import','Открыть','upload')}</div>
          <small>Объект · ${esc(work.c.project)} · версия ${work.c.version}</small></section>
          <section class="sim-row"><b>Детали щита</b>
          <small>Подвижные аппараты показаны в учебной геометрии. Заводскую модель можно сверить отдельно, когда она есть в локальной библиотеке.</small>
          <div class="sim-line">${action('cad','Сверить 3D','eye')}${action('install','Файл .shkcad','upload')}</div></section>
          <small>Это симуляция. Эскиз не подтверждает пригодность монтажа. Не повторяй действия на электроустановке под напряжением.</small>`;
      }
      function close(){
        stopSheet?.();stopSheet=null;
        sheet.hidden=true;panel='';pick='';body.replaceChildren();
        el.classList.remove('has-sheet');controls();scene?.update(props());
      }
      function open(name,id='',repeat=false){
        if(!titles[name]||test()&&!['settings','circuit','lessons','bag'].includes(name))return;
        checkMark();
        const oldScroll=repeat?body.scrollTop:0;
        stopSheet?.();stopSheet=null;panel=name;sheet.hidden=false;
        el.classList.add('has-sheet');sheet.dataset.panel=name;
        if(!repeat){checked=false;editing=false;}
        $('.sim-head strong').textContent=blind()&&name==='circuit'?'Мои наклейки':titles[name];
        const P=work.c.P,d=P.devs.find(d=>d.id===id);
        body.replaceChildren();body.oninput=null;
        if(name==='route'){
          const rt=work.routing;
          let lastTab=rt.tab;
          const frame=()=>focus(rt.tab==='rear'?'panel':'wall');
          frame();
          stopSheet=R.mount(body,rt,P,{zoom:name=>{focus(name);body.scrollTop=0;},change(){
            if(lastTab!==rt.tab){lastTab=rt.tab;body.scrollTop=0;frame();}if(state.learning&&learn('route')&&state.learn.step===3)queueMicrotask(()=>{if(alive&&panel==='route')close();});save();
          },preview:(wall,rear)=>scene?.routePreview(wall,rear)});
        }else if(name==='papers'){
          stopSheet=S.simPapers.mount(body,C.product(d));
        }else if(name==='cost'){
          const bom=R.bom(work.routing,P),prices=work.prices;
          for(const row of bom){
            const item=prices[row.name]||={};
            if(row.art)item.code=row.art;
          }
          S.studio.estimate(body,{cfg:{name:'Мастерская · учебный эскиз'},bom},{prices,keep:save});
          body.querySelectorAll('[data-key="code"]').forEach((input,i)=>{if(bom[i].art)input.readOnly=true;});
          const i=bom.findIndex(b=>d&&b.art&&b.art===K.artOf(d));
          if(i>=0){const row=body.querySelectorAll('.st-cost')[i];row?.classList.add('sim-found');requestAnimationFrame(()=>row?.scrollIntoView({block:'nearest'}));}
        }else{
          body.innerHTML=name==='power'?V.render(work,playing,control,blind(),job()):
            name==='bag'?V.bag(work,kitQuery,kitCat):name==='goal'?V.goal(work,job(),feedback):
            name==='jobs'?V.menu(state):name==='lessons'?action('jobs','Самостоятельная работа','hand')+(state.learning?action('leave-lesson','Свободный осмотр','home'):'')+L.menu(state.progress):name==='circuit'?wiring():name==='bus'?layout():name==='part'?card(pick):
            name==='settings'?settings():name==='risk'?U.risk(state.risk):'';
        }
        body.scrollTop=oldScroll;controls();scene?.update(props());
      }
      function inspect(id,hitLever=false,point){
        clearMessage();
        if(wiringFrom&&work.field.room&&/^QF[2-4]$/.test(id)){
          work.field.socket=wiringFrom;wiringFrom='';
          if(work.c.on.QF1){notify('Питание модели включено. Соединение отменено.');return;}
          if(!['driver','torque','screwgun'].includes(work.field.tool)){notify('Инструмент изменился. Соединение отменено.');return;}
          changeField('link',id);
          const x=W.read(work).sockets.find(x=>x.id===work.field.socket);
          if(x.breaker===id){work.field.memo=id+' → '+x.line+' → '+x.id;save();notify(work.field.memo);}
          return;
        }
        if(id&&work.field.room&&objectClick(id,point))return;
        if(id)shake();
        if(!id){close();return;}
        if(state.learning&&learn('inspect',id)){
          close();focus(id==='wall'?'pipe':id);return;
        }
        if(id==='panel'){close();focus('panel');return;}
        if(id==='wall'){if(!test()){work.routing.tab='wall';open('route');body.querySelector('[data-rt=zoom]')?.click();}return;}
        if(blind()&&/^QF[1-4]$/.test(id)&&!hitLever){
          work.tape.id=id;pick=id;open('circuit');save();return;
        }
        if(/^S\d$/.test(id)||hitLever||test()&&id.startsWith('QF')){
          apply('toggle',id);
          if(test()||!help()||state.practice||state.learning)return;
        }
        if(test())return;
        pick=id;
        if(!help()){scene?.update(props());return;}
        open('part',id);
      }
      function apply(op,id,b){
        if(state.practice&&state.task.won){notify('Шаг выполнен. Нажми «Дальше» или вернись к объекту.');return;}
        const t=state.task;
        if(state.practice&&[2,5].includes(t.step)&&op==='toggle'&&id==='QF2'&&work.c.on.QF2&&forecast()&&!t.answer){
          notify('Сначала выбери, где погаснет свет.');return;
        }
        if(['link','core','count','case','reserve','bus'].includes(op)&&work.c.on.QF1){
          notify('Сначала отключи общий ввод QF1 в модели.');
          if(panel)open(panel,pick,true);return;
        }
        const before=r;
        remember();
        if(op==='toggle'){
          shake();
          if(id.startsWith('QF')&&!work.c.on[id])W.resetTrip(work,id);
        }
        if(blind()){
          if(op==='toggle'&&/^QF[1-4]$/.test(id))work.tape.id=id;
          checked=false;editing=op==='link';
        }
        const error=op==='safety'?'':C.act(work.c,op,id,b);
        if(error){stack.pop();notify(error);if(panel)open(panel,pick,true);return;}
        if(op==='toggle'){
          pick=id;
          if(work.field.room&&work.c.on[id]&&id.startsWith('QF')&&W.read(work).sockets.some(x=>x.running))run();
        }
        if(work.field.room)J.observe(work,W.read(work));
        if(blind()&&op==='link')notify(b?b+' → '+id+' · связь изменена':id+' · разрыв');
        if(state.learning&&learn(op,id)&&state.learn.step===3)close();
        if(state.practice){
          const old=t.won;
          U.evaluate(work.c,C.read(work.c),t,op,id,before,forecast());
          if(!old&&t.won&&t.step===U.seq.length-1)
            state.history.push((t.test?'Тест':'Тренировка')+' · '+t.points+' из '+U.seq.length+(t.helped?' · с помощью':' · самостоятельно')+' · повторов '+t.tried);
        }
        paint(['toggle','safety'].includes(op)?'':op==='link'||op==='core'?'wire':'model');
        if(state.practice&&state.task.won)close();
        else if(['circuit','bus','part','power'].includes(panel))open(panel,pick,true);
        if(op==='case')focus('panel');
      }
      function begin(isTest,variant=0){
        pause();remember();close();state.learning=false;state.practice=true;state.trial=storedState('ready');state.task=U.start(isTest,variant);
        if(!isTest&&state.hints)state.task.helped=true;
        U.prepare(state.trial.c,state.task);paint('model');focus('home');
      }
      function swapPractice(){
        pause();
        if(!state.trial){begin(false);return;}
        camera();close();state.learning=false;state.practice=!state.practice;setWork();start();controls();save();
      }
      function restore(snapshot){
        pause();wiringFrom='';returnTo='';clearMessage();close();state=snapshot;setWork();start();controls();save();
      }
      function reset(mode){
        if(job()){notify('Смена корпуса доступна в свободном осмотре.');return;}
        if(state.practice||state.learning||!['empty','large','ready'].includes(mode))return;
        remember();close();
        const fresh=storedState(mode);fresh.prices=work.prices;
        if(mode==='empty')C.act(fresh.c,'toggle','QF1');
        state.free=fresh;paint('model');focus('panel');if(mode==='empty')open('circuit');
        notify('Учебная копия заменена. Можно отменить.');
      }
      function beginLesson(id,reset=false){
        const def=L?.get(id);if(!def)return;
        pause();state.jobId='';state.learning=true;state.practice=false;
        if(!state.lab||state.learn?.id!==id||reset){
          state.lab=storedState('ready');state.learn=L.start(id);
          L.prepare(state.learn,state.lab);
        }
      }
      function learn(op,id=''){
        if(!state.learning||!L.evaluate(state.learn,work,op,id))return false;
        const t=state.learn;
        state.progress[t.id]=Math.max(state.progress[t.id]||0,t.won?4:t.step);
        controls();save();
        return true;
      }
            // Практикум. Таймер не идёт в фоне, при смене задания и при загрузке.
      function pause(){clearInterval(clockId);playing=false;}
      function tick(dt){
        const prev=W.read(work);J.observe(work,prev);
        const result=W.tick(work,dt);J.observe(work,result);
        const trip=result.breakers.filter((b,i)=>b.tripped&&!prev.breakers[i].tripped);
        if(trip.length){
          pause();paint();shake();
          if(panel==='power')open('power','',true);
          notify('Сработал '+trip.map(x=>x.id+' · '+S.fmt(x.tripAmps,1)+' А').join(', ')+'. Учебное время '+S.fmt(trip[0].tripAt,1)+' с.');
        }else{
          const n=body.querySelector('[data-sj-read]');
          if(n)n.innerHTML=V.readout(work,result,blind());
          save();
        }
      }
      function run(){
        if(playing||!work.field.room)return;
        playing=true;
        const owner=work;
        let at=performance.now();
        clockId=setInterval(()=>{
          const now=performance.now();
          if(!alive||work!==owner||document.hidden){pause();return;}
          tick(Math.min(2,(now-at)/1000)*work.field.speed);at=now;
        },500);
      }
      function finishEdit(mode='',rerender=true){
        J.observe(work,W.read(work));feedback=false;paint(mode);
        if(rerender&&panel==='power')open('power','',true);
      }
      function changeField(k,value){
        const f=work.field;
        if(k==='speed'){if([1,10,60,300].includes(+value))f.speed=+value;save();return;}
        if(k==='room'){
          if(worldId||job()||!Object.hasOwn(J.rooms,value))return;
          remember();f.room=value;f.positions={};f.held='';finishEdit();focus('bench');return;
        }
        const s=W.read(work).sockets.find(x=>x.id===f.socket);
        const fail=msg=>{notify(msg);open('power','',true);};
        if(work.c.on.QF1){fail('Сначала отключи общую подачу в копии.');return;}
        if(k==='link'&&!['driver','torque','screwgun'].includes(f.tool)){fail('Выбранным инструментом соединение не выполнено.');return;}
        remember();let err='';
        if(k==='grouped')work.power.grouped=value==='common';
        else if(k==='link'){
          err=C.act(work.c,'link',s.line,value);
          if(!err)J.log(work,'link.'+s.line+'.'+value);
        }else if(k==='section')err=C.act(work.c,'section',s.line,+value);
        else if(k==='rating'||k==='main')err=C.act(work.c,'rating',k==='main'?'QF1':s.breaker,+value);
        if(err){stack.pop();fail(err);return;}
        f.memo='';shake();finishEdit(k==='main'||k==='rating'||k==='section'?'model':'wire');
      }
      function dropPlug(id,x){
        if(!work.field.room||!J.item(id))return;
        const old=J.fitting(work,id);
        const reject=msg=>{scene?.update(props());notify(msg);};
        if(!old&&!x||old&&old===x){scene?.update(props());return;}
        if(old&&x){reject('Сначала вынь вилку из прежней розетки.');return;}
        if(x&&work.power.plugs[x]){reject('Гнездо занято. Вынь прежнюю вилку.');return;}
        remember();
        const err=J.plug(work,x||old,id);
        if(err){stack.pop();reject(err);return;}
        work.field.memo=x?'Вилка вставлена · '+x:'Вилка вынута · '+old;
        shake('plug');finishEdit();
      }
      function putDown(id,point){
        if(!J.item(id)||!point||J.fitting(work,id))return;
        const pos=S.simAppliances.place(J.scene(work),id,point.x,point.z);
        if(!pos){notify('Не хватает места. Выбери свободный участок стола.');return;}
        const f=work.field,old=f.positions[id]||S.simAppliances.defaults(f.room)[id];
        remember();f.positions[id]=pos;f.held='';f.selected=id;
        if(Math.hypot(pos[0]-old[0],pos[1]-old[1])>.03)J.log(work,'move.'+id);
        shake('grip');finishEdit();
      }
      function objectClick(id,point){
        const f=work.field;
        if(id==='sample'){
          showStation();
          return true;
        }
        if(id==='bench'){
          if(f.held)putDown(f.held,point);else{open('power');focus('bench');}
          return true;
        }
        if(J.sockets.includes(id)){
          f.socket=id;
          if(['driver','torque','screwgun'].includes(f.tool)){
            if(work.c.on.QF1){notify('В учебной копии включена общая подача. Соединение не начато.');return true;}
            wiringFrom=id;f.tab='line';close();focus('panel');
            notify('Выбрано '+id+'. Нажми на групповой автомат. Esc отменяет выбор.');return true;
          }
          if(f.tool!=='hand'&&f.tool!=='pliers')fieldAction('use-tool',id);
          else fieldAction('plug',id);
          return true;
        }
        const key=id.replace(/^plug-/,'');
        if(!J.item(key))return false;
        f.selected=key;f.tab='plug';
        const x=J.fitting(work,key);
        if(x)f.socket=x;
        if(id.startsWith('plug-')&&x)fieldAction('plug',x);
        else if(x)fieldAction('device-on',key);
        else{shake('grip');paint();open('power');}
        return true;
      }
      function showStation(){
        if(station||state.learning||state.practice)return;
        pause();camera();close();const undo=[];
        const io={
          task:job()?J.tasks[job()]:null,
          hints(v){if(typeof v==='boolean'){state.hints=v;save();}return state.hints;},
          save,undoable:()=>undo.length>0,
          commit(old){
            undo.push(old);if(undo.length>40)undo.shift();
            feedback=false;save();
          },
          undo(){
            if(!undo.length)return;
            const prev=undo.pop(),{tool,gloves}=work.field;
            Object.assign(work.field,prev,{tool,gloves});save();
          },
          close(goal){
            station?.dispose();station=null;paint();
            if(goal&&job())open('goal');
          }
        };
        station=S.simStation.mount(el,work,io);
      }
      function fieldAction(a,id,node){
        const f=work.field;
        if(a==='station'){showStation();return true;}
        if(a==='walk'){
          f.walk=!f.walk;shake('idle');paint();
          notify(f.walk?'Пешком · WASD, присесть Z, прыжок пробел':'Полёт · Q и E меняют высоту');return true;
        }
        if(a==='jobs'){open('jobs');return true;}
        if(a==='goal'&&job()){feedback=false;open('goal');return true;}
        if(a==='verify-work'&&job()){
          feedback=true;f.attempts++;
          f.done=J.goals(work,job()).every(g=>g.ok);
          if(f.done){
            pause();
            if(job()==='project')f.round.passed=f.round.index+1;
          }
          open('goal','',true);save();return true;
        }
        if(job()==='project'&&['more-stages','next-stage'].includes(a)){
          if(checkMark()){open('goal','',true);save();return true;}
          remember();pause();
          if(a==='more-stages')f.round.length=Math.min(S.simJourney.total,f.round.length+3);
          else if(S.simJourney.next(work))feedback=false;
          paint();open('goal');return true;
        }
        if(a==='leave-job'&&job()){
          pause();camera();state.jobId='';save();S.go('sim');return true;
        }
        if(a==='retry-job'&&job()){
          pause();remember();state.jobs[job()]=storedState('ready');J.prepare(state.jobs[job()],job());
          feedback=false;restore(state);open('goal');return true;
        }
        if(a==='power'||a==='to-bench'){
          if(state.practice||state.learning){notify('Для приборов вернись к свободному осмотру или выбери самостоятельную работу.');return true;}
          if(panel==='power'&&a==='power'){close();return true;}
          f.room||='kitchen';feedback=false;
          paint();if(a==='power')open('power');else close();
          focus(f.tab==='sample'?'sample':'bench');return true;
        }
        if(a==='bag'||a==='filter-kit'||a==='clear-tools'){
          if(a==='bag'){
            if(panel==='bag'){actionClick('close');return true;}
            returnTo=['goal','power'].includes(panel)?panel:'';kitQuery='';kitCat='';
          }
          if(a==='clear-tools'){kitQuery='';kitCat='';}
          if(a==='filter-kit')kitCat=id;
          open('bag');return true;
        }
        if(a==='equip'||a==='gloves'){
          if(a==='gloves'){remember();f.gloves=!f.gloves;shake('grip');paint();open('bag','',true);return true;}
          if(!J.tool(id))return true;
          f.tool=id;f.held='';f.memo='';shake('grip');paint();
          if(returnTo)open(returnTo);else close();
          returnTo='';return true;
        }
        if(!f.room)return false;
        if(a==='power-exit'){
          pause();remember();f.room='';f.held='';for(const p of W.items)work.power.on[p.id]=false;close();paint();focus('home');return true;
        }
        if(a==='work-tab'){
          f.tab=id;scene?.update(props());
          if(id==='line')focus('panel');
          if(id==='sample'){showStation();return true;}
          if(id==='plug'||id==='heat')focus('bench');
          open('power');save();return true;
        }
        if(a==='zoom-bench'){close();focus(id);return true;}
        if(a==='socket-tab'){f.socket=id;f.memo='';open('power','',true);save();return true;}
        if(a==='pick-device'){
          f.selected=id;f.socket=J.fitting(work,id)||f.socket;
          f.held='';shake('grip');paint();open('power','',true);return true;
        }
        if(a==='time'||a==='step-time'){
          if(a==='time'&&playing)pause();
          else{remember();if(a==='step-time'){pause();tick(60);}else run();}
          controls();open('power','',true);return true;
        }
        if(!['plug','device-on','carry','use-tool','fresh-sample'].includes(a))return false;
        remember();
        let err='',act='use';
        if(a==='plug'){
          const key=work.power.plugs[id];
          err=J.plug(work,id,key||f.selected);act='plug';
          if(!err)f.memo=(key?'Вилка вынута · ':'Вилка вставлена · ')+id;
        }
        if(a==='device-on'){
          if(!J.fitting(work,id))err='Вилка не подключена.';
          else{
            work.power.on[id]=!work.power.on[id];f.memo='';
            if(work.power.on[id])run();
          }
        }
        if(a==='carry'){
          if(J.fitting(work,id))err='Сначала отсоедини вилку.';
          else{
            f.held=f.held?'':id;f.tool='hand';act='grip';
            if(f.held){close();focus('bench');notify('Нажми на свободное место стола.');}
          }
        }
        if(a==='use-tool'){
          err=id==='sample'?J.sample(work):J.measure(work,id);
          act=id==='sample'&&['nippers','cutters','shears'].includes(f.tool)?'cut':'use';
        }
        if(a==='fresh-sample'){
          Object.assign(f,{seat:'',turns:0,retained:false,cut:1,mark:.6,measure:false,attached:false,stripped:false,crimped:false,tape:false,memo:''});
        }
        if(err){stack.pop();notify(err);return true;}
        shake(act);finishEdit();if(panel!=='power'&&f.memo)notify(f.memo);
        if(a==='use-tool'&&panel==='power')body.querySelector('.sj-memo')?.scrollIntoView({block:'nearest'});
        return true;
      }

      function actionClick(a,id='',node){
        clearMessage();wiringFrom='';
        if(fieldAction(a,id,node))return;
        if(a==='blind'){
          if(state.practice||state.learning||job()){notify('Свои наклейки доступны в свободном осмотре.');return;}
          remember();const t=work.tape||=M.fresh();t.on=!t.on;pick='';paint('model');open('circuit');focus('panel');
          if(arg==='blind'&&!t.on)history.replaceState(null,'','#sim');
          return;
        }
        if(blind()&&['marks','hint','risk','flow','danger','bus'].includes(a))return;
        if(blind()&&['sticker','zone','stick','peel','verify-tag','all-off','mystery'].includes(a)){
          const t=work.tape;
          checked=a==='verify-tag';editing=a==='all-off';
          if(a==='sticker'){t.id=id;pick=id;}
          if(a==='zone')M.choose(t,+id);
          if(['stick','peel','all-off','mystery'].includes(a)){
            remember();
            if(a==='stick'){
              const d=M.draft(t);d.text=d.text.trim();
              t.tags[t.id]={...d};delete t.drafts[t.id];
            }
            if(a==='peel'){delete t.tags[t.id];delete t.drafts[t.id];}
            if(a==='all-off')for(const d of work.c.P.devs.slice(0,4))work.c.on[d.id]=false;
            if(a==='mystery'){
              if(!M.shuffle(work,r.links)){stack.pop();notify('Не удалось изменить схему. Прежняя копия сохранена.');return;}
              notify('Новая разводка. Найди три линии света.');
            }
            paint(a==='all-off'?'':'model');
          }
          open('circuit',pick,true);save();
          if(checked)body.querySelector('.sim-judge')?.scrollIntoView({block:'nearest'});
          if(a==='mystery')body.scrollTop=0;
          return;
        }
        if(a==='lessons'||a==='learn-list'){if(panel==='lessons')close();else open('lessons');return;}
        if(a==='leave-lesson'){
          state.learning=false;save();close();if(arg)S.go('sim');else restore(state);return;
        }
        if(a.startsWith('learn-')&&state.learning){
          const def=L.get(state.learn.id);
          if(a==='learn-repeat'){beginLesson(def.id,true);restore(state);return;}
          if(a==='learn-find'){close();focus(def.target==='wall'?'pipe':def.target);learn('inspect',def.target);return;}
          const advanced=learn(a,id);
          if(a==='learn-next'&&state.learn.step===2&&def.panel)open(def.panel);
          else if(advanced&&state.learn.step>=3)close();
          return;
        }
        if(a==='exit'&&worldId){S.go('lesson.'+worldId);return;}
        if(a==='exit'){camera();pause();if(job()){state.jobId='';save();S.go('sim');return;}save();if(state.learning&&arg)S.go('lesson.'+state.learn.id);else S.go('home');return;}
        if(a==='close'){
          if(panel==='bag'&&returnTo){const p=returnTo;returnTo='';open(p);return;}
          close();return;
        }
        if(a==='undo'){
          if(stack.length){
            const previous=JSON.parse(stack.pop());
            // У планшета своя история. Откат действия в комнате не меняет его ответы.
            if(worldId)previous.worlds=state.worlds;
            restore(previous);
          }
          return;
        }
        if(a==='home'||a==='panel'){close();focus(a);if(state.learning&&a==='panel')learn('inspect',a);return;}
        if(a==='near'){if(innerWidth<=830)close();focus(id);return;}
        if(a==='light'){
          if(state.learning&&learn('inspect',id)){close();focus(id);return;}
          pick=id;
          if(help()&&!state.practice&&!state.learning)open('part',id);
          else scene?.update(props());
          focus(id==='H3'?'yard':id);return;
        }
        if(a==='tasks'){swapPractice();return;}
        if(a==='train'||a==='test'||a==='repeat'){begin(a==='repeat'?state.task.test:a==='test',a==='repeat'?1-state.task.variant:0);return;}
        if(a==='answer'&&state.practice){state.task.answer=id;state.task.miss=false;controls();save();return;}
        if(a==='next'&&state.practice&&state.task.won&&state.task.step<U.seq.length-1){
          remember();close();state.task.step++;U.prepare(work.c,state.task);paint('model');
          const n=state.task.step;
          if(n===4){open('circuit');focus('panel');}
          else if([2,3,5].includes(n))focus('panel');
          else focus(n===6?'yard':'home');
          return;
        }
        if(a==='safety'||a==='toggle'){apply(a,id);return;}
        if(a==='core'){apply(a,id,node.dataset.core);return;}
        if(a==='count'){
          const b=r.buses.find(b=>b.id===id);apply('bus',id,{n:+node.dataset.val,zone:b.zone});return;
        }
        if(a==='case'||a==='reserve'){apply(a,+id);return;}
        if(a==='new'){reset(id);return;}
        if(a==='flat'){camera();state.flat=failed?false:!state.flat;failed=false;close();start();save();return;}
        if(a==='export'){
          camera();S.saveFile('Мастерская.shksim',JSON.stringify(state),'application/json');return;
        }
        if(a==='import'){$('[data-load]').click();return;}
        if(test()&&!['settings','circuit'].includes(a))return;
        if(a==='install'){$('[data-cad]').click();return;}
        if(a==='cad'){S.openVolume(M.display(work));return;}
        if(['marks','hint','forecast','explain','flow','danger'].includes(a)){
          if(a==='flow'||a==='danger')state.energy=state.energy===a?'normal':a;
          else{const k=a==='hint'?'hints':a;state[k]=!state[k];}
          if(state.practice&&help())state.task.helped=true;
          if(!help()&&panel==='part')close();
          if(panel==='settings'||panel==='circuit')open(panel,pick,true);
          paint();return;
        }
        if(titles[a]){
          if(a===panel&&!id){close();return;}
          if(a==='bus')focus('panel');
          if(a==='risk'){pick='';focus('QF2');}
          open(a,id);return;
        }
      }
      root.addEventListener('click',e=>{
        const local=e.target.closest('[data-localpdf]');if(local){S.simPapers.open(local);return;}
        const rp=e.target.closest('[data-risk]');
        if(rp){
          const f=state.risk,k=rp.dataset.risk;
          if(k==='stop')f.stopped=true;
          else if(k==='again'){f.stopped=false;f.stage=0;}
          else{
            f[k]=+rp.dataset.val;
            if(k==='count'){if(f.count===1&&f.type===4)f.type=0;f.stage=0;}
            f.stopped=false;
          }
          open('risk','',true);save();return;
        }
        const n=e.target.closest('[data-act]');
        if(n){actionClick(n.dataset.act,n.dataset.id,n);return;}
        const d=e.target.closest('.sim-flat [data-dev],.sim-flat [data-bus]');
        if(d)inspect(d.dataset.dev||d.dataset.bus,true);
      });
      root.addEventListener('input',e=>{
        const n=e.target;
        if(n.matches('[data-sj-search]')){kitQuery=n.value;body.querySelector('[data-sj-list]').innerHTML=V.list(work,kitQuery,kitCat);return;}
        if(n.matches('[data-sj-answer]')){
          work.field.answer=n.value.slice(0,14);
          if(checkMark()){
            const pos=n.selectionStart;
            open('goal','',true);
            const el=body.querySelector('[data-sj-answer]');
            if(el){el.focus({preventScroll:true});el.setSelectionRange(pos,pos);}
          }
          save();return;
        }
        if(n.matches('.sj-lessons-search')){
          const norm=x=>x.toLowerCase().replace(/ё/g,'е').trim();
          let count=0;
          for(const row of n.nextElementSibling.children){
            row.hidden=!norm(row.textContent).includes(norm(n.value));if(!row.hidden)count++;
          }
          n.nextElementSibling.nextElementSibling.hidden=!!count;return;
        }
        if(!blind()||!e.target.matches('[data-tape]'))return;
        const t=work.tape,d=M.draft(t),tag=t.tags[t.id];
        d.text=e.target.value.replace(/[<>\x00-\x1f]/g,'').slice(0,32);
        if(e.target.value!==d.text)e.target.value=d.text;
        const dirty=!!tag&&(tag.text!==d.text||tag.mask!==d.mask);
        body.querySelector('[data-act=stick]').disabled=!d.text.trim()||!!tag&&!dirty;
        body.querySelector('[data-act=verify-tag]').disabled=dirty;
        checked=false;body.querySelector('.sim-judge')?.remove();save();
      });
      root.addEventListener('change',async e=>{
        const n=e.target,d=n.dataset;
        if(d.sj){changeField(d.sj,n.value);return;}
        if(d.link)apply('link',d.link,n.value);
        if(d.label)apply('label',d.label,n.value);
        if(d.zone)apply('bus',d.zone,{n:r.buses.find(b=>b.id===d.zone).n,zone:n.value});
        if('riskType'in d){Object.assign(state.risk,{type:+n.value,stage:0,stopped:false});open('risk','',true);save();}
        if('load'in d||'cad'in d){
          const file=n.files[0];if(!file)return;n.value='';
          try{
            if('cad'in d){const session=await S.cad.install(work.c.P,file);notify('Найдено моделей щита · '+session.count);return;}
            if(file.size>2e6)throw Error();
            const next=readSave(JSON.parse(await file.text()));
            if(alive){remember();restore(next);notify('Учебная копия открыта.');}
          }catch{notify('Файл не подошёл. Сцена сохранена.');}
        }
      });
      for(const b of $$('[data-move]')){
        b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);scene?.key(b.dataset.move,true);};
        b.onlostpointercapture=()=>scene?.key(b.dataset.move,false);
      }
      window.addEventListener('keydown',e=>{
        if(station||el.classList.contains('sl-open')||el.classList.contains('sx-on')&&e.code!=='Escape')return;
        if(e.target.closest?.('.sl-host')&&!(e.ctrlKey&&e.code==='KeyZ'))return;
        if(e.code==='Enter'&&e.target.matches?.('[data-tape]')){e.preventDefault();body.querySelector('[data-act=stick]')?.click();return;}
        if(e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open],.sheet-bg')||e.metaKey||e.altKey||e.repeat)return;
        if(e.defaultPrevented||e.ctrlKey&&e.code!=='KeyZ'||panel==='route'&&e.ctrlKey)return;
        const map={KeyG:'bag',KeyO:'power',KeyP:'walk',KeyB:'blind',KeyN:'station',KeyU:'lessons',KeyF:'panel',KeyR:'home',KeyX:'flow',KeyV:'danger',KeyC:'circuit',KeyH:'hint',KeyT:'tasks',KeyL:'route',KeyM:'marks',Escape:'close'};
        const k=+e.code.slice(5);
        if(e.ctrlKey&&e.code==='KeyZ'){e.preventDefault();actionClick('undo');}
        else if(map[e.code]){e.preventDefault();actionClick(map[e.code]);}
        else if(e.code.startsWith('Digit')&&[1,2,3,4,7,8,9].includes(k)){e.preventDefault();apply('toggle',k<=4?'QF'+k:'S'+(k-6));}
      },{signal:events.signal});
      window.addEventListener('pagehide',()=>{camera();save();},{signal:events.signal});
      if(arg?.startsWith('world-')&&Object.hasOwn(S.simLevels||{},arg.slice(6))){
        worldId=arg.slice(6);worldRoom=S.simLevels[worldId].room;
        J.ensure(state.studios[worldRoom]||=storedState('ready')).room=worldRoom;
        state.learning=state.practice=false;state.jobId='';
      }
      if(arg&&L?.get(arg))beginLesson(arg);
      if(arg?.startsWith('job-')&&Object.hasOwn(J.tasks,arg.slice(4))){
        state.learning=state.practice=false;state.jobId=arg.slice(4);
        if(!state.jobs[job()]){state.jobs[job()]=storedState('ready');J.prepare(state.jobs[job()],job());}
      }
      if(arg==='loads'||arg==='rooms'||arg==='blind')state.jobId='';
      if(arg==='bench'){state.jobId='';state.learning=state.practice=false;}
      if(arg==='loads'||arg==='rooms'){
        state.learning=state.practice=false;
        if(arg==='loads')J.ensure(state.free).room||='kitchen';
      }
      if(arg==='blind'){
        state.practice=state.learning=false;
        (state.free.tape||=M.fresh()).on=true;
      }
      setWork();controls();start();save();
      if(worldId){
        const div=document.createElement('div');div.className='sl-host';div.dataset.figure=worldId;$('.sim-body').append(div);
        worldExit=S.simWorld.mount(div,worldId,{progress:state.worlds[worldId],
          save(data){state.worlds[worldId]=data;save();},exit:()=>S.go('lesson.'+worldId)});
        const tablet=div.querySelector('.sl-panel');
        const collapse=()=>el.classList.toggle('sl-open',!!tablet&&!tablet.hidden);
        collapse();if(tablet){
          const watch=new MutationObserver(collapse);
          watch.observe(tablet,{attributeFilter:['hidden']});S.cleanup.push(()=>watch.disconnect());
        }
      }
      else if(arg==='bench')showStation();
      else if(arg==='blind')open('circuit');
      else if(job())open('goal');
      else if(arg==='loads')open('power');
      else if(arg==='rooms')open('jobs');
      if(S.simExhibit)S.cleanup.push(S.simExhibit.attach(el));
      document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();save();if(panel==='power')open('power','',true);}},{signal:events.signal});
      S.cleanup.push(()=>{pause();camera();save();alive=false;events.abort();station?.dispose();worldExit?.();stopSheet?.();clearTimeout(timer);scene?.dispose();});
    }
  });
})();
