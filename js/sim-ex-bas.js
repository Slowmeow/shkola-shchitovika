/* Разборные экспонаты к первым 25 рисункам sim-atlas.
   Масштабы учебные. Механика и подсветка не меняют схему симулятора. */
(function(){
  'use strict';
  const S=window.SHK, pi=Math.PI;
  const ink=0x20323d, rubber=0x303d48, slate=0x50687a, steel=0x9caeb8, tin=0xd4dcde,
    porcelain=0xf0f0e9, paper=0xfff9e9, brass=0xdbaa56, cu=0xcd753e, blue=0x246cc4,
    green=0x268452, yellow=0xf3cb43, red=0xc94035, amber=0xf29a36, teal=0x167f84,
    lcd=0x143439, mint=0x90f4d0, warm=0xffcd65;
  const ids=['danger','first-aid','five-rules','tools-safety','groups','ohm','power','ac','three',
    'three-troubles','cosfi','series-parallel','connection','earth','pen','ground','equip',
    'cables','cross','crimp','connections','laying','din','mcb','mcb-curves'];

  function build(b,id){
    const T=b.T, part=(...a)=>b.part(...a), box=(...a)=>b.box(...a), cyl=(...a)=>b.cyl(...a),
      ring=(...a)=>b.ring(...a), wire=(...a)=>b.wire(...a), label=(...a)=>b.label(...a);
    const steps=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
    const at=(p,x=0,y=0,z=0)=>{const a=new T.Group();p.add(a);a.position.set(x,y,z);return a;};
    function round(p,x,y,z,rx,ry,rz,c){
      const o=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:c,roughness:.48}));
      o.position.set(x,y,z);o.scale.set(rx,ry,rz);p.add(o);return o;
    }
    function rod(p,a,d,r,c){
      const v=new T.Vector3(...a), w=new T.Vector3(...d), m=v.clone().lerp(w,.5);
      const o=cyl(p,m.x,m.y,m.z,r,v.distanceTo(w),c);
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());
      return o;
    }
    function bolt(p,x,y,z,r=5){ if(S.fastener)return S.fastener(b,p,x,y,z,r,'bas');
      cyl(p,x,y,z,r*1.28,r*.44,slate,'z');
      cyl(p,x,y,z+r*.4,r,r*.65,tin,'z');
      for(const a of [.65,.65+pi/2])box(p,x,y,z+r*.74,r*1.57,r*.27,.54,ink).rotation.z=a;
    }
    function knob(p,x,y,z,r){
      cyl(p,x,y,z,r+3,4,steel,'z');
      const g=at(p,x,y,z+6);
      cyl(g,0,0,0,r,13,rubber,'z');cyl(g,0,0,7,r*.83,2,slate,'z');
      box(g,0,r*.58,8.5,3,r*.63,1,paper);
      return g;
    }
    function screen(p,x,y,z,w,h,txt){
      box(p,x,y,z,w+8,h+8,6,ink,3);
      return label(p,txt,x,y,z+3.4,w,h,mint,lcd);
    }
    function change(p,x,y,z,w,h,one,two,ink1=mint,bg=lcd,ink2=ink1){
      const first=label(p,one,x,y,z,w,h,ink1,bg),last=label(p,two,x,y,z,w,h,ink2,bg);
      last.visible=false;
      b.motion(t=>{first.visible=t<.5;last.visible=t>=.5;});
    }
    function reveal(o,delay=0){
      o.visible=false;
      b.motion(t=>{o.visible=t>delay;o.scale.setScalar(Math.max(.001,(t-delay)/(1-delay)));});
    }
    // Отдельная накладка на макете показывает путь или изменение состояния.
    function trace(p,pts,r=3,c=warm,delay=0){
      const mark=wire(p,pts,r,c);mark.visible=false;
      b.motion(t=>{mark.visible=t>delay;});
    }
    function plate(p,x,y,z,w,h,c=porcelain){
      if(id==='din'&&S.finishRail)S.finishRail(b,p,'case',x,y,0,413,{h:223,back:-57.5,front:34.5,seat:-44.5,lip:9,color:c,wall:tin});else if(w>360&&z<0&&id!=='laying'&&S.finishRail)S.finishRail(b,p,'panel',x,y,z,w,{h,depth:13,color:c});else box(p,x,y,z,w,h,13,c,5);
      for(const i of [-1,1])for(const j of [-1,1])bolt(p,x+i*(w/2-11),y+j*(h/2-11),z+7,3.8);
    }
    function post(p,x,y,z,r,c){
      cyl(p,x,y,z,r+2,7,rubber,'z');cyl(p,x,y,z+6,r,10,c,'z');
      ring(p,x,y,z+11,r*.6,1.8,brass);cyl(p,x,y,z+11,r*.45,1.5,ink,'z');
    }
    function base(p,w,y,d=125){
      if(S.finishRail)S.finishRail(b,p,'bench',0,y,0,w,{h:d,color:slate,inlay:tin});else{box(p,0,y,0,w,13,d,slate,5);box(p,0,y+7,0,w-4,3,d-4,tin,1);}
      for(const x of [-1,1])for(const z of [-1,1])cyl(p,x*(w/2-23),y-8,z*(d/2-17),10,6,rubber);
    }
    function ribbed(p,x,y,z,r,h,c){
      cyl(p,x,y,z,r*.8,h,c);
      steps(5,i=>cyl(p,x,y+h*(i-2)/6,z,r,h*.09,c));
    }
    function insulator(p,x,y,z){
      ribbed(p,x,y,z,10,26,0x864e3b);cyl(p,x,y+14,z,5,9,brass);
    }
    function warning(p,x,y,z,w=78){
      box(p,x,y,z,w,31,5,porcelain,2);
      label(p,'СТОП',x,y,z+2.8,w-5,26,paper,red);
    }

    // Учебный манекен с шарнирами. Руки и ноги следуют за корпусом при разборке.
    function mannequin(p,c,vest=false){
      const suit=vest?amber:c;
      box(p,0,21,0,54,67,31,suit,12);round(p,0,-12,0,26,16,15,c);
      cyl(p,0,59,0,10,20,steel);round(p,0,83,0,20,25,19,porcelain);
      round(p,0,96,0,23,16,22,yellow);box(p,0,92,6,47,5,44,yellow,2);
      round(p,0,82,17,15,7,5,slate);
      box(p,0,-1,0,55,7,32,ink,3);box(p,0,-1,17,12,7,2,tin);
      if(vest)for(const y of [10,34])box(p,0,y,0,55,6,32,paper,3);
      for(const s of [-1,1]){
        const a=[s*25,43,0], e=[s*61,25,5], h=[s*102,40,9];
        rod(p,a,e,11,c);rod(p,e,h,9,c);
        round(p,...a,12,12,12,c);round(p,...e,10,10,10,slate);
        round(p,...h,13,9,10,porcelain);
        const k=[s*25,-60,2],f=[s*36,-105,2];
        rod(p,[s*14,-15,0],k,13,c);rod(p,k,f,11,c);
        round(p,...k,12,12,12,slate);box(p,s*36,-109,10,26,19,42,ink,7);
      }
    }
    if(id==='danger'){
      const model=part('Манекен','При касании двух точек с разными потенциалами ток может пройти через грудную клетку.',[0,30,39]);
      mannequin(model,teal);
      const panel=part('Повреждённый шкаф','На макете опасная точка слева находится у левой руки.',[-54,0,-14]);
      box(panel,-156,-10,-6,82,217,72,slate,6);plate(panel,-156,-8,32,78,208,tin);
      steps(5,i=>box(panel,-156,-61+i*8,40,50,4,2,slate));
      box(panel,-126,40,32,18,44,22,rubber,4);
      wire(panel,[[-126,40,41],[-116,48,35],[-112,40,10]],5,cu);
      box(panel,-156,-10,-39,76,210,14,ink,3);
      for(const x of [-195,-117]){
        for(const y of [-83,71]){
          cyl(panel,x,y,26,2.7,26,steel);
          for(const d of [-7,6])cyl(panel,x,y+d,26,3.3,1.91,tin);
        }
      }
      for(const x of [-189,-123])for(const y of [-92,82])box(panel,x,y,-45,10,52,5,steel,2);
      label(panel,'!',-156,68,40,33,32,ink,yellow);
      box(panel,-176,0,40,13,39,4,slate,2);
      box(panel,-176,0,42,8,35,3,ink,1);
      cyl(panel,-176,-11,45,3.51,7,tin,'z');box(panel,-176,-11,49,1.1,4.5,.4,ink);
      box(panel,-176,7,47,5,18,8,tin,1.7);
      box(panel,-156,92,39.4,32,6,1,slate);
      for(let j=0;j<5;j++)box(panel,-156,-59+j*8,41,52,1.4,4,tin,.41);
      const pipe=part('Металлическая труба','Вторая рука касается трубы с другим потенциалом.',[55,0,-4]);
      cyl(pipe,134,-13,8,19,211,steel);
      for(const y of [-97,40,85])cyl(pipe,134,y,8,23,16,tin);
      cyl(pipe,134,-113,8,35,11,slate);
      cyl(pipe,134,-106,8,27,3,steel);
      cyl(pipe,134,92.9,8,17,1.8,ink);
      ring(pipe,134,94,8,17.1,1.61,tin,'y');
      for(const y of [-97,40,85]){
        for(const off of [-6.9,6.9])ring(pipe,134,y+off,8,22.94,1.44,slate,'y');
        box(pipe,157,y,8,9,13,13,steel,2);
        cyl(pipe,157,y,16,4.62,6,tin,'z');
        box(pipe,157,y,19,6,1,.28,ink);
      }
      steps(6,i=>{const a=i*pi/3;cyl(pipe,134+31*Math.cos(a),-106,8+31*Math.sin(a),2.88,3.56,tin);});
      const stop=part('Граница опыта','Опасность есть даже при погасшем свете, поэтому остановись и не касайся оборудования.',[0,0,65]);
      base(stop,408,-127);warning(stop,0,-84,57,94);
      const path=[[-112,40,11],[-100,41,20],[-61,25,17],[-23,42,16],[0,31,19],[24,42,16],[61,25,17],[100,41,20],[114,40,14]];
      // На корпусе нет настоящего соединителя. Контакт двух точек и путь тока
      // показаны поверх макета только в режиме наблюдения.
      const current=wire(model,path,2.78,red);
      current.material.emissive.setHex(0xf64e19);current.material.emissiveIntensity=.33;
      const touches=[[-112,40,11],[114,40,14]].map(([x,y,z])=>ring(model,x,y,z+6,10,1.71,warm));
      b.motion(t=>{
        current.visible=t>.24;
        for(const a of touches){a.visible=t>.08;a.scale.setScalar(1+Math.sin(pi*t)*.26);}
      });
      b.action('Показать опасный путь','Красная линия отмечает возможный путь тока от руки к руке. Остановись, не касайся оборудования.');
      return;
    }
    if(id==='first-aid'){
      const gate=part('Ворота № 2','Номер ворот помогает указать место происшествия.',[-18,15,-52]);
      box(gate,-85,-103,-1,250,12,170,steel,4);
      for(const x of [-197,26])box(gate,x,-5,-69,17,184,20,slate,3);
      for(const y of [-64,54])box(gate,-86,y,-68,223,10,10,ink,2);
      steps(12,i=>box(gate,-182+i*17.5,-5,-68,6,153,6,slate));
      label(gate,'Ворота № 2',-86,51,-60,151,35,paper,blue);
      const person=part('Пострадавший','У ворот лежит один человек, рядом виден оборванный провод.',[-36,0,58]);
      const lying=at(person,-88,-78,9);lying.rotation.z=pi/2;lying.rotation.x=-pi/2;
      lying.scale.setScalar(.78);mannequin(lying,blue);
      const cable=part('Оборванный провод','Пока сохраняется опасность, приближение к проводу и пострадавшему опасно.',[-52,22,4]);
      wire(cable,[[-185,95,-45],[-169,3,-39],[-158,-50,17],[-136,-90,56],[-68,-90,66]],7,rubber);
      for(let i=-1;i<=1;i++)rod(cable,[-70,-90+i*3,66],[-39,-86+i*7,62+i*6],2,cu);
      const rescuer=part('Очевидец','Очевидец остаётся за границей опасной зоны и сообщает в 112 только то, что видит.',[55,0,-25]);
      box(rescuer,134,-103,0,151,12,170,tin,3);
      const man=at(rescuer,138,-10,0);man.scale.setScalar(.73);man.rotation.y=-.83;mannequin(man,slate,true);
      const fence=part('Опасная зона','Остановись за границей зоны и предупреди окружающих.',[0,6,63]);
      for(const z of [-62,62]){
        cyl(fence,48,-92,z,18,12,ink);cyl(fence,48,-39,z,5,99,yellow);
        for(const y of [-70,-38,-6])cyl(fence,48,y,z,5.3,15,ink);
      }
      box(fence,48,-12,0,4,21,126,red,2);warning(fence,48,4,70);
      const phone=at(rescuer,148,74,40);
      box(phone,0,0,0,60,78,9,ink,5);label(phone,'112',0,0,5,52,43,paper,teal);reveal(phone);
      b.action('Остановиться','Остаёшься за границей. Для учебного звонка в 112 известны ворота № 2, один пострадавший и оборванный провод.');
      return;
    }
    if(id==='five-rules'){
      const panel=part('Щит','У одного участка щита есть два возможных источника питания.',[0,0,-58]);
      plate(panel,0,0,-40,384,252,tin);base(panel,388,-132);
      const bus=part('Рабочее место','Связь с резервным источником сохранилась, поэтому работу начинать нельзя.',[0,-22,58]);
      S.finishBus?.(b,bus,'feed',0,-37,0)||box(bus,0,-37,0,238,23,17,cu,4);
      for(const x of [-96,-45,0,45,96])bolt(bus,x,-37,10,7);
      box(bus,0,-81,-7,185,52,32,slate,5);label(bus,'Рабочее место',0,-81,10,165,32,paper,ink);
      cyl(bus,0,-53,0,6,23,cu);
      for(const s of [-1,1]){
        const g=s<0?part('Основной ввод','В журнале отмечено отключение сети, здесь контакт разомкнут.',[-47,25,8]):
          part('Резервный ввод','Замкнутый контакт сохраняет второй путь питания к шине.',[47,25,8]);
        const x=s*97;
        box(g,x,47,-17,114,129,31,porcelain,6);
        label(g,s<0?'Сеть':'Резерв',x,91,0,100,28,ink,porcelain);
        for(const j of [-1,1]){
          cyl(g,x,42+j*27,6,11,18,brass,'z');bolt(g,x,42+j*27,17,6);
        }
        rod(g,[x,15,12],[x+(s<0?-36:0),s<0?54:69,12],6,cu);
        cyl(g,x,-10,0,6,49,cu);
        if(s>0)trace(g,[[x,69,24],[x,15,24],[x,-35,21],[0,-37,21],[0,-55,19]],4,red);
      }
      const flag=at(bus,0,18,33);warning(flag,0,0,0);reveal(flag);
      b.action('Найти второй ввод','У резерва контакт замкнут. На рабочем месте возможна подача напряжения. Стоп.');
      return;
    }
    if(id==='tools-safety'){
      const cord=part('Соединительный шнур','Гибкий шнур связывает обе части двухполюсного указателя.',[0,-30,-24]);
      wire(cord,[[-70,-61,0],[-69,-100,1],[-45,-119,5],[0,-125,8],[45,-119,5],[69,-100,1],[70,-61,0]],5,rubber);
      for(const s of [-1,1]){
        const g=s<0?part('Второй щуп','Вторая точка нужна для сравнения потенциалов.',[-53,9,0]):
          part('Указатель с подсветкой','Указатель показывает ступени разности потенциалов. Это условная иллюстрация на записи.',[53,9,0]);
        const x=s*70,r=s<0?17.5:33,front=s<0?17:19;
        box(g,x,-6,0,r*2,139,front*2,ink,11);
        box(g,x,0,0,r*2-4,120,front*2+2,red,9);
        box(g,x,57,0,r*2+25,9,54,rubber,4);
        box(g,x,62,0,r*2+21,6,48,red,2.88);
        cyl(g,x,81,0,9,39,rubber);cyl(g,x,102,0,6.81,10,ink);
        for(let i=0;i<3;i++)cyl(g,x,69+5*i,0,10.6,2.1,slate);
        cyl(g,x,113,0,4.13,13,brass);cyl(g,x,124,0,3.96,12,tin);
        cyl(g,x,131,0,2.35,6,tin);
        ribbed(g,x,-76,0,8.35,24,rubber);
        if(s<0){
          box(g,x,-7,11,25,116,17,rubber,7);
          steps(10,i=>box(g,x,-49+i*9.5,20,20.8,4,3.14,ink,1.4));
          box(g,x,-56,20,19,2.3,3,red,1);
          box(g,x,40,20,19,2.3,3,red,1);
        }else{
          box(g,x,1,20,54,104,8,ink,3.7);
          const bands=[690,400,230,120,50,24,12];
          bands.forEach((value,i)=>{
            const y=43-i*11.8;
            label(g,String(value),x+6,y,24.48,24,11.44,paper,ink);
            cyl(g,x-14,y,24.4,4.24,2.5,slate,'z');
            const dot=cyl(g,x-14,y,25.9,3.01,1.33,value>=50?0xff654b:warm,'z');
            dot.material.emissive.setHex(value>=50?0xef4022:0xffae33);
            dot.material.emissiveIntensity=.64;
            b.motion(t=>{dot.visible=t>.40&&value<=230;});
          });
          label(g,'V  AC',x,-40,24.38,34,11.41,tin,ink);
          for(const side of [-1,1])steps(6,i=>box(g,x+side*31.4,-35+i*13,1,6.22,5,25,rubber,2));
        }
      }
      b.action('Показать индикацию','Лампа погасла, а на записи горят ступени до 230 В. По свету нельзя судить об отсутствии напряжения.');
      return;
    }
    if(id==='groups'){
      const file=part('Личное дело','В личном деле хранятся разные сведения о сотруднике.',[-28,0,-36]);
      box(file,-15,0,-12,303,226,23,teal,7);
      box(file,-76,112,-14,149,27,15,teal,6);
      for(let i=0;i<4;i++)box(file,-11+i,2-i,1+i*2,267,204,1.5,porcelain,1);
      const card=part('Карточка сотрудника','В этой карточке стаж указан отдельно от группы по электробезопасности.',[17,24,35]);
      box(card,-5,0,10,267,203,4,paper,2); S.paperFinish?.(b,card,'card');
      label(card,'Карточка сотрудника',-5,70,13,234,28,paper,slate);
      for(const [y,key,val] of [[22,'Стаж','8 лет'],[-34,'Группа','Нет записи']]){
        label(card,key,-79,y,13,90,26,ink,paper);label(card,val,52,y,13,124,27,y<0?0x974917:ink,paper);
        box(card,-4,y-22,13,236,1.1,.55,steel);
      }
      const clip=part('Зажим папки','Под зажимом лежит карточка, где запись о группе отсутствует.',[0,41,23]);
      if(S.paperFinish)S.paperFinish(b,clip,'clip',{type:'id',at:[-8,0,0]});else{ box(clip,-8,99,15,94,20,6,steel,3);
      cyl(clip,-8,109,18,5,87,tin,'x');for(const x of [-43,28])bolt(clip,x,99,19,4); }
      const loupe=part('Лупа','Восемь лет стажа сами по себе не подтверждают группу или допуск.',[60,0,47]);
      const lens=at(loupe,51,22,24);
      ring(lens,0,0,0,68,4.5,ink).scale.set(1.13,.42,1);ring(lens,0,0,0,62,2,steel).scale.set(1.13,.42,1);
      rod(lens,[58,-17,0],[74,-33,0],7,brass);
      rod(lens,[74,-33,0],[130,-89,0],10,slate);
      b.motion(t=>{lens.position.y=22-56*t;lens.rotation.z=.06*t;});
      b.action('Сверить группу','В поле группы нет записи. По стажу определить допуск к работе нельзя.');
      return;
    }

    // Резисторы с керамическим сердечником и металлическими колпачками.
    function resistor(p,x,y,z,w=78,fixed=true){
      const g=at(p,x,y,z),k=w/78;g.scale.setScalar(k);
      // Керамический корпус и утопленный шов заливки. Внутренность условная.
      box(g,0,0,0,72,29,25,paper,3.2);
      box(g,0,0,-11.64,68,24,3.43,0xcacbc1,1.68);
      for(const s of [-1,1]){
        const end=s*35.4;
        box(g,end,0,0,3.1,27.7,24,porcelain,1.46);
        cyl(g,s*37.18,0,0,6.11,4.17,tin,'x');
        ring(g,s*39.13,0,0,4.38,.84,steel,'x');
        box(g,s*28,-11,0,3,2,24.1,tin,.76);
      }
      if(fixed)label(g,'6 Ом',0,0,12.76,55,22,ink,paper);
      return g;
    }
    if(id==='ohm')return S.trainingTools.ohm(b);
    if(id==='power'){
      const heater=part('Нагреватель','В обоих расчётах мощность нагревателя одна и та же, 2 кВт.',[-47,0,0]);
      box(heater,-78,-8,-14,212,176,77,porcelain,12);
      for(const x of [-151,-5])box(heater,x,-100,-7,42,16,92,ink,5);
      box(heater,-76,4,26,187,134,9,rubber,6);
      label(heater,'2 кВт',-78,-79,25,85,23,ink,porcelain);
      const heat=part('Нагревательный элемент','Элемент выделяет тепло всё время, пока нагреватель работает.',[0,22,47]);
      for(const y of [-36,4,44]){
        cyl(heat,-76,y,39,7,160,0xec6939,'x');
        for(const x of [-158,6])cyl(heat,x,y,39,10,13,tin,'x');
        steps(18,i=>ring(heat,-146+i*8.2,y,39,7.4,1.35,warm,'x'));
      }
      const guard=part('Решётка','За решёткой видны элементы, которые нагревают воздух.',[-21,0,87]);
      for(const x of [-163,11])box(guard,x,4,49,5,131,12,slate,2);
      steps(8,i=>cyl(guard,-76,-53+i*16,54,1.9,178,tin,'x'));
      const meter=part('Счётчик','За 30 дней при шести часах в сутки расход составит 2 × 6 × 30 = 360 кВт·ч.',[48,0,-10]);
      if(!S.finishPanel)box(meter,116,0,-3,142,215,75,slate,10);plate(meter,116,0,37,140,213);
      change(meter,116,53,44,124,39,'360','720');
      label(meter,'кВт·ч',116,19,44,81,25,ink,porcelain);
      label(meter,'30 дней',116,-74,44,99,23,slate,porcelain);
      wire(meter,[[25,-53,-9],[45,-70,-8],[61,-65,-8]],6,rubber);
      const timer=part('Таймер','Время работы в сутки можно сравнить при одинаковой мощности.',[20,0,60]);
      const dial=knob(timer,76,-26,49,17);
      change(timer,139,-26,46,71,31,'6 ч','12 ч',paper,teal); S.finishPanel?.(b,'timer',{meter,timer,dial});
      b.motion(t=>{dial.rotation.z=-pi*t;});
      b.action('Удвоить время','Теперь нагреватель работает по 12 часов в сутки. За месяц расход составит 2 × 12 × 30 = 720 кВт·ч.');
      return;
    }
    if(id==='ac'||id==='three'){
      const three=id==='three', waves=three?[0xffb345,0x68e4c4,0xfa8691]:[mint];
      const body=part(three?'Регистратор':'Осциллограф',three?'Три канала регистратора показывают напряжения фаз относительно нейтрали.':'На экране прибора видна запись переменного напряжения во времени.',[-15,0,-64]);
      if(!S.finishPanel)box(body,0,0,-12,408,231,96,slate,11);plate(body,0,0,39,403,226,tin);
      for(const x of [-157,157])box(body,x,-117,-5,50,13,87,ink,3);
      steps(9,i=>box(body,204,62-i*11,-10,2,5,54,ink,1));
      const display=part('Экран',three?'Пики соседних синусоид сдвинуты на треть периода.':'Вверх от середины экрана напряжение положительное, вниз отрицательное.',[-26,16,42]);
      box(display,-60,3,47,257,168,12,rubber,5);
      box(display,-60,3,54,242,154,3,lcd,2);
      steps(11,i=>box(display,-170+i*22,3,56,.8,137,.6,0x38585a));
      steps(7,i=>box(display,-60,3+(i-3)*21,56,223,i===3?1.8:.7,.6,i===3?steel:0x38585a));
      const cycles=three?1.5:2;
      const wave=(u,i)=>3+54*Math.sin(2*pi*(cycles*u-i/3));
      waves.forEach((c,i)=>wire(display,steps(81,n=>[-170+220*n/80,wave(n/80,i),58+i]),1.85,c));
      const controls=part(three?'Пары точек':'Развёртка',three?'Между фазой и N здесь 230 В, между двумя разными фазами 400 В.':'При частоте 50 Гц синусоида повторяется 50 раз в секунду.',[42,0,19]);
      if(three){
        const nodes=[[137,76],[174,12],[100,12],[137,33]];
        nodes.forEach(([x,y],i)=>{
          if(i!==3)rod(controls,[137,33,49],[x,y,49],2.7,waves[i]);
          post(controls,x,y,52,7,i===3?blue:waves[i]);
          label(controls,['L1','L2','L3','N'][i],x+(i===0?24:i===3?21:0),y+(i===3?11:i===1||i===2?-20:0),62,24,16,ink,tin);
        });
        change(controls,135,-39,48,106,32,'230 В','400 В');
        change(controls,135,-77,48,100,26,'L2 и N','L2 и L3',ink,tin);
        const tie=rod(controls,[174,12,66],[137,33,66],3,paper);
        const line=rod(controls,[174,12,66],[100,12,66],3,paper);
        line.visible=false;b.motion(t=>{tie.visible=t<.5;line.visible=t>=.5;}); S.finishPanel?.(b,'recorder',{body,display,controls,three});
        b.action('Сравнить фазы','Выбрана пара L2 и L3. Между этими фазами 400 В, между L2 и нейтралью 230 В.');
      }else{
        screen(controls,134,65,48,99,36,'50 Гц');
        const knob1=knob(controls,134,3,51,29);
        for(const s of [-1,1])post(controls,134+s*24,-65,50,11,s<0?teal:ink);
        for(const s of [-1,1])label(display,s<0?'−':'+',-174,3+s*54,64,14,17,paper,lcd);
        const cursor=at(display,-170,3,63);
        box(cursor,0,0,0,2.1,140,1,warm);const spot=round(cursor,0,0,2,6,6,3,warm);
        for(const x of [-170,-60])box(display,x,-91,50,2,12,2,ink);
        box(display,-115,-94,50,110,1.8,2,ink);
        label(display,'Период',-115,-94,52,76,21,ink,tin); S.finishPanel?.(b,'recorder',{body,display,controls,three,dial:knob1});
        b.motion(t=>{cursor.position.x=-170+110*t;spot.position.y=wave(t/2,0)-3;knob1.rotation.z=-t*pi;});
        b.action('Пройти период','Метка снова на нуле, и напряжение снова растёт. Здесь начинается следующий период.');
      }
      return;
    }
    if(id==='three-troubles'){
      for(const s of [-1,1]){
        const x=103*s, overload=s<0;
        const p=overload?part('Перегрузка','В этой записи суммарный ток трёх нагрузок оказался слишком большим.',[-43,7,-24]):
          part('Короткое замыкание','В обход лампы возник путь с малым сопротивлением.',[43,7,-24]);
        plate(p,x,0,-19,198,219);label(p,overload?'Перегрузка':'Короткое замыкание',x,78,-11,174,27,paper,slate);
        for(const y of [-57,44]){
          cyl(p,x-3,y,4,4,160,cu,'x');bolt(p,x-80,y,9,6);
        }
        const lamps=overload?part('Три нагрузки','Лампы подключены к общей линии, и их токи складываются.',[-9,15,51]):
          part('Одна лампа','Аварийный путь проходит рядом с лампой, минуя её.',[46,0,47]);
        for(const dx of overload?[-50,0,50]:[49]){
          const a=x+dx;
          if(S.lampFinish)S.lampFinish(b,lamps,'pilot',{at:[a,-8,0]});else cyl(lamps,a,-7,4,3,102,cu);
          cyl(lamps,a,-8,10,21,18,slate,'z');cyl(lamps,a,-8,22,17,10,tin,'z');
          ring(lamps,a,-8,28,15,3,rubber);
          round(lamps,a,-8,41,17,17,23,overload?warm:tin);
        }
        if(!overload){
          const fault=part('Место повреждения','На макете оба проводника связаны в месте повреждения. Остановись.',[0,-15,66]);
          const points=[[x-37,44,5],[x-33,15,10],[x-21,0,10],[x-38,-21,10],[x-37,-57,5]];
          wire(fault,points,5,red);trace(fault,points,8,amber);
          warning(fault,x-31,-81,11,74);
        }else{
          warning(p,x,-81,11,74);
          trace(p,[[x-80,44,11],[x-50,44,11],[x,44,11],[x+50,44,11]],5,red);
        }
      }
      b.action('Сравнить аварии','Слева перегружена общая линия. Справа появился путь в обход лампы. В обоих случаях опыт остановлен.');
      return;
    }
    if(id==='cosfi'){
      const motor=part('Двигатель вытяжки','В модели синусоидальной нагрузки активная мощность остаётся равной 2 кВт.',[-42,0,-32]);
      box(motor,-98,0,-7,189,190,85,slate,12);
      cyl(motor,-98,0,38,86,14,ink,'z');ring(motor,-98,0,47,83,4,tin);
      const rotor=part('Крыльчатка','Вытяжка служит примером нагрузки с электродвигателем.',[0,5,73]);
      const wheel=at(rotor,-98,0,59);
      steps(7,i=>{
        const blade=at(wheel);blade.rotation.z=i*pi*2/7;
        if(!S.finishMotor){const wing=round(blade,10,41,0,17,37,5,teal);wing.rotation.z=-.42;wing.rotation.y=.42;}
      });
      cyl(wheel,0,0,1,20,24,tin,'z');bolt(wheel,0,0,15,7); S.finishMotor?.(b,'fan',{housing:motor,carrier:rotor,rotor:wheel});
      const line=part('Линия','При том же напряжении и мощности уменьшение cos φ увеличивает ток.',[0,-47,0]);
      wire(line,[[-43,-44,-10],[-5,-79,-8],[22,-77,-2],[50,-36,0]],7,rubber);
      const meter=part('Анализатор','Ток однофазной нагрузки на дисплее рассчитан по формуле I = P / (U × cos φ).',[51,0,9]);
      if(!S.finishPanel)box(meter,119,0,-5,153,190,78,amber,10);
      box(meter,119,0,35,138,169,10,ink,8);
      label(meter,'2 кВт · 230 В',119,60,41,127,28,paper,ink);
      const current=k=>(2000/(230*k)).toFixed(2).replace('.',',')+' А';
      change(meter,119,16,41,123,42,current(.8),current(.5));
      change(meter,119,-24,41,126,27,'cos φ 0,8','cos φ 0,5',paper,ink);
      const dial=knob(meter,119,-61,43,16); S.finishPanel?.(b,'analyser',{meter,dial});
      b.motion(t=>{wheel.rotation.z=-2.4*pi*t;dial.rotation.z=1.5*t;});
      b.action('Уменьшить cos φ','При cos φ = 0,5 ток вырос. Мощность 2 кВт и напряжение 230 В не изменились.');
      return;
    }
    if(id==='series-parallel'){
      const board=part('Учебная плата','На плате два независимых примера, в каждом по два одинаковых резистора.',[0,-15,-50]);
      plate(board,0,0,-24,418,217,tin);
      box(board,0,0,-16,3,192,3,slate);
      for(const s of [-1,1]){
        const series=s<0,x=s*104;
        const leads=series?part('Один путь','Через оба последовательных резистора проходит один и тот же ток.',[-35,7,0]):
          part('Две ветви','В узле цепь разветвляется, а в следующем узле ветви сходятся.',[35,7,0]);
        label(board,series?'Последовательно':'Параллельно',x,74,-16,172,26,ink,tin);
        const p=series?part('Пара в ряд','Сопротивления в ряду складываются, 6 + 6 = 12 Ом.',[-24,26,47]):
          part('Пара в ветвях','Для двух одинаковых параллельных резисторов получаем 6 / 2 = 3 Ом.',[24,26,47]);
        for(const dx of [-83,83])post(leads,x+dx,0,-6,9,slate);
        if(series){
          for(const [a,b] of [[-83,-69],[-9,9],[69,83]])cyl(leads,x+(a+b)*.5,0,3,2.43,b-a,cu,'x');
          for(const j of [-1,1])resistor(p,x+j*39,0,3,63);
          for(const [l,r] of [[-83,-69],[-7,7],[69,83]])trace(leads,[[x+l,0,7],[x+r,0,7]],3.8,teal);
        }else{
          for(const i of [-1,1]){
            cyl(leads,x+i*67,0,3,3,70,cu);cyl(leads,x+i*75,0,3,3,16,cu,'x');
            for(const j of [-1,1])cyl(leads,x+j*52,i*35,3,2.54,31,cu,'x');resistor(p,x,i*35,3);
            round(leads,x+67*i,0,3,6,6,6,brass);
            trace(leads,[[x-67,0,8],[x-67,i*35,8],[x-46,i*35,8]],3.8,teal);
            trace(leads,[[x+46,i*35,8],[x+67,i*35,8],[x+67,0,8]],3.8,teal);
          }
        }
        change(leads,x,-73,-15,127,27,series?'Один путь':'Две ветви',series?'12 Ом':'3 Ом',paper,teal);
      }
      b.action('Сравнить пары','Слева ток проходит через оба резистора по очереди, справа делится между двумя ветвями.');
      return;
    }

    // Макеты ввода и заземления. Связи на них соответствуют рисункам атласа.
    function transformer(p,x,y,z,k=1){
      const g=at(p,x,y,z);g.scale.setScalar(k);
      box(g,0,0,0,94,105,75,slate,6);box(g,0,55,0,108,10,89,steel,4);
      for(const s of [-1,1]){
        box(g,s*33,-57,0,14,13,91,ink,2);
        cyl(g,s*40,65,-30,4,34,tin);
      }
      steps(8,i=>box(g,-38.5+i*11,-5,40,5,84,21,steel,2));
      for(const a of [-31,0,31])insulator(g,a,70,6);
      cyl(g,0,85,-30,13,93,slate,'x');
      label(g,'ТП',0,1,51,67,30,paper,ink);
    }
    function cabinet(p,x,y,z,w,h,tag){
      box(p,x,y,z,w,h,57,slate,4);box(p,x,y,z+31,w-7,h-8,7,tin,3);
      label(p,tag,x,y+h*.28,z+35,w-15,24,ink,porcelain);
      box(p,x+w*.31,y-5,z+36,7,23,5,ink,2);
      for(const dy of [-1,1])box(p,x-w*.45,y+dy*h*.29,z+34,5,13,5,steel,2);
      steps(4,i=>box(p,x,y-h*.39+i*5,z+35,w*.62,2,2,slate));
    }
    function bar(p,x,y,z,w,n){
      S.finishBus?.(b,p,'main',x,y,z,{w,n})||box(p,x,y,z,w,22,17,brass,2);
      steps(n,i=>bolt(p,x-w/2+13+(w-26)*i/(n-1),y,z+9,6));
      if(!S.finishBus)for(const s of [-1,1])box(p,x+s*(w/2-12),y,z-17,19,32,21,rubber,3);
    }
    function pe(p,pts,r=5){
      wire(p,pts,r,green);
      wire(p,pts.map(([x,y,z])=>[x,y,z+r*.86]),r*.31,yellow);
    }
    if(id==='connection'){
      const house=part('Жилой дом','В стене дома виден стояк от ввода до этажа.',[28,5,-58]);
      base(house,422,-116,145);
      box(house,72,8,-56,260,232,18,0xd4cbbc,3);
      for(const y of [-104,12,123])box(house,72,y,-5,266,10,121,steel,2);
      for(const x of [-55,193])box(house,x,10,-21,10,224,69,porcelain,2);
      for(const y of [-46,69]){
        box(house,130,y,-45,72,70,8,porcelain,2);
        for(const x of [114,146])box(house,x,y,-40,29,60,4,0x77adc1);
      }
      const tp=part('Подстанция','На подстанции трансформатор понижает напряжение перед подачей в сеть.',[-57,14,0]);
      transformer(tp,-139,-26,-5,1.31);
      const input=part('ВРУ','Вводно-распределительное устройство принимает питание здания.',[-17,-10,51]);
      cabinet(input,9,-45,12,86,103,'ВРУ');
      const flat=part('Щит квартиры','От этажного щита линия идёт к квартирному щиту.',[32,32,45]);
      cabinet(flat,137,64,9,84,84,'ЩК');
      const route=part('Питающая линия','Путь идёт от подстанции к ВРУ, затем по стояку к этажному щиту и в квартиру.',[0,0,77]);
      cabinet(route,31,66,8,63,73,'ЩЭ');
      const paths=[
        [[-102,-60,40],[-79,-84,53],[-54,-84,53],[-34,-60,40]],
        [[51,-43,26],[69,-39,31],[70,32,31],[61,54,30]],
        [[62,82,33],[78,88,34],[97,84,33]]
      ];
      paths.forEach((v,i)=>{wire(route,v,5,ink);trace(route,v,6.1,warm,.29*i);});
      b.action('Проследить питание','Подстанция питает ввод дома. По стояку питание приходит к этажному щиту и от него к квартире.');
      return;
    }
    if(id==='earth'){
      const tp=part('Источник','В системе TN-S рабочая нейтраль и защитный проводник разделены уже у источника.',[-54,0,-12]);
      transformer(tp,-150,8,-17);
      box(tp,-107,-43,26,12,56,11,brass,2);
      cyl(tp,-107,-85,26,4,44,cu);steps(3,i=>box(tp,-107,-104-i*7,26,43-12*i,4,6,cu));
      const load=part('Потребитель','Защитный проводник связан с металлическим корпусом потребителя.',[51,0,-13]);
      cabinet(load,149,0,-9,109,212,'TN-S');
      box(load,143,4,27,73,71,7,slate,4);box(load,143,4,32,63,60,7,steel,2);
      steps(5,i=>box(load,143,-14+i*9,36,45,4,2,ink));
      bolt(load,112,-64,28,8);
      const phases=part('Три фазы','Выше нейтрали на схеме идут три фазных проводника.',[0,45,-4]);
      [0x815134,rubber,steel].forEach((c,i)=>{
        const y=77-i*24;
        wire(phases,[[-122,72-i*16,4],[-87,y,18],[76,y,18],[98,y,10]],5,c);
        label(phases,'L'+(i+1),-44,y,35,33,19,paper,slate);
      });
      const n=part('Нейтраль N','Рабочая нейтраль идёт от источника до нагрузки отдельно от PE.',[0,-8,39]);
      const protect=part('Проводник PE','Защитный проводник остаётся отдельным на протяжении всей линии.',[0,-43,36]);
      const np=[[-107,-27,26],[-76,-12,28],[64,-12,28],[98,-12,15]];
      const pp=[[-107,-54,26],[-83,-64,28],[74,-64,28],[112,-64,28]];
      wire(n,np,6,blue);pe(protect,pp,6);
      trace(n,np,8,0x429cff);
      trace(protect,pp.map(([x,y,z])=>[x,y,z+1]),7,0x4ab275,.25);
      for(const [a,y,txt,c] of [[n,-12,'N',blue],[protect,-64,'PE',green]]){
        label(a,txt,0,y,39,49,26,paper,c);
        for(const x of [-69,69])cyl(a,x,y,28,9,10,c,'x');
      }
      for(const y of [-27,-54])bolt(tp,-107,y,34,5);
      b.action('Выделить N и PE','От источника до потребителя видны две раздельные линии. У корпуса заканчивается PE.');
      return;
    }
    if(id==='pen'){
      const board=part('Вводной щит','В учебном щите показана точка разделения PEN.',[0,0,-52]);
      plate(board,0,0,-25,410,218,tin);
      const input=part('Входящий PEN','До разделения один проводник выполняет рабочую и защитную функции.',[-52,0,16]);
      cyl(input,-125,0,9,10,132,blue,'x');
      steps(6,i=>cyl(input,-178+i*20,0,9,10.4,11,green,'x'));
      box(input,-55,0,9,40,18,9,cu,4);label(input,'PEN',-129,31,-16,75,30,paper,ink);
      const peBar=part('Шина PE','Здесь PEN связан с защитной шиной, от которой отходит PE.',[0,-43,34]);
      bar(peBar,-3,0,10,95,4);
      const protect=[[30,-4,10],[56,-22,13],[71,-62,15],[128,-67,16],[189,-67,16]];
      pe(peBar,protect,8);label(peBar,'PE',144,-41,-16,54,25,paper,green);
      const neutral=part('Шина N','После разделения рабочий ток проходит по N.',[28,38,27]);
      bar(neutral,86,65,10,90,4);
      cyl(neutral,158,65,10,8,65,blue,'x');label(neutral,'N',155,36,-16,43,23,paper,blue);
      const jumper=part('Перемычка','Перемычка связывает шины в точке разделения на вводе.',[-7,26,74]);
      const path=[[6,9,10],[10,51,12],[25,65,11],[43,65,10]];
      wire(jumper,path,7,blue);
      trace(input,[[-190,0,21],[-111,0,21],[-33,0,21]],3,paper);
      trace(jumper,[[6,0,25],[10,51,22],[25,65,23],[43,65,23]],3,paper,.2);
      trace(neutral,[[43,65,24],[120,65,24],[190,65,20]],3,paper,.45);
      b.action('Путь рабочего тока','В этой схеме рабочий ток проходит через N и общий участок PEN. Защитная ветвь PE остаётся отдельно.');
      return;
    }
    if(id==='ground'){
      const soil=part('Грунт','В разрезе видна подземная часть заземлителя.',[0,0,-52]);
      box(soil,0,-63,-18,407,125,96,0x916547,4);
      box(soil,0,-6,-17,409,14,98,0x709458,3);
      box(soil,0,-103,31,404,41,3,0xb17b51);
      steps(24,i=>round(soil,-189+(i*79)%375,-18-(i*37)%95,33,4+i%4,2+i%3,2,i%2?0xc19465:0x644a38));
      const home=part('Дом','От дома на рисунке идёт проводник к подземной части.',[-37,21,0]);
      box(home,-141,42,-5,107,82,79,porcelain,3);
      for(const s of [-1,1]){
        const roof=box(home,-141+s*29,98,-5,72,11,100,0x8c4c39,2);roof.rotation.z=-s*.51;
      }
      box(home,-163,27,36,25,54,5,0x785a40,2);
      box(home,-119,47,37,35,33,6,blue,2);
      for(const i of [0,1])box(home,-119,47,41,i?33:3,i?3:33,3,porcelain);
      const metal=part('Связь электродов','Горизонтальный проводник объединяет три электрода.',[-8,25,57]);
      wire(metal,[[-86,26,23],[-80,20,37],[-79,-19,42],[-62,-24,42],[174,-24,42]],5,cu);
      for(const [i,x] of [-38,64,166].entries()){
        const rodPart=part('Электрод '+(i+1),'Электрод соприкасается с грунтом, но по виду металла сопротивление определить нельзя.',[(i-1)*28,-25,32]);
        cyl(rodPart,x,-67,41,6,101,cu);
        box(rodPart,x,-24,42,19,17,15,brass,3);bolt(rodPart,x,-24,51,5);
      }
      const report=part('Протокол измерения','В задаче лаборатория получила 1,8 В и 0,12 А.',[35,32,5]);
      box(report,89,57,-6,161,116,8,teal,4);box(report,89,57,-1,150,106,3,paper,1);
      if(S.paperFinish)S.paperFinish(b,report,'clip',{type:'report',at:[89,0,0]});else box(report,89,109,2,43,10,3,steel,1);
      label(report,'Протокол',89,87,1.5,122,25,ink,paper);
      label(report,'1,8 В / 0,12 А',89,55,1.5,135,25,ink,paper);
      change(report,89,25,2,115,26,'R = ?','15 Ом',paper,teal);
      b.action('Прочитать протокол','Для примера в протоколе 1,8 В / 0,12 А = 15 Ом. Вид электродов сам по себе ответа не даёт.');
      return;
    }
    if(id==='equip'){
      const main=part('ГЗШ','В центре схемы находится главная заземляющая шина.',[0,7,59]);
      bar(main,0,4,27,155,6);label(main,'ГЗШ',0,-22,38,68,25,ink,brass);
      const pipe=part('Водопровод','Металлическая труба связана с общей шиной.',[-48,0,5]);
      cyl(pipe,-167,1,0,17,220,steel);
      for(const y of [-96,-45,94])cyl(pipe,-167,y,0,22,16,tin);
      box(pipe,-145,-45,6,29,12,10,brass,3);bolt(pipe,-137,-45,12,5);
      rod(pipe,[-166,63,0],[-132,63,0],10,slate);
      ring(pipe,-131,63,15,19,4,red);
      for(const a of [0,pi/2])box(pipe,-131,63,15,36,4,5,red).rotation.z=a;
      const frame=part('Каркас и вентиляция','На рисунке металлический каркас тоже связан с ГЗШ.',[43,0,-18]);
      for(const x of [113,189])box(frame,x,-2,-18,12,225,21,slate,2);
      for(const y of [-106,-17,103])box(frame,151,y,-9,93,12,28,steel,2);
      box(frame,151,-58,9,88,77,32,tin,4);
      steps(7,i=>box(frame,151,-84+i*9,27,72,5,6,slate,1).rotation.x=.4);
      bolt(frame,114,-54,28,6);
      const heat=part('Отопление','Нижняя ветвь ведёт к системе отопления.',[0,-37,24]);
      for(const y of [-103,-58])cyl(heat,0,y,-12,8,130,steel,'x');
      steps(8,i=>box(heat,-56+i*16,-81,0,13,69,35,porcelain,5));
      const top=part('Связи на вводе','Сверху показаны PE ввода, связь с заземлителем и молниезащита.',[0,37,-12]);
      for(const [x,txt] of [[-80,'PE'],[0,'Контур'],[80,'Молниезащита']]){
        box(top,x,90,-7,68,42,19,slate,4);label(top,txt,x,93,4,65,22,paper,slate);
        bolt(top,x,74,7,5);
      }
      const links=part('Уравнивание','Связь через общую шину уменьшает разность потенциалов между доступными проводящими частями.',[0,0,95]);
      const pts=[
        [[-137,-45,10],[-103,-45,21],[-86,-11,23],[-65,0,26]],
        [[-80,74,7],[-78,45,18],[-40,15,27]],
        [[0,74,7],[0,42,15],[-13,14,26]],
        [[7,-57,4],[33,-39,12],[13,-6,23]],
        [[80,74,7],[78,45,18],[40,15,27]],
        [[114,-54,22],[92,-47,22],[84,-9,23],[65,0,26]]
      ];
      pts.forEach((v,i)=>{pe(links,v,4.6);if(i===0||i===5)trace(links,v,6.5,warm);});
      trace(main,[[-65,4,44],[0,4,44],[65,4,44]],3.5,warm);
      b.action('От трубы до каркаса','Обе ветви сходятся на одной шине. Эта связь уменьшает разность потенциалов между трубой и каркасом.');
      return;
    }

    // Полая оболочка открыта с обоих торцов. При разборке видны стенки трубки.
    function sleeve(p,x,y,z,inner,outer,len,c,axis='x'){
      const profile=[[inner,-len/2],[outer,-len/2],[outer,len/2],[inner,len/2],[inner,-len/2]];
      const geo=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),48);
      const o=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:.48}));
      o.position.set(x,y,z);p.add(o);
      if(axis==='x')o.rotation.z=-pi/2;
      if(axis==='z')o.rotation.x=pi/2;
      return o;
    }
    if(id==='cables'){
      const wrap=part('Наружная оболочка','Под общей оболочкой ВВГнг(А)-LS находятся три изолированные жилы.',[-55,34,-32]);
      const filling=part('Заполнение','В разрезе видно расположение трёх жил под общей оболочкой.',[-25,-42,10]);
      const shell=at(wrap), cut=at(filling);
      const angle=-.44;
      const slide=(g,d)=>{g.position.set(d*Math.cos(angle),0,-d*Math.sin(angle));};
      shell.rotation.y=cut.rotation.y=angle;
      S.finishLead?.(b,shell,'shed')||sleeve(shell,-86,0,0,57,65,194,rubber);
      for(const x of [-176,4])ring(shell,x,0,0,65,1.3,slate,'x');
      label(shell,'ВВГнг(А)-LS',-84,14,66,170,28,paper,rubber);
      label(shell,'3 × 2,5',-84,-19,66,127,33,paper,rubber);
      // В заполнении оставлены три гнезда под изоляцию.
      const cores=[[28,0,0x84472d,'Коричневая жила'],[-14,24.3,blue,'Синяя жила'],[-14,-24.3,green,'Жёлто-зелёная жила']];
      const face=new T.Shape();face.absarc(0,0,56.9,0,2*pi,false);
      for(const [y,z] of cores){
        const hole=new T.Path();hole.absarc(-z,y,23.4,0,2*pi,true);face.holes.push(hole);
      }
      const geo=new T.ExtrudeGeometry(face,{depth:222,bevelEnabled:false,curveSegments:28});
      geo.rotateY(pi/2);geo.translate(-183,0,0);
      cut.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:tin})));
      for(const [i,[y,z,c,name]] of cores.entries()){
        const insulation=part(name,['У каждой жилы есть собственная изоляция.','Цифра 3 в маркировке означает число жил в кабеле.','Жёлтая и зелёная полосы относятся к изоляции одной жилы.'][i],[23,y*2.7,z*2.2]);
        const core=at(insulation);core.rotation.y=angle;
        S.finishLead?.(b,core,'core',0,y,z,{c})||sleeve(core,-29,y,z,12.4,23,308,c);
        if(c===green&&!S.finishLead){
          for(const a of [.74,pi+.74]){
            const stripe=new T.Mesh(new T.CylinderGeometry(23.2,23.2,308,12,1,true,a,1.28),
              new T.MeshStandardMaterial({color:yellow,side:T.DoubleSide}));
            stripe.rotation.z=-pi/2;stripe.position.set(-29,y,z);core.add(stripe);
          }
        }
        const copper=part('Медь '+(i+1),'Число 2,5 в маркировке задаёт номинальное сечение каждой медной жилы в мм².',[94,y*2.7,30+z*2.2]);
        const center=at(copper);center.rotation.y=angle;
        S.finishLead?.(b,center,'copper',0,y,z)||cyl(center,0,y,z,12.2,366,cu,'x');
        b.motion(t=>{slide(core,-13*t);slide(center,9*t);});
      }
      b.motion(t=>{slide(shell,-64*t);slide(cut,-47*t);});
      b.action('Раскрыть разрез','Оболочка смещается, и в разрезе видны три медные жилы с отдельной изоляцией.');
      return;
    }
    if(id==='cross'){
      const trays=part('Лотки','В обоих лотках образцы одного сечения, но условия охлаждения различаются.',[0,-20,-55]);
      for(const s of [-1,1]){
        const x=s*105;
        S.finishRail?.(b,trays,'tray',x,-59,-6,183)||box(trays,x,-59,-6,183,8,157,steel,4);
        if(!S.finishRail)for(const dx of [-88,88])box(trays,x+dx,-39,-6,7,43,157,steel,3);
        box(trays,x,-82,66,182,43,10,slate,3);
        label(trays,s<0?'Отдельно':'В группе',x,-82,72,151,28,paper,slate);
        if(!S.finishRail)steps(6,i=>box(trays,x-70+28*i,-59,73,17,4,3,ink));
      }
      const samples=[[-105,-17],[65,-17],[145,-17],[105,S.finishLead?-17+Math.sqrt(76**2-40**2):52]];
      samples.forEach(([x,y],i)=>{
        const g=part(i?'Кабель в пучке '+i:'Одиночный кабель',i?'Соседние кабели нагревают друг друга и затрудняют отвод тепла.':'Вокруг отдельного кабеля больше свободного пространства.',i?[(x-105)*.8,i===3?43:6,32]:[-36,33,27]);
        if(!S.finishLead?.(b,g,'cross',x,y,0)){cyl(g,x,y,0,38,151,rubber,'z');cyl(g,x,y,76,32,5,tin,'z');}
        if(!S.finishLead){cyl(g,x,y,79,27,6,blue,'z');cyl(g,x,y,82,16,6,cu,'z');}
        if(!S.finishLead)ring(g,x,y,81,27,1.6,0x204b79);
        const heat=at(g,x,y,86);
        ring(heat,0,0,0,34,3,i?0xf3793c:warm);
        if(i)ring(heat,0,0,1,25,2,amber);
        b.motion(t=>{heat.visible=t>.05;heat.scale.setScalar(.6+t*.4);});
      });
      const arrows=at(trays,-105,-17,82);
      for(const a of [-1.22,0,1.22]){
        const dir=at(arrows);dir.rotation.z=a;cyl(dir,0,62,0,2.7,32,teal);
        for(const s of [-1,1])rod(dir,[0,80,0],[s*9,67,0],2.7,teal);
      }
      reveal(arrows);
      b.action('Сравнить охлаждение','Показан условный нагрев. Соседние кабели в пучке мешают друг другу отдавать тепло.');
      return;
    }
    if(id==='crimp'){
      const cover=part('Изоляция','Синяя оболочка окружает гибкую многопроволочную жилу.',[-47,-18,-17]);
      S.finishLead?.(b,cover,'flex')||sleeve(cover,-131,0,0,19.7,28,143,blue);
      for(const x of [-198,-68])ring(cover,x,0,0,27.7,1.5,0x245495,'x');
      const strands=part('Медные проволоки','Обрыв части проволок уменьшает количество металла в сечении.',[0,44,12]);
      // Небольшой разворот открывает торец гильзы и пучок проволок.
      const turn=-.3;
      cover.rotation.y=strands.rotation.y=turn;
      S.finishLead?.(b,strands,'strands',0,0,0,{c:cu})||cyl(strands,-79,0,0,3.8,247,cu,'x');
      for(const [n,r] of [[6,7.8],[12,15.4]]){
        steps(n,i=>{
          const a=i*2*pi/n, y=Math.sin(a)*r,z=Math.cos(a)*r;
          const bundle=at(strands,0,y,z);
          S.finishLead?.(b,bundle,'strands',0,0,0,{c:i%2?cu:0xe79559})||cyl(bundle,-79,0,0,3.74,247,i%2?cu:0xe79559,'x');
          b.motion(t=>{bundle.position.y=y*(1-.05*t);bundle.position.z=z*(1-.05*t);});
        });
      }
      const entry=part('Манжета','Цветная манжета образует широкую часть наконечника.',[9,-47,27]);
      const ferrule=part('Гильза','Внутри металлической трубки виден весь пучок проволок.',[47,23,17]);
      entry.rotation.y=ferrule.rotation.y=turn;
      const a=at(entry),d=at(ferrule);
      if(S.finishBus)S.finishBus(b,a,'cuff',0,0,0);else{sleeve(a,95,0,0,27.8,36,55,blue);sleeve(a,72,0,0,28.6,39,12,0x265999);}
      S.finishBus?.(b,d,'ferrule',0,0,0)||sleeve(d,159,0,0,20.2,23.7,92,tin);
      if(!S.finishBus)sleeve(d,116,0,0,20.2,28,15,steel);
      if(!S.finishBus)ring(d,204,0,0,22,1.6,steel,'x');
      b.motion(t=>{a.position.x=d.position.x=-160*t;});
      b.action('Совместить детали','На макете проволоки скрылись в трубке. У открытого торца можно рассмотреть их сечение.');
      return;
    }
    if(id==='connections'){
      const mount=part('Два стыка','Через оба стыка в примере проходит один и тот же ток 10 А.',[0,-18,-55]);
      plate(mount,0,0,-41,408,213,tin);
      for(const s of [-1,1]){
        const x=102*s;
        label(mount,'10 А',x,73,-33,94,32,ink,tin);
        const core=part(s<0?'Стык 2 мОм':'Стык 8 мОм',s<0?'У этого стыка меньше сопротивление и ниже тепловыделение.':'При том же токе на этом стыке выделяется больше тепла.',[s*35,12,17]);
        S.finishBus?.(b,core,'joint',x,0,0)||box(core,x,0,-14,105,90,35,porcelain,6);
        for(const j of [-1,1]){
          cyl(core,x+j*62,0,9,13,51,blue,'x');
          cyl(core,x+j*27,0,9,9,54,cu,'x');
        }
        if(!S.finishBus)box(core,x,0,17,66,48,25,brass,5);
        const screw=part(s<0?'Винт слева':'Винт справа','По одному виду винта нельзя определить сопротивление стыка.',[s*26,47,63]);
        cyl(screw,x,0,36,18,14,steel,'z');bolt(screw,x,0,45,19);
        const heat=at(core,x,0,33);
        ring(heat,0,0,0,39,4,s<0?amber:red);
        if(s>0)for(const r of [47,55])ring(heat,0,0,0,r,3,red);
        reveal(heat);
        change(core,x,-85,-32,122,29,s<0?'2 мОм':'8 мОм',s<0?'0,2 Вт':'0,8 Вт',paper,s<0?teal:0x9e4227);
      }
      b.action('Сравнить нагрев','При 10 А мощность нагрева слева равна 10² × 0,002 = 0,2 Вт, справа 10² × 0,008 = 0,8 Вт.');
      return;
    }
    if(id==='laying'){
      const wall=part('Стена','На этом участке трасса плавно меняет направление.',[-8,2,-54]);
      plate(wall,0,0,-31,412,252,0xd7d3c8);
      const cable=part('Кабель','Диаметр измеряют поперёк кабеля, а радиус относится к его изгибу.',[23,18,41]);
      const bend=steps(17,i=>[-44-106*Math.cos(i*pi/32),-34+106*Math.sin(i*pi/32),11]);
      const pts=[[-150,-115,11],[-150,-66,11],...bend,[16,72,11],[189,72,11]];
      if(!S.finishLead?.(b,cable,'bend')){wire(cable,pts,14,blue);cyl(cable,189,72,11,8,2,cu,'x');}
      const tube=part('Гофра','В разрезе виден синий кабель внутри трубы.',[-27,24,17]);
      const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));
      if(!S.finishLead?.(b,tube,'flute')){const skin=new T.TubeGeometry(path,90,19,24,false);
      // Открытая продольная четверть обращена к камере по всей дуге.
      const indexes=skin.getIndex(),pos=skin.getAttribute('normal'),faces=[];
      for(let i=0;i<indexes.count;i+=3){
        const a=indexes.getX(i);
        if(pos.getZ(a)<.39)faces.push(a,indexes.getX(i+1),indexes.getX(i+2));
      }
      skin.setIndex(faces);
      tube.add(new T.Mesh(skin,new T.MeshStandardMaterial({color:steel,side:T.DoubleSide})));}
      if(!S.finishLead)steps(26,i=>{
        const u=.015+.67*i/25,v=path.getPointAt(u),t=path.getTangentAt(u);
        const r=ring(tube,v.x,v.y,v.z,19,2.4,slate);r.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),t);
      });
      const gauge=part('Шаблон радиуса','В паспорте учебного кабеля минимальный радиус выражен в наружных диаметрах.',[4,-14,71]);
      bolt(gauge,-44,-34,36,6);
      const rule=at(gauge,-44,-34,40);box(rule,-53,0,0,106,5,4,brass,1);
      if(S.paperFinish)S.paperFinish(b,rule,'rule');else steps(8,i=>box(rule,-10-i*12,4,0,1,6,2,ink));
      label(gauge,'Радиус',-28,-65,39,93,26,ink,paper);
      const jaws=at(gauge,125,72,34);
      box(jaws,23,0,0,5,83,4,slate);
      for(const s of [-1,1])box(jaws,4,s*16.5,0,47,5,5,ink);S.paperFinish?.(b,jaws,'jaws');
      label(jaws,'Диаметр',-3,-50,4,108,27,ink,paper);
      b.motion(t=>{rule.rotation.z=-pi*.5*t;jaws.position.x=125+25*t;});
      b.action('Провести радиус','Линейка проходит по дуге с постоянным радиусом, губки справа показывают наружный диаметр кабеля.');
      return;
    }

    // Рейка с отогнутыми краями, зажимами и местами под модули.
    function rail(p,w){ if(S.finishRail)return S.finishRail(b,p,'din',0,0,-29,w,{id,rest:id==='din'?-15.5:-7.5});
      box(p,0,0,-29,w,46,5,steel,2);
      for(const s of [-1,1]){
        box(p,0,s*21,-20,w,4,19,tin,1);
        box(p,0,s*26,-10,w,14,4,steel,1);
      }
      const n=Math.floor(w/30);
      steps(n,i=>box(p,(i-(n-1)/2)*30,0,-26,19,7,2,slate,2));
    }
    function device(p,x,k,n,c,tag){
      const a=at(p,x,0,0);a.scale.setScalar(k);
      const w=30*n-1;
      box(a,0,0,11,w,146,39,porcelain,3);
      box(a,0,0,38,w,88,35,tin,2);
      box(a,0,0,55,w-1,78,8,porcelain,2);
      for(let i=0;i<n;i++){
        const dx=(i-(n-1)/2)*30;
        for(const y of [-58,58]){
          cyl(a,dx,y,31,9,3,slate,'z');bolt(a,dx,y,33,5);
          box(a,dx,Math.sign(y)*73,14,16,2,15,rubber,1);
        }
      }
      box(a,0,-74,1,16,8,14,slate,2);
      box(a,0,-4,60,w-8,34,5,ink,2);
      box(a,0,4,66,w-10,15,12,c,3);
      box(a,0,5,73,w-11,2,2,tin);
      if(tag)label(a,tag,0,26,60,w-3,18,ink,porcelain);
      else box(a,0,26,60,w-9,6,2,c);
      box(a,0,-30,60,w-12,5,2,steel,1); S.finishBreaker?.(b,a,a,'din',{n,w});
    }
    if(id==='din'){
      const caseBody=part('Корпус','В этом щите одна рейка на двенадцать модульных мест.',[0,0,-73]);
      plate(caseBody,0,0,-51,410,222,porcelain);
      for(const s of [-1,1]){
        if(!S.finishRail)box(caseBody,s*202,0,-9,9,222,87,tin,3);
        if(!S.finishRail)box(caseBody,0,s*107,-9,402,9,87,tin,3);
      }
      const rack=part('DIN-рейка','Под аппаратами виден профиль рейки с выступающими краями.',[0,8,-27]);
      rail(rack,383);
      for(const x of [-185,185])bolt(rack,x,0,-24,5);
      const names=['Первый','Второй','Третий','Четвёртый','Пятый','Шестой','Седьмой'];
      let start=0;
      [2,2,2,1,1,1,1].forEach((n,i)=>{
        const x=-180+30*(start+n/2);
        const g=part(names[i]+' аппарат',n===2?'Этот широкий аппарат занимает два соседних места.':'Этот узкий аппарат занимает одно модульное место.',[x*.22,10*(i%2),i%2?61:31]);
        device(g,x,1,n,[blue,teal,green][i]||slate,'');
        start+=n;
      });
      const reserve=part('Резерв','Три двойных и четыре одинарных аппарата занимают 3 × 2 + 4 = 10 мест.',[47,-17,33]);
      box(reserve,154,64,-6,16,12,76,slate,2);box(reserve,154,64,34,65,24,5,porcelain,2);label(reserve,'Резерв',154,64,37,62,22,ink,porcelain);
      const slots=at(reserve,153,0,33);
      for(const dx of [-15,15]){
        box(slots,dx,0,0,27,84,5,teal,2);
        label(slots,dx<0?'1':'2',dx,0,3,22,25,paper,teal);
      }
      reveal(slots);
      b.action('Показать резерв','На рейке осталось 12 − 10 = 2 места. Они отмечены справа.');
      return;
    }
    if(id==='mcb'){
      const shell=part('Корпус автомата','В боковом разрезе видны два расцепителя и общий контактный механизм.',[-26,0,-53]);
      plate(shell,-14,0,-38,328,253,porcelain);
      for(const s of [-1,1]){
        box(shell,-15,s*122,-6,314,8,65,tin,2);
        box(shell,-173,s*76,-8,8,86,59,tin,2);
        box(shell,148,s*87,-7,8,72,60,tin,2);
      }
      const terminals=part('Зажимы','На концах токового пути расположены два зажима.',[-57,0,17]);
      for(const s of [-1,1]){
        box(terminals,-138,s*87,1,47,51,43,steel,4);
        box(terminals,-138,s*87,24,34,37,8,ink,3);
        box(terminals,-138,s*87,29,25,26,4,brass,2);
        bolt(terminals,-138,s*87,34,10);
      }
      const coil=part('Электромагнит','При большом токе короткого замыкания электромагнит быстро запускает отключение.',[-10,52,24]);
      cyl(coil,-51,72,4,15,98,rubber,'x');
      cyl(coil,-36,72,4,8,139,steel,'x');
      for(const x of [-99,-3])cyl(coil,x,72,4,26,6,slate,'x');
      const winding=steps(145,i=>[-94+i*86/144,72+19*Math.cos(i*pi/8),4+19*Math.sin(i*pi/8)]);
      wire(coil,[[-118,92,4],...winding,[-3,92,4]],3.8,cu);
      wire(coil,[[-3,92,4],[12,98,4],[37,94,4],[47,51,4],[44,6,4]],5,cu);
      const latch=part('Механизм отключения','Когда защёлка освобождается, пружина отводит подвижный контакт.',[51,30,31]);
      box(latch,111,12,0,78,134,38,steel,7);box(latch,116,7,21,59,96,12,ink,6);
      const lever=at(latch,110,4,32);
      cyl(lever,0,0,0,24,17,slate,'z');box(lever,41,0,0,91,20,19,blue,4);
      box(lever,87,0,0,19,39,38,blue,4);bolt(lever,0,0,11,9);
      const pawl=at(latch,77,11,8);
      box(pawl,-11,11,0,14,107,13,brass,4);box(pawl,-18,-41,0,27,8,14,brass,2);
      rod(pawl,[-11,57,0],[-41,60,0],6,brass);
      bolt(pawl,-11,0,9,6);
      const contacts=part('Контакты','При отключении между контактами появляется зазор.',[0,0,82]);
      const arm=at(contacts,-39,-12,7);
      box(arm,40,0,0,93,13,14,cu,3);box(arm,82,9,0,15,6,14,tin,1);
      box(contacts,44,3,7,16,6,14,tin,1);bolt(contacts,-39,-12,17,9);
      // Гибкая связь от шарнира до свободного конца биметалла.
      const braid=steps(10,()=>cyl(contacts,0,0,0,3.8,1,cu));
      const up=new T.Vector3(0,1,0);
      ring(contacts,-39,-12,16,16,2.4,slate);
      const stack=part('Дугогасительная камера','Металлические пластины камеры разделяют дугу при размыкании контактов.',[-52,10,57]);
      box(stack,-117,-2,0,81,91,38,rubber,3);
      steps(8,i=>box(stack,-117,-37+i*10,19,67,4,18,steel,1));
      const bi=part('Биметалл','При перегрузке двухслойная пластина нагревается и изгибается.',[10,-52,41]);
      box(bi,-109,-83,5,27,22,16,brass,3);
      const strips=steps(16,i=>{
        const node=at(bi,-99+i*10,-83,6);
        for(const s of [-1,1])box(node,5,s*3,0,10.6,6,17,s>0?brass:steel);
        return node;
      });
      b.motion(t=>{
        const bend=Math.min(t/.76,1),trip=Math.max(0,(t-.76)/.24);
        let x=-99,y=-83;
        strips.forEach((v,i)=>{
          const a=bend*i*.037;v.position.set(x,y,6);v.rotation.z=a;
          x+=10*Math.cos(a);y+=10*Math.sin(a);
        });
        let prev=new T.Vector3(-39,-12,7);
        braid.forEach((v,i)=>{
          const u=(i+1)/braid.length;
          const q=new T.Vector3(-39+(x+39)*u,-12+(y+12)*u-17*Math.sin(pi*u),7+8*Math.sin(pi*u));
          v.position.copy(prev).lerp(q,.5);v.scale.y=prev.distanceTo(q)+.65;
          v.quaternion.setFromUnitVectors(up,prev.subVectors(q,prev).normalize());prev=q;
        });
        lever.rotation.z=.51-trip*1.03;pawl.rotation.z=.15*trip;arm.rotation.z=-.42*trip;
      });
      b.action('Показать перегрузку','Изогнувшийся биметалл освобождает механизм. Контакты расходятся, и рычаг опускается.');
      return;
    }
    if(id==='mcb-curves'){
      const rack=part('Испытательный стенд','На стенде три автомата одного номинала с разными характеристиками.',[0,0,-49]);
      plate(rack,0,0,-43,408,248,tin);rail(rack,363);
      const scale=part('Кратность тока','Шкала показывает отношение тока к номиналу автомата.',[0,-48,32]);
      box(scale,0,-84,27,365,76,15,ink,4);
      const X=m=>-165+330*Math.log(m)/Math.log(40);
      for(const m of [1,2,3,5,10,20,40]){
        box(scale,X(m),-86,36,1.3,15,2,tin);
        label(scale,String(m),X(m),-105,36,30,18,paper,ink);
      }
      label(scale,'I / Iн',-134,-65,36,56,22,paper,ink); S.paperFinish?.(b,scale,'scale',{X});
      const bands=[[3,5,green,'B'],[5,10,blue,'C'],[10,20,0xb54833,'D']];
      for(const [i,[low,high,c,letter]] of bands.entries()){
        const g=part('Автомат '+letter,'На рисунке диапазон мгновенного расцепления '+letter+' лежит между '+low+' и '+high+' номинальными токами.',[(i-1)*47,31,22+i*12]);
        const dev=at(g,(i-1)*113,36,-4);
        device(dev,0,1.07,1,c,letter+'16');
        // Номинал уже напечатан на лицевой панели автомата.
        const band=at(g,(X(low)+X(high))/2,-66,37);
        const w=X(high)-X(low);
        box(band,0,0,0,w-1,21,4,c,1);label(band,letter,0,0,3,w-2,20,paper,c);
        const mark=at(g,(i-1)*113+52,36,49);box(mark,-35,0,-3,11,8,4,c,1);box(mark,0,0,-2,66,25,3,c,1);
        label(mark,low+'–'+high+' Iн',0,0,0,64,23,paper,c);
        b.motion(t=>{mark.visible=t>i*.23;band.scale.y=.74+.48*t;});
      }
      b.action('Сравнить B, C и D','У всех трёх автоматов номинал 16 А. Цветные участки показывают разные диапазоны мгновенного расцепления.');
    }
  }

  for(const id of ids)(S.simExhibits||={})[id]=build;
})();
