// node tools/test-sim-power.cjs
'use strict';
const assert = require('node:assert/strict');
const S = require('./load-app.cjs')(null, ['core', 'svg', 'data-formulas', 'engine', 'render-panel',
  'ed-lib', 'ed-core', 'product-data', 'sim-circuit', 'sim-power']);
const A = S.simPower, C = S.simCircuit, K = S.edCore;
const clone = x => JSON.parse(JSON.stringify(x));
const near = (x, y) => assert(Math.abs(x - y) < 1e-8, x + ' ≠ ' + y);
const act = (w, ...args) => assert.equal(C.act(w.c, ...args), '', args.join(' '));
const fresh = (...ids) => {
  const w = { c: C.create(), power: A.create() };
  ids.forEach((id, i) => { w.power.plugs['X' + (i + 1)] = id; w.power.on[id] = true; });
  return w;
};
const pair = () => {
  const w = fresh('kettle', 'heater');
  w.power.grouped = true;
  return w;
};
const round = w => {
  const copy = { c: C.restore(clone(w.c)), power: A.restore(clone(w.power)) };
  assert(copy.c && copy.power);
  assert.deepEqual(clone(A.read(copy)), clone(A.read(w)));
  return copy;
};
const outlet = w => A.read(w).sockets[0];
const group = w => A.read(w).breakers[1];

// Начальное состояние. Чтение и пауза не меняют ни копию, ни время.
{
  const w = fresh(), initial = clone(w);
  assert.deepEqual(clone(A.restore(undefined)), initial.power);
  assert(A.read(w).sockets.every(x => !x.connected && x.powered && !x.running && x.temp === 30 && x.heatIn === null));
  assert(A.read(w).breakers.every(b => b.amps === 0 && b.tripIn === null && !b.tripped));
  for (const t of [0, -1, NaN, Infinity, '10']) A.tick(w, t);
  assert.deepEqual(clone(w), initial);
  assert.equal(A.items.map(v => v.w).join(), '2200,2000,1800,1000,1600,60');
  assert.match(A.reference.standard, /4293719523/);
  assert.match(A.reference.iek, /iek\.ru/);
  assert.equal(A.reference.points.length, 3);
}

// Однофазная активная нагрузка. В конструкторе пример с cos φ = 1 — бойлер.
for (const item of A.items) {
  const w = fresh(item.id);
  const x = outlet(w);
  const cfg = { phases: 1, lines: [S.engine.newLine('boiler', 'Проверка', { p: item.w / 1000, ph: 1, sec: x.mm2 })] };
  const expected = S.engine.build(cfg).lines[0];
  near(x.amps, expected.I);
  near(x.amps, item.w / 230);
  near(x.iz, expected.iz);
  near(x.joule, x.amps ** 2 * S.K.rhoHot.cu * 30 / x.mm2);
  assert(A.tick(w, 0.1).sockets[0].temp > 30);
  w.power.on[item.id] = false;
  assert.equal(outlet(w).watts, 0);
  assert.equal(outlet(w).connected, item.id);
  assert(outlet(w).powered);
  round(w);
}

// Перестановка, ошибочная подпись, снятая жила. Питание до клавиши,
// N и PE берутся со своей линии даже при перестановке светильников.
{
  const w = fresh('kettle', 'heater', 'iron');
  act(w, 'label', 'QF2', 'Двор');
  act(w, 'link', 'H1', 'S3');
  act(w, 'link', 'H2', '');
  act(w, 'toggle', 'S1');
  act(w, 'toggle', 'S3');
  near(A.read(w).breakers[0].amps, 6000 / 230);
  act(w, 'core', 'H1', 'PE');
  assert(!outlet(w).pe && outlet(w).running);
  act(w, 'core', 'H1', 'N');
  assert(!outlet(w).neutral && outlet(w).phase && !outlet(w).powered && !outlet(w).amps);
  near(A.read(w).breakers[0].amps, 3800 / 230);
  act(w, 'core', 'H1', 'N');
  act(w, 'link', 'S1', '');
  assert(!outlet(w).phase && !outlet(w).breaker && !outlet(w).running);
  act(w, 'link', 'S1', 'QF3');
  near(A.read(w).breakers[2].amps, 4200 / 230);
  near(outlet(w).lineAmps, 2200 / 230);
  near(A.read(w).sockets[1].lineAmps, 2000 / 230);
  w.power.grouped = true;
  assert(A.read(w).sockets.every(x => x.breaker === 'QF3' && x.line === 'S1' && !x.pe));
  near(A.read(w).breakers[2].amps, 6000 / 230);
  act(w, 'core', 'H1', 'N');
  assert(A.read(w).sockets.every(x => !x.running && x.phase && !x.neutral));
  act(w, 'core', 'H1', 'N');
  act(w, 'toggle', 'QF1');
  assert(A.read(w).sockets.every(x => !x.phase));
  act(w, 'toggle', 'QF1');
  round(w);
  w.c.P.wires = w.c.P.wires.filter(v => v.id !== 'w2');
  assert(A.read(w).sockets.every(x => !x.phase && !x.amps));
}

// Реальные позиции сметы и три жилы того же кабеля. Идентификаторы
// и клеммы не меняются, в том числе после временной нехватки мест.
{
  const w = pair(), { P } = w.c, d = P.devs[1];
  const connections = () => clone(P.wires.map(v => [v.id, v.a, v.b]));
  const before = connections();
  for (const rating of A.ratings) {
    act(w, 'rating', 'QF2', rating);
    const art = 'MVA20-1-' + String(rating).padStart(3, '0') + '-C';
    assert.equal(C.product(d).art, art);
    assert(C.product(d).docs.some(([, url]) => url === A.reference.iek));
    assert(K.bom(P).some(v => v.art === art && v.name.includes('C' + rating)));
    assert.equal(group(w).rating, rating);
    round(w);
  }
  for (const [i, mm2] of A.sections.entries()) {
    act(w, 'section', 'S1', mm2);
    assert.equal(outlet(w).iz, [16.5, 23, 30, 38][i]);
    assert.equal(P.lines[0].cable, 'ВВГнг(А)-LS 3×' + String(mm2).replace('.', ','));
    assert(P.wires.filter(v => v.b.line === 'L1').every(v => v.mm2 === mm2));
    assert(K.bom(P).some(v => v.name.includes('1×' + String(mm2).replace('.', ',') + ' мм²')));
    assert.deepEqual(connections(), before);
    round(w);
  }
  act(w, 'bus', 'N1', { n: 3 });
  act(w, 'section', 'S3', 4);
  assert.equal(P.buses.find(b => b.id === 'N1').pending[0].mm2, 4);
  const back = round(w);
  act(back, 'bus', 'N1', { n: 4 });
  assert(back.c.P.wires.filter(v => v.b.line === 'L3').every(v => v.mm2 === 4));
  act(back, 'link', 'S3', '');
  act(back, 'section', 'S3', 2.5);
  act(back, 'link', 'S3', 'QF4');
  assert(back.c.P.wires.filter(v => v.b.line === 'L3').every(v => v.mm2 === 2.5));
  round(back);
  for (const args of [['rating', 'QF1', 17], ['rating', 'S1', 16], ['section', 'QF2', 4], ['section', 'S2', '4']]) {
    const original = clone(w);
    assert(C.act(w.c, ...args));
    assert.deepEqual(clone(w), original);
  }
}

// Два независимых кабеля на одном QF и общий кабель — разные тепловые режимы.
{
  const w = pair();
  const x = outlet(w);
  assert(x.heatIn > group(w).tripIn && x.lineAmps > x.iz);
  near(x.lineAmps, 4200 / 230);
  const r = A.tick(w, 10);
  assert(r.sockets.every(v => v.temp === r.sockets[0].temp && v.heatIn === r.sockets[0].heatIn));
  near(r.sockets[0].heatIn, x.heatIn - 10);
  assert(r.cables.slice(1).every(v => !v.lineAmps && v.temp === 30));
  w.power.grouped = false;
  act(w, 'link', 'S2', 'QF2');
  near(outlet(w).temp, r.sockets[0].temp);
  near(group(w).amps, x.lineAmps);
  assert.equal(outlet(w).heatIn, null);
  A.tick(w, 10);
  const t = A.read(w).cables[1].temp;
  assert(t > 30);
  w.power.grouped = true;
  const cooled = A.tick(w, 10).cables[1].temp;
  assert(cooled < t && cooled > 30);
  w.power.grouped = false;
  near(A.read(w).sockets[1].temp, cooled);
  round(w);
}

// Прогноз достижения 70 °C при завышенном номинале. При снятии нагрузки
// сохраняется остаточное тепло, при увеличении сечения меняются потери.
{
  const w = fresh('kettle', 'heater', 'iron');
  w.power.grouped = true;
  act(w, 'rating', 'QF2', 25);
  const cold = outlet(w);
  assert(cold.heatIn > 51 && cold.heatIn < 52 && group(w).tripIn === null);
  A.tick(w, cold.heatIn);
  near(outlet(w).temp, 70);
  A.tick(w, 3);
  assert(outlet(w).temp > 70 && outlet(w).heatIn === 0);
  const hot = outlet(w).temp;
  act(w, 'section', 'S1', 4);
  near(outlet(w).temp, hot);
  near(outlet(w).joule / cold.joule, 1.5 / 4);
  A.tick(w, 100);
  assert(outlet(w).temp < 70 && outlet(w).heatIn === null);
  w.power.plugs.X1 = '';
  w.power.plugs.X2 = '';
  w.power.plugs.X3 = '';
  const previous = outlet(w).temp;
  near(A.tick(w, 100).sockets[0].temp, 30 + (previous - 30) / Math.E);
  round(w);
}

// Автоматы с независимой памятью. После срабатывания линия обесточена,
// повторное включение без полного остывания сокращает время до отключения.
{
  const w = pair(), predicted = group(w).tripIn;
  assert(predicted > 1);
  A.tick(w, predicted - 0.2);
  assert(!group(w).tripped);
  A.tick(w, group(w).tripIn);
  assert(group(w).tripped && !w.c.on.QF2 && w.c.on.QF1);
  near(group(w).tripAt, predicted);
  near(group(w).tripAmps, 4200 / 230);
  assert.deepEqual(clone(C.read(w.c).lights.map(x => x.on)), [false, true, true]);
  const saved = round(w);
  A.tick(saved, 15);
  assert(A.resetTrip(saved, 'QF2') && !saved.c.on.QF2 && !group(saved).tripped);
  assert(!A.resetTrip(saved, 'S1'));
  act(saved, 'toggle', 'QF2');
  const warm = group(saved).tripIn;
  assert(warm > 0 && warm < predicted);
  A.tick(saved, warm);
  assert(group(saved).tripped);
  A.resetTrip(w, 'QF2');
  act(w, 'toggle', 'QF2');
  assert.equal(group(w).tripIn, 0);
  assert(A.tick(w, 1).breakers[1].tripped);
  round(w);
}

// Отключение ввода, отключение одной или двух групп, совпадение событий.
// Один крупный шаг эквивалентен последовательности коротких шагов.
for (const [main, branch, expected] of [[6, 10, 'QF1'], [10, 10, 'QF1,QF2'], [25, 10, 'QF2'], [25, 6, 'QF2,QF3,QF4']]) {
  const w = main === 25 && branch === 6 ? fresh('kettle', 'heater', 'iron') : pair();
  act(w, 'rating', 'QF1', main);
  for (const id of ['QF2', 'QF3', 'QF4']) act(w, 'rating', id, branch);
  const small = round(w);
  const r = A.tick(w, 600);
  for (let i = 0; i < 600; i++) A.tick(small, 1);
  const t = A.read(small);
  assert.equal(r.breakers.filter(v => v.tripped).map(v => v.id).join(), expected);
  r.breakers.forEach((b, i) => {
    near(b.heat, t.breakers[i].heat);
    if (b.tripped) near(b.tripAt, t.breakers[i].tripAt);
  });
  r.cables.forEach((l, i) => near(l.temp, t.cables[i].temp));
  assert.deepEqual(clone(w.c.on), clone(small.c.on));
  round(w);
}

// До отключения группы перегружен и ввод. Первый аппарат размыкается,
// после чего прежний прогноз для ввода уже не действует.
{
  const w = fresh('kettle', 'heater', 'iron');
  act(w, 'link', 'S2', 'QF2');
  act(w, 'rating', 'QF1', 16);
  const [main, branch] = A.read(w).breakers;
  assert(branch.tripIn > 0 && branch.tripIn < main.tripIn);
  const r = A.tick(w, main.tripIn + 300);
  assert(!r.breakers[0].tripped && r.breakers[1].tripped && r.sockets[2].running);
  near(r.breakers[0].amps, 1800 / 230);
  assert.equal(r.breakers[0].tripIn, null);
  round(w);
}

// Внешнее сохранение не переносит произвольные свойства и номиналы.
{
  const w = pair();
  for (const mutate of [p => { p.plugs.X3 = 'heater'; }, p => { p.on.kettle = 1; },
    p => { p.temp.S2 = NaN; }, p => { p.heat.QF2 = 1.1; }, p => { p.seconds = -1; },
    p => { p.plugs.X1 = '<script>'; }, p => { p.tripped.QF1 = true; }]) {
    const p = clone(w.power);
    mutate(p);
    assert.equal(A.restore(p), null);
  }
  assert.deepEqual(clone(A.restore({ ...w.power, extra: '<img>' })), clone(w.power));
  for (const mutate of [P => { P.devs[1].In = '10'; }, P => { P.devs[1].In = 99; },
    P => { P.lines[1].mm2 = 0; }, P => { P.wires[5].mm2 = 4; }]) {
    const c = clone(w.c);
    mutate(c.P);
    assert.equal(C.restore(c), null);
  }
}
console.log('OK · 6 приборов, 3 розетки, реальная разводка, общий кабель, смета, нагрев и отключение во времени, восстановление');
