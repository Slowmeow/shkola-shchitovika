/* Один разбор на урок. Нет собственного прогресса, копий текста задания или новых сетевых запросов. */
(function(){
  'use strict';
  const S=window.SHK, esc=S.esc;
  function glyph(name){
    return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path stroke="currentColor" fill="none" stroke-width="2.55" stroke-linecap="round" stroke-linejoin="round" d="'+esc(S.flowIcons[name])+'"/></svg>';
  }
  S.flowGlyph=glyph;
  S.mountCause=function(lesson){
    const row=S.causes[lesson];
    const part=document.createElement('details');
    part.className='why-flow';
    if(!row){part.hidden=true;return part;}
    part.innerHTML='<summary><span class="why-picto">'+glyph('diagram')+'</span><span><small>Почему так</small><strong>'+esc(row.question)+'</strong></span></summary>'+
      '<div class="why-content"><div class="why-track" role="group" aria-label="Выбери участок">'+
      row.nodes.map((n,i)=>'<button type="button" class="why-node" data-stage="'+i+'"><span class="why-cell">'+glyph(n.icon)+'</span><b>'+esc(n.label)+'</b></button>').join('')+
      '</div><div class="why-answer" aria-live="polite" aria-atomic="true"></div>'+
      '<button class="why-break" type="button" aria-expanded="false"><span>Что изменится?</span><b>'+esc(row.action)+'</b></button>'+
      '<div class="why-result" hidden role="status">'+esc(row.effect)+'</div>'+
      '<div class="why-more"></div></div>';
    const track=part.querySelector('.why-track');
    const buttons=Array.from(part.querySelectorAll('.why-node'));
    const answer=part.querySelector('.why-answer'), toggle=part.querySelector('.why-break'), result=part.querySelector('.why-result');
    function changeStage(i){
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      answer.innerHTML='<span class="why-step">'+(i+1)+' / 3</span><strong>'+esc(row.nodes[i].label)+'</strong><p>'+esc(row.nodes[i].body)+'</p>';
      track.dataset.step=i;
    }
    function alter(visible){
      toggle.setAttribute('aria-expanded',String(visible));
      result.hidden=!visible;
      track.classList.toggle('is-changed',visible);
    }
    buttons.forEach((b,i)=>{
      b.onclick=()=>{changeStage(i);alter(false);};
      b.addEventListener('keydown',e=>{
        if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
        e.preventDefault();e.stopPropagation();
        const next=buttons[(i+(e.key==='ArrowRight'?1:2))%3];
        next.focus();next.click();
      });
    });
    toggle.onclick=()=>alter(result.hidden);
    changeStage(0);
    const more=part.querySelector('.why-more');
    if(row.link&&S.openCutaway){
      const look=document.createElement('button');
      look.type='button';look.className='btn';look.textContent='Показать деталь в разрезе';
      look.onclick=()=>S.openCutaway(row.link);
      more.append(look);
    }
    return part;
  };
  S.causeSpeech=(id,part)=>{
    if(!part?.open||!S.causes[id])return [];
    const row=S.causes[id];
    const i=Number(part.querySelector('.why-track')?.dataset.step||0);
    const words=[row.question,row.nodes[i].label+'. '+row.nodes[i].body];
    if(!part.querySelector('.why-result').hidden)words.push('Что изменится? '+row.action+'.',row.effect);
    return words;
  };
})();
