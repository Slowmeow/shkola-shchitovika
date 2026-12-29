/* Одно задание на урок. Отметки шагов входят в обычную резервную копию. */
(function(){
  'use strict';
  const S=window.SHK, esc=S.esc;
  const point=(id,n)=>'mission:'+id+':'+n;
  const passed=id=>S.store.data.xp[point(id,2)]?2:S.store.data.xp[point(id,1)]?1:0;
  S.missionMark=id=>['',' · игра 1/2',' · игра ✓'][passed(id)];
  const photo=(id)=>S.missionPhoto(S.missions[id].p);
  document.addEventListener('click',e=>{
    const a=e.target.closest?.('[data-mission-go]');
    if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)S.requestMission=a.dataset.missionGo;
  },true);
  S.missionTrail=lessons=>{
    const levels=lessons.filter(l=>S.missions[l.id]);
    if(!levels.length)return '';
    const n=levels.filter(l=>passed(l.id)===2).length;
    const target=levels.find(l=>passed(l.id)===1)||levels.find(l=>!passed(l.id))||levels[0];
    const label=n===levels.length?'Сыграть снова':n||passed(target.id)?'Продолжить игру':'Начать игру';
    return `<a class="quest-path" href="#lesson.${target.id}" data-go="lesson.${target.id}" data-mission-go="${target.id}">
      <img src="${photo(target.id)}" alt="">
      <span><small>Задания направления · ${n} из ${levels.length}</small><b>${esc(target.title)}</b>
      <span class="quest-start">${S.icon('game')} ${label} ${S.icon('next')}</span></span></a>`;
  };
  S.missionSpeech=(id,article)=>[...article.querySelectorAll('.mission .learn-key,.mission [data-goal],.mission [data-prompt],.mission [data-move] span,.mission [data-feedback]')].map(e=>e.textContent).filter(Boolean);
  S.mountMission=(id,key)=>{
    const d=S.missions[id], media=S.missionMedia(id), host=document.createElement('section');
    const movie=media.findIndex(m=>m.filename.startsWith('motion-'));
    const photoCount=media.filter(m=>m.filename.endsWith('.webp')).length;
    const levels=S.course.flatMap(m=>m.lessons).filter(l=>S.missions[l.id]);
    const pos=levels.findIndex(x=>x.id===id);
    const following=levels.slice(pos+1).concat(levels.slice(0,pos));
    let step=passed(id),success=false;
    const buttons=media.map((m,i)=>{
      if(!m.filename.startsWith('motion-'))return '';
      const caption=m.filename.endsWith('.gif')?'GIF':'Видео';
      return `<button type="button" class="quest-tool" data-show="${i}" aria-label="${caption}. ${esc(m.title)}">▶ ${caption}</button>`;
    }).join('');
    host.className='mission';
    host.innerHTML=`<div class="quest-head">
       <div class="quest-message"></div>
       <button class="quest-photo" type="button" data-show="0" aria-label="Открыть фото. ${esc(media[0].title)}">
         <img src="${photo(id)}" alt="${esc(media[0].title)}">
         <span>${S.icon('search')} Фото${photoCount>1?' · '+photoCount:''}</span>
       </button>
      </div>
      <div class="quest-game">
        <div class="quest-meter"><span data-count-step></span><i></i><i></i><b data-points></b></div>
        <div data-goal>${esc(d.goal)}</div>
        <div data-prompt></div>
        <div class="quest-picks" role="group" aria-label="Выбери действие"></div>
        <div data-feedback aria-live="polite" aria-atomic="true"></div>
        <div class="quest-end"></div>
      </div>
      <div class="quest-tools">${S.benchIds?.includes(id)?`<button class="quest-tool" type="button" data-experiment>${S.icon('calc')} Эксперимент</button>`:''}${movie>=0?buttons:''}
        <button type="button" class="quest-tool" data-compare-lesson>${S.icon('layers')} Пример</button>
      </div>`;
    const q=s=>host.querySelector(s);
    q('.quest-message').append(key);
    const choices=q('.quest-picks'),prompt=q('[data-prompt]'),reply=q('[data-feedback]'),actions=q('.quest-end');
    const meter=()=>{
      const count=step+(success?1:0);
      q('[data-count-step]').textContent=count===2?'Задание пройдено':`Ход ${step+1} из 2`;
      q('[data-points]').textContent=passed(id)===2?'✓ 10 XP':passed(id)===1?'5 / 10 XP':'+10 XP';
      host.querySelectorAll('.quest-meter i').forEach((el,i)=>el.classList.toggle('filled',i<count));
    };
    function finish(){
      const next=following.find(x=>passed(x.id)<2);
      const n=levels.filter(l=>passed(l.id)===2).length;
      actions.innerHTML=`<div class="quest-score">${S.icon('trophy')} Задания курса · ${n} из ${levels.length}</div><div class="quest-nav">
        ${next?`<a class="btn game" href="#lesson.${next.id}" data-go="lesson.${next.id}" data-mission-go="${next.id}" title="${esc(next.title)}">Дальше ${S.icon('next')}</a>`:'<a class="btn game" href="#course" data-go="course">К курсу</a>'}
        <button type="button" class="btn" data-retry>Повторить</button></div>`;
    }
    function draw(){
      success=false;meter();host.dataset.state='';reply.replaceChildren();actions.replaceChildren();choices.replaceChildren();
      if(step===2){
        prompt.textContent='Оба шага выполнены';
        reply.innerHTML=d.steps.map(([,opts])=>`<div><b>${esc(opts[0][1])}</b>${esc(opts[0][2])}</div>`).join('');
        host.dataset.state='yes';finish();return;
      }
      const [question,options]=d.steps[step];
      prompt.textContent=question;
      const order=options.map((_,i)=>i);
      for(let i=order.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];
      }
      choices.innerHTML=order.map((index,k)=>`<button type="button" data-move="${index}" aria-pressed="false" aria-keyshortcuts="${k+1}"><kbd>${k+1}</kbd><span>${esc(options[index][0])}</span></button>`).join('');
    }
    function move(b){
      if(success||step===2)return;
      const ix=Number(b.dataset.move),[,out,reason]=d.steps[step][1][ix];
      success=ix===0;
      for(const x of choices.children)x.setAttribute('aria-pressed',String(x===b));
      host.dataset.state=success?'yes':'no';
      reply.innerHTML=`<div><b>${S.icon(success?'check':'alert')}${esc(out)}</b>${esc(reason)}</div>`;
      S.rpg.sfx(success?'ok':'bad');
      if(success){
        for(const x of choices.children)x.disabled=true;
        S.rpg.award(point(id,step+1),5,'Задание урока',{quiet:true});
        meter();
        if(step===0)actions.innerHTML=`<button type="button" class="btn game" data-step>Второй ход ${S.icon('next')}</button>`;
        else finish();
        actions.querySelector('button,a')?.focus({preventScroll:true});
      }else actions.innerHTML='<span class="quest-retry">Попробуй другой вариант</span>';
      const bounds=actions.getBoundingClientRect();
      if(bounds.bottom>innerHeight-70)actions.scrollIntoView({block:'nearest'});
    }
    const showExample=()=>{
      const more=host.parentElement.querySelector('.learn-expand');
      if(!more)return;
      more.open=!more.open;
      if(more.open)more.scrollIntoView({block:'start'});
    };
    host.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-move'))return move(b);
      if(b.hasAttribute('data-step')||b.hasAttribute('data-retry')){
        step=b.hasAttribute('data-retry')?0:1;draw();
        if(q('.quest-game').getBoundingClientRect().top<65)q('.quest-game').scrollIntoView({block:'start'});
        choices.firstElementChild?.focus({preventScroll:true});return;
      }
      if(b.hasAttribute('data-show')){
        const i=+b.dataset.show;
        const body=S.sheet('Посмотри вблизи','');
        S.realExample(id,body,media,i);return;
      }
      if(b.hasAttribute('data-compare-lesson'))return showExample();
      if(b.hasAttribute('data-experiment')){
        const body=S.sheet('Эксперимент','<div data-bench></div>');
        S.mountBench(body.firstElementChild,id);
      }
    });
    const handle=e=>{
      if(!host.isConnected||!host.getClientRects().length||e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.defaultPrevented)return;
      if(document.querySelector('#sheetBg')||e.target.closest('input,textarea,select,[contenteditable]'))return;
      if(/^[1234]$/.test(e.key)&&!success)choices.children[Number(e.key)-1]?.click();
    };
    document.addEventListener('keydown',handle);S.cleanup.push(()=>document.removeEventListener('keydown',handle));
    draw();return host;
  };
})();
