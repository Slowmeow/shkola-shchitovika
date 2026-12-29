/* Учебник. Задачи и главы сохраняют порядок, ссылки и тексты для озвучки.
   Численные модели относятся к конкретному примеру, а не к подбору защиты. */
(function(){
  'use strict';
  const S=window.SHK, esc=S.esc;
  const number=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4});
  const fmt=x=>number.format(x);
  const el=(name,cls,html='')=>{
    const node=document.createElement(name);
    node.className=cls; node.innerHTML=html; return node;
  };
  const button=(key,title,label)=>`<button type="button" data-lens="${key}" aria-label="${esc(label||title)}">${title}</button>`;
  const chartModels={};
  S.taskCharts=chartModels;
  // Фиксируем остальные величины на уровне исходной задачи. Шаг и границы
  // каждого регулятора подобраны так, чтобы можно было вернуться к условию.
  function model(ids,x,unit,low,start,high,step,y,out,expr,fn,notice=''){
    const m={x,unit,low,start,high,step,y,out,expr,fn,notice};
    for(const id of ids.split(' '))chartModels[id]=m;
  }
  const resistive='Показана активная нагрузка в модели при 230 В.';
  function heater(id,power){
    model(id,'Мощность','кВт',0,power,Math.max(4,power*2),0.1,'Ток','А','I = P / 230 В',p=>1000*p/230,resistive);
  }
  function contact(id,ohm,amp){
    model(id,'Ток','А',0,amp,amp*2,1,'Мощность нагрева','Вт',`P = I² × ${fmt(ohm)} Ом`,i=>i*i*ohm,'При удвоении тока мощность нагрева растёт в четыре раза. Сопротивление постоянно.');
  }
  function motor(id,p,c,eta){
    model(id,'Мощность на валу','кВт',0.5,p,10,0.1,'Линейный ток','А',`I = P / (√3 × 400 В × ${fmt(c)} × ${fmt(eta)})`,x=>x*1000/(Math.sqrt(3)*400*c*eta),'Для сравнения двигателей в модели cos φ и КПД зафиксированы. Пуск не учитывается.');
  }
  function supply(id,s){
    model(id,'Коэффициент мощности','',0,0.8,1,0.01,'Активная мощность','кВт',`P = ${fmt(s)} кВ·А × cos φ`,k=>s*k,'Синусоидальный режим. Пределы источника в кВт и кВ·А проверяют отдельно.');
  }
  function phase(id,a,b,c){
    model(id,'Ток L1','А',0,a,40,1,'Ток в нейтрали','А',`L2 = ${b} А, L3 = ${c} А`,x=>Math.sqrt(x*x+b*b+c*c-x*b-x*c-b*c),'Здесь фазовые токи синусоидальны и сдвинуты на 120°. В нейтрали складываются векторы.');
  }
  model('charge:1','Время','мин',0,60,120,1,'Заряд','Кл','q = 16 А × t',t=>16*t*60,'В расчёте время переводится из минут в секунды.');
  model('charge:3','Частота','Гц',10,50,100,1,'Амплитуда смещения','мкм','x = vₘₐₓ / (2πf)',f=>410/(2*Math.PI*f),'Для скорости 0,41 мм/с. От одного края колебания до другого расстояние вдвое больше амплитуды.');
  model('ohm:1','Сопротивление','Ом',10,26.5,60,0.5,'Ток через ТЭН','А','I = 230 В / R',r=>230/r,'При неизменном напряжении удвоение сопротивления уменьшает ток вдвое.');
  model('ohm:2','Сопротивление петли','Ом',0.1,0.5,2,0.05,'Расчётный ток','А','I = 230 В / Z',z=>230/z,'Только расчёт. Не создавай замыкание для проверки.');
  model('ohm:3','Сопротивление нити','Ом',41,529,529,1,'Ток лампы','А','I = 230 В / R',r=>230/r,'Сравни нагретую нить с холодной, у которой сопротивление около 41 Ом.');
  model('ohm:4','Сопротивление стартера и проводов','Ом',0.01,0.04,0.1,0.001,'Ток','А','I = 12,6 В / (R + 0,01 Ом)',r=>12.6/(r+0.01),'В знаменателе учтено внутреннее сопротивление аккумулятора.');
  model('resistivity:1','Длина жилы','м',0,30,100,1,'Сопротивление','Ом','R = 0,0175 × L / 2,5',x=>0.0175*x/2.5);
  model('resistivity:2','Длина в одну сторону','м',0,30,70,1,'Падение напряжения','В','ΔU = 16 × 2 × 0,0175 × L / 2,5',x=>16*2*0.0175*x/2.5,'Учитываются прямая и обратная жилы.');
  model('resistivity:3','Температура','°C',20,70,90,1,'Сопротивление','Ом','R = 0,42 × (1 + 0,00393 × (t − 20))',t=>0.42*(1+0.00393*(t-20)));
  model('series-parallel:4','Сопротивление зажима','Ом',0,0.5,1,0.01,'Нагрев зажима','Вт','P = (230 / (26,5 + 0,42 + R))² × R',r=>(230/(26.5+0.42+r))**2*r);
  heater('power:1',2.2); heater('power:4',5.4);
  model('power:2','Время в сутки','ч',0,6,24,1,'Энергия за 30 дней','кВт·ч','W = 2 кВт × t × 30',t=>60*t);
  model('power:3','Напряжение','В',180,207,250,1,'Мощность','Вт','P = 2 000 × (U / 230)²',u=>2000*(u/230)**2,'Сопротивление в модели не меняется.');
  model('power:5','Импульсов за минуту','',0,40,100,1,'Средняя мощность','кВт','P = n × 60 / 1 600',n=>n*60/1600);
  contact('joule:1 aluminium:2',0.05,16);
  model('joule:2','Длина кабеля','м',0,25,50,1,'Мощность нагрева','Вт','P = 16² × 2 × L × 0,0175 / 1,5',x=>16**2*2*x*0.0175/1.5);
  model('joule:3','Ток','А',0,15,20,1,'Отношение к нагреву при 10 А','×','P / P₀ = (I / 10)²',i=>(i/10)**2);
  model('ac:1','Частота','Гц',10,50,100,1,'Период','мс','T = 1 000 / f',f=>1000/f);
  model('ac:2','Частота','Гц',0,50,100,1,'Ток катушки','А','I = 230 / √(10² + (2πf × 0,1)²)',f=>230/Math.hypot(10,2*Math.PI*f*0.1),'Расчётная модель идеальной индуктивности и резистора в установившемся режиме.');
  model('ac:3','Частота','Гц',10,50,100,1,'Ток конденсатора','А','I = 230 × 2πf × 10⁻⁵',f=>230*2*Math.PI*f*1e-5);
  supply('cosfi:1',6);supply('generator:1',5);
  model('cosfi:2','Коэффициент мощности','',0.4,0.8,1,0.01,'Ток','А','I = 2 000 / (230 × cos φ)',k=>2000/(230*k));
  model('three:1 three-panel:1','Фазное напряжение','В',180,230,260,1,'Линейное напряжение','В','Uл = √3 × Uф',x=>Math.sqrt(3)*x,'Симметричная трёхфазная система. 398,37 В округляют до 400 В.');
  model('three:2 gd-house3:1 connection:2','Суммарная мощность','кВт',0,15,30,0.5,'Ток фазы','А','I = P / (√3 × 400 В)',p=>1000*p/(Math.sqrt(3)*400),'В этой модели нагрузка активная и одинаковая по трём фазам.');
  motor('three:5',4,0.82,0.86);motor('calc-current:3',5.5,0.85,0.87);motor('motors:2',3,0.82,0.85);motor('gd-workshop:1',4,0.82,0.85);
  phase('unbalance:1',30,10,10); phase('unbalance:2',20,20,0); phase('phases:1',25,10,10); phase('phases:3',20,12,8); phase('three-panel:3',20,10,10);
  model('connection:1','Полная мощность','кВ·А',100,400,700,10,'Ток при 400 В','А','I = S / (√3 × 400 В)',s=>1000*s/(Math.sqrt(3)*400));
  model('connection:3','Ток фазы','А',0,100,150,1,'Падение напряжения','В','ΔU = I × 0,168 Ом',i=>i*0.168,'Нагрузка симметричная.');
  model('connection:4','Ток фазы','А',0,100,150,1,'Падение напряжения','В','ΔU = I × 2 × 0,168 Ом',i=>i*0.336,'Нагружена только одна фаза. Учтена обратная жила.');
  model('cables:2','Диаметр','мм',0.5,1.6,3,0.05,'Площадь круга','мм²','S = π × d² / 4',d=>Math.PI*d*d/4,'Геометрическая площадь сама по себе не подтверждает соответствие кабеля маркировке.');
  contact('crimp:3',0.005,25);contact('connections:3',0.08,10);contact('tighten:2',0.02,20);
  model('meter:2','Показание','кВт·ч',0,312,500,1,'С учётом трансформации','кВт·ч','W = показание × 200 / 5',x=>x*40,'Коэффициент ещё не учтён в показании из условия.');
  heater('contactor:1 calc-current:1 groups-plan:1',2);heater('contactor:2 choose:1',3.5);
  model('calc-current:2','Коэффициент мощности','',0.5,0.82,1,0.01,'Ток','А','I = 2 200 / (230 × cos φ)',k=>2200/(230*k));
  model('calc-load:1','Коэффициент спроса','',0,0.45,1,0.01,'Расчётная мощность','кВт','P = 18 кВт × Kс',k=>18*k,'Показано влияние коэффициента при неизменном списке нагрузок.');
  model('vdrop:1','Длина в одну сторону','м',0,40,80,1,'Падение напряжения','В','ΔU = 2 × 16 × 0,0225 × L / 2,5',l=>2*16*0.0225*l/2.5);
  model('vdrop:3','Длина','м',0,120,180,1,'Падение напряжения','В','ΔU ≈ √3 × 10,7 × 0,0225 × L × 0,85 / 2,5',l=>Math.sqrt(3)*10.7*0.0225*l*0.85/2.5,'Приближение с учётом только активного сопротивления жил.');
  model('motors:3','Кратность тока','×',1,7,10,0.5,'Пусковой ток','А','Iп = 10,6 А × k',k=>10.6*k);
  model('gd-workshop:3','Кратность тока','×',1,6,10,0.5,'Пусковой ток','А','Iп = 6,2 А × k',k=>6.2*k);
  model('vru:1','Первичный ток','А',0,120,200,5,'Вторичный ток','А','I₂ = I₁ × 5 / 200',i=>i/40);
  model('sym-rare:2','Первичный ток','А',0,160,200,5,'Вторичный ток','А','I₂ = I₁ × 5 / 200',i=>i/40);
  model('estimate:2','Число перемычек','шт.',1,14,30,1,'Длина с запасом','м','L = n × 0,4 × 1,2',n=>n*0.48);
  model('g-boards:3','Потери одного аппарата','Вт',1,4,8,0.5,'Потери четырёх аппаратов','Вт','P = 4 × P₁',p=>4*p);
  model('g-cables:2','Измеренное сопротивление','Ом',0.1,0.39,0.6,0.01,'Сопротивление на 1 км','Ом/км','Rкм = R × 1 000 / 50',r=>r*20);
  model('g-cables:3','Сопротивление петли','Ом',0.4,1.16,2,0.01,'Для одной жилы на 1 км','Ом/км','Rкм = R × 1 000 / 160',r=>r*1000/160);
  model('soft-cad:1','Длина стены','м',1,5.4,10,0.1,'На плане 1 к 100','мм','Lпл = L × 1 000 / 100',l=>10*l);
  model('soft-cad:2','На плане 1 к 50','мм',10,86,170,1,'На объекте','м','L = Lпл × 50 / 1 000',l=>l/20);
  heater('soft-project:1',1.8);heater('gd-flat:2',7.5);
  model('gd-generator:2','Кратность тока','×',1,5,8,0.5,'Полная мощность насоса','кВ·А','S = 230 В × 6 А × k',k=>230*6*k/1000,'Этот график не показывает активную мощность пуска.');
  model('gd-pump:1','Давление','бар',0,6,10,0.1,'Сигнал датчика','мА','I = 4 + 16 × p / 10',p=>4+16*p/10,'Здесь шкала линейная. Нижней границе соответствует 4 мА.');
  model('gd-light:3','Число светильников','шт.',1,20,30,1,'Рабочий ток','А','I = 30 Вт × n / (230 В × 0,95)',n=>30*n/(230*0.95),'Пусковой ток проверяют отдельно.');

  // Линия и точка в одних координатах. Точку можно двигать прямо на графике
  // или с клавиатуры на ползунке. Сетка и масштабы остаются постоянными.
  function chart(host,m){
    const {x,unit,low,start,high,step,y,out,expr,fn,notice}=m;
    const values=Array.from({length:151},(_,i)=>fn(low+i*(high-low)/150));
    const max=Math.max(...values);
    const Y=v=>+(115-99*v/max).toFixed(2);
    const X=n=>+(14+(n-low)*286/(high-low)).toFixed(2);
    const trace=values.map((v,i)=>`${i?'L':'M'}${(14+286*i/150).toFixed(2)} ${Y(v)}`).join('');
    const axis=t=>esc(`${fmt(t)} ${unit}`.trim());
    host.innerHTML=`<div class="lv-board">
      <div class="lv-reading"><span>${esc(y)}</span><strong aria-live="polite"></strong><span>${esc(expr)}</span></div>
      <svg viewBox="0 0 314 150" class="lv-curve" aria-hidden="true">
        <path d="M14 16H300V115M14 49H300M14 82H300M85.5 16V115M157 16V115M228.5 16V115" fill="none" stroke="#37516b"/>
        <path d="M14 16V115H300" stroke="#a3c6df" fill="none" stroke-width="1.5"/>
        <path fill="#45d4be" opacity=".12" d="${trace}L300 115H14Z"/>
        <path d="${trace}" stroke="#60e1cb" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path class="lv-guide" stroke="#ffce51" stroke-dasharray="4 3" fill="none" stroke-width="1.8"/>
        <circle fill="#ffce51" stroke="#14283d" stroke-width="2" r="6"/>
        <g fill="#e1efff" font-size="16"><text x="14" y="139">${axis(low)}</text><text x="300" y="139" text-anchor="end">${axis(high)}</text></g>
      </svg></div>
      <div class="lv-range"><label><span>${esc(x)}</span><b></b>
        <input aria-label="${esc(x)}" type="range" min="${low}" max="${high}" step="${step}" value="${start}">
      </label>
      <button type="button" class="btn" data-rewind aria-label="Вернуть условие задачи">Сбросить</button></div>
      ${notice?`<p class="lv-caption">${esc(notice)}</p>`:''}`;
    const range=host.querySelector('input'), reset=host.querySelector('[data-rewind]'), output=host.querySelector('strong');
    const plot=host.querySelector('svg'), dot=plot.querySelector('circle'), guide=plot.querySelector('.lv-guide'), value=host.querySelector('label b');
    function update(){
      const n=range.valueAsNumber, v=fn(n), left=X(n),top=Y(v);
      value.textContent=axis(n);
      range.setAttribute('aria-valuetext',value.textContent);
      output.textContent=fmt(+v.toPrecision(4))+' '+out;
      dot.setAttribute('cx',left);dot.setAttribute('cy',top);
      guide.setAttribute('d',`M14 ${top}H${left}V115`);
      reset.disabled=n===start;
    }
    const drag=e=>{
      const r=plot.getBoundingClientRect();
      const p=((e.clientX-r.left)*314/r.width-14)/286;
      range.value=String(low+Math.max(0,Math.min(p,1))*(high-low));update();
    };
    plot.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      plot.setPointerCapture(e.pointerId);drag(e);
    };
    plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))drag(e);};
    range.oninput=update; reset.onclick=()=>{range.value=start;update();};
    update();
  }

  // Дополнительные связи для задач, где иллюстрация точнее фотографии темы.
  const plates={
    ohm:['ohm','loop','ohm','ohm','loop'],
    'series-parallel':['circuit','circuit','switch1','ohm','circuit'],
    power:['power','power','power','power'],joule:['power','cablemark','power'],charge:['water','cablemark','ac'],
    'calc-current':['power','ac','three'], 'calc-load':['power','three','three'],
    'three-troubles':['kz','curves','curves','cablemark'],three:['three','three','three','stardelta','stardelta'],
    earth:['tncs','tt','tns','it'],rcbo:['rcd','mcb','selectivity'],rcd:['rcd','rcd','rcd'],
    'wiring-rcd':['rcd','nmix','three'],cables:['cablemark','cablemark','cablemark'],crimp:['ferrule','ferrule','ferrule'],
    'tools-safety':['ohm'], 'protect-classes':[null,'loop',null,'loop'],spd:['spd'],rn:['rn','zerobreak','rn'],
    meter:['meter1','meter3'], ip:['ip','bath','ip'],'g-ip':['ip','ip','ip'],bathroom:['bath','bath','equip'],
    motors:['stardelta','three','curves'],control:['ladder','ladder','contactor'],instruments:[null,'leak','loop'],
    'sym-basic':['symFamily','symSigns','symContacts','symFamily','symFamily','symFamily'],
    'sym-letters':['symCode'], 'sym-single':['symForm3','cablemark','symForm3','symForm3','symForm3'],
    'sym-control':['symCtrl','symCtrl','symCtrl','symSpread','symCtrl','symCtrl'],
    'sym-wires':['symLines','symWireNum','symWireNum','symWireNum','symWireNum','symWireNum'],
    'sym-read':['symPlan','symPlan','symPlanRoom','symPlanRoom','vdrop','symPlan'],
    'g-mcb':['mcb','mcb','gMcbTests','gMcbTests','mcb','loop'],'g-rcd':['rcd'],
    'gd-flat':['symPlanRoom','power','loop'],'gd-house3':['three','ground','selectivity'],
    'gd-office':['symForm3','selectivity','curves'], 'gd-workshop':['three','loop','curves'],
    'g-cables':['cablemark'], 'g-spd':['spd'], 'g-quality':['rn'], 'g-system':['gSystem'],
    'gd-vru':[null,null,'meter3'], 'old-panel':['tnc','panelfront','zerobreak'],
    'read-single':['symForm3','symForm3','three'], 'g-boards':['panelfront','din','panelfront'],
    switches:['passthrough','passthrough','switch1'], 'groups-plan':['power','leak','symForm3'],
    'g-50571':['g60364','loop','vdrop','curves','kz','pensplit'],
    'soft-bim':['symPlanRoom'], 'soft-cad':['symPlanRoom'], 'soft-tools':['symForm3']
  };
  const labels={ohm:'Закон Ома',power:'Ток и мощность',bath:'Зоны помещения',stardelta:'Звезда и треугольник',ip:'Код IP',it:'Система IT',
    meter1:'Однофазный учёт',meter3:'Трёхфазный учёт',spd:'УЗИП',rn:'Реле напряжения',water:'Движение заряда',chain:'Цепь',gSystem:'Документы'};
  const special={
    danger:['path','path','rcd','path','path'],body:['path'],
    'five-rules':['lock','lock','lock','lock']
  };
  const choices=(s,opts,title)=>{
    const buttons=opts.map((t,i)=>`<button type="button" data-choice="${i}">${esc(t)}</button>`).join('');
    const bar=el('div','lv-actions',buttons);
    bar.setAttribute('role','group');bar.setAttribute('aria-label',title);
    s.append(bar);return bar;
  };
  function path(host,draw,start,circuit){
    const div=el('div','lv-path');
    host.append(div);
    const bar=choices(host,circuit?['Один','Последовательно','Параллельно']:['Влажный пол','Сапоги','Труба'],'Изменить путь тока в модели');
    const update=i=>{
      div.innerHTML=draw(i);
      [...bar.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    };
    bar.onclick=e=>{const b=e.target.closest('button');if(b)update(+b.dataset.choice);};update(start);
  }
  // Мнемонический треугольник. Кнопки повторяют расположение букв,
  // выбранную формулу можно получить без ввода чисел или раскрытия ответа.
  function triangle(panel,mode){
    const ohm=mode==='ohm';
    const items=ohm?
      [['U','Напряжение','U = I × R','В'],['I','Ток','I = U / R','А'],['R','Сопротивление','R = U / I','Ом']]:
      [['P','Мощность','P = U × I','Вт'],['U','Напряжение','U = P / I','В'],['I','Ток','I = P / U','А']];
    const sketch=el('div','lv-triangle',`<div class="lv-triangle-shape" role="group" aria-label="Что нужно найти?">
      <svg viewBox="0 0 220 160" aria-hidden="true">
        <path d="M110 6 214 154H6Z" fill="#192f46" stroke="#7193ac" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M55 84H165 M110 84V154" stroke="#7193ac" stroke-width="2"/>
      </svg>${items.map(([symbol,title],i)=>`<button type="button" aria-label="Найти ${esc(title.toLowerCase())}" data-letter="${i}">${symbol}</button>`).join('')}</div>
      <div class="lv-result" aria-live="polite"></div>`);
    const paint=i=>{
      const [,title,formula,unit]=items[i];
      for(const b of sketch.querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.letter===i));
      sketch.querySelector('.lv-result').innerHTML=`<span>${title}, ${unit}</span><strong>${formula}</strong><small>Нажми на искомую величину</small>`;
    };
    sketch.onclick=e=>{const b=e.target.closest('button');if(b)paint(+b.dataset.letter);};
    panel.append(sketch);
    if(!ohm)panel.append(el('p','lv-caption','Для постоянного тока или однофазной активной нагрузки с коэффициентом мощности 1.'));
    paint(ohm?1:2);
  }
  function illustrate(host,context,idx,task,figure){
    const {lesson:l,media,gallery,captions,keyPoint,pair,drawPath}=context;
    const id=l.id;
    const photo=media.filter(x=>x.filename.endsWith('.webp'));
    const photoItem=photo[idx%photo.length];
    const film=media.findIndex(x=>x.filename.startsWith('motion-'));
    const topic=gallery||[];
    const diagram=task&&special[id]?.[idx]||task&&plates[id]?.[idx]||figure||topic[idx%topic.length]||plates[id]?.[0]||
      (['danger','body'].includes(id)?'path':null);
    const model=task&&chartModels[id+':'+(idx+1)];
    const modes=[];
    const caption=(k)=>captions[k]?.[0]||labels[k]||'Схема урока';
    const plate=k=>{
      const body=S.ill[k]();
      const text=captions[k]?.[1]||caption(k);
      const zoom=el('button','lv-plate',body+`<span>${S.icon('search')}</span>`);
      zoom.type='button';zoom.setAttribute('aria-label','Увеличить рисунок. '+caption(k));
      zoom.onclick=()=>S.sheet(esc(caption(k)),S.zoomBox(body,{h:'65vh'})+`<p class="learn-caption">${esc(text)}</p>`);
      panel.append(zoom,el('p','lv-caption',esc(text)));
    };
    const register=(title,fn)=>modes.push({title,fn});
    const showPhoto=()=>{
      const title=photoItem.title, image=el('button','lv-photo',`<img src="${esc(photoItem.embedded||'img/'+photoItem.filename)}" alt="${esc(title)}"><span>${S.icon('search')} Вблизи</span>`);
      image.type='button';image.setAttribute('aria-label','Посмотреть фото. '+title);
      image.onclick=()=>S.realExample(id,S.sheet('Фото урока',''),media,media.indexOf(photoItem));
      const info=el('div','lv-photo-label');
      if(!task&&idx===0){
        info.innerHTML=`<strong>${esc(keyPoint)}</strong><small>${esc(title)}</small>`;
      }else{
        info.innerHTML=`<strong>${esc(title)}</strong>`;
        if(!task&&pair)info.append(el('span','',esc(pair[idx%pair.length].split('|')[1])));
      }
      const frame=el('div','lv-photo-row');
      frame.append(image,info);panel.append(frame);
    };
    if(diagram==='circuit')register('Пример 12 В',()=>path(panel,context.drawCircuit,0,true));
    if(['ohm','power'].includes(diagram)&&(!figure||task))register('Формула',()=>triangle(panel,diagram));
    else if(diagram&&diagram!=='body'&&S.ill[diagram]&&(!figure||task||figure!==diagram))register('Рисунок',()=>plate(diagram));
    register('Фото',showPhoto);
    if(diagram==='path'&&(!task||idx<2)&&id==='danger')register('Путь тока',()=>path(panel,drawPath,task&&idx===1?1:0));
    if(model)register('График',()=>chart(panel,model));
    else if(S.benchIds.includes(id))register('Опыт',()=>S.mountBench(panel,id));
    if(film>=0)register(media[film].filename.endsWith('.gif')?'Анимация':'Видео',null);
    if(!task&&figure){
      // Оригинал с его подписью остаётся прямо в тексте.
      const k=topic.find(t=>t!==figure&&S.ill[t]);
      if(k)register('Сравнить',()=>plate(k));
    }
    if(!task&&!figure&&topic.length>1){
      const k=topic.find(t=>t!==diagram&&S.ill[t]);
      if(k)register('Сравнить',()=>plate(k));
    }
    const panel=el('div','lv-display');
    let nav;
    if(modes.length>1){
      nav=el('div','lv-actions',modes.map(({title},i)=>button(i,title)).join(''));
      nav.setAttribute('role','group');nav.setAttribute('aria-label','Иллюстрации урока');
      host.append(nav);
    }
    host.append(panel);
    const display=i=>{
      const m=modes[i];
      if(!m.fn){
        S.realExample(id,S.sheet('В движении',''),media,film);return;
      }
      if(nav)[...nav.children].forEach((b,j)=>{if(modes[j].fn)b.setAttribute('aria-pressed',String(i===j));});
      panel.replaceChildren();
      m.fn();
    };
    if(nav)nav.onclick=e=>{const b=e.target.closest('[data-lens]');if(b)display(+b.dataset.lens);};
    display(0);
  }

  // Извлекаем только отдельные величины из текста. Коды аппаратов, пункты
  // стандартов, значения внутри подписей, ссылок и исходных SVG не изменяем.
  const dimensions={
    'кВт·ч':'Энергия','Вт·ч':'Энергия','кВ·А':'Полная мощность','В·А':'Полная мощность','кВА':'Полная мощность',
    'кВт':'Мощность','Вт':'Мощность','мА':'Ток','кА':'Ток','А':'Ток','кВ':'Напряжение','В':'Напряжение',
    'мм²':'Сечение','МОм':'Сопротивление','мОм':'Сопротивление','кОм':'Сопротивление','Ом':'Сопротивление','Гц':'Частота',
    'км':'Длина','мм':'Длина','м':'Длина','мс':'Время','с':'Время','°C':'Температура','бар':'Давление','мкФ':'Ёмкость','Гн':'Индуктивность'
  };
  const quantity=/(?:^|(?<=[\s(=≈≥≤—]))(\d+(?:[,.]\d+)?)\s*(кВт·ч|Вт·ч|кВ·А|В·А|кВА|кВт|Вт|мА|кА|А|кВ|В|мм²|МОм|мОм|кОм|Ом|Гц|км|мм|м|мс|с|°C|бар|мкФ|Гн)(?=$|[\s.,!?()—;:])/gu;
  function light(node,max){
    const it=document.createTreeWalker(node,NodeFilter.SHOW_TEXT), source=[];
    while(it.nextNode())if(!it.currentNode.parentElement.closest('b,a,button,svg,code,script,style,pre,sub,sup'))source.push(it.currentNode);
    let remaining=max;
    for(const text of source){
      let end=0;
      const frag=document.createDocumentFragment();
      for(const m of text.data.matchAll(quantity)){
        if(!remaining)break;
        frag.append(text.data.slice(end,m.index));
        const strong=el('strong','lv-quantity',esc(m[0]));
        strong.title=dimensions[m[2]];frag.append(strong);
        end=m.index+m[0].length;remaining--;
      }
      if(end){frag.append(text.data.slice(end));text.replaceWith(frag);}
    }
  }

  // Поля сохраняются только в этой вкладке. Постоянно запоминается номер
  // задачи и собственная оценка. Автопроверка ограничена одиночными числами.
  function numeric(p,id){
    const unitList='А|мА|кА|В|Ом|мОм|Гц|м|Вт|кВт|В·А|кВт·ч|кВ·А|Дж|мм²|бар|км|мм|Кл|с|мс|мин|%|ч';
    const a=String(p.a).match(new RegExp('^\\s*(≈)?\\s*([\\d ]+(?:,\\d+)?)\\s*('+unitList+')\\.?\\s*$'));
    if(!a)return null;
    const goal=Number(a[2].replace(/ /g,'').replace(',','.'));
    const precision=a[2].split(',')[1]?.length||0;
    const tolerance=a[1]?Math.max(0.5*10**(-precision),goal*0.006):1e-8;
    return {goal,unit:a[3],precision,tolerance};
  }
  function entry(box,p,key){
    const numericAnswer=numeric(p,key);
    const form=el('div','lv-entry');
    form.innerHTML=numericAnswer?
      `<div class="lv-field"><label><input inputmode="decimal" autocomplete="off" maxlength="24" placeholder="Твой ответ" aria-label="Твой ответ, ${esc(numericAnswer.unit)}"><span>${esc(numericAnswer.unit)}</span></label>
      <button type="button" class="btn primary" data-verify>Проверить</button></div><div class="lv-verdict" role="status"></div>`:
      `<textarea aria-label="Твой ответ" rows="2" placeholder="Запиши свою версию для сравнения" autocomplete="off" maxlength="1200"></textarea>`;
    const field=form.querySelector('input,textarea');
    const storage='shk:workbook:'+key;
    try{field.value=sessionStorage.getItem(storage)||'';}catch{/* Браузер без хранилища. */}
    const verdict=form.querySelector('[role=status]');
    field.oninput=()=>{
      if(verdict){verdict.textContent='';delete verdict.dataset.ok;}
      try{
        if(field.value)sessionStorage.setItem(storage,field.value);
        else sessionStorage.removeItem(storage);
      }catch{/* Письменный ответ всё равно доступен на текущей странице. */}
    };
    if(numericAnswer){
      const go=form.querySelector('[data-verify]');
      const {goal,unit,tolerance}=numericAnswer;
      go.onclick=()=>{
        let v=field.value.trim();
        if(v.endsWith(unit))v=v.slice(0,-unit.length).trim();
        if(!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.]\d+)?$/.test(v)){
          verdict.textContent='Введи число в '+unit+'.';field.focus();return;
        }
        const n=Number(v.replace(/\s/g,'').replace(',','.'));
        const ok=Math.abs(goal-n)<=tolerance+1e-10;
        verdict.dataset.ok=String(ok);
        verdict.textContent=ok?'Совпадает с ответом задачи.':`Получилось ${n>goal?'больше':'меньше'}. Проверь единицы и расчёт.${chartModels[key]?' Можно сравнить на графике.':''}`;
      };
      field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go.click();}};
    }
    box.append(form);
  }
  function nextTopic(question,sections){
    const tokens=s=>s.toLowerCase().match(/[а-яёa-z]{3,}/g)?.map(w=>w.slice(0,5))||[];
    const query=new Set(tokens(question));
    let best=0,score=-1;
    sections.forEach(({heading,nodes},i)=>{
      const rate=text=>[...new Set(tokens(text))].filter(w=>query.has(w)).length;
      const value=3*rate(heading.textContent)+rate(nodes.map(n=>n.textContent).join(' '));
      if(value>score){score=value;best=i;}
    });
    return best;
  }
  function workbook(context,sections,part,jump){
    const {lesson:l,save,get}=context;
    const cards=[...part.querySelectorAll('.prob')];
    const storage='exercises:'+l.id, raw=get(storage,{})||{};
    let index=Number.isInteger(raw.index)&&raw.index>=0&&raw.index<cards.length?raw.index:0;
    if(Number.isInteger(S.current.task)&&cards[S.current.task])index=S.current.task;
    const marks=cards.map((c,i)=>['again','done'].includes(raw.marks?.[i])?raw.marks[i]:'');
    const buttons=el('nav','lv-index');
    buttons.setAttribute('aria-label','Задачи урока');
    const name=el('strong','lv-task-name');
    buttons.append(name);
    const jumpers=cards.map((c,i)=>{
      const btn=el('button','',String(i+1));
      btn.type='button';btn.dataset.problem=String(i);
      btn.onclick=()=>select(i,false);buttons.append(btn);return btn;
    });
    part.prepend(buttons);
    const title=cards.map(c=>c.querySelector('.difficulty').textContent);
    function refresh(){
      name.textContent=title[index];
      jumpers.forEach((b,j)=>{
        b.setAttribute('aria-pressed',String(j===index)); b.dataset.mark=marks[j];
        const state=marks[j]==='done'?'Разобрано':marks[j]==='again'?'Повторить':'';
        const label=`Задача ${j+1} из ${cards.length}. ${title[j]}${state?'. '+state:''}`;
        b.title=label;b.setAttribute('aria-label',label);
      });
      save(storage,{index,marks});
    }
    function prepare(i){
      const box=cards[i],p=l.problems[i];
      if(box.dataset.ready)return;
      box.dataset.ready='1';box.setAttribute('aria-label',`Задача ${i+1} из ${cards.length}`);
      const q=box.querySelector('.pq'),explain=box.querySelector('details');
      box.querySelector('.row').remove();
      const visual=el('div','lv-visual');
      q.after(visual);
      illustrate(visual,context,i,true);
      light(q,8);
      entry(box,p,l.id+':'+(i+1));
      box.append(explain);
      const answer=box.querySelector('.answer');
      answer.querySelector('b').textContent='Ответ задачи';
      const link=nextTopic(q.textContent,sections);
      const footer=el('div','lv-note');
      const row=choices(footer,['Повторить позже','Разобрался'],'Как прошла задача');
      const mark=()=>[...row.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(marks[i]===(k?'done':'again'))));
      row.onclick=e=>{
        const target=e.target.closest('button');
        if(!target)return;
        const value=+target.dataset.choice?'done':'again';
        marks[i]=marks[i]===value?'':value;mark();refresh();
      };mark();
      const back=el('button','lv-theory-link',`${S.icon('book')}<span>${esc(sections[link].heading.textContent)}</span>${S.icon('next')}`);
      back.type='button';back.title='К теории';back.onclick=()=>jump(link+1);
      footer.append(back);
      explain.querySelector('.sol').append(footer);
      explain.querySelector('summary').textContent='Показать разбор';
      explain.ontoggle=()=>{
        explain.querySelector('summary').textContent=explain.open?'Скрыть разбор':'Показать разбор';
        if(explain.open&&explain.getBoundingClientRect().top>innerHeight*0.65)
          explain.scrollIntoView({block:'start'});
      };
    }
    function select(i,scroll){
      index=i;prepare(i);
      cards.forEach((b,j)=>b.hidden=j!==i);refresh();context.updateSteps(i);
      if(scroll){buttons.scrollIntoView({block:'start'});jumpers[i].focus({preventScroll:true});}
    }
    return {
      show:()=>select(index,false),
      nudge:d=>{if(!jumpers[index+d])return false;select(index+d,true);return true;},
      index:()=>index
    };
  }
  S.studyVisuals=(root,lesson,headings,nodes,extras)=>{
    const context={...extras,lesson,media:S.missionMedia(lesson.id)};
    const sections=headings.map((heading,i)=>({
      heading,nodes:nodes.filter(node=>node!==heading&&+node.dataset.chapter===i+1)
    }));
    const tasks=root.querySelector('[data-part="Задачи"]');
    const book=tasks&&workbook(context,sections,tasks,extras.jump);
    function chapter(i){
      const c=sections[i];
      if(!c||c.heading.dataset.doneVisual)return;
      c.heading.dataset.doneVisual='1';
      const host=el('section','lv-visual lv-theory');
      const first=c.nodes[0];
      const native=c.nodes.find(el=>el.matches('figure.ill'));
      c.heading.classList.add('lv-chapter');
      if(first?.matches('p')&&first.textContent.length<345){
        first.classList.add('lv-lead');
        light(first,4);
        // Не отделяем вводную фразу от следующей за ней формулы или списка.
        let ref=first;
        if(c.nodes[1]&&(/[:=]$/.test(first.textContent.trim())||c.nodes[1].matches('.fx')))ref=c.nodes[1];
        if(ref.matches('.fx')&&c.nodes[2]?.matches('p')&&/^где/i.test(c.nodes[2].textContent.trim()))ref=c.nodes[2];
        ref.after(host);
      }else c.heading.after(host);
      host.dataset.chapter=String(i+1);
      nodes.push(host);
      illustrate(host,context,i,false,native?.dataset.ill);
      for(const block of c.nodes){
        if(block.matches('ul,ol'))block.classList.add('lv-list');
        if(block.matches('.box'))block.classList.add('lv-block');
        if(block.matches('.box.hist')){
          const history=el('details','lv-history');
          const summary=el('summary','',esc(block.querySelector('.lbl')?.textContent||'История'));
          block.querySelector('.lbl')?.remove();
          while(block.firstChild)history.append(block.firstChild);
          history.prepend(summary);block.replaceChildren(history);
        }
        if(block.matches('figure.ill')){
          const enlarge=el('button','btn lv-zoom',S.icon('search')+' Увеличить');
          enlarge.type='button';enlarge.onclick=()=>{
            const img=block.querySelector('svg');
            if(img)S.sheet('Рисунок урока',S.zoomBox(img.outerHTML,{h:'65vh'})+`<p>${esc(block.querySelector('figcaption')?.textContent||'')}</p>`);
          };
          block.append(enlarge);
        }
        if(block.matches('.tbl-wrap')){
          block.tabIndex=0;
          block.setAttribute('role','region');block.setAttribute('aria-label','Таблица. Выбери строку для сравнения.');
          const rows=[...block.querySelectorAll('tbody tr')];
          if(rows.length>1){
            block.classList.add('lv-comparison');
            const control=el('button','btn lv-compare',S.icon('layers')+' Сравнить строки');
            control.type='button';
            control.onclick=()=>compare(block);
            block.prepend(control);
          }
        }
      }
    }
    return {
      show(pos,isTask){if(isTask)book?.show();else if(pos>0&&pos<=headings.length)chapter(pos-1);},
      nudge:dir=>book?.nudge(dir),index:()=>book?.index()
    };
  };
  function compare(block){
    const lines=[...block.querySelectorAll('tbody tr')].map(tr=>[...tr.cells].map(td=>td.textContent.trim()));
    const titles=[...block.querySelectorAll('thead th')].map(th=>th.textContent.trim());
    const body=S.sheet('Сравнить строки','<div class="lv-pair"></div>'), pair=body.querySelector('.lv-pair');
    const options=lines.map((l,i)=>`<option value="${i}">${esc(l[0])}</option>`).join('');
    const dropdowns=['Первая строка','Вторая строка'].map((aria,i)=>{
      const sel=el('select','inp',options);
      sel.setAttribute('aria-label',aria);
      sel.selectedIndex=i;
      sel.onchange=paint;
      pair.append(sel);
      return sel;
    });
    const data=el('dl','lv-pairs');pair.append(data);
    function paint(){
      const [a,b]=dropdowns.map(sel=>lines[sel.selectedIndex]);
      data.innerHTML=Array.from({length:Math.max(a.length,b.length)},(_,i)=>
        `<dt>${esc(titles[i]||'Колонка '+(i+1))}</dt><dd>${esc(a[i]||'—')}</dd><dd>${esc(b[i]||'—')}</dd>`).join('');
    }
    paint();
  }
})();
