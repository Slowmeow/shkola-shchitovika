/* Локальные расчётные опыты. Значения из примеров курса, действия только в модели. */
(function(){
  'use strict';
  const S=window.SHK, esc=S.esc;
  const f=(n,d=2)=>Number(n.toFixed(d)).toLocaleString('ru-RU',{maximumFractionDigits:d});
  const val=(n,u,d)=>f(n,d)+' '+u;
  const range=(label,u,start,min,max,step=1)=>({label,u,start,min,max,step});
  const choice=(label,items,start=0)=>({label,items,start});
  const read=(title,result,formula,picture,why)=>({title,result,formula,picture,why});
  const models={};
  function add(id,controls,calc){models[id]={controls,calc};}

  // На графике точка совпадает с текущим положением первого регулятора.
  const svg=(contents,h=110)=>`<svg viewBox="0 0 300 ${h}" aria-hidden="true">${contents}</svg>`;
  const ink=['#5ae0bc','#ffcf59','#a3c6ff'];
  const line=(d,col='#57718b',w=1)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const txt=(x,y,s,anchor='start',col='#e0edfa')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${col}">${esc(s)}</text>`;
  const dot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="5" stroke="#112337" stroke-width="2" fill="${c}"/>`;
  const trace=(fun,w=270,dx=15,steps=96)=>Array.from({length:steps+1},(_,i)=>
    (i?'L':'M')+(dx+w*i/steps).toFixed(2)+' '+fun(i/steps).toFixed(2)).join('');
  function plot(x,a,b,fn,unit,low=0,ceiling){
    const high=ceiling??Math.max(fn(a),fn(b),0.00001);
    const y=n=>80-65*(fn(n)-low)/(high-low);
    const px=15+270*(x-a)/(b-a);
    return svg(line('M15 14V80H285M15 47H285M105 15V80M195 15V80M285 15V80','#39536b')+
      line(trace(t=>y(a+t*(b-a))),ink[0],3)+line(`M${px} 80V${y(x)}`,ink[1],1.6)+
      dot(px,y(x),ink[1])+txt(15,102,val(a,unit))+txt(285,102,val(b,unit),'end'));
  }
  function bars(names,nums,max,unit){
    return svg(names.map((s,i)=>{
      const y=19+32*i, c=ink[i%3];
      const width=152*Math.max(0,Math.min(1,nums[i]/max));
      return txt(6,y+5,s)+line(`M65 ${y}h152`,'#354e68',10)+
        (nums[i]?line(`M65 ${y}h${width}`,c,10):'')+txt(296,y+5,val(nums[i],unit),'end',c);
    }).join(''),names.length*32+4);
  }
  function sine(hz,peak,phases){
    const curve=i=>trace(t=>52-(peak/340)*39*Math.sin(2*Math.PI*hz*t/50-i*2*Math.PI/3));
    return svg(line('M15 15V91M15 52H285M150 14V91M285 14V91','#45637e')+
      Array.from({length:phases},(_,i)=>line(curve(i),ink[i],2.5)).join('')+
      txt(15,108,'0 мс')+txt(150,108,'10 мс','middle')+txt(285,108,'20 мс','end'),116);
  }
  function circuit(parallel,r,i){
    const R=(x,y)=>`<rect x="${x-34}" y="${y-13}" width="68" height="26" rx="3" fill="#162f47" stroke="${ink[0]}" stroke-width="2"/>`+txt(x,y+5,val(r,'Ом'),'middle');
    return svg(line('M33 53V22H273V94H33V63M19 53H47M25 63H41',ink[1],2.5)+txt(49,62,'12 В')+
      (parallel?line('M90 22V67H242V22',ink[1],2.5)+R(166,22)+R(166,67)+dot(90,22,ink[1])+dot(242,22,ink[1]):
        R(118,22)+R(214,22)+txt(166,65,val(i,'А'),'middle',ink[1])));
  }

  add('charge',[range('Заряд','Кл',6,1,12),range('Время','с',2,1,8)],(q,t)=>
    read('Средний ток',val(q/t,'А'),`I = ${q} Кл / ${t} с`,plot(q,1,12,n=>n/t,'Кл',0,12),
      'Ток показывает, сколько заряда проходит за секунду. Растяни перенос того же заряда во времени, и ток уменьшится.'));
  add('ohm',[range('Напряжение','В',12,0,24),range('Сопротивление','Ом',6,1,24)],(u,r)=>
    read('Ток через резистор',val(u/r,'А'),`I = ${u} В / ${r} Ом`,plot(u,0,24,n=>n/r,'В',0,Math.max(4,24/r)),
      'При постоянном сопротивлении удвоение напряжения удваивает ток. При том же напряжении рост сопротивления снижает ток.'));
  add('resistivity',[range('Длина','м',10,5,50,5),range('Сечение','мм²',2,1,8,0.5)],(l,s)=>
    read('Сопротивление жилы',val(17.5*l/s,'мОм',3),`R = ρ × ${l} м / ${f(s)} мм²`,plot(l,5,50,n=>n/s,'м',0,50),
      `Модель меди при 20 °C, ρ = 0,0175 Ом·мм²/м. По сравнению с 10 м и 2 мм² сопротивление составляет ${f(100*l/s/5)} % от исходного.`));
  add('series-parallel',[choice('Соединение',['Последовательно','Параллельно']),range('Каждый резистор','Ом',6,2,12)],(parallel,r)=>{
    const total=parallel?r/2:2*r,i=12/total;
    return read('Ток от источника',val(i,'А'),`I = 12 В / ${f(total)} Ом`,circuit(parallel,r,i),
      parallel?`На каждом резисторе 12 В. Токи двух ветвей по ${val(12/r,'А')} складываются.`:
        'Сопротивления двух одинаковых резисторов складываются. Через них проходит один и тот же ток, на каждом падает 6 В.');
  });
  add('power',[range('Время работы','мин',30,0,120,5),range('Мощность','Вт',2000,250,3000,250)],(t,p)=>
    read('Расход энергии',val(p*t/60000,'кВт·ч',3),`E = ${f(p/1000)} кВт × ${t} мин / 60`,plot(t,0,120,n=>p*n,'мин',0,360000),
      `При постоянной мощности расход растёт равномерно. Для 1 кВт·ч этому прибору нужно около ${val(60000/p,'мин',1)} работы.`));
  add('joule',[range('Ток','А',10,0,40),range('Сопротивление контакта','Ом',0.01,0.01,0.1,0.01)],(i,r)=>
    read('Мощность потерь',val(i*i*r,'Вт'),`P = (${i} А)² × ${f(r)} Ом`,plot(i,0,40,n=>n*n*r,'А',0,Math.max(16,1600*r)),
      'Ток входит в квадрате. Если увеличить его вдвое при том же сопротивлении, мощность нагрева вырастет в четыре раза. Это не температура контакта.'));
  add('magnet',[range('Изменение потока за секунду','мВб/с',0,-5,5),range('Витки катушки','шт.',100,20,200,20)],(flux,n)=>{
    const a=flux*n/1000;
    const pointer=line(`M150 87L${150-90*Math.sin(a)} ${87-73*Math.cos(a)}`,ink[1],4);
    return read('ЭДС катушки',val(-a,'В'),`ε = −${n} × (${flux} мВб/с)`,
      svg(line('M67 52Q150 -28 233 52','#7993a9',3)+txt(34,66,'−')+txt(150,13,'0','middle')+txt(258,66,'+')+pointer+dot(150,87,ink[1])),
      flux?'Смени знак изменения потока. Стрелка уйдёт в другую сторону. При той же скорости изменения потока больше витков дают большую по модулю ЭДС.':
        'Поток не меняется. Стрелка остаётся на нуле даже при сильном постоянном поле.');
  });
  add('ac',[range('Частота','Гц',50,25,100,5),range('Действующее напряжение','В',230,10,240,10)],(hz,u)=>
    read('Длительность периода',val(1000/hz,'мс'),`T = 1 / ${hz} Гц`,sine(hz,u*Math.SQRT2,1),
      `На экране 20 мс. С ростом частоты в этом окне больше колебаний. Амплитуда синусоиды равна ${u} × √2 ≈ ${val(u*Math.SQRT2,'В',1)}.`));
  for(const id of ['cosfi','calc-current']){
    add(id,[range('Коэффициент мощности','',0.8,0.5,1,0.05),range('Активная мощность','Вт',id==='cosfi'?1840:2300,230,4600,230)],(cos,p)=>
      read('Ток нагрузки',val(p/(230*cos),'А'),`I = ${f(p)} Вт / (230 В × ${f(cos)})`,plot(cos,0.5,1,n=>p/(230*n),'',0,40),
        'Модель однофазной синусоидальной нагрузки. Чем меньше cos φ, тем больше ток при той же активной мощности и напряжении.'));
  }
  add('three',[choice('Пара точек',['L1 и N','L1 и L2']),range('Частота','Гц',50,25,75,5)],(pair,hz)=>
    read('Номинальное напряжение',pair?'400 В':'230 В',pair?'Линейное напряжение':'Фазное напряжение',sine(hz,325,pair?2:1),
      pair?'Фазы сдвинуты на 120°. Действующее значение разности двух фазных напряжений в √3 раза больше фазного. Номиналы округлены.':
        'Показано напряжение фазы относительно нейтрали. Изменение частоты сжимает или растягивает волну по времени.'));
  add('unbalance',[range('Первое сопротивление','Ом',10,5,40,5),range('Второе сопротивление','Ом',30,5,40,5)],(a,b)=>{
    const u=400*a/(a+b);
    return read('На первом резисторе',val(u,'В',1),`U₁ = 400 В × ${a} / (${a} + ${b})`,bars(['R₁','R₂'],[u,400-u],400,'В'),
      'В модели после обрыва нейтрали осталось два последовательных сопротивления под 400 В. На большем сопротивлении падает большее напряжение.');
  });

  for(const id of ['touch','equip']){
    add(id,[range('Потенциал A','В',id==='touch'?75:40,0,100),range('Потенциал B','В',id==='touch'?25:15,0,100)],(a,b)=>
      read('Разность по модулю',val(Math.abs(a-b),'В'),`U = |${a} − ${b}| В`,bars(['A','B','|Δ|'],[a,b,Math.abs(a-b)],100,'В'),
        'Обе отметки заданы от одной точки отсчёта. При одинаковых значениях разность равна нулю. Опыт только на экране.'));
  }
  add('calc-load',[choice('К нагревателю 3 кВт добавить',['Ничего','Чайник 2 кВт','Духовку 2,5 кВт'],1),choice('Насос 1 кВт',['Выключен','Включён'])],(appliance,pump)=>{
    const total=3+[0,2,2.5][appliance]+pump;
    return read('Суммарная мощность',val(total,'кВт'),`3 + ${f(total-3-pump)} + ${pump} = ${f(total)} кВт`,
      bars(['Всего','Лимит'],[total,5],6.5,'кВт'),(total>5?`Превышение на ${val(total-5,'кВт')}.`:total===5?'Достигнут лимит 5 кВт.':`Осталось ${val(5-total,'кВт')}.`)+' В расчёте участвуют одновременно работающие приборы. Пусковые токи здесь не учитываются.');
  });
  add('vdrop',[range('Ток','А',10,0,25),range('Весь путь тока','Ом',0.2,0.1,1,0.1)],(i,r)=>{
    const drop=i*r;
    return read('На нагрузке',val(230-drop,'В'),`230 В − ${i} А × ${f(r)} Ом`,plot(i,0,25,n=>230-n*r,'А',205,230),
      `Потеря ${val(drop,'В')}. ${drop>3?'Ниже цели 227 В.':drop===3?'Ровно 227 В.':'Выше цели 227 В.'} Учтены оба проводника. При росте тока падение на том же сопротивлении увеличивается.`);
  });
  for(const id of ['kz','loop']){
    add(id,[range('Сопротивление петли','Ом',id==='kz'?0.5:1,0.25,2.5,0.05)],z=>
      read('Расчётный ток',val(230/z,'А',1),`I ≈ 230 В / ${f(z)} Ом`,plot(z,0.25,2.5,n=>230/n,'Ом'),
        (id==='loop'?(230/z>=200?'Цель 200 А достигнута. ':'Ток ниже цели 200 А. '):'Удвоение сопротивления вдвое уменьшает ток. ')+
        'Только расчётная модель. Для проверки времени отключения нужна характеристика аппарата.'));
  }
  add('phases',[choice('Линия 2 кВт',['L1','L2','L3'],2),choice('Линия 1 кВт',['Пока нет','L1','L2','L3'])],(first,second)=>{
    const phases=[3,2,1];
    phases[first]+=2;
    if(second)phases[second-1]+=1;
    const spread=Math.max(...phases)-Math.min(...phases);
    return read('Разница между фазами',val(spread,'кВт'),`L1, L2, L3 до добавления — 3, 2, 1 кВт`,
      bars(['L1','L2','L3'],phases,6,'кВт'),spread?'Сравниваем самую и наименее нагруженную фазы. Перенеси добавочную линию в модели и проследи за длиной полос.':
      'Сейчас на каждой фазе по 3 кВт. В примере все потребители работают одновременно.');
  });
  add('leak',[choice('Линия 4 мА',['В группе','Вне группы']),range('Утечка второй линии','мА',3,0,8)],(off,i)=>{
    const last=off?0:4;
    return read('Суммарная утечка',val(2+i+last,'мА'),`2 + ${i} + ${last} мА`,
      bars(['№ 1','№ 2','№ 3'],[2,i,last],8,'мА'),'В этом опыте все токи направлены одинаково. Для группы складываются только токи входящих в неё линий.');
  });
  add('cross',[range('Групповой коэффициент','',0.8,0.5,1,0.05),range('Температурный коэффициент','',0.85,0.5,1,0.05)],(g,t)=>{
    const limit=25*g*t;
    return read('После двух поправок',val(limit,'А',3),`25 А × ${f(g)} × ${f(t)}`,
      bars(['Итог','Ток'],[limit,18],25,'А'),`${limit<18?'Дефицит':'Запас'} ${val(Math.abs(limit-18),'А',3)}. Поправки применяются вместе. Коэффициенты учебные, для проекта берут значения по условиям прокладки.`);
  });
  add('choose',[range('Рабочий ток','А',13,5,25),range('Допустимо для кабеля','А',18,5,25),choice('Номинал аппарата',['10 А','16 А','20 А'],1)],(work,limit,n)=>{
    const rating=[10,16,20][n];
    return read('Условие по току',work>limit?'Нет интервала':rating<work?'Ниже нагрузки':rating>limit?'Выше предела':'В интервале',
      `${work} А ${work>rating?'>' : '≤'} ${rating} А ${rating>limit?'>' : '≤'} ${limit} А`,
      bars(['Ток','Апп.','Каб.'],[work,rating,limit],25,'А'),'Проверяется лишь одно условие. Номинал должен быть не меньше тока нагрузки и не больше допустимого тока кабеля. Этого недостаточно для выбора защиты.');
  });
  add('soft-cad',[range('Длина в модели','мм',4800,1000,6000,100),choice('Уменьшение на листе',['В 50 раз','В 100 раз','В 200 раз'],1)],(x,k)=>{
    const ratio=[50,100,200][k],size=x/ratio;
    return read('На листе',val(size,'мм'),`${f(x)} мм / ${ratio}`,bars(['Линия','Место'],[size,60],120,'мм'),
      `${size>60?'Выходит за край на '+val(size-60,'мм'):'Остаётся '+val(60-size,'мм')}. При смене масштаба размер объекта в модели сохраняется.`);
  });
  add('soft-logic',[range('Момент второго движения','с',90,0,119),choice('Таймер',['Перезапустить','Оставить'])],(t,k)=>{
    const end=k?120:120+t;
    return read('До выключения света',val(end-t,'с'),`Свет погаснет на ${end}-й секунде`,bars(['Снова','Конец'],[t,end],240,'с'),
      k?'Отсчёт идёт от первого движения. Второе не изменило момент выключения.':'Новое движение заново запускает таймер на 120 секунд. В опыте освещённость ниже порога.');
  });

  S.benchIds=Object.keys(models);
  S.mountBench=(host,id)=>{
    if(!Object.hasOwn(models,id))return;
    const {controls,calc}=models[id];
    const state=controls.map(c=>c.start);
    const el=document.createElement('div');
    el.className='mis-bench';
    el.innerHTML=`<div class="mb-instrument">
        <div class="mb-stat" role="status" aria-atomic="true"></div>
        <div class="mb-graph"></div>
      </div>
      <div class="mb-inputs">${controls.map((c,i)=>c.items?
        `<div class="mb-group" role="group" aria-label="${esc(c.label)}">
          <span>${esc(c.label)}</span>
          <div class="mb-buttons">${c.items.map((s,k)=>`<button type="button" data-control="${i}" data-pick="${k}">${esc(s)}</button>`).join('')}</div>
        </div>`:
        `<label class="mb-range">
          <span>${esc(c.label)}</span><strong data-number="${i}"></strong>
          <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.start}" aria-label="${esc(c.label)}" data-control="${i}">
        </label>`).join('')}</div>
      <div class="mb-why"></div><button type="button" class="mb-reset">Сбросить</button>`;
    const stat=el.querySelector('.mb-stat'), chart=el.querySelector('.mb-graph');
    const cause=el.querySelector('.mb-why'), reset=el.querySelector('.mb-reset');
    const buttons=Array.from(el.querySelectorAll('button[data-pick]'));
    const sliders=Array.from(el.querySelectorAll('input[type=range]')).map(input=>{
      const i=+input.dataset.control;
      return {i,input,label:el.querySelector('[data-number="'+i+'"]')};
    });
    function update(){
      for(const {i,input,label} of sliders){
        const value=val(state[i],controls[i].u).trim();
        if(input.valueAsNumber!==state[i])input.value=String(state[i]);
        label.textContent=value;
        input.setAttribute('aria-valuetext',value);
      }
      for(const b of buttons)b.setAttribute('aria-pressed',String(state[+b.dataset.control]===+b.dataset.pick));
      const {title,result,formula,picture,why}=calc(...state);
      stat.innerHTML=`<span>${esc(title)}</span><strong>${esc(result)}</strong><span>${esc(formula)}</span>`;
      chart.innerHTML=picture;
      cause.textContent=why;
      reset.disabled=controls.every((c,i)=>c.start===state[i]);
    }
    for(const {i,input} of sliders)input.oninput=()=>{state[i]=input.valueAsNumber;update();};
    for(const b of buttons)b.onclick=()=>{state[+b.dataset.control]=+b.dataset.pick;update();};
    reset.onclick=()=>{controls.forEach((c,i)=>state[i]=c.start);update();};
    update();
    host.replaceChildren(el);
    host.hidden=false;
  };
})();
