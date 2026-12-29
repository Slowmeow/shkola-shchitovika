/* Фото и учебные анимации. Источник, автор и условия использования доступны у каждого примера. */
(function(){
  'use strict';
  const S=window.SHK, esc=S.esc, photos=S.media.filter(m=>m.filename.startsWith('wiki-'));
  const asset=m=>m.embedded||'img/'+m.filename;
  const photo=n=>photos.find(m=>m.filename==='wiki-'+n+'.webp');
  const byType={cable:16,tables:16,formulas:20,measure:20,stages:5,rules:24,norms:31,glossary:23,abbr:32,symbols:23,video:14,devices:32,board:30,safety:32,products:30,gear:20,device:32,machine:14,calc:20,earth:16,plan:5,order:31,wave:13,aid:32,bulb:23,air:14,house:31,hat:5,pc:24};
  const shots={garage:23,dacha:30,flat1:9,flat2:32,flat3:31,house1:5,house3:24,office:24,shop:20,workshop:14,motor:13,reverse:14,impulse:23,avr:32};
  const original=m=>decodeURIComponent(m.source.split('File:').pop()).replaceAll('_',' ');
  const credit=m=>`<div class="media-credit"><a href="${esc(m.source)}" rel="noopener noreferrer" target="_blank">${esc(original(m))}</a> · ${esc(m.author)} · ${m.licenseUrl?`<a href="${esc(m.licenseUrl)}" rel="noopener noreferrer" target="_blank">${esc(m.license)}</a>`:esc(m.license)}${m.changes?' · '+esc(m.changes):''}</div>`;
  const picture=n=>`<span class="work-art real-art" aria-hidden="true"><img src="${asset(photo(n))}" alt="" loading="lazy"></span>`;
  S.art=(type)=>picture(byType[type]||23);
  S.topicArt=()=>picture(32);
  S.siteArt=id=>picture(shots[id]||30);
  S.mediaLink=()=>`<button type="button" class="credits-link" data-attribution>Фотографии и видео · Авторы</button>`;
  S.openCredits=()=>S.sheet('Фотографии и видео',`<p>Иллюстрации с Викисклада. Фотографии переведены в WebP и уменьшены для сайта. В списках видна часть кадра. Под каждым примером указаны автор и лицензия.</p>${S.media.map(m=>`<div class="credit-row"><b>${esc(m.title)}</b>${credit(m)}</div>`).join('')}`);
  document.addEventListener('click',e=>{if(e.target.closest('[data-attribution]'))S.openCredits();});
  const map={boards:[30,31],din:[23,32],layout:[30,31],assembly:[30,31],old_panel:[9,5],'old-panel':[9,5],vru:[5,24],'three-panel':[5,24],mcb:[0,32],'mcb-curves':[0],rcd:[4],rcbo:[4,0],cables:[16],resistivity:[16],connections:[16],meter:[20],instruments:[20],testing:[20],motors:[14,13],contactor:[23],'tools-safety':[20],'rcd-test':[4],'wiring-rcd':[4],'gd-house3':[30,31],'gd-flat':[30,31],selectivity:[32],leak:[4],input:[5],control:[23],kz:[0]};
  const features={
    0:[[96,62,'Рычаг','Рычаг служит для ручного управления. Механизм свободного расцепления позволяет отключить цепь даже при удержании рычага.'],[74,67,'Механизм','Передаёт движение от рычага или расцепителя к контактам.'],[46,54,'Контакты','При размыкании контактов цепь прерывается. Между контактами может возникать дуга.'],[34,10,'Клеммы','Верхняя и нижняя клеммы соединяют аппарат с внешней цепью. Назначение выводов проверь по маркировке.'],[33,76,'Биметалл','При длительной перегрузке пластина нагревается и изгибается. Она запускает механизм отключения.'],[10,82,'Винт калибровки','Это заводская настройка. При монтаже её не меняют.'],[60,36,'Электромагнит','Большой ток через катушку вызывает быстрое срабатывание электромагнитного расцепителя.'],[31,33,'Дугогасительная камера','Металлические пластины делят дугу на короткие участки и помогают её погасить.']],
    16:[[60,44,'Изоляция','Цвет изоляции помогает различать жилы. Назначение установленного проводника требует проверки.'],[81,26,'Жила','Металлическая часть проводит ток. Допустимая нагрузка зависит и от условий прокладки.'],[28,61,'Оболочка','Общая оболочка защищает изолированные жилы от внешних воздействий.']],
    20:[[62,27,'Дисплей','Результат читают вместе с обозначением единицы и выбранным режимом.'],[63,60,'Переключатель','Положение переключателя задаёт режим измерения. Сверь допустимые режимы и категорию прибора с инструкцией.'],[85,56,'Щупы','У щупов свои допустимые напряжения и категория измерений. Повреждённые щупы использовать нельзя.']]
  };
  const full=(m,interactive=false)=>{
    const video=/\.(mp4|webm)$/i.test(m.filename),gif=/\.gif$/.test(m.filename);
    const n=Number(m.filename.match(/wiki-(\d+)/)?.[1]),pts=interactive&&features[n];
    const visual=video?`<video controls playsinline muted preload="none" src="${asset(m)}"></video>`:
      gif?`<button class="film-start" data-play-gif><span>▶</span> Смотреть анимацию</button>`:
      `<div class="real-image"><img src="${asset(m)}" alt="${esc(m.title)}">${pts?pts.map(([x,y,name],i)=>`<button class="part-pin" type="button" style="left:${x}%;top:${y}%" data-pin="${i}" aria-label="${esc(name)}" aria-pressed="${i===0}">${i+1}</button>`).join(''):''}</div>`;
    return `<figure class="real-figure${pts?' labelled':''}">${visual}
      ${pts?`<div class="pin-desc" aria-live="polite"><b>${pts[0][2]}</b><span>${pts[0][3]}</span></div>`:''}
      <figcaption>${esc(m.title)}</figcaption>${credit(m)}</figure>`;
  };
  S.realExample=(id,mount)=>{
    const list=[...(map[id]||[]).map(photo),...S.media.filter(x=>x.lessons?.includes(id))];
    if(!list.length)return;
    const lab=document.createElement('section');
    lab.className='photo-lab';
    const choose=m=>m.filename.endsWith('.gif')?'В движении':/\.(mp4|webm)$/.test(m.filename)?'Видео':m.label||'Фото';
    lab.innerHTML=`<div class="guide-head"><h3>${list[0]===photo(0)?'Найди деталь по номеру':list[0]===photo(30)?'Под крышкой щита':list[0].filename.startsWith('motion-')?'Как это работает':'Посмотри вблизи'}</h3></div>
      ${list.length>1?`<div class="media-modes">${list.map((m,i)=>`<button type="button" class="btn" data-frame="${i}">${esc(choose(m))}</button>`).join('')}</div>`:''}<div data-example></div>`;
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
        lab.querySelectorAll('[data-pin]').forEach(x=>x.setAttribute('aria-pressed',String(b===x)));
        const desc=lab.querySelector('.pin-desc');desc.querySelector('b').textContent=point[2];desc.querySelector('span').textContent=point[3];
      }
    });
    frame(0);mount.append(lab);
  };
  // Тренировка по реальной фотографии. Прогресс хранится отдельно от оценок курса.
  const tasks=[
    [7,'Найди расцепитель, который быстро реагирует на большой ток короткого замыкания.'],
    [5,'Какая деталь изгибается при длительной перегрузке?'],
    [8,'Где гаснет электрическая дуга?'],
    [4,'К чему присоединяют проводники?'],
    [1,'Чем вручную переключают аппарат?'],
    [3,'Что размыкается при отключении?'],
    [2,'Что передаёт движение от рычага к контактам?'],
    [6,'Какой винт настраивают на заводе?']
  ];
  const films=S.media.filter(m=>m.filename.startsWith('motion-')).sort((a,b)=>Number(b.filename.endsWith('.mp4'))-Number(a.filename.endsWith('.mp4')));
  let completed=0,chosen=0;
  try{const saved=Number(localStorage.getItem('shk:lab:1'));if(Number.isInteger(saved)&&saved>=0&&saved<=tasks.length)completed=saved;}catch(_){}
  const save=n=>{completed=n;try{localStorage.setItem('shk:lab:1',String(n));}catch(_){}};
  S.labEntry=()=>`<a href="#lab" data-go="lab" class="lab-entry">${picture(0)}<span><small>${completed===tasks.length?'Пройдено':`Тренировка · ${completed} из ${tasks.length}`}</small><b>Что внутри автомата?</b><span>Найди детали на фото</span></span>${S.icon('next')}</a>`;
  S.view('lab',{
    tab:'practice',parent:'practice',
    render(arg){
      const cinema=arg==='films';
      return `<div class="wrap lab-view"><div class="guide-head"><h1 class="h1">Лаборатория</h1></div>
        <nav class="lab-nav" aria-label="Режим лаборатории"><a href="#lab" data-go="lab" aria-current="${cinema?'false':'page'}">Найди деталь</a><a href="#lab.films" data-go="lab.films" aria-current="${cinema?'page':'false'}">Видео и GIF · ${films.length}</a></nav>
        ${cinema?`<div class="cinema"><div data-film></div><div class="film-list">${films.map((m,i)=>`<button data-film-index="${i}"><span>${m.filename.endsWith('.mp4')?'▶':'GIF'}</span>${esc(m.title)}</button>`).join('')}</div></div>`:`<div class="find-part"><section><div data-count></div><h2 data-task></h2><div class="lab-reply" aria-live="polite"></div></section><div data-macro>${full(photo(0),true)}</div></div>`}</div>`;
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
      const count=root.querySelector('[data-count]'),title=root.querySelector('[data-task]'),reply=root.querySelector('.lab-reply');
      const pins=[...root.querySelectorAll('[data-pin]')];
      const draw=()=>{
        count.innerHTML=`<span>${completed} из ${tasks.length}</span><div class="bar"><i style="width:${100*completed/tasks.length}%"></i></div>`;
        pins.forEach((b,i)=>{b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','Деталь '+(i+1));b.classList.remove('correct');});
        title.textContent=tasks[completed]?.[1]||'Все восемь деталей найдены';
        reply.innerHTML=completed===tasks.length?'Заодно можно посмотреть, как срабатывает УЗО.<div class="row"><a class="btn primary" data-go="lab.films" href="#lab.films">К видео</a><button type="button" class="btn" data-again>Сначала</button></div>':'';
      };
      let ready=false;
      root.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.hasAttribute('data-again')){save(0);ready=false;draw();return;}
        if(b.hasAttribute('data-next-part')){ready=false;draw();return;}
        if(!b.hasAttribute('data-pin')||ready||completed===tasks.length)return;
        const i=+b.dataset.pin,correct=i+1===tasks[completed][0],point=features[0][i];
        pins.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
        if(correct){ready=true;b.classList.add('correct');save(completed+1);}
        reply.innerHTML=`<b>${correct?'Верно! ':''}${point[2]}</b><span>${point[3]}</span>${correct?`<button class="btn primary" data-next-part>${completed===tasks.length?'Итоги':'Дальше'} ${S.icon('next')}</button>`:'<strong>Попробуй ещё раз</strong>'}`;
      });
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
