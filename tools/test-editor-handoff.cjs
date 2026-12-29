// Из корня проекта: node tools/test-editor-handoff.cjs [URL index.html или -] [папка снимков]
// Без URL проверяются актуальные исходники без сборки и внешних сетевых запросов.
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const source = !process.argv[2] || process.argv[2] === '-';
const base = source ? 'https://school.test/app.html' : process.argv[2];
const folder = process.argv[3];
if (folder) fs.mkdirSync(folder, {recursive:true});

async function sources(route) {
  const url = new URL(route.request().url());
  if (url.origin !== 'https://school.test') return route.abort();
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({status:404});
  if (url.pathname === '/app.html') {
    const viewport = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">';
    return route.fulfill({contentType:'text/html; charset=utf-8', body:viewport + fs.readFileSync(file, 'utf8')});
  }
  return route.fulfill({path:file});
}

async function test(browser, width, height) {
  const ctx = await browser.newContext({viewport:{width,height}, hasTouch:width < 500, isMobile:width < 500,
    colorScheme:width === 390 ? 'dark' : 'light', reducedMotion:'reduce', serviceWorkers:'block'});
  if (source) await ctx.route('**/*', sources);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => {errors.push(e.message); console.error(e);});
  page.setDefaultTimeout(7500);
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === window.failWrite) throw new DOMException('Full','QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  const q = sel => page.locator(sel).first();
  const press = sel => width < 500 ? q(sel).tap() : q(sel).click();
  const confirm = '[data-ed-copy]';
  const menu = async action => {
    await press('[data-act="menu"]');
    await press('[data-act="' + action + '"]');
  };
  const editor = () => q('.ed-canvas svg').waitFor();
  const snapshot = () => page.evaluate(() => ({
    current:localStorage.getItem('shk:ed:cur'), list:localStorage.getItem('shk:ed:list'), hist:SHK.ed.hist.length,
    name:SHK.ed.P.name, lines:SHK.ed.P.lines.map(l=>l.id)
  }));
  const snap = async name => {
    const fits = await page.evaluate(() => [document.documentElement, document.querySelector('.sheet'),
      document.querySelector('[data-ed-unsaved]')].every(el => !el || el.scrollWidth <= el.clientWidth + 1));
    assert(fits, name+' ширина '+width);
    if (folder) await page.screenshot({path:path.join(folder, name+'-'+width+'.png')});
  };
  await page.goto(base+'#builder');
  await press('[data-toeditor]');
  await editor();
  assert.equal(await q(confirm).count(),0);
  const original = await snapshot();
  assert(original.current && !original.list);
  await press('[data-act="save-as"]');
  await press('[data-rtab="insert"]');
  await press('[data-act="add-line"]');
  await press('[data-rtab="home"]');
  const manual = await snapshot();
  assert.equal(manual.lines.length, original.lines.length + 1);
  await press('.gs-ed-help [data-go="builder"]');
  await press('[data-toeditor]');
  await q(confirm).waitFor();
  await snap('handoff');
  await press('.sheet-body [data-close]');
  assert.equal(await page.evaluate(()=>SHK.current.name),'builder');
  assert.deepEqual(await snapshot(),manual);
  await press('[data-toeditor]');
  await press('[data-ed-continue]');
  await editor();
  assert.deepEqual(await snapshot(),manual);
  await page.reload();
  await editor();
  const afterReload = await snapshot();
  assert.deepEqual(afterReload.lines,manual.lines);

  await menu('from-builder');
  await q(confirm).waitFor();
  await page.keyboard.press('Escape');
  assert.deepEqual(await snapshot(),afterReload);
  await menu('from-builder');
  await page.evaluate(() => window.failWrite='shk:ed:list');
  await press(confirm);
  await q('[data-ed-error]').waitFor();
  assert.deepEqual(await snapshot(),afterReload);
  await snap('handoff-failure');
  await page.evaluate(() => window.failWrite='shk:ed:cur');
  await press(confirm);
  assert.equal((await snapshot()).current,afterReload.current);
  assert.deepEqual((await snapshot()).lines,manual.lines);
  await page.evaluate(() => window.failWrite='');
  await press(confirm);
  await editor();
  const copied = await snapshot();
  assert.notEqual(copied.name,manual.name);
  assert.deepEqual(JSON.parse(copied.current).lines.map(l=>l.name), JSON.parse(original.current).lines.map(l=>l.name));
  const list = JSON.parse(copied.list);
  assert(list.some(x=>x.P.lines.length===manual.lines.length));
  assert.equal(list.length,2,'При повторе после ошибки сохранения появились дубликаты');
  await page.keyboard.press('Control+z');
  assert.deepEqual((await snapshot()).lines,manual.lines);
  await page.keyboard.press('Control+y');
  assert.equal((await snapshot()).name,copied.name);
  await press('[data-act="save-as"]');
  await page.reload();
  await editor();
  await menu('open');
  await press('[data-openi="1"]');
  assert.deepEqual((await snapshot()).lines,manual.lines);

  // Одинаковая проверка обязательна для кнопки редактора и прямого перехода.
  const before = await snapshot();
  await page.evaluate(() => {
    const S=window.SHK;
    window.realCfg=S.getBuilderCfg;
    S.getBuilderCfg=()=>({phases:1,kw:7,object:'flat',lines:[S.engine.newLine('stove1',null,{ph:3})]});
    if(!S.engine.build(S.getBuilderCfg()).blocked) throw Error('Нужен пример с ошибкой');
    S.openInEditor(S.getBuilderCfg());
  });
  await menu('from-builder');
  assert.match(await q('#toast').innerText(),/Проверки/);
  assert.equal(await q(confirm).count(),0);
  assert.deepEqual(await snapshot(),before);

  await page.evaluate(() => {SHK.getBuilderCfg=window.realCfg; window.failWrite='shk:ed:cur';});
  const name = 'Мой щит · ' + 'улица'.repeat(30);
  const nameField = q('[data-name]:visible,[data-pf="name"]:visible');
  await nameField.fill(name);
  await nameField.blur();
  await q('[data-ed-unsaved]').waitFor();
  await snap('autosave-failure');
  assert.equal((await snapshot()).current,before.current);
  const download = page.waitForEvent('download');
  await press('[data-ed-unsaved] [data-act="export"]');
  assert.equal(JSON.parse(fs.readFileSync(await (await download).path(),'utf8')).name,name);
  await page.evaluate(() => window.failWrite='');
  await press('[data-act="retry-save"]');
  assert(!await q('[data-ed-unsaved]').isVisible());
  await page.reload();
  await editor();
  assert.equal((await snapshot()).name,name);
  await menu('from-builder');
  await snap('handoff-long');
  await press('.sheet-body [data-close]');
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('Редактор', width, 'OK');
}
(async()=>{
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try { for(const [w,h] of [[1440,960],[390,844],[320,680]]) await test(browser,w,h); }
  finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
