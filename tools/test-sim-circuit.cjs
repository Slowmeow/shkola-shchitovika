// node tools/test-sim-circuit.cjs
'use strict';
const assert = require('node:assert/strict');
const S = require('./load-app.cjs')(null, ['core', 'svg', 'engine', 'render-panel', 'ed-lib', 'ed-core', 'ed-draw', 'studio', 'product-data', 'sim-circuit']);
const K = S.edCore, C = S.simCircuit;
const ids = p => [1, 2, 3].map(i => p + i);
const q = ['QF2', 'QF3', 'QF4'], switches = ids('S'), bulbs = ids('H');
const roundTrip = s => JSON.parse(JSON.stringify(s));
const check = s => {
  assert.equal(K.validate(s.P).length, 0);
  assert.equal(K.faults(s.P).length, 0);
  const restored = C.restore(roundTrip(s));
  assert(restored, 'Сохранение должно открываться');
  assert.equal(restored.P.wires.map(w => w.id).join(), s.P.wires.map(w => w.id).join());
  assert.equal(lit(restored), lit(s));
  assert.equal(JSON.stringify(C.read(restored).links), JSON.stringify(C.read(s).links));
};
const act = (s, ...cmd) => assert.equal(C.act(s, ...cmd), '', cmd.join(' '));
const lit = s => C.read(s).lights.map(l => Number(l.on)).join('');
const reject = (s, ...cmd) => {
  const before = JSON.stringify(s);
  assert(C.act(s, ...cmd));
  assert.equal(JSON.stringify(s), before, 'Отклонённая операция изменила модель');
};
const original = C.create(), snapshot = JSON.stringify(original);
check(original);
assert.equal(lit(original), '111');
assert.equal(C.read(original).free, 0);
assert.equal(C.read(original).capacity, 4);
assert.equal(C.read(original).warnings.length, 0);
assert.equal(original.P.lines.length, 3);
assert.equal(original.P.wires.length, 13);
assert.equal(K.groups(original.P).map(g => g.prot.id).join(), q.join());
assert.equal(C.read(original).lights[0].wireIds.join(), 'w1,w2,w5,w6,w3');

// Идентичность артикула на всём пути от группы до сметы. Название
// комнаты и надпись на автомате ни в идентификацию, ни в расчёт не входят.
{
  const s = C.clone(original);
  const d = K.groups(s.P)[0].prot;
  const p = C.product(d);
  assert.equal(p.art, K.artOf(d));
  assert.equal(p.brand, S.edLib.BRANDS[d.brand].name);
  assert.equal(p.sid, d.sid);
  assert.equal(p, S.products.find(x => x.brand === p.brand && x.art === p.art));
  assert(p.link && p.docs.length);
  assert.equal(C.product({ ...d, brand: 'abb' }), null);
  assert.equal(C.product({ ...d, art: 'no-such-item' }), null);
  const before = JSON.stringify(K.bom(s.P));
  act(s, 'label', 'QF2', 'Двор');
  act(s, 'label', 'QF4', 'Мастерская');
  assert.equal(C.read(s).labels.QF2, 'Двор');
  assert.equal(JSON.stringify(K.bom(s.P)), before);
  const rows = K.bom(s.P).filter(b => b.art === p.art);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].qty, 3);
  assert.equal(S.studio.cost(rows, { [rows[0].name]: { code: p.art, price: 99.5 } }).sum, 298.5);
  act(s, 'toggle', 'QF2');
  assert.equal(lit(s), '011');
  assert.equal(C.read(s).affected.QF2.join(), 'H1');
  reject(s, 'label', 'QF1', 'А'.repeat(65));
  reject(s, 'link', 'S1', 'QF1');
  reject(s, 'link', 'H1', 'QF2');
  reject(s, 'toggle', '__proto__');
  check(s);
}

// Попытка поставить ещё один аппарат в заполненный щит, замена корпуса,
// увеличение количества в единой смете и отмена.
{
  const s = C.clone(original);
  const art = C.product(s.P.devs[1]).art;
  const items = state => K.bom(state.P).filter(row => row.art === art);
  reject(s, 'reserve', 1);
  reject(s, 'reserve', -1);
  act(s, 'case', 8);
  const before = JSON.stringify(K.bom(s.P));
  act(s, 'reserve', 1);
  assert.equal(items(s).length, 1);
  assert.equal(items(s)[0].qty, 4);
  assert.equal(C.read(s).free, 3);
  assert.equal(items(C.restore(s))[0].qty, 4);
  reject(s, 'case', 4);
  reject(s, 'link', 'S1', 'QF5');
  check(s);
  act(s, 'reserve', -1);
  assert.equal(JSON.stringify(K.bom(s.P)), before);
  act(s, 'case', 4);
  check(s);
}

// Обе ступени коммутации можно собрать с нуля, разорвать и собрать снова.
{
  const s = C.create('empty');
  check(s);
  assert.equal(lit(s), '000');
  assert(Object.values(C.read(s).links).every(x => x === ''));
  for (let i = 0; i < 3; i++) {
    act(s, 'link', switches[i], q[i]);
    assert.equal(C.read(s).lights[i].on, false);
    act(s, 'link', bulbs[i], switches[i]);
    assert.equal(C.read(s).lights[i].on, true);
  }
  assert.equal(lit(s), '111');
  const connected = C.read(s);
  for (const id of [...switches, ...bulbs]) {
    act(s, 'link', id, '');
    assert.equal(C.read(s).lights.filter(l => !l.on).length, 1);
    check(s);
    act(s, 'link', id, connected.links[id]);
    assert.equal(lit(s), '111');
    assert.equal(s.P.wires.length, original.P.wires.length);
    assert.equal(new Set(s.P.wires.map(w => w.id)).size, original.P.wires.length);
  }
  act(s, 'link', 'S2', 'QF2');
  assert.equal(C.read(s).affected.QF2.join(), 'H1,H2');
  assert(C.read(s).warnings.some(t => /недостаточно/.test(t)));
  reject(s, 'link', 'S3', 'QF2');
  act(s, 'link', 'H3', 'S1');
  assert.equal(C.read(s).affected.S1.join(), 'H1,H3');
  act(s, 'toggle', 'S1');
  assert.equal(lit(s), '010');
  check(s);
}

// Изменение реальных проводов без вызова act исключает таблицу ответов,
// привязанную к командам, номеру строки или тексту таблички.
{
  const s = C.clone(original), { P } = s;
  const lines = P.wires.filter(w => w.b.core === 'L');
  [lines[0].a, lines[2].a] = [lines[2].a, lines[0].a];
  P.wires.reverse();
  P.lines.forEach(l => { l.name = 'Одинаковая надпись'; });
  act(s, 'toggle', 'QF2');
  assert.equal(lit(s), '110');
  assert.equal(C.read(s).affected.QF2.join(), 'H3');
  assert.equal(C.read(s).lights[2].path.join(), 'QF1,QF2,S3,H3');
  assert(!C.read(s).lights[2].wireIds.includes(lines[0].id));
  check(s);
  P.wires = P.wires.filter(w => w.id !== 'w2');
  assert.equal(lit(s), '000');
  assert.match(C.read(s).lights[0].why, /Разрыв/);
}

// Все перестановки автоматов и выключателей, при каждой — полный перебор
// положений общего ввода, трёх групп и трёх настенных выключателей.
const permutations = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
let cases = 0;
for (const groups of permutations) for (const walls of permutations) {
  const s = C.clone(original);
  for (const i of [0, 1, 2]) {
    act(s, 'link', switches[i], q[groups[i]]);
    act(s, 'link', bulbs[i], switches[walls[i]]);
  }
  check(s);
  for (let mask = 0; mask < 128; mask++) {
    const enabled = bit => !!(mask & (1 << bit));
    ['QF1', ...q, ...switches].forEach((id, bit) => {
      if (s.on[id] !== enabled(bit)) act(s, 'toggle', id);
    });
    const result = C.read(s);
    if (mask === 0 || mask === 127 || (groups === permutations[0] && walls === permutations[0])) {
      for (const [k, dev] of ['QF1', ...q].entries()) {
        const probe = C.probe(s, dev);
        const affected = bulbs.filter((_, i) => k === 0 || groups[walls[i]] + 1 === k);
        const actual = bulbs.filter((lamp, i) => affected.includes(lamp) &&
          enabled(walls[i] + 4) && (k === 0 ? enabled(groups[walls[i]] + 1) : enabled(0)));
        assert.equal(probe.actual.join(), actual.join(), 'Переключение ' + dev + ' при маске ' + mask);
        assert.equal(probe.possible.join(), affected.join());
        assert.equal(probe.isolated.join(), affected.join());
        assert.equal(probe.blocked.length, 0);
        assert.equal(probe.unknown, false);
      }
    }
    switches.forEach((id, i) => assert.equal(result.feedAt[id], enabled(0) && enabled(groups[i] + 1)));
    result.lights.forEach((lamp, i) => {
      const wall = walls[i], breaker = groups[wall];
      assert.equal(lamp.on, enabled(0) && enabled(breaker + 1) && enabled(wall + 4));
      assert.equal(lamp.path.join(), ['QF1', q[breaker], switches[wall], bulbs[i]].join());
      assert.equal(result.affected[q[breaker]].join(), bulbs[i]);
      assert(lamp.why && lamp.pe && !lamp.unknown);
    });
    cases++;
  }
}

// Проба включает и отключает только один аппарат. Неверные надписи,
// отключённый ввод и обрывы не должны смешиваться в одном результате.
{
  const s = C.clone(original);
  const verify = (id, actual, possible, blocked, isolated, unknown = false) => {
    const before = JSON.stringify(s);
    const r = C.probe(s, id);
    assert.equal(JSON.stringify(s), before);
    assert.equal(r.actual.join(), actual);
    assert.equal(r.possible.join(), possible);
    assert.equal(r.blocked.join(), blocked);
    assert.equal(r.isolated.join(), isolated);
    assert.equal(r.unknown, unknown);
  };
  act(s, 'label', 'QF2', 'Двор');
  verify('QF2', 'H1', 'H1', '', 'H1');
  act(s, 'toggle', 'QF1');
  verify('QF2', '', 'H1', '', 'H1');
  act(s, 'link', 'S2', 'QF2');
  verify('QF2', '', 'H1,H2', '', 'H1,H2');
  verify('QF3', '', '', '', '');
  act(s, 'toggle', 'QF1');
  verify('QF2', 'H1,H2', 'H1,H2', '', 'H1,H2');
  act(s, 'toggle', 'S1');
  verify('QF2', 'H2', 'H1,H2', '', 'H1,H2');
  act(s, 'core', 'H1', 'N');
  verify('QF2', 'H2', 'H2', 'H1', 'H1,H2');
  act(s, 'core', 'H2', 'PE');
  verify('QF2', 'H2', 'H2', 'H1', 'H1,H2');
  verify('QF1', 'H2,H3', 'H2,H3', 'H1', 'H1,H2,H3');
  act(s, 'link', 'H3', 'S2');
  verify('QF2', 'H2,H3', 'H2,H3', 'H1', 'H1,H2,H3');
  act(s, 'link', 'H3', '');
  verify('QF2', 'H2', 'H2', 'H1', 'H1,H2');
  s.P.wires[0].a.feed = 'N';
  verify('QF2', '', '', 'H1,H2', '', true);
  verify('QF0', '', '', '', '', true);
}
{
  const s = C.clone(original);
  // Две выходные клеммы объединены. Однозначно назначить потребителя нельзя.
  s.P.wires.push({ id: 'foreign', cond: 'L', a: { dev: 'QF2', term: 'L>' }, b: { dev: 'QF3', term: 'L>' } });
  const result = C.probe(s, 'QF2');
  assert(result.unknown);
  assert.equal(result.blocked.join(), 'H1,H2');
  assert.equal(result.isolated.length, 0);
  assert.equal(result.actual.length, 0);
  assert.equal(result.possible.length, 0);
}

// Функциональный свет, непрерывность N и защитная связь PE проверяются отдельно.
{
  const s = C.clone(original);
  act(s, 'core', 'H2', 'PE');
  assert.equal(lit(s), '111');
  assert(!C.read(s).lights[1].pe);
  assert(C.read(s).warnings.some(w => w.includes('PE')));
  act(s, 'core', 'H1', 'N');
  assert.equal(lit(s), '011');
  assert(C.read(s).lights[0].phase);
  assert(!C.read(s).lights[0].neutral);
  check(s);
  act(s, 'core', 'H2', 'PE');
  act(s, 'core', 'H1', 'N');
  assert.equal(C.read(s).warnings.length, 0);
  check(s);
}

// Длинная шина поперёк четырёх модулей не влезает. По боковой стенке
// и в более широком корпусе доступные длины различаются.
{
  const s = C.clone(original);
  reject(s, 'bus', 'N1', { n: 8 });
  reject(s, 'bus', 'N1', { zone: 'bottom' });
  act(s, 'bus', 'N1', { zone: 'left', n: 8 });
  assert(K.busGeo(s.P, s.P.buses[0]).vertical);
  assert.match(C.read(s).buses[0].note, /Данных/);
  assert.equal(lit(s), '111');
  act(s, 'case', 8);
  assert.equal(C.read(s).free, 4);
  act(s, 'bus', 'N1', { zone: 'top' });
  reject(s, 'case', 4);
  act(s, 'bus', 'N1', { zone: 'left' });
  act(s, 'case', 4);
  assert.equal(C.read(s).buses[0].n, 8);
  act(s, 'bus', 'N1', { n: 3 });
  assert.equal(lit(s), '110');
  assert.equal(C.read(s).buses[0].missing, 1);
  assert.equal(C.read(s).buses[0].used, 3);
  reject(s, 'core', 'H3', 'N');
  check(s);
  const restored = roundTrip(s);
  act(restored, 'bus', 'N1', { n: 4 });
  assert.equal(lit(restored), '111');
  act(restored, 'bus', 'PE', { zone: 'right', n: 2 });
  assert.equal(lit(restored), '111');
  assert.equal(C.read(restored).buses[1].missing, 2);
  assert.equal(C.read(restored).lights.filter(l => !l.pe).length, 2);
  act(restored, 'bus', 'PE', { n: 6 });
  check(restored);
  assert.equal(C.read(restored).warnings.length, 0);
}

// Отрисовка работает только с восстановленной моделью. Дополнительные поля
// из внешнего файла не становятся параметрами SVG и не попадают в смету.
{
  const s = C.clone(original);
  const mark = 'FOREIGN-FIELD';
  s.P.notes = [{ text: mark, id: mark }];
  s.P.enc = { name: mark };
  s.P.name = mark;
  s.P.devs[0].art = s.P.devs[0].name = mark;
  s.P.devs[1].label = 'Лампа & "пост"';
  s.P.wires[0].color = s.P.wires[0].style = mark;
  s.P.combs[0].label = mark;
  s.P.lines[0].name = mark;
  s.on.extra = mark;
  const restored = C.restore(roundTrip(s));
  assert(restored);
  assert(!JSON.stringify(restored).includes(mark));
  assert.equal(restored.P.devs[1].label, s.P.devs[1].label);
  for (const fast of [true, false]) {
    const { svg } = S.edDraw(restored.P, { fast });
    assert(!svg.includes(mark));
    assert(svg.includes('Лампа &amp;'));
    assert(svg.includes('data-dev="QF1"'));
  }
  assert.equal(JSON.stringify(K.bom(restored.P)), JSON.stringify(K.bom(original.P)));
}

// Неизвестная или повреждённая схема не считается исправной.
for (const bad of [null, {}, { P: original.P }, [], 42]) assert(!C.valid(bad));
for (const damage of [
  s => { s.version++; }, s => { s.P.devs[0].id = '__proto__'; },
  s => { s.P.wires[0].a = { feed: 'N' }; }, s => { s.P.wires[2].b.slot = 100000; },
  s => { s.P.lines[0].from = 'S9'; }, s => { s.P.buses[0].n = 1e9; },
  s => { s.P.lines[0].cores = ['L', 'N', 'PE', 'доп']; }, s => { s.P.devs[0].label = '<тег>'; },
  s => { s.P.wires[5].a.slot = s.P.wires[8].a.slot; }, s => { s.P.wires[6].b.line = 'L1_'; },
  s => { delete s.on.QF1; }, s => { s.P.wires.push(s.P.wires[1]); }
]) {
  const s = C.clone(original);
  damage(s);
  assert(!C.valid(s));
}
{
  const s = C.clone(original);
  s.P.wires[0].a = { feed: 'N' };
  assert(C.read(s).lights.every(l => l.unknown && !l.on));
}
{
  const s = C.create('large');
  assert.equal(s.P.devs.length, 96);
  assert.equal(s.P.wires.length, 73);
  assert.equal(lit(s), '111');
  act(s, 'toggle', 'QF4');
  assert.equal(lit(s), '110');
  act(s, 'toggle', 'QF1');
  assert.equal(lit(s), '000');
  check(s);
}
assert.equal(JSON.stringify(original), snapshot);
console.log('OK · схема света ·', cases, 'комбинаций, обрывы L/N/PE, подписи, смета, компоновки, сохранения, щиты 4 и 96 модулей');
