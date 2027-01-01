/* Сигнальные цепи низковольтного учебного макета. Модель без номиналов.
   Сети образуются только реальными перемычками и состояниями контактов. */
(function(){
  'use strict';
  const S=window.SHK,slots=['c','a','l'];
  const relay=k=>['relay','motor','alarm','sensor','timer'].includes(k);
  const parallel=k=>k==='parallel'||k==='backup';
  const plans={
    direct:'s1 c1 c2 a1 a2 l1 l2 s2',
    series:'s1 a1 a2 c1 c2 l1 l2 s2',
    branches:'s1 c1 s1 a1 c2 l1 a2 l1 l2 s2',
    relay:'s1 c1 c2 a3 a4 s2 s1 a1 a2 l1 l2 s2'
  };
  function plan(k){
    const type=relay(k)?'relay':parallel(k)?'branches':['switch','meter','test'].includes(k)?'series':'direct';
    return plans[type].match(/\w\d \w\d/g).map(t=>t.split(' '));
  }
  function fresh(k){return {placed:[],links:[],power:false,control:false,aux:!parallel(k)&&k!=='series'&&k!=='interlock',done:false};}
  const pin=(k,w,a)=>typeof a==='string'&&/^(?:[scal][12]|a[34])$/.test(a)&&
    (a[0]==='s'||w.placed.includes(a[0]))&&(Number(a[1])<=2||relay(k));
  function link(k,w,a,b){
    if(w.power||!pin(k,w,a)||!pin(k,w,b)||a===b)return 'Недоступная пара гнёзд.';
    const i=w.links.findIndex(t=>t.includes(a)&&t.includes(b));
    if(i>=0){w.links.splice(i,1);return '';}
    for(const x of [a,b]){
      const capacity=x[0]==='s'||x[0]==='l'?2:1;
      if(w.links.filter(t=>t.includes(x)).length>=capacity)return 'Гнездо занято. Выбери оба конца лишней перемычки, чтобы снять её.';
    }
    w.links.push([a,b]);return '';
  }
  function restore(k,raw){
    const w=fresh(k);
    if(!Array.isArray(raw?.placed)||raw.placed.length>3||!Array.isArray(raw.links)||raw.links.length>8)return null;
    for(const a of raw.placed){
      if(!slots.includes(a)||w.placed.includes(a))return null;
      w.placed.push(a);
    }
    for(const pair of raw.links){
      if(!Array.isArray(pair)||pair.length!==2||link(k,w,...pair))return null;
    }
    if(w.links.length!==raw.links.length)return null;
    for(const key of ['control','aux','done'])if(typeof raw[key]==='boolean')w[key]=raw[key];
    return w;
  }
  function grid(links){
    // Тот же поиск сетей, что в редакторе щита.
    const u=S.edCore.nets({wires:[],combs:[],devs:[]});
    for(const [a,b] of links)u.union(a,b);
    return u;
  }
  function solve(k,w,c=w.control,a=w.aux,elapsed=Infinity,isolate=false){
    const u=grid(w.links),has=x=>w.placed.includes(x);
    const same=(x,y)=>u.find(x)===u.find(y),plus=x=>same('s1',x),minus=x=>same('s2',x);
    const high=(x,y)=>plus(x)&&minus(y);
    if(c&&has('c'))u.union('c1','c2');
    const signal=relay(k)&&has('a')&&high('a3','a4');
    const wait=signal&&k==='timer'&&elapsed<2000;
    const contact=relay(k)?signal&&!wait&&!isolate:a;
    if(contact&&has('a'))u.union('a1','a2');
    const short=minus('s1'),reverse=!short&&((has('l')&&high('l2','l1'))||(relay(k)&&has('a')&&high('a4','a3')));
    const lit=!short&&has('l')&&high('l1','l2');
    const hot=short?[]:['s1','c1','c2','a1','a2','a3','a4','l1','l2'].filter(p=>pin(k,w,p)&&plus(p));
    return {short,reverse,lit,signal,wait,contact,hot};
  }
  function assess(k,w,elapsed=Infinity){
    const r=solve(k,w,w.control,w.aux,elapsed);
    const combo=[[false,false],[false,true],[true,false],[true,true]];
    let correct=w.placed.length===3&&w.links.length===plan(k).length,extra=false,missing=false,danger=false,reverse=false;
    for(const [c,a] of combo){
      const o=solve(k,w,c,a);
      const bypassed=relay(k)&&((o.signal&&!c)||solve(k,w,c,a,Infinity,true).lit);
      extra||=bypassed;
      if(bypassed)correct=false;
      const target=relay(k)?c:parallel(k)?c||a:c&&a;
      danger||=o.short;reverse||=o.reverse;
      extra||=o.lit&&!target;missing||=!o.lit&&target;
      if(o.short||o.reverse||o.lit!==target)correct=false;
    }
    const fault=r.short?'short':r.reverse?'reverse':danger?'latent':reverse?'polarity':extra?'bypass':
      missing||!correct?'open':'';
    return {...r,correct,fault,lit:w.power&&r.lit,hot:w.power?r.hot:[],wait:w.power&&r.wait};
  }
  const names=(m,x)=>({s:'Источник',c:m.control,a:m.aux,l:m.load})[x[0]];
  const label=(m,x)=>names(m,x)+' '+(x[0]==='s'?x[1]==='1'?'+':'−':x[1]);
  function next(m,w){
    const expected=plan(m.kind),u=grid(w.links);
    const ref=grid(expected);
    const spare=w.links.find(([a,b])=>ref.find(a)!==ref.find(b));
    if(spare)return {pair:spare,remove:true};
    const pair=expected.find(([a,b])=>u.find(a)!==u.find(b));
    return pair?{pair,remove:false}:null;
  }
  function message(m,w,r){
    if(w.placed.length!==3)return ['Установи модули','Перенеси «'+names(m,slots.find(x=>!w.placed.includes(x)))+'» из лотка на рейку.'];
    if(!w.power)return ['Стенд выключен','Соедини два гнезда. Чтобы снять провод, выбери ту же пару ещё раз.'];
    if(r.short)return ['Замыкание в макете','Между «+» и «−» есть прямой путь. Источник заблокировал выход. Отключи питание и убери перемычку.'];
    if(r.reverse)return ['Обратная полярность','Проверь, к какому гнезду пришёл «+». Направление сигнала в модели перепутано.'];
    if(r.fault==='latent')return ['При переключении будет замыкание','При другом положении клавиш замкнётся прямой путь между «+» и «−».'];
    if(r.fault==='polarity')return ['Неверное направление','В одном из положений клавиш полярность на входе меняется на обратную.'];
    if(r.fault==='bypass')return ['Обход управления',r.lit?'Выход активен. В схеме есть путь в обход одного из управляющих контактов.':'Проверка положений обнаружила включение без нужной команды.'];
    if(!r.correct)return ['Цепь не собрана',!w.links.some(p=>p.includes('s2'))?'Нет обратного пути к «−» источника.':
      !w.links.some(p=>p.includes('l1'))?'Вход «'+m.load+'» остался свободным.':
      'Проверь обе ветви и обратный путь. При переключении один из сигналов не доходит до цели.'];
    if(r.wait)return ['Идёт выдержка','Учебная задержка составляет 2 с.'];
    if(r.lit)return ['Макет работает',m.success];
    if(!w.control)return ['Цепь собрана','Нажми «'+m.control+'» на стенде и проследи за результатом.'];
    return ['Контакт разомкнут','Включи «'+m.aux+'», чтобы замкнуть второй контакт.'];
  }
  // Отдельная линия, питающая стенд. Меняем её в учебной копии и
  // оцениваем отдельно от факта запуска сигнального контура.
  const options=()=>({
    section:S.simPower.sections, rating:[...S.simPower.ratings,0,-1],
    demand:[6,10,16,20,25,32,40],method:['B2','A2','C'],
    pipe:['known','unknown','smoke','spread'],joint:['single','two','loose'],
    escape:[false,true]
  });
  const initial=()=>({section:2.5,rating:16,demand:10,method:'B2',pipe:'known',joint:'single',escape:false});
  function read(m,v){
    const w=restore(m.kind,v);
    if(!w)return null;
    const cfg=initial();
    for(const [key,allowed] of Object.entries(options()))if(allowed.includes(v.cfg?.[key]))cfg[key]=v.cfg[key];
    return {...w,cfg,advanced:v.advanced===true,gloves:v.gloves===true};
  }
  function review(cfg){
    const {section,rating,demand,method,pipe,joint,escape}=cfg;
    const iz=S.K.ampacity(section,1,method),findings=[];
    const over=demand>iz,unprotected=rating<=0||rating>iz;
    const flag=(severity,text)=>findings.push({severity,text});
    if(over)flag(unprotected?3:2,'Нагрузка выше длительно допустимого тока. Жила в модели продолжает нагреваться.'+
      (unprotected?' Защита не согласована с допустимым током.':' Время отключения зависит от кратности тока и характеристики автомата.'));
    if(rating===0)flag(3,'В модели не предусмотрена другая защита от перегрузки. При увеличении нагрузки ток некому отключить.');
    if(rating<0)flag(3,'Смоделирован отказ автомата. На отключение при перегрузке рассчитывать нельзя.');
    if(rating>iz)flag(over?3:2,'Номинал выше допустимого тока линии. Перегрузка кабеля возможна и без превышения номинала.');
    if(rating>0&&demand>rating)flag(2,'Нагрузка выше номинала. Мгновенное отключение из этого не следует.');
    if(joint==='loose')flag(3,'Слабый контакт может греться локально даже при штатном токе линии.');
    if(joint==='two')flag(null,'Две жилы под зажимом. Для вывода нужны данные изготовителя о числе, сечении и типе жил.');
    if(method!=='C'){
      if(pipe==='unknown')flag(null,'Нет данных о распространении горения и дымообразовании трубы. Требуется документ на изделие.');
      if(pipe==='smoke')flag(escape?3:2,'В условиях задачи материал даёт много дыма при горении.'+(escape?' Возможна потеря видимости на пути выхода.':' Учитывай видимость в помещении.'));
      if(pipe==='spread')flag(3,'По условию труба распространяет горение. При возгорании воздействие может выйти за пределы участка.');
    }
    const severity=Math.max(0,...findings.map(x=>x.severity||0));
    return {iz,severity,findings:findings.sort((a,b)=>(b.severity||0)-(a.severity||0)),unknown:findings.some(x=>x.severity===null)};
  }
  S.simSiteNet={fresh,plan,read,options,initial,review,link,solve,assess,restore,relay,parallel,next,names,label,message};
})();
