/* Учебная копия щита. Внутри щита все соединения, включая разрывы, живут
   только в edCore. У линии дополнительно указаны конечные точки в комнате
   и сторона выключателя, от которой приходит фаза светильника. */
(function () {
  'use strict';
  const S = window.SHK, K = S.edCore;
  const rooms = Object.freeze(['Мастерская', 'Прихожая', 'Двор']);
  const zones = ['top', 'bottom', 'left', 'right'];
  const cores = ['L', 'N', 'PE'];
  const copy = x => JSON.parse(JSON.stringify(x));
  const device = (P, id) => P.devs.find(d => d.id === id);
  const at = (P, line, core) => P.wires.find(w => [w.a, w.b].some(e => e.line === line && e.core === core));
  const lamps = P => P.lines.filter(l => l.lamp).sort((a, b) => a.lamp.localeCompare(b.lamp));
  const terminal = (d, output) => ({ dev: d.id, term: K.passPairs(d)[0][+output] });
  const slot = (b, i) => ({ bus: b.id, slot: i });
  const end = (l, core) => ({ line: l.id, core });

  // Не догадка по типу или току. Ровно одно совпадение производителя и артикула.
  function product(d) {
    if (!d) return null;
    const art = K.artOf(d), brand = S.edLib.BRANDS[d.brand]?.name || d.brand;
    if (!art || !brand) return null;
    const found = (S.products || []).filter(p => p.art === art && p.brand === brand);
    return found.length === 1 ? found[0] : null;
  }

  function create(mode = 'ready') {
    const large = mode === 'large', empty = mode === 'empty';
    const P = large ? K.template('light') : K.blank(1, 4);
    P.name = large ? 'Мастерская · большой щит' : 'Мастерская · свет';
    P.feed = { phases: 1, earthing: 'TN-S' };
    P.ducts = large;
    P.wireStyle = large ? 'duct' : 'loop';
    const on = {}, count = large ? P.mods - 1 : rooms.length;
    P.buses.forEach(b => {
      b.n = count + 1;
      b.x = Math.floor(K.busMaxX(P, b) / 2);
    });
    for (let i = 0; i < P.mods * P.rows; i++) {
      const d = S.edLib.make('iek-va4729', { poles: 1, In: i ? 10 : 25, curve: 'C' });
      d.id = K.nextId(P, d.type);
      d.label = i ? rooms[i - 1] || 'Резерв' : 'Ввод';
      d.row = Math.floor(i / P.mods);
      d.x = i % P.mods;
      P.devs.push(d);
      on[d.id] = i <= rooms.length;
    }
    const [main, first] = P.devs;
    P.combs.push({ id: 'C1', conds: ['L'], kind: 'PIN', devs: P.devs.slice(1, count + 1).map(d => d.id) });
    function supply(a, b, cond) {
      const num = K.nextWireNum(P);
      P.wires.push({ id: 'w' + num, a, b, cond, mm2: 4, num });
    }
    supply({ feed: 'L' }, terminal(main, false), 'L');
    supply(terminal(main, true), terminal(first, false), 'L');
    P.buses.forEach(b => supply({ feed: b.kind }, slot(b, 0), b.kind));
    for (let i = 1; i <= count; i++) {
      const { line, wires, err } = K.autoLine(P, P.devs[i].id);
      if (err) throw new Error(err);
      // Стабильные ссылки на одни и те же линии и жилы при новом прохождении.
      line.id = 'L' + i;
      wires.forEach(w => {
        w.id = 'w' + w.num;
        w.b.line = line.id;
      });
      if (i > rooms.length) continue;
      line.switchId = 'S' + i;
      line.lamp = 'H' + i;
      line.from = empty ? '' : line.switchId;
      on[line.switchId] = true;
    }
    if (empty) P.wires = P.wires.filter(w => !(w.b.line && w.b.core === 'L'));
    K.sync(P);
    return { version: 1, project: large ? 'workshop-96' : 'workshop-4', P, on };
  }

  // Пассивные сети редактора отвечают за фактическую разводку. Отдельная
  // копия сетей получает только замкнутые контакты. Она живёт один расчёт.
  function circuit(P, on) {
    const fixed = K.nets(P), active = K.nets(P), outputs = new Map(), incoming = new Map();
    const same = (a, b) => active.find(a) === active.find(b);
    for (const d of P.devs) {
      for (const [top, bottom] of K.passPairs(d)) {
        const a = K.keyOf({ dev: d.id, term: top }), b = K.keyOf({ dev: d.id, term: bottom });
        const root = fixed.find(b);
        outputs.set(root, outputs.has(root) ? null : { id: d.id, a });
        if (on[d.id] === true) active.union(a, b);
      }
    }
    for (const w of P.wires) {
      if (w.a.line || w.b.line) continue;
      const root = fixed.find(K.keyOf(w.a));
      if (!incoming.has(root)) incoming.set(root, []);
      incoming.get(root).push(w.id);
    }
    function trace(l) {
      const path = [], wireIds = [], seen = new Set(), wire = at(P, l.id, 'L');
      if (wire) wireIds.push(wire.id);
      let net = fixed.find(K.keyOf(end(l, 'L'))), bad = false;
      while (net !== fixed.find('f:L')) {
        if (!outputs.has(net)) break;
        const d = outputs.get(net);
        if (!d || seen.has(net)) { bad = true; break; }
        seen.add(net);
        path.unshift(d.id);
        net = fixed.find(d.a);
        wireIds.unshift(...(incoming.get(net) || []));
      }
      const connected = net === fixed.find('f:L');
      if (connected && (path.length !== 2 || path[0] !== 'QF1')) bad = true;
      return { path, wireIds, bad, connected };
    }
    return { active, same, trace, incoming };
  }

  function busInfo(P, b) {
    const used = K.usedAt(P, 'b:' + b.id), missing = b.pending?.length || 0;
    const axis = K.vert(b.zone) ? 'Вертикальное' : 'Горизонтальное';
    const note = axis + ' крепление показано условно. Данных о допустимой ориентации этой шины нет.';
    return { id: b.id, kind: b.kind, n: b.n, zone: b.zone, used, missing, note, mm: K.busGeo(P, b).w };
  }

  function read({ P, on }) {
    const { active, same, trace, incoming } = circuit(P, on);
    const affected = {}, labels = {}, links = {}, feedAt = {}, warnings = [], routes = new Map();
    const buses = P.buses.map(b => busInfo(P, b));
    const capacity = Array.from({ length: P.rows }, (_, k) => K.cap(P, k)).reduce((a, b) => a + b, 0);
    const free = capacity - P.devs.reduce((n, d) => n + d.w, 0);
    for (const d of P.devs) {
      labels[d.id] = d.label;
      affected[d.id] = [];
    }
    for (const b of buses) {
      if (b.missing) warnings.push('Шина ' + b.kind + ' · без зажима осталось жил — ' + b.missing + '.');
    }
    const lines = lamps(P);
    for (const l of lines) {
      const route = trace(l), sw = l.switchId;
      routes.set(sw, route);
      links[sw] = route.path.at(-1) || '';
      links[l.lamp] = l.from;
      labels[sw] = labels[l.lamp] = l.name;
      affected[sw] = [];
      if (on[sw] === true) active.union(K.keyOf(end(l, 'L')), 'sw:' + sw);
      if (l.from) active.union('sw:' + l.from, 'h:' + l.lamp);
    }
    const fault = K.faults(P).length > 0;
    for (const l of lines) {
      const route = routes.get(l.switchId);
      feedAt[l.switchId] = !fault && !route.bad && same('f:L', K.keyOf(end(l, 'L')));
    }
    const lights = lines.map(l => {
      const id = l.lamp, sw = l.from, route = routes.get(sw);
      const path = [...(route?.path || []), ...(sw ? [sw] : []), id];
      const breaker = links[sw] || '', wireIds = [...(route?.wireIds || [])];
      const neutral = same('f:N', K.keyOf(end(l, 'N'))), pe = same('f:PE', K.keyOf(end(l, 'PE')));
      const wireN = at(P, l.id, 'N');
      if (wireN) wireIds.push(wireN.id);
      if (neutral) wireIds.push(...(incoming.get(active.find('f:N')) || []));
      const phase = same('f:L', 'h:' + id);
      const unknown = fault || (sw && !route) || !!route?.bad || path.slice(0, -1).some(x => typeof on[x] !== 'boolean');
      const lit = !unknown && phase && neutral;
      const off = path.slice(0, -1).find(x => !on[x]);
      let why;
      if (unknown) why = 'Схема неоднозначна. Работа светильника не определена.';
      else if (!sw) why = 'Светильник отсоединён от выключателя.';
      else if (!breaker) why = 'Нет связи от автомата к ' + sw + '.';
      else if (!route.connected) why = 'Разрыв в щите. Питание до ' + breaker + ' не доходит.';
      else if (off === 'QF1') why = 'Отключён общий ввод. Все группы остались без питания.';
      else if (off === sw) why = 'Выключатель ' + sw + ' разомкнул цепь светильника.';
      else if (off) why = 'Автомат ' + off + ' разомкнул цепь группы.';
      else if (!neutral) why = 'Цепь разомкнута по N. Фаза доходит до светильника.';
      else if (lit) why = 'Замкнуты ' + path.slice(0, -1).join(' → ') + '. Через лампу и N проходит ток.';
      else why = 'Путь от ввода не прослеживается.';
      if (!pe) {
        why += ' Связь с PE потеряна.';
        warnings.push(l.name + ' · разрыв PE. Свет не показывает наличие защитной связи.');
      }
      if (!neutral) warnings.push(l.name + ' · разрыв N.');
      if (unknown) warnings.push(l.name + ' · схема не определена.');
      if (!unknown) for (const control of path.slice(0, -1)) affected[control].push(id);
      return { id, name: l.name, line: l.id, switchId: sw, breaker, on: lit, phase, neutral, pe, why, path, wireIds, unknown };
    });
    for (const id of new Set(lines.map(l => links[l.switchId]).filter(Boolean))) {
      if (K.usedAt(P, K.keyOf(terminal(device(P, id), true))) > 1) {
        warnings.push(id + ' · два проводника в одном зажиме. Данных о допустимости сочетания недостаточно.');
      }
    }
    return { lights, affected, labels, links, feedAt, warnings, buses, capacity, free };
  }

  // Два опыта на одной разводке. Меняются только временные положения
  // органов управления. Потеря фазы на входе лампы и погасший свет —
  // разные наблюдения, особенно при оборванном N.
  function probe(s, id) {
    const result = { actual: [], possible: [], blocked: [], unknown: false, isolated: [] };
    const { P, on } = s;
    if (!device(P, id) || typeof on[id] !== 'boolean') return { ...result, unknown: true };
    const compare = states => [true, false].map(value => read({ P, on: { ...states, [id]: value } }).lights);
    const [up, down] = compare(on);
    const other = Object.keys(on).filter(k => k !== id && on[k] === false);
    const [all, cut] = other.length ? compare(Object.fromEntries(
      Object.entries(on).map(([k, value]) => [k, value === false ? true : value])
    )) : [up, down];
    let groups;
    for (const [i, lamp] of all.entries()) {
      const unknown = lamp.unknown || cut[i].unknown || up[i].unknown || down[i].unknown;
      if (unknown) {
        result.unknown = true;
        // При неоднозначном пути read не приписывает лампу одному автомату.
        // Для списка непрослеживаемых ветвей нужны все кандидаты из edCore.
        groups ??= K.groups(P);
        const group = groups.find(g => g.l.switchId === lamp.switchId);
        if (lamp.path.includes(id) || group?.chain.some(d => d.id === id)) result.blocked.push(lamp.id);
        continue;
      }
      if (up[i].on !== down[i].on) result.actual.push(lamp.id);
      if (lamp.on !== cut[i].on) result.possible.push(lamp.id);
      else if (lamp.path.includes(id)) result.blocked.push(lamp.id);
      if (lamp.phase && !cut[i].phase) result.isolated.push(lamp.id);
    }
    return result;
  }

  // Смена клеммы не создаёт ещё одну позицию провода. При разрыве
  // снимаем провод из ведомости и из сети. Переустановка сохраняет ID.
  function reconnect(P, l, core, source) {
    const old = at(P, l.id, core);
    if (!source) {
      if (old) P.wires.splice(P.wires.indexOf(old), 1);
      return '';
    }
    const num = 5 + 3 * (l.num - 1) + cores.indexOf(core);
    const next = { id: 'w' + num, num, mm2: l.mm2, ...old, cond: core, a: source, b: end(l, core) };
    const rest = { ...P, wires: P.wires.filter(w => w !== old) };
    if (source.dev && K.usedAt(rest, K.keyOf(source)) >= 2) return 'В учебной схеме у этого выхода уже две жилы. Сначала отсоедини одну.';
    const error = K.canWire(rest, next);
    if (error) return error;
    if (old) Object.assign(old, next);
    else P.wires.push(next);
    return '';
  }

  // Полная шина не приводит к двум проводникам на последнем винте.
  // Отложенные жилы возвращаются только после появления отдельных мест.
  function changeBus(P, id, options) {
    const b = P.buses.find(b => b.id === id);
    if (!b || !options) return 'Выбери шину и её положение.';
    const { n = b.n, zone = b.zone } = options;
    if (!Number.isInteger(n) || n < 2 || n > 48 || !zones.includes(zone)) return 'Проверь размер и положение шины.';
    const next = { ...b, n, zone }, room = K.busMaxX(P, next);
    if (room < 0) return 'Шине здесь тесно. Поверни её, укороти или выбери корпус больше.';
    const other = { ...P, buses: P.buses.filter(v => v !== b) };
    let x = K.busPlace(other, next, zone, room / 2);
    for (let i = 0; x == null && i <= room; i++) x = K.busPlace(other, next, zone, i);
    if (x == null) return 'Эта сторона занята. Выбери другую или смени корпус.';
    Object.assign(b, { zone, n, x });
    const pending = b.pending || [];
    P.wires = P.wires.filter(w => {
      if (![w.a, w.b].some(e => e.bus === id && e.slot >= n)) return true;
      pending.push(w);
      return false;
    });
    while (pending.length && K.busFree(P, b) >= 0) {
      const w = pending.shift();
      (w.a.bus === id ? w.a : w.b).slot = K.busFree(P, b);
      P.wires.push(w);
    }
    if (pending.length) b.pending = pending;
    else delete b.pending;
    return '';
  }

  function act(s, op, a, b) {
    const { P, on } = s;
    if (op === 'reserve') {
      if (s.project !== 'workshop-4' || ![1, -1].includes(a)) return 'Для проверки резерва выбери учебный щит.';
      if (a === 1) {
        const d = S.edLib.make('iek-va4729', { poles: 1, In: 10, curve: 'C' });
        const x = P.devs.length;
        if (!K.fits(P, 0, x, d.w)) return 'Рейка заполнена. Перестановка шин не добавит места на рейке. Выбери корпус больше.';
        d.id = K.nextId(P, d.type);
        Object.assign(d, { row: 0, x, label: 'Резерв' });
        P.devs.push(d);
        on[d.id] = false;
      } else {
        const last = P.devs.at(-1);
        if (P.devs.length <= 4) return 'Резервных автоматов пока нет.';
        if (P.wires.some(w => w.a.dev === last.id || w.b.dev === last.id)) return 'У аппарата есть подключения.';
        P.devs.pop();
        delete on[last.id];
      }
      return '';
    }
    if (op !== 'case' && typeof a !== 'string') return 'Выбери деталь.';
    if (op === 'toggle' && Object.hasOwn(on, a)) {
      on[a] = !on[a];
      return '';
    }
    if (op === 'rating') {
      const d = device(P, a);
      if (!d || !P.devs.slice(0, rooms.length + 1).includes(d) || !S.simPower?.ratings.includes(b) ||
        !product({ ...d, In: b })) return 'Выбери доступный номинал автомата из каталога.';
      // Тот же аппарат на рейке. Артикул, надпись и смету edCore выводит из In.
      d.In = b;
      return '';
    }
    if (op === 'section') {
      const l = P.lines.find(v => v.switchId === a);
      if (!l || !S.simPower?.sections.includes(b)) return 'Выбери линию и доступное сечение.';
      l.mm2 = b;
      l.cable = l.cable.replace(/×[\d,]+$/, '×' + String(b).replace('.', ','));
      // Даже временно снятая с шины жила принадлежит тому же кабелю.
      for (const w of [...P.wires, ...P.buses.flatMap(bus => bus.pending || [])]) {
        if (w.a.line === l.id || w.b.line === l.id) w.mm2 = b;
      }
      return '';
    }
    if (op === 'label' && device(P, a)) {
      if (typeof b !== 'string' || b.length > 64 || /[<>\x00-\x1f]/.test(b)) return 'Проверь подпись. До 64 символов в одну строку.';
      device(P, a).label = b.trim();
      return '';
    }
    if (op === 'link') {
      if (typeof b !== 'string') return 'Выбери источник или разрыв.';
      const input = P.lines.find(l => l.switchId === a);
      if (input) {
        if (b === '') return reconnect(P, input, 'L', null);
        const d = device(P, b);
        if (!d || !P.devs.slice(1, rooms.length + 1).includes(d)) return 'Выбери групповой автомат освещения.';
        return reconnect(P, input, 'L', terminal(d, true));
      }
      const l = P.lines.find(l => l.lamp === a);
      if (!l || (b !== '' && !P.lines.some(x => x.switchId === b))) return 'Выбери выключатель для светильника.';
      l.from = b;
      return '';
    }
    if (op === 'core' && ['N', 'PE'].includes(b)) {
      const l = P.lines.find(l => l.lamp === a), bus = P.buses.find(v => v.kind === b);
      if (!l || !bus) return 'Линия или шина не найдена.';
      if (at(P, l.id, b)) return reconnect(P, l, b, null);
      const i = K.busFree(P, bus);
      if (i < 0) return 'На шине ' + b + ' нет свободного зажима.';
      const error = reconnect(P, l, b, slot(bus, i));
      if (!error && bus.pending) bus.pending = bus.pending.filter(w => w.b.line !== l.id && w.a.line !== l.id);
      return error;
    }
    if (op === 'bus') return changeBus(P, a, b);
    if (op === 'case' && [4, 8, 12].includes(a)) {
      const next = { ...P, rows: 1, mods: a };
      if (P.buses.some(v => K.busMaxX(next, v) < 0)) return 'Длинная шина не помещается. Сначала поверни или укороти её.';
      // resize ограничивает длину всех шин шириной рейки. В учебной
      // компоновке боковая шина использует высоту отсека. Сохраняем её длину.
      if (P.devs.some(d => d.row || d.x + d.w > a)) return 'Аппараты не помещаются на рейке. Нужен корпус больше.';
      next.buses = copy(P.buses);
      for (const bus of next.buses) bus.x = Math.min(bus.x, K.busMaxX(next, bus));
      if (K.busBad(next)) return 'Шины пересекаются. Размести их на разных сторонах.';
      P.mods = a;
      P.buses = next.buses;
      K.sync(P);
      return '';
    }
    return 'Действие не подходит для выбранной детали.';
  }

  // Чужой JSON не попадает в редактор. Создаём проект заново и переносим
  // только изменяемые в игре параметры. Любая геометрия, цвета, надписи из
  // сторонних полей и лишние сущности остаются за пределами модели.
  const list = (xs, n) => Array.isArray(xs) && xs.length === n;
  const match = (a, b, keys) => keys.every(k => a[k] === b[k]);
  const equalList = (a, b) => list(a, b.length) && b.every((v, i) => v === a[i]);
  function restore(raw) {
    try {
      if (raw?.version !== 1 || !['workshop-4', 'workshop-96'].includes(raw.project)) return null;
      const src = raw.P, large = raw.project === 'workshop-96';
      if (src.v !== 1 || src.rows !== (large ? 4 : 1) || !(large ? [24] : [4, 8, 12]).includes(src.mods)) return null;
      if (!Array.isArray(src.devs) || (large ? src.devs.length !== 96 : src.devs.length < 4 || src.devs.length > src.mods) ||
        !list(src.lines, large ? 23 : 3) || !Array.isArray(src.wires) || src.wires.length > 73 ||
        !list(src.combs, 1) || !list(src.buses, 2) || src.feed.phases !== 1 || src.feed.earthing !== 'TN-S') return null;
      const s = create(large ? 'large' : 'ready'), { P, on } = s;
      if (!large && act(s, 'case', src.mods)) return null;
      while (P.devs.length < src.devs.length) if (act(s, 'reserve', 1)) return null;
      for (const id of Object.keys(on)) {
        if (typeof raw.on[id] !== 'boolean') return null;
        on[id] = raw.on[id];
      }
      for (const [i, d] of P.devs.entries()) {
        const original = src.devs[i];
        if (original.In !== d.In && act(s, 'rating', d.id, original.In)) return null;
        if (!match(original, d, ['id', 'type', 'brand', 'sid', 'poles', 'curve', 'In', 'w', 'x', 'row']) ||
          act(s, 'label', d.id, original.label)) return null;
      }
      const c = P.combs[0], savedComb = src.combs[0];
      if (!match(c, savedComb, ['id', 'kind']) || !equalList(savedComb.devs, c.devs) || !equalList(savedComb.conds, c.conds)) return null;
      for (const [i, l] of P.lines.entries()) {
        const old = src.lines[i];
        if (old.mm2 !== l.mm2 && act(s, 'section', l.switchId, old.mm2)) return null;
        if (!match(l, old, ['id', 'num', 'switchId', 'lamp', 'mm2']) || !equalList(old.cores, l.cores) ||
          !Number.isFinite(old.len) || old.len < 0 || old.len > 1e5) return null;
        l.len = old.len;
        if (l.lamp && act(s, 'link', l.lamp, old.from)) return null;
      }
      for (const [i, b] of P.buses.entries()) {
        const saved = src.buses[i];
        if (!match(saved, b, ['id', 'kind']) || !zones.includes(saved.zone) || !Number.isInteger(saved.n) ||
          saved.n < 2 || saved.n > 48 || !Number.isFinite(saved.x)) return null;
        Object.assign(b, { zone: saved.zone, n: saved.n, x: saved.x });
      }
      if (K.busBad(P)) return null;
      // Каждая жила бывает либо установлена, либо отложена из-за нехватки
      // мест, либо снята. Номера выводятся из эталона один раз при создании.
      const pool = new Map(P.wires.map(w => [w.id, w])), occupied = new Set();
      function readWire(input, pending) {
        const w = pool.get(input.id);
        if (!w || !match(w, input, ['num', 'cond', 'mm2'])) return null;
        pool.delete(w.id);
        const a = input.a, b = input.b;
        if (!match(w.b, b, Object.keys(w.b))) return null;
        if (!w.b.line) {
          if (pending || !match(w.a, a, Object.keys(w.a))) return null;
        } else if (w.cond === 'L') {
          if (pending || !P.devs.slice(1, P.lines.length + 1).some(d => d.id === a.dev) || a.term !== w.a.term) return null;
          w.a.dev = a.dev;
        } else {
          const bus = P.buses.find(v => v.id === w.a.bus);
          if (a.bus !== bus.id || !Number.isInteger(a.slot) || a.slot < 1 || a.slot >= 48) return null;
          if (pending) {
            if (pending !== bus) return null;
          } else {
            const key = bus.id + '/' + a.slot;
            if (a.slot >= bus.n || occupied.has(key)) return null;
            occupied.add(key);
          }
          w.a.slot = a.slot;
        }
        return w;
      }
      P.wires = src.wires.map(w => readWire(w, null));
      if (P.wires.includes(null) || ['w1', 'w2', 'w3', 'w4'].some(id => pool.has(id))) return null;
      for (const [i, b] of P.buses.entries()) {
        const pending = src.buses[i].pending;
        if (pending == null) continue;
        if (!Array.isArray(pending) || pending.length > P.lines.length) return null;
        b.pending = pending.map(w => readWire(w, b));
        if (b.pending.includes(null)) return null;
      }
      if (K.validate(P).length || K.faults(P).length || read(s).lights.some(l => l.unknown)) return null;
      return s;
    } catch { return null; }
  }

  S.simCircuit = { rooms, create, read, probe, act, product, restore, valid: s => !!restore(s), clone: copy };
})();
