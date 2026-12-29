/* Оснастка корпуса и проводники. Размеры в мм, глубина отсчитывается от задней стенки. */
(function () {
  'use strict';
  const S = window.SHK;
  S.volumeWires = function (P, A) {
    const K = S.edCore, { T, group, box, cyl, text } = A;
    const views = K.VIEW(P), materials = new Map();
    const vec = (x, y, z) => new T.Vector3(x, -y, z);
    const palette = { L: 'brown', L1: 'brown', L2: 'black', L3: 'grey', PE: 'yg', PEN: 'yg', N: 'blue' };
    const paint = (key) => (K.WCOL[key] || K.WCOL.brown)[1];
    function material(color) {
      if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .48 }));
      return materials.get(color);
    }

    // У прямых участков всего два кольца. На поворотах ставим дополнительные
    // сечения, чтобы радиус изгиба не зависел от длины всего провода.
    class Spine extends T.Curve {
      constructor(points) { super(); this.points = points; }
      getPointAt(t, out = new T.Vector3()) {
        return out.copy(this.points[Math.round(t * (this.points.length - 1))]);
      }
      getTangentAt(t, out = new T.Vector3()) {
        const p = this.points, i = Math.round(t * (p.length - 1));
        const a = out.subVectors(p[i], p[i - 1] || p[i]).normalize();
        const b = new T.Vector3().subVectors(p[i + 1] || p[i], p[i]).normalize();
        return a.dot(b) < -.999 ? b : a.add(b).normalize();
      }
    }
    function tube(o, points, r, color, bend) {
      const path = [];
      points.forEach(p => { if (!path.length || p.distanceToSquared(path[path.length - 1]) > .01) path.push(p); });
      if (path.length < 2) return;
      const samples = [path[0]];
      for (let i = 1; i < path.length - 1; i++) {
        const p = path[i], prev = path[i - 1], next = path[i + 1];
        const a = prev.distanceTo(p), b = p.distanceTo(next), d = Math.min(bend, .46 * a, .46 * b);
        const l = p.clone().lerp(prev, d / a), h = p.clone().lerp(next, d / b);
        if (l.distanceTo(h) > 1.975 * d) { samples.push(p); continue; }
        const arc = new T.QuadraticBezierCurve3(l, p, h);
        for (let j = 0; j <= 6; j++) samples.push(arc.getPoint(j / 6));
      }
      samples.push(path[path.length - 1]);
      const geo = new T.TubeGeometry(new Spine(samples), samples.length - 1, r, 10, false);
      if (color === 'yg') {
        // Две продольные полосы на той же сетке, без перекрывающихся поверхностей.
        const green = [], yellow = [], idx = geo.index.array;
        for (let i = 0; i < idx.length; i++) (Math.floor(i / 6) % 5 < 2 ? yellow : green).push(idx[i]);
        const stripe = geo.clone().setIndex(yellow);
        geo.setIndex(green);
        o.add(new T.Mesh(stripe, material('#f7d331')));
      }
      o.add(new T.Mesh(geo, material(paint(color))));
    }

    // Шина на двух изоляторах с прижимными винтами и входами под жилы.
    P.buses.forEach(b => {
      const g = K.busGeo(P, b), v = g.vertical, o = group('bus', b.id);
      const [dx, dy] = K.exitDir(P, { bus: b.id }), plastic = b.kind === 'PE' ? '#258553' : '#2374bb';
      const part = (at, z, w, h, depth, color, bevel, metal) =>
        box(o, g.x + (v ? 0 : at), g.y + (v ? at : 0), z, v ? h : w, v ? w : h, depth, color, bevel, metal);
      part(g.w / 2, 10, g.w, 12, 4, plastic, 1);
      part(g.w / 2, 16, g.w - 10, 9.5, 9, '#c49a53', .55, .63);
      [3, g.w - 3].forEach((at, i) => {
        part(at, 11, 6, 13, 22, plastic, .85);
        const x = g.x + (v ? 0 : at), y = g.y + (v ? at : 0);
        if (i === 0) text(o, x, y, 22.1, 5, 3.5, b.kind, '#ffffff', 800);
        else cyl(o, x, y, 22.1, 1.6, .45, '#aeb8bf', 'z', .6);
      });
      for (let j = 0; j < b.n; j++) {
        const { x, y } = K.busSlot(P, b, j);
        cyl(o, x + dx * 4.75, y + dy * 4.75, 16, 2.45, .2, '#4b3521', v ? 'x' : 'y');
        cyl(o, x, y, 20.7, 3, .7, '#75562d', 'z', .5);
        cyl(o, x, y, 21.6, 2.61, 1.3, '#d9d7c8', 'z', .67);
        box(o, x, y, 22.29, 4.85, .65, .12, '#5d594e');
        box(o, x, y, 22.31, .76, 2.85, .12, '#5d594e');
      }
    });

    const bodies = P.devs.map(K.devGeo);
    P.combs.forEach(c => {
      const groups = K.combGroups(P, c), teeth = [];
      P.devs.forEach(d => K.terms(d).forEach(t => {
        const phase = groups.findIndex(keys => keys.includes('d:' + d.id + ':' + t.t));
        if (phase >= 0) teeth.push({ x: t.x, y: t.y - 7, color: palette[c.conds[phase]] });
      }));
      if (!teeth.length) return;
      const o = group('comb', c.id), x1 = Math.min(...teeth.map(p => p.x)) - 6, x2 = Math.max(...teeth.map(p => p.x)) + 6;
      const y = Math.min(...teeth.map(p => p.y)) - 7, x = (x1 + x2) / 2;
      box(o, x, y, 33, x2 - x1, 8, 10, '#e1e3e1', .85);
      box(o, x, y - 2.6, 38, x2 - x1, 1, .45, '#bcc0c0', .2);
      [x1, x2].forEach(edge => box(o, edge, y, 33, 2, 8.6, 10.6, '#767f84', .55));
      teeth.forEach(t => {
        const fork = String(c.kind).toLowerCase() === 'fork';
        const h = t.y - y + 1;
        (fork ? [-2, 2] : [0]).forEach(dx => box(o, t.x + dx, y + h / 2 + 2, 35, fork ? 1.6 : 4.5, h, 1.8, '#c97c3b', .3, .6));
        box(o, t.x, y + .65, 38.1, 4, 2.2, .45, paint(t.color), .2);
      });
    });

    // Жилы расходятся из общей оболочки к тем же точкам, что на монтажном чертеже.
    function cable(id, cores, point, sign, label, r) {
      if (!cores.length) return;
      const o = group('feed', id), first = point(cores[0]), last = point(cores[cores.length - 1]);
      const x = (first.x + last.x) / 2, y = first.y, z = 32;
      const radius = r * (cores.length > 3 ? 3.1 : 2.55) + 1.1;
      cyl(o, x, y - sign * 18, z, radius, 21, '#373d43', 'y');
      cyl(o, x, y - sign * 8, z, radius + .22, 1.3, '#525a61', 'y');
      cyl(o, x, y - sign * 18, z, radius + .24, 8.6, '#efede6', 'y');
      text(o, x, y - sign * 18, z + radius + .36, radius * 1.56, 4.4, String(label), '#202936', 700);
      cores.forEach((c, i) => {
        const p = point(c), offset = p.x - x;
        const packed = cores.length > 3 ? .64 : .93;
        const layer = (i % 2 ? 1 : -1) * (cores.length > 3 ? r * .77 : 0);
        tube(o, [vec(x + offset * packed, y - sign * 9, z + layer), vec(p.x, y - sign * 3, z), vec(p.x, y, z)], r, palette[c], 3);
        cyl(o, p.x, y, z, r, .5, paint(palette[c]), 'y');
      });
    }
    const feed = K.feedCores(P), fp = c => K.feedPt(P, c);
    cable('input', feed.filter(c => !fp(c).electrode), fp, 1, 'ВВОД', 1.95);
    if (feed.includes('PE') && fp('PE').electrode) cable('earth', ['PE'], fp, 1, 'PE', 1.7);
    P.lines.forEach(l => cable(l.id, K.lineCores(P, l), c => K.linePt(P, l, c), -1, l.num || l.id, 1.32));

    // Трасса остаётся в проекции редактора. Прямые и петлевые соединения
    // над аппаратами получают дополнительный вынос по глубине.
    function crosses(a, b, gap) {
      return bodies.some(g => {
        const left = g.x - gap, right = g.x + g.w + gap, top = g.y - gap, bottom = g.y + g.h + gap;
        if (Math.max(a.x, b.x) < left || Math.min(a.x, b.x) > right ||
            Math.max(-a.y, -b.y) < top || Math.min(-a.y, -b.y) > bottom) return false;
        const dx = b.x - a.x, dy = a.y - b.y;
        if (!dx || !dy) return true;
        const x0 = (left - a.x) / dx, x1 = (right - a.x) / dx, y0 = (top + a.y) / dy, y1 = (bottom + a.y) / dy;
        return Math.max(0, Math.min(x0, x1), Math.min(y0, y1)) <= Math.min(1, Math.max(x0, x1), Math.max(y0, y1));
      });
    }
    // У пары жил под одним зажимом оси наконечников смещены от центра.
    const terminals = new Map();
    P.wires.forEach(w => [w.a, w.b].forEach(e => {
      if (!e.dev) return;
      const key = K.keyOf(e);
      if (!terminals.has(key)) terminals.set(key, []);
      terminals.get(key).push(e);
    }));
    P.wires.forEach((w, index) => {
      const route = K.route(P, w, index);
      if (!route || route.length < 2) return;
      const o = group('wire', w.id), mm = w.mm2 || 2.5;
      const r = .69 + .56 * Math.sqrt(mm);
      const color = K.WCOL[w.color] ? w.color : palette[w.cond];
      function end(e, xy) {
        const pair = e.dev && terminals.get(K.keyOf(e));
        const shift = pair && pair.length > 1 ? (pair.indexOf(e) ? 1.8 : -1.8) : 0;
        const x = xy[0] + shift, y = xy[1], [dx, dy] = K.exitDir(P, e), z = e.dev ? 40 : e.bus ? 16 : 32;
        const at = dist => vec(x + dx * dist, y + dy * dist, z);
        if (!(e.dev || e.bus)) return [at(0), at(2)];
        const face = e.dev ? 7 : 4.8, axis = dx ? 'x' : 'y';
        function ring(s, radius, depth, tint, metal = 0) {
          cyl(o, x + dx * (face + s), y + dy * (face + s), z, radius, depth, tint, axis, metal);
        }
        if (views.ferrules) {
          ring(0, r * .8, 3.6, '#c9ced0', .7);
          ring(3, r + .31, 4.3, K.FERRULE[mm] || '#60686b');
          ring(4.85, r + .53, .9, K.FERRULE[mm] || '#60686b');
        }
        if (w.cond === 'PEN') ring(6.7, r + .13, 2.5, paint('blue'));
        return [at(face + (views.ferrules ? 3.5 : -.35)), at(face + 8.4)];
      }
      const start = end(w.a, route[0]), finish = end(w.b, route[route.length - 1]);
      const a = start[1], b = finish[1];
      const mid = route.slice(1, -1).map(([x, y]) => vec(x, y, 0));
      // Пропускаем точки внутри наконечников и обратные участки на коротких петлях.
      function trim(e, origin, reverse) {
        const [dx, dy] = K.exitDir(P, e);
        while (mid.length) {
          const p = mid[reverse ? mid.length - 1 : 0], x = p.x - origin.x, y = origin.y - p.y;
          if (Math.abs(x * dy - y * dx) > 3 || x * dx + y * dy > .4) break;
          if (reverse) mid.pop(); else mid.shift();
        }
      }
      trim(w.a, a, false); trim(w.b, b, true);
      const path = [a, ...mid, b];
      const bridge = path.some((p, i) => i && crosses(path[i - 1], p, r + 1));
      const z = bridge ? 80 + index % 4 * 4 : 29 + ((index * 3 + Math.floor(index / 11)) % 7) * 4.4;
      mid.forEach(p => { p.z = z; });
      if (bridge || w.a.bus) mid.unshift(vec(a.x, -a.y, z));
      if (bridge || w.b.bus) mid.push(vec(b.x, -b.y, z));
      tube(o, [...start, ...mid, ...finish.reverse()], r, color, route.round || Math.min(13, 5 + r * 2.8));
    });
  };
})();
