// Запуск из корня проекта: node tools/test-studio.cjs
// Используем настоящие расчёты и обычную сериализацию сохранённого проекта.
'use strict';
const assert = require('node:assert/strict');
const S = require('./load-app.cjs')(undefined, ['core', 'svg', 'data-formulas', 'engine', 'render-panel', 'studio']);
const E = S.engine, W = S.studio;
const copy = (value) => JSON.parse(JSON.stringify(value));
let checks = 0;
const same = (actual, expected, label) => {
  // Скрипты приложения загружаются в отдельный контекст vm.
  assert.deepEqual(copy(actual), expected, label);
  checks++;
};
const near = (a, b, label) => {
  assert.ok(Math.abs(a - b) < 1e-8, label);
  checks++;
};

// Таблица Excel, заголовок, BOM, переносы строк и десятичная запятая.
const table = '\uFEFFНазвание\tкВт\tм\tТип\tФаза\tУсловия\tАвтомат\tмм²\tПрокладка\tКоэффициент\r\n' +
  ' Свет в холле \t0,35\t15\tlight\tL2\tdry\tb10\t1,5\tA2\t0,9\r\n\r\n' +
  'Котёл\t9\t8\tboiler-el\tL123\tdry\tC16\t2.5\tB2\t1';
const [light, boiler] = W.parse(table);
same([light.name, light.p, light.len, light.kind, light.phase, light.room],
  ['Свет в холле', 0.35, 15, 'light', 'L2', 'dry'], 'TSV, текст и числа');
same([light.dev.curve, light.dev.in, light.sec, light.method, light.factor],
  ['B', 10, 1.5, 'A2', 0.9], 'ТСВ, ручная защита и способ прокладки');
same([boiler.ph, boiler.kind, boiler.sec], [3, 'boiler-el', 2.5], 'трёхфазный потребитель');
const csv = W.parse('Название;кВт;м\nНасос;1,25;12.5\nРезерв;0;0;spare\nМастерская;3;20;custom;3;wet;auto;auto;C;1');
same(csv.length, 3, 'CSV с точкой с запятой');
same([csv[0].kind, csv[0].p, csv[0].len, csv[0].dev.in], ['custom', 1.25, 12.5, 'auto'], 'три обязательных поля');
same([csv[1].p, csv[1].len, csv[2].ph, csv[2].room, csv[2].method], [0, 0, 3, 'wet', 'C'], 'резерв и явная фазность');
const bulk = Array.from({ length: 80 }, (_, i) => 'Группа ' + i + ';1;12').join('\n');
same(W.parse(bulk).length, 80, 'допустимая граница числа строк');
for (const [source, error] of [
  ['', /нет линий/], ['Название;кВт;м', /нет линий/],
  ['Свет;1;10\n\nРозетки;-2;10', /Строка 3.*мощность/],
  [';3;18', /название/], ['<b>Свет<\/b>;1;8', /название/],
  ['Плита;1;10;custom;L1;dry;C10;2.5;C;1;лишнее', /число столбцов/],
  ['Плита;0;10', /мощность/], ['Плита;1e4;10', /мощность/],
  ['Плита;1', /длину/], ['Плита;1;10001', /длину/],
  ['Плита;1;10;no-such-kind', /тип потребителя/],
  ['Плита;1;10;constructor', /тип потребителя/],
  ['Плита;1;10;motor3;L1', /фазу/], ['Плита;1;10;custom;L4', /фазу/],
  ['Плита;1;10;custom;L1;roof', /помещение/],
  ['Плита;1;10;custom;L1;dry;C17', /автомат/],
  ['Плита;1;10;custom;L1;dry;X16', /автомат/],
  ['Плита;1;10;custom;L1;dry;C16;2,4', /сечение/],
  ['Плита;1;10;custom;L1;dry;C16;2,5;A1', /прокладки/],
  ['Плита;1;10;custom;L1;dry;C16;2,5;B2;0', /коэффициент/],
  ['Плита;1;10;custom;L1;dry;C16;2,5;B2;1,03', /коэффициент/],
  [bulk + '\nЛишняя;1;12', /80/], ['Я'.repeat(100001), /100 КБ/]
]) {
  assert.throws(() => W.parse(source), error, source.slice(0, 50));
  checks++;
}

// Модель одновременности. Фазные токи сверяем напрямую с исходными мощностями.
const stove = E.newLine('stove1', 'Плита', { phase: 'L3' });
const motor = E.newLine('motor3');
const three = E.build({ phases: 3, kw: 15, input: { rating: 25 }, lines: [light, boiler, stove, motor] });
const simulate = (...loads) => W.scenario(three, new Set(loads.map((l) => l.id)));
same(simulate(), { amps: { L1: 0, L2: 0, L3: 0 }, kw: 0, spread: 0, over: false }, 'всё выключено');
const balanced = simulate(boiler);
const i3 = 9000 / (Math.sqrt(3) * 400);
for (const ph of ['L1', 'L2', 'L3']) near(balanced.amps[ph], i3, 'симметричная нагрузка ' + ph);
same([balanced.kw, balanced.spread, balanced.over], [9, 0, false], 'суммарная мощность котла');
const mixed = simulate(light, boiler);
near(mixed.amps.L2, i3 + 350 / (230 * 0.95), 'импортированная нагрузка закреплена на L2');
near(mixed.spread, 350 / (230 * 0.95), 'разброс токов');
near(mixed.kw, 9.35, 'сумма включённых нагрузок');
const unbalanced = simulate(stove);
near(unbalanced.amps.L3, 7000 / 230, 'ток однофазной плиты');
same([unbalanced.over, unbalanced.kw], [true, 7], 'перегрузка фазы при свободной мощности');
near(simulate(motor).kw, 4 / 0.85, 'потребляемая мощность с учётом КПД');
const one = E.build({ phases: 1, kw: 5, input: { rating: 40 }, lines: [stove] });
const enabled = new Set([stove.id, 'удалена']);
const single = W.scenario(one, enabled);
same([Object.keys(single.amps), single.kw, single.over, single.spread], [['L1'], 7, true, 0], 'превышение выделенной мощности при допустимом токе');
same(enabled.size, 2, 'расчёт не изменяет выбранные линии');

// Компоновка. 60 % резерва гарантируют пустой ряд, счётчик находится вне DIN-реек.
const cfg = { meter: 'panel', reserve: 60, scheme: 'rcd', lines: [E.newLine('light'), E.newLine('light')] };
const R = E.build(cfg);
const devices = (r) => r.devices.filter((d) => d.rail != null && d !== r.layout.meterPanel);
const slots = (r) => devices(r).map((d) => [d.rail, d.x]);
const original = copy(slots(R));
const [left, right] = R.combs[0].devs;
const index = (id) => devices(R).findIndex((d) => d.id === id);
const input = devices(R)[0];
const plan = W.position(R, right, 1, 3);
same(W.fits(R, plan), true, 'движение за второй аппарат гребёнки');
same([plan.slots[index(left)], plan.slots[index(right)]], [[1, 1], [1, 3]], 'сохранён шаг гребёнки');
same(slots(R), original, 'предпросмотр без изменения исходной модели');
same(W.position(R, R.layout.meterPanel.id, 0, 1), null, 'панельный счётчик не занимает модули');
same(W.position(R, 'не существует', 0, 0), null, 'неизвестный аппарат');
for (const [rail, x, ok] of [
  [1, 0.5, true], [1, 0.25, false], [1, -1, false],
  [1, R.layout.W - input.w, true], [1, R.layout.W - input.w + 0.5, false],
  [-1, 0, false], [R.layout.rails, 0, false], [1.5, 0, false], [0, 1, false]
]) same(W.fits(R, W.position(R, input.id, rail, x)), ok, 'граница рейки ' + rail + ', ' + x);
for (const change of [
  (p) => { p.key = 'другая схема'; },
  (p) => { p.slots.pop(); },
  (p) => { p.slots[0] = null; },
  (p) => { p.slots[0][1] = NaN; },
  (p) => { p.slots[index(left)][0] = 2; },
  (p) => { p.slots[index(right)][1] += 1; }
]) {
  const bad = copy(plan);
  change(bad);
  same(W.fits(R, bad), false, 'повреждённая или разделённая группа');
  R.cfg.railPlan = bad;
  W.restoreLayout(R);
  same(slots(R), original, 'некорректный план не восстанавливается частично');
}
R.cfg.railPlan = copy(plan);
W.restoreLayout(R);
same(slots(R), copy(plan.slots), 'прямое восстановление плана');
const loaded = E.build(copy({ ...cfg, railPlan: plan }));
same(slots(loaded), copy(plan.slots), 'автоматическое восстановление после сохранения JSON');
same(loaded.steps.some((s) => s.text.includes('Ручная раскладка')), true, 'шаги отражают ручную компоновку');
const changed = { ...cfg, lines: [...cfg.lines, E.newLine('sockets')] };
same(slots(E.build({ ...changed, railPlan: plan })), copy(slots(E.build(changed))), 'устаревший план не меняет новый состав щита');

// Расценки. Неизвестная цена отличается от нулевой, метры могут быть дробными.
const bom = [
  { name: 'Автомат', qty: 3, unit: 'шт' }, { name: 'Провод', qty: 1.75, unit: 'м' },
  { name: 'Шина', qty: 1, unit: 'шт' }, { name: 'Корпус', qty: 1, unit: 'шт' }
];
const prices = { Автомат: { price: '10.02', code: 'A-7' }, Провод: { price: 3.33 }, Шина: { price: '0' } };
const cost = W.cost(bom, prices);
same([cost.sum, cost.count], [35.89, 3], 'итог после округления каждой позиции до копеек');
same(cost.rows[0], ['Автомат', 3, 'шт', 'A-7', 10.02, 30.06], 'артикул и цена');
same(cost.rows[1], ['Провод', 1.75, 'м', '', 3.33, 5.83], 'дробный метраж');
same(cost.rows[2].slice(-2), [0, 0], 'нулевая цена введена явно');
same(cost.rows[3].slice(-2), ['', ''], 'позиция без цены');
for (const price of ['', 'нет цены', -1, 1e9 + 1, Infinity]) {
  const total = W.cost(bom, { Автомат: { price } });
  same([total.count, total.sum], [0, 0], 'недопустимая цена ' + price);
}
same(W.csv([['Поз.; "А"', '2\nм', null], ['Арт.', 42, 0]]),
  '\uFEFF"Поз.; ""А""";"2\nм";""\r\n"Арт.";"42";"0"', 'CSV, BOM, CRLF, кавычки и переносы строк');
for (const name of ['=1+1', '  +100', '-2', '\t@A1']) {
  same(W.csv([[name]]), "\uFEFF\"'" + name + '"', 'защита текстовых ячеек от формул');
}
console.log('Конструктор. Проверок пройдено: ' + checks + '. Ошибок: 0.');
