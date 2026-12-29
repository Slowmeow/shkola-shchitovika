/* Школа щитовика — отрисовка щита редактора в миллиметрах: корпус, каналы, рейки, аппараты по брендам, шины, гребёнки,
   провода с наконечниками, ввод и кабели линий. Используется и на экране, и на листе для печати. */
(function () {
  'use strict';
  const S = window.SHK;
  const V = S.svg;
  const esc = S.esc;
  const C = () => S.edCore;
  const F = 'font-family:var(--font-body)';
  const t = (x, y, s, size, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" style="${F};font-size:${size}px;fill:${o.f || '#2b2f2c'};${o.wt ? `font-weight:${o.wt};` : ''}">${esc(s)}</text>`;
  const r = (x, y, w, h, f, s, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx || 0}" style="fill:${f};stroke:${s || 'none'};stroke-width:${o.w || 0.5}"/>`;
  const ratingText = (d) => {
    if (d.type === 'mcb' || d.type === 'rcbo') return `${d.curve || ''}${d.In || ''}`;
    if (d.type === 'rcd') return `${d.In || ''} А`;
    if (d.type === 'sw') return `${d.In || ''} А`;
    if (d.type === 'rn') return `${d.In || ''} А`;
    if (d.type === 'km') return `${d.In || ''} А`;
    if (d.type === 'spd') return d.cls || 'T2';
    return '';
  };

  /* надписи у клемм: 1/2, 3/4… по полюсам (вход нечётный, выход чётный), N — у нейтрали УЗО и дифавтоматов, L и N у реле напряжения */
  function termLabel(d, T, tm) {
    if (['mcb', 'sw', 'rcd', 'rcbo'].includes(d.type)) {
      const rc = d.type === 'rcd' || d.type === 'rcbo';
      if (rc && /^N/.test(tm.t)) return 'N';
      const ph = (tm.side === 'top' ? T.top : T.bot).filter((x) => !(rc && /^N/.test(x)));
      const i = ph.indexOf(tm.t);
      return i < 0 ? '' : String(tm.side === 'top' ? 2 * i + 1 : 2 * i + 2);
    }
    if (d.type === 'rn') return tm.t === 'N' ? 'N' : tm.t ? 'L' : '';
    if (['km', 'spd', 'meter', 'sock', 'ind', 'bell'].includes(d.type)) return tm.t;
    if (d.type === 'fuse') return tm.side === 'top' ? '1' : '2';
    if (d.type === 'xt') return tm.t.replace(/in$|out.*/, '');
    return '';
  }
  function device(P, d, o) {
    const K = C(), parts = o.parts;
    const g = K.devGeo(d);
    const sel = o.sel && ((o.sel.kind === 'dev' && o.sel.id === d.id) || (o.sel.kind === 'devs' && o.sel.ids.includes(d.id)));
    if (d.type === 'tb') {
      const col = d.cond === 'PE' ? '#e2c94a' : d.cond === 'N' ? '#5b8fe0' : '#c3c8c3';
      let st2 = r(g.x, g.y, g.w, g.h, col, '#59605b', { rx: 0.8, w: 0.45 });
      if (d.cond === 'PE') st2 += `<rect x="${g.x}" y="${g.y + g.h / 2 - 6}" width="${g.w}" height="12" style="fill:#2f9b4a"/>`;
      st2 += t(g.x + g.w / 2, g.y + g.h / 2 + 1.2, d.id, 2.4, { wt: 700, f: '#1d1d1d' });
      K.terms(d).forEach((tm) => { st2 += parts.screw(tm.x, tm.y); });
      if (sel) st2 += r(g.x - 1.2, g.y - 1.2, g.w + 2.4, g.h + 2.4, 'none', 'var(--accent)', { rx: 1.5, w: 1.1 });
      return `<g data-dev="${esc(d.id)}" style="cursor:${o.interactive ? 'grab' : 'default'}"><title>${esc(d.id)} — клемма${d.cond ? ' ' + d.cond : ''}</title>${st2}</g>`;
    }
    if (d.type === 'stop') {
      const cy0 = K.railY(d.row);
      let st = r(g.x, cy0 - 24, g.w, 48, parts.paint('amber', true), '#7a5d10', { rx: 1, w: 0.5 }) + r(g.x + 1, cy0 - 21, g.w - 2, 42, 'none', '#b88a06', { rx: 0.6, w: 0.3 }) + parts.screw(g.x + g.w / 2, cy0);
      if (sel) st += r(g.x - 1.2, cy0 - 25.2, g.w + 2.4, 50.4, 'none', 'var(--accent)', { rx: 2, w: 1.1 });
      return `<g data-dev="${esc(d.id)}" style="cursor:${o.interactive ? 'grab' : 'default'}"><title>Ограничитель на DIN-рейку</title>${st}</g>`;
    }
    const s = K.spec(d) || {};
    const brand = (S.edLib.BRANDS[d.brand || s.brand] || {}).name || '';
    const out = [];
    const cx = g.x + g.w / 2, cy = K.railY(d.row);
    out.push(parts.shell(g.x, g.y, g.w, g.h, ['mcb', 'sw'].includes(d.type) ? d.poles : 1));
    // У собственных аппаратов бывает низкий корпус. Клеммы остаются в координатах модели.
    const scale = Math.min(1, Math.max(.22, (g.h - 22) / 57));
    if (scale < 1) out.push(`<g transform="translate(0 ${cy * (1 - scale)}) scale(1 ${scale})">`);
    const fy = cy - 22.5;
    const fam = d.brand || s.brand, small = g.w < 16;
    const brandTxt = fam === 'gen' || fam === 'my' ? '' : g.w < 30 ? ({ se: 'Schneider', sys: 'Systeme' }[fam] || brand) : brand;
    const face = fam === 'gen' ? '' : K.faceOf(d), art = K.artOf(d);
    const fit = (str, n) => (str.length > n ? str.slice(0, n - 1) + '…' : str);
    const title = [d.id, d.name || s.series, ratingText(d), d.label, art].filter(Boolean).join(' · ');
    out.push(`<title>${esc(title)}</title>`);
    if (d.type !== 'blank' && d.type !== 'dbus' && d.mount !== 'panel') out.push(parts.face(g.x + .68, fy, g.w - 1.36, 45));
    const idSize = Math.min(3.96, (g.w - 1.6) / Math.max(1, d.id.length * .72));
    if (K.VIEW(P).stickers && d.mount !== 'panel') {
      const rx = Math.min(g.w / 2 - .4, 2.2 + d.id.length * 1.35);
      out.push(r(cx - rx, fy - 5.2, rx * 2, 4.85, '#ffe94d', '#a28f20', { rx: .7, w: .26 }));
    }
    if (d.mount !== 'panel') out.push(t(cx, fy - 1.4, d.id, idSize, { wt: 700, f: '#18242d' }));
    // Изготовитель, серия, номинал и каталожный номер из библиотеки, без догадки по рисунку.
    const ink = { ekf: '#155b97', abb: '#b41f23', se: '#047044', sys: '#0c635f', iek: '#333a40' }[fam] || '#29353d';
    if (brandTxt && d.type !== 'blank' && d.type !== 'dbus') out.push(t(cx, fy + 3.9, brandTxt, Math.min(2.9, (g.w - 2) / (brandTxt.length * .65)), { f: ink, wt: 800 }));
    if (face && d.type !== 'blank' && d.type !== 'dbus') out.push(t(cx, fy + 6.9, fit(face, Math.floor((g.w - 2) / 1.34)), small ? 1.8 : 2.15, { f: '#39454e' }));
    if (d.type === 'mcb' || d.type === 'sw' || d.type === 'rcbo' || d.type === 'rcd') {
      const test = d.type === 'rcd' || d.type === 'rcbo';
      const knob = d.type === 'sw' ? 'red' : fam === 'iek' ? 'amber' : fam === 'ekf' || fam === 'sys' ? 'blue' : 'black';
      out.push(parts.handle(cx, cy - 2, g.w - 1.7, test ? 1 : d.poles, knob, test));
      const rating = ratingText(d);
      out.push(t(cx, cy + 11.6, rating, Math.min(5.2, (g.w - 2.5) / Math.max(1, rating.length * .65)), { wt: 700, f: '#142634' }));

      /* вторая строка: отключающая способность в рамке, класс токоограничения в квадрате, уставка и тип УЗО */
      const items = [];
      if ((d.type === 'mcb' || d.type === 'rcbo') && s.icu) items.push(['box', String(Math.round(s.icu * 1000))]);
      if (d.type === 'mcb' && s.elc) items.push(['box', String(s.elc)]);
      if (d.type === 'rcd' || d.type === 'rcbo') { items.push(['txt', `${d.ma || 30} мА`]); items.push(['box', [d.rt || 'AC', d.sel].filter(Boolean).join(' ')]); }
      const fs = small ? 1.5 : 2.1, cw = fs * .65;
      const wOf = ([k, v]) => v.length * cw + (k === 'box' ? 1.4 : 0);
      const tot = (arr) => arr.reduce((a, it) => a + wOf(it), 0) + Math.max(0, arr.length - 1) * 0.9;
      /* узкий аппарат (дифавтомат в один модуль): уставка и тип УЗО — отдельной строкой ниже */
      const cut = items.findIndex((it) => it[0] === 'txt');
      const rowsI = tot(items) > g.w - 2 && cut > 0 ? [items.slice(0, cut), items.slice(cut)] : [items];
      rowsI.forEach((row, ri) => {
        let x0 = cx - tot(row) / 2;
        const y0 = cy + 12.95 + ri * (fs + 1.65);
        row.forEach((it) => { const w0 = wOf(it); if (it[0] === 'box') out.push(r(x0, y0, w0, fs + 1.2, 'none', '#30363a', { w: 0.25 })); out.push(t(x0 + w0 / 2, y0 + fs + 0.05, it[1], fs, { f: '#30363a', wt: 700 })); x0 += w0 + 0.9; });
      });
      if (art) out.push(t(cx, cy + 21.95, fit(String(art), Math.floor((g.w - 2) / .99)), rowsI.length > 1 || small ? 1.35 : 1.65, { f: '#45535c' }));
    } else if (['sock', 'fuse', 'ind', 'bell'].includes(d.type)) {
      out.push(parts.accessory(d.type, cx, cy, g.w - 1.7));
      const mark = d.type === 'fuse' ? 'FU' : d.type === 'sock' ? (d.In ? d.In + ' А' : 'PE') : s.voltage || '';
      out.push(t(cx, cy + 17.45, mark, 3.2, { wt: 700 }));
      if (art) out.push(t(cx, cy + 21.1, fit(String(art), Math.floor((g.w - 2) / .99)), 1.55, { f: '#45535c' }));
    } else if (d.type === 'rn') {
      out.push(r(g.x + 2.4, cy - 11.6, g.w - 4.8, 12.2, parts.paint('glass'), '#616b70', { rx: 1.1 }),
        t(cx, cy - 2.8, '230', Math.min(7.7, (g.w - 5) / 2.1), { f: '#9aeab6', wt: 700 }));
      for (const dir of [-1, 1]) {
        const xx = cx + dir * Math.min(5.5, g.w * .22);
        out.push(V.ci(xx, cy + 6.15, 2.15, { f: parts.paint('alloy'), s: '#68777f', w: .4 }),
          t(xx, cy + 6.91, dir > 0 ? '+' : '−', 2.8, { wt: 700 }));
      }
      out.push(t(cx, cy + 15.5, ratingText(d), 4, { wt: 700 }));
    } else if (d.type === 'spd') {
      const pw = g.w / d.poles;
      for (let i = 0; i < d.poles; i++) { const x = g.x + i * pw; out.push(parts.face(x + 1.3, cy - 12, Math.max(1, pw - 2.6), 24), r(x + pw / 2 - 2.6, cy - 7, 5.2, 4.4, '#439762', '#3f714c', { rx: .65, w: .45 }), V.pa(`M${x + pw / 2 + 1} ${cy + 1}l-2.5 3.25h3l-2.5 3.25`, { s: '#43565d', w: .8 })); }
      out.push(t(cx, cy + 17.8, ratingText(d), 3));
    } else if (d.type === 'meter' && d.mount === 'panel') {
      const win = g.w * .72;
      out.push(parts.face(g.x + 5, g.y + 8, g.w - 10, g.h - 37),
        t(cx, cy - 53, d.id, 9, { wt: 700 }),
        r(cx - win / 2, cy - 44, win, 33, '#c9d3c4', '#59625a', { rx: 1.8, w: 1 }),
        t(cx, cy - 23, '00123.4', 15, { wt: 700, f: '#243833' }),
        t(cx, cy + 6, 'kWh', 7.5, { wt: 700 }),
        t(cx, cy + 18, d.poles === 3 ? '3~' : '1~', 6.5),
        V.ci(cx + win / 2 - 3, cy + 8, 2.56, { f: parts.paint('red'), s: '#81382a', w: .4 }));
      for (const dir of [-1, 1]) out.push(parts.screw(cx + (g.w / 2 - 14) * dir, g.y + g.h - 40, 1.1));
    } else if (d.type === 'meter') {
      out.push(r(g.x + 4, cy - 14, g.w - 8, 12, '#c9d3c4', '#59625a', { rx: 1, w: 0.4 }), t(cx, cy - 5.6, '00123.4', 5, { f: '#1d241e', wt: 700 }), t(cx, cy + 3, 'kWh', 2.8), `<circle cx="${g.x + g.w - 7}" cy="${cy + 6}" r="1.4" style="fill:#d0312d"/>`);
    } else if (d.type === 'km') {
      out.push(r(cx - 4, cy - 8, 8, 8, parts.paint('black'), '#4e5e66', { rx: 1 }), t(cx, cy + 8, 'A1–A2', 2.6), t(cx, cy + 14, ratingText(d), 3.4, { wt: 700 }));
    } else if (d.type === 'xt') {
      const lt = K.termNames(d).top;
      lt.forEach((key, i) => {
        const yy = cy - 12 + i * 6.45, label = key.replace(/in$/, '');
        out.push(r(g.x + 3, yy, g.w - 6, 5.5, parts.paint('brass'), '#866230', { rx: .65, w: .35 }),
          t(g.x + 8, yy + 3.85, label, 3.2, { wt: 700 }));
        for (let xx = g.x + 16; xx < g.x + g.w - 6; xx += 8) out.push(parts.screw(xx, yy + 2.75, .68));
      });
      out.push(t(cx, cy + 18.4, 'XT', 3.8, { wt: 700 }));
    } else if (d.type === 'dbus') {
      const pe = d.cond === 'PE';
      out.push(r(g.x + 2, cy - 12, g.w - 4, 24, pe ? '#e9f3e6' : '#e6eefb', pe ? '#2f9b4a' : '#2a6cd6', { rx: 1.5, w: 0.6 }));
      if (pe) out.push(`<rect x="${g.x + 2}" y="${cy - 3}" width="${g.w - 4}" height="6" style="fill:var(--w-pe)"/><rect x="${g.x + 2}" y="${cy - 3}" width="${g.w - 4}" height="6" style="fill:none;stroke:var(--w-pey);stroke-width:2;stroke-dasharray:4 4"/>`);
      else out.push(r(g.x + 2, cy - 3, g.w - 4, 6, 'var(--w-n)', null));
      out.push(t(cx, cy + 9.5, pe ? 'PE' : 'N', 4.2, { wt: 700, f: pe ? '#1d5e2c' : '#1c4a94' }));
    } else if (d.type === 'blank') {
      out.push(`<path d="M${g.x + 2} ${cy - 15} l${g.w - 4} 30" style="stroke:#b9bfbb;stroke-width:0.5"/>`);
    }
    /* назначение — полоской под лицевой панелью, как наклейка на щите */
    if (d.label) {
      const text = fit(String(d.label), Math.max(3, Math.floor((g.w - 2) / 1.44)));
      out.push(r(g.x + .84, cy + 23.65, g.w - 1.68, 4.55, '#fffbe6', '#c9b46a', { rx: .52, w: .25 }),
        t(cx, cy + 26.83, text, 2.2, { f: '#303b43' }));
    }
    if (scale < 1) out.push('</g>');
    const TN = K.termNames(d);
    K.terms(d).forEach((tm) => {
      const gap = g.w / TN[tm.side].length;
      out.push(parts.screw(tm.x, tm.y, Math.min(1.04, gap / 7.1)));
      const L = termLabel(d, TN, tm);
      if (!L) return;
      if (gap >= 13 && L.length <= 1) {
        out.push(t(tm.x + 4.9, tm.y + .93, L, 2.66, { f: '#394752', wt: 700 }));
      } else {
        const yy = tm.side === 'top' ? tm.y + 5.35 : tm.y - 3.65;
        out.push(t(tm.x, yy, L, Math.min(2.06, gap / (L.length * .72)), { f: '#344554', wt: 700 }));
      }
    });

    if (sel) out.push(r(g.x - 1.2, g.y - 1.2, g.w + 2.4, g.h + 2.4, 'none', 'var(--accent)', { rx: 2.4, w: 1.1 }));
    return `<g data-dev="${esc(d.id)}" style="cursor:${o.interactive ? 'grab' : 'default'}">${out.join('')}</g>`;
  }

  function enclosure(P, parts) {
    const K = C(), G = K.G, Wd = K.W(P), Hd = K.H(P);
    const out = [
      r(-5, -4, Wd + 12, Hd + 12, 'rgba(25,41,53,.16)', null, { rx: 5 }),
      r(-6, -6, Wd + 12, Hd + 12, parts.paint('frame'), '#82909a', { rx: 5, w: .75 }),
      r(-4.75, -4.75, Wd + 9.5, Hd + 9.5, 'none', '#f7fbff', { rx: 4, w: .54 }),
      r(0, 0, Wd, Hd, parts.paint('back'), '#8998a2', { rx: 2, w: .75 })
    ];
    for (const x of [6.8, Wd - 6.8]) for (const y of [6.8, Hd - 6.8]) out.push(parts.screw(x, y, .94));
    const duct = (x, y, w, h, vert) => {
      let s = r(x, y, w, h, parts.paint('shell', vert), '#a4aeb7', { w: .45, rx: .5 });
      const n = Math.floor((vert ? h : w) / 9);
      for (let i = 1; i < n; i++) s += vert ? `<line x1="${x}" y1="${y + i * 9}" x2="${x + 2.4}" y2="${y + i * 9}" style="stroke:#a9b0ab;stroke-width:0.4"/><line x1="${x + w - 2.4}" y1="${y + i * 9}" x2="${x + w}" y2="${y + i * 9}" style="stroke:#a9b0ab;stroke-width:0.4"/>` : `<line x1="${x + i * 9}" y1="${y}" x2="${x + i * 9}" y2="${y + 2.4}" style="stroke:#a9b0ab;stroke-width:0.4"/><line x1="${x + i * 9}" y1="${y + h - 2.4}" x2="${x + i * 9}" y2="${y + h}" style="stroke:#a9b0ab;stroke-width:0.4"/>`;
      return s;
    };
    /* кабель-каналы есть не во всех щитах: в пластиковых квартирных провода идут свободно */
    if (P.ducts !== false) {
      out.push(duct(2, G.BUSZ, G.SD - 4, Hd - 2 * G.BUSZ, true), duct(Wd - G.SD + 2, G.BUSZ, G.SD - 4, Hd - 2 * G.BUSZ, true));
      for (let k = 0; k <= P.rows; k++) out.push(duct(G.SD - 2, K.ductTop(k) + 2, Wd - 2 * G.SD + 4, K.ductH(k) - 4, false));
    }
    for (let i = 0; i < P.rows; i++) {
      const R = K.rail(P, i), y = K.railY(i), zh = K.zoneH(i);
      const x0 = G.SD + R.off * G.MOD, x1 = x0 + R.mods * G.MOD;
      if (R.kind === 'plate') {
        /* монтажная панель: аппараты на винтах, без DIN-рейки */
        out.push(r(x0 - 3, K.rowTop(i) + 1, x1 - x0 + 6, zh - 2, '#eceee9', '#9aa19c', { rx: 1.5, w: 0.5 }), `<rect x="${x0 - 3}" y="${K.rowTop(i) + 1}" width="${x1 - x0 + 6}" height="${zh - 2}" rx="1.5" style="fill:none;stroke:#b8bdb6;stroke-width:0.4;stroke-dasharray:3 3"/>`);
        [[x0 + 1, K.rowTop(i) + 5], [x1 - 1, K.rowTop(i) + 5], [x0 + 1, K.rowTop(i) + zh - 5], [x1 - 1, K.rowTop(i) + zh - 5]].forEach(([cx, cy]) => out.push(`<circle cx="${cx}" cy="${cy}" r="1.2" style="fill:#c3c8c2;stroke:#8c938e;stroke-width:0.3"/>`));
      } else {
        out.push(parts.rail(x0 - 6, y, x1 - x0 + 12));
      }
      out.push(t(x0 - 9, y + 1.4, String(i + 1), 4, { f: '#7b827e', wt: 700 }));
      if (R.label) out.push(t(x0, K.rowTop(i) - 2.2, R.label, 3.4, { a: 'start', f: '#3d4340', wt: 700 }));
      const freeM = R.mods - P.devs.filter((d) => d.row === i).reduce((s2, d) => s2 + d.w, 0);
      out.push(t(x1 - 1, K.rowTop(i) - 2.2, (R.mods < P.mods ? `рейка ${S.fmt(R.mods * G.MOD, 1)} мм · ` : '') + (freeM > 0 ? `свободно ${String(freeM).replace('.', ',')} мод.` : 'заполнена'), 3, { a: 'end', f: freeM > 0 ? '#6f7772' : '#b0442c' }));
      for (let m = 0; m <= R.mods; m++) out.push(`<line x1="${x0 + m * G.MOD}" y1="${K.rowTop(i) - 0.5}" x2="${x0 + m * G.MOD}" y2="${K.rowTop(i) + 2.5}" style="stroke:#9aa19c;stroke-width:0.35"/>`);
    }
    return out.join('');
  }

  function bus(P, b, o) {
    const K = C(), g = K.busGeo(P, b), parts = o.parts;
    const isPE = b.kind === 'PE';
    if (g.vertical) {
      const out2 = [r(g.x - g.h / 2, g.y, g.h, g.w, parts.paint('brass', g.vertical), '#6e5a2a', { rx: 1, w: 0.5 })];
      if (isPE) out2.push(`<rect x="${g.x - g.h / 2}" y="${g.y}" width="${g.h}" height="${g.w}" style="fill:none;stroke:var(--w-pe);stroke-width:1.2;stroke-dasharray:4 4"/>`);
      else out2.push(r(g.x - g.h / 2 - 1.5, g.y - 2.5, g.h + 3, 3, '#2a6cd6', null, { rx: 0.8 }), r(g.x - g.h / 2 - 1.5, g.y + g.w - 0.5, g.h + 3, 3, '#2a6cd6', null, { rx: 0.8 }));
      for (let k = 0; k < b.n; k++) { const q = K.busSlot(P, b, k); out2.push(parts.screw(q.x, q.y)); }
      const lx = b.zone === 'left' ? g.x + g.h / 2 + 3.4 : g.x - g.h / 2 - 2;
      out2.push(`<text transform="translate(${lx} ${g.y + 2}) rotate(90)" style="${F};font-size:3px;font-weight:700;fill:#2b2f2c">${esc(b.id + (isPE ? ' — защитная' : ' — нулевая'))}</text>`);
      if (o.sel && o.sel.kind === 'bus' && o.sel.id === b.id) out2.push(r(g.x - g.h / 2 - 2, g.y - 2, g.h + 4, g.w + 4, 'none', 'var(--accent)', { rx: 2, w: 1 }));
      return `<g data-bus="${esc(b.id)}" style="cursor:${o.interactive ? 'grab' : 'default'}">${out2.join('')}</g>`;
    }
    const out = [r(g.x, g.y - g.h / 2, g.w, g.h, parts.paint('brass', g.vertical), '#6e5a2a', { rx: 1, w: 0.5 })];
    if (isPE) out.push(`<rect x="${g.x}" y="${g.y - g.h / 2}" width="${g.w}" height="${g.h}" style="fill:none;stroke:var(--w-pe);stroke-width:1.2;stroke-dasharray:4 4"/>`);
    else out.push(r(g.x - 2.5, g.y - g.h / 2 - 1.5, 3, g.h + 3, '#2a6cd6', null, { rx: 0.8 }), r(g.x + g.w - 0.5, g.y - g.h / 2 - 1.5, 3, g.h + 3, '#2a6cd6', null, { rx: 0.8 }));
    for (let k = 0; k < b.n; k++) { const p = K.busSlot(P, b, k); out.push(parts.screw(p.x, p.y)); }
    out.push(t(g.x, b.zone === 'top' ? g.y - g.h / 2 - 2.2 : g.y + g.h / 2 + 4.6, b.id + (isPE ? ' — защитная' : ' — нулевая'), 3, { a: 'start', wt: 700, f: '#2b2f2c' }));
    if (o.sel && o.sel.kind === 'bus' && o.sel.id === b.id) out.push(r(g.x - 2, g.y - g.h / 2 - 2, g.w + 4, g.h + 4, 'none', 'var(--accent)', { rx: 2, w: 1 }));
    return `<g data-bus="${esc(b.id)}" style="cursor:${o.interactive ? 'grab' : 'default'}">${out.join('')}</g>`;
  }

  function comb(P, c, parts) {
    const K = C();
    const ds = c.devs.map((id) => P.devs.find((d) => d.id === id)).filter(Boolean);
    if (!ds.length) return '';
    const keys = new Set(K.combGroups(P, c).reduce((a, b) => a.concat(b), []));
    const ts = ds.map((d) => K.terms(d).filter((x) => x.side === 'top' && keys.has(`d:${d.id}:${x.t}`))).reduce((a, b) => a.concat(b), []);
    if (!ts.length) return '';
    const x1 = Math.min(...ts.map((x) => x.x)) - 3, x2 = Math.max(...ts.map((x) => x.x)) + 3, y = ts[0].y - 6.5;
    return `<g data-comb="${esc(c.id)}">${r(x1, y - 2.4, x2 - x1, 4.8, parts.paint('brass'), '#5e3f15', { rx: 1, w: 0.4 })}${ts.map((x) => r(x.x - 1.1, y + 1.6, 2.2, 4, '#b07a35', null)).join('')}</g>`;
  }

  const widthOf = (mm2) => ({ 0.75: 1.1, 1: 1.2, 1.5: 1.35, 2.5: 1.6, 4: 1.9, 6: 2.2, 10: 2.7, 16: 3.1, 25: 3.6, 35: 4 }[mm2] || 1.6);
  const f2 = (v) => Math.round(v * 100) / 100;
  const pathD = (pts) => {
    if (pts.length < 2) return '';
    let d = `M${f2(pts[0][0])} ${f2(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const r1 = Math.min(pts.round || 3, Math.hypot(x1 - x0, y1 - y0) / 2, Math.hypot(x2 - x1, y2 - y1) / 2);
      const ax = x1 - Math.sign(x1 - x0) * r1, ay = y1 - Math.sign(y1 - y0) * r1;
      const bx = x1 + Math.sign(x2 - x1) * r1, by = y1 + Math.sign(y2 - y1) * r1;
      d += ` L${f2(ax)} ${f2(ay)} Q${f2(x1)} ${f2(y1)} ${f2(bx)} ${f2(by)}`;
    }
    const l = pts[pts.length - 1];
    return d + ` L${f2(l[0])} ${f2(l[1])}`;
  };

  /* точка на ломаной на расстоянии dist от начала и направление в ней */
  function along(pts, dist) {
    let left = dist;
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      const L = Math.hypot(x1 - x0, y1 - y0);
      if (L >= left || k === pts.length - 1) { const f = L ? Math.min(1, left / L) : 0; return { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, dx: L ? (x1 - x0) / L : 0, dy: L ? (y1 - y0) / L : 1 }; }
      left -= L;
    }
    return { x: pts[0][0], y: pts[0][1], dx: 0, dy: 1 };
  }
  /* цвет кольца по цифре: 0 чёрный, 1 коричневый, 2 красный, 3 оранжевый, 4 жёлтый, 5 зелёный, 6 синий, 7 фиолетовый, 8 серый, 9 белый */
  const DIG = ['#1d1d1d', '#8a5426', '#d0312d', '#f08a1c', '#f2d21b', '#2f9b4a', '#2a6cd6', '#8a4fc4', '#9aa0a6', '#f4f4f4'];
  const DIG_INK = ['#fff', '#fff', '#fff', '#1d1d1d', '#1d1d1d', '#fff', '#fff', '#fff', '#1d1d1d', '#1d1d1d'];
  function markers(P, pts, num, colored) {
    const digits = String(num).split('');
    const total = pathLenOf(pts);
    let s = '';
    const count = digits.length;
    const two = total >= 2 * (9 + count * 3.9);
    (two ? [pts, pts.slice().reverse()] : [pts]).forEach((line) => {
      const first = two ? 10.9 : Math.max(0, (total - (count - 1) * 3.9) / 2);
      const dir = along(line, first + (count - 1) * 1.95);
      // Считываем номер сверху вниз или слева направо на обоих концах.
      const flip = Math.abs(dir.dy) >= Math.abs(dir.dx) ? dir.dy < 0 : dir.dx < 0;
      digits.forEach((ch, i) => {
        const a = along(line, first + (flip ? count - 1 - i : i) * 3.9);
        const vert = Math.abs(a.dy) >= Math.abs(a.dx);
        const wR = vert ? 2.96 : 3.54, hR = vert ? 3.65 : 3.25;
        const n = Number(ch);
        const fill = colored && !isNaN(n) ? DIG[n] : '#fff', ink = colored && !isNaN(n) ? DIG_INK[n] : '#1d1d1d';
        s += `<rect x="${f2(a.x - wR / 2)}" y="${f2(a.y - hR / 2)}" width="${wR}" height="${hR}" rx="0.7" style="fill:${fill};stroke:rgba(0,0,0,.55);stroke-width:0.3"/><text x="${f2(a.x)}" y="${f2(a.y + 1.15)}" text-anchor="middle" style="${F};font-size:2.95px;font-weight:700;fill:${ink}">${esc(ch)}</text>`;
      });
    });
    return s;
  }
  const pathLenOf = (pts) => pts.reduce((a, q, k) => (k ? a + Math.hypot(q[0] - pts[k - 1][0], q[1] - pts[k - 1][1]) : 0), 0);
  // Координаты условной отметки выводятся из той же трассы, что и сам провод.
  // В модель записываем только выбор, поэтому перенос не оставляет старую точку.
  function fasteningMark(w, pts, sel, zoom, width) {
    const K = C(), mount = K.fastener(w), rear = w.rearSketch === true;
    if (!mount && !rear) return '';
    let mid;
    if (pts.bez) mid = along(pts, pathLenOf(pts) / 2);
    else {
      let longest = -1;
      for (let i = 1; i < pts.length; i++) {
        const [x,y] = pts[i-1], [xx,yy] = pts[i];
        const len = Math.hypot(xx-x, yy-y);
        if (len <= longest) continue;
        longest = len;
        mid = {x:(x+xx)/2, y:(y+yy)/2, dx:xx-x, dy:yy-y};
      }
    }
    if (!mid) return '';
    const angle = f2(Math.atan2(mid.dy,mid.dx) * 180 / Math.PI);
    const ink = '#143a53', cyan = '#94e5ff', amber = '#ffd778';
    const title = [K.FASTENERS[mount], rear && 'За аппаратами · эскиз, зазор не проверен'].filter(Boolean).join(' · ');
    let sign = '';
    if (mount === 'pad') sign += r(-5,-5,10,10,'#ecf8ff',ink,{rx:1.2,w:.7}) + r(-3.5,-2,7,4,ink);
    if (mount === 'clip') sign += r(-5,2,10,2.4,cyan,ink,{rx:.6,w:.8})
      + '<path d="M-3.5 2 V-1 A3.5 3.5 0 0 1 3.5 -1 V2" fill="none" stroke="#143a53" stroke-width="2.8"/>'
      + '<path d="M-3.5 2 V-1 A3.5 3.5 0 0 1 3.5 -1 V2" fill="none" stroke="#94e5ff" stroke-width="1.2"/>';
    if (mount === 'tie' || mount === 'pad') sign += r(-1.6,-4,3.2,8,cyan,ink,{rx:.35,w:.8})
      + r(-2.2,-4.5,4.4,2.8,'#fff',ink,{rx:.5,w:.8});
    // Увеличиваем только выделенную метку на уменьшенном виде, не размер провода.
    const scale = sel && zoom > 0 ? Math.max(1, Math.min(1.9, 1.5 / zoom)) : 1;
    const side = mid.x + 23 * scale > width ? -14 : 14;
    const flag = rear ? r(side-8,-6,16,10,amber,ink,{rx:2,w:.75}) + t(side,1.3,'ЗА',6.5,{f:ink,wt:700}) : '';
    return `<g data-ed-mark="${esc(w.id)}" transform="translate(${f2(mid.x)} ${f2(mid.y)}) scale(${f2(scale)})" pointer-events="none">
      <title>${esc(title)}</title>
      ${sel ? '<circle r="8" fill="#ffffff" fill-opacity=".72" stroke="#03649c" stroke-width="1"/>' : ''}
      <g transform="rotate(${angle})">${sign}</g>
      <circle r="1.5" fill="#143a53" stroke="#fff" stroke-width=".6"/>${flag}</g>`;
  }
  function wire(P, w, i, o) {
    const K = C();
    const pts = K.route(P, w, i);
    if (!pts) return '';
    const own = w.color && K.WCOL[w.color];
    const col = own ? own[1] : K.COND_COL[w.cond] || '#5d6360';
    const sw = widthOf(w.mm2);
    const d = pts.bez ? `M${f2(pts.bez[0][0])} ${f2(pts.bez[0][1])} C${pts.bez.slice(1).map((q) => `${f2(q[0])} ${f2(q[1])}`).join(' ')}` : pathD(pts);
    const isPE = w.color ? w.color === 'yg' : w.cond === 'PE' || w.cond === 'PEN';
    const sel = o.sel && o.sel.kind === 'wire' && o.sel.id === w.id;
    let s = '';
    /* при перетаскивании — только цветная линия, без тени, полосы PE и наконечников */
    if (o.fast) return `<g data-wire="${esc(w.id)}"><path d="${d}" style="fill:none;stroke:${col};stroke-width:${sw};stroke-linejoin:round"/></g>`;
    if (sel) s += `<path d="${d}" style="fill:none;stroke:var(--accent);stroke-width:${sw + 2.2};opacity:.45;stroke-linejoin:round"/>`;
    s += S.panelCable(d, col, sw, isPE, w.cond === 'PEN' && !w.color);
    const fer = K.FERRULE[w.mm2] || '#2a6cd6';
    if (K.VIEW(P).ferrules) [[pts[0], pts[1], w.a], [pts[pts.length - 1], pts[pts.length - 2], w.b]].forEach(([p, q, e]) => {
      if (!e.dev && !e.bus) return;
      const angle = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
      s += `<g transform="translate(${f2(p[0])} ${f2(p[1])}) rotate(${f2(angle)})">
        ${r(2.4, -sw / 2 - .5, 5, sw + 1, fer, 'rgba(0,0,0,.42)', { rx: .46, w: .3 })}
        ${r(6.6, -sw / 2 - .65, .95, sw + 1.3, fer, 'rgba(0,0,0,.32)', { rx: .25, w: .22 })}
        ${r(2.8, -sw * .36, 3.6, .48, 'rgba(255,255,255,.52)')}
      </g>`;
    });
    const wn = K.WN(P);
    if (wn.show && w.num !== '' && w.num != null) s += markers(P, pts, w.num, wn.color);
    if (o.interactive && !o.fast && (pts.bez || pts.length === 2 && K.styleOf(P, w) === 'line')) {
      s += `<path d="${d}" data-seg="c" data-wire="${esc(w.id)}" style="fill:none;stroke:transparent;stroke-width:${sw + 4};cursor:pointer"/>`;
    } else if (o.interactive && !o.fast) {
      for (let k = 1; k < pts.length; k++) {
        const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
        const hz = Math.abs(y1 - y0) < 0.01;
        s += `<line x1="${f2(x0)}" y1="${f2(y0)}" x2="${f2(x1)}" y2="${f2(y1)}" data-seg="${hz ? 'h' : 'v'}" data-wire="${esc(w.id)}" style="stroke:transparent;stroke-width:${sw + 4};cursor:${hz ? 'ns-resize' : 'ew-resize'}"/>`;
      }
    }
    if (o.marks && (w.fastener || w.rearSketch === true)) {
      const mark = fasteningMark(w, pts, sel, o.zoom, K.W(P));
      if (sel) o.marks.selected = mark;
      else o.marks.push(mark);
    }
    const desc = o.blind ? w.cond : [w.num ? '№ ' + w.num : '', K.endName(P, w.a), '→', K.endName(P, w.b), w.mm2 ? S.fmt(w.mm2, 2) + ' мм²' : ''].filter(Boolean).join(' ');
    return `<g data-wire="${esc(w.id)}"><title>${esc(desc)}</title>${s}</g>`;
  }

  /* размерные линии: длина реек, шаг между осями реек, высота корпуса */
  function dims(P) {
    const K = C(), G = K.G, Wd = K.W(P), Hd = K.H(P);
    const ink = 'var(--fg, #2b2f2c)';
    const line = (x1, y1, x2, y2) => `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" style="stroke:${ink};stroke-width:0.35"/>`;
    const tick = (x, y) => `<line x1="${f2(x - 1.5)}" y1="${f2(y + 1.5)}" x2="${f2(x + 1.5)}" y2="${f2(y - 1.5)}" style="stroke:${ink};stroke-width:0.5"/>`;
    const vtext = (x, y, s2) => `<text transform="translate(${f2(x)} ${f2(y)}) rotate(-90)" text-anchor="middle" style="${F};font-size:3.4px;fill:${ink}">${esc(s2)}</text>`;
    let s = '';
    const x0 = G.SD, x1 = Wd - G.SD, yT = -9;
    s += line(x0, yT, x1, yT) + tick(x0, yT) + tick(x1, yT) + line(x0, yT - 2, x0, 1) + line(x1, yT - 2, x1, 1);
    s += t((x0 + x1) / 2, yT - 1.4, `${S.fmt(P.mods * G.MOD, 1)} мм (${P.mods} мод.) — самая длинная рейка`, 3.4, { f: ink });
    const xr = Wd + 9;
    for (let k = 0; k + 1 < P.rows; k++) {
      const ya = K.railY(k), yb = K.railY(k + 1);
      s += line(xr, ya, xr, yb) + tick(xr, ya) + tick(xr, yb) + line(Wd + 1, ya, xr + 2, ya) + line(Wd + 1, yb, xr + 2, yb) + vtext(xr - 1.6, (ya + yb) / 2, `${S.fmt(K.pitchOf(P, k), 0)}`);
    }
    const xh = Wd + 19;
    s += line(xh, 0, xh, Hd) + tick(xh, 0) + tick(xh, Hd) + line(Wd + 1, 0, xh + 2, 0) + line(Wd + 1, Hd, xh + 2, Hd) + vtext(xh - 1.6, Hd / 2, `${Math.round(Hd)} мм`);
    /* настоящий корпус по каталогу: рисунок условный, габариты подписываем отдельно */
    if (P.enc) s += t(x1, yT - 7, `Корпус ${P.enc.name}: ${P.enc.H} × ${P.enc.B} × ${P.enc.D} мм (В × Ш × Г) по каталогу, рисунок условный`, 3.4, { a: 'end', f: ink, wt: 700 });
    return s;
  }

  function feed(P, o = {}) {
    const K = C();
    const cs = K.feedCores(P).filter(c => !K.feedPt(P, c).electrode);
    const x0 = 6 + (cs.length - 1) * 2.25;
    const width = cs.length * 4.5 + 3;
    let s = r(x0 - width / 2, -44, width, 23, o.parts.paint('black', true), '#29333b', { rx: 1.6, w: .5 });
    const earth = K.feedPt(P, 'PE');
    if (earth.electrode) {
      const x = earth.x, y = earth.y;
      s += `<g data-feed="PE" style="cursor:crosshair">
        <title>Заземлитель PE</title>
        <path d="M${x} ${y}v-12m-5 0h10m-8 -2.6h6m-4.5 -2.6h3" stroke="var(--fg, #35424a)" stroke-width="1.1" fill="none"/>
        <circle cx="${x}" cy="${y}" r="2" fill="var(--w-pe)" stroke="#21472b" stroke-width=".4"/>
        ${t(x - 9, -27, 'Заземлитель PE', 4, { a: 'end', wt: 700, f: 'var(--fg, #2b2f2c)' })}
        ${r(x - 3, y - 5, 6, 9, 'transparent')}
      </g>`;
    }
    cs.forEach((c) => { const p = K.feedPt(P, c); s += `<path d="M${p.x} -21 L${p.x} ${p.y}" style="stroke:${K.COND_COL[c]};stroke-width:2.2"/><circle cx="${p.x}" cy="${p.y}" r="1.8" data-feed="${c}" style="fill:${K.COND_COL[c]};stroke:#1c1f1d;stroke-width:0.4;cursor:crosshair"/>${o.interactive ? `<rect x="${p.x - 2.2}" y="${p.y - 4}" width="4.4" height="8" data-feed="${c}" style="fill:transparent;cursor:crosshair"><title>Ввод ${c}</title></rect>` : ''}`; });
    if (!o.blind) s += t(x0 + cs.length * 3 + 8, -30, `Ввод ${P.feed.phases === 3 ? '3ф' : '1ф'}: ${cs.join(', ')}`, 4, { a: 'start', wt: 700, f: 'var(--fg, #2b2f2c)' });
    return s;
  }

  function lines(P, o) {
    const K = C();
    return P.lines.map((l) => {
      const cs = K.lineCores(P, l), gx = K.glandX(P, l), y = K.H(P);
      const width = cs.length * 3.2 + 2;
      let s = r(gx - width / 2, y + 16, width, 33, o.parts.paint('black', true), '#252c32', { rx: 1.45, w: .38 });
      cs.forEach((c) => { const p = K.linePt(P, l, c); s += `<circle cx="${p.x}" cy="${p.y}" r="1.5" data-line="${esc(l.id)}" data-core="${c}" style="fill:${K.COND_COL[c]};stroke:#1c1f1d;stroke-width:0.4;cursor:crosshair"/>${o.interactive ? `<rect x="${p.x - 1.6}" y="${p.y - 4.5}" width="3.2" height="9" data-line="${esc(l.id)}" data-core="${c}" style="fill:transparent;cursor:crosshair"><title>Линия ${esc(String(l.num))} · ${c}</title></rect>` : ''}`; });
      s += `<text transform="translate(${gx + 2.4} ${y + 52}) rotate(90)" style="${F};font-size:3.6px;fill:var(--fg, #2b2f2c);font-weight:700">${esc(`${l.num}. ${l.name}`.slice(0, 30))}</text>`;
      const sel = o.sel && o.sel.kind === 'line' && o.sel.id === l.id;
      if (sel) s += r(gx - width / 2 - 1.4, y + 10, width + 2.8, 41, 'none', 'var(--accent)', { rx: 2, w: 1 });
      return `<g data-lineg="${esc(l.id)}">${s}</g>`;
    }).join('');
  }

  function terminalsHit(P, o) {
    if (!o.interactive || o.fast) return '';
    const K = C();
    let s = '';
    P.devs.forEach((d) => K.terms(d).forEach((tm) => {
      const on = o.wireStart && o.wireStart.dev === d.id && o.wireStart.term === tm.t;
      s += `<circle cx="${tm.x}" cy="${tm.y}" r="3.4" data-tdev="${esc(d.id)}" data-tpin="${esc(tm.t)}" style="fill:${on ? 'var(--accent)' : 'transparent'};fill-opacity:.5;stroke:${o.tool === 'wire' ? 'var(--accent)' : 'transparent'};stroke-width:0.5;cursor:crosshair"><title>${esc(d.id)} · ${esc(tm.t)}</title></circle>`;
    }));
    P.buses.forEach((b) => { for (let k = 0; k < b.n; k++) { const p = K.busSlot(P, b, k); s += `<circle cx="${p.x}" cy="${p.y}" r="3.2" data-tbus="${esc(b.id)}" data-slot="${k}" style="fill:transparent;stroke:${o.tool === 'wire' ? 'var(--accent)' : 'transparent'};stroke-width:0.5;cursor:crosshair"/>`; } });
    return s;
  }

  /* выноски: рамка с текстом и линия к точке на щите */
  const wrapText = (str, n) => { const out = []; String(str).split(/\n/).forEach((para) => { let cur = ''; para.split(/\s+/).forEach((w) => { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); out.push(cur); }); return out; };
  function notes(P, o) {
    return (P.notes || []).map((n) => {
      const lines = wrapText(n.text || '', 30).slice(0, 6);
      const w = Math.max(22, Math.max(...lines.map((l) => l.length)) * 1.78 + 4), h = lines.length * 4.4 + 3.4;
      const sel = o.sel && o.sel.kind === 'note' && o.sel.id === n.id;
      const bx = Math.max(n.x, Math.min(n.ax, n.x + w)), by = Math.max(n.y, Math.min(n.ay, n.y + h));
      let s2 = `<line x1="${f2(bx)}" y1="${f2(by)}" x2="${f2(n.ax)}" y2="${f2(n.ay)}" style="stroke:#c0392b;stroke-width:0.5"/><circle cx="${f2(n.ax)}" cy="${f2(n.ay)}" r="1.3" style="fill:#c0392b"/>`;
      if (o.interactive) s2 += `<circle cx="${f2(n.ax)}" cy="${f2(n.ay)}" r="3.2" data-nanchor="${esc(n.id)}" style="fill:transparent;cursor:move"><title>Потяни, чтобы показать на другое место</title></circle>`;
      s2 += `<g data-note="${esc(n.id)}" style="cursor:${o.interactive ? 'move' : 'default'}"><rect x="${f2(n.x)}" y="${f2(n.y)}" width="${f2(w)}" height="${f2(h)}" rx="1" style="fill:#fff8c4;stroke:${sel ? 'var(--accent)' : '#b08d00'};stroke-width:${sel ? 0.9 : 0.4}"/>${lines.map((l, i) => `<text x="${f2(n.x + 2)}" y="${f2(n.y + 4.6 + i * 4.4)}" style="${F};font-size:3.3px;fill:#2b2f2c">${esc(l)}</text>`).join('')}</g>`;
      return s2;
    }).join('');
  }

  /* слой поверх щита: место под аппарат, место под шину, рамка выделения, тянущийся провод */
  function overlay(P, o) {
    const K = C();
    const Hd = K.H(P);
    const body = [];
    if (o.ghost) {
      const gh = o.ghost, zh = K.zoneH(gh.row), x = K.G.SD + (K.railOff(gh.row) + gh.x) * K.G.MOD, y = K.railY(gh.row) - zh / 2 + 2;
      body.push(r(x - 0.6, y, gh.w * K.G.MOD + 1.2, zh - 4, gh.ok ? 'rgba(31,136,61,.14)' : 'rgba(209,36,47,.16)', gh.ok ? 'var(--success)' : 'var(--danger)', { rx: 2, w: 1 }));
      if (gh.ok && gh.snap) body.push(`<line x1="${x}" y1="${y - 4}" x2="${x}" y2="${y + zh}" style="stroke:var(--success);stroke-width:0.8;stroke-dasharray:2 2"/>`);
    }
    if (o.busGhost && K.vert(o.busGhost.zone)) { const bg = o.busGhost, gx = bg.zone === 'left' ? K.G.SD / 2 : K.W(P) - K.G.SD / 2; body.push(r(gx - 6.5, K.G.BUSZ + bg.x - 1, 13, bg.w + 2, bg.ok ? 'rgba(31,136,61,.14)' : 'rgba(209,36,47,.16)', bg.ok ? 'var(--success)' : 'var(--danger)', { rx: 2, w: 0.8 })); }
    else if (o.busGhost) { const bg = o.busGhost; body.push(r(K.G.SD + bg.x - 1, (bg.zone === 'top' ? K.G.BUSZ / 2 : Hd - K.G.BUSZ / 2) - 6.5, bg.w + 2, 13, bg.ok ? 'rgba(31,136,61,.14)' : 'rgba(209,36,47,.16)', bg.ok ? 'var(--success)' : 'var(--danger)', { rx: 2, w: 0.8 })); }
    if (o.ruler) {
      const q = o.ruler, L = Math.hypot(q.x2 - q.x1, q.y2 - q.y1), mx = (q.x1 + q.x2) / 2, my = (q.y1 + q.y2) / 2, lab = `${S.fmt(L, 1)} мм`;
      body.push(`<line x1="${f2(q.x1)}" y1="${f2(q.y1)}" x2="${f2(q.x2)}" y2="${f2(q.y2)}" style="stroke:#c0392b;stroke-width:0.7;pointer-events:none"/><circle cx="${f2(q.x1)}" cy="${f2(q.y1)}" r="1.2" style="fill:#c0392b"/><circle cx="${f2(q.x2)}" cy="${f2(q.y2)}" r="1.2" style="fill:#c0392b"/><rect x="${f2(mx - lab.length * 1.05 - 1.5)}" y="${f2(my - 7.5)}" width="${f2(lab.length * 2.1 + 3)}" height="6" rx="1" style="fill:#fff;stroke:#c0392b;stroke-width:0.4;pointer-events:none"/><text x="${f2(mx)}" y="${f2(my - 3.2)}" text-anchor="middle" style="${F};font-size:3.6px;font-weight:700;fill:#c0392b;pointer-events:none">${esc(lab)}</text>`);
    }
    if (o.band) { const b = o.band; body.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" style="fill:var(--accent);fill-opacity:.08;stroke:var(--accent);stroke-width:0.8;stroke-dasharray:3 2;pointer-events:none"/>`); }
    if (o.preview) { const p = o.preview; body.push(`<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" style="stroke:${p.ok === false ? 'var(--danger)' : p.ok ? 'var(--success)' : 'var(--accent)'};stroke-width:1.2;stroke-dasharray:3 2;pointer-events:none"/><circle cx="${p.x1}" cy="${p.y1}" r="3.2" style="fill:var(--accent);fill-opacity:.35;stroke:var(--accent);stroke-width:0.8;pointer-events:none"/>`); }
    return body.join('');
  }

  /* весь щит; o: { sel, interactive, tool, wireStart, ghost } */
  S.edDraw = function (P, o = {}) {
    const K = C();
    K.sync(P);
    const Wd = K.W(P), Hd = K.H(P);
    const dm = K.VIEW(P).dims;
    const span = P.lines.length ? Math.max(Wd, K.glandX(P, P.lines[P.lines.length - 1]) + 11) : Wd;
    const vb = [-14, -48, span + 28 + (dm ? 26 : 0), Hd + 48 + (P.lines.length ? 128 : 30)];
    const parts = S.panelParts(o.fast);
    o = { ...o, parts, marks: [] };
    const body = [enclosure(P, parts), P.buses.map((b) => bus(P, b, o)).join(''), P.devs.map((d) => device(P, d, o)).join(''), P.combs.map((c) => comb(P, c, parts)).join(''), feed(P, o), lines(P, o), P.wires.map((w, i) => wire(P, w, i, o)).join(''), terminalsHit(P, o)];
    body.push(o.marks.join(''), o.marks.selected || '');
    /* ручки на концах выделенного провода: потяни, чтобы перекинуть конец на другую клемму */
    if (o.interactive && !o.fast && o.sel && o.sel.kind === 'wire') {
      const i = P.wires.findIndex((w) => w.id === o.sel.id);
      const pts = i >= 0 && K.route(P, P.wires[i], i);
      if (pts) [['a', pts[0]], ['b', pts[pts.length - 1]]].forEach(([k, q]) => body.push(`<circle cx="${q[0]}" cy="${q[1]}" r="2.6" data-wend="${k}" data-wire="${esc(o.sel.id)}" style="fill:var(--bg, #fff);stroke:var(--accent);stroke-width:1;cursor:move"><title>Потяни конец провода на другую клемму</title></circle>`));
    }
    if (dm) body.push(dims(P));
    body.push(notes(P, o));
    body.push(`<g data-overlay="">${overlay(P, o)}</g>`);
    return { vb, svg: parts.defs() + body.join('') };
  };
  S.edDraw.pathD = pathD;
  S.edDraw.overlay = overlay;
  S.edDraw.wire = wire;
  S.edDraw.bus = (P, b) => bus(P, b, { parts: S.panelParts(true) });
  S.edDraw.device = (P, d, o = {}) => {
    const parts = S.panelParts(o.fast), art = device(P, d, { ...o, parts });
    return parts.defs() + art;
  };
})();
