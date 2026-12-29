// node tools/test-sim-study.cjs
'use strict';
const assert = require('node:assert/strict');
const S = require('./load-app.cjs')(null, [
  'core', 'engine', 'ed-lib', 'ed-core', 'product-data', 'mini-data',
  'sim-circuit', 'sim-routing', 'sim-study', 'simulation'
]);
const C = S.simCircuit, U = S.simStudy;
const clone = x => JSON.parse(JSON.stringify(x));
const switches = [false, true];
const cards = new Set(S.shortDecks.flatMap(d => d.cards.map(c => c.id)));
const checkLinks = html => {
  for (const [, id] of html.matchAll(/data-go="repeat\.([^"]+)"/g)) assert(cards.has(id), 'Нет карточки ' + id);
};
let runs = 0, risks = 0;
const free = C.create('empty'), beforeFree = JSON.stringify(free);
for (const test of switches) for (const variant of [0, 1]) for (const hints of switches)
  for (const forecast of switches) for (const explain of switches) {
    let s = C.create('ready'), t = U.start(test, variant);
    if (!test && hints) t.helped = true;
    const render = () => U.lesson(t, s, hints, forecast, explain);
    const act = (op, id, b) => {
      const before = C.read(s);
      if (op !== 'safety') assert.equal(C.act(s, op, id, b), '');
      U.evaluate(s, C.read(s), t, op, id, before, forecast);
    };
    const light = () => C.read(s).lights.map(l => Number(l.on)).join('');
    for (let step = 0; step < U.seq.length; step++) {
      t.step = step;
      U.prepare(s, t);
      const [, hint, why] = U.seq[step], goal = render();
      assert(!t.won && !t.miss && !t.answer);
      assert.equal(t.points, step);
      assert.equal(goal.includes(hint), !test && hints);
      assert.equal(goal.includes('data-act="hint"'), !test && !hints);
      assert.equal(goal.includes('с помощью'), t.helped);
      assert(!goal.includes(why));
      if (step === 0) {
        const undo = clone({ s, t });
        act('toggle', 'S2');
        assert(!t.won);
        ({ s, t } = undo);
        act('toggle', 'S1');
        assert.equal(light(), '011');
      }
      if (step === 1) {
        act('toggle', 'S1');
        assert.equal(light(), '111');
      }
      if ([2, 5].includes(step)) {
        const right = step === 2 ? 'H1' : variant ? 'H2' : 'H3';
        assert.equal((goal.match(/data-act="answer"/g) || []).length, test || forecast ? 3 : 0);
        assert.equal(C.read(s).affected.QF2.join(), right);
        if (step === 5) assert.equal(C.read(s).labels.QF2, variant ? 'Станок' : 'Верстак');
        if (test || forecast) {
          t.answer = right === 'H1' ? 'H3' : 'H1';
          act('toggle', 'QF2');
          assert(!t.won && t.miss && !t.answer);
          assert.equal(t.points, step);
          assert.equal(render().includes('Включи QF2'), !test);
          act('toggle', 'QF2');
          assert(!t.miss && !t.won);
          t.answer = right;
          assert(render().includes('aria-pressed="true" data-act="answer" data-id="' + right + '"'));
        }
        act('toggle', 'QF2');
        assert.equal(light(), right === 'H1' ? '011' : right === 'H2' ? '101' : '110');
      }
      if (step === 3) {
        act('toggle', 'QF1');
        assert.equal(light(), '000');
      }
      if (step === 4) {
        assert(!s.on.QF1);
        assert.equal(C.read(s).links.S2, '');
        assert(goal.includes('data-act="circuit"'));
        // Раннее включение и подключение к другой группе не засчитываются.
        act('toggle', 'QF1');
        assert.equal(light(), '101');
        assert(t.miss && !t.won);
        act('toggle', 'QF1');
        act('link', 'S2', 'QF2');
        act('toggle', 'QF1');
        assert.equal(light(), '111');
        assert(!t.won);
        act('toggle', 'QF1');
        act('link', 'S2', 'QF3');
        assert(!t.won);
        // Восстановление пройденных действий не повторяет prepare.
        const state = S.simulation.defaults();
        Object.assign(state, { practice: true, trial: { ...state.free, c: s }, task: t, hints, forecast, explain });
        const saved = S.simulation.readSave(clone(state));
        s = saved.trial.c;
        t = saved.task;
        assert.equal(C.read(s).links.S2, 'QF3');
        assert.equal(t.step, 4);
        assert.equal(t.helped, !test && hints);
        act('toggle', 'QF1');
        assert.equal(light(), '111');
      }
      if (step === 6) {
        assert.equal(light(), '111');
        assert(!C.read(s).lights[2].pe);
        act('safety', 'go');
        assert(!t.won && t.miss);
        if (test) assert(!render().includes('Свет не подтверждает'));
        act('safety', 'stop');
        assert.equal(t.tried, test || forecast ? 3 : 1);
      }
      assert(t.won && !t.miss, 'Шаг ' + (step + 1));
      const success = render();
      assert.equal(success.includes(why), explain && (!test || step === 6));
      assert(!success.includes(hint));
      assert.equal(success.includes('data-act="next"'), step !== 6);
      assert.equal(success.includes('data-act="repeat"'), step === 6);
      assert.equal(success.includes('data-act="tasks"'), step === 6);
      checkLinks(success);
      U.evaluate(s, C.read(s), t, 'safety', 'stop', C.read(s), forecast);
      assert.equal(t.points, step + 1, 'Награда за шаг должна начисляться один раз');
    }
    assert.equal(JSON.stringify(free), beforeFree);
    runs++;
  }

// Прогноз должен оставаться обязательным при выключенном общем параметре
// прогноза в настройках свободного исследования.
{
  const s = C.create(), t = U.start(true);
  t.step = 2;
  U.prepare(s, t);
  const before = C.read(s);
  C.act(s, 'toggle', 'QF2');
  U.evaluate(s, C.read(s), t, 'toggle', 'QF2', before, false);
  assert(t.miss && !t.won);
}

// Степень последствий относится к заданному дефекту и стадии. Сама по
// себе смена количества жил не даёт ни балла, ни допуска, ни вероятности.
for (const count of [1, 2, 3]) for (let type = 0; type <= 5; type++) for (let stage = 0; stage <= 3; stage++) {
  const f = { count, type, stage, stopped: false }, html = U.risk(f);
  assert(html.includes('Вероятность не рассчитана'));
  assert(!html.includes('undefined') && !html.includes('NaN'));
  assert.equal((html.match(/<svg /g) || []).length, 1);
  assert.equal(html.includes('7 из 10'), (type === 1 || type === 5) && stage >= 2);
  assert.equal(html.includes('10 из 10'), type === 2 && stage >= 2);
  assert.equal(html.includes('4 из 10'), type === 4 && count > 1 && stage === 3);
  if (type === 0) {
    assert(html.includes('Не оценено') && html.includes('данных недостаточно'));
    assert(html.includes('ПУЭ п. 2.1.21') && html.includes('526.2'));
    assert(html.includes('проводников ' + count));
    assert(html.includes('data-act="papers"'));
  }
  if (type === 2) {
    assert(html.includes('Обрыв PE, лампа светит'));
    assert.equal(html.includes('фаза на корпусе'), stage >= 2);
    assert(html.includes('1.7.139') && html.includes('1.7.144'));
  }
  if (type === 3) assert(html.includes('Обрыв N, лампа погасла'));
  if (type === 5) assert(html.includes('523.5') && html.includes('Группа кабелей'));
  const stop = U.risk({ ...f, stopped: true });
  assert(stop.includes('Опыт остановлен') && stop.includes('data-risk="again"'));
  assert(stop.includes('data-risk-type disabled'));
  assert(!stop.includes('data-risk="stop"'));
  checkLinks(html);
  risks++;
}
assert.equal(S.simulation.readSave({ ...S.simulation.defaults(), risk: { ...U.initial(), type: 5 } }).risk.type, 5);
console.log('OK ·', runs, 'прохождения по', U.seq.length, 'шагов ·', risks, 'состояния опытов, повтор, отмена, восстановление, Anki');
