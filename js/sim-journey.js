/* Сценарии используют те же приборы, схемы и историю игры. */
(function(){
  'use strict';
  const S=window.SHK,J=S.simField,W=S.simPower,M=S.simManual,esc=S.esc;
  J.tasks.terminal={
    lesson:'tighten',room:'shop',tab:'sample',name:'Винт и жила',
    brief:'На отключённом учебном стенде оставь 63 см провода. Сними изоляцию с конца, помести жилу в QF3 и зафиксируй её. Проверь удержание.',
    goals:[['Длина 63 см',w=>w.field.cut===.63],['Конец подготовлен',w=>w.field.stripped],
      ['Выбран QF3',w=>w.field.seat==='QF3'],['Зажим закрыт',w=>w.field.turns===M.maxTurn],
      ['Проверено удержание',w=>!!w.field.retained]],
    result:'В модели при отпускании винта жила снова подвижна. Один оборот здесь задаёт игровой жест. Момент затяжки реального изделия по нему определить нельзя.'
  };
  const sets=[];
  W.items.forEach((a,i)=>W.items.slice(i+1).forEach(b=>sets.push([a,b])));
  const total=sets.length*2;
  function fresh(){return {index:0,start:Math.floor(Math.random()*total),length:3,passed:0};}
  function validRound(t,done){
    const valid=(n,m)=>Number.isInteger(n)&&n>=0&&n<=m;
    return !!t&&typeof done==='boolean'&&valid(t.index,total-1)&&valid(t.start,total-1)&&
      valid(t.length,total)&&t.length>t.index&&(t.length%3===0||t.length===total)&&
      t.passed===t.index+Number(done);
  }
  function restore(f,t){
    if(validRound(t,f.done))
      f.round={index:t.index,start:t.start,length:t.length,passed:t.passed};
  }
  function completed(id,f){
    return f?.done===true&&(id!=='project'||validRound(f.round,true)&&f.round.passed===f.round.length);
  }
  function round(f){
    const t=f.round||=fresh(),n=(t.start+7*t.index)%total;
    const pair=sets[n%sets.length],mode=n<sets.length?'sum':'current';
    const watts=pair[0].w+pair[1].w;
    const answer=mode==='current'?watts/230:watts;
    return {pair,mode,watts,answer,unit:mode==='sum'?'Вт':'А'};
  }
  function task(w,id){
    const t=J.tasks[id];if(id!=='project')return t;
    const {pair,mode,watts,answer,unit}=round(w.field),q=w.field.round;
    const expression=pair.map(x=>x.w).join(' + ');
    return {...t,name:t.name+' · '+(q.index+1)+' из '+q.length,
      question:pair.map(p=>p.id),input:mode==='sum'?'Мощность пары, Вт':'Суммарный ток, А',
      brief:'Оставь в работе только эти два прибора. Раздели их по автоматам без перегрузки. '+(mode==='sum'?'Сложи их мощности.':'Рассчитай суммарный ток при 230 В.'),
      result:(mode==='sum'?expression+' = '+watts:'('+expression+') / 230 ≈ '+S.fmt(answer,2))+' '+unit+'. Пройдено '+q.passed+' из '+q.length+'.'};
  }
  J.tasks.project={lesson:'groups-plan',room:'kitchen',name:'Проект кухни',setup:w=>{w.field.round=fresh();},
    goals:[['Подключена нужная пара',(w,r)=>{
      const ids=r.sockets.filter(s=>s.running).map(x=>x.connected);
      return ids.length===2&&round(w.field).pair.every(x=>ids.includes(x.id));
    }],['Разные группы, без перегрузки',(_,r)=>{
      const on=r.sockets.filter(x=>x.running);
      return on.length===2&&on[0].breaker!==on[1].breaker&&on.every(x=>x.lineAmps<=x.iz)&&r.breakers.every(b=>b.amps<=b.rating);
    }],['Расчёт совпал',w=>Math.abs(Number(w.field.answer.replace(',','.'))-round(w.field).answer)<.055]]};
  function next(w){
    const f=w.field,t=f.round;
    if(!f.done||!validRound(t,f.done)||t.index>=t.length-1)return false;
    t.index++;f.done=false;f.answer='';f.memo='';f.attempts=0;
    for(const id of Object.keys(w.power.on))w.power.on[id]=false;
    return true;
  }
  function series(f){
    const t=f.round;if(!t)return '';
    return '<div class="sj-campaign"><strong>'+t.passed+' / '+t.length+'</strong><progress style="width:0;flex:1" max="'+t.length+'" value="'+t.passed+'"></progress>'+
      (t.length<total?'<button type="button" class="btn" data-act="more-stages">Ещё '+Math.min(3,total-t.length)+'</button>':'')+'</div>';
  }
  function figure(id){
    const a=S.simAtlas?.(id);
    return a?'<figure class="sj-figure" data-figure="'+esc(id)+'"><div>'+a.art+'</div><figcaption>'+esc(a.note)+'</figcaption></figure>':'';
  }
  function route(id){
    if(S.simLessons.get(id))return 'sim.'+id;
    const key=Object.keys(J.tasks).find(k=>J.tasks[k].lesson===id);
    if(key)return 'sim.job-'+key;
    if(Object.hasOwn(S.simLevels||{},id))return 'sim.world-'+id;
    return '';
  }
  function menu(state){
    let n=0;
    const rows=Object.entries(S.lessonIndex||{}).map(([id,l])=>{
      const target=Object.hasOwn(S.simSiteCases||{},id)?'site.'+id:route(id);if(!target)return '';
      const done=state.sites?.[id]?.done||S.simWorld.restore(id,state.worlds?.[id])?.done||state.progress[id]===4||
        Object.keys(J.tasks).some(k=>J.tasks[k].lesson===id&&completed(k,state.jobs?.[k]?.field));
      if(done)n++;
      return '<a class="sim-learn-item" data-go="'+target+'" href="#'+target+'"><span>'+esc(l.title)+'</span>'+S.icon(done?'check':'next')+'</a>';
    });
    return '<details class="sj-course"><summary>Весь курс · '+n+' из '+rows.length+'</summary>'+
      '<input class="inp sj-lessons-search" type="search" placeholder="Поиск по урокам" aria-label="Поиск по урокам"><nav class="sj-menu">'+rows.join('')+'</nav><small hidden>Нет подходящих уроков</small></details>';
  }
  S.simJourney={fresh,restore,completed,round,task,next,series,figure,route,menu,total};
})();
