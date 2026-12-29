/* Независимые упражнения гида. Не читают и не изменяют черновик пользователя. */
(function(){
  'use strict';
  const S=window.SHK, icon=S.icon;
  const btn=(id,label,pic='',cls='')=>`<button type="button" class="btn ${cls}" data-gp="${id}">${pic?icon(pic):''}${label}</button>`;
  const svg=(view,label,art)=>`<svg class="gp-drawing" viewBox="${view}" role="img" aria-label="${label}">${art}</svg>`;
  function breaker(id='QF1',wired=false) {
    const parts=S.panelParts();
    const d={id,type:'mcb',w:2,poles:2,In:10,curve:'C'};
    const wires=wired?S.panelCable('M11 0 V15','#955427',2.4)+S.panelCable('M29 0 V15','#2775c6',2.4)+
      S.panelCable('M11 100 V115','#955427',2.4)+S.panelCable('M29 100 V115','#2775c6',2.4):'';
    const face=S.devFace(d,2,9,{parts});
    return svg('0 0 40 115','Учебный автомат '+id,parts.defs()+face+wires);
  }

  // Вопрос, варианты, правильный вариант и объяснение при повторе.
  const where=['Конструктор','Редактор'];
  const tools=['Сдвиг','Вращать','Перенос'];
  const quiz={
    7:[['Где добавить свет во дворе?',where,0,'В редакторе расставляют аппараты. Здесь нужна новая линия.']],
    13:[['Где вручную собрать копию щита?',where,1,'В конструкторе задают линии. Нужна отдельная копия для расстановки аппаратов.']],
    17:[
      ['Как подвинуть весь вид?',tools,0,'«Сдвиг» меняет положение всего изображения.'],
      ['Как переставить аппарат в 3D?',tools,2,'«Перенос» меняет место аппарата на рейке.'],
      ['Где добавить уличное освещение?',where,0,'Добавь потребителя в конструкторе.'],
      ['Где снять один аппарат с рейки?',where,1,'В редакторе ты работаешь с отдельными аппаратами.']
    ],
    18:[
      ['Как подключить библиотеку корпусов?',['Модели','Скачать GLB'],0,'Скачать GLB можно для просмотра в Blender. Библиотека открывается через «Модели».'],
      ['Что выбрать для просмотра в Blender?',['Сохранить','Скачать GLB'],1,'Для объёмной модели нужен файл GLB.'],
      ['Как сохранить сам проект?',['Сохранить в конструкторе','Скачать GLB'],0,'GLB хранит видимую модель. Закрой 3D и сохрани щит в конструкторе.']
    ],
    19:[
      ['Где указать исходные данные?',['Линии','Ввод','Шаги'],1,'«Ввод» задаёт общие условия. В «Линиях» перечислены потребители.'],
      ['Какая вкладка покажет общую защиту линий?',['Группы','Шаги'],0,'В «Шагах» показана последовательность сборки макета.'],
      ['Не указаны две цены. Можно считать итог полным?',['Да','Нет'],1,'Без двух цен известна только часть стоимости.'],
      ['Где сравнить предложения поставщиков?',['Разбор сметы','Линии'],0,'В «Линиях» меняют потребителей. Для сравнения загрузи сметы.']
    ],
    20:[
      ['Как выделить аппарат без удаления?',['Ластик','Выбор'],1,'«Ластик» удаляет объект по нажатию.'],
      ['Как измерить расстояние?',['Линейка','Выноска'],0,'«Выноска» добавляет подпись к рисунку.'],
      ['Как убрать лишние панели?',['Отмена','Весь экран'],1,'В «Виде» можно развернуть чертёж. Отмена вернёт последнюю правку.']
    ],
    21:[
      ['Где список того, что понадобится для сборки?',['Схема','Материалы'],1,'«Схема» показывает связи, «Материалы» — список для сборки.'],
      ['Где искать обозначение аппарата?',['Элементы','Журнал'],0,'В «Журнале» перечислены провода и их концы.'],
      ['Где найти оба конца провода?',['Материалы','Журнал'],1,'Посмотри начало и конец в журнале. Сверь обозначения со схемой.'],
      ['Можно ли начинать монтаж только по макету?',['Нет','Да'],0,'До монтажа нужны проект, документы и проверка специалистом.']
    ]
  };
  S.guidePractice=function(container,index,success){
    if(!Number.isInteger(index)||index<7||index>21)return;
    const root=document.createElement('section');
    root.className='gp';
    root.dataset.gpIndex=index;
    root.innerHTML='<div class="gp-frame"><h3 tabindex="-1"></h3><div class="gp-task"></div><div class="gp-feedback" role="status" aria-live="polite"></div></div>';
    container.replaceChildren(root);
    const q=s=>root.querySelector(s), get=id=>q('[data-gp="'+id+'"]');
    const title=q('h3'),task=q('.gp-task'),status=q('.gp-feedback');
    let done=false;
    const tell=(text,bad=false)=>{
      status.classList.toggle('gp-bad',bad);
      status.innerHTML=(bad?icon('alert'):done?icon('check'):'')+'<span>'+S.esc(text)+'</span>';
    };
    const fail=text=>tell(text,true);
    const finish=text=>{
      if(done)return;
      done=true;
      root.dataset.done='true';
      tell(text);
      if(typeof success==='function')success();
    };
    function page(question,markup,focus){
      const keyboard=root.contains(document.activeElement);
      title.textContent=question;
      task.innerHTML=markup;
      status.replaceChildren();
      status.classList.remove('gp-bad');
      if(focus)get(focus).focus({preventScroll:true});
      else if(keyboard)title.focus({preventScroll:true});
    }
    const on=(id,fn)=>{get(id).onclick=fn;};
    if(quiz[index]){
      const set=quiz[index];
      function ask(step){
        const [prompt,labels,right,hint]=set[step];
        page(prompt,`<div class="gp-options">${labels.map((x,i)=>btn('answer-'+i,x,labels===where?['panel','edit'][i]:'')).join('')}</div>`);
        if(set.length>1)tell('Вопрос '+(step+1)+' из '+set.length);
        labels.forEach((_,i)=>on('answer-'+i,()=>{
          if(done)return;
          if(i!==right){fail(hint);return;}
          if(step+1<set.length){ask(step+1);return;}
          get('answer-'+i).classList.add('gp-picked');
          finish(index===7?'Линии добавляют в конструкторе.':index===13?'Изменения копии не затронут исходный щит.':index===21?'Верно. Макет помогает освоить программу.':'Все '+set.length+' ответа верны.');
        }));
      }
      ask(0);
      return;
    }
    const lamp=S.engine.newLine('light-out');
    const home='<div class="gp-line">'+icon('lamp')+'Свет в доме</div>';
    const line=()=>'<div class="gp-line">'+icon('sun')+'<b>'+S.esc(lamp.name)+'</b></div>';
    const editRow=()=>`<div class="gp-row">${btn('line',lamp.name,'sun','gp-name')}<button type="button" class="btn" aria-label="Изменить линию" data-gp="edit">${icon('edit')}</button></div>`;
    if(index===8){
      page('Добавь свет во дворе',home+btn('add','Добавить линию','plus','primary'));
      on('add',()=>{
        page('Найди уличное освещение','<input class="inp" type="search" data-gp="search" aria-label="Поиск линии" placeholder="Например, свет">'+
          btn('inside','Освещение','lamp')+btn('outside',lamp.name,'sun')+btn('sockets','Розетки комнаты','plug'));
        get('search').oninput=e=>{
          const query=e.target.value.trim().toLowerCase();
          let found=false;
          for(const id of ['inside','outside','sockets']){
            const b=get(id);
            const extra=id==='outside'?' свет улица двор фонарь':id==='inside'?' свет дом':'';
            b.hidden=!(b.textContent.toLowerCase()+extra).includes(query);
            found ||= !b.hidden;
          }
          if(!found)fail('Попробуй ввести «свет».');
          else status.replaceChildren();
        };
        on('inside',()=>fail('Для двора выбери освещение на улице.'));
        on('sockets',()=>fail('Для фонаря нужна линия освещения.'));
        on('outside',()=>{
          page('Проверь параметры примера',line()+'<div class="gp-meter">'+S.fmt(lamp.p,2)+' кВт <span>'+lamp.len+' м</span></div>'+btn('ok','Готово','check','primary'));
          on('ok',()=>{page('Две линии',home+line());finish('Уличное освещение добавлено.');});
        });
      });
    }
    if(index===9){
      page('Выдели линию и нажми на карандаш',editRow()+'<div class="gp-rail"><span class="gp-device">'+breaker()+'</span></div>');
      on('line',()=>{q('.gp-device').classList.add('gp-picked');get('line').setAttribute('aria-pressed','true');tell('Вот аппарат этой линии. Теперь нажми на карандаш.');});
      on('edit',()=>{
        page('Дай линии новое имя','<label class="gp-label">Название<input class="inp" data-gp="name" maxlength="60" value="'+S.esc(lamp.name)+'"></label>'+
          '<label class="gp-label">Длина кабеля, м<input class="inp" data-gp="length" type="number" min="0.1" max="10000" step="0.1" inputmode="decimal" value="'+lamp.len+'"></label>'+
          btn('ok','Готово','check','primary'),'name');
        get('name').select();
        const commit=()=>{
          const value=get('name').value.trim(),len=get('length');
          if(!value||value===lamp.name){fail('Попробуй «Свет у ворот».');get('name').select();return;}
          if(!len.value||!len.validity.valid){fail('Укажи длину от 0,1 до 10 000 м с точностью до 0,1 м.');len.focus();return;}
          lamp.name=value;lamp.len=Number(len.value);
          page('Линия обновлена',line()+'<div class="gp-meter">'+S.fmt(lamp.p,2)+' кВт <span>'+S.fmt(lamp.len,1)+' м</span></div>');
          finish('Новое имя появилось в списке.');
        };
        on('ok',commit);
        for(const id of ['name','length'])get(id).onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();commit();}};
      });
    }
    if(index===10){
      page('Открой схему, затем проверки','<div class="gp-row">'+btn('panel','Щит')+btn('scheme','Схема')+btn('checks','Проверки')+'</div><div class="gp-display"></div>');
      const view=q('.gp-display');
      let shown=false;
      const select=id=>['panel','scheme','checks'].forEach(k=>get(k).setAttribute('aria-pressed',String(k===id)));
      const panel=()=>{if(done)return;select('panel');view.innerHTML='<div class="gp-rail"><span class="gp-device">'+breaker()+'</span></div>';status.replaceChildren();};
      on('panel',panel);panel();
      on('scheme',()=>{
        if(done)return;
        select('scheme');shown=true;
        view.innerHTML=svg('0 0 270 112','Однолинейная схема освещения',
          '<path d="M37 3V31M37 56L23 34M32 25L42 35M32 35L42 25M37 56V78" stroke="currentColor" fill="none" stroke-width="2"/>'+
          '<circle cx="37" cy="90" r="12" stroke="currentColor" fill="none" stroke-width="2"/><path d="M29 82L45 98M29 98L45 82" stroke="currentColor" stroke-width="2"/>'+
          '<g fill="currentColor" font-size="16"><text x="64" y="41">QF1</text><text x="64" y="96">'+lamp.name+'</text></g>');
        tell('Нашли освещение. Открой «Проверки».');
      });
      on('checks',()=>{
        if(!shown){fail('Сначала найди линию на схеме.');return;}
        select('checks');view.innerHTML='<div class="gp-reminder">'+icon('alert')+'Пример замечания. Уточни длину кабеля до светильника.</div>';
        finish('Теперь понятно, какие данные проверить.');
      });
    }
    if(index===11){
      function preview(width){
        const free=width-8;
        return '<div class="gp-width">'+Array.from({length:width},(_,i)=>'<i'+(i<8?' class="gp-used"':'')+'></i>').join('')+'</div><div class="gp-meter">Занято 8 <span>Свободно '+free+'</span></div>';
      }
      page('Открой размер щита',btn('size','1 × 12 мод.','panel')+preview(12));
      on('size',()=>{
        let count=12;
        page('Увеличь ширину ряда','<div class="gp-row">'+[12,18,24].map(n=>btn('width-'+n,String(n))).join('')+'</div><div class="gp-display"></div>'+btn('apply','Применить','check','primary'));
        const pick=n=>{
          count=n;
          for(const k of [12,18,24])get('width-'+k).setAttribute('aria-pressed',String(k===count));
          q('.gp-display').innerHTML=preview(count);status.replaceChildren();
        };
        for(const n of [12,18,24])on('width-'+n,()=>pick(n));
        pick(count);
        on('apply',()=>{
          if(count===12){fail('Выбери 18 или 24 места.');return;}
          page('Один ряд на '+count+' мест',preview(count));finish('Добавилось '+(count-12)+' свободных мест.');
        });
      });
    }
    if(index===12){
      page('Удали уличное освещение',home+editRow());
      on('line',()=>tell('Карандаш откроет параметры линии.'));
      on('edit',()=>{
        page('Убери линию из списка',line()+btn('remove','Удалить линию','trash'));
        on('remove',()=>{
          page('Верни удалённую линию',home+btn('undo','↶ Отменить'));
          on('undo',()=>{page('Обе линии на месте',home+line());finish('Отмена восстановила строку.');});
        });
      });
    }
    if(index===14){
      page('Перетащи автомат на рейку или нажми на него',
        '<div class="gp-mount"><button type="button" data-gp="device" class="gp-device" aria-label="Установить автомат">'+breaker()+'</button>'+
        '<div class="gp-rail" data-gp="rail"><span class="gp-place"></span></div></div>');
      const device=get('device'),rail=get('rail');
      let drag=null, ignoreClick=false;
      function install(){
        if(done)return;
        rail.classList.remove('gp-ready');
        rail.replaceChildren(device);device.disabled=true;device.classList.add('gp-picked');
        device.setAttribute('aria-label','Установленный автомат');
        finish('Аппарат встал на свободное место.');
      }
      device.onclick=e=>{if(!ignoreClick||!e.detail)install();};
      const hit=e=>{
        const r=rail.getBoundingClientRect();
        return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
      };
      device.onpointerdown=e=>{
        if(e.button!==0||!e.isPrimary||done)return;
        ignoreClick=false;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
        device.setPointerCapture(e.pointerId);
      };
      device.onpointermove=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        const x=e.clientX-drag.x,y=e.clientY-drag.y;
        if(!drag.moved && Math.hypot(x,y)<5)return;
        drag.moved=true;
        device.style.transform='translate('+x+'px,'+y+'px)';
        rail.classList.toggle('gp-ready',hit(e));
      };
      device.onpointerup=device.onpointercancel=device.onlostpointercapture=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        const moved=drag.moved;drag=null;
        device.style.transform='';rail.classList.remove('gp-ready');
        if(!moved||e.type!=='pointerup')return;
        if(hit(e))install();
        else{
          // После отпускания браузер может отправить click на исходную кнопку.
          ignoreClick=true;
          fail('Отпусти аппарат над рейкой или просто нажми на него.');
        }
      };
    }
    if(index===15){
      const row='<div class="gp-rail"><button type="button" class="gp-device" aria-label="Выделить автомат" data-gp="device">'+breaker('QF1',true)+'</button></div>';
      page('Сними аппарат с рейки',row+btn('delete','Удалить','trash'));
      on('device',()=>{get('device').classList.add('gp-picked');get('device').setAttribute('aria-pressed','true');tell('Аппарат выделен. Нажми «Удалить».');});
      on('delete',()=>{
        if(!get('device').classList.contains('gp-picked')){fail('Сначала нажми на корпус автомата.');return;}
        page('Верни аппарат и его провода','<div class="gp-rail"></div>'+btn('undo','↶ Отменить'));
        on('undo',()=>{
          page('Аппарат на месте',row);
          get('device').disabled=true;
          finish('Отмена вернула и аппарат, и его провода.');
        });
      });
    }
    if(index===16){
      page('Выбери «Провод» и соедини точки',btn('wire','Провод','cable')+
        '<div class="gp-wires">'+svg('0 0 280 140','Учебные точки соединения',
          '<path d="M56 82H224" fill="none" stroke="var(--border)" stroke-dasharray="4 6" stroke-width="2"/>'+
          '<path class="gp-cord" fill="none" stroke="var(--accent)" stroke-linejoin="round" stroke-width="6"/>')+
          [1,2].map(n=>'<button type="button" class="btn" aria-label="Точка '+n+'" data-gp="pin-'+n+'">'+n+'</button>').join('')+
          '<button type="button" data-gp="bend" aria-label="Изменить путь провода стрелками или перетаскиванием" hidden>↕</button></div>');
      let phase=0,y=28;
      const bend=get('bend'),area=q('.gp-wires');
      function draw(v){
        y=Math.max(23,Math.min(117,v));
        q('.gp-cord').setAttribute('d','M56 82V'+y+'H224V82');
        bend.style.top=(y/140*100)+'%';
      }
      on('wire',()=>{if(done)return;get('wire').setAttribute('aria-pressed','true');phase=1;get('pin-1').setAttribute('aria-pressed','false');tell('Нажми на точку 1.');});
      for(const n of [1,2])on('pin-'+n,()=>{
        if(done)return;
        if(!phase){fail('Сначала включи «Провод».');return;}
        if(n!==phase){fail('Следующая точка — '+phase+'.');return;}
        get('pin-'+n).setAttribute('aria-pressed','true');
        if(n===1){phase=2;tell('Теперь нажми на точку 2.');return;}
        draw(y);bend.hidden=false;
        finish('Точки соединены. Потяни середину провода вверх или вниз.');
      });
      bend.onpointerdown=e=>{if(e.isPrimary&&e.button===0)bend.setPointerCapture(e.pointerId);};
      bend.onpointermove=e=>{
        if(!bend.hasPointerCapture(e.pointerId))return;
        const r=area.getBoundingClientRect();draw(140*(e.clientY-r.top)/r.height);
      };
      bend.onkeydown=e=>{
        if(!['ArrowUp','ArrowDown'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();draw(y+(e.key==='ArrowUp'?-10:10));
      };
    }
  };
})();
