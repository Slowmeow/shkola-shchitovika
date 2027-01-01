/* Две короткие колоды. Старые GUID остаются в архиве. */
(function(){
  'use strict';
  const S=window.SHK,esc=S.esc;
  const keys=['Повседневные решения, приёмка и сметы','Кабели, корпуса, клеммы и защита'];
  const state=[0,0];
  const base=S.env==='artifact'?'https://slowmeow.github.io/shkola-shchitovika/':'';
  const url=code=>S.anki.packs?.[code]||base+'anki/'+code+'.apkg';
  const media=name=>S.anki.figures?.[name]||base+'anki/short/'+name;
  function recall(c){
    const t=c.check;
    if(!t)return '';
    const head='<section class="rep-recall"><header>Проверь себя</header><h3>'+esc(t.ask)+'</h3>';
    if(!t.target)return head+'<details><summary>Показать ответ</summary><p>'+esc(t.answer)+'</p></details></section>';
    return head+'<button class="btn" data-reveal>Увидеть в разрезе</button></section>';
  }
  function showPart(host,c){
    const t=c.check,[id,key]=t.target.split('.');
    const chapter=S.atlasData.find(x=>x.id===id), part=chapter.items.find(x=>x.key===key);
    const area=host.querySelector('.rep-recall');
    const why=S.causes[t.lesson];
    area.querySelector('[data-reveal]').remove();
    area.insertAdjacentHTML('beforeend',
      '<p>'+esc(t.note)+'</p><div class="rep-cut"><img alt="" width="720" height="720"><span aria-hidden="true"></span></div>'+
      '<div role="group" aria-label="Вид аппарата">'+['Снаружи','Разрез','Детали'].map((l,i)=>'<button data-angle="'+i+'">'+l+'</button>').join('')+'</div>'+
      '<h4>'+esc(part.title)+'</h4><p>'+esc(part.why)+'</p>'+
      '<button class="btn" data-open-part>Изучить в 3D</button>'+
      (why?'<a href="#lesson.'+esc(t.lesson)+'" data-go="lesson.'+esc(t.lesson)+'">'+esc(why.question)+' →</a>':''));
    function angle(n){
      const photo=area.querySelector('img'),pin=area.querySelector('.rep-cut span');
      const [x,y]=part.pin[n];
      pin.hidden=n===0;
      pin.style.left=x*100+'%';pin.style.top=y*100+'%';
      photo.alt=chapter.title+' · '+(n===0?'закрытый корпус':part.title);
      photo.src='img/section-'+id+'-'+n+'.webp';
      for(const b of area.querySelectorAll('[data-angle]'))b.setAttribute('aria-pressed',String(+b.dataset.angle===n));
    }
    for(const b of area.querySelectorAll('[data-angle]'))b.onclick=()=>angle(+b.dataset.angle);
    angle(1);
    area.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    if(area.getBoundingClientRect().bottom>window.innerHeight)area.scrollIntoView({block:'start'});
  }
  S.view('repeat',{
    tab:'course',parent:'course',
    render(){
      return '<div class="wrap repeat-page"><a href="#course" data-go="course">Курс</a><h1 class="h1">Карточки Anki</h1><div data-rep></div></div>';
    },
    mount(root,arg){
      const host=root.querySelector('[data-rep]');
      let ix=arg==='expert'?1:0,back=false;
      for(const [k,d] of S.shortDecks.entries()){
        const n=d.cards.findIndex(c=>c.id===arg);
        if(n>=0){ix=k;state[k]=n;}
      }
      const paint=()=>{
        const deck=S.shortDecks[ix],i=state[ix],c=deck.cards[i],total=deck.cards.length;
        const motion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        host.innerHTML=`<nav class="mini-tabs" aria-label="Колода">${S.shortDecks.map((d,k)=>`<button data-deck="${k}" aria-pressed="${ix===k}">${esc(d.title)} <span>${d.cards.length}</span></button>`).join('')}</nav>
        <div class="rep-download"><span>${keys[ix]}</span><a class="btn primary" href="${esc(url(deck.id))}" download="${deck.id}.apkg">${S.icon('download')}Скачать · ${total} ${S.plural(total,'карточка','карточки','карточек')}</a></div>
        <div class="mini rep-face"><div class="rep-at"><select aria-label="Перейти к карточке">${deck.cards.map((x,j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+esc(i===j?x.topic:(j+1)+' · '+x.q)+'</option>').join('')}</select><span>${i+1} / ${total}</span></div>
          <h2 class="${back?'mini-a':''}">${esc(back?c.a:c.q)}</h2>
          <div class="mini-fig"><img width="720" height="348" src="${media('shk2-'+c.id+(back&&!motion?'.gif':'.png'))}" alt="${esc(back?c.a:c.topic)}"></div>
          <div class="rep-actions"><button class="btn" aria-label="Предыдущая карточка" data-move-by="-1">←</button><button class="btn ${back?'':'primary'}" data-flip>${back?'К вопросу':'Показать ответ'}</button><button class="btn" aria-label="Следующая карточка" data-move-by="1">→</button></div>
          ${back?`<div class="row"><button class="btn" data-read-mini>${S.icon('volume')}Слушать</button>${motion?'<button class="btn" data-anim>Показать GIF</button>':''}</div>
            <div class="mini-why">${esc(c.why)}</div><div class="mini-tip">${esc(c.tip)}</div>
            ${c.prompt?`<details><summary>Запрос для нейросети</summary><p>${esc(c.prompt)}</p><button class="btn" data-copy-mini>Скопировать</button></details>`:''}
            ${recall(c)}
            <footer><a href="#${esc(c.route)}" data-go="${esc(c.route)}">${c.route==='estimate'?'Разобрать смету':'Открыть в школе'} →</a>${c.route!=='estimate'?`<a href="${esc(c.source)}" rel="noopener noreferrer" target="_blank">${esc(c.label)} ↗</a>`:''}</footer>`:''}
        </div>
        <details class="rep-help"><summary>Как открыть колоды и сохранить прогресс</summary><p>Открой скачанный файл в Anki, AnkiDroid или AnkiMobile. Обе колоды ставятся отдельно. Для чтения пояснений нужен русский голос на устройстве. Включи звук в Anki.</p>
         <p>Если ты уже учил старую колоду, она останется отдельно со своей историей. Её можно приостановить в Anki.</p>
         <a href="${esc(S.anki.url)}" download="shkola-shchitovika.apkg">Прежняя колода · 2 144 карточки</a></details>`;
      };
      function move(n){state[ix]=(state[ix]+n+S.shortDecks[ix].cards.length)%S.shortDecks[ix].cards.length;back=false;paint();}
      function focus(){const el=host.querySelector('[data-flip]');el.focus({preventScroll:true});const face=host.querySelector('.rep-face');if(face.getBoundingClientRect().top<56)face.scrollIntoView({block:'start'});}
      host.onchange=e=>{if(e.target.matches('.rep-at select')){state[ix]=+e.target.value;back=false;paint();host.querySelector('.rep-at select').focus({preventScroll:true});}};
      host.onclick=e=>{
        const el=e.target.closest('button');
        if(!el)return;
        const t=el.dataset,c=S.shortDecks[ix].cards[state[ix]];
        if('deck' in t){ix=+t.deck;back=false;paint();host.querySelector('[aria-pressed=true]').focus({preventScroll:true});return;}
        if('reveal' in t)return showPart(host,c);
        if('angle' in t)return;
        if('openPart' in t)return S.openCutaway(c.check.target);
        if('readMini' in t)return S.tts.open(c.topic,[c.speak],'repeat:'+c.id,true);
        if('copyMini' in t)return S.copy(c.prompt);
        if('anim' in t){host.querySelector('.mini-fig img').src=media('shk2-'+c.id+'.gif');el.remove();return;}
        if('flip' in t){back=!back;paint();}
        else if('moveBy' in t)move(+t.moveBy);
        focus();
      };
      const key=e=>{
        if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('[role=dialog]:not([hidden])')||e.target.closest('input,textarea,select,summary,[contenteditable=true]'))return;
        if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);focus();}
        if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();back=!back;paint();focus();}
      };
      document.addEventListener('keydown',key);S.cleanup.push(()=>document.removeEventListener('keydown',key));paint();
    }
  });
})();
