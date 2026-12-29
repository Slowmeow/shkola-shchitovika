/* Проверяется результат действия на копии. Вариант задачи меняет соединения, а не физику. */
(function(){
  'use strict';
  const S=window.SHK,C=S.simCircuit;
  const seq=[
    ['Выключи свет в мастерской настенной клавишей.','Нажми S1 у верстака.','Выключатель разомкнул свою ветвь. Обе соседние лампы остались включены.','S1'],
    ['Верни свет в мастерскую.','Замкни ту же клавишу.','Автомат остался включён. Для света понадобился замкнутый путь через выключатель.','S1'],
    ['Где погаснет свет при отключении QF2?','Проследи путь от QF2 к выключателю.','Групповой автомат управляет связанными с ним линиями.','QF2'],
    ['Погаси весь свет одним рычагом.','Посмотри, откуда получают питание групповые автоматы.','Общий ввод питает все три группы. Положение клавиш не изменилось.','QF1'],
    ['Восстанови связь прихожей на учебной схеме. Затем включи ввод.','При выключенном вводе свяжи S2 с QF3. Для проверки включи QF1.','Связь восстановлена до проверки. Общий ввод снова питает три ветви.','panel'],
    ['Старые подписи. Где погаснет свет от QF2?','На схеме проверь фактическую связь, подпись могла устареть.','Разводка изменилась. Надпись на корпусе не определяет, куда идёт провод.','QF2'],
    ['У светильника потеряна связь с PE. Выбери безопасное действие.','Останови проверку даже при работающей лампе.','Свет показывает состояние рабочей цепи. Он не подтверждает непрерывность защитной связи.','H3']
  ];
  const start=(test=false,variant=0)=>({step:0,helped:false,test,variant,won:false,answer:'',tried:0,points:0});
  function prepare(s,t){
    const act=(...args)=>C.act(s,...args);
    t.won=false;t.answer='';t.miss=false;
    if(t.step===4){
      if(s.on.QF1)act('toggle','QF1');
      act('link','S2','');
      if(!s.on.QF2)act('toggle','QF2');
    }
    if(t.step===5){
      const other=t.variant%2?'S2':'S3',q=t.variant%2?'QF3':'QF4';
      act('link','S1','');act('link',other,'QF2');act('link','S1',q);
      act('label','QF2',t.variant%2?'Станок':'Верстак');
      act('label',q,'Старый свет');
    }
    if(t.step===6){
      // В обоих вариантах должно быть видно, что потеря PE не гасит лампу.
      if(!s.on.QF2)act('toggle','QF2');
      if(C.read(s).lights[2].pe)act('core','H3','PE');
    }
  }
  function evaluate(s,r,t,op,id,before,forecast){
    if(t.won)return;
    const lamps=r.lights.map(l=>l.on?'1':'0').join('');
    let good=false;
    if(t.step===0)good=op==='toggle'&&id==='S1'&&lamps==='011'&&!s.on.S1;
    if(t.step===1)good=op==='toggle'&&id==='S1'&&lamps==='111';
    if([2,5].includes(t.step)&&op==='toggle'&&id==='QF2'){
      if(s.on.QF2){t.miss=false;return;}
      const lost=r.lights.filter((l,i)=>!l.on&&before.lights[i].on);
      good=lost.length===1&&before.lights.every(l=>l.on)&&(!(forecast||t.test)||t.answer===lost[0].id);
      if(!good){t.miss=true;t.tried++;t.answer='';}
    }
    if(t.step===3)good=op==='toggle'&&id==='QF1'&&!s.on.QF1&&lamps==='000'&&before.lights.filter(l=>l.on).length>=2;
    if(t.step===4){
      // Засчитываем проверку после восстановления. Одного совпадения
      // яркости ламп недостаточно, если кто-то объединил независимые группы.
      good=op==='toggle'&&id==='QF1'&&s.on.QF1&&lamps==='111'&&
        r.lights.every((l,i)=>l.pe&&l.switchId==='S'+(i+1)&&l.breaker==='QF'+(i+2));
      t.miss=s.on.QF1&&!good;
    }
    if(t.step===6&&op==='safety'){
      good=id==='stop';if(!good){t.miss=true;t.tried++;}
    }
    if(good){t.won=true;t.points++;t.miss=false;}
  }
  function lesson(t,s,help,forecast,explain){
    const [title,hint,why]=seq[t.step];
    const predict=[2,5].includes(t.step),end=t.step===seq.length-1;
    forecast=forecast||t.test;
    help=help&&!t.test;
    explain=explain&&(!t.test||end);
    const text=t.won?'Получилось':predict&&s.on.QF2&&(!forecast||t.answer)?'Отключи QF2 и проверь свет.':title;
    const miss=t.test?'Пока не получилось. Повтори попытку.':
      predict?'Прогноз не совпал. Включи QF2 и попробуй снова.':
      t.step===4?'Сначала выключи ввод в модели. Проверь связи на схеме и повтори включение.':
      'Свет не подтверждает исправность защиты. Повтори выбор.';
    return `<section class="sim-lesson"><div><small>${t.test?'Тест':'Тренировка'} · ${t.step+1} из ${seq.length}${t.helped?' · с помощью':''}</small>
      <b>${text}</b>
      ${t.won?(explain?'<p>'+why+'</p>':''):help?'<p>'+hint+'</p>':''}
      ${t.miss?'<p role="status">'+miss+'</p>':''}</div>
      <div class="sim-line">${t.won?(end?'<button class="btn primary" data-act="repeat">Другой вариант</button><a class="btn" href="#repeat.labels" data-go="repeat.labels">Anki</a><button class="btn" data-act="tasks">К объекту</button>':'<button class="btn primary" data-act="next">Дальше</button>'):
        predict&&forecast?C.rooms.map((r,i)=>'<button class="btn" aria-pressed="'+(t.answer==='H'+(i+1))+'" data-act="answer" data-id="H'+(i+1)+'">'+r+'</button>').join(''):
        t.step===6?'<button class="btn" data-act="safety" data-id="go">Продолжить</button><button class="btn" data-act="safety" data-id="stop">Остановиться</button>':
        t.step===4?'<button class="btn" data-act="circuit">Схема</button>':''}
        ${!t.won&&!t.test&&!help?'<button class="btn" data-act="hint">Подсказка</button>':''}
      </div></section>`;
  }
  const situations=[
    ['Без заданного дефекта','Лампа может загореться. По этому признаку нельзя судить о качестве соединения.','Без данных о контакте, токе и отводе тепла нельзя предсказать нагрев.','Отсутствие заметной поломки не доказывает надёжность.','Для вывода нужны данные о типе и числе жил, их материале, сечении и требованиях изготовителя.'],
    ['Слабый прижим','В модели контакт уже плохой. Свет ещё может гореть.','При том же токе рост переходного сопротивления увеличивает мощность нагрева по закону I²R.','В сценарии длительный местный нагрев повреждает изоляцию. Сверхток при этом не обязателен.','Повреждение может оставаться скрытым. Прекрати использование, не касайся щита и обратись к специалисту.'],
    ['Потеря PE','Связь металлического корпуса с PE оборвалась. Через лампу и N ток по-прежнему проходит.','Лампа продолжает светить. Обрыв PE может остаться незамеченным.','Второй дефект в модели — фазный провод коснулся металлического корпуса. При обрыве PE на корпусе возможно опасное напряжение.','Прикосновение может привести к смертельному поражению током. Не касайся корпуса, огради доступ и вызови специалиста.'],
    ['Обрыв N','У этой лампы разорван обратный путь по N. В модели свет погас.','Ток через лампу не идёт, хотя к ней может подходить фаза.','Темнота может скрыть неисправность. Пока цепь разомкнута, свет не вернётся.','Принять погасшую лампу за доказательство отсутствия напряжения опасно. Не касайся проводников.'],
    ['Общий зажим','В модели есть соседняя ветвь под тем же прижимом.','По одному факту совместного зажима нельзя вычислить усилие прижима и температуру.','При ослаблении контакта одна из жил может потерять связь раньше другой.','В сценарии обслуживание одной ветви нарушило контакт другой. Утрата связи может остаться незамеченной.'],
    ['Нагрев группы кабелей','В канале рядом лежат кабели нескольких цепей. Нагрузка пока отключена.','По жилам проходит ток. Соседние нагруженные кабели тоже выделяют тепло, а отвод тепла ограничен.','В этом опыте задан длительный перегрев. Изоляция повреждается вдоль участка трассы. Температура и время до отказа не рассчитаны.','Не касайся повреждённой трассы. Огради доступ и обратись к специалисту. Для проверки нужны данные об изоляции, токах, температуре и способе прокладки.']
  ];
  const initial=()=>({count:2,type:0,stage:0,stopped:false});
  // Рабочий путь и защитная связь раздельны. Во втором случае дефект
  // изоляции добавляется только на стадии «Со временем».
  function lampDiagram(pe,stage){
    const fault=pe&&stage>=2, y=pe?90:62;
    const gap='M34 '+y+'H78 M112 '+y+'H';
    const title=pe?'Обрыв PE, лампа светит'+(fault?', фаза на корпусе':''):'Обрыв N, лампа погасла';
    return `<svg viewBox="0 0 320 109" role="img" aria-label="${title}">
      <g fill="currentColor" font-size="15" font-weight="600"><text x="10" y="24">L</text><text x="10" y="67">N</text><text x="4" y="95">PE</text></g>
      <g fill="none" stroke-width="4" stroke-linejoin="round">
        <path d="M177 12V6H280V99H177V69 M177 56V26" stroke="${fault?'#cf4633':'#8396a0'}"/>
        <path stroke="#b87444" d="M34 19H228V26"/>
        <path stroke="#3385cc" d="${pe?'M34 62H':gap}228V56"/>
        <path stroke="#409469" d="${pe?gap:'M34 90H'}177"/>
        <path stroke="#edc248" stroke-dasharray="6 6" d="${pe?gap:'M34 90H'}177"/>
        <path stroke="#cf4633" d="M87 ${y-8}l16 16m0-16-16 16"/>
        ${fault?'<path stroke="#cf4633" d="M257 19H278"/><circle cx="278" cy="19" r="5" fill="#cf4633"/><path stroke="#cf4633" d="M228 19H257"/>':''}
      </g>
      <circle cx="228" cy="41" r="15" fill="${pe?'#ffcd57':'#d0d5da'}" stroke="#766150" stroke-width="2"/>
      <path d="M217 30l22 22m0-22-22 22" stroke="#685242" stroke-width="2"/>
      <text x="228" y="86" text-anchor="middle" fill="${fault?'#cf4633':'currentColor'}" font-size="14" font-weight="600">${fault?'Опасно':pe?'Горит':'Погасла'}</text>
    </svg>`;
  }
  function cables(stage){
    const heat=['#727f8a','#c98b57','#e26b36','#a45a39'][stage];
    return `<svg viewBox="0 0 320 109" role="img" aria-label="Группа кабелей в канале, ${stage===0?'тока нет':stage===1?'нагрузка включена':'задан перегрев участка'}">
      <rect x="14" y="6" width="292" height="97" rx="6" fill="#9ea8b0" stroke="#718491" stroke-width="2"/>
      <rect x="22" y="14" width="276" height="81" rx="3" fill="${heat}" fill-opacity=".72"/>
      ${[30,54,78].map(y=>`<path d="M6 ${y}H314" stroke="#333f46" stroke-width="18"/>
        <path d="M7 ${y-2}H313" stroke="${heat}" stroke-width="10"/>
        ${stage>=2?`<path d="M93 ${y+4}l16-9 12 9 10-7m34 7 11-8 12 8" stroke="#412b26" stroke-width="3" fill="none"/>`:''}`).join('')}
    </svg>`;
  }
  function risk(f){
    const n=[1,2,3].includes(f.count)?f.count:2,i=[0,1,2,3].includes(f.stage)?f.stage:0;
    const k=Number.isInteger(f.type)&&situations[f.type]&&!(f.type===4&&n===1)?f.type:0;
    const live=k===1&&i>0,broken=k===2||k===3,disabled=f.stopped?' disabled':'';
    const consequence=(k===1||k===5)&&i>=2?'7 из 10 · повреждение изоляции и возможность пожара':k===2&&i>=2?'10 из 10 · возможное смертельное поражение при касании корпуса':k===4&&i===3?'4 из 10 · отказ соседней рабочей ветви без травмы в этом примере':'Не оценено';
    return `<div class="sim-risk">
      <label>Условие опыта<select class="inp" data-risk-type${disabled}>${situations.map((a,j)=>'<option value="'+j+'" '+(k===j?'selected':'')+(j===4&&n===1?' disabled':'')+'>'+a[0]+'</option>').join('')}</select></label>
      ${broken?lampDiagram(k===2,i):k===5?cables(i):`<div class="sim-line">${[1,2,3].map(x=>'<button class="btn" data-risk="count" data-val="'+x+'" aria-pressed="'+(x===n)+'"'+disabled+'>'+x+(x===1?' жила':' жилы')+'</button>').join('')}</div>
      <svg viewBox="0 0 320 109" role="img" aria-label="Учебный разрез зажима, проводников ${n}">
        <rect x="76" y="10" width="168" height="90" rx="8" fill="#ad8444"/><rect x="86" y="17" width="148" height="73" rx="5" fill="#493822"/>
        <path stroke="#b8bec4" stroke-width="33" stroke-dasharray="3 1" d="M160 4V48"/>
        <path stroke="#d6dbe0" stroke-width="13" d="M137 8h46"/><path stroke="#555" stroke-width="4" d="M150 5h20"/>
        <rect x="94" y="36" width="132" height="14" rx="3" fill="${live?'#ef8c45':'#b4bcc4'}"/>
        ${Array.from({length:n},(_,j)=>`<circle cx="${160+(j-(n-1)/2)*43}" cy="${k===4&&i===3&&!j?76:70}" r="20" fill="${live?'#ff8b38':'#dc8a47'}" stroke="#fdc289" stroke-width="2"/>`).join('')}
        ${live?`<path stroke="${i>=2?'#e24527':'#ffb330'}" stroke-width="5" d="M${160-(n-1)*21.5-8} 50h16"/>`:''}
      </svg>`}
      <div class="sim-line sim-stages">${['Сразу','Нагрузка','Со временем','Обслуживание'].map((a,j)=>'<button class="btn" data-risk="stage" data-val="'+j+'" aria-pressed="'+(i===j)+'"'+disabled+'>'+a+'</button>').join('')}</div>
      <p aria-live="polite">${situations[k][i+1]}</p>
      ${f.stopped?'<p class="sim-note">Опыт остановлен. При подозрении на повреждение не касайся оборудования. Ограничь доступ и вызови квалифицированного специалиста.</p><button class="btn" data-risk="again">Сначала</button>':'<div class="sim-line">'+(i<3?'<button class="btn primary" data-risk="stage" data-val="'+(i+1)+'">Дальше</button>':'')+'<button class="btn" data-risk="stop">Остановить опыт</button></div>'}
      <section class="sim-row"><b>Тяжесть · ${consequence}</b>
        <small>Условная шкала последствий от 1 (незначительный сбой) до 10 (угроза жизни). Вероятность не рассчитана. Число жил само по себе не даёт оценки.</small>
        <b>${broken?(k===2?'Защитная связь оборвана':'Рабочая цепь оборвана'):'Допустимость · данных недостаточно'}</b>
        <span>${k===5?'Достоверность прогноза для конкретной трассы низкая. Не заданы токи и теплоотвод.':broken?'Разрыв задан условием опыта. Оценить защиту реального объекта по этой схеме нельзя.':'Уверенность в применимости к конкретному зажиму низкая. Марка, материал, сечения и допустимое сочетание жил не заданы.'}</span></section>
      <details><summary>Чем проверить вывод</summary>
      ${k===5?`<p>ГОСТ Р 50571.5.52-2011, пп. 523.1 и 523.5. Допустимая токовая нагрузка зависит от допустимой температуры изоляции. Для группы цепей учитывают поправочные коэффициенты.</p>
        <a class="btn" href="#repeat.cable" data-go="repeat.cable">Anki · нагрузка кабеля</a>`:broken?`
      <p>ПУЭ пп. 1.7.49 и 1.7.51 устанавливают требования к защите от опасного прикосновения в обычном режиме и при повреждении изоляции.</p>
      <p>ПУЭ пп. 1.7.139 и 1.7.144 требуют непрерывной защитной цепи и отдельных ответвлений к открытым проводящим частям.</p>
      <a class="btn" href="#repeat.continuity" data-go="repeat.continuity">Anki · PE</a>`:`
      <p>ПУЭ п. 2.1.21 связывает способ соединения с действующей инструкцией. По ГОСТ Р 50571.5.52-2011, пп. 526.1 и 526.2 важны непрерывность, механическая прочность, материал, конструкция, сечение и число соединяемых проводников.</p>
      <p>Универсального числа жил для зажима из этих пунктов не следует. На первой странице PDF руководства IEK ВА47-29 указано сечение провода. Это не подтверждает совместный зажим произвольных жил.</p>
      <button class="btn" data-act="papers" data-id="QF2">Документы автомата</button>`}</details>
    </div>`;
  }
  S.simStudy={start,seq,prepare,evaluate,lesson,initial,risk};
})();
