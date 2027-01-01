// После python tools/check_short.py запустить node tools/test-short-views.cjs [папка-предпросмотра]
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const base = path.resolve(process.argv[2] || path.join(__dirname, '../../anki2-preview'));
const cards = JSON.parse(fs.readFileSync(path.join(base, 'views.json'), 'utf8'));
const samples = new Set(['feed', 'packs', 'core', 'curve', 'trip', 'twoamps', 'shell']);
const sizes = [[1440,970], [390,844], [320,680]];

// В Anki Desktop метку проигрывания подменяет интерфейс Qt. Здесь проверяем
// место под такой элемент, без запуска аудиоустройства и без внешних запросов.
const replay = '<a class="replay-button" href="#replay" aria-label="Озвучить"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="3"/><path d="M25 17L48 32L25 47Z" fill="currentColor"/></svg></a>';

async function render(page, card, side, dark) {
  const marker = '[anki:play:a:0]';
  assert.equal(card[side].includes(marker), side === 'back', card.id + ' ' + side);
  await page.evaluate(async ({markup, dark}) => {
    window.scrollTo(0, 0);
    document.body.className = dark ? 'card nightMode' : 'card';
    document.body.innerHTML = markup;
    await Promise.all([...document.images].map(img => img.decode()));
    await document.fonts.ready;
  }, {markup: card[side].replace(marker, replay), dark});
}

async function inspect(page, name, back, dark, card, level = -1) {
  const info = await page.evaluate(() => {
    const mini = document.querySelector('.mini');
    const fig = mini.querySelector('.mini-fig img');
    const heading = mini.querySelector('h2');
    const root = document.documentElement;
    const inside = mini.querySelector('.mini-tip > details.shk-inside');
    // У закрытых details Chromium может вернуть прямоугольники потомков
    // при принудительном перерасчёте. Проверяем и реальную видимость.
    const shown = el => el.checkVisibility({opacityProperty:true, visibilityProperty:true}) &&
      !el.closest('details:not([open])') && el.getClientRects().length > 0;
    const frames = [...mini.querySelectorAll('.shk-image')].map(holder => {
      const img = holder.querySelector('img'), pin = holder.querySelector('.shk-pin');
      const box = img.getBoundingClientRect();
      let aligned = false;
      if (pin && shown(pin)) {
        const p = pin.getBoundingClientRect();
        aligned = p.width > 0 && Math.abs(p.width-p.height) <= 1 &&
          Math.abs(p.left+p.width/2-box.left-box.width*parseFloat(pin.style.left)/100) <= 1 &&
          Math.abs(p.top+p.height/2-box.top-box.height*parseFloat(pin.style.top)/100) <= 1;
      }
      return {name:img.getAttribute('src'), alt:img.alt, shown:shown(img), aligned,
        coord:pin ? [parseFloat(pin.style.left), parseFloat(pin.style.top)] : null,
        fit:box.left >= 0 && box.right <= innerWidth+1 && Math.abs(box.width-box.height) <= 1 && box.width >= 210};
    });
    const clipped = [root, document.body, mini, ...mini.querySelectorAll('header,h2,.mini-fig,.mini-why,.mini-tip,details,summary,p,footer,a,.shk-image,.shk-image img,.shk-inside div')]
      .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map(el => el.className || el.tagName);
    const bg = getComputedStyle(document.body).backgroundColor;
    const color = s => s.match(/[0-9.]+/g).slice(0,3).map(v => Number(v) / 255)
      .map(v => v <= 0.04045 ? v / 12.92 : ((v+0.055)/1.055)**2.4)
      .reduce((l,v,i) => l + v * [0.2126,0.7152,0.0722][i], 0);
    let contrast = Infinity;
    for (const el of mini.querySelectorAll('header,h2,.mini-why,.mini-tip,summary,p,a,.shk-inside div,.shk-inside > span')) {
      if (!el.getClientRects().length) continue;
      const style = getComputedStyle(el);
      const tip = el.closest('.mini-tip');
      const a = color(style.color), b = color(tip ? getComputedStyle(tip).backgroundColor : bg);
      contrast = Math.min(contrast, (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05));
    }
    const pic = fig.getBoundingClientRect();
    const question = inside?.querySelector(':scope > p');
    const answer = inside?.querySelector(frames.length ? ':scope > p:last-of-type' : ':scope > details > p');
    return {
      clipped, contrast, isDark: color(bg) < 0.15,
      heading: parseFloat(getComputedStyle(heading).fontSize),
      fit: pic.width >= mini.clientWidth * 0.95 && pic.height > 60 &&
           pic.top >= heading.getBoundingClientRect().bottom && pic.left >= 0 && pic.right <= innerWidth+1,
      image: [...document.images].every(img => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0),
      images: document.images.length,
      footer: [...mini.querySelectorAll('footer a')].map(a=>a.getAttribute('href')),
      links: [...mini.querySelectorAll('.shk-inside a')].map(a=>a.getAttribute('href')),
      prompts: mini.querySelectorAll(':scope > details').length,
      replay: mini.querySelectorAll('.mini-why .replay-button').length,
      extra: mini.querySelectorAll('.shk-inside').length,
      open: inside && inside.open,
      question: question?.textContent,
      questionShown: question && shown(question),
      answer: answer?.textContent,
      answerShown: answer && shown(answer),
      summaries: [...mini.querySelectorAll('.shk-inside summary')].map(el=>el.textContent),
      frames,
      height: root.scrollHeight,
    };
  });
  assert.deepEqual(info.clipped, [], name + ': ' + JSON.stringify(info));
  assert.equal(info.isDark, dark, name);
  assert(info.heading >= 22 && info.image && info.fit && info.contrast >= 4.5, name + ': ' + JSON.stringify(info));
  assert.deepEqual(info.footer, back ? card.footer : [], name);
  assert.deepEqual(info.links, back ? card.links : [], name);
  assert.equal(info.extra, Number(back), name);
  assert.equal(info.replay, Number(back), name);
  const frames = back ? card.frames : [];
  assert.equal(info.images, 1 + frames.length, name);
  assert.equal(info.frames.length, frames.length, name);
  if (back) {
    assert.equal(info.open, level >= 0, name);
    assert.equal(info.question, card.question, name);
    assert.equal(info.questionShown, level >= 0, name);
    assert.equal(info.answer, card.answer, name);
    assert.equal(info.answerShown, level >= (frames.length ? 0 : 1), name);
    assert.deepEqual(info.summaries, frames.length ?
      ['Почему здесь','Посмотреть снаружи','Раздвинуть детали'] : ['Проверь себя','Показать ответ'], name);
  }
  for (const [i, expected] of frames.entries()) {
    const actual = info.frames[i];
    assert.equal(actual.name, expected.name, name);
    assert(actual.alt.trim(), name);
    assert.equal(actual.shown, level >= i, name);
    if (actual.shown) assert(actual.fit, name);
    assert.equal(actual.aligned, !!expected.pin && actual.shown, name);
    if (expected.pin) {
      assert(expected.pin.every((v,k) => Math.abs(actual.coord[k]-100*v) < .001), name);
    } else assert.equal(actual.coord, null, name);
  }
  return info;
}

(async () => {
  assert.equal(cards.length, 47);
  for (const field of ['guid','id']) assert.equal(new Set(cards.map(c=>c[field])).size, 47);
  assert.equal(cards.filter(c=>c.frames.length === 3).length, 22);
  assert.equal(cards.filter(c=>!c.frames.length).length, 25);
  const browser = await chromium.launch({channel:'chrome', headless:true,
    args:['--disable-background-networking','--disable-sync','--disable-component-update']});
  try {
    const errors = [];
    const cases = sizes.flatMap(([width,height]) => ['light','dark'].map(theme => ({width,height,theme})));
    const report = await Promise.all(cases.map(async ({width,height,theme}) => {
        const touch = width < 500;
        const page = await browser.newPage({offline:true, serviceWorkers:'block', hasTouch:touch, isMobile:touch,
          viewport:{width,height}, colorScheme:theme});
        page.on('pageerror', err => errors.push(err.message));
        page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
        await page.goto(pathToFileURL(path.join(base,'index.html')).href);
        const hit = locator => touch ? locator.tap() : locator.click();
        let count = 0, opened = 0, frames = 0, questions = 0, minContrast = Infinity, highest = 0;
        for (const card of cards) for (const side of ['front','back']) {
          const back = side === 'back', dark = theme === 'dark';
          const name = [card.id,side,width,theme].join('-');
          const snap = extra => page.screenshot({path:path.join(base,name + extra + '.png'),fullPage:true});
          await render(page, card, side, dark);
          const check = async (label='', level=-1) => {
            const info = await inspect(page, name+label, back, dark, card, level);
            minContrast = Math.min(minContrast, info.contrast);
            highest = Math.max(highest, info.height);
            return info;
          };
          const stats = await check();
          count++;
          if (samples.has(card.id)) {
            // Снимок после появления последнего кадра исходной анимации.
            if (back) await page.waitForTimeout(card.lastFrameMs + 350);
            await snap('');
          }
          assert.equal(stats.prompts, Number(back && !!card.prompt), name);
          if (!back) continue;
          const extra = page.locator('.mini-tip > details.shk-inside');
          const summary = extra.locator(':scope > summary');
          await hit(summary);
          await check('-inside', 0);
          const nested = extra.locator('details > summary');
          const n = card.frames.length ? 2 : 1;
          assert.equal(await nested.count(), n, name);
          for (let i=0; i<n; i++) {
            await hit(nested.nth(i));
            await check('-detail-'+i, i+1);
          }
          if (card.frames.length) frames += card.frames.length;
          else questions++;
          if (samples.has(card.id)) await snap('-detail');
          for (let i=n-1; i>=0; i--) {
            await hit(nested.nth(i));
            await check('-close-'+i, i);
          }
          await hit(summary);
          await check('-closed');
          if (card.prompt) {
            const prompt = page.locator('.mini > details');
            const summary = prompt.locator('summary'), text = prompt.locator('p');
            assert(!await text.isVisible(), name);
            await hit(summary);
            assert(await text.isVisible(), name);
            assert.equal(await text.textContent(), card.prompt);
            await check('-open');
            if (card.id === 'packs') await snap('-open');
            await hit(summary);
            assert(!await text.isVisible(), name);
            opened++;
          }
        }
        await page.close();
        assert.deepEqual([count,frames,questions,opened], [94,66,25,6]);
        return {width,theme,count,opened,frames,questions,minContrast:+minContrast.toFixed(2),highest};
    }));
    console.table(report);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(base,'report.json'),JSON.stringify(report,null,2));
    console.log('Всего показов', report.reduce((n,r)=>n+r.count,0), 'раскрытий и возвратов',report.reduce((n,r)=>n+r.opened,0));
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
