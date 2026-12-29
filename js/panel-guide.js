/* Управление щитом. Озвучка и рисунок синхронны. Упражнения не затрагивают открытый проект. */
(function(){
  'use strict';
  const S=window.SHK;
  const chapters=[
 [
  "Сдвинь весь щит",
  "Сдвиг",
  "overview overview overview",
  "pan",
  "Сдвиг меняет только вид. Можно тянуть правой кнопкой мыши."
 ],
 [
  "Приблизь надпись",
  "Колесо мыши",
  "overview overview factory",
  "zoom",
  "На сенсорном экране разведи два пальца. Кнопки + и − тоже меняют масштаб."
 ],
 [
  "Поверни щит",
  "Вращать",
  "overview top controls",
  "orbit",
  "Стрелки меняют ракурс. «Сверху» и «Спереди» возвращают точный вид."
 ],
 [
  "Посмотри один аппарат",
  "Отдельно",
  "controls factory solo",
  "solo",
  "Двойной щелчок приближает. «Весь щит» снимает выделение."
 ],
 [
  "Спрячь провода",
  "Провода",
  "moved unwired moved",
  "wire",
  "Чтобы увидеть один провод, выбери аппарат и пункт «Проследить провод»."
 ],
 [
  "Переставь аппарат",
  "Перенос",
  "controls drag moved",
  "move",
  "Попробуй на свободном участке второй рейки. В учебной копии сохранение отключено."
 ],
 [
  "Отмени перенос",
  "Отменить",
  "occupied drag controls",
  "undo",
  "Esc отменяет незавершённый жест. Ctrl+Z и Ctrl+Y меняют историю переноса."
 ],
 [
  "С чего начать",
  "Конструктор",
  "add outdoor handoff",
  null,
  "Новая линия меняет расчёт. Ручная копия позволяет менять отдельные аппараты и провода."
 ],
 [
  "Добавь свет во дворе",
  "Добавить линию",
  "add outdoor edit",
  null,
  "«Своя линия» подойдёт для другой нагрузки. «В мои линии» запоминает шаблон."
 ],
 [
  "Измени линию",
  "Карандаш",
  "edit edit remove",
  null,
  "У каждой линии есть свои параметры. Правки сразу попадают в черновик."
 ],
 [
  "Прочти схему",
  "Проверки",
  "controls scheme checks",
  null,
  "Перестановка корпуса сама по себе не меняет электрическую связь."
 ],
 [
  "Подбери размер щита",
  "Размер щита",
  "size size save",
  null,
  "Убедись, что поместились все аппараты. Шаблоны и сохранённые щиты доступны в разделе «Проекты» на телефоне."
 ],
 [
  "Убери целую линию",
  "Удалить линию",
  "remove edit del",
  null,
  "В 3D клавиша Delete не удаляет аппараты. Здесь пересчитывается проект целиком."
 ],
 [
  "Открой ручную копию",
  "Редактор",
  "handoff device handoff",
  null,
  "«Продолжить сборку» открывает прошлую ручную работу. «Создать копию» сохраняет её отдельно."
 ],
 [
  "Поставь аппарат на рейку",
  "Выбор",
  "device controls device",
  null,
  "Рамка на пустом участке выбирает несколько аппаратов. Shift и щелчок меняют состав выделения."
 ],
 [
  "Сними один аппарат",
  "Удалить",
  "del device handoff",
  null,
  "В редакторе работает Delete. Сразу после удаления можно нажать Ctrl+Z."
 ],
 [
  "Проведи учебный провод",
  "Провод",
  "tools pins pins",
  null,
  "Две точки служат для отработки жеста. Назначение контактов берут из документации конкретного изделия."
 ],
 [
  "Теперь без подсказок",
  "Проверка",
  "overview drag handoff",
  null,
  "Четыре ситуации. Сначала выбери действие сам, затем проверь ответ."
 ],
 [
  "Модели и выгрузка",
  "Модели",
  "solo factory save",
  null,
  "Файл .shkcad содержит библиотеку корпусов. GLB сохраняет геометрию, а редактируемый проект хранится отдельно."
 ],
 [
  "Разделы конструктора",
  "Вкладки",
  "edit scheme checks",
  null,
  "«Из таблицы» относится к линиям. Предложения поставщиков открывай в разделе смет."
 ],
 [
  "Инструменты редактора",
  "Инструменты",
  "tools device controls",
  null,
  "Ctrl+C копирует выделение. Ctrl+V вставляет. Стрелки вправо и влево передвигают аппарат на полмодуля."
 ],
 [
  "Проверь результат",
  "Журнал",
  "device pins scheme",
  null,
  "Учебный макет не подтверждает пригодность реального щита к монтажу."
 ]
];
  const words=[
 [
  "Хочешь подвинуть весь щит? Давай начнём с одного простого движения.",
  "Вверху нажми «Сдвиг». Зажми левую кнопку мыши и потяни щит вправо.",
  "Теперь отпусти. Видишь? Щит сдвинулся целиком. Каждый аппарат остался на своём месте."
 ],
 [
  "Есть и быстрый способ. Зажми клавишу Shift и потяни щит левой кнопкой мыши.",
  "Получилось то же самое. Двигается всё изображение.",
  "А теперь покрути колёсико. Чем ближе щит, тем легче прочитать надпись."
 ],
 [
  "Приблизил слишком сильно? Нажми ноль на клавиатуре или кнопку «Вписать в окно».",
  "Теперь выбери режим «Вращать». Потяни мышью в сторону.",
  "Видишь боковую стенку? Мы поменяли угол обзора. Нажми «Спереди»."
 ],
 [
  "Теперь давай посмотрим на один аппарат. Нажми на его корпус.",
  "Появилась рамка. Если нажмёшь «Крупно», увидишь аппарат вблизи.",
  "Выбери «Отдельно». Останется только он. Чтобы вернуться, нажми «К щиту»."
 ],
 [
  "Помнишь, как приблизить щит? Покрути колёсико. Теперь нажми «Провода».",
  "Провода скрылись. Теперь лучше видно, где стоит каждый аппарат.",
  "Нажми ещё раз. Всё вернулось. Мы только изменили то, что видно на экране."
 ],
 [
  "А как переставить сам аппарат? Давай попробуем на учебном примере.",
  "Выбери «Перенос». Зажми мышью корпус и потяни на свободное место в ряду.",
  "Зелёная рамка означает, что место подходит. Теперь отпусти. Получилось?"
 ],
 [
  "Красная рамка? Выбери другое место. За одним аппаратом могут тянуться соседние.",
  "Это группа. Она перемещается вместе. Сейчас нажми стрелку отмены.",
  "Аппарат вернулся. Чтобы оставить новую раскладку, после переноса нажми «Применить»."
 ],
 [
  "А теперь представь, что во дворе нужен свет. Куда идти? В конструктор.",
  "Здесь мы говорим, что должно работать. Каждая строка в списке называется линией.",
  "Редактор пригодится позже. Там мы сами расставим аппараты на отдельной копии щита."
 ],
 [
  "Закрой объёмный вид. В конструкторе выбери «Щит», затем «Добавить линию».",
  "В поиске набери слово «свет». Выбери «Уличное освещение».",
  "Посмотри на название, мощность и длину. В учебном примере нажми «Готово»."
 ],
 [
  "Найди новую линию. Нажми на её название. На рисунке выделится нужный аппарат.",
  "Хочешь изменить длину? Нажми на карандаш рядом с названием.",
  "Если нужна другая подпись, укажи её здесь же. Когда закончишь, нажми «Готово»."
 ],
 [
  "Чем отличается щит от схемы? Щит показывает, где стоит аппарат. Схема показывает связи.",
  "Перейди на вкладку «Схема». Найди линию освещения и посмотри на её подпись.",
  "Открой «Проверки». Если видишь замечание, начни с него. Выясни, каких данных не хватает."
 ],
 [
  "Вернись на вкладку «Щит». Над рисунком найди размер щита. Нажми на него.",
  "Измени ширину ряда и посмотри, сколько мест осталось. Можно вернуть прежний размер.",
  "Нажми «Применить». Дай проекту понятное имя и нажми «Сохранить»."
 ],
 [
  "Хочешь убрать всю линию? В конструкторе нажми на карандаш, затем на корзину.",
  "Обрати внимание, как изменился список. Стрелка отмены вернёт линию.",
  "А если нужно снять только один аппарат с рейки, для этого есть ручной редактор."
 ],
 [
  "На вкладке «Щит» нажми «Редактор». Перед тобой ручная копия. У неё своя история.",
  "Если ты уже работал здесь, можно продолжить сборку или создать новую копию.",
  "Когда вернёшься в конструктор, там останется исходный проект. Помни про это различие."
 ],
 [
  "В редакторе открой вкладку «Щит». В каталоге выбери аппарат и перетащи его в ряд.",
  "Можно и проще. Нажми на аппарат в каталоге, и программа найдёт свободное место.",
  "Чтобы переставить аппарат, возьми его за корпус. На этот раз мы меняем ручную копию."
 ],
 [
  "Как снять аппарат? Выдели его и нажми «Удалить». Вместе с ним могут исчезнуть и его провода.",
  "Сразу попробуй отменить действие. Снова видны и аппарат, и его соединения.",
  "Запомни разницу. В конструкторе убираем линию. В редакторе можно снять один аппарат."
 ],
 [
  "Последний жест разберём на рисунке. Здесь две учебные точки. Выбери инструмент «Провод».",
  "Нажми на первую точку, потом на вторую. Между ними появилась линия.",
  "Потяни за середину провода. Меняется путь. За конец тянут, чтобы изменить соединение."
 ],
 [
  "Проверим, что запомнилось. Хочу подвинуть весь вид. Что я выбираю?",
  "А если нужно переставить один аппарат в объёмном виде? Вспомни название режима.",
  "И последний вопрос. Где добавить свет во дворе, а где вручную снять один аппарат?"
 ],
 [
  "Кнопка «Модели» открывает библиотеку корпусов. Подключить её можно из файла.",
  "Кнопка «Скачать GLB» сохраняет видимую модель для просмотра в Блендере.",
  "Чтобы сохранить сам проект, закрой объёмный вид. В конструкторе нажми «Сохранить»."
 ],
 [
  "Во вкладке «Ввод» задают исходные данные. Во вкладке «Линии» удобно читать длинный список.",
  "В «Группах» посмотри, какие линии связаны общей защитой. «Шаги» показывают порядок действий на макете.",
  "Открой «Смету». Если цены ещё не указаны, итог неполный. Для сравнения предложений есть «Разбор смет»."
 ],
 [
  "В редакторе «Выбор» включает работу с объектами. «Ластик» удаляет объект по нажатию.",
  "«Линейка» показывает расстояние. «Выноска» добавляет подпись к рисунку.",
  "В разделе «Вид» нажми «Весь экран», чтобы убрать лишние панели. Отмена вернёт последнее изменение проекта."
 ],
 [
  "«Материалы» показывают, что может понадобиться для сборки. «Элементы» помогают найти обозначения.",
  "В «Журнале» можно посмотреть начало и конец каждого провода. Сверь обозначения со схемой.",
  "На макете ты учишься управлять программой. Для настоящего щита нужны проект, документы и проверка специалистом."
 ]
];
  const times=[0,5.528,11.098,18.618,24.225,28.231,34.109,39.605,43.562,49.844,54.232,58.918,64.947,70.391,74.907,81.143,86.757,92.437,98.969,105.156,110.596,117.07,122.452,127.839,134.167,139.708,144.638,150.515,156.169,160.892,166.882,173.642,178.842,186.266,191.726,197.382,202.933,208.524,213.683,219.421,225.885,230.945,237.49,242.965,248.513,254.991,261.449,267.097,273.847,280.186,285.214,292.131,297.756,304.187,311.218,316.607,321.335,327.635,333.541,340.053,347.822,353.414,358.502,365.91,372.104,377.957,385.82];
  const asset=name=>S.guideAssets?.[name]||name;
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const group=i=>i<7?'Объёмный щит':i<13?'Конструктор':i<17?'Редактор':i===17?'Повторение':'Справка';
  const icon=S.icon;
  const memo=new Set();
  S.panelGuide=(start=0)=>{
    if(document.querySelector('.pg-lesson'))return;
    const modal=document.createElement('dialog');
    modal.className='pg-lesson';
    modal.setAttribute('aria-label','Как управлять щитом');
    let index=-1,part=0,scene='',training=null,closed=false,pausedAtEnd=false;
    const end=times.at(-1),q=s=>modal.querySelector(s);
    modal.innerHTML='<header class="pg-bar"><button class="btn" type="button" data-pg-menu>'+icon('list')+'<span>Главы</span></button><span data-pg-group></span><button class="btn pg-close" type="button" data-pg-exit aria-label="Закрыть гид">'+icon('x')+'</button></header>'+
      '<div class="pg-scroll"><article class="pg-body"><div class="pg-title"><span></span><h2></h2></div>'+
      '<div class="pg-screen"><div class="pg-art"><img alt=""><span class="pg-pointer"></span></div><b></b></div>'+
      '<div class="pg-player"><button type="button" class="btn" data-pg-play></button><input type="range" min="0" max="'+end+'" step="0.05" value="0" aria-label="Позиция в записи"><output></output><button type="button" class="btn" data-pg-speed aria-label="Скорость речи">1×</button></div>'+
      '<div class="pg-script"></div><p class="pg-hint"></p></article>'+
      '<div class="pg-practice" hidden></div><section class="pg-directory" hidden></section></div>'+
      '<footer class="pg-footer"><button type="button" class="btn" data-pg-prev aria-label="Предыдущая глава">'+icon('prev')+'<span>Назад</span></button><button type="button" class="btn primary" data-pg-try>Попробовать</button><button type="button" class="btn" data-pg-next></button></footer>';
    document.body.append(modal);
    const track=new Audio();
    track.preload='none';
    track.src=asset('audio/panel-guide.mp3');
    const page=q('.pg-body'),directory=q('.pg-directory'),exercise=q('.pg-practice'),foot=q('footer');
    const play=q('[data-pg-play]'),progress=q('input'),glass=q('.pg-screen'),label=q('[data-pg-group]'),go=q('[data-pg-try]'),forward=q('[data-pg-next]'),previous=q('[data-pg-prev]');
    let playing=false;
    const paintPlayer=()=>{
      play.innerHTML=(playing?'Ⅱ':'▶')+' <span>'+(playing?'Пауза':'Слушать')+'</span>';
      play.setAttribute('aria-label',playing?'Пауза':'Слушать');
    };
    const position=t=>{
      progress.value=t;
      q('output').textContent=clock(t)+' / '+clock(end);
    };
    const pause=()=>{playing=false;track.pause();paintPlayer();};
    function listen(){
      if(playing){pause();return;}
      if(pausedAtEnd){seek(index*3);pausedAtEnd=false;}
      playing=true;paintPlayer();
      track.play().catch(e=>{
        if(e.name!=='AbortError'&&!closed){pause();q('.pg-hint').textContent='Запись не загрузилась. Все шаги можно прочитать и повторить без звука.';}
      });
    }
    function controls(){
      const trainingMode=!exercise.hidden;
      go.textContent=trainingMode?'К уроку':memo.has(index)?'Повторить':'Попробовать';
      previous.disabled=index===0;
      forward.innerHTML=index===chapters.length-1?'Готово':'Дальше '+icon('next');
      label.textContent=group(index)+' · '+(index+1)+' / '+chapters.length;
      q('[data-pg-menu] span').textContent=directory.hidden?'Главы':'К уроку';
    }
    function show(i,f){
      const changed=index!==i;
      index=i;part=f;
      const [title,action,sequence]=chapters[i];
      if(changed){
        q('.pg-title span').textContent=memo.has(i)?'✓ Уже получилось':action;
        q('h2').textContent=title;
        q('.pg-script').innerHTML=words[i].map((w,j)=>'<button type="button" data-pg-line="'+j+'"><time>'+clock(times[i*3+j])+'</time><span>'+S.esc(w)+'</span></button>').join('');
        q('.pg-hint').textContent=chapters[i][4];
        controls();q('.pg-scroll').scrollTop=0;
      }
      const pic=sequence.split(' ')[f];
      if(scene!==pic){scene=pic;q('img').src=asset('img/pg-'+pic+'.webp');}
      q('img').alt=title+'. '+words[i][f];
      glass.dataset.frame=i+'-'+f;
      glass.dataset.pic=pic;
      glass.querySelector('b').textContent=([['Сдвиг','Зажми и потяни →','Все аппараты на месте'],['Shift + мышь','Сдвиг','Колесо мыши'],['0  ·  Вписать','Вращать','Спереди'],['Выбери аппарат','Крупно','Отдельно'],['Провода','Скрыты','Снова видны'],['Перенос','Свободное место','После переноса'],['Место занято','↶  Отменить','Применить']][i]||[])[f]||'';
      q('.pg-script').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-current',String(j===f)));
    }
    function point(t){
      let k=times.findIndex(m=>m>t+.001)-1;
      if(k<0)k=times.length-2;
      if(Math.floor(k/3)!==index||k%3!==part)show(Math.floor(k/3),k%3);
      position(t);
    }
    function seek(k){
      pausedAtEnd=false;
      track.currentTime=times[k];point(times[k]);
    }
    track.ontimeupdate=()=>{if(playing&&track.readyState>0)point(track.currentTime);};
    track.onended=()=>{pause();pausedAtEnd=true;};
    track.onpause=()=>{if(playing&&track.paused){playing=false;paintPlayer();}};
    function jump(i){
      exercise.hidden=directory.hidden=true;
      page.hidden=foot.hidden=false;
      seek(i*3);controls();q('.pg-scroll').scrollTop=0;
    }
    function book(){
      pause();page.hidden=exercise.hidden=foot.hidden=true;
      directory.hidden=false;controls();
      const sets=['Объёмный щит','Конструктор','Редактор','Повторение','Справка'];
      directory.innerHTML='<label>Найти действие<input class="inp" type="search" placeholder="Например, снять аппарат"></label><p hidden>Попробуй «сдвиг», «линия» или «перенос».</p>'+
        sets.map(g=>'<section><h3>'+g+'</h3>'+chapters.map(([title,action],i)=>group(i)===g?'<button type="button" data-pg-jump="'+i+'" aria-current="'+(i===index)+'"><time>'+clock(times[i*3])+'</time><span>'+title+'</span>'+(memo.has(i)?'✓':icon('next'))+'</button>':'').join('')+'</section>').join('')+
        '<details><summary>Крепления проводов</summary><p>Стяжка собирает пучок. Для неё бывает отдельная площадка. У клипсы свой захват. Пометка «за аппаратами» обозначает замысел. Для реального корпуса глубина и свободное место ещё требуют проверки.</p><a href="https://cdn-01.iek.ru/media/original/5f10420eb2cff025de7c6ca583dff20addc865f68fa2a30dc54a473f68baf0ac.pdf" target="_blank" rel="noopener noreferrer">Паспорт IEK · стяжки и площадки ↗</a></details>'+
        '<details><summary>Об озвучке</summary><p>Голос Eugene. Локальный синтез, паузы и обработка для бесплатного учебного гида. <a target="_blank" rel="noopener" href="https://github.com/snakers4/silero-models">Silero Team · v5_6_ru</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a></p><a download="Гид по щиту.mp3" href="'+asset('audio/panel-guide.mp3')+'">Скачать MP3</a></details>';
      directory.querySelector('input').oninput=e=>{
        const norm=v=>v.toLowerCase().replace(/ё/g,'е');
        const terms=norm(e.target.value).trim().split(/\s+/);
        directory.querySelectorAll('button').forEach(b=>{
          const k=Number(b.dataset.pgJump);
          const data=norm([chapters[k][0],chapters[k][1],chapters[k][4],group(k),...words[k],k===15?'снять аппарат удалить модуль':k===0?'как двигать подвинуть мышка':'' ].join(' '));
          b.hidden=terms.some(w=>!data.includes(w));
        });
        directory.querySelectorAll('section').forEach(s=>s.hidden=!s.querySelector('button:not([hidden])'));
        directory.querySelector('p').hidden=!!directory.querySelector('section:not([hidden])');
      };
      q('.pg-scroll').scrollTop=0;
    }
    function practice(){
      pause();
      const k=index;
      const win=()=>{
        memo.add(k);q('.pg-title span').textContent='✓ Уже получилось';controls();
      };
      if(k<7){
        const cfg=S.engine.defaultCfg();
        cfg.name='Учебная копия';
        const sample=S.edCore.fromBuilder(S.engine.build(cfg));
        const returnHere=()=>{training=null;if(!closed)go.focus({preventScroll:true});};
        S.openVolume(sample,{training:true,apply:()=>true,back:returnHere});
        training=document.querySelector('.vol-view[data-training]');
        if(!training)return;
        training.practiceBack=()=>training?.endLesson();
        training.dataset.lesson=chapters[k][3];
        training.practice(chapters[k][3],win);
      }else{
        page.hidden=true;exercise.hidden=false;q('.pg-scroll').scrollTop=0;
        exercise.innerHTML='<h2>'+chapters[k][0]+'</h2><p>Тренировка на копии · твой проект не изменится</p><div></div>';
        S.guidePractice(exercise.querySelector('div'),k,win);controls();
      }
    }
    function close(){
      if(closed)return;
      closed=true;pause();track.removeAttribute('src');track.load();training?.endLesson();
      modal.close();modal.remove();
      const i=S.cleanup.indexOf(close);if(i!==-1)S.cleanup.splice(i,1);
    }
    S.cleanup.push(close);
    function back(){
      if(!exercise.hidden||!directory.hidden){
        exercise.hidden=directory.hidden=true;page.hidden=foot.hidden=false;controls();
        q('.pg-scroll').scrollTop=0;go.focus({preventScroll:true});
      }else close();
    }
    progress.oninput=()=>{pausedAtEnd=false;track.currentTime=+progress.value;point(+progress.value);};
    modal.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.matches('[data-pg-exit]'))close();
      if(b.matches('[data-pg-menu]'))directory.hidden?book():back();
      if(b.hasAttribute('data-pg-jump'))jump(+b.dataset.pgJump);
      if(b.hasAttribute('data-pg-line'))seek(index*3+Number(b.dataset.pgLine));
      if(b===play)listen();
      if(b.hasAttribute('data-pg-speed')){
        const rates=[1,.85,1.15,1.35];
        track.playbackRate=rates[(rates.indexOf(track.playbackRate)+1)%rates.length];
        b.textContent=String(track.playbackRate).replace('.',',')+'×';
      }
      if(b===go)exercise.hidden?practice():back();
      if(b===previous&&index>0)jump(index-1);
      if(b===forward)index===chapters.length-1?close():jump(index+1);
    };
    modal.oncancel=e=>{e.preventDefault();back();};
    modal.onkeydown=e=>{
      e.stopPropagation();
      if(e.target.matches('input,select,textarea')||!exercise.hidden||!directory.hidden)return;
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();seek(Math.max(0,Math.min(times.length-2,index*3+part+(e.key==='ArrowRight'?1:-1))));
      }
      if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();listen();}
    };
    modal.tabIndex=-1;
    show(Math.min(start,chapters.length-1),0);paintPlayer();position(times[index*3]);
    if(index)track.currentTime=times[index*3];
    modal.showModal();modal.focus({preventScroll:true});
  };
})();
