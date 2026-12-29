// node tools/test-estimate-math.cjs
'use strict';
const assert=require('node:assert/strict');
global.window={SHK:{}};
require('../js/estimate-math.js');
const {detect,calc,join}=window.SHK.estimateMath;
const header=['Наименование','Артикул','Ед. изм.','Кол-во','Цена А, ₽','Цена Б','Сумма','Упаковка'];
const short=['Товар','Количество','Цена A','Цена B'];
const run=(rows,a=0,b=0)=>calc(rows,detect(rows),a,b);
const noMap={head:-1,name:-1,sku:-1,unit:-1,qty:-1,price:-1,second:-1,sum:-1,pack:-1};
const fullMap={head:1,name:0,sku:1,unit:2,qty:3,price:4,second:5,sum:6,pack:7};
const issues=(x,re)=>assert.match(x.issues.join(' '),re);
const warnings=(x,re)=>assert.match(x.warnings.join(' '),re);

assert.deepEqual(detect([['Заявка на объект'],header]),fullMap);
assert.deepEqual(detect([['Кабель','2','25']]),noMap);
assert.deepEqual(detect([]),noMap);
assert.deepEqual(detect([['№ п/п','Стоимость всего','Цена поставщика 2','Номенклатура','Кол-во в уп.',
  'Код товара','цена за единицу, руб. с НДС','Объём','ед.изм.']]),
  {head:0,name:3,sku:5,unit:8,qty:7,price:6,second:2,sum:1,pack:4});
assert.deepEqual(detect([['Материал','SKU','Единица измерения','Колич.','Цена','Цена','Итого','Фасовка']]),
  {...fullMap,head:0});
assert.deepEqual(detect([['Товар','К-во','Цена Б','Цена А']]),{...noMap,head:0,name:0,qty:1,price:3,second:2});
assert.deepEqual(detect([['Позиция','Код','Артикул','Наименование','Кол-во','ЦенаА','ЦенаБ']]),
  {...noMap,head:0,sku:2,name:3,qty:4,price:5,second:6});
assert.deepEqual(detect([['Item','Qty','Unit price','Total']]),{...noMap,head:0,name:0,qty:1,price:2,sum:3});
assert.equal(calc([['Провод','2','25']],{...noMap,name:0,qty:1,price:2}).plans[0].total,50);
assert.deepEqual(run([]).plans.map(v=>v.total),[null,null,null]);

{
  const rows=[['Смета'],header,[],[' Кабель ','00071','м','2,5','1\u202f234,56 руб.','1 250 ₽','3086,4','2'],
    ['Клеммы','00072','шт','5','11.11','10,00','55,55','4'],['Итого','','','','','','3141,95'],
    ['','','','В т. ч. НДС','123'],header,['Реле','ар-3','шт','1','25 рубля','35','22','']];
  const before=JSON.stringify(rows);
  const result=run(rows,10.25,4.35);
  const {items,plans}=result;
  assert.deepEqual(items.map(i=>i.row),[4,5,9]);
  assert.deepEqual(items[0],{row:4,name:'Кабель',sku:'00071',unit:'м',qty:2.5,ordered:4,
    a:1234.56,b:1250,sumA:4938.24,sumB:5000,issues:[]});
  assert.equal(items[1].ordered,8);
  assert.equal(items[1].sumA,88.88);
  assert.deepEqual(items[1].issues,[]);
  issues(items[2],/Сумма/);
  warnings(result,/итогов.*6, 7/);
  warnings(result,/заголовка/);
  assert.deepEqual(plans,[{id:'a',sum:5052.12,shipping:10.25,total:5062.37,missing:0,picks:['a','a','a']},
    {id:'b',sum:5115,shipping:4.35,total:5119.35,missing:0,picks:['b','b','b']},
    {id:'mix',sum:5043.24,shipping:14.6,total:5057.84,missing:0,picks:['a','b','a']}]);
  assert.equal(JSON.stringify(rows),before);
}
{
  const result=run([header,['Щит','AB-2','шт','','20',''],
    ['Щит','ab-2','шт','1','','10'],['УЗО','','шт','2','250',''],
    [' узо ','','шт','3','0','0'],['Другое','','м','2','125','105','','0']]);
  const {items,plans}=result;
  assert.equal(items.length,5);
  for(const item of items.slice(0,4))issues(item,/дубль/);
  assert.equal(items[0].qty,null);
  assert.equal(items[0].ordered,null);
  assert.equal(items[0].sumA,null);
  assert.equal(items[1].a,null);
  issues(items[1],/Цена А/);
  issues(items[2],/Цена Б/);
  assert.equal(items[3].b,null);
  assert.equal(items[4].ordered,null);
  issues(items[4],/Упаковка/);
  assert.deepEqual(plans.map(p=>p.missing),[4,4,3]);
  assert.deepEqual(plans.map(p=>p.total),[null,null,null]);
  assert.deepEqual(plans[2].picks,[null,'b','a',null,null]);
  assert.equal(plans[2].sum,510);
}
{
  const r=run([['Название','Кол-во','Цена','Кратность'],['Шнур','0,3','3,35','0.1'],['Провод','2,01','1,50','0.1']],0.1,500);
  assert.deepEqual(r.items.map(i=>[i.ordered,i.sumA,i.b,i.issues]),[[0.3,1.01,null,[]],[2.1,3.15,null,[]]]);
  assert.deepEqual(r.plans[1],{id:'b',sum:null,shipping:0,total:null,missing:2,picks:[null,null]});
  assert.equal(r.plans[2].total,4.26);
  assert.equal(run([short,['Клемма','1','1.234,56 руб.','1\u00a0234,56 Р.']]).plans[0].sum,1234.56);
}
{
  const inputs=['1e4',' -1 ','0','-','10%','=3+2','NaN','1.2.3','1 2','5 $','12/м','9'.repeat(1000),'0.0000001'];
  const r=run([short,...inputs.map((p,i)=>['Позиция '+i,'1',p,'5'])],0,15);
  for(const item of r.items){assert.equal(item.a,null);assert.equal(item.sumA,null);issues(item,/Цена А/);}
  assert.equal(r.plans[2].total,inputs.length*5+15);
  assert.equal(run([short,['Розетка','1','80','100']],-5,0).plans[0].total,null);
  assert.equal(run([short,['Розетка','1','80','100']],-5,0).plans[2].total,100);
  for(const bad of ['Цена за упаковку','Цена $','Цена, USD','Цена в долларах','Цена за 100 м']){
    const r=run([['Позиция','Количество',bad],['Клемма','1','20']]);
    assert.equal(r.plans[0].total,null,bad);
    warnings(r,/валюта|партия/);
  }
  warnings(run([['Товар','Количество','Цена с НДС','Цена без НДС'],['Лампа','2','25','20']]),/НДС/);
  warnings(run([short,['Доставка заказа','1','150','100']],150,100),/дважды/);
  const tooBig=run([short,['Объект','999999999','999999999','10']]);
  assert.equal(tooBig.items[0].sumA,null);
  assert.equal(tooBig.plans[0].total,null);
  const badMap=calc([short,['Розетка','10','350','357']],{...detect([short]),price:1});
  warnings(badMap,/дважды/);
  assert.equal(badMap.plans[0].total,null);
}
{
  const rows=[short,['Реле','1','10','15'],['Щит','1','20','10']];
  assert.deepEqual(run(rows,0,50).plans[2].picks,['a','a']);
  assert.deepEqual(run(rows,25,0).plans[2].picks,['b','b']);
  assert.deepEqual(run(rows,1,1).plans[2].picks,['a','b']);
  assert.deepEqual(run(rows,5,2).plans[2].picks,['b','b']);
  const forced=run([short,['А','2','11',''],['Б','1','','20']],3,7).plans;
  assert.deepEqual(forced.map(p=>p.total),[null,null,52]);
}
// Независимый полный перебор распределений заказа с двумя доставками.
let seed=9182;
function random(n){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return Math.floor(n*seed/4294967296);
}
for(let test=0;test<500;test++){
  const da=random(500),db=random(500);
  const rows=Array.from({length:1+random(7)},(_,i)=>['Строка '+i,''+(1+random(4)),
    random(8)?''+(1+random(120)):'',random(8)?''+(1+random(120)):'']);
  const mix=run([short,...rows],da,db).plans[2];
  let low=Infinity,max=0;
  for(let mask=0;mask<2**rows.length;mask++){
    let sum=0,count=0,usesA=false,usesB=false;
    rows.forEach(([,q,a,b],i)=>{
      const useB=!!(mask&(1<<i)),price=useB?b:a;
      if(!price)return;
      if(useB)usesB=true;else usesA=true;
      sum+=Number(price)*Number(q);
      count++;
    });
    const cost=sum+(usesA?da:0)+(usesB?db:0);
    if(count>max){max=count;low=cost;}
    else if(count===max)low=Math.min(low,cost);
  }
  assert.equal(mix.missing,rows.length-max);
  assert.equal(mix.total,mix.missing?null:low);
  if(max)assert.equal(mix.sum+mix.shipping,low);
}
// Отдельный прайс Б. Точное совпадение, отсутствие цены в части строк А,
// повторы шапки и пустые строки не должны сдвигать номера позиций.
const merge=(a,b)=>join(a,detect(a),b,detect(b));
const hA=['Артикул','Наименование','Ед. изм.','Кол-во','Цена А, ₽','Упаковка'];
const hB=['Название','Цена Б','Код','Ед. изм.','Количество','Кратность','Валюта'];
{
  const a=[['Объект'],hA,[],
    ['001','Щит','шт','2','100','2'],['W-2','Клемма','шт','1',''],hA,
    ['C','Провод','м','1,5','25'],['C','Провод','м','1,5','25'],
    ['U','Доп. позиция','','1','1'],['','Итого','','','300']];
  const b=[hB,['Клемма','5','W-2','шт.','','','RUB'],['Щит EKF','95,01','001','ШТ','2.0','2,00','₽'],
    ['Провод','26','C','м','1.50'],['Доп. позиция','2','U'],['Контактор','5','ART-EXTRA','шт'],['Итого','300']];
  const original=JSON.stringify([a,b]);
  const joined=merge(a,b);
  assert.equal(JSON.stringify([a,b]),original);
  assert.equal(joined.rows.length,a.length);
  assert.equal(joined.map.second,6);
  assert.deepEqual(joined.rows.map(r=>r[6]),['','Цена Б','','95,01','5','Цена Б','26','26','2','']);
  const result=calc(joined.rows,joined.map);
  assert.deepEqual(result.items.map(i=>i.row),[4,5,7,8,9]);
  assert.deepEqual(result.plans.map(p=>p.total),[null,275.02,271.02]);
  warnings(joined,/4 из 4/);
  warnings(joined,/Названия различаются/);
  warnings(joined,/единицы не указаны/);
  warnings(joined,/Вне заказа А.*Б № 6/);
  joined.rows[1][1]='Изменённый заголовок';
  assert.equal(hA[1],'Наименование');
}
{
  const codes=['ABC','001','W1','M2','X3','Z4','Q5','G6','H7','L8','@sku','ERR','OK'];
  const a=[hA,...codes.map(sku=>[sku,'Автомат','шт','1','50','2'])];
  const b=[hB,...['abc','1','W1','W1','M2','X3','Z4','Q5','G6','H7','L8','@sku','ERR','OK']
    .map(sku=>['Автомат','15',sku,'шт','1','2','руб.'])];
  b[5][3]='м';
  b[6][4]='0';
  b[7][4]='-3';
  b[8][4]='2';
  b[9][5]='';
  b[10][5]='1';
  b[11][6]='USD';
  b[13][1]='=1+2';
  const joined=merge(a,b);
  assert.equal(joined.rows.filter(r=>r[joined.map.second]==='15').length,1);
  assert.equal(joined.rows.at(-1)[joined.map.second],'15');
  for(const re of [/Дубли/,/Кратность/,/Единицы/,/Количество/,/артикула/,/валюту/,/цены Б/,/Вне заказа А/])warnings(joined,re);
}
{
  const a=[hA,['АК','Выключатель','шт','1','30']];
  const basic=[['Артикул','Цена','Ед. изм.'],['АК','25','шт']];
  assert.equal(merge(a,basic).rows[1][6],'25');
  assert.throws(()=>merge([header],basic),/одну колонку/);
  assert.throws(()=>merge(a,[['Код','Цена А','Цена Б']]),/одну колонку/);
  assert.throws(()=>merge(a,[['Товар','Цена']]),/артикул/);
  assert.throws(()=>merge(a,[['Код','Сумма']]),/цены/);
  assert.throws(()=>merge(a,[['Код','Артикул','Цена']]),/Неоднозначные/);
  assert.throws(()=>merge(a,[['Код','Цена за упаковку']]),/единицу/);
  assert.throws(()=>merge(a,[['Артикул','Цена EUR']]),/валюту/);
  assert.throws(()=>merge(a,[['Код','Цена'],['АК','50']]),/Единицы/);
  assert.throws(()=>merge(a,[['Код','Цена','Ед.'],['АК','50','шт'],['АК','50','шт']]),/Дубли/);
  assert.throws(()=>merge(a,[['Код','Цена','Ед.','Кол-во','Сумма'],['АК','50','шт','1','500']]),/Сумма Б/);
  assert.throws(()=>merge(a,[['Код','Цена без НДС','Ед.'],['АК','50','шт']]),/НДС/);
  assert.throws(()=>merge([['Код','Количество','Цена с НДС 20%'],['1','1','99']],
    [['Код','Цена с НДС 22%'],['1','10']]),/НДС/);
  assert.throws(()=>merge([['Код','Количество','Цена','Ставка НДС'],['1','1','99','20%']],
    [['Код','Цена','Ставка НДС'],['1','10','22%']]),/НДС/);
  assert.throws(()=>merge([['Код','Количество','Цена с НДС'],['1','1','99']],
    [['Код','Цена без НДС'],['1','10']]),/НДС/);
  assert.throws(()=>merge([],basic),/заголовков/);
  assert.throws(()=>merge([...a,Array(256).fill('')],basic),/число строк/);
}
console.log('Сметы · колонки, проверки, упаковки, копейки, 500 переборов и сверка двух предложений — OK');
