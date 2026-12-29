/* Одно состояние проекта для доски, схемы и проверок. Редактор открывает копию. */
(function(){
  'use strict';
  const S=window.SHK, W=S.studio, E=S.engine, esc=S.esc, ic=S.icon;
  const n=(v,d=1)=>S.fmt(v,d);
  const button=(attr,label,icon='',cls='')=>`<button type="button" class="btn ${cls}" ${attr}>${icon?ic(icon):''}${label}</button>`;
  const tplKey='shk:line-templates:1';
  const copy=x=>JSON.parse(JSON.stringify(x));
  // Читаем только поля известной конфигурации. Чужих id и разметки в проект не переносим.
  function template(l) {
    if(!l || !Object.hasOwn(E.KINDS,l.kind) || typeof l.name!=='string') return null;
    const out=E.newLine(l.kind);
    const choose=(x,options,fallback='auto')=>options.includes(x)?x:fallback;
    out.name=l.name.trim().slice(0,120) || E.KINDS[l.kind].name;
    for(const k of ['len','p'])if(Number.isFinite(l[k]) && l[k]>=0)out[k]=l[k];
    out.room=choose(l.room,Object.keys(E.ROOMS),out.room);
    out.phase=choose(l.phase,['L1','L2','L3']);
    out.ph=choose(l.ph,[1,3],out.ph);
    out.rcd=choose(l.rcd,['yes','no']);
    out.method=choose(l.method,Object.keys(S.K.methods),'B2');
    out.factor=Number.isFinite(l.factor)?S.clamp(l.factor,.01,1):1;
    out.sec=choose(l.sec,[1.5,2.5,4,6,10,16,25,35]);
    const d=l.dev||{};
    out.dev={type:choose(d.type,['mcb','rcbo']),in:choose(d.in,S.K.mcb),curve:choose(d.curve,['B','C','D']),ma:choose(d.ma,[10,30,100]),rt:choose(d.rt,['AC','A'])};
    delete out.id;
    return out;
  }
  function templates(){
    try {const a=JSON.parse(localStorage.getItem(tplKey));return Array.isArray(a)?a.slice(0,100).map(template).filter(Boolean):[];}
    catch {return [];}
  }
  function saveTemplates(list) {
    try {localStorage.setItem(tplKey,JSON.stringify(list));return true;}
    catch {S.toast('Не удалось записать шаблон. Проверь место в браузере.');return false;}
  }
  function storeTemplate(l){
    const t=template(l), list=templates();
    if(!t)return;
    const i=list.findIndex(x=>x.name===t.name);
    if(i<0 && list.length>=100){S.toast('Сохранено 100 шаблонов. Удали ненужный.');return;}
    const old=list[i];
    if(old)list[i]=t;else list.unshift(t);
    if(!saveTemplates(list))return;
    S.toast(old?'Шаблон обновлён':'Сохранено в «Мои линии»',{label:'Отменить',run:()=>{
      const current=templates(), idx=current.findIndex(x=>JSON.stringify(x)===JSON.stringify(t));
      if(idx>=0){current.splice(idx,1,...(old?[old]:[]));saveTemplates(current);}
    }});
  }
  function catalogue(api,edit,query=''){
    const saved=templates();
    const groups=[
      ...(saved.length?[['Мои линии',saved.map((t,i)=>({name:t.name,kind:t.kind,i}))]]:[]),
      ...E.KIND_GROUPS.map(([title,keys])=>[title,keys.filter(k=>k!=='custom').map(k=>({name:E.KINDS[k].name,kind:k}))])
    ];
    const body=S.sheet('Добавить линию',`<div class="gs-find"><input type="search" class="inp" data-lookup value="${esc(query)}" placeholder="Например, свет или насос" aria-label="Поиск линии">${button('data-k="custom"','Своя линия','plus','primary')}</div>
      <div class="gs-catalog">${groups.map(([title,items])=>`<section><h3>${title}</h3><div>${items.map(({name,kind,i})=>`<div class="gs-pick">
        <button type="button" ${i==null?`data-k="${kind}"`:`data-saved-line="${i}"`}>${ic(E.KINDS[kind].icon)}<span>${esc(name)}${i==null?'':`<small>${n(saved[i].p,2)} кВт · ${n(saved[i].len)} м</small>`}</span></button>
        ${i==null?'':`<button class="icon-btn" type="button" data-remove-saved="${i}" aria-label="Удалить шаблон ${esc(name)}">${ic('trash')}</button>`}</div>`).join('')}</div></section>`).join('')}</div>
      <p class="muted" data-missing hidden>Нет совпадений. Выбери «Своя линия», чтобы задать параметры.</p>`);
    body.closest('.sheet').classList.add('gs-library');
    const input=body.querySelector('[data-lookup]');
    const filter=()=>{
      const norm=s=>s.toLowerCase().replace(/ё/g,'е').replace(/освещени[ея]/g,'свет освещение').replace(/наружн[а-я]*/g,'уличное');
      const words=norm(input.value).trim().split(/\s+/);
      for(const row of body.querySelectorAll('.gs-pick')){
        const name=norm(row.closest('section').querySelector('h3').textContent+' '+row.textContent);
        row.hidden=words.some(w=>!name.includes(w));
      }
      for(const group of body.querySelectorAll('.gs-catalog section'))group.hidden=!group.querySelector('.gs-pick:not([hidden])');
      body.querySelector('[data-missing]').hidden=!!body.querySelector('.gs-pick:not([hidden])');
    };
    input.oninput=filter;filter();
    if(window.innerWidth>760)input.focus();
    body.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-remove-saved')){
        const idx=+b.dataset.removeSaved, old=saved.splice(idx,1)[0];
        if(!saveTemplates(saved)){saved.splice(idx,0,old);return;}
        catalogue(api,edit,input.value);
        S.toast('Шаблон удалён',{label:'Вернуть',run:()=>{
          const list=templates();
          if(list.some(x=>x.name===old.name)||list.length>=100)return;
          list.splice(idx,0,old);
          if(saveTemplates(list)&&document.querySelector('.gs-library'))catalogue(api,edit);
        }});return;
      }
      const l=b.hasAttribute('data-saved-line')?{...copy(saved[+b.dataset.savedLine]),id:E.uid()}:E.newLine(b.dataset.k);
      if(!l)return;
      const cfg=api.state.cfg;
      if(cfg.lines.length>=256){S.toast('В одном проекте можно сохранить до 256 линий.');return;}
      if(l.kind==='custom' && b.dataset.k==='custom' && input.value.trim())l.name=input.value.trim().slice(0,120);
      if(cfg.phases!==3)l.phase='auto';
      cfg.lines.push(l);S.closeSheet();api.changed();api.drawPane();edit(l.id,true);
    };
  }
  // Динамическая миниатюра построена тем же алгоритмом, что и рабочая раскладка.
  function sizeSheet(api){
    const c=api.state.cfg;
    let width=c.railWidth||'auto',reserve=c.reserve;
    const body=S.sheet('Размер щита',`<section class="gs-size">
      <div data-size-picture></div>
      <div><h3>Мест на одной рейке</h3><div class="seg">${['auto',12,18,24].map(w=>`<button type="button" data-width="${w}">${w==='auto'?'Авто':w}</button>`).join('')}</div>
      <label for="gsReserve">Запас мест <output></output></label>
      <input id="gsReserve" type="range" min="0" max="60" step="1" value="${reserve}">
      <p class="muted">Число реек зависит от состава щита и запаса. Смена размера может изменить ручную раскладку.</p>
      </div></section><div class="gs-bottom">${button('data-close','Отмена')}${button('data-use-size','Применить','','primary')}</div>`);
    const draw=()=>{
      body.querySelectorAll('[data-width]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.width===String(width))));
      body.querySelector('output').textContent=reserve+' %';
      const r=E.build({...c,railWidth:width,reserve});
      body.querySelector('[data-size-picture]').innerHTML=`<b>${r.layout.rails} × ${r.layout.W} мод.</b>${S.renderPanel(r)}<p>Свободно ${n(r.layout.free)} из ${r.enclosure.modules} мест</p>`;
    };
    body.querySelector('#gsReserve').oninput=e=>{reserve=Number(e.target.value);draw();};
    body.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.width){width=+b.dataset.width||'auto';draw();}
      if(b.hasAttribute('data-use-size')){c.railWidth=width;c.reserve=reserve;S.closeSheet();api.changed();api.drawPane();}
    };draw();
  }

  W.tour=(editor=false)=>{
    // Вся демонстрация использует отдельный экземпляр модели.
    const demo={...E.defaultCfg(),railWidth:12,name:'Учебный пример',lines:[E.newLine('light','Свет в доме')]};
    const lamp=E.newLine('light-out','Свет во дворе');
    const slides=[
      ['Конструктор считает по линиям','Укажи ввод по проекту и добавь потребителей. Попробуй добавить во двор вторую линию.'],
      ['Найди аппарат своей линии','Нажми на название. На щите останутся выделены аппарат и его соединения. Карандаш открывает мощность, длину кабеля и защиту.'],
      ['Схема обновляется сама','Измени мощность освещения. Внизу схемы изменятся мощность и ток. Перенос аппарата на соседнее место сам по себе не меняет электрическую связь.'],
      ['Редактор нужен для ручной сборки','Кнопка «Редактор» откроет отдельную копию. В ней можно тянуть аппарат за корпус. Попробуй сдвинуть крайний аппарат по рейке.'],
      ['Как провести провод в редакторе','Выбери инструмент «Провод» и отметь две клеммы на чертеже. Esc отменяет начатый провод. Ctrl+Z отменяет последнее действие. Это только управление макетом.']
    ];
    let i=editor?3:0, added=editor, which=0, moved=false, wire=0;
    const body=S.sheet('Конструктор и редактор','');
    body.closest('.sheet').classList.add('gs-tutorial');
    const draw=()=>{
      demo.lines=added||i?[demo.lines[0],lamp]:[demo.lines[0]];
      delete demo.railPlan;
      let R=E.build(demo);
      const dev=R.lines.at(-1).dev;
      if(i===3&&moved){demo.railPlan=W.position(R,dev.id,dev.rail,dev.x+3);R=E.build(demo);}
      const l=R.lines.at(-1);
      const visual=i===4?`<div class="gs-pins"><svg viewBox="0 0 320 144" role="img" aria-label="Демонстрационные контакты в редакторе">
        <path stroke="#b8c5d0" stroke-width="36" d="M0 64H320"/><path stroke="#e9eef4" stroke-width="26" d="M0 64H320"/>
        ${[80,240].map((x,j)=>`<rect x="${x-34}" y="14" width="68" height="98" fill="#e1e9ee" stroke="#8597a8" rx="6"/><path d="M${x-34} 31h68m-68 62h68" stroke="#92a5b4"/><text x="${x}" y="133" font-size="14" text-anchor="middle" fill="#25394e">Точка ${j+1}</text>`).join('')}
        ${wire===2?'<path d="M80 63V18Q80 8 90 8H230Q240 8 240 18V63" stroke="#0c6887" stroke-width="6" fill="none"/>':''}</svg>
        ${[0,1].map(j=>`<button type="button" aria-label="Точка ${j+1}" aria-pressed="${wire>j}" data-pin-demo="${j}">${j+1}</button>`).join('')}</div>`:i===2?S.renderSingleLine(R):S.renderPanel(R);
      body.innerHTML=`<section class="gs-play"><div class="gs-slide" data-slide="${i}">${visual}</div><div>
        <span class="muted">${i+1} из ${slides.length} · Тренировка без сохранения</span>
        <h2>${slides[i][0]}</h2><p>${slides[i][1]}</p>
        <div class="gs-do">${[
          button('data-demo-add',added?'Убрать уличный свет':'Уличное освещение',added?'minus':'plus'),
          R.lines.map((l,j)=>button(`data-choose="${j}" aria-pressed="${which===j}"`,esc(l.name),'lamp')).join(''),
          `<label for="gsWatt">Свет во дворе · <output>${n(l.p*1000,0)} Вт · ${n(l.I,2)} А</output></label><input id="gsWatt" type="range" min="100" max="1200" step="50" value="${Math.round(l.p*1000)}">`,
          button('data-move-demo',moved?'Вернуть на место':'Сдвинуть '+esc(dev.id),moved?'prev':'next'),
          wire===2?button('data-reset-demo','Отменить провод','back'):`<b>Нажми точку ${wire+1} на рисунке</b>`
        ][i]}</div>
        <p class="gs-note">${[
          added?'Для второй линии появился ещё один аппарат.':'В твоём проекте состав щита может отличаться.',
          'Аппарат '+esc(R.lines[which]?.devId)+' · '+esc(R.lines[which]?.name),
          'Вкладка «Проверки» покажет замечания по новой нагрузке.',
          'Изменения ручной копии не возвращаются в конструктор. Сохрани её отдельно.',
          'В реальном щите сверяют назначение клемм с паспортом конкретного аппарата.'
        ][i]}</p></div></section>
        <div class="gs-bottom">${button('data-prev-demo'+(!i?' disabled':''),'Назад','prev')}${i<slides.length-1?button('data-next-demo','Дальше','next','primary'):button('data-close','Готово','check','primary')}</div>`;
      if(i===1||i===3){
        const id=i===1?R.lines[which].devId:l.devId;
        S.panelHighlight(body,{devs:[id],wires:R.wires.filter(w=>w.from.dev===id||w.to.dev===id).map(w=>w.id)});
      }
      const range=body.querySelector('#gsWatt');
      if(range)range.oninput=()=>{
        lamp.p=Number(range.value)/1000;
        const r=E.build(demo);
        body.querySelector('.gs-slide').innerHTML=S.renderSingleLine(r);
        body.querySelector('output').textContent=range.value+' Вт · '+n(r.lines.at(-1).I,2)+' А';
      };
    };
    body.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||b.hasAttribute('data-close'))return;
      const key=b.getAttributeNames().find(k=>k.startsWith('data-'));
      if(b.hasAttribute('data-next-demo'))i++;
      if(b.hasAttribute('data-prev-demo'))i--;
      if(b.hasAttribute('data-demo-add'))added=!added;
      if(b.hasAttribute('data-choose'))which=Number(b.dataset.choose);
      if(b.hasAttribute('data-move-demo'))moved=!moved;
      if(b.hasAttribute('data-reset-demo'))wire=0;
      if(Number(b.dataset.pinDemo)===wire)wire++;
      draw();
      const f=wire===1&&i===4?'[data-pin-demo="1"]':i===4&&wire===2?'[data-reset-demo]':key==='data-choose'?`[data-choose="${which}"]`:`[${key}]`;
      (body.querySelector(f+':not(:disabled)')||body.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
    };
    draw();
  };

  function checks(pane,R,index,update){
    const problems=R.checks.filter(t=>t.level==='err'||t.level==='warn');
    index=Math.min(Math.max(0,index),Math.max(0,problems.length-1));
    const issue=problems[index], text=issue?.text||'';
    const linked=R.lines.filter(l=>text.startsWith('«'+l.name+'»')||new RegExp('^'+l.devId+'(?: |$)').test(text));
    const l=linked.length===1?linked[0]:null;
    const cabinet=text.startsWith('Корпус');
    const phase=/^L[123] |фазам|одновременн|Оценка спроса/.test(text);
    const err=issue?.level==='err';
    const title=!issue?'В расчёте нет замечаний':l?l.name:cabinet?'Запас мест в корпусе':phase?'Нагрузка на ввод':/утечки/.test(text)?'Утечка группы':R.lines.length?'Условия проекта':'Пока нет линий';
    const tip=phase?'Чёрточка на шкале показывает лимит. Открой пробную нагрузку и включи только те линии, которыми будешь пользоваться одновременно. Проба не меняет исходный расчёт.':l?'Открой параметры линии. Сверь исходные данные с проектом и паспортом оборудования.':'';
    const bar=(label,value,unit,limit,max)=>`<div class="gs-bar"><span>${label}</span><b>${n(value,2)} ${unit} <small>из ${n(limit,2)} ${unit}</small></b><div><i style="width:${Math.min(100,100*value/max)}%" class="${value>limit?'above':''}"></i><em style="left:${Math.min(100,100*limit/max)}%"></em></div></div>`;
    const visual=phase?`<div>${bar('Оценка спроса',R.totals.Pcalc,'кВт',R.cfg.kw,Math.max(R.totals.Pcalc,R.cfg.kw))}${Object.entries(R.phaseCurrent).slice(0,R.three?3:1).map(([k,a])=>bar(k,a,'А',R.totals.inRating,Math.max(a,R.totals.inRating))).join('')}</div>`:cabinet?S.renderPanel(R):l?`<div class="gs-target">${S.devCard(l.dev)}<b>${esc(l.devId)}</b></div>`:S.renderPanel(R);
    pane.innerHTML=`<div class="gs-review">
      <div class="gs-review-title"><h2>Проверки щита</h2>${R.lines.length?button('data-review-photo','Сверить с фото или PDF','upload'):''}</div>
      <section class="gs-current ${err?'gs-error':''}"><div class="gs-evidence">${visual}</div><div aria-live="polite">
        <strong>${issue?(err?'Ошибка':'Проверь')+' · '+(index+1)+' из '+problems.length:'Расчёт выполнен'}</strong>
        <h3>${esc(title)}</h3>
        <p>${esc(text || 'Учебная модель охватывает часть условий. Для монтажа нужны проект, измерения и проверка специалистом.')}</p>
        ${tip?`<p class="gs-source">${tip}</p>`:''}
        ${issue?.ref?`<p class="gs-source">${esc(issue.ref)}</p>`:''}
        <div class="gs-review-actions">${!R.lines.length?button('data-add','Добавить линию','plus'):!issue?button('data-goto="panel"','К щиту','back'):l?button(`data-edit="${esc(l.id)}"`,'Параметры линии','edit'):cabinet?button('data-cabinet','Размер щита','panel'):phase?button('data-goto="panel"','Пробная нагрузка','panel'):button('data-goto="input"','Параметры ввода','gear')}
        ${issue&&!l&&!cabinet?button('data-goto="lines"','Все линии','list'):''}</div>
      </div></section>
      ${problems.length>1?`<div class="gs-bottom">${button(`data-step-review="-1" ${!index?'disabled':''}`,'Назад','prev')}<span>${index+1} / ${problems.length}</span>${button(`data-step-review="1" ${index===problems.length-1?'disabled':''}`,'Дальше','next','primary')}</div>`:''}
      <details class="acc"><summary>Все замечания и результаты расчёта</summary><div class="in">${W.report(R.checks,R.notes)}</div></details>
      <details class="acc"><summary>Защита линий и селективность</summary><div class="in">${W.audit(R)}</div></details>
      <div class="gs-review-actions">${button('data-send','Подготовить разбор','send')}${S.ai?.state==='ready'?button('data-quick-review','Быстрая проверка ИИ','sparkle'):''}</div>
      <div data-revout></div>
    </div>`;
    W.labelTables(pane);
    pane.querySelectorAll('[data-step-review]').forEach(b=>b.onclick=()=>update(index+Number(b.dataset.stepReview)));
    const photo=pane.querySelector('[data-review-photo]');if(photo)photo.onclick=()=>W.compare(R);
    const ai=pane.querySelector('[data-quick-review]');if(ai)ai.onclick=()=>S.ai.review(R,pane);
  }

  function annotate(box,R){
    const svg=box.querySelector('.zin svg'), text=[...svg.querySelectorAll('text')];
    const tags=R.lines.map(l=>({l,node:text.find(t=>t.textContent.trim()===l.devId)})).filter(x=>x.node);
    const marks=new Map(), create=tag=>document.createElementNS(svg.namespaceURI,tag);
    tags.forEach(({l,node})=>{
      const x=+node.getAttribute('x'), y=+node.getAttribute('y');
      const mark=create('rect');mark.setAttribute('x',x-28);mark.setAttribute('y',Math.max(0,y-164));
      mark.setAttribute('width',56);mark.setAttribute('height',svg.viewBox.baseVal.height-Math.max(0,y-164));
      mark.setAttribute('rx',5);mark.setAttribute('class','gs-stripe');
      mark.setAttribute('aria-hidden','true');
      svg.appendChild(mark);marks.set(l.id,mark);
    });
    let first=true;
    return selected=>{
      if(first&&selected&&box.clientWidth<600){
        first=false;
        const zoom=box.querySelector('[data-z="+"]');
        for(let i=0;i<4&&svg.getBoundingClientRect().width/svg.viewBox.baseVal.width<1.10;i++)zoom.click();
      }
      for(const [id,mark] of marks){
        const hit=id===selected;
        mark.classList.toggle('on',hit);
        if(hit){
          const a=mark.getBoundingClientRect(),b=box.getBoundingClientRect();
          box.scrollLeft+=(a.x+a.width/2)-(b.x+b.width/2);
          if(a.top<b.top+40||a.bottom>b.bottom)box.scrollTop+=a.top-b.top-48;
        }
      }
    };
  }
  function board(pane,R,api,view,retained){
    const {state,enabled,changed,drawPane}=api, cfg=state.cfg;
    const scheme=state.pane==='scheme';
    const oldList=pane.querySelector('.st-circuits')?.scrollTop||0;
    const opts={edit:true,enabled,view,move:(plan,camera)=>{cfg.railPlan=plan;changed();drawPane(camera);}};
    W.board(pane,R,S.renderPanel(R),opts);
    const q=s=>pane.querySelector(s), left=q('.st-visual'), right=q('.st-load');
    const info=q('[data-info]');
    const head=left.querySelector('.st-head');
    const size=`<button type="button" class="btn gs-cabinet" data-cabinet aria-label="Изменить размер щита">${ic('panel')}<span>${R.layout.rails} × ${R.layout.W}<small> мод.</small></span>${ic('edit')}</button>`;
    head.querySelector('b').outerHTML=size;
    const ed=head.querySelector('[data-toeditor]');
    ed.title=R.blocked?'Исправь ошибки во вкладке «Проверки»':'Открыть отдельную копию для ручной сборки';
    ed.innerHTML=ic('edit')+'Редактор';
    const tools=q('.st-tools');
    const datum=`<span class="gs-balance">${R.three?'3 фазы':'1 фаза'} · ${n(R.cfg.kw)} кВт · свободно ${n(R.layout.free)} мест</span>`;
    if(!scheme){
      left.insertBefore(tools,info);
      tools.insertAdjacentHTML('beforeend',datum);
      info.insertAdjacentHTML('afterend',`<p class="gs-drag">Нажми линию, чтобы проследить провода. Аппараты можно двигать мышью, касанием или стрелками.</p>`);
      info.classList.add('gs-selection');
    }else{
      q('.st-glass').hidden=true;
      const sl=S.renderSingleLine(R);
      head.insertAdjacentHTML('afterend',`<div class="gs-scheme">${S.zoomBox(sl)}</div>`);
      const box=q('.gs-scheme .svgbox');
      S.enhance(box.parentNode);
      const select=annotate(box,R);
      q('.studio').addEventListener('click',e=>{
        if(e.target.closest('.st-focus,[data-cancel-focus]'))select(q('.st-focus[aria-pressed="true"]')?.closest('[data-id]').dataset.id);
      });
      info.classList.add('gs-selection');
      info.insertAdjacentHTML('afterend','<p class="gs-drag">Схема пересчитывается при изменении линий. Нажми название линии, чтобы выделить столбец.</p>');
    }
    const add=q('[data-add]'),choose=add.parentElement;
    add.className='btn primary';add.innerHTML=ic('plus')+'Добавить линию';
    choose.className='gs-add';choose.replaceChildren(add);
    add.insertAdjacentHTML('afterend',button('data-import','Из таблицы','upload'));
    right.prepend(choose);
    const load=q('[data-meter]'),power=load.previousElementSibling;
    power.querySelector('h2').textContent='Пробная нагрузка';
    const note=right.querySelector('p');
    note.textContent='Включай линии по очереди. Здесь показана сумма токов без пусковых бросков.';
    right.append(power,load,note);
    if(scheme)right.append(info);
    if(state.pane==='lines')power.hidden=load.hidden=note.hidden=true;
    const rows=[...q('.st-circuits').children];
    for(const row of rows){
      const l=R.lines.find(x=>x.id===row.dataset.id);
      if(!l)continue;
      if(state.pane==='lines'){
        row.classList.add('line-item');
        row.querySelector('small').insertAdjacentHTML('beforeend',` · ${n(l.len)} м<br>${esc(l.cableStatus||l.cores+' × '+n(l.s)+' мм²')}${l.rcd?' · '+l.ma+' мА':''}`);
        row.querySelector('.st-switch').hidden=true;
      }
      const f=row.querySelector('.st-focus');
      f.title='Показать '+l.devId+(scheme?' на схеме':' на щите');
      f.querySelector('span').insertAdjacentHTML('afterbegin',ic(l.k.icon));
      const mark=R.checks.find(c=>c.level!=='ok'&&c.text.startsWith('«'+l.name+'»'));
      if(mark){row.classList.add('gs-problem');row.querySelector('small').insertAdjacentHTML('beforeend',' · Проверь');}
      if(!l.name)f.querySelector('b').textContent='Без названия';
    }
    q('.st-circuits').scrollTop=oldList;
    const studio=q('.studio');
    if(retained.id && retained.mode===scheme){
      const active=rows.find(x=>x.dataset.id===retained.id);
      if(active)active.querySelector('.st-focus').click();
    }
    studio.addEventListener('click',e=>{
      retained.id=q('.st-focus[aria-pressed="true"]')?.closest('[data-id]').dataset.id;
      retained.mode=scheme;
      const selected=info.querySelector('.st-inspector .st-head');
      if(retained.id && selected && !selected.querySelector('[data-edit]')){
        selected.querySelector('[data-cancel-focus]').insertAdjacentHTML('beforebegin',button(`data-edit="${esc(retained.id)}" aria-label="Изменить выбранную линию"`,'','edit'));
      }
      if(retained.id && e.isTrusted && e.target.closest('.st-focus') && window.innerWidth<950){
        (scheme?q('.gs-scheme'):left).scrollIntoView({block:'start'});
      }
    });
    if(!scheme)retained.camera=opts.camera;
    if(!cfg.lines.length){
      right.querySelector('.st-circuits').innerHTML=`<div class="gs-empty">${ic('lamp')}<b>Добавь первую линию</b><p>Например, освещение. На щите появится аппарат линии.</p></div>`;
      power.hidden=load.hidden=note.hidden=true;
    }
  }

  W.guide=(root,api)=>{
    const q=s=>root.querySelector(s), bench=q('.bench'), pane=q('#bPane');
    const {state,drawPane,changed,output,openLine}=api;
    let reviewIndex=0;
    const retained={};
    document.body.classList.add('gs-active');
    S.cleanup.push(()=>document.body.classList.remove('gs-active'));
    bench.classList.add('gs');
    const bar=q('.bench-bar'),title=q('.bench-title'),tabs=q('.bench-tabs');
    const save=q('[data-save]'),undo=q('[data-undo]'),redo=q('[data-redo]'),name=q('#bName');
    const projectButtons=['my','tpl','new'].map(k=>q('[data-'+k+']'));
    const exit=button('data-go="home" aria-label="Вернуться в школу" title="В школу"','<span>Школа</span>','back','gs-exit');
    const help=button('data-gs-help title="Обучение · F1" aria-label="Как собрать щит"','<span>Как собрать</span>','info','gs-help');
    bar.innerHTML=exit;
    bar.append(name);
    bar.insertAdjacentHTML('beforeend','<div class="gs-projects"></div>'+help);
    q('.gs-projects').append(...projectButtons);
    projectButtons[0].insertAdjacentHTML('beforebegin',button('data-project-picker aria-label="Проекты" title="Проекты"','','layers'));
    bar.append(undo,redo,save);
    title.remove();
    name.setAttribute('placeholder','Название щита');
    save.innerHTML=ic('save')+'<span>Сохранить</span>';save.setAttribute('aria-label','Сохранить щит');
    for(const k of ['panel','lines','input','checks','scheme','steps','groups','bom'])tabs.append(q(`[data-pane="${k}"]`));
    tabs.querySelector('[data-pane="input"]').textContent='Ввод';
    const tourKey=e=>{
      if(e.key==='F1'&&!document.querySelector('#sheetBg,.vol-view[open]')){e.preventDefault();W.tour();}
    };
    document.addEventListener('keydown',tourKey);
    S.cleanup.push(()=>document.removeEventListener('keydown',tourKey));
    function enhanceLine(id,fresh=false){
      const line=state.cfg.lines.find(x=>x.id===id);
      const current=document.querySelector('#sheetBg .line-settings');
      if(!line||!current||current.dataset.enhanced)return;
      current.dataset.enhanced='1';
      current.closest('.sheet').classList.add('gs-line-form');
      const field=current.querySelector('#lName');
      field.maxLength=120;
      const title=current.closest('.sheet').querySelector('.sheet-head .h3');
      title.textContent=fresh?'Линия добавлена':'Изменить линию';
      const done=current.querySelector('[data-close]');
      done.textContent='Готово';
      done.parentElement.classList.add('gs-line-actions');
      done.parentElement.insertAdjacentHTML('afterbegin',button('data-line-store','В мои линии','save')+button('data-line-copy title="Копировать линию" aria-label="Копировать линию"','','copy')+button('data-line-remove title="Удалить линию" aria-label="Удалить линию"','','trash'));
      const method=current.querySelector('#lMethod').closest('.form-grid');
      method.insertAdjacentHTML('beforebegin','<details class="acc gs-cable"><summary>Кабель и прокладка</summary><div class="in"></div></details>');
      const cable=method.previousElementSibling;
      cable.querySelector('.in').appendChild(method);
      cable.hidden=method.hidden;cable.open=!fresh;
      // Выбор кабеля доступен из предпросмотра одним кликом.
      const info=current.querySelector('[data-line-info]');
      const refresh=()=>{
        if(!current.isConnected){enhanceLine(id);return;}
        cable.hidden=method.hidden;
        const span=info.querySelector('.st-numbers span:nth-child(3)');
        if(span&&!cable.hidden){
          span.setAttribute('role','button');span.tabIndex=0;span.classList.add('gs-edit-cable');
          span.onclick=()=>{cable.open=true;current.querySelector('#lMethod').focus();};
          span.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();span.click();}};
        }
      };
      current.closest('.sheet-body').addEventListener('change',refresh);
      current.addEventListener('input',e=>{if(e.target===field)queueMicrotask(refresh);});
      refresh();
      current.querySelector('[data-line-store]').onclick=()=>storeTemplate(line);
      current.querySelector('[data-line-remove]').onclick=()=>{
        S.closeSheet();state.cfg.lines=state.cfg.lines.filter(l=>l.id!==id);changed();drawPane();
        S.toast('Линия удалена',{label:'Отменить',run:()=>{if(root.isConnected)q('[data-undo]').click();}});
      };
      current.querySelector('[data-line-copy]').onclick=()=>{
        if(state.cfg.lines.length>=256){S.toast('В одном проекте можно сохранить до 256 линий.');return;}
        const item={...copy(line),id:E.uid(),name:line.name.slice(0,110)+' (копия)'};
        state.cfg.lines.splice(state.cfg.lines.indexOf(line)+1,0,item);changed();drawPane();edit(item.id,true);
      };
      current.querySelector('.gs-line-actions').insertAdjacentHTML('beforebegin','<p class="gs-autosave">Изменения попадают в черновик. «В мои линии» сохранит шаблон в этом браузере для других щитов.</p>');
      if(fresh && line.kind==='custom' && innerWidth>760){field.focus();field.select();}
    }
    function edit(id,fresh=false){openLine(id);enhanceLine(id,fresh);}
    root.addEventListener('click',e=>{
      const t=e.target.closest('button');
      if(!t)return;
      if(state.pane==='lines'&&t.matches('.st-focus')&&getComputedStyle(q('.st-visual')).display==='none'){
        e.stopPropagation();edit(t.closest('[data-id]').dataset.id);return;
      }
      if(t.hasAttribute('data-pane')){reviewIndex=0;retained.id='';}
      else if(t.dataset.goto==='panel'&&state.pane==='checks'){
        requestAnimationFrame(()=>{if(innerWidth<950)q('.st-load')?.scrollIntoView({block:'start'});q('[data-power="all"]')?.focus({preventScroll:true});});
      }
      else if(t.hasAttribute('data-gs-help'))W.tour();
      else if(t.hasAttribute('data-cabinet'))sizeSheet(api);
      else if(t.hasAttribute('data-add')){e.stopPropagation();catalogue(api,edit);}
      else if(t.hasAttribute('data-edit')){e.stopPropagation();edit(t.dataset.edit);}
      else if(t.hasAttribute('data-project-picker')){
        const box=S.sheet('Проекты',`<div class="stack">${projectButtons.map((b,i)=>button(`data-project-index="${i}"`,b.textContent.trim(),['list','layers','plus'][i])).join('')}</div>`);
        box.addEventListener('click',ev=>{
          const b=ev.target.closest('[data-project-index]');if(!b)return;
          S.closeSheet();projectButtons[+b.dataset.projectIndex].click();
        });
      }
    },true);
    name.addEventListener('change',()=>{if(state.pane==='scheme')drawPane();});
    return {draw(view){
      const R=output(), mode=state.pane;
      bench.dataset.mode=mode;
      const active=tabs.querySelector(`[data-pane="${mode}"]`);
      tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b===active));
      q('[data-lcount]').textContent=state.cfg.lines.length;
      const activeBoard=['panel','lines','scheme'].includes(mode);
      const advice=q('#bAdvice');
      if(R?.blocked&&activeBoard){
        const count=R.checks.filter(t=>t.level==='err').length;
        advice.innerHTML=button('data-goto="checks"','Исправь ошибки · '+count,'alert');
      }
      if(!R)return false;
      if(mode==='checks'){
        checks(pane,R,reviewIndex,i=>{reviewIndex=i;drawPane();});return true;
      }
      if(!activeBoard)return false;
      const remembered=view||((mode==='panel'||mode==='lines')&&retained.camera?.());
      board(pane,R,api,remembered,retained);
      return true;
    }};
  };
})();
