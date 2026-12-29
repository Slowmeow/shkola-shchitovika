/* Сведения об изделиях, сравнение и просмотр одного корпуса с локального диска. */
(function(){
  'use strict';
  const S=window.SHK, esc=x=>S.esc(String(x??'')), all=S.products;
  const category={
    afdd:['УЗДП','uzdp','Сверь назначение и схему конкретного аппарата. Наличие защиты от дугового пробоя само по себе не подтверждает наличие других видов защиты.'],
    mcb:['Автоматы','mcb','Выбирай исполнение по току, числу полюсов, характеристике и отключающей способности. Проверь условия защиты линии.'],
    cable:['Кабели',null,'Сверь полную марку, число и сечение жил, напряжение и назначение. Руководство на серию не подтверждает качество конкретной партии.'],
    conduit:['Гофра и металлорукав',null,'Для крепления сверь наружный диаметр с оболочкой. Для прохода кабеля проверь внутренний диаметр. Уточни размеры по документации конкретной партии.'],
    fixing:['Крепёж для кабеля',null,'Для клипсы сверь наружный диаметр трубы. Для площадки проверь ширину стяжки и способ крепления к основанию.'],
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
    terminal:['Наконечники и зажимы',null,'Сверь материал жилы, диапазон сечений и технологию соединения по документу изделия.'],
    tools:['Инструмент',null,'Проверь вид наконечника, профиль матрицы и диапазон сечений.'],
    control:['Реле управления',null,'Найди на схеме выводы питания, входы управления и группу переключающих контактов. Для другой модификации назначение выводов может отличаться.'],
    sensor:['Свет и датчики',null,'Сверь питание, тип датчика и параметры нагрузки. Проверь, входит ли датчик в комплект.'],
    motor:['Силовая защита',null,'Сопоставь тип расцепителя и диапазоны регулировки с данными защищаемого оборудования.'],
    other:['Дополнения','mcb','Совместимость с основным устройством определяется документацией серии.']
  };
  const id=d=>d.brand+' · '+d.art;
  const folded=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/[х×]/g,'x').replace(/[,]/g,'.').replace(/[с]/g,'c').replace(/[а]/g,'a').replace(/(\d)\.(?=\d)/g,'$1,').replace(/[\s._()–—-]+/g,'');
  const search=(s,q)=>String(q).trim().split(/\s+/).every(t=>s.includes(folded(t)));
  const lesson={mcb:'mcb',box:'din',rcbo:'rcbo',rcd:'rcd',spd:'spd',rn:'rn',km:'contactor',timer:'light-control',nbus:'busbars',cross:'busbars',cable:'cables',terminal:'crimp',tools:'crimp',control:'contactor',sensor:'light-control',sw:'input',meter:'meter',motor:'choose'};
  const papers=S.seriesPapers||[];
  const baseDoc=url=>url.split('#')[0];
  const byURL=new Map(papers.map(d=>[d.url,d]));
  const jump=(route,label,active)=>`<a href="#${route}" data-go="${route}" ${active?'aria-current="page"':''}>${label}</a>`;
  const tabs=where=>`<nav class="library-switch" aria-label="Раздел справочника">${jump('products','Изделия',where==='items')}${jump('products.cable','Кабели',where==='cable')}${jump('products.papers','PDF · '+papers.length,where==='papers')}</nav>`;
  const paperState={q:'',brand:'',family:'',pass:false};
  const subgroup=(label,items,key)=>`<select class="inp" aria-label="${label}" data-lib="${key}"><option value="">${label}</option>${Array.from(new Set(items)).map(v=>`<option>${esc(v)}</option>`).join('')}</select>`;
  function showLibrary(root){
    root.innerHTML=`<div class="wrap device-guide"><div class="guide-head"><h1 class="h1">Документы серий</h1></div>${tabs('papers')}
      <div class="catalog-filter paper-filters"><input class="inp" type="search" data-lib="q" aria-label="Поиск по серии или артикулу" placeholder="Например, ВА47 или ВВГ">
      ${subgroup('Все группы',papers.map(d=>d.kind),'family')}${subgroup('Все марки',papers.map(d=>d.brand),'brand')}</div>
      <div class="catalog-tools"><button type="button" class="btn" data-pass>Только паспорта</button><span data-hits role="status"></span><button type="button" class="btn" data-clear>Сбросить</button></div>
      <p class="paper-note">Нажми на название, чтобы открыть PDF. Проверь серию и исполнение по маркировке.</p>
      <div data-papers></div></div>`;
    const find=x=>root.querySelector(x),s=paperState,linked=new Map();
    all.forEach(d=>d.docs.forEach(([,url])=>{const key=baseDoc(url);if(!linked.has(key))linked.set(key,new Set());linked.get(key).add(d);}));
    const rows=papers.map(p=>{const parts=Array.from(linked.get(p.url)||[]);return {p,parts,key:folded([p.name,p.brand,p.type,p.kind,...parts.map(d=>d.art+' '+d.name)].join(' '))};});
    const paint=()=>{
      const matches=rows.filter(({p,key})=>(!s.pass||/паспорт/i.test(p.type))&&(!s.brand||s.brand===p.brand)&&(!s.family||s.family===p.kind)&&search(key,s.q));
      find('[data-hits]').textContent=matches.length+' из '+papers.length;
      find('[data-pass]').setAttribute('aria-pressed',String(s.pass));
      find('[data-clear]').hidden=!(s.pass||s.q||s.brand||s.family);
      find('[data-papers]').innerHTML=matches.map(({p,parts})=>`<article class="paper-entry"><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"><small>${esc(p.brand)} · ${esc(p.type)} · ${p.pages} стр.</small><b>${esc(p.name)} ↗</b></a>${parts.length?`<a class="btn" href="#products.paper-${papers.indexOf(p)}" data-go="products.paper-${papers.indexOf(p)}">Изделия · ${parts.length}</a>`:''}</article>`).join('')||'<p class="empty">Сократи запрос или сбрось фильтры.</p>';
    };
    root.querySelectorAll('[data-lib]').forEach(x=>{x.value=s[x.dataset.lib];x.oninput=()=>{s[x.dataset.lib]=x.value;paint();};});
    find('[data-pass]').onclick=()=>{s.pass=!s.pass;paint();};
    find('[data-clear]').onclick=()=>{root.querySelectorAll('[data-lib]').forEach(x=>{s[x.dataset.lib]=x.value='';});s.pass=false;paint();find('input').focus();};
    paint();
  }
  const spec=d=>Object.fromEntries(d.spec);
  const title=d=>d.name.replace(/Автоматический выключатель дифференциального тока/ig,'Дифавтомат').replace(/Автоматический выключатель/ig,'Автомат');
  const entries=all.map(d=>({d,key:folded([d.art,d.brand,d.brand==='WAGO'?'Ваго':d.brand==='IEK'?'ИЭК':d.brand==='EKF'?'ЕКФ':'',d.name,category[d.kind][0],...d.spec.map(x=>x[1])].join(' '))}));
  const order=['MVA20-1-016-C','mcb6-1-16C-av','MVA20-1-010-C','MVA20-1-025-C','MKM14-N-24-31-Z','KR5-KP12-N-24-41','00-00018928'];
  const rank=d=>{const i=order.indexOf(d.art);return i<0?order.length:i;};
  entries.sort((a,b)=>rank(a.d)-rank(b.d)||a.d.name.localeCompare(b.d.name,'ru',{numeric:true}));
  const pick=key=>all.find(x=>x.art===key);
  const vals=['Модулей','Рядов','Номинальный ток','Характеристика','Отключающая способность','Номин ток утечки','Полюсов','Монтаж','Защита корпуса','Ширина','Высота','Глубина'];
  const byKind=(kind)=>all.filter(x=>x.kind===kind);
  const words=d=>{const f=spec(d);return vals.filter(k=>f[k]).map(k=>[k,f[k]]);};
  // У этих клемм в техническом листе явно указан один потенциал.
  const portCount=d=>d.brand==='WAGO' && spec(d)['Общих потенциалов']==='1'?Number(spec(d)['Гнёзд']):0;
  function connector(d){
    const count=portCount(d),lever=spec(d)['Зажим']==='Рычажный';
    const width=count*32+12;
    const port=i=>{
      const x=22+32*i;
      return `<g transform="translate(${x} 0)">
        <path d="M-13 25V76L-9 85H9L13 76V25Z" fill="#728797" stroke="#506376"/>
        <path d="M-10 34V71Q0 77 10 71V34" fill="#e1ecf0"/>
        <path d="M-6 40H6V68H-6Z" fill="#b07536"/>
        ${lever?`<path d="M-12 15L-9 10H9L12 15V59L8 64H-8L-12 59Z" fill="#ce5a0e" stroke="#994408"/>
        <rect x="-11" y="12" width="22" height="48" rx="4" fill="#ff8926"/>
        <path d="M-8 17H8M-8 21H8M-8 25H8M-8 29H8" stroke="#ffe0a2" stroke-width="2"/>
        <circle cy="49" r="5" fill="#e67115"/>`:'<rect x="-13" y="42" width="26" height="8" fill="#c5893e"/>'}
        <circle cy="80" r="11" fill="#43505d" stroke="#ebf2f6" stroke-width="2"/>
        <circle cy="80" r="7" fill="#111e2a"/><path d="M-5 83H5" stroke="#dfa95c" stroke-width="3"/>
      </g>`;
    };
    return `<svg role="img" aria-label="Схематичный вид зажима на ${count} проводников" viewBox="0 0 ${width} 112">
      <rect x="2" y="20" width="${width-4}" height="78" rx="8" fill="#c3d3de" stroke="#62778a" stroke-width="2"/>
      <rect x="4" y="23" width="${width-8}" height="46" rx="5" fill="#f3f6fa"/>
      <path d="M4 71 H${width-4}V90H4Z" fill="#96aabc"/>
      ${Array.from({length:count},(_,i)=>port(i)).join('')}</svg>`;
  }
  function contactLesson(d){
    const n=portCount(d);
    if(!n)return '';
    return `<section class="contact-demo" aria-label="Связь гнёзд">
      <h2>Какие гнёзда связаны?</h2>
      <p>Выбери одно гнездо на схеме.</p>
      <div class="contact-line">${Array.from({length:n},(_,i)=>`<button type="button" aria-pressed="false" aria-label="Гнездо ${i+1}" data-port="${i+1}">${i+1}</button>`).join('')}</div>
      <div role="status" data-contact-result>Гнёзд в клемме — ${n}. У них один потенциал.</div>
    </section>`;
  }
  const cableFields=[['Назначение','Все назначения'],['Сечение жилы','Любое сечение'],['Состав','Жилы и пары']];
  function wireValue(d,k){
    const v=spec(d);
    if(k!=='Состав')return v[k];
    return v['Пар']?'Пар · '+v['Пар']:'Жил · '+v['Жил'];
  }
  const wireOptions=cableFields.map(([key,label],i)=>{
    const values=[...new Set(byKind('cable').map(d=>wireValue(d,key)).filter(Boolean))];
    values.sort((a,b)=>i===1?parseFloat(a.replace(',','.'))-parseFloat(b.replace(',','.')):a.localeCompare(b,'ru',{numeric:true}));
    return `<select class="inp" data-wire="${i}" aria-label="${label}"><option value="">${label}</option>${values.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`;
  }).join('');
  function thumb(d){
    if(portCount(d))return connector(d);
    if(d.kind==='conduit'||d.kind==='fixing'){
      const svg=(label,drawing)=>`<svg role="img" aria-label="Условное изображение. ${label}" viewBox="0 0 116 116" fill="#c7d2da" stroke="#516477" stroke-width="2" stroke-linejoin="round">${drawing}</svg>`;
      if(d.kind==='conduit'){
        const metal=d.art.startsWith('CM'),dark=d.art.startsWith('CMP');
        const ribs=Array.from({length:10},(_,i)=>`<path d="M${31+i*7} 34 q${metal?-20:-14} 21 -3 48" fill="none" stroke="${dark?'#526472':metal?'#8294a5':'#b8c5ce'}" stroke-width="5"/>`).join('');
        const rope=spec(d)['С протяжкой (зондом)']==='Да'?'<path d="M25 57 Q11 52 3 65" fill="none" stroke="#e1a943" stroke-width="3"/>':'';
        return svg(metal?'Металлорукав':'Гофрированная труба',`<g transform="rotate(-24 58 58)"><path d="M24 33H91a11 25 0 0 1 0 50H24Z" fill="${dark?'#263645':metal?'#d4dfe8':'#e6ecf0'}"/>${ribs}<ellipse cx="24" cy="58" rx="13" ry="25"/><ellipse cx="24" cy="58" rx="9" ry="20" fill="#26394a"/>${rope}</g>`);
      }
      if(d.art.startsWith('CTA'))return svg('Клипса для трубы','<path d="M17 99V84H29Q4 54 28 20L40 28Q29 36 29 51a29 29 0 0 0 58 0Q87 36 76 28L88 20Q112 54 87 84H99V99Z"/><path d="M48 80h20v7H48z" fill="#596b76"/>');
      if(d.art.startsWith('UHP'))return svg('Площадка для стяжки','<rect x="14" y="14" width="88" height="88" rx="6"/><path fill="#f3f6f7" d="M21 31L31 21L58 42L85 21L95 31L74 58L95 85L85 95L58 74L31 95L21 85L42 58Z"/><path d="M42 53h32v10H42Z" fill="#354758"/>');
      return svg('Кабельная стяжка',`<path fill="none" stroke="${spec(d)['Цвет']==='Черный'?'#41515d':'#9aaab6'}" stroke-width="9" d="M66 70a30 30 0 1 1 1 -1L31 101"/><path d="M53 71L71 53L85 67L67 85Z"/><path d="M62 71l9 -9" stroke-width="4"/>`);
    }
    if(d.kind==='cable'){
      const f=spec(d),pairs=Number(f['Пар'])||0,n=pairs*2||Number(f['Жил'])||1;
      const r=n===1?26:n===2?18:n<5?14:n<7?11:n<10?9:n<14?7:Math.min(5.7,99/n);
      const shape=i=>{const a=i*2*Math.PI/n-Math.PI/2,ring=n>1?39-r:0;
        return `<g transform="translate(${58+ring*Math.cos(a)},${58+ring*Math.sin(a)})"><circle r="${r}" fill="${pairs&&i%2?'#9aacb9':'#e5e8e9'}"/><circle r="${r*.57}" fill="#b86434" stroke="#79401d"/><circle cx="${-r*.13}" cy="${-r*.14}" r="${r*.33}" fill="#f3b782"/></g>`;};
      return `<svg role="img" aria-label="Условное сечение. Жил ${n}" viewBox="0 0 116 116"><circle cx="58" cy="58" r="52" fill="#192633"/><circle cx="58" cy="58" r="44" fill="#596b76" stroke="#8999a3" stroke-width="2"/>${Array.from({length:n},(_,i)=>shape(i)).join('')}</svg>`;
    }
    if(d.kind==='box'){
      const rows=Math.min(8,Number(spec(d)['Рядов'])||1);
      const n=Math.max(2,Math.min(16,Math.round((Number(spec(d)['Модулей'])||12)/rows)));
      const w=n*7+18,h=rows*24+16;
      return `<svg aria-label="Схематичный вид компоновки" viewBox="0 0 ${w+13} ${h+12}"><path fill="#8da4bc" d="M3 9l8-6h${w}v${h}l-8 6z"/><rect x="3" y="9" width="${w}" height="${h}" rx="4" fill="#e2e8eb" stroke="#8594a4"/>${Array.from({length:rows},(_,i)=>`<g transform="translate(12 ${20+i*24})"><rect width="${n*7}" height="17" rx="1" fill="#3c5269"/><rect y="6" width="${n*7}" height="5" fill="#9fb4c5"/>${Array.from({length:n},(_,j)=>`<path stroke="#33465c" d="M${j*7} 5v7"/>`).join('')}</g>`).join('')}</svg>`;
    }
    if(!category[d.kind][1])return S.art('gear');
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
    const lead=a.kind==='cable'?['Жил','Пар','Сечение жилы','Напряжение','Наружный диаметр по каталогу','Наружные размеры по каталогу','Расчётная масса']:portCount(a)?['Гнёзд','Зажим','Зачистка','Однопроволочная жила','Тонкопроволочная жила','Ток по листу (IEC)']:[];
    const labels=[...new Set([...lead,...vals,...a.spec.map(x=>x[0]),...(b?b.spec.map(x=>x[0]):[])])];
    const x=spec(a),y=b?spec(b):{};
    const rows=labels.filter(k=>x[k]||y[k]).map(k=>`<div class="spec-row${b&&x[k]!==y[k]?' different':''}"><span>${esc(k)}</span><b>${esc(x[k]||'—')}</b>${b?`<b>${esc(y[k]||'—')}</b>`:''}</div>`);
    const show=b?6:4;
    return `<div class="specs${b?' paired':''}">${rows.slice(0,show).join('')}${rows.length>show?`<details><summary>Все характеристики · ${rows.length}</summary>${rows.slice(show).join('')}</details>`:''}</div>`;
  }
  const docsFor=d=>{
    const pages=new Set(d.docs.filter(([,u])=>u.includes('#page=')).map(([,u])=>baseDoc(u)));
    return d.docs.filter(([,u])=>!pages.has(u));
  };
  S.productDocs=docsFor;
  function sizeWarning(d){
    if(!d.sizeNote)return '';
    return `<div class="size-note"><b>3D · ${d.mesh.map(n=>S.fmt(n,2)).join(' × ')} мм</b>Размер сетки с выступами отличается от каталога. Для установки проверь чертёж.</div>`;
  }
  const doc=d=>`<div class="document-links">${docsFor(d).map(([name,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${S.icon('doc')}${esc(name)} ↗</a>`).join('')}${d.stepURL?`<a href="${esc(d.stepURL)}" target="_blank" rel="noopener noreferrer">${S.cubeIcon}Исходник STEP · IEK ↗</a>`:''}${d.docs.some(([,url])=>url===d.link)?'':`<a target="_blank" rel="noopener noreferrer" href="${esc(d.link)}">${/\.pdf/i.test(d.link)?'Каталог':'Карточка'} · ${esc(d.brand)} ↗</a>`}</div>`;
  function primaryDoc(d){
    const [label,url]=d.docs.find(([,u])=>d.kind==='cable'&&u.includes('#page='))||d.docs.find(x=>byURL.has(baseDoc(x[1])))||d.docs[0],pdf=byURL.get(baseDoc(url));
    const text=label.startsWith('Паспорт серии')?'Паспорт серии':pdf?.type==='Краткое руководство'?'Руководство':pdf?.type||(/паспорт/i.test(label)?'Паспорт':/каталог/i.test(label)?'Каталог':'Документ');
    const page=/#page=(\d+)$/.exec(url);
    return `<a href="${esc(url)}" class="btn" target="_blank" rel="noopener noreferrer">${S.icon('doc')}${esc(text)}${page?' · стр. '+page[1]:''} ↗</a>`;
  }
  function massExample(d){
    const value=spec(d)['Расчётная масса'];
    if(!value||d.kind!=='cable'||!value.endsWith('кг/км'))return '';
    return `<section class="mass-widget"><label>Длина кабеля <output data-length>100 м</output><input type="range" min="1" max="500" step="1" value="100" aria-label="Длина кабеля в метрах" data-mass></label><div><b data-weight></b><small>Без барабана и упаковки</small></div></section>`;
  }
  const remember=Object.create(null);
  S.view('products',{
    tab:'ref',parent:'ref',
    render(){return `<div class="wrap device-guide">
      <div class="guide-head"><h1 class="h1">Оборудование</h1><span>${all.length}</span></div><div data-switch></div>
      <div class="catalog-filter"><select class="inp" data-family aria-label="Вид оборудования"><option value="">Все виды</option>${Object.entries(category).map(([k,t])=>`<option value="${k}">${t[0]} · ${byKind(k).length}</option>`).join('')}</select>
      <input type="search" class="inp" aria-label="Найти по названию или артикулу" data-model-search placeholder="Название или артикул"></div>
      <div data-wires class="catalog-wires" hidden>${wireOptions}</div><div data-catalog></div></div>`;},
    mount(root,arg){
      if(arg==='papers'){showLibrary(root);return;}
      const paper=/^paper-\d+$/.test(arg)?papers[Number(arg.slice(6))]:null;
      const el=root.querySelector('[data-catalog]'),input=root.querySelector('[data-model-search]'),select=root.querySelector('[data-family]');
      const series=all.find(x=>x.sid&&x.sid===arg);
      const wires=root.querySelector('[data-wires]');
      const state=remember[arg]||(remember[arg]={kind:series?.kind||(Object.hasOwn(category,arg)?arg:''),series:series?.sid,q:'',one:pick(arg)?.art,two:'',paper:paper?.url,wire:['','','']});
      if(arg==='cable' && state.kind!=='cable')Object.assign(state,{kind:'cable',q:'',one:'',two:'',series:'',paper:''});
      select.value=state.kind;input.value=state.q;
      wires.querySelectorAll('select').forEach(x=>{
        x.value=state.wire[x.dataset.wire];
        x.onchange=()=>{state.wire[x.dataset.wire]=x.value;state.one=state.two='';paint();};
      });
      let cancel=()=>{},matches=[],a,b;
      S.cleanup.push(()=>cancel());
      function options(list,d){return list.map(x=>`<option value="${esc(x.art)}"${d===x?' selected':''}>${esc(id(x)+' · '+title(x))}</option>`).join('');}
      function col(d,other){
        const choices=other?entries.map(x=>x.d).filter(x=>x.kind===a.kind&&x!==a):matches;
        return `<section class="prod-column"><select class="inp" aria-label="${other?'Второе изделие':'Основное изделие'}" data-item="${other?'two':'one'}">${options(choices,d)}</select>
          <div class="prod-front"><div class="prod-img">${thumb(d)}</div><div class="prod-title"><span>${esc(id(d))}</span><b>${esc(b&&portCount(d)?title(d).replace('Соединительная клемма','Клемма').replace('Клемма для однопроволочных жил','Клемма PUSH WIRE'):title(d))}</b>${portCount(d)?`<strong class="strip-hint">Зачистка · ${esc(spec(d)['Зачистка'])}</strong>`:''}${d.archived?'<span>Архивная модель</span>':''}</div></div>
          ${(d.cad||S.studyFor(d))?`<button class="btn" data-inspect="${esc(d.art)}">${S.cubeIcon}${S.studyFor(d)?'Учебная 3D':'В 3D'}</button>`:''}
          ${d.docs.length?primaryDoc(d):''}${sizeWarning(d)}
        </section>`;
      }
      function paint(){
        cancel();
        const q=state.q;
        root.querySelector('[data-switch]').innerHTML=tabs(state.kind==='cable'?'cable':'items');
        wires.hidden=state.kind!=='cable';
        matches=entries.filter(x=>(!state.kind||x.d.kind===state.kind)&&(!state.series||x.d.sid===state.series)&&(!state.paper||x.d.docs.some(doc=>baseDoc(doc[1])===state.paper))&&search(x.key,q)&&state.wire.every((v,i)=>!v||wireValue(x.d,cableFields[i][0])===v)).map(x=>x.d);
        const exact=q.trim()&&matches.find(d=>d.art.toLowerCase()===q.trim().toLowerCase());
        if(exact)matches=[exact];
        if(!matches.length){el.innerHTML='<div class="empty">Ничего не найдено.<br><button class="btn" data-reset>Сбросить фильтры</button></div>';return;}
        a=matches.find(x=>x.art===state.one)||matches[0];state.one=a.art;
        b=state.two?pick(state.two):null;
        if(b&&(a.kind!==b.kind||b===a))b=null;
        state.two=b?.art||'';
        const group=category[a.kind];
        el.innerHTML=`<div class="catalog-tools"><span aria-live="polite">${matches.indexOf(a)+1} / ${matches.length}</span>${matches.length>1?`<button class="btn" aria-label="Предыдущая модель" data-step="-1">${S.icon('back')}</button><button class="btn" aria-label="Следующая модель" data-step="1">${S.icon('next')}</button>`:''}
        ${state.series||state.paper?'<button class="btn" data-reset>Все серии</button>':''}${byKind(a.kind).length>1?`<button class="btn" data-compare aria-pressed="${!!b}">${b?'К модели':'Сравнить'}</button>`:''}</div>
        <div class="prod-grid${b?' paired':''}">${col(a,false)}${b?col(b,true):''}</div><div data-spin></div>
        <small class="preview-note">${a.kind==='cable'?'Рисунок показывает число жил. Цвета, слои и расположение условны.':'Рисунок условный. Сверяй исполнение по артикулу.'}</small>
        ${a.kind==='cable'?`<div class="wire-readout">${[a,b].filter(Boolean).map(d=>{const f=spec(d);return `<div><b>${esc(f['Пар']?f['Пар']+' × 2':f['Жил'])} × ${esc(f['Сечение жилы'])}</b><span>${f['Пар']?'пар × жил в паре × сечение':'число жил × сечение одной'}</span>${f['Расчётная масса']?`<span class="cable-mass">${esc(f['Расчётная масса'])} · ${f['Наружный диаметр по каталогу']?'Ø ':''}${esc(f['Наружный диаметр по каталогу']||f['Наружные размеры по каталогу'])}<br>По каталогу завода</span>`:''}</div>`;}).join('')}</div>`:''}
        ${!b?contactLesson(a)+massExample(a):''}
        ${details(a,b)}
        <div class="why-choice"><b>На что смотреть</b><p>${group[2]}</p>${lesson[a.kind]?jump('lesson.'+lesson[a.kind],'Урок · '+group[0]+' →'):group[1]?jump('device.'+group[1],'Как устроено →'):''}</div>
        <h2 class="h3">Документы</h2>${[a,b].filter(Boolean).map(d=>`<section class="prod-doc"><b>${esc(id(d))}</b>${doc(d)}</section>`).join('')}`;
        const slider=el.querySelector('[data-mass]');
        if(slider){
          const kg=parseFloat(spec(a)['Расчётная масса'].replace(',','.'));
          slider.oninput=()=>{
            el.querySelector('[data-length]').textContent=slider.value+' м';
            el.querySelector('[data-weight]').textContent='≈ '+S.fmt(kg*Number(slider.value)/1000,2)+' кг';
          };
          slider.oninput();
        }
      }
      input.oninput=()=>{state.q=input.value;state.one=state.two='';paint();};
      select.onchange=()=>{
        if(arg==='cable'&&select.value!=='cable'){
          remember['']={kind:select.value,q:'',one:'',two:'',wire:['','','']};
          state.wire.fill('');state.q=state.one=state.two='';S.go('products');return;
        }
        if(arg!=='cable'&&select.value==='cable'){delete remember.cable;S.go('products.cable');return;}
        state.wire.fill('');wires.querySelectorAll('select').forEach(x=>x.value='');state.kind=select.value;state.one=state.two=state.series=state.paper=state.q=input.value='';paint();};
      el.addEventListener('change',e=>{if(e.target.dataset.item){state[e.target.dataset.item]=e.target.value;paint();}});
      el.addEventListener('click',e=>{
        const t=e.target.closest('button');if(!t)return;
        if(t.hasAttribute('data-port')){
          const box=t.closest('.contact-demo'),on=t.getAttribute('aria-pressed')!=='true';
          box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===t&&on)));
          t.parentElement.classList.toggle('on',on);
          box.querySelector('[data-contact-result]').innerHTML=on?`<strong>Гнездо ${esc(t.dataset.port)} связано со всеми остальными.</strong>Внутри одна общая токоведущая часть. Если подать сюда фазу и нейтраль, возникнет короткое замыкание.`:`Гнёзд в клемме — ${portCount(a)}. У них один потенциал.`;
        }
        if(t.hasAttribute('data-step')){state.one=matches[(matches.indexOf(a)+Number(t.dataset.step)+matches.length)%matches.length].art;paint();el.querySelector('[data-step="'+t.dataset.step+'"]')?.focus({preventScroll:true});}
        if(t.hasAttribute('data-compare')){state.two=b?'':(matches.find(d=>d.kind===a.kind&&d!==a&&d.brand===a.brand)||entries.find(x=>x.d!==a&&x.d.kind===a.kind&&x.d.brand===a.brand&&x.d.art.split('-')[0]===a.art.split('-')[0])?.d||entries.find(x=>x.d.kind===a.kind&&x.d!==a).d).art;paint();}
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
