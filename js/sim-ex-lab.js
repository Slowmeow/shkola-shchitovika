/* «ГОСТы и нормы». Учебные образцы из sim-atlas и задач c-gost.
   Размеры деталей и ход механизмов увеличены для показа. */
(function(){
  'use strict';
  const S=window.SHK;
  const ink=0x20313c, rubber=0x303d46, slate=0x496070, steel=0xa7bbc5, light=0xd5dfe0,
    ivory=0xecefe9, paper=0xfffcf0, blue=0x23669a, teal=0x087b74, mint=0x90efcd,
    copper=0xd17c42, brass=0xd5aa60, amber=0xffb345, red=0xb53f30, water=0x42bcea;
  const pi=Math.PI;
  function build(b,id){
    const {T}=b;
    function group(p,x=0,y=0,z=0){
      const o=new T.Group();
      o.position.set(x,y,z);p.add(o);return o;
    }
    function part(name,info,move,x=0,y=0,z=0){
      return group(b.part(name,info,move),x,y,z);
    }
    function screw(p,x,y,z,r=4){ if(S.fastener)return S.fastener(b,p,x,y,z,r,'lab');
      b.cyl(p,x,y,z,r*1.28,1.5,rubber,'z');
      b.cyl(p,x,y,z+1,r,2,steel,'z');
      b.box(p,x,y,z+2,r*1.6,r*.34,.7,ink).rotation.z=.62;
    }
    function bezel(p,x,y,z,w,h,d,r,c,open=false){
      for(const s of [-1,1]){
        if(open)for(const edge of [-1,1])b.box(p,x+edge*w*.455,y+s*(h-r)/2,z,w*.09,r,d,c,r*.3);else b.box(p,x,y+s*(h-r)/2,z,w,r,d,c,r*.3);
        b.box(p,x+s*(w-r)/2,y,z,r,h-2*r,d,c,r*.3);
      }
    }
    function slide(p,dx,dy,dz){
      const origin=p.position.clone(),delta=new T.Vector3(dx,dy,dz);
      b.motion(t=>p.position.copy(origin).addScaledVector(delta,t));
    }
    // Два состояния одной надписи без перерисовки холста при движении.
    function change(p,a,c,x,y,z,w,h,fg=ink,bg=paper,next=teal,back=paper){
      const first=b.label(p,a,x,y,z,w,h,fg,bg),last=b.label(p,c,x,y,z,w,h,next,back);
      last.visible=false;
      b.motion(t=>{first.visible=t<.72;last.visible=!first.visible;});
    }
    function coil(p,x,y,z,r,n){
      b.cyl(p,x,y,z,r*.73,n*4+8,slate);
      for(let j=0;j<n;j++)b.ring(p,x,y+(j-(n-1)/2)*4,z,r,1.9,copper,'y');
    }
    function rail(p,x,y,z,w){
      S.finishRail?.(b,p,'lab',x,y,z,w,id==='g-boards'?{rest:-11.5}:{uprights:id==='g-rcd'})||b.box(p,x,y,z,w,33,3,steel,1);
      for(const s of [-1,1]){
        if(!S.finishRail)b.box(p,x,y+s*15,z+4,w,3,9,light);
        if(!S.finishRail)b.box(p,x,y+s*18,z+8,w,6,2,steel);
        screw(p,x+s*(w/2-9),y,z+2,3);
      }
    }
    // Листы на наклонной подставке с пружинным зажимом.
    function folio(name,info,x,w,head,accent=blue,move=[48,18,16]){
      const p=part(name,info,move,x,-106,0);
      b.box(p,0,4,-18,w+4,8,83,slate,3);
      for(const s of [-1,1])b.box(p,s*w*.31,51,-37,6,108,6,steel,2).rotation.x=.29;
      const f=group(p,0,7,9);f.rotation.x=-.14;
      b.box(f,0,99,-6,w,200,9,accent,4);
      b.box(f,0,99,1,w-9,192,6,light,2);
      b.box(f,-1,100,4,w-10,191,1,paper);
      b.box(f,0,99,5,w-12,190,1,paper);
      if(S.paperFinish)S.paperFinish(b,f,'clip',{w,h:200,type:'folio'});else{ b.box(f,0,193,7,52,10,5,steel,2);
      b.cyl(f,0,198,9,3,46,slate,'x');
      b.wire(f,[[-12,198,9],[-11,208,9],[0,211,9],[11,208,9],[12,198,9]],1.5,steel); }
      b.label(f,head,0,168,6,w-20,25,paper,accent);
      for(const y of [151,21])b.box(f,0,y,5.9,w-24,1,.6,steel);
      if(!S.paperFinish){ for(let i=0;i<3;i++)b.box(f,10+i*7,13,5.9,4,4,.6,accent); }
      return f;
    }
    function row(f,y,s,w,h=21,c=ink){b.label(f,s,0,y,6,w,h,c,paper);}
    function marker(f,y,delta,w,c=teal){
      const m=group(f,0,y,8);
      bezel(m,0,0,0,w,30,1,1.9,c,true);
      b.box(m,-w/2,0,1,6,14,3,c,1);
      slide(m,0,delta,0);
    }
    // Модуль с отдельной передней отливкой и электромагнитным расцепителем.
    function miniature(x,label,description,color=blue){
      const back=part('Автомат '+label,description,[-45,3,-22],x,-6,-5);
      b.box(back,0,0,-35,55,200,46,light,5);
      for(const s of [-1,1]){
        b.box(back,s*24,0,0,6,194,30,ivory,2);
        b.box(back,0,s*79,2,55,42,38,ivory,4);
        b.box(back,0,s*99,-3,26,3,21,ink,1);
        b.box(back,0,s*99,-3,19,3.5,14,brass);
        screw(back,0,s*79,22,10);
      }
      const core=part('Расцепитель','При большом сверхтоке магнитное поле катушки приводит в движение механизм расцепления.',[-5,35,10],x,-6,-5);
      coil(core,1,-29,3,14,9);
      b.wire(core,[[0,-59,3],[0,-50,3],[14,-46,3]],3,copper);
      b.wire(core,[[-13,-11,3],[-15,7,3],[8,22,3],[8,60,3]],3,copper);
      b.cyl(core,-11,8,4,5,12,brass,'z');
      b.box(core,10,39,1,7,36,19,steel,1).rotation.z=.14;
      const face=part('Лицевая панель','Обозначение на корпусе помогает найти этот аппарат в документах.',[55,-5,47],x,-6,-5);
      b.box(face,0,0,25,55,116,29,ivory,4);
      b.box(face,0,52,40,52,7,2,color);
      b.label(face,label,0,34,40,42,22,ink,ivory);
      b.box(face,0,-7,40,37,42,3,ink,2);
      b.box(face,0,-1,47,25,17,18,color,3).rotation.x=-.45;
      b.box(face,0,5,55,42,13,12,color,3);
      for(let i=0;i<3;i++)b.box(face,0,2+i*3,61,35,1,1,light);
      b.label(face,'I',0,16,42,14,10,paper,red);
      b.box(face,0,-42,40,25,11,2,steel,1); S.finishBreaker?.(b,back,face,'lab');
      if(id==='g-mcb')for(const p of [back,core,face]){p.position.y=7;p.scale.setScalar(.85);} return face;
    }
    // Автомат в литом корпусе. Скоба рукоятки связана с тремя полюсами.
    function moulded(rating,detail,mark='IEC 60947-2'){
      const x=-107;
      const shell=part('Литой корпус',detail,[-52,-3,-30],x,0,0);
      b.box(shell,0,0,-36,162,212,51,rubber,7);
      const poles=part('Три полюса','Механизм связывает три контактные системы одного автомата.',[-3,44,0],x,0,0);
      for(const dx of [-51,0,51]){
        for(const s of [-1,1]){
          b.box(shell,dx,s*86,4,47,40,36,slate,3);
          b.box(shell,dx,s*89,23,30,31,5,ink,2);
          b.box(shell,dx,s*89,26,24,26,3,brass,1);
          screw(shell,dx,s*88,28,8);
          b.box(poles,dx,s*47,-4,12,46,10,copper,1);
        }
        b.box(poles,dx,0,3,11,57,9,brass,1).rotation.z=-.37;
        b.cyl(poles,dx,0,9,6,6,light,'z');
        for(let i=0;i<6;i++)b.box(poles,dx,33+i*5,6,34,2,14,steel);
      }
      b.cyl(poles,0,0,0,4,142,slate,'x');
      const lid=part('Табличка автомата','Параметры на лицевой панели относятся к этому исполнению аппарата.',[85,-9,72],x,0,0);
      b.box(lid,0,0,26,162,137,24,slate,5);
      b.box(lid,0,3,39,150,108,5,rubber,4);
      for(const s of [-1,1])for(const k of [-1,1])screw(lid,s*70,k*58,39,4);
      b.box(lid,-40,1,44,55,85,5,ink,3);
      b.label(lid,'I',-40,33,47,28,15,paper,red);
      b.label(lid,'O',-40,-33,47,28,15,paper,teal);
      b.box(lid,-40,-4,55,34,24,27,light,4).rotation.x=.3;
      b.box(lid,-40,-11,69,45,19,13,ivory,4);
      b.box(lid,27,8,43,69,69,4,ivory,2);
      b.label(lid,rating,27,22,45.5,64,23,ink,ivory);
      b.label(lid,mark,27,-7,45.5,65,15,ink,ivory);
      b.cyl(lid,47,-39,44,6,6,red,'z');
      return lid;
    }

    if(id==='g-system'){
      const left=folio('Техрегламент','В статье 5 ТР ТС 004/2011 приведены требования к маркировке.',-133,140,'ТР ТС 004/2011',blue,[-40,15,0]);
      row(left,131,'Требования',115,21,blue);
      row(left,92,'Статья 5',105);
      row(left,54,'Маркировка',115);
      const right=folio('Стандарт','Метод проверки описывает условия испытания и ожидаемый результат для автомата.',133,140,'ГОСТ IEC',teal);
      row(right,131,'60898-1',103,23,teal);
      row(right,92,'Испытание',111);
      row(right,54,'Таблица 7',110);
      const face=miniature(0,'C16','Автомат для духовки показан между двумя документами, которые отвечают на разные вопросы.');
      b.label(face,'EAC',0,-42,41.5,29,14,ink,ivory);
      marker(left,92,-38,119,blue);marker(right,92,-38,119);
      b.action('Найти пункты','В статье 5 ищи требования к маркировке, а в таблице 7 стандарта на автомат — условия проверки срабатывания.');
    }
    if(id==='g-read'){
      const lid=moulded('160 А','Для этого автомата номинальный ток равен 160 А.');
      const f=folio('Область применения документа','По разделу 1 ГОСТ IEC 60898-1 в область применения входят автоматы с номинальным током до 125 А включительно.',97,192,'ГОСТ IEC 60898-1');
      row(f,132,'Раздел 1',118);
      row(f,96,'До 125 А',144,31,blue);
      change(f,'Сверка номинала','160 А > 125 А',0,48,6,163,25,slate,paper,red);
      marker(f,96,-48,171,red);
      const lens=group(lid,27,-7,47);
      bezel(lens,0,0,0,70,26,2,2,amber,true);
      slide(lens,0,29,0);
      b.action('Сверить номинал','Номинал 160 А выше предела 125 А. Таблицу этого стандарта к образцу применить нельзя.');
    }
    if(id==='g-switchgear'){
      moulded('400 В','Предельная Icu этого автомата при 400 В составляет 36 кА.','Icu 36 кА');
      const f=folio('Паспорт автомата · 400 В','Рабочая Ics для заявки указана как 50 % от Icu.',103,202,'Паспорт  ·  400 В',teal);
      row(f,129,'Icu     36 кА',156,25);
      row(f,88,'Ics    50 % от Icu',168,22);
      change(f,'Ics     ?','Ics     18 кА',0,46,6,164,26,slate,paper,teal);
      marker(f,129,-83,177);
      b.action('Рассчитать Ics','При 400 В рабочая отключающая способность равна 36 · 0,5 = 18 кА. В заявке нужна именно эта строка.');
    }
    if(id==='g-50571'){
      const hob=part('Нагрузка · плита','Для варочной панели в проекте кухни указан расчётный ток 17 А.',[-41,10,8],-130,0,0);
      b.box(hob,0,-12,-32,145,188,47,steel,6);
      b.box(hob,0,-8,-6,150,185,10,rubber,5);
      b.box(hob,0,-8,0,144,177,4,ink,3);
      const heat=group(hob,0,0,3);
      for(const [x,y,r] of [[-31,39,29],[33,40,22],[-35,-22,23],[28,-21,31]]){
        b.ring(hob,x,y,3,r,.95,steel);
        b.ring(hob,x,y,3,r*.7,.5,slate);
        b.box(hob,x,y,3,7,1,1,steel);
        b.box(hob,x,y,3,1,7,1,steel);
        if(r>25)for(let k=1;k<=5;k++)b.ring(heat,x,y,1,k*4,1.3,0xe76934);
      }
      for(let j=0;j<5;j++)b.cyl(hob,-49+j*12,-74,3,3,1,steel,'z');
      b.label(hob,'17 А',32,-73,3,58,25,paper,ink);
      miniature(-4,'20 А','Номинал аппарата 20 А в примере находится между током нагрузки и допустимым током кабеля.');
      const cable=part('Кабель','Для условий прокладки из проекта допустимый ток кабеля равен 23 А.',[37,19,-28],120,15,0);
      if(!S.finishLead?.(b,cable,'project')){for(let i=0;i<5;i++)b.ring(cable,0,0,-29+i*14,69,7,rubber);
      for(const s of [-1,1])b.box(cable,s*69,0,0,17,21,75,steel,3);
      b.wire(cable,[[0,-69,27],[-44,-67,31],[-63,-46,35],[-55,-22,35],[-18,-9,35]],7,rubber);
      for(let i=0;i<3;i++){
        const y=5-i*14;
        b.wire(cable,[[-18,-9,35],[-1,y,35],[23,y,35]],3,[0x916345,blue,0x68a552][i]);
        b.cyl(cable,31,y,35,1.8,16,copper,'x');}
      }
      const tag=part('Защита от перегрузки','В проекте аппарат с номиналом 20 А проверяют по току нагрузки и допустимому току кабеля.',[28,-12,32],120,-78,0);
      b.box(tag,0,0,0,173,56,95,ivory,5);
      b.label(tag,'Кабель   23 А',0,13,48,150,21,ink,ivory);
      change(tag,'ГОСТ Р 50571','17 ≤ 20 ≤ 23 А',0,-12,48,155,22,slate,ivory,paper,teal);
      b.motion(t=>{heat.visible=t>.3;});
      b.action('Сравнить токи','У плиты расчётный ток 17 А, у автомата номинал 20 А, у кабеля допустимый ток 23 А. Это одно из условий проверки.');
    }
    if(id==='g-mcb'){
      const stand=part('Испытание автомата C16','Ток на стенде равен 1,13 × Iн для контрольной точки из таблицы 7.',[-20,-14,-32],-79,0,0);
      b.box(stand,0,0,-66,245,209,22,slate,7);
      rail(stand,-47,-3,-56,135);
      S.finishRail?.(b,stand,'plinth',0,-99,-8,248,{h:140,color:slate,depth:14})||b.box(stand,0,-99,-8,248,14,140,slate,4);
      miniature(-126,'C16','В начале наблюдения автомат находится в холодном состоянии.');
      // Метка I уже нанесена над рычагом в miniature().
      const clock=part('Таймер','При испытательном токе 1,13 · Iн для этого C16 наблюдение длится 60 минут.',[24,41,20],-13,28,-5);
      b.box(clock,0,0,-15,105,144,74,light,7);
      b.cyl(clock,0,17,24,46,9,rubber,'z');
      b.cyl(clock,0,17,29,41,2,paper,'z');
      for(let i=0;i<12;i++){
        const tick=group(clock,0,17,31);
        tick.rotation.z=i*pi/6;
        b.box(tick,0,34,0,i%3?2:4,7,1,slate);
      }
      const hand=group(clock,0,17,32);
      b.box(hand,0,12,0,3,36,2,red,1);
      b.cyl(clock,0,17,34,4,3,ink,'z');
      b.motion(t=>{hand.rotation.z=-2*pi*t;});
      change(clock,'0 мин','60 мин',0,-46,23,88,26,mint,ink,mint,ink); S.finishPanel?.(b,'clock',{clock});
      b.label(stand,'1,13 × Iн',66,-67,-53,93,30,paper,slate);
      for(const s of [-1,1]){
        b.cyl(stand,-47+s*44,s*75,-48,9,16,ink,'z');
        const loop=s>0?105:-86; b.wire(stand,[[-47+s*44,s*75,-40],[-47+s*45,s>0?93:-82,-18],[-47+s*32,loop,-8],[-47+s*9,loop,-8],[-47,s>0?101:-84,-8],[-47,7+s*80,-8]],3.1,s===1?red:ink);
      }
      const f=folio('Протокол','Результат читают вместе с исходным состоянием, током и временем.',135,145,'Протокол',teal);
      row(f,130,'C16',75,25);row(f,89,'Холодный',119);
      change(f,'Наблюдение','Не отключился',0,48,6,127,21,ink,paper,teal);
      b.action('Показать 60 минут','При 1,13 · Iн автомат C16 из холодного состояния за час не отключился. На стенде время ускорено.');
    }
    if(id==='g-rcd'){
      const railPart=part('Стенд сравнения','У обоих образцов указаны 40 А и 30 мА, но набор защит различается.',[0,-17,-39]);
      rail(railPart,0,0,-60,373);
      S.finishRail?.(b,railPart,'plinth',0,-91,-5,382,{h:123,color:slate,depth:30})||b.box(railPart,0,-91,-5,382,30,123,slate,4);
      for(const s of [-1,1]){
        const av=s===1, x=s*97, name=av?'АВДТ':'ВДТ', c=av?blue:teal;
        const shell=part(name,av?'АВДТ контролирует и утечку, и сверхток.':'Утечка создаёт разность токов, на которую реагирует ВДТ без встроенной защиты от сверхтока.',[s*10,8,-20],x,12,0);
        b.box(shell,0,0,-26,139,175,54,light,5);
        for(const k of [-1,1]){
          b.box(shell,0,k*68,6,140,39,38,ivory,4);
          for(const j of [-1,1])screw(shell,38*j,k*69,26,9);
        }
        const torus=part('Трансформатор '+name,'В кольцевом сердечнике складываются магнитные потоки от токов проводников.',[-12,39,21],x,12,0);
        b.ring(torus,-14,0,12,32,8,slate);
        for(let i=0;i<12;i++){
          const winding=group(torus,-14,0,12);
          winding.rotation.z=.92+i*.12;
          b.ring(winding,32,0,0,9,1.5,copper,'y');
        }
        for(const k of [-1,1])b.wire(torus,[[k*38,50,5],[-14+k*7,16,1],[-14+k*7,0,13],[-14+k*7,-15,27],[k*38,-51,9]],3,k===1?blue:copper);
        if(av)coil(shell,43,-5,15,13,10);
        const lid=part('Рычаг '+name,av?'В примере длительная перегрузка вызывает отключение АВДТ.':'При перегрузке без утечки ВДТ сам по себе линию не отключает.',[s*62,-9,79],x,12,0);
        b.box(lid,0,0,35,140,100,14,ivory,4);
        b.box(lid,0,45,43,134,6,2,c);
        b.label(lid,name,0,28,43,82,21,c,ivory);
        b.label(lid,av?'C40  ·  30 мА':'40 А  ·  30 мА',0,-37,43,122,17,ink,ivory);
        b.box(lid,-21,-4,43,60,43,3,rubber,3);
        const handle=group(lid,-21,-4,45);
        b.box(handle,0,0,9,40,12,20,c,3);
        b.box(handle,0,0,20,54,15,10,c,3);
        b.box(handle,0,0,25,42,2,1,light);
        handle.rotation.x=-.58;
        b.cyl(lid,38,-5,45,14,7,amber,'z');
        b.label(lid,'T',38,-5,49,15,16,ink,amber); S.finishBreaker?.(b,shell,handle,'pair',{face:lid});
        if(av){
          b.motion(t=>{handle.rotation.x=-.58+1.16*t;});
          change(railPart,'И сверхток','Отключился',x,-91,57,151,23,paper,slate,paper,teal);
        }else change(railPart,'Утечка','Не отключился',x,-91,57,151,23,paper,slate,ink,amber);
      }
      b.action('Показать перегрузку','В примере длительной перегрузки без утечки отключился только АВДТ. ВДТ нужна отдельная защита от сверхтока.');
    }
    if(id==='g-ip'){
      // У бака прозрачная передняя стенка. Через неё можно выбрать сам образец.
      function glass(p,x,y,z,w,h,d,c,opacity){
        const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({
          color:c,roughness:.18,transparent:true,opacity,depthWrite:false
        }));
        m.position.set(x,y,z);m.raycast=()=>{};p.add(m);
        return m;
      }
      const tray=part('Стол для струй','Вода из сопла попадает на отдельный образец и стекает в поддон.',[-25,-15,-24],-100,-92,0);
      b.box(tray,0,0,0,222,28,131,slate,6);
      b.box(tray,0,15,0,210,4,123,steel,2);
      for(let j=0;j<12;j++)b.box(tray,-95+j*17,17,1,7,1,99,ink);
      b.label(tray,'IPX5  ·  Струи',0,0,66,182,23,paper,slate);
      b.cyl(tray,46,40,-5,9,47,steel);
      b.cyl(tray,46,21,-5,23,9,slate);
      b.box(tray,46,65,-5,89,6,59,slate,2);
      const nozzle=part('Сопло','Струи действуют на ограниченный участок оболочки, в том числе у стыка крышки.',[-46,27,6],-180,15,13);
      b.cyl(nozzle,0,-58,0,5,64,steel);
      b.cyl(nozzle,0,-85,0,12,9,slate);
      b.cyl(nozzle,0,-15,0,7,23,brass);
      b.cyl(nozzle,0,0,0,12,42,slate,'x');
      for(const x of [-18,-11,11,18])b.cyl(nozzle,x,0,0,13,4,brass,'x');
      b.cyl(nozzle,26,0,0,8,18,brass,'x');
      b.cyl(nozzle,35,0,0,5,2,ink,'x');
      b.wire(nozzle,[[-21,0,0],[-36,-6,-2],[-38,-44,-14],[-30,-73,-41],[4,-88,-53]],5,ink);
      const tank=part('Погружение в бак','При погружении вода окружает образец со всех сторон.',[27,-16,-31],114,0,0);
      b.box(tank,0,-92,0,179,28,140,slate,6);
      b.label(tank,'IPX7  ·  Погружение',0,-92,71,169,22,paper,slate);
      for(const k of [-1,1]){
        glass(tank,0,-10,k*65,164,136,3,0x88cbe0,.12);
        glass(tank,k*82,-10,0,3,136,128,0x84b9d1,.22);
        b.box(tank,0,58,k*65,170,5,5,steel,1);
        b.box(tank,k*82,58,0,5,5,130,steel,1);
        for(const s of [-1,1])b.box(tank,s*82,-10,k*65,5,138,5,steel,1);
      }
      for(let i=0;i<11;i++)b.box(tank,72-(i%2?0:3),-64+11*i,67,i%2?9:15,2,1,slate);
      const bath=glass(tank,0,-20,0,160,116,125,water,.29);
      const surface=group(tank,0,38,0);
      glass(surface,0,0,0,160,2,125,water,.43);
      b.box(surface,0,0,63,160,2,2,water);
      for(const s of [-1,1]){
        b.cyl(tank,s*60,94,-44,3,77,steel);
        b.cyl(tank,s*60,58,-44,6,10,slate);
      }
      b.box(tank,0,133,-44,127,7,9,slate,2);
      b.box(tank,0,133,-21,14,7,49,slate,2);
      const cord=b.cyl(tank,0,129,0,1.8,8,ink);
      const len=cord.scale.y;
      b.motion(t=>{cord.scale.y=len*(8+122*t)/8;cord.position.y=129-61*t;});
      for(const wet of [false,true]){
        const x=wet?114:-54,y=wet?90:11,z=wet?0:-5,side=wet?1:-1;
        const sample=part(wet?'Образец в баке':'Образец для струй',wet?
          'Вторая цифра 7 в IP67 относится к временному погружению в условиях испытания.':
          'Здесь проверяется действие струй, а защита от твёрдых предметов в записи IPX5 не указана.',
          [side*12,4,-21],x,y,z);
        b.box(sample,0,0,-20,83,70,9,ivory,4);
        bezel(sample,0,0,0,83,70,34,6,light);
        for(const k of [-1,1]){
          b.box(sample,k*20,0,-12,21,42,7,slate,2);
          for(const j of [-1,1])screw(sample,k*20,j*11,-8,4);
        }
        if(wet)b.ring(sample,0,36,0,6,2,steel);
        const seal=part(wet?'Уплотнение в баке':'Уплотнение стыка','Рамка проходит по периметру стыка корпуса с крышкой.',[side*31,41,23],x,y,z);
        bezel(seal,0,0,18,81,68,3,4,teal);
        const lid=part(wet?'Крышка IPX7':'Крышка IPX5','В опыте крышка закрыта, в разборе видны её кромка и уплотнение.',[side*81,-19,67],x,y,z);
        b.box(lid,0,0,24,85,72,10,ivory,5);
        b.box(lid,0,0,30,62,43,4,light,2);
        b.label(lid,wet?'IPX7':'IPX5',0,0,33,55,22,ink,light);
        for(const s of [-1,1])for(const k of [-1,1])screw(lid,s*34,k*27,29,3.8);
        if(wet)for(const p of [sample,seal,lid])slide(p,0,-122,0);
      }
      const jet=group(nozzle,36,0,0);
      for(let k=-1;k<=1;k++)b.wire(jet,[[0,k,0],[24,k*1.5-.8,k],[48,k*2-3,1+k*2]],1.65,water);
      const spray=group(jet,48,-3,1);
      for(let i=0;i<17;i++){
        const a=i*2.4,r=10+8*(i%4);
        const bead=new T.Mesh(new T.SphereGeometry(1.7,8,6),new T.MeshStandardMaterial({color:water,roughness:.18}));
        spray.add(bead);
        bead.position.set(-4-i%5*4,Math.cos(a)*r,Math.sin(a)*r);
        bead.scale.y=1.6;
        bead.rotation.z=.5*Math.sin(a);
      }
      for(let i=0;i<4;i++)b.wire(spray,[[0,0,0],[-5,4-i*5,i*6],[-9,-5-i*8,6+i*7],[-13,-32-i*5,7+i*8]],1.1,water);
      const waves=group(surface,0,1,0);
      for(let i=0;i<3;i++)b.ring(waves,0,0,0,40+i*10,.9,0xc0f4ff,'y');
      b.motion(t=>{
        // При разборке убираем струю вместе с брызгами у стыка.
        jet.visible=Math.abs(nozzle.parent.position.x)<.1;
        spray.scale.setScalar(.72+.28*t);
        spray.rotation.x=.28*Math.sin(t*pi);
        const submerged=Math.min(1,Math.max(0,(122*t-16)/65));
        bath.scale.y=1+submerged*8/116;
        bath.position.y=-20+submerged*4;
        surface.position.y=38+submerged*8;
        waves.visible=submerged>0;waves.scale.setScalar(.8+.2*submerged);
      });
      b.action('Сравнить испытания','Слева вода бьёт в стык, справа образец опускается под воду. Одна маркировка IP67 не подтверждает защиту от струй.');
    }
    if(id==='g-spd'){
      const base=part('Основание УЗИП','Паспорт указывает пару выводов L–N, к которой относятся оба напряжения.',[-61,0,-38],-101,0,0);
      b.box(base,0,0,-38,119,212,53,ivory,6);
      rail(base,0,-4,-70,195);
      for(const s of [-1,1]){
        b.box(base,0,s*84,-1,118,43,69,light,4);
        b.box(base,0,s*84,32,113,36,6,ivory,2);
        b.box(base,0,s*105,1,33,3,23,ink);
        screw(base,0,s*84,36,11);
        b.label(base,s===1?'L':'N',-36,s*84,36,24,24,ink,ivory);
        b.box(base,0,s*59,1,20,11,17,brass,2);
        b.box(base,s*54,0,3,8,122,28,ivory,2);
      }
      const core=part('Варистор','При импульсе проводимость варистора резко возрастает, но напряжение между выводами сохраняется.',[-6,21,15],-101,0,0);
      b.cyl(core,0,0,9,43,22,blue,'z');
      for(const s of [-1,1]){
        b.cyl(core,0,0,9+s*12,32,3,brass,'z');
        b.wire(core,[[0,0,9+s*14],[0,s*39,9+s*14],[0,s*51,4],[0,s*60,2]],4,copper);
      }
      const cover=part('Кожух модуля','Под кожухом находится варистор, через который проходит импульсный ток между L и N.',[90,-9,77],-101,0,0);
      bezel(cover,0,0,22,99,124,39,4,0xb34936);
      b.box(cover,0,0,45,99,124,10,0xc55b42,5);
      b.box(cover,0,36,51,43,16,3,ink,2);
      b.box(cover,0,36,53,33,9,2,0x6ec586,1);
      b.label(cover,'УЗИП',0,7,51,79,26,paper,0xc55b42);
      b.label(cover,'II  ·  L–N',0,-20,51,79,21,ink,ivory);
      for(let j=0;j<3;j++)b.box(cover,0,-40-5*j,51,66,2,2,0x8e3727);
      const f=folio('Паспорт УЗИП · L–N','В этом примере длительное Uc равно 275 В, уровень защиты Up равен 1,4 кВ, а номинальный разрядный ток In — 15 кА.',100,207,'Паспорт  ·  L–N',teal);
      row(f,136,'Длительное',164,19,slate);row(f,107,'Uc   275 В',168,27);
      row(f,75,'Уровень защиты',168,18,slate);row(f,46,'Up   1,4 кВ',168,27);
      marker(f,107,-61,177);
      // В режиме действия сдвигается кожух, открывая диск и токоведущие полосы.
      slide(cover,-68,0,29);
      const path=group(core);
      b.wire(path,[[0,59,3],[0,40,25],[0,0,25],[0,-40,25],[0,-58,3]],3,amber);
      b.ring(path,0,0,23,38,2,amber);
      b.motion(t=>{path.visible=t>.51;});
      b.action('Показать импульс','Выделен путь L–N через варистор. В этой выписке Up равен 1,4 кВ. Значение Uc 275 В относится к длительной работе.');
    }
    if(id==='g-boards'){
      const shell=part('Щит № 12','Номер на корпусе связывает собранный экземпляр с его приёмо-сдаточным протоколом.',[-34,0,-44],-87,0,0);
      S.finishRail?.(b,shell,'case',0,0,0,245,{h:212,back:-58.5,seat:-45.5,front:30.5,lip:8,color:light,wall:ivory})||b.box(shell,0,0,-52,245,212,13,light,5);
      if(!S.finishRail)bezel(shell,0,0,-9,245,212,79,8,ivory);
      rail(shell,0,6,-34,218);
      for(const s of [-1,1]){
        b.box(shell,0,s*80,-32,211,20,25,steel,3);
        for(let i=0;i<10;i++)b.box(shell,-90+i*20,s*80,-19,7,11,2,slate);
      }
      const devices=part('Контакторы и реле','Два контактора и три реле в этом примере теряют вместе 2 · 3 + 3 · 2 = 12 Вт.',[-6,66,18],-87,5,0);
      for(let i=0;i<5;i++){
        const contactor=i<2,x=i*39-78;
        b.box(devices,x,0,-3,38,102,43,ivory,2);
        b.box(devices,x,0,24,37,62,20,light,2);
        b.box(devices,x,0,36,34,53,5,contactor?slate:ivory,2);
        for(const s of [-1,1]){
          screw(devices,x,s*40,19,5);
          b.wire(devices,[[x,s*46,-2],[x,s*57,-3],[x+5,s*66,-21]],2.4,s===1?blue:ink);
        }
        if(contactor){
          b.box(devices,x,8,39,18,14,2,ink);
          b.box(devices,x,8,41,12,8,3,teal);
        }else{
          b.cyl(devices,x,9,40,9,4,blue,'z');
          b.box(devices,x,9,42,2,13,1,ivory).rotation.z=.6;
        }
        b.label(devices,contactor?'3 Вт':'2 Вт',x,-13,39,32,14,contactor?paper:ink,contactor?slate:ivory);
        const heat=group(devices,x,2,45);
        bezel(heat,0,0,0,36,56,2,3,contactor?0xe76b34:amber);
        b.motion(t=>{heat.visible=t>.22+i*.12;});
      }
      const panel=part('Лицевая панель','За ней видны аппараты и пространство, через которое отводится тепло.',[43,-6,86],-87,0,0);
      bezel(panel,0,0,33,231,198,7,12,light);
      for(const s of [-1,1]){
        b.box(panel,0,5+s*61,33,208,55,7,ivory,2);
        for(const k of [-1,1])screw(panel,k*104,s*89,37,4);
      }
      b.label(panel,'Щит № 12',0,66,37,121,25,ink,ivory);
      change(panel,'Потери мощности','Потери    12 Вт',0,-57,37,166,22,slate,ivory,ink,amber);
      const f=folio('Проверка щита','Нагрев сборки оценивают при проверке конструкции, а приёмо-сдаточный протокол относится к экземпляру № 12.',121,165,'Досье  ·  № 12',teal);
      row(f,132,'Конструкция',138,19,teal);row(f,105,'Нагрев сборки',136,19);
      row(f,73,'Экземпляр',130,19,blue);row(f,46,'Протокол № 12',139,19);
      marker(f,46,59,146,teal);
      b.action('Сложить потери','Потери равны 2 · 3 + 3 · 2 = 12 Вт. Для оценки нагрева нужно учитывать отвод тепла. Проверка экземпляра идёт отдельно.');
    }
    if(id==='g-cables'){
      const frame=part('Барабан','На барабане образец длиной 50 м, в протоколе указано сопротивление одной жилы.',[-53,8,-33],-101,-2,-9);
      b.cyl(frame,0,0,-47,104,10,0xb88b57,'z');
      b.cyl(frame,0,0,0,63,92,0x956335,'z');
      const winding=part('Одна жила · 50 м','В примере сопротивление медной жилы измерено при 20 °C.',[-5,32,4],-101,-2,-9);
      if(!S.finishLead?.(b,winding,'reel')){for(let j=0;j<7;j++)b.ring(winding,0,0,-36+12*j,86,6,rubber);
      for(const r of [69,79])b.ring(winding,0,0,36,r,5,ink);}
      const flange=part('Щека барабана','Метка длины позволяет привести результат измерения к одному километру.',[57,-21,87],-101,-2,40);
      b.cyl(flange,0,0,0,104,12,0xe2bc81,'z');
      b.ring(flange,0,0,6,99,2,0xb88b57);
      b.cyl(flange,0,0,7,24,5,slate,'z');
      b.cyl(flange,0,0,10,15,2,ink,'z');
      for(let j=0;j<8;j++)screw(flange,75*Math.cos(j*pi/4),75*Math.sin(j*pi/4),7,4.5);
      b.label(flange,'50 м',0,47,7,76,27,ink,paper);
      b.label(flange,'Cu  ·  2,5 мм²',0,-43,7,94,21,ink,paper);
      if(!S.finishLead)b.wire(winding,[[81,32,28],[81,55,38],[87,68,60],[102,72,78]],6,rubber);
      if(!S.finishLead)b.cyl(winding,109,72,78,4,16,blue,'x');
      if(!S.finishLead)b.cyl(winding,131,72,78,2.4,29,copper,'x');
      const meter=part('Омметр','Протокол даёт 0,39 Ом при 20 °C, а для сравнения нужна величина в Ом/км.',[43,-5,2],110,-32,0);
      b.box(meter,0,0,0,172,148,105,slate,8);
      b.box(meter,0,0,52,161,137,9,light,5);
      b.box(meter,0,21,57,145,73,4,ink,4);
      b.label(meter,'0,39 Ом',0,32,60,130,35,mint,ink);
      b.label(meter,'20 °C',0,0,60,85,21,paper,ink);
      b.label(meter,'HOLD',-46,0,60.1,32,12,0xe9bf78,ink);
      b.label(meter,'Ω',47,0,60.1,20,14,paper,ink);
      b.label(meter,'COM',-54,-64,57,29,10,ink,light);
      b.label(meter,'Ω',-23,-64,57,17,10,ink,light);
      for(let i=0;i<2;i++){
        b.cyl(meter,-54+31*i,-42,60,12,8,i?red:ink,'z');
        b.cyl(meter,-54+31*i,-42,64,5,3,brass,'z');
      }
      const dial=group(meter,40,-41,63);
      b.cyl(dial,0,0,0,19,15,slate,'z');
      b.box(dial,0,9,8,3,14,1,ivory); S.finishPanel?.(b,'resistance',{meter,dial});
      // При пересчёте на километр меняется протокол. Омметр остаётся в том же режиме.
      const ticket=part('Протокол','При той же температуре пересчёт даёт 0,39 · 1000 / 50 = 7,8 Ом/км.',[31,33,-7],134,76,-26);
      b.box(ticket,0,0,0,133,77,3,paper,1); S.paperFinish?.(b,ticket,'ticket');
      b.cyl(meter,24,76,-26,5,142,ink,'x');
      b.cyl(meter,24,79,-22,3,136,steel,'x');
      b.label(ticket,'При 20 °C',0,20,3,121,20,ink,paper);
      change(ticket,'50 м','7,8 Ом/км',0,-10,3,118,27,slate,paper,teal);
      b.action('Привести к 1 км','Для той же жилы при 20 °C получаем 0,39 · 1000 / 50 = 7,8 Ом/км. На дисплее осталось исходное измерение.');
    }
    if(id==='g-quality'){
      const body=part('Регистратор','В журнале прибора сохраняются изменения напряжения в точке поставки.',[-42,0,-36],-71,-9,-9);
      b.box(body,0,0,-6,273,184,102,slate,12);
      for(const s of [-1,1]){
        b.box(body,s*119,0,-3,31,194,108,rubber,8);
        for(let j=0;j<4;j++)b.box(body,s*136,32-j*20,-8,5,8,68,ink,2);
        b.cyl(body,s*76,95,-5,13,16,ink);
        b.cyl(body,s*76,106,-5,9,10,s===1?red:steel);
        b.cyl(body,s*76,112,-5,5,3,rubber);
      }
      const card=part('Плата записи','Регистратор собирает данные за весь интервал наблюдения.',[-8,83,12],-71,-9,40);
      b.box(card,0,0,0,201,156,6,teal,3);
      for(let j=0;j<3;j++){
        b.box(card,-62+j*62,21,5,39,39,7,ink,2);
        for(let i=0;i<6;i++)b.box(card,-77+i*6+j*62,48,4,2,18,2,brass);
        b.cyl(card,-62+j*62,-42,10,13,14,steel,'z');
      }
      const screen=part('Один интервал наблюдения','График показывает изменения за 10 минут, одно показание не описывает весь отрезок.',[35,0,86],-71,-9,51);
      b.box(screen,0,0,0,262,173,15,light,7);
      b.box(screen,-25,0,9,197,143,6,ink,5);
      b.label(screen,'Напряжение',-25,51,13,163,25,paper,ink);
      for(let j=0;j<=10;j++)b.box(screen,-109+j*16.8,2,13,1,71,.5,slate);
      for(let j=0;j<4;j++)b.box(screen,-25,32-j*21,13,169,1,.5,slate);
      const chart=[[-109,-18],[-88,0],[-59,-10],[-24,29],[-4,6],[22,11],[59,-12]];
      for(let i=1;i<chart.length;i++){
        const [x0,y0]=chart[i-1],[x1,y1]=chart[i];
        b.box(screen,(x0+x1)/2,(y0+y1)/2,14,Math.hypot(x1-x0,y1-y0)+.7,3,1,mint).rotation.z=Math.atan2(y1-y0,x1-x0);
      }
      const cursor=group(screen,-109,0,15);
      b.box(cursor,0,1,0,2,70,2,amber);
      b.box(cursor,0,-33,0,7,7,2,amber).rotation.z=pi/4;
      slide(cursor,168,0,0); S.paperFinish?.(b,screen,'trace',{chart,cursor});
      b.label(screen,'10 минут',-25,-52,13,122,22,paper,ink);
      for(let j=0;j<3;j++)b.box(screen,97,51-j*22,10,26,13,8,j===0?teal:slate,3);
      b.cyl(screen,97,-40,14,22,17,slate,'z');
      b.box(screen,97,-28,23,4,13,2,light).rotation.z=-.42;
      const printer=part('Журнал напряжения','Во вторник среднее за 10 минут составило 248 В при базе 230 В.',[32,-8,15],141,-46,-6);
      b.box(printer,0,0,0,139,120,112,light,8);
      b.box(printer,0,5,56,131,86,8,slate,3);
      b.label(printer,'Журнал',0,20,61,106,23,paper,slate);
      b.label(printer,'База 230 В',0,-11,61,112,22,paper,slate);
      b.box(printer,0,60,8,118,4,15,ink,2);
      const slip=group(printer,0,27,8);
      b.box(slip,0,0,0,109,128,2,paper);
      b.label(slip,'Вт  ·  10 мин',0,48,1.5,102,21,ink,paper);
      b.label(slip,'Среднее',0,18,1.5,101,21,teal,paper);
      b.label(slip,'248 В',0,-14,1.5,104,30,ink,paper);
      b.box(slip,0,-39,1.5,86,1,1,steel);
      slide(slip,0,92,0); S.paperFinish?.(b,slip,'receipt',{printer});
      b.action('Записать интервал','В журнал попало среднее за 10 минут во вторник — 248 В. Для оценки за неделю нужны остальные интервалы.');
    }
    if(id==='g-safety'){
      const body=part('Бытовой прибор','В акте U прикосновения между корпусом и опорной поверхностью составляет 1,7 В.',[-35,-6,-45],-111,0,0);
      b.box(body,0,0,-5,168,200,133,light,7);
      b.box(body,0,100,-4,173,10,137,ivory,3);
      for(const s of [-1,1]){
        b.box(body,s*67,-101,0,20,10,113,rubber,2);
        for(let i=0;i<3;i++)b.box(body,84,-10,28-i*32,3,125,13,steel,1);
      }
      b.box(body,0,0,61,167,196,7,ivory,3);
      b.box(body,0,78,66,163,37,5,light,2);
      b.box(body,-51,78,70,51,27,5,ivory,2);
      b.box(body,-51,81,73,36,6,2,slate,1);
      b.cyl(body,0,78,71,15,9,steel,'z');
      b.box(body,0,86,76,3,10,1,slate);
      b.box(body,49,78,70,47,19,3,ink,2);
      for(let j=0;j<3;j++)b.cyl(body,35+13*j,78,72,3,2,slate,'z');
      b.box(body,0,-81,65,161,1,1,steel);
      b.cyl(body,57,-89,65,7,2,steel,'z');
      const drum=part('Барабан','В акте указано напряжение между корпусом и опорной поверхностью, для барабана отдельного измерения нет.',[13,10,24],-111,-10,66);
      b.cyl(drum,0,0,0,61,7,rubber,'z');
      b.cyl(drum,0,0,4,53,4,steel,'z');
      for(const r of [21,34,47])for(let i=0;i<12;i++){
        const a=i*pi/6+r*.1;
        b.cyl(drum,r*Math.cos(a),r*Math.sin(a),6,2.4,1,slate,'z');
      }
      b.ring(drum,0,0,7,52,5,slate);
      const port=part('Люк','По внешнему виду прибора нельзя определить ток прикосновения, его значение приведено в акте.',[-48,8,85],-111,-10,79);
      b.ring(port,0,0,1,55,10,light);
      b.ring(port,0,0,4,46,6,ink);
      b.cyl(port,0,0,2,42,6,0x365364,'z');
      b.ring(port,0,0,6,36,1.5,0x678796);
      b.box(port,53,0,10,13,34,8,slate,3);
      b.wire(port,[[-28,8,6],[-21,20,6],[-8,26,6]],2,steel);
      const f=folio('Акт · нормальный режим','Ток прикосновения 0,6 мА указан для бытовой установки до 1 кВ при 50 Гц и пути от кисти к ступням.',102,207,'Акт  ·  50 Гц',blue);
      row(f,136,'Нормальный режим',172,19,slate);
      row(f,110,'U прикосновения',166,18);
      change(f,'1,7 В','1,7 В < 2 В',0,88,6,165,23,teal,paper,teal);
      row(f,62,'Ток прикосновения',169,18);
      change(f,'0,6 мА','0,6 мА > 0,5 мА',0,39,6,168,23,ink,paper,red);
      marker(f,88,-49,179,red);
      b.action('Сверить обе строки','В этом акте 1,7 В ниже предела 2 В, но ток 0,6 мА превышает 0,5 мА. Напряжения для вывода о безопасности недостаточно.');
    }
  }
  for(const id of ['g-system','g-read','g-50571','g-mcb','g-rcd','g-boards','g-cables',
    'g-switchgear','g-ip','g-quality','g-spd','g-safety'])(S.simExhibits||={})[id]=build;
})();
