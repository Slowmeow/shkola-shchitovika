/* Стенды 25–49. Объекты и показания относятся к иллюстрациям sim-atlas.
   Зазоры механизмов и сечения деталей увеличены для разбора. */
(function(){
  'use strict';
  const S=window.SHK;
  const white=0xf3f2e9, porcelain=0xdce3e2, grey=0x9dafb5, steel=0x71858d,
    slate=0x40525c, ink=0x192932, brass=0xd29b48, cu=0xc16b36, brown=0x954a2b,
    blue=0x2479c2, teal=0x107f79, green=0x248655, mint=0x80e7b5,
    gold=0xf6be41, red=0xcc4734, orange=0xf48238, light=0xffed96;
  const pi=Math.PI;
  function build(b,id){
    const part=(...a)=>b.part(...a), box=(...a)=>b.box(...a), cyl=(...a)=>b.cyl(...a),
      wire=(...a)=>b.wire(...a), label=(...a)=>b.label(...a), ring=(...a)=>b.ring(...a),
      disc=(p,x,y,z,r,d,c)=>cyl(p,x,y,z,r,d,c,'z');
    const moves=[];
    function group(p,x=0,y=0,z=0,k=1){
      const o=new b.T.Group();
      o.position.set(x,y,z);o.scale.setScalar(k);p.add(o);return o;
    }
    function pair(first,second,start=.5){
      moves.push(t=>{first.visible=t<start;second.visible=t>=start;});
    }
    function display(p,x,y,z,w,h,before,after,at=.5){
      box(p,x,y,z,w+7,h+7,5,ink,2);
      const screen=s=>label(p,s,x,y,z+2.7,w,h,mint,0x173733);
      const a=screen(before);
      if(after) pair(a,screen(after),at);
    }
    function screw(p,x,y,z,r=6){ if(S.fastener)return S.fastener(b,p,x,y,z,r,'supply');
      disc(p,x,y,z,r*1.14,2,slate);
      disc(p,x,y,z+1.6,r,2.4,grey);
      box(p,x,y,z+2.9,r*1.65,r*.32,.5,slate).rotation.z=.64;
      box(p,x,y,z+2.9,r*.33,r,.5,slate).rotation.z=.64;
    }
    function led(p,x,y,z,r,on=mint,off=slate,at=.5){
      disc(p,x,y,z,r+2,3,ink);
      pair(disc(p,x,y,z+2,r,3,off),disc(p,x,y,z+2,r,3,on),at);
    }
    function foot(p,x,y,z,w,d){
      S.finishRail?.(b,p,'plinth',x,y,z,w,{h:d,color:slate})||box(p,x,y,z,w,10,d,slate,3);
      for(const side of [-1,1])box(p,x+side*(w/2-13),y-6,z,18,4,d-14,ink,2);
    }
    function rail(p,x,y,w,z=-44){ if(S.finishRail)return S.finishRail(b,p,'supply',x,y,z,w);
      box(p,x,y,z,w,58,4,steel,1);
      for(const s of [-1,1]){
        box(p,x,y+s*28,z+5,w,4,11,grey,1);
        box(p,x,y+s*33,z+10,w,12,3,porcelain,1);
      }
      for(let i=12;i<w-8;i+=24)box(p,x-w/2+i,y,z+2,16,6,1,slate,.5);
    }
    // Корпус с уступами у зажимов. Ось рукоятки неподвижна при переключении.
    function housing(p,n,band){
      const w=46*n-1;
      box(p,0,0,-12,w,190,42,porcelain,4);
      box(p,0,0,18,w,112,39,white,3);
      box(p,0,49,38,w-3,8,2,band,1);
      for(const s of [-1,1]){
        box(p,0,s*60,10,w,10,20,porcelain,2);
        box(p,0,s*90,10,w-2,7,5,grey,1);
        for(let i=0;i<n;i++){
          const x=(i-(n-1)/2)*46;
          disc(p,x,s*75,9,12,2,grey);
          disc(p,x,s*75,10,10,1,ink);
          screw(p,x,s*75,10,7.6);
          box(p,x,s*95,-11,19,1,16,ink);
        }
      }
      box(p,0,-96,-24,w*.56,6,13,slate,2);
    }
    function breaker(p,x,y,k,name,n=1,band=blue,test=false){
      const g=group(p,x,y,0,k),w=46*n-1;
      housing(g,n,band);
      const cx=test?-17:0, grip=test?36:w-13;
      if(name)label(g,name,0,30,38,w-5,20,ink,white);
      box(g,cx,-9,39,grip+7,47,5,slate,2);
      box(g,cx,-9,42,grip,41,3,ink,1);
      const pivot=group(g,cx,-9,43);
      cyl(pivot,0,0,0,9,grip-1,band,'x');
      box(pivot,0,0,11,grip-2,13,22,band,2);
      box(pivot,0,0,22,grip,16,7,band,2);
      box(pivot,0,0,26,grip*.62,2,1,white);
      pivot.rotation.x=-.69;
      if(test){
        disc(g,23,-8,39,13,4,grey);disc(g,23,-8,43,10,8,gold);
        label(g,'T',23,-8,47.3,12,12,ink,gold);
      }
      box(g,0,-44,38,w-10,9,2,porcelain,1);
      for(let i=0;i<3;i++)box(g,-w/2+11+i*5,-44,39.2,2,5,.6,steel); if(name!=='QS') S.finishBreaker?.(b,g,pivot,'row',{n,w,rcd:test});
      return pivot;
    }
    const trip=(pivot,delay=0)=>moves.push(t=>{
      pivot.rotation.x=-.69+1.38*Math.max(0,(t-delay)/(1-delay));
    });
    function moduleRow(w){
      const p=part('DIN-рейка','Профиль удерживает аппараты в одном ряду.',[0,0,-62]);
      rail(p,0,0,w);
      for(const x of [13-w/2,w/2-13])screw(p,x,0,-40,6);
      return p;
    }
    // Проводники с указателями направления для одного момента переменного тока.
    function pointer(p,x,y,z,s,c){
      const g=group(p,x,y,z);g.rotation.z=s>0?-pi/2:pi/2;
      const cone=new b.T.Mesh(new b.T.ConeGeometry(13,25,24),new b.T.MeshStandardMaterial({color:c}));
      g.add(cone);return g;
    }
    function outlet(p,x,y,z,k=1){ if(S.lampFinish)return S.lampFinish(b,p,'outlet',{at:[x,y,z],k,type:'frame'});
      const g=group(p,x,y,z,k);
      box(g,0,0,0,94,94,19,white,7);disc(g,0,0,10,37,5,grey);
      disc(g,0,0,13,34,4,porcelain);ring(g,0,0,16,35,3,white);
      for(const s of [-1,1]){
        disc(g,s*16,0,15,6,1,slate);disc(g,s*16,0,16,4.6,1,ink);
        box(g,0,s*28,17,9,13,5,brass,2);
      }
      screw(g,0,0,15,3.8);
    }
    function bulb(p,x,y,z,k=1,from=grey,to=light){ if(S.lampFinish){const lit=S.lampFinish(b,p,'bulb',{at:[x,y,z],k});moves.push(t=>{lit.visible=(t<.5?from:to)===light;});return;}
      const g=group(p,x,y,z,k);
      box(g,0,19,-22,64,76,15,slate,5);cyl(g,0,41,0,19,23,porcelain);
      for(let i=0;i<4;i++)cyl(g,0,29+i*5,0,17,3,steel);
      cyl(g,0,23,0,15,13,white);
      const globe=c=>{
        const m=new b.T.Mesh(new b.T.SphereGeometry(27,24,16),new b.T.MeshStandardMaterial({color:c,emissive:c===light?0x75500d:0}));
        g.add(m);return m;
      };
      pair(globe(from),globe(to));
    }
    function heater(p,x,y,k=1,from=cu,to=orange){
      const g=group(p,x,y,0,k);
      box(g,0,0,0,133,138,52,porcelain,9);
      box(g,0,6,27,118,92,7,slate,3);
      box(g,0,6,31,104,82,3,ink,1);
      for(let i=0;i<3;i++){
        const h=32-i*26;
        const row=c=>wire(g,[[-44,h-6,36],[-48,h+3,36],[-40,h+7,36],[40,h+7,36],[48,h+3,36],[44,h-6,36],[0,h-6,36],[-44,h-6,36]],3.8,c);
        pair(row(from),row(to));
      }
      for(let i=-2;i<=2;i++)box(g,i*21,6,42,2,87,2,grey);
      for(const side of [-1,1]){
        box(g,side*46,-72,0,22,10,59,slate,3);
        disc(g,side*45,-53,28,10,8,slate);
        box(g,side*45,-48,32,2,6,1,white);
      }
      led(g,0,-53,26,5,to,from);
    }

    switch(id){
    case 'rcd': {
      const core=part('Магнитопровод','Оба проводника проходят через кольцо, где их магнитные поля при равных встречных токах компенсируются.',[0,0,-36]);
      const torus=group(core);torus.rotation.y=1.02;
      ring(torus,0,0,0,68,16,slate);
      for(const z of [-5,5])ring(torus,0,0,z,68,12,steel);
      const winding=part('Вторичная обмотка','При переменном небалансе магнитный поток в кольце наводит напряжение в обмотке.',[0,56,22]);
      const coils=group(winding);coils.rotation.y=1.02;
      for(let i=-6;i<=6;i++){
        const angle=i*.082,turn=group(coils,-68*Math.sin(angle),68*Math.cos(angle),0);
        turn.rotation.z=angle;ring(turn,0,0,0,19,2.5,cu,'x');
      }
      const l=part('Фаза L','В выбранный момент ток идёт по верхнему проводнику к нагрузке.',[0,58,10]);
      const n=part('Нейтраль N','При утечке часть тока возвращается в обход кольца.',[0,-39,18]);
      for(const [p,y,s,c] of [[l,21,1,brown],[n,-21,-1,blue]]){
        cyl(p,0,y,0,9,346,c,'x');
        for(const x of [-183,183])cyl(p,x,y,0,6,21,cu,'x');
        const a=pointer(p,90*s,y,0,s,s>0?gold:0x79c6ff);
        moves.push(t=>a.position.x=s*(90+56*t));
      }
      label(l,'L · 5,00 А',-117,48,3,108,24,white,brown);
      pair(label(n,'N · 5,00 А',-117,-50,3,108,24,white,blue),label(n,'N · 4,98 А',-117,-50,3,108,24,white,blue));
      const meter=part('Разность токов','При одинаковой форме токов разность в этом примере равна 5,00 − 4,98 = 0,02 А = 20 мА.',[53,-8,26]);
      wire(winding,[[18,74,-20],[62,84,-50],[99,50,-61],[121,-39,-53]],2.6,cu);
      wire(winding,[[-17,73,25],[28,92,6],[91,82,-49],[138,-39,-54]],2.6,cu);
      box(meter,127,-64,-27,122,53,60,slate,6);display(meter,127,-64,4,100,29,'0 мА','20 мА'); S.finishPanel?.(b,'difference',{meter});
      b.action('Показать утечку','По нейтрали возвращается 4,98 А из 5,00 А. Разность составляет 20 мА.');
      break;
    }
    case 'rcbo': {
      moduleRow(370);
      const a=part('УЗО','В паре слева УЗО реагирует на разность токов.',[-41,14,24]);
      const m=part('Автомат','При сверхтоке в левом варианте срабатывает отдельный автомат.',[0,-31,47]);
      const d=part('Дифавтомат','В одном корпусе справа совмещены защита от сверхтока и защита от утечки.',[42,20,22]);
      breaker(a,-111,0,1,'УЗО',2,teal,true);
      trip(breaker(m,-41,0,1,'C16'));
      trip(breaker(d,103,0,1,'АВДТ  C16',2,teal,true));
      label(a,'УЗО + автомат',-87,-116,0,154,23,white,slate);
      label(d,'Дифавтомат',103,-116,0,146,23,white,teal);
      b.action('Сравнить при КЗ','При коротком замыкании без утечки слева сработал автомат, справа сработал дифавтомат.');
      break;
    }
    case 'rcd-select': {
      moduleRow(374);
      const a=part('Вводное УЗО S','Выдержка вводного УЗО оставляет время на отключение повреждённой группы.',[-37,0,12]);
      const m=part('УЗО группы','Групповое УЗО прерывает ток утечки до конца выдержки вводного.',[0,37,39]);
      const d=part('Соседняя линия','Когда ввод остаётся включённым, свет на исправной линии продолжает гореть.',[41,8,24]);
      breaker(a,-119,0,1,'Ввод  S',2,slate,true);
      trip(breaker(m,0,0,1,'Группа',2,teal,true),.23);
      bulb(d,128,-5,11,1.3,light,light);
      wire(a,[[-120,95,-10],[-119,112,-10],[-83,117,-10],[-19,115,-10],[-17,95,-10]],4,slate);
      wire(d,[[-86,115,-10],[-5,121,-10],[90,115,-10],[128,89,-10],[128,55,-10]],3.5,slate);
      led(m,23,-32,39,6,slate,mint,.61);
      for(const [p,x,w,c] of [[a,-119,91,steel],[m,0,32,teal]]){
        label(p,p===a?'Выдержка':'Отключение',x,-109,6,112,19,white,slate);
        box(p,x,-127,0,96,13,8,ink,3);
        const bar=group(p,x-45,-127,5);
        box(bar,w/2,0,0,w,8,3,c,1);
        moves.push(t=>bar.scale.x=Math.max(.02,Math.min(1,t*(p===a ? .62 : 1.55))));
      }
      b.action('Утечка в группе','Группа успела отключиться. Выдержка ввода ещё не закончилась, соседняя линия осталась под напряжением.');
      break;
    }
    case 'spd': {
      const base=part('Основание УЗИП','Контакты основания соединяют сменный модуль с цепью стенда.',[-25,0,-38]);
      const cart=part('Сменный модуль','При импульсе варистор проводит ток и ограничивает напряжение.',[-17,10,42]);
      const lid=part('Крышка модуля','Под крышкой виден дисковый варистор с двумя выводами.',[-64,-24,87]);
      const osc=part('Осциллограф','Красная линия показывает исходный импульс, бирюзовая показывает остаточное напряжение.',[34,0,10]);
      const h=group(base,-132);
      housing(h,2,slate);
      for(const s of [-1,1])box(h,0,43*s,40,28,8,7,brass);
      const c=group(cart,-132,0,39);
      box(c,0,0,3,78,100,6,slate,3);
      disc(c,0,0,14,32,14,blue);
      disc(c,0,0,21,24,1,0x448ecc);
      for(const s of [-1,1])wire(c,[[s*14,s*9,22],[s*16,s*28,22],[s*8,s*43,6]],3,cu);
      const f=group(lid,-132,0,39);
      box(f,0,0,30,83,104,9,red,4);
      for(const s of [-1,1])box(f,s*40,0,15,4,99,26,red,1);
      box(f,0,24,35,41,15,3,ink,1);box(f,0,24,37,35,10,2,mint);
      label(f,'УЗИП',0,-2,35,70,21,white,red);
      for(let j=0;j<4;j++)box(f,0,-24-j*5,35,48,2,2,brown);
      box(osc,61,-13,-6,248,167,84,slate,9);
      foot(osc,61,-99,-6,229,75);box(osc,61,1,36,229,122,6,steel,3);
      box(osc,61,1,40,221,114,4,ink,2);
      for(let i=0;i<9;i++)box(osc,-39+25*i,1,42.5,.7,101,1,slate);
      for(let i=0;i<5;i++)box(osc,61,-45+23*i,42.5,204,.7,1,slate); S.paperFinish?.(b,osc,'osc');
      for(let j=0;j<2;j++){
        const trace=group(osc);
        const pts=[[-40,-41],[0,-41],[9,-40],[17,j?1:45],[25,j?1:19],[38,j?0:1],[60,-23],[100,-37],[160,-41]];
        wire(trace,pts.map(([x,y])=>[x,y,45+4*j]),2.1,j?mint:red);
        if(j)moves.push(t=>trace.visible=t>.24);
      }
      for(const [x,text,c] of [[-5,'Импульс',red],[86,'С УЗИП',teal]]){
        label(osc,text,x,-73,37,85,21,white,c);
      }
      disc(osc,157,-73,40,15,14,grey);disc(osc,157,-73,48,11,3,ink);
      const knob=box(osc,157,-73,50,2,19,1,white);
      moves.push(t=>knob.rotation.z=-1.2*t);
      b.action('Сравнить импульсы','Бирюзовая кривая ниже красной. Напряжение при ограничении не падает до нуля.');
      break;
    }
    case 'rn': {
      const base=part('Реле напряжения','У этого реле в примере верхний порог выставлен на 250 В.',[-42,12,-16]);
      const face=part('Индикатор сети','Дисплей показывает напряжение сети даже после отключения нагрузки.',[-13,0,75]);
      const fridge=part('Холодильник','Если превышение держится дольше выдержки, реле отключает питание холодильника.',[58,0,18]);
      const h=group(base,-83);housing(h,3,teal);
      box(h,0,0,39,125,87,3,slate,2);
      for(let i=-1;i<=1;i++)disc(h,i*37,-20,42,12,5,brass);
      const screen=group(face,-83,0,44);
      box(screen,0,0,3,130,91,9,white,4);
      display(screen,0,17,9,101,33,'230 В','255 В',.12);
      label(screen,'Порог 250 В',-7,-23,8,95,21,ink,white);
      led(screen,52,-23,8,5,red,mint,.8);
      const g=group(fridge,96,10);
      box(g,0,0,-9,131,200,101,grey,8);foot(g,0,-104,-8,122,85);
      for(const [y,height] of [[37,126],[-65,68]]){
        box(g,0,y,43,130,height,15,white,5);
        box(g,-48,y,55,7,height*.57,10,steel,3);
      }
      display(g,6,64,52,84,21,'Питание','Выкл.',.8);
      for(let i=0;i<6;i++)box(g,0,-81+3*i,51,53,1,1,steel); S.finishPanel?.(b,'relay',{screen,g});
      wire(base,[[-83,-94,-6],[-75,-111,-6],[6,-103,-14],[38,-85,-27]],4,slate);
      b.action('Поднять до 255 В','Когда напряжение держится выше 250 В дольше выдержки, холодильник отключается.');
      break;
    }
    case 'input': {
      moduleRow(380);
      const qs=part('QS · выключатель','Выключатель нагрузки размыкает цепь по команде человека.',[-32,0,16]);
      const qf=part('QF · автомат','В автомате на сверхток реагируют встроенные расцепители.',[0,18,44]);
      const fu=part('FU · держатель','Контактные зажимы держателя охватывают металлические колпачки вставки.',[30,0,-15]);
      const fuse=part('Плавкая вставка','При достаточном сверхтоке плавкий элемент расплавляется и разрывает цепь.',[62,8,66]);
      trip(breaker(qs,-124,0,1,'QS',2,red));
      breaker(qf,0,0,1,'QF',2,slate);
      const g=group(fu,123);
      box(g,0,0,-13,82,190,40,porcelain,4);
      for(const s of [-1,1]){
        screw(g,0,s*78,9,10);
        box(g,0,s*49,15,58,22,17,brass,2);
        for(const x of [-21,21])box(g,x,s*49,33,5,21,23,cu,1);
      }
      cyl(fuse,123,0,34,18,82,white);
      for(const s of [-1,1])cyl(fuse,123,s*49,34,19,24,grey);
      label(fuse,'FU',123,0,52.4,29,18,ink,white);
      b.action('Разомкнуть QS','У выключателя слева рукоятка опустилась вручную. Остальные образцы показаны для сравнения.');
      break;
    }
    case 'meter': {
      const body=part('Основание счётчика','В корпусе находятся измерительные цепи и плата учёта энергии.',[-34,0,-38]);
      const cover=part('Дисплей энергии','Число на дисплее показывает накопленную энергию в киловатт-часах.',[-84,23,45]);
      const plate=part('Маркировка тока','Запись 5(60) А указывает базовый и максимальный ток этого счётчика.',[98,-8,49]);
      const terminal=part('Клеммная крышка','Отдельная крышка закрывает зажимы в нижней части счётчика.',[8,-46,43]);
      if(!S.finishPanel)box(body,0,0,-14,212,223,56,porcelain,11);
      box(body,0,29,16,185,142,8,0x387765,3);
      for(let i=-1;i<=1;i++){
        box(body,54*i,49,22,36,35,7,ink,2);
        for(let j=-2;j<=2;j++)box(body,54*i+j*6,27,23,3,11,3,grey);
      }
      for(const x of [-69,-23,23,69]){
        box(body,x,-77,23,40,53,22,slate,3);
        for(const y of [-88,-66])screw(body,x,y,35,8);
      }
      box(cover,0,57,33,204,103,23,white,6);
      display(cover,0,69,46,172,46,'012345,6','012345,7');
      label(cover,'кВт·ч',0,24,45,75,22,ink,white);
      for(const x of [-83,83])screw(cover,x,23,45,5);
      box(plate,0,-20,33,204,50,23,white,4);
      label(plate,'5(60) А',34,-21,45,101,25,ink,white);
      led(plate,-64,-20,45,8,red,0x641d17,.35);
      box(terminal,0,-79,45,205,64,17,grey,6);
      for(const x of [-84,84])screw(terminal,x,-77,54,6);
      for(let i=-4;i<=4;i++)box(terminal,13*i,-79,54,6,24,2,steel,1); S.finishPanel?.(b,'energy',{body,cover,plate,terminal});
      b.action('Добавить 0,1 кВт·ч','Показание выросло на одно деление. Маркировка тока 5(60) А осталась прежней.');
      break;
    }
    case 'contactor': {
      const base=part('Корпус KM1','В разрезе видны сердечник и два неподвижных силовых контакта.',[0,-15,-42]);
      const coil=part('Катушка A1–A2','Ток катушки создаёт магнитное поле в сердечнике.',[-54,0,41]);
      const arm=part('Якорь и траверса','Якорь притягивается к сердечнику и перемещает контактный мостик.',[0,56,28]);
      const bridge=part('Силовой мостик','Мостик соединяет неподвижные контакты в цепи насоса.',[55,30,56]);
      const pump=part('Насос','Когда силовой контакт замкнут, двигатель насоса получает питание.',[44,0,0]);
      box(base,-52,-2,-37,267,186,18,slate,7);
      box(base,-52,-85,0,267,22,84,porcelain,4);
      box(base,-106,-67,0,113,16,50,steel,1);
      for(const x of [-149,-66])box(base,x,-23,0,23,92,42,steel,2);
      for(let i=0;i<12;i++)cyl(coil,-106,-52+i*6,0,29,5.6,cu);
      cyl(base,-106,-19,0,16,83,grey);
      for(const y of [-55,18])cyl(coil,-106,y,0,32,5,ink);
      for(const s of [-1,1]){
        label(coil,s>0?'A1':'A2',-153,s*34-20,28,33,20,white,slate);
        wire(coil,[[-149,s*34-20,17],[-134,s*34-20,22],[-115,s*32-19,19]],2.2,cu);
      }
      label(coil,'KM1',-106,-20,31,53,20,white,brown);
      for(const x of [0,54]){
        box(base,x,-36,0,24,77,32,porcelain,3);
        screw(base,x,-27,17,7);box(base,x,6,0,22,7,26,brass,1);
        cyl(base,x,12,0,8,5,grey);
      }
      const a=group(arm),c=group(bridge);
      box(a,-107,59,0,111,18,47,grey,2);
      box(a,-4,59,0,99,15,27,porcelain,2);box(a,27,51,0,17,18,21,porcelain);
      box(c,27,49,0,81,8,23,cu,2);
      for(const x of [0,54])cyl(c,x,43,0,8,5,grey);
      moves.push(t=>{a.position.y=c.position.y=-26*Math.min(1,t/.75);});
      const g=group(pump,153,-32);
      foot(g,0,-56,0,96,68);disc(g,0,0,0,49,65,teal);
      cyl(g,27,48,0,12,55,teal);cyl(g,27,76,0,19,8,steel);
      ring(g,0,0,34,42,5,grey);disc(g,0,0,34,38,5,ink);
      const wheel=group(g,0,0,40);
      for(let i=0;i<6;i++){
        const blade=group(wheel);blade.rotation.z=i*pi/3;
        if(!S.finishMotor){box(blade,17,0,0,33,8,7,grey,2).rotation.z=.34;}
      }
      if(S.finishMotor)S.finishMotor(b,'impeller',{housing:g,rotor:wheel});else disc(g,0,0,44,9,7,brass);led(g,0,-56,35,4,mint,slate,.75);
      moves.push(t=>wheel.rotation.z=-9*Math.max(0,(t-.75)*4));
      b.action('Включить катушку','Якорь опускает мостик. Силовые контакты замыкаются и подают питание насосу.');
      break;
    }
    case 'light-control': {
      const relay=part('Импульсное реле','Каждый краткий импульс меняет состояние реле, которое сохраняется после отпускания кнопки.',[0,0,-38]);
      const lamp=part('Свет в коридоре','После первого нажатия лампа остаётся включённой до следующего импульса.',[0,36,55]);
      const left=part('Первая кнопка','Один короткий импульс от входа включает освещение.',[-40,0,20]);
      const right=part('Вторая кнопка','Импульс с другого конца коридора выключает тот же свет.',[40,0,20]);
      box(relay,0,-8,-46,348,203,17,0xaabebf,7);
      const g=group(relay,0,-40,-10,.7);housing(g,2,teal);
      label(g,'Реле',0,21,39,69,25,ink,white);
      led(g,0,-14,40,11,slate,mint);
      bulb(lamp,0,53,-7,1,light,grey);
      for(const [p,x] of [[left,-117],[right,117]]){
        box(p,x,-18,-22,82,89,29,white,6);box(p,x,-18,-6,66,72,8,steel,4);
        const rocker=group(p,x,-18,0);box(rocker,0,0,2,62,69,11,porcelain,4);
        box(rocker,0,-19,8,23,4,1,teal); S.lampFinish?.(b,p,'rocker',{at:[x,-18,0],key:rocker,w:62,h:69,z:7.5});
        if(p===right)moves.push(t=>rocker.rotation.x=.22*Math.sin(pi*t));
        wire(relay,[[x,-61,-28],[x,-85,-27],[x*.69,-96,-27],[0,-96,-26]],3,slate);
      }
      b.action('Второй импульс','Первая кнопка уже включила свет. После короткого нажатия второй кнопки свет погас.');
      break;
    }
    case 'busbars': {
      moduleRow(338);
      const bar=part('Общая шина','Шесть зубьев здесь составляют одно целое с медной полосой.',[0,39,13]);
      const shell=part('Изоляция','Под оболочкой видна сплошная токоведущая полоса.',[-14,66,60]);
      const strip=group(bar),cap=group(shell);
      for(let i=0;i<6;i++){
        const x=(i-2.5)*46;
        const row=part('Автомат QF'+(i+1),'Сверху в зажим этого автомата входит зуб № '+(i+1)+' общей гребёнки.',[(i-2.5)*12,-22,27]);
        breaker(row,x,-24,1,'QF'+(i+1),1,blue);
        if(!S.finishBus)box(strip,x,87,-10,11,51,6,cu,1);
      }
      S.finishBus?.(b,strip,'pin',0,0,0)||box(strip,0,113,-10,268,22,6,cu,2);
      S.finishBus?.(b,cap,'cover',0,0,0)||box(cap,0,113,-5,276,26,4,porcelain,1);
      if(!S.finishBus)box(cap,0,126,-10,277,5,16,white,2);
      if(!S.finishBus)for(const s of [-1,1])box(cap,s*137,113,-10,7,30,18,slate,2);
      moves.push(t=>{strip.position.y=cap.position.y=51*t;});
      b.action('Поднять гребёнку','Видны шесть зубьев одной шины. Совпадения шага недостаточно для проверки совместимости.');
      break;
    }
    case 'boards': {
      const route=part('Линия дома','Линия в этом примере проходит от ввода через этаж к квартире.',[0,0,-44]);
      const main=part('ВРУ · ввод дома','Вводно-распределительное устройство принимает питание дома.',[-38,-8,14]);
      const floor=part('ЩЭ · этаж','Этажный щит распределяет питание между квартирами на этаже.',[0,30,32]);
      const flat=part('ЩК · квартира','Квартирный щит питает отдельные группы внутри квартиры.',[45,14,34]);
      box(route,0,0,-57,409,237,13,grey,5);
      const path=[[-148,-100,-42],[-97,-103,-42],[-74,-82,-42],[-73,71,-42],[-56,93,-42],[67,94,-42],[154,93,-42],[154,62,-42]];
      wire(route,path,6,ink);
      const highlight=wire(route,path,6.6,gold);
      moves.push(t=>highlight.visible=t>.12);
      for(const [i,p,x,y,w,h,mark] of [[0,main,-145,-9,107,184,'ВРУ'],[1,floor,0,0,112,151,'ЩЭ'],[2,flat,143,12,100,107,'ЩК']]){
        const g=group(p,x,y);
        box(g,0,0,-49,w-18,h-20,6,slate,2);box(g,0,0,-25,w,h,45,i===2?white:steel,5);
        box(g,0,0,-1,w-11,h-11,6,slate,2);
        for(let j=0;j<(i===2?1:2);j++){
          const count=i===0?3:5;
          for(let a=0;a<count;a++){
            const cx=(a-(count-1)/2)*(i?16:27),cy=(i===2?-12:16-j*60);
            box(g,cx,cy,7,i?14:23,44,21,white,1);
            box(g,cx,cy,21,i?10:17,14,11,i?teal:ink,1);
            for(const s of [-1,1])disc(g,cx,cy+s*15,18,2,1,steel);
          }
        }
        const plate=label(g,mark,-6,h/2-18,8,w-36,19,white,slate);
        led(g,w/2-13,h/2-17,7,4,mint,ink,.14+.32*i);
        const door=group(g,-w/2,0,29);
        box(door,w/2,0,0,w,h,6,i===2?white:porcelain,3);
        box(door,w-14,0,6,7,28,8,slate,2);
        const badge=label(door,mark,w/2,h/2-25,3.5,w-29,23,white,teal);
        for(const s of [-1,1])cyl(door,0,s*h*.35,0,4,18,steel);
        moves.push(t=>{
          const opened=Math.min(1,Math.max(0,(t-.23*i)*2));
          door.rotation.y=-(.08+(i===0?1.3:1.85)*opened);
          badge.visible=opened<.68;plate.visible=opened>.97;
        });
      }
      b.action('Проследить линию','Открываются ВРУ дома, этажный щит ЩЭ и квартирный щит ЩК.');
      break;
    }
    case 'ip': {
      const shell=part('Корпус','Код IP54 относится к оболочке в сборе.',[0,0,-58]);
      const seal=part('Уплотнение','Прокладка проходит по стыку крышки и корпуса.',[0,21,39]);
      const lid=part('Крышка IP54','Первая цифра описывает защиту от доступа и твёрдых частиц, вторая относится к воде.',[16,-14,102]);
      const dust=part('5 · пыль','Первая цифра 5 означает защиту от пыли без требования полной пыленепроницаемости.',[-35,17,0]);
      const drops=part('4 · брызги','Вторая цифра 4 обозначает защиту от брызг.',[35,17,0]);
      box(shell,0,0,-32,211,154,56,steel,10);
      box(shell,0,0,0,198,144,12,porcelain,5);
      box(shell,0,0,7,177,122,4,slate,2);
      for(const s of [-1,1]){
        cyl(shell,s*111,-33,-31,17,21,slate,'x');
        cyl(shell,s*124,-33,-31,13,10,grey,'x');
        box(seal,0,s*65,10,188,6,5,ink,2);box(seal,s*92,0,10,6,132,5,ink,2);
      }
      box(lid,0,0,21,211,154,20,porcelain,9);
      for(const x of [-86,86])for(const y of [-58,58])screw(lid,x,y,32,8);
      label(lid,'IP',-42,0,32,62,52,white,slate);
      label(lid,'5',14,0,32,45,52,white,blue);
      label(lid,'4',61,0,32,45,52,white,teal);
      const d=group(dust),w=group(drops);
      for(let i=0;i<24;i++)box(d,-145-13*(i%4),-30+((37*i)%119),12+(i%5)*8,4+i%4,5,5,brass,1).rotation.z=i;
      for(let i=0;i<11;i++){
        const g=group(w,145+18*(i%3),-32+((29*i)%119),10+(i%5)*8);
        g.rotation.z=.61;disc(g,0,0,0,6,8,blue);box(g,0,4,0,8,9,7,blue,3).rotation.z=pi/4;
        disc(g,-2,1,4,1.4,1,white);
      }
      moves.push(t=>{d.position.x=37*t;w.position.set(-37*t,-28*t,0);});
      b.action('Пыль и брызги','У цифр разные значения. Пыль относится к первой цифре, брызги ко второй.');
      break;
    }
    case 'calc-current': {
      const meter=part('Амперметр','При 230 В ток активной нагрузки равен мощности в ваттах, делённой на напряжение.',[-48,10,9]);
      const load=part('Нагреватель','При мощности нагревателя 2 кВт ток равен 2 000 / 230 ≈ 8,696 А.',[37,0,-12]);
      const dial=part('Переключатель','Переключатель меняет мощность нагревателя при неизменном напряжении сети.',[32,-34,57]);
      heater(load,98,0,1.26);
      if(!S.finishPanel)box(meter,-99,-10,0,148,148,72,slate,8);foot(meter,-99,-89,0,141,74);
      label(meter,'230 В',-99,43,37,106,23,white,slate);
      display(meter,-99,4,38,124,39,'8,696 А','17,391 А');
      for(const x of [-135,-62]){
        disc(meter,x,-50,41,14,12,x===-135?red:ink);
        disc(meter,x,-50,50,9,10,grey);
      }
      wire(meter,[[-135,-50,54],[-132,-81,68],[-29,-88,68],[26,-72,23],[30,-36,-8]],4.4,brown);
      wire(meter,[[-62,-50,54],[-53,-69,59],[-21,-71,45],[26,-55,19],[32,-22,-9]],4.4,blue);
      disc(dial,97,-70,43,19,15,slate);
      const pointer=group(dial,97,-70,51);
      box(pointer,0,10,0,4,12,2,white);
      moves.push(t=>pointer.rotation.z=.84-1.68*t);
      display(dial,97,75,46,90,23,'2 кВт','4 кВт'); S.finishPanel?.(b,'ammeter',{meter,dial,pointer});
      b.action('Удвоить мощность','При тех же 230 В ток удвоился. На второй ступени 4 000 / 230 ≈ 17,391 А.');
      break;
    }
    case 'calc-load': {
      const appliances=part('Приборы квартиры','Установленная мощность всех приборов в этом примере составляет 18 кВт.',[-39,0,-9]);
      const meter=part('Расчётная мощность','Мощность приборов умножают на коэффициент спроса из примера.',[24,10,-23]);
      const dial=part('Коэффициент спроса','При коэффициенте 0,45 расчётная мощность равна 18 × 0,45 = 8,1 кВт.',[36,-7,57]);
      const g=group(appliances,-104,-13);
      box(g,0,0,-12,172,140,96,porcelain,6);
      box(g,0,70,-12,181,9,103,ink,3);
      for(const x of [-55,0,55])ring(g,x,75,-12,20,3,steel,'y');
      box(g,-41,-13,38,83,104,9,steel,4);
      box(g,-41,-13,44,71,91,5,ink,2);
      for(const y of [-32,-8,14])box(g,-41,y,47,63,3,3,grey);
      box(g,-41,28,51,78,6,8,porcelain,2);
      disc(g,42,-17,40,36,13,grey);disc(g,42,-17,47,29,6,ink);disc(g,42,-17,51,23,3,slate);
      for(let i=0;i<5;i++)disc(g,-67+33*i,51,39,9,9,slate);
      label(appliances,'Всего 18 кВт',-104,95,2,155,27,white,slate);

      const values=Array.from({length:12},(_,i)=>(45+i*5)/100);
      function digit(owner,x,y,z,w,h,format){
        const layers=values.map(f=>label(owner,format(f),x,y,z,w,h,mint,0x173733));
        moves.push(t=>layers.forEach((v,i)=>{v.visible=i===Math.round(t*11);}));
      }
      digit(meter,96,56,40.31,132,34,f=>Number((f*18).toFixed(1)).toString().replace('.',',')+' кВт');
      box(meter,96,21,36,139,15,4,ink,2);
      const bar=group(meter,29,21,39);box(bar,67,0,0,134,10,2,mint);
      disc(dial,64,-32,41,31,15,grey);disc(dial,64,-32,50,25,9,ink);
      const handle=group(dial,64,-32,56);
      box(handle,0,14,0,4,19,3,gold,1);
      digit(dial,137,-32,41.02,69,32,f=>f.toFixed(2).replace('.',','));
      label(dial,'Спрос',137,-2,37.19,63,14,white,ink);
      S.finishPanel(b,'demand',{meter,dial,handle,g});
      moves.push(t=>{bar.scale.x=values[Math.round(t*11)];handle.rotation.z=.34-t*2;});
      b.action('Задать спрос 1','При коэффициенте 1 в расчёте учитывается вся мощность приборов квартиры.');
      break;
    }
    case 'choose': {
      const load=part('Нагрузка · 13 А','Первое число показывает расчётный ток нагревателя.',[-42,12,16]);
      const auto=part('Автомат · 16 А','Номинал в этом примере находится между током нагрузки и допустимым током кабеля.',[0,26,38]);
      const cable=part('Кабель · 18 А','Для условий этого примера допустимый ток кабеля равен 18 А.',[44,0,31]);
      const scale=part('Проверка токов','Порядок трёх токов даёт только одно из условий выбора защиты.',[0,-27,-24]);
      heater(load,-137,-8,.9);
      breaker(auto,0,0,.8,'C16');
      if(!S.finishLead?.(b,cable,'column')){cyl(cable,132,-26,0,31,104,slate);
      cyl(cable,132,26,0,28,3,porcelain);
      for(const [x,z,c] of [[117,6,brown],[146,6,blue],[132,-14,green]]){
        cyl(cable,x,51,z,11,52,c);cyl(cable,x,85,z,7,17,cu);
        if(c===green)for(let y=31;y<78;y+=12)cyl(cable,x,y,z,11.3,5,gold);}
      }
      for(const [x,p,v] of [[-137,load,13],[0,auto,16],[132,cable,18]])label(p,v+' А',x,-97,8,88,26,white,teal);
      box(scale,0,-125,0,363,20,29,slate,3);
      const panel=group(scale);label(panel,'13 А  ≤  16 А  ≤  18 А',0,-125,15,238,23,white,teal);
      const slide=group(scale,-146,-125,16);
      box(slide,0,0,0,10,19,6,gold,2);
      moves.push(t=>{slide.position.x=-146+292*t;panel.visible=t>.93;});
      b.action('Сравнить токи','Здесь 13 А ≤ 16 А ≤ 18 А. Этого сравнения недостаточно для окончательного выбора.');
      break;
    }
    case 'vdrop': {
      const drum=part('Барабан','На барабане показана длина линии в одну сторону.',[0,7,-38]);
      const turns=part('Кабель','Ток проходит по двум жилам, поэтому в расчёте учитывается двойная длина.',[-25,12,57]);
      const gauge=part('Потеря напряжения','При 16 А на линии 40 м в этом примере теряется 2 × 16 × 0,0225 × 40 / 2,5 = 11,52 В.',[42,0,15]);
      const hub=group(drum,-83,5);
      disc(hub,0,0,-42,92,12,slate);
      if(!S.finishLead?.(b,hub,'cheek')){disc(hub,0,0,0,42,82,grey);
      disc(hub,0,0,43,92,6,steel);}
      disc(hub,0,0,47,51,4,porcelain);
      ring(hub,0,0,51,40,4,grey);
      for(const s of [-1,1])screw(hub,0,s*27,53,4);
      const spool=group(turns,-83,5);
      if(!S.finishLead?.(b,spool,'anchor')){for(let i=0;i<6;i++)ring(spool,0,0,-31+i*12,78,6,ink);
      ring(spool,0,0,55,71,6,slate);
      wire(turns,[[-154,5,55],[-142,-46,55],[-87,-75,55],[1,-88,31],[59,-65,0]],6,ink);}else{const one=group(spool);S.finishLead(b,one,'outside');moves.push(t=>one.visible=t<.5);}
      pair(label(drum,'40 м',-83,5,58,81,27,ink,porcelain),label(drum,'80 м',-83,5,58,81,27,ink,porcelain));
      for(const x of [-145,-21])box(drum,x,-77,-1,9,38,96,slate,3);
      foot(drum,-83,-98,0,164,103);
      S.finishPanel(b,'voltloss',{gauge,drum}); S.finishLead?.(b,gauge,'entry');
      label(gauge,'Потеря · ΔU',108,39,33,111,19,white,slate);
      display(gauge,108,0,34,123,36,'11,52 В','23,04 В');
      label(gauge,'16 А  ·  2,5 мм²',108,-36,33,126,19,white,slate);
      for(const x of [68,146]){
        const left=x===68;
        const key=disc(gauge,x,-65,36,6.7,4,grey);
        const lit=disc(gauge,x,-65,37.2,5.9,1,light);
        moves.push(t=>{
          lit.visible=left===(t<.5);
          key.position.z=lit.visible?35.57:37.22;
          lit.position.z=key.position.z+2.18;
        });
      }
      const extra=group(turns,-83,5);
      if(!S.finishLead?.(b,extra,'outside',0,0,0,{long:true})){ring(extra,0,0,55,57,6,ink);ring(extra,0,0,55,84,6,ink);}
      moves.push(t=>extra.visible=t>=.5);
      b.action('Удлинить до 80 м','При тех же токе и сечении длина удвоилась. Потеря напряжения равна 2 × 11,52 = 23,04 В.');
      break;
    }
    case 'loop': {
      const source=part('ТП · трансформатор','Обмотка источника входит в замкнутую петлю тока.',[-41,0,0]);
      const line=part('Фаза','В показанный момент ток идёт от источника к месту замыкания.',[0,38,9]);
      const back=part('Обратный путь','На ток влияет сопротивление всей цепи, в том числе обратного пути.',[0,-38,11]);
      const fault=part('Место КЗ','В месте замыкания фазный и обратный проводники оказались электрически связаны.',[44,0,28]);
      box(source,-144,0,-4,110,162,63,steel,8);foot(source,-144,-89,0,129,79);
      for(let i=0;i<6;i++)box(source,-188+i*17,-9,31,9,106,23,grey,2);
      for(const s of [-1,1]){
        for(let i=0;i<5;i++)cyl(source,-90+i*6,s*60,-4,13,5,porcelain,'x');
        cyl(source,-81,s*60,-4,8,43,brass,'x');
      }
      label(source,'ТП',-144,21,43,79,37,white,slate);
      for(const [p,s,c,txt] of [[line,1,brown,'Фаза'],[back,-1,blue,'Обратный путь']]){
        cyl(p,50,s*60,-4,8,224,c,'x');
        const a=pointer(p,47-s*76,60*s,-4,s,s>0?gold:0x9bdcff);
        moves.push(t=>a.position.x=47+s*(152*t-76));
        label(p,txt,45,91*s,0,157,24,white,c);
      }
      box(fault,164,0,-4,16,136,18,cu,2);
      for(const y of [-60,60])screw(fault,164,y,7,8);
      disc(fault,164,0,9,23,9,red);label(fault,'КЗ',164,0,14,32,21,white,red);
      b.action('Путь тока КЗ','В выбранный момент ток идёт по фазе к месту КЗ и возвращается к трансформатору.');
      break;
    }
    case 'phases': {
      const bank=part('Стенд нагрузок','Каждая кассета представляет активную нагрузку мощностью 1 кВт.',[0,0,-48]);
      const move=part('Кассета 1 кВт','Снятая кассета пока вне схемы. После переноса на L3 сумма снова 6 кВт.',[42,23,57]);
      S.finishPanel(b,'rack',{bank});
      for(let i=0;i<3;i++){
        const x=111*i-111,c=[blue,teal,brass][i],s='L'+(i+1);
        const p=part('Фаза '+s,'Сначала на '+s+' приходится '+(3-i)+' кВт активной нагрузки.',[(i-1)*32,10,28]);
        label(p,s,x,88,-3,75,27,white,slate);
        // Мощность снятой кассеты не относится к фазе, пока она между гнёздами.
        display(p,x,-84,0,85,27,(3-i)+' кВт',i===1?null:'2 кВт',i===0 ? .12 : .88);
        for(let j=0;j<3;j++){
          const y=-43+j*44;
          box(bank,x,y,-3,97,40,9,ink,2);
          if(i+j>2)continue;
          const mobile=!i&&j===2;
          const g=group(mobile?move:p,x,y,15);
          box(g,0,0,0,93,37,32,porcelain,4);
          box(g,-32,0,17,17,30,4,mobile?orange:c,1);
          for(let n=0;n<6;n++)box(g,-14+7*n,0,16.5,3,19,2,steel);
          S.finishPanel(b,'drawer',{g});
          if(mobile)moves.push(t=>{
            const u=Math.max(0,Math.min(1,(t-.22)/.56));
            const position=u*u*(3-2*u);
            const d=Math.min(1,Math.min(t,1-t)/.22);
            g.position.set(x+222*position,y-44*position,15+52*d*d*(3-2*d));
          });
        }
      }
      b.action('Выровнять мощности','Нагрузка L1 стала 3 − 1 = 2 кВт, а L3 — 1 + 1 = 2 кВт. Все три фазы нагружены поровну.');
      break;
    }
    case 'selectivity': {
      const feed=part('Ввод','В этом примере ввод остался включён после отключения кухни.',[0,36,-35]);
      const lamp=part('Свет','Автомат осветительной линии остался включённым.',[-48,0,20]);
      const sock=part('Розетки','Питание исправной розеточной группы сохранилось.',[0,-35,55]);
      const stove=part('Кухня','При данном замыкании сработал только автомат кухонной ветви.',[47,0,20]);
      box(feed,0,4,-47,373,233,13,grey,5);
      breaker(feed,0,85,.42,'Ввод',2,slate);
      for(const [p,x,name] of [[lamp,-124,'Свет'],[sock,0,'Розетки'],[stove,124,'Кухня']]){
        wire(feed,x?[[0,62,-34],[x*.45,62,-34],[x,58,-34],[x,28,-34]]:[[0,62,-34],[0,28,-34]],4,slate);
        const lever=breaker(p,x,0,.42,'QF',1,blue);
        label(p,name,x+40,0,9,56,19,white,slate);
        if(p===stove)trip(lever);
      }
      bulb(lamp,-124,-84,-11,.85,light,light);
      outlet(sock,0,-78,-13,.82);led(sock,31,-48,-3,3,mint,mint);
      box(stove,124,-82,-15,94,67,39,slate,6);box(stove,124,-76,6,78,43,5,ink,2);
      for(const x of [104,144]){
        pair(ring(stove,x,-76,10,14,2.4,orange),ring(stove,x,-76,10,14,2.4,steel));
        disc(stove,x,-105,6,5,5,grey);
      }
      b.action('КЗ на кухне','В этом примере отключилась только кухня. Ввод, свет и розетки остались включены.');
      break;
    }
    case 'leak': {
      const base=part('Общее УЗО','При одинаковом направлении утечек общий фон в этой модели равен 2 + 3 + 4 = 9 мА.',[0,40,-23]);
      breaker(base,-75,59,.61,'УЗО',2,teal,true);
      box(base,37,59,-3,128,79,51,slate,6);
      display(base,37,59,24,105,38,'5 мА','9 мА'); S.finishPanel?.(b,'leak',{base});
      for(const [i,name,value] of [[0,'Вытяжка',2],[1,'Посудомойка',3],[2,'Холодильник',4]]){
        const x=(i-1)*128;
        const p=part(name,'В этом примере вклад линии в общую утечку составляет '+value+' мА.',[(i-1)*44,-18,28]);
        wire(base,[[-75,6,-18],[-71,0,-22],[x,-6,-22],[x,-27,-22]],3.5,slate);
        const g=group(p,x,-68);
        if(!i){
          box(g,0,17,-8,49,62,47,steel,4);
          box(g,0,-8,0,111,30,73,grey,4);box(g,0,-18,37,103,7,3,ink);
          for(let n=0;n<8;n++)box(g,-38+n*11,-25,0,6,5,60,slate,2);
        }else{
          box(g,0,0,-6,91,97,62,grey,5);
          box(g,0,-12,26,89,72,8,porcelain,4);
          box(g,0,37,26,89,21,9,white,2);
          if(i===1)box(g,0,16,33,66,6,6,steel,2);
          else box(g,-34,-7,34,6,40,7,steel,2);
        }
        label(g,value+' мА',i?0:-7,i?-21:-3,40,60,21,white,[blue,teal,slate][i]);
        led(g,i?28:39,i?35:-4,38,4,mint,i===2?ink:mint); S.finishPanel?.(b,'appliance',{g,i});
        if(i===2){
          const toggle=group(g,-7,36,36);
          box(toggle,0,0,0,23,17,9,slate,2);moves.push(t=>toggle.rotation.x=.45-.9*t);
        }
      }
      b.action('Учесть третью линию','К первым 5 мА добавились 4 мА холодильника. В этой модели все три утечки дают 9 мА.');
      break;
    }
    case 'norms-map': {
      const shelf=part('Комплект документов','Для сдачи квартиры понадобились проект, схема установки и материалы испытаний.',[0,-18,-29]);
      box(shelf,0,-102,-3,393,17,101,0x95623c,4);
      box(shelf,0,7,-54,393,211,8,0xb48459,3);
      for(const [x,name,topic,c,note] of [
        [-125,'ПУЭ','Устройство',blue,'В этой подборке по ПУЭ сверяют устройство электроустановки.'],
        [0,'СП','Проект',teal,'Этот свод правил относится к проекту здания.'],
        [125,'ГОСТ','Испытания',slate,'В этом томе собраны материалы по проверке установки при сдаче квартиры.']
      ]){
        const p=part(name+' · '+topic,note,[x*.26,19,34]);
        const g=group(p,x,1,-10);
        box(g,0,0,0,111,186,53,porcelain,3);
        for(let i=0;i<6;i++)box(g,55,0,-21+i*8,2,185,1,grey);
        for(const z of [-29,29])box(g,0,0,z,116,191,6,c,2);
        box(g,-55,0,0,11,190,64,c,3);
        for(const y of [-73,73])box(g,0,y,32,97,3,1,brass);
        label(g,name,0,32,33,name==='СП'?70:94,36,white,c);label(g,topic,0,-14,33,107,23,c,white);
        box(g,33,86,2,17,42,3,gold,1);
        if(S.paperFinish)S.paperFinish(b,g,'book');else{ for(let j=0;j<3;j++)box(g,0,-41-j*6,33,62-10*j,2,1,grey); }
        if(name==='ГОСТ')moves.push(t=>g.position.set(x,1+22*t,-10+72*t));
      }
      b.action('Найти испытания','Для вопроса о приёмочных испытаниях в этом комплекте подходит том ГОСТ с методами проверки.');
      break;
    }
    case 'flat-rules': {
      const base=part('Розетка','К розетке учебной квартиры подходят три жилы с разными функциями.',[41,0,-47]);
      const cover=part('Лицевая панель','Сверху и снизу в углублении видны контакты защитной цепи.',[92,0,76]);
      box(base,114,0,-17,145,145,35,steel,9);
      disc(base,114,0,4,63,12,porcelain); S.finishBus?.(b,base,'socket',67,0,0);
      for(const [y,c,mark,name,note] of [
        [51,brown,'L','Фаза','Фазная жила входит в рабочую цепь розетки.'],
        [0,blue,'N','Нейтраль','Рабочая нейтраль образует вместе с фазой цепь нагрузки.'],
        [-51,green,'PE','Защитная жила','PE обеспечивает защитную связь и не служит рабочим обратным путём.']
      ]){
        const p=part(mark+' · '+name,note,[-32,y*.71,15]);
        cyl(p,-70,y,-2,10,223,c,'x');
        if(mark==='PE')for(let i=0;i<10;i++)cyl(p,-172+i*22,y,-2,10.2,10,gold,'x');
        cyl(p,51,y,-2,6,25,cu,'x');
        label(p,mark,-132,y,9,44,26,white,c);
        if(!S.finishBus)box(base,67,y,4,22,22,16,brass,2);screw(base,67,y,13,7);
      }
      if(S.lampFinish)S.lampFinish(b,base,'contacts',{at:[114,0,0]});else for(const x of [97,137]){
        disc(base,x,0,13,13,10,brass);disc(base,x,0,18,8,2,ink);
      }
      const front=group(cover,114,0,29);outlet(front,0,0,0,1.55);
      moves.push(t=>front.position.set(114+119*t,0,29+63*t));
      b.action('Показать контакты','Под накладкой видны отдельные зажимы L, N и PE. У защитной жилы своя функция.');
      break;
    }
    case 'bathroom': {
      const floor=part('Пол и стена','На условном разрезе положение точки отсчитывают от пола и границы зоны.',[0,-10,-37]);
      const tub=part('Ванна','Край ванны задаёт границу зоны над ней на этом разрезе.',[-36,-10,57]);
      const z1=part('Зона 1','На рисунке эта зона расположена над ванной.',[-25,27,6]);
      const z2=part('Зона 2','Сбоку от ванны показана соседняя зона, в которой находится точка.',[37,24,8]);
      const mark=part('Точка на стене','Важно одновременно учитывать высоту точки и её расстояние от границы зоны.',[68,8,49]);
      box(floor,0,-105,0,373,13,169,grey,3);
      box(floor,0,10,-79,372,222,10,porcelain,2);
      for(const [p,x,w,c,title] of [[z1,-66,211,0xb4d5e8,'Зона 1'],[z2,89,98,0x94daca,'Зона 2']]){
        box(p,x,10,-71,w,216,5,c);
        for(let y=-62;y<108;y+=35)box(p,x,y,-68,w,1,1,white);
        for(let j=1;j<Math.round(w/35);j++)box(p,x-w/2+j*35,10,-68,1,216,1,white);
        label(p,title,x,79,-65,86,24,ink,c);
      }
      const g=group(tub,-66,-90,2);
      box(g,0,0,0,180,13,111,porcelain,5);
      for(const s of [-1,1]){
        box(g,s*96,32,0,11,75,124,white,4).rotation.z=-s*.18;
        box(g,0,32,58*s,186,73,10,white,4);
        box(g,0,67,58*s,213,10,15,porcelain,4);
        box(g,s*101,67,0,13,10,125,porcelain,4);
        box(g,s*68,-7,0,25,6,84,steel,2);
      }
      disc(g,-68,9,0,7,3,steel).rotation.x=pi/2;
      wire(g,[[-71,68,-56],[-71,97,-56],[-71,99,-16],[-71,90,-14]],5,steel);
      for(const x of [-91,-51])cyl(g,x,73,-54,8,14,grey);
      disc(mark,103,-13,-60,11,12,teal);disc(mark,103,-13,-51,6,8,white);
      const guides=group(mark,103,-13,-60);
      box(guides,-31,0,0,63,3,3,teal);box(guides,0,-42,0,3,84,3,teal);
      for(const [x,y,w,h] of [[-63,0,3,15],[0,-84,15,3]])box(guides,x,y,0,w,h,4,teal);
      moves.push(t=>guides.scale.setScalar(Math.max(.001,t)));
      b.action('Показать привязки','Точка в зоне 2. Горизонталь идёт от границы зоны 1, вертикаль от пола. Разрез условный.');
      break;
    }
    case 'panel-rules': {
      const holder=part('Основание N','Изолирующее основание отделяет нейтральную шину от металлической панели.',[-22,0,-47]);
      const bus=part('Четыре зажима N','На шине в примере свободны четыре зажима.',[0,46,22]);
      const lines=part('Четыре нейтрали','Четырём отходящим жилам соответствуют четыре места на шине.',[-16,-24,36]);
      const fifth=part('Пятая нейтраль','Пятая отходящая нейтраль есть в ведомости, а свободного зажима для неё нет.',[46,-8,36]);
      S.finishRail?.(b,holder,'panel',-31,51,-35,289,{h:107,depth:23,color:steel})||box(holder,-31,51,-35,289,107,23,steel,7);
      S.finishBus?.(b,holder,'base',-31,52,-12)||box(holder,-31,52,-12,267,82,35,blue,7);
      S.finishBus?.(b,bus,'neutral',-31,50,13)||box(bus,-31,50,13,251,53,28,brass,4);
      label(holder,'N',-31,88,7,40,21,white,blue);
      for(let i=0;i<5;i++){
        const x=(i-2)*62;
        if(i<4){
          disc(bus,x,50,27,21,4,0x93612c);screw(bus,x,50,31,16);
          if(!S.finishBus)cyl(bus,x,23,12,10,3,ink);
        }
        const g=group(i===4?fifth:lines,x,-69,12);
        cyl(g,0,0,0,9,91,blue);cyl(g,0,55,0,5,21,cu);
        label(g,String(i+1),0,-16,10,23,20,ink,white);
        moves.push(t=>g.position.y=-69+t*22);
      }
      const missing=label(fifth,'?',124,50,15,49,51,white,red);
      moves.push(t=>missing.visible=t>.24);
      b.action('Сверить с ведомостью','Пять отходящих нейтралей и четыре свободных зажима. В этом эскизе одного места не хватает.');
      break;
    }
    case 'docs': {
      const file=part('Комплект сдачи','В комплекте одной квартиры собраны схема и результаты измерений.',[0,0,-44]);
      const map=part('Схема','По исполнительной схеме видно, где идёт линия от щита к розетке.',[-44,30,17]);
      const record=part('Протокол','В учебном протоколе результат измерения сопротивления изоляции записан для той же группы.',[42,24,16]);
      const socket=part('Розетка группы 3','Метка группы на объекте связывает розетку с двумя листами.',[0,-34,61]);
      box(file,0,0,-23,375,231,20,slate,6);box(file,0,-114,2,377,12,77,steel,4);
      for(const [x,p,title,c] of [[-90,map,'Схема',blue],[90,record,'Протокол',teal]]){
        box(p,x,5,-10,164,203,5,porcelain,2);box(p,x,6,-6,161,201,3,white,1);
        if(S.paperFinish)S.paperFinish(b,p,'clip',{type:'docs',at:[x,0,0],h:201});else{ box(p,x,101,0,71,17,9,steel,3);box(p,x,101,5,55,7,3,grey); }
        label(p,title,x,74,-4,145,27,white,c);
        label(p,'Группа 3',x,43,-4,115,22,ink,white);
        const underline=box(p,x,30,-3,117,4,2,gold);
        moves.push(t=>underline.scale.x=Math.max(.001,t));
      }
      box(map,-139,-1,-1,35,38,5,slate);label(map,'ЩК',-139,-1,2,33,19,white,slate);
      box(map,-96,0,-2,53,4,2,blue);box(map,-70,-25,-2,4,54,2,blue);
      ring(map,-70,-65,-1,14,2,blue);
      for(const x of [-75,-65])disc(map,x,-65,0,2.4,2,blue);
      for(const y of [16,-15,-52])box(record,98,y,-3,124,1,1,grey);
      label(record,'Изоляция',98,1,-2,118,22,ink,white);
      label(record,'120 МОм',98,-33,-2,116,24,teal,white);
      label(record,'Образец',116,-71,-2,88,17,steel,white);
      const g=group(socket,0,-65,9,.9);
      outlet(g,0,0,0);box(g,0,57,9,91,23,5,white,2);const shortTag=label(g,'Гр. 3',0,57,12,65,18,ink,white);
      const tab=label(g,'Группа 3',0,57,12,89,20,ink,gold);
      moves.push(t=>{tab.visible=t>.5;shortTag.visible=!tab.visible;});
      b.action('Сопоставить листы','Номер группы на розетке совпадает с номером на схеме и в протоколе измерений.');
      break;
    }
    }
    const show=t=>{for(const fn of moves)fn(t);};
    b.motion(show);show(0);
  }
  for(const id of ['rcd','rcbo','rcd-select','spd','rn','input','meter','contactor','light-control','busbars','boards','ip',
    'calc-current','calc-load','choose','vdrop','loop','phases','selectivity','leak','norms-map','flat-rules','bathroom','panel-rules','docs']){
    (S.simExhibits||={})[id]=build;
  }
})();
