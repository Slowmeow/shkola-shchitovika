/* Сведения об изделиях, сравнение и просмотр одного корпуса с локального диска. */
(function(){
  'use strict';
  const S=window.SHK, esc=x=>S.esc(String(x??'')), all=S.products;
  const category={
    mcb:['Автоматы','mcb','Выбирай исполнение по току, числу полюсов, характеристике и отключающей способности. Проверь условия защиты линии.'],
    box:['Щиты и боксы','box','Число модулей определяет вместимость. Проверь ещё глубину, способ монтажа, место под шины и прокладку проводов.'],
    rcd:['УЗО','rcd','Различай рабочий ток в амперах и дифференциальный ток в миллиамперах. Нужна отдельная защита от сверхтока.'],
    rcbo:['Дифавтоматы','rcbo','Проверь и защиту от сверхтока, и параметры дифференциальной защиты. У похожих корпусов характеристики могут различаться.'],
    rn:['Реле напряжения','rn','Сравни диапазоны и время отключения. Схема коммутации зависит от исполнения и нагрузки.'],
    sw:['Выключатели нагрузки','vn','Проверь назначение и число полюсов. Функции защиты смотри в паспорте.'],
    spd:['УЗИП','spd','Сравни тип, защитный уровень и номинальный разрядный ток. Проверь схему заземления.'],
    km:['Контакторы','contactor','Напряжение катушки и допустимая нагрузка на контакты — разные параметры.'],
    timer:['Таймеры','timer','Проверь питание, режим программирования и характеристики выходного контакта.'],
    lamp:['Индикаторы','ind','Сопоставь тип тока и напряжение цепи с маркировкой лампы.'],
    socket:['Розетки','dinsock','Проверь исполнение и занимаемое место на рейке.'],
    nbus:['Шины','nbus','Проверь сечение подключаемых проводников и количество клемм.'],
    cross:['Кросс-модули','cross','Сопоставь сечения входов и выходов и число полюсов.'],
    meter:['Счётчики','meter1','Способ включения и число фаз указаны в документации.'],
    bell:['Звонки','ind','Проверь напряжение питания и допустимую длительность включения.'],
    other:['Дополнения','mcb','Совместимость с основным устройством определяется документацией серии.']
  };
  const id=d=>d.brand+' · '+d.art;
  const folded=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/[\s._–—-]+/g,'');
  const spec=d=>Object.fromEntries(d.spec);
  const title=d=>d.name.replace(/Автоматический выключатель дифференциального тока/ig,'Дифавтомат').replace(/Автоматический выключатель/ig,'Автомат');
  const entries=all.map(d=>({d,key:folded([d.art,d.brand,d.name,category[d.kind][0],...d.spec.map(x=>x[1])].join(' '))}));
  const order=['MVA20-1-016-C','mcb6-1-16C-av','MVA20-1-010-C','MVA20-1-025-C','MKM14-N-24-31-Z','KR5-KP12-N-24-41'];
  const rank=d=>{const i=order.indexOf(d.art);return i<0?order.length:i;};
  entries.sort((a,b)=>rank(a.d)-rank(b.d)||a.d.name.localeCompare(b.d.name,'ru',{numeric:true}));
  const pick=key=>all.find(x=>x.art===key);
  const vals=['Модулей','Рядов','Номинальный ток','Характеристика','Отключающая способность','Номин ток утечки','Полюсов','Монтаж','Защита корпуса','Ширина','Высота','Глубина'];
  const byKind=(kind)=>all.filter(x=>x.kind===kind);
  const words=d=>{const f=spec(d);return vals.filter(k=>f[k]).map(k=>[k,f[k]]);};
  function thumb(d){
    if(d.kind==='box'){
      const rows=Math.min(8,Number(spec(d)['Рядов'])||1);
      const n=Math.max(2,Math.min(16,Math.round((Number(spec(d)['Модулей'])||12)/rows)));
      const w=n*7+18,h=rows*24+16;
      return `<svg aria-label="Схематичный вид компоновки" viewBox="0 0 ${w+13} ${h+12}"><path fill="#8da4bc" d="M3 9l8-6h${w}v${h}l-8 6z"/><rect x="3" y="9" width="${w}" height="${h}" rx="4" fill="#e2e8eb" stroke="#8594a4"/>${Array.from({length:rows},(_,i)=>`<g transform="translate(12 ${20+i*24})"><rect width="${n*7}" height="17" rx="1" fill="#3c5269"/><rect y="6" width="${n*7}" height="5" fill="#9fb4c5"/>${Array.from({length:n},(_,j)=>`<path stroke="#33465c" d="M${j*7} 5v7"/>`).join('')}</g>`).join('')}</svg>`;
    }
    const f=S.devices.find(x=>x.id===category[d.kind][1])?.face;
    if(!f||['other','bell','nbus','cross'].includes(d.kind))return S.art('gear');
    const data={...f,rating:'',sub:'',label:'',In:'',ma:''};
    if(d.poles)data.poles=d.poles;
    return S.devCard(data);
  }
  S.productLink=key=>{
    const kind=Object.keys(category).find(k=>category[k][1]===key);
    if(!kind)return '';
    return `<a class="btn product-link" href="#products.${kind}" data-go="products.${kind}">${S.icon('book')}Модели и паспорта · ${byKind(kind).length}</a>`;
  };
  S.docLink=d=>{
    const entries=all.filter(x=>x.sid && x.sid===d.sid && (!x.poles||d.poles===x.poles));
    if(!entries.length)return '';
    const route='products.'+d.sid;
    return `<a class="btn" target="_blank" rel="noopener" href="#${route}" title="Открыть серию в отдельной вкладке">Серия ↗</a>`;
  };
  function details(a,b){
    const labels=[...new Set([...vals,...a.spec.map(x=>x[0]),...(b?b.spec.map(x=>x[0]):[])])];
    const x=spec(a),y=b?spec(b):{};
    const rows=labels.filter(k=>x[k]||y[k]).map(k=>`<div class="spec-row${b&&x[k]!==y[k]?' different':''}"><span>${esc(k)}</span><b>${esc(x[k]||'—')}</b>${b?`<b>${esc(y[k]||'—')}</b>`:''}</div>`);
    const show=b?6:4;
    return `<div class="specs${b?' paired':''}">${rows.slice(0,show).join('')}${rows.length>show?`<details><summary>Все характеристики · ${rows.length}</summary>${rows.slice(show).join('')}</details>`:''}</div>`;
  }
  const doc=d=>`<div class="document-links">${d.docs.map(([name,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${S.icon('doc')}${esc(name)} ↗</a>`).join('')}<a target="_blank" rel="noopener noreferrer" href="${esc(d.link)}">Карточка · ${esc(d.brand)} ↗</a></div>`;
  const remember={};
  S.view('products',{
    tab:'ref',parent:'ref',
    render(){return `<div class="wrap device-guide">
      <div class="guide-head"><h1 class="h1">Аппараты и щиты</h1><span>${all.length}</span></div>
      <div class="catalog-filter"><select class="inp" data-family aria-label="Вид оборудования"><option value="">Все виды</option>${Object.entries(category).map(([k,t])=>`<option value="${k}">${t[0]} · ${byKind(k).length}</option>`).join('')}</select>
      <input type="search" class="inp" aria-label="Найти по названию или артикулу" data-model-search placeholder="Название или артикул"></div>
      <div data-catalog></div></div>`;},
    mount(root,arg){
      const el=root.querySelector('[data-catalog]'),input=root.querySelector('[data-model-search]'),select=root.querySelector('[data-family]');
      const series=all.find(x=>x.sid&&x.sid===arg);
      const state=remember[arg]||(remember[arg]={kind:series?.kind||(Object.hasOwn(category,arg)?arg:''),series:series?.sid,q:'',one:pick(arg)?.art,two:''});
      select.value=state.kind;input.value=state.q;
      let cancel=()=>{},matches=[],a,b;
      S.cleanup.push(()=>cancel());
      function options(list,d){return list.map(x=>`<option value="${esc(x.art)}"${d===x?' selected':''}>${esc(id(x)+' · '+title(x))}</option>`).join('');}
      function col(d,other){
        const choices=other?entries.map(x=>x.d).filter(x=>x.kind===a.kind&&x!==a):matches;
        return `<section class="prod-column"><select class="inp" aria-label="${other?'Второе изделие':'Основное изделие'}" data-item="${other?'two':'one'}">${options(choices,d)}</select>
          <div class="prod-front"><div class="prod-img">${thumb(d)}</div><div class="prod-title"><span>${esc(id(d))}</span><b>${esc(title(d))}</b>${d.archived?'<span>Архивная модель</span>':''}</div></div>
          ${d.cad?`<button class="btn" data-inspect="${esc(d.art)}">${S.cubeIcon}В 3D</button>`:''}
          ${d.docs.length?`<a href="${esc(d.docs[0][1])}" class="btn" target="_blank" rel="noopener noreferrer">${S.icon('doc')}${/паспорт/i.test(d.docs[0][0])?'Паспорт':/каталог/i.test(d.docs[0][0])?'Каталог':'Документ'}</a>`:''}
        </section>`;
      }
      function paint(){
        cancel();
        const q=folded(state.q);
        matches=entries.filter(x=>(!state.kind||x.d.kind===state.kind)&&(!state.series||x.d.sid===state.series)&&x.key.includes(q)).map(x=>x.d);
        if(!matches.length){el.innerHTML='<div class="empty">Ничего не найдено.<br><button class="btn" data-reset>Сбросить фильтры</button></div>';return;}
        a=matches.find(x=>x.art===state.one)||matches[0];state.one=a.art;
        b=state.two?pick(state.two):null;
        if(b&&(a.kind!==b.kind||b===a))b=null;
        state.two=b?.art||'';
        const group=category[a.kind];
        el.innerHTML=`<div class="catalog-tools"><span aria-live="polite">${matches.indexOf(a)+1} / ${matches.length}</span>${matches.length>1?`<button class="btn" aria-label="Предыдущая модель" data-step="-1">${S.icon('back')}</button><button class="btn" aria-label="Следующая модель" data-step="1">${S.icon('next')}</button>`:''}
        ${state.series?'<button class="btn" data-reset>Все серии</button>':''}${byKind(a.kind).length>1?`<button class="btn" data-compare aria-pressed="${!!b}">${b?'К модели':'Сравнить'}</button>`:''}</div>
        <div class="prod-grid${b?' paired':''}">${col(a,false)}${b?col(b,true):''}</div><div data-spin></div>
        <small class="preview-note">На рисунке показан тип устройства. Сверяй исполнение по артикулу.</small>
        ${details(a,b)}
        <div class="why-choice"><b>На что смотреть</b><p>${group[2]}</p><a href="#device.${group[1]}" data-go="device.${group[1]}">Как устроено · ${group[0]} →</a></div>
        <h2 class="h3">Документы</h2>${[a,b].filter(Boolean).map(d=>`<section class="prod-doc"><b>${esc(id(d))}</b>${doc(d)}</section>`).join('')}`;
      }
      input.oninput=()=>{state.q=input.value;state.one=state.two='';paint();};
      select.onchange=()=>{state.kind=select.value;state.one=state.two=state.series=state.q=input.value='';paint();};
      el.addEventListener('change',e=>{if(e.target.dataset.item){state[e.target.dataset.item]=e.target.value;paint();}});
      el.addEventListener('click',e=>{
        const t=e.target.closest('button');if(!t)return;
        if(t.hasAttribute('data-step')){state.one=matches[(matches.indexOf(a)+Number(t.dataset.step)+matches.length)%matches.length].art;paint();el.querySelector('[data-step="'+t.dataset.step+'"]')?.focus({preventScroll:true});}
        if(t.hasAttribute('data-compare')){state.two=b?'':entries.find(x=>x.d.kind===a.kind&&x.d!==a).d.art;paint();}
        if(t.hasAttribute('data-reset')){select.value='';select.onchange();}
        if(t.hasAttribute('data-inspect')){
          cancel();const dock=el.querySelector('[data-spin]');
          cancel=S.inspectPart(dock,pick(t.dataset.inspect));
        }
      });
      paint();
    }
  });
})();
