/* Фото и учебные анимации. Источник, автор и условия использования доступны у каждого примера. */
(function(){
  'use strict';
  const S=window.SHK, esc=S.esc, photos=S.media.filter(m=>m.filename.startsWith('wiki-'));
  const asset=m=>m.embedded||'img/'+m.filename;
  const photo=n=>photos.find(m=>m.filename==='wiki-'+n+'.webp');
  const byType={cable:16,tables:16,formulas:20,measure:20,stages:5,rules:24,norms:31,glossary:23,abbr:32,symbols:23,video:14,devices:32,board:30,safety:32,products:30,gear:20,device:32,machine:14,calc:20,earth:16,plan:5,order:31,wave:13,aid:32,bulb:23,air:14,house:31,hat:5,pc:24};
  const shots={garage:23,dacha:30,flat1:9,flat2:32,flat3:31,house1:5,house3:24,office:24,shop:20,workshop:14,motor:13,reverse:14,impulse:23,avr:32};
  const original=m=>decodeURIComponent(m.source.split('File:').pop()).replaceAll('_',' ');
  const credit=m=>`<div class="media-credit"><a href="${esc(m.source)}" rel="noopener noreferrer" target="_blank">${esc(original(m))}</a> · ${m.author==="iSys.PL"?'<a href="https://isys.pl/" target="_blank" rel="noopener noreferrer">iSys.PL</a>':esc(m.author)} · ${m.licenseUrl?`<a href="${esc(m.licenseUrl)}" rel="noopener noreferrer" target="_blank">${esc(m.license)}</a>`:esc(m.license)}${m.changes?' · '+esc(m.changes):''}</div>`;
  const picture=n=>`<span class="work-art real-art" aria-hidden="true"><img src="${asset(photo(n))}" alt="" loading="lazy"></span>`;
  S.art=(type)=>picture(byType[type]||23);
  S.topicArt=()=>picture(32);
  S.siteArt=id=>picture(shots[id]||30);
  S.mediaLink=()=>`<button type="button" class="credits-link" data-attribution>Фотографии и видео · Авторы</button>`;
  S.openCredits=()=>S.sheet('Фотографии и видео',`<p>Иллюстрации с Викисклада. Фотографии переведены в WebP и уменьшены для сайта. В списках видна часть кадра. Под каждым примером указаны автор и лицензия.</p>${S.media.map(m=>`<div class="credit-row"><b>${esc(m.title)}</b>${credit(m)}</div>`).join('')}`);
  document.addEventListener('click',e=>{if(e.target.closest('[data-attribution]'))S.openCredits();});
  const map={boards:[30,31],din:[23,32],layout:[30,31],assembly:[30,31],old_panel:[9,5],'old-panel':[9,5],vru:[5,24],'three-panel':[5,24],mcb:[0,32],'mcb-curves':[0],rcd:[4],rcbo:[4,0],cables:[16],resistivity:[16],connections:[16],meter:[20],instruments:[20],testing:[20],motors:[14,13],contactor:[23],'tools-safety':[20],'rcd-test':[4],'wiring-rcd':[4],'gd-house3':[30,31],'gd-flat':[30,31],selectivity:[32],leak:[4],input:[5],control:[23],kz:[0]};
  const features={
    0:[[96,62,'Рычаг','Даже если держать рычаг, механизм защиты может разомкнуть цепь.'],[74,67,'Механизм','Передаёт движение от рычага или расцепителя к контактам.'],[46,54,'Контакты','При размыкании контактов цепь прерывается. Между контактами может возникать дуга.'],[34,10,'Клеммы','Клеммы соединяют аппарат с цепью. Проверь маркировку выводов.'],[33,76,'Биметалл','Пластина нагревается и изгибается, запуская отключение.'],[10,82,'Винт калибровки','Это заводская настройка. При монтаже её не меняют.'],[60,36,'Электромагнит','Большой ток в катушке быстро приводит в действие расцепитель.'],[31,33,'Дугогасительная камера','Металлические пластины делят дугу на короткие участки и помогают её погасить.']],
    16:[[39,61,'Изоляция','Цвет изоляции помогает различать жилы. Назначение установленного проводника требует проверки.'],[81,26,'Жила','Металлическая часть проводит ток. Допустимая нагрузка зависит и от условий прокладки.'],[10,67,'Оболочка','Общая оболочка защищает изолированные жилы от внешних воздействий.']],
    20:[[64,34,'Дисплей','Результат читают вместе с обозначением единицы и выбранным режимом.'],[62,60,'Переключатель','Положение переключателя задаёт режим измерения. Сверь допустимые режимы и категорию прибора с инструкцией.'],[85,56,'Щупы','У щупов свои допустимые напряжения и категория измерений. Повреждённые щупы использовать нельзя.']]
  };
  const full=(m,interactive=false,game=false)=>{
    const video=/\.(mp4|webm)$/i.test(m.filename),gif=/\.gif$/.test(m.filename);
    const n=Number(m.filename.match(/wiki-(\d+)/)?.[1]),pts=interactive&&features[n];
    const visual=video?`<video controls playsinline muted preload="none" src="${asset(m)}"></video>`:
      gif?`<button class="film-start" data-play-gif><span>▶</span> Смотреть анимацию</button>`:
      `<div class="real-image"><img src="${asset(m)}" alt="${esc(m.title)}">${pts?[...pts,...(n===0?[[47,69,pts[2][2],null,2],[41,90,pts[3][2],null,3]]:[])].map(([x,y,name,,key],index)=>{const i=key??index;return `<button class="part-pin" type="button" style="left:${x}%;top:${y}%" data-pin="${i}" aria-label="${esc(name)}" aria-pressed="${i===0}">${i+1}</button>`;}).join(''):''}</div>`;
    if(game)return `<figure class="real-figure labelled">${visual}</figure>`;
    return `<figure class="real-figure${pts?' labelled':''}">${visual}
      ${pts?`<div class="pin-desc" aria-live="polite"><b>${pts[0][2]}</b><span>${pts[0][3]}</span></div>`:''}
      <figcaption>${esc(m.title)}</figcaption>${credit(m)}</figure>`;
  };
  S.missionPhoto=number=>asset(photo(number));
  S.missionMedia=id=>{
    const d=S.missions[id];
    const pictures=[photo(d.p),...(map[id]||[]).map(photo)];
    const more={'crimp':[54],ground:[45],earth:[46,61],connection:[58],equip:[47],assembly:[30,31], 'tools-panel':[53,56], 'tools-safety':[56,60], 'five-rules':[63], 'first-aid':[41], 'three-panel':[31], 'motors':[13], 'instruments':[43], 'testing':[20]};
    for(const n of more[id]||[])pictures.push(photo(n));
    const films=S.media.filter(m=>m.filename.startsWith('motion-'+d.m+'.')||m.lessons?.includes(id));
    return [...new Set([...pictures,...films])].filter(Boolean);
  };
  S.realExample=(id,mount,custom,start=0)=>{
    const list=custom||[...(map[id]||[]).map(photo),...S.media.filter(x=>x.lessons?.includes(id))];
    if(!list.length)return;
    const lab=document.createElement('section');
    lab.className='photo-lab';
    const choose=(m,i)=>list.filter(x=>x.label&&x.label===m.label).length>1?m.label+' '+(i+1):m.filename.endsWith('.gif')?'В движении':/\.(mp4|webm)$/.test(m.filename)?'Видео':m.label||'Фото';
    lab.innerHTML=`<div class="guide-head"><h3>${list[0]===photo(0)?'Найди деталь по номеру':list[0]===photo(30)?'Под крышкой щита':list[0].filename.startsWith('motion-')?'Как это работает':'Посмотри вблизи'}</h3></div>
      ${list.length>1?`<div class="media-modes">${list.map((m,i)=>`<button type="button" class="btn" data-frame="${i}">${esc(choose(m,i))}</button>`).join('')}</div>`:''}<div data-example></div>`;
    const target=lab.querySelector('[data-example]');
    let current;
    function frame(i){
      current=list[i];target.innerHTML=full(current,true);
      lab.querySelectorAll('[data-frame]').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
    }
    lab.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-frame'))frame(+b.dataset.frame);
      if(b.hasAttribute('data-play-gif')){
        const img=document.createElement('img');img.src=asset(current);img.alt=current.title;img.className='moving-example';
        b.replaceChildren(img,document.createTextNode('Остановить'));b.removeAttribute('data-play-gif');b.setAttribute('data-stop','');
      }else if(b.hasAttribute('data-stop'))frame(list.indexOf(current));
      if(b.hasAttribute('data-pin')){
        const n=Number(current.filename.match(/wiki-(\d+)/)[1]),point=features[n][+b.dataset.pin];
        lab.querySelectorAll('[data-pin]').forEach(x=>x.setAttribute('aria-pressed',String(b.dataset.pin===x.dataset.pin)));
        const desc=lab.querySelector('.pin-desc');desc.querySelector('b').textContent=point[2];desc.querySelector('span').textContent=point[3];
      }
    });
    frame(start);mount.append(lab);
    if(custom){
      lab.querySelector('.guide-head').remove();
      const vid=lab.querySelector('video');
      if(vid)vid.play().catch(()=>{});
      else lab.querySelector('[data-play-gif]')?.click();
    }
  };
  // У каждой фотографии свой прогресс. Для автомата сохранён первый ключ.
  const rounds=[
    {id:1,route:'lab',name:'Автомат',pic:0,points:20,tasks:[
      [7,'Что срабатывает при большом токе короткого замыкания?'],
      [5,'Что изгибается при длительной перегрузке?'],
      [8,'Где гаснет электрическая дуга?'],
      [4,'К чему присоединяют проводники?'],
      [1,'Чем вручную переключают аппарат?'],
      [3,'Что размыкается при отключении?'],
      [2,'Что передаёт движение от рычага к контактам?'],
      [6,'Какой винт настраивают на заводе?']
    ]},
    {id:2,route:'lab.cable',name:'Кабель',pic:16,points:10,tasks:[
      [2,'Найди металл, по которому идёт ток.'],
      [3,'Что защищает все три жилы снаружи?'],
      [1,'Что отделяет соседние жилы друг от друга?']
    ]},
    {id:3,route:'lab.meter',name:'Мультиметр',pic:20,points:10,tasks:[
      [2,'Чем выбирают режим измерения?'],
      [1,'Где видны число и единица измерения?'],
      [3,'Найди пару щупов с проводами.']
    ]}
  ];
  const brief={
    0:['Рычаг управляет контактами вручную.','Он приводит контакты в движение.','Контакты расходятся и разрывают цепь.','Обе клеммы служат для подключения.','От нагрева пластина изгибается.','Его положение задаёт завод.','Большой ток в катушке быстро запускает отключение.','Пластины делят дугу на части и помогают её погасить.'],
    16:['Изоляция разделяет жилы. По одному цвету нельзя судить об их назначении.','Металлическая жила проводит ток.','Оболочка защищает жилы снаружи.'],
    20:['Смотри и на число, и на единицу измерения.','Поворотом ручки выбирают режим.','Щупы соединяют прибор с точками измерения.']
  };
  const films=S.media.filter(m=>m.filename.startsWith('motion-')).sort((a,b)=>Number(b.filename.endsWith('.mp4'))-Number(a.filename.endsWith('.mp4')));
  let chosen=0;
  const roundFor=arg=>rounds.find(r=>r.route==='lab.'+arg)||rounds[0];
  const storageKey=r=>'shk:lab:'+r.id;
  const awardKey=r=>'lab:'+r.id;
  for(const r of rounds){
    r.count=0;
    try{
      const n=Number(localStorage.getItem(storageKey(r)));
      if(Number.isInteger(n)&&n>=0&&n<=r.tasks.length)r.count=n;
    }catch(_){}
  }
  const done=r=>r.count===r.tasks.length;
  const total=rounds.reduce((sum,r)=>sum+r.tasks.length,0);
  S.labEntry=()=>{
    const r=rounds.find(r=>!done(r))||rounds[0];
    const score=rounds.reduce((sum,x)=>sum+x.count,0);
    return `<a href="#${r.route}" data-go="${r.route}" class="lab-entry">${picture(r.pic)}<span><small>${score===total?'Пройдено':`Тренировка · ${score} из ${total}`}</small><b>Найди деталь на фото</b><span>Автомат, кабель и мультиметр</span></span>${S.icon('next')}</a>`;
  };
  function roundBoard(active){
    const stages=rounds.map(r=>`<a href="#${r.route}" data-go="${r.route}" aria-current="${r===active?'step':'false'}">
      ${picture(r.pic)}<span>${r.name}<small>${done(r)?'✓ Готово':`${r.count} из ${r.tasks.length}`}</small></span></a>`).join('');
    const m=photo(active.pic);
    return `<nav class="lab-stages" aria-label="Раунды">${stages}</nav>
      <div class="find-part" data-round="${active.id}">
        <div class="lab-goal"><div data-count></div><h2 data-task aria-live="polite"></h2></div>
        <div data-macro>${full(m,true,true)}</div>
        <div class="lab-reply" aria-live="polite"></div>
      </div>
      <details class="lab-attribution"><summary>${esc(m.title)}</summary>${credit(m)}</details>`;
  }
  S.view('lab',{
    tab:'practice',parent:'practice',
    render(arg){
      const cinema=arg==='films';
      return `<div class="wrap lab-view"><div class="guide-head"><h1 class="h1">Лаборатория</h1></div>
        <nav class="lab-nav" aria-label="Режим лаборатории"><a href="#lab" data-go="lab" aria-current="${cinema?'false':'page'}">Найди деталь</a><a href="#lab.films" data-go="lab.films" aria-current="${cinema?'page':'false'}">Видео и GIF · ${films.length}</a></nav>
        ${cinema?`<div class="cinema"><div data-film></div><div class="film-list">${films.map((m,i)=>`<button data-film-index="${i}"><span>${m.filename.endsWith('.mp4')?'▶':'GIF'}</span>${esc(m.title)}</button>`).join('')}</div></div>`:roundBoard(roundFor(arg))}</div>`;
    },
    mount(root,arg){
      if(arg==='films'){
        const target=root.querySelector('[data-film]');
        const open=i=>{
          chosen=i;
          const m=films[i];
          root.querySelectorAll('[data-film-index]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.filmIndex===i)));
          target.innerHTML=`<h2>${esc(m.title)}</h2>${full(m)}<a class="btn" href="#lesson.${m.lessons[0]}" data-go="lesson.${m.lessons[0]}">Открыть урок ${S.icon('next')}</a>`;
        };
        root.addEventListener('click',e=>{
          const b=e.target.closest('button');
          if(!b)return;
          if(b.hasAttribute('data-film-index')){
            open(+b.dataset.filmIndex);
            if(matchMedia('(max-width:760px)').matches)target.scrollIntoView({block:'start'});
          }else if(b.hasAttribute('data-play-gif')){
            const img=document.createElement('img');img.className='moving-example';img.src=asset(films[chosen]);img.alt=films[chosen].title;
            b.replaceChildren(img,document.createTextNode('Остановить'));b.removeAttribute('data-play-gif');b.setAttribute('data-stop','');
          }else if(b.hasAttribute('data-stop'))open(chosen);
        });
        open(chosen);return;
      }
      const round=roundFor(arg), tasks=round.tasks, points=features[round.pic];
      const board=root.querySelector('.find-part'), count=board.querySelector('[data-count]');
      const title=board.querySelector('[data-task]'), reply=board.querySelector('.lab-reply');
      const pins=[...board.querySelectorAll('[data-pin]')];
      const save=n=>{
        round.count=n;
        try{localStorage.setItem(storageKey(round),String(n));}catch(_){}
      };
      const progress=()=>{
        const status=`${round.count} из ${tasks.length}`;
        root.querySelector('.lab-stages [aria-current=step] small').textContent=done(round)?'✓ Готово':status;
        const got=!!S.store.data.xp[awardKey(round)];
        count.innerHTML=`<span>${status}</span><div class="lab-track" aria-hidden="true">${tasks.map((_,i)=>`<i class="${i<round.count?'lit':''}"></i>`).join('')}</div><b>${got?'✓ ':'+'}${round.points} XP</b>`;
      };
      let ready=false;
      const draw=()=>{
        ready=false;
        board.dataset.result=done(round)?'done':'';
        progress();
        pins.forEach(b=>{
          const i=+b.dataset.pin,found=tasks.slice(0,round.count).some(t=>t[0]===i+1);
          b.setAttribute('aria-pressed','false');
          b.setAttribute('aria-label',found?points[i][2]+' · найдено':'Деталь '+(i+1));
          b.classList.toggle('found',found);
          b.classList.remove('correct');
          b.textContent=found?'✓':i+1;
        });
        title.textContent=tasks[round.count]?.[1]||'Все детали найдены!';
        if(!done(round)){
          reply.innerHTML=`<span class="lab-tip">Выбери номер на фото<span>или нажми клавишу от 1 до ${tasks.length}</span></span>`;
          return;
        }
        const next=rounds.find(r=>!done(r));
        reply.innerHTML=`<b>${next?'Раунд пройден':'Три раунда пройдены'}</b><div class="round-actions"><a class="btn" data-go="${next?.route||'lab.films'}" href="#${next?.route||'lab.films'}">${next?next.name:'К видео'} ${S.icon('next')}</a><button type="button" class="btn" data-again>Сначала</button></div>`;
      };
      function choose(pin){
        if(ready)return;
        const i=+pin.dataset.pin, point=points[i];
        pins.forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.pin===i)));
        if(done(round)){
          reply.querySelector('b').textContent=point[2];
          let info=reply.querySelector('.lab-info');
          if(!info){info=document.createElement('span');info.className='lab-info';reply.querySelector('b').after(info);}
          info.textContent=point[3];return;
        }
        const correct=i+1===tasks[round.count][0];
        board.dataset.result=correct?'yes':'no';
        S.rpg.sfx(correct?'ok':'bad');
        if(correct){
          ready=true;
          pins.filter(x=>+x.dataset.pin===i).forEach(x=>x.classList.add('correct'));
          save(round.count+1);
          if(done(round))S.rpg.award(awardKey(round),round.points,'Найди деталь · '+round.name,{quiet:true});
          progress();
        }
        reply.innerHTML=`<b>${correct?'Верно! ':''}${point[2]}</b><span class="lab-info">${brief[round.pic][i]}</span>${correct?`<button class="btn" data-next-part>${done(round)?'Итоги':'Дальше'} ${S.icon('next')}</button>`:'<strong>Попробуй ещё раз</strong>'}`;
        const next=reply.querySelector('[data-next-part]');
        if(next)next.focus({preventScroll:true});
      }
      board.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.hasAttribute('data-again')||b.hasAttribute('data-next-part')){
          if(b.hasAttribute('data-again'))save(0);
          draw();
          if(board.getBoundingClientRect().top<60)board.scrollIntoView({block:'start'});
          return;
        }
        if(b.hasAttribute('data-pin'))choose(b);
      });
      const keys=e=>{
        if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
        if(e.target!==document.body&&!root.contains(e.target))return;
        if(document.querySelector('[role=dialog]:not([hidden]),.sheet-shade')||e.target.closest('input,textarea,select,[contenteditable]'))return;
        if(/^[1-8]$/.test(e.key)){
          const b=pins.find(x=>+x.dataset.pin===Number(e.key)-1);
          if(b){e.preventDefault();choose(b);}
        }
      };
      document.addEventListener('keydown',keys);
      S.cleanup.push(()=>document.removeEventListener('keydown',keys));
      draw();
    }
  });
  S.bus.on('route',()=>{
    const root=document.querySelector('#view');
    const wrap=root?.querySelector('.wrap');
    if(wrap&&!['builder','editor'].includes(S.current.name))wrap.insertAdjacentHTML('beforeend',S.mediaLink());
    if(S.current.name==='device'){
      const dest=root.querySelector('.prose');
      if(dest){const host=document.createElement('div');dest.before(host);S.realExample(S.current.arg,host);}
    }
  });
})();
