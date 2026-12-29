// node tools/test-sim-practicum.cjs
// Проверка данных, расчёта и разметки в Node. Нажатия и геометрия требуют браузера.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'app.html'), 'utf8');
const files = [...page.matchAll(/<script src="js\/([\w-]+)\.js"><\/script>/g)].map(m => m[1]);
const S = require('./load-app.cjs')(root, files.filter(f => f !== 'app' && f !== 'ai'));
const M = S.simulation, J = S.simField, V = S.simJobUI, W = S.simPower, C = S.simCircuit;
const clone = v => JSON.parse(JSON.stringify(v));
const ids = ['tea', 'sum', 'winter', 'trip', 'heat', 'wire', 'rating', 'open', 'cut', 'ends', 'move'];
assert.deepEqual(Object.keys(J.tasks).sort(), [...ids,'terminal','project'].sort());
const tools = J.tools.map(t => t.id);
assert.equal(new Set(tools).size, tools.length);
assert(tools.length >= 36);
for (const t of S.gear.filter(t => ['tools', 'instr'].includes(t.cat))) assert(J.tool(t.id), t.name);
for (const [q, id] of [['кусачки', 'cutters'], ['отвертка', 'driver'], ['ТОКОВЫЕ', 'clamps'], ['обжим', 'crimper'],
  ['зачистка', 'stripper'], ['термометр', 'pyro'], ['мультиметр', 'meter'], ['рулетка', 'tape']]) {
  assert(J.search(q).some(t => t.id === id), q);
}
for (const cat of ['instr', 'tools']) assert.equal(J.search('', cat).length, J.tools.filter(t => t.cat === cat).length);

let state = M.defaults(), w, id;
const original = clone(state.free);
const flags = () => J.goals(w, id).map(g => +g.ok).join('');
const complete = () => J.goals(w, id).every(g => g.ok);
const observe = () => J.observe(w, W.read(w));
const tick = dt => { observe(); J.observe(w, W.tick(w, dt)); };
const act = (...args) => { assert.equal(C.act(w.c, ...args), '', args.join(' ')); observe(); };
function save() {
  const prior = clone({ c: w.c.on, field: w.field, power: w.power, camera: w.camera, result: W.read(w) });
  const criteria = flags();
  state = M.readSave(clone(state));
  assert.equal(state.jobId, id);
  w = state.jobs[id];
  assert.deepEqual(clone({ c: w.c.on, field: w.field, power: w.power, camera: w.camera, result: W.read(w) }), prior);
  assert.equal(flags(), criteria);
  assert.deepEqual(clone(state.free), original);
}
// Вердикт и действия, которыми управляет замыкание simulation.js.
function verify(expected) {
  w.field.attempts++;
  w.field.done = complete();
  assert.equal(w.field.done, expected, id + ' · ' + flags());
  const html = V.goal(w, id, true);
  assert(html.includes('sj-results'));
  assert.equal(html.includes(J.tasks[id].result), expected);
  assert.equal(html.includes('data-act="verify-work"'), !expected);
}
function connect(device, socket) {
  assert.equal(J.plug(w, socket, device), '');
  assert.equal(w.power.on[device], false);
  w.power.on[device] = true;
  observe();
}
function edit(fn) {
  if (w.c.on.QF1) act('toggle', 'QF1');
  fn();
  act('toggle', 'QF1');
}
function tool(key) { assert(J.tool(key), key); w.field.tool = key; }
function measure(key, socket) { tool(key); assert.equal(J.measure(w, socket), ''); }
function sample(key, ok = true) {
  tool(key);
  const old = clone(w.c);
  assert.equal(J.sample(w) === '', ok, key);
  assert.deepEqual(clone(w.c), old);
}

const runs = {
  tea() {
    connect('kettle', 'X1');
    assert(J.plug(w, 'X1', 'lamp'));
    assert(J.plug(w, 'X2', 'kettle'));
    assert.equal(J.fitting(w, 'kettle'), 'X1');
    act('toggle', 'S2');
    assert.equal(flags(), '110');
    save();
    act('toggle', 'S2');
    assert.equal(J.plug(w, 'X1', 'kettle'), '');
    assert(!w.power.on.kettle && !complete());
    connect('kettle', 'X2');
  },
  sum() {
    connect('kettle', 'X1'); connect('toaster', 'X2');
    w.field.answer = '13,91';
    measure('clamps', 'X1');
    assert.equal(flags(), '100');
    edit(() => { w.power.grouped = true; });
    measure('meter', 'X2');
    assert.equal(flags(), '110');
    measure('clamps', 'X3');
    w.field.answer = '13,2';
    assert.equal(flags(), '011');
    save();
    w.field.answer = '13.91';
  },
  winter() {
    connect('heater', 'X1'); connect('kettle', 'X3');
    assert.equal(flags(), '100');
    edit(() => { w.power.grouped = false; act('rating', 'QF1', 16); });
    assert.equal(flags(), '110');
    save();
    edit(() => act('rating', 'QF1', 25));
  },
  trip() {
    // Уже сработавший QF4 от утюга не подтверждает опыт с парой на QF2.
    edit(() => { w.power.grouped = false; act('rating', 'QF4', 6); });
    connect('iron', 'X3');
    tick(600);
    assert(W.read(w).breakers[3].tripped);
    assert.equal(J.plug(w, 'X3', 'iron'), '');
    edit(() => { w.power.grouped = true; });
    connect('heater', 'X1'); connect('kettle', 'X2');
    assert.equal(flags(), '101', 'Отключение другой группы ошибочно засчитано');
    W.resetTrip(w, 'QF4');
    act('toggle', 'QF4');
    tick(1);
    assert(!complete());
    save();
    const t = W.read(w).breakers[1].tripIn;
    assert(t > 0);
    tick(t + 1);
    assert(!w.c.on.QF2 && w.c.on.QF1);
    assert(W.read(w).breakers[1].tripped);
    assert.equal(C.read(w.c).lights.map(l => +l.on).join(''), '011');
  },
  heat() {
    w.power.on.heater = w.power.on.kettle = true;
    measure('pyro', 'X1');
    assert(!complete());
    tick(10);
    measure('pyro', 'X1');
    assert.equal(flags(), '100');
    save();
    edit(() => act('section', 'S1', 2.5));
    // Остаточное тепло есть, но с новым сечением время ещё не шло.
    assert(W.read(w).sockets[0].temp > 30.01);
    measure('pyro', 'X1');
    assert.equal(flags(), '100', 'Остаточное тепло ошибочно засчитано как второй опыт');
    tick(10);
    measure('pyro', 'X1');
    assert.equal(flags(), '110');
    edit(() => { w.power.grouped = false; });
  },
  wire() {
    assert(!w.c.on.QF1 && !W.read(w).sockets[1].breaker);
    connect('lamp', 'X2');
    tool('driver');
    act('link', 'S2', 'QF4');
    J.log(w, 'link.S2.QF4');
    assert(!complete());
    save();
    act('toggle', 'QF1');
    assert.equal(W.read(w).sockets[1].watts, 60);
  },
  rating() {
    connect('iron', 'X1'); connect('toaster', 'X2');
    w.field.answer = '12,17';
    edit(() => { act('section', 'S1', 2.5); act('rating', 'QF2', 20); });
    assert.equal(flags(), '110');
    save();
    edit(() => act('rating', 'QF2', 16));
  },
  open() {
    assert(!W.read(w).sockets[2].running && W.read(w).sockets[2].phase);
    tool('drill');
    assert(J.measure(w, 'X3'));
    measure('meter', 'X1');
    act('toggle', 'QF1');
    assert.equal(flags(), '01');
    act('toggle', 'QF1');
    measure('meter', 'X3');
    assert.match(w.field.memo, /разрыв N/);
    assert.equal(flags(), '10');
    save();
    act('toggle', 'QF1');
  },
  cut() {
    sample('drill', false);
    sample('tape');
    w.field.mark = 0.65;
    sample('pencil'); sample('cutters');
    assert.equal(flags(), '10');
    assert(!w.field.measure);
    save();
    sample('tape');
    assert.match(w.field.memo, /65 см/);
  },
  ends() {
    sample('crimper', false); sample('hand', false);
    w.field.mark = 0.45;
    sample('shears'); sample('stripper'); sample('stripper', false);
    sample('crimper', false); sample('pliers');
    assert.equal(flags(), '1110');
    save();
    sample('crimper');
    assert(J.scene(w).crimped);
  },
  move() {
    const scene = J.scene(w), base = S.simAppliances.defaults(scene.room);
    assert.equal(S.simAppliances.place(scene, 'heater', ...base.lamp), null);
    w.field.held = 'heater';
    save();
    const pos = S.simAppliances.place(J.scene(w), 'heater', -1.92, 3.75);
    assert(pos && Math.hypot(pos[0] - base.heater[0], pos[1] - base.heater[1]) > 0.03);
    w.field.held = '';
    w.field.positions.heater = pos;
    J.log(w, 'move.heater');
    connect('heater', 'X1'); connect('lamp', 'X3');
    w.field.answer = '206';
    assert.equal(flags(), '110');
    save();
    w.field.answer = '2060';
  }
};

for (id of ids) {
  const task = J.tasks[id];
  assert(S.lessonIndex[task.lesson], task.lesson);
  assert(V.entry(task.lesson).includes('#sim.job-' + id));
  assert(V.menu(state).includes('#sim.job-' + id));
  state.jobId = id;
  w = state.jobs[id] = M.defaults().free;
  J.prepare(w, id);
  w.camera = { eye: [1, 1, 1], quaternion: [0, 0, 0, 1], active: 'bench' };
  const f = w.field;
  assert.equal(f.room, task.room);
  assert.equal(f.done, false);
  assert.equal(f.attempts, 0);
  assert(V.goal(w, id, false).includes('#lesson.' + task.lesson));
  assert(!V.goal(w, id, false).includes('sj-results'));
  assert(!V.goal(w, id, false).includes(task.result));
  const all = V.bag(w, '', '');
  for (const key of tools) assert(all.includes('data-id="' + key + '"'), id + ' без ' + key);
  assert(V.list(w, 'несуществующий инструмент', '').includes('clear-tools'));
  for (const tab of ['line', 'plug', 'sample', 'heat']) {
    f.tab = tab;
    const html = V.render(w, false, k => k, false, id);
    assert(html.includes('sj-toolrow'));
    assert(fs.readFileSync(path.join(root,'js/simulation.js'),'utf8').includes("action('bag','','tool'"));
    assert(html.includes(task.name));
  }
  f.tab = task.tab || 'plug';
  if (task.input) f.answer = 'неверно';
  verify(false);
  assert(V.menu(state).includes(task.name + ' · продолжить'));
  save();
  runs[id]();
  assert(complete(), id + ' · ' + flags());
  assert(!w.field.done, 'Без явной проверки зачёта быть не должно');
  verify(true);
  save();
  assert.equal(w.field.attempts, 2);
  assert(V.menu(state).includes(task.name + ' ✓'));
  const retry = M.defaults().free;
  J.prepare(retry, id);
  assert(!retry.field.done && !J.goals(retry, id).every(g => g.ok));
  assert(state.jobs[id].field.done);
}
assert(ids.every(k => state.jobs[k].field.done));
assert.deepEqual(clone(state.free), original);
const bad = clone(state);
bad.jobs.tea.power.plugs.X1 = '<img>';
assert.throws(() => M.readSave(bad));
const incomplete = clone(state);
delete incomplete.jobs.trip.field;
assert.throws(() => M.readSave(incomplete), /учебную копию/);
assert(V.menu(state).includes(J.tasks.trip.name + ' ✓'));
assert(state.jobs.tea.field.done);
console.log('OK · практикум · ' + ids.length + ' заданий, ' + tools.length + ' инструментов, отказы, проверка, сохранение, повтор, возврат к урокам');
