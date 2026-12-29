// Рисуем учебные схемы по кадрам. Изображения работают в Anki без скриптов и сети.
const sharp=require('sharp'),fs=require('fs'),path=require('path');
const out=path.resolve(__dirname,'../anki/short');
const ink='#152640',w='#f7fbff',muted='#b0c7dc',y='#ffca58',b='#5bc9ff',r='#ff826b',g='#6ee2b3',grey='#607694',cu='#ee9762',steel='url(#metal)',paper='url(#paper)';
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const txt=(x,Y,s,c=w,h=16,align='middle',bold=700)=>'<text x="'+x+'" y="'+Y+'" font-family="Arial, DejaVu Sans, sans-serif" font-weight="'+bold+'" fill="'+c+'" font-size="'+h+'" text-anchor="'+align+'">'+s+'</text>';
const rect=(x,Y,a,h,f,rad=4,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+Y+'" width="'+a+'" height="'+h+'" rx="'+rad+'" fill="'+f+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const cir=(x,Y,a,f,stroke='none',sw=1)=>'<circle cx="'+x+'" cy="'+Y+'" r="'+a+'" fill="'+f+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const line=(d,c=w,n=3,dash='')=>'<path d="'+d+'" stroke="'+c+'" fill="none" stroke-width="'+n+'" stroke-linecap="round" stroke-linejoin="round" '+dash+'/>';
const trans=(x,Y,s,body)=>'<g transform="translate('+x+' '+Y+') scale('+s+')">'+body+'</g>';
const tag=(x,Y,s,c=y,a=84)=>rect(x-a/2,Y-17,a,25,c,6)+txt(x,Y,s,ink,15);
const plus=(x,Y,c)=>line('M'+(x-7)+' '+Y+'h14m-7 -7v14',c,3);
const bolt=(x,Y,s=1,c=y)=>trans(x,Y,s,'<path fill="'+c+'" d="M1 -20L-12 3H-2L-6 21L13 -4H3L8 -20Z"/>');
const cross=(x,Y,c=r)=>cir(x,Y,14,ink,c,2)+line('M'+(x-5)+' '+(Y-5)+'l10 10m0 -10l-10 10',c,3);
const screw=(x,Y)=>cir(x,Y,7,'#55677c')+cir(x,Y,5,steel)+line('M'+(x-2)+' '+(Y+2)+'l4 -4',ink,2);
const measure=(x,z,Y,v,c=y)=>line('M'+x+' '+Y+'H'+z+'m0 -5v10M'+x+' '+(Y-5)+'v10',c,1.8)+txt((x+z)/2,Y-7,v,c,15);
function device(x,Y,mark='C16',on=true,wide=false){
 const a=wide?104:72;
 return trans(x-a/2,Y-64,1,rect(4,5,a,128,'#49647e',7)+rect(0,0,a,128,paper,6)+
  range(wide?2:1,i=>screw(a*(i+.5)/(wide?2:1),12)+screw(a*(i+.5)/(wide?2:1),116))+
  rect(0,24,a,81,'#9bafbf',3)+rect(0,21,a,81,w,3)+rect(0,21,a,6,'#2283b8',1)+
  txt(a/2,47,mark,ink,18)+rect(a/2-18,55,36,37,'#1c2a3a',5)+rect(a/2-10,57,20,7,on?r:g,1)+
  rect(a/2-21,on?62:78,42,14,'#42556e',3)+rect(a/2-21,on?60:76,42,11,'#293c54',3)+
  (wide?rect(a-23,65,17,20,y,4)+txt(a-14,80,'T',ink,13):''));
}
function lamp(x,Y,lit){
 return trans(x,Y,1,(lit?cir(0,0,40,'#ffcb522a')+range(8,i=>'<g transform="rotate('+45*i+')">'+line('M0 -29v-7',y,2.5)+'</g>'):'')+cir(0,0,22,lit?y:ink,lit?y:muted,2.6)+line('M-8 17l-2 -18l10 7l10 -7l-2 18',lit?ink:muted,2)+rect(-10,19,20,12,steel,4)+line('M-10 22h20m-20 5h20',grey,2));
}
function flow(d,c,t,n=4){return line(d,c,n)+line(d,w,n*.55,'stroke-dasharray="4 21" stroke-dashoffset="'+(-t*75)+'"')}
function draw(id,F){
 const front=F<0,t=front?0:Math.min(1,F/10),late=!front&&F>=5,hit=!front&&F>=8,go=c=>front?grey:c;
 const x=180;let s='';
 const p=(a,h=16,c=w)=>txt(180,160,a,c,h);
 if(id==='step'){
  s=range(5,i=>cir(135,116,20+i*23+4*t,'none',front?grey:i<2?r:y,1.8))+
    line('M-5 18Q82 3 92 62T135 116',ink,12)+line('M-5 18Q82 3 92 62T135 116',muted,6)+bolt(135,113,1.1,r)+
    range(2,i=>'<g transform="translate('+(239+20*i)+' '+(122-7*i)+') rotate(20)">'+rect(-7,-16,14,24,paper,7)+rect(-6,11,12,9,paper,5)+'</g>')+
    (front?tag(276,44,'?',y,36):tag(271,36,'СТОП',r,73)+txt(271,65,'Не подходи',w,16));
 }else if(id==='rescue'){
  s=line('M28 117H332',grey,2)+line('M21 57L97 85H158',y,4)+bolt(107,67,1,r)+
   cir(96,100,12,muted)+line('M119 104h47l27 -19l22 17M133 103l15 -19',muted,11)+
   trans(264+24*t,45,1,cir(0,0,12,w)+line('M0 22v23l-11 20M0 45l13 20M0 24l-38 9',w,10))+
   (front?p('Можно коснуться?'):cross(208,73)+tag(173,41,'112',y,63)+p('Не касайся человека под током',15));
 }else if(['dark','reserve','feed','direction'].includes(id)){
  if(id==='direction'){
   s=range(2,i=>{let X=i?264:92;return rect(X-60,18,120,143,'#253c56',10)+rect(X-29,52,58,72,paper,6)+screw(X,63)+screw(X,113)+line('M'+X+' 98l-13 -21',ink,3)+cir(X,98,3,ink)+txt(X,42,'1',w,16)+txt(X,147,'2',w,16)+(front?'':bolt(X-41,i?141:36,.67,y)+flow('M'+(X+42)+' '+(i?132:43)+(i?'v-88':'v88'),g,t)+line('M'+(X+35)+' '+(i?51:124)+(i?'l7 -8l7 8':'l7 8l7 -8'),g,3))});
  }else if(id==='feed'){
   s=rect(16,54,75,62,paper,7)+rect(24,62,59,19,ink)+txt(54,77,'00231',g,14)+txt(54,102,'кВт·ч',ink,13)+
     flow('M91 84H155',go(y),t)+line('M208 84H286',grey,4)+trans(184,84,.75,device(0,0,'QF1'))+lamp(310,84,false)+
     txt(122,69,'W1',front?w:y)+txt(246,69,'W2',w)+p(front?'От счётчика до лампы':'W1 идёт к входу QF1',16,front?muted:g);
  }else{
   const backup=id==='reserve';
   s=bolt(32,87,1.22)+flow('M52 87H112',go(y),t)+trans(137,87,.74,device(0,0,'QF',!backup))+
    line('M165 87H282',grey,4)+(backup?rect(187,16,115,31,steel,6)+txt(245,37,'Резерв',ink)+flow('M239 47V87H286',go(y),t):flow('M167 87H266',go(y),t))+
    lamp(308,86,backup&&late)+(front?'':bolt(232,87,1,r)+p(backup?'Питание может прийти с другой стороны':'Темнота не доказывает отключение',14,y));
  }
 }else if(['phase','neutral','earth','colour','imbalance'].includes(id)){
  if(id==='colour'){
   s=range(3,i=>{let Y=37+i*48;return rect(26,Y-10,192,20,[b,y,'#b77551'][i],7)+(i===1?line('M40 85H207','#26876b',8):'')+rect(216,Y-6,43,12,cu,2)+txt(302,Y+7,late?'?':['N','PE','L'][i],late?y:w,23)})+(front?'':line('M284 20l39 132',r,3));
  }else{
   const bal=id==='imbalance',pos=['phase','neutral','earth'].indexOf(id);
   s=rect(15,27,64,116,steel,8)+rect(23,39,48,92,ink,4)+bolt(47,84,1.08)+rect(278,26,63,118,steel,7)+rect(284,34,51,101,paper,5)+cir(309,93,19,'#46617d')+cir(309,93,12,ink)+cir(309,93,5,muted)+rect(289,47,21,8,ink,2)+cir(325,51,4,g);
   s+=range(bal?2:3,i=>{let Y=45+42*i,c=[y,b,g][i],d=i===1?'M278 '+Y+'H80':'M80 '+Y+'H278',active=bal||i===pos;return (!front&&active&&i<2?flow(d,c,t,5):line(d,go(active?c:grey),active?5:3))+(i===2&&!front?line(d,y,2,'stroke-dasharray="7 9"'):'')+tag(175,Y+5,bal?['L   5,00 А','N   4,96 А'][i]:['L','N','PE'][i],active&&!front?c:paper,bal?102:49)});
   if(bal)s+=tag(177,134,late?'40 мА':'?',late?r:y,89);
   else if(!front)s+=txt(179,164,['Фазный проводник','Рабочая нейтраль','Защитный проводник'][pos],w,15);
  }
 }else if(['breaker','c16','twoamps','combined','breaking','curve'].includes(id)){
   const wide=['twoamps','combined'].includes(id),mark=wide&&id!=='combined'?'40 А':'C16';
   s=device(76,84,mark,!hit||!['breaker','combined'].includes(id),wide);
   if(id==='breaker'||id==='combined'){
    s+=range(2,i=>{let Y=53+i*64;return rect(151,Y-23,190,49,'#263f59',8)+[bolt(176,Y, .79,y),id==='combined'?line('M166 107v20m-8 -8l8 8l8 -8',b,3):bolt(176,Y,.76,r)][i]+txt(197,Y+6,front?'?':i?id==='combined'?'Утечка':'Замыкание':id==='combined'?'Сверхток':'Перегрузка',w,15,'start')});
    if(id==='combined')s+=rect(43,104,67,19,w,1)+txt(76,118,'30 мА',ink,14);
    if(!front)s+=cir(158,53+64*(late?1:0),4,g);
   }else if(id==='curve'){
    s+=txt(237,40,'C16',w,23)+line('M148 95H332',grey,5)+line('M190 95H'+(190+107*t),y,7)+range(2,i=>cir(190+i*107,95,5,w)+txt(190+i*107,122,front?'?':['80 А','160 А'][i],w))+txt(242,73,front?'Границы тока':'5…10 × 16 А',y,16);
   }else{
    const rows=id==='c16'?[['C','Характеристика'],['16','Номинал, А']]:id==='breaking'?[['16','Номинал, А'],['4500','Предел, А']]:[['40 А','Номинал'],['30 мА','Утечка']];
    if(id!=='c16')s+=rect(46,102,60,21,w,1,ink)+txt(76,118,rows[1][0],ink,14);
    s+=rows.map(([v,label],i)=>{let Y=50+68*i,on=!front&&i===(late?1:0);return line('M130 '+Y+'H160',on?y:grey,2.5)+txt(243,Y,v,on?y:w,23)+txt(243,Y+24,front?'?':label,on?y:muted,15)}).join('');
   }
 }else if(id==='cable'||['core','flat','screen','pairs'].includes(id)){
   const flat=id==='flat',pair=id==='pairs',e=id==='screen';
   const single=(X,Y,c)=>cir(X,Y,17,c,ink,1.8)+cir(X,Y,8,cu,ink,1.2)+cir(X-2,Y-2,3,'#ffdaab');
   if(flat){
    s=rect(62,49,202,78,'#39495d',38,steel,4)+rect(77,59,171,58,'#bec9d5',27)+range(3,i=>single(116+i*46,88,[y,b,g][i]))+measure(62,264,38,front?'?':'11,7 мм',late?muted:go(y))+line('M285 49v78m-5 0h10m-10 -78h10',late?g:muted,2)+txt(322,93,front?'?':'5,6',w,15)+p(front?'Какой размер нужен?':'Ширина и толщина',16);
   }else if(id==='cable'){
    s=range(2,i=>{let X=95+i*169;return cir(X,76,45,i?'#c29762':'#385676')+cir(X,76,33,i?'#ead6a3':ink)+single(X,76,y)+txt(X,150,i?'В изоляции':'На воздухе',w,15)+(front?'':range(3,k=>line('M'+(X-12+12*k)+' '+(50-15*t)+'q7 -7 0 -12t0 -12',i?r:g,2)))});
   }else{
    s=cir(105,86,68,'#374d65',steel,4)+cir(105,86,56,e?steel:'#c8d6df')+cir(105,86,52,e?'#3c5066':'#bdc9d4')+
      (pair?range(2,i=>cir(81+48*i,86,24,'#1b3856')+range(2,j=>trans(81+48*i,71+30*j,.78,single(0,0,[y,w,b,w][2*i+j])))):single(105,62,y)+single(83,103,b)+single(127,103,g))+
      txt(255,79,pair?'2×2×0,5':e?'… Э …':'3×2,5',w,24)+txt(255,110,front?'?':pair?'две пары':e?'экран':'2,5 мм²',y,16);
    if(!front)s+=pair?rect(late?109:61,51,40,70,'none',12,y,2):e?cir(105,86,54,'none',late?y:b,4):cir(...[[105,62],[83,103],[127,103]][Math.floor(t*2.9)],20,'none',ink,2.7);
   }
 }else s=advanced(id,t,front,late,hit);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="348" viewBox="0 0 360 174"><defs><linearGradient id="metal" x1="0" x2="0.8" y1="0" y2="1"><stop stop-color="#f8fcff"/><stop offset="0.55" stop-color="#adbed0"/><stop offset="1" stop-color="#8698ae"/></linearGradient><linearGradient id="paper" x2="0.2" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#cfdfeb"/></linearGradient><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="0.83" fill="#46627c"/></pattern></defs>'+rect(0,0,360,174,ink,0)+rect(0,0,360,174,'url(#grid)',0)+s+'</svg>';
}
function advanced(id,t,front,late,hit){
 const glow=front?muted:y;
 const hide=s=>front?'?':s;
 const title=s=>txt(180,30,s,w,17);
 const note=s=>txt(180,157,s,g,15);
 const stamp=(x,Y,c=g)=>cir(x,Y,15,c)+line('M'+(x-7)+' '+Y+'l5 5l9 -10',ink,3);
 const tab=(heads,v,choice=0)=>heads.map((h,i)=>{
  const X=96+168*i,flag=!front&&i===(late?choice:1-choice);
  return rect(X-77,41,154,83,flag?'#274962':'#233752',9,flag?y:grey,2)+txt(X,66,h,flag?y:w,16)+line('M'+(X-65)+' 77h130',grey,1)+txt(X,107,v[i],flag?y:muted,21)
 }).join('');
 const panel=(x,Y)=>rect(x,Y,132,128,paper,8)+rect(x+11,Y+14,110,15,'#426682')+range(4,i=>rect(x+12,Y+42+i*19,108,8,'#94aec4',2));
 switch(id){
  case 'voltage':return title('ИВКЗ  ·  3×2,5 мм²')+tab(['660 В','1000 В'],[hide('9,7 мм'),hide('10,6 мм')],1)+note(front?'Нужна колонка на 1 кВ':'1 кВ = 1000 В');
  case 'poles':return title('RX³ 4500   ·   230 В')+tab(['1 полюс','2 полюса'],[hide('4500 А'),'6000 А'])+note(front?'Один полюс':'Число полюсов имеет значение');
  case 'current':return title('Активная нагрузка')+tab(['РН-104','РН-106'],[hide('40 А'),hide('63 А')],1)+note(hide('Сверь полное название реле'));
  case 'power':return title('РН-106   ·   контакты')+tab(['cos φ = 1','cos φ = 0,4'],['14 кВА',hide('2 кВА')],1)+note(hide('Бери предел из своей строки'));
  case 'jacket':return range(2,i=>{let X=96+165*i;return cir(X,80,54,'#42536b',steel,3)+cir(X,80,i?47:43,i?glow:ink)+cir(X,80,40,ink)+range(3,j=>cir(X+18*Math.sin(j*2.094),80+18*Math.cos(j*2.094),15,[b,cu,w][j]))+txt(X,157,i?'10,9 мм':'9,7 мм',w,17)})+(front?'':cir(261,80,44,'none',late?y:r,6)+txt(180,20,'Внутренняя оболочка',y,14));
  case 'typo':return cir(89,84,53,steel)+measure(38,140,26,'3,6 мм',glow)+txt(89,91,hide('10,2 мм²'),ink,19)+range(10,i=>cir(206+i%5*29,68+Math.floor(i/5)*30,12,i<t*10?cu:grey))+txt(266,35,'10 × 1,5 мм²',w,18)+txt(267,132,hide('15 мм²'),glow,17)+(late?cross(160,84):'');
  case 'coil':return title('177,1 кг на 1 км')+range(10,i=>rect(21+i*32,55,29,25,(i===0&&!front)?y:grey,4))+txt(180,111,'100 м',glow,20)+tag(180,151,late?'17,71 кг':'?',late?g:y,120);
  case 'rows':case 'space':case 'size':case 'package':{
   if(id==='package')return rect(79,35,202,99,'#ad7f51',6,'#edc38a',3)+rect(96,44,168,81,paper,3)+rect(100,50,12,68,'#90a4b9')+measure(79,281,28,'140 мм',muted)+measure(96,264,162,'120 мм',glow)+txt(180,92,'ЩРН-36',ink,21)+(late?stamp(259,124):'');
   if(id==='size')return rect(109,16,104,121,steel,4)+rect(116,22,91,109,paper)+screw(193,76)+measure(109,213,163,hide('330 мм'),glow)+line('M235 16v121m-5 0h10m-10 -121h10',muted,2)+txt(282,81,'540 мм',muted,17)+(late?stamp(80,144):'');
   const count=id==='space'?26:12;
   return rect(18,16,324,113,steel,9)+range(3,j=>rect(32,26+34*j,296,26,ink,3))+range(36,i=>rect(37+i%12*24,29+34*Math.floor(i/12),21,20,front?muted:i<count*t?(i<16?b:y):i>=count&&late?g:muted,2))+
    note(id==='space'?front?'8 × 2 места  +  10 × 1 место':'36 − 16 − 10 = 10 мест':front?'36 мест  ·  3 ряда':'36 ÷ 3 = 12 мест');
  }
  case 'node':return rect(48,22,264,126,steel,11)+range(3,i=>rect(63+81*i,29,72,81,'#d7e6ec',8)+rect(69+81*i,37,60,55,'#ff912f',6)+rect(72+81*i,42,54,13,'#ffb35f')+cir(99+81*i,126,17,ink)+cir(99+81*i,126,10,cu))+(front?'':flow('M99 126H261',y,t,7)+txt(180,167,'Общий контакт',g,15));
  case 'strip':case 'six':{
   const six=id==='six',dim=six?140:110;
   return title(six?'WAGO   221-612':'WAGO   221-413')+rect(32,74,164+dim,19,cu,4)+rect(29,66,167+(1-t)*28,34,b,7)+measure(196,196+dim,56,hide(six?'12–14 мм':'11 мм'),glow)+range(29,i=>line('M'+(46+i*10)+' 114v'+(i%5===0?18:8),muted,1.4))+note('От края изоляции до конца жилы');
  }
  case 'solid':return title('WAGO   2273-203')+range(2,i=>{const X=93+i*170;return cir(X,91,46,b)+cir(X,91,31,i?ink:cu)+(i?range(7,j=>cir(j?X+19*Math.sin(j*1.047):X,j?91+19*Math.cos(j*1.047):91,9,cu)):'')+txt(X,161,i?'Пучок':'Цельная жила',w,15)})+(front?'':(late?stamp(132,116):cross(301,116)));
  case 'shell':return rect(47,20,106,131,paper,8)+screw(69,32)+screw(119,32)+screw(69,138)+screw(119,138)+rect(51,48,98,74,'#2b4257')+txt(100,72,'РН-106',w,15)+rect(60,79,80,31,ink)+txt(100,101,'230',g,21)+line('M155 83H206M144 32H206',glow,2)+txt(268,38,hide('IP10'),late?y:w,20)+txt(268,90,'IP40',w,20)+txt(247,139,hide('Клеммы ≠ панель'),g,15);
  case 'restart':return title('РН-104')+line('M16 130H246M24 49V140',grey,2)+flow('M24 61H85V122H174V61H239',glow,t,4)+lamp(300,94,hit)+txt(129,110,'Пауза',w,16)+note(hit?'Автоматический возврат':'');
  case 'trip':return device(74,85,'40 А',true,true)+flow('M145 48H320',y,t)+flow('M320 114H145',b,t)+txt(237,37,'50 А',w,17)+txt(237,139,'50 А',w,17)+tag(235,86,hide('Разница 0 А'),glow,144);
  case 'redact':return panel(45,24)+range(3,i=>rect(55,61+i*24,110,19,'#ecf5fc')+txt(110,75+i*24,['Имя','Телефон','Адрес'][i],ink,14)+rect(55,61+i*24,109*t,19,ink))+txt(267,74,'Смета',w,22)+tag(267,106,late?'Без ФИО':'?',glow,128);
  case 'origin':return panel(18,24)+panel(210,24)+range(2,i=>tag(83+192*i,95,i&&!late?'?':'№ 17',i?g:y,83))+flow('M135 90H223',glow,t,4);
  case 'blanks':return title('Строка 17')+tab(['Количество','Цена'],['12 шт.',front?'—':'Нет цены'],1)+note(late?'Не подменяй пропуск нулём':'');
  case 'packs':return title('Нужно 23 шт.')+range(3,i=>rect(22+109*i,56,97,62,'#435f79',6)+range(10,j=>rect(29+109*i+j%5*17,63+24*Math.floor(j/5),14,20,(10*i+j)<23*t?b:late?y:grey,3)))+note(front?'По 10 в упаковке':'30 куплено  ·  7 в остатке');
  case 'skus':return title('Артикул')+tab(['Строка 1','Строка 2'],['А-16','А-16N'],1)+(late?rect(278,84,24,31,'none',4,r,2)+note('Две позиции'):'');
  case 'freight':return title('Заказ + доставка')+tab(['5000 + 800','5500 + 0'],[hide('5800 ₽'),hide('5500 ₽')],1)+note(hit?'Второй вариант дешевле на 300 ₽':'');
  case 'labels':return device(72,85,'QF3')+tag(72,162,'Кухня',w,83)+range(3,i=>rect(146,24+i*45,198,36,late&&i===1?r:steel)+txt(245,48+i*45,['QF2   Свет','QF3   Коридор','QF4   Спальня'][i],ink,16))+(front?'':flow('M107 85H158',y,t));
  case 'continuity':return title('Защитная цепь')+rect(26,53,104,69,steel)+rect(34,60,88,55,paper)+screw(108,96)+rect(249,56,86,53,cu)+range(3,i=>screw(264+i*28,82))+flow('M109 97H164M208 97H264',glow,t)+cir(186,97,24,ink,w,2)+txt(186,105,hide('Ω'),w,22)+note(late?'Результат ищи в протоколе':'');
  case 'insulation':return cir(99,89,61,steel)+cir(99,89,48,ink)+cir(99,89,34,b)+cir(99,89,17,cu)+cir(99,89,29,'none',late?y:b,9)+line('M130 81H207',glow,2)+rect(210,52,119,63,steel)+txt(269,92,hide('2 МОм'),ink,23);
  case 'testkey':return trans(92,74,.86,device(0,0,'УЗО',true,true)+cir(38,10,16,'none',glow,3))+cir(250,81,48,ink,steel,5)+line('M250 80l'+(31*Math.sin(t*5))+' '+(-31*Math.cos(t*5)),y,3)+txt(250,110,'мс',w,16)+note(late?'Тест кнопкой не измеряет время':'');
  case 'retest':return panel(23,24)+cross(86,88)+flow('M130 86H222',glow,t)+panel(208,24)+(late?stamp(274,88):tag(273,93,'?',y,46))+txt(180,170,hide('Повторная проверка'),g,14);
  case 'handover':return range(3,i=>trans(22+98*i,21+(2-i)*(1-t)*13,.81,panel(0,0)))+range(3,i=>tag(76+100*i,104,front?'?':['Схема','Линии','Протокол'][i],i<t*3?g:y,92));
  default:throw Error(id);
 }
}
async function render(id){
 const name=path.join(out,'shk2-'+id);
 const frame=i=>sharp(Buffer.from(draw(id,i))).removeAlpha().toColourspace('srgb');
 await frame(-1).png({palette:true,colours:112}).toFile(name+'.png');
 const frames=[];for(let i=0;i<11;i++)frames.push(await frame(i).raw().toBuffer());
 const options={raw:{width:720,height:348*11,channels:3,pageHeight:348}};
 const gif=await sharp(Buffer.concat(frames),options).gif({colours:96,dither:0,effort:3,loop:0,delay:[750,105,105,105,105,450,105,105,105,105,1950]}).toBuffer();
 const info=await sharp(gif,{animated:true}).metadata();
 if(info.pages<2||info.pageHeight!==348)throw Error(id+' animation missing '+JSON.stringify([info.pages,info.height]));
 fs.writeFileSync(name+'.gif',gif);
}
module.exports={draw,render};
if(require.main===module){
 fs.mkdirSync(out,{recursive:true});
 const ids=process.argv.slice(2);
 const todo=ids.length?ids:JSON.parse(fs.readFileSync(path.join(out,'cards.json'),'utf8')).flatMap(a=>a.cards.map(c=>c.id));
 (async()=>{for(const id of todo){await render(id);console.log(id)}})().catch(e=>{console.error(e);process.exitCode=1;});
}
