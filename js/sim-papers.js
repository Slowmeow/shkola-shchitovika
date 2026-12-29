/* Локальный ZIP читается по частям. HTML внутри архива никогда не открывается.
   Адреса берём только из библиотеки Школы, соответствие проверяем по SHA-256. */
(function(){
  'use strict';
  const S=window.SHK,esc=S.esc,papers=S.seriesPapers,base=url=>url.split('#')[0];
  const known=new Map(papers.map((p,i)=>[p.url,i]));
  const files=new Map(),products=new Map(),links=new Map(),ambiguous=new Set();
  let total=0,noPdf=0,duplicates=0,missing=0,busy='',feedback='',generation=0,display;
  function index(){
    if(products.size)return;
    for(const p of S.products){
      const key=p.brand+'|'+p.art;
      if(products.has(key))ambiguous.add(key);
      products.set(key,p);
      const urls=new Set(S.productDocs(p).map(([,u])=>base(u)).filter(u=>known.has(u)));
      if(!urls.size)noPdf++;
      for(const url of urls){
        if(!links.has(url))links.set(url,[]);
        links.get(url).push(p);total++;
      }
    }
  }
  function ok(value){if(!value)throw Error('Проверь целостность архива «Паспорта.zip» и наличие manifest.json.');}
  async function archive(file){
    ok(file.size>22&&file.size<1024**3);
    const part=async(a,n)=>new DataView(await file.slice(a,a+n).arrayBuffer());
    const end=await part(file.size-22,22);
    ok(end.getUint32(0,true)===0x06054b50);
    const size=end.getUint32(12,true),offset=end.getUint32(16,true),count=end.getUint16(10,true);
    ok(offset+size===file.size-22&&size<4e6&&count<1600);
    const dir=await part(offset,size),rows=new Map(),utf=new TextDecoder('utf-8',{fatal:true});
    for(let i=0,a=0;i<count;i++){
      ok(dir.getUint32(a,true)===0x02014b50);
      const m=k=>dir.getUint16(a+k,true),n=k=>dir.getUint32(a+k,true);
      const name=utf.decode(new Uint8Array(dir.buffer,a+46,m(28)));
      ok(!rows.has(name)&&!(m(8)&1));
      rows.set(name,{pos:n(42),packed:n(20),length:n(24),method:m(10)});
      a+=46+m(28)+m(30)+m(32);
    }
    const read=async name=>{
      const r=rows.get(name);
      ok(r&&r.length>0&&r.length<(name==='manifest.json'?1e6:40e6)&&r.packed<40e6&&[0,8].includes(r.method));
      const h=await part(r.pos,30);
      ok(h.getUint32(0,true)===0x04034b50&&h.getUint16(8,true)===r.method);
      const start=r.pos+30+h.getUint16(26,true)+h.getUint16(28,true);
      ok(start+r.packed<=offset);
      const raw=file.slice(start,start+r.packed);
      if(!r.method){ok(r.packed===r.length);return new Uint8Array(await raw.arrayBuffer());}
      const reader=raw.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const out=new Uint8Array(r.length);let at=0;
      try{
        while(true){
          const {value,done}=await reader.read();if(done)break;
          ok(at+value.length<=r.length);out.set(value,at);at+=value.length;
        }
        ok(at===out.length);return out;
      }finally{await reader.cancel().catch(()=>{});}
    };
    const hashes=JSON.parse(utf.decode(await read('manifest.json')));
    const byHash=new Map();
    for(const p of papers){
      const h=hashes[p.url];
      if(!/^[a-f0-9]{64}$/.test(h))continue;
      if(!byHash.has(h))byHash.set(h,[]);
      byHash.get(h).push(p.url);
    }
    ok(byHash.size);
    return {read,byHash,names:[...rows.keys()].filter(k=>/\.pdf$/i.test(k))};
  }
  const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  async function load(file){
    const token=++generation;
    busy='Читаю оглавление…';feedback='';display?.();
    try{
      const {read,byHash,names}=await archive(file);
      const next=new Map();let extra=0,bad=0;
      for(const [i,name] of names.entries()){
        if(token!==generation)return;
        if(i%12===0){busy='Проверяю PDF · '+(i+1)+' / '+names.length;display?.();}
        try{
          const bytes=await read(name);
          ok(String.fromCharCode(...bytes.slice(0,5))==='%PDF-');
          const h=await digest(bytes),urls=byHash.get(h);
          if(!urls){bad++;continue;}
          for(const url of urls){
            if(next.has(url))extra++;
            else next.set(url,async()=>{const b=await read(name);ok(await digest(b)===h);return b;});
          }
        }catch{bad++;}
      }
      if(token!==generation)return;
      ok(next.size);files.clear();next.forEach((v,k)=>files.set(k,v));
      duplicates=extra;missing=bad;
      feedback='Архив проверен. Файлы останутся только в этой вкладке.';
    }catch{if(token===generation)feedback='Не удалось прочитать комплект. Выбери «Паспорта.zip» в актуальной версии браузера.';}
    finally{if(token===generation){busy='';display?.();}}
  }
  function action(url,label){
    const index=known.get(base(url));
    const page=Number(/#page=(\d+)/.exec(url)?.[1])||0;
    const suffix=page?' · стр. '+page:'';
    if(files.has(base(url)))return '<button class="btn" data-localpdf="'+index+'" data-page="'+page+'">'+esc(label)+suffix+' · с диска ↗</button>';
    return '<a class="btn" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+suffix+' ↗</a>';
  }
  async function open(button){
    const p=papers[Number(button.dataset.localpdf)],get=files.get(p?.url);
    if(!get)return;
    const tab=window.open('about:blank','_blank');
    try{
      if(tab)tab.opener=null;
      const data=await get();
      if(!tab){S.saveFile(p.name+'.pdf',data,'application/pdf');return;}
      const url=URL.createObjectURL(new Blob([data],{type:'application/pdf'}));
      tab.location.replace(url+(+button.dataset.page?'#page='+Number(button.dataset.page):''));
      setTimeout(()=>URL.revokeObjectURL(url),120000);
    }catch{tab?.close();S.toast('Файл недоступен. Выбери архив ещё раз.');}
  }
  function docs(p){
    return S.productDocs(p).map(([label,url])=>{
      // Стр. 1 документа ВА47-29 описывает назначение. Стр. 2 содержит чертёж монтажа.
      if(p.sid==='iek-va4729'&&base(url)===papers.find(x=>x.url.includes('efc38a282dae17a0'))?.url)url=base(url)+'#page=2';
      return action(url,label);
    }).join('')||'<span>Документ для этого исполнения не привязан.</span>';
  }
  function mount(el,p){
    index();
    el.innerHTML=`<div class="sim-line"><label class="btn">${S.icon('upload')}Паспорта.zip<input hidden type="file" accept=".zip"></label><button class="btn" data-detach>Отключить</button></div><div role="status"></div>
      <input class="inp" type="search" placeholder="Изделие, артикул или документ" aria-label="Поиск документов">
      <div data-match></div><div data-found></div><button class="btn" data-more>Ещё документы</button>`;
    const $=q=>el.querySelector(q),q=$('[type=search]');
    if(p)q.value=p.art;
    const fold=x=>x.toLowerCase().replace(/ё/g,'е').replace(/[- .]/g,'');
    const rows=papers.map((pd,i)=>({pd,i,key:fold([pd.brand,pd.name,pd.kind,pd.type,...(links.get(pd.url)||[]).map(d=>d.art+' '+d.name)].join(' '))}));
    let limit=8;
    function paint(){
      const matches=rows.filter(r=>r.key.includes(fold(q.value)));
      $('[data-match]').textContent='Документов по запросу · '+matches.length;
      $('[data-found]').innerHTML=matches.slice(0,limit).map(({pd,i})=>`<section class="sim-row"><b>${esc(pd.brand+' · '+pd.name)}</b><small>${esc(pd.type)} · ${pd.pages} стр. · артикулов ${links.get(pd.url)?.length||0}</small><div class="sim-line">${action(pd.url,'Открыть PDF')}${links.has(pd.url)?'<a href="#products.paper-'+i+'" data-go="products.paper-'+i+'">Изделия</a>':''}</div></section>`).join('')||'<p>Совпадений нет. Уточни артикул или название серии.</p>';
      $('[data-more]').hidden=matches.length<=limit;
    }
    let prev=-1;
    display=()=>{
      $('[role=status]').innerHTML=`<p>${esc(busy||feedback||'Без архива ссылки открывают документы производителя.')}</p>
        <details><summary>${S.products.length} изделий · ${papers.length} PDF · ${papers.filter(d=>/паспорт/i.test(d.type)).length} паспортов</summary>
        <p>Связей с реестром PDF · ${total}. Без связи · ${noPdf}. Неоднозначных пар «производитель и артикул» · ${ambiguous.size}. Повторов URL · ${papers.length-known.size}.</p>
        <p>${files.size?'На диске · '+files.size+'. Недоступны · '+(papers.length-files.size)+'. Повторных файлов · '+duplicates+'. Не распознано · '+missing+'.':'Локальный комплект не выбран.'} Доступность сайта изготовителя не проверяется автоматически.</p></details>`;
      $('[data-detach]').hidden=!files.size&&!busy;
      if(prev!==files.size){paint();prev=files.size;}
    };
    $('[data-detach]').onclick=()=>{generation++;files.clear();busy=feedback='';display();};
    $('[type=file]').onchange=e=>{if(e.target.files[0])load(e.target.files[0]);e.target.value='';};
    q.oninput=()=>{limit=8;paint();};$('[data-more]').onclick=()=>{limit+=12;paint();};display();
    return ()=>{display=null;};
  }
  S.simPapers={mount,docs,open};
})();
