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
    const wells = new Map();
    function well(width, color, k) {
      const key = width + '/' + color;
      if (wells.has(key)) return wells.get(key);
      const geo = new T.BufferGeometry(), p = [], rgb = [], ids = [], sides = 16;
      const tint = new T.Color(color);
      // Прямоугольное основание, ободок, скос, стенка. Размеры по Z относительно плеча.
      const rings = [[0, -3.2, .8], [0, 0, 1], [4.1, 0, 1], [3.65, -.52, .48], [3.5, -3.1, .07]];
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
    for (const d of P.devs) {
      const o = group('device', d.id), g = K.devGeo(d), w = g.w, h = g.h;
      const X = g.x + w / 2, Y = g.y + h / 2, t = d.type, spec = K.spec(d) || {};
      const fam = d.brand || spec.brand, pe = d.cond === 'PE', terms = K.termNames(d);
      const b = (x, y, z, a, l, dep, color, rad = 0, metal = 0) =>
        box(o, X + x, Y + y, z, Math.max(.1, a), Math.max(.1, l), dep, color, rad, metal);
      const c = (x, y, z, r, dep, color, metal = 0, axis = 'z') =>
        cyl(o, X + x, Y + y, z, r, dep, color, axis, metal);
      function print(x, y, z, str, width, height, color = ink, wt = 600) {
        if (!str) return;
        const v = String(str);
        text(o, X + x, Y + y, z + .08, Math.max(.8, Math.min(width, height * .7 * v.length)), height, v, color, wt);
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
      function card(y, z, str, width, height, bg = '#fff9e8') {
        b(0, y, z, width, height, .26, bg);
        print(0, y, z + .13, str, width - .8, height * .8, ink, 750);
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
      b(0, 0, 16, w - .24, h - 1, 12, tb ? ins : '#b4bdc1', 1);
      if (!plate) b(0, h / 2 - 4, 14, Math.min(10, w - 1), 12, 5, '#495461', .65);
      const recessed = !!T && h >= 58 && !tb && !bus;
      b(0, 0, recessed ? 34.5 : 36, w, h, recessed ? 27 : 30, shell, 1.15);
      if (recessed) {
        b(0, 0, 49.25, w, h - 28, 3.5, shell);
        for (const dir of dirs) {
          const side = dir === -1 ? terms.top : terms.bot;
          if (!side.length) b(0, dir * (h / 2 - 7), 49.25, w, 14, 3.5, shell);
          side.forEach((v, i) => {
            if (!v) b(w * ((i + .5) / side.length - .5), dir * (h / 2 - 7), 49.25, w / side.length, 14, 3.5, shell);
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
        for (let i = 1; i < n; i++) b(w * (i / n - .5), 0, 36, .22, h + .04, 30.15, seam);
      }
      for (const tm of K.terms(d)) {
        const x = tm.x - X, y = tm.y - Y, dir = tm.side === 'top' ? -1 : 1;
        const pitch = w / terms[tm.side].length, k = Math.min(1.09, pitch / 8.7);
        // Окно для наконечника расположено на торце. Ось подвода провода z=40.
        b(x, dir * h / 2, 40, k * 8, 1, 8, '#656e73', .43);
        b(x, dir * (h / 2 + .5), 40, k * 6.65, .25, 6.65, dark);
        b(x, dir * (h / 2 + .64), 37.6, k * 5.4, .14, .8, brass, 0, .45);
        if (recessed) {
          const rim = b(x, y, 51, 1, 1, 1, shell);
          rim.geometry = well(pitch, shell, k);
        }
        screw(x, y, recessed ? 48 : 51, k, recessed);
        let id = tm.t.replace(/in$|out.*/, '');
        if (['mcb', 'sw', 'rcd', 'rcbo'].includes(t)) {
          const differential = t === 'rcd' || t === 'rcbo';
          const ph = terms[tm.side].filter(s => !differential || !/^N/.test(s));
          id = differential && /^N/.test(tm.t) ? 'N' : String(2 * ph.indexOf(tm.t) + (dir < 0 ? 1 : 2));
        } else if (t === 'fuse') id = dir < 0 ? '1' : '2';
        else if (t === 'rn') id = tm.t === 'N' ? 'N' : 'L';
        if (!tb && !bus && h > 72) {
          if (pitch >= 14) print(x + 5.45, y, 51, id, 3.1, 3);
          else print(x, y + dir * 4.85, 51, id, pitch - 1, 1.95);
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
      b(0, 0, 53, fw, fh + 2.6, 5, '#c6cdcf', .76);
      b(0, 0, 63, fw, fh, 18, ivory, 1);
      if (t === 'blank') continue;
      if (h >= 75) {
        card(-27, 51.21, d.id, Math.min(w - 1.4, 5 + d.id.length * 2.9), 5.2, idColor);
        if (d.label) {
          // Карман для подписи на нижней кромке, выведен к лицевой плоскости.
          b(0, 24.7, 66, fw - .5, 5.3, 10, '#a9b5b9', .53);
          card(24.77, 71.13, d.label, fw - 1, 4.65);
        }
      }
      const brand = brands[fam] && S.edLib.BRANDS[fam].name;
      const face = fam === 'gen' ? '' : K.faceOf(d);
      const art = K.artOf(d);
      const rating = (d.curve || '') + (d.In || '') + (d.In && !d.curve ? ' А' : '');
      if (t !== 'sock') {
        if (fam === 'iek') b(0, -19.3, 72.06, 10.6, 3.9, .12, '#ffc51d');
        print(0, -19.35, 72.16, brand, w - 2.3, 3.65, brands[fam], 850);
        print(0, -15.75, 72, face, w - 2.5, 2.65);
        print(0, 20.25, 72, art, w - 2, 1.95, '#43515a');
      }
      if (breaker) {
        const test = t === 'rcd' || t === 'rcbo';
        const color = t === 'sw' ? '#c33129' : fam === 'iek' ? '#f6ad16' : ['ekf','sys'].includes(fam) ? blue : '#303945';
        const count = test ? 1 : n, wide = w / count;
        const hx = test ? -w * .17 : 0, hw = test ? Math.min(w * .46, 18) : wide * .68;
        for (let i = 0; i < count; i++) {
          const x = hx + (i - (count - 1) / 2) * wide;
          b(x, -2.4, 72, hw + 1.8, 14.3, .65, '#b8c0c3', .26);
          b(x, -2.4, 72.34, hw, 13.3, .48, '#222831', .21);
          c(x, -2.2, 72.25, 4.22, hw - .92, '#43505a', 0, 'x');
          c(x, -2.2, 72.46, 4.32, hw - 2.1, color, 0, 'x');
          b(x, -3.7, 76.9, hw - 2.5, 3.86, 7.65, color, .58).rotation.x = -.45;
          b(x, -11.75, 72.09, 4.35, 2.12, .23, dark);
          b(x, -11.75, 72.23, 3.38, 1.45, .17, '#c42a29');
          print(x, 2.98, 72.65, 'O', 3, 2.1, ivory);
        }
        const span = (count - 1) * wide + hw + .4;
        const tilt = -.21;
        b(hx, -5.23, 80.4, span, 5.35, 3.7, color, .94).rotation.x = tilt;
        for (const a of [-1.62, -.54, .54, 1.62]) {
          const y = -5.23 + Math.cos(tilt) * a + Math.sin(tilt) * 1.85;
          const z = 80.4 - Math.sin(tilt) * a + Math.cos(tilt) * 1.85;
          c(hx, y, z, .29, span - 1.68, color, 0, 'x');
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
        terms.top.forEach((key, j) => {
          const y = (j - (terms.top.length - 1) / 2) * 6.7;
          b(0, y, 73.1, w - 5, 6.2, 3, brass, .49, .43);
          print(8 - w / 2, y, 74.6, key.replace(/in$/, ''), 8, 3.2);
          for (let x = 16 - w / 2; x < w / 2 - 5; x += 8) screw(x, y, 74.6, .65);
        });
        print(0, 16.4, 72, rating || 'XT', 23, 3.4);
      } else if (t === 'km') {
        b(0, -3, 72.45, 9, 10, 1.3, dark, .4);
        b(0, -3.8, 73.1, 6.8, 5.5, .75, '#b44937');
        print(0, 7, 72, 'A1–A2', w - 3, 3.4);
        print(0, 14, 72, rating, w - 3, 4.3);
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
