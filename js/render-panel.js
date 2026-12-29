/* Школа щитовика — отрисовка: лицевые панели аппаратов, монтажная схема щита с проводами,
   однолинейная схема, таблицы. Единицы в монтажной схеме — миллиметры (1 модуль = 18 мм). */
(function () {
  'use strict';
  const S = window.SHK;
  const V = S.svg;
  const M = V.mono;
  const MW = 18, DH = 96;
  const sec = (s) => String(s).replace('.', ',');
  const esc = S.esc;

  /* Общие детали для конструктора и редактора. Все градиенты и винты в одном <defs>
     на чертёж. У превью, основного окна и печатных листов свои id даже на одной странице. */
  let drawing = 0;
  S.panelParts = function (fast = false) {
    const prefix = 'shk-part-' + (++drawing) + '-';
    const shades = {
      frame: ['#ffffff', '#d2dbe1', '#a8b5bc', '#eff3f5'],
      back: ['#c5ced4', '#e1e7eb', '#d6dfe4'],
      rail: ['#fbfdff', '#a8b1b8', '#51606d', '#9ca7b1', '#d6dfe5', '#bac4cb', '#78848e', '#e5ecef', '#88939c'],
      shell: ['#fcfcf9', '#d5dade', '#f7f8f6', '#d7dee1', '#bbc3c9'],
      face: ['#ffffff', '#fafbf9', '#e6eaec'],
      alloy: ['#657078', '#edf2f3', '#a8b3bb', '#f9fcff', '#7b8590'],
      brass: ['#9d692c', '#ffe1a0', '#cca453', '#edcc83', '#9c7139'],
      black: ['#77858f', '#414d58', '#28303a', '#11161b'],
      red: ['#fb8167', '#d64836', '#ae3023', '#6b201b'],
      blue: ['#76acf0', '#3477bb', '#225891', '#173b60'],
      amber: ['#fff0a1', '#f7c74d', '#dba02f', '#865311'],
      glass: ['#4c6469', '#223b41', '#142427']
    };
    const used = new Set();
    function paint(key, horizontal = false) {
      if (fast) return shades[key][Math.floor(shades[key].length / 2)];
      const name = key + (horizontal ? 'X' : '');
      used.add(name);
      return `url(#${prefix}${name})`;
    }
    function defs() {
      if (fast) return '';
      const stud = used.has('stud') ? `<g id="${prefix}stud">
        <circle r="3.85" fill="#bcc5c9" stroke="#fefefe" stroke-width=".38"/>
        <circle r="3.3" fill="#404950" stroke="#fefefe" stroke-width=".34"/>
        <circle r="2.66" fill="${paint('alloy')}" stroke="#131d24" stroke-width=".32"/>
        <path d="M-1.98 -1.14L1.98 1.14M.82 -1.42L-.82 1.42" fill="none" stroke="#303b44" stroke-width=".76"/>
      </g>` : '';
      const grad = Array.from(used).filter(k => k !== 'stud').map(k => {
        const hor = k.endsWith('X'), stops = shades[hor ? k.slice(0, -1) : k];
        return `<linearGradient id="${prefix}${k}" x2="${hor ? 1 : 0}" y2="${hor ? 0 : 1}">${stops.map((color, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
      }).join('');
      return `<defs>${grad}${stud}</defs>`;
    }
    function screw(x, y, scale = 1) {
      if (fast) return V.ci(x, y, 2.8 * scale, { s: null, f: '#696f75' });
      used.add('stud');
      return `<use href="#${prefix}stud" transform="translate(${x} ${y}) scale(${scale})"/>`;
    }
    function rail(x, cy, width) {
      const out = [V.rc(x, cy - 17.5, width, 35, { s: '#727e8b', f: paint('rail'), w: .5 })];
      if (!fast) {
        for (const dir of [-1, 1]) {
          out.push(V.ln(x, cy + 14 * dir, x + width, cy + 14 * dir, { s: '#616c78', w: .75 }),
            V.ln(x, cy + 15.5 * dir, x + width, cy + 15.5 * dir, { s: '#f6f7fa', w: .72 }));
        }
      }
      for (let i = 6; i + 11 < width; i += 25) out.push(V.rc(x + i, cy - 2.8, 11, 5.6, { s: '#6e7880', f: '#717d87', rx: 2.8, w: .3 }),
        V.rc(x + i + .4, cy - 1.7, 10.2, 4.65, { s: null, f: 'var(--enc)', rx: 2.3 }));
      return out.join('');
    }
    function shell(x, y, w, h, poles, edge = '#8b959c') {
      const body = V.rc(x, y, w, h, { s: edge, f: paint('shell'), rx: 1.65, w: .54 });
      if (fast) return body;
      const out = [body, V.rc(x + .65, y + .55, w - 1.3, h - 1.6, { s: '#ffffff', w: .43, rx: 1.1 })];
      for (let i = 1; i < poles; i++) {
        const at = x + w * i / poles;
        out.push(V.ln(at, y + .8, at, y + h - .8, { s: '#adb5ba', w: .46 }));
      }
      if (w>=13 && h>=60) {
        for(const y0 of [y+1.4,y+h-12.4]) {
          for(const pos of [x+1.2,x+w-2.7]){
            out.push(V.rc(pos,y0,1.45,11,{s:null,f:'#89949b',rx:.54,o:.63}),
              V.ln(pos+.38,y0+.65,pos+.38,y0+10.2,{s:'#465661',w:.4}));
          }
        }
        // Скошенные уступы корпуса и нижняя защёлка.
        out.push(V.rc(x+1.1,y+13,w-2.2,3.8,{s:null,f:paint('frame'),rx:.45}),
          V.rc(x+1.1,y+h-16.5,w-2.2,3.6,{s:null,f:paint('back'),rx:.45}),
          V.rc(x+w/2-3.1,y+h-.75,6.2,1.22,{s:'#525c66',w:.24,f:paint('alloy'),rx:.36}));
      }
      out.push(V.pa(`M${x + .8} ${y + h - .8}h${w - 1.6}`, { s: '#727d86', w: .8 }));
      return out.join('');
    }
    function face(x, y, w, h) {
      return (fast ? '' : V.rc(x + .2, y + .9, w, h + .55, { s: null, f: '#1e3347', o: .21, rx: 1.1 })) +
        V.rc(x, y, w, h, { s: '#aab4ba', f: paint('face'), w: .4, rx: 1 });
    }
    // Цельная рукоятка на связанных полюсах. Декоративное положение, состояние сети не моделируется.
    function handle(cx, cy, w, n, color, test) {
      const count = Math.max(1, Math.min(n || 1, Math.floor(w / 13)));
      const span = w - (test && w >= 25 ? 10 : 0);
      const left = cx - w / 2;
      const step = span / count;
      const cap = Math.min(10, step * .56);
      const start = left + (step - cap) / 2;
      const width = (count - 1) * step + cap;
      const g = [];
      for (let k = 0; k < count; k++) {
        const x = start + step * k;
        g.push(V.rc(x - .5, cy - 7.6, cap + 1, 14.7, { s: '#687078', w: .4, f: '#38404a', rx: 1.8 }),
          V.rc(x + .32, cy - 6.85, cap - .64, 13.2, { s: null, f: paint('black'), rx: 1.3 }));
      }
      if (!fast && w>12) g.push(V.rc(start-.45,cy+1.75,width+1.25,7.15,{s:null,f:'#0d1b25',o:.34,rx:1.28}));
      g.push('<g class="lever">');
      g.push(V.rc(start - .5, cy + .1, width + 1, 7.7, { s: '#22292e', w: .35, f: paint(color), rx: 1 }));
      if(!fast) g.push(V.rc(start+.22,cy+.32,width-.44,.6,{s:null,f:'#fff',o:.48,rx:.24}),
        V.tx(start+width/2,cy+6.65,'O',{size:2.7,wt:700,f:'#fff',a:'middle'}));
      if (!fast) g.push(V.pa(`M${start + .35} ${cy + 1.25}h${width - .7}m0 1.22h-${width - .7}m0 1.24h${width - .7}`, { s: '#ffffff', o: .46, w: .44 }));
      g.push('</g>');
      if (w >= 12) {
        g.push(V.tx(left + 1.55, cy - 4.2, 'I', { a: 'middle', size: 2.5, wt: 700, f: '#394750' }),
          V.tx(left + 1.55, cy + 6.4, 'O', { a: 'middle', size: 2.35, wt: 700, f: '#394750' }));
      }
      if (test) {
        const tx = cx + w / 2 - (w >= 25 ? 5.8 : 3.3), ty = cy - (w >= 25 ? 1 : 9.84);
        if(!fast)g.push(V.ci(tx,ty+.24,3.46,{s:'#fafbf9',w:.35,f:'#515f69'}));
        g.push(V.ci(tx, ty, 2.85, { s: '#6f562f', w: .38, f: paint('amber') }),
          V.tx(tx, ty + 1.1, 'T', { a: 'middle', size: 3, wt: 700, f: '#1b2529' }));
      }
      return g.join('');
    }
    function accessory(type, cx, cy, w) {
      const g = [], R = Math.min(w * .39, 13.5);
      if (type === 'sock') {
        g.push(V.ci(cx, cy, R, { s: '#79848b', f: paint('alloy'), w: .7 }),
          V.ci(cx, cy + .4, R * .87, { s: '#97a1a5', f: '#e8ebea', w: .4 }));
        for (const dir of [-1, 1]) g.push(V.ci(cx + dir * R * .45, cy, R * .14, { s: '#9da9b0', f: '#283039', w: .5 }),
          V.rc(cx - R * .17, cy + (dir < 0 ? -.93 : .63) * R, R * .34, R * .3, { s: '#86785b', f: paint('brass'), w: .35, rx: .6 }));
      } else if (type === 'ind') {
        g.push(V.ci(cx, cy, R, { s: '#718085', f: paint('alloy'), w: .6 }),
          V.ci(cx, cy, R * .81, { s: '#135339', w: .5, f: '#318d61' }),
          V.el(cx - .12 * R, cy - .35 * R, R * .46, R * .18, { f: '#a2f5c2', o: .62, w: 0 }));
      } else if (type === 'bell') {
        for (let i = -3; i <= 3; i++) g.push(V.rc(cx - w * .32, cy + 2.4 * i, w * .64, 1.3, { s: null, f: '#4b5960', rx: .65 }));
      } else if (type === 'fuse') {
        g.push(V.rc(cx - w * .36, cy - 11, w * .72, 22, { s: '#626b73', w: .65, f: paint('shell'), rx: 1 }),
          V.rc(cx - w * .29, cy - 9, w * .58, 4, { s: null, f: paint('black'), rx: 1 }),
          V.ln(cx, cy - 3, cx, cy + 9, { s: '#555b62', w: .45 }),
          V.rc(cx - 1.2, cy, 2.4, 6, { s: '#555b62', w: .5 }));
      }
      return g.join('');
    }
    return { paint, defs, screw, shell, face, rail, handle, accessory };
  };

  /* Статичные подсветки без размытия. Маркировку PE оставляем видимой при любом масштабе. */
  S.panelCable = function (path, col, width, pe, pen = false) {
    const common = { w: width, s: col };
    return V.pa(path, { s: '#23303b', w: width + .85, o: .44 }) + V.pa(path, common) +
      (pe ? V.pa(path, { s: 'var(--w-pey)', w: width * .81, d: '3 4' }) : '') +
      (pen ? V.pa(path, { s: 'var(--w-n)', w: width * .72, d: '.8 10' }) : '') +
      `<path transform="translate(${-width * .17} ${-width * .17})" d="${path}" style="stroke:#fff;stroke-width:${width * .23};opacity:.29;fill:none;stroke-linejoin:round;pointer-events:none"/>`;
  };


  /* ---------- лицевая панель аппарата ---------- */
  S.devFace = function (d, x, y, o = {}) {
    const w = (d.w || 1) * MW, cx = x + w / 2;
    const type = d.type, P = o.parts || S.panelParts();
    if (type === 'meter' && d.mount === 'panel') return '';
    const T = S.engine.TERMS(d);
    const test = type === 'rcbo' || type === 'rcd';
    const breaker = test || type === 'mcb' || type === 'sw';
    const count = ['mcb', 'sw'].includes(type) ? d.poles || 1 : 1;
    const g = [P.shell(x + .35, y, w - .7, DH, count), P.face(x + 1, y + 17, w - 2, 62)];
    const ink = '#182936', gray = '#485964';
    const label = (name, dy, size, f = ink, wt = 700, width = w - 3) => {
      if (!name) return;
      const fs = Math.min(size, width / (String(name).length * .63));
      g.push(V.tx(cx, y + dy, esc(String(name)), { a: 'middle', size: fs, fam: M, f, wt }));
    };
    [T.top, T.bot].forEach((side, j) => side.forEach((name, i) => {
      if (!name) return;
      const tx = x + (i + .5) * w / side.length;
      const caption = name.replace(/in|out.*|>/gi, '');
      g.push(P.screw(tx, y + (j ? DH - 8 : 8), Math.min(1.17, w / side.length / 7.3)));
      if (w / side.length >= 7) g.push(V.tx(tx, y + (j ? DH - 13.2 : 15.4), esc(caption), { a: 'middle', size: 3.2, fam: M, f: gray, wt: 700 }));
    }));
    const id = d.id || '';
    label(id, 25.8, 6.4, gray, 600);
    const head = id ? 36.3 : 31.7;
    const amps = d.In ? d.In + ' А' : '';
    if (breaker) {
      const main = type === 'mcb' || type === 'rcbo' ? (d.curve || 'C') + (d.In || '') : amps || d.rating;
      const stripe = type==='sw'?'#ad4437':test?'#2371ae':'#354d65';
      g.push(V.rc(x+1.4,y+17.6,w-2.8,1.55,{s:null,f:stripe,rx:.3}));
      label(main, head, 8.6);
      if(!test && w>=16) {
        // Условное обозначение механизма и отдельное поле полюсности.
        for(let i=0;i<count;i++){
          const mid=x+(i+.5)*w/count;
          g.push(V.pa(`M${mid} ${y+64}v1.95m0 4.55v2.05m0-2.05l-2.35-4.3`,{s:'#415564',w:.54}),
            V.ci(mid,y+65.95,.49,{s:'#415564',w:.38,f:'#fff'}),V.ci(mid,y+70.5,.49,{s:'#415564',w:.38,f:'#fff'}));
        }
      }
      g.push(P.handle(cx, y + 52.3, w - 2, count, type === 'sw' ? 'red' : test ? 'blue' : 'black', test));
      if (test) {
        label(d.ma ? d.ma + ' мА' : d.sub, 69, 5.2);
        label([d.rt, d.sel ? 'S' : '', d.sub === 'AFDD' ? 'AFDD' : ''].filter(Boolean).join(' '), 75, 4.2, gray);
      } else if (d.poles) label(d.poles + 'P', 77, 3.5, gray);
    } else if (type === 'rn' || type === 'meter') {
      const rn = type === 'rn';
      label(rn ? 'РН' : d.rating || 'kWh', head, 6.5);
      g.push(V.rc(x + 3, y + 40, w - 6, 16, { s: '#5e6f73', f: rn ? P.paint('glass') : '#c9d5bd', rx: 1.65, w: .9 }));
      label(rn ? '230' : '00123,4', 51.4, 9.2, rn ? '#9aefbc' : '#20362c', 600, w - 8);
      if (rn) {
        for (const dir of [-1, 1]) g.push(V.ci(cx + dir * 6, y + 62, 2.64, { s: '#74808c', f: P.paint('alloy'), w: .5 }));
        for(const dir of [-1,1])g.push(V.tx(cx+dir*6,y+63.2,dir===-1?'−':'+',{a:'middle',size:3.7,f:ink,wt:700}));
        label(amps || d.sub, 74, 5.6, gray);
      } else {
        g.push(V.ci(x + w - 9, y + 64, 1.8, { s: '#8e392d', f: P.paint('red'), w: .4 }));
        label(d.poles === 3 ? '3~' : '1~', 71, 5.2, gray);
      }
    } else if (type === 'spd') {
      label('УЗИП', head, 6.5);
      for (let i = 0; i < d.w; i++) {
        const at = x + i * MW;
        g.push(P.face(at + 1.9, y + 40, 14.2, 20.5),
          V.rc(at + 5.3, y + 44, 7.4, 4.8, { s: '#365e50', f: '#43935f', rx: .65, w: .55 }),
          V.pa(`M${at + 10} ${y + 51}l-2.5 3.2h3l-2.5 3.2`, { s: gray, w: .9 }));
      }
      label(d.cls, 70, 5.7);
      label(d.sub, 76, 4.2, gray);
    } else if (type === 'xt' || type === 'nbus' || type === 'term' || type === 'cross') {
      label(d.rating || 'XT', head, 7);
      if(w>12)g.push(V.rc(x+2.35,y+40,w-4.7,34,{s:'#526b80',w:.42,f:'#427290',o:.14,rx:1}));
      const bars = type === 'xt' ? T.top.map(n => n.replace(/in$/, '')) : [type === 'nbus' ? 'N' : ''];
      bars.forEach((b, i) => {
        const yy = y + 43 + i * 7.6;
        g.push(V.rc(x + 4, yy, w - 8, 6.2, { s: '#695329', f: P.paint('brass'), rx: 1, w: .45 }),
          V.rc(x + 4, yy, 3.5, 6.2, { s: null, f: V.wc[b] || gray, rx: .6 }));
        for (let xx = x + 12; xx < x + w - 7; xx += 8) g.push(P.screw(xx, yy + 3.1, .71));
      });
    } else {
      label(d.rating || (type === 'contactor' ? 'KM' : ''), head, 6.4);
      if (type === 'timer') {
        const rad = Math.min(10, w * .36);
        g.push(V.ci(cx, y + 53, rad, { s: gray, f: P.paint('face'), w: .8 }),
          V.ln(cx, y + 53, cx + rad * .56, y + 53 - rad * .58, { s: ink, w: 1.05 }));
      } else if (type === 'contactor') {
        g.push(V.rc(cx - 4.6, y + 44, 9.2, 10.4, { s: gray, f: P.paint('black'), rx: .75, w: .5 }));
      } else g.push(P.accessory(type, cx, y + 52.5, w - 2));
      label(d.sub, 74, 5.3, gray);
    }
    if (d.line) g.push(`<g class="load-mark" style="pointer-events:none">
      <rect x="${x + 1.4}" y="${y + 17.7}" width="${w - 2.8}" height="60.6" rx="1" stroke="#1b769c" stroke-width="1" fill="#389ac2" fill-opacity=".08"/>
      <path d="M${cx - 3.5} ${y + 38.6}h7" stroke="#176691" stroke-width="1.7" stroke-linecap="round"/>
    </g>`);
    const desc = [id, d.line && d.line.name || d.label, d.curve, amps, d.ma ? d.ma + ' мА' : ''].filter(Boolean).join(' ');
    return (o.parts ? '' : P.defs()) + `<g class="dev" data-dev="${esc(id)}">${g.join('')}<title>${esc(desc || d.rating || '')}</title></g>`;
  };

  // отдельный аппарат для карточки справочника
  S.devCard = function (face) {
    const d = Object.assign({ w: face.w || (face.type === 'rcbo1' ? 1 : face.type === 'rcbo' ? 2 : face.type === 'meter1' ? 6 : face.type === 'meter3' ? 8 : face.poles || 1) }, face);
    if (d.type === 'rcbo1') { d.type = 'rcbo'; d.compact = true; d.w = 1; }
    if (d.type === 'meter1') { d.type = 'meter'; d.poles = 1; d.w = 6; d.mount = 'din'; }
    if (d.type === 'meter3') { d.type = 'meter'; d.poles = 3; d.w = 8; d.mount = 'din'; }
    if (d.type === 'rn') d.w = 2;
    if (d.type === 'spd') d.w = d.poles || 2;
    if (d.type === 'contactor') d.w = d.poles || 2;
    if (d.type === 'rcd') d.w = d.poles === 4 ? 4 : 2;
    if (d.type === 'rcbo' && !d.compact) d.w = 2;
    if (d.type === 'sw') d.w = d.poles || 2;
    if (d.type === 'mcb') d.w = d.poles || 1;
    if (typeof d.rating === 'string' && /^[BCD]\d+$/.test(d.rating)) { d.curve = d.rating[0]; d.In = d.rating.slice(1); }
    else if (d.rating && /А$/.test(d.rating)) d.In = parseInt(d.rating, 10);
    if (d.sub && /мА/.test(d.sub)) d.ma = parseInt(d.sub, 10);
    if (d.type === 'spd') d.cls = d.rating;
    d.id = '';
    const wpx = d.w * MW;
    const pad = 14, P = S.panelParts();
    const art = P.rail(4, 54, wpx + pad * 2 - 8) + S.devFace(d, pad, 6, { parts: P });
    return V.svg(wpx + pad * 2, DH + 12, P.defs() + art, { width: Math.min(260, (wpx + pad * 2) * 2.1), height: 194, label: 'Внешний вид аппарата' });
  };

  /* ---------- монтажная схема щита ---------- */
  S.renderPanel = function (R, opts) {
    opts = opts || {};
    const W = R.layout.W, rails = R.layout.rails;
    const GL = 54, GR = 54;
    const CH = 62, CH0 = 56;
    const meterBand = R.layout.meterPanel ? 190 : 0;
    const railLen = W * MW;
    const yTop = (r) => meterBand + CH0 + r * (DH + CH);
    const lastBot = yTop(rails - 1) + DH;
    const busY0 = lastBot + CH + 10;
    const nBuses = R.buses.filter((b) => b.kind === 'N');
    const busW = (b) => Math.max(40, (b.terms.length + 2) * 7);
    // ряды шин N
    const rowsN = [];
    let rowX = GL, row = [];
    nBuses.forEach((b) => { const w = busW(b); if (rowX + w > GL + railLen && row.length) { rowsN.push(row); row = []; rowX = GL; } row.push({ b, x: rowX, w }); rowX += w + 9 + b.id.length * 4.48; });
    if (row.length) rowsN.push(row);
    const busPos = {};
    rowsN.forEach((rw, i) => rw.forEach((it) => { busPos[it.b.id] = { x: it.x, y: busY0 + i * 30, w: it.w }; }));
    const peB = R.buses.find((b) => b.kind === 'PE');
    const peY = busY0 + rowsN.length * 30 + 6;
    busPos.PE = { x: GL, y: peY, w: Math.max(busW(peB), Math.min(railLen, busW(peB))) };
    if (busPos.PE.w > railLen) busPos.PE.w = railLen;
    const EW = GL + railLen + GR;
    const EH = peY + 46;
    const devs = R.devices;
    const devById = {};
    devs.forEach((d) => { devById[d.id] = d; });
    const meterBox = R.layout.meterPanel ? { x: GL + 10, y: 18, w: Math.min(railLen - 20, 190), h: 150 } : null;
    // координаты клемм
    const termPos = (end) => {
      if (end.bus) {
        const bp = busPos[end.bus];
        const b = R.buses.find((x) => x.id === end.bus);
        const n = b.terms.length;
        const step = Math.min(7, (bp.w - 10) / Math.max(1, n));
        return { x: bp.x + 6 + (end.slot + 0.5) * step, y: bp.y, side: 'top', ch: rails };
      }
      if (end.dev) {
        const d = devById[end.dev];
        const T = S.engine.TERMS(d);
        if (d.type === 'meter' && d.mount === 'panel') {
          const i = T.bot.indexOf(end.term);
          const n = T.bot.length;
          return { x: meterBox.x + 14 + (i + 0.5) * ((meterBox.w - 28) / n), y: meterBox.y + meterBox.h - 8, side: 'bot', ch: 0 };
        }
        const x0 = GL + d.x * MW, wpx = d.w * MW;
        let i = T.top.indexOf(end.term);
        if (i >= 0) return { x: x0 + (i + 0.5) * (wpx / T.top.length), y: yTop(d.rail) + 8, side: 'top', ch: d.rail };
        i = T.bot.indexOf(end.term);
        if (i >= 0) return { x: x0 + (i + 0.5) * (wpx / T.bot.length), y: yTop(d.rail) + DH - 8, side: 'bot', ch: d.rail + 1 };
        return { x: x0 + wpx / 2, y: yTop(d.rail) + 8, side: 'top', ch: d.rail };
      }
      return null;
    };
    // каналы и дорожки
    const chTop = (c) => c === 0 ? meterBand + 4 : yTop(c - 1) + DH + 4;
    const chBot = (c) => c === 0 ? yTop(0) - 14 : c === rails ? busY0 - 8 : yTop(c) - 14;
    const laneN = {};
    const lane = (c) => {
      const k = laneN[c] = (laneN[c] || 0) + 1;
      const start = chTop(c) + (c ? 18 : 3);
      return start + k * 3.4 % Math.max(10, chBot(c) - start);
    };
    let gl = 0, gr = 0;
    const gutter = (side) => side === 'L' ? GL - 6 - ((gl++ * 3.4) % (GL - 12)) : GL + railLen + 6 + ((gr++ * 3.4) % (GR - 12));
    const route = (a, b) => {
      if (a.ch === b.ch) { const y = lane(a.ch); return [[a.x, a.y], [a.x, y], [b.x, y], [b.x, b.y]]; }
      const side = (a.x + b.x) / 2 < GL + railLen / 2 ? 'L' : 'R';
      const gx = gutter(side), ya = lane(a.ch), yb = lane(b.ch);
      return [[a.x, a.y], [a.x, ya], [gx, ya], [gx, yb], [b.x, yb], [b.x, b.y]];
    };
    // вход кабеля
    let extK = 0;
    const extIn = (cond) => { const x = 10 + (extK++) * 5; return { x, y: 0, side: 'ext', ch: 0 }; };
    const g = [], parts = S.panelParts();
    // Габариты и клеммы задаёт расчёт. Рейка центрирована по лицевым панелям.
    g.push(V.rc(1, 1, EW - 2, EH - 2, { s: 'var(--enc-line)', f: parts.paint('frame'), rx: 8, w: 1.4 }),
      V.rc(6, 6, EW - 12, EH - 12, { s: 'var(--enc-line)', f: 'var(--enc)', rx: 4, w: .95 }));
    for(const x of [12,EW-12])for(const y of [14,EH-14])g.push(parts.screw(x,y,1.02));
    for(let i=0;i<rails;i++){
      const rowY=yTop(i)+DH/2;
      for(const x of [GL-9, GL+railLen+2]){
        g.push(V.rc(x,rowY-21,7,42,{s:'#82909b',f:parts.paint('alloy',true),rx:1.25,w:.45}));
      }
      g.push(V.tx(EW-12,rowY+3,String(i+1),{size:7,wt:650,a:'middle',f:'#516775'}));
    }
    for (let r = 0; r < rails; r++) g.push(parts.rail(GL - 8, yTop(r) + DH / 2, railLen + 16));
    if (meterBox) {
      const m = R.layout.meterPanel;
      const T = S.engine.TERMS(m);
      g.push(`<g class="dev" data-dev="${m.id}">` + V.rc(meterBox.x, meterBox.y, meterBox.w, meterBox.h, { s: '#8E968F', f: '#F4F5F2', rx: 6, w: 1.2 }) + V.rc(meterBox.x + 16, meterBox.y + 14, meterBox.w - 32, 30, { s: '#2b3a31', f: '#cfe3c9', rx: 3 }) + V.tx(meterBox.x + meterBox.w / 2, meterBox.y + 34, '012345,67', { a: 'middle', size: 14, fam: M, f: '#1d2a1d' }) + V.tx(meterBox.x + meterBox.w / 2, meterBox.y + 64, `${m.id} · счётчик ${m.poles === 3 ? '3ф' : '1ф'}`, { a: 'middle', size: 9, fam: M, f: '#333', wt: 700 }) + V.rc(meterBox.x + 8, meterBox.y + meterBox.h - 22, meterBox.w - 16, 22, { s: '#888', f: '#e5e6e1', rx: 2 }) + T.bot.map((t, i) => { const x = meterBox.x + 14 + (i + 0.5) * ((meterBox.w - 28) / T.bot.length); return V.ci(x, meterBox.y + meterBox.h - 8, 3, { s: '#666', f: '#ccc', w: 0.8 }) + V.tx(x, meterBox.y + meterBox.h - 16, t, { a: 'middle', size: 5.5, fam: M, f: '#333' }); }).join('') + '</g>');
    }
    // Отбрасываемая тень не участвует в выборе и перетаскивании.
    devs.filter(d=>d.rail!=null && d.w).forEach(d=>g.push(V.rc(GL+d.x*MW+1.15,yTop(d.rail)+2.4,d.w*MW, DH+1,{f:'#243946',s:null,rx:2.3,o:.20})));
    // аппараты
    devs.forEach((d) => { if (!(d.type === 'meter' && d.mount === 'panel')) g.push(S.devFace(d, GL + d.x * MW, yTop(d.rail), { parts })); });
    // гребёнки
    (R.combs || []).forEach((c) => {
      const ds = c.devs.map((id) => devById[id]);
      const first = ds[0], last = ds[ds.length - 1];
      const y = yTop(first.rail) - 4;
      const x1 = GL + first.x * MW + 2, x2 = GL + (last.x + last.w) * MW - 2;
      const parts = [];
      c.conds.forEach((cd, k) => parts.push(V.rc(x1, y - 5 - k * 3, x2 - x1, 2.6, { s: null, f: V.wc[cd] || 'var(--w-l1)', rx: 1 })));
      ds.forEach((d, i) => {
        if (d.poles === 3) {
          ['L1', 'L2', 'L3'].forEach((p) => {
            const k = Math.max(0, c.conds.indexOf(p));
            const tp = termPos({ dev: d.id, term: p });
            parts.push(V.ln(tp.x, y - 5 - k * 3 + 1, tp.x, tp.y - 2, { s: V.wc[p], w: 2.2, lc: 'butt' }));
          });
          return;
        }
        const cd = c.conds[i % c.conds.length];
        const k = i % c.conds.length;
        const tp = termPos({ dev: d.id, term: 'L' });
        parts.push(V.ln(tp.x, y - 5 - k * 3 + 1, tp.x, tp.y - 2, { s: V.wc[cd] || 'var(--w-l1)', w: 2.2, lc: 'butt' }));
      });
      g.push(`<g class="comb" data-comb="${c.id}">${parts.join('')}</g>`);
    });
    // шины
    R.buses.forEach((b) => {
      const p = busPos[b.id];
      const col = b.kind === 'PE' ? 'var(--w-pe)' : 'var(--w-n)';
      const n = b.terms.length;
      const step = Math.min(7, (p.w - 10) / Math.max(1, n));
      let s = V.rc(p.x, p.y, p.w, 8, { s: '#81643c', f: parts.paint('brass'), rx: 1.4, w: .55 });
      for (const x of [p.x - .5, p.x + p.w - 3.2]) s += V.rc(x, p.y - 1.3, 3.7, 10.6, { s: null, f: col, rx: .7 });
      for (let i = 0; i < n; i++) s += parts.screw(p.x + 6 + (i + .5) * step, p.y + 4, Math.min(.81, step / 7.3));
      s += V.tx(p.x + p.w + 4, p.y + 7, esc(b.id), { size: 7, fam: M, wt: 700, f: 'var(--ink)' });
      g.push(`<g class="bus" data-bus="${esc(b.id)}">${s}</g>`);
    });
    // провода
    const wireEls = [];
    const stubs = [];
    // Закругляем только сгибы, координаты концов остаются на клеммах.
    const wirePath = (pts) => {
      const pair = ([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
      let d = 'M' + pair(pts[0]);
      for (let i = 1; i < pts.length - 1; i++) {
        const [x, y] = pts[i], prev = pts[i - 1], next = pts[i + 1];
        const radius = Math.min(5, Math.hypot(x - prev[0], y - prev[1]) / 2, Math.hypot(x - next[0], y - next[1]) / 2);
        const corner = ([a, b]) => pair([x + Math.sign(a - x) * radius, y + Math.sign(b - y) * radius]);
        d += `L${corner(prev)}Q${pair(pts[i])} ${corner(next)}`;
      }
      return d + 'L' + pair(pts[pts.length - 1]);
    };
    R.wires.forEach((w) => {
      let a = w.from.ext ? null : termPos(w.from);
      let b = w.to.ext ? null : termPos(w.to);
      let pts;
      if (w.from.ext === 'input') {
        const e = extIn(w.cond);
        if (w.to.bus === 'PE') {
          // Зайти сбоку в зону PE, чтобы зелёно-жёлтая жила не маскировала зажим N.
          const gx = GL / 2;
          pts = [[e.x, e.y], [e.x, 6], [gx, 6], [gx, b.y - 9], [b.x, b.y - 9], [b.x, b.y]];
        } else if (b.ch === rails) { const gx = gutter('L'); const yb = lane(rails); pts = [[e.x, 0], [e.x, chTop(0) - 2], [gx, chTop(0) - 2], [gx, yb], [b.x, yb], [b.x, b.y]]; }
        else if (b.side === 'top' && b.ch === 0) { const y = lane(0); pts = [[e.x, 0], [e.x, y], [b.x, y], [b.x, b.y]]; }
        else { const gx = gutter('L'); const y = lane(b.ch); pts = [[e.x, 0], [e.x, chTop(0) - 2], [gx, chTop(0) - 2], [gx, y], [b.x, y], [b.x, b.y]]; }
      } else if (w.from.ext === 'ground') {
        pts = [[GL / 2, EH], [GL / 2, b.y + 18], [b.x, b.y + 18], [b.x, b.y + 8]];
      } else if (w.to.ext === 'line') {
        // отходящий кабель: короткий хвост вниз
        const len = 16;
        if (a.side === 'bot') pts = [[a.x, a.y], [a.x, a.y + len]];
        else pts = [[a.x, a.y + 8], [a.x, a.y + 8 + len]];
        stubs.push({ w, x: pts[1][0], y: pts[1][1] });
      } else if (w.from.bus === 'PE' || w.to.bus === 'PE') {
        const pe = w.from.bus === 'PE' ? a : b, other = pe === a ? b : a;
        const gx = GL * .62, ly = other.ch === rails ? other.y - 9 : lane(other.ch);
        pts = [[pe.x, pe.y], [pe.x, pe.y - 9], [gx, pe.y - 9], [gx, ly], [other.x, ly], [other.x, other.y]];
        if (pe === b) pts.reverse();
      } else {
        pts = route(a, b);
      }
      const sleeves=[];
      for(const end of [a,b]){
        if(!end || !['top','bot'].includes(end.side) || (end.ch===rails && end.side==='top')) continue;
        const top=end.side==='top', y=end.y+(top?-11:5);
        sleeves.push(V.rc(end.x-1.62,y,3.24,6.1,{s:'#46515b',f:parts.paint('alloy',true),rx:.67,w:.24}),
          V.rc(end.x-1.94,y+(top?0:3.1),3.88,3.1,{s:'#404e5d',f:V.wc[w.cond]||'#525961',w:.32,rx:.45}));
      }
      wireEls.push(`<g class="wire" data-w="${esc(w.id)}"><title>${esc(w.text || w.cond)} · ${sec(w.mm2)} мм²</title>${S.panelCable(wirePath(pts), V.wc[w.cond] || '#525961', Math.max(1.4, Math.min(3.2, Math.sqrt(w.mm2) * .95)), w.cond === 'PE' || w.cond === 'PEN', w.cond === 'PEN')}${sleeves.join('')}</g>`);
    });
    stubs.forEach((s) => wireEls.push(`<g class="wire" data-w="${s.w.id}"><text x="${s.x}" y="${s.y + 7}" text-anchor="middle" style="font-size:5.6px;font-family:${M};fill:var(--ink-2);font-weight:700">${esc(s.w.cable)}</text></g>`));
    g.push(wireEls.join(''));
    // подписи кабеля ввода
    g.push(V.tx(10, -4 + 12, '', {}));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -14 ${EW + 4} ${EH + 16}" width="${EW + 4}" height="${EH + 16}" role="img" aria-label="Монтажная схема щита" class="panel-svg" data-left="${GL}" data-top="${yTop(0)}" data-pitch="${DH + CH}" data-unit="${MW}" data-height="${DH}" style="font-family:var(--font-body)"><style>.panel-svg .load-mark{visibility:hidden}.panel-svg .dev.loaded .load-mark{visibility:visible}</style>${parts.defs()}${V.tx(8, -4, 'ввод ↓', { size: 7, fam: M, f: 'var(--ink-2)' })}${g.join('')}</svg>`;
  };
  S.panelHighlight = function (root, hl) {
    const svg = root.querySelector('.panel-svg');
    if (!svg) return;
    const on = !!hl;
    const set = (sel, attr, ids) => svg.querySelectorAll(sel).forEach((el) => {
      const id = el.getAttribute(attr);
      const hit = !!(ids && ids.includes(id));
      el.classList.toggle('dim', !!(on && !hit));
      el.classList.toggle('glow', !!(on && hit));
    });
    set('.wire', 'data-w', hl && hl.wires);
    set('.dev', 'data-dev', hl && hl.devs);
    set('.bus', 'data-bus', hl && hl.buses);
    set('.comb', 'data-comb', hl && hl.combs);
  };

  /* ---------- однолинейная схема ---------- */
  S.renderSingleLine = function (R) {
    const cfg = R.cfg;
    const three = R.three;
    const CW = 58, LW = 112, X0 = LW + 30;
    const cols = [];
    const forb = R.lines.filter((l) => l.how === 'forbid');
    forb.forEach((l) => cols.push({ l, kind: 'mcb', node: 'A' }));
    R.units.forEach((u) => {
      if (u.type === 'grp') u.lines.forEach((l, i) => cols.push({ l, kind: 'mcb', node: 'B', grp: u, first: i === 0, last: i === u.lines.length - 1 }));
      else if (u.type === 'grp4') cols.push({ l: u.lines[0], kind: 'grp4', node: 'B', u });
      else u.lines.forEach((l) => cols.push({ l, kind: u.type === 'rcbo' ? 'rcbo' : 'mcb', node: 'B' }));
    });
    const nCols = Math.max(cols.length, 1);
    const Wd = X0 + nCols * CW + 30;
    const g = [];
    const inp = R.devices.find((d) => d.role === 'input');
    const meter = R.devices.find((d) => d.role === 'meter');
    const spd = R.devices.find((d) => d.role === 'spd');
    const fire = R.devices.find((d) => d.role === 'fire');
    const rns = R.devices.filter((d) => d.role === 'rn');
    const feedX = X0 - 6;
    let y = 46;
    const sysTxt = { 'TN-C>S': 'TN-C → TN-C-S', 'TN-C-S': 'TN-C-S', 'TN-S': 'TN-S', TT: 'TT', 'TN-C': 'TN-C' }[cfg.earthing];
    g.push(V.tx(12, 18, esc(cfg.name || 'Щит'), { size: 15, wt: 700 }));
    g.push(V.tx(12, 34, `Ввод: ${three ? '3ф 400 В' : '1ф 230 В'} · ${S.fmt(cfg.kw)} кВт · ${sysTxt} · кабель ${R.input.mark} мм²`, { size: 10.5, fam: M, f: 'var(--ink-2)' }));
    const segL = (h) => { g.push(V.ln(feedX, y, feedX, y + h, { w: 1.8 })); y += h; };
    segL(10);
    const lab = (t1, t2) => { g.push(V.tx(feedX + 16, y + 22, t1, { size: 10.5, fam: M, wt: 700 })); if (t2) g.push(V.tx(feedX + 16, y + 35, t2, { size: 9.5, fam: M, f: 'var(--ink-2)' })); };
    const H = 48;
    lab(`${inp.id} ${inp.type === 'sw' ? 'ВН' : ''} ${inp.poles}P ${inp.curve || ''}${inp.In}${inp.type === 'sw' ? ' А' : ''}`, inp.label);
    g.push(inp.type === 'sw' ? V.sym.sw(feedX, y, H) : V.sym.mcb(feedX, y, H)); y += H;
    if (meter) { lab(`${meter.id}`, 'счётчик'); g.push(V.sym.meter(feedX, y, H)); y += H; }
    const yA = y;
    if (spd) {
      g.push(V.ln(feedX, yA + 6, feedX - 46, yA + 6, { w: 1.4 }));
      g.push(V.sym.spd(feedX - 46, yA + 6, 46));
      g.push(V.tx(feedX - 58, yA + 22, `${spd.id}`, { size: 9.5, fam: M, wt: 700, a: 'end' }));
      g.push(V.tx(feedX - 58, yA + 34, spd.cls, { size: 8.5, fam: M, a: 'end', f: 'var(--ink-2)' }));
      g.push(V.ci(feedX, yA + 6, 2.4, { f: 'var(--ink)' }));
    }
    segL(14);
    const yForb = y - 6;
    if (!three) rns.forEach((r) => { lab(`${r.id} РН ${r.In} А`, 'реле напряжения'); g.push(V.sym.rn(feedX, y, H)); y += H; });
    if (fire) { lab(`${fire.id} ${fire.poles}P ${fire.In}/${fire.ma} мА S`, 'УЗО противопожарное'); g.push(V.sym.rcd(feedX, y, H)); y += H; }
    if (three && rns.length) { lab(`${rns.map((r) => r.id).join(', ')} РН ${rns[0].In} А`, 'по одному на фазу'); g.push(V.sym.rn(feedX, y, H)); y += H; }
    segL(10);
    const yB = y;
    // шина A (сигнализация)
    const colX = (i) => X0 + i * CW + CW / 2;
    if (forb.length) {
      const xs = cols.map((c, i) => [c, colX(i)]).filter(([c]) => c.node === 'A').map(([, x]) => x);
      g.push(V.ln(feedX, yForb, Math.max(...xs), yForb, { w: 1.6 }));
      g.push(V.ci(feedX, yForb, 2.4, { f: 'var(--ink)' }));
    }
    const bXs = cols.map((c, i) => [c, colX(i)]).filter(([c]) => c.node === 'B').map(([, x]) => x);
    if (bXs.length) g.push(V.ln(feedX, yB, Math.max(...bXs), yB, { w: 2.4 }));
    // колонки
    const yDev = yB + 14;
    const yTbl = yDev + 140;
    cols.forEach((c, i) => {
      const x = colX(i);
      const l = c.l;
      const top = c.node === 'A' ? yForb : yB;
      if (c.kind === 'mcb' && c.grp) {
        const u = c.grp;
        const rx = colX(cols.findIndex((cc) => cc.grp === u));
        if (c.first) {
          g.push(V.ln(rx, yB, rx, yDev, { w: 1.6 }));
          g.push(V.sym.rcd(rx, yDev, 46));
          g.push(V.tx(rx + 15, yDev + 18, u.rcd.id, { size: 9, fam: M, wt: 700 }));
          g.push(V.tx(rx + 15, yDev + 30, `${u.rcd.In}А ${u.rcd.ma}мА ${u.rcd.rt}`, { size: 8, fam: M, f: 'var(--ink-2)' }));
          const lastX = colX(cols.findIndex((cc) => cc.grp === u) + u.lines.length - 1);
          g.push(V.ln(rx, yDev + 46, rx, yDev + 56, { w: 1.6 }));
          g.push(V.ln(rx, yDev + 56, lastX, yDev + 56, { w: 1.6 }));
        }
        g.push(V.ln(x, yDev + 56, x, yDev + 66, { w: 1.6 }));
        g.push(V.sym.mcb(x, yDev + 66, 44));
        g.push(V.ln(x, yDev + 110, x, yTbl, { w: 1.6 }));
      } else if (c.kind === 'grp4') {
        g.push(V.ln(x, top, x, yDev, { w: 1.6 }));
        g.push(V.sym.rcd(x, yDev, 46));
        g.push(V.tx(x + 15, yDev + 18, c.u.rcd.id, { size: 9, fam: M, wt: 700 }));
        g.push(V.tx(x + 15, yDev + 30, `4P ${c.u.rcd.ma}мА`, { size: 8, fam: M, f: 'var(--ink-2)' }));
        g.push(V.ln(x, yDev + 46, x, yDev + 66, { w: 1.6 }));
        g.push(V.sym.mcb(x, yDev + 66, 44));
        g.push(V.ln(x, yDev + 110, x, yTbl, { w: 1.6 }));
      } else {
        g.push(V.ln(x, top, x, yDev + 66, { w: 1.6 }));
        g.push(c.kind === 'rcbo' ? V.sym.rcbo(x, yDev + 66, 44) : V.sym.mcb(x, yDev + 66, 44));
        g.push(V.ln(x, yDev + 110, x, yTbl, { w: 1.6 }));
      }
      if (l.ph === 3 && three) g.push(V.pa(`M${x - 4} ${yDev + 122} l8 -6 M${x - 4} ${yDev + 127} l8 -6 M${x - 4} ${yDev + 132} l8 -6`, { w: 1 }));
      if (!(c.grp && !c.first)) g.push(V.ci(x, top, 2.2, { f: 'var(--ink)' }));
    });
    // таблица
    const rowsDef = [['Группа', (l) => String(l.num)], ['Аппарат', (l) => l.devId || ''], ['Защита', (l) => l.how === 'rcbo' ? `${l.curve}${l.In} ${l.ma}мА` : (l.dev?.poles>1 ? l.dev.poles+'P ' : '') + l.curve + l.In], ['Кабель', (l) => l.cableStatus || `${l.cores}×${sec(l.s)}`], ['Длина, м', (l) => l.len && !l.cableStatus ? String(l.len) : '—'], ['P, кВт', (l) => S.fmt(l.p, 2)], ['I, А', (l) => S.fmt(l.I, 1)], ['Фаза', (l) => l.phase === 'L123' ? 'L1-3' : (three ? l.phase : 'L')], ['ΔU, %', (l) => l.len && l.du != null ? S.fmt(l.du, 1) : '—']];
    const rh = 16;
    rowsDef.forEach((rd, ri) => {
      const yy = yTbl + ri * rh;
      g.push(V.rc(12, yy, LW + 18 + nCols * CW, rh, { s: 'var(--line-2)', f: ri % 2 ? 'var(--surface)' : 'var(--surface-2)', w: 0.6 }));
      g.push(V.tx(18, yy + 11.5, rd[0], { size: 9.5, wt: 600 }));
      cols.forEach((c, i) => g.push(V.tx(colX(i), yy + 11.5, esc(rd[1](c.l)), { a: 'middle', size: 9, fam: M })));
    });
    const yName = yTbl + rowsDef.length * rh;
    const nameH = 150;
    g.push(V.rc(12, yName, LW + 18 + nCols * CW, nameH, { s: 'var(--line-2)', f: 'var(--surface)', w: 0.6 }));
    g.push(V.tx(18, yName + 14, 'Потребитель', { size: 9.5, wt: 600 }));
    cols.forEach((c, i) => {
      const x = colX(i);
      g.push(V.ln(x - CW / 2, yTbl, x - CW / 2, yName + nameH, { s: 'var(--line-2)', w: 0.6 }));
      const words = c.l.name.split(/\s+/);
      const lines = [];
      let cur = '';
      words.forEach((w) => { if ((cur + ' ' + w).trim().length > 24) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; });
      if (cur.trim()) lines.push(cur.trim());
      lines.slice(0, 3).forEach((t, k) => g.push(`<text transform="translate(${x - 8 + k * 11} ${yName + nameH - 6}) rotate(-90)" style="font-size:9.5px;fill:var(--ink)">${esc(t)}</text>`));
    });
    const Hd = yName + nameH + 16;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd + LW / 2} ${Hd}" width="${Wd + LW / 2}" height="${Hd}" role="img" aria-label="Однолинейная схема щита" class="sl-svg" style="font-family:var(--font-body);fill:var(--ink)">${g.join('')}</svg>`;
  };

  /* ---------- таблицы и списки ---------- */
  S.renderGroupsTable = (R) => `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>№</th><th>Линия</th><th>Аппарат</th><th>Защита</th><th>Кабель</th><th class="r">P, кВт</th><th class="r">I, А</th><th>Фаза</th></tr></thead><tbody>${R.groupsTable.map((r) => `<tr><td class="num">${r.num}</td><td>${esc(r.name)}${r.notes && r.notes.length ? `<div class="small muted">${r.notes.map(esc).join('; ')}</div>` : ''}</td><td class="mono">${esc(r.dev)}</td><td class="mono">${esc(r.prot)}</td><td class="mono" style="white-space:nowrap">${esc(r.cable)}${r.len ? `, ${r.len} м` : ''}</td><td class="r num">${S.fmt(r.p, 2)}</td><td class="r num">${S.fmt(r.I, 1)}</td><td class="mono">${esc(r.phase)}</td></tr>`).join('')}</tbody></table></div>`;
  // кабельный журнал по образцу формы 7 ГОСТ 21.613-2014 (упрощённо): длина по плану, в журнал — с надбавкой (п. 6.5.6)
  S.renderCableJournal = (R) => {
    const name = (R.cfg && R.cfg.name) || '';
    const rows = R.groupsTable.filter((r) => r.cable && !r.cableStatus);
    if (!rows.length) return '';
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Обозначение</th><th>Начало</th><th>Конец</th><th>Марка, число и сечение жил</th><th class="r">Длина по плану, м</th></tr></thead><tbody>${rows.map((r) => `<tr><td class="mono">Гр. ${r.num}</td><td>Щит</td><td>${esc(r.name)}</td><td class="mono">${esc(r.cable)}</td><td class="r num">${r.len ? S.fmt(r.len, 1) : '—'}</td></tr>`).join('')}</tbody><caption>${name ? esc(name) + ". " : ""}Кабельный журнал по образцу формы 7 ГОСТ 21.613-2014. В журнал длину записывают с надбавкой на подъёмы к щиту, спуски к потребителю, изгибы и разделку (п. 6.5.6).</caption></table></div>`;
  };
  S.renderBOM = (R) => `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Наименование</th><th class="r">Кол-во</th></tr></thead><tbody>${R.bom.map((b) => `<tr><td>${esc(b.name)}</td><td class="r num" style="white-space:nowrap">${S.fmt(b.qty, 1)} ${esc(b.unit)}</td></tr>`).join('')}</tbody><caption>Провода и наконечники — ориентировочно, с запасом 20 %. Аппараты одного производителя проще стыкуются гребёнками.</caption></table></div>`;
  S.renderChecks = (R) => `<div class="stack-sm">${R.checks.map((c) => `<div class="check-row ${c.level}">${S.icon(c.level === 'ok' ? 'check' : c.level === 'warn' ? 'alert' : 'x')}<div>${esc(c.text)}${c.ref ? `<span class="ref">${esc(c.ref)}</span>` : ''}</div></div>`).join('')}${(R.notes || []).map((n) => `<div class="check-row warn">${S.icon('info')}<div>${esc(n)}</div></div>`).join('')}</div>`;
  S.renderPhaseBars = (R) => {
    if (!R.three) return '';
    const mx = Math.max(0.1, ...['L1', 'L2', 'L3'].map((p) => R.phaseLoad[p]));
    return `<div class="phase-bars">${['L1', 'L2', 'L3'].map((p) => `<div class="pb"><span>${p}</span><div class="bar"><i style="width:${(R.phaseLoad[p] / mx * 100).toFixed(0)}%;background:${V.wc[p]};box-shadow:0 0 0 1px var(--w-edge)"></i></div><span class="num">${S.fmt(R.phaseLoad[p], 1)} кВт</span></div>`).join('')}</div>`;
  };

  /* ---------- текстовая выгрузка ---------- */
  S.exportText = (R) => {
    const L = [];
    L.push(`ЩИТ: ${R.cfg.name}`);
    L.push(`Ввод: ${R.three ? '3 фазы 400 В' : '1 фаза 230 В'}, ${R.cfg.kw} кВт, система ${R.cfg.earthing}, кабель ${R.input.mark} мм²`);
    L.push(`Корпус: ${R.enclosure.modules} модулей (${R.layout.rails} × ${R.layout.W})`);
    L.push('');
    L.push('АППАРАТЫ:');
    R.devices.forEach((d) => L.push(`  ${d.id}: ${d.label || ''} ${d.type === 'mcb' ? `${d.poles}P ${d.curve}${d.In}` : d.type === 'rcd' ? `${d.poles}P ${d.In}А ${d.ma}мА ${d.rt}${d.sel ? ' S' : ''}` : d.type === 'rcbo' ? `${d.curve}${d.In} ${d.ma}мА ${d.rt}` : d.In ? d.In + ' А' : ''}${d.line ? ' — ' + d.line.name : ''}`));
    L.push('');
    L.push('ГРУППЫ:');
    R.groupsTable.forEach((r) => L.push(`  ${r.num}. ${r.name} | ${r.dev} ${r.prot} | ${r.cable}${r.len ? ', ' + r.len + ' м' : ''} | ${S.fmt(r.p, 2)} кВт | ${S.fmt(r.I, 1)} А | ${r.phase}`));
    L.push('');
    L.push('СБОРКА ПО ШАГАМ:');
    R.steps.forEach((s, i) => L.push(`  ${i + 1}. ${s.title}: ${s.text}`));
    L.push('');
    L.push('ПРОВОДА (клемма → клемма):');
    R.wires.forEach((w) => L.push(`  ${w.text} — ${w.cond}, ${sec(w.mm2)} мм²`));
    L.push('');
    L.push('ПРОВЕРКИ:');
    R.checks.forEach((c) => L.push(`  [${c.level === 'ok' ? 'ок' : c.level === 'warn' ? 'внимание' : 'ошибка'}] ${c.text}${c.ref ? ' (' + c.ref + ')' : ''}`));
    L.push('');
    L.push('МАТЕРИАЛЫ:');
    R.bom.forEach((b) => L.push(`  ${b.name} — ${S.fmt(b.qty, 1)} ${b.unit}`));
    L.push('');
    L.push('Сгенерировано «Школой щитовика». Сверяй клеммы с паспортами своих аппаратов.');
    return L.join('\n');
  };
})();
