const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const context=await browser.newContext({viewport:{width:1440,height:960},serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(4500);
 const errors=[];
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 page.on('console',m=>{if(m.type()==='error') console.error('console',m.text().slice(0,200))});
 const go=async r=>{await page.goto((process.argv[2]||'http://127.0.0.1:8783/index.html')+'#'+r);await page.waitForTimeout(250);};
 const $=s=>page.locator(s).first(), click=s=>$(s).click(), shot=async n=>{await page.waitForTimeout(210);await page.screenshot({path:n+'.png'});};
 const size=(width,height)=>page.setViewportSize({width,height});

page.setDefaultTimeout(20000);

const path=process.argv[3]; if(path) require('fs').mkdirSync(path,{recursive:true});
const bad=[],offsite=[];
const url=process.argv[2]||'http://127.0.0.1:8783/index.html';
page.on('request',req=>{
  if(/^https?:/.test(req.url())&&(new URL(req.url()).origin!==new URL(url).origin || req.method()!=='GET'|| req.url().includes('TrialMarker')))offsite.push(req.resourceType());
});
await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('violation '+e.violatedDirective)));
page.on('console',m=>{if(m.text().startsWith('violation '))bad.push(m.text())});
await go('course');await $('.quest-path').waitFor();
const overflow=async sel=>assert(await $(sel).evaluate(e=>e.scrollWidth-e.clientWidth<2),sel);
const playGame=async w=>{
  await go('lesson.ohm');
  await $('[data-play-tab]').click();
  if(await $('[data-retry]').count())await click('[data-retry]');
  await click('[data-show="0"]');await $('.photo-lab img').waitFor();await click('[data-pin="1"]');await page.keyboard.press('Escape');
  await click('[data-experiment]');const stat=$('.mis-bench strong'),x=await stat.innerText();
  await $('.mis-bench input').press('ArrowRight');assert.notEqual(x,await stat.innerText());
  await click('.mis-bench button:not([data-pick])');assert.equal(x,await stat.innerText());await page.keyboard.press('Escape');
  await click('.quest-tools [data-show]');await $('.moving-example').evaluate(img=>img.decode());await click('[data-stop]');await page.keyboard.press('Escape');
  await click('[data-move="1"]');await click('[data-move="0"]');await click('[data-step]');
  await click('[data-read]');await click('[data-play-tab]');
  await click('[data-move="0"]');await click('.quest-end [data-mission-go]');await page.waitForURL(/lesson.resistivity/);await page.goBack();await $('[data-retry]').waitFor();await page.reload();await $('[data-retry]').waitFor();
  await go('lesson.rcd');await click('.quest-tools [data-show]');await page.waitForFunction(()=>document.querySelector('.photo-lab video')?.currentTime>0);await page.keyboard.press('Escape');
  await go('claude');await click('[data-compose]');await $('#rqText').fill('TrialMarker '.repeat(125));
  await click('[data-public] summary');await overflow('.sheet-body');if(path) await shot(path+'/privacy-'+w);
  const a=await $('[data-ghgo]').getAttribute('href');
  assert.equal(a,'https://github.com/Slowmeow/shkola-shchitovika/issues/new?labels=razbor');
  await click('[data-ty] [data-v=progress]');assert(!await $('[data-ghgo]').isVisible());
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{
    const cfg=SHK.engine.defaultCfg();cfg.name='TrialMarker';cfg.lines[0].name='TrialMarker';cfg.prices={note:'TrialMarker'};cfg.privateNote='TrialMarker';
    SHK.sync.compose({type:'panel',cfg});
  });
  assert(!(await $('[data-preview]').textContent()).includes('TrialMarker'));
  await click('.sheet-body details:not([data-public]) summary');await overflow('.sheet-body');if(path) await shot(path+'/preview-'+w);
  await page.keyboard.press('Escape');
};
for(const [w,h] of [[1440,960],[390,844],[320,690]]){await size(w,h); await playGame(w);console.log('ok',w)}
await go('builder.3d');await page.waitForSelector('.vol-render canvas');
console.log('3D ready');assert.deepEqual(errors,[]);assert.deepEqual(offsite,[]);assert.deepEqual(bad,[]);
console.log('no cross-origin, no CSP violations');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
