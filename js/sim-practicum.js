/* Практикум. Включение, перенос, работа на образце и проверка заданий
   меняют только учебную копию. Сети и тепловой расчёт — общие со сценой. */
(function(){
  'use strict';
  const S=window.SHK,C=S.simCircuit,W=S.simPower;
  const rooms={kitchen:'Кухня',living:'Гостиная',shop:'Мастерская'};
  const sockets=['X1','X2','X3'], groups=['QF2','QF3','QF4'];
  const item=id=>W.items.find(p=>p.id===id);
  const fitting=(w,id)=>sockets.find(x=>w.power.plugs[x]===id);
  const names={cutters:'Бокорезы',driver:'Отвёртка',meter:'Мультиметр',tape:'Рулетка',drill:'Дрель',pliers:'Пассатижи',hand:'Руки',
    knife:'Кабельный нож',saw:'Ножовка',pencil:'Маркер',level:'Уровень',wrench:'Разводной ключ',hammer:'Молоток',
    light:'Фонарь',caliper:'Штангенциркуль',shears:'Кабелерез',pull:'Протяжка',nippers:'Торцевые кусачки',screwgun:'Шуруповёрт',
    longnose:'Длинногубцы',scissors:'Ножницы',labeler:'Принтер этикеток',hex:'Шестигранники',tester:'Тестер розеток',timer:'Секундомер',calc:'Калькулятор'};
  const aliases={cutters:'кусачки боковые отрезать',driver:'шлицевая крестовая отвёртка',meter:'тестер мультиметр',tape:'линейка длина измерить',
    ind2:'пробник вольтметр напряжение',clamps:'амперметр токовые',stripper:'зачистка снять изоляцию',shears:'ножницы кусачки кабельные',
    crimper:'опрессовка обжим гильза наконечник',pyro:'температура нагрев термометр',gloves:'защита сиз'};
  const tools=Object.entries(names).map(([id,name])=>({id,name,cat:['meter','tester','timer','calc'].includes(id)?'instr':'tools'}))
    .concat((S.gear||[]).filter(g=>['instr','tools'].includes(g.cat))).map(t=>({...t,words:[t.name,t.alt,aliases[t.id]].filter(Boolean).join(' ')}));
  const tool=id=>tools.find(t=>t.id===id);
  const norm=s=>s.toLowerCase().replace(/ё/g,'е').trim();
  const search=(s,cat='')=>tools.filter(t=>(!cat||cat===t.cat)&&norm(s).split(/\s+/).every(word=>norm(t.words).includes(word)));
  const base=()=>({room:'',selected:'kettle',socket:'X1',positions:{},held:'',walk:false,gloves:false,tool:'hand',seat:'',turns:0,retained:false,
    cut:1,mark:.6,stripped:false,attached:false,measure:false,tape:false,crimped:false,log:[],memo:'',answer:'',done:false,attempts:0,tab:'plug',speed:1});
  function ensure(w){
    w.field||=base();w.power||=W.create();S.simManual?.ensure(w);return w.field;
  }
  function restore(w,src){
    const t=src?.field;if(!t)return;
    w.power=W.restore(src.power)||W.create();
    const f=w.field=base();
    if(Object.hasOwn(rooms,t.room))f.room=t.room;
    // Состояние образца восстанавливает стенд. Его взаимозависимые поля
    // нельзя повторно брать из исходной копии после нормализации.
    S.simManual.restore(w,src);
    for(const k of ['walk','gloves','done'])f[k]=t[k]===true;
    S.simJourney?.restore(f,t.round);
    f.retained=!!(f.seat&&f.turns===S.simManual?.maxTurn&&t.retained===true);
    if(item(t.selected))f.selected=t.selected;
    if(sockets.includes(t.socket))f.socket=t.socket;
    if(['plug','line','heat','sample'].includes(t.tab))f.tab=t.tab;
    if(tool(t.tool))f.tool=t.tool;
    if(item(t.held)&&!fitting(w,t.held))f.held=t.held;
    if(Number.isSafeInteger(t.attempts)&&t.attempts>0)f.attempts=t.attempts;
    if(typeof t.answer==='string')f.answer=t.answer.slice(0,14);
    if(Array.isArray(t.log))f.log=t.log.filter(x=>typeof x==='string'&&/^[a-zA-Z0-9._-]{1,48}$/.test(x)).slice(-60);
    for(const {id} of W.items){
      const xy=t.positions?.[id];
      if(Array.isArray(xy)&&xy.length===2&&xy.every(Number.isFinite)&&xy[0]>=-3.11&&xy[0]<=-.19&&xy[1]>=3.36&&xy[1]<=3.79)f.positions[id]=[...xy];
    }
    if([1,10,60,300].includes(t.speed))f.speed=t.speed;
  }
  const log=(w,v)=>{const a=w.field.log;if(!a.includes(v))a.push(v);};
  const seen=(w,v)=>w.field.log.includes(v);
  const running=(r,id)=>r.sockets.find(x=>x.connected===id&&x.running);
  const both=(r,a,b)=>running(r,a)&&running(r,b);
  const sum=(...ids)=>ids.reduce((n,id)=>n+item(id).w,0);
  const answer=(w,x)=>Math.abs(Number(w.field.answer.replace(',','.'))-x)<.06;
  const pair=(w,ids)=>ids.forEach((v,i)=>{w.power.plugs[sockets[i]]=v;});
  // Каждая задача начинается в отдельной копии и проверяет результат по сети.
  const tasks={
    tea:{lesson:'sockets',room:'kitchen',name:'Чай к завтраку',brief:'Подключи и включи чайник. Освещение должно остаться включённым.',selected:'kettle',
      goals:[['Вилка в розетке',w=>!!fitting(w,'kettle')],['Чайник потребляет ток',(_,r)=>running(r,'kettle')],['Свет работает',w=>C.read(w.c).lights.every(l=>l.on)]],
      result:'Вилка соединяет прибор с линией. Кнопка самого прибора определяет, есть ли потребление.'},
    sum:{lesson:'calc-current',room:'kitchen',name:'Завтрак на одной группе',brief:'Рассчитай суммарный ток чайника и тостера при 230 В. Подключи оба к одному автомату и проверь ток.',selected:'toaster',
      input:'Расчётный ток, А',question:['kettle','toaster'],goals:[
        ['Сумма при 230 В',w=>answer(w,sum('kettle','toaster')/230)],
        ['Оба прибора запитаны от одной группы',(_,r)=>both(r,'kettle','toaster')&&running(r,'kettle').breaker===running(r,'toaster').breaker],
        ['Ток этой группы измерен', (w,r)=>running(r,'kettle')&&seen(w,'amps.'+running(r,'kettle').breaker+'.'+sum('kettle','toaster'))]],
      result:'Для этих условных нагрузок I = (2200 + 1000) / 230 ≈ 13,91 А. Сравни результат с номиналом автомата.'},
    winter:{lesson:'groups-plan',room:'living',name:'Тепло и горячий чай',brief:'Сделай две независимые группы для обогревателя и чайника. Оба должны работать одновременно без превышения номиналов.',selected:'heater',
      setup:w=>{w.power.grouped=true;},
      goals:[['Приборы включены',(_,r)=>both(r,'heater','kettle')],['Разные линии и автоматы',(_,r)=>both(r,'heater','kettle')&&running(r,'heater').breaker!==running(r,'kettle').breaker],
        ['Ток в пределах номиналов и сечений',(_,r)=>r.breakers.every(b=>b.amps<=b.rating)&&r.sockets.every(x=>x.lineAmps<=x.iz)]],
      result:'На двух группах токи распределились. Общий ввод по-прежнему несёт суммарный ток.'},
    trip:{lesson:'mcb-curves',room:'living',name:'Кто отключил свет?',brief:'В учебной копии подключи чайник и обогреватель к общей линии C10. Запусти часы до срабатывания. Убедись, что соседняя группа сохранила питание.',selected:'heater',
      setup:w=>{w.power.grouped=true;},
      goals:[['Обе нагрузки работали одновременно на C10',w=>seen(w,'pair10')],['Сработала группа',w=>seen(w,'groupTrip')],['Другая лампа горит',w=>C.read(w.c).lights.some(l=>l.on)]],
      result:'В этом опыте важна длительность перегрузки. Момент на таймере относится к учебной кривой.'},
    heat:{lesson:'joule',room:'shop',name:'Один кабель на три гнезда',brief:'Сравни нагрев общей линии 1,5 и 2,5 мм² при одинаковой нагрузке чайника и обогревателя. Оставь большее сечение и раздели нагрузку.',selected:'kettle',
      setup:w=>{w.power.grouped=true;pair(w,['kettle','heater']);},
      goals:[['Зафиксирован нагрев 1,5 мм²',w=>seen(w,'heat1.5')],['Зафиксирован нагрев 2,5 мм²',w=>seen(w,'heat2.5')],
        ['Разные группы, первый кабель 2,5 мм²',(_,r)=>r.sockets[0].mm2===2.5&&both(r,'kettle','heater')&&running(r,'kettle').breaker!==running(r,'heater').breaker]],
      result:'При одинаковом токе сопротивление влияет на потери в кабеле. У автомата своя тепловая характеристика.'},
    wire:{lesson:'assembly',room:'shop',name:'От щита до розетки',brief:'Собери цепь X2 от QF4. Сохрани отдельные группы X1 и X3. Подключи настольную лампу в X2 и проверь питание.',selected:'lamp',
      setup:w=>{w.c.on.QF1=false;C.act(w.c,'link','S2','');C.act(w.c,'link','S3','QF3');},
      goals:[['Связь собрана инструментом',w=>seen(w,'link.S2.QF4')],['Три независимые ветви',(_,r)=>new Set(r.sockets.map(x=>x.breaker).filter(Boolean)).size===3],
        ['Лампа питается от X2 и QF4',(_,r)=>running(r,'lamp')?.id==='X2'&&running(r,'lamp').breaker==='QF4']],
      result:'Проверяется фактическая связь от выхода автомата до розетки и работа нагрузки.'},
    rating:{lesson:'choose',room:'kitchen',name:'Утюг и тостер',brief:'Для общего кабеля 2,5 мм² выбери наименьший доступный номинал не ниже тока утюга и тостера. Рассчитай ток и включи оба.',selected:'iron',
      setup:w=>{w.power.grouped=true;},input:'Ток пары, А',question:['iron','toaster'],
      goals:[['Суммарный ток при 230 В',w=>answer(w,sum('iron','toaster')/230)],['Общая ветвь 2,5 мм²', (w,r)=>w.power.grouped&&r.sockets[0].mm2===2.5&&both(r,'iron','toaster')],
        ['Номинал по условию опыта',(_,r)=>r.breakers.find(b=>b.id===r.sockets[0].breaker)?.rating===W.ratings.find(a=>a>=sum('iron','toaster')/230)]],
      result:'Это упражнение на сравнение номиналов. Для реального выбора одной проверки тока недостаточно.'},
    open:{lesson:'testing',room:'living',name:'Погасшая лампа',brief:'В X3 лампа не горит. Проверь состояние линии измерительным прибором в модели. Обнаружив повреждение, останови питание модели.',selected:'lamp',
      setup:w=>{w.power.plugs.X3='lamp';w.power.on.lamp=true;C.act(w.c,'core','H3','N');w.field.socket='X3';},
      goals:[['Проверена повреждённая точка',w=>seen(w,'defect.X3')],['Питание модели остановлено',w=>!w.c.on.QF1]],
      result:'Неисправна связь N. Свет погас, хотя к точке подходила фаза. Оставь эту ситуацию для разбора.'},
    cut:{lesson:'tools-panel',room:'shop',name:'Отрезок по размеру',brief:'Из отдельной заготовки длиной 1 м оставь 65 см. Проверь оставшуюся длину инструментом после реза.',tab:'sample',
      goals:[['Осталось 65 см',w=>w.field.cut===.65],['Проверено после резки',w=>w.field.measure&&w.field.cut===.65]],
      result:'Рез изменил длину заготовки. Проводка щита осталась целой.'},
    ends:{lesson:'crimp',room:'shop',name:'Подготовка концов',brief:'Подготовь свободный образец длиной 45 см. Открой жилы, надень наконечники и обожми. Это образец вне электрической цепи.',tab:'sample',
      goals:[['Заготовка 45 см',w=>w.field.cut===.45],['Жилы открыты',w=>w.field.stripped],['Наконечники надеты',w=>w.field.attached],['Обжим выполнен',w=>w.field.crimped]],
      result:'Последовательность выполнена на модели. Матрица и параметры реальной опрессовки зависят от изделия.'},
    move:{lesson:'power',room:'living',name:'Перестановка',brief:'Переставь отключённый обогреватель. Задействуй его и подключи настольную лампу к другой группе. Определи суммарную мощность.',selected:'heater',
      input:'Мощность пары, Вт',question:['heater','lamp'],
      goals:[['Обогреватель переставлен',w=>seen(w,'move.heater')],['Две работающие группы',(_,r)=>both(r,'heater','lamp')&&running(r,'heater').breaker!==running(r,'lamp').breaker],['Мощность двух приборов',w=>answer(w,sum('heater','lamp'))]],
      result:'Перестановка сама по себе не меняет потребление. Его определяют характеристики и состояние приборов.'}
  };
  function prepare(w,id){
    const def=tasks[id],f=ensure(w);
    f.room=def.room;f.selected=def.selected||'kettle';f.tab=def.tab||'plug';
    for(const line of ['S1','S2','S3']) {
      if(id==='heat'&&line==='S1')continue;
      C.act(w.c,'section',line,2.5);
    }
    if(id==='sum')C.act(w.c,'rating','QF2',16);
    def.setup?.(w);
  }
  function goals(w,id){
    const r=W.read(w);
    const results=tasks[id].goals.map(([name,fn])=>({name,ok:!!fn(w,r)}));
    const primaryOK=results.every(g=>g.ok);
    // При общем питании розеток две линии светильников остаются отдельными.
    const live=r.cables.filter(c=>c.phase);
    const active=r.sockets.filter(s=>s.phase);
    // После изменения связей светильник может питаться от другой клавиши.
    const lamps=C.read(w.c).lights.filter(h=>h.phase).map(h=>({...h,line:h.id}));
    const fault=live.find(c=>!c.pe)||lamps.find(h=>!h.pe);
    const openN=live.find(c=>!c.neutral)||lamps.find(h=>!h.neutral);
    const overload=r.breakers.find(b=>b.amps>b.rating);
    const thin=active.find(s=>s.mm2<2.5);
    const high=live.find(s=>{
      const limit=active.some(x=>x.line===s.line)?Math.min(s.iz,16):s.iz;
      return r.breakers.find(b=>b.id===s.breaker)?.rating>limit;
    });
    if(fault)results.push({name:fault.line+' · обрыв PE. Прибор может работать и без защитной связи.',ok:false});
    if(openN&&!(id==='open'&&openN.line==='S3'))results.push({name:openN.line+' · обрыв N. К точке подходит фаза, хотя прибор не работает.',ok:false});
    if(!primaryOK)return results;
    if(overload)results.push({name:overload.id+' · ток '+S.fmt(overload.amps,2)+' А выше номинала '+overload.rating+' А. Проверь распределение нагрузки.',ok:false});
    if(thin)results.push({name:thin.line+' · для розеточной группы нужна медь не меньше 2,5 мм².',ok:false});
    if(high)results.push({name:high.breaker+' · номинал выше допустимого тока линии или номинала розетки 16 А в этом задании.',ok:false});
    return results;
  }
  // Сохранённая отметка относится только к решению, которое всё ещё проходит проверку.
  function recheck(w,id){
    if(!w?.field?.done||!tasks[id]||goals(w,id).every(g=>g.ok))return false;
    w.field.done=false;
    if(id==='project'&&w.field.round)w.field.round.passed=w.field.round.index;
    return true;
  }
  const lastLoad=new WeakMap();
  function observe(w,r){
    if(!w.field?.room)return;
    const a=running(r,'heater'),b=running(r,'kettle');
    const prior=lastLoad.get(w),group=a&&b&&a.breaker===b.breaker&&r.breakers.find(d=>d.id===a.breaker);
    if(prior?.group&&r.breakers.some(d=>d.id===prior.group&&d.tripped&&d.tripAt>=prior.at&&d.tripAmps===prior.amps))log(w,'groupTrip');
    if(group&&group.rating===10)log(w,'pair10');
    const mm=w.power.grouped&&a&&b?a.mm2:null;
    if(mm&&mm===prior?.mm&&r.seconds>prior.at)log(w,'timed'+mm);
    lastLoad.set(w,{group:group?.rating===10?group.id:null,at:r.seconds,amps:group?.amps,mm});
  }
  const active=(w,r)=>r.sockets.filter(x=>x.running).map(x=>x.connected);
  function scene(w){
    const f=w.field;
    return f?.room?{room:f.room,active:active(w,W.read(w)),plugs:w.power.plugs,selected:f.selected,positions:f.positions,held:f.held,
      cut:f.cut,stripped:f.stripped,attached:f.attached,crimped:f.crimped,mark:f.tab==='sample'?f.mark:null}:null;
  }
  function plug(w,x,id){
    const {power:p,field:f}=w;
    if(!sockets.includes(x)||!item(id))return 'Выбери прибор и гнездо.';
    if(p.plugs[x]===id){
      p.on[id]=false;p.plugs[x]='';f.socket=x;f.selected=id;return '';
    }
    if(p.plugs[x])return 'Гнездо занято. Вынь прежнюю вилку.';
    if(fitting(w,id))return 'Сначала вынь вилку из другого гнезда.';
    p.plugs[x]=id;f.selected=id;f.socket=x;f.held='';p.on[id]=false;
    return '';
  }
  function sample(w){
    const f=w.field;
    if(f.seat&&!['tape','caliper'].includes(f.tool))return 'Образец в зажиме.';
    if(['tape','caliper'].includes(f.tool)){f.measure=true;f.memo='Остаток образца · '+Math.round(f.cut*100)+' см';return '';}
    if(['cutters','shears','nippers'].includes(f.tool)){
      if(f.cut<=.05||f.mark>=f.cut)return 'Выбери точку на оставшемся образце.';
      const l=f.cut-f.mark;
      f.cut=f.mark;f.mark=Math.max(.05,Math.round((f.cut-.1)*100)/100);
      f.measure=f.stripped=f.attached=f.crimped=false;f.memo='Отрезано '+Math.round(l*100)+' см';return '';
    }
    if(f.tool==='stripper'||f.tool==='knife'){
      if(f.stripped)return 'Жилы уже открыты.';
      f.stripped=true;f.memo='Концы образца зачищены';return '';
    }
    if(f.tool==='hand'||f.tool==='pliers'||f.tool==='longnose'){
      if(!f.stripped)return 'Наконечники не садятся на изоляцию.';
      if(f.attached)return 'Наконечники уже на образце.';
      f.attached=true;f.memo='Наконечники надеты';return '';
    }
    if(f.tool==='crimper'){
      if(!f.attached)return 'На образце нет наконечников.';
      f.crimped=true;f.memo='Наконечники обжаты в модели';return '';
    }
    if(['pencil','labeler'].includes(f.tool)){f.tape=true;f.memo='Метка на образце · '+Math.round(f.mark*100)+' см';return '';}
    return 'Этот инструмент не изменил заготовку.';
  }
  function measure(w,id){
    const f=w.field,r=W.read(w),x=r.sockets.find(s=>s.id===id);
    if(!x)return 'Выбери розетку.';
    const b=r.breakers.find(d=>d.id===x.breaker),val=n=>S.fmt(n,1);
    if(['ind2','tester','meter','mft'].includes(f.tool)){
      f.memo=id+' · По схеме модели '+(!x.neutral?'разрыв N':!x.pe?'разрыв PE':x.powered?'между L и N 230 В':'цепь питания разомкнута')+(x.phase&&!x.neutral?' · фаза присутствует':'')+(!x.neutral||!x.pe?' · Одно показание прибора не доказывает причину.':'');
      if(!x.neutral&&x.phase)log(w,'defect.'+id);
    }else if(f.tool==='clamps'&&b){
      const watts=r.sockets.filter(s=>s.breaker===x.breaker).reduce((n,s)=>n+s.watts,0);
      f.memo=b.id+' · '+val(b.amps)+' А по данным модели';
      log(w,'amps.'+b.id+'.'+Math.round(watts));
    }else if(f.tool==='pyro'){
      f.memo='Кабель '+x.line+' · '+val(x.temp)+' °C в модели';
      if(w.power.grouped&&both(r,'heater','kettle')&&x.temp>30.01&&seen(w,'timed'+x.mm2))log(w,'heat'+x.mm2);
    }else if(f.tool==='timer')f.memo='С начала опыта · '+Math.floor(r.seconds)+' с';
    else if(f.tool==='calc')f.memo='Мощность розеток · '+r.sockets.reduce((v,s)=>v+s.watts,0)+' Вт';
    else if(f.tool==='detector')f.memo=id+' · путь '+x.line+' в учебной стене';
    else return 'Так проверить точку не удалось. Выбери другой инструмент.';
    return '';
  }
  S.simField={rooms,sockets,groups,item,fitting,search,tool,tools,ensure,restore,tasks,prepare,goals,recheck,observe,scene,plug,sample,measure,log};
})();
