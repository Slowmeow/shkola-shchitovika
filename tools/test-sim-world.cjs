// node tools/test-sim-world.cjs · изолированный Chrome без сборки и сетевых запросов.
// LEVELS_SHOTS=1 сохраняет снимки в ../levels-*.png.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('app.html');
const skin = app.match(/<style>([\s\S]*?)<\/style>/)[1] + ['simulation', 'sim-job', 'sim-world']
  .map(name => read('styles/' + name + '.css')).join('\n');
const scripts = ['core.js', 'svg.js', 'lesson-visuals.js',
  ...fs.readdirSync(path.join(root, 'js')).filter(f => /^sim-(levels-.*|atlas)\.js$/.test(f)), 'sim-world.js'];
const code = scripts.map(name => read('js/' + name)).join('\n;\n');

async function run(browser, width, height, theme) {
  const mobile = width < 600, errors = [];
  const ctx = await browser.newContext({viewport:{width, height}, isMobile:mobile, hasTouch:mobile,
    colorScheme:theme, reducedMotion:'reduce', serviceWorkers:'block'});
  const p = await ctx.newPage();
  p.setDefaultTimeout(4500);
  p.on('pageerror', err => errors.push(err.message));
  await p.route('**/*', r => r.abort());
  await p.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>' + skin + '</style><div class="sim sl-open"><header class="sim-top"><button class="sim-back">←</button>Мастерская</header>' +
    '<div class="sim-body" style="position:relative"><div class="sim-stage"></div><div class="sl-host"></div></div></div>');
  await p.addScriptTag({content:code});
  assert.deepEqual(errors, []);
  const ids = await p.evaluate(() => {
    const S = window.SHK, host = document.querySelector('.sl-host');
    S.simLevels ||= {};
    const real = Object.keys(S.simLevels);
    const base = {name:'Образцы', brief:'Собери образцы.', result:'Все образцы на своих местах.'};
    const pairs = [['Место 1','А'], ['Место 2','Б'], ['Место 3','В']];
    Object.assign(S.simLevels, {
      match:{...base, kind:'match', pairs, extra:['Г']},
      order:{...base, kind:'order', steps:['Первый','Второй','Третий','Четвёртый','Пятый','Шестой'], extra:['Лишний']},
      pick:{...base, kind:'pick', take:['А','Б','В'], extra:['Г','Д']},
      number:{...base, kind:'number', pairs, extra:['Г'], question:'Сколько?', unit:'А', answer:0.6, tolerance:0.02},
      long:{...base, name:'Самостоятельная работа с длинными обозначениями на стенде',
        kind:'match', pairs:pairs.map(([k,v])=>[k.repeat(7), v.repeat(65)])}
    });
    S.lessonIndex = Object.fromEntries(Object.entries(S.simLevels).map(([id,t])=>[id,{title:t.name}]));
    const atlas = S.simAtlas;
    window.noPicture = real.filter(id => !atlas?.(id)?.art);
    S.simAtlas = id => atlas?.(id) || {art:'<svg viewBox="0 0 320 80"><circle cx="160" cy="40" r="30"/></svg>', note:'Подпись к рисунку.'};
    S.go = id => { window.route = id; };
    window.taps = 0;
    window.exits = 0;
    document.querySelector('.sim-stage').onclick = () => window.taps++;
    window.openLevel = (id, progress) => {
      window.dispose?.();
      window.state = undefined;
      window.dispose = S.simWorld.mount(host, id, {progress,
        save:data => { window.state = JSON.parse(JSON.stringify(data)); },
        exit:() => { window.exits++; }});
    };
    return real;
  });
  const missing = await p.evaluate(()=>window.noPicture);
  if (process.argv.includes('--require-atlas')) assert.deepEqual(missing, []);
  const $ = sel => p.locator(sel);
  const act = s => '[data-sl="' + s + '"]';
  const slot = i => '[data-slot="' + i + '"]';
  const item = n => act('item') + '[data-item="' + n + '"]';
  const tap = sel => mobile ? $(sel).tap() : $(sel).click();
  const open = (id, draft) => p.evaluate(([i,d]) => window.openLevel(i,d), [id, draft]);
  const readState = () => p.evaluate(() => window.state);
  const jump = async () => {
    if (await $(act('main')).getAttribute('data-jump') === '1') await tap(act('main'));
    await $('.sl-body').evaluate(el => {el.scrollTop = el.scrollHeight;});
  };
  const shot = async name => {
    if (process.env.LEVELS_SHOTS) await p.screenshot({path:path.resolve(root, '../levels-' + width + '-' + name + '.png')});
  };
  const shape = async () => {
    const bounds = await $('.sl-panel').evaluate(panel => {
      const area = panel.closest('.sim-body').getBoundingClientRect(), r = panel.getBoundingClientRect();
      return [r.width, r.height/area.height, area.bottom-r.bottom, area.right-r.right,
        [...panel.querySelectorAll('.sl-body,.sl-nav,.sl-actions,.sl-shelf button,.sl-slot,.sl-fit')]
          .filter(n => n.scrollWidth > n.clientWidth + 2).map(n=>n.className)];
    });
    assert(bounds[0] <= (mobile ? width : 480) && (!mobile || bounds[1] <= .701));
    assert(Math.abs(bounds[2]) < 1 && Math.abs(bounds[3]) < 1);
    assert.deepEqual(bounds[4], []);
  };
  const cd = await ctx.newCDPSession(p);
  const drag = async (a, b) => {
    const center = async sel => {
      const box = await $(sel).boundingBox();
      return [box.x + box.width/2, box.y + box.height/2];
    };
    const from = await center(a), to = await center(b);
    if (mobile) {
      const send = (type,xy) => cd.send('Input.dispatchTouchEvent', {type,
        touchPoints:xy ? [{x:xy[0], y:xy[1], id:1}] : []});
      await send('touchStart',from);
      for (let i=1;i<=6;i++) await send('touchMove',from.map((v,k) => v+(to[k]-v)*i/6));
      await send('touchEnd');
    } else {
      await p.mouse.move(...from);
      await p.mouse.down();
      await p.mouse.move(...to, {steps:7});
      await p.mouse.up();
    }
  };
  await open(ids.includes('ohm') ? 'ohm' : 'number');
  await shape();
  assert(await $('.sl-art svg').isVisible());
  assert((await $('.sl-figure figcaption').textContent()).length > 4);
  await shot('start');
  const sceneTap = async () => mobile ? p.touchscreen.tap(22,95) : p.mouse.click(22,95);
  await sceneTap();
  await tap(act('fold'));
  assert(await $('.sl-panel').isHidden());
  await sceneTap();
  assert.equal(await p.evaluate(()=>window.taps),2);
  await tap(act('unfold'));
  await tap('.sl-nav [data-go^="lesson."]');
  assert.equal(await p.evaluate(()=>window.exits),1);
  await tap('.sl-nav [data-go="sim.rooms"]');
  assert.equal(await p.evaluate(()=>window.route),'sim.rooms');

  await open('match', {done:true, slots:[19, 2, 2], best:{checked:true, slots:[0,0,2]}, answer:'<img onerror=alert()>'});
  assert.equal(await $(slot(0)).getAttribute('data-item'),'-1');
  assert.equal(await $(slot(2)).getAttribute('data-item'),'-1');
  await jump();
  await tap(act('main'));
  assert.equal((await readState()).done,false);
  await tap(slot(1));
  assert.deepEqual((await readState()).slots,[-1,-1,-1]);
  await jump();
  await drag(item(1),slot(1));
  assert.deepEqual((await readState()).slots,[-1,1,-1]);
  await p.keyboard.press('Control+z');
  assert.deepEqual((await readState()).slots,[-1,-1,-1]);
  await tap(item(0));
  await tap(slot(0));
  const firstDraft = await readState();
  await open('match',firstDraft);
  assert.deepEqual(await $('.sl-shelf button').evaluateAll(nodes=>nodes.map(el=>Number(el.dataset.item))),
    firstDraft.shelf.filter(n=>n!==0));
  await tap(slot(1));
  await tap(item(1));
  await tap(item(3));
  await tap(slot(2));
  await tap(act('main'));
  assert.equal((await readState()).done,false);
  assert.equal(await $('.sl-slot.bad').count(),1);
  await tap(item(2));
  await tap(slot(2));
  await tap(act('main'));
  assert.equal((await readState()).done,true);
  await open('match', await readState());
  assert(await $('.sl-result').isVisible());
  await tap(act('main'));
  assert.equal((await readState()).done,true);
  assert.deepEqual((await readState()).slots,[-1,-1,-1]);
  await tap(act('undo'));
  assert(await $('.sl-result').isVisible());
  await open('pick');
  await tap(item(2));
  await tap(item(3));
  await tap(item(1));
  await tap(act('main'));
  assert.equal((await readState()).done,false);
  await tap(slot(1));
  await tap(item(0));
  await tap(act('main'));
  assert.equal((await readState()).done,true);
  await open('order');
  for (const n of [0,1,2,3,4,5]) await tap(item(n));
  await tap(act('main'));
  assert.equal((await readState()).done,true);
  await open('long');
  await shape();
  await tap(item(0));
  await tap(slot(0));
  await shape();

  const numeric = 'number';
  await open(numeric, {checked:true, answer:'<img onerror=alert()>', slots:[0,1,2], done:true});
  assert.equal(await $('.sl-number input').inputValue(),'');
  assert(await $('.sl-result').isHidden());
  await open(numeric);
  const input = $('.sl-number input');
  await input.fill('0,60');
  await open(numeric, await readState());
  assert.equal(await input.inputValue(),'0,60');
  await jump();
  await shot('work');
  for (let i=0;i<3;i++) {
    await tap(item(i));
    await tap(slot(i));
  }
  for (const s of ['', '0,63', 'NaN', '0x1', '0,6 А']) {
    await input.fill(s);
    await input.press('Enter');
    assert.equal((await readState()).done,false);
    assert.equal(await input.getAttribute('aria-invalid'),'true');
  }
  await input.fill('0,62');
  await input.press('Enter');
  assert.equal((await readState()).done,true);
  await shape();
  await shot('solved');

  // Быстрый обход всей коллекции теми же кнопками через DOM. Выше — мышь и эмуляция пальца.
  const failed = await p.evaluate(ids => {
    const issues = [];
    for (const id of ids) {
      try {
        window.openLevel(id);
        const t = SHK.simLevels[id], $ = s => document.querySelector(s);
        const checkWidth = () => {
          for (const el of document.querySelectorAll('.sl-body,.sl-nav,.sl-actions,.sl-shelf button,.sl-slot,.sl-fit')) {
            if (el.scrollWidth > el.clientWidth + 2) throw Error('Выход по ширине ' + el.className);
          }
        };
        checkWidth();
        if (t.kind === 'number') {
          const field = $('.sl-number input');
          field.value = String(t.answer).replace('.',',');
          field.dispatchEvent(new Event('input',{bubbles:true}));
        }
        const values = t.steps || t.take || t.pairs.map(row=>row[1]);
        for (const [i,v] of values.entries()) {
          const button = [...document.querySelectorAll('[data-sl=item]')].find(b => b.textContent === v);
          button.click();
          if (t.pairs) $('[data-slot="' + i + '"]').click();
        }
        $('[data-sl=main]').click();
        if (!window.state.done || $('.sl-result').hidden || $('.sl-result p').textContent !== t.result) throw Error('Результат');
        checkWidth();
      } catch (e) { issues.push(id + ' · ' + e.message); }
    }
    window.dispose();
    return issues;
  }, ids);
  assert.deepEqual(failed,[]);
  assert.equal(await $('.sl-host > *').count(),0);
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('OK',width,theme,'· мышь/касание, навигация, отмена, проверка, черновик, повтор · уровней',ids.length,'· рисунков атласа',ids.length-missing.length);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    for (const dims of [[1440,930,'light'], [390,844,'dark'], [320,640,'light']]) await run(browser,...dims);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
