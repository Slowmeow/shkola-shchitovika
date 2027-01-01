// Launch after editing a lesson, a checklist or preparation instructions.
// The scope is a regression test for a few consequential misreadings. It is not a safety certification.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const files=[...fs.readFileSync(path.join(root,'app.html'),'utf8').matchAll(/<script src="js\/([\w-]+)\.js"><\/script>/g)]
  .map(x=>x[1]).filter(x=>x!=='app'&&x!=='ai');
const S=require('./load-app.cjs')(root,files);
const lessons=S.course.flatMap(module=>module.lessons),tests=S.exams.flatMap(record=>record.pool);
assert.equal(lessons.length,127);
assert.equal(tests.length,154);
const teaching=lessons.flatMap(l=>l.quiz);
assert.equal(teaching.length,427);
for(const q of teaching.concat(tests)){
  assert(q.q.trim() && q.a[q.c]?.trim() && q.e?.trim(),q.q);
  assert(new Set(q.a).size===q.a.length,q.q);
}
const text=o=>JSON.stringify(o).replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ');
const byId=id=>lessons.find(x=>x.id===id);
const preparation=byId('five-rules');
assert.match(text(preparation.html),/Одна проверка указателем не даёт допуска/);
assert.match(text(preparation.html),/готовит уполномоченный персонал/);
assert.match(text(preparation.problems),/По одной точке нельзя/);
assert.match(text(preparation.problems),/не задаёт универсального числа измерений/);
assert.match(text(byId('org-measures')),/15 календарных дней/);
assert.match(text(S.missions['g-50571']),/4,35/);
assert.match(text(S.missions['g-50571']),/29 А/);
for(const [part,content] of Object.entries({exams:tests,training:lessons,field:S.cardsData,examples:S.missions})){
  const material=text(content);
  for(const unsafe of [
    /под нагрузкой потрогай/i,
    /для (?:полной )?уверенности.{0,34}N\s*[–-]\s*PE/i,
    /питающая сторона всегда сверху/i,
    /не отключать при утечке/i,
    /первое замыкание в IT неопасно/i
  ])assert(!unsafe.test(material),part+' '+unsafe);
}
const engine=fs.readFileSync(path.join(root,'js/engine.js'),'utf8');
assert(!engine.includes('Протяни все клеммы'));
assert(!engine.includes('Гибкие жилы — в НШВИ, однопроволочные — без'));
assert(engine.includes('Направление питания задаёт изготовитель'));
assert(engine.includes('Пружинные зажимы работают иначе'));

// Условие «работает» не заменяет проверку учебной розеточной группы.
const C=S.simCircuit,J=S.simField,M=S.simulation,W=S.simPower,V=S.simJobUI,E=S.engine;
const saved=M.defaults();
saved.jobId='tea';
const w=saved.jobs.tea=M.defaults().free;
J.prepare(w,'tea');
assert.equal(J.plug(w,'X1','kettle'),'');
w.power.on.kettle=true;
const valid=()=>J.goals(w,'tea').every(g=>g.ok);
assert(valid());
const act=(...args)=>assert.equal(C.act(w.c,...args),'',String(args));
const edit=(...args)=>{act('toggle','QF1');act(...args);act('toggle','QF1');};
for(const [op,id,bad,good,expected] of [
  ['core','H1','PE','PE',/обрыв PE/],
  ['section','S1',1.5,2.5,/2,5 мм/],
  ['rating','QF2',32,16,/выше допустимого/],
  ['rating','QF2',6,16,/выше номинала/]
]){
  edit(op,id,bad);
  assert(W.read(w).sockets[0].running);
  assert(!valid());
  assert(J.goals(w,'tea').some(g=>!g.ok&&expected.test(g.name)));
  w.field.done=true;
  const draft=M.readSave(JSON.parse(JSON.stringify(saved))).jobs.tea;
  assert(!draft.field.done);
  assert.equal(draft.power.plugs.X1,'kettle');
  assert(!V.goal(draft,'tea',true).includes(J.tasks.tea.result));
  assert(J.recheck(w,'tea'));
  assert(!w.field.done);
  edit(op,id,good);
  assert(valid());
}
w.power.grouped=true;
for(const kind of ['PE','N']){
  edit('core','H3',kind);
  assert(W.read(w).sockets.every(s=>s.line==='S1'&&s.powered&&s.pe));
  assert(J.goals(w,'tea').some(g=>!g.ok&&g.name.includes('S3')&&g.name.includes(kind)));
  edit('core','H3',kind);
  assert(valid());
}
w.power.grouped=false;
edit('rating','QF4',32);
assert(!W.read(w).sockets[2].running&&!valid());
edit('rating','QF4',16);
assert(valid());
const checkLine=opts=>E.build({phases:1,kw:5,object:'flat',lines:[E.newLine('sockets',null,opts)]});
const flags=(line,msg)=>line.checks.some(c=>c.level==='err'&&msg.test(c.text));
assert(flags(checkLine({len:0}),/длину кабеля/));
assert(flags(checkLine({sec:1.5}),/2,5 мм/));
assert(!flags(checkLine({len:12,sec:2.5}),/длину кабеля|2,5 мм/));
console.log('Проверено содержимое 127 уроков, 427 учебных и 154 экзаменационных вопросов и ограничения учебного щита.');
