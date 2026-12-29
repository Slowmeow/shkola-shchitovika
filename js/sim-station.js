/* Ручной стенд. Координаты на коврике — мм. Все действия на учебном образце. */
(function(){
  'use strict';
  const S=window.SHK,M=S.simManual,J=S.simField,esc=S.esc,ic=S.icon;
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const rackIds=['cutters','stripper','pliers','crimper','driver','tape'];
  const cutTools=['cutters','nippers','shears'];
  const grips=['hand','pliers','longnose'];
  const drivers=['driver','torque','screwgun'];
  const button=(a,i,t,label=t)=>'<button type="button" data-b="'+a+'" title="'+label+'" aria-label="'+label+'">'+ic(i)+(t?'<span>'+t+'</span>':'')+'</button>';
  function ui(){
    return '<header>'+button('back','back','','Вернуться в комнату · Esc')+'<strong>Монтаж</strong><small>Стенд без питания</small>'+
      '<div class="sb-bar">'+button('hint','info','','Подсказки · H')+button('undo','refresh','','Отменить · Ctrl + Z')+
      button('new','cable','Новый провод','Вернуть целую заготовку')+'</div></header>'+
      '<div class="sb-space"><div class="sb-view" aria-label="Учебный монтажный стенд"></div>'+
      '<div class="sb-stage"><small></small><b></b></div><div class="sb-zoom">'+button('zoom','eye','Крупно','Приблизить зажим')+
      button('fit','layers','','Весь стенд')+'</div><div class="sb-focus" hidden></div><output class="sb-feedback" aria-live="polite" hidden></output></div>'+
      '<footer>'+button('tools','tool','Ящик','Все инструменты · G')+'<div class="sb-status"><b></b><small></small></div>'+
      button('hand','hand','Отложить','Освободить руки · X')+button('gloves','shield','Перчатки')+
      button('goal','target','Задание')+'</footer>'+
      '<aside hidden><header><strong>Инструменты</strong>'+button('hide','x','','Закрыть')+'</header><div class="sb-bag"></div></aside>';
  }
  // Небольшие отдельные детали обновляются без пересборки модели автоматов.
  function rail(T,scene){
    const group=new T.Group();scene.add(group);
    const mat=new Map();
    function piece(x,y,z,a,b,c,color,round=false){
      if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color,roughness:.65,metalness:.22}));
      const o=new T.Mesh(round?new T.CylinderGeometry(a,a,c,round===6?6:20).rotateX(Math.PI/2):new T.BoxGeometry(a,b,c),mat.get(color));
      group.add(o);o.position.set(x,y,z);return o;
    }
    const steel=0x9caab5,ink=0x233541;
    piece(0,-255,3,1014,77,5,0x354854);
    const stud=piece(-434,-255,15,23,23,16,steel,6),flag=piece(0,0,10,26,6,3,ink);
    stud.add(flag);
    const pin=piece(-353,-255,20,11,11,26,0xdb9765,true);
    const bore=piece(-273,-255,6,10,10,2,0x0d1822,true);
    const strip=piece(-158,-255,12,120,31,9,0xefd39a);
    const bar=piece(10,-255,11,174,42,10,steel);
    for(let i=-3;i<=3;i++)bar.add(piece(i*21,0,6,11,14,2,ink));
    const wall=piece(194,-255,14,150,55,14,0xbfb5a6),groove=piece(194,-255,21,148,15,2,ink);
    piece(369,-255,14,159,27,19,steel);
    const pull=piece(465,-255,16,26,5,6,0xffbb4a),mark=piece(0,-255,25,4,36,6,0xf36c40);
    const lamp=new T.PointLight(0xffedc4,90000,850);lamp.position.set(-80,10,370);group.add(lamp);
    return {
      update(b){
        if(!b)return;
        stud.rotation.z=-b.bolt;pin.scale.z=1-.23*b.pin;pin.position.z=6+13*pin.scale.z;
        bore.visible=b.hole;strip.scale.x=b.strip?.5:1;bar.scale.x=b.trim?.6:1;
        mark.visible=!!b.mark;if(b.mark)mark.position.x=clamp(b.mark[0],-500,500);
        groove.visible=b.groove;pull.scale.x=1+b.pull/26;pull.position.x=465+b.pull/2;
        lamp.visible=b.light;wall.rotation.z=(b.angle||0)*Math.PI/180;groove.rotation.z=wall.rotation.z;
      },
      dispose(){group.traverse(o=>o.geometry?.dispose());for(const m of mat.values())m.dispose();group.removeFromParent();}
    };
  }
  function mount(el,w,io){
    const f=M.ensure(w),events=new AbortController(),bind=(n,t,fn,opts={})=>n.addEventListener(t,fn,{...opts,signal:events.signal});
    const host=document.createElement('section');host.className='sb-host';host.innerHTML=ui();el.append(host);el.classList.add('sb-open');
    const $=q=>host.querySelector(q),btn=a=>$('[data-b="'+a+'"]'),area=$('.sb-view'),bag=$('aside');
    let gone=false,frame=0,scene,camera,renderer,bench,props,stage,hand,observer,T,focus=null,drag=null,feedback=0,release=0,toolPage='',toolQuery='';
    let width=1,height=1,zoom=1,scale=1,cx=0,cy=0,preview={},tips=io.hints(),grip=0;
    const tools=[],touches=new Map();let pinch=0;
    const pos=(event)=>{const b=area.getBoundingClientRect();return [event.clientX-b.left,event.clientY-b.top];};
    function project(a){
      const p=new T.Vector3(...a).project(camera);
      return [(p.x+1)*width/2,(1-p.y)*height/2];
    }
    function plane(x,y,z=10){
      const a=new T.Vector3(x*2/width-1,1-y*2/height,0).unproject(camera),d=camera.getWorldDirection(new T.Vector3());
      return a.addScaledVector(d,(z-a.z)/d.z).toArray();
    }
    function resize(){
      width=Math.max(1,area.clientWidth);height=Math.max(1,area.clientHeight);
      renderer.setSize(width,height,false);
      scale=Math.min(width/1130,height/730)*zoom;
      const halfW=width/(2*scale),halfH=height/(2*scale);
      cx=clamp(cx,-Math.max(0,565-halfW),Math.max(0,565-halfW));
      cy=clamp(cy,-Math.max(0,380-halfH),Math.max(0,380-halfH));
      camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;
      camera.position.set(cx,cy-280,1350);camera.lookAt(cx,cy,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      btn('fit').disabled=zoom===1;
      request();
    }
    function draw(t){
      frame=0;if(gone)return;
      renderer.render(scene,camera);
      if(hand.draw(renderer,t,width,height,true))request();
    }
    function request(){if(!frame&&renderer&&!gone)frame=requestAnimationFrame(draw);}
    function refresh(){
      $('footer .sb-status b').textContent=J.tool(f.tool).name;
      $('footer .sb-status small').textContent=tips?M.hint(f.tool,f):'';
      btn('undo').disabled=!io.undoable();
      btn('hint').setAttribute('aria-pressed',String(tips));
      btn('hand').disabled=f.tool==='hand';
      btn('gloves').setAttribute('aria-pressed',String(f.gloves));
      btn('goal').hidden=!io.task;
      const n=f.turns>=M.maxTurn-1e-5?4:f.seat?3:f.stripped?2:f.cut<1?1:0;
      $('.sb-stage small').textContent=(io.task?.name||'Свободная работа')+' · '+Math.round(f.cut*100)+' см';
      $('.sb-stage b').textContent=f.seat?f.seat+' · '+(n===4?'Зажато':Math.round(f.turns/M.maxTurn*100)+' %'):f.crimped?'Обжато':f.attached?'Наконечник':f.stripped?'Жила открыта':n?'Провод отрезан':'Целая заготовка';
      if(!bench)return;
      const state={...f,mark:f.tape?f.mark:null};
      bench.update(state,preview);props.update(f.board);
      for(const t of tools)t.model.o.visible=t.id!==f.tool;
      hand.update({walk:true,held:'',tool:f.tool,gloves:f.gloves,pulse:0,pose:'idle'});
      request();
    }
    function tell(text,bad=false){
      const o=$('.sb-feedback');clearTimeout(feedback);o.textContent=text;o.hidden=!text;
      o.classList.toggle('bad',!!bad);
      if(text)feedback=setTimeout(()=>o.hidden=true,3200);
    }
    function pickup(id){
      if(!J.tool(id))return;
      bag.hidden=true;f.tool=f.tool===id?'hand':id;f.held='';f.memo='';io.save();
      idle();refresh();if(!tips)tell(J.tool(f.tool).name);
    }
    function drawer(){
      idle();bag.hidden=false;
      $('.sb-bag').innerHTML=S.simJobUI.bag(w,toolQuery,toolPage);
      $('[data-sj-search]').focus({preventScroll:true});
    }
    function idle(){
      clearTimeout(release);focus=null;grip=0;preview={};drag=null;
      $('.sb-focus').hidden=true;hand?.aim(null);refresh();
    }
    function execute(target,g){
      const copy=JSON.parse(JSON.stringify(f));
      if(target==='end'&&f.seat&&grips.includes(f.tool)&&f.turns===M.maxTurn&&Math.hypot(g.dx,g.dy)>=5){
        f.retained=true;f.memo='Жила удерживается · '+f.seat;io.commit(copy);tell(f.memo);refresh();return;
      }
      const err=M.act(w,target,g);
      if(!err&&f.turns!==M.maxTurn)f.retained=false;
      if(err){Object.assign(f,copy);tell(err,true);}
      else{io.commit(copy);tell(f.memo);}
      refresh();
    }
    function targetAt(x,y,drop=false){
      const d=(p)=>{const [a,b]=project(p);return Math.hypot(x-a,y-b);};
      const targets=bench.targets,mm=plane(x,y);
      let nearest=null,r=Infinity;
      for(const [key,p] of Object.entries(targets)){
        if(!key.startsWith('hole-')&&!key.startsWith('screw-'))continue;
        if(drop&&!key.startsWith('hole-'))continue;
        const a=d(p);
        if(a<r){r=a;nearest={id:key,at:p};}
      }
      if(nearest&&r<Math.max(width<600?16:13,scale*(drop?34:27)))return nearest;
      if(drop)return null;
      if(!cutTools.includes(f.tool)&&d(targets.end)<Math.max(scale*34,19))return {id:'end',at:targets.end};
      for(const item of tools){
        if(Math.abs(mm[0]-item.at[0])<50&&Math.abs(mm[1]-item.at[1])<135)return {id:'grab',at:item.at,tool:item.id};
      }
      if(Math.abs(mm[1]+125)<=Math.max(62,17/scale)&&mm[0]>=-540&&mm[0]<=-500+f.cut*1000+38&&!f.seat){
        const mark=clamp(Math.round((mm[0]+500)/10),5,Math.max(5,Math.round(f.cut*100)-1))/100;
        return {id:'wire',mark,at:[mark*1000-500,-125,10]};
      }
      if(mm[1]<-206&&mm[1]>-318&&Math.abs(mm[0])<520)return {id:'board',at:mm};
      if(grips.includes(f.tool)&&f.seat&&d(targets['hole-'+f.seat])<32)return {id:'end',at:targets.end};
      return null;
    }
    function aim(x,y,hit,turn=0){
      const o=$('.sb-focus');
      if(hit?.at)[x,y]=project(hit.at);
      const text=!hit?'':hit.tool?J.tool(hit.tool).name:hit.mark?Math.round(hit.mark*100)+' см':
        hit.id==='end'?'Конец':hit.id==='board'?'Пробная рейка':(hit.id.startsWith('hole')?'Ввод ':'Винт ')+hit.id.slice(-3);
      o.hidden=!text||!tips&&!hit?.mark;
      if(!o.hidden){
        o.textContent=text;o.style.left=clamp(x-(hit.id==='end'&&drag&&f.tool==='hand'?42:0),65,width-65)+'px';o.style.top=Math.max(8,y-48)+'px';
      }
      focus=[x/width,y/height];
      hand.aim(...focus,grip,turn,!!(drag?.hit?.tool||drag?.hit?.id==='end'&&f.tool==='hand'));request();
    }

    function move(e){
      if(!bench||drag&&drag.pointer!==e.pointerId)return;
      const [x,y]=pos(e),d=drag;
      if(!d){
        if(e.pointerType==='touch')return;
        const hit=targetAt(x,y);
        area.style.cursor=hit?.tool?'grab':hit?'crosshair':'move';
        aim(x,y,hit);return;
      }
      const dx=x-d.x,dy=y-d.y;
      if(!d.hit){cx=d.cx-dx/scale;cy=d.cy+dy/scale;resize();return;}
      let hit=d.hit;
      if(hit.tool){
        if(f.tool==='hand')grip=.96;
        aim(x,y,null);return;
      }
      const p=plane(x,y);
      const g=d.g;
      Object.assign(g,{dx:dx/scale,dy:-dy/scale,x:p[0],y:p[1],held:performance.now()-d.t});
      if(hit.id==='wire'&&!f.seat){
        const snap=targetAt(x,y);
        if(snap?.id==='wire')hit=d.last=snap;
        else hit=d.last||hit;
        preview.mark=g.mark=hit.mark;
      }else if(hit.id==='end'&&grips.includes(f.tool)&&Math.hypot(dx,dy)>3){
        const over=targetAt(x,y,true);
        d.over=over?.id;preview.slot=over?.id.slice(5)||'';
        const pt=plane(x,y,70);
        preview.end=over?.at||[clamp(pt[0],-536,536),clamp(pt[1],-300,300),70];
        hit=over||{id:'end',at:preview.end};
      }else if(d.turn){
        const [u,v]=project(hit.at),a=Math.atan2(y-v,x-u);
        if(Math.hypot(x-u,y-v)>6){
          if(d.angle!=null)g.turn+=Math.atan2(Math.sin(a-d.angle),Math.cos(a-d.angle));
          d.angle=a;
        }
        if(hit.id!=='board'&&f.seat===hit.id.slice(6)){
          preview.turns=clamp(f.turns+g.turn,0,M.maxTurn);
          $('.sb-stage b').textContent=f.seat+' · '+Math.round(preview.turns/M.maxTurn*100)+' %';
        }
      }else if(hit.id==='board'||hit.id==='end'&&!grips.includes(f.tool))hit={id:hit.id,at:p};
      preview.pressed=grip=.9;
      bench.update({...f,mark:f.tape?f.mark:null},preview);
      aim(x,y,hit,g.turn);
    }
    function down(e){
      if(!bench||drag||e.button!==0&&e.button!==2)return;
      e.preventDefault();clearTimeout(release);tell('');area.setPointerCapture(e.pointerId);
      const [x,y]=pos(e);
      let hit=e.button===0?targetAt(x,y):null;
      if(grips.includes(f.tool)&&f.seat&&hit?.id==='hole-'+f.seat)hit={id:'end',at:hit.at};
      const turn=hit&&(hit.id.startsWith('screw-')&&drivers.includes(f.tool)||hit.id==='board'&&['hex','wrench','screwgun'].includes(f.tool));
      drag={x,y,pointer:e.pointerId,hit,t:performance.now(),cx,cy,g:{turn:0},turn};
      grip=.5;move(e);
    }
    function up(e){
      if(!drag||drag.pointer!==e.pointerId)return;
      move(e);const {hit,g,over}=drag;drag=null;preview={};
      if(!hit){idle();return;}
      if(hit.tool){pickup(hit.tool);return;}
      if(hit.id.startsWith('hole-')&&grips.includes(f.tool)){tell('Перенеси в отверстие конец провода.',true);idle();return;}
      execute(over&&!f.seat?over:hit.id,g);
      if(focus)hand.aim(...focus,1,g.turn,hit.id==='end'&&f.tool==='hand');
      release=setTimeout(idle,210);
    }
    function zoomAt(x,y,z){
      const p=plane(x,y);zoom=clamp(z,1,3.8);resize();
      const q=plane(x,y);cx+=p[0]-q[0];cy+=p[1]-q[1];resize();
    }
    function click(a){
      if(a==='tools'){if(bag.hidden)drawer();else bag.hidden=true;return;}
      if(a==='hide'){bag.hidden=true;return;}
      if(a==='back'){io.close();return;}
      if(a==='goal'){io.close(true);return;}
      if(a==='hint'){tips=!tips;io.hints(tips);}
      if(a==='gloves'){f.gloves=!f.gloves;io.save();}
      if(a==='hand')pickup('hand');
      if(a==='new'){
        const before=JSON.parse(JSON.stringify(f));
        Object.assign(f,{seat:'',turns:0,retained:false,mark:.6,cut:1,measure:false,attached:false,stripped:false,crimped:false,tape:false,memo:''});
        io.commit(before);tell('Новая заготовка · 100 см');
      }
      if(a==='undo'&&io.undoable()){io.undo();tell('Последнее действие отменено');}
      if((a==='zoom'||a==='fit')&&bench){
        const pt=bench.targets.end;
        zoom=a==='fit'?1:width<600?2.45:1.75;cx=zoom===1?0:f.seat||drivers.includes(f.tool)?327:pt[0];cy=zoom===1?0:f.seat?60:-90;
        resize();
      }
      idle();
    }
    bind(host,'click',e=>{
      e.stopPropagation();
      const n=e.target.closest('button');if(!n)return;
      const {b,act,id}=n.dataset;
      if(b)click(b);
      if(act==='equip')pickup(id);
      if(act==='gloves'){click('gloves');drawer();}
      if(act==='filter-kit'){toolPage=id;drawer();}
      if(act==='clear-tools'){toolQuery=toolPage='';drawer();}
    });
    bind(host,'input',e=>{
      e.stopPropagation();if(!e.target.matches('[data-sj-search]'))return;
      toolQuery=e.target.value;$('[data-sj-list]').innerHTML=S.simJobUI.list(w,toolQuery,toolPage);
    });
    bind(window,'keydown',e=>{
      e.stopImmediatePropagation();
      if(e.code==='Escape'){e.preventDefault();click(bag.hidden?'back':'hide');return;}
      if(e.target.closest?.('input,textarea,select')||e.repeat)return;
      const act=e.ctrlKey&&e.code==='KeyZ'?'undo':({KeyX:'hand',KeyG:'tools',KeyH:'hint'})[e.code];
      if(act){e.preventDefault();click(act);}
    },{capture:true});
    function span(){const [a,b]=touches.values();return a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):0;}
    bind(area,'pointerdown',e=>{
      if(!bench)return;
      if(e.pointerType==='touch'){
        touches.set(e.pointerId,pos(e));
        if(touches.size>1){area.setPointerCapture(e.pointerId);pinch=span();idle();return;}
      }
      down(e);
    });
    bind(area,'pointermove',e=>{
      if(touches.has(e.pointerId)){
        touches.set(e.pointerId,pos(e));
        if(touches.size>1){
          const [a,b]=touches.values(),d=span();
          if(d&&pinch)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,zoom*d/pinch);
          pinch=d;return;
        }
      }
      move(e);
    });
    bind(area,'pointerup',e=>{touches.delete(e.pointerId);up(e);});
    bind(area,'lostpointercapture',e=>{touches.delete(e.pointerId);if(drag?.pointer===e.pointerId)idle();});
    bind(area,'pointerleave',()=>{if(!drag)idle();});
    bind(area,'contextmenu',e=>e.preventDefault());
    bind(area,'wheel',e=>{e.preventDefault();if(bench&&!drag){zoomAt(...pos(e),zoom*Math.exp(-e.deltaY*.0017));idle();}},{passive:false});
    bind(window,'blur',()=>{touches.clear();idle();});
    refresh();
    function dispose(){
      gone=true;events.abort();clearTimeout(release);clearTimeout(feedback);cancelAnimationFrame(frame);
      observer?.disconnect();bench?.dispose();props?.dispose();hand?.dispose();
      for(const t of tools)t.model.dispose();
      stage?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
      renderer?.dispose();host.remove();el.classList.remove('sb-open');
    }
    S.loadThree().then(lib=>{
      if(gone)return;
      T=lib;scene=new T.Scene();scene.background=new T.Color(0x1d2a35);
      camera=new T.OrthographicCamera(-1,1,1,-1,1,3800);
      renderer=new T.WebGLRenderer({antialias:true,alpha:false});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
      area.append(renderer.domElement);
      const key=new T.DirectionalLight(0xfff6e5,2.1);key.position.set(-380,490,810);scene.add(key);
      scene.add(new T.HemisphereLight(0xe4f4ff,0xd3c5b1,1.9));
      stage=new T.Group();scene.add(stage);
      bench=S.simBench(T,scene,w);props=rail(T,scene);
      hand=S.simHands(T,matchMedia('(prefers-reduced-motion: reduce)').matches);
      rackIds.forEach((id,i)=>{
        const at=[-465+i*107,144,16];
        const slot=new T.Mesh(new T.BoxGeometry(97,253,5),new T.MeshStandardMaterial({color:0x233440,roughness:.7}));
        slot.position.set(at[0],at[1],5);stage.add(slot);
        const model=S.simToolModel(T,id),o=model.o;
        const box=new T.Box3().setFromObject(o),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
        const s=Math.min(83/size.x,215/size.y,1.14);
        o.scale.setScalar(s);o.position.set(at[0]-s*center.x,at[1]-s*center.y,10-box.min.z*s);scene.add(o);
        tools.push({id,model,at});
      });
      observer=new ResizeObserver(resize);observer.observe(area);resize();refresh();
      bind(renderer.domElement,'webglcontextlost',e=>{e.preventDefault();tell('3D приостановлено. Вернись в комнату и открой стенд снова.',true);});
    }).catch(e=>{if(!gone){console.error(e);tell('Не удалось открыть стенд. Проверь доступность 3D.',true);}});
    return {dispose};
  }
  S.simStation={mount};
})();
