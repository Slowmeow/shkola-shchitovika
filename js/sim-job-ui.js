/* На столе остаётся один активный предмет. Список инструментов не зависит от задачи. */
(function(){
  'use strict';
  const S=window.SHK,J=S.simField,W=S.simPower,esc=S.esc,icon=S.icon;
  const btn=(act,text,symbol='',id='',attrs='')=>`<button type="button" class="btn" data-act="${act}" data-id="${id}" ${attrs}>${symbol?icon(symbol):''}${text}</button>`;
  const sel=v=>'aria-pressed="'+!!v+'"', fmt=(n,d=1)=>Number.isFinite(n)?S.fmt(n,d):'—';
  const time=t=>!Number.isFinite(t)?'—':t<=0?'сейчас':t<60?Math.ceil(t)+' с':Math.floor(t/60)+' мин '+Math.floor(t%60)+' с';
  const glyphs={
    kettle:'M4 20h15l-1-12H7L4 20ZM9 8V5h6v3m3 2c6-1 5 7 1 7M7 9 2 7l3 6M10 3V1m4 2V1',
    heater:'M2 5h20v13H2zM6 8v7m4-7v7m4-7v7m4-7v7M5 18v3m14-3v3',
    iron:'M2 17c2-6 7-8 17-8l3 8v2H2zM9 10V6h9l1 3M5 16h16',
    toaster:'M3 19V9q0-2 2-2h14q2 0 2 2v10zM7 7V4h10v3M5 16h9m3-5v4m-1-2h2',
    dryer:'M3 6l12-2a6 6 0 1 1 0 12L3 13zM10 15l2 7h4l-1-6m1-8a2 2 0 1 0 .1 0',
    lamp:'M5 13l3-10h8l3 10H5ZM12 13v8m-5 0h10m-1-8v4'
  };
  const sketch=k=>`<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[k]}"/></svg>`;
  function options(xs,current,labels={}){
    return xs.map(x=>'<option value="'+x+'" '+(x===current?'selected':'')+'>'+esc(labels[x]||String(x).replace('.',','))+'</option>').join('');
  }
  function menu(state){
    return '<button class="sb-entry" data-act="station">'+icon('tool')+'Монтаж в 3D</button>'+S.simJourney.menu(state)+'<nav class="sj-menu"  aria-label="Практические комнаты">'+Object.entries(J.rooms).map(([room,title])=>
      `<h3>${icon(room==='kitchen'?'kitchen':room==='shop'?'tool':'home')}${title}</h3>`+
      Object.entries(J.tasks).filter(([,d])=>d.room===room).map(([key,d])=>`<a href="#sim.job-${key}" data-go="sim.job-${key}" class="sim-learn-item"><span>${d.name}${S.simJourney.completed(key,state.jobs?.[key]?.field)?' ✓':state.jobs?.[key]?' · продолжить':''}</span>${icon('next')}</a>`).join('')
    ).join('')+'</nav>';
  }
  function entry(lesson){
    const row=Object.entries(J.tasks).find(([,x])=>x.lesson===lesson);
    if(!row){
      const route=S.simJourney?.route(lesson);
      return route?'<a class="btn sim-entry" style="grid-column:1/-1;justify-self:start" href="#'+route+'" data-go="'+route+'">'+(S.cubeIcon||icon('hand'))+'Войти в мир</a>':'';
    }
    return `<a class="btn sim-entry" style="grid-column:1/-1;justify-self:start;white-space:normal;text-align:left" href="#sim.job-${row[0]}" data-go="sim.job-${row[0]}">${S.cubeIcon||icon('hand')}Войти в мир</a>`;
  }
  function goal(w,id,feedback){
    const t=S.simJourney.task(w,id),f=w.field;
    const series=id==='project',more=series&&f.round.index+1<f.round.length;
    const first=!feedback&&!f.done;
    const stage=t.tab==='sample'?btn('station','К стенду','tool','',first?'data-primary':''):btn('power','К столу','plug','',first?'data-primary':'');
    return `<div class="sj-goal"><small>${J.rooms[t.room]} · самостоятельная работа</small><h3>${t.name}</h3>
      ${series?S.simJourney.series(f):''}<p>${t.brief}</p>${t.question?'<div class="sj-powers">'+t.question.map(key=>{const p=J.item(key);return '<span>'+sketch(key)+p.name+' · '+p.w+' Вт</span>';}).join('')+'</div>':''}
      ${t.input?`<label class="sj-input">${t.input}<input class="inp" data-sj-answer maxlength="14" inputmode="decimal" value="${esc(f.answer)}" placeholder="Твой ответ"></label>`:''}
      ${feedback?'<div class="sj-results" role="status">'+J.goals(w,id).map(g=>'<div class="'+(g.ok?'ok':'')+'">'+icon(g.ok?'check':'dot')+g.name+'</div>').join('')+'</div>':''}
      ${f.done?'<p class="sj-outcome">'+t.result+'</p>':''}
      ${f.done?more?btn('next-stage','Следующий этап','next','','data-primary'):btn('jobs','Другие задания','next','','data-primary'):btn('verify-work','Проверить','check','',first?'':'data-primary')}
      <div class="sj-foot">${stage}<a data-go="lesson.${t.lesson}" href="#lesson.${t.lesson}">К уроку</a>${btn('retry-job','Сначала','refresh')}</div>
      ${S.simJourney.figure(t.lesson)}${btn('leave-job','Свободный осмотр','home')}</div>`;
  }
  const taskBadge=(w,id)=>`<button type="button" data-act="goal" class="sj-task"><span>${J.rooms[w.field.room]} · ${S.simJourney.completed(id,w.field)?'Готово ✓':w.field.done?'Этап пройден':'Задание'}</span><b>${J.tasks[id].name}</b>${icon('next')}</button>`;
  function list(w,query,cat){
    const rows=J.search(query,cat);
    return rows.length?rows.map(t=>`<button type="button" class="sj-tool" data-act="equip" data-id="${t.id}" ${sel(w.field.tool===t.id)}>${icon(t.id==='hand'?'hand':t.cat==='instr'?'meter':'tool')}<span>${esc(t.name)}</span>${icon(t.id===w.field.tool?'check':'next')}</button>`).join(''):
      '<p class="sj-empty">Ничего не найдено. '+btn('clear-tools','Сбросить поиск','refresh')+'</p>';
  }
  function bag(w,q,cat){
    const f=w.field;
    return `<div class="sj-bag"><div class="sj-bag-head"><label>${icon('search')}<input type="search" data-sj-search autocomplete="off" class="inp" aria-label="Искать инструмент" placeholder="Поиск · ${J.tools.length} позиций" value="${esc(q)}"></label>
      <div class="sj-foot">${btn('gloves',f.gloves?'Снять перчатки':'Надеть перчатки','hand','',sel(f.gloves))}${btn('equip','Свободные руки','','hand')}</div>
      <div class="sj-tabs">${[['','Все'],['tools','Монтаж'],['instr','Измерения']].map(([id,t])=>btn('filter-kit',t,'',id,sel(cat===id))).join('')}</div></div>
      <div data-sj-list>${list(w,q,cat)}</div></div>`;
  }
  function plugs(w,r){
    const f=w.field,d=J.item(f.selected),x=J.fitting(w,d.id),s=r.sockets.find(s=>s.id===x);
    return `<div class="sj-devices">${W.items.map(p=>`<button type="button" data-act="pick-device" data-id="${p.id}" ${sel(p.id===d.id)}>${sketch(p.id)}<span>${esc(p.name)}</span><small>${fmt(p.w,0)} Вт${J.fitting(w,p.id)?' · '+J.fitting(w,p.id):''}</small></button>`).join('')}</div>
      <div class="sj-title"><div><h3>${esc(d.name)}</h3><small>${!x?'Выбери гнездо для вилки':s.running?'Работает · '+fmt(s.amps)+' А':!s.powered?'Нет питания · '+x:'Вилка в '+x}</small></div>
      ${btn('device-on',w.power.on[d.id]?'Выключить':'Включить','bolt',d.id,sel(w.power.on[d.id])+(!x?' disabled':''))}</div>
      <div class="sj-sockets">${r.sockets.map(o=>`<button type="button" data-act="plug" data-id="${o.id}" ${sel(x===o.id)}>
      <i class="${o.connected?'used':''}">${o.connected?icon('plug'):'<em></em><em></em>'}</i><b>${o.id}</b><small>${o.id===x?'Вынуть':o.connected?esc(J.item(o.connected).name):'Вставить'}</small></button>`).join('')}</div>
      <div class="sj-foot">${btn('carry',f.held?'Отпустить':'Взять','hand',d.id,x?'disabled':'')}${btn('zoom-bench','Крупно','eye',d.id)}
      ${btn('zoom-bench','Весь стол','layers','bench')}</div>
      <small>${f.held?'Нажми на свободное место стола.':'Перетащи вилку в гнездо. Отключённый прибор можно переставить.'}</small>`;
  }
  function branch(w,r,control,blind){
    const f=w.field,p=w.power,s=r.sockets.find(x=>x.id===f.socket),b=r.breakers.find(x=>x.id===s.breaker);
    return `<div class="sim-breakers">${r.breakers.map(x=>control(x.id)).join('')}</div>
      <div class="sj-wire"><span>${p.grouped?'X1 + X2 + X3':s.id}</span><i></i><strong>${s.line} · ${fmt(s.mm2)} мм²</strong><i></i><span>${blind?'?':s.breaker||'Разрыв'}</span></div>
      ${w.c.on.QF1?'<small>Схему учебной копии можно менять при отключённой общей подаче. Для соединений выбери инструмент.</small>':'<small>Подача модели отключена. Изменения действуют только в тренажёре.</small>'}
      <label class="sj-input">Прокладка<select class="inp" data-sj="grouped">${options(['separate','common'],p.grouped?'common':'separate',{separate:'Отдельные кабели',common:'Общий кабель S1'})}</select></label>
      ${p.grouped?'':chooseSocket(f)}
      <label class="sj-input">Автомат<select class="inp" data-sj="link">${blind?'<option selected disabled>Выбрать</option>':''}${options(['',...J.groups],blind?null:s.breaker,{'':'Разрыв'})}</select></label>
      ${b&&!blind?`<label class="sj-input">Номинал, А<select class="inp" data-sj="rating">${options(W.ratings,b.rating)}</select></label>`:''}
      <label class="sj-input">Медь, мм²<select class="inp" data-sj="section">${options(W.sections,s.mm2)}</select></label>
      ${!blind?`<label class="sj-input">Ввод, А<select class="inp" data-sj="main">${options(W.ratings,r.breakers[0].rating)}</select></label>`:''}
      ${b&&!blind&&b.rating>s.iz?'<div class="sim-note">Номинал '+b.rating+' А выше длительного тока линии '+fmt(s.iz)+' А по B2. Кабель может перегреться до отключения.</div>':''}
      ${s.mm2<2.5?'<div class="sim-note">Для опыта доступно 1,5 мм². На новой розеточной группе по СП 256 минимум 2,5 мм² меди.</div>':''}
      ${b&&!blind&&b.rating>16&&b.rating<=s.iz?'<div class="sim-note">В этих заданиях розетки на 16 А. Более мощный автомат может не защитить розетку.</div>':''}
      ${r.sockets.filter((x,i,a)=>x.breaker&&a.some(y=>y.line!==x.line&&y.breaker===x.breaker)).length?'<div class="sim-note">Две линии на одном выходе. Совместимость жил в зажиме не подтверждена.</div>':''}
      <small>Чтобы соединить прямо в 3D, при выключенной подаче модели выбери инструмент, нажми на гнездо и на автомат. Гнездо получает питание от своей линии до настенной клавиши. В этом опыте лампы на стенах служат индикаторами. Их мощность не задана.</small>`;
  }
  const chooseSocket=f=>'<div class="sj-tabs">'+J.sockets.map(x=>btn('socket-tab',x,'plug',x,sel(f.socket===x))).join('')+'</div>';
  function chart(s,trip){
    const ceiling=Math.max(90,Math.ceil(Math.max(s.temp,W.projected(s,300))/10)*10);
    const y=n=>69-55*(n-30)/(ceiling-30);
    const curve=Array.from({length:61},(_,i)=>(i?'L':'M')+(9+i*4.4).toFixed(1)+' '+y(W.projected(s,i*5)).toFixed(1)).join('');
    const marker=Number.isFinite(trip)&&trip<300?9+264*trip/300:0;
    return `<svg class="sj-chart" viewBox="0 0 320 91" role="img" aria-label="Прогноз температуры без отключения на пять минут">
      <path d="M9 69H273M9 14V69" stroke="currentColor" opacity=".3" fill="none"/>
      <path d="M9 ${y(70)}H273" stroke="var(--danger)" stroke-dasharray="4 4"/>
      <path d="${curve}" stroke="var(--accent)" stroke-width="2.6" fill="none"/>
      <circle cx="9" cy="${y(s.temp)}" r="3" fill="var(--accent)"/>
      ${marker?`<path d="M${marker} 14V69" stroke="currentColor" stroke-width="1.5"/><circle cx="${marker}" cy="${y(W.projected(s,trip))}" r="3"/>`:''}
      <g fill="currentColor" font-size="12"><text x="278" y="${y(70)+4}">70 °C</text><text x="8" y="85">сейчас</text><text x="273" y="85" text-anchor="end">+5 мин</text></g></svg>
      <small>Без отключения${marker?' · черта показывает прогноз отключения':''}</small>`;
  }
  function readout(w,r,blind){
    const s=r.sockets.find(x=>x.id===w.field.socket),b=r.breakers.find(x=>x.id===s.breaker),main=r.breakers[0];
    const tripped=r.breakers.filter(x=>x.tripped);
    const warn=s.lineAmps>s.iz||s.temp>=70,over=b&&b.amps>b.rating;
    const label=tripped.length?'Отключение · '+tripped.map(t=>t.id).join(', '):!s.pe?'Разрыв PE':!s.neutral?'Разрыв N':!s.powered?'Нет питания':warn?'Перегрузка кабеля':over?'Выше номинала':s.lineAmps?'Нагрузка включена':'Без нагрузки';
    const tripAt=blind?null:Math.min(...[main.tripIn,b?.tripIn].filter(Number.isFinite));
    const message=s.temp>=70?'Достигнут порог 70 °C':s.heatIn==null?(s.temp>30.1&&s.temp>s.finalTemp?'Остывает':'До 70 °C не дойдёт'):s.heatIn>tripAt&&tripAt!=null?'Модель отключит раньше':'До 70 °C ≈ '+time(s.heatIn);
    return `<div class="sj-meter" data-alert="${!!(warn||over||tripped.length||!s.neutral||!s.pe)}">
      <div class="sj-title"><b>${label}</b><small>${r.seconds?time(r.seconds):'0 с'}</small></div>
      <div class="sj-numbers"><div><strong>${fmt(s.lineAmps,2)}</strong> А<small>Кабель ${s.line} · ${fmt(s.mm2)} мм²</small></div>
      <div><strong>${fmt(s.temp)}</strong> °C<small>Оценка жилы</small></div></div>
      <meter min="0" max="100" low="60" high="70" optimum="30" value="${Math.min(100,s.temp)}" aria-label="Температура модели"></meter>
      <div class="sj-title"><small>30 °C</small><span>${message}</span></div>
      ${blind?'':`<div class="sj-breaker">${[b,main].filter(Boolean).map(d=>`<div><b>${d.id} · C${d.rating}</b><span>${fmt(d.amps,2)} А</span><strong>${d.tripped?'Сработал · '+fmt(d.tripAmps)+' А на '+fmt(d.tripAt)+' с':!w.c.on[d.id]?'Откл':d.tripIn!=null?'≈ '+time(d.tripIn):'Без прогноза'}</strong></div>`).join('')}</div>`}
      ${chart(s,tripAt)}
      <small>${s.lineAmps>0?'Тепловыделение с момента включения. ':''}Время и температура условны.</small>
      </div>`;
  }
  function heat(w,r,playing,blind){
    const ref=W.reference;
    return `${chooseSocket(w.field)}<div data-sj-read>${readout(w,r,blind)}</div>
      <div class="sj-time">${btn('time',playing?'Пауза':'Пуск',playing?'pause':'play','','data-primary')}${btn('step-time','+60 с','clock')}<select data-sj="speed" class="inp" aria-label="Скорость времени">${[1,10,60,300].map(v=>'<option value="'+v+'" '+(w.field.speed===v?'selected':'')+'>×'+v+'</option>').join('')}</select></div>
      <details><summary>Как устроена модель</summary>
      <p>Только нагрузки розеток. Мощности условные, постоянные, 230 В, cos φ = 1. Чайник не отключается по температуре воды. При включении тепловыделение начинается сразу. Жила нагревается и остывает постепенно.</p>
      <p>Общий кабель несёт сумму токов. Для отдельных кабелей одного автомата складываются токи на автомате. Выбери гнездо для оценки его кабеля.</p>
      <p>График показывает оценку температуры жилы без отключения, при неизменном токе. При смене нагрузки прогноз обновляется. Тепловой отклик выбран для демонстрации. Показание в игре не является измерением жилы через оболочку.</p>
      <p>Медь, ПВХ, способ B2, две нагруженные жилы, среда 30 °C. Сопоставление с 70 °C условное. Время отключения показывает игровую тепловую модель. Она не рассчитывает время срабатывания конкретного аппарата, КЗ или работу УЗО.</p>
      ${ref?ref.points.map(p=>'<p>'+esc(p)+'</p>').join('')+`<p><a target="_blank" rel="noopener" href="${esc(ref.standard)}">ГОСТ IEC 60898-1 ↗</a> · <a target="_blank" rel="noopener" href="${esc(ref.iek)}">IEK ↗</a></p>`:''}</details>`;
  }
  function sample(w){
    return '<div class="sj-title"><h3>Монтаж · '+Math.round(w.field.cut*100)+' см</h3></div>'+
      btn('station','К стенду','tool','','data-primary')+'<small>Выбери инструмент на коврике и подведи к проводу. Отдельная заготовка вне цепи.</small>';
  }
  function render(w,playing,control,blind,goalId){
    const f=w.field,r=W.read(w);
    return `<div class="sj-lab"><div class="sj-title">${goalId?taskBadge(w,goalId):`<select class="inp" data-sj="room" aria-label="Комната">${options(Object.keys(J.rooms),f.room,J.rooms)}</select>`}${btn('jobs','Задания','target')}</div>
      <div class="sj-tabs">${[['plug','Приборы','plug'],['line','Линии','cable'],['heat','Нагрев','flame'],['sample','Монтаж','tool']].map(([id,t,g])=>btn('work-tab',t,g,id,sel(f.tab===id))).join('')}</div>
      ${f.tab==='heat'?heat(w,r,playing,blind):f.tab==='line'?branch(w,r,control,blind):f.tab==='sample'?sample(w):plugs(w,r)}
      <div class="sj-toolrow"><span>${icon('tool')}${esc(J.tool(f.tool).name)}</span>${f.tab!=='sample'?btn('use-tool','Проверить '+f.socket,'meter',f.socket):''}</div>
      ${f.memo?'<output class="sj-memo">'+esc(f.memo)+'</output>':''}
      ${goalId?'':btn('power-exit','Убрать стол','home')}
      <small>Учебная копия. Перчатки меняют вид рук. Эскиз и показания модели не подтверждают безопасность монтажа.</small></div>`;
  }
  S.simJobUI={menu,entry,goal,taskBadge,bag,list,render,readout};
})();
