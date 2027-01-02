/* Предметы к рисункам sim-atlas, уроки 98–114. Размеры условные.
   Внутренности показаны в разрезе, линии на стендах поясняют связи. */
(function(){
  'use strict';
  const S=window.SHK, pi=Math.PI;
  const ink=0x203341, graphite=0x364b59, shadow=0x142331, steel=0x92a6b0,
    silver=0xd0d9d9, milk=0xf5f3e8, white=0xfcfcf8, blue=0x2362aa,
    pale=0xe0edf3, teal=0x13796f, mint=0x47d5ac, amber=0xe89634,
    gold=0xffce50, brass=0xcb9348, copper=0xc66c34, red=0xc84538,
    oak=0xb17a52, birch=0xe4c49c, green=0x188446, ice=0x62c5e7;
  const step=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));

  function build(b,id){
    const T=b.T;
    const box=(g,x,y,z,w,h,d,c,r=0)=>b.box(g,x,y,z,w,h,d,c,Math.min(r,w*.47,h*.47,d*.47)), tube=(...a)=>b.cyl(...a), ring=(...a)=>b.ring(...a),
      line=(...a)=>b.wire(...a), part=(...a)=>b.part(...a);
    function group(p,x=0,y=0,z=0){
      const o=new T.Group();
      p.add(o);o.position.set(x,y,z);
      return o;
    }
    function tag(p,s,x,y,z,w,h,fg=ink,bg=milk){
      return b.label(p,s,x,y,z,w,h,fg,bg);
    }
    function disc(p,x,y,z,r,d,c){return tube(p,x,y,z,r,d,c,'z');}
    function oval(p,x,y,z,rx,ry,rz,c){
      const o=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:c,roughness:.43}));
      p.add(o);o.scale.set(rx,ry,rz);o.position.set(x,y,z);
      return o;
    }
    function bolt(p,x,y,z,r=3.3){ if(S.fastener)return S.fastener(b,p,x,y,z,r,'logic');
      disc(p,x,y,z,r+1.3,1.8,graphite);
      disc(p,x,y,z+1.1,r,2,silver);
      box(p,x,y,z+2.2,r*1.52,r*.37,.5,ink).rotation.z=.62;
    }
    function led(p,x,y,z,r=3,c=mint){
      disc(p,x,y,z,r+1,2,ink);
      disc(p,x,y,z+1,r,2,steel);
      return disc(p,x,y,z+2,r,.6,c);
    }
    function swap(a,d,t){a.visible=t<.5;d.visible=!a.visible;}
    // Углы на схемах и дорожках сигнала сохраняем прямыми.
    function path(p,points,r,c){
      for(let i=1;i<points.length;i++)line(p,[points[i-1],points[i]],r,c);
    }
    function dots(p,x,y,z,n,dx,c){
      for(let i=0;i<n;i++)box(p,x+i*dx,y,z,2.4,8,2,c,.8);
    }
    function rail(p,x,y,z,w){
      S.finishRail?.(b,p,'logic',x,y,z,w)||box(p,x,y,z,w,33,4,steel,1);
      for(const d of [-1,1]){
        if(!S.finishRail)box(p,x,y+d*13,z+4,w,2,8,silver);
        if(!S.finishRail)box(p,x,y+d*16,z+8,w,6,2,silver);
        bolt(p,x+d*(w/2-12),y,z+3);
      }
    }
    function folder(p,x,y,z,w,h,title,c){
      const g=group(p,x,y,z);
      box(g,0,0,-6,w+6,h+7,9,c,3);
      box(g,0,0,-1,w,h,5,0xe3dece,1);
      box(g,0,0,2,w-2,h-1,2,milk);
      box(g,0,h/2-14,3.3,w-12,21,1,c);
      tag(g,title,0,h/2-14,4,w-15,18,white,c);
      if(S.paperFinish)S.paperFinish(b,g,'clip',{w,h,type:'folder'});else{ box(g,0,h/2+1,4,w*.36,8,5,steel,1.5);
      box(g,0,h/2+6,3,w*.19,5,4,graphite,1); }
      return g;
    }
    function floorPlan(p,x,y,z,w,h,c=graphite){
      box(p,x,y+h/2,z,w,3,2,c);
      for(const d of [-1,1])box(p,x+d*w/2,y,z,3,h,2,c);
      box(p,x+w*.14,y-h/2,z,w*.72,3,2,c);
      box(p,x-w*.45,y-h/2,z,w*.1,3,2,c);
      box(p,x+.05*w,y+.24*h,z,3,h*.52,2,c);
      box(p,x+.27*w,y,z,w*.46,3,2,c);
      if(S.paperFinish)S.paperFinish(b,p,'door',{x,y,z,w,h,c});else box(p,x-w*.32,y-h*.39,z,w*.26,1.6,2,c).rotation.z=.61;
    }
    function lampMark(p,x,y,z,r,c){
      ring(p,x,y,z,r,1,c);
      for(const a of [-1,1])box(p,x,y,z,r*1.96,1.7,1.2,c).rotation.z=a*pi/4;
    }
    function screen(p,x,y,w,h,title,c){
      const g=group(p,x,y,0);
      box(g,0,-h/2-13,-15,22,44,13,graphite,3);
      box(g,0,-h/2-35,0,w*.51,6,59,steel,2.5);
      box(g,0,0,-6,w+16,h+16,20,graphite,6);
      box(g,0,0,4,w+12,h+12,4,shadow,2);
      box(g,0,0,7,w,h,2,pale);
      tag(g,title,0,h/2-11,9,w,22,white,c);
      disc(g,w/2-7,-h/2-3,6.6,1.4,1,mint);
      return g;
    }
    function socket(p,x,y,z,r){ if(S.lampFinish)return S.lampFinish(b,p,'outlet',{at:[x,y,z],k:r/37.6,type:'small'});
      box(p,x,y,z,2.5*r,2.5*r,.62*r,milk,r*.22);
      disc(p,x,y,z+r*.31,r,2,steel);
      disc(p,x,y,z+r*.32,r*.86,2.3,white);
      for(const d of [-1,1]){
        disc(p,x+d*r*.42,y,z+r*.34+1,r*.14,1,ink);
        box(p,x,y+d*r*.79,z+r*.39+1,r*.31,r*.21,2,brass);
      }
    }
    function room(p,w,h,d){
      box(p,0,-h/2-4,0,w+8,8,d,oak,2);
      box(p,0,0,-d/2,w,h,7,0xdedbcf,2);
      for(let i=0;i<8;i++)box(p,(i-3.5)*w/8,-h/2+1,1,w/8-1,2,d-2,i%2?birch:0xd9b991);
      box(p,0,-h/2+8,-d/2+6,w,12,6,milk,1);
      box(p,-w/2,0,0,6,h,d,0xc0cfd2,2);
    }
    function pendant(p,x,y,z,r){ if(S.lampFinish)return S.lampFinish(b,p,'pendant',{at:[x,y,z],r});
      tube(p,x,y+34,z,1.7,55,ink);
      tube(p,x,y+10,z,r*.42,16,brass);
      tube(p,x,y+4,z,r,12,teal);
      ring(p,x,y-2,z,r,1.7,brass,'y');
      oval(p,x,y-5,z,r*.73,r*.56,r*.73,milk);
      const light=group(p,x,y-5,z);
      oval(light,0,0,0,r*.78,r*.61,r*.78,0xffd662);
      for(let i=-2;i<=2;i++){
        const a=i*.56;
        line(light,[[Math.sin(a)*r,-Math.cos(a)*r,0],[Math.sin(a)*1.5*r,-Math.cos(a)*1.5*r,0]],1.7,gold);
      }
      return light;
    }
    // Геометрия знаков располагается непосредственно на листе или шильдике.
    function contactMark(p,x,y,z,k,c,closed=false){
      const g=group(p,x,y,z);g.scale.setScalar(k);
      box(g,0,10,0,1.6,9,1,c);
      box(g,0,-10,0,1.6,9,1,c);
      line(g,[[0,-6,0],[-8,7,0]],.95,c);
      if(closed)box(g,-4,6,0,9,1.8,1,c);
      return g;
    }
    function tools(){
      const desk=part('Стол чертёжника','С одного рабочего места ты можешь открыть и схему, и чертёж этажа.',[0,-28,0]);
      box(desk,0,-89,8,415,12,139,birch,4);
      box(desk,0,-95,8,407,4,132,oak);
      for(const x of [-176,176])box(desk,x,-109,6,17,26,99,graphite,3);
      const q=screen(part('Схема щита','В QElectroTech ты узнаёшь аппараты по условным знакам и линиям связи.',[-36,25,0]),-101,19,176,128,'QElectroTech',blue);
      box(q,0,24,10,133,3,2,ink);
      for(let i=0;i<3;i++){
        const x=(i-1)*53;
        const symbol=contactMark(q,x,4,10,1,ink);
        for(const a of [-1,1])box(symbol,0,6,0,9,1.4,1,ink).rotation.z=a*pi/4;
        box(symbol,-4,.5,.5,5,5,1,ink);box(symbol,-4,.5,1.2,2.4,2.4,1,pale);
        box(q,x,22,10,2,8,2,ink);
        box(q,x,-15,10,2,13,2,ink);
        lampMark(q,x,-29,10,8,blue);
        tag(q,'QF'+(i+1),x,-51,10,41,15,blue,pale);
      }
      const cad=screen(part('План этажа','На плане в САПР видно, где находится светильник в комнате.',[34,25,-8]),101,19,176,128,'САПР',teal);
      floorPlan(cad,0,-6,10,137,77);
      box(cad,0,-53,10,136,1.4,1,teal);
      for(const x of [-68,68])box(cad,x,-53,10,1.6,10,1,teal);
      const keys=group(desk,-12,-80,53);keys.rotation.x=.16;
      box(keys,0,0,0,156,6,40,graphite,3);
      for(let j=0;j<4;j++)for(let i=0;i<13;i++)box(keys,11.4*(i-6),4,j*9-14,10,4,7,j===3&&i===0?teal:steel,1);
      const mouse=group(desk,117,-79,51);
      oval(mouse,0,0,0,12,9,18,ink);box(mouse,0,8,-5,2,2,6,silver);
      const cursor=part('Светильник','Один светильник виден и в ветви схемы, и в конкретной комнате.',[0,0,45]);
      lampMark(cursor,73,13,12,11,teal);
      const focus=ring(cursor,-101,-10,13,14,2.4,amber);
      const target=ring(cursor,73,13,14,17,2.4,amber);
      b.motion(t=>{mouse.position.x=117+27*t;swap(focus,target,t);target.scale.setScalar(1.3-.3*t);});
      b.action('Найти на плане','Светильник из средней ветви схемы выделен в левой комнате на плане.');
    }
    function documents(){
      const plan=folder(part('План трассы','Метка К7 ведёт от щита ЩУ1 к насосу на плане.',[-38,16,-14]),-136,12,-19,126,180,'План',blue);
      floorPlan(plan,0,-8,5,102,115);
      box(plan,-39,33,7,15,21,2,graphite);
      path(plan,[[-39,25,7],[-39,-41,7],[27,-41,7]],2,blue);
      ring(plan,34,-41,7,8,2,teal);
      tag(plan,'ЩУ1',-16,33,8,32,14);
      tag(plan,'К7',-18,-26,9,33,19,blue);
      const log=folder(part('Кабельный журнал','В строке К7 записаны оба конца кабеля и длина по плану.',[0,35,18]),8,12,-11,140,180,'Журнал',teal); S.paperFinish?.(b,log,'log');
      ['Кабель','Откуда','Куда','Длина'].forEach((s,i)=>{
        const y=43-i*31;
        box(log,0,y-15,4,124,1,1,steel);
        tag(log,s,-32,y,5,57,15,graphite);
        tag(log,['К7','ЩУ1','Насос','18 м'][i],31,y,5,58,18,teal);
      });
      const pump=part('Насос','Бирка К7 у ввода кабеля совпадает с номером в журнале.',[40,0,-10]);
      box(pump,146,-71,9,120,14,83,graphite,3);
      tube(pump,146,-24,14,42,60,teal,'x');
      for(let j=0;j<8;j++)tube(pump,121+j*7,-24,14,46,3,0x27625e,'x');
      disc(pump,133,-24,51,39,26,teal);
      ring(pump,133,-24,65,33,3,brass);
      disc(pump,133,-24,71,18,23,steel);disc(pump,133,-24,83,13,2,ink);
      tube(pump,161,20,36,13,51,teal);tube(pump,161,44,36,22,7,steel);
      tube(pump,161,48,36,11,1,ink); S.finishMotor?.(b,'smallPump',{pump,drawing:true});
      box(pump,125,24,3,44,23,39,graphite,4); S.finishLead?.(b,pump,'gland');
      const cable=part('Кабель К7','На макете ты видишь конец кабеля, а длина 18 м относится ко всей трассе.',[9,15,47]);
      S.finishLead?.(b,cable,'pump')||line(cable,[[82,-74,31],[90,-55,31],[94,12,29],[102,28,8],[119,25,6]],4.6,ink);
      const tie=group(cable,98,16,24);
      line(tie,[[0,0,0],[5,6,20],[14,13,29]],1.8,ink);
      const flag=group(cable,121,31,54);
      box(flag,0,0,0,46,25,4,gold,1.8);tag(flag,'К7',0,0,3,41,22,ink,gold);
      const a=box(plan,-17,-37,9,30,3,1,amber),d=box(log,31,31,6,31,3,1,amber);
      b.motion(t=>{a.scale.x=.1+.9*step(t,0,.35);d.scale.x=.1+.9*step(t,.3,.7);const u=step(t,.55,1);flag.position.y=31+26*u;tie.scale.y=1+2*u;flag.rotation.z=.12*t;});
      b.action('Проследить К7','На плане и в журнале у К7 одни и те же концы. На насосе видна бирка К7.');
    }
    function layers(){
      const bed=group(part('Стены','Стены и проёмы задают общий контур для всех слоёв плана.',[-12,-22,-28]),-25,0,-22);
      bed.rotation.x=-.42;
      box(bed,0,0,-6,280,193,10,graphite,4);
      box(bed,0,0,0,266,181,4,milk,1);
      floorPlan(bed,-15,0,4,206,136);
      for(const x of [-129,129])for(const y of [-83,83])bolt(bed,x,y,3,2.6);
      function overlay(name,desc,z,y,c,v){
        const g=group(part(name,desc,v),-25,0,-22);g.rotation.x=bed.rotation.x;
        const sheet=box(g,0,0,z,258,173,2,c);
        sheet.material.transparent=true;sheet.material.opacity=.085;sheet.material.depthWrite=false;
        box(g,147,y,z,102,28,4,c,2);
        tag(g,name,147,y,z+2.5,97,23,white,c);
        return {g,sheet};
      }
      const {g:route}=overlay('Трассы','Трассы на своей плёнке остаются видны при скрытых светильниках.',21,0,teal,[10,20,8]);
      box(bed,147,-63,3,102,28,4,graphite,2);tag(bed,'Стены',147,-63,6,97,23,milk,graphite);
      box(route,-103,-47,23,16,24,3,teal);
      path(route,[[-103,-45,23],[-103,32,23],[-57,32,23]],2,teal);
      path(route,[[-103,-25,23],[46,-25,23]],2,teal);
      const {g:lamps,sheet}=overlay('Свет','Знаки светильников принадлежат отдельному слою чертежа.',39,59,blue,[20,48,47]);
      const marks=group(lamps);
      lampMark(marks,-57,32,42,13,blue);lampMark(marks,46,-25,42,13,blue);
      b.motion(t=>{marks.visible=t<.78;lamps.position.z=-22+26*t;sheet.visible=t<.78;});
      b.action('Скрыть свет','Оба знака исчезли одновременно. Стены и линии трасс остались на своих местах.');
    }
    function bim(){
      const model=part('Модель этажа','На макете видны перегородки и места щитов в разных помещениях.',[-32,-22,-14]);
      box(model,-79,-85,0,252,11,146,oak,4);
      box(model,-79,-78,0,249,5,144,birch);
      box(model,-79,5,-68,250,161,9,milk,2);
      box(model,-200,5,0,9,161,142,pale,2);
      box(model,-81,5,-32,8,161,76,silver,1);
      box(model,-18,-29,-6,118,92,8,0xc2d5d9,1);
      box(model,-177,-54,66,50,45,9,milk);
      const list=folder(part('Ведомость','Для каждого щита в модели появляется отдельная строка в ведомости.',[40,12,0]),132,4,-21,135,178,'Ведомость',teal);
      [1,2,3].forEach((n,i)=>{
        const p=part('Щит '+n,['Первый щит стоит в левой комнате.','Второй щит находится у дальней стены.','При добавлении третьего щита меняется и состав ведомости.'][i],[-16+i*19,28,36+i*11]);
        const g=group(p,[-147,14,-39][i],[11,50,-31][i],[-52,-52,10][i]);
        box(g,0,0,0,49,60,22,graphite,3);
        box(g,0,0,12,46,57,6,white,2);
        box(g,0,8,16,37,17,3,ink);
        for(let j=0;j<4;j++)box(g,-13.5+9*j,9,18,7,11,2,silver);
        tag(g,String(n),0,-13,16,22,19,blue);
        box(list,0,19-i*42,4,116,1,1,steel);
        const row=tag(list,'Щит '+n,0,40-i*42,5,99,24,teal);
        if(n===3)b.motion(t=>{g.position.y=-31+38*(1-t);g.position.z=10+40*(1-t);row.visible=t>.64;});
      });
      b.action('Добавить щит 3','Третий щит встал у перегородки. В ведомости появилась строка для нового объекта.');
    }
    function controlModule(p,x,y,z,w,name,c){
      const g=group(p,x,y,z);
      box(g,0,0,0,w,121,45,milk,4);
      box(g,0,0,21,w-3,75,31,white,3);
      box(g,0,3,37,w-9,48,3,c,1);
      tag(g,name,0,6,39,w-13,24,white,c);
      const n=Math.floor(w/14);
      for(const d of [-1,1]){
        box(g,0,d*49,23,w-6,17,5,teal,1);
        for(let i=0;i<n;i++)bolt(g,13*(i-(n-1)/2),d*49,26,3.8);
      }
      dots(g,-w/2+10,31,37,Math.floor((w-14)/6),6,steel);
      return led(g,0,-13,40,4);
    }
    function knx(){
      const bus=part('Шина KNX','Обе клавиши передают команды на групповой адрес 1/1/3.',[0,-27,-25]);
      box(bus,0,0,-42,402,172,8,pale,4);
      path(bus,[[-165,5,1],[-165,-44,1],[26,-44,1],[26,-31,1]],4,green);
      path(bus,[[-82,4,1],[-82,-44,1]],4,green);
      tag(bus,'KNX   1/1/3',-70,-65,2,128,24,white,teal);
      const keys=[-165,-82].map((x,i)=>{
        const p=part('Кнопка '+(i+1),'У этой кнопки свой физический адрес, а группа света общая для обеих кнопок.',[-24,22+i*12,32]);
        box(p,x,23,-25,75,78,26,silver,5);
        box(p,x,23,-10,72,75,10,white,4);
        box(p,x,23,-4,56,60,5,graphite,2);
        const key=group(p,x,23,0);
        box(key,0,0,2,53,57,9,milk,3);
        box(key,0,-18,7,18,3,2,teal,1); S.lampFinish?.(b,p,'rocker',{at:[x,23,0],key,w:53,h:57,z:6.5});
        return key;
      });
      const relay=part('Канал света','Канал исполнительного модуля принимает команду группы 1/1/3.',[18,41,20]);
      const on=controlModule(relay,26,17,-15,75,'1/1/3',teal);
      const lamp=part('Свет на кухне','На макете обе кнопки управляют одним светильником.',[40,14,0]);
      box(lamp,142,78,-11,94,8,55,oak,2);
      const glow=pendant(lamp,142,12,0,30);
      line(relay,[[39,68,6],[56,76,-16],[119,75,-19],[142,74,-4]],2.5,graphite);
      const packet=oval(bus,-165,-44,4,8,8,7,gold);
      b.motion(t=>{
        keys[0].rotation.x=-.14*step(t,0,.25);
        keys[1].rotation.x=-.14*step(t,.25,.5);
        packet.position.x=-165+191*step(t,.08,.8);packet.visible=t>.05&&t<.84;
        glow.visible=on.visible=t>.78;
      });
      b.action('Включить свет','Команда с общим адресом 1/1/3 дошла до канала, который включает свет на кухне.');
    }
    function radio(){
      const hub=part('Шлюз Zigbee','Сюда приходит сообщение об открытии двери через розетку в холле.',[-34,5,-12]);
      box(hub,-144,-9,-9,109,117,43,milk,15);
      box(hub,-144,-10,12,101,108,11,white,5);
      dots(hub,-177,24,18,12,6,steel);
      tag(hub,'Zigbee',-144,-8,18,84,21,blue,white);
      const got=led(hub,-144,-36,18,6);
      const router=part('Розетка в холле','Эта розетка может принять сообщение от датчика и передать его дальше.',[0,26,32]);
      box(router,0,-9,-20,102,118,22,steel,9);
      disc(router,0,-7,7,45,46,white);ring(router,0,-7,29,41,3,teal);
      socket(router,0,-7,33,26);
      const sent=led(router,0,-45,31,4);
      const door=part('Датчик двери','Когда магнит отдаляется от датчика, тот отправляет сообщение об открытии.',[25,0,-24]);
      box(door,130,0,-10,49,135,31,birch,4);
      box(door,134,0,16,36,79,25,white,10);
      box(door,143,0,29,12,2,2,steel);
      const open=led(door,133,20,29,3,amber);
      const magnet=group(part('Магнит','Магнит закреплён на створке и движется вместе с ней.',[47,14,13]),157,0,0);
      box(magnet,25,0,-10,49,135,31,oak,3);
      box(magnet,12,0,16,20,65,21,milk,7);
      box(magnet,7,0,27,9,2,2,steel);
      const waves=[];
      for(const [p,x] of [[door,98],[router,-55]])for(let i=0;i<3;i++){
        const w=group(p,x-i*13,0,21),r=15+i*6;
        line(w,Array.from({length:11},(_,j)=>[r*(1-Math.cos((j-5)*.19)),r*Math.sin((j-5)*.19),0]),2,teal);
        waves.push(w);
      }
      b.motion(t=>{
        magnet.position.x=157+23*step(t,0,.29);magnet.rotation.y=-.4*t;
        open.visible=t>.16;sent.visible=t>.5;got.visible=t>.87;
        waves.forEach((g,i)=>g.scale.setScalar(.32+.68*step(t,.17+i*.11,.31+i*.11)));
      });
      b.action('Открыть дверь','Датчик заметил открытие. Розетка передала сообщение дальше, и на шлюзе загорелся индикатор.');
    }
    function modbus(){
      const base=part('Линия Modbus RTU','Два модуля с разными адресами используют одну линию связи.',[0,-33,-17]);
      rail(base,0,12,-50,407);
      for(const d of [-1,1]){
        const y=-73+d*4,c=d<0?teal:amber;
        path(base,[[-122+d*4,-30,4],[-122+d*4,y,4],[131-d*4,y,4],[131-d*4,-34,4]],2.5,c);
        line(base,[[12+d*4,-34,4],[12+d*4,y,4]],2.5,c);
      }
      tag(base,'Modbus RTU',-13,-96,5,134,22,white,ink);
      const server=part('Контроллер','Контроллер запрашивает показания по адресу выбранного модуля.',[-38,26,24]);
      const got=controlModule(server,-122,12,-17,119,'WB',graphite);
      for(const x of [-153,-120]){
        box(server,x,-18,21,27,17,10,steel,1);
        box(server,x,-18,27,21,12,3,shadow);dots(server,x-7,-18,29,5,3.5,brass);
      }
      const a=controlModule(part('Модуль 7','Модуль с адресом 7 пропускает запрос к модулю 8.',[0,36,16]),12,12,-17,88,'7',blue);
      const d=controlModule(part('Модуль 8','Модуль с адресом 8 отвечает на запрос со своим номером.',[38,20,24]),131,12,-17,88,'8',teal);
      const pulse=oval(base,-122,-73,8,9,9,7,gold);
      const answer=tag(base,'8',-81,-2,25,22,22,ink,gold);
      const active=box(base,131,-58,9,84,6,4,gold,1);
      b.motion(t=>{
        pulse.position.x=-122+253*(1-Math.abs(2*t-1));pulse.visible=t>0&&t<1;
        answer.visible=got.visible=t>.92;a.visible=false;d.visible=t>.43;
        active.scale.x=.05+.95*step(t,.38,.72);
      });
      b.action('Опросить модуль 8','Ответил только модуль 8. Модуль 7 подключён к той же линии, но запрос адресован другому устройству.');
    }

    // Повторный сигнал продлевает горение. Слева коридор, справа индикатор и запись событий.
    function corridor(){
      const wall=part('Коридор','В тёмном коридоре первое движение уже включило свет.',[0,-18,-32]);
      room(wall,390,232,125);
      box(wall,-134,-10,-53,93,207,14,oak,3);
      box(wall,-134,-12,-44,81,197,7,birch,2);
      for(const y of [-56,36])box(wall,-134,y,-39,65,80,5,0xd4a877,2);
      disc(wall,-104,-13,-32,6,9,brass);
      box(wall,-110,-13,-26,20,4,4,brass,2);
      const pir=part('Датчик движения','Второй сигнал датчика заново запускает отсчёт двух минут.',[-23,38,26]);
      box(pir,-49,68,-42,45,63,31,white,8);
      oval(pir,-49,63,-26,20,20,13,pale);
      if(!S.finishPanel)for(let j=-1;j<2;j++)ring(pir,-49,63+j*6,-26,Math.sqrt(19*19-j*j*36),.9,silver,'y');
      const signal=led(pir,-49,90,-26,3.5,red);
      const light=part('Светильник','Один непрерывный участок на нижней дорожке показывает, сколько горит свет.',[0,38,-8]);
      box(light,-91,111,-11,192,9,98,milk,2);
      pendant(light,-124,49,10,23);
      const human=group(part('Прохожий','Пока человек снова движется в коридоре, свет остаётся включённым.',[-48,-5,24]),-96,-114,21);
      const limbs=[];
      for(const d of [-1,1]){
        const leg=group(human,d*7,53,0),arm=group(human,d*18,91,0);
        tube(leg,0,-24,0,6.6,48,graphite);oval(leg,2,-49,2,9,5,11,ink);
        tube(arm,0,-15,0,5.7,31,teal);oval(arm,0,-32,0,5,7,5,birch);
        limbs.push({leg,arm,d});
      }
      box(human,0,73,0,32,49,24,teal,10);
      tube(human,0,99,0,6,8,birch);
      oval(human,0,113,0,12,15,12,birch);oval(human,-2,121,0,13,9,13,graphite);
      const timer=part('Таймер света','После повторного движения на индикаторе снова две минуты до выключения.',[36,16,30]);
      box(timer,91,24,-33,173,150,51,graphite,9);
      box(timer,91,24,-5,163,142,9,milk,4);
      tag(timer,'Таймер света',91,79,1,145,21,ink);
      box(timer,91,40,1,149,51,5,shadow,2);
      const first=tag(timer,'01:00',91,40,4,135,43,mint,shadow);
      const next=tag(timer,'02:00',91,40,4.2,135,43,mint,shadow); S.finishPanel?.(b,'corridor',{pir,timer});
      // На верхней дорожке импульсы, на нижней — включённый свет.
      const trace=part('Запись сигналов','Два импульса сверху дают один длинный интервал света снизу.',[30,-37,37]);
      for(let j=0;j<2;j++)box(trace,91,0-j*30,2,144,1.3,1,steel);
      path(trace,[[20,0,4],[31,0,4],[31,11,4],[40,11,4],[40,0,4],[70,0,4]],1.6,blue);
      const second=group(trace); S.paperFinish?.(b,trace,'timing',{second});
      const flat=line(trace,[[70,0,4],[79,0,4]],1.6,blue);
      line(trace,[[79,0,4],[160,0,4]],1.6,blue);
      path(second,[[70,0,4],[70,11,4],[79,11,4],[79,0,4]],1.8,blue);
      const span=box(trace,70,-21,4,78,5,2,teal);
      box(trace,31,-25,4,3,12,2,teal);
      const off=box(trace,109,-25,4,3,12,2,teal);
      const min=tag(trace,'2 мин',70,-36,5,49,14,teal);
      b.motion(t=>{
        human.position.x=-96+67*t;human.rotation.y=.72;
        for(const {leg,arm,d} of limbs){
          const swing=d*.38*Math.cos(2*pi*t);
          leg.rotation.x=swing;arm.rotation.x=-swing;leg.position.y=53-45*(1-Math.cos(swing));
        }
        const u=step(t,.45,.95);
        signal.visible=second.visible=t>.45;flat.visible=!second.visible;swap(first,next,t);
        span.position.x=70+19.5*u;span.scale.x=1+.5*u;
        off.position.x=109+39*u;min.position.x=70+39*u;
      });
      b.action('Пройти ещё раз','До выключения оставалась минута. Датчик снова заметил движение, и таймер вернулся к 02:00.');
    }
    function leak(){
      const cabinet=part('Мойка','Вода из-под сифона попадает на дно тумбы, где стоит датчик.',[-24,27,-26]);
      box(cabinet,-90,-103,0,222,10,138,birch,2);
      box(cabinet,-90,-18,-63,222,174,10,0xacc5ca,2);
      for(const x of [-195,14])box(cabinet,x,-14,0,11,174,133,birch,2);
      // Столешница с открытой чашей и гусаком.
      for(const z of [-54,54])box(cabinet,-90,71,z,228,12,34,milk,2);
      for(const x of [-175,-5])box(cabinet,x,71,0,58,12,77,milk,2);
      box(cabinet,-90,37,0,121,7,81,steel,3);
      for(const z of [-39,39])box(cabinet,-90,56,z,121,41,5,silver,2);
      for(const x of [-148,-32])box(cabinet,x,56,0,5,41,81,steel,2);
      tube(cabinet,-85,41,0,12,2,graphite);
      tube(cabinet,-85,82,-52,11,11,steel);
      line(cabinet,[[-85,82,-52],[-85,117,-52],[-85,130,-42],[-85,130,-18],[-85,118,-11]],5,silver);
      tube(cabinet,-85,116,-11,6,8,steel);
      tube(cabinet,-85,15,0,12,40,milk);
      line(cabinet,[[-85,9,0],[-85,-17,0],[-74,-25,0],[-58,-25,0],[-47,-15,0],[-47,7,0],[-47,7,-58]],9,milk);
      for(const y of [27,1])tube(cabinet,-85,y,0,15,8,steel);
      const valve=part('Кран с приводом','Команда закрытия поворачивает привод, а положение крана показывает метка на корпусе.',[-48,8,21]);
      tube(valve,-157,-13,3,8,165,copper);
      for(const y of [-45,19])tube(valve,-157,y,3,14,17,brass);
      tube(valve,-157,-13,3,17,53,brass);
      box(valve,-157,-13,28,58,55,33,teal,6);
      disc(valve,-157,-13,46,21,6,ink);
      const dial=group(valve,-157,-13,50);box(dial,0,0,0,7,31,4,gold,2);
      const v1=tag(valve,'Открыт',-157,-56,48,67,17,teal),v2=tag(valve,'Закрыт',-157,-56,48,67,17,white,teal);
      const sensor=part('Датчик протечки','Когда вода касается двух площадок датчика, контроллер получает сигнал о протечке.',[-7,-16,48]);
      const pads=group(sensor,-54,-83,37);pads.rotation.x=-.16;
      box(pads,0,0,0,71,27,39,white,10);
      for(const x of [-21,21])box(pads,x,-8,19,11,20,4,brass,1);
      const alarm=led(pads,0,3,20,5,red);
      line(sensor,[[-20,-79,33],[0,-72,23],[0,-54,-14],[0,30,-44]],2.2,graphite);
      const water=part('Вода под сифоном','Лужа растекается по дну тумбы и доходит до датчика.',[-18,9,25]);
      const puddle=group(water,-63,-96,30);
      oval(puddle,0,0,0,66,3,37,ice);oval(puddle,25,0,15,36,3.8,24,ice);
      const drop=oval(water,-73,-46,3,5,9,5,ice);
      const washer=part('Стиральная машина','То же событие останавливает стирку независимо от уведомления.',[41,-3,-5]);
      box(washer,113,-20,0,161,177,128,milk,7);
      box(washer,113,64,0,165,11,134,white,3);
      box(washer,113,36,65,155,37,5,silver,2);
      box(washer,62,38,69,42,19,4,white,1);
      disc(washer,103,37,70,14,7,graphite);disc(washer,103,37,75,11,5,milk);
      box(washer,103,44,78,2,6,2,ink);
      const run=tag(washer,'Стирка',155,38,69,67,24,mint,ink),stop=tag(washer,'Стоп',155,38,69,67,24,gold,ink);
      disc(washer,113,-32,66,57,13,graphite);ring(washer,113,-32,73,49,6,steel);
      disc(washer,113,-32,74,43,4,0x214659);
      const drum=group(washer,113,-32,77);
      for(let i=0;i<3;i++){
        const fin=group(drum);fin.rotation.z=2*pi*i/3;
        oval(fin,0,31,0,16,5,2,0x6190a0);
      }
      box(washer,164,-31,79,9,28,6,silver,2);
      const phone=part('Уведомление','Сообщение на экране говорит о воде, но само по себе не подтверждает закрытие крана.',[49,44,25]);
      box(phone,79,115,39,80,90,12,ink,5);
      box(phone,79,115,45,73,81,3,graphite,1);
      box(phone,79,151,47,25,3,2,shadow,1);
      const note=group(phone,79,115,48);
      tag(note,'Вода',0,10,0,71,24,white,red);tag(note,'под мойкой',0,-12,0,71,19,ink,milk);
      b.motion(t=>{
        const wet=step(t,.1,.54),u=step(t,.5,1);
        drop.position.y=-47-48*step(t,0,.34);drop.visible=t<.34;
        puddle.scale.set(.12+.88*wet,.6+wet,.18+.82*wet);
        alarm.visible=t>.46;dial.rotation.z=-u*pi/2;swap(v1,v2,step(t,.84,1));
        drum.rotation.z=-2.4*step(t,0,.6);swap(run,stop,u);
        note.visible=t>.56;note.position.y=127-12*u;
      });
      b.action('Показать протечку','Вода достигла датчика. Привод закрыл кран, стирка остановилась, а на телефон пришло уведомление.');
    }
    function archive(){
      const rack=part('Архив схем','В архиве можно проследить, как появлялись общие обозначения для схем.',[0,-27,-25]);
      box(rack,0,-94,0,400,14,92,oak,3);
      box(rack,0,-20,-42,398,155,8,birch,2);
      for(const x of [-196,196])box(rack,x,-33,0,8,121,88,oak,2);
      const data=[
        ['МЭК','В 1906 году в Лондоне состоялось учредительное заседание МЭК.','1906','Лондон',0x37536c],
        ['ЕСКД','В 1968 году утвердили первые стандарты ЕСКД, в том числе на обозначения предохранителей.','1968','Стандарты',teal],
        ['Коды','В 1981 году ввели ГОСТ 2.710-81 с правилами буквенных обозначений.','1981','2.710-81',0x8b513a]
      ];
      data.forEach(([name,desc,year,sub,c],i)=>{
        const p=group(part(name,desc,[(i-1)*39,18+14*i,19]),(i-1)*127,0,0);
        box(p,0,0,-13,115,171,8,c,3);
        box(p,0,-2,2,109,164,23,0xe8dbc4,2);
        const page=group(p);
        box(page,0,1,16,101,156,3,milk);
        tag(page,sub,0,57,18,93,17,c);
        if(i===0){
          ring(page,0,21,19,19,1.3,c);
          ring(page,0,21,19,19,1,c).scale.x=.41;
          for(const y of [14,28])box(page,0,y,19,35,1.5,1,c);
        }else if(i===1){
          box(page,0,21,19,61,2,1,c);
          for(const d of [-1,1]){
            box(page,0,21+d*7,19,31,2,1,c);box(page,d*15,21,19,2,14,1,c);
          }
        }else tag(page,'QF5',0,26,19,76,29,blue);
        box(p,0,-40,21,115,94,8,c,3);
        box(p,-50,-40,25,5,88,2,brass); S.paperFinish?.(b,p,'archive',{page});
        tag(p,name,3,-18,26,92,24,white,c);
        tag(p,year,3,-55,26,87,27,ink,milk);
        b.motion(t=>{page.position.y=49*step(t,i*.22,i*.22+.56);});
      });
      b.action('Достать карточки','Из папок показались карточки об основании МЭК, первых стандартах ЕСКД и буквенных кодах.');
    }
    function basics(){
      const bed=part('Основание','Оба механизма показаны в исходном положении до команды.',[0,-10,-35]);
      S.finishRail?.(b,bed,'panel',0,0,-31,375,{h:213,depth:18,color:graphite})||box(bed,0,0,-31,375,213,18,graphite,6);
      for(const s of [-1,1]){
        const x=s*92,no=s<0;
        const fixed=group(part(no?'Замыкающий':'Размыкающий',no?'Слева без команды воздух разделяет контактные площадки.':'Справа без команды контактные площадки соприкасаются.',[s*32,19,-8]),x,0,0);
        box(fixed,0,0,-12,172,198,21,milk,5);
        tag(fixed,no?'Замыкающий':'Размыкающий',0,-78,0,155,22,ink);
        contactMark(fixed,57,32,2,1.77,blue,!no);
        for(const y of [-46,72]){
          box(fixed,-9,y,9,38,31,18,brass,3);bolt(fixed,-9,y,19,8);
        }
        // Точка на торце рычага находится на окружности вокруг нижней оси.
        const theta=.47,r=83;
        const tip=-9-r*Math.sin(theta),top=-46+r*Math.cos(theta);
        const cx=no?-9:tip;
        box(fixed,(cx-9)/2,57,12,Math.abs(cx+9)+12,10,9,copper,2);
        box(fixed,cx,no?48:41,12,12,no?18:24,10,copper,2);
        disc(fixed,cx,no?37:top,21,6,9,steel);
        const arm=group(part(no?'Левый рычаг':'Правый рычаг',no?'Левый рычаг поворачивается до касания и замыкает контакт.':'Правый рычаг отходит от неподвижной детали и размыкает контакт.',[s*23,-17,50]),x-9,-46,30);
        box(arm,0,r/2,0,12,r,7,copper,2);
        disc(arm,0,r,0,6,9,silver);
        disc(arm,0,0,0,12,12,brass);bolt(arm,0,0,7,7);
        b.motion(t=>{arm.rotation.z=theta*(1-t);});
      }
      b.action('Подать команду','Слева подвижная деталь коснулась неподвижной. Справа появился разрыв.');
    }
    function breaker(p,x,y,z,name,multi=false){
      const g=group(p,x,y,z),w=multi?84:60,n=multi?3:1;
      box(g,0,0,0,w,140,55,milk,4);
      box(g,0,0,28,w-1,86,33,white,3);
      for(const s of [-1,1]){
        for(let i=0;i<n;i++)bolt(g,27*(i-(n-1)/2),s*56,28,multi?7:9);
        if(multi)box(g,s*14,0,45,1.2,82,1,steel);
      }
      box(g,0,9,45,w-12,44,4,graphite,2);
      const toggle=group(g,0,17,50);
      box(toggle,0,1,0,w-16,13,16,blue,2);
      box(toggle,0,2,9,w-18,3,2,pale);
      tag(g,name,0,-28,46,w-5,21,blue); S.finishBreaker?.(b,g,toggle,'symbols',{w,n});
      return g;
    }
    function letters(){
      const back=part('Рейка','Одинаковая часть кода QF обозначает автоматы в этом ряду.',[0,-23,-36]);
      rail(back,0,0,-43,291);
      for(const [i,n] of [1,2,5].entries()){
        const x=(i-1)*77;
        const p=part('QF'+n,n===5?'Цифра 5 выделяет этот автомат среди однотипных аппаратов.':'Буквы у автоматов одинаковы, а у этого аппарата номер '+n+'.',[(i-1)*30,i*13,12+i*15]);
        const dev=breaker(p,x,0,-6,'QF'+n);
        if(n===5)b.motion(t=>{dev.position.z=-6+34*t;dev.position.y=24*t;});
      }
      const card=folder(part('Ведомость','Запись QF5 связывает строку ведомости с аппаратом, у которого на корпусе стоит тот же код.',[38,18,6]),177,0,5,94,153,'Код',teal);
      tag(card,'QF5',0,22,5,72,29,teal);
      tag(card,'QF · вид',0,-14,5,82,19);
      tag(card,'5 · номер',0,-43,5,82,19);
      const mark=box(card,0,3,5,69,4,1,amber);
      b.motion(t=>{mark.scale.x=.05+.95*t;});
      b.action('Найти QF5','Выдвинулся аппарат с обозначением QF5. Номер в коде отличается от места на рейке.');
    }
    // Один контактор в разрезе. Якорь и три перемычки движутся совместно.
    function contactor(x,name){
      const casePart=group(part('Корпус '+name,'В одном корпусе находятся катушка и подвижная система контактов '+name+'.',[0,0,-43]),x,0,0);
      box(casePart,0,0,-37,134,184,30,graphite,5);
      for(const d of [-1,1]){
        box(casePart,d*62,0,-6,9,179,54,silver,2);
        box(casePart,0,d*82,-5,119,18,43,white,2);
        for(const u of [-38,0,38])bolt(casePart,u,d*82,17,5);
      }
      const fixed=group(part('Контакты '+name,'Силовые контакты '+name+' замыкаются при движении якоря.',[19,45,0]),x,0,0);
      const moving=group(part('Якорь и перемычки','Якорь притягивается к сердечнику и опускает три перемычки на пары неподвижных контактов.',[15,26,59]),x,0,0);
      box(moving,0,53,8,111,10,24,ink,2);
      box(moving,0,29,-5,18,49,11,steel,1);
      box(moving,0,8,4,87,11,32,steel,2);
      for(const u of [-38,0,38]){
        box(moving,u,42,19,32,8,16,copper,1);
        for(const d of [-1,1]){
          const a=u+d*11;
          box(fixed,a,19,10,11,8,28,brass,1);
          disc(fixed,a,19,24,3,2,silver);
          tube(fixed,a,25,19,5,4,silver);
          tube(moving,a,36,19,5,4,silver);
          box(fixed,a,d===-1?45:-26,-14,7,d===-1?54:101,6,copper);
          box(fixed,a,19,-9,7,8,17,copper);
        }
      }
      const winding=group(part('Катушка '+name,'Витки провода вокруг сердечника создают магнитное поле и притягивают якорь.',[-46,-24,36]),x,0,0);
      box(winding,0,-39,1,30,67,26,steel,1);
      box(winding,0,-66,1,88,10,38,steel,2);
      for(const s of [-1,1]){
        box(winding,s*40,-35,1,9,61,31,steel,1);
        tube(winding,0,-34+s*22,1,32,6,ink);
        bolt(winding,48*s,-44,17,5);
      }
      tube(winding,0,-34,1,28,40,0x96411e);
      for(let j=0;j<10;j++)ring(winding,0,-52+j*4,1,28,2.1,j%2?copper:0xdd8440,'y');
      for(const d of [-1,1])line(winding,[[d*21,-34+d*15,18],[d*36,-44,24],[d*48,-44,19]],1.8,copper);
      const face=group(part('Маркировка '+name,'На схеме обе части аппарата можно найти по одинаковой метке '+name+'.',[-26,-16,69]),x,0,0);
      for(const y of [-76,70])box(face,0,y,30,126,22,6,milk,2);
      for(const s of [-1,1])box(face,s*60,-3,30,7,142,6,milk,1);
      tag(face,name,0,70,34,63,20,blue);
      tag(face,name,0,-76,34,63,20,blue);
      const light=led(face,45,70,34,5);
      b.motion(t=>{const u=step(t,.12,.58);moving.position.y=-7*u;light.visible=t>.12;});
    }
    function pe(p,pts){
      line(p,pts,4.6,green);
      line(p,pts.map(([x,y,z])=>[x,y,z+3.6]),1.8,gold);
    }
    function motor(x,name){
      const housing=group(part('Двигатель '+name,'При замыкании контактов питание поступает к двигателю, и вал начинает вращаться.',[38,-12,-25]),x,0,0);
      box(housing,0,-78,-1,125,14,82,graphite,3);
      box(housing,0,-62,-1,68,31,45,teal,3);
      disc(housing,0,-11,-6,54,93,teal);
      for(let i=0;i<20;i++){
        const a=i*pi/10;
        box(housing,56*Math.sin(a),56*Math.cos(a)-11,-6,5,10,78,0x28645f,1).rotation.z=-a;
      }
      box(housing,0,50,1,61,31,58,teal,4);
      box(housing,0,67,0,67,7,61,graphite,2);
      tag(housing,name,0,54,38,51,17,white,teal);
      disc(housing,0,-11,42,55,11,steel);
      ring(housing,0,-11,48,48,3,silver);
      for(const a of [-1,1])for(const d of [-1,1])bolt(housing,33*a,-11+33*d,49,4);
      const shaft=group(part('Вал','По жёлтой риске на муфте видно поворот вала двигателя.',[37,4,53]),x,-11,54);
      disc(shaft,0,0,0,28,15,graphite);disc(shaft,0,0,14,14,31,silver);
      box(shaft,0,19,9,7,17,4,gold,1);
      box(shaft,0,7,30,6,12,2,ink); S.finishMotor?.(b,'faceMotor',{housing,shaft});
      const earth=part('Проводник PE','Зелёно-жёлтый проводник связан с корпусом двигателя и остаётся на месте при работе контактора.',[1,-34,35]);
      pe(earth,[[x-109,-91,1],[x-75,-90,26],[x-60,-72,45],[x-45,-48,48]]);
      ring(earth,x-44,-48,48,7,2.8,brass);bolt(earth,x-44,-48,49,5);
      tag(earth,'PE',x-84,-87,52,36,17,ink,gold);
      b.motion(t=>{shaft.rotation.z=-pi*1.52*step(t,.58,1);});
    }
    function drive(control){
      const name=control?'KM1':'KM3',x=-34;
      const back=part(control?'Силовая цепь':'Строка двигателя',control?'Силовая цепь ведёт от контактов KM1 к двигателю.':'Строка связывает автомат QF3, контактор KM3 и двигатель M3.',[0,-29,-30]);
      box(back,0,0,-65,402,204,8,pale,3);
      for(const j of [-1,0,1]){
        line(back,[[x+38*j,-85,7],[x+38*j,-99+6*j,-3],[53-5*j,-91+6*j,-28],[68-5*j,13,-30],[90-5*j,69+5*j,-23],[126+14*j,69,0]],2.3,[0x74422d,ink,steel][j+1]);
      }
      if(control){
        const button=part('Кнопка пуска','Команда с кнопки действует на катушку KM1 в цепи управления.',[-43,-10,14]);
        box(button,-154,0,-15,85,162,69,graphite,6);
        box(button,-154,0,20,80,155,5,milk,2);
        ring(button,-154,-31,24,25,4,ink);disc(button,-154,-31,26,21,10,steel);
        const push=disc(button,-154,-31,37,18,14,teal);
        tag(button,'Пуск',-154,-65,24,51,16,teal);
        // Знак катушки на пульте и знак контакта у силового входа.
        box(button,-154,28,24,61,31,2,blue);
        tag(button,name,-154,28,26,56,26,blue);
        for(const y of [5,51])box(button,-154,y,24,2.4,16,2,blue);
        line(button,[[-112,-32,7],[-102,-38,15],[-82,-44,19]],2.6,blue);
        tag(back,name,73,89,-58,50,20,blue,pale);
        const symbol=contactMark(back,66,59,-56,1.2,blue);
        line(symbol,Array.from({length:11},(_,i)=>[-3.9*Math.sin(i*pi/10),9.5+3.9*Math.cos(i*pi/10),0]),.8,blue);
        b.motion(t=>{push.position.z=37-8*step(t,0,.18);});
      }else{
        const q=part('Автомат QF3','Автомат QF3 показан в начале линии двигателя M3 перед контактором KM3.',[-39,12,20]);
        breaker(q,-152,-4,-16,'QF3',true);
        for(const j of [-1,0,1])line(q,[[-152+27*j,-66,-8],[-125+5*j,-87+6*j,-23],[-108+5*j,36,-21],[-99+5*j,91-5*j,-12],[x+38*j,86,0]],2,[copper,ink,steel][j+1]);
        for(const x of [-154,154])box(back,x,111,-65,9,31,5,steel,1);
        box(back,0,137,-60,385,29,6,graphite,2);
        tag(back,'QF3     ─────     KM3     ─────     M3',0,137,-56,363,24,white,graphite);
      }
      contactor(x,name);motor(132,control?'M':'M3');
      b.action(control?'Подать команду':'Запустить M3',control?'Катушка KM1 притянула якорь. Силовые контакты того же KM1 замкнулись, и вал повернулся.':'На линии QF3 замкнулись контакты KM3. Жёлтая метка показывает поворот вала M3.');
    }
    function junctions(){
      const board=part('Сравнение узлов','На левой схеме линии пересекаются без точки, на правой точка отмечает соединение.',[0,-23,-34]);
      S.finishRail?.(b,board,'panel',0,0,-36,397,{h:219,depth:14,color:graphite})||box(board,0,0,-36,397,219,14,graphite,3);
      for(const s of [-1,1]){
        const x=98*s;
        box(board,x,0,-25,188,203,7,milk,2);
        tag(board,s<0?'Без соединения':'Есть соединение',x,86,-20,172,22,ink);
        box(board,x,-75,-20,74,3,2,ink);box(board,x,-75,-20,3,40,2,ink);
        if(s>0)disc(board,x,-75,-18,7,3,ink);
      }
      const n=part('Изоляция N','Синий провод проходит позади PE, между жилами сохраняется изоляция.',[-12,33,-6]);
      line(n,[[-98,61,-4],[-98,-50,-4]],7,blue);
      tag(n,'N',-98,51,5,23,17,white,blue);
      const cross=group(part('Проводник PE','Зелёно-жёлтый проводник слева проходит поверх синего без соединения с ним.',[-41,0,43]));
      pe(cross,[[-177,0,6],[-125,0,8],[-98,0,21],[-71,0,8],[-19,0,6]]);
      tag(cross,'PE',-153,0,16,35,17,ink,gold);
      const node=part('Общий узел PE','Справа четыре конца PE связаны одной проводящей пластиной.',[31,8,2]);
      S.finishBus?.(b,node,'four',98,1,0)||box(node,98,1,-9,93,91,19,teal,4);
      if(!S.finishBus)box(node,98,1,4,73,71,9,brass,2);
      for(const [a,d] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const x=98+a*25,y=1+d*25;
        pe(node,[[98+a*76,1+d*58,13],[x,y,13]]);
        ring(node,x,y,13,7,2.4,copper);
        bolt(node,x,y,15,5);
      }
      const cap=group(part('Крышка клеммы','Под крышкой видна общая металлическая деталь, которая на схеме обозначена точкой.',[45,21,46]),98,1,28);
      S.finishBus?.(b,cap,'cap',0,0,0)||box(cap,0,0,0,48,48,10,green,5);tag(cap,'PE',0,0,6,40,22,ink,gold);
      b.motion(t=>{cross.position.z=37*t;cross.position.y=15*t;cap.position.x=98+59*t;cap.position.y=1+38*t;cap.position.z=28+13*t;});
      b.action('Открыть узел','Слева проводники разделены изоляцией. Справа под крышкой видна общая пластина PE.');
    }
    function meters(){
      const panel=part('Измерительная панель','У приборов разные функции, хотя их показания относятся к одной нагрузке.',[0,-21,-31]);
      box(panel,0,0,-49,421,212,14,graphite,5);
      const ct=part('TA','Через окно трансформатора тока проходит шина, а вокруг сердечника видна обмотка.',[-36,17,25]);
      const core=group(ct,-144,5,3);
      ring(core,0,0,0,39,14,ink);
      for(let j=0;j<20;j++){
        const a=j*.216+.05;
        const turn=group(core,39*Math.cos(a),39*Math.sin(a),0);
        turn.rotation.z=a;ring(turn,0,0,0,15,1.9,copper,'y');
      }
      box(ct,-126,-34,14,64,26,27,milk,3);
      for(const x of [-143,-109]){
        bolt(ct,x,-34,28,5);
        line(ct,[[x,-34,19],[x,-60,12],[-91,-64,-18],[-67,-41,-21],[-33,-41,-22]],2.5,x===-143?blue:ink);
      }
      const bus=part('Шина','Шина с измеряемым током проходит сквозь сердечник TA.',[-7,22,60]);
      S.finishBus?.(b,bus,'elbow',-144,5,15,{w:28,h:11,d:101,t:16,reach:70.5,s:1,fix:56})||box(bus,-144,5,15,28,11,101,copper,2);
      if(!S.finishBus)box(bus,-144,39,57,28,73,16,copper,2);bolt(bus,-144,61,66,6);
      const amp=part('PA · амперметр','Стрелка прибора с буквой A отклоняется при изменении тока.',[0,26,28]);
      box(amp,-7,4,-3,131,126,69,milk,6);
      disc(amp,-7,6,32,58,8,graphite);disc(amp,-7,6,37,52,4,white);
      const dial=group(amp,-7,-17,40);
      for(let i=0;i<17;i++){
        const tick=group(dial);tick.rotation.z=(i-8)*.119;
        box(tick,0,62,0,i%4?1.5:3,i%4?6:11,2,i===16?red:ink);
      }
      tag(amp,'A',-7,-33,40,24,17,ink,white);
      const hand=group(dial);
      box(hand,0,29,3,3,59,2,red);disc(dial,0,0,5,6,4,ink);
      const meter=part('PI · счётчик','Показание в ватт-часах отражает накопленную энергию за время работы нагрузки.',[36,3,25]);
      box(meter,139,8,-9,121,152,64,milk,6);
      box(meter,139,19,23,109,91,9,steel,4);
      box(meter,139,35,28,97,37,4,shadow,2);
      const low=tag(meter,'00182',139,35,31,90,30,ink,0xc3d0a6);
      const high=tag(meter,'00183',139,35,31,90,30,ink,0xc3d0a6);
      tag(meter,'Wh',129,-4,28,49,22,ink,steel);
      const flash=led(meter,175,-4,29,5,red);
      box(meter,139,-46,24,110,31,9,graphite,2);
      for(let i=0;i<4;i++)bolt(meter,101+i*25,-46,30,6); S.finishPanel?.(b,'trio',{meter,amp});
      for(const [x,s] of [[-144,'TA'],[-7,'PA'],[139,'PI']])tag(panel,s,x,-89,-41,62,21,white,graphite);
      b.motion(t=>{hand.rotation.z=.85-1.42*step(t,0,.52);swap(low,high,step(t,.7,.95));flash.visible=t>.64;});
      b.action('Включить нагрузку','Сразу отклонилась стрелка амперметра. За показанный промежуток счётчик добавил один ватт-час.');
    }
    function readRoom(){
      const wall=part('Комната','Дверь и расположение приборов помогают сопоставить план с комнатой.',[0,-26,-30]);
      room(wall,390,220,128);
      box(wall,-92,-10,-54,74,198,16,oak,2);
      box(wall,-92,-11,-44,63,188,6,birch,2);disc(wall,-72,-23,-39,5,6,brass);
      box(wall,97,106,-19,195,9,94,milk,2);
      const board=group(part('ЩК','В квартирном щите показаны отдельные ветви для света и розеток.',[-79,22,15]),0,38,0);
      box(board,-161,8,-38,55,107,38,milk,4);
      box(board,-161,17,-17,47,45,6,ink,1);
      tag(board,'ЩК',-161,48,-18,38,19,blue);
      for(const d of [-1,1]){
        box(board,-161+d*11,16,-12,19,37,9,silver,1);
        box(board,-161+d*11,19,-6,16,12,8,d<0?teal:blue,1); S.finishBreaker?.(b,board,board,'mask',{w:19,at:[-161+d*11,19,-2]});
        tag(board,d<0?'1':'2',-161+d*11,-17,-17,18,19,ink);
      }
      const lamp=part('Группа 1 · свет','На плане от группы 1 идёт линия к светильнику и выключателю.',[0,30,27]);
      const glow=pendant(lamp,76,45,14,25);
      box(lamp,-29,0,-47,34,41,20,white,2);
      const key=box(lamp,-29,0,-34,25,32,8,silver,2); S.lampFinish?.(b,lamp,'rocker',{at:[-29,0,-34],key,w:25,h:32,z:4});
      tag(lamp,'гр. 1',-29,36,-47,56,20,white,teal);
      const sockets=part('Группа 2 · розетки','Номер 2 связывает все три розетки комнаты с другой ветвью щита.',[33,-6,34]);
      for(const x of [37,98,159])socket(sockets,x,-62,-46,15);
      tag(sockets,'гр. 2',158,-21,-43,59,19,white,blue);
      const map=folder(part('План комнаты','Знак светильника в центре и три розетки справа повторяются на макете.',[-24,-32,55]),-64,-54,43,173,116,'План',graphite);
      path(map,[[-34,-45,5],[75,-45,5],[75,27,5],[-75,27,5],[-75,-45,5],[-58,-45,5]],1.6,ink);
      path(map,[[-34,-8,7],[-34,-33,7],[-27,-27,7]],1.5,teal);
      box(map,-68,-35,7,11,14,3,ink);
      path(map,[[-68,-32,7],[-68,-8,7],[-1,-8,7]],1.5,teal);
      lampMark(map,0,-8,8,7,teal);
      path(map,[[-68,-38,7],[66,-38,7],[66,22,7],[39,22,7]],1.5,blue);
      for(const [x,y] of [[39,22],[66,-8],[39,-38]])ring(map,x,y,8,4,1.5,blue);
      tag(map,'гр. 1',-37,6,8,40,14,teal);tag(map,'гр. 2',31,-24,8,39,14,blue);
      const mark=disc(map,0,-8,7,6,1,gold);
      b.motion(t=>{key.rotation.x=.18-.36*t;glow.visible=mark.visible=t>.48;});
      b.action('Включить свет','В комнате загорелся светильник группы 1. На плане выделен его знак, розетки относятся к группе 2.');
    }

    const scenes={
      'soft-tools':tools,'soft-docs':documents,'soft-cad':layers,'soft-bim':bim,
      'soft-knx':knx,'soft-radio':radio,'soft-wb':modbus,'soft-logic':corridor,'soft-project':leak,
      'sym-history':archive,'sym-basic':basics,'sym-letters':letters,
      'sym-single':()=>drive(false),'sym-control':()=>drive(true),'sym-wires':junctions,
      'sym-rare':meters,'sym-read':readRoom
    };
    scenes[id]();
  }
  for(const id of ['soft-tools','soft-docs','soft-cad','soft-bim','soft-knx','soft-radio','soft-wb',
    'soft-logic','soft-project','sym-history','sym-basic','sym-letters','sym-single','sym-control',
    'sym-wires','sym-rare','sym-read'])(S.simExhibits||={})[id]=build;
})();
