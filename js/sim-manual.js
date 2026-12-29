/* Предметные действия на отдельном учебном стенде без источника питания.
   Углы, пороги жестов и время удержания относятся только к управлению игрой.
   Ни одно действие на стенде не меняет сеть щита или состояние приборов. */
(function () {
  'use strict';
  const S = window.SHK, maxTurn = 2 * Math.PI;
  const grip = ['hand', 'pliers', 'longnose'], drivers = ['driver', 'torque', 'screwgun'];
  const cutters = ['cutters', 'shears', 'nippers'];
  const cm = x => Math.round(x * 100 + 1e-10);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const inside = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;
  const position = (x, y) => inside(x, -500, 500) && inside(y, -300, -220);
  const fresh = () => ({
    bolt: 0, pin: 0, pull: 0, angle: 0, mark: null,
    hole: false, trim: false, groove: false, strip: false, light: false, tested: false
  });

  function ensure(w) {
    const f = w.field || S.simField.ensure(w);
    f.seat ??= '';
    f.turns ??= 0;
    f.board ??= fresh();
    return f;
  }

  // Срез состояния для отмены одного жеста. История, ящик, комната и
  // результаты заданий остаются в общей копии тренажёра.
  function memento(w) {
    const f = ensure(w), { seat, turns, cut, mark, stripped, attached, crimped, measure, tape, memo } = f;
    const board = { ...f.board, mark: f.board.mark?.slice() || null };
    return { field: { seat, turns, cut, mark, stripped, attached, crimped, measure, tape, memo, board } };
  }

  function restore(w, src) {
    const f = ensure(w), old = src?.field || {}, b = old.board;
    f.cut = inside(old.cut, .05, 1) ? cm(old.cut) / 100 : 1;
    f.mark = clamp(inside(old.mark, .05, 1) ? cm(old.mark) : 60, 5, Math.max(5, cm(f.cut) - 1)) / 100;
    f.stripped = old.stripped === true;
    f.attached = f.stripped && old.attached === true;
    f.crimped = f.attached && old.crimped === true;
    f.measure = old.measure === true;
    f.tape = old.tape === true;
    f.memo = typeof old.memo === 'string' ? old.memo.slice(0, 110) : '';
    f.seat = f.stripped && (!f.attached || f.crimped) && typeof old.seat === 'string' &&
      /^QF[1-4]$/.test(old.seat) ? old.seat : '';
    f.turns = f.seat && inside(old.turns, 0, maxTurn) ? old.turns : 0;
    const out = f.board = fresh();
    if (b) {
      for (const key of Object.keys(out)) if (typeof out[key] === 'boolean') out[key] = b[key] === true;
      if (inside(b.bolt, 0, maxTurn)) out.bolt = b.bolt;
      if (Number.isInteger(b.pin) && inside(b.pin, 0, 3)) out.pin = b.pin;
      if (inside(b.pull, 0, 100)) out.pull = b.pull;
      if (inside(b.angle, -90, 90)) out.angle = b.angle;
      if (Array.isArray(b.mark) && b.mark.length === 2 && position(...b.mark)) out.mark = b.mark.slice();
    }
    return f;
  }

  const prompts = {
    hand: 'Перетащи зачищенный конец в отверстие или коснись конца для наконечника.',
    cutters: 'Нажми на провод в месте реза.',
    driver: 'Веди отвёртку по кругу на винте над вставленной жилой.',
    meter: 'Коснись зажима стенда или розетки в комнате.',
    tape: 'Коснись провода, чтобы измерить его длину.',
    drill: 'Удерживай дрель на пробной панели.',
    knife: 'Потяни за правый конец изоляции на образце.',
    saw: 'Проведи ножовкой по рейке на панели.',
    pencil: 'Коснись провода или панели для отметки.',
    level: 'Проведи уровнем вдоль рейки, чтобы сравнить с горизонталью.',
    wrench: 'Поверни ключ по кругу на крепеже панели.',
    hammer: 'Постучи по штифту на пробной панели.',
    light: 'Коснись панели, чтобы переключить подсветку.',
    caliper: 'Измерь длину отрезка касанием провода.',
    pull: 'Тяни протяжку вдоль канала на панели.',
    shears: 'Нажми кабелерезом на нужную точку образца.',
    nippers: 'Выбери место реза нажатием на провод.',
    screwgun: 'Поверни инструмент на винте стенда или крепеже панели.',
    scissors: 'Нажми на панели, чтобы отрезать полоску для маркировки.',
    labeler: 'Коснись провода для метки длины.',
    hex: 'Вращай шестигранник на крепеже панели.',
    tester: 'Коснись розетки в комнате или проверь индикацию на панели.',
    timer: 'Удерживай на стенде, чтобы измерить время касания.',
    calc: 'Коснись провода, чтобы вычислить длину снятой части.',
    ind2: 'Коснись зажима стенда или розетки в комнате.',
    clamps: 'Коснись провода или выбери розетку для тока группы.',
    megger: 'Удерживай на пробной панели для демонстрации шкалы.',
    mft: 'Коснись зажима для проверки связи с образцом.',
    detector: 'Проведи по пробной панели, чтобы найти канал.',
    pyro: 'Коснись поверхности стенда или выбери розетку для модели нагрева.',
    stripper: 'Захвати и потяни изоляцию на правом конце.',
    crimper: 'Нажми на надетый наконечник на правом конце.',
    torque: 'Вращай отвёртку на винте. В игре показан только угол.',
    chaser: 'Проведи по пробной панели, чтобы сделать канавку.'
  };
  function hint(tool, f = {}) {
    if (f.seat && f.turns === maxTurn && !f.retained) {
      if (grip.includes(tool)) return 'Потяни за жилу у зажима, чтобы проверить удержание.';
      if (drivers.includes(tool)) return 'Отложи отвёртку и потяни за жилу.';
    }
    if (grip.includes(tool)) {
      if (f.seat) return f.turns === maxTurn ? 'Ослабь винт против часовой стрелки.' : 'Потяни за конец, чтобы вынуть жилу.';
      if (!f.stripped) return 'Сначала сними изоляцию на правом конце образца.';
      if (f.attached && !f.crimped) return 'На конце свободный наконечник. Возьми кримпер.';
      if (f.crimped) return 'Перетащи конец с наконечником в отверстие автомата.';
      return prompts.hand;
    }
    if (drivers.includes(tool) && f.turns === maxTurn) return 'Веди по кругу против часовой стрелки для ослабления.';
    return Object.hasOwn(prompts, tool) ? prompts[tool] : 'Выбери инструмент из ящика.';
  }

  function done(f, text) { f.memo = text; return ''; }
  function rotate(f, part, key, turn, name) {
    if (!turn) return 'Веди инструмент по кругу вокруг винта.';
    // Убираем только погрешность суммы частичных поворотов.
    const raw = part[key] + turn;
    const next = raw >= maxTurn - 1e-5 ? maxTurn : raw <= 1e-5 ? 0 : raw;
    if (next === part[key]) return next ? 'Достигнут предел учебного хода.' : 'Винт уже ослаблен.';
    part[key] = next;
    const status = next === maxTurn ? ' · учебный ход завершён' : next ? '' : ' · ослаблен';
    const degrees = next === maxTurn ? 360 : Math.floor(next * 180 / Math.PI);
    return done(f, name + ' · ' + degrees + '°' + status);
  }

  function panel(f, g, distance) {
    const b = f.board;
    switch (f.tool) {
      case 'drill':
        if (b.hole) return 'Отверстие уже есть.';
        if (!(g.held >= 300)) return hint(f.tool);
        b.hole = true;
        return done(f, 'В пробной панели появилось отверстие');
      case 'hammer':
        if (b.pin === 3) return 'Штифт уже посажен.';
        return done(f, 'Штифт · удар ' + (++b.pin) + ' из 3');
      case 'hex': case 'wrench': case 'screwgun':
        return rotate(f, b, 'bolt', g.turn, 'Крепёж панели');
      case 'light':
        b.light = !b.light;
        return done(f, b.light ? 'Подсветка включена' : 'Подсветка выключена');
      case 'pencil':
        if (!position(g.x, g.y)) return 'Поставь точку на пробной панели.';
        b.mark = [Math.round(g.x), Math.round(g.y)];
        return done(f, 'Метка · ' + (500 + b.mark[0]) + ' мм от левого края');
      case 'level': {
        if (distance < 10) return hint(f.tool);
        const angle = Math.atan2(g.dy || 0, g.dx || 0) * 180 / Math.PI;
        b.angle = Math.round(((angle + 270) % 180 - 90) * 10) / 10;
        return done(f, 'Отклонение от горизонтали · ' + S.fmt(Math.abs(b.angle), 1) + '°');
      }
      case 'saw':
        if (b.trim) return 'Рейка уже укорочена.';
        if (distance < 10) return hint(f.tool);
        b.trim = true;
        return done(f, 'Рейка на панели укорочена');
      case 'chaser':
        if (b.groove) return 'Канавка уже сделана.';
        if (distance < 10) return hint(f.tool);
        b.groove = true;
        return done(f, 'На панели появилась канавка');
      case 'pull': {
        if (!(Math.abs(g.dx) >= 2)) return hint(f.tool);
        const n = clamp(b.pull + Math.round(g.dx), 0, 100);
        if (n === b.pull) return 'Достигнут край канала. Потяни обратно.';
        b.pull = n;
        return done(f, 'В канале · ' + n + ' мм протяжки');
      }
      case 'scissors':
        if (b.strip) return 'Полоска уже отрезана.';
        b.strip = true;
        return done(f, 'Отрезана полоска для маркировки');
      case 'megger':
        if (!(g.held >= 500)) return hint(f.tool);
        b.tested = true;
        return done(f, 'Демонстрация шкалы завершена. Изоляция не измерялась.');
      case 'tester':
        return done(f, 'Панель без питания. Для опыта с розеткой выбери X1, X2 или X3.');
      case 'detector':
        if (!position(g.x, g.y)) return hint(f.tool);
        if (Math.abs(g.x - 369) <= 80 && Math.abs(g.y + 255) <= 14) return done(f, 'Здесь проходит канал макета');
        return done(f, 'В этой точке канала нет');
      default:
        return hint(f.tool, f);
    }
  }

  function act(w, target, g = {}) {
    const f = ensure(w), tool = f.tool;
    if (typeof target !== 'string' || !g || typeof g !== 'object' ||
      ['mark', 'turn', 'dx', 'dy', 'held', 'x', 'y'].some(k => g[k] !== undefined && !Number.isFinite(g[k]))) {
      return 'Повтори движение на стенде.';
    }
    if (/^X[1-3]$/.test(target)) return S.simField.measure(w, target);
    const part = /^(hole|screw)-(QF[1-4])$/.exec(target);
    const seat = part?.[2], wire = target === 'wire' || target === 'end';
    if (!part && !wire && target !== 'board') return 'Выбери точку на учебном стенде.';
    const distance = Math.hypot(g.dx || 0, g.dy || 0);
    // Вне комнаты измерители работают только с моделью отключённого стенда.
    if (tool === 'timer') return done(f, 'Касание · ' + Math.round(Math.max(0, g.held || 0)) + ' мс');
    if (tool === 'pyro') return done(f, 'Поверхность стенда в модели · ' + S.simPower.ambient + ' °C');
    if (tool === 'ind2') return done(f, 'Источник питания в модели стенда отсутствует');
    if (tool === 'clamps' && wire) return done(f, 'Цепь образца разомкнута · 0 А в модели');
    if (tool === 'calc' && wire) return done(f, 'Снято с исходного метра · ' + (100 - cm(f.cut)) + ' см');
    if (tool === 'meter' && (seat || wire)) return done(f, 'Участок стенда без источника · 0 В в модели');
    if (tool === 'mft' && (seat || wire)) {
      const id = seat || f.seat;
      const info = !id || f.seat !== id ? 'связи с жилой нет' : f.turns === maxTurn ? 'есть связь с жилой' : 'контакт не подтверждён';
      return done(f, (id || 'Образец') + ' · ' + info + ' в модели');
    }
    if (target === 'board') return panel(f, g, distance);
    if (part?.[1] === 'screw') {
      if (!drivers.includes(tool)) return 'Выбери отвёртку для винта.';
      if (f.seat !== seat) return seat + ' · зажим пуст.';
      return rotate(f, f, 'turns', g.turn, seat);
    }
    if (part?.[1] === 'hole') {
      if (!grip.includes(tool)) return 'Захвати конец рукой или пассатижами.';
      if (f.seat) return 'Жила уже в ' + f.seat + '. Сначала вынь её.';
      if (!f.stripped) return 'На конце осталась изоляция.';
      if (f.attached && !f.crimped) return 'Наконечник ещё не обжат.';
      if (distance < 5) return 'Перетащи конец провода к отверстию.';
      f.seat = seat;
      f.turns = 0;
      return done(f, seat + ' · жила вставлена, винт ослаблен');
    }
    if (tool === 'tape' || tool === 'caliper') return S.simField.sample(w);
    if (f.seat) {
      if (target !== 'end' || !grip.includes(tool)) return 'Сначала извлеки провод из зажима ' + f.seat + '.';
      if (distance < 5) return 'Потяни за конец провода.';
      if (f.turns === maxTurn) return 'Зажим удерживает жилу. Сначала ослабь винт.';
      const id = f.seat;
      f.seat = '';
      f.turns = 0;
      return done(f, id + ' · жила вышла из незатянутого зажима');
    }
    if (cutters.includes(tool) || tool === 'pencil' || tool === 'labeler') {
      if (!inside(g.mark, .05, f.cut) || cm(g.mark) >= cm(f.cut)) return 'Выбери точку на оставшемся проводе.';
      f.mark = cm(g.mark) / 100;
      const err = S.simField.sample(w);
      if (!err && cutters.includes(tool)) f.tape = false;
      return err;
    }
    if (target !== 'end') return hint(tool, f);
    if (tool === 'stripper' || tool === 'knife') {
      if (f.stripped) return 'Изоляция уже снята.';
      if (distance < 5) return hint(tool);
      f.stripped = true;
      return done(f, 'На правом конце видна жила');
    }
    if (grip.includes(tool)) {
      if (distance >= 5) return 'Подведи конец к отверстию одного из автоматов.';
      if (!f.stripped) return 'Сначала сними изоляцию с конца.';
      if (f.attached) return 'Наконечник уже надет.';
      f.attached = true;
      return done(f, 'Наконечник надет на жилу');
    }
    if (tool === 'crimper') {
      if (!f.attached) return 'На конце нет наконечника.';
      if (f.crimped) return 'Наконечник уже обжат.';
      f.crimped = true;
      return done(f, 'Наконечник обжат в модели');
    }
    return hint(tool, f);
  }

  S.simManual = { ensure, restore, memento, act, hint, maxTurn };
})();
