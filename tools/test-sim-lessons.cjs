// node tools/test-sim-lessons.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'app.html'), 'utf8');
const files = [...page.matchAll(/<script src="js\/([\w-]+)\.js"><\/script>/g)].map(m => m[1]);
assert(files.indexOf('sim-lessons') > files.indexOf('sim-circuit'));
assert(files.indexOf('simulation') > files.indexOf('sim-lessons'));
const S = require('./load-app.cjs')(root, files.filter(f => f !== 'app' && f !== 'ai'));
const L = S.simLessons, C = S.simCircuit, R = S.simRouting;
const clone = x => JSON.parse(JSON.stringify(x));
const run = {
  switches: [['toggle', 'S1']],
  mcb: [['toggle', 'QF2']],
  input: [['toggle', 'QF1']],
  'series-parallel': [['toggle', 'S3']],
  danger: [['toggle', 'QF1']],
  touch: [['toggle', 'QF1']],
  cables: [['route', 'section'], ['route', 'five']],
  laying: [['route', 'half'], ['route', 'end'], ['route', 'remove']],
  din: [['case', 8]],
  layout: [['bus', 'PE', { zone: 'right' }], ['bus', 'PE', { n: 8 }]],
  busbars: [['bus', 'N1', { n: 3 }]],
  connections: [['link', 'S2', 'QF2']],
  faults: [['toggle', 'QF1'], ['link', 'S2', 'QF3'], ['toggle', 'QF1']],
  'old-panel': [['toggle', 'QF4']],
  estimate: [['reserve', 1]]
};
const answers = {
  switches: 1, mcb: 0, input: 2, 'series-parallel': 0, danger: 1, touch: 1,
  cables: 0, laying: 2, din: 1, layout: 0, busbars: 1, connections: 2,
  faults: 1, 'old-panel': 2, estimate: 0
};
assert.equal(L.ids.length, Object.keys(run).length);
const five = S.products.find(x => x.kind === 'cable' && Number(Object.fromEntries(x.spec)['Жил']) === 5);
assert(five);
function route(w, key) {
  if (key === 'section') w.tab = 'section';
  if (key === 'five') w.cable = five.brand + '|' + five.art;
  if (key === 'half') w.progress = 0.5;
  if (key === 'end') w.progress = 1;
  if (key === 'remove') w.detached = true;
  assert(R.valid(w));
}
const progress = {}, menu = L.menu(progress);
for (const id of L.ids) {
  const d = L.get(id);
  assert.equal(d.title, S.lessonIndex[id].title);
  assert(L.entry(id).includes('data-go="sim.' + id + '"'));
  assert(menu.includes('href="#sim.' + id + '"'));
  const state = S.simulation.defaults();
  state.learning = true;
  state.lab = S.simulation.defaults().free;
  state.learn = L.start(id);
  const free = JSON.stringify(state.free);
  let t = state.learn, work = state.lab;
  const render = panel => {
    const html = L.lesson(t, work, panel);
    assert(html.includes('data-go="lesson.' + id + '"'));
    assert(!html.includes('undefined'));
    assert((html.match(/sim-learn-main/g) || []).length <= 1);
    return html;
  };
  const checkSave = () => {
    Object.assign(state, { learn: t, lab: work, progress: { ...progress, [id]: t.step } });
    const copy = S.simulation.readSave(clone(state));
    assert.equal(copy.progress[id], t.step);
    assert.equal(copy.learn.step, t.step);
    assert.equal(copy.learn.tried, t.tried);
    assert.equal(copy.learn.won, t.won);
    assert.equal(copy.learn.id, id);
    assert(copy.learning && !copy.practice && !copy.task);
    assert.equal(JSON.stringify(state.free), free);
    t = copy.learn;
    work = copy.lab;
  };
  assert(L.prepare(t, work));
  assert.equal(t.step, 0);
  assert(render().includes('Найди'));
  assert(!L.evaluate(t, work, 'inspect', 'unknown'));
  assert(!L.evaluate(t, work, 'learn-next'));
  assert(L.evaluate(t, work, 'inspect', d.target));
  assert.equal(t.step, 1);
  assert(render().includes('Изучи'));
  assert(!L.evaluate(t, work, 'learn-check', String(answers[id])));
  assert(L.evaluate(t, work, 'learn-next'));
  assert.equal(t.step, 2);
  assert(render().includes('Выполни'));
  assert(render().includes('sim-learn-main'));
  if (d.panel) assert(!render(d.panel).includes('sim-learn-main'));
  assert(!L.evaluate(t, work, 'learn-check', String(answers[id])));
  checkSave();
  const steps = run[id];
  steps.forEach(([op, a, b], i) => {
    if (op === 'route') route(work.routing, a);
    else {
      if (op !== 'toggle') assert(!work.c.on.QF1);
      assert.equal(C.act(work.c, op, a, b), '');
    }
    assert.equal(L.evaluate(t, work, op, a), i === steps.length - 1, id + ' · ' + op);
    if (i < steps.length - 1) assert.equal(t.step, 2);
  });
  assert.equal(t.step, 3);
  assert(render().includes('Проверь'));
  assert.equal((render().match(/data-act="learn-check"/g) || []).length, d.choices.length);
  assert(!L.evaluate(t, work, 'learn-check', '-1'));
  assert(L.evaluate(t, work, 'learn-check', String((answers[id] + 1) % d.choices.length)));
  assert(t.miss && !t.won);
  assert.equal(t.tried, 1);
  checkSave();
  assert(t.miss);
  assert(L.evaluate(t, work, 'learn-check', String(answers[id])));
  assert.equal(t.step, 4);
  assert(t.won && !t.miss);
  assert(!L.evaluate(t, work, 'learn-next'));
  assert(render().includes('data-act="learn-repeat"'));
  assert(render().includes('data-act="learn-list"'));
  checkSave();
  progress[id] = 4;
  assert.equal(JSON.stringify(state.free), free);
}
assert.equal((L.menu(progress).match(/✓/g) || []).length, L.ids.length);
for (const id of ['__proto__', 'constructor', 'unknown', '', null]) {
  assert.equal(L.get(id), null);
  assert.equal(L.entry(id), '');
  assert.equal(L.start(id), null);
}
for (const t of [{}, null, { id: 'mcb', step: -1 }, { id: 'mcb', step: 5, tried: 0 }, { id: 'mcb', step: 2, tried: -1 }]) {
  assert.equal(L.restore(t), null);
}
{
  const t = L.start('input'), work = S.simulation.defaults().free;
  assert(L.evaluate(t, work, 'learn-find', 'QF1'));
  assert(L.evaluate(t, work, 'learn-next'));
  C.act(work.c, 'toggle', 'QF1');
  assert(L.evaluate(t, work, 'toggle', 'QF1'));
  C.act(work.c, 'toggle', 'QF1');
  assert(L.evaluate(t, work, 'toggle', 'QF1'));
  assert.equal(t.step, 2, 'Изменив состояние до ответа, пользователь возвращается к действию');
}
console.log('OK ·', L.ids.length, 'уроков × четыре этапа, ответы, прогресс, сохранения и возврат к теории');
