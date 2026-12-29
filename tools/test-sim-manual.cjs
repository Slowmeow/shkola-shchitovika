// node tools/test-sim-manual.cjs
// Действия над автономной заготовкой. Экранные координаты и хват проверяются отдельно.
'use strict';
const assert = require('node:assert/strict');
const S = require('./load-app.cjs')(null, ['core', 'svg', 'data-formulas', 'engine', 'render-panel',
  'ed-lib', 'ed-core', 'product-data', 'tts', 'gear', 'gear-data',
  'sim-circuit', 'sim-power', 'sim-practicum', 'sim-manual']);
const J = S.simField, M = S.simManual, C = S.simCircuit;
const used = new Set(), clone = x => JSON.parse(JSON.stringify(x));
const fresh = (task = 'ends') => {
  const w = { c: C.create() };
  J.prepare(w, task);
  M.ensure(w);
  return w;
};
function use(w, tool, target, g = {}, fail = false) {
  assert(J.tool(tool), tool);
  w.field.tool = tool;
  const before = clone(w);
  const error = M.act(w, target, g);
  if (fail) {
    assert.equal(typeof error, 'string');
    assert(error.length > 0, tool + ' на ' + target + ' не должен сработать');
    assert.deepEqual(clone(w), before, 'При отказе изменились данные');
  } else {
    assert.equal(error, '', tool + ' на ' + target + ' · ' + error);
    assert(w.field.memo && w.field.memo.length <= 110);
    assert.deepEqual(clone(w.c), before.c, 'Затронута схема щита');
    assert.deepEqual(clone(w.power), before.power, 'Изменилось питание комнаты');
    if (!target.startsWith('X')) used.add(tool);
  }
  return error;
}
const reject = (w, tool, target, g) => use(w, tool, target, g, true);
const goals = (w, id) => J.goals(w, id).map(g => +g.ok).join('');
function save(w) {
  const src = clone(w), other = { c: C.restore(src.c) };
  J.restore(other, src);
  M.restore(other, src);
  assert.deepEqual(clone(M.memento(other)), clone(M.memento(w)));
  assert.notEqual(other.field.board, src.field.board);
  assert.equal(other.field.tool, w.field.tool);
  return other;
}
assert.equal(M.maxTurn, Math.PI * 2);
assert.equal(J.tools.length, 36);
for (const { id } of J.tools) {
  const hint = M.hint(id, { seat: '', turns: 0 });
  assert(hint && hint.length <= 95 && !hint.includes('из ящика'), id);
}

// Прямой рез в выбранной точке, шаг 1 см, отмена и повторная проверка длины.
{
  const w = fresh('cut'), f = w.field;
  const start = clone(M.memento(w));
  use(w, 'pencil', 'wire', { mark: .648 });
  assert.equal(f.mark, .65);
  use(w, 'tape', 'wire');
  assert(f.measure && f.tape);
  use(w, 'cutters', 'wire', { mark: .65 });
  assert.equal(f.cut, .65);
  assert(!f.measure && !f.tape);
  assert.equal(goals(w, 'cut'), '10');
  reject(w, 'cutters', 'wire', { mark: .65 });
  use(w, 'tape', 'wire');
  assert.equal(goals(w, 'cut'), '11');
  use(w, 'calc', 'wire');
  assert.match(f.memo, /35 см/);
  const cut = clone(M.memento(w));
  M.restore(w, start);
  assert.equal(goals(w, 'cut'), '00');
  M.restore(w, cut);
  assert.equal(goals(w, 'cut'), '11');
  use(w, 'labeler', 'wire', { mark: .395 });
  assert.equal(f.mark, .4);
  use(w, 'nippers', 'wire', { mark: .051 });
  assert.equal(f.cut, .05);
  for (const mark of [0, -.5, .04, .05, 2, NaN, Infinity, '0.04']) reject(w, 'cutters', 'wire', { mark });
  use(w, 'caliper', 'end');
  assert.match(f.memo, /5 см/);
  save(w);
}

// Разные зажимы, промах, неполный ход, удержание, обратный поворот.
// Манипуляции не зависят от положения автоматов щита в комнате.
for (let i = 1; i <= 4; i++) {
  let w = fresh();
  const id = 'QF' + i, hole = 'hole-' + id, screw = 'screw-' + id;
  const drag = { dx: -37, dy: 90 };
  w.c.on[id] = false;
  reject(w, 'hand', hole, drag);
  reject(w, 'driver', screw, { turn: 1 });
  reject(w, 'stripper', 'wire', drag);
  reject(w, 'stripper', 'end', { dx: 4 });
  reject(w, 'hammer', 'end', drag);
  use(w, 'shears', 'wire', { mark: .451 });
  use(w, i === 1 ? 'knife' : 'stripper', 'end', { dx: 12 });
  reject(w, 'stripper', 'end', { dx: 9 });
  reject(w, 'hand', 'end', drag);
  reject(w, 'hand', 'hole-QF5', drag);
  reject(w, 'hand', hole);
  reject(w, 'crimper', 'end');
  if (i !== 1) {
    use(w, 'hand', 'end');
    reject(w, 'hand', 'end');
    reject(w, 'hand', hole, drag);
    assert.equal(goals(w, 'ends'), '1110');
    use(w, 'crimper', 'end');
    reject(w, 'crimper', 'end');
    assert.equal(goals(w, 'ends'), '1111');
  }
  reject(w, 'driver', hole, drag);
  use(w, 'pliers', hole, drag);
  assert.equal(w.field.seat, id);
  reject(w, 'hand', 'hole-QF2', drag);
  reject(w, 'crimper', 'end');
  for (const tool of ['cutters', 'shears', 'nippers']) reject(w, tool, 'wire', { mark: .2 });
  reject(w, 'pliers', screw, { turn: 1 });
  reject(w, 'driver', screw, { turn: -1 });
  reject(w, 'driver', screw, { turn: NaN });
  reject(w, 'driver', screw);
  reject(w, 'driver', 'screw-QF' + (i % 4 + 1), { turn: 1 });
  use(w, 'driver', screw, { turn: Math.PI / 2 });
  assert.equal(w.field.turns, Math.PI / 2);
  w = save(w);
  use(w, 'longnose', 'end', drag);
  assert.equal(w.field.seat, '');
  assert.equal(w.field.turns, 0);
  use(w, 'hand', hole, drag);
  for (let k = 0; k < 18; k++) use(w, 'driver', screw, { turn: Math.PI / 9 });
  assert.equal(w.field.turns, M.maxTurn);
  reject(w, 'driver', screw, { turn: 1 });
  reject(w, 'hand', 'end', drag);
  use(w, 'mft', hole);
  assert.match(w.field.memo, /есть связь/);
  use(w, 'meter', screw);
  use(w, 'ind2', hole);
  use(w, 'clamps', 'wire');
  use(w, 'tape', 'wire');
  const held = clone(M.memento(w));
  use(w, 'torque', screw, { turn: -Math.PI });
  use(w, 'screwgun', screw, { turn: -8 });
  assert.equal(w.field.turns, 0);
  use(w, 'hand', 'end', drag);
  M.restore(w, held);
  assert.equal(w.field.seat, id);
  assert.equal(w.field.turns, M.maxTurn);
  save(w);
}

// Пробная панель. Учитываются длительность, направление, попадание и границы хода.
{
  const w = fresh(), f = w.field, b = f.board;
  const board = (tool, g) => use(w, tool, 'board', g);
  const bad = (tool, g) => reject(w, tool, 'board', g);
  bad('pencil', { x: 510, y: -240 });
  board('pencil', { x: -340, y: -270 });
  const marked = M.memento(w);
  board('pencil', { x: 320, y: -240 });
  assert.deepEqual(clone(marked.field.board.mark), [-340, -270]);
  bad('drill', { held: 299 });
  board('drill', { held: 300 });
  bad('drill', { held: 600 });
  board('light');
  board('wrench', { turn: 2 });
  board('hex', { turn: -1 });
  assert.equal(b.bolt, 1);
  bad('hammer', { dx: Infinity });
  for (let i = 0; i < 3; i++) board('hammer');
  bad('hammer');
  assert.equal(b.pin, 3);
  bad('level', { dx: 1 });
  board('level', { dx: 40, dy: -40 });
  assert.equal(b.angle, -45);
  bad('saw');
  board('saw', { dy: 40 });
  board('chaser', { dx: 50 });
  board('scissors');
  board('pull', { dx: 114 });
  assert.equal(b.pull, 100);
  bad('pull', { dx: 5 });
  board('pull', { dx: -25 });
  assert.equal(b.pull, 75);
  board('detector', { x: 240, y: -242 });
  assert.match(f.memo, /канала нет/);
  board('detector', { x: 369, y: -255 });
  assert.match(f.memo, /проходит канал/);
  board('timer', { held: 575 });
  assert.match(f.memo, /575/);
  board('tester');
  board('pyro');
  bad('megger', { held: 10 });
  board('megger', { held: 520 });
  assert(b.hole && b.tested && b.light && b.strip && b.trim && b.groove);
  assert.equal(f.cut, 1);
  save(w);
  M.restore(w, marked);
  assert.deepEqual(clone(f.board.mark), [-340, -270]);
  assert(!f.board.hole);
}
assert.deepEqual([...used].sort(), [...J.tools.map(t => t.id)].sort());

// Выход к существующим измерениям в комнате. Физические действия стенда
// не применяются к розеткам и действующим линиям комнаты.
{
  const w = fresh('open');
  for (const tool of ['meter', 'ind2', 'tester', 'mft', 'clamps', 'pyro', 'timer', 'calc', 'detector']) {
    use(w, tool, 'X3');
  }
  assert.equal(goals(w, 'open'), '10');
  for (const tool of ['driver', 'cutters', 'stripper', 'megger']) reject(w, tool, 'X1', { mark: .4, dx: 30 });
  reject(w, 'cutters', 'S1', { mark: .4 });
  assert.equal(w.field.cut, 1);
}

// Старая копия и неподтверждённые поля внешнего JSON.
{
  const w = fresh();
  M.restore(w, { field: { cut: .65, mark: .45, stripped: true, measure: true } });
  assert.equal(w.field.cut, .65);
  assert.equal(w.field.seat, '');
  assert(w.field.stripped && w.field.measure);
  M.restore(w, { field: { seat: 'QF2', turns: 4, cut: -1, mark: NaN, stripped: false, attached: true, crimped: true,
    board: { pin: 444, bolt: -1, angle: -100, mark: [1, Infinity], extra: '<img>' } } });
  assert.equal(w.field.cut, 1);
  assert(!w.field.seat && !w.field.turns && !w.field.attached && !w.field.crimped);
  assert.deepEqual(clone(w.field.board), clone(fresh().field.board));
  M.restore(w, { field: { seat: '<img>', turns: 1, stripped: true } });
  assert.equal(w.field.seat, '');
  assert.equal(w.field.turns, 0);
}
// Матрица жестов, включая несовместимые цели и оборванный ввод координат.
// После каждого действия можно вернуться к сохранённому состоянию.
let count = 0;
const w = fresh(), circuit = JSON.stringify(w.c), power = JSON.stringify(w.power);
const targets = ['wire', 'end', 'board', ...[1, 2, 3, 4].flatMap(i => ['hole-QF' + i, 'screw-QF' + i]),
  'X1', 'X2', 'X3', 'miss'];
const gestures = [{}, { turn: 0, dx: 1, held: 10 },
  { mark: .45, dx: 24, dy: 8, turn: 1, x: 50, y: -250, held: 520 }, { mark: NaN }];
for (const tool of J.tools) for (const target of targets) for (const g of gestures) {
  w.field.tool = tool.id;
  const old = JSON.stringify(w.field);
  if (M.act(w, target, g)) assert.equal(JSON.stringify(w.field), old);
  assert.equal(JSON.stringify(w.c), circuit);
  assert.equal(JSON.stringify(w.power), power);
  const record = clone(M.memento(w));
  M.restore(w, record);
  assert.deepEqual(clone(M.memento(w)), record);
  count++;
}
console.log('OK · стенд · ' + used.size + ' инструментов, 4 зажима, ' + count + ' сочетаний, отказы, отмена, восстановление и изоляция от сети комнаты');
