/* Розетки учебной копии. Связи L, N и PE берём из simCircuit, нагрев
   запоминаем за кабелем и автоматом. Светильники комнаты — индикаторы.
   Допущения и границы расчёта приведены в norms/SOURCES.md. */
(function () {
  'use strict';
  const S = window.SHK;
  const items = Object.freeze([
    { id: 'kettle', name: 'Чайник', w: 2200 },
    { id: 'heater', name: 'Обогреватель', w: 2000 },
    { id: 'iron', name: 'Утюг', w: 1800 },
    { id: 'toaster', name: 'Тостер', w: 1000 },
    { id: 'dryer', name: 'Фен', w: 1600 },
    { id: 'lamp', name: 'Настольная лампа', w: 60 }
  ].map(Object.freeze));
  const ratings = Object.freeze([6, 10, 16, 20, 25, 32]);
  const sections = Object.freeze([1.5, 2.5, 4, 6]);
  const sockets = ['X1', 'X2', 'X3'], lines = ['S1', 'S2', 'S3'];
  const devices = ['QF1', 'QF2', 'QF3', 'QF4'];
  const ambient = 30, limit = 70;
  // Постоянные времени выбраны для демонстрации, измерений ВА47-29 здесь нет.
  const cableTau = 100, breakerTau = 150;
  const reference = Object.freeze({
    standard: 'https://meganorm.ru/Data2/1/4293719/4293719523.htm',
    iek: 'https://cdn-01.iek.ru/media/original/efc38a282dae17a052bef22372c1088b5209305d6de96883d0c8e79b60f78a9c.pdf',
    points: Object.freeze([
      'Испытания по ГОСТ IEC 60898-1, таблица 7. При 1,13 Iн с холодного состояния автомат до 63 А включительно не отключается за 1 ч.',
      'Затем за 5 с ток доводят до 1,45 Iн. Отключение в пределах следующего часа.',
      'Отдельное испытание при 2,55 Iн с холодного состояния — от 1 до 60 с при Iн до 32 А включительно.'
    ])
  });

  function create() {
    const fill = (ids, value) => Object.fromEntries(ids.map(id => [id, value]));
    return {
      seconds: 0, grouped: false, plugs: fill(sockets, ''), on: fill(items.map(x => x.id), false),
      temp: fill(lines, ambient), heat: fill(devices, 0), tripped: fill(devices, false),
      tripAt: fill(devices, null), tripAmps: fill(devices, 0)
    };
  }

  // Копируем только известные ключи. Более ранние сохранения не содержат power.
  function restore(input) {
    const p = create();
    if (input === undefined) return p;
    const valid = (x, max) => Number.isFinite(x) && x >= 0 && x <= max;
    if (!input || !valid(input.seconds, Number.MAX_SAFE_INTEGER) || typeof input.grouped !== 'boolean') return null;
    p.seconds = input.seconds;
    p.grouped = input.grouped;
    const seen = new Set();
    for (const id of sockets) {
      const plug = input.plugs?.[id];
      if (plug === '') continue;
      if (!items.some(x => x.id === plug) || seen.has(plug)) return null;
      p.plugs[id] = plug;
      seen.add(plug);
    }
    for (const { id } of items) {
      if (typeof input.on?.[id] !== 'boolean') return null;
      p.on[id] = input.on[id];
    }
    for (const id of lines) {
      const t = input.temp?.[id];
      if (!valid(t, 200) || t < ambient) return null;
      p.temp[id] = t;
    }
    for (const id of devices) {
      const h = input.heat?.[id], tripped = input.tripped?.[id];
      const at = input.tripAt?.[id], amps = input.tripAmps?.[id];
      if (!valid(h, 1) || typeof tripped !== 'boolean' || !valid(amps, 30) ||
        (tripped ? !valid(at, p.seconds) || !amps : at !== null || amps !== 0)) return null;
      p.heat[id] = h;
      p.tripped[id] = tripped;
      p.tripAt[id] = at;
      p.tripAmps[id] = amps;
    }
    return p;
  }

  // Точное решение для постоянного тока между двумя действиями или отключениями.
  // Прогноз условный — сколько до порога, если ток останется таким же.
  const after = (x, target, dt, tau) => x + (target - x) * -Math.expm1(-dt / tau);
  const until = (x, target, threshold, tau) => target <= threshold ? null
    : x >= threshold ? 0 : tau * Math.log1p((threshold - x) / (target - threshold));

  function read({ c, power: p = create() }) {
    const on = { ...c.on };
    for (const id of devices) if (p.tripped[id]) on[id] = false;
    const network = S.simCircuit.read({ P: c.P, on });
    const breakers = devices.map(id => ({
      id, amps: 0, rating: c.P.devs.find(d => d.id === id).In, on: on[id],
      tripped: p.tripped[id], tripAt: p.tripAt[id], tripAmps: p.tripAmps[id], heat: p.heat[id]
    }));
    const cables = lines.map(line => {
      const l = c.P.lines.find(v => v.switchId === line);
      const { neutral, pe } = network.lights.find(v => v.id === l.lamp);
      const phase = network.feedAt[line], breaker = network.links[line];
      const mm2 = l.mm2, iz = S.K.ampacity(mm2, 1, 'B2');
      return { line, breaker, phase, neutral, pe, powered: phase && neutral, lineAmps: 0,
        mm2, iz, temp: p.temp[line], resistance: S.K.rhoHot.cu * 2 * l.len / mm2 };
    });
    const outlets = sockets.map((id, i) => {
      const cable = cables[p.grouped ? 0 : i], connected = p.plugs[id];
      const item = items.find(v => v.id === connected);
      const running = !!item && p.on[connected] && cable.powered;
      const watts = running ? item.w : 0, amps = S.engine.curOf(watts / 1000, 1, 1, 1);
      cable.lineAmps += amps;
      return { id, connected, running, watts, amps };
    });
    for (const cable of cables) {
      const { lineAmps, iz, temp, resistance } = cable;
      const group = breakers.find(b => b.id === cable.breaker);
      if (group) group.amps += lineAmps;
      breakers[0].amps += lineAmps;
      // При Iz установившаяся температура равна пределу изоляции.
      // Длина увеличивает потери и площадь теплоотдачи одновременно.
      cable.joule = lineAmps ** 2 * resistance;
      cable.finalTemp = ambient + (limit - ambient) * (lineAmps / iz) ** 2;
      cable.heatIn = temp >= limit ? 0 : until(temp, cable.finalTemp, limit, cableTau);
    }
    for (const b of breakers) {
      b.finalHeat = (b.amps / (1.13 * b.rating)) ** 2;
      b.tripIn = until(b.heat, b.finalHeat, 1, breakerTau);
    }
    return {
      sockets: outlets.map((o, i) => ({ ...o, ...cables[p.grouped ? 0 : i] })),
      cables, breakers, seconds: p.seconds
    };
  }

  function tick(work, seconds) {
    const p = work.power;
    let state = read(work);
    if (!Number.isFinite(seconds) || seconds <= 0) return state;
    let remaining = Math.min(Number.MAX_SAFE_INTEGER - p.seconds, seconds);
    while (remaining > 0) {
      // Крупный шаг при ускорении разбивается точно в моменты срабатывания.
      // После отключения группы меняются и ток ввода, и нагрев.
      const dt = Math.min(remaining, ...state.breakers.map(b => b.tripIn ?? Infinity));
      for (const l of state.cables) p.temp[l.line] = after(l.temp, l.finalTemp, dt, cableTau);
      p.seconds += dt;
      remaining -= dt;
      for (const b of state.breakers) {
        p.heat[b.id] = Math.min(1, after(b.heat, b.finalHeat, dt, breakerTau));
        if (b.tripIn !== dt) continue;
        p.heat[b.id] = 1;
        p.tripped[b.id] = true;
        p.tripAt[b.id] = p.seconds;
        p.tripAmps[b.id] = b.amps;
        work.c.on[b.id] = false;
      }
      state = read(work);
    }
    return state;
  }

  // Сброс индикации не замыкает контакты и не обнуляет остаточный нагрев.
  function resetTrip({ power: p }, id) {
    if (!devices.includes(id)) return false;
    p.tripped[id] = false;
    p.tripAt[id] = null;
    p.tripAmps[id] = 0;
    return true;
  }

  // Точки для графика при неизменном токе без вмешательства защиты.
  const projected = (line, seconds) => after(line.temp, line.finalTemp, seconds, cableTau);
  S.simPower = { projected, items, ratings, sections, ambient, limit, reference, create, restore, read, tick, resetTrip };
})();
