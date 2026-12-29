// node tools/test-sim-site-net.cjs
// Данные курса, поведение схем, сохранения и разбор линии. Внешний вид проверяется отдельно.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'app.html'), 'utf8');
const files = [...html.matchAll(/<script src="js\/([\w-]+)\.js"><\/script>/g)]
  .map(m => m[1]).filter(x => x !== 'app' && x !== 'ai');
const S = require('./load-app.cjs')(root, files);
const cases = S.simSiteCases, N = S.simSiteNet, A = S.simulation;
const clone = x => JSON.parse(JSON.stringify(x));
const ids = Object.keys(S.lessonIndex);
const rooms = Object.values(cases);
const kinds = ['switch','series','parallel','relay','interlock','sensor','meter','timer','alarm','motor','test','backup'];
const places = ['flat','kitchen','bath','hall','garage','street','shop','factory','pump','server','office','school','lab','plant','store','house'];
assert.equal(ids.length, 127);
assert.deepEqual(Object.keys(cases).sort(), [...ids].sort());
assert.deepEqual(new Set(rooms.map(m => m.kind)), new Set(kinds));
assert.deepEqual(new Set(rooms.map(m => m.place)), new Set(places));
for (const key of ['title','story','success','fault']) {
  assert(rooms.every(m => m[key]?.trim()), key);
  assert.equal(new Set(rooms.map(m => m[key])).size, ids.length, key);
}
assert.equal(S.simSite.entry('constructor'), '');
assert.equal(S.simSite.entry('<script>'), '');
const save = A.defaults();
let questions = 0, breaks = 0, states = 0, faults = 0;

function board(kind, links) {
  const w = N.fresh(kind);
  w.placed.push('c','a','l');
  for (const [a,b] of links) assert.equal(N.link(kind,w,a,b), '', kind+' '+a+' '+b);
  return w;
}
function broken(m, pairs, expected, control = false) {
  const w = board(m.kind, pairs.split(' ').map(p => p.split(':')));
  w.power = true;
  w.aux = false;
  w.control = control;
  const r = N.assess(m.kind, w, 0);
  assert.equal(r.fault, expected, m.title+' '+pairs);
  assert.equal(r.correct, false);
  assert.equal(r.short, expected === 'short');
  assert.equal(r.reverse, expected === 'reverse');
  assert.equal(r.lit, expected === 'bypass');
  if (r.short) assert.equal(r.hot.length, 0);
  const [title, detail] = N.message(m,w,r);
  assert(title && detail && detail !== m.success);
  faults++;
}
for (const id of ids) {
  const lesson = S.lessonIndex[id], m = cases[id], k = m.kind;
  assert.equal(typeof S.simExhibits[id], 'function', id);
  assert(S.simSite.entry(id).includes('href="#site.'+id+'"'), id);
  const html = S.views.site.render(id);
  assert(html.includes('href="#lesson.'+id+'"') && html.includes(S.esc(m.title)), id);
  assert(html.includes('href="#'+S.simJourney.route(id)+'"'), id);
  assert(m.story.length >= 80 && m.story.length <= 125, id);
  const names = [m.control,m.load,m.aux];
  assert(names.every(s => s.trim() && s.length <= 14) && new Set(names).size === 3, id);
  assert(Array.isArray(lesson.quiz) && lesson.quiz.length, id);
  for (const q of lesson.quiz) {
    assert(q.q.trim() && q.e.trim() && Array.isArray(q.a) && q.a.length >= 2, id);
    assert(q.a.every(a => a.trim()) && Number.isInteger(q.c) && q.c >= 0 && q.c < q.a.length, id);
    questions++;
  }

  const relay = ['relay','motor','alarm','timer','sensor'].includes(k);
  const parallel = ['parallel','backup'].includes(k);
  assert.equal(N.relay(k), relay);
  assert.equal(N.parallel(k), parallel);
  const plan = N.plan(k), w = N.fresh(k);
  assert.equal(plan.length, relay ? 6 : parallel ? 5 : 4);
  assert(!w.done && !w.power && !w.control && !N.assess(k,w).correct);
  assert(N.link(k,w,'s1','l1'));
  w.placed.push('a','l','c');
  for (const pair of plan) {
    assert(!N.assess(k,w).correct);
    const step = N.next(m,w);
    assert(!step.remove);
    assert.deepEqual(clone(step.pair), clone(pair));
    assert(N.label(m,pair[0]) && N.label(m,pair[1]));
    assert.equal(N.link(k,w,pair[1],pair[0]), '');
  }
  assert.equal(N.next(m,w), null);
  w.control = w.aux = true;
  const off = N.assess(k,w);
  assert(off.correct && !off.lit && !off.wait && !off.hot.length);
  w.power = true;
  assert(N.link(k,w,...plan[0]));
  assert.equal(w.links.length, plan.length);
  for (const control of [false,true]) for (const aux of [false,true]) {
    const target = relay ? control : parallel ? control || aux : control && aux;
    Object.assign(w, {control,aux});
    const before = JSON.stringify(w);
    const r = N.assess(k,w,2000), early = N.assess(k,w,1999);
    assert.equal(JSON.stringify(w), before, id);
    assert(r.correct && early.correct && !r.fault && !r.short && !r.reverse, id);
    assert.equal(r.lit, target, id);
    assert.equal(r.signal, relay && control);
    assert.equal(r.contact, relay ? control : aux);
    assert.equal(early.wait, k === 'timer' && control);
    assert.equal(early.lit, target && !early.wait);
    assert(r.hot.includes('s1') && !r.hot.includes('s2'));
    assert.equal(N.message(m,w,r)[1] === m.success, target, id);
    assert.equal(N.message(m,w,early)[1] === m.success, early.lit, id);
    states++;
  }

  // Удалить каждый провод отдельно. У параллельной ветви другая ветвь
  // может по-прежнему зажечь лампу, но исправной такая схема не считается.
  for (const pair of plan) {
    const draft = N.restore(k,clone(w));
    assert.equal(N.link(k,draft,...pair), '');
    draft.power = true;
    const r = N.assess(k,draft);
    assert(!r.correct && r.fault === 'open', id+' '+pair);
    const step = N.next(m,draft);
    assert(!step.remove);
    draft.power = false;
    assert.equal(N.link(k,draft,...step.pair), '');
    assert(N.assess(k,draft).correct);
    breaks++;
  }
  broken(m,'s1:s2','short');
  broken(m,'s1:c1 c2:s2','latent');
  broken(m,'s1:c1 c2:s2','short',true);
  broken(m,'s1:l2 s2:l1','reverse');
  broken(m,'s1:c1 c2:l2 l1:s2','polarity');
  broken(m,'s1:c1 c2:l2 l1:s2','reverse',true);
  broken(m,'s1:l1 s2:l2','bypass');
  if (relay) {
    // Число перемычек и таблица включений совпадают, но выход обходит реле.
    broken(m,'s1:c1 c2:l1 l2:s2 s1:a1 s2:a2 a3:a4','bypass',true);
    broken(m,'s1:c1 c2:a4 a3:s2 s1:a1 a2:l1 l2:s2','reverse',true);
  }
  if (!relay && !parallel) {
    const swapped = board(k,N.plan(k === 'series' || k === 'interlock' ? 'switch' : 'series'));
    assert(N.assess(k,swapped).correct, id+' эквивалентная схема');
  }
  const spare = board(k,[['s1','s2']]);
  assert(N.next(m,spare).remove);
  save.sites[id] = Object.assign(w,{done:true,advanced:true,gloves:true,cfg:N.initial()});
}

// Все черновики одного занятия восстанавливаются вместе, всегда с отключённой подачей.
const input = clone(save);
input.sites.unknown = input.sites[ids[0]];
const saved = A.readSave(input);
assert.equal(Object.keys(saved.sites).length, ids.length);
for (const id of ids) {
  const w = saved.sites[id];
  assert.deepEqual(clone(w), {...clone(save.sites[id]), power:false}, id);
  assert(N.assess(cases[id].kind,w).correct);
}
const m = cases[ids[0]], raw = clone(save.sites[ids[0]]);
const invalid = [null, {}, {...raw,placed:['c','c']}, {...raw,placed:['unknown']},
  {...raw,placed:[]}, {...raw,placed:['c','a','l','s']},
  ...[null, [null], ['s1:s2'], [['s1','s1']], [['s1','a5']], [['s1','c1','a1']],
    [['s1','c1'],['c1','s1']], [['s1','c1'],['s2','c1']], [['a1','s1'],['c1','s1'],['s1','l1']],
    Array(9).fill(['s1','s2'])].map(links => ({...raw,links}))];
for (const bad of invalid) assert.equal(N.read(m,bad), null);
assert.equal(N.restore('series',{...raw,links:[['a3','s1']]}),null);
const polluted = {...raw, extra:'<svg>', advanced:'false', gloves:1, done:'true',
  cfg:{section:0,rating:999,demand:'6',method:1,pipe:'?',joint:null,escape:1,extra:'x'}};
const result = A.readSave({...clone(save),sites:{[ids[0]]:polluted,[ids[1]]:invalid[2]}});
assert.deepEqual(Object.keys(result.sites), [ids[0]]);
const restored = result.sites[ids[0]];
assert(!restored.advanced && !restored.gloves && !restored.done && !restored.power && !('extra' in restored));
assert.deepEqual(clone(restored.cfg),clone(N.initial()));

// Независимо сверяем вид и тяжесть замечаний по всем допустимым сочетаниям.
const options = N.options();
assert.deepEqual(clone(options), {
  section:clone(S.simPower.sections),rating:[...S.simPower.ratings,0,-1],
  demand:[6,10,16,20,25,32,40],method:['B2','A2','C'],pipe:['known','unknown','smoke','spread'],
  joint:['single','two','loose'],escape:[false,true]
});
function* combinations(entries, cfg = {}) {
  if (!entries.length) return yield cfg;
  const [[key,values],...rest] = entries;
  for (const value of values) yield* combinations(rest, {...cfg,[key]:value});
}
const seen = new Set();
let unknowns = 0;
for (const cfg of combinations(Object.entries(options))) {
  const key = JSON.stringify(cfg);
  seen.add(key);
  const {section,rating,demand,method,joint,pipe,escape} = cfg;
  const r = N.review(Object.freeze(cfg)), iz = S.K.ampacity(section,1,method);
  assert.equal(r.iz, iz);
  assert(Number.isFinite(iz) && iz > 0);
  const expected = [];
  if (rating <= 0) expected.push(3);
  if (rating > iz) expected.push(demand > iz ? 3 : 2);
  if (demand > iz) expected.push(rating > 0 && rating <= iz ? 2 : 3);
  if (rating > 0 && demand > rating) expected.push(2);
  if (joint !== 'single') expected.push(joint === 'two' ? null : 3);
  if (method !== 'C' && pipe !== 'known') expected.push(pipe === 'unknown' ? null : pipe === 'smoke' && !escape ? 2 : 3);
  expected.sort((a,b) => (b || 0) - (a || 0));
  assert.deepEqual(Array.from(r.findings, x => x.severity), expected, key);
  assert(r.findings.every(x => x.text.trim()), key);
  assert.equal(r.severity, expected[0] || 0, key);
  assert.equal(r.unknown, expected.includes(null), key);
  if (r.unknown) unknowns++;
  assert.deepEqual(clone(N.read(m,{...raw,cfg}).cfg),cfg,key);
}
assert.equal(seen.size, 16128);
const check = changes => N.review({...N.initial(),...changes});
assert.equal(check({}).findings.length,0);
assert.notEqual(check({rating:0}).findings[0].text,check({rating:-1}).findings[0].text);
assert.equal(check({joint:'two'}).findings[0].severity,null);
assert.equal(check({joint:'two',pipe:'unknown'}).findings.length,2);
assert.equal(check({method:'C',pipe:'spread'}).findings.length,0);
console.log('OK · уроки',ids.length,'· вопросы',questions,'· состояния',states,'· обрывы',breaks,
  '· ошибки',faults,'· варианты линии',seen.size,'· с неопределённостью',unknowns);
