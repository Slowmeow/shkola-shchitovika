// node tools/test-sim-atlas.cjs
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const load=require('./load-app.cjs');
const root=path.resolve(__dirname,'..');
const app=fs.readFileSync(path.join(root,'app.html'),'utf8');
const files=[...app.matchAll(/<script src="js\/([\w-]+)\.js"><\/script>/g)]
  .map(m=>m[1]).filter(id=>id!=='app'&&id!=='ai');
assert.ok(files.includes('sim-atlas'),'В app.html отсутствует sim-atlas.js');
// Загрузка самого модуля не должна зависеть от наличия курса или симулятора.
const early=load(root,['core','sim-atlas']);
assert.equal(typeof early.simAtlas,'function');
const S=load(root,files);
for(const id of ['','__proto__','constructor','toString','missing',null,undefined]){
  assert.equal(S.simAtlas(id),null,'Неизвестный урок '+id);
}
const ids=Object.keys(S.lessonIndex);
assert.ok(ids.length>=127,'Неполный курс');
const drawings=new Map(),notes=new Set();
let longest=0;
for(const id of ids){
  const item=S.simAtlas(id);
  assert.ok(item,id+' — нет рисунка');
  const {art,note}=item;
  assert.equal(typeof note,'string',id);
  assert.ok(note.trim()===note&&note.length>0&&note.length<=170,id+' — длина подписи '+note.length);
  assert.doesNotMatch(note,/[<>\r\n]|https?:|@/,id);
  assert.ok(!notes.has(note),id+' — повтор подписи');
  notes.add(note);
  longest=Math.max(longest,note.length);
  assert.match(art,/^<svg\s[^>]*role="img"[^>]*aria-label="[^"]+"[^>]*>[\s\S]+<\/svg>$/,id);
  assert.match(art,/^<svg [^>]*viewBox="0 0 [1-9]\d* [1-9]\d*"[^>]*max-height:200px/,id);
  assert.match(art,/<(?:path|line|rect|circle|polyline|ellipse|polygon)\b/,id);
  assert.doesNotMatch(art,/\b(?:NaN|undefined|Infinity)\b|<\/?(?:a|script|image|use|iframe|foreignObject|style|animate|set)\b|\s(?:on\w+|href|src|id|data-\S+)\s*=|url\(/i,id);
  const body=art.slice(art.indexOf('>')+1);
  assert.ok(!drawings.has(body),id+' — повтор рисунка '+drawings.get(body));
  drawings.set(body,id);
  assert.deepEqual(S.simAtlas(id),item,id+' — результат изменился при повторе');
}
console.log('Атлас · уроков '+ids.length+', разных SVG '+drawings.size+', подписей '+notes.size+', максимальная длина '+longest+'.');
