/* Макеты к рисункам 73–97. Размеры условные, цифры относятся к примерам уроков. */
(function(){
  'use strict';
  const S=window.SHK, pi=Math.PI;
  const dark=0x20323d, ink=0x12242f, slate=0x456071, steel=0xa9bbc3, silver=0xd4dedf,
    white=0xf3f1e8, cu=0xc16b37, brass=0xd89e4a, teal=0x168781, blue=0x2868af,
    red=0xc43e31, gold=0xf1ad37, light=0xffdf81, green=0x63dc97, oak=0xb9865b;
  function build(b,id){
    const box=(...a)=>b.box(...a), cyl=(...a)=>b.cyl(...a), ring=(...a)=>b.ring(...a),
      wire=(...a)=>b.wire(...a), label=(...a)=>b.label(...a);
    function at(parent,x=0,y=0,z=0,k=1){
      const g=new b.T.Group();
      parent.add(g);
      g.position.set(x,y,z);
      g.scale.setScalar(k);
      return g;
    }
    function part(name,detail,v,...pos){
      return at(b.part(name,detail,v),...pos);
    }
    function swap(a,c,threshold=.5){
      b.motion(t=>{a.visible=t<threshold;c.visible=!a.visible;});
    }
    function screen(g,x,y,z,w,h,a,c,threshold=.5){
      box(g,x,y,z,w+7,h+7,5,ink,2);
      const face=s=>label(g,s,x,y,z+2.7,w,h,ink,0xc3e7d4);
      const first=face(a);
      if(c)swap(first,face(c),threshold);
    }
    function screw(g,x,y,z,r=3){ if(S.fastener)return S.fastener(b,g,x,y,z,r,'motor');
      cyl(g,x,y,z,r,2,steel,'z');
      box(g,x,y,z+1.1,r*1.52,r*.3,.4,dark).rotation.z=.62;
    }
    function led(g,x,y,z,r=3,on=green,when=t=>t>.5){
      cyl(g,x,y,z,r+1,3,dark,'z');
      const lamp=cyl(g,x,y,z+2,r,1.3,on,'z');
      b.motion(t=>{lamp.visible=when(t);});
    }
    function plate(g,x,y,z,w,h,color=white){
      box(g,x,y,z,w,h,6,color,2);
      for(const i of [-1,1])for(const j of [-1,1])screw(g,x+i*(w/2-7),y+j*(h/2-7),z+3,2);
    }
    function dial(g,x,y,z,r,start,end,unit){
      const d=at(g,x,y,z,r/40);
      cyl(d,0,0,-8,43,20,dark,'z');
      cyl(d,0,0,3,39,3,white,'z');
      ring(d,0,0,4,40,2.4,steel);
      for(let i=-6;i<=6;i++){
        const a=i*pi/15;
        box(d,32*Math.sin(a),32*Math.cos(a),5,i%3?1:2,i%3?4:8,1,dark).rotation.z=-a;
      }
      label(d,unit,0,-17,5,41,13);
      const pivot=at(d,0,0,7);
      box(pivot,0,12,0,2.6,36,2,red,1);
      cyl(d,0,0,9,4,4,ink,'z');
      b.motion(t=>{pivot.rotation.z=start+(end-start)*t;});
      return pivot;
    }
    // Продольный разрез гильзы. Ось X, вырез обращён к зрителю.
    function shell(g,x,y,z,r,len,color,arc=pi){
      const geo=new b.T.CylinderGeometry(r,r,len,36,1,true,pi-arc/2,arc);
      const m=new b.T.Mesh(geo,new b.T.MeshStandardMaterial({color,side:b.T.DoubleSide}));
      m.rotation.z=-pi/2;
      m.position.set(x,y,z);
      g.add(m);
      return m;
    }
    function stand(g,x,y,w,d=90){
      S.finishRail?.(b,g,'plinth',x,y,0,w,{h:d,color:slate})||box(g,x,y,0,w,10,d,slate,4);
      for(const s of [-1,1]){
        box(g,x+s*(w/2-15),y-7,0,16,5,d-17,ink,2);
        cyl(g,x+s*(w/2-15),y+5,d/2-11,4,2,steel);
      }
    }

    function charge(){
      const jacket=part('Изоляция','Вырез в оболочке открывает увеличенную модель жилы фонаря.',[0,50,-32]);
      const core=part('Медная жила','Внутри металла подвижные электроны уже есть до включения фонаря.',[-43,-23,0]);
      const cut=part('Сечение','Кольцо отмечает место, где считают прошедший заряд.',[38,40,40]);
      const dots=part('Электроны','Синие метки показывают направленное движение электронов в металле.',[0,0,62]);
      const torch=part('Фонарь','При токе 0,4 А за 5 с через сечение проходит заряд 2 Кл.',[45,-35,12],0,-82);
      shell(jacket,0,0,0,39,328,teal);
      for(const s of [-1,1]){
        cyl(jacket,146*s,0,0,40,39,teal,'x');
        ring(jacket,127*s,0,0,38,3,slate,'x');
        cyl(core,168*s,0,0,26,38,cu,'x');
      }
      cyl(core,0,0,-8,28,292,cu,'x');
      for(const y of [-20,20])cyl(core,0,y,8,7,262,brass,'x');
      ring(cut,17,0,0,46,3.8,gold,'x');
      box(cut,17,54,0,4,20,5,brass);
      label(cut,'Сечение',17,70,4,94,23,ink,light);
      for(let i=0;i<7;i++){
        const e=at(dots,-89+i*33,0,30);
        cyl(e,0,0,0,10,8,blue,'z');
        box(e,0,0,4.5,12,2.6,1,white);
      }
      b.motion(t=>{dots.position.x=-20*t;});
      cyl(torch,-24,0,0,23,168,slate,'x');
      for(let i=0;i<6;i++)ring(torch,-95+i*7,0,0,22,2,ink,'x');
      cyl(torch,72,0,0,29,30,ink,'x');
      cyl(torch,98,0,0,36,26,slate,'x');
      cyl(torch,112,0,0,32,5,silver,'x');
      const beam=cyl(torch,115,0,0,30,4,light,'x');
      box(torch,26,23,0,23,8,14,red,3);
      screen(torch,-7,0,23,86,20,'0 Кл','2 Кл');
      b.motion(t=>{beam.visible=t>.05;});
      b.action('Вспышка фонаря','За 5 секунд через отмеченное сечение проходит заряд 2 Кл. Движение меток условное.');
    }
    function resistivity(){
      const base=part('Держатель','Две секции барабана вмещают одинаковые отрезки медной жилы.',[0,-36,-25]);
      const first=part('Первые 30 м','Сопротивление этого отрезка сечением 2,5 мм² равно 0,21 Ом.',[-47,25,0]);
      const second=part('Ещё 30 м','У второго отрезка те же материал, температура и сечение.',[20,55,0]);
      const meter=part('Омметр','При удвоении длины жилы сопротивление удваивается. Сопротивление щупов в этом примере исключено.',[53,0,33],137,-9);
      stand(base,-63,-80,265,117);
      cyl(base,-63,0,0,34,214,slate,'x');
      for(const x of [-170,-63,44]){
        cyl(base,x,0,0,70,7,oak,'x');
        ring(base,x,0,0,68,3,brass,'x');
        cyl(base,x,0,0,13,28,steel,'x');
      }
      for(const [g,x] of [[first,-116],[second,-10]]){
        S.trainingTools.winding(b,g,x,cu);
        box(g,x,0,54,68,23,4,white,1);
        label(g,'30 м',x,0,56.2,64,21);
      }
      S.trainingTools.bridge(b,meter,base);

      screen(meter,0,41,26,82,24,'0,21 Ом','0,42 Ом');



      screen(base,-63,-74,60,130,21,'30 м','60 м');
      const marker=box(second,-10,-21,55,70,6,3,green);
      b.motion(t=>{marker.visible=t>=.5;});
      b.action('Удвоить длину','Два отрезка по 30 м дают 60 м. При той же температуре сопротивление выросло с 0,21 до 0,42 Ом.');
    }
    function joule(){
      const base=part('Колодка','Вырез показывает место перехода тока между металлическими деталями.',[0,-45,-33]);
      const clamp=part('Винтовой прижим','Под винтом ток проходит через небольшое пятно контакта.',[0,61,12]);
      const line=part('Жила','При удвоении тока через жилу тот же ток удваивается и в зажиме.',[-59,0,8]);
      const pad=part('Контакт','В этой задаче сопротивление перехода постоянно и равно 0,05 Ом.',[56,14,36]);
      stand(base,0,-63,290,103);
      S.finishBus?.(b,base,'cut',0,0,0)||box(base,0,0,-37,180,118,22,white,6);
      if(!S.finishBus)box(base,0,-41,0,179,35,75,white,5);
      if(!S.finishBus)for(const x of [-72,72])box(base,x,30,0,26,58,77,white,4);
      box(clamp,0,45,0,118,23,59,brass,4);
      cyl(clamp,0,61,0,19,80,steel);
      for(let i=0;i<7;i++)ring(clamp,0,61+i*5,0,19,1.7,slate,'y');
      cyl(clamp,0,101,0,29,16,silver);
      box(clamp,0,109,0,47,1,7,slate);
      box(clamp,0,22,0,75,15,51,steel,4);
      cyl(line,-140,0,0,23,122,blue,'x');
      cyl(line,-32,0,0,15,103,cu,'x');
      box(pad,108,-18,0,179,12,46,cu,2);
      box(pad,12,-18,0,54,12,47,brass,2);
      const heat=box(pad,8,-14,24,48,13,3,red,1);
      b.motion(t=>{heat.scale.x=.25+.75*t*t;});
      screen(base,0,-48,42,172,26,'16 А · 12,8 Вт','32 А · 51,2 Вт');
      b.action('Удвоить ток','Ток вырос с 16 до 32 А. В том же контакте теперь выделяется вчетверо больше тепла за секунду.');
    }
    function magnet(){
      const base=part('Стенд','По направляющей магнит движется вдоль оси катушки.',[0,-32,-28]);
      const magnet=part('Магнит','При движении северного полюса к виткам меняется магнитный поток.',[-48,22,10],-124);
      const coil=part('Катушка','Пока поток меняется, в витках возникает ЭДС.',[0,49,13]);
      const meter=part('Гальванометр','Стрелка отклоняется во время движения магнита и возвращается после остановки.',[52,10,8],146);
      stand(base,0,-66,418,100);
      for(const z of [-17,17])cyl(base,-110,-43,z,4,190,steel,'x');
      for(const x of [-185,-35,20,59])box(base,x,-49,0,12,26,46,slate,2);
      box(magnet,0,-31,0,101,19,47,dark,4);
      for(const s of [-1,1]){
        box(magnet,s*32,0,0,64,46,43,s<0?red:blue,2);
        label(magnet,s<0?'S':'N',s*32,0,22,40,31,white,s<0?red:blue);
      }
      for(let i=0;i<8;i++)ring(coil,1+10*i,0,0,41,4.7,cu,'x');
      for(const x of [-6,78])ring(coil,x,0,0,42,4,ink,'x');
      box(meter,0,0,0,110,121,45,slate,6);
      const pivot=dial(meter,0,8,32,43,0,0,'0');
      for(const s of [-1,1]){
        cyl(meter,s*33,-44,27,6,10,s<0?ink:red,'z');
        wire(coil,[[s<0?1:71,0,-41],[58,59*s,-46],[146+33*s,74*s,-35],[213,45*s,12],[198,-56,36],[146+33*s,-44,34]],2.5,s<0?ink:red);
      }
      b.motion(t=>{magnet.position.x=-124+50*t;pivot.rotation.z=-Math.sin(pi*t)*1.12;});
      b.action('Сдвинуть магнит','Стрелка отклоняется, пока магнит движется. После остановки поток перестаёт меняться, и стрелка возвращается к нулю.');
    }

    function unbalance(){
      const frame=part('Стенд 400 В','Расчётная схема с идеальными нагрузками. В этой модели между фазами 400 В. Нагрев корпусов не моделируется.',[0,-30,-44]);
      const n=part('Общий ноль','При обрыве N остаётся один путь тока через оба сопротивления.',[0,55,26]);
      S.finishRail?.(b,frame,'panel',0,0,-38,379,{h:186,depth:6,color:silver})||plate(frame,0,0,-38,379,186,silver);
      stand(frame,0,-97,400);
      label(frame,'400 В',0,-70,-33,80,22);
      for(const s of [-1,1]){
        const left=s<0;
        const g=part(left?'Резистор 10 Ом':'Резистор 30 Ом',left?'После обрыва на меньшем сопротивлении остаётся четверть общего напряжения.':'При общем токе на сопротивлении 30 Ом напряжение втрое больше, чем на 10 Ом.',[s*52,0,30],s*90);
        const len=left?73:115;
        cyl(g,0,0,0,14,len,white,'x');
        for(const j of [-1,1]){
          const half=len*.5;
          cyl(g,j*half,0,0,16.3,9,steel,'x');
          for(const d of [-3.6,3.6])ring(g,j*(half+d),0,0,16.25,.78,slate,'x');
          cyl(g,j*(half+5.25),0,0,8.12,5,brass,'x');
          cyl(g,j*(90+half)*.5,0,0,3,90-half,cu,'x');
        }
        S.finishPanel(b,'wirewound',{resistor:g,len,turns:left?11:24});
        label(g,left?'10 Ом':'30 Ом',0,-33,17,82,21);
        screen(g,0,50,5,85,23,'230 В',left?'100 В':'300 В'); S.finishPanel?.(b,'bridge',{resistor:g,len});
        cyl(frame,179*s,0,-15,8,38,slate,'z');
        label(frame,left?'L1':'L2',173*s,-56,-33,24,18);
      }
      cyl(n,0,12,0,4,26,blue);
      cyl(n,0,76,0,4,32,blue);
      const blade=at(n,0,24);
      box(blade,0,18,0,7,37,8,brass,2);
      for(const y of [0,24,60])cyl(n,0,y,0,6,13,blue,'z');
      label(n,'N',0,80,8,25,20,white,blue);
      b.motion(t=>{blade.rotation.z=-1.24*Math.max(0,Math.min(1,(t-.44)*3.3));});
      b.action('Обрыв нуля','Теперь резисторы включены последовательно. Напряжение 400 В делится между ними на 100 и 300 В.');
    }
    function body(){
      const base=part('Учебный манекен','Оба опыта показаны на модели с одинаковым путём тока через тело.',[-32,-15,-30],-98);
      const path=part('Рука и ноги','Цветная линия показывает условный путь от левой руки к ногам.',[-27,30,51],-98);
      const clock=part('Секундомер','При том же токе более долгое воздействие опаснее для сердца.',[45,6,14],101,6);
      const joints=[[0,80],[0,38],[-32,30],[-50,-3],[-57,-39],[32,30],[54,8],[77,19],[-14,-26],[14,-26],[-18,-65],[18,-65],[-21,-104],[21,-104]];
      stand(base,94,-117,360,87);
      for(const [i,[x,y]] of joints.entries())cyl(base,x,y,0,i===0?23:9,i===0?36:20,i===0?oak:slate,'z');
      box(base,0,0,0,53,79,34,silver,13);
      cyl(base,0,52,0,10,24,oak);
      for(const [i,j] of [[1,2],[2,3],[3,4],[1,5],[5,6],[6,7],[8,10],[9,11],[10,12],[11,13]]){
        const [x,y]=joints[i],[u,v]=joints[j];
        box(base,(x+u)/2,(y+v)/2,0,17,Math.hypot(u-x,v-y),20,silver,6).rotation.z=Math.atan2(x-u,v-y);
      }
      for(const s of [-1,1]){
        box(base,21*s,-106,5,24,12,35,slate,4);
        wire(path,[[0,-13,20],[s*14,-30,16],[s*18,-65,13],[s*21,-104,24]],3,gold);
      }
      wire(path,[[77,19,13],[54,8,14],[32,30,16],[9,17,21],[0,-13,20]],3,gold);
      cyl(path,9,17,21,8,5,red,'z');
      box(clock,0,-23,0,132,190,49,dark,10);
      cyl(clock,0,78,0,10,13,steel);
      dial(clock,0,8,36,55,1.05,-1.15,'с');
      screen(clock,0,-72,26,110,25,'Короче','Дольше');
      const band=box(clock,0,-99,25,108,5,3,red);
      b.motion(t=>{band.scale.x=.25+.75*t;band.position.x=54*(band.scale.x-1);});
      b.action('Увеличить время','Путь и ток те же, но время воздействия больше. Риск для сердца вырос.');
    }
    function touch(){
      const soil=part('Поверхность земли','Две подошвы могут оказаться в точках с разными потенциалами.',[0,-32,-25]);
      const posts=part('Точки A, B и C','Потенциалы относительно одной точки отсчёта равны 75, 25 и 70 В.',[0,38,-30]);
      stand(soil,0,-69,410,154);
      box(soil,0,-46,0,400,34,152,oak,4);
      box(soil,0,-27,0,400,6,152,0x829777,2);
      for(let i=0;i<3;i++){
        const x=(i-1)*134;
        cyl(soil,x,-23,19,41,3,brass);
        cyl(posts,x,30,-58,5,111,steel);
        box(posts,x,96,-55,114,42,8,slate,3);
        label(posts,['A · 75 В','B · 25 В','C · 70 В'][i],x,96,-50,108,34);
      }
      for(const s of [-1,1]){
        const g=part(s<0?'Опора A':'Вторая опора',s<0?'Первая опора остаётся на отметке 75 В.':'Для второй опоры сравниваем по очереди отметки B и C.',[s*38,36,48],s<0?-134:0,-20,15);
        box(g,0,4,0,52,12,92,ink,5);
        box(g,0,18,1,48,25,88,cu,10);
        box(g,0,40,-20,46,57,46,cu,8);
        box(g,0,68,-20,49,10,49,slate,4);
        for(let i=0;i<4;i++)box(g,0,30+i*5,19-i*5,35,3,5,white,1);
        for(const x of [-18,18])for(let i=0;i<5;i++)box(g,x,0,-33+i*16,11,5,9,slate);
        if(s>0)b.motion(t=>{g.position.set(134*t,-20+22*Math.sin(pi*t),15);});
      }
      screen(soil,0,-49,77,164,26,'A – B · 50 В','A – C · 5 В');
      b.action('Сравнить A и C','Вместо разности 75 − 25 = 50 В между A и B получаем 75 − 70 = 5 В. Расстояния на макете условные.');
    }
    function protection(){
      const iron=part('Чайник класса I','В этом приборе доступный металлический корпус связан с PE.',[-50,0,-32],-102);
      const earth=part('Связь с PE','Защитная жила подходит к отдельному контакту металлического корпуса.',[-12,-35,39],-102);
      const mixer=part('Миксер класса II','Вокруг двигателя виден внутренний изолирующий кожух.',[32,12,-27],107);
      const lid=part('Внешняя оболочка','Два вложенных квадрата обозначают прибор с двойной или усиленной изоляцией.',[54,5,62],107);
      cyl(iron,0,-82,0,62,18,dark);
      cyl(iron,0,-9,0,56,128,steel);
      cyl(iron,0,58,0,58,11,dark);
      box(iron,0,68,0,40,13,18,slate,6);
      wire(iron,[[45,44,0],[83,35,0],[83,-32,0],[44,-48,0]],8,dark);
      box(iron,-58,40,0,30,33,39,steel,4).rotation.z=.62;
      label(iron,'Класс I',0,13,57,83,22);
      wire(earth,[[-61,-83,27],[-42,-68,51],[-16,-60,57],[0,-36,57]],5,teal);
      for(let i=0;i<3;i++)cyl(earth,0,-36,58,12-i*3,4,[gold,teal,steel][i],'z').position.z+=i*3;
      box(earth,26,-32,54,3,19,3,teal);
      for(let i=0;i<3;i++)box(earth,26,-42-i*5,54,23-i*7,2,3,teal);
      box(mixer,0,40,-15,145,80,52,teal,13);
      wire(mixer,[[-52,68,-12],[-40,111,-12],[44,111,-12],[59,71,-12]],9,teal);
      cyl(mixer,0,41,15,28,107,silver,'x');
      for(let i=0;i<7;i++)ring(mixer,-27+i*9,41,15,28,3,cu,'x');
      for(const x of [-46,-9]){
        cyl(mixer,x,-22,0,4,53,steel);
        for(let i=0;i<2;i++){
          const loop=ring(mixer,x,-69,0,14,2,steel);
          loop.scale.y=1.6;loop.rotation.y=1.1*i;
        }
      }
      box(lid,0,40,46,146,81,18,white,8);
      label(lid,'Класс II',-21,42,56,79,23);
      for(const r of [9,17])for(const s of [-1,1]){
        box(lid,42+r*s,42,56,2,2*r+2,2,ink);
        box(lid,42,42+r*s,56,2*r,2,2,ink);
      }
      b.motion(t=>{lid.position.y=114*t;lid.position.z=30*t;});
      b.action('Открыть миксер','Под внешней оболочкой виден второй изолирующий слой. У чайника слева видна связь корпуса с PE.');
    }
    function aluminium(){
      const rack=part('Стойка образцов','Обе жилы здесь одинаковой длины и сечения, их температура одинакова.',[0,-40,-20]);
      stand(rack,0,-82,345,126);
      for(const s of [-1,1]){
        const g=part(s<0?'Алюминий':'Медь',s<0?'У алюминия выше удельное сопротивление, поэтому у левого образца больше сопротивление.':'В тех же условиях медный образец имеет меньшее сопротивление.',[s*46,38,14],95*s,0);
        const c=s<0?steel:cu;
        box(rack,s*95,-48,-18,86,62,59,slate,5);
        g.rotation.x=-.48;
        cyl(g,0,0,-23,44,103,s<0?blue:teal,'z');
        for(const z of [-59,20])ring(g,0,0,z,43,4,dark);
        cyl(g,0,0,39,36,31,c,'z');
        for(const r of [18,25,32])ring(g,0,0,55,r,.6,s<0?silver:brass);
        label(g,s<0?'Al':'Cu',0,0,56,38,27,ink,c);
        screen(rack,95*s,-64,43,107,21,s<0?'Алюминий':'Медь',s<0?'R больше':'R меньше');
      }
      b.action('Сравнить жилы','Размеры жил и температура одинаковы. Сопротивление алюминиевой жилы выше, чем медной.');
    }
    function fuse(){
      const tube=part('Корпус','Продольный разрез показывает вставку между двумя колпачками.',[0,51,-28]);
      const caps=part('Колпачки','Через торцевые контакты ток попадает в плавкую вставку.',[-60,-21,6]);
      const metal=part('Плавкий элемент','В узком месте выделяется больше тепла на единицу длины.',[0,8,49]);
      const sand=part('Кварцевый песок','Песок вокруг вставки отводит тепло от дуги и помогает ей погаснуть.',[12,-48,17]);
      shell(tube,0,0,0,54,249,white);
      for(const s of [-1,1]){
        cyl(caps,s*147,0,0,57,48,steel,'x');
        ring(caps,s*127,0,0,55,3,slate,'x');
        box(caps,s*183,0,0,44,15,41,brass,3);
        box(metal,s*72,3,5,114,17,8,cu,2);
        for(let i=0;i<3;i++)cyl(metal,s*(41+i*24),3,9,4,1,dark,'z');
      }
      box(sand,0,-31,-2,244,28,58,0xd4b886,8);
      for(let i=0;i<27;i++)cyl(sand,-116+i*9,-19+Math.sin(i*17)*3,18,5,12,i%3?0xeed7ab:0xc9a979,'z');
      const bridge=box(metal,0,3,5,31,6,7,cu);
      const arc=wire(metal,[[-16,3,6],[-8,10,6],[4,2,6],[9,9,6],[16,3,6]],3,light);
      b.motion(t=>{bridge.visible=t<.42;arc.visible=t>=.42&&t<.77;});
      screen(tube,0,44,23,123,24,'Вставка цела','Разрыв',.77);
      b.action('Показать разрыв','Сверхток расплавил узкую перемычку. В разрыве возникла и погасла дуга, ток прекратился.');
    }

    // Щитки, двигатель, генератор и измерители встречаются на нескольких стендах.
    function board(g,x,y,w,h,title,n=3){
      const p=at(g,x,y);
      S.finishRail?.(b,p,'panel',0,0,-12,w,{h,depth:34,color:slate})||box(p,0,0,-12,w,h,34,slate,4);
      plate(p,0,0,6,w-5,h-5);
      label(p,title,0,h*.32,10,w*.77,h*.19);
      const step=w*.77/n;
      for(let i=0;i<n;i++){
        const a=step*(i-(n-1)/2);
        box(p,a,-h*.1,14,step-1,h*.52,11,silver,1);
        box(p,a,-h*.1,22,step*.76,h*.14,8,ink,1);
        box(p,a,-h*.08,26,step*.74,h*.07,4,i?blue:teal,1);
        screw(p,a,-h*.28,20,Math.min(2,step/5)); S.finishBreaker?.(b,p,p,'mask',{w:step,h,at:[a,-h*.08,28]});
      }
      return p;
    }
    function kz(){
      const panel=part('Ввод','При сопротивлении петли 0,10 Ом расчёт даёт 2300 А.',[-44,16,0],-160);
      const cable=part('Кабель','На дальнем конце в петлю замыкания входит больше кабеля.',[0,-38,-25]);
      const sub=part('Щит мастерской','В промежуточной точке сопротивление петли 0,25 Ом, а расчётный ток 920 А.',[0,53,19],-17);
      const socket=part('Розетка верстака','У розетки сопротивление петли уже 0,50 Ом, а расчётный ток 460 А.',[49,0,30],151);
      board(panel,0,4,91,137,'Ввод');
      board(sub,0,1,86,109,'Щит');
      stand(cable,0,-80,407);
      for(const s of [-1,1])cyl(cable,0,12*s,-13,5,305,s<0?blue:cu,'x');
      box(socket,0,-17,-12,91,114,30,oak,3);
      plate(socket,0,0,8,78,78);
      if(S.lampFinish)S.lampFinish(b,socket,'outlet',{at:[0,0,11],k:.78,type:'bench'});else{ cyl(socket,0,0,14,30,7,silver,'z');
      ring(socket,0,0,20,30,4,white);
      for(const s of [-1,1])cyl(socket,s*12,0,18,4,3,ink,'z'); }
      for(const [g,a,c] of [[panel,'0,10 Ом','2300 А'],[sub,'0,25 Ом','920 А'],[socket,'0,50 Ом','460 А']]){
        screen(g,0,-60,28,90,21,a,c);
        led(g,0,-40,26,4,gold);
      }
      b.action('Сравнить токи КЗ','При 230 В ток КЗ по расчёту падает с 2300 А на вводе до 460 А у дальней розетки.');
    }
    function genset(g,x,y,k=1){
      const p=at(g,x,y,0,k);
      for(const z of [-32,32]){
        for(const s of [-1,1]){
          cyl(p,s*63,0,z,4,107,dark);
          cyl(p,0,s*53,z,4,126,dark,'x');
        }
        for(const x of [-63,63])cyl(p,x,53,z/2,4,33,dark,'z');
      }
      box(p,0,37,0,115,23,54,red,6);
      cyl(p,24,51,0,12,7,ink);
      box(p,-24,-12,0,59,61,51,steel,4);
      cyl(p,-25,-14,23,27,17,red,'z');
      cyl(p,-25,-14,33,19,4,ink,'z');
      for(let i=0;i<8;i++){
        const a=i*pi/4;
        box(p,-25+14*Math.sin(a),-14+14*Math.cos(a),36,3,7,2,steel).rotation.z=-a;
      }
      cyl(p,29,-17,0,28,55,slate,'x');
      for(let i=0;i<5;i++)ring(p,11+i*9,-17,0,28,2,steel,'x');
      box(p,30,10,26,49,26,16,dark,3);
      for(const x of [18,37])cyl(p,x,10,35,7,4,blue,'z');
      led(p,0,37,28,5,green,t=>t>.39); S.finishMotor?.(b,'setMotor',{unit:p});
      return p;
    }
    function generator(){
      const grid=part('Сеть','В положении 1 нагрузку дома питает только сеть.',[-45,11,0],-155,-4);
      const gen=part('Генератор','Положение 2 соответствует отдельному источнику справа.',[53,0,0],149,-16);
      const gear=part('Переключатель','Между источниками есть нулевое положение с разрывом цепи.',[0,41,-32],-19);
      const arm=part('Подвижный контакт','Одна контактная пластина выбирает один из двух вводов.',[78,64,52],-19,-12,23);
      board(grid,0,0,92,139,'Сеть');
      genset(gen,0,0);
      box(gear,0,0,-6,139,145,38,white,6);
      for(const s of [-1,1]){
        wire(gear,[[s*44,32,14],[s*59,53,1],[s*83,58,0],[s*99,37,0]],4,s<0?blue:cu);
        cyl(gear,s*44,32,17,9,10,brass,'z');
        label(gear,s<0?'1':'2',44*s,60,14,20,16);
      }
      label(gear,'0',0,60,14,20,16);
      box(arm,0,31,0,12,63,8,brass,2);
      cyl(arm,0,0,5,12,12,slate,'z');
      screw(arm,0,0,12,5);
      const a=label(gear,'Сеть',0,-48,14,108,24,white,blue);
      const off=label(gear,'0',0,-48,14,108,24);
      const z=label(gear,'Генератор',0,-48,14,108,24,white,teal);
      b.motion(t=>{
        const u=Math.min(1,Math.max(0,(t-.6)/.4))+Math.min(1,t/.4);
        arm.rotation.z=pi/4*(1-u);
        a.visible=u<.2;z.visible=u>1.8;off.visible=!a.visible&&!z.visible;
      });
      b.action('Перейти на генератор','Контакт покидает ввод сети, проходит через 0 и только затем соединяет нагрузку с генератором.');
    }

    // Двигатель в продольном разрезе. Ротор и крыльчатка вращаются вокруг общей оси.
    function motor(x,y,k,turn,fan=true){
      const stator=part('Статор','Обмотки в неподвижном корпусе создают вращающееся магнитное поле.',[-13,39,-30],x,y,0,k);
      const rotor=part('Ротор и вал','Ротор передаёт вращение через стальной вал на рабочую часть машины.',[57,-9,24],x,y,0,k);
      const cover=part('Подшипниковый щит','Боковой щит удерживает подшипник соосно с ротором.',[-49,-24,21],x,y,0,k);
      shell(stator,0,0,0,60,143,teal,pi*1.14);
      if(!S.finishMotor)for(let i=0;i<10;i++)shell(stator,-63+i*14,0,0,65,4,slate,pi*1.04);
      for(const s of [-1,1]){
        box(stator,0,s*44,0,135,13,39,slate,3);
        for(let i=0;i<6;i++)ring(stator,s*(46+4*i),0,0,41,3.8,cu,'x');
        box(stator,s*46,-66,0,36,13,97,teal,4);
        for(const z of [-36,36])cyl(stator,s*46,-58,z,6,6,steel);
        ring(stator,s*73,0,0,50,8,teal,'x');
      }
      box(stator,0,70,-4,68,24,50,teal,4);
      box(stator,0,85,-4,74,7,56,dark,2);
      cyl(stator,-42,70,-4,8,18,steel,'x');
      cyl(cover,-83,0,0,56,19,teal,'x');
      cyl(cover,-96,0,0,33,11,slate,'x');
      for(const i of [0,1,2,3]){
        const a=pi*.5*i+.65;
        cyl(cover,-94,44*Math.cos(a),44*Math.sin(a),5,7,silver,'x');
      }
      cyl(rotor,13,0,0,10,239,silver,'x');
      cyl(rotor,0,0,0,30,101,slate,'x');
      for(let i=0;i<12;i++){
        const a=pi*i/6;
        cyl(rotor,0,29*Math.sin(a),29*Math.cos(a),2.6,103,brass,'x');
      }
      for(const s of [-1,1]){
        cyl(rotor,s*52,0,0,31,5,steel,'x');
        ring(rotor,s*77,0,0,16,6,steel,'x');
      }
      if(!fan&&id==='gd-workshop'){
        cyl(rotor,117,0,0,35,27,steel,'x');
        cyl(rotor,132,0,0,27,6,slate,'x');
        for(let i=0;i<3;i++){
          const jaw=at(rotor,136);
          jaw.rotation.x=i*2*pi/3;
          box(jaw,0,18,0,21,24,12,silver,2);
        }
      }
      if(fan){
        cyl(rotor,118,0,0,18,20,brass,'x');
        for(let i=0;i<5;i++){
          const blade=at(rotor,118);
          blade.rotation.x=i*pi*.4;
          if(!S.finishMotor){box(blade,0,36,0,9,49,26,i?blue:gold,4).rotation.y=.5;}
        }
      }
      b.motion(t=>{rotor.rotation.x=turn(t);}); S.finishMotor?.(b,'openMotor',{stator,rotor,cover,id});
    }
    function drive(x,y,k,read,after){
      const p=part('Частотный привод','Инвертор задаёт частоту питания обмоток двигателя.',[-61,0,24],x,y,0,k);
      const guts=part('Звено постоянного тока','За дисплеем видны конденсаторы между выпрямителем и инвертором.',[0,28,-33],x,y,0,k);
      box(guts,0,0,-14,104,181,63,slate,6);
      box(guts,0,0,18,95,162,5,teal);
      for(const s of [-1,1]){
        cyl(guts,21*s,20,30,17,67,dark);
        cyl(guts,21*s,20,30,17.2,9,steel);
        for(let i=0;i<3;i++)screw(guts,s*(8+14*i),-64,28,5);
      }
      box(p,0,11,54,107,153,16,white,5);
      box(p,0,35,64,94,83,7,dark,3);
      screen(p,0,51,69,79,24,read,after);
      for(let i=0;i<3;i++)cyl(p,-26+i*26,15,69,9,6,[teal,steel,red][i],'z');
      for(let i=0;i<5;i++)box(p,0,-19-i*8,63,73,3,2,slate);
      wire(guts,[[0,-78,0],[39,-103,0],[83,-85,-34],[120,48,-34],[153,64,0]],5,ink); S.finishPanel?.(b,'drive',{p,guts});
    }
    function vfd(){
      drive(-142,4,.98,'50 Гц','40 Гц');
      motor(61,-14,1.05,t=>pi*(5*t-.5*t*t));
      b.action('Снизить до 40 Гц','У того же двигателя при 40 Гц поле вращается на одну пятую медленнее, чем при 50 Гц. Движение замедлено для показа.');
    }
    function tester(g,x,y,top,first,next,k=1){
      const p=at(g,x,y,0,k);
      S.trainingTools.tester(b,p,top==='1 × IΔn'?'time':'saved');

      label(p,top,0,64,29,92,19,white,dark);
      screen(p,0,32,30,94,29,first,next);






      return p;
    }
    function instruments(){
      const line=part('Фаза L','В одной фазе клещи видят ток нагрузки.',[-41,14,-21]);
      const neutral=part('Нейтраль N','Ток возвращается в обратном направлении, в этом примере утечки нет.',[46,14,-21]);
      const jaws=part('Магнитопровод','Внутри одного кольца поля встречных токов L и N компенсируются.',[0,51,29]);
      const meter=part('Токовые клещи','Дисплей показывает результат для проводников внутри губок.',[0,-51,36]);
      for(const s of [-1,1]){
        const x=s*110;
        for(const j of [-1,1]){
          const a=j<0?x-21:(s<0?x+30:x+21), g=j<0?line:neutral;
          cyl(g,a,55,0,6,136,j<0?cu:blue);
          label(g,j<0?'L':'N',a,120,8,20,17);
          wire(g,[[a,-13,0],[a,-25,-16],[a,-57,-34]],5,j<0?cu:blue);
        }
      }
      for(const i of [0,1]){
        const x=i?110:-131, r=i?46:32;
        const p=at(jaws,x,64,0);
        p.rotation.x=-1.02;
        S.trainingTools.jaw(b,p,jaws,x,r);



        S.trainingTools.clamp(b,meter,x,-37,r);

        label(meter,i?'L + N':'L',x,12,r+21,59,19,white,slate);
        screen(meter,x,-16,r+22,72,22,'— А',i?'0 А':'8,6 А');


      }
      b.action('Сверить показания','Слева внутри клещей только L, прибор видит 8,6 А. Справа L и N вместе, при отсутствии утечки получается 0 А.');
    }
    function insulation(){
      const a=part('Линия А','Показание 800 кОм соответствует 0,8 МОм.',[-47,-20,22]);
      const c=part('Линия Б','У линии Б показание 1,2 МОм уже указано в мегаомах.',[47,-20,22]);
      const sheet=part('Протокол','Результаты измерения сопротивления изоляции сравнивают в одних единицах.',[0,50,-23]);
      tester(a,-139,0,'Линия А','800 кОм','0,8 МОм');
      tester(c,139,0,'Линия Б','1,2 МОм');
      plate(sheet,0,0,-2,134,168,oak);
      box(sheet,0,0,3,124,159,3,white);
      if(S.paperFinish)S.paperFinish(b,sheet,'clip',{type:'log'});else box(sheet,0,77,6,58,13,5,steel,2);
      label(sheet,'Протокол',0,50,5,106,23);
      for(let i=0;i<4;i++)box(sheet,0,32-i*32,5,108,1,1,steel);
      swap(label(sheet,'А   800 кОм',0,16,6,106,21),label(sheet,'А   0,8 МОм',0,16,6,106,21,ink,light));
      label(sheet,'Б   1,2 МОм',0,-16,6,106,21);
      if(!S.paperFinish) wire(sheet,[[12,-61,7],[20,-55,8],[42,-62,8],[33,-52,8],[52,-54,8]],1,blue);
      b.action('Перевести в МОм','800 кОм равны 0,8 МОм. У линии А сопротивление изоляции ниже, чем у линии Б.');
    }

    function rcd(){
      const unit=part('УЗО','Внутри аппарата видны кольцевой трансформатор и механизм отключения.',[-45,0,-28],-102);
      const face=part('Кнопка «Тест»','В этом примере нажатие вызвало отключение, но время кнопка не измеряет.',[0,37,75],-102);
      const meter=part('Испытатель','В протокол попадают условия испытания и измеренное время отключения.',[52,0,9],104);
      box(unit,0,0,-5,122,175,55,silver,5);
      ring(unit,0,0,31,34,11,slate);
      for(let i=0;i<8;i++)ring(unit,0,0,31,34,1,cu).scale.setScalar(.8+i*.055);
      for(const s of [-1,1]){
        cyl(unit,s*13,0,31,4,126,s<0?cu:blue);
        for(const y of [-70,70])screw(unit,s*29,y,23,10);
      }
      box(face,0,0,49,121,112,23,white,5);
      label(face,'УЗО',-25,33,61,58,21);
      const button=at(face,31,30,66);
      cyl(button,0,0,0,15,12,gold,'z');
      label(button,'Т',0,0,6.1,19,17,ink,gold);
      box(face,0,-18,61,84,56,4,slate);
      const lever=at(face,0,-18,63);
      box(lever,0,0,10,76,15,23,dark,3);
      box(lever,0,0,25,83,14,9,blue,3); S.finishBreaker?.(b,unit,lever,'test',{face});
      b.motion(t=>{lever.rotation.x=t>.28?.67:-.67;button.position.z=66-5*Math.sin(t*pi);});
      tester(meter,0,0,'1 × IΔn','— мс','180 мс');


      b.action('Сравнить проверки','Кнопка «Тест» вызвала отключение. Отдельная запись испытателя для розеток при 1 × IΔn даёт 180 мс.');
    }
    function wall(g,w=414){
      box(g,0,-105,0,w,10,141,oak,3);
      box(g,0,0,-67,w,209,8,silver,3);
      box(g,0,-91,-59,w,18,8,white);
      for(const s of [-1,1])box(g,w/2*s,0,-67,6,210,11,slate);
    }
    function element(g,x,y,z,r,when){
      ring(g,x,y,z,r,3,steel,'y');
      for(const ratio of [.56,.81]){
        const coil=ring(g,x,y+1,z,r*ratio,2.4,red,'y');
        b.motion(t=>{coil.visible=when(t);});
      }
    }
    function faults(){
      const kitchen=part('Кухонная линия','В журнале два нагревателя одновременно работали на одной линии.',[0,-38,-25]);
      const trip=part('Автомат 16 А','При длительной перегрузке автомат отключился с задержкой.',[-47,25,15],-146,1);
      const kettle=part('Чайник','Первый прибор потреблял 11 А.',[-27,12,16],-15,-46);
      const tile=part('Электроплитка','Второй прибор добавил ещё 10 А к току линии.',[52,4,21],132,-71);
      wall(kitchen);
      box(trip,0,0,0,78,143,50,white,5);
      for(const s of [-1,1])screw(trip,0,s*55,26,8);
      label(trip,'16 А',0,29,26,62,20);
      box(trip,0,-12,28,52,49,7,slate);
      const lever=box(trip,0,-1,38,53,18,21,dark,3); S.finishBreaker?.(b,trip,lever,'trip');
      b.motion(t=>{lever.position.y=t>.84?-24:-1;});
      cyl(kettle,0,-46,0,46,15,dark);
      cyl(kettle,0,0,0,41,81,steel);
      cyl(kettle,0,43,0,41,7,ink);
      cyl(kettle,0,51,0,12,10,dark);
      wire(kettle,[[31,33,0],[62,21,0],[63,-25,0],[32,-38,0]],6,ink);
      box(kettle,-40,32,0,23,20,20,steel).rotation.z=.62;
      label(kettle,'11 А',0,0,42,58,21);
      box(tile,0,-8,0,122,40,107,white,5);
      cyl(tile,0,12,0,49,8,dark);
      element(tile,0,18,0,42,t=>t>.1&&t<.84);
      cyl(tile,37,-9,55,12,9,ink,'z');
      label(tile,'10 А',-15,-10,54,55,22);
      screen(kitchen,50,56,-54,182,32,'11 А','11 + 10 = 21 А');
      b.action('Повторить перегрузку','В журнале ток вырос до 21 А. Автомат на 16 А отключился с задержкой, и нагрев прекратился.');
    }
    function stove(x,y,power,delay){
      const cook=part('Варочная панель','Четыре конфорки вместе занимают '+power+' из мощности по проекту.',[-34,94,13],x,y);
      box(cook,0,0,0,135,10,109,ink,3);
      for(const i of [-1,1])for(const j of [-1,1])element(cook,33*i,6,24*j,i===j?19:15,t=>t>=delay);
      label(cook,power,0,-9,56,84,20,white,dark);
    }
    function oven(x,y,house){
      const g=part(house?'Плита':'Духовой шкаф',house?'В этой кухне плита занимает 9 кВт из выделенных 15 кВт.':'Духовка добавляет к вечерней нагрузке 3,5 кВт.',[-17,-15,49],x,y);
      box(g,0,0,0,140,110,110,steel,4);
      box(g,0,-9,55,123,75,5,ink,2);
      for(const s of [-1,1])cyl(g,s*48,39,57,9,8,dark,'z');
      for(let i=0;i<4;i++)box(g,0,-32+i*12,59,101,2,2,slate);
      box(g,0,24,64,118,6,14,silver,2);
      if(!house){
        const lamp=box(g,0,-9,58,106,58,1,0xbd6b29);
        b.motion(t=>{lamp.visible=t>=.48;});
        label(g,'3,5 кВт',0,-12,61,76,20);
      }
    }
    function boiler(x,y,k){
      const caseB=part('Котёл','Котёл отвечает за отопление дома.',[58,12,38],x,y,0,k);
      box(caseB,0,0,0,96,125,55,white,7);
      box(caseB,0,-30,29,79,36,6,slate,2);
      for(const s of [-1,1]){
        cyl(caseB,25*s,-81,0,6,37,cu);
        cyl(caseB,25*s,-67,0,8,12,brass);
        cyl(caseB,23*s,-30,34,9,5,white,'z');
      }
      led(caseB,0,-30,32,5,green,t=>t>=.68||id==='gd-generator'&&t<.15);
      return caseB;
    }
    function kitchen(house){
      const room=part(house?'Ввод дома':'Квартирный щит',house?'На вводе дома доступно 15 кВт, из них 3 кВт уже занимают прочие приборы.':'Лимит квартиры 11 кВт, варочная панель и духовка питаются по разным линиям.',[0,-30,-44]);
      wall(room);
      const panel=board(room,-148,13,91,157,house?'Ввод':'ЩК',house?3:4);
      panel.position.z=-29;
      if(house)screen(room,0,73,-54,161,27,'12 / 15 кВт','15 / 15 кВт',.68);
      else{
        box(room,0,73,-54,168,34,5,ink,2);
        const readings=['0 / 11 кВт','6,5 / 11 кВт','10 / 11 кВт'].map(text=>label(room,text,0,73,-51.3,161,27,ink,0xc3e7d4));
        b.motion(t=>{const selected=t<.14?0:t<.48?1:2;readings.forEach((face,i)=>{face.visible=i===selected;});});
      }
      for(let i=0;i<(house?5:11);i++){
        const step=house?31:14;
        const x=house?-62+i*step:-70+i*step;
        box(room,x,44,-58,step-2,12,5,slate);
        const load=box(room,x,44,-54,step-2,12,3,house&&i===4?teal:blue);
        b.motion(t=>{
          const half=!house&&i===6&&t>=.14&&t<.48;
          load.visible=house?i!==4||t>=.68:i<(t>=.48?10:t>=.14?6.5:0);
          if(!house&&i===6){load.scale.x=half?.5:1;load.position.x=half?x-(step-2)*.25:x;}
        });
      }
      stove(-12,14,house?'9 кВт':'6,5 кВт',house?0:.14);
      oven(-12,-45,house);
      if(house){
        const g=boiler(139,25,1.14);
        screen(g,0,16,30,74,22,'0 кВт','3 кВт',.68);
        const pipe=part('Контур отопления','Из ступеней котла в оставшиеся 3 кВт помещается одна.',[11,-26,20]);
        for(let i=0;i<9;i++)box(pipe,80+14*i,-78,0,12,41,38,white,4);
        for(const y of [-91,-66])cyl(pipe,136,y,0,6,128,steel,'x');
        b.action('Добавить отопление','Плита и прочие приборы занимают 12 кВт. Одна ступень котла на 3 кВт доводит нагрузку до 15 кВт.');
      }else{
        const sink=part('Столешница','После включения панели и духовки на остальные приборы остаётся 1 кВт.',[57,10,6],137);
        box(sink,0,-46,0,136,108,109,white,4);
        box(sink,0,12,0,141,11,114,oak,3);
        box(sink,0,18,0,103,4,72,steel,2);
        box(sink,0,20,0,88,2,59,slate);
        wire(sink,[[0,14,-41],[0,62,-41],[0,64,-4],[0,52,-3]],4,steel);
        box(sink,0,-42,55,2,97,1,slate);
        for(const s of [-1,1])box(sink,s*15,-22,58,4,32,8,steel,1);
        b.action('Приготовить ужин','Варочная панель и духовка вместе занимают 10 кВт из 11 кВт. На остальные приборы остаётся 1 кВт.');
      }
    }
    function reserve(){
      const boardG=part('Резервный щит','АВР переводит на резерв выбранные группы дома.',[0,50,-35]);
      const gen=part('Генератор','В расчёте мощности учитывают пуск насоса.',[-54,-12,10]);
      const pump=part('Насос','Вода в доме зависит от работы насоса.',[0,-44,27],42,-58);
      const router=part('Роутер','Резервная группа связи питает роутер.',[40,-38,15],155,-65);
      const heat=boiler(-66,-23,.79);
      label(heat,'Тепло',0,14,29,75,23);
      wall(boardG);
      genset(gen,-149,-58,.72);
      box(boardG,0,62,-33,223,74,52,slate,4);
      plate(boardG,0,62,-6,216,68);
      screen(boardG,0,62,0,88,24,'Сеть','Резерв',.68);
      for(const s of [-1,1]){
        const x=s*74;
        label(boardG,s<0?'KM1':'KM2',x,73,-2,43,16);
        led(boardG,x,48,0,7,teal,s<0?t=>t<.15:t=>t>.68);
      }
      for(const x of [-65,42,151])wire(boardG,[[x*.5,31,-46],[x,17,-49],[x,-50,-49],[x,-55,-13]],3,teal);
      cyl(pump,0,0,0,33,61,blue,'z');
      cyl(pump,0,0,32,26,9,steel,'z');
      cyl(pump,0,0,39,13,12,brass,'z');
      box(pump,0,-36,0,78,10,67,slate);
      cyl(pump,16,35,0,9,35,blue);
      ring(pump,16,52,0,11,4,brass,'y'); S.finishMotor?.(b,'smallPump',{pump});
      box(router,0,0,0,89,29,62,white,6);
      for(const x of [-36,36])cyl(router,x,39,-24,3,80,dark);
      for(let i=0;i<5;i++)led(router,-26+13*i,0,31,3,green,t=>t<.15||t>.68);
      b.action('Потеря сети','АВР разомкнул KM1. После запуска генератора KM2 вернул питание котлу, насосу и роутеру.');
    }
    function pump(){
      const body=part('Корпус насоса','Вода выходит из корпуса через верхний патрубок.',[51,0,36],130,-49);
      const pipe=part('Напорная труба','Датчик и манометр относятся к одному участку трубы.',[16,47,-17]);
      const sense=part('Датчик давления','В примере на рисунке 0–10 бар соответствуют 4–20 мА.',[55,30,11],106,78);
      motor(5,-49,.84,t=>t*t*pi*6,false);
      drive(-153,-27,.82,'4 мА','13,6 мА');
      cyl(body,0,0,0,53,70,blue,'x');
      cyl(body,37,0,0,46,10,teal,'x');
      cyl(body,55,0,0,21,38,steel,'x');
      cyl(body,78,0,0,30,9,slate,'x');
      cyl(body,83,0,0,15,2,dark,'x');
      for(const s of [-1,1])box(body,s*25,-53,0,14,16,61,slate); S.finishMotor?.(b,'inlinePump',{body});
      cyl(body,0,44,0,16,48,blue);
      cyl(body,0,68,0,25,9,steel);
      cyl(pipe,127,33,0,14,32,steel);
      cyl(pipe,100,44,0,14,216,steel,'x');
      for(const x of [6,193])cyl(pipe,x,44,0,22,10,slate,'x');
      cyl(pipe,34,76,0,7,45,brass);
      dial(pipe,34,106,11,37,1.22,-.244,'бар');
      cyl(sense,0,0,0,12,48,steel);
      cyl(sense,0,-14,0,15,9,brass);
      box(sense,0,27,0,36,30,36,dark,4);
      wire(sense,[[0,39,0],[-8,60,-34],[-182,45,-43],[-252,-30,-42],[-259,-57,0]],3,ink);
      plate(pipe,-88,87,-6,139,65,slate);
      screen(pipe,-88,98,1,120,26,'0 бар','6 бар');
      label(pipe,'0–10 бар',-88,69,2,119,22); S.finishPanel?.(b,'pressure',{pipe,sense});
      b.action('Поднять давление','По шкале рисунка при 0 бар сигнал уже равен 4 мА. При 6 бар он вырастает до 13,6 мА.');
    }

    function office(){
      const room=part('Щит учёта','В этом проекте от ЩУ питаются три разных щита этажа.',[0,-34,-47]);
      const work=part('ЩР-1 · Столы','Розетки рабочих мест относятся к ЩР-1.',[-26,-12,29],-119);
      const rack=part('ЩР-2 · Серверная','Новый серверный шкаф добавляет нагрузку именно ЩР-2.',[47,4,36]);
      const lightG=part('ЩО · Свет','Светильники зала относятся к отдельному щиту освещения.',[0,50,5]);
      wall(room);
      const main=board(room,-153,51,73,93,'ЩУ',3);
      main.position.z=-31;
      for(const [g,x,s] of [[work,-42,'ЩР-1'],[rack,60,'ЩР-2'],[lightG,154,'ЩО']]){
        box(g,x-(g===work?-119:0),68,-50,75,47,19,white,3);
        label(g,s,x-(g===work?-119:0),68,-39,64,22);
        const cable=wire(room,[[-118,55,-55],[-100,96,-56],[x,96,-56],[x,87,-52]],2.5,slate);
        cable.position.z+=x*.013;
      }
      box(work,0,-37,0,157,8,79,oak,3);
      for(const x of [-66,66])box(work,x,-70,0,6,63,70,slate);
      box(work,0,-26,-13,9,23,10,steel);
      box(work,0,3,-13,89,51,11,dark,3);
      box(work,0,4,-7,81,41,2,blue);
      for(let i=0;i<3;i++)box(work,-9,15-i*10,-5,50-i*6,4,1,silver);
      box(work,-6,-31,20,63,5,21,slate,2);
      box(work,52,-31,20,11,6,16,white,3);
      box(work,23,-68,53,56,8,40,teal,3);
      box(work,23,-46,71,55,43,9,teal,4);
      cyl(work,23,-85,53,4,29,dark);
      cyl(work,23,-98,53,22,4,dark);
      box(lightG,-76,148,30,168,4,8,steel);
      for(const x of [-119,-34]){
        box(lightG,x,125,30,77,12,39,slate,2);
        box(lightG,x,119,30,72,5,36,light); S.lampFinish?.(b,lightG,'linear',{at:[x,119,30],w:72,h:5,d:36});
        for(const s of [-1,1])cyl(lightG,x+s*29,139,30,1,18,steel);
      }
      for(const i of [0,1]){
        const p=at(rack,62+i*87,-37,0);
        box(p,0,0,0,74,126,85,dark,3);
        for(let j=0;j<6;j++){
          box(p,0,47-j*18,45,65,15,7,slate,1);
          for(let l=0;l<3;l++)box(p,-19+l*10,47-j*18,49,6,8,1,ink);
          cyl(p,22,47-j*18,49,2,3,green,'z');
        }
        if(i)b.motion(t=>{p.visible=t>.12;p.position.x=149+43*(1-t);});
      }
      screen(rack,103,34,32,115,22,'1 шкаф','2 шкафа');
      b.action('Добавить шкаф','Новый серверный шкаф увеличил нагрузку ЩР-2. Рабочие места и свет остались на прежних щитах.');
    }
    function lighting(){
      const room=part('Офисный этаж','У окна, в коридоре и на лестнице свет получает разные команды.',[0,-33,-40]);
      const key=part('Кнопка у окна','У окна освещение меняют кнопкой.',[-54,21,8],-138);
      const pir=part('Датчик движения','Движение в коридоре вызывает команду на включение света.',[0,43,31]);
      const timer=part('Таймер лестницы','Лестничный свет управляется по времени.',[56,16,11],137);
      wall(room);
      for(const x of [-69,69])box(room,x,0,-18,6,201,101,white);
      box(key,0,-10,-54,110,133,10,white,2);
      for(const s of [-1,1])box(key,s*25,-10,-48,44,121,4,0x89bad3);
      plate(key,32,-40,-27,34,38);
      const windowKey=box(key,32,-40,-21,19,23,8,steel,2); S.lampFinish?.(b,key,'rocker',{at:[32,-40,-21],key:windowKey,w:19,h:23,z:4});
      box(pir,0,-29,-56,90,142,12,oak,2);
      box(pir,0,0,-49,61,65,4,0x7295a8);
      cyl(pir,32,-33,-43,5,11,brass,'z');
      cyl(pir,0,57,-38,22,15,white,'z');
      for(let i=0;i<4;i++)cyl(pir,0,57,-28+i*3,16-2*i,4,steel,'z');
      for(let i=0;i<6;i++)box(timer,0,-94+8*i,50-20*i,103,12+16*i,21,slate,2);
      dial(timer,0,32,-35,31,.85,.85,'ч');
      for(const [g,name] of [[key,'Кнопка'],[pir,'Датчик'],[timer,'Таймер']]){
        box(g,0,87,4,102,12,80,slate,3);
        box(g,0,78,4,93,9,74,silver,2);
        const glow=box(g,0,77,5,95,11,75,light,2); S.lampFinish?.(b,g,'linear',{at:[0,77,5],glow,w:95,h:11,d:75});
        label(g,name,0,-86,67,103,22);
        b.motion(t=>{glow.visible=g!==pir||t>.41;});
      }
      const person=at(pir,-37,-43,43);
      cyl(person,0,36,0,12,15,oak,'z');
      box(person,0,4,0,27,42,19,teal,7);
      for(const s of [-1,1])box(person,8*s,-33,0,11,40,12,ink,3).rotation.z=s*.16;
      b.motion(t=>{person.position.x=-37+65*t;});
      b.action('Пройти по коридору','Датчик включил свет в коридоре. Свет у окна и на лестнице от этой команды не изменился.');
    }
    function workshop(){
      const lathe=part('Станина','На станке один двигатель обслуживает оба направления вращения.',[0,-8,-28]);
      const km1=part('KM1 · Вперёд','Контактор прямого хода уже замкнут.',[-49,34,3]);
      const km2=part('KM2 · Назад','Подвижная часть KM2 упирается в блокировку.',[31,40,3]);
      const lock=part('Блокировка','Пока включён KM1, второй контактор не может замкнуться.',[-5,8,57]);
      stand(lathe,0,-101,412,135);
      motor(83,-37,.8,t=>t*2.7*pi,false);
      box(lathe,-112,-6,-33,183,181,31,slate,5);
      for(const [g,x,s] of [[km1,-157,'KM1'],[km2,-68,'KM2']]){
        box(g,x,0,0,77,144,48,white,4);
        for(const j of [-1,0,1])for(const i of [-1,1])screw(g,x+j*23,i*59,25,6);
        box(g,x,0,27,68,85,11,slate,3);
        label(g,s,x,29,34,60,21);
        const slider=box(g,x,x<-100?-12:6,40,51,21,15,x<-100?teal:steel,3);
        led(g,x,-31,34,5,x<-100?green:red,x<-100?()=>true:t=>t>.39);
        if(g===km2)b.motion(t=>{slider.position.y=6-8*Math.sin(pi*t);});
      }
      box(lock,-112,-22,42,12,54,18,brass,2);
      box(lock,-94,-21,42,52,10,18,brass,2);
      screw(lock,-112,-21,52,5);
      box(lathe,8,80,-32,23,71,13,slate);
      box(lathe,84,102,-32,185,51,13,slate,3);
      screen(lathe,84,102,-23,164,26,'Вперёд','Реверс закрыт');
      b.action('Запросить реверс','KM1 остаётся замкнутым. Блокировка остановила второй контактор, вал сохраняет направление вращения.');
    }
    function entrance(){
      const house=part('72 квартиры','Для 72 квартир с электроплитами берут значение между строками для 60 и 100 квартир.',[-49,22,-23],-112);
      const lift=part('Лифт','Нагрузка лифта учитывается отдельно от квартир.',[0,37,43],-11);
      const bus=part('ВРУ','На вводе дома сходятся расчётные нагрузки квартир и лифтов.',[51,0,-33],115,-21);
      const doc=part('Расчётный лист','По таблице 60 квартир дают 1,7 кВт на квартиру, а 100 квартир дают 1,5 кВт.',[36,-28,52],117,78);
      box(house,0,0,-16,151,213,94,0xddd2bb,3);
      box(house,0,110,-16,164,9,103,slate,2);
      for(let i=0;i<9;i++){
        box(house,0,-83+20*i,33,151,3,7,white);
        for(let j=0;j<8;j++){
          const x=-64+18*j,y=-73+i*20;
          box(house,x,y,32,13,16,4,(i*5+j)%4?slate:light);
        }
      }
      label(house,'72 квартиры',0,-95,32,132,19,ink,white);
      box(lift,0,0,-26,45,213,39,slate);
      for(const s of [-1,1])cyl(lift,18*s,0,6,2,207,steel);
      const cabin=at(lift,0,-67,6);
      box(cabin,0,0,0,36,50,31,steel,2);
      box(cabin,0,0,16,2,47,1,ink);
      cyl(lift,0,91,5,12,19,brass,'z');
      b.motion(t=>{cabin.position.y=-67+122*t;});
      box(bus,0,-11,-5,157,145,73,slate,4);
      for(const x of [-37,37]){
        box(bus,x,-11,33,72,137,6,silver,2);
        box(bus,x,23,38,51,32,6,dark,2);
        for(let i=0;i<3;i++)cyl(bus,x-14+14*i,23,43,4,5,[gold,green,red][i],'z');
        box(bus,x+22,-13,39,5,29,8,ink,1);
        for(let i=0;i<4;i++)box(bus,x,-49-i*5,37,44,2,2,slate);
      }
      label(bus,'ВРУ',31,-14,37,44,21,ink,white);
      plate(doc,0,0,9,164,79,oak);
      box(doc,0,0,13,153,75,3,white);
      if(S.paperFinish)S.paperFinish(b,doc,'vru',{swap,light});else{ for(const s of [-1,1])label(doc,s<0?'60    1,70 кВт':'100    1,50 кВт',0,-s*23,15,138,19);
      swap(label(doc,'72    ? кВт',0,0,15,138,22,ink,light),label(doc,'72    1,64 кВт',0,0,15,138,22,ink,light)); }
      b.action('Найти для 72 квартир','Между 60 и 100 квартирами пройдено 12 из 40. Получается 1,64 кВт на квартиру. Лифт считают отдельно.');
    }
    const scenes={charge,resistivity,joule,magnet,unbalance,body,touch,'protect-classes':protection,
      aluminium,fuse,kz,generator,vfd,instruments,insulation,'rcd-test':rcd,faults,
      'gd-flat':()=>kitchen(false),'gd-house3':()=>kitchen(true),'gd-generator':reserve,'gd-pump':pump,
      'gd-office':office,'gd-light':lighting,'gd-workshop':workshop,'gd-vru':entrance};
    scenes[id]();
  }
  for(const id of ['charge','resistivity','joule','magnet','unbalance','body','touch','protect-classes',
    'aluminium','fuse','kz','generator','vfd','instruments','insulation','rcd-test','faults','gd-flat',
    'gd-house3','gd-generator','gd-pump','gd-office','gd-light','gd-workshop','gd-vru']){
    (S.simExhibits||={})[id]=build;
  }
})();
