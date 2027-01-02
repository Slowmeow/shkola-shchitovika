/* Прохождение комнат. История сборки хранится в общей учебной копии. */
(function(S){
  'use strict';
  const N=S.simSiteNet,esc=S.esc,icon=S.icon,own=(o,k)=>Object.hasOwn(o,k),cases=S.simSiteCases;
  const btn=(a,t,i,extra='')=>`<button type="button" class="st-btn" data-st="${a}" ${extra}>${i?icon(i):''}${t?'<span>'+t+'</span>':''}</button>`;
  const go=(to,t,i='')=>`<a class="st-btn" href="#${to}" data-go="${to}">${i?icon(i):''}<span>${esc(t)}</span></a>`;
  const isPin=x=>/^[scal]\d$/.test(x);
  const entry=id=>own(cases,id)?`<a class="btn primary sim-entry" style="grid-column:1/-1;justify-self:start" data-go="site.${id}" href="#site.${id}">${S.cubeIcon||icon('home')}Войти в мир</a>`:'';
  const inProgress={};
  S.simSite={entry};
  const move=(k,t,l)=>`<button type="button" class="st-btn" data-key="${k}" aria-label="${l}">${t}</button>`;
  function render(id){
    if(!own(cases,id))return '<div class="wrap">Комната не найдена. '+go('course','К курсу')+'</div>';
    const m=cases[id];
    return `<div class="sim sim-site">
      <header class="st-head">
        <a class="st-btn" data-go="lesson.${id}" href="#lesson.${id}" title="К уроку" aria-label="К уроку">${icon('back')}</a>
        <div class="st-title"><strong>${esc(m.title)}</strong><small>${esc(S.lessonIndex[id].title)}</small></div>
        ${btn('course','Курс','list','title="Курс и задания · U"')}
        ${go(S.simJourney.route(id),'Разбор','layers')}
      </header>
      <section class="st-field">
        <div class="st-stage">Загружаю комнату…</div>
        <div class="st-note" hidden></div>
        <div class="st-pad" aria-label="Ходьба">
          ${move('KeyW','↑','Идти вперёд')+move('KeyA','←','Влево')+move('KeyS','↓','Назад')+move('KeyD','→','Вправо')}
        </div><div class="st-posture">${move('ShiftLeft','Бег','Бежать')+move('Space','Прыжок','Прыгнуть')+move('KeyZ','Сесть','Присесть')}</div>
        <div class="st-status" hidden></div>
      </section>
      <div class="st-foot">
        <section class="st-brief" aria-live="polite"><div class="st-progress"><i></i></div><b></b><p></p></section>
        <div class="st-controls">
        ${btn('to-room','','home','title="В комнату · Esc" aria-label="В комнату"')}
        ${btn('undo','','refresh','title="Отменить · Ctrl + Z" aria-label="Отменить"')}
        ${btn('hint','Схема','cable','title="Соединения и режим · H"')}
        ${btn('line','Линия','gear','title="Сечение и защита · L"')}
        ${btn('quiz','Тест','target')}
        ${btn('approach','К столу','hand','title="Подойти к столу · F"')}
        ${btn('check','Проверить','check','title="Проверить · Enter"')}
        </div>
      </div>
      <dialog class="st-dialog"><div class="st-dhead"><b></b>${btn('close','','x','aria-label="Закрыть"')}</div><div class="st-body"></div></dialog>
    </div>`;
  }
  function mount(root,id){
    if(!own(cases,id))return;
    const m=cases[id],k=m.kind,plan=N.plan(k),relay=N.relay(k),lesson=S.lessonIndex[id];
    const $=q=>root.querySelector(q),el=$('.sim-site'),panel=$('.st-dialog'),body=$('.st-body'),host=$('.st-stage'),button=a=>$('button[data-st="'+a+'"]');
    const history=[],slot=S.simulation.slot,ui=inProgress[id]||{},valid=raw=>raw?.v===1;
    let input,unavailable=false;
    try{input=JSON.parse(localStorage.getItem(slot));if(input&&!valid(input))unavailable=true;}catch{unavailable=true;}
    let w=N.read(m,input?.sites?.[id])||{...N.fresh(k),cfg:N.initial(),advanced:false,gloves:false};
    let selected='',board=!!ui.board,live,timer=0,from=0,scene,dead=false,near=false;
    const ids=S.course.flatMap(module=>module.lessons.map(l=>l.id)).filter(i=>own(cases,i));
    const at=ids.indexOf(id),next=ids[at+1];
    const note=$('.st-note');
    const save=()=>{
      try{
        if(unavailable)throw Error();
        const raw=JSON.parse(localStorage.getItem(slot))||S.simulation.defaults();
        if(!valid(raw))throw Error();
        if(!raw.sites)raw.sites={};
        raw.sites[id]={...w,power:false};
        localStorage.setItem(slot,JSON.stringify(raw));
        input=raw;
      }catch{const msg=$('.st-status');msg.hidden=false;msg.textContent='Не удалось сохранить. Сборка доступна до выхода.';}
    };
    function info(t,s){
      $('.st-brief b').textContent=t;$('.st-brief p').textContent=s;
    }
    const lookup=x=>isPin(x)?N.label(m,x):x?.includes(':')?N.names(m,x.slice(-1)):
      ({toggle:m.control,aux:m.aux,power:w.power?'Выключить':'Включить'})[x]||'';
    const actionText=()=>w.placed.length<3?['Собери стенд',N.message(m,w,live)[1]]:
      !w.power?['Подключи модули','Выбирай гнёзда парами. Для проверки включи источник.']:['Испытай сборку','Меняй положения контактов и наблюдай за макетом.'];
    function paint(message){
      clearTimeout(timer);
      if(!w.power||!N.solve(k,w).signal)from=0;
      else from||=performance.now();
      live=N.assess(k,w,from?performance.now()-from:0);
      if(live.wait)timer=setTimeout(()=>{if(!dead)paint();},Math.max(30,2010-performance.now()+from));
      scene?.update(w,live,selected);
      if(live.lit&&live.correct&&!w.done){w.done=true;save();}
      const st=$('.st-progress i');
      st.style.width=(100*Math.min(1,(w.placed.length+Math.min(plan.length,w.links.length)+Number(live.correct&&live.lit))/(4+plan.length)))+'%';
      el.dataset.phase=!board?'walk':live.lit&&live.correct?'success':w.power&&live.fault?'error':'build';
      button('undo').disabled=!history.length;
      button('approach').querySelector('span').textContent=near?'Собрать':'К столу';
      if(!board){info(w.done?'Повторить опыт':near?'Верстак рядом':'Задание '+(at+1)+' из '+ids.length,m.story);return;}
      if(message){info(...message);return;}
      if(selected){
        info(lookup(selected),selected.startsWith('part:')?'Поставь модуль на место с его названием.':'Подключи другой конец или выбери то же гнездо для отмены.');return;
      }
      let line=w.advanced&&!live.lit&&!live.short?actionText():N.message(m,w,live);
      if(!w.advanced&&w.placed.length===3&&!w.power){
        const hint=live.correct?null:N.next(m,w);
        if(hint)line=[hint.remove?'Сверь перемычку':'Соедини гнёзда',hint.pair.map(p=>N.label(m,p)).join('  ↔  ')+(hint.remove?' · нажми на оба конца, чтобы снять':'')];
        else line=['Перемычки на месте','Нажми клавишу источника на левом модуле.'];
      }
      if(w.advanced&&live.lit)line=['Сигнал на выходе','Сними команду и проверь, отключается ли выход.'];
      info(...line);
    }
    function change(next){
      const backup=JSON.stringify(w);
      const error=next();
      if(error){paint(['Проверь действие',error]);return;}
      selected='';
      if(backup!==JSON.stringify(w)){
        history.push(backup);if(history.length>60)history.shift();save();
      }
      paint();
    }
    function blocked(){if(!w.power)return false;paint(['Источник включён','Чтобы изменить соединения, выключи источник на стенде.']);return true;}
    function join(a,b){
      selected='';
      if(blocked())return;
      if(!b){paint(['Мимо цели','Перетащи деталь или нажми по очереди на два места.']);return;}
      if(isPin(a)&&isPin(b)){
        if(a===b){paint();return;}
        change(()=>N.link(k,w,a,b));return;
      }
      const p=a.split(':')[1];
      if(p&&a==='part:'+p&&b==='slot:'+p&&!w.placed.includes(p)){
        change(()=>{w.placed.push(p);});return;
      }
      paint(['Другое место','Сверь название на рейке или выбери нужную клемму.']);
    }
    function choose(x){
      if(!x||selected===x){selected='';paint();return;}
      if(x==='power'||x==='toggle'||x==='aux'){
        if(x==='aux'&&relay){paint([m.aux,'Этим контактом управляет сигнал между гнёздами 3 и 4.']);return;}
        change(()=>{const q=x==='toggle'?'control':x;w[q]=!w[q];});return;
      }
      if(blocked())return;
      if(selected&&(!x.startsWith('part:')||isPin(x))){join(selected,x);return;}
      if(x.startsWith('slot:')){paint([lookup(x),'Сначала возьми модуль из нижнего лотка.']);return;}
      selected=x;paint();
    }
    function mode(b){
      board=b;selected='';el.classList.toggle('is-board',b);
      for(const a of ['to-room','undo','hint','line','check'])button(a).hidden=!b;
      button('approach').hidden=b;
      scene?.setMode(b?'bench':'walk');paint();
    }
    function tip(key,x,y){
      note.hidden=!key;if(!key)return;
      note.textContent=lookup(key);note.style.left=Math.min(host.clientWidth-88,Math.max(88,x))+'px';note.style.top=Math.max(2,y-54)+'px';
    }
    function back(){if(panel.open)panel.close();}
    function show(key,t,html){
      panel.dataset.page=key;$('.st-dhead b').textContent=t;body.innerHTML=html;body.scrollTop=0;
      if(!panel.open)panel.showModal();
    }
    function links(){
      const entire=ids.map((n,i)=>`<a class="st-row" data-go="site.${n}" href="#site.${n}" ${n===id?'aria-current="true"':''}><span>${i+1}</span><div><b>${esc(S.lessonIndex[n].title)}</b><small>${esc(cases[n].title)}</small></div>${icon(input?.sites?.[n]?.done?'check':'next')}</a>`).join('');
      show('course','Курс и задания',`<div class="st-line">${go('course.'+(S.course.find(o=>o.lessons.some(l=>l.id===id))?.track||'shchit'),'Раздел курса','book')}${next?go('site.'+next,'Дальше','next'):''}</div>
        <input type="search" placeholder="Найти урок или комнату" class="inp" aria-label="Поиск по курсу">
        <nav>${entire}</nav><p hidden>Совпадений нет.</p>`);
      const search=body.querySelector('input'),rows=Array.from(body.querySelectorAll('.st-row'));
      search.oninput=()=>{
        let any=false;
        for(const row of rows){row.hidden=!row.textContent.toLowerCase().includes(search.value.trim().toLowerCase());any||=!row.hidden;}
        body.querySelector('p').hidden=any;
      };
      if(at>4)body.querySelector('nav').scrollTop=Math.max(0,rows[at].offsetTop-58);
    }
    function scheme(){
      const wires=plan.map(([a,b])=>{
        const found=w.links.some(t=>t.includes(a)&&t.includes(b));
        return `<div class="st-pair"><span>${esc(lookup(a))}</span>${found?icon('check'):'↔'}<span>${esc(lookup(b))}</span></div>`;
      }).join('');
      show('hint','Сборка',`<div class="st-line">${btn('easy','Мастер','', 'aria-pressed="'+!w.advanced+'"')}${btn('hard','Гигамастер','','aria-pressed="'+w.advanced+'"')}</div>
       <p>${esc(m.story)}</p>${w.advanced?'<b>Самостоятельно</b><p>Собери цепь по назначению модулей. Подсказки по гнёздам отключены.</p>':wires}
       <small>Номера относятся только к учебному стенду. Перемычки запускают опыт в модели.</small>
       <div class="st-line">${btn('gloves',w.gloves?'Снять перчатки':'Надеть перчатки','shield')}${btn('reset','Сначала','refresh')}</div>`);
    }
    const labels={section:'Сечение, мм²',rating:'Автомат, А',demand:'Ток нагрузки, А',method:'Прокладка',pipe:'Условия для трубы',joint:'Соединение',escape:'Путь выхода'};
    const optionText=(a,v)=>a==='rating'&&v<=0?(v?'Отказ':'Нет'):a==='method'?({A2:'A2 · В стене',B2:'B2 · Труба',C:'C · На стене'})[v]:
      ({known:'Для задачи свойства проверены',unknown:'Свойства неизвестны',smoke:'Много дыма при горении',spread:'Распространяет горение',single:'Одна жила',two:'Две жилы, нет паспорта',loose:'Ослабленный зажим',true:'На выходе',false:'В стороне'})[v]||String(v).replace('.',',');
    function sample(){
      const {section,rating,demand,method}=w.cfg;
      const r=2.9*Math.sqrt(section);
      return `<svg viewBox="0 0 320 78" role="img" aria-label="Образец жилы и параметры линии">
       <rect width="320" height="78" rx="9" fill="#eaf0f6"/>
       <circle cx="41" cy="39" r="31" fill="#324451"/><circle cx="41" cy="39" r="26.5" fill="#e0e6ea"/>
       ${[[31,32,'#675047'],[52,32,'#147ba1'],[41,50,'#2d8756']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="10.25" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r}" fill="#d48643" stroke="#ffe0ad"/>`).join('')}
       <text x="88" y="31" font-size="18" font-weight="700" fill="#1d354b">${String(section).replace('.',',')} мм² · ${method} · ${demand} А</text>
       <text x="88" y="55" font-size="14" fill="#344c62">${rating===0?'Без автомата':rating<0?'Защита отказала':'Автомат '+rating+' А'}</text></svg>`;
    }
    function configure(){
      const options=N.options();
      show('line','Линия питания',`<div class="st-wire-example">${sample()}</div>
        <div class="st-options">${Object.entries(options).map(([a,list])=>`<label ${a==='pipe'&&w.cfg.method==='C'?'hidden':''}>${labels[a]}<select class="inp" data-config="${a}">${list.map((v,i)=>'<option value="'+i+'" '+(v===w.cfg[a]?'selected':'')+'>'+esc(optionText(a,v))+'</option>').join('')}</select></label>`).join('')}</div>
        <small>Медь, две нагруженные жилы, ПВХ. Показан условный разрез линии. Токи взяты из таблицы В.52.2.</small>
        <div class="st-line">${btn('close','К стенду','back')}${btn('check','Проверить','check')}</div>`);
    }
    function report(){
      const r=N.review(w.cfg),v=w.power?live:N.assess(k,{...w,power:true});
      const [t,s]=N.message(m,{...w,power:true},v);
      const heading=r.severity===3?'Серьёзное замечание':r.severity?'Есть замечания':r.unknown?'Нужны данные':'По проверенным условиям замечаний нет';
      show('check','Проверка',`<small>${w.power?'Текущее состояние':'Прогноз включения'}</small><h2>${esc(t)}</h2><p>${esc(s)}</p>
      ${!v.correct?'<p><b>Пример другой проверки</b><br>'+esc(m.fault)+'</p>':''}
      <hr><small>Линия питания</small><h3>${heading}</h3>
      <p>Нагрузка ${w.cfg.demand} А · ${w.cfg.section.toLocaleString('ru')} мм² · допустимый ток по таблице ${r.iz.toLocaleString('ru')} А</p>
      ${r.findings.map(f=>'<p class="st-alert"><b>'+(f.severity===null?'Нужен паспорт':f.severity===3?'Высокая тяжесть':'Замечание')+'</b><br>'+esc(f.text)+'</p>').join('')}
      <small>Условная тяжесть последствий. Вероятность аварии не рассчитывается. Вывод ограничен учебной моделью. Реальная установка требует отдельной проверки.</small>
      <div class="st-line">${btn('line','Линия','gear')}${v.correct&&w.done?btn('quiz','Тест','target'):btn('close','Исправить','back')}</div>`);
    }
    function quiz(){
      show('quiz','Тест по уроку','<h3>'+esc(lesson.title)+'</h3>'+S.quizHTML(lesson.quiz,id)+
        '<div class="st-line">'+btn('course','Все занятия','list')+(next?go('site.'+next,'Дальше','next'):'')+'</div>');
      S.mountQuiz(body,lesson.quiz,id,(s,t)=>{if(s*2>=t)S.store.markDone(id);});
    }
    function act(a){
      switch(a){
        case 'close':back();break;
        case 'approach':mode(true);break;
        case 'to-room':mode(false);break;
        case 'hint':scheme();break;
        case 'line':configure();break;
        case 'check':report();break;
        case 'quiz':quiz();break;
        case 'course':links();break;
        case 'easy':case 'hard':w.advanced=a==='hard';save();paint();scheme();break;
        case 'gloves':w.gloves=!w.gloves;save();paint();back();break;
        case 'reset':back();change(()=>{w={...w,...N.fresh(k),done:w.done};});break;
        case 'undo':if(history.length){
          const done=w.done;w=JSON.parse(history.pop());w.done||=done;w.power=false;selected='';save();paint();
        }break;
      }
    }
    const io={choose,join,tip,near:v=>{near=v;paint();},approach:()=>mode(true),inspect:()=>S.go(S.simJourney.route(id))};
    const abort=new AbortController();
    const on=(t,e,f)=>t.addEventListener(e,f,{signal:abort.signal});
    on(panel,'click',e=>{if(e.target===panel)back();});
    on(el,'change',e=>{
      const a=e.target.dataset.config;
      if(!a)return;
      const val=N.options()[a][Number(e.target.value)];
      change(()=>{w.cfg[a]=val;});
      body.querySelector('.st-wire-example').innerHTML=sample();
      if(a==='method')body.querySelector('[data-config="pipe"]').parentNode.hidden=val==='C';
    });
    on(el,'click',e=>{const b=e.target.closest('[data-st]');if(b)act(b.dataset.st);});
    on(el,'pointerdown',e=>{const b=e.target.closest('[data-key]');if(b){b.setPointerCapture(e.pointerId);scene?.key(b.dataset.key,true);}});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(el,ev,e=>{
      const b=e.target.closest('[data-key]');if(b)scene?.key(b.dataset.key,false);
    });
    on(window,'keydown',e=>{
      if(panel.open||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return;
      if(e.code==='Escape'){
        if(selected){selected='';paint();}else if(board)mode(false);else S.go('lesson.'+id);
        e.preventDefault();return;
      }
      const a=e.ctrlKey&&e.code==='KeyZ'?'undo':({KeyF:'approach',KeyU:'course',KeyH:'hint',KeyL:'line',Enter:'check'})[e.code];
      if(a&&!button(a)?.hidden&&!e.repeat&&!(e.code==='Enter'&&e.target.closest('button,a'))){e.preventDefault();act(a);return;}
      if(!board&&!e.ctrlKey&&/^(Key[WASDZ]|ShiftLeft|ShiftRight|Arrow\w+|Space|ControlLeft)$/.test(e.code)){
        e.preventDefault();scene?.key(e.code,true);
      }
    });
    on(window,'keyup',e=>scene?.key(e.code,false));
    mode(board);
    Promise.all([S.loadThree(),S.trainingTools.ready(id)]).then(([T])=>{
      if(dead)return;
      scene=S.simSiteView(T,host,id,m,io);scene.resume(ui.pose);S.simSite.targets=scene.targets;
      mode(board);
    }).catch(err=>{
      if(dead)return;console.error(err);host.textContent='Не удалось загрузить 3D. Открой разбор или повтори вход в комнату.';
    });
    S.cleanup.push(()=>{
      dead=true;abort.abort();clearTimeout(timer);delete S.simSite.targets;
      if(scene)inProgress[id]={board,pose:scene.pose()};
      scene?.dispose();back();
    });
  }
  S.view('site',{tab:'practice',parent:'course',render,mount});
})(window.SHK);
