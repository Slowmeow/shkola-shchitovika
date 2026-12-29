/* Урок — ссылка на существующую тему курса. Для каждой темы меняем только
   исходные условия учебной копии и проверяем наблюдаемый результат в ней. */
(function(){
  'use strict';
  const S=window.SHK,C=S.simCircuit,esc=S.esc;
  const stages=['Найди','Изучи','Выполни','Проверь'];
  const off=(c,id)=>{if(c.on[id])C.act(c,'toggle',id);};
  const supplyOff=c=>off(c,'QF1');
  const pattern=r=>r.lights.map(l=>l.on?'1':'0').join('');
  const light=(r,id)=>r.lights.find(l=>l.id===id);
  const bar=(r,id)=>r.buses.find(b=>b.id===id);
  const countGroup=c=>S.edCore.bom(c.P).find(x=>x.art===C.product(c.P.devs[1])?.art)?.qty;
  const exercises={
    switches:{
      name:'Настенная клавиша',target:'S1',find:'Найди выключатель S1 в мастерской.',
      study:'Клавиша управляет одной лампой. Сравни её действие с положением рычагов в щите.',
      action:'Погаси свет в мастерской клавишей S1.',toggle:'S1',
      done:(r,c)=>!c.on.S1&&c.on.QF2&&pattern(r)==='011',
      question:'Что стало с автоматом QF2?',choices:['Отключился','Остался включён'],correct:1,
      result:'S1 разомкнул ветвь лампы. Автомат остался включён.'
    },
    mcb:{
      name:'Групповой автомат',target:'QF2',find:'Найди в щите автомат QF2.',
      study:'QF2 — обозначение на схеме. Посмотри на маркировку аппарата и проверь, какую линию он питает.',
      action:'Отключи QF2 и посмотри на три лампы.',toggle:'QF2',
      done:(r,c)=>!c.on.QF2&&pattern(r)==='011',
      question:'Где погас свет?',choices:C.rooms,correct:0,
      result:'QF2 питает мастерскую. Это ручное переключение. Расцепители здесь не испытывались.'
    },
    input:{
      name:'Общая подача',target:'QF1',find:'Найди вводной автомат QF1.',
      study:'От ввода расходятся три группы. Клавиши в помещениях сейчас включены.',
      action:'Отключи QF1. Проверь мастерскую, прихожую и двор.',toggle:'QF1',
      done:(r,c)=>!c.on.QF1&&pattern(r)==='000',
      question:'Сколько ламп погасло от одного рычага?',choices:['Одна','Две','Три'],correct:2,
      result:'Ввод питал все три группы. Клавиши остались в прежних положениях.'
    },
    'series-parallel':{
      name:'Две ветви',target:'H2',find:'Найди погасшую лампу в прихожей.',
      setup:c=>off(c,'S2'),
      study:'Одна ветвь уже разомкнута. Проверь, влияет ли отключение двора на третью ветвь.',
      action:'Выключи свет во дворе клавишей S3.',toggle:'S3',
      done:(r,c)=>!c.on.S3&&pattern(r)==='100',
      question:'Где свет остался включён?',choices:C.rooms,correct:0,
      result:'У мастерской своя параллельная ветвь. Ток в ней сохранился.'
    },
    danger:{
      name:'Погасшая лампа',target:'H3',find:'Найди погасшую лампу во дворе.',
      setup:c=>C.act(c,'core','H3','N'),
      study:'В модели оборван N. Тока через лампу нет, но фаза к ней подходит. Не касайся оборудования.',
      action:'Останови опыт. Отключи общий ввод QF1 в модели.',toggle:'QF1',
      done:(r,c)=>!c.on.QF1&&!light(r,'H3').neutral&&!light(r,'H3').phase,
      question:'Погасшая лампа доказывает отсутствие напряжения?',choices:['Да','Нет'],correct:1,
      result:'При обрыве N свет пропал ещё до отключения ввода. Проверять отсутствие напряжения по свету нельзя.'
    },
    touch:{
      name:'Скрытый обрыв PE',target:'H3',find:'Найди горящий светильник во дворе.',
      setup:c=>C.act(c,'core','H3','PE'),
      study:'У корпуса потеряна связь с PE. При повреждении изоляции прикосновение может быть опасным.',
      action:'Останови опыт кнопкой QF1. В реальности не касайся корпуса.',toggle:'QF1',
      done:(r,c)=>!c.on.QF1&&!light(r,'H3').pe,
      question:'Почему лампа горела до остановки?',choices:['PE был исправен','Цепь L–N замкнута'],correct:1,
      result:'Свет не подтверждает целостность PE. Огради доступ и вызови специалиста.'
    },
    cables:{
      name:'Кабель в разрезе',target:'wall',panel:'route',find:'Найди трассу над щитом.',
      study:'Сравни общую оболочку и изолированные жилы. Состав образца берётся из каталога.',
      action:'Открой «Кабель 3D» и выбери образец с пятью жилами.',
      done:(r,c,w)=>w.tab==='section'&&S.simRouting.wall(w).cores===5,
      question:'Что изменил выбор пяти жил?',choices:['Образец кабеля','Число ламп','Схему щита'],correct:0,
      result:'В разрезе пять жил в общей оболочке. Связи учебного щита остались прежними.'
    },
    laying:{
      name:'Кабель в гофре',target:'wall',panel:'route',find:'Найди гофру над щитом.',
      study:'Внутри гофры есть зонд. Пока кабель движется по трассе, видимый остаток зонда уменьшается.',
      action:'На вкладке «Стена» протяни кабель через гофру до конца и сними протяжку.',
      done:(r,c,w)=>w.detached&&w.progress===1&&S.simRouting.wall(w).sleeve?.spec.some(([k,v])=>k==='Тип'&&v==='Гофра с протяжкой'),
      question:'Что определяет длину участка в ведомости?',choices:['Число клипс','Цвет трубы','Путь по стене'],correct:2,
      result:'Длину задаёт путь с изгибами. Этот опыт не проверяет пригодность реальной трубы.'
    },
    din:{
      name:'Места на рейке',target:'panel',panel:'bus',find:'Найди щит с четырьмя автоматами.',
      setup:supplyOff,
      study:'Каждый из этих автоматов занимает один модуль. На исходной рейке свободных мест нет.',
      action:'Выбери корпус на 8 модулей. Оставь четыре автомата.',
      done:r=>r.capacity===8&&r.free===4,
      question:'Сколько мест теперь свободно?',choices:['Два','Четыре','Восемь'],correct:1,
      result:'Восемь мест, четыре заняты. Глубину и крепления нужно проверять отдельно.'
    },
    layout:{
      name:'Положение шины',target:'PE',panel:'bus',find:'Найди шину с маркировкой PE.',
      setup:supplyOff,
      study:'В маленьком щите вдоль боковой стенки есть место для более длинной шины.',
      action:'Перенеси PE на боковую стенку. Выбери 8 мест на шине.',
      done:r=>{const b=bar(r,'PE');return b.n===8&&S.edCore.vert(b.zone);},
      question:'Что подтвердил поворот в модели?',choices:['Размещение на эскизе','Допуск изготовителя'],correct:0,
      result:'По геометрии эскиза шина помещается. Допустимую ориентацию проверяют по документации.'
    },
    busbars:{
      name:'Свободные зажимы',target:'N1',panel:'bus',find:'Найди шину с буквой N на синей опоре.',
      setup:supplyOff,
      study:'Здесь у ввода и каждой из трёх отходящих линий отдельный зажим N.',
      action:'Оставь на шине N три места. Посмотри, что потеряло связь.',
      done:r=>bar(r,'N1').n===3&&bar(r,'N1').missing===1,
      question:'Сколько жил осталось без зажима?',choices:['Ни одной','Одна','Две'],correct:1,
      result:'Вместе с вводом требуется четыре места. В модели одна жила осталась свободной.'
    },
    connections:{
      name:'Общий зажим',target:'QF2',panel:'circuit',find:'Найди QF2 в учебном щите.',
      setup:supplyOff,
      study:'Ввод модели выключен. Проверим спорный вариант, в котором два проводника заведены в один зажим.',
      action:'Только в модели выбери QF2 для S2, оставив S1 на QF2. Ввод не включай.',
      done:(r,c)=>!c.on.QF1&&r.links.S1==='QF2'&&r.links.S2==='QF2',
      question:'Чем подтвердить допустимость именно этих жил?',choices:['Внешним видом','Цветом','Документом изготовителя'],correct:2,
      result:'Нужны данные о зажиме и сочетании жил. Факт соединения в модели допуска не даёт.'
    },
    faults:{
      name:'Разрыв линии',target:'H2',panel:'circuit',find:'Найди погасшую лампу в прихожей.',
      setup:c=>C.act(c,'link','S2',''),
      study:'Другие ветви работают. Проверь на схеме участок от QF3 до S2.',
      action:'Отключи QF1 в модели. Свяжи S2 с QF3, затем включи QF1.',
      done:r=>r.links.S2==='QF3'&&pattern(r)==='111'&&light(r,'H2').switchId==='S2',
      question:'Где был разрыв?',choices:['На вводе','Между QF3 и S2','На шине PE'],correct:1,
      result:'Свет вернулся после восстановления одной связи. Две соседние линии не менялись.'
    },
    'old-panel':{
      name:'Старые подписи',target:'QF4',find:'Найди автомат QF4 с подписью «Прихожая».',
      setup:c=>{C.act(c,'label','QF4','Прихожая');C.act(c,'label','QF3','Двор');},
      study:'Подписи перепутаны. Сравни надпись на корпусе с фактическим результатом переключения.',
      action:'Отключи QF4 и посмотри, что изменилось.',toggle:'QF4',
      done:(r,c)=>!c.on.QF4&&pattern(r)==='110',
      question:'Какую зону на самом деле питал QF4?',choices:C.rooms,correct:2,
      result:'Погас свет во дворе. Назначение определяют фактические связи.'
    },
    estimate:{
      name:'Количество в смете',target:'QF2',panel:'bus',find:'Найди групповой автомат QF2.',
      setup:c=>{supplyOff(c);C.act(c,'case',8);},
      study:'Вводной аппарат другого номинала. Сравни количество одинаковых групповых автоматов до и после добавления резерва.',
      action:'Нажми «Ещё автомат» один раз. Ввод оставь выключенным.',
      done:(r,c)=>countGroup(c)===4,
      question:c=>'Сколько автоматов с артикулом '+C.product(c.P.devs[1]).art+' войдёт в смету?',choices:['Четыре','Три','Пять'],correct:0,
      result:'Три групповых и один резервный. Зайди в смету и проверь количество по артикулу.'
    }
  };
  const ids=Object.freeze(Object.keys(exercises));
  function get(id){
    if(typeof id!=='string'||!Object.hasOwn(exercises,id))return null;
    const lesson=S.lessonIndex?.[id];
    return lesson?{id,title:lesson.title,panel:null,...exercises[id]}:null;
  }
  const start=id=>get(id)?{id,step:0,tried:0,won:false,miss:false}:null;
  function restore(raw){
    const t=start(raw?.id);
    if(!t||!Number.isInteger(raw.step)||raw.step<0||raw.step>4||!Number.isSafeInteger(raw.tried)||raw.tried<0)return null;
    return {...t,step:raw.step,tried:raw.tried,won:raw.step===4,miss:raw.step===3&&raw.miss===true};
  }
  function prepare(t,work){
    const d=get(t?.id);
    if(!d||t.step!==0)return false;
    d.setup?.(work.c);
    return true;
  }
  function evaluate(t,work,op,id){
    const d=get(t?.id);
    if(!d||t.won)return false;
    if(t.step===0){
      if(!['learn-find','inspect'].includes(op)||id!==d.target)return false;
    }else if(t.step===1){
      if(op!=='learn-next')return false;
    }else{
      const {c,routing}=work;
      if(!d.done(C.read(c),c,routing)){
        if(t.step===3){t.step=2;t.miss=false;return true;}
        return false;
      }
      if(t.step===3){
        if(op!=='learn-check'||!d.choices.some((_,i)=>String(i)===String(id)))return false;
        if(+id!==d.correct){t.miss=true;t.tried++;return true;}
      }
    }
    t.miss=false;t.step++;t.won=t.step===4;
    return true;
  }
  function stepOf(progress,id){
    const n=progress?.[id];
    return Number.isInteger(n)&&n>=0&&n<=4?n:0;
  }
  const mark=n=>n===4?' ✓':n?' · '+n+'/4':'';
  function entry(id){
    const d=get(id);if(!d)return S.simJobUI?.entry(id)||'';
    const n=stepOf(S.simulation?.lessonProgress?.(),id);
    return `<a class="btn sim-entry" style="grid-column:1/-1;justify-self:start;white-space:normal;text-align:left" href="#sim.${id}" data-go="sim.${id}">${S.cubeIcon||''}Войти в мир${mark(n)}</a>`;
  }
  function menu(progress={}){
    return '<nav class="sim-learn-menu" aria-label="Практика по урокам">'+ids.map(get).filter(Boolean).map(d=>
      `<a class="sim-learn-item" title="${esc(d.title)}" data-go="sim.${d.id}" href="#sim.${d.id}"><span>${esc(d.name)}${mark(stepOf(progress,d.id))}</span>${S.icon('next')}</a>`).join('')+'</nav>';
  }
  function lesson(t,work,panel=''){
    const d=get(t?.id);if(!d)return '';
    const main=(act,text,id='')=>`<button class="btn primary sim-learn-main" type="button" data-act="${act}" data-id="${id}">${esc(text)}</button>`;
    const href=`href="#lesson.${d.id}" data-go="lesson.${d.id}"`;
    const back=`<a class="sim-learn-back" ${href} title="${esc(d.title)}">${S.icon('book')}Урок</a>`;
    const body=[d.find,d.study,d.action,d.question,d.result][t.step];
    let buttons='';
    if(t.step===0)buttons=main('learn-find','Показать',d.target);
    const go=({route:'К кабелю',bus:'К компоновке',circuit:'К схеме'})[d.panel];
    if(t.step===1)buttons=main('learn-next',go||'К действию');
    if(t.step===2&&go&&panel!==d.panel)buttons=main(d.panel,go);
    if(t.step===2&&d.toggle)buttons=main('toggle',(work.c.on[d.toggle]?'Отключить ':'Включить ')+d.toggle,d.toggle);
    if(t.step===3)buttons='<div class="sim-learn-answers">'+d.choices.map((a,i)=>
      `<button type="button" class="sim-learn-answer" data-act="learn-check" data-id="${i}">${esc(a)}</button>`).join('')+'</div>';
    if(t.won)buttons=`<div class="sim-line"><a class="btn primary sim-learn-main" ${href}>Вернуться к уроку</a>
      <button class="sim-learn-back" type="button" data-act="learn-list">Другой урок ${S.icon('next')}</button>
      <button class="icon-btn" type="button" data-act="learn-repeat" aria-label="Повторить упражнение" title="Повторить">${S.icon('refresh')}</button></div>`;
    return `<section class="sim-lesson sim-learn"><div class="sim-learn-head"><small>${t.won?'Готово':stages[t.step]} · ${Math.min(4,t.step+1)}/4 · ${esc(d.name)}</small>${t.won?'':back}</div>
      ${t.step===0?S.simJourney?.figure(d.id)||'':''}<b>${esc(typeof body==='function'?body(work.c):body)}</b>${t.miss?'<p role="status">Посмотри на результат и попробуй ещё раз.</p>':''}${buttons}</section>`;
  }
  S.simLessons={ids,get,start,prepare,evaluate,restore,entry,menu,lesson};
})();
