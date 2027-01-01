/* Общие данные со стендом Windows. Минимальный вид с цифровыми метками работает и без WebGL. */
(function(){
  'use strict';
  const S=window.SHK,esc=S.esc,list=S.atlasData,chapters=new Map(list.map(c=>[c.id,c]));
  const modeNames=['Снаружи','В разрезе','Раздвинуть'];
  const img=(c,mode)=>'img/section-'+c.id+'-'+mode+'.webp';
  function opt(id,label){return '<option value="'+esc(id)+'">'+esc(label)+'</option>';}
  function pickChapter(){
    return [...new Set(list.map(c=>c.area))].map(group=>'<optgroup label="'+esc(group)+'">'+
      list.filter(c=>c.area===group).map(c=>opt(c.id,c.title)).join('')+'</optgroup>').join('');
  }
  function lookup(id){return chapters.get(String(id).split('.')[0])||list[0];}
  function remember(key,value){
    try{localStorage.setItem('shk:inside:'+key,JSON.stringify(value));}catch{S.toast('Сейчас прогресс хранится только до закрытия страницы.');}
  }
  function saved(key,def){try{return JSON.parse(localStorage.getItem('shk:inside:'+key))??def;}catch{return def;}}
  function getStats(c){
    const row=saved(c.id,{});
    const wins=Array.isArray(row?.wins)?row.wins.filter(n=>Number.isInteger(n)&&n>=0&&n<c.quizzes.length):[];
    const build=Number.isInteger(row?.build)&&row.build>=0&&row.build<=2*c.sequence.length?row.build:0;
    return {build,wins:[...new Set(wins)],part:c.items.some(p=>p.key===row?.part)?row.part:c.sequence[1]||'base'};
  }
  function template(){
    return '<div class="atlas-station">'+
      '<div class="atlas-bar"><select aria-label="Выбери аппарат" class="atlas-book">'+pickChapter()+'</select>'+
      '<div class="atlas-workmode" hidden></div><div class="atlas-tools" role="group" aria-label="Вид">'+modeNames.map((x,i)=>'<button data-look="'+i+'">'+x+'</button>').join('')+'</div></div>'+
      '<div class="atlas-space"><div class="atlas-board">'+
        '<div class="atlas-stage" tabindex="0" role="group" aria-label="Модель. Стрелки поворачивают вид, Home возвращает исходный ракурс.">'+
          '<img width="720" height="720" alt=""><div class="atlas-pins"></div>'+
        '</div><div class="atlas-legend"><span role="status">Открываю модель…</span>'+
        '<div class="atlas-playback" hidden><button data-play type="button">Показать опыт</button>'+
        '<input type="range" min="0" max="600" value="0" aria-label="Ход опыта" data-seek></div>'+
        '<div class="atlas-lens" hidden><button data-zoom="less" aria-label="Отдалить">−</button><button data-zoom="reset" title="Исходный ракурс" aria-label="Исходный ракурс"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5v6h6M3 11a9 9 0 1 1 2.2 7"/></svg></button><button data-zoom="more" aria-label="Приблизить">+</button></div></div>'+
      '</div>'+
      '<div class="atlas-caption"><div class="atlas-modes" role="group" aria-label="Задача"><button data-mode="study">Изучить</button><button data-mode="build" hidden>Разобрать</button><button data-mode="quiz">Проверка</button></div>'+
      '<div class="atlas-reading"></div></div></div>'+
      '<details class="atlas-sources"><summary>Границы модели и источник</summary><div></div></details></div>';
  }
  function mount(place,start){
    place.innerHTML=template();
    const q=s=>place.querySelector(s),all=s=>[...place.querySelectorAll(s)];
    const stage=q('.atlas-stage'),photo=q('.atlas-stage img'),dots=q('.atlas-pins'),detail=q('.atlas-reading'),msg=q('.atlas-legend span'),optics=q('.atlas-lens');
    const select=q('.atlas-book'),source=q('.atlas-sources');
    let c,part,view=1,stats,build=false,misstep=null,quiz=false,shown=false,choice=-1,trial=0,scene=null,abort=null,idle=false;
    const marks=new Map();
    const playback=q('.atlas-playback'),play=q('[data-play]'),scrub=q('[data-seek]');
    let movie=0,position=0;
    function pause(){
      cancelAnimationFrame(movie);movie=0;
      play.textContent=position>=1?'Повторить':position>0?'Продолжить':'Показать опыт';
    }
    function sync(){
      scrub.value=String(Math.round(position*600));
      scrub.setAttribute('aria-valuetext',Math.round(position*100)+'%');
      if(!scene||!quiz)return;
      if(view!==1){
        view=1;
        for(const b of all('[data-look]'))b.setAttribute('aria-pressed',String(b.dataset.look==='1'));
      }
      scene.seek(trial,position,shown);
    }
    play.onclick=()=>{
      if(movie){pause();return;}
      if(!scene||!quiz)return;
      if(position>=1)position=0;
      const duration=4200,from=performance.now()-position*duration;
      play.textContent='Пауза';
      const tick=now=>{
        if(idle||!quiz||!scene){pause();return;}
        position=Math.min(1,Math.max(0,(now-from)/duration));
        sync();
        if(position>=1)pause();else movie=requestAnimationFrame(tick);
      };
      movie=requestAnimationFrame(tick);
    };
    scrub.oninput=()=>{position=Number(scrub.value)/600;pause();sync();};
    function stop(){pause();abort?.abort();abort=null;scene?.dispose();scene=null;}
    function save(){remember(c.id,stats);}
    function pin(key,x,y,on){
      const el=marks.get(key);
      if(!el)return;
      const label=key===part.key;
      el.hidden=!on||!label||quiz&&!shown;
      if(el.hidden)return;
      el.style.left=x.toFixed(3)+'%';el.style.top=y.toFixed(3)+'%';
    }
    function model(){
      pause();
      playback.hidden=!quiz||!scene;
      msg.hidden=!playback.hidden;
      if(!playback.hidden){
        scrub.value=String(Math.round(position*600));
        scrub.setAttribute('aria-valuetext',Math.round(position*100)+'%');
      }
      for(const b of all('[data-look]'))b.setAttribute('aria-pressed',String(Number(b.dataset.look)===view));
      photo.alt=c.title+' — '+modeNames[view].toLowerCase();
      if(photo.getAttribute('src')!==img(c,view))photo.src=img(c,view);
      const key=quiz&&!shown?'':part.key;
      if(scene){
        if(build){
          const n=c.sequence.length,remaining=stats.build>n?2*n-stats.build:stats.build;
          scene.set(view,key,new Set(c.sequence.slice(0,remaining)),stats.build>=n&&stats.build<2*n?key:'');
        }else if(quiz&&view===1&&(position>0||!shown))sync();else scene.set(view,key);
        if(quiz&&!shown)msg.textContent='Выбери ответ или нажми на деталь.';
        else if(build)msg.textContent=stats.build===2*c.sequence.length?'Крышка снова на месте.':stats.build<c.sequence.length?'Нажми на выделенный узел.':'Найди деталь по её месту.';
        else msg.innerHTML='<strong>'+esc(part.title)+'</strong><br>Тяни для поворота. Нажми на деталь.';
      }
      else for(const node of c.items){
        const [x,y]=node.pin[view];pin(node.key,x*100,y*100,view!==0?node.key!=='cover':node.key==='cover');
      }
    }
    function outer(key){
      const found=c.items.find(p=>p.key===key);if(!found)return;
      part=found;
      if(key==='cover')view=0;
      else if(view===0)view=1;
    }
    function readPart(key,retain=true){
      if(quiz&&!shown)return;
      build=false;misstep=null;outer(key);quiz=false;choice=-1;
      if(retain){stats.part=part.key;save();}
      model();write();
    }
    function imageOnly(){
      stop();photo.hidden=false;optics.hidden=true;q('[data-mode="build"]').hidden=true;
      if(build){build=false;outer(stats.part);write();}
      stage.classList.remove('atlas-live','atlas-dragging');
      msg.textContent='Разрезы и задания доступны без 3D.';
      stage.setAttribute('aria-label','Разрез аппарата. Выбери деталь в списке.');
      model();
    }
    async function prepareView(){
      if(!window.DecompressionStream||!window.WebGLRenderingContext||!window.crypto?.subtle||!/^https?:$/.test(location.protocol)){
        imageOnly();return;
      }
      const ctrl=abort=new AbortController();
      try{
        const result=await S.createAtlasView(stage,c,{select:tapPart,place:pin,fallback:imageOnly,train:()=>build},ctrl.signal);
        if(idle||ctrl.signal.aborted||!result){result?.dispose();return;}
        scene=result;
        q('[data-mode="build"]').hidden=false;
        photo.hidden=true;optics.hidden=false;
        stage.classList.add('atlas-live');
        stage.setAttribute('aria-label','Модель. Вращай мышью или стрелками, Home возвращает исходный ракурс.');
        msg.textContent='Тяни, чтобы повернуть. Нажми на деталь.';
        model();
      }catch{if(!ctrl.signal.aborted&&!idle)imageOnly();}
    }
    function reset(target){
      stop();
      c=lookup(target);stats=getStats(c);build=false;misstep=null;q('[data-mode="build"]').hidden=true;
      select.value=c.id;quiz=shown=false;choice=-1;view=1;
      const key=String(target).split('.')[1]||stats.part;
      outer(c.items.some(e=>e.key===key)?key:stats.part);
      photo.hidden=false;optics.hidden=true;
      stage.classList.remove('atlas-live','atlas-dragging');
      msg.textContent='Открываю модель…';
      dots.replaceChildren();marks.clear();source.open=false;
      for(const item of c.items){
        const dot=document.createElement('span');
        dot.className='atlas-pin';dot.setAttribute('aria-hidden','true');dot.hidden=true;
        dots.append(dot);marks.set(item.key,dot);
      }
      source.querySelector('div').innerHTML='<p>'+esc(c.scope)+'</p><p>Учебная модель. Не вскрывай реальный аппарат. Перед подбором сверь артикул и руководство изготовителя.</p>'+
        '<a href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">'+esc(c.source||'Материал по теме')+' ↗</a>';
      source.querySelector('summary').textContent='Границы модели и источник';
      remember('last',c.id);
      model();write();prepareView();
    }
    function wrong(node){
      return '<div class="atlas-corrective" role="status"><b>'+esc(node.title)+'</b><p>'+esc(node.purpose)+' Попробуй ещё раз.</p></div>';
    }
    function tapPart(key){
      const node=c.items.find(p=>p.key===key);if(!node)return;
      if(build){
        const n=c.sequence.length;
        if(stats.build>=n)return;
        if(key===part.key)train(stats.build+1);
        else{misstep=node;write();}
      }else if(quiz&&!shown){
        const list=answers(c.quizzes[trial]),i=list.findIndex(p=>p.key===key);
        if(i>=0)answer(i);else{misstep=node;choice=-1;write();}
      }else readPart(key);
    }
    function train(step){
      if(!scene)return;
      const n=c.sequence.length;
      stats.build=Math.min(2*n,Math.max(0,step));
      build=true;quiz=shown=false;choice=-1;misstep=null;save();
      const index=stats.build<n?stats.build:Math.max(0,2*n-1-stats.build);
      outer(c.sequence[index]);
      view=index===0?0:1;
      model();write();
    }
    function buildPage(){
      const count=c.sequence.length,d=stats.build,done=d>=count*2,take=d<count;
      const now=take?d+1:Math.min(count,d-count+1);
      const back='<button class="atlas-undo" data-undo>На шаг назад</button>';
      const progress='<div class="atlas-training"><span>'+(take?'Разборка':'Сборка')+' · '+now+' из '+count+'</span><progress max="'+count+'" value="'+(take?d:d-count)+'"></progress></div>';
      let opts=[];
      if(done){
        detail.innerHTML=progress+'<h3>Механизм собран</h3><p>Все детали вернулись на свои места. Теперь проверь, понимаешь ли ты, как они связаны.</p><button class="atlas-major atlas-take" data-exam>К проверке</button><button data-new class="atlas-review-btn">Разобрать заново</button>'+back;
        q('[data-new]').onclick=()=>train(0);q('[data-exam]').onclick=()=>quizStart(-1);
      }else if(take){
        detail.innerHTML=progress+'<strong class="atlas-purpose">'+esc(part.title)+'</strong><p>'+esc(part.clue)+'</p><p>'+esc(part.purpose)+'</p><button class="atlas-major atlas-take" data-remove>Снять деталь</button>'+
          (misstep?wrong(misstep):'')+(d>0?back:'');
        q('[data-remove]').onclick=()=>{train(d+1);(q('[data-remove]')||q('[data-fit]'))?.focus({preventScroll:true});};
      }else{
        const rest=c.items.filter(x=>x.key!==part.key&&x.key!=='base'&&x.title!==part.title);
        const j=(d*5+c.id.length)%rest.length;
        opts=rest.slice(j).concat(rest.slice(0,j)).slice(0,2);
        opts.splice((d+part.key.length)%3,0,part);
        detail.innerHTML=progress+'<h3>Что встанет на это место?</h3><p>'+esc(part.why)+'</p><div class="atlas-answers">'+
          opts.map((x,i)=>'<button data-fit="'+i+'"'+(misstep===x?' class="atlas-wrong"':'')+'>'+esc(x.title)+'</button>').join('')+'</div>'+
          (misstep?wrong(misstep):'')+back;
        all('[data-fit]').forEach((el,i)=>el.onclick=()=>{
          if(opts[i]===part){train(d+1);(q('[data-fit]')||q('[data-exam]'))?.focus({preventScroll:true});}
          else{misstep=opts[i];write();q('[data-fit="'+i+'"]')?.focus({preventScroll:true});}
        });
      }
      const undo=q('[data-undo]');if(undo)undo.onclick=()=>train(d-1);
    }
    function control(){
      const actions=all('[data-mode]');
      const active=build?'build':quiz?'quiz':'study';
      for(const btn of actions)btn.setAttribute('aria-pressed',String(btn.dataset.mode===active));
      actions[1].textContent=stats.build===2*c.sequence.length?'Собрано':stats.build>=c.sequence.length?'Собрать':'Разобрать';
      actions[2].textContent='Проверка '+stats.wins.length+'/'+c.quizzes.length;
      q('.atlas-tools').hidden=build;
      const title=q('.atlas-workmode');
      title.hidden=!build;
      if(build)title.innerHTML='<b>Учебная сборка</b><span>Только для модели. Реальный аппарат не вскрывай.</span>';
    }
    function quizStart(n){
      trial=n>=0?n:Math.max(0,c.quizzes.findIndex((v,i)=>!stats.wins.includes(i)));
      build=false;misstep=null;quiz=true;shown=false;choice=-1;
      view=1;position=0;
      model();write();
    }
    function answers(qz){
      const right=c.items.find(p=>p.key===qz.answer),others=c.items.filter(p=>p!==right&&p.key!=='base'&&p.key!=='cover'&&p.title!==right.title);
      const start=(trial*7+c.id.length)%Math.max(others.length,1);
      const choices=others.slice(start).concat(others.slice(0,start)).slice(0,2);
      if(choices.length<2)for(const p of c.items)if(p!==right&&!choices.includes(p)&&choices.length<2)choices.push(p);
      choices.splice((trial+right.key.length)%3,0,right);
      return choices;
    }
    function answer(i){
      if(shown)return;
      misstep=null;
      const qz=c.quizzes[trial],node=answers(qz)[i];
      if(!node)return;
      choice=i;shown=node.key===qz.answer;
      if(shown){
        position=0;
        outer(node.key);
        if(!stats.wins.includes(trial)){stats.wins.push(trial);save();}
      }
      model();write();
    }
    function write(){
      control();
      if(build){buildPage();return;}
      if(quiz){
        const judge=c.quizzes[trial],choices=answers(judge);
        detail.innerHTML='<div class="atlas-count">Задание '+(trial+1)+' из '+c.quizzes.length+'   ·   '+esc(judge.name)+'</div>'+
          (judge.seen?'<p class="atlas-evidence">'+esc(judge.seen)+'</p>':'')+'<h3>'+esc(judge.question)+'</h3>'+
          (shown?'<div role="status"><strong class="atlas-ok">Верно. '+esc(part.title)+'</strong><p>'+esc(judge.why)+'</p></div>'+
           '<button class="atlas-major" data-again>'+(trial+1===c.quizzes.length?'К первой задаче':'Дальше')+'</button>':
           '<div class="atlas-answers">'+choices.map((p,i)=>'<button data-answer="'+i+'"'+(choice===i?' class="atlas-wrong"':'')+'>'+esc(p.title)+'</button>').join('')+'</div>'+
           (misstep||choice>=0?wrong(misstep||choices[choice]):''));
        all('[data-answer]').forEach((btn,i)=>btn.onclick=()=>answer(i));
        const repeat=q('[data-again]');if(repeat)repeat.onclick=()=>quizStart((trial+1)%c.quizzes.length);
        return;
      }
      const i=c.items.indexOf(part),neighbor=c.items.find(p=>p.key===part.neighbor);
      detail.innerHTML='<div class="atlas-pager"><button aria-label="Предыдущий узел" data-step="-1">‹</button>'+
       '<span>Деталь '+(i+1)+' из '+c.items.length+'</span><button aria-label="Следующий узел" data-step="1">›</button></div>'+
       '<select class="atlas-choose" aria-label="Выбери деталь">'+c.items.map(x=>opt(x.key,x.title)).join('')+'</select>'+
       '<div class="atlas-explain" aria-live="polite"><p>'+esc(part.purpose)+'</p>'+
       '<strong>Почему здесь</strong><p>'+esc(part.why)+'</p></div>'+
       '<button class="atlas-near" data-follow>Связано с узлом <b>'+esc(neighbor.title)+'</b></button>'+
       '<details class="atlas-impact"><summary>Что может пойти не так</summary><p>'+esc(part.loss)+'</p></details>';
      const nodeSelect=q('.atlas-choose');nodeSelect.value=part.key;nodeSelect.onchange=()=>{readPart(nodeSelect.value);q('.atlas-choose').focus({preventScroll:true});};
      q('[data-follow]').onclick=()=>readPart(neighbor.key);
      for(const button of all('[data-step]'))button.onclick=()=>{
        const dir=Number(button.dataset.step);
        readPart(c.items[(i+c.items.length+dir)%c.items.length].key);
        q('[data-step="'+dir+'"]').focus({preventScroll:true});
      };
    }
    select.onchange=()=>reset(select.value);
    for(const button of all('[data-mode]'))button.onclick=()=>{
      if(button.dataset.mode==='study'){const previous=shown&&quiz?part.key:stats.part;quiz=false;readPart(previous);}
      else if(button.dataset.mode==='build'){if(!build)train(stats.build);}
      else if(!quiz)quizStart(-1);
    };
    for(const button of all('[data-look]'))button.onclick=()=>{
      const next=Number(button.dataset.look);
      if(quiz){position=0;view=next;model();return;}
      if(next===0){outer('cover');}
      if(next>0&&part.key==='cover')outer(stats.part==='cover'?c.sequence[1]:stats.part);
      view=next;model();write();
    };
    for(const z of all('[data-zoom]'))z.onclick=()=>z.dataset.zoom==='reset'?scene?.reset():scene?.zoomBy(z.dataset.zoom==='more'?1.22:1/1.22);
    reset(start);
    return ()=>{idle=true;stop();};
  }
  S.openCutaway=target=>{
    const prior=document.activeElement;
    const body=S.sheet('Внутри щита','<div class="atlas-place"></div>');
    const bg=body.closest('#sheetBg');
    bg.classList.add('atlas-overlay');
    const dispose=mount(body.firstElementChild,target);
    bg._onDismiss=()=>{dispose();if(prior?.isConnected)prior.focus({preventScroll:true});};
    bg.querySelector('[data-close]').focus({preventScroll:true});
    bg.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const items=Array.from(bg.querySelectorAll('button,input,select,a,summary,[tabindex="0"]')).filter(x=>x.offsetWidth>0&&!x.disabled);
      const first=items[0],last=items.at(-1);
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });
  };
  S.view('inside',{tab:'course',parent:'course',
    render(){return '<div class="atlas-page"><div class="atlas-heading"><h1>Внутри щита</h1><a href="#course" data-go="course">К урокам</a></div><div class="atlas-place"></div></div>';},
    mount(root,arg){S.cleanup.push(mount(root.querySelector('.atlas-place'),arg||saved('last','breaker')));}
  });
})();
