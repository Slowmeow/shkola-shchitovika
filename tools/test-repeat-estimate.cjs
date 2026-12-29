const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const base=process.argv[2]||'http://127.0.0.1:8786/index.html',folder=process.argv[3],source=process.argv[4],offline=base==='offline';
 const url=offline?pathToFileURL(path.resolve('../../outputs/School.html')).href:base;
 const context=await browser.newContext({offline,serviceWorkers:'block',reducedMotion:'no-preference',hasTouch:true,acceptDownloads:true});
 const page=await context.newPage();page.setDefaultTimeout(15000);page.setDefaultNavigationTimeout(90000);
 const errors=[],offsite=[];
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 page.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==new URL(url).origin)offsite.push(req.url())});
 const q=s=>page.locator(s).first(),click=async s=>q(s).click(),go=async (hash,sel)=>{await page.goto(url+'#'+hash);await q(sel).waitFor()};
 if(folder)fs.mkdirSync(folder,{recursive:true});
 for(const [w,h] of [[1440,970],[390,844],[320,760]]){
  await page.setViewportSize({width:w,height:h});
  const shot=async label=>{
   await page.evaluate(()=>document.fonts.ready);
   await q('.xp-pop').waitFor({state:'hidden',timeout:8000});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<2),label+' '+w+' overflow');
   if(folder)await page.screenshot({path:path.join(folder,label+'-'+w+'.png')});
  };
  await go('course','[data-go=repeat]');await page.evaluate(w=>document.documentElement.dataset.theme=w===320?'dark':'light',w);
  await click('[data-go=repeat]');await q('.rep-face').waitFor();await q('.mini-fig img').evaluate(i=>i.decode());await shot('repeat');
  await click('[data-flip]');await q('.mini-fig img').evaluate(i=>i.decode());await shot('answer');
  await page.keyboard.press('ArrowRight');assert.match(await q('.rep-at').innerText(),/2 \/ 23/);
  await click('[data-move-by="-1"]');
  await q('.rep-at select').selectOption('18');await click('[data-flip]');await q('.rep-face summary').waitFor();
  await q('.rep-at select').selectOption('0');
  for(const [i,name] of [[1,'expert'],[0,'master']]){
   await click('[data-deck="'+i+'"]');assert.equal(await q('[data-deck="'+i+'"]').getAttribute('aria-pressed'),'true');
   if(w===1440){
    const dl=page.waitForEvent('download');await click('.rep-download a');const d=await dl;assert.equal(d.suggestedFilename(),name+'.apkg');
    assert(fs.readFileSync(await d.path()).equals(fs.readFileSync(path.resolve('anki/'+name+'.apkg'))));
   }
  }
  await page.goBack();await q('.school-track').waitFor();
  await go('field','[data-go=estimate]');await click('[data-go=estimate]');await q('[data-example]').waitFor();
  await shot('import');await click('[data-example]');await q('[data-plan="2"]').waitFor();await shot('price');
  const sums=await page.locator('[data-plan] small').allInnerTexts();console.log(w,sums);
  assert.deepEqual(sums.map(x=>+x.replace(/\D/g,'')),[21670,22100,21110]);
  await q('[data-fare=b]').fill('2000');assert.equal(await q('[data-plan="0"]').getAttribute('aria-pressed'),'true');
  await click('[data-plan="1"]');await click('.budget-line>summary');await click('.budget-line [data-go]');
  await q('[data-inspect="mb24-36b"]').waitFor();await page.goBack();await q('[data-fare=b]').waitFor();assert.equal(await q('[data-fare=b]').inputValue(),'2000');assert.equal(await q('[data-plan="1"]').getAttribute('aria-pressed'),'true');
  if(source&&w===1440){
   const f=fs.readFileSync(source);
   const payload=await page.evaluateHandle(({file})=>{const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(file)],'materials.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));return dt;},{file:[...f]});
   await q('.budget-drop').dispatchEvent('drop',{dataTransfer:payload});await q('[data-sheet]').waitFor();
   assert.match((await q('[data-plan] small').innerText()).replace(/\s/g,''),/18981,6/);await shot('xls');
   await q('[data-sheet]').selectOption('1');await q('[data-sheet]').selectOption('0');
  }
  const pickFile=async(sel,text)=>q(sel).setInputFiles({name:'prices.csv',mimeType:'text/csv',buffer:Buffer.from(text)});
  const a='Артикул;Наименование;Ед.;Кол-во;Цена А\n221-413;Клемма;шт;12;51\nmb24-36b;Щит;шт;1;7300';
  const b='Артикул;Наименование;Ед.;Кол-во;Цена Б\nmb24-36b;Щит;шт;1;7200\n221-413;Клемма;шт;12;53';
  await pickFile('[data-upload] input[type=file]',a);await q('[data-add-b]').waitFor();
  await pickFile('[data-file-b]',b);await q('[data-plan="2"]').waitFor();await shot('both');
  assert.equal(+(await q('[data-plan="2"] small').innerText()).replace(/\D/g,''),7812);
  await click('[data-restore]');await q('[data-add-b]').waitFor();
  await click('[data-paste]');await q('[data-paste-zone] textarea').fill('Артикул\tНазвание\tКол-во\tЦена А\tЦена Б\n221-413\tЗаказчик\t3\t40\t46\nZZ\tСвет\t1\t\t22');
  await click('[data-analyze]');await q('[data-plan="1"]').waitFor();
  await click('[data-ai]');const prompt=await q('[aria-label="Запрос для проверки"]').inputValue();
  assert(!prompt.includes('Заказчик')&&!prompt.includes('ZZ')&&prompt.includes('221-413'));
  await q('[aria-label="Запрос для проверки"]').waitFor();await page.waitForTimeout(360);await shot('ai');await page.keyboard.press('Escape');
  await click('[data-issues]');await shot('issues');
  await click('[data-issues]');const dl=page.waitForEvent('download');await click('[data-export]');assert.match(fs.readFileSync(await (await dl).path(),'utf8'),/Заказчик/);
  await click('[data-reset]');await q('[data-example]').waitFor();await click('[data-restore]');await q('[data-plan]').waitFor();
  await click('[data-reset]');await q('[data-example]').waitFor();
 }
 await go('repeat.redact','[data-flip]');await click('[data-flip]');await click('.rep-face summary');await q('[data-copy-mini]').waitFor();
 await click('[data-read-mini]');await q('[role=dialog]').waitFor();await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);assert.deepEqual(offsite,[]);console.log('Anki and estimate OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
