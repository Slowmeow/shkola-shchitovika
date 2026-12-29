/* Объёмный учебный макет. Положение клемм и габариты в плане — из модели
   редактора. Рельеф, глубины и форма органов управления условные. */
(function () {
  'use strict';
  const S = window.SHK;
  const ink = '#1b2936', ivory = '#f6f7f4', stone = '#d9deda', seam = '#899399';
  const steel = '#ced1ce', dark = '#252f39', brass = '#dda44f', blue = '#1963bc';
  const brands = { ekf: '#0f549b', abb: '#bd1825', se: '#047045', sys: '#036c64', iek: '#333b42' };
  const dirs = [-1, 1];

  S.volumeDevices = function (P, A) {
    const { box, cyl, text, group, T } = A, K = S.edCore;
    // Углубления зажимов. Прямоугольная площадка с фаской, внутренней стенкой
    // и затенённым дном. Детали одного типоразмера используют общую геометрию.
    const wells = new Map(), caps = new Map();
    const templates = A.simCopies ? new Map() : null;
    function well(width, color, k, depth) {
      const key = width + '/' + color + '/' + depth;
      if (wells.has(key)) return wells.get(key);
      const geo = new T.BufferGeometry(), p = [], rgb = [], ids = [], sides = 16;
      const tint = new T.Color(color);
      // Прямоугольное основание, ободок, скос, стенка. Размеры по Z относительно плеча.
      const rings = [[0, -depth - .2, .8], [0, 0, 1], [4.1, 0, 1], [3.65, -.52, .48], [3.5, -depth - .1, .07]];
      for (let j = 0; j < rings.length; j++) {
        const [r, z, value] = rings[j];
        for (let i = 0; i < sides; i++) {
          const a = i * Math.PI * 2 / sides, x = Math.cos(a), y = Math.sin(a);
          const m = Math.max(Math.abs(x), Math.abs(y));
          p.push(r ? x * r * k : width * .5 * x / m, r ? y * r * k : 7 * y / m, z);
          rgb.push(tint.r * value, tint.g * value, tint.b * value);
          if (j) {
            const u = (j - 1) * sides + i, v = (j - 1) * sides + (i + 1) % sides;
            ids.push(u, v, v + sides, u, v + sides, u + sides);
          }
        }
      }
      geo.setIndex(ids);
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
      geo.computeVertexNormals();
      // Лицевую плоскость не скругляем у края винтовой ниши.
      for (let i = sides; i < sides * 3; i++) geo.attributes.normal.setXYZ(i, 0, 0, 1);
      wells.set(key, geo);
      return geo;
    }
    // Собственный профиль крышки. На концах дуги перепад около 2 мм.
    const fall = y => y * y / 226;
    function cap(w, height, depth) {
      const key = [w, height, depth].join('/');
      if (caps.has(key)) return caps.get(key);
      const geo = new T.BoxGeometry(w, height, depth, 1, 20, 1);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) - fall(p.getY(i)));
      }
      geo.computeVertexNormals();
      caps.set(key, geo);
      return geo;
    }
    for (const device of P.devs) {
      // Карман одного модуля узкий. В копии и в карточке остаётся полный текст.
      const letters = A.session?.blind && device.label ? Array.from(device.label) : null;
      const d = letters?.length > 10 ? { ...device, label: letters.slice(0, 10).join('').trimEnd() + '…' } : device;
      const o = group('device', d.id), g = K.devGeo(d), w = g.w, h = g.h;
      const X = g.x + w / 2, Y = g.y + h / 2, t = d.type, spec = K.spec(d) || {};
      const fam = d.brand || spec.brand, pe = d.cond === 'PE', terms = K.termNames(d);
      if(S.cad?.attach(d,A,o,X,Y,w,h))continue;
      const b = (x, y, z, a, l, dep, color, rad = 0, metal = 0) =>
        box(o, X + x, Y + y, z, Math.max(.1, a), Math.max(.1, l), dep, color, rad, metal);
      const c = (x, y, z, r, dep, color, metal = 0, axis = 'z') =>
        cyl(o, X + x, Y + y, z, r, dep, color, axis, metal);
      let template;
      function print(x, y, z, str, width, height, color = ink, wt = 600, field) {
        if (!str) return;
        if (template) template.labels.push({ x, y, z, str, width, height, color, wt, field });
        const v = String(str);
        return text(o, X + x, Y + y, z + .08, Math.max(.8, Math.min(width, height * .7 * v.length)), height, v, color, wt);
      }
      // В учебном щите десятки одинаковых однополюсных ВА47-29.
      // Геометрию строим один раз, а шильдики каждого экземпляра печатаем
      // в его координатах. Длина ID влияет и на ширину плашки под ним.
      if (templates && A.session.controls.has(d.id) && d.sid === 'iek-va4729' &&
          fam === 'iek' && t === 'mcb' && d.poles === 1 && h >= 75) {
        const key = JSON.stringify([w, h, d.id.length, !!d.label, d.In, d.curve, K.faceOf(d), K.artOf(d)]);
        const source = templates.get(key);
        if (source) {
          A.simCopies.set(o, { master: source.o, dx: X - source.X, dy: source.Y - Y });
          for (const p of source.labels) {
            print(p.x, p.y, p.z, p.field ? d[p.field] : p.str, p.width, p.height, p.color, p.wt);
          }
          continue;
        }
        template = { o, X, Y, labels: [] };
        templates.set(key, template);
      }
      function screw(x, y, z, k = 1, recessed = false) {
        if (!recessed) c(x, y, z, k * 3.8, .26, seam);
        c(x, y, z + .17, k * 3.35, .29, '#28313a');
        c(x, y, z + .37, k * 2.67, .5, steel, .62);
        const angle = ((x * 1.7 + y) % 4) + .25;
        for (const a of [0, Math.PI / 2]) {
          b(x, y, z + .66, (a ? 3.2 : 5.2) * k, .72 * k, .11, '#39414a').rotation.z = angle + a;
        }
      }
      function card(y, z, str, width, height, bg = '#fff9e8', field) {
        b(0, y, z, width, height, .26, bg);
        print(0, y, z + .13, str, width - .8, height * .8, ink, 750, field);
      }
      const idColor = P.view && P.view.stickers ? '#ffe54e' : '#f5f6ef';
      const bus = t === 'dbus', tb = t === 'tb', plate = t === 'meter' && d.mount === 'panel';
      const ins = pe ? '#f5cd36' : d.cond === 'N' ? '#358be0' : '#b5c1c6';
      if (t === 'stop') {
        b(0, 0, 19, w, 46, 18, '#8e999c', 1.1, .32);
        b(0, 0, 32, w, 30, 11, '#e8b436', .95);
        for (const s of dirs) b(0, s * 12, 38, w - .8, 2, 2, '#c48728', .4);
        screw(0, 0, 37.6, .86);
        continue;
      }
      // Основание, фиксатор на DIN-рейке и ступень контактной колодки.
      const shell = bus || tb ? ins : stone;
      const av = d.sid === 'ekf-av6', dva = d.sid === 'ekf-dva6', vd = d.sid === 'ekf-vd100n';
      const profiled = !!T && (av || dva || vd);
      // Замеры сечений AV-6, DVA-6 и ВД-100 от спинки на отметке z=10.
      // Координаты вводов и шаг модулей сохраняет редактор, как и для остальных серий.
      const front = !profiled ? 72 : av ? 76.6 : dva ? 77.6 : 76;
      const ledge = !profiled ? 51 : av ? 55 : dva ? 59.8 : 58.6;
      const recess = !profiled ? 3 : av ? 2 : dva ? 7 : 9;
      const base = ledge - recess;
      b(0, 0, 16, w - .24, h - 1, 12, tb ? ins : '#b4bdc1', 1);
      if (!plate) b(0, h / 2 - 4, 14, Math.min(10, w - 1), 12, 5, '#495461', .65);
      const recessed = !!T && h >= 58 && !tb && !bus;
      const topZ = recessed ? base : ledge;
      b(0, 0, (21 + topZ) / 2, w, h, topZ - 21, shell, 1.15);
      if (recessed) {
        const mid = ledge - recess / 2 - .25;
        b(0, 0, mid, w, h - 28, recess + .5, shell);
        for (const dir of dirs) {
          const side = dir === -1 ? terms.top : terms.bot;
          if (!side.length) b(0, dir * (h / 2 - 7), mid, w, 14, recess + .5, shell);
          side.forEach((v, i) => {
            if (!v) b(w * ((i + .5) / side.length - .5), dir * (h / 2 - 7), mid, w / side.length, 14, recess + .5, shell);
          });
        }
      }
      const n = Math.max(1, Math.min(Math.floor(w / 9), d.poles || 1));
      const breaker = ['mcb', 'sw', 'rcd', 'rcbo'].includes(t);
      if (breaker && h >= 58) {
        // Сквозные втулки, рёбра у основания и прорези кожуха.
        for (const s of dirs) {
          const y = s * (h / 2 - 8);
          c(0, y, 29, 2.45, w + .1, '#7b888e', 0, 'x');
          c(0, y, 29, 1.83, w + .26, '#b7bdba', .45, 'x');
          c(0, y, 29, .88, w + .34, '#485459', 0, 'x');
          b(0, s * 17, 26, w + .2, 1.1, 9.5, '#a3aeb1');
          b(0, s * 19, 26, w + .32, 1.6, 9.5, '#e1e4df');
        }
        for (let i = 0; i < 5; i++) {
          b(0, -13 + i * 2.7, 37, w + .16, 1.14, 13 - i * .7, '#768389');
        }
        b(0, 9, 40, w + .15, 8, 10, '#b3bfc1');
        b(0, 9, 39, w + .33, 6, 8, '#d7dcd9');
      }
      if (['mcb', 'sw', 'spd'].includes(t)) {
        for (let i = 1; i < n; i++) b(w * (i / n - .5), 0, (21 + ledge) / 2, .22, h + .04, ledge - 20.85, seam);
      }
      for (const tm of K.terms(d)) {
        const x = tm.x - X, y = tm.y - Y, dir = tm.side === 'top' ? -1 : 1;
        const pitch = w / terms[tm.side].length, k = Math.min(1.09, pitch / 8.7);
        // Окно для наконечника расположено на торце. Ось подвода провода z=40.
        b(x, dir * h / 2, 40, k * 8, 1, 8, '#656e73', .43);
        b(x, dir * (h / 2 + .5), 40, k * 6.65, .25, 6.65, dark);
        b(x, dir * (h / 2 + .64), 37.6, k * 5.4, .14, .8, brass, 0, .45);
        if (recessed) {
          const rim = b(x, y, ledge, 1, 1, 1, shell);
          rim.geometry = well(pitch, shell, k, recess);
        }
        screw(x, y, topZ, k, recessed);
        let id = tm.t.replace(/in$|out.*/, '');
        if (['mcb', 'sw', 'rcd', 'rcbo'].includes(t)) {
          const differential = t === 'rcd' || t === 'rcbo';
          const ph = terms[tm.side].filter(s => !differential || !/^N/.test(s));
          id = differential && /^N/.test(tm.t) ? 'N' : String(2 * ph.indexOf(tm.t) + (dir < 0 ? 1 : 2));
        } else if (t === 'fuse') id = dir < 0 ? '1' : '2';
        else if (t === 'rn') id = tm.t === 'N' ? 'N' : 'L';
        if (!tb && !bus && h > 72) {
          if (pitch >= 14) print(x + 5.55, y + (profiled && dir > 0 ? 1.65 : 0), ledge, id, 3.1, 3);
          else print(x, y + dir * 4.85, ledge, id, pitch - 1, 1.95);
        }
      }
      if (tb) {
        b(0, 0, 53, w, 25, 6, pe ? '#35955a' : ins, .9);
        for (const s of dirs) b(0, s * 9, 56, w - 1, 2.5, 1, dark);
        card(0, 56.15, d.id, w - .7, 5.1);
        continue;
      }
      if (bus) {
        b(0, 0, 55, w - 2, 35, 10, pe ? '#158651' : blue, 1.7);
        for (const s of dirs) b(0, s * 11, 60, w - 4, 3.5, 1, ins, .3);
        card(-2, 60.15, d.id + ' · ' + (pe ? 'PE' : 'N'), Math.min(38, w - 5), 7);
        continue;
      }
      if (plate) {
        b(0, -11, 60, w - 6, h - 34, 24, ivory, 4);
        b(0, -h * .16, 72, w * .82, 39, 3, dark, 1.4);
        b(0, -h * .16, 73.5, w * .78, 34, 1, '#c1d3bf');
        print(0, -h * .16, 74, '00123.4', w * .73, 21);
        print(0, 1, 72, 'kWh', 32, 9);
        print(0, 15, 72, d.poles === 3 ? '3~' : '1~', 19, 7);
        card(-h * .37, 72.16, d.id, 38, 12, idColor);
        c(w * .34, 4, 72, 2.85, 2, '#d5281a');
        for (const s of dirs) screw(s * (w / 2 - 15), h / 2 - 40, 72);
        continue;
      }
      const fw = w - .7, fh = Math.min(45, h - 22);
      b(0, 0, ledge + 2, fw, fh + 2.6, 5, '#c6cdcf', .76);
      if (profiled) {
        const end = ledge + 3;
        const top = b(0, 0, (front + end) / 2, 1, 1, 1, ivory);
        top.geometry = cap(fw, fh, front - end);
      } else b(0, 0, 63, fw, fh, 18, ivory, 1);
      if (t === 'blank') continue;
      if (h >= 75) {
        card(profiled ? -25.6 : -27, ledge + .21, d.id, Math.min(w - 1.4, 5 + d.id.length * 2.9), profiled ? 4.1 : 5.2, idColor, 'id');
        if (d.label) {
          // Карман для подписи на нижней кромке, выведен к лицевой плоскости.
          b(0, 24.7, front - 6, fw - .5, 5.3, 10, '#a9b5b9', .53);
          card(24.77, front - .87, d.label, fw - 1, 4.65, undefined, 'label');
        }
      }
      const brand = brands[fam] && S.edLib.BRANDS[fam].name;
      const face = fam === 'gen' ? '' : K.faceOf(d);
      const art = K.artOf(d);
      const rating = (d.curve || '') + (d.In || '') + (d.In && !d.curve ? ' А' : '');
      if (profiled) {
        // Верхняя часть под характеристики, нижняя — под ручку и кнопку.
        // Текст кладём по касательной к криволинейной поверхности.
        function mark(x, y, value, width, height, color = ink, weight = 700) {
          const label = print(x, y, front - fall(y) + .08, value, width, height, color, weight);
          if (label) label.rotation.x = Math.atan(y / 113);
        }
        function inlay(x, y, width, height, color, up = .05) {
          b(x, y, front - fall(y) + up, width, height, .14, color).rotation.x = Math.atan(y / 113);
        }
        const pad = fw - 2, trim = '#143a65';
        const nPoles = av ? n : 1, unit = w / nPoles;
        const handle = av ? 0 : dva ? -8.45 : w / 2 - 8.75;
        const length = av ? fw - .5 : 15;
        const knob = dva ? '#3d4952' : '#2263ac';
        const bridgeY = dva ? 18.15 : av ? 14.38 : 13.1;
        const bridgeZ = dva ? 80.67 : 80.1;
        const testX = dva ? 8.72 : -w / 2 + 8.75;
        const compact = w < 22;
        if (compact) {
          mark(-3.1, -19.1, brand, 8.4, 3.65, brands.ekf, 900);
          mark(4.35, -19.1, face, 6.1, 2.45);
          mark(0, -13.6, rating, pad, 5.85, ink, 850);
          mark(0, -8.9, art, pad, 1.8, '#36404d');
        } else {
          const x = fw / 2 - 7.3;
          mark(-x, -18.75, brand, 11.6, 4.8, brands.ekf, 900);
          mark(-x, -14.48, face, 11.6, 3.1);
          mark(x, -17.95, rating, 12, 4.75, ink, 850);
          if (!av) mark(x, -13.84, [d.ma && d.ma + ' мА', d.rt, d.sel].filter(Boolean).join(' '), 14, 2.55);
          else mark(x, -13.84, art, 14, 1.86);
          inlay(0, -11.15, pad, .37, trim);
          if (av) mark(0, -8, [spec.icu && spec.icu + ' кА', d.poles + 'P'].filter(Boolean).join('   ·   '), pad, 2.65);
          else mark(0, -7.47, dva ? 'AVERES' : 'PROxima', pad, 2.72, trim);
        }
        if (compact || dva) {
          const x = compact ? 0 : -8.3, y = compact ? -5.3 : -3.32;
          inlay(x, y, 10.4, 3.1, ink);
          inlay(x, y, 9.87, 2.7, ivory, .22);
          const label = print(x, y, front - fall(y) + .35, String(spec.icu * 1000), 9, 2.53, ink, 700);
          if (label) label.rotation.x = Math.atan(y / 113);
        }
        if (av && n > 1) {
          // Швы между полюсами прерываются у печатной площадки.
          for (let i = 1; i < n; i++) {
            const x = i * unit - w / 2;
            b(x, 0, front - 10, .18, 45.13, 14, seam);
            inlay(x, 19.65, .21, 4.4, seam);
          }
        }
        for (let i = 0; i < nPoles; i++) {
          const x = av ? (i + .5) * unit - w / 2 : handle;
          const pivotY = dva ? 6.1 : 6.7;
          const pivotZ = front - 4.2;
          const hw = av ? unit - 2 : 15.15;
          // Ось рычага, углубление и две щеки с общей перемычкой.
          b(x, 8.65, front - .45, hw, 14.9, .92, '#313e46', .45);
          c(x, pivotY, pivotZ, 5.96, hw - .9, knob, 0, 'x');
          const tilt = dva ? -.28 : -.4;
          for (const dir of dirs) {
            const dx = (hw / 2 - 2.33) * dir;
            b(x + dx, (bridgeY + pivotY) / 2, bridgeZ - 1.25, 3.05, bridgeY - pivotY + 1, 3.6, knob, .62).rotation.x = tilt;
          }
          print(x, 6.6, pivotZ + 6.03, 'O', 3.4, 3, ivory, 700);
          if (!dva) {
            inlay(x, -1.35, 5, 2.26, '#32454a');
            inlay(x, -1.35, 4.14, 1.47, '#268b68', .21);
          }
        }
        // Ручка показана в нижнем положении. Это не симуляция напряжения.
        b(handle, bridgeY, bridgeZ, length, dva ? 6.18 : 6.76, 3.17, knob, .92).rotation.x = -.14;
        for (const dy of [-1.76, -.6, .6, 1.76]) {
          c(handle, bridgeY + dy, bridgeZ + 1.55 + dy * .14, .25, length - 1.8, knob, 0, 'x');
        }
        if (!av) {
          const y = dva ? 8.84 : 7.6, width = dva ? 10.4 : 7.55;
          b(testX, y, front - .3, width + 1.22, width + .92, 1.2, '#616c74', .59);
          b(testX, y, front + .72, width, width - .4, 2.26, dva ? '#a4afb6' : '#dfb95b', .85);
          print(testX, y, front + 1.85, 'T', width - 2, 4.5, ink, 850);
          mark(testX, 17.8, 'TEST', 11, 2.58);
        }
        continue;
      }
      if (t !== 'sock') {
        if (fam === 'iek') b(0, -19.3, 72.06, 10.6, 3.9, .12, '#ffc51d');
        const banner = t === 'xt' && terms.top.length >= 4;
        print(banner ? -w * .22 : 0, -19.35, 72.16, brand, w - 2.3, 3.65, brands[fam], 850);
        print(banner ? w * .1 : 0, banner ? -19.25 : -15.75, 72, face, w - 2.5, 2.65);
        print(0, 20.25, 72, art, w - 2, 1.95, '#43515a');
      }
      if (breaker) {
        const test = t === 'rcd' || t === 'rcbo';
        const color = t === 'sw' ? '#c33129' : fam === 'iek' ? '#f6ad16' : ['ekf','sys'].includes(fam) ? blue : '#303945';
        // У учебной копии выделяем подвижные части до объединения геометрии.
        const live = A.session?.controls?.has(d.id);
        const handlePart = m => {
          if (live) m.userData.pivot = [X, -Y + 2.2, 72.46];
          return m;
        };
        const count = test ? 1 : n, wide = w / count;
        const hx = test ? -w * .17 : 0, hw = test ? Math.min(w * .46, 18) : wide * .68;
        for (let i = 0; i < count; i++) {
          const x = hx + (i - (count - 1) / 2) * wide;
          b(x, -2.4, 72, hw + 1.8, 14.3, .65, '#b8c0c3', .26);
          b(x, -2.4, 72.34, hw, 13.3, .48, '#222831', .21);
          c(x, -2.2, 72.25, 4.22, hw - .92, '#43505a', 0, 'x');
          c(x, -2.2, 72.46, 4.32, hw - 2.1, color, 0, 'x');
          handlePart(b(x, -3.7, 76.9, hw - 2.5, 3.86, 7.65, color, .58)).rotation.x = -.45;
          b(x, -11.75, 72.09, 4.35, 2.12, .23, dark);
          const lamp=b(x, -11.75, 72.23, 3.38, 1.45, .17, '#c42a29');
          if (live) lamp.userData.flag=true;
          print(x, 2.98, 72.65, 'O', 3, 2.1, ivory);
        }
        const span = (count - 1) * wide + hw + .4;
        const tilt = -.21;
        handlePart(b(hx, -5.23, 80.4, span, 5.35, 3.7, color, .94)).rotation.x = tilt;
        for (const a of [-1.62, -.54, .54, 1.62]) {
          const y = -5.23 + Math.cos(tilt) * a + Math.sin(tilt) * 1.85;
          const z = 80.4 - Math.sin(tilt) * a + Math.cos(tilt) * 1.85;
          handlePart(c(hx, y, z, .29, span - 1.68, color, 0, 'x'));
        }
        if (test) {
          const x = w * .29, r = Math.min(4, w * .154);
          c(x, -3, 72.3, r + .62, .83, seam);
          c(x, -3, 73.45, r, 2.3, '#facb4c');
          print(x, -3, 74.6, 'T', r * 1.2, r * 1.12, ink, 800);
        }
        print(0, 9.1, 72, rating, w - 2.3, 5.8, ink, 800);
        if (test) print(0, 13.7, 72, [d.ma && d.ma + ' мА', d.rt, d.sel].filter(Boolean).join(' '), w - 2.3, 3);
        if (spec.icu && ['mcb','rcbo'].includes(t)) {
          const y = test ? 17 : 15;
          b(0, y, 72.07, 10.6, 3.1, .15, dark);
          b(0, y, 72.17, 10, 2.65, .12, ivory);
          print(0, y, 72.25, String(Math.round(spec.icu * 1000)), 9, 2.45);
        }
      } else if (d.sid === 'ekf-rvb') {
        // Условное показание для учебной модели. У сегментов отдельное стекло и маска.
        b(0, -6.2, 72.3, fw - 2.2, 14.6, 1.65, '#434c51', .76);
        b(0, -6.2, 73.06, fw - 3.65, 13.1, .53, '#171f24', .2);
        b(0, -12.06, 73.35, fw - 5, .21, .1, '#58666b');
        const segments = [[0,-4], [2.4,-2], [2.4,2], [0,4], [-2.4,2], [-2.4,-2], [0,0]];
        ['1101101', '1111001', '1111110'].forEach((bits, i) => {
          segments.forEach(([dx, dy], j) => {
            b(-10.2 + i * 7.55 + dx - dy * .065, -6.2 + dy, 73.42, dx ? .92 : 4.1,
              dx ? 3.15 : .86, .23, bits[j] === '1' ? '#fa5942' : '#3a302f').rotation.z = dx ? -.066 : 0;
          });
        });
        print(10.3, -3.4, 73.4, 'V', 3.8, 3.65, ivory);
        for (const s of dirs) {
          const x = s * 7.75;
          c(x, 6.7, 72.3, 3.38, .82, '#71818c');
          c(x, 6.7, 73.1, 2.99, 1.42, '#c3cdd2');
          c(x, 6.7, 73.87, 2.65, .25, '#e3e7e8');
          b(x, 6.7, 74.07, 2.78, .44, .14, ink);
          if (s > 0) b(x, 6.7, 74.08, .44, 2.78, .14, ink);
        }
        b(0, 12, 72.05, w - 5, .36, .12, '#a5b4be');
        print(0, 16.4, 72, rating, w - 4, 4.5, ink, 800);
      } else if (t === 'rn' || t === 'meter') {
        const lcd = t === 'meter', sw = lcd ? w * .75 : w - 4;
        b(0, -6.4, 72, sw, 13.4, 2.6, dark, .87);
        b(0, -6.4, 73.3, sw - 1.7, 11.6, .3, lcd ? '#c9d6c3' : '#1c3031');
        print(0, -6.4, 73.45, lcd ? '00123.4' : '230', sw - 3, 9.2, lcd ? ink : '#8af6b0', 750);
        if (lcd) {
          print(0, 7, 72, 'kWh', 18, 5);
          c(sw / 2 - 1.8, 6, 72, 1.6, 1.4, '#bd271e');
        } else {
          for (const s of dirs) {
            const x = s * Math.min(w * .22, 6);
            c(x, 6, 72.5, 2.89, 1.2, seam);
            c(x, 6, 73.3, 2.46, 1.7, stone);
            print(x, 6, 74.15, s < 0 ? '−' : '+', 3.5, 3.6);
          }
          print(0, 14, 72, rating, w - 3, 4.1);
        }
      } else if (t === 'spd') {
        for (let i = 0; i < n; i++) {
          const x = w * ((i + .5) / n - .5), width = w / n - 1.25;
          b(x, 0, 73.2, width, 25, 3.6, '#bac4c8', .78);
          b(x, 0, 75.6, width - 1.35, 24, 3, ivory, .7);
          b(x, -6, 77.17, 6, 4.6, .29, dark);
          b(x, -6, 77.35, 5, 3.6, .19, '#208458');
          for (const s of dirs) b(x, 3.6 + 1.68 * s, 77.23, .95, 4.6, .32, dark).rotation.z = -.57;
          b(x, 3.6, 77.25, 3.1, .9, .29, dark);
        }
        print(0, 16, 72, d.cls, 12, 3.7);
      } else if (t === 'sock') {
        const r = Math.min(17.6, w * .44);
        c(0, 0, 72.36, r + 1.3, 1.4, stone);
        c(0, 0, 73.1, r, .42, seam);
        c(0, 0, 73.36, r - 1, .33, '#dee2de');
        for (const s of dirs) {
          c(s * r * .54, 0, 73.6, 3.1, .31, '#81878a');
          c(s * r * .54, 0, 73.8, 2.44, .25, dark);
          b(0, s * (r - 2.4), 74.45, 5.45, 3.5, 2.1, steel, .55, .74);
        }
        screw(0, 0, 73.5, .61);
        print(0, -20.1, 72, brand, 14, 3.1, brands[fam]);
        print(0, 20.1, 72, rating, 14, 3.1);
      } else if (t === 'xt') {
        // Распределительные пластины и перемычки показаны в открытом окне.
        // Число точек разветвления берём из состава модуля.
        const windowH = terms.top.length * 7.1 + 1.8;
        b(0, 0, 72.35, w - 3.4, windowH, 1.15, '#243f51', .49);
        for (const s of dirs) {
          b(s * (w / 2 - 2), 0, 73.35, 2.4, windowH + 2.25, 3.75, '#395f78', .38);
          b(0, s * (windowH / 2 + .38), 73.26, w - 4.5, 1.15, 3.3, '#4e7893', .26);
        }
        terms.top.forEach((key, j) => {
          const y = (j - (terms.top.length - 1) / 2) * 7.1;
          const phase = key.replace(/in$/, '');
          const count = terms.bot.filter(out => out.replace(/out.*/, '') === phase).length;
          b(0, y, 73.59, w - 7, 5.94, 1.85, '#b78238', .36, .43);
          b(0, y, 74.53, w - 8, 5.15, .16, brass, 0, .45);
          b(8.42 - w / 2, y, 74.79, 9.5, 5.7, .85, phase === 'N' ? blue : '#54606c', .32);
          print(8.42 - w / 2, y, 75.22, phase, 8, 3.6, ivory, 750);
          for (let i = 0; i < count; i++) {
            const x = 14 - w / 2 + (i + .5) * (w - 19) / count;
            b(x, y, 74.73, 7.75, 5.62, .83, '#e6b459', .31, .45);
            screw(x, y, 75.15, .625);
          }
        });
        print(0, 18.62, 72, rating || 'XT', 23, 3.45);
      } else if (t === 'km') {
        b(0, -5.8, 72.12, fw - 2.75, 10.1, .6, '#bac4c8', .28);
        b(0, -5.8, 72.46, 8.6, 7.2, .44, dark, .19);
        b(0, -6.55, 72.74, 6.72, 4.23, .42, '#b84b3a', .18);
        b(0, -4.11, 72.7, 6.65, .84, .32, '#6d7575');
        for (const s of dirs) {
          for (let i = 0; i < 4; i++) b(0, s * 22.53, 58.2 + i * 3, fw - 4, .25, 1.36, '#637079');
        }
        print(0, 3.75, 72, 'A1–A2', w - 3, 3.44);
        print(0, 10.56, 72, rating, w - 3, 4.8);
        b(0, 16.44, 72.07, fw - 3, .39, .15, seam);
      } else if (t === 'fuse') {
        b(0, 0, 73, w - 3, 26, 3, seam, 1);
        b(0, 0, 75, w - 4, 25, 3.6, stone, .76);
        b(0, -9, 78, w - 5, 4, 3.7, '#136858', .68);
        print(0, 2, 76.8, 'FU', 10, 4);
        for (let i = 0; i < 3; i++) b(0, 7 + 1.5 * i, 76.8, w - 6, .69, .74, ivory, .3);
      } else if (t === 'bell' || t === 'ind') {
        if (t === 'bell') {
          for (let a = -4; a <= 4; a++) b(0, a * 2.25, 72.1, w - 5 - .27 * a * a, 1.18, .32, dark, .14);
        } else {
          const r = Math.min(w * .37, 7);
          c(0, 0, 72.85, r + .8, 2.2, dark);
          c(0, 0, 74.5, r, 2.6, '#167e51');
          c(0, 0, 75.95, r - .82, .92, '#30c97d');
          c(0, 0, 76.42, r - 1.7, .33, '#50e49a');
        }
        print(0, 15.5, 72, spec.voltage, w - 2, 3.4);
      }
    }
  };
})();
