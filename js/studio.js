/* Маленькие независимые инструменты конструктора. Исходная конфигурация
   меняется только явной командой пользователя в app.js. */
(function () {
  'use strict';
  const S = window.SHK, E = S.engine, esc = S.esc;
  const W = S.studio = {};
  const f = (x, n = 1) => S.fmt(x, n);
  W.quick = R => {
    const amps = Object.entries(R.phaseCurrent).slice(0,R.three?3:1);
    const { Pcalc, inRating } = R.totals;
    const above = Pcalc > R.cfg.kw || amps.some(([,v])=>v>inRating);
    const stat = (title,value,bad=false) => `<div><span>${title}</span><b class="${bad?'limit':''}">${value}</b></div>`;
    return stat('Оценка спроса',f(Pcalc)+' кВт', Pcalc>R.cfg.kw) + stat('Вводной аппарат',inRating+' А') +
      stat('Корпус',R.layout.rails+' × '+R.layout.W+' мод.') +
      amps.map(([k,v])=>stat('Ток '+esc(k), '≈ '+f(v)+' А',v>inRating)).join('') +
      (above && R.lines.length ? '<button type="button" class="btn" data-goto="checks">Превышение лимита '+S.icon('next')+'</button>' : '');
  };
  // Подпись каждой ячейки из заголовка таблицы остаётся рядом со значением на телефоне.
  W.labelTables = root => {
    for (const table of root.querySelectorAll('table.tbl')) {
      const labels = [...table.querySelectorAll('thead th')].map(t=>t.textContent);
      if (!labels.length) continue;
      table.classList.add('bench-table');
      table.querySelectorAll('tbody tr').forEach(row=>[...row.cells].forEach((td,i)=>{
        td.dataset.column = labels[i];
      }));
    }
  };
  W.report = (checks, notes=[]) => {
    const section = (cls,title,rows) => rows.length ? `<section class="bench-report ${cls}">
      <h3>${title} <span>${rows.length}</span></h3>
      ${rows.map(c=>`<div class="check-row ${cls}">${S.icon(({err:'x',ok:'check',warn:'alert',note:'info'})[cls])}
        <div>${esc(c.text)}${c.ref?`<span class="ref">${esc(c.ref)}</span>`:''}</div></div>`).join('')}</section>` : '';
    return section('err','Нужно исправить',checks.filter(c=>c.level==='err')) +
      section('warn','Требует внимания',checks.filter(c=>c.level==='warn')) +
      section('ok','Проверено',checks.filter(c=>c.level==='ok')) +
      section('note','Условия и ограничения',[...notes.map(text=>({text})),...checks.filter(c=>!['err','warn','ok'].includes(c.level))]);
  };
  W.present = (pane,R,tab) => {
    if (tab==='checks') {
      const compare = pane.querySelector('[data-compare]');
      if (compare) {
        compare.parentElement.classList.add('st-head');
        compare.insertAdjacentHTML('beforebegin','<h2 class="h3">Проверки щита</h2>');
      }
      const list = pane.querySelector('.check-row')?.parentElement;
      if (list) list.innerHTML = W.report(R.checks,R.notes);
    }
    if (tab==='checks' || tab==='groups') W.labelTables(pane);
  };
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const names = {mcb:'Автомат', sw:'Выключатель нагрузки', rcd:'УЗО', rcbo:'Дифавтомат', xt:'Распределительный блок', rn:'Реле напряжения', meter:'Счётчик', spd:'УЗИП'};
  // Сумма модулей токов для верхней оценки. Это не расчёт переходных процессов.
  W.scenario = (R, enabled) => {
    const amps = R.three ? {L1:0,L2:0,L3:0} : {L1:0};
    let kw = 0;
    for (const l of R.lines) {
      if (!enabled.has(l.id)) continue;
      kw += l.p / (l.k.eff || 1);
      if (l.ph === 3) Object.keys(amps).forEach(p => amps[p] += l.I);
      else amps[R.three ? l.phase : 'L1'] += l.I;
    }
    const a = Object.values(amps);
    return { kw, amps, spread:Math.max(...a)-Math.min(...a), over:Math.max(...a)>R.totals.inRating || kw>R.cfg.kw };
  };
  W.summary = R => `${R.three ? '3 фазы' : '1 фаза'} · ${f(R.cfg.kw)} кВт · ${R.layout.rails} × ${R.layout.W} мод.`;
  const cableText = l => l.cableStatus || `${l.cores} × ${f(l.s)} мм²`;
  W.details = l => `<div class="st-numbers"><span>Ток нагрузки <b>${f(l.I,2)} А</b></span><span>Автомат <b>${esc(l.curve)}${l.In} А</b></span><span>Кабель <b>${esc(cableText(l))}</b></span>${l.iz != null ? `<span>Допустимо <b>${f(l.iz,2)} А</b></span><span>Потеря <b>${f(l.du,2)} %</b></span>` : ''}<span>УДТ <b>${l.rcd ? esc(l.rt)+' '+l.ma+' мА' : '—'}</b></span></div>`;
  W.board = (body,R,svg,opts) => {
    const lines = [...R.lines].sort((a,b)=>a.num-b.num);
    const enabled = opts.enabled || new Set();
    for(const id of enabled) if(!lines.some(l=>l.id===id)) enabled.delete(id);
    const vb = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    body.innerHTML = `<div class="studio">
      <section class="st-visual">
        <div class="st-head"><b>${W.summary(R)}</b><div class="vol-links"><button class="btn sm vol-entry" data-volume aria-label="Объёмный щит">${S.cubeIcon}3D</button><button class="btn sm" data-toeditor ${R.blocked?'disabled title="Сначала исправь ошибки"':''}>${S.icon('edit')}Редактор</button></div></div>
        <div class="st-glass">
          <div class="st-tools"><button aria-label="Увеличить щит" data-scale="1">+</button><button aria-label="Уменьшить щит" data-scale="-1">−</button><button aria-label="Вписать щит" data-scale="0">⤢</button><button data-wires aria-pressed="true">Провода</button></div>
          <div class="st-scroll"><div class="st-svg">${svg}</div></div>
        </div>
        <div data-info class="st-info" aria-live="polite"></div>
      </section>
      <section class="st-load">
        <div class="st-head"><h2 class="h3">Нагрузка</h2><div class="seg"><button data-power="all">Все</button><button data-power="none">Сброс</button></div></div>
        <div data-meter aria-live="polite"></div>
        <div class="st-head"><b>Линии · ${lines.length}</b>${opts.edit ? `<button class="btn sm" data-add>${S.icon('plus')}Добавить</button>` : ''}</div>
        <div class="st-circuits">${lines.map(l=>`<div class="st-circuit" data-id="${esc(l.id)}">
          <button type="button" class="st-focus" aria-pressed="false"><span>${esc(l.devId)}</span><span><b>${esc(l.name)}</b><small>${R.three ? (l.ph===3?'L1–L3':l.phase)+' · ':''}${esc(l.curve)}${l.In} · ${f(l.p,2)} кВт</small></span></button>
          ${opts.edit?`<button class="icon-btn" data-edit="${esc(l.id)}" aria-label="Изменить линию ${esc(l.name)}">${S.icon('edit')}</button>`:''}
          <button class="st-switch" role="switch" aria-label="Нагрузка, ${esc(l.name)}" aria-checked="${enabled.has(l.id)}"><i></i></button>
        </div>`).join('')}</div>
        <p class="small muted">Включай нагрузки для проверки одновременной работы. Модель складывает токи без пусковых бросков и не имитирует время отключения защиты.</p>
      </section></div>`;
    const q = s=>body.querySelector(s), panel = q('.st-scroll .panel-svg'), frame=q('.st-scroll');
    let zoom=0, selected='';
    function size(dir) {
      zoom=dir ? S.clamp(zoom+dir,-2,7) : 0;
      const base = Math.min(frame.clientWidth-16, (frame.clientHeight-16)*vb[2]/vb[3]);
      panel.style.width = Math.round(Math.max(100,base) * Math.pow(1.38,zoom))+'px';
      panel.style.height = 'auto';
      if(!dir) frame.scrollTo(0,0);
    }
    size(0);
    if (typeof ResizeObserver !== 'undefined') {
      const ro=new ResizeObserver(()=>{ if(!frame.isConnected) ro.disconnect(); else if(!zoom) size(0); });
      ro.observe(frame);
    }
    const meter = () => {
      const x = W.scenario(R,enabled);
      q('[data-meter]').innerHTML=`<div class="st-total ${x.over?'limit':''}"><b>${f(x.kw,2)} <small>из ${f(R.cfg.kw)} кВт</small></b><span>${x.over?'Выше лимита':enabled.size?'Включено '+enabled.size:'Включи линии'}</span></div>`+
        Object.entries(x.amps).map(([p,a])=>`<div class="st-phase ${a>R.totals.inRating?'limit':''}"><b>${R.three?p:'L'}</b><div><i style="width:${Math.min(a/R.totals.inRating*100,100)}%"></i></div><span>${f(a)} / ${R.totals.inRating} А</span></div>`).join('')+
        (R.three?`<div class="small muted">Разница между фазами · ${f(x.spread)} А</div>`:'');
      for (const el of body.querySelectorAll('.st-circuit')) el.querySelector('.st-switch').setAttribute('aria-checked',enabled.has(el.dataset.id));
      for (const l of lines) panel.querySelector(`[data-dev="${l.devId}"]`)?.classList.toggle('loaded',enabled.has(l.id));
    };
    const focus = (id, fromPanel) => {
      selected=selected===id?'':id;
      const d=R.devices.find(d=>d.id===selected), l=d?.line;
      const wires=d ? R.wires.filter(a=>[a.from,a.to].some(e=>e.dev===selected || (l && e.line===l.id))) : [];
      const buses = wires.flatMap(w=>[w.from.bus,w.to.bus]).filter(Boolean);
      S.panelHighlight(body,d?{devs:[d.id],wires:wires.map(w=>w.id),buses,combs:R.combs.filter(c=>c.devs.includes(d.id)).map(c=>c.id)}:null);
      q('[data-info]').innerHTML=d?`<div class="st-inspector"><div class="st-closeup">${d.mount==='panel'?'':S.devCard(d)}</div><div><div class="st-head"><b>${esc(d.id)} · ${esc(l?.name || names[d.type] || d.type)}</b><button class="icon-btn" data-cancel-focus aria-label="Снять выделение">${S.icon('x')}</button></div>${l?W.details(l):`<p>${[d.In && d.In+' А',d.ma && d.ma+' мА','Рейка '+(d.rail+1)].filter(Boolean).join(' · ')}</p>`}</div></div>`:'Выбери линию, чтобы проследить провода. Аппарат можно перетащить на свободное место или передвинуть стрелками.';
      for (const el of body.querySelectorAll('.st-circuit')) {
        const hit = el.dataset.id===l?.id;
        el.querySelector('.st-focus').setAttribute('aria-pressed',hit);
        if(hit && fromPanel) el.parentNode.scrollTop = el.offsetTop-el.parentNode.offsetTop-15;
      }
    };
    for (const el of panel.querySelectorAll('[data-dev]')) {
      const d = R.devices.find(x=>x.id===el.dataset.dev);
      el.setAttribute('role','button'); el.setAttribute('tabindex','0');
      el.setAttribute('aria-label',el.dataset.dev+' '+(d?.line?.name || names[d?.type] || ''));
      el.onkeydown=e=>{ if(['Enter',' '].includes(e.key)){ e.preventDefault(); focus(el.dataset.dev,true); } };
    }
    meter(); focus('');
    if(opts.move) bindMove(panel,R,opts);
    if(opts.view){size(opts.view.zoom||0);frame.scrollTop=opts.view.y;frame.scrollLeft=opts.view.x;setWires(opts.view.wires||'all');}
    function setWires(mode) {
      panel.dataset.show=mode;
      const b=q('[data-wires]');
      b.setAttribute('aria-pressed',mode!=='off');
      b.textContent=({all:'Все жилы',phase:'Фазы',zero:'N и PE',off:'Скрыты'})[mode];
      b.title='Провода. Переключить вид';
      b.setAttribute('aria-label','Провода · '+b.textContent);
    }
    opts.camera=()=>({zoom,x:frame.scrollLeft,y:frame.scrollTop,wires:panel.dataset.show});
    setWires(panel.dataset.show||'all');
    for(const a of panel.querySelectorAll('.wire'))a.dataset.cond=R.wires.find(w=>w.id===a.dataset.w)?.cond||'';

    body.querySelector('.studio').onclick=e=>{
      const b=e.target.closest('button,[data-dev]');
      if(!b) return;
      if (b.hasAttribute('data-volume')) {
        const P=S.edCore.fromBuilder(R);
        const apply=opts.move && !R.blocked ? draft=>{
          const plan={key:stamp(R),slots:movable(R).map(d=>{
            const v=draft.devs.find(t=>t.id===d.id);
            return [v.row-(R.layout.meterPanel?1:0),v.x];
          })};
          if(!W.fits(R,plan))return false;
          opts.move(plan,opts.camera());return true;
        }:null;
        S.openVolume(P,{selected,apply,blocked:R.blocked});
        return;
      }
      if (b.hasAttribute('data-toeditor')) S.openInEditor(R.cfg);
      if (b.hasAttribute('data-cancel-focus')) focus('');
      if (b.dataset.dev) focus(b.dataset.dev,true);
      if (b.dataset.scale) {
        const a=frame.scrollLeft+frame.clientWidth/2, v=frame.scrollTop+frame.clientHeight/2;
        const oldW=frame.scrollWidth,oldH=frame.scrollHeight;
        size(Number(b.dataset.scale));
        if(zoom){frame.scrollLeft=a*frame.scrollWidth/oldW-frame.clientWidth/2;frame.scrollTop=v*frame.scrollHeight/oldH-frame.clientHeight/2;}
      }
      if (b.hasAttribute('data-wires')) setWires(({all:'phase',phase:'zero',zero:'off',off:'all'})[panel.dataset.show]);
      const id=b.closest('.st-circuit')?.dataset.id;
      if (b.matches('.st-focus')) focus(lines.find(l=>l.id===id).devId);
      if (b.matches('.st-switch')) { if(enabled.has(id)) enabled.delete(id); else enabled.add(id); meter(); }
      if (b.dataset.power) {enabled.clear(); if(b.dataset.power==='all') lines.forEach(l=>enabled.add(l.id)); meter();}
    };
  };


  // Привязка хранит весь план реек. Смена состава аппаратов сбрасывает
  // несовместимый план целиком, не применяя старые координаты к новым группам.
  const movable=R=>R.devices.filter(d=>d.rail!=null && d!==R.layout.meterPanel);
  const stamp=R=>JSON.stringify([R.layout.rails,R.layout.W,movable(R).map(d=>[d.id,d.w,d.line?.idx,d.phase]),R.combs.map(c=>c.devs)]);
  const group=(R,id)=>R.combs.find(c=>c.devs.includes(id))?.devs||[id];
  W.position=(R,id,rail,x)=>{
    const source=movable(R), start=source.find(d=>d.id===id);
    if(!start) return null;
    const ids=group(R,id), dx=x-start.x;
    return {key:stamp(R), slots:source.map(d=>ids.includes(d.id)? [rail,d.x+dx]:[d.rail,d.x])};
  };
  W.fits=(R,plan)=>{
    const devs=movable(R);
    if(!plan || plan.key!==stamp(R) || !Array.isArray(plan.slots) || plan.slots.length!==devs.length) return false;
    const rows=Array.from({length:R.layout.rails},()=>[]);
    for(let i=0;i<devs.length;i++){
      if(!Array.isArray(plan.slots[i]))return false;
      const [rail,x]=plan.slots[i], end=x+devs[i].w;
      if(!Number.isInteger(rail)||!rows[rail]||!Number.isFinite(x)||x<0||end>R.layout.W||!Number.isInteger(x*2)) return false;
      if(rows[rail].some(([a,b])=>end>a&&x<b)) return false;
      rows[rail].push([x,end]);
    }
    const byId=new Map(devs.map((d,i)=>[d.id,plan.slots[i]]));
    return R.combs.every(c=>{
      const first=devs.find(d=>d.id===c.devs[0]);
      const [r,x]=byId.get(first.id);
      return c.devs.every(id=>{const [rr,xx]=byId.get(id);return r===rr && Math.abs(xx-x-(devs.find(d=>d.id===id).x-first.x))<.001;});
    });
  };
  W.restoreLayout=R=>{
    const plan=R.cfg.railPlan;
    if(!W.fits(R,plan)) return;
    movable(R).forEach((d,i)=>{[d.rail,d.x]=plan.slots[i];});
    const step=R.steps?.find(s=>s.title==='Аппараты на рейки');
    if(step) {step.text='Ручная раскладка по рядам. '+Array.from({length:R.layout.rails},(_,r)=>movable(R).filter(d=>d.rail===r).sort((a,b)=>a.x-b.x).map(d=>d.id).join(', ')||'резерв').join(' / ');step.why='Компоновку изменили вручную. Проверь длины соединений и совместимость шин.';}
  };
  function bindMove(panel,R,opts) {
    const {unit,pitch}=panel.dataset;
    const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(panel.getScreenCTM().inverse());
    const scroll=panel.closest('.st-scroll');
    let pan=null;
    panel.addEventListener('pointerdown',e=>{
      if(e.button!==0 || !e.isPrimary || e.target.closest('[data-dev]')) return;
      pan={id:e.pointerId,x:e.clientX,y:e.clientY,l:scroll.scrollLeft,t:scroll.scrollTop};
      panel.setPointerCapture(e.pointerId);
    });
    panel.addEventListener('pointermove',e=>{
      if(pan?.id!==e.pointerId)return;
      scroll.scrollLeft=pan.l+pan.x-e.clientX;scroll.scrollTop=pan.t+pan.y-e.clientY;
    });
    panel.addEventListener('lostpointercapture',e=>{if(e.target===panel)pan=null;});
    const notice=document.createElement('div');
    notice.className='st-move-note';
    notice.setAttribute('role','status');
    notice.hidden=true;
    scroll.parentNode.appendChild(notice);
    const node=id=>panel.querySelector(`[data-dev="${id}"]`);
    let g=null;
    const finish=(e,cancel)=>{
      if(!g||e.pointerId!==g.pid) return;
      const old=g;g=null;
      if(panel.hasPointerCapture(e.pointerId))panel.releasePointerCapture(e.pointerId);
      if(!old.active) return;
      for(const id of old.ids) node(id).removeAttribute('transform');
      panel.classList.remove('moving','denied');
      notice.hidden=true;
      panel.onclick=ev=>{ev.stopPropagation();panel.onclick=null;};
      setTimeout(()=>panel.onclick=null,80);
      if(cancel)return;
      if(old.valid) opts.move(old.plan,opts.camera());
      else S.toast('Место занято или за пределами рейки. Щит не изменён.');
    };
    panel.addEventListener('pointerdown',e=>{
      const target=e.target.closest('[data-dev]');
      if(!target||g||e.button!==0||!e.isPrimary) return;
      const d=movable(R).find(d=>d.id===target.dataset.dev);if(!d)return;
      g={d,ids:group(R,d.id),p:point(e),cx:e.clientX,cy:e.clientY,pid:e.pointerId};
    });
    panel.addEventListener('pointermove',e=>{
      if(!g||e.pointerId!==g.pid)return;
      if(!g.active){
        if(Math.hypot(e.clientX-g.cx,e.clientY-g.cy)<5)return;
        panel.setPointerCapture(e.pointerId);
        g.active=true;notice.hidden=false;panel.classList.add('moving');
      }
      const p=point(e);
      const x=g.d.x+Math.round((p.x-g.p.x)/unit), r=g.d.rail+Math.round((p.y-g.p.y)/pitch);
      if(g.x===x && g.rail===r)return;
      g.x=x;g.rail=r;g.plan=W.position(R,g.d.id,r,x);g.valid=W.fits(R,g.plan);
      panel.classList.toggle('denied',!g.valid);
      g.ids.forEach(id=>node(id).setAttribute('transform',`translate(${(x-g.d.x)*unit} ${(r-g.d.rail)*pitch})`));
      notice.textContent=g.valid?`${g.ids.join(' + ')} · Рейка ${r+1}, место ${x+1}${g.ids.length>1?' · Перенос вместе с гребёнкой':''}`:'Нужно свободное место на рейке';
    });
    panel.addEventListener('pointerup',e=>finish(e,false));
    panel.addEventListener('pointercancel',e=>finish(e,true));
    panel.addEventListener('lostpointercapture',e=>{if(e.target===panel)finish(e,true);});
    panel.addEventListener('pointerleave',()=>{if(g&&!g.active)g=null;});
    panel.addEventListener('dragstart',e=>e.preventDefault());
    panel.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&g){finish({pointerId:g.pid},true);return;}
      const d=movable(R).find(d=>d.id===e.target.closest('[data-dev]')?.dataset.dev);
      if(!d||!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      const p=W.position(R,d.id,d.rail+(e.key==='ArrowDown')-(e.key==='ArrowUp'),d.x+(e.key==='ArrowRight')-(e.key==='ArrowLeft'));
      if(W.fits(R,p)){opts.move(p,opts.camera());document.querySelector(`.studio [data-dev="${d.id}"]`)?.focus({preventScroll:true});}
      else S.toast('Нет места для переноса');
    });
  }
  const columns = ['Название','кВт','м','Тип','Фаза','Условия','Автомат','мм²','Прокладка','Коэффициент'];
  const example = 'Свет;0,35;15;light;auto;dry;B10;1,5;B2;1\nРозетки;2;22;sockets;auto;dry;C16;2,5;B2;1';
  W.parse = text => {
    if (text.length>100000) throw Error('Размер таблицы больше 100 КБ');
    const rows=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    const lines=[];
    rows.forEach((s,i)=>{
      if (!s.trim()) return;
      const cells=s.split(s.includes('\t')?'\t':';').map(c=>c.trim());
      if (!i && cells[0].toLowerCase()==='название' && cells[1]?.toLowerCase()==='квт') return;
      const [name,p,len,k,ph,room,br,sec,m,factor]=cells;
      const bad=what=>{throw Error(`Строка ${i+1}. Проверь ${what}.`);};
      const num=(v,field,min,max)=>{ if(!/^\d+(?:[.,]\d+)?$/.test(v||'')) bad(field); const n=Number(v.replace(',','.')); if(n<min||n>max) bad(field); return n; };
      if (!name || name.length>100 || cells.length>10 || /[<>]/.test(name)) bad('название и число столбцов');
      const kind=k || 'custom';
      if(!own(E.KINDS,kind)) bad('тип потребителя');
      const l=E.newLine(kind,name);
      l.p=num(p,'мощность',kind==='spare'?0:0.001,1000);
      l.len=num(len,'длину',0,10000);
      if(kind==='spare' && (l.p || l.len)) throw Error(`Строка ${i+1}. Для резерва укажи 0 кВт и 0 м. Для рабочей линии выбери тип потребителя.`);
      if(ph && ph!=='auto') {
        if(ph==='3' || ph==='L123') l.ph=3;
        else if(['L1','L2','L3'].includes(ph) && l.ph===1) l.phase=ph;
        else bad('фазу');
      }
      if(kind==='stove1' && l.ph===3) bad('фазность плиты. Для трёх фаз выбери stove3');
      if(room){if(!own(E.ROOMS,room)) bad('помещение'); l.room=room;}
      if(br && br!=='auto'){
        const b=br.match(/^([BCD])(\d+)$/i);
        if(!b||!S.K.mcb.includes(+b[2])) bad('характеристику и номинал автомата');
        l.dev.curve=b[1].toUpperCase(); l.dev.in=+b[2];
      }
      if(sec && sec!=='auto'){l.sec=num(sec,'сечение',1.5,35); if(![1.5,2.5,4,6,10,16,25,35].includes(l.sec)) bad('сечение');}
      if(m){if(!['A2','B2','C'].includes(m)) bad('способ прокладки'); l.method=m;}
      if(factor) l.factor=num(factor,'коэффициент',0.01,1);
      if(lines.length>=80) bad('количество линий, за раз можно добавить до 80');
      lines.push(l);
    });
    if(!lines.length) throw Error('В таблице нет линий');
    return lines;
  };
  W.importLines=(cfg,apply)=>{
    const el=S.sheet('Линии из таблицы',`<div class="stack"><p>Вставь строки из таблицы или выбери CSV в UTF-8. Первые три поля обязательны. Разделитель — точка с запятой или табуляция.</p>
      <input type="file" accept=".csv,.tsv,.txt" aria-label="Файл с нагрузками">
      <label class="small">${columns.join(' · ')}<textarea class="inp" rows="5" spellcheck="false" placeholder="${esc(example)}"></textarea></label>
      <div class="row"><button class="btn" data-demo>Пример</button><button class="btn primary" data-apply disabled>Добавить</button></div>
      <div role="status"></div><details class="acc"><summary>Типы и коды</summary><div class="in small">Фаза — auto, L1, L2, L3 или 3. Прокладка — A2, B2, C. По умолчанию тип custom, параметры защиты подбираются автоматически. Проверь их вручную.${[E.ROOMS,E.KINDS].map(o=>`<ul>${Object.entries(o).map(([k,v])=>`<li>${k} — ${esc(v.name||v)}</li>`).join('')}</ul>`).join('')}</div></details></div>`);
    const ta=el.querySelector('textarea'), btn=el.querySelector('[data-apply]'), msg=el.querySelector('[role=status]');
    let lines=[];
    ta.oninput=()=>{
      btn.disabled=true;
      try{
        lines=W.parse(ta.value);
        if(cfg.phases===1 && lines.some(l=>l.ph===3 || ['L2','L3'].includes(l.phase))) throw Error('В таблице есть другие фазы. Сначала выбери трёхфазный ввод.');
        if(cfg.lines.length+lines.length>100) throw Error('Получится больше 100 линий. Раздели проект на несколько щитов.');
        const r=E.build({...cfg,lines:[...cfg.lines,...lines]});
        msg.textContent=`Будет добавлено ${lines.length}. Всего линий ${r.lines.length}. Ошибок в расчёте ${r.checks.filter(c=>c.level==='err').length}. Исходные линии останутся.`;
        btn.disabled=false;
      }catch(e){msg.textContent=e.message;}
    };
    el.querySelector('input').onchange=async e=>{
      const file=e.target.files[0]; if(!file) return;
      if(file.size>100000){msg.textContent='Выбери файл до 100 КБ';btn.disabled=true;return;}
      try { ta.value=await file.text();ta.oninput(); } catch {msg.textContent='Файл не читается';btn.disabled=true;}
    };
    el.querySelector('[data-demo]').onclick=()=>{ta.value=example;ta.oninput();};
    btn.onclick=()=>{S.closeSheet();apply(lines);};
  };

  W.csv = rows => '\uFEFF'+rows.map(row=>row.map(v=>{
    const t=String(v??'');
    return '"'+(/^[\s]*[=+\-@]/.test(t)?"'":'')+t.replace(/"/g,'""')+'"';
  }).join(';')).join('\r\n');
  const cash = n=>n.toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₽';
  // Метраж складывается из нескольких линий. Убираем шум вида 0.1+0.2,
  // затем округляем каждую позицию до копеек, как в разборе сметы.
  const scaled=n=>BigInt(Math.round(n*1e6));
  W.cost = (bom,prices) => {
    let cents=0, count=0;
    const rows=bom.map(b=>{
      const item=prices[b.name] || {}, p=Number(item.price);
      const qty=Number(b.qty.toFixed(6));
      const ok=String(item.price??'').trim()!=='' && Number.isFinite(p) && p>=0 && p<=1e9 && Number.isFinite(qty) && qty>0 && qty<=9e9;
      const sub=ok?Number((scaled(qty)*scaled(p)+5000000000n)/10000000000n):null;
      if(ok){count++;cents+=sub;}
      return [b.name,qty,b.unit,item.code||'',ok?p:'',sub===null?'':sub/100];
    });
    return {rows, count, sum:cents/100};
  };
  W.estimateCSV=(R,prices)=>{
    const c=W.cost(R.bom,prices);
    return W.csv([[R.cfg.name,R.blocked?'Ошибки проекта':'Учебная оценка'],
      ['Позиция','Количество','Ед.','Артикул','Цена, руб.','Сумма, руб.'],
      ...c.rows,['Итого','','','','Заполнено '+c.count+' из '+c.rows.length,c.sum]]);
  };
  W.estimate = (el,R,opts) => {
    const prices=opts.prices||{};
    el.innerHTML=`<div class="stack"><div class="st-head estimate-head"><div aria-live="polite"><b data-cost></b><span data-progress></span></div><a href="#products" data-go="products" class="btn">${S.icon('book')}Паспорта</a><button class="btn" data-csv>${S.icon('download')}Смета CSV</button></div>
      <p class="small muted">Сумма учитывает только заполненные цены. Сверь артикулы, совместимость и запас кабеля.${opts.keep?' Цены сохраняются в проекте.':''}</p>
      <div class="estimate"><div class="cost-columns" aria-hidden="true"><span>Материалы и количество</span><span>Артикул</span><span>Цена за ед., ₽</span><span>Сумма</span></div>${R.bom.map((b,i)=>`<div class="st-cost"><span>${esc(b.name)}<small>${f(b.qty,2)} ${esc(b.unit)}</small></span><label><span>Артикул</span><input class="inp" aria-label="Артикул ${i+1}" data-price="${i}" data-key="code" placeholder="Артикул" maxlength="60" value="${esc(prices[b.name]?.code)}"></label><label><span>Цена за ед., ₽</span><input class="inp" aria-label="Цена ${i+1}" data-price="${i}" data-key="price" placeholder="Цена, ₽" type="number" step="0.01" min="0" max="1000000000" inputmode="decimal" value="${esc(prices[b.name]?.price)}"></label><b></b></div>`).join('')}</div></div>`;
    const update=()=>{
      const c=W.cost(R.bom,prices);
      el.querySelector('[data-cost]').textContent=c.count?cash(c.sum):'Введи цены';
      el.querySelector('[data-progress]').textContent=`С ценой ${c.count} из ${R.bom.length}`;
      el.querySelectorAll('.st-cost b').forEach((b,i)=>b.textContent=c.rows[i][5]===''?'—':cash(c.rows[i][5]));
    };
    el.oninput=e=>{
      const t=e.target, b=R.bom[t.dataset.price]; if(!b) return;
      if(!t.validity.valid) t.setAttribute('aria-invalid','true'); else t.removeAttribute('aria-invalid');
      (prices[b.name] ||= {})[t.dataset.key]=t.validity.valid?t.value:'';
      update(); opts.keep?.(prices);
    };
    el.querySelector('[data-csv]').onclick=()=>{
      S.saveFile('Смета.csv',W.estimateCSV(R,prices),'text/csv;charset=utf-8');
    };
    update();
  };
  W.audit = R => `<div class="stack"><div><h2 class="h3">Защита линий</h2><p class="small muted">Токи оценены для медного многожильного кабеля с ПВХ-изоляцией. Проверь способ прокладки и поправки в параметрах каждой линии.</p></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Линия</th><th>Прокладка</th><th>Нагрузка ≤ автомат ≤ допустимый ток</th><th>Потеря</th></tr></thead><tbody>${R.lines.map(l=>l.cableStatus
      ? `<tr><td>${esc(l.name)}</td><td>${esc(l.cableStatus)}</td><td>${l.kind==='spare'?'Нет отходящего кабеля':'Кабель требует отдельного расчёта'}</td><td>—</td></tr>`
      : `<tr><td>${esc(l.name)}</td><td>${esc(l.method)} × ${f(l.factor,2)}</td><td class="${l.I>l.In||l.In>l.iz?'limit':''}">${f(l.I,2)} ${l.I>l.In?'>':'≤'} ${l.In} ${l.In>l.iz?'>':'≤'} ${f(l.iz,2)} А</td><td>${f(l.du,2)} %</td></tr>`).join('')}</tbody></table></div>
    <details class="acc"><summary>Селективность · ${R.selectivity.length} пар</summary><div class="in stack-sm"><p>Для подтверждения нужны паспортные кривые, таблицы производителя и ток КЗ. Разница номиналов сама по себе ничего не гарантирует.</p>${R.selectivity.map(x=>`<p class="${x.state==='conflict'?'limit':''}"><b>${esc(x.up)} → ${esc(x.down)}</b> ${esc(x.text)}</p>`).join('')}</div></details></div>`;
  W.compare=R=>{
    const lines=[...R.lines].sort((a,b)=>a.num-b.num);
    const el=S.sheet('Сверка с проектом',`<div class="stack">
      <div class="row"><button class="btn" data-browse>Выбрать файл</button><input hidden type="file" accept="image/jpeg,image/png,image/webp,application/pdf"><span class="small muted" role="status">Фото или PDF до 20 МБ. Сверяй вручную. Файл останется на устройстве.</span></div>
      <div class="compare-grid" hidden><div class="compare-file"></div>
        <div class="stack-sm"><label for="compareLine">Линия проекта</label><select class="inp" id="compareLine">${lines.map((l,i)=>`<option value="${i}">${esc(l.devId)} · ${esc(l.name)}</option>`).join('')}</select>
        <div data-spec></div><p class="small muted">Сопоставь маркировку, номинал, защиту и кабель. Если данных нет, отметь, что нужно уточнить.</p>
        <div class="row"><button class="btn" data-note="Совпадает">Совпадает</button><button class="btn" data-note="Расхождение">Расхождение</button><button class="btn" data-note="Уточнить">Уточнить</button></div>
        <div data-completed role="status"></div><button class="btn" data-report>${S.icon('download')}Скачать сверку CSV</button>
        <p class="small muted">Скачай отметки перед закрытием. При выборе другого файла они сбросятся.</p></div>
      </div></div>`);
    el.closest('.sheet').classList.add('compare-dialog');
    const q=s=>el.querySelector(s), sel=q('select'), file=q('input'), msg=q('[role=status]'), box=q('.compare-file');
    const marks=lines.map(()=>''), original=msg.textContent;
    const show=()=>{
      const i=+sel.value,l=lines[i];
      q('[data-spec]').innerHTML=`<b>${esc(l.name)}</b>${W.details(l)}`;
      for(const b of el.querySelectorAll('[data-note]'))b.setAttribute('aria-pressed',String(marks[i]===b.dataset.note));
      q('[data-completed]').textContent=`Сверено ${marks.filter(Boolean).length} из ${lines.length} · расхождений ${marks.filter(x=>x==='Расхождение').length}`;
      q('[data-report]').disabled=!marks.some(Boolean);
    };
    q('[data-browse]').onclick=()=>file.click();
    sel.onchange=show;
    for(const b of el.querySelectorAll('[data-note]'))b.onclick=()=>{
      const i=+sel.value;
      marks[i]=marks[i]===b.dataset.note?'':b.dataset.note;
      const next=marks.findIndex((v,j)=>j>i&&!v);
      if(marks[i] && next>=0)sel.value=String(next);
      show();
    };
    q('[data-report]').onclick=()=>S.saveFile('Сверка.csv',W.csv([['Обозначение','Линия','Автомат','Кабель','УДТ','Ручная сверка'],...lines.map((l,i)=>[l.devId,l.name,l.curve+l.In,cableText(l),l.rcd?l.rt+' '+l.ma+' мА':'—',marks[i]||'Пропущено'])]),'text/csv;charset=utf-8');
    let url='',seq=0;
    const release=()=>{box.replaceChildren();if(url)URL.revokeObjectURL(url);url='';};
    el.closest('#sheetBg')._onDismiss=()=>{seq++;release();};
    file.onchange=async()=>{
      const f=file.files[0];file.value='';if(!f)return;
      const run=++seq;
      if(f.size>20*1024*1024){msg.textContent='Выбери файл до 20 МБ.';return;}
      try{
        const h=String.fromCharCode(...new Uint8Array(await f.slice(0,12).arrayBuffer()));
        if(run!==seq||!el.isConnected)return;
        const pdf=h.startsWith('%PDF-');
        const type=pdf?'application/pdf':h.startsWith('\x89PNG\r\n\x1a\n')?'image/png':h.startsWith('\xff\xd8\xff')?'image/jpeg':h.startsWith('RIFF')&&h.slice(8)==='WEBP'?'image/webp':'';
        if(!type){msg.textContent='Поддерживаются JPEG, PNG, WebP и PDF.';return;}
        release();
        url=URL.createObjectURL(f.slice(0,f.size,type));
        const doc=document.createElement(pdf?'object':'img');
        doc.title='Исходный документ';
        if(pdf){
          doc.type=type;doc.data=url;
          const link=document.createElement('a');link.textContent='Открыть PDF в новой вкладке';link.href=url;link.target='_blank';link.rel='noopener noreferrer';doc.appendChild(link);
        }else{
          doc.alt='Фото для сверки';
          doc.onclick=()=>doc.classList.toggle('actual');
          doc.onerror=()=>{if(doc.isConnected)msg.textContent='Не удалось показать фото. Проверь файл.';};
          doc.src=url;
        }
        box.appendChild(doc);sel.value='0';marks.fill('');show();q('.compare-grid').hidden=false;
        msg.textContent=pdf?'Ручная сверка PDF. Проверь нужные страницы.':'Ручная сверка. Нажми на фото для увеличения.';
      }catch{msg.textContent='Ошибка чтения. '+original;}
    };
  };
  W.normSearch=root=>{
    const el=root.querySelector('#normFilter'), out=root.querySelector('#normMatches');
    const data=[...S.rules.map(([text,code])=>[code,text,'']),...S.norms.flatMap(n=>[n.about,...n.points].map(p=>[n.code+' · '+n.title,p,'norm.'+n.id])),
      ...S.tables.map(t=>[t.title,t.about||t.cap||'','ref.tables',t.rows.flat().join(' ')]),
      ...S.formulas.map(t=>[t.name,t.about,'formula.'+t.id])];
    const clean=t=>S.strip(t).toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
    const index=data.map(x=>clean(x.join(' ')));
    el.oninput=()=>{
      const terms=el.value.trim().split(/\s+/).map(clean).filter(Boolean);
      root.querySelectorAll('section').forEach(s=>s.hidden=!!terms.length);
      const hits=data.filter((_,i)=>terms.every(t=>index[i].includes(t)));
      out.innerHTML=!terms.length?'':`<p class="small muted">Найдено ${hits.length}</p><div class="list">${hits.map(([a,b,url])=>`<${url?'a href="#'+url+'" data-go="'+url+'"':'div'} class="li"><span class="t"><b>${esc(a)}</b><span>${esc(S.strip(b||''))}</span></span></${url?'a':'div'}>`).join('')}</div>`;
    };
  };
  const intake=['Исходные данные и однолинейная схема сверены с проектом','Маркировка линий и аппаратов совпадает со схемой','Комплектность, корпуса и паспорта проверены','Получены результаты проверки непрерывности защитных проводников','Проверены протоколы сопротивления изоляции и автоматического отключения','Переданы исполнительная схема и протоколы испытаний'];
  W.acceptance=()=>{
    const key='shk:acceptance:1';
    let a=[]; try {a=JSON.parse(localStorage.getItem(key))||[];}catch{}
    const el=S.sheet('Проверка при приёмке',`<div class="stack"><p>Памятка для сверки документов. Измерения и испытания выполняет квалифицированный персонал по программе проверки. ГОСТ Р 50571.16-2019, раздел 6.4.</p>
      ${intake.map((v,i)=>`<label class="check"><input type="checkbox" ${a[i]?'checked':''}><span>${v}</span></label>`).join('')}
      <div class="st-head"><b data-count></b><button class="btn" data-reset>Сбросить</button></div></div>`);
    const list=[...el.querySelectorAll('input')];
    const update=()=>{a=list.map(x=>x.checked);el.querySelector('[data-count]').textContent=`Отмечено ${a.filter(Boolean).length} из ${list.length}`;try{localStorage.setItem(key,JSON.stringify(a));}catch{S.toast('Нет места для сохранения');}};
    el.onchange=update;
    el.querySelector('[data-reset]').onclick=()=>{const old=a;list.forEach(x=>x.checked=false);update();S.toast('Отметки сняты',{label:'Отменить',run:()=>{list.forEach((x,i)=>x.checked=old[i]);update();}});};update();
  };
})();
