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

async function inspect(page, name, back, dark) {
  const info = await page.evaluate(() => {
    const mini = document.querySelector('.mini');
    const fig = mini.querySelector('.mini-fig img');
    const heading = mini.querySelector('h2');
    const root = document.documentElement;
    const clipped = [root, document.body, mini, ...mini.querySelectorAll('header,h2,.mini-fig,.mini-why,.mini-tip,details,summary,p,footer,a')]
      .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map(el => el.className || el.tagName);
    const bg = getComputedStyle(document.body).backgroundColor;
    const color = s => s.match(/[0-9.]+/g).slice(0,3).map(v => Number(v) / 255)
      .map(v => v <= 0.04045 ? v / 12.92 : ((v+0.055)/1.055)**2.4)
      .reduce((l,v,i) => l + v * [0.2126,0.7152,0.0722][i], 0);
    let contrast = Infinity;
    for (const el of mini.querySelectorAll('header,h2,.mini-why,.mini-tip,summary,p,footer a')) {
      if (!el.getClientRects().length) continue;
      const style = getComputedStyle(el);
      const a = color(style.color), b = color(el.classList.contains('mini-tip') ? style.backgroundColor : bg);
      contrast = Math.min(contrast, (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05));
    }
    const pic = fig.getBoundingClientRect();
    return {
      clipped, contrast, isDark: color(bg) < 0.15,
      heading: parseFloat(getComputedStyle(heading).fontSize),
      fit: pic.width >= mini.clientWidth * 0.95 && pic.height > 60 &&
           pic.top >= heading.getBoundingClientRect().bottom && pic.left >= 0 && pic.right <= innerWidth+1,
      image: fig.naturalWidth > 0 && fig.naturalHeight > 0 && document.images.length === 1,
      links: mini.querySelectorAll('footer a[href^="https://"]').length,
      prompts: mini.querySelectorAll('details').length,
      height: root.scrollHeight,
    };
  });
  assert.deepEqual(info.clipped, [], name + ': ' + JSON.stringify(info));
  assert.equal(info.isDark, dark, name);
  assert(info.heading >= 22 && info.image && info.fit && info.contrast >= 4.5, name + ': ' + JSON.stringify(info));
  assert.equal(info.links, back ? 2 : 0, name);
  return info;
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    const errors = [];
    const cases = sizes.flatMap(([width,height]) => ['light','dark'].map(theme => ({width,height,theme})));
    const report = await Promise.all(cases.map(async ({width,height,theme}) => {
        const page = await browser.newPage({offline:true, serviceWorkers:'block',
          viewport:{width,height}, colorScheme:theme});
        page.on('pageerror', err => errors.push(err.message));
        page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
        await page.goto(pathToFileURL(path.join(base,'index.html')).href);
        let count = 0, opened = 0, minContrast = Infinity, highest = 0;
        for (const card of cards) for (const side of ['front','back']) {
          const back = side === 'back', dark = theme === 'dark';
          const name = [card.id,side,width,theme].join('-');
          const snap = extra => page.screenshot({path:path.join(base,name + extra + '.png'),fullPage:true});
          await render(page, card, side, dark);
          const stats = await inspect(page, name, back, dark);
          minContrast = Math.min(minContrast, stats.contrast);
          highest = Math.max(highest, stats.height);
          count++;
          if (samples.has(card.id)) {
            // Снимок после появления последнего кадра исходной анимации.
            if (back) await page.waitForTimeout(card.lastFrameMs + 350);
            await snap('');
          }
          assert.equal(stats.prompts, Number(back && !!card.prompt), name);
          if (back && card.prompt) {
            const summary = page.locator('.mini summary'), text = page.locator('.mini details p');
            assert(!await text.isVisible(), name);
            await summary.click();
            assert(await text.isVisible(), name);
            assert.equal(await text.textContent(), card.prompt);
            const expanded = await inspect(page, name+'-open', true, dark);
            minContrast = Math.min(minContrast, expanded.contrast);
            if (card.id === 'packs') await snap('-open');
            await summary.click();
            assert(!await text.isVisible(), name);
            opened++;
          }
        }
        await page.close();
        return {width,theme,count,opened,minContrast:+minContrast.toFixed(2),highest};
    }));
    console.table(report);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(base,'report.json'),JSON.stringify(report,null,2));
    console.log('Всего показов', report.reduce((n,r)=>n+r.count,0), 'раскрытий и возвратов',report.reduce((n,r)=>n+r.opened,0));
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
