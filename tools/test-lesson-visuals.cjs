// Из корня проекта после запуска сервера на 8783. Необязательные аргументы — URL и папка снимков.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8783/index.html';
const target=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
    page.setDefaultTimeout(45000);
    const errors=[];
    page.on('pageerror',err=>{errors.push(err.message);if(errors.length<4)console.log(err.stack.slice(0,300))});
    const $=s=>page.locator(s).first(), c=s=>$(s).click();
    const shot=async n=>{if(target)await page.screenshot({path:path.join(target,n+'.png')});};
    const sizes=[[1440,960],[390,844],[320,690]];
    const go=async id=>{await page.goto(base+'#lesson.'+id);await page.locator('.reader h1').waitFor()};
    await go('ohm.task2');
    await $('[data-problem="1"][aria-pressed=true]').waitFor();
    assert.match(await $('.prob:not([hidden]) .pq').innerText(),/0,5 Ом/);
    await shot('anki-task');
    await go('ohm');await page.waitForFunction(()=>SHK.current.task==null);
    for (const [width,height] of sizes){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>SHK.render('lesson.ohm'));
      await c('[data-play-tab]');await c('[data-nextpage]');
      await $('.lv-theory:not([hidden])').waitFor();await shot('learn-'+width);
      await page.getByRole('button',{name:'Задачи',exact:true}).first().click();
      await c('[data-problem="0"]');
      const p='.prob:not([hidden]) ';
      await shot('exercise-'+width);
      await c(p+'[data-letter="0"]');assert.match(await $(p+'.lv-result').innerText(),/U = I/);
      await c(p+'[data-letter="1"]');
      await $(p+'input[inputmode]').fill('8,7');await c(p+'[data-verify]');
      assert.equal(await $(p+'[role=status]').getAttribute('data-ok'),'true');
      await page.locator(p+'[data-lens]').filter({hasText:'График'}).first().click();
      const slider=$(p+'input[type=range]');
      const before=await $(p+'.lv-reading strong').innerText();
      await slider.press('ArrowRight');assert.notEqual(before,await $(p+'.lv-reading strong').innerText());
      await c(p+'[data-rewind]');assert.equal(before,await $(p+'.lv-reading strong').innerText());
      await $(p+'.lv-board').evaluate(x=>x.scrollIntoView({block:'center'}));
      const plot=await $(p+'.lv-curve').boundingBox();
      await page.mouse.move(plot.x+plot.width*0.4,plot.y+plot.height/2);
      await page.mouse.down();await page.mouse.move(plot.x+plot.width*0.8,plot.y+plot.height/2,{steps:4});await page.mouse.up();
      assert.notEqual(before,await $(p+'.lv-reading strong').innerText());
      await c(p+'[data-rewind]');
      await $(p+'.lv-board').evaluate(x=>x.scrollIntoView({block:'center'}));await shot('curve-'+width);
      await c(p+'summary');await c(p+'[data-choice="1"]');await shot('answer-'+width);
      await c('[data-nextpage]');assert.equal(await $('[data-problem="1"]').getAttribute('aria-pressed'),'true');
      await c('[data-problem="2"]');await $(p+'textarea').fill('Отдельный черновик');
      await page.reload();await $(p+'textarea').waitFor();
      assert.equal(await $(p+'textarea').inputValue(),'Отдельный черновик');
      await c(p+'summary');await c(p+'.lv-theory-link');await $('.lv-theory:not([hidden])').waitFor();
      await page.getByRole('button',{name:'Задачи',exact:true}).first().click();
      await c('[data-problem="0"]');assert.equal(await $(p+'input[inputmode]').inputValue(),'8,7');
      await page.evaluate(()=>SHK.render('lesson.danger'));
      await page.selectOption('#jumpSection','3');
      await c('.lv-comparison:not([hidden]) .lv-compare');await $('.lv-pair select').selectOption({index:2});await shot('compare-'+width);await page.keyboard.press('Escape');
      console.log('smoke',width);
    }
    for (const [width,height] of sizes){
      await page.setViewportSize({width,height});
      const report=await page.evaluate(async w=>{
        const S=SHK, lessons=S.course.flatMap(m=>m.lessons),issues=[];
        const report={tasks:0,ch:0,charts:0,compare:0,graded:0,issues};
        const issue=(s)=>{if(issues.length<20)issues.push(s)};
        document.documentElement.dataset.theme=w===390?'dark':'light';
        const testSize=(name)=>{
          if(document.documentElement.scrollWidth>innerWidth+1)issue(name+':'+document.documentElement.scrollWidth);
        };
        const testPane=(el,key)=>{
          if(!el||!el.getClientRects().length||!el.querySelector('img,svg:not(.ic)'))issue(key+' missing');
          if(el.scrollWidth>el.clientWidth+1)issue(key+' wide');
          for(const btn of el.querySelectorAll('[data-lens][aria-pressed]')){
            btn.click();
            if(el.querySelector('.lv-curve')){
              const chart=el.querySelector('.lv-reading');
              const slider=el.querySelector('input[type=range]');
              for(const x of [slider.min,slider.max]){
                slider.value=x;slider.dispatchEvent(new Event('input'));
                if(/NaN|∞|undefined|Infinity/.test(chart.textContent+el.querySelector('.lv-curve').outerHTML))issue(key+' value');
              }
              el.querySelector('[data-rewind]').click();
              report.charts++;
            }
            if(el.querySelector('.lv-photo img')?.src==null && !el.querySelector('svg:not(.ic)'))issue(key+' media');
            if(el.scrollWidth>el.clientWidth+1)issue(key+' display wide');
          }
        };
        for(const [j,l] of lessons.entries()){
          const id=l.id;
          S.render('lesson.'+id);
          const root=document.querySelector('.reader');
          const jump=root.querySelector('#jumpSection');
          const bottom=root.querySelector('[data-nextpage]');
          const headings=root.querySelectorAll('article>h2').length;
          for(let n=1;n<=headings;n++){
            jump.value=String(n);jump.dispatchEvent(new Event('change'));
            const key=id+' chapter '+n;
            const lens=root.querySelector('article .lv-visual:not([hidden])');
            testPane(lens,key);
            testSize(key);
            report.compare+=root.querySelectorAll('.lv-comparison:not([hidden]) .lv-compare').length;
            report.ch++;
          }
          bottom.click();
          for(const [i,p] of l.problems.entries()){
            const key=id+' exercise '+(i+1);
            root.querySelector('[data-problem="'+i+'"]').click();
            const frame=root.querySelector('.prob:not([hidden])');
            if(!frame||!frame.getClientRects().length)throw Error(key+' hidden');
            testPane(frame.querySelector('.lv-visual'),key);
            const input=frame.querySelector('input[inputmode]');
            if(input){
              const value=p.a.replace(/[^0-9,]/g,'');
              input.value=value;frame.querySelector('[data-verify]').click();
              if(frame.querySelector('.lv-verdict').dataset.ok!=='true')issue(key+' numeric');
              report.graded++;
            }
            frame.querySelector('summary').click();
            if(!frame.querySelector('.answer').getClientRects().length)issue(key+' no answer');
            testSize(key);report.tasks++;
          }
          if(j%8===0)await new Promise(r=>requestAnimationFrame(r));
        }
        return report;
      },width);
      console.log(width,JSON.stringify(report));
      assert.equal(report.tasks,444);
      assert.equal(report.ch,378);
      assert(report.charts>=60);
      assert(report.graded>=60);
      assert.deepEqual(report.issues,[]);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
