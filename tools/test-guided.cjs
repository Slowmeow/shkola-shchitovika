// Из корня проекта после сборки и запуска локального сервера.
// node tools/test-guided.cjs [URL index.html] [папка снимков]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8783/index.html';
const directory=process.argv[3];
if(directory)require('node:fs').mkdirSync(directory,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    for(const [width,height] of [[1440,960],[390,844],[320,680]]){
      const ctx=await browser.newContext({viewport:{width,height},colorScheme:width===390?'dark':'light',hasTouch:width<500,isMobile:width<500,serviceWorkers:'block',reducedMotion:'reduce'});
      const page=await ctx.newPage();page.setDefaultTimeout(7500);
      const issues=[];
      page.on('pageerror',e=>{issues.push(e.message);console.error(e.stack);});
      const q=sel=>page.locator(sel).first();
      const press=s=>width<500?q(s).tap():q(s).click();
      const close=()=>page.keyboard.press('Escape');
      const area=name=>press('[data-pane="'+name+'"]');
      const inspect=()=>page.evaluate(()=>{
        const cfg=SHK.getBuilderCfg(), model=SHK.engine.build(cfg);
        return {width:model.layout.W,count:cfg.lines.length,last:cfg.lines.at(-1)?.name,kw:cfg.lines.at(-1)?.p,device:model.lines.at(-1)?.devId};
      });
      const snap=async label=>{
        const extra=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.querySelector('.sheet')?document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth:0]);
        assert(extra.every(x=>x<=1),label+' '+width+' '+extra);
        if(directory){
          await q('#toast').waitFor({state:'hidden',timeout:11500});
          await page.screenshot({path:path.join(directory,label+'-'+width+'.png')});
        }
      };
      await page.goto(base+'#builder');await q('.gs .st-visual').waitFor();
      if(directory){await page.waitForTimeout(900);await q('.xp-pop').waitFor({state:'hidden'});}
      const original=await inspect();
      await snap('board');
      for(const b of ['.gs-exit','.gs-help','[data-save]'])assert(await q(b+' .ic').isVisible(),b);
      await press('[data-gs-help]');await press('[data-demo-add]');await press('[data-next-demo]');await press('[data-choose="1"]');
      assert(await q('.gs-slide .glow').isVisible());
      await snap('guide');await press('[data-next-demo]');
      const before=await q('.gs-play output').innerText();
      await q('#gsWatt').press('ArrowRight');assert.notEqual(before,await q('.gs-play output').innerText());
      await press('[data-next-demo]');await press('[data-move-demo]');
      await press('[data-next-demo]');await press('[data-pin-demo="0"]');await press('[data-pin-demo="1"]');
      await snap('wire-demo');await press('[data-reset-demo]');await close();assert.deepEqual(await inspect(),original);
      await press('[data-cabinet]');await press('[data-width="18"]');await q('#gsReserve').press('ArrowRight');await snap('size');await close();
      assert.equal((await inspect()).width,original.width);
      await press('[data-cabinet]');await press('[data-width="18"]');await press('[data-use-size]');
      assert.equal((await inspect()).width,18);await press('[data-undo]');assert.equal((await inspect()).width,original.width);
      await area('checks');await snap('check');
      if(await q('[data-step-review="1"]').count()){const txt=await q('.gs-current p').textContent();await press('[data-step-review="1"]');assert.notEqual(await q('.gs-current p').textContent(),txt);await press('[data-step-review="-1"]');}
      await area('scheme');await press('.st-focus');await q('.gs-stripe.on').waitFor();await snap('scheme');
      const sl=await q('.gs-scheme .sl-svg').boundingBox();assert(sl.width>=width*.49,'Размер схемы '+sl.width);
      await press('[data-cancel-focus]');
      await press('[data-add]');await q('[data-lookup]').fill('уличное освещение');await snap('find');
      assert(await q('[data-k="light-out"]').isVisible());
      assert(!await q('[data-k="oven"]').isVisible());
      await press('[data-k="light-out"]');assert.equal(await q('#lRoom').inputValue(),'out');
      await q('#lName').fill('Двор');await q('#lP').fill('0.75');await q('#lP').blur();await snap('line');
      await press('[data-line-store]');await press('.gs-line-actions [data-close]');
      assert.equal((await inspect()).count,original.count+1);
      const text=await q('.gs-scheme .sl-svg').textContent();assert(text.includes('Двор')&&text.includes('0,75'));
      await press('[data-save]');await page.reload();await q('.gs .st-visual').waitFor();
      await press('[data-add]');await press('[data-saved-line="0"]');assert.equal(await q('#lName').inputValue(),'Двор');
      assert.equal(await q('#lP').inputValue(),'0.75');await press('[data-line-remove]');assert.equal((await inspect()).count,original.count+1);
      await area('lines');await press('[data-add]');await press('[data-k="custom"]');
      const long='Насосная станция с длинным названием в техническом помещении';
      await q('#lName').fill(long);await press('[data-line-store]');await close();
      assert.equal((await inspect()).last,long);await snap('lines');
      await press('[data-add]');await press('[data-remove-saved="0"]');await close();
      await area('panel');await press('[data-toeditor]');await q('.ed-canvas svg').waitFor();
      await press('[data-ed-guide]');await q('[data-move-demo]').waitFor();await close();
      await snap('editor');await press('.gs-ed-help [data-go="builder"]');
      await q('.gs .st-visual').waitFor();assert.equal((await inspect()).last,long);
      await press('.gs-exit');await page.waitForURL(/#home$/);await q('#view[data-screen=home]').waitFor();await q('.topbar').waitFor();
      assert.deepEqual(issues,[]);await ctx.close();
      console.log(width,'OK');
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
