const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(13000);
 await page.addLocatorHandler(page.locator('.lvlup [data-ok]'),async b=>b.click());
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))});
 const base=process.argv[2]||'http://127.0.0.1:8783/index.html';
 const q=s=>page.locator(s).first(),click=async s=>q(s).click();
 const snap=async n=>{if(process.argv[3])await page.screenshot({path:process.argv[3]+'/'+n+'.png'})};
 await page.goto(base+'#course');
 for(const [width,height] of [[1440,970],[390,844],[320,680]]){
  await page.setViewportSize({width,height});
  await page.evaluate(w=>document.documentElement.dataset.theme=w===320?'dark':'light',width);
  await snap('course-'+width);
  await click('[data-go=onsite]');await q('.job h1').waitFor();
  await snap('work-'+width);
  await click('[data-job-photo]');await q('.photo-lab img').evaluate(img=>img.decode());await page.keyboard.press('Escape');
  await click('[data-job-mode="1"]');await click('[data-job-pick="1"]');await q('.job-result.again').waitFor();
  await page.keyboard.press('1');await q('.job-result.good').waitFor();await snap('result-'+width);
  await click('[data-job-reset]');await click('[data-job-pick="0"]');await click('.job-actions a');await page.waitForURL(/onsite.flip/);
  if(width<1100){await click('[data-job-menu]');await click('.job-list a[href="#onsite.light"]');await page.waitForURL(/onsite.light/)}
  await click('.job-dive summary');await click('.job-links a');await q('.reader').waitFor();await page.goBack();await q('.job').waitFor();
  await click('[data-tts]');await q('.sheet-body').waitFor();await page.keyboard.press('Escape');
  await page.reload();await q('.job').waitFor();
  const report=await page.evaluate(async w=>{
    const S=SHK,list=S.fieldCases;
    const find=s=>document.querySelector(s),bad=[];
    const verify=(c,t)=>{if(document.documentElement.scrollWidth>innerWidth+1)bad.push([c.id,t,document.documentElement.scrollWidth]);};
    for (const c of list){
      S.render('onsite.'+c.id);if(!S.lessonIndex[c.lesson])throw Error(c.lesson);
      await find('.job-photo img').decode();verify(c,'before');
      const orig=find('[data-job-plot]').innerHTML;find('[data-job-mode="1"]').click();
      if(orig===find('[data-job-plot]').innerHTML)bad.push(c.id+' no change');
      find('.job-dive').open=true;verify(c,'open');
      const slide=find('[data-job-input]');
      if(slide){
        const prev=find('[data-job-plot]').innerHTML;slide.value=slide.max;
        slide.dispatchEvent(new Event('input',{bubbles:true}));
        if(prev===find('[data-job-plot]').innerHTML)bad.push(c.id+' slider');
        verify(c,'range');find('[data-job-home]').click();
      }
      for(const i of [(c.correct+1)%3,(c.correct+2)%3,c.correct]){
        find('[data-job-pick="'+i+'"]').click();verify(c,'answer');
        if(!find('.job-result').textContent.includes(c.why[i]))throw Error('wrong explanation '+c.id);
      }
    }
    const xp=Object.entries(S.store.data.xp).filter(([id])=>id.startsWith('job:')).reduce((t,[,a])=>t+a[0],0);
    return {w,count:list.length,xp,bad};
  },width);
  console.log(report);assert.equal(report.count,24);assert.equal(report.xp,240);assert.deepEqual(report.bad,[]);
  await click('[data-go=course]');await q('.school-track').waitFor();
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;})
