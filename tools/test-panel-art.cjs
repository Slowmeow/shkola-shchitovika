// Проверка библиотеки, переноса щита, расчёта места и отмены без браузера.
// Запуск из корня проекта — node tools/test-panel-art.cjs
'use strict';
const assert = require('node:assert/strict');
const S = require('./load-app.cjs')(undefined, ['core', 'rpg', 'svg', 'data-formulas', 'engine', 'render-panel', 'ed-lib', 'ed-core', 'ed-draw', 'editor']);
const K = S.edCore, L = S.edLib, E = S.ed, A = E.api;
const checkSvg = (svg, label) => {
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|width="-|height="-/, label);
  const defs = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(t => t[1]));
  for (const [, id] of svg.matchAll(/(?:url\(#|href="#)([^")]+)/g)) assert(defs.has(id), label + ' — нет ' + id);
};
let shapes = 0, imports = 0, twoPole = 0;
for (const s of L.list()) for (const poles of s.poles) {
  const d = { ...L.make(s.id, { poles }), id: 'QF1', row: 0, x: 0, label: 'Длинная подпись <щит> & "проверка"' };
  const P = K.blank(1, 18);
  P.devs.push(d);
  const full = S.edDraw(P, { interactive: true }).svg;
  checkSvg(full, s.id);
  assert(!full.includes('<щит>'));
  assert.equal((full.match(/ data-tdev=/g) || []).length, K.terms(d).length, s.id);
  checkSvg(S.edDraw.device(P, d), s.id + ' отдельно');
  checkSvg(S.edDraw(P, { fast: true }).svg, s.id + ' при переносе');
  shapes++;
}
for (const phases of [1, 3]) for (const compact of [false, true]) {
  for (const meter of ['none', 'din', 'panel']) for (const earthing of ['TN-C-S', 'TT', 'TN-C>S']) {
    const R = S.engine.build({ ...S.engine.defaultCfg(), phases, compact, meter, earthing });
    const P = K.fromBuilder(R, 'ekf');
    const label = [phases, compact, meter, earthing].join(' / ');
    assert(!K.validate(P).length, label + ' ' + K.validate(P).join(', '));
    assert(!K.faults(P).length, label);
    assert(P.devs.every(d => d.w > 0), label);
    assert.equal(R.wires.length, P.wires.length, label);
    assert.equal(P.devs.length, R.devices.length, label);
    if (meter === 'panel') {
      const meterDev = P.devs.find(d => d.type === 'meter');
      assert.equal(K.rail(P, meterDev.row).kind, 'plate');
      assert.equal(K.passPairs(meterDev).length, phases + 1);
    }
    if (earthing !== 'TN-C-S') {
      assert(K.feedPt(P, 'PE').electrode);
      assert(P.wires.some(w => w.a.feed === 'PE' || w.b.feed === 'PE'));
    }
    for (const m of R.devices.filter(d => d.line && d.type === 'mcb' && d.poles === 2)) {
      const d = P.devs.find(x => x.id === m.id);
      assert.equal(d.poles, 2);
      assert.equal(K.passPairs(d).length, 2);
      assert.equal(K.termNames(d).bot[1], 'N>');
      assert(P.wires.some(w => [w.a, w.b].some(e => e.dev === d.id && e.term === 'N>')));
      twoPole++;
    }
    checkSvg(S.renderPanel(R), label);
    checkSvg(S.edDraw(P, { interactive: true }).svg, label);
    imports++;
  }
}
assert(twoPole > 0, 'Нет примеров с групповыми 2P');
// Короткая рейка со сдвигом, отключение прилипания, сдвиг соседей и запрет переполнения.
E.P = K.blank(2, 12);
E.P.rail = [{ mods: 8, off: 2 }, { mods: 4, off: 3 }];
K.sync(E.P);
A.addDevice('ekf-av6', { row: 0, x: 1 });
A.addDevice('ekf-av6', { row: 1, x: 0 });
const before = JSON.stringify(E.P);
const dr = { kind: 'move', w: 1, id: 'QF1' };
const slot = A.slotAt({ x: K.G.SD + 5 * K.G.MOD, y: K.railY(1) }, 1, .5);
assert.equal(slot.row, 1);
assert.equal(slot.x, 1.5);
assert.equal(A.previewDrop(E.P, dr, slot, true).ghost.x, 1);
assert.equal(A.previewDrop(E.P, dr, slot, false).ghost.x, 1.5);
const displaced = A.previewDrop(E.P, dr, { row: 1, x: 0 }, true);
assert.equal(displaced.ghost.count, 1);
assert.equal(displaced.view.devs[1].x, 1);
assert.equal(A.previewDrop(E.P, { kind: 'new', w: 4 }, slot, true).ghost.ok, false);
assert.equal(A.previewDrop(E.P, dr, null, true).ghost, null);
assert.equal(JSON.stringify(E.P), before, 'Предпросмотр изменил исходный щит');
A.commit(() => { E.P = displaced.view; });
A.undo(); assert.equal(JSON.stringify(E.P), before);
A.redo(); assert.equal(E.P.devs[0].row, 1);
const socket = { ...L.make('iek-rar10'), id: 'XS1', x: 2, row: 0 };
E.P.devs.push(socket);
assert(K.canWire(E.P, { a: { feed: 'L' }, b: { dev: 'XS1', term: 'PE' } }));
assert(K.checks(E.P).some(c => c.level === 'err' && c.text.includes('XS1') && c.text.includes('PE')));
assert(K.bom(E.P).some(r => r.art === 'MRD10-16'));
console.log(`Проверено вариантов аппаратов — ${shapes}, переносов щита — ${imports}, групповых 2P — ${twoPole}. Привязка, отмена и повтор работают.`);
