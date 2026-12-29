// Из корня проекта: node tools/test-estimate-roundtrip.cjs
'use strict';
const assert=require('node:assert/strict');
const S=require('./load-app.cjs')(undefined,['core','svg','data-formulas','engine','render-panel','studio','estimate-read','estimate-math']);
const E=S.engine,W=S.studio,M=S.estimateMath;
async function parse(csv) {
  const {sheets,warnings}=await S.readEstimate(csv);
  assert.equal(warnings.length,0);
  const rows=sheets[0].rows,map=M.detect(rows);
  return {rows,map,...M.calc(rows,map)};
}
async function main(){
  const R=E.build(E.defaultCfg());
  const prices=Object.fromEntries(R.bom.map(b=>[b.name,{price:'100'}]));
  const csv=W.estimateCSV(R,prices);
  const current=await parse(csv);
  assert.equal(current.items.length,R.bom.length);
  assert.equal(current.items.filter(i=>i.issues.length).length,0);
  assert.equal(current.plans[0].total,W.cost(R.bom,prices).sum);
  assert.equal(current.warnings.length,0);
  const old=csv.replace(/"Итого";"";"";"";"(Заполнено \d+ из \d+)"/,'"$1";"";"";"";"Итого"');
  assert.notEqual(old,csv);
  const previous=await parse(old);
  assert.deepEqual(previous.plans,current.plans);
  assert.deepEqual(previous.items,current.items);
  assert.equal(previous.warnings.length,0);
  const panel={cfg:{name:'Объект;\n«Тест»'},blocked:true,bom:[
    {name:'Кабель',qty:0.1+0.2,unit:'м'}, {name:'Щит',qty:1,unit:'шт'},
    {name:'Клемма',qty:5,unit:'шт'}, {name:'Заполнено 3 из 4',qty:1,unit:'шт'}
  ]};
  const rates={'Кабель':{price:'3.35',code:'00001'},'Щит':{price:'0',code:'a2'},'Клемма':{price:'10.01',code:'a3'}};
  const partial=await parse(W.estimateCSV(panel,rates));
  assert.equal(partial.items.length,4);
  assert.equal(partial.items[0].qty,0.3);
  assert.equal(partial.items[0].sumA,1.01);
  assert.equal(partial.items[0].sku,'00001');
  assert.equal(partial.items[1].sumA,0);
  assert.equal(partial.items[3].a,null);
  assert.equal(partial.plans[0].missing,1);
  assert.equal(partial.plans[0].sum,51.06);
  assert.equal(partial.plans[0].total,null);
  assert.equal(partial.warnings.length,0);
  const mismatch=await parse(csv.replace(/;"[\d.]+"$/, ';"123.45"'));
  assert.match(mismatch.warnings.join(' '),/не совпадает/);
  const supplier=await parse('Позиция;Количество;Ед.;Артикул;Цена, руб.;Сумма, руб.\nЩит;1;шт;a2;0;0');
  assert.equal(supplier.plans[0].total,null);
  const offer={cfg:{name:'Форма'},bom:panel.bom.slice(0,1)};
  const a=await parse(W.estimateCSV(offer,rates));
  const b=await parse(W.estimateCSV(offer,{'Кабель':{code:'00001',price:'3.00'}})
    .replace('"Итого";"";"";"";"Заполнено 1 из 1"','"Заполнено 1 из 1";"";"";"";"Итого"'));
  const joint=M.join(a.rows,a.map,b.rows,b.map);
  assert.equal(joint.warnings.length,1);
  const merged=M.calc(joint.rows,joint.map);
  assert.equal(merged.items.length,1);
  assert.equal(merged.plans[2].total,0.9);
  console.log('CSV конструктора. Строк',current.items.length,'итог',current.plans[0].total,'₽. Старая и новая форма, неполные цены, округление, вторая смета — OK');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
