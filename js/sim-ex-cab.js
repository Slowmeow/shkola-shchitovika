/* Предметы мастерской. Размеры условные, цифры и состояния взяты из рисунков
   sim-atlas и svg. Разрезы и цветовые метки показывают связи в примере. */
(function(){
  'use strict';
  const S=window.SHK;
  const ids=['schemes','symbols','read-single','switches','sockets','groups-plan','layout',
    'tools-panel','assembly','wiring-rcd','tighten','mistakes','testing','first-on','old-panel',
    'three-panel','motors','control','avr','vru','career','estimate','org-measures'];
  const ink=0x20323d, rubber=0x303d46, slate=0x506775, steel=0x9cadb5, silver=0xd4dee0,
    body=0xe6e9e4, paper=0xfffcf1, blue=0x186bc3, teal=0x087d79, green=0x31854d,
    red=0xc34333, amber=0xffb52e, brass=0xcb9b4e, cu=0xb66232, wood=0xb48257, ice=0xbadad3;
  const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
  const sat=x=>Math.min(1,Math.max(0,x));
  function build(b,id){
    const part=(...a)=>b.part(...a), box=(g,x,y,z,w,h,d,c,r=0)=>b.box(g,x,y,z,w,h,d,c,Math.min(r,.46*w,.46*h,.46*d)), cyl=(...a)=>b.cyl(...a),
      ring=(...a)=>b.ring(...a), tag=(...a)=>b.label(...a), wire=(...a)=>b.wire(...a);
    function sub(g,x=0,y=0,z=0,k=1){
      const o=new b.T.Group();
      o.position.set(x,y,z);o.scale.setScalar(k);g.add(o);return o;
    }
    function move(fn){fn(0);b.motion(fn);}
    function act(name,text,fn){b.action(name,text);move(fn);}
    function led(g,x,y,z,r,color){
      cyl(g,x,y,z,r+2,4,ink,'z');
      cyl(g,x,y,z+2,r,3,slate,'z');
      const lens=cyl(g,x,y,z+3.4,r,2,color,'z');
      return on=>{lens.visible=on;};
    }
    function screw(g,x,y,z,r=4){ if(S.fastener)return S.fastener(b,g,x,y,z,r,'cab');
      cyl(g,x,y,z,r+1,2,slate,'z');
      cyl(g,x,y,z+1.5,r,2,silver,'z');
      box(g,x,y,z+2.55,r*1.65,r*.32,.4,ink).rotation.z=.73;
    }
    function plate(g,x,y,w,h,c=0xa4b6bd){
      const formed=S.finishRail&&id!=='estimate'&&id!=='old-panel'; if(formed)S.finishRail(b,g,'case',x,y,0,w,{h,back:-60,seat:-50,front:-17,lip:8,color:c,wall:body});else box(g,x,y,-55,w,h,10,c,4);
      for(const s of [-1,1]){
        if(!formed)box(g,x+s*(w/2-4),y,-34,8,h-2,34,body,2);
        if(!formed)box(g,x,y+s*(h/2-4),-34,w-15,8,34,body,2);
        for(const v of [-1,1])screw(g,x+s*(w/2-17),y+v*(h/2-17),-49);
      }
    }
    function rail(g,x,y,w){ if(S.finishRail&&id!=='career')return S.finishRail(b,g,'cab',x,y,-48,w);
      box(g,x,y,-48,w,29,4,steel,1);
      for(const s of [-1,1]){
        box(g,x,y+s*14,-42,w,3,10,slate);
        box(g,x,y+s*16,-37,w,6,2,silver);
      }
      const n=Math.floor(w/26);
      each(n,i=>box(g,x+(i-(n-1)/2)*26,y,-45.9,14,6,1,slate,1));
    }
    // Начало координат модуля на рейке. Подвижная рукоять имеет свою ось.
    function device(g,x,y,code,w=29,c=blue,detail=''){
      const d=sub(g,x,y), rcd=/^QD|^QFD|^УЗО/.test(code), twin=w>=40;
      box(d,0,0,-34,w-1,81,8,slate,2);
      box(d,0,0,-15,w-1,88,34,body,3);
      box(d,0,0,10,w-1,55,22,paper,2);
      for(const s of [-1,1]){
        for(const u of twin?[-w/4,w/4]:[0])screw(d,u,s*35,3,Math.min(w*.18,5));
        box(d,0,s*25,21,w-3,2,1.2,c);
      }
      tag(d,code,0,16,21.5,w-2,w<24?12:15,ink,paper);
      if(/^KV/.test(code)){
        tag(d,'В',0,-2,21.6,w-9,17,ice,ink);
        for(const u of [-7,7])cyl(d,u,-16,23,4,3,c,'z');
        return d;
      }
      const dx=rcd?-w*.16:0, dw=rcd?w*.5:w*.72;
      box(d,dx,-6,21,dw,21,3,ink,1);
      const handle=sub(d,dx,-6,23);
      cyl(handle,0,0,0,4,dw-2,rubber,'x');
      box(handle,0,0,6,dw-3,8,14,c,1.5);
      box(handle,0,0,13,dw-4,2,1,silver);
      handle.rotation.x=.43;
      if(rcd){
        cyl(d,w*.27,-5,22,6,4,amber,'z');
        tag(d,'T',w*.27,-5,24.3,8,8,ink,amber);
      }
      if(detail)tag(d,detail,0,-20,21.7,w-4,7,ink,paper); S.finishBreaker?.(b,d,handle,'cab',{w:w-1,n:twin?2:1,rcd});
      return handle;
    }
    function bus(g,x,y,name,n,pitch,c,z=-19){
      const w=n*pitch;
      S.finishBus?.(b,g,'mount',x,y,z,{pitch,n,color:c,rest:-50-z})||box(g,x,y,z-15,w+12,pitch+9,22,c,3);
      if(!S.finishBus)box(g,x,y,z,w,pitch*.92,14,brass,2);
      each(n,i=>{
        const u=x+(i-(n-1)/2)*pitch;
        screw(g,u,y,z+8,pitch*.32);
        if(!S.finishBus)cyl(g,u,y+pitch*.46,z,pitch*.22,1.5,ink);
      });
      tag(g,name,x-w/2-20,y,z+7,32,18,paper,c);
    }
    // Планшет с бумажным блоком и пружинным зажимом. Лицевая плоскость листа z = 0.
    function sheet(g,x,y,w,h,title,c=teal,z=0){
      const d=sub(g,x,y,z);
      box(d,0,0,-8,w+9,h+10,9,slate,4);
      box(d,0,0,-3,w,h,5,silver,2);
      box(d,0,0,0,w-2,h-2,.9,paper);
      if(S.paperFinish)S.paperFinish(b,d,'clip',{w,h,type:'sheet'});else{ box(d,0,h/2-4,2,47,13,5,steel,2);
      box(d,0,h/2-9,5,43,4,2,ink);
      screw(d,-15,h/2-3,4,2);screw(d,15,h/2-3,4,2); }
      tag(d,title,0,h/2-27,1,w-15,21,paper,c);
      box(d,0,-h/2+12,.7,w-16,2,.4,c);
      return d;
    }
    function row(g,y,s,w=132,c=ink){
      tag(g,s,0,y,1.2,w,17,c,paper);
      box(g,0,y-12,.8,w,1,.4,steel);
    }
    function socket(g,x,y,z,k=1){ if(S.lampFinish)return S.lampFinish(b,g,'outlet',{at:[x,y,z],k,type:'box'});
      const d=sub(g,x,y,z,k);
      box(d,0,0,-14,81,81,18,slate,8);
      box(d,0,0,-4,88,88,11,paper,8);
      cyl(d,0,0,2,33,3,steel,'z');
      cyl(d,0,0,4,29,4,body,'z');
      ring(d,0,0,7,31,4,paper);
      for(const s of [-1,1]){
        cyl(d,s*14,0,6,5.2,2,slate,'z');
        cyl(d,s*14,0,7,3.8,1,ink,'z');
        box(d,0,s*25,10,10,9,10,brass,1.4);
      }
      screw(d,0,0,6.2,2.7);return d;
    }
    function lamp(g,x,y,z,r){ if(S.lampFinish)return S.lampFinish(b,g,'round',{at:[x,y,z],r});
      cyl(g,x,y,z,r+9,21,rubber,'z');
      cyl(g,x,y,z+11,r+6,10,silver,'z');
      ring(g,x,y,z+15,r+1,4,steel);
      cyl(g,x,y,z+16,r,5,body,'z');
      const glow=cyl(g,x,y,z+19,r,4,0xffdb72,'z');
      const rays=sub(g,x,y,z+8);
      each(8,i=>{
        const a=i*Math.PI/4;
        box(rays,Math.cos(a)*(r+18),Math.sin(a)*(r+18),0,11,3,3,amber,1).rotation.z=a;
      });
      return on=>{glow.visible=rays.visible=on;};
    }
    function fan(g,x,y,z,r){
      const d=sub(g,x,y,z,r/50);
      box(d,0,0,-11,119,119,24,body,8);
      cyl(d,0,0,2,53,4,ink,'z');
      ring(d,0,0,10,53,4,silver);
      const rotor=sub(d,0,0,8);
      each(5,i=>{
        const a=i*2*Math.PI/5;
        if(!S.finishMotor){box(rotor,Math.cos(a)*29,Math.sin(a)*29,0,41,20,7,teal,3).rotation.z=a+.39;}
      });
      cyl(rotor,0,0,3,14,11,steel,'z');
      screw(rotor,0,0,9); S.finishMotor?.(b,'fan',{housing:d,carrier:d,rotor,small:true});
      for(const i of [-50,50])for(const j of [-50,50])screw(d,i,j,1);
      return rotor;
    }
    function contactor(g,x,y,code){
      const d=sub(g,x,y);
      box(d,0,0,-25,92,124,28,ink,4);
      box(d,0,0,-4,86,115,31,slate,4);
      for(const s of [-1,1]){
        box(d,0,s*44,6,88,27,21,body,2);
        for(const u of [-28,0,28]){
          screw(d,u,s*44,17,7);
          box(d,u,s*58,4,13,2,13,rubber);
        }
      }
      box(d,0,0,13,82,60,19,paper,3);
      tag(d,code,0,17,23,61,17,paper,teal);
      box(d,0,-9,23,43,25,3,ink,2);
      return box(d,0,-9,30,31,15,12,steel,2);
    }
    switch(id){
    case 'schemes': {
      const wall=part('Стена мастерской','На плане вентилятор стоит у правой стены помещения.',[0,0,-38]);
      plate(wall,85,0,222,228,0xacc5c4);
      each(4,i=>box(wall,85,-78+50*i,-49,201,1,1,steel));
      const relay=part('Реле','На принципиальной схеме контакт реле управляет вентилятором.',[-19,-26,34]);
      box(relay,29,-43,-27,64,100,46,body,5);
      box(relay,29,-36,-2,49,56,9,ink,2);
      for(const x of [13,45])screw(relay,x,-79,-2);
      const blade=sub(relay,16,-44,5);
      box(blade,14,0,0,33,5,4,brass);
      for(const x of [16,44])cyl(relay,x,-44,7,5,4,cu,'z');
      tag(relay,'Реле',29,-3,-2,48,16);
      const motor=part('Вентилятор','Крыльчатка показывает, какое устройство включилось по сигналу реле.',[36,20,47]);
      const rotor=fan(motor,118,39,-24,52);
      wire(wall,[[52,-29,-32],[110,-29,-32],[118,-22,-32],[118,5,-32]],4,slate);
      const doc=part('Схема и план','На верхнем листе виден контакт реле, на нижнем отмечено место вентилятора.',[-38,0,10]);
      const a=sheet(doc,-122,0,150,219,'Принципиальная',blue);
      box(a,-48,42,2,34,2,2,ink);box(a,12,42,2,27,2,2,ink);
      const arm=sub(a,-31,42,2);
      box(arm,15,0,0,31,2,2,ink);
      for(const u of [-31,-1])cyl(a,u,42,3,3,2,ink,'z');
      ring(a,41,42,2,16,1.4,ink);tag(a,'M',41,42,2,16,15);
      tag(a,'План',0,2,1,135,19,paper,teal);
      for(const v of [-1,1])box(a,v*56,-54,2,2,64,2,slate);
      for(const v of [-22,-86])box(a,0,v,2,113,2,2,slate);
      ring(a,39,-39,3,12,2,teal);tag(a,'M',39,-39,3,14,13);
      box(a,-25,-86,3,23,4,2,paper);box(a,-37,-74,3,2,24,2,slate);
      act('Включить реле','Контакт замкнулся, и вентилятор у правой стены заработал.',t=>{
        blade.rotation.z=arm.rotation.z=.55*sat(1-4*t);
        rotor.rotation.z=-8*sat((t-.25)/.75)**2;
      });break;
    }
    case 'symbols': {
      const base=part('Рейка и легенда','В легенде каждый знак стоит над соответствующим аппаратом.',[0,8,-45]);
      plate(base,0,0,389,247);rail(base,0,-37,360);
      const codes=['QF3','FU1','KM2'];
      each(3,i=>{
        const x=(i-1)*117, d=sub(base,x,76,-40);
        box(d,0,0,0,106,65,6,paper,2);
        tag(d,codes[i],20,0,4,55,22,blue,paper);
        for(const v of [-1,1])box(d,-25,19*v,4,2,17,1.8,ink);
        if(i===1){
          box(d,-25,0,4,2,23,2,ink);
          for(const s of [-1,1]){
            box(d,-25+6*s,0,4,2,24,2,ink);
            box(d,-25,12*s,4,12,2,2,ink);
          }
        }else{
          box(d,-32,-1,4,2,24,2,ink).rotation.z=.62;
          if(i===0){
            for(const s of [-1,1])box(d,-25,11,4,2,13,2,ink).rotation.z=.78*s;
            box(d,-32,-1,5,8,8,2,ink);box(d,-32,-1,6,4,4,2,paper);
          }else wire(d,[[-25,19,4],[-29,17,4],[-29,13,4],[-25,11,4]],1.2,ink);
        }
      });
      const q=part('Автомат QF3','Код QF3 связывает знак автоматического выключателя с аппаратом слева.',[-35,-10,38]);
      device(q,-117,-37,'QF3',56);
      const holder=part('Держатель FU1','За пружинными губками держателя видны оба конца плавкой вставки.',[0,-31,6]);
      box(holder,0,-37,-18,67,113,38,body,5);
      box(holder,0,-37,2,45,95,5,slate,3);
      for(const y of [-73,-1])for(const x of [-15,15])box(holder,x,y,14,6,18,24,brass,2);
      const fu=part('Вставка FU1','Прямоугольник с линией на схеме соответствует плавкой вставке в держателе.',[0,24,70]);
      const f=sub(fu,0,-37,18);
      cyl(f,0,0,0,13,81,paper);
      for(const s of [-1,1])cyl(f,0,s*35,0,14,21,steel);
      tag(f,'FU1',0,0,14,24,12);
      const km=part('Контактор KM2','Справа виден контактор KM2, на рисунке над ним показан его контакт.',[35,-10,38]);
      contactor(km,117,-37,'KM2');
      act('Выделить FU1','Цилиндрическая вставка выдвинулась из держателя под знаком FU1.',t=>{f.position.z=18+43*t;f.rotation.z=t*.31;});
      break;
    }
    case 'read-single': {
      const supply=part('Общая шина','На однолинейной схеме обе ветви начинаются у общей шины.',[0,25,-40]);
      plate(supply,0,0,368,248);
      rail(supply,0,40,318);
      box(supply,0,96,-25,283,15,11,cu,2);
      for(const s of [-1,1]){
        const x=s*88;
        screw(supply,x,96,-19);
        box(supply,x,87,-23,10,15,7,cu);
      }
      const kitchen=part('Ветвь QF4','Номер QF4 совпадает с записью о кухне в кабельном журнале.',[-48,8,31]);
      const light=part('Ветвь QF5','В журнале у соседней линии света указаны другой кабель и длина 12 м.',[48,8,31]);
      [kitchen,light].forEach((g,i)=>{
        const x=i?88:-88;
        device(g,x,40,i?'QF5':'QF4',45,i?slate:blue);
        wire(g,[[x,-2,-18],[x,-12,-18],[x,-43,-18],[x,-64,-18]],4,rubber);
      });
      const log=part('Кабельный журнал','Для QF4 записаны кабель 3×2,5 и длина 18 м.',[0,-38,55]);
      box(log,0,-25,17,322,35,3,paper,1);
      tag(log,'3×2,5   ·   18 м',-86,-25,19,136,21,blue,paper);
      tag(log,'3×1,5   ·   12 м',86,-25,19,136,21,slate,paper);
      const hood=part('Вытяжка кухни','На плане ветвь QF4 ведёт к вытяжке на кухне.',[-20,-35,12]);
      const rotor=fan(hood,-88,-78,-11,27);
      const bulb=part('Светильник','Ветвь QF5 ведёт к светильнику справа.',[20,-35,12]);
      lamp(bulb,88,-78,-16,20)(false);
      const trace=sub(kitchen);
      box(trace,-130,41,2,5,110,4,amber);box(trace,-108,96,2,49,5,4,amber);
      box(trace,-130,-62,2,5,38,4,amber);box(trace,-125,-80,2,13,5,4,amber);
      box(trace,-86,-38,20,133,3,2,amber);
      act('Проследить QF4','Левая ветвь проходит через QF4 к вытяжке, в журнале ей соответствует длина 18 м.',t=>{
        trace.visible=t>.12;rotor.rotation.z=-7*t*t;
      });break;
    }
    case 'switches': {
      const wall=part('Стена спальни','Выключатели находятся у двери и у кровати, а светильник общий.',[0,0,-42]);
      box(wall,0,0,-54,406,228,12,0xb5c9ca,4);
      box(wall,-161,-10,-42,70,201,12,wood,2);
      box(wall,-161,-10,-34,57,185,5,0xd5a67b,2);
      cyl(wall,-142,-21,-28,5,9,brass,'z');
      box(wall,104,-69,-24,172,78,18,wood,5);
      box(wall,104,-101,14,177,23,100,wood,4);
      box(wall,104,-83,14,175,18,98,paper,6);
      box(wall,104,-68,34,175,18,63,teal,7);
      box(wall,104,-65,-6,82,20,33,body,8);
      const pair=part('Два пути','Между переключателями видно два пути, по которым может замкнуться цепь.',[-47,24,7]);
      for(const s of [-1,1])wire(pair,[[-53,9+s*12,-21],[74,9+s*12,-21]],3,s>0?cu:slate);
      const light=part('Светильник','В этом примере свет горит, когда переключатели выбрали один путь.',[0,30,35]);
      const on=lamp(light,7,74,-32,20);
      wire(pair,[[-121,-38,-41],[-57,-38,-41],[2,-36,-41],[7,-14,-41],[7,49,-41]],2.6,blue);
      wire(pair,[[121,9,-38],[128,12,-38],[133,72,-38],[109,74,-38],[32,74,-38]],2.6,cu);
      wire(pair,[[-121,9,-38],[-100,9,-38]],2.6,cu);
      tag(pair,'N',-123,-38,-31,18,16,paper,blue);tag(pair,'L',-123,9,-31,18,16,paper,cu);
      let key;
      for(const s of [-1,1]){
        const x=s<0?-83:104;
        const sw=part(s<0?'У двери':'У кровати',s<0?'Левый переключатель остаётся на верхнем пути.':'Переключатель у кровати меняет путь и состояние света.',[s*32,0,35]);
        box(sw,x,9,-30,62,60,21,body,5);
        box(sw,x,9,-18,53,48,5,ink,3);
        for(const v of [-1,1])cyl(sw,x-s*18,9+12*v,-13,4,5,brass,'z');
        const k=sub(sw,x+s*17,9,-10);
        box(k,-s*18,0,0,39,5,5,cu,1);
        cyl(sw,x+s*17,9,-7,5,5,silver,'z'); S.lampFinish?.(b,sw,'transfer',{at:[x,9,-10],key:k,s});
        tag(sw,s<0?'У двери':'У кровати',x,48,-17,82,16);
        k.rotation.z=-s*.33;if(s>0)key=k;
      }
      act('Нажать у кровати','Правый переключатель выбрал другой путь, и свет погас.',t=>{key.rotation.z=.66*t-.33;on(t<.2);});
      break;
    }
    case 'sockets': {
      const boxes=part('Подрозетники','За каждым механизмом остаётся своя монтажная коробка.',[0,-24,-42]);
      box(boxes,0,-24,-43,379,137,32,0xb5b8b2,5);
      const pe=part('Общая жила PE','У каждой розетки есть отдельное ответвление от общей защитной жилы.',[0,37,-12]);
      wire(pe,[[-186,72,-26],[138,72,-26]],6,green);
      box(pe,-24,72,-20,324,3,1,amber);
      tag(pe,'PE',-162,94,-18,43,20,paper,green);
      let mid;
      each(3,i=>{
        const x=(i-1)*127;
        cyl(boxes,x,-25,-23,48,11,slate,'z');ring(boxes,x,-25,-16,45,4,blue); S.lampFinish?.(b,boxes,'well',{at:[x,-25,-16]});
        for(const v of [-1,1])screw(boxes,x+v*37,-25,-16,3);
        cyl(pe,x,72,-26,10,16,brass,'z');screw(pe,x,72,-18);
        wire(pe,[[x,70,-24],[x,40,-24],[x,16,-14],[x,0,3]],5,green);
        wire(pe,[[x,64,-19],[x,40,-19],[x,16,-9],[x,0,8]],1.5,amber);
        const unit=part(['Первая розетка','Средняя розетка','Третья розетка'][i],[
          'Слева защитный контакт связан с первым ответвлением PE.',
          'При снятии среднего механизма остаётся видно его отдельное ответвление.',
          'К правой розетке PE подходит в обход среднего механизма.'
        ][i],[(i-1)*40,i===1?-30:0,32]);
        const o=socket(unit,x,-25,7);if(i===1)mid=o;
      });
      act('Снять среднюю','Средний механизм снят, а защитная связь правой розетки сохранилась.',t=>{
        mid.position.y=-25-65*t;mid.position.z=7+68*t;mid.rotation.x=-.58*t;
      });break;
    }
    case 'groups-plan': {
      const cab=part('Кухонный гарнитур','У трёх потребителей в одной кухне разные строки в списке групп.',[0,0,-44]);
      box(cab,0,0,-54,381,238,11,ice,3);
      box(cab,0,-68,-9,378,108,84,wood,2);
      box(cab,0,-13,-4,390,11,108,body,3);
      for(const x of [-123,-10]){
        box(cab,x,-69,36,108,100,7,0x356865,2);
        box(cab,x,-34,42,45,4,6,brass,2);
      }
      const l=part('Группа 1 · свет','Свет рабочей поверхности отмечен первой строкой плана кухни.',[-36,28,30]);
      box(l,-105,100,-13,137,23,72,wood,3);
      box(l,-105,81,-4,118,16,35,rubber,2);
      const strip=box(l,-105,74,0,110,10,29,0xffdb72,3); S.lampFinish?.(b,l,'linear',{at:[-105,74,0],glow:strip,w:110,h:10,d:29});
      const s=part('Группа 2 · розетки','Розетки над столешницей относятся ко второй группе.',[35,30,18]);
      socket(s,17,51,-34,.78);socket(s,87,51,-34,.78);
      const oven=part('Группа 3 · духовка','Духовка под столешницей выделена в отдельную группу.',[44,-4,50]);
      box(oven,117,-69,27,120,101,33,rubber,5);
      box(oven,117,-39,45,116,29,5,steel,2);
      for(const x of [78,156])cyl(oven,x,-39,51,9,9,ink,'z');
      box(oven,117,-84,45,104,56,4,ink,3);
      for(const y of [-81,-92,-103])box(oven,117,y,48,86,2,1,slate);
      box(oven,117,-63,54,102,7,11,silver,3);
      tag(l,'1 · Свет',-105,41,-22,91,21,paper,teal);
      tag(s,'2 · Розетки',51,102,-28,115,21,paper,teal);
      tag(oven,'3 · Духовка',117,-85,50,87,18,paper,teal);
      const mark=led(oven,117,-39,48,5,amber);
      act('Свет и духовка','На макете одновременно работают свет первой группы и духовка третьей.',t=>{
        strip.visible=t>.12;mark(t>.58);
      });break;
    }
    case 'layout': {
      const back=part('Корпус щита','На двух рейках аппараты можно различить по ряду и номеру.',[0,0,-49]);
      plate(back,0,0,406,257);rail(back,0,63,369);rail(back,0,-37,369);
      const top=part('Ввод и реле','Верхний ряд начинается с QF1 и реле напряжения KV1.',[-37,45,22]);
      device(top,-160,63,'QF1',40,blue,'2P C40');device(top,-119,63,'KV1',40,teal);
      const a=part('Первая группа','За QD1 на верхней рейке расположены QF2, QF3 и QF4.',[0,50,48]);
      device(a,-78,63,'QD1',40,teal,'40/30');
      each(3,i=>device(a,-47+i*22,63,'QF'+(i+2),22,blue,'C16'));
      const c=part('Вторая группа','После QD2 в верхнем ряду остаются QF5 и QF6.',[45,36,22]);
      device(c,36,63,'QD2',40,teal,'40/30');
      each(2,i=>device(c,67+i*22,63,'QF'+(i+5),22,blue,'C16'));
      const lower=part('Нижняя рейка','Второй ряд начинается с двух дифавтоматов QFD1 и QFD2.',[-49,-5,45]);
      device(lower,-160,-37,'QFD1',40,teal,'C32 30');device(lower,-119,-37,'QFD2',40,teal,'C16 10');
      each(3,i=>device(lower,-88+i*22,-37,'QF'+(i+7),22,blue,'C10'));
      const pe=part('Шина PE','Зелёная опора и бирка PE выделяют защитную шину внизу щита.',[-24,-35,31]);
      const target=sub(pe);bus(target,-48,-100,'PE',6,16,green);
      const n=part('Шины N','Синие опоры отличают отдельные нейтральные шины от защитной.',[32,-36,20]);
      bus(n,78,-100,'N1',3,13,blue);bus(n,163,-100,'N2',3,13,blue);
      act('Показать PE','Вперёд вышла защитная шина с меткой PE под вторым рядом аппаратов.',t=>{target.position.z=t*69;});
      break;
    }
    case 'tools-panel': {
      const die=part('Верхняя губка','Две губки матрицы образуют шестигранное окно под гильзу.',[-45,31,-7]);
      const lower=part('Нижняя губка','При сближении губок видно, какой профиль образуют грани матрицы.',[-45,-31,10]);
      const jaws=[];
      for(const s of [-1,1]){
        const jaw=sub(s>0?die:lower,-99,14,0);jaws.push(jaw);
        box(jaw,0,45*s,0,174,42,45,slate,3);
        for(const v of [-1,1]){
          box(jaw,58*v,12*s,0,57,25,45,slate,1);
          // Наклонные грани окна вырезаны непосредственно в профиле.
          const shape=new b.T.Shape();
          shape.moveTo(30*v,0);shape.lineTo(30*v,25*s);shape.lineTo(15*v,25*s);shape.closePath();
          const geo=new b.T.ExtrudeGeometry(shape,{depth:45,bevelEnabled:false});
          const wedge=new b.T.Mesh(geo,new b.T.MeshStandardMaterial({color:steel,metalness:.4,roughness:.5}));
          wedge.position.z=-22.5;jaw.add(wedge);
          screw(jaw,62*v,42*s,23,9);
        }
        box(jaw,0,60*s,23,74,3,1,silver);
      }
      tag(lower,'Матрица',-99,-86,18,119,23,paper,ink);
      const chart=part('Карта инструмента','По карте можно сравнить диапазон матрицы и сечение жилы.',[32,42,-30]);
      const card=sheet(chart,106,0,180,212,'Карта инструмента',teal,-42);
      row(card,48,'Диапазон матрицы',148);row(card,-79,'Сечение жилы',145);
      for(const s of [-1,1]){
        const g=part(s>0?'Широкая гильза':'Узкая гильза',s>0?'У верхнего наконечника шире вход для жилы.':'У нижнего наконечника меньше внутренний диаметр.',[44,s*23,36]);
        const end=sub(g,104,s*28-15,4,s>0?1:.76);
        if(S.finishBus)S.finishBus(b,end,'tip',0,0,0);else for(const [x,r,l,c] of [[-45,24,43,blue],[-65,27,9,blue],[16,13,83,silver],[57,13,3,steel],[59,10,2,ink]]){
          cyl(end,x,0,0,r,l,c,'x');
        }
        if(!S.finishBus)ring(end,60,0,0,11,1.3,silver,'x');
        move(t=>{end.rotation.y=-t*.92;});
      }
      act('Сравнить гильзы','Вид с торца показывает разницу диаметров двух похожих наконечников.',t=>{
        jaws[0].position.y=14-9*(1-t);jaws[1].position.y=14+9*(1-t);
      });break;
    }
    case 'assembly': {
      const rack=part('Стенд без питания','На рейке для примерки видны двенадцать мест.',[0,0,-37]);
      plate(rack,0,0,375,208);rail(rack,0,12,324);
      tag(rack,'Примерка  ·  без питания',0,81,-45,227,22,paper,ink);
      const row1=part('Первые четыре места','В начале примерки на рейке стоят две пары модулей.',[-27,30,18]);
      const x=i=>-143+i*26;
      each(4,i=>device(row1,x(i),12,String(i+1),26,i<2?blue:teal));
      for(const j of [0,1]){
        const group=part(j?'Последняя пара':'Средние аппараты',j?'После примерки справа остаются два свободных места.':'При изменении положения аппаратов меняется расстояние между их зажимами.',[j?40:0,j?20:-40,48]);
        const tray=sub(group);
        each(j?2:4,k=>{
          const i=4+j*4+k;
          device(tray,x(i),12,String(i+1),26,j?green:slate);
        });
        move(t=>{const gap=1-sat(t*1.35-j*.35);tray.position.set(13*gap,-65*gap,56*gap);});
      }
      b.action('Примерить ряд','Десять мест заняты, два справа свободны. Теперь видно расстояние между зажимами.');
      break;
    }
    case 'wiring-rcd': {
      const base=part('Стенд с ошибкой','В примере ток одной нагрузки проходит через два разных УЗО.',[0,0,-45]);
      plate(base,0,0,368,227);rail(base,0,45,324);
      const left=part('УЗО 1','Обратный ток 4 А проходит через УЗО 1 в обход УЗО 2.',[-35,30,24]);
      const right=part('УЗО 2','К нагрузке идут 4 А через УЗО 2, а по его нейтрали ток не возвращается.',[35,30,24]);
      device(left,-96,45,'УЗО 1',68,teal);device(right,96,45,'УЗО 2',68,teal);
      const load=part('Одна нагрузка','В обеих ветвях ток одинаков, но у каждого УЗО баланс нарушен.',[0,-39,33]);
      box(load,0,-65,-18,99,66,50,rubber,7);
      box(load,0,-65,8,90,54,9,steel,4);
      each(5,i=>box(load,-32+16*i,-56,13,8,22,4,ink,1));
      tag(load,'Нагрузка',0,-82,14,78,17);
      const path=part('Путь тока','В модели нет утечки на землю, обратный ток идёт через чужое УЗО.',[0,-22,-12]);
      for(const s of [-1,1]){
        const x=s*79;
        wire(path,[[x,2,-15],[x,-50,-15],[x,-63,-15],[s*48,-65,-15]],4,s>0?cu:blue);
        tag(path,'4 А',s*122,-33,-8,57,24,paper,s>0?blue:red);
        const arrow=sub(path,x,-25,-7);
        for(const k of [-1,1])box(arrow,k*5,0,0,5,16,4,s>0?blue:red,1).rotation.z=-k*s*.6;
        move(t=>{arrow.position.y=-29+18*s*(1-2*t);});
      }
      b.action('Показать дисбаланс','Через УЗО 2 ток идёт к нагрузке, через УЗО 1 возвращается. Дисбаланс есть у обоих.');
      for(const g of [left,right]){
        const mark=sub(g,g===left?-151:151,44,21);
        tag(mark,'ΔI',0,0,1,39,23,paper,red);move(t=>{mark.visible=t>.4;});
      }
      break;
    }
    case 'tighten': {
      const sample=part('Образец','На учебном аппарате есть силовой зажим и меньший сигнальный.',[-18,0,-43]);
      plate(sample,-102,0,188,215);
      box(sample,-102,0,-26,138,169,44,rubber,6);
      const sets=[['Силовой','2,0 Н·м',14],['Сигнальный','0,8 Н·м',9]];
      sets.forEach(([name,value,r],i)=>{
        const y=i?-41:39, g=part(name+' зажим','В паспорте этого образца для зажима указано '+value+'.',[-38,i?-27:27,37]);
        S.finishBus?.(b,g,'sample',-102,y,0,{r})||box(g,-102,y,4,117,69,34,body,3);
        if(!S.finishBus)box(g,-132,y,21,43,47,5,brass,2);screw(g,-132,y,24,r);
        tag(g,name,-79,y,22,67,16);
      });
      const doc=part('Паспорт образца','Два момента относятся к разным зажимам только этого образца.',[40,0,-19]);
      const d=sheet(doc,99,0,187,209,'Паспорт образца');
      row(d,45,'Силовой    2,0 Н·м',159);
      row(d,10,'Сигнальный   0,8 Н·м',159);
      const log=part('Запись в журнале','Одинаковое значение в обеих строках журнала расходится с паспортом.',[22,-42,46]);
      box(log,99,-57,8,172,78,6,paper,2);
      tag(log,'Журнал',99,-34,12,157,18,paper,slate);
      tag(log,'2,0 Н·м',62,-65,12,77,21);
      tag(log,'2,0 Н·м',139,-65,12,77,21);
      const error=box(log,139,-81,13,72,5,2,red);
      const source=box(d,43,-2,2,71,4,2,teal);
      act('Сверить журнал','У сигнального зажима в журнале 2,0 Н·м, а в паспорте образца 0,8 Н·м.',t=>{error.scale.x=source.scale.x=.01+.99*t;error.visible=source.visible=t>.05;});
      break;
    }
    case 'mistakes': {
      const wall=part('Стенд с обрывом','У светильника рабочая цепь и защитная связь корпуса показаны отдельно.',[0,0,-40]);
      plate(wall,0,0,385,216);
      const power=part('Жилы L и N','В модели рабочая цепь лампы осталась замкнутой.',[-29,26,8]);
      for(const i of [0,1]){
        const y=i?0:64,c=i?blue:cu;
        tag(power,i?'N':'L',-151,y,-21,38,25,paper,c);
        wire(power,[[-129,y,-26],[-23,y,-26],[44,y,-26],[73,i?0:41,-26]],5,c);
      }
      const protection=part('Обрыв PE','На разрыве защитной жилы видно, почему работа лампы не подтверждает защиту корпуса.',[-17,-36,25]);
      tag(protection,'PE',-151,-64,-21,38,25,paper,green); if(!S.finishLead?.(b,protection,'cut')){
      for(const s of [-1,1]){
        const line=s>0?[[8,-64,-26],[70,-64,-26],[103,-61,-26],[103,-33,-26]]:
          [[-129,-64,-26],[-76,-64,-26],[-47,-58,-26]];
        wire(protection,line,5,green);
        wire(protection,line.map(([x,y,z])=>[x,y,z+4.4]),1.5,amber);
      }
      wire(protection,[[-48,-58,-26],[-37,-55,-26]],3,cu);
      wire(protection,[[9,-64,-26],[0,-64,-26]],3,cu);}
      const defect=ring(protection,-19,-61,-15,29,2.4,red);
      const fitting=part('Светильник','Лампа по-прежнему горит, хотя жила PE оборвана.',[38,4,36]);
      box(fitting,110,12,-26,109,128,47,steel,9); S.finishLead?.(b,fitting,'feed');
      for(const x of [70,150])for(const y of [-35,59])screw(fitting,x,y,-2);
      lamp(fitting,110,13,5,33)(true);
      tag(fitting,'Корпус',110,-36,17,58,14);
      const fault=tag(protection,'Обрыв',-21,-8,-9,70,18,paper,red);
      act('Найти обрыв','Подсвечен разрыв PE. Свет остался включённым, защитная связь корпуса нарушена.',t=>{
        defect.visible=fault.visible=t>.08;defect.scale.setScalar(1.48-.48*t);
      });break;
    }
    case 'testing': {
      const cable=part('Образец кабеля','На оболочке этой линии при осмотре не видно повреждений.',[-31,27,-16]);
      if(!S.finishLead?.(b,cable,'check')){for(let i=0;i<3;i++)ring(cable,-114,39,-24+i*17,65,8,rubber);
      for(const s of [-1,1])box(cable,-114+s*65,39,-7,21,21,55,teal,3);
      wire(cable,[[-177,18,8],[-165,-8,8],[-130,-25,8],[-54,-24,8]],8,rubber);
      for(const s of [-1,1])wire(cable,[[-58,-24,8],[-45,-24+6*s,8],[-25,-24+s*10,8]],3.8,s<0?blue:cu);}
      tag(cable,'Осмотр',-114,43,9,97,23,paper,slate);
      const meter=part('Измеритель изоляции','В памяти сохранён результат прошлого измерения. Внешний осмотр такой информации не даёт.',[-27,-27,34]);
      const tool=sub(meter,-104,-72,17);
      const knob=sub(tool,42,3,32);
      S.finishPanel(b,'testerHead',{tool,knob});
      const reading='537 МОм';
      tag(tool,reading,-22,13,28.7,77,26,ink,ice);
      tag(tool,'HOLD',42,-28,26.8,28,10,paper,rubber);
      tag(tool,'TEST',12,-19,29.5,15,7,ink,amber);
      cyl(knob,0,0,.4,16.3,11.3,rubber,'z');
      box(knob,0,0,6.6,6.6,27.8,5.2,body,2).rotation.z=.39;
      const doc=part('Протокол','Результат испытания изоляции записывают в строке проверенной линии.',[33,0,11]);
      const d=sheet(doc,94,0,185,225,'Протокол');
      row(d,50,'Линия освещения',159,teal);
      row(d,18,'Осмотр оболочки',159);
      row(d,-16,'Изоляция · МОм',159);
      const mark=sub(d,0,-61,2);
      tag(mark,reading,0,0,1,152,27,paper,teal);
      act('Внести результат','В памяти и в строке освещения одинаковое значение — '+reading+'. Это пример записи. По одной строке судить обо всей установке нельзя.',t=>{
        mark.visible=t>.54;mark.position.y=-61-4*(1-t);
      });break;
    }
    case 'first-on': {
      const back=part('Панель пуска','Три отдельных сигнала на панели соответствуют трём строкам журнала.',[-26,0,-35]);
      plate(back,-106,0,176,222);rail(back,-106,4,148);
      const doc=part('Журнал пуска','Начало каждой полосы совпадает с появлением очередной линии в записи.',[36,0,16]);
      const d=sheet(doc,94,0,203,218,'Журнал пуска'); S.paperFinish?.(b,d,'schedule');
      each(3,i=>{
        const x=-154+48*i;
        const g=part('Линия '+(i+1),[
          'При появлении первой линии сбой ещё не отмечен.',
          'Вторая линия появилась до отметки о сбое.',
          'По журналу сбой совпал с появлением третьей линии, его причина пока неизвестна.'
        ][i],[(i-1)*23,i===1?-31:28,38]);
        const h=device(g,x,4,String(i+1),37,i===2?slate:teal);
        const signal=led(g,x,73,-25,11,i===2?red:0x61d88b);
        tag(g,'Л'+(i+1),x,-69,-21,36,19);
        const y=43-42*i, x0=-24+37*i, len=85-x0;
        tag(d,'Линия '+(i+1),-59,y,1.3,62,18);
        box(d,30,y,1,110,16,.6,silver);
        const bar=box(d,x0,y,2,len,15,1,i===2?red:teal);
        move(t=>{
          const v=sat(t*3-i);h.rotation.x=.43-.86*v;signal(v>.5);
          bar.scale.x=Math.max(.001,v);bar.position.x=x0+len*v/2;
        });
      });
      const fault=sub(d);
      box(fault,50,0,3,2,127,1,red);
      tag(fault,'Сбой',50,-77,3,66,21,paper,red);
      act('Повторить запись','Сбой отмечен при появлении линии 3. Совпадение по времени помогает сузить поиск.',t=>{fault.visible=t>5/6;});
      break;
    }
    case 'old-panel': {
      const archive=part('Старый щит','В архиве осталось изображение щита с двумя одинаковыми серыми жилами.',[-20,0,-43]);
      plate(archive,-93,0,208,226,0x948b76);
      for(const s of [-1,1]){
        const x=-93+s*43;
        cyl(archive,x,54,-38,30,26,ink,'z');
        cyl(archive,x,54,-19,25,29,0xe2d6b8,'z');
        each(10,i=>cyl(archive,x+22*Math.cos(i*.628),54+22*Math.sin(i*.628),-10,3.8,20,0xdfd5bd,'z'));
        cyl(archive,x,54,0,13,7,brass,'z');screw(archive,x,54,4);
      }
      const wires=part('Две жилы','Одинаковый вид жил без маркировки не раскрывает их назначение.',[-31,-36,19]);
      for(const y of [-18,-69]){
        wire(wires,[[-177,y,-23],[-151,y+4,-23],[-106,y,-23],[-71,y,-23]],7,slate);
        box(wires,-57,y,-23,34,32,28,brass,2);screw(wires,-57,y,-9,9);
        box(wires,-116,y,-22,13,18,19,0xa99c7e,2);
      }
      const file=part('Архивная запись','Назначение второй жилы и система заземления в архиве не подтверждены.',[29,11,8]);
      const d=sheet(file,111,0,166,212,'Архив щита',slate);
      row(d,42,'Жила 1     ?',139);row(d,9,'Жила 2     ?',139);
      const labels=part('Варианты N и PEN','Выбрать между N и PEN по одному снимку нельзя.',[35,-31,39]);
      for(const s of [-1,1])tag(labels,s>0?'PEN ?':'N ?',111+s*36,-32,7,65,20,ink,0xffdb94);
      const mark=tag(file,'Нет данных',111,-73,5,135,22,paper,red);
      act('Сверить с архивом','В архиве нет данных, по которым можно назначить второй жиле функцию N или PEN.',t=>{mark.visible=t>.3;mark.position.z=5+10*t;});
      break;
    }
    case 'three-panel': {
      const base=part('Щит на три фазы','На рейке повторяется порядок фаз L1, L2 и L3.',[0,0,-46]);
      plate(base,0,0,368,248);rail(base,0,-59,321);
      const comb=part('Гребёнка','В этом щите аппараты одной фазы занимают каждое третье место.',[0,-33,31]);
      S.finishBus?.(b,comb,'phases',0,-8,-21)||box(comb,0,-8,-21,308,13,24,body,2);
      const colors=[0xc88524,blue,teal];
      each(3,i=>{
        const x=100*(i-1), n=9-i*3;
        const g=part('L'+(i+1)+' · '+n+' А','В примере на этой фазе стоят автоматы '+(i+1)+', '+(i+4)+' и '+(i+7)+'.',[(i-1)*45,24+17*i,38]);
        const d=sub(g);
        box(d,x,53,-30,90,95,24,rubber,4);
        tag(d,'L'+(i+1)+'   '+n+' А',x,83,-17,79,20,paper,slate);
        for(let j=0;j<3;j++){
          const u=(i+3*j-4)*34;
          device(d,u,-59,String(i+3*j+1),33,colors[i]);
          if(!S.finishBus)box(comb,u,-16,-21,10,9,4,brass);
        }
        each(9,j=>box(d,x,16+6*j,-16,67,4,3,j<n?colors[i]:slate));
        if(i===2)act('Выделить L3','Меньше всего нагружена L3. На ней стоят автоматы 3, 6 и 9.',t=>{d.position.z=23*t;d.position.y=8*t;});
      });break;
    }
    case 'motors': {
      const housing=part('Корпус двигателя','Рёбра охлаждения окружают неподвижную часть двигателя.',[-46,9,-14]);
      const cx=-79;
      box(housing,cx,-95,0,193,15,134,slate,4);
      for(const s of [-1,1]){
        box(housing,cx+s*58,-72,0,29,44,96,0x307578,4);
        for(const z of [-49,49])cyl(housing,cx+s*81,-85,z,6,6,silver);
      }
      cyl(housing,cx,-12,0,66,156,0x2a7379,'x');
      each(24,i=>{
        const a=i*Math.PI/12;
        box(housing,cx,-12+69*Math.cos(a),69*Math.sin(a),145,10,4,0x388588,1).rotation.x=a;
      });
      if(!S.finishMotor)cyl(housing,-167,-12,0,68,25,slate,'x');
      each(8,i=>box(housing,-168,-48+i*10,Math.sqrt(68**2-(-36+i*10)**2),12,5,3,ink,1));
      box(housing,cx,70,0,89,43,78,teal,6);box(housing,cx,93,0,94,10,85,slate,3);
      cyl(housing,-132,69,0,12,23,steel,'x');
      const stator=part('Статор','Обмотка неподвижна, внутри неё разгоняется ротор.',[10,25,13]);
      ring(stator,-1,-12,0,51,13,cu,'x');
      each(12,i=>{
        const a=i*Math.PI/6;
        box(stator,0,-12+51*Math.cos(a),51*Math.sin(a),27,28,5,brass,2).rotation.x=a;
      });
      const cap=part('Торцевой щит','При разборке за щитом видны обмотка статора и ротор.',[85,29,-43]);
      cyl(cap,11,-12,0,67,13,teal,'x');cyl(cap,21,-12,0,36,13,slate,'x');
      each(6,i=>{
        const a=i*Math.PI/3;
        cyl(cap,19,-12+54*Math.cos(a),54*Math.sin(a),5,7,silver,'x');
      });
      const rotor=part('Ротор и вал','При разгоне вала ток в примере снижается с пускового до рабочего.',[50,-17,66]);
      const shaft=sub(rotor,0,-12,0);
      cyl(shaft,-64,0,0,35,131,steel,'x');cyl(shaft,30,0,0,15,82,silver,'x');
      box(shaft,52,15,0,35,5,7,ink,1); S.finishMotor?.(b,'closedMotor',{housing,cap,shaft});
      const screen=part('Запись пуска','На кривой видно, что 40 А при пуске сменяются рабочим током 8 А.',[82,18,24]);
      const m=sub(screen,135,0,-13);
      box(m,0,0,0,125,208,53,rubber,7);
      box(m,0,29,28,112,132,5,ink,3);
      for(const y of [65,4])box(m,0,y,32,99,1,1,slate);
      tag(m,'40 А',-27,80,32,46,16,paper,ink);tag(m,'8 А',28,-12,32,38,16,paper,ink);
      const points=[[-46,65,33],[-31,62,33],[-12,36,33],[10,10,33],[30,4,33],[47,4,33]];
      wire(m,points,1.9,0x67d9c2);
      const track=new b.T.CatmullRomCurve3(points.map(p=>new b.T.Vector3(...p)));
      const mark=cyl(m,-46,65,33,5,4,amber,'z');
      const start=tag(m,'Пуск',0,-60,28,96,26,paper,slate);
      const run=tag(m,'Работа',0,-60,28,96,26,paper,teal);
      act('Показать разгон','При пуске ток кратковременно вырос до 40 А, а после разгона снизился до 8 А.',t=>{
        shaft.rotation.x=11*t*t;mark.position.copy(track.getPoint(t));
        start.visible=t<.75;run.visible=!start.visible;
      });break;
    }
    case 'control': {
      const plateG=part('Пост управления','В этом примере зелёная кнопка запускает контактор, а красная разрывает цепь управления.',[0,0,-45]);
      plate(plateG,0,0,374,223);
      box(plateG,-104,0,-30,112,187,39,slate,7);
      rail(plateG,74,7,179);
      const stop=part('SB1 Стоп','При размыкании контакта «Стоп» катушка лишается питания.',[-35,23,26]);
      const start=part('SB2 Пуск','Кнопка «Пуск» замыкает свой контакт только на время нажатия.',[-35,-23,26]);
      for(const s of [-1,1]){
        const g=s>0?stop:start,y=s*45;
        cyl(g,-104,y,-6,29,15,silver,'z');
        ring(g,-104,y,3,24,4,ink);
        const key=cyl(g,-104,y,7,21,16,s>0?red:green,'z');
        tag(g,s>0?'SB1  Стоп':'SB2  Пуск',-104,y-38,-9,91,15);
        if(s<0)move(t=>{key.position.z=7-9*sat(Math.min(t*6,(.72-t)*5));});
      }
      const km=part('Катушка KM1','При нажатии «Пуск» катушка притягивает якорь контактора.',[0,33,38]);
      const arm=contactor(km,16,7,'KM1');
      const light=led(km,16,84,-20,10,0x68e395);
      const aux=part('KM1 · 13–14','Вспомогательный контакт остаётся замкнутым после отпускания кнопки «Пуск».',[47,-9,35]);
      box(aux,119,4,-21,81,123,53,body,5);
      box(aux,119,4,7,66,79,6,ink,2);
      for(const s of [-1,1]){
        tag(aux,s>0?'13':'14',119,4+s*50,6,33,17);
        box(aux,103,4+s*24,16,31,9,10,brass,1);
        screw(aux,102,4+s*24,21,5);
      }
      const bridge=box(aux,139,4,16,8,56,11,cu,1);
      wire(plateG,[[-50,-47,-26],[-39,-76,-26],[65,-76,-26],[119,-58,-26]],3,slate);
      tag(plateG,'Самоподхват',95,-86,-19,128,19,paper,teal);
      act('Нажать и отпустить','Кнопка вернулась, но контакт 13–14 замкнут. Катушка KM1 продолжает получать питание.',t=>{
        const v=sat((t-.12)*4);arm.position.z=30-6*v;light(v>.7);bridge.position.x=139-17*v;
      });break;
    }
    case 'avr': {
      const panel=part('Шкаф АВР','На панели показаны ввод от сети, резерв и выдержка времени этого примера.',[0,0,-44]);
      plate(panel,0,0,386,222);rail(panel,0,-25,347);
      const main=part('Сеть','В записи напряжение в сети пропало на одну секунду.',[-35,15,33]);
      const spare=part('Резерв','До конца выдержки дело не дошло, поэтому ввод резерва остался разомкнутым.',[35,15,33]);
      const controller=part('Выдержка 3 с','Контроллер сравнивает длительность провала с заданной выдержкой.',[0,39,49]);
      contactor(main,-117,-21,'KM1').position.z=24;
      contactor(spare,117,-21,'KM2');
      const signal=led(main,-117,61,-22,13,0x75dfaa);
      led(spare,117,61,-22,13,amber)(false);
      tag(main,'Сеть',-117,85,-19,74,19);tag(spare,'Резерв',117,85,-19,82,19);
      box(controller,0,1,-17,119,166,63,rubber,6);
      tag(controller,'АВР',0,64,15,89,23,paper,teal);
      tag(controller,'Выдержка 3 с',0,-57,16,107,19,ink,ice);
      wire(controller,[[-48,28,18],[-37,28,18],[-35,26,18],[-35,-4,18],[-34,-6,18],[-9,-6,18],[-7,-4,18],[-7,26,18],[-5,28,18],[46,28,18]],1.8,ice);
      tag(controller,'1 с',-21,11,16,23,15,paper,rubber);
      box(controller,5,-25,18,84,5,3,slate);
      const timer=box(controller,-37,-25,21,28,5,3,amber);
      const trace=cyl(controller,-47,28,21,4,4,amber,'z');
      act('Провал на 1 с','Сеть восстановилась раньше, чем истекли 3 с. Резерв не включился.',t=>{
        const x=-47+92*t,low=x>=-35&&x<-7;
        signal(!low);trace.position.set(x,low?-6:28,21);
        const v=sat((x+35)/28);timer.scale.x=Math.max(.001,v);timer.position.x=-37+v*14;
      });break;
    }
    case 'vru': {
      const bar=part('Первичная шина','Шина с первичным током проходит через окно трансформатора.',[-46,0,13]);
      S.finishBus?.(b,bar,'elbow',-84,0,0,{w:47,h:19,d:161,t:15,reach:92.5,s:-1,fix:72})||box(bar,-84,0,0,47,19,161,cu,2);
      if(!S.finishBus)box(bar,-84,-42,73,47,101,15,cu,2);
      screw(bar,-84,-72,81,8);
      const core=part('Сердечник','Кольцо охватывает шину, а сверху видны витки вторичной обмотки.',[-16,22,-42]);
      ring(core,-84,0,0,60,21,slate);
      each(24,i=>{
        const a=i*Math.PI/12;
        ring(core,-84+60*Math.cos(a),60*Math.sin(a),0,22,2.7,cu,'y').rotation.z=a;
      });
      const shell=part('Трансформатор тока','На корпусе указано отношение 200/5 А для модели из рисунка.',[93,22,74]);
      ring(shell,-84,0,0,60,26,0x254655);
      ring(shell,-84,0,7,60,22,0x386677);
      box(shell,-84,78,0,134,57,54,body,5);
      tag(shell,'200/5 А',-84,69,28,98,22,ink,paper);
      box(shell,-84,-93,0,148,19,61,slate,2);
      for(const x of [-116,-52])screw(shell,x,94,28,6);
      const loop=part('Вторичная цепь','Вторичная обмотка связана с измерительным прибором.',[0,42,-19]);
      for(const s of [-1,1])wire(loop,[[-84+32*s,101,-9],[-84+32*s,120+s*7,-9],[64,117+s*7,-9],[107+s*19,87,-9]],3,s>0?blue:rubber);
      const meter=part('Показания','При изменении нагрузки оба показания меняются в одной пропорции.',[80,0,20]);
      if(!S.finishPanel)box(meter,109,-9,-10,150,194,61,body,7);
      box(meter,109,-5,21,136,157,8,ink,5); S.finishPanel?.(b,'ratio',{meter,shell});
      const values=[];
      for(const i of [0,1]){
        const y=30-i*72;
        tag(meter,i?'Вторичный':'Первичный',109,y+19,26,114,17,paper,ink);
        const digits=[i?'3 А':'120 А',i?'5 А':'200 А'].map(s=>tag(meter,s,109,y-8,26,108,27,ink,ice));
        const strip=box(meter,109,y-29,26,108,5,1,i?amber:0x55cfae);
        values.push({digits,strip});
      }
      act('Увеличить ток','При росте первичного тока со 120 до 200 А вторичный ток вырос с 3 до 5 А.',t=>{
        for(const {digits,strip} of values){
          digits[0].visible=t<.5;digits[1].visible=t>=.5;
          strip.scale.x=.6+.4*t;strip.position.x=109-21.6*(1-t);
        }
      });break;
    }
    case 'career': {
      const file=part('Портфолио','В одной папке собраны материалы для разговора с наставником.',[0,0,-36]);
      box(file,0,0,-57,390,239,10,0x346168,5);
      box(file,0,0,-50,20,239,6,ink,2);
      for(const s of [-1,1])ring(file,0,s*78,-45,10,2,silver,'y');
      const photo=part('Опыт · пример щита','На снимке сборки видны QF1 и QF2, их можно найти на схеме.',[-36,25,30]);
      const print=sub(photo,-98,21,-24);
      box(print,0,0,-8,158,150,6,paper,1);
      box(print,0,9,-4,144,115,3,steel,1);
      const mini=sub(print,0,12,13,1.05);
      mini.scale.z=.29;
      rail(mini,0,0,127);
      device(mini,-29,0,'QF1',46);device(mini,27,0,'QF2',46,teal);
      tag(print,'Пример сборки',0,-61,-3,131,18);
      const plan=part('Знания · схема','Наставник может сверить обозначения на схеме и на аппаратах примера.',[34,24,12]);
      const d=sheet(plan,98,27,149,150,'Схема щита',teal,-29);
      box(d,0,19,2,107,3,1,ink);
      for(const s of [-1,1]){
        const x=s*32;
        box(d,x,11,2,2,18,1,ink);box(d,x,-24,2,2,21,1,ink);
        box(d,x-6,-6,2,2,18,1,ink).rotation.z=.65;
        for(const v of [-1,1])box(d,x,2,2,2,11,1,ink).rotation.z=.79*v;
        tag(d,s<0?'QF1':'QF2',x,-48,2,51,17,paper,s<0?blue:teal);
      }
      const booklet=part('Документы о допуске','Сведения о допуске проверяют по документам отдельно от примеров сборки.',[7,-39,49]);
      const card=sub(booklet,0,-78,9);
      box(card,0,0,0,239,56,11,0x713e40,4);
      box(card,-101,0,6,3,50,1,brass);
      tag(card,'Сведения о допуске',7,0,6,194,23,paper,0x713e40);
      act('Сверить обозначения','Два номера на сборке совпадают с номерами ветвей на схеме.',t=>{
        print.position.x=-98+12*t;d.position.x=98-10*t;card.position.y=-78-20*t;
        mini.scale.z=.29+.75*t;mini.position.z=13+38*t;
      });break;
    }
    case 'estimate': {
      const shelf=part('Комплект шин','У двух одинаковых шин в этом комплекте разные обозначения.',[-14,0,-36]);
      plate(shelf,-88,0,226,196);
      for(const s of [-1,1]){
        const g=part(s>0?'Шина N1':'Шина N2',s>0?'На первой шине видно шесть винтовых зажимов.':'У второй группы своя шина с тем же числом зажимов.',[-38,s*25,33]);
        bus(g,-73,41*s,s>0?'N1':'N2',6,24,blue,-13);
      }
      const doc=part('Смета на щит','Одинаковые позиции можно объединить, сохранив количество шин и зажимов на каждой.',[37,0,8]);
      const d=sheet(doc,118,0,155,190,'Смета на щит');
      row(d,36,'Шина N',131);row(d,4,'6 зажимов',131);
      const lines=sub(d);
      row(lines,-28,'N1    1 шт.',127,slate);row(lines,-56,'N2    1 шт.',127,slate);
      const total=tag(d,'Всего  2 шт.',0,-42,2,131,26,paper,teal);
      act('Объединить строки','В смете осталась одна позиция на две шины N, по шесть зажимов у каждой.',t=>{
        lines.visible=t<.56;lines.scale.y=1-.5*t;total.visible=!lines.visible;
      });break;
    }
    case 'org-measures': {
      const room=part('Помещение','В одном помещении стоят два щита с разными обозначениями.',[0,0,-38]);
      box(room,0,0,-59,412,230,10,0xacbfbe,4);
      box(room,0,-110,-25,412,14,80,slate,3);
      for(const i of [0,1]){
        const x=i?148:31;
        const g=part(i?'Соседний щит':'Щит освещения',i?'На второй щит эта запись в наряде не распространяется.':'В графе участка в наряде назван именно этот щит.',[i?38:0,26,30]);
        box(g,x,0,-28,103,170,52,slate,5);
        box(g,x,0,1,96,164,9,body,3);
        for(const y of [-52,52])cyl(g,x-48,y,4,4,29,steel);
        for(const y of [-46,-53,-60])box(g,x,y,6,58,3,2,slate);
        box(g,x+32,-5,9,7,27,8,rubber,2);
        tag(g,i?'ЩР':'ЩО',x,53,6,74,25,paper,slate);
        tag(g,i?'Розетки':'Освещение',x,24,6,87,18);
        if(!i){
          const selected=sub(g);
          for(const s of [-1,1]){
            box(selected,x+s*49,0,10,5,170,4,teal);
            box(selected,x,s*83,10,99,5,4,teal);
          }
          move(t=>{selected.visible=t>.3;});
        }
      }
      const order=part('Учебный наряд','В наряде указаны участок работы и состав бригады.',[-36,-6,46]);
      const paperG=sheet(order,-114,0,164,204,'Наряд на работу',blue,14);
      row(paperG,36,'Участок',140,slate);
      tag(paperG,'Щит освещения',0,8,2,145,22,paper,teal);
      row(paperG,-26,'Состав',140,slate);
      tag(paperG,'Бригада',0,-60,2,132,19);
      act('Найти по наряду','В наряде указан щит освещения ЩО. Соседний щит в запись не входит.',t=>{
        paperG.position.x=-114-12*t;paperG.rotation.y=.17*t;
      });break;
    }
    }
  }
  for(const id of ids)(S.simExhibits||={})[id]=build;
})();
