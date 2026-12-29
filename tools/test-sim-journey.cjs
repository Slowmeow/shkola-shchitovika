// node tools/test-sim-journey.cjs
// Данные, переходы и обработчики без браузера. Координаты и внешний вид проверяются отдельно.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const files = [...read('app.html').matchAll(/<script src="js\/([\w-]+)\.js"><\/script>/g)]
  .map(m => m[1]).filter(x => x !== 'app' && x !== 'ai');
const S = require('./load-app.cjs')(root, files);
const L = S.simLessons, Y = S.simJourney, J = S.simField, V = S.simJobUI, W = S.simPower;
const M = S.simManual, A = S.simulation;
const clone = x => JSON.parse(JSON.stringify(x));
const reload = state => A.readSave(clone(state));
const fresh = () => A.defaults().free;
const ids = Object.keys(S.lessonIndex), routes = new Set(), pictures = new Set();
assert.equal(ids.length, 127);
assert.equal(typeof S.simWorld.mount, 'function');
let state = A.defaults();
const free = clone(state.free), menu = Y.menu(state);
const launch = key => {
  const w = fresh();
  J.prepare(w, key);
  assert(Object.hasOwn(J.rooms, w.field.room));
  return w;
};

// load-app не предоставляет наблюдателей размера. Загружаем тот же обработчик планшета
// с минимальными узлами для click и input. Данные и значки взяты из загруженного приложения.
const api = { ...S };
vm.runInNewContext(read('js/sim-world.js'), {
  window: { SHK: api }, AbortController, ResizeObserver: class { observe() {} disconnect() {} },
  document: { activeElement: null }
}, { filename: 'sim-world.js' });
function tablet(id, progress) {
  const level = S.simLevels[id], events = {}, nodes = new Map();
  let saved, exited = false;
  const host = {
    addEventListener(name, fn) { events[name] = fn; },
    querySelector(sel) {
      if (sel === '.sl-number input' && level.kind !== 'number') return null;
      if (!nodes.has(sel)) nodes.set(sel, {
        dataset: {}, classList: { toggle() {} }, addEventListener() {}, setAttribute() {}, focus() {},
        getBoundingClientRect: () => ({ top: 0, bottom: 300, height: 300 })
      });
      return nodes.get(sel);
    },
    replaceChildren() {}, contains() { return false; }
  };
  const dispose = api.simWorld.mount(host, id, {
    progress, save: data => { saved = clone(data); }, exit: () => { exited = true; }
  });
  const click = (sl, n) => {
    if (sl === 'item' || sl === 'slot') {
      const attr = 'data-' + sl + '="' + n + '"';
      assert(host.querySelector('.sl-board').innerHTML.includes(attr), id + ' · недоступно ' + attr);
    }
    const node = { dataset: { sl, slot: n, item: n } };
    events.click({ target: { closest: sel => (sel === '[data-sl]' ? sl !== 'back' : sl === 'back') ? node : null },
      preventDefault() {}, stopPropagation() {} });
  };
  const answer = value => {
    const target = host.querySelector('.sl-number input');
    target.value = value;
    events.input({ target });
  };
  return {
    html: host.innerHTML, click, answer, dispose, saved: () => saved,
    back() { click('back'); assert(exited); },
    solved: () => !host.querySelector('.sl-result').hidden
  };
}

const levels = Object.keys(S.simLevels);
assert.equal(levels.length, 100);
for (const id of ids) {
  const route = Y.route(id), link = L.entry(id);
  assert(route && !routes.has(route), id);
  routes.add(route);
  for (const [html,to] of [[link, route],[menu, 'site.'+id]]) {
    assert(html.includes('href="#' + to + '"') && html.includes('data-go="' + to + '"'), id);
  }
  assert.equal((link.match(/<a\b/g) || []).length, 1, id);
  assert(link.includes('Войти в мир'), id);
  const a = S.simAtlas(id), figure = Y.figure(id);
  assert(a?.art && a.note && figure.includes(a.art) && figure.includes(S.esc(a.note)), id);
  assert.match(a.art, /^<svg\b/);
  assert.doesNotMatch(figure, /NaN|undefined|<script/);
  pictures.add(a.art.slice(a.art.indexOf('>') + 1));
  let view;
  if (route.startsWith('sim.world-')) {
    const level = S.simLevels[id];
    assert.equal(route, 'sim.world-' + id);
    assert(Object.hasOwn(J.rooms, level.room), id);
    const count = (level.take || level.steps || level.pairs).length;
    const t = tablet(id);
    view = t.html;
    t.click('main');
    assert(!t.saved().done && !t.solved(), id + ' · пустой ответ');
    for (let i = 0; i < count; i++) {
      t.click('item', i);
      if (['number', 'match'].includes(level.kind)) t.click('slot', i);
    }
    if (level.kind === 'number') {
      t.answer(String(level.answer + 1000));
      t.click('main');
      assert(!t.saved().done, id + ' · неверное число');
      t.answer(String(level.answer).replace('.', ','));
    }
    assert(!t.saved().done);
    t.click('main');
    assert(t.saved().done && t.solved(), id);
    t.back();
    t.click('main');
    assert(!t.solved() && t.saved().done && t.saved().best, id + ' · повтор');
    state.worlds[id] = t.saved();
    t.dispose();
  } else if (route.startsWith('sim.job-')) {
    const key = route.slice('sim.job-'.length), w = launch(key);
    assert.equal(J.tasks[key].lesson, id);
    view = V.goal(w, key, false);
  } else {
    assert.equal(route, 'sim.' + id);
    const w = fresh(), t = L.start(id);
    assert(L.prepare(t, w));
    view = L.lesson(t, w);
  }
  assert(view.includes('href="#lesson.' + id + '"'), id + ' · обратно');
  assert(view.includes(a.art) && view.includes(S.esc(a.note)), id + ' · объяснение');
}
assert.equal(pictures.size, ids.length);
for (const bad of ['__proto__', 'constructor', 'unknown', '']) {
  assert.equal(L.entry(bad), '');
  assert.equal(Y.route(bad), '');
}
assert(V.menu(state).includes('#sim.job-project'));

// Для каждой комнаты своя схема, поза камеры и подключённый прибор.
for (const [i, room] of Object.keys(J.rooms).entries()) {
  const w = state.studios[room] = fresh();
  J.ensure(w).room = room;
  const id = W.items[i].id;
  assert.equal(J.plug(w, 'X' + (i + 1), id), '');
  w.power.on[id] = true;
  W.tick(w, i + 1);
  w.camera = { eye: [i, 1, 2], quaternion: [0, 0, 0, 1], active: 'bench' };
  assert.equal(J.scene(w).active.join(), id);
}
const studios = clone(state.studios), worlds = clone(state.worlds);
state = reload(state);
assert.deepEqual(clone(state.worlds), worlds);
assert.deepEqual(clone(state.studios), studios);
for (const id of levels) {
  const t = tablet(id, state.worlds[id]);
  assert(!t.solved());
  t.click('main');
  assert(t.saved().done && t.saved().best && !t.solved(), id + ' · предыдущее решение');
  t.dispose();
}
assert(Y.menu(state).includes('100 из 127'));

// Случайная строка в полях черновика не становится ответом или разметкой планшета.
for (const id of levels) {
  const fake = { slots: [0, 0, 999], answer: '<img>', checked: true, done: true, best: { checked: true } };
  assert(!S.simWorld.restore(id, fake).done, id);
  assert.deepEqual(clone(S.simWorld.restore(id, state.worlds[id])), worlds[id]);
  const t = tablet(id, fake);
  assert(!t.solved() && !t.html.includes('<img>'));
  t.click('main');
  assert(!t.saved().done && !t.saved().best);
  t.dispose();
}

// Жест проверки удержания обрабатывается в sim-station до изменения самого провода.
const passed = (w, id) => J.goals(w, id).every(g => g.ok);
function gesture(w, tool, target, g = {}) {
  const f = w.field;
  f.tool = tool;
  if (target === 'end' && f.seat && ['hand', 'pliers', 'longnose'].includes(tool) &&
    f.turns === M.maxTurn && Math.hypot(g.dx, g.dy) >= 5) {
    assert(M.act(w, target, g), 'Затянутая жила не должна выходить');
    f.retained = true;
  } else {
    assert.equal(M.act(w, target, g), '');
    if (f.turns !== M.maxTurn) f.retained = false;
  }
}
{
  state.jobId = 'terminal';
  let w = state.jobs.terminal = launch('terminal');
  const drag = { dx: -42, dy: 80 };
  gesture(w, 'cutters', 'wire', { mark: .63 });
  gesture(w, 'stripper', 'end', drag);
  gesture(w, 'hand', 'hole-QF2', drag);
  gesture(w, 'driver', 'screw-QF2', { turn: M.maxTurn });
  gesture(w, 'hand', 'end', drag);
  assert(!passed(w, 'terminal'));
  gesture(w, 'driver', 'screw-QF2', { turn: -Math.PI });
  gesture(w, 'hand', 'end', drag);
  gesture(w, 'hand', 'hole-QF3', drag);
  gesture(w, 'driver', 'screw-QF3', { turn: Math.PI });
  state = reload(state);
  w = state.jobs.terminal;
  assert.equal(w.field.turns, Math.PI);
  assert(!passed(w, 'terminal'));
  gesture(w, 'driver', 'screw-QF3', { turn: Math.PI });
  assert(!passed(w, 'terminal'));
  gesture(w, 'pliers', 'end', drag);
  w.field.done = passed(w, 'terminal');
  assert(w.field.done);
  state = reload(state);
  assert(state.jobs.terminal.field.retained && passed(state.jobs.terminal, 'terminal'));
  assert(!passed(launch('terminal'), 'terminal'));
}

// Пятнадцать различных пар, по одному заданию в ваттах и в амперах.
// Проверяем все начальные позиции. В одном полном прохождении продлеваем
// проект после каждого блока из трёх и сохраняемся до и после проверки.
const expected = new Set();
for (const [i, item] of W.items.entries()) for (const other of W.items.slice(i + 1)) {
  for (const mode of ['sum', 'current']) expected.add(mode + ':' + [item.id, other.id].sort().join());
}
assert.equal(Y.total, 30);
function power(w, pair) {
  for (const socket of J.sockets) {
    const old = w.power.plugs[socket];
    if (old) assert.equal(J.plug(w, socket, old), '');
  }
  for (const [i, item] of pair.entries()) {
    assert.equal(J.plug(w, J.sockets[i], item.id), '');
    w.power.on[item.id] = true;
  }
  const r = W.tick(w, 60);
  assert(r.breakers.every(b => !b.tripped && b.amps <= b.rating));
  assert.equal(J.scene(w).active.length, 2);
}
state.jobId = 'project';
for (let seed = 0; seed < Y.total; seed++) {
  let w = state.jobs.project = launch('project');
  const seen = new Set();
  assert.equal(w.field.room, 'kitchen');
  assert.equal(w.field.round.length, 3);
  assert(!w.field.done && !Y.next(w));
  w.field.round.start = seed;
  for (let index = 0; index < Y.total; index++) {
    const q = Y.round(w.field), task = Y.task(w, 'project');
    const key = q.mode + ':' + q.pair.map(x => x.id).sort().join();
    assert(expected.has(key) && !seen.has(key), key);
    seen.add(key);
    assert.equal(w.field.round.index, index);
    assert.equal(w.field.round.passed, index);
    assert(!w.field.answer && !w.field.done && !J.scene(w).active.length);
    assert.equal(task.question.join(), q.pair.map(x => x.id).join());
    power(w, q.pair);
    const watts = q.pair.reduce((sum, p) => sum + p.w, 0);
    const answer = q.mode === 'sum' ? watts : watts / S.K.U1;
    assert.equal(q.answer, answer);
    w.field.answer = '0';
    assert(!passed(w, 'project') && !Y.next(w));
    w.field.answer = answer.toFixed(2).replace('.', ',');
    if (!seed) {
      w.power.grouped = true;
      assert(!passed(w, 'project'));
      w.power.grouped = false;
      const third = W.items.find(x => !task.question.includes(x.id));
      assert.equal(J.plug(w, 'X3', third.id), '');
      w.power.on[third.id] = true;
      assert(!passed(w, 'project'));
      w.power.on[third.id] = false;
      state = reload(state);
      w = state.jobs.project;
      assert.equal(Y.task(w, 'project').name, task.name);
      assert(!V.goal(w, 'project', false).includes('sj-outcome'));
    }
    w.field.done = passed(w, 'project');
    assert(w.field.done, key);
    w.field.round.passed = index + 1;
    if (!seed) {
      state = reload(state);
      w = state.jobs.project;
      assert.equal(w.field.round.passed, index + 1);
      assert(w.field.done && passed(w, 'project'));
      assert(V.goal(w, 'project', true).includes('sj-outcome'));
      assert.equal(V.menu(state).includes('Проект кухни ✓'), index + 1 === w.field.round.length);
    }
    const t = w.field.round;
    if (index + 1 === t.length && t.length < Y.total) {
      assert(!Y.next(w));
      assert(Y.series(w.field).includes('more-stages'));
      t.length = Math.min(Y.total, t.length + 3);
      if (!seed) {
        state = reload(state);
        w = state.jobs.project;
        assert(V.goal(w, 'project', true).includes('next-stage'));
        assert(!Y.completed('project', w.field));
        assert(!V.menu(state).includes('Проект кухни ✓'));
      }
    }
    assert.equal(Y.next(w), index + 1 < Y.total);
  }
  assert.equal(seen.size, expected.size);
  assert(!Y.series(w.field).includes('more-stages'));
  assert(!V.goal(w, 'project', true).includes('next-stage'));
}
state = reload(state);
assert.equal(state.jobs.project.field.round.passed, 30);
assert.equal(state.jobs.project.field.round.length, 30);
assert.deepEqual(clone(state.free), free);
assert.deepEqual(clone(state.studios), studios);
assert.deepEqual(clone(state.worlds), worlds);
const retry = launch('project');
assert.equal(retry.field.round.passed, 0);
assert(!retry.field.done && !passed(retry, 'project'));
const first = Y.task(retry, 'project').question.join();
retry.field.round.length += 3;
assert.equal(Y.task(retry, 'project').question.join(), first);
assert(!Y.next(retry));

// Проверки загрузки старых данных и неверных записей.
{
  const old = clone(A.defaults());
  delete old.worlds;
  delete old.studios;
  assert.deepEqual(clone(reload(old).worlds), {});
  assert.deepEqual(clone(reload(old).studios), {});
  const bad = clone(state);
  bad.worlds.unknown = { done: true };
  bad.studios.unknown = { c: {} };
  bad.worlds[levels[0]] = { slots: ['a'.repeat(12001)] };
  const cleared = reload(bad);
  assert(!cleared.worlds.unknown && !cleared.studios.unknown);
  const cleanLevel = cleared.worlds[levels[0]];
  assert(!cleanLevel || (!cleanLevel.done && JSON.stringify(cleanLevel).length < 12000));
  const damaged = clone(state);
  damaged.jobs.terminal.field.turns = 0;
  damaged.jobs.terminal.field.done = false;
  damaged.studios.kitchen.field.room = 'shop';
  Object.assign(damaged.studios.shop.field, { cut: .5341, stripped: false, attached: true, crimped: true });
  damaged.worlds[levels[1]] = { done: true, extra: '<img>' };
  damaged.studios.living.camera.eye[0] = 900;
  const fixed = reload(damaged);
  assert(!fixed.jobs.terminal.field.retained && !passed(fixed.jobs.terminal, 'terminal'));
  assert.equal(fixed.studios.living.camera, null);
  assert.equal(fixed.studios.kitchen.field.room, 'kitchen');
  assert.equal(fixed.studios.shop.field.cut, .53);
  assert(!fixed.studios.shop.field.attached && !fixed.studios.shop.field.crimped);
  assert(!fixed.worlds[levels[1]]?.done && !fixed.worlds[levels[1]]?.extra);
  for (const change of [s => { s.studios.kitchen.c.P.devs[0].In = 999; },
    s => { delete s.studios.living.field; }, s => { s.studios.shop.field = []; },
    s => { s.jobs.project.field.done = false; }, s => { s.jobs.project.field.round = null; },
    s => { s.studios.shop.power.plugs.X1 = '<img>'; }, s => { delete s.jobs.project.field; }]) {
    const invalid = clone(state);
    change(invalid);
    assert.throws(() => reload(invalid));
  }
  for (const mod of [{ start: -1 }, { length: 31 }, { index: 30 }, { passed: 3 }]) {
    const f = { done: true };
    Y.restore(f, { ...state.jobs.project.field.round, ...mod });
    assert(!f.round);
  }
  const skipped = clone(state);
  skipped.jobs.project.field.round = { start: 4, length: 3, index: 0, passed: 0 };
  assert(!Y.next(skipped.jobs.project));
  assert.throws(() => reload(skipped));
}
console.log('OK · 127 переходов и иллюстраций · 100 планшетов · QF3 · проект 3–30 · 900 этапов · 3 комнаты · сохранение и повтор');
