// node tools/test-sim-labels.cjs
'use strict';
const assert = require('node:assert/strict');
const S = require('./load-app.cjs')(null, [
  'core', 'svg', 'engine', 'render-panel', 'ed-lib', 'ed-core', 'ed-draw', 'product-data',
  'sim-circuit', 'sim-routing', 'sim-study', 'sim-labels', 'simulation'
]);
const M = S.simLabels, C = S.simCircuit, state = S.simulation.defaults(), w = state.free;
const tape = w.tape = M.fresh(), original = JSON.stringify(w.c);
tape.on = true;
assert(!/Ввод|Мастерская|Прихожая|Двор/.test(S.edDraw(M.display(w), {blind:true}).svg));
M.choose(tape, 2);
assert.equal(M.draft(tape).text, 'Двор');
tape.tags.QF2 = { ...M.draft(tape) };
assert.equal(M.display(w).devs[1].label, 'Двор');
assert.equal(M.check(w).missing, 4);
assert.equal(M.check(w).extra, 1);
assert.equal(JSON.stringify(w.c), original);
M.choose(tape, 2);
M.choose(tape, 0);
M.draft(tape).text = 'Верстак';
tape.tags.QF2 = { ...M.draft(tape) };
assert.equal(M.check(w).missing | M.check(w).extra, 0);
assert.deepEqual(C.clone(S.simulation.readSave(C.clone(state)).free.tape), C.clone(tape));
const bad = C.clone(state);
bad.free.tape.tags.QF1 = { text:'<img>',mask:7 };
bad.free.tape.tags.QF3 = { text:'двор',mask:-1 };
assert.equal(Object.keys(S.simulation.readSave(bad).free.tape.tags).length, 1);
C.act(w.c, 'toggle', 'QF1');
assert.equal(C.act(w.c, 'link', 'S2', 'QF2'), '');
assert.equal(M.check(w).extra, 2);
assert.equal(M.check(w).actual.length, 0);
assert.equal(M.check(w).possible.length, 2);
assert.equal(C.act(w.c, 'core', 'H1', 'N'), '');
assert.equal(M.check(w).blocked.join(), 'H1');
assert.equal(M.check(w).isolated.join(), 'H1,H2');
assert.equal(C.act(w.c, 'core', 'H1', 'N'), '');
for(let i=0;i<30;i++){
  const prior = C.read(w.c).links;
  assert(M.shuffle(w,prior));
  const next = C.read(w.c);
  assert.notDeepEqual(prior,next.links);
  assert.equal(next.lights.filter(l=>l.on).length,3);
  assert.equal(new Set(next.lights.map(l=>l.breaker)).size,3);
  assert.equal(Object.keys(w.tape.tags).length,0);
  assert(C.restore(C.clone(w.c)));
}
console.log('OK · скрытые назначения, чертёж, свои наклейки, копия, сверка и 30 смен разводки');
