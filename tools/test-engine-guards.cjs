// node tools/test-engine-guards.cjs
'use strict';
const assert = require('node:assert/strict');
const S = require('./load-app.cjs')(undefined, [
  'core', 'svg', 'data-formulas', 'engine', 'render-panel', 'studio', 'ed-lib', 'ed-core'
]);
const E = S.engine, W = S.studio;
const flat = { phases: 3, kw: 15, object: 'flat' };
const sample = (type, options = {}, overrides = {}) =>
  E.build({ ...flat, ...overrides, lines: [E.newLine(type, null, options)] });
const hasError = (R, pattern) => R.checks.some(c => c.level === 'err' && pattern.test(c.text));
function noCable(R) {
  const l = R.lines[0];
  assert.equal(l.iz, null);
  assert.equal(l.ik, null);
  assert.equal(l.du, null);
  assert.equal(R.cables.length, 0);
  assert.ok(!R.wires.some(w => w.to.line === l.id));
  assert.ok(!R.bom.some(b => b.name.startsWith('Кабель ')));
  assert.equal(S.renderCableJournal(R), '');
  assert.equal(S.edCore.fromBuilder(R).lines.length, 0);
  assert.ok(S.renderSingleLine(R).includes(l.cableStatus));
  assert.ok(W.audit(R).includes(l.cableStatus));
  assert.ok(!W.details(l).includes('мм²'));
  assert.doesNotMatch(S.exportText(R) + S.renderGroupsTable(R) + S.renderBOM(R), /ВВГ|NaN|undefined|null/);
}

// Даже при ручном выборе кабеля общий расчёт для ПВХ не описывает горячую зону.
for (const options of [{}, { sec: 2.5, len: 150, method: 'A2', factor: 0.6 }]) {
  const sauna = sample('sauna', options);
  assert.ok(sauna.blocked && hasError(sauna, /каменки/));
  assert.ok(sauna.steps.every(s => !s.hl.wires));
  assert.equal(sauna.totals.Pinst, 9);
  assert.equal(sauna.groupsTable[0].cable, 'По проекту');
  assert.equal(sauna.cfg.lines[0].len, options.len ?? E.KINDS.sauna.len);
  noCable(sauna);
}

// Импортированный или старый проект с несовместимым типом не проходит проверку.
const legacyStove = sample('stove3', { ph: 1, p: 3 });
assert.ok(legacyStove.blocked && hasError(legacyStove, /Фазность/));
assert.equal(legacyStove.lines[0].s, 6);
const manualStove = sample('stove3', { ph: 1, p: 3, sec: 2.5 });
assert.ok(manualStove.blocked && hasError(manualStove, /6 мм²/));
assert.equal(manualStove.lines[0].s, 2.5);
assert.ok(sample('stove1', { ph: 3 }).blocked);
assert.throws(() => W.parse('Плита;3;10;stove1;3'), /stove3/);
const plate = sample('stove1', { p: 3 });
assert.ok(!plate.blocked && plate.lines[0].s === 6);
assert.ok(sample('stove1', { p: 3, sec: 4 }).blocked);
const tri = sample('stove3');
assert.ok(!tri.blocked && tri.lines[0].s === 2.5 && tri.lines[0].ph === 3);

// Резерв не должен скрывать перегрузку и создавать фиктивное подключение.
const legacySpare = sample('spare', { p: 5, len: 20, sec: 2.5, dev: { in: 16 } });
assert.ok(legacySpare.blocked && hasError(legacySpare, /выше номинала 16 А/));
assert.ok(hasError(legacySpare, /Резерв/));
noCable(legacySpare);
for (const [p, len] of [[5, 0], [0, 20], [5, 20]]) {
  assert.ok(sample('spare', { p, len }).blocked);
  assert.throws(() => W.parse(`Резерв;${p};${len};spare`), /0 кВт и 0 м/);
}
for (const extra of [{}, { rcd: 'yes', dev: { type: 'mcb' } }]) {
  const spare = sample('spare', extra);
  assert.ok(!spare.blocked && spare.steps.some(s => s.text.includes('без отходящего кабеля')));
  noCable(spare);
}

// В смешанном проекте обычная линия сохраняет свой номер, кабель и метраж.
const mixed = E.build({ ...flat, lines: [
  E.newLine('spare'), E.newLine('light', 'Свет кухни', { len: 18 }), E.newLine('sauna')
] });
assert.ok(mixed.blocked);
assert.equal(mixed.cables.length, 1);
assert.equal(mixed.cables[0].line.num, 2);
assert.equal(mixed.bom.filter(b => b.name.startsWith('Кабель ')).length, 1);
assert.equal(mixed.bom.find(b => b.name.startsWith('Кабель ')).qty, 18);
assert.match(S.renderCableJournal(mixed), /Свет кухни/);
const panel = S.edCore.fromBuilder(mixed);
assert.equal(panel.lines.length, 1);
assert.equal(panel.lines[0].num, 2);
assert.ok(panel.wires.every(w => !w.b.line || w.b.line === panel.lines[0].id));
console.log('Каменка, фазность электроплиты, резерв и смешанный проект проверены.');
