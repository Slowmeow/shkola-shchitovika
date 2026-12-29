// Из корня проекта после python tools/build.py и запуска сервера на 8783.
// node tools/test-lab.cjs [путь-к-библиотеке.shkcad]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:8783/index.html#lab');
    const go=async r=>page.evaluate(r=>{SHK.render(r);},r);
    const click=async selector=>page.locator(selector).first().click();
    const counts=await page.evaluate(()=>{
      const {media,products,course}=SHK;
      const lessons=new Set(course.flatMap(x=>x.lessons.map(l=>l.id)));
      for(const row of media){
        if(!row.author||!row.source||!row.license||row.lessons?.some(id=>!lessons.has(id)))throw Error(row.filename);
      }
      for(const row of products){
        if(!row.name||!row.art||!row.spec.length||!row.link.startsWith('https://')||row.docs.some(d=>!d[1].startsWith('https://')))throw Error(row.art);
      }
      if(new Set(products.map(d=>d.art.toLowerCase())).size!==products.length)throw Error('Повтор артикула');
      return {files:media.map(x=>x.filename),products:products.length};
    });
    for(const file of counts.files)assert(fs.statSync('img/'+file).size>500);
    console.log('Медиа',counts.files.length,'· артикулов',counts.products);
    for(const width of [1440,390,320]){
      await page.setViewportSize({width,height:840});
      for(const route of ['project.garage','home','ref','ref.tables','field.rules','profile.set','practice','practice.games','course','lesson.mcb','products','lab.films','lab']){
        await go(route);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,width+' '+route);
        assert(!await page.locator('#view').getByText('Не получилось открыть',{exact:false}).count(),route);
      }
      await click('[data-pin="1"]');
      assert.match(await page.locator('.lab-reply').innerText(),/Попробуй/);
      for(const n of [6,4,7,3,0,2,1,5]){
        await click('[data-pin="'+n+'"]');
        assert.match(await page.locator('.lab-reply').innerText(),/Верно/);
        await click('[data-next-part]');
      }
      await click('[data-again]');
      await go('lab.films');
      for(const b of await page.locator('[data-film-index]').all()){
        await b.click();
        if(await page.locator('video').count()){
          await page.locator('video').evaluate(async el=>{await el.play();el.pause();});
        }else{
          await click('[data-play-gif]');
          await page.locator('.moving-example').evaluate(el=>el.decode());
          await click('[data-stop]');
        }
      }
      await go('products');
      await click('[data-compare]');
      assert.equal(await page.locator('.prod-column').count(),2);
      await page.locator('[data-model-search]').fill('MKM14-N-24-31-Z');
      assert.equal(await page.locator('.prod-column').count(),1);
      assert.match(await page.locator('.prod-title').innerText(),/ЩРн-24/i);
    }
    if(process.argv[2]){
      await click('[data-inspect]');
      await page.setInputFiles('[data-spin] input',process.argv[2]);
      await page.waitForSelector('canvas');
      const pack=await page.evaluate(async()=>{
        const T=await SHK.loadThree(),file=document.querySelector('[data-spin] input').files[0];
        const raw=await file.arrayBuffer();
        const rows=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,12,new DataView(raw).getUint32(8,true))));
        let tris=0;
        for(const row of rows){
          const [sid,poles]=row.key.split(':'),session=await SHK.cad.start({devs:[{sid,poles}]});
          const geo=SHK.cad.geometry(T,session.items.get(row.key),Infinity);
          if(geo.index.count!==3*row.tri||geo.attributes.position.count!==row.count)throw Error(row.key);
          const size=geo.boundingBox.getSize(new T.Vector3()).toArray();
          if(size.some((x,i)=>Math.abs(x-row.size[i])>.08))throw Error(row.key+' size '+size);
          geo.dispose();tris+=row.tri;
        }
        return [rows.length,tris];
      });
      console.log('Проверено сеток и треугольников',pack);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
