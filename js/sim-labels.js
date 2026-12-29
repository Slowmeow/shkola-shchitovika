/* Маркировка поверх учебного щита. На расчёт сетей она не влияет.
   Подпись произвольная. Смысл задают сами ученики выбором помещений. */
(function(){
  'use strict';
  const S=window.SHK,C=S.simCircuit,esc=S.esc,icon=S.icon;
  const ids=['QF1','QF2','QF3','QF4'];
  const rooms=mask=>C.rooms.filter((_,i)=>mask&(1<<i));
  const suggested=mask=>mask===7?'Весь свет':rooms(mask).join(' + ');
  const fresh=()=>({on:false,id:'QF2',tags:{},drafts:{}});
  function restore(input){
    const t=fresh();
    if(!input)return t;
    t.on=input.on===true;
    if(ids.includes(input.id))t.id=input.id;
    for(const k of ['drafts','tags'])for(const id of ids){
      const o=input[k]?.[id];
      if(o&&Number.isInteger(o.mask)&&o.mask>=0&&o.mask<8&&typeof o.text==='string'&&
        o.text.length<=32&&!/[<>\x00-\x1f]/.test(o.text))t[k][id]={mask:o.mask,text:o.text};
    }
    return t;
  }
  function display(work){
    const P=work.c.P,t=work.tape;
    if(!t?.on)return P;
    return {...P,devs:P.devs.map(d=>({...d,label:t.tags[d.id]?.text||''})),
      lines:P.lines.map(l=>({...l,name:''}))};
  }
  function draft(t){
    return t.drafts[t.id]||={...t.tags[t.id]||{mask:0,text:''}};
  }
  function choose(t,i){
    const d=draft(t),auto=!d.text||d.text===suggested(d.mask);
    d.mask^=1<<i;
    if(auto)d.text=suggested(d.mask);
  }
  function check(work){
    const t=work.tape,tag=t.tags[t.id],p=C.probe(work.c,t.id);
    const mask=keys=>keys.reduce((m,key)=>m|(1<<(+key[1]-1)),0);
    const target=tag?.mask||0,affected=mask(p.isolated);
    return {...p,target,missing:target&~affected,extra:affected&~target};
  }
  function report(work){
    const p=check(work),fmt=x=>rooms(x).join(', '),names=xs=>xs.map(k=>C.rooms[+k[1]-1]).join(', ')||'нигде';
    const ok=p.target&&!p.extra&&!p.missing;
    const heading=p.unknown?'Недостаточно данных':!p.target?'Назначение не указано':ok?'Назначение совпало':'Наклейка не совпала';
    const same=p.actual.join()===p.possible.join()&&p.possible.join()===p.isolated.join()&&p.actual.length>0;
    const detail=p.unknown?'Схема неоднозначна. Проверка не завершена.':
      (!p.target?'Отметь помещения, которые означает надпись. ':
      (p.missing?'Нет подтверждённого влияния на фазу — '+fmt(p.missing)+'. ':'')+
      (p.extra?'Пропущены на наклейке — '+fmt(p.extra)+'. ':''))+
      (p.blocked.length?'Свет не включится даже при замкнутых клавишах — '+names(p.blocked)+'. Проверь разрывы. ':'');
    return `<section class="sim-judge" role="status"><h3>${heading}</h3>
      ${detail?'<p>'+esc(detail)+'</p>':''}
      ${p.unknown?'':same?'<small>Переключение изменит свет здесь</small><b>'+names(p.actual)+'</b><small>Та же группа при всех включённых клавишах. Путь фазы совпадает.</small>':'<small>Сейчас переключение изменит свет</small><b>'+names(p.actual)+'</b><small>Если остальные рычаги и клавиши включены</small><b>'+names(p.possible)+'</b><small>Где этот автомат разрывает путь фазы</small><b>'+names(p.isolated)+'</b>'}
      <details><summary>Как посчитано</summary>Для каждой лампы сравниваем две копии схемы. Меняется только положение ${work.tape.id}. Если свет изменился, лампа попадает в первый список. Повторяем с остальными контактами в положении «Вкл». Отдельно проверяем связь с фазой даже при обрыве N. Сверяем её с отмеченными помещениями. Произвольный текст не меняет провода.</details>
      <small>Только модель. Погасшая лампа не подтверждает отсутствие напряжения.</small></section>`;
  }
  const glyph='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 5h18v9l-6 5H3zM15 19v-5h6M7 10h9"/></svg>';
  const switcher=on=>`<button class="sim-mask" type="button" data-act="blind" role="switch" aria-checked="${on}" title="Без подписей · B">${glyph}Без подписей<i></i></button>`;
  function ui(work,r,control,checked,editing){
    const t=work.tape,d=draft(t),tag=t.tags[t.id];
    const dirty=tag&&(d.mask!==tag.mask||d.text!==tag.text);
    return `${switcher(true)}
      <div class="sim-tag-grid">${ids.map(id=>`<div>${control(id)}<button type="button" aria-label="Наклейка ${id}" data-act="sticker" data-id="${id}" aria-pressed="${t.id===id}">${esc(t.tags[id]?.text||'＋')}</button></div>`).join('')}</div>
      <div class="sim-predict">${r.lights.map((l,i)=>`<button type="button" data-act="zone" data-id="${i}" aria-pressed="${!!(d.mask&(1<<i))}"><span class="${l.on?'lit':''}">${icon('lamp')}</span>${esc(l.name)}</button>`).join('')}</div>
      <div class="sim-tape-line"><label>${t.id}<input data-tape class="inp" aria-label="Надпись на ${t.id}" maxlength="32" placeholder="Твоя надпись" autocomplete="off" value="${esc(d.text)}"></label>
      <button type="button" class="btn primary" data-act="stick" ${!d.text.trim()||tag&&!dirty?'disabled':''}>${glyph}Наклеить</button></div>
      <div class="sim-tag-ops">${tag?`<button type="button" data-act="peel">Снять</button>`:''}
      <button type="button" data-act="verify-tag" ${dirty?'disabled':''}>${icon('check')}Проверить</button></div>
      ${checked?report(work):'<small>Щёлкай рычагами и наблюдай за лампами. Отметь помещения для наклейки на '+t.id+'.</small>'}
      <details class="sim-wire-choice" ${editing?'open':''}><summary>Назначить линии</summary>
      <small>Меняет соединения в копии. Текущие пары скрыты.</small>
      ${ids.some(id=>work.c.on[id])?'<button type="button" class="btn" data-act="all-off">Выключить четыре автомата</button>':
        C.rooms.map((name,i)=>`<label class="sim-line">${name} · S${i+1}<select class="inp" aria-label="Назначить S${i+1}" data-link="S${i+1}"><option disabled selected>Выбрать</option>${ids.slice(1).map(id=>'<option>'+id+'</option>').join('')}<option value="">Разрыв</option></select></label>`).join('')}
      </details><button class="btn" type="button" data-act="mystery">${icon('refresh')}Новая разводка наугад</button>
      <small>Три линии света, чистые наклейки. Предыдущий вариант можно вернуть через отмену.</small>`;
  }
  // Новый вариант — те же аппараты и тот же проект. Исключаем повтор прошлой разводки.
  function shuffle(work,links){
    const choices=['234','243','324','342','423','432'].filter(v=>[...v].some((n,i)=>links['S'+(i+1)]!=='QF'+n));
    const order=choices[Math.floor(Math.random()*choices.length)],s=C.clone(work.c);
    s.on.QF1=false;
    for(let i=1;i<=3;i++)if(C.act(s,'link','S'+i,''))return false;
    for(let i=1;i<=3;i++){
      if(C.act(s,'link','S'+i,'QF'+order[i-1])||C.act(s,'link','H'+i,'S'+i))return false;
      s.on['S'+i]=s.on['QF'+(i+1)]=true;
    }
    s.on.QF1=true;
    work.c=s;work.tape={...fresh(),on:true};
    return true;
  }
  S.simLabels={fresh,restore,display,draft,choose,check,switcher,ui,shuffle};
})();
