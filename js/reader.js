/* Единая навигация уроков. Содержание остаётся доступно для поиска и озвучки. */
(function(){
  'use strict';
  const S=window.SHK, esc=S.esc;
  const get=(k,fallback)=>{try{return JSON.parse(localStorage.getItem('shk:'+k))??fallback;}catch{return fallback;}};
  const save=(k,v)=>{try{localStorage.setItem('shk:'+k,JSON.stringify(v));}catch{S.toast('Не удалось сохранить место');}};
  const listen=id=>{
    const d=S.tts.handlers.lesson(id);if(d) S.tts.open(d.title,d.paras,'lesson:'+id,true);
  };
  S.listenLesson=listen;
  S.readLesson=(root,l)=>{
    const article=root.querySelector('article'), controls=root.querySelector('.read-bar');
    const parts=[article,...article.parentNode.querySelectorAll(':scope>section[data-part]')];
    const headings=[...article.querySelectorAll(':scope>h2')];
    const steps=['Введение',...headings.map(h=>h.textContent.trim())];
    const key='reader:'+l.id;
    const saved=get(key,{});
    const options=root.querySelector('#jumpSection'), progress=root.querySelector('.read-progress i');
    const previous=root.querySelector('[data-prevpage]'), next=root.querySelector('[data-nextpage]');
    const indexes=parts.map((p,i)=>i===0?0:steps.length+i-1);
    parts.slice(1).forEach(p=>steps.push(p.dataset.part));
    const nodes=[...article.children];
    let section=0;
    for(const node of nodes){ if(headings.includes(node))section++;node.dataset.chapter=section; }
    options.innerHTML=steps.map((s,i)=>`<option value="${i}">${i+1}. ${esc(s)}</option>`).join('');
    let pos=Math.min(steps.length-1,Math.max(0,Number(saved.pos)||0));
    const tabs=[...controls.querySelectorAll('[data-read]')];
    const refresh=scroll=>{
      const part=pos<headings.length+1?0:pos-headings.length;
      tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===part)));
      parts.forEach((p,i)=>p.hidden=i!==part);
      nodes.forEach(n=>n.hidden=Number(n.dataset.chapter)!==pos);
      options.value=String(pos);
      previous.disabled=pos===0;
      next.hidden=pos===steps.length-1;
      next.innerHTML=esc(steps[pos+1]||'')+S.icon('next');
      progress.style.width=(pos+1)/steps.length*100+'%';
      root.querySelector('[data-pagecount]').textContent=`${pos+1} / ${steps.length}`;
      save(key,{pos});
      if(scroll) controls.scrollIntoView({block:'start'});
    };
    tabs.forEach((b,i)=>b.onclick=()=>{pos=indexes[i];refresh(true);});
    previous.onclick=()=>{if(pos>0){pos--;refresh(true);}};
    next.onclick=()=>{if(pos<steps.length-1){pos++;refresh(true);}};
    options.onchange=()=>{pos=Number(options.value);refresh(true);};
    root.querySelector('[data-listen]').onclick=()=>listen(l.id);
    root.querySelector('[data-hear-section]').onclick=()=>{
      const section=pos<=headings.length?nodes.filter(n=>!n.hidden):[parts[pos-headings.length]];
      const paras=section.flatMap(n=>S.tts.fromHTML(n.outerHTML));
      if(options.selectedOptions[0].textContent.endsWith('. Задачи') && l.problems?.length)paras.splice(0,paras.length,...S.tts.problemsText(l.problems));
      if(pos===steps.length-1 && l.quiz?.length)paras.splice(0,paras.length,...S.tts.quizText(l.quiz));
      S.tts.open(steps[pos],paras,'part:'+l.id+':'+pos,true);
    };
    const handler=e=>{
      if(document.querySelector('#sheetBg')||e.target.closest('button,input,textarea,select,a,[contenteditable]')||e.ctrlKey||e.altKey||e.metaKey)return;
      if(e.key==='ArrowRight'&&!next.hidden)next.click();
      if(e.key==='ArrowLeft'&&!previous.disabled)previous.click();
    };
    document.addEventListener('keydown',handler);S.cleanup.push(()=>document.removeEventListener('keydown',handler));
    refresh(false);
    // Восстанавливаем незавершённый тест. Завершение никогда не начисляем повторно.
    const quiz=root.querySelector('[data-quiz]');
    if(!quiz)return;
    const qKey='quiz-draft:'+l.id, version=l.quiz.map(q=>q.q+q.a.join('')).join('|');
    const draft=get(qKey,null);
    let replies={};
    if(draft?.version===version && Object.keys(draft.replies||{}).length<l.quiz.length){
      for(const [i,j] of Object.entries(draft.replies||{})){
        if(!/^\d+$/.test(i)||!Number.isInteger(j))continue;
        const b=quiz.querySelector(`[data-i="${i}"] [data-j="${j}"]`);
        if(b){b.click();replies[i]=j;}
      }
    }
    quiz.addEventListener('click',e=>{
      const b=e.target.closest('.opt');
      if(e.target.closest('[data-qretry]'))replies={};
      else if(b)replies[b.closest('.q').dataset.i]=Number(b.dataset.j);
      else return;
      save(qKey,Object.keys(replies).length===l.quiz.length?null:{version,replies});
    });
  };
  S.courseFilter=root=>{
    const box=root.querySelector('#lessonFilter'), found=root.querySelector('#lessonFound');
    if(!box)return;
    const data=S.course.flatMap(m=>m.lessons.map(l=>({l,m})));
    const normalize=s=>s.toLowerCase().replace(/ё/g,'е');
    box.oninput=()=>{
      const q=normalize(box.value.trim());
      const hits=q?data.filter(({m,l})=>normalize(m.title+' '+l.title).includes(q)):[];
      root.querySelector('[data-tracks]').hidden=!!q;
      found.innerHTML=!q?'':!hits.length?'<p class="empty">Ничего не найдено. Попробуй другое название.</p>':`<div class="list">${hits.map(({l,m})=>`<a class="li" href="#lesson.${l.id}" data-go="lesson.${l.id}"><span class="t"><b>${esc(l.title)}</b><span>${esc(m.title)} · ${l.min} мин</span></span>${S.icon('next')}</a>`).join('')}</div>`;
    };
    root.addEventListener('click',e=>{const b=e.target.closest('[data-listen-id]');if(b)listen(b.dataset.listenId);});
  };
})();
