/* Локальный импорт смет. Разбираем данные таблиц, не открываем саму книгу в офисном приложении. */
(function(){
  'use strict';
  const MB=1024*1024;
  const max={file:12*MB, expanded:48*MB, xml:10*MB, rows:25000, cols:256, cells:150000, slots:800000, chars:6000000, cell:32767};
  const tooBig='Смета слишком велика. Оставь нужные листы или разбей файл на части.';
  const invalid='Структура файла XLSX повреждена. Сохрани копию книги заново или выбери CSV.';
  const assert=(ok,message=invalid)=>{if(!ok)throw new Error(message);};
  const warnFormula='Формулы не вычисляются. Показаны сохранённые результаты, которые могут устареть.';
  function budget(){
    let rows=0,cells=0,chars=0,slots=0;
    return {
      row(n){rows+=n;assert(rows<=max.rows,tooBig);},
      value(value){
        chars+=value.length;
        assert(value.length<=max.cell&&chars<=max.chars&&++cells<=max.cells,tooBig);
        return value;
      },
      width(n){slots+=n;assert(n<=max.cols&&slots<=max.slots,tooBig);}
    };
  }
  function decode(bytes,warnings){
    if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes);
    if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes);
    try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
    catch{
      warnings.add('Текст прочитан в кодировке Windows-1251. Проверь русские названия.');
      return new TextDecoder('windows-1251').decode(bytes);
    }
  }
  // Разделители внутри кавычек и десятичные запятые не участвуют в выборе формата.
  function separator(text){
    const hits={'\t':0,';':0,',':0};
    let quoted=false,lines=0;
    for(let i=0;i<Math.min(text.length,65536)&&lines<60;i++){
      const c=text[i];
      if(c==='"'){
        if(quoted&&text[i+1]==='"')i++;
        else if(quoted||i===0||'\n,;\t'.includes(text[i-1]))quoted=!quoted;
      }
      else if(!quoted){
        if(c==='\n'||(c==='\r'&&text[i+1]!=='\n'))lines++;
        else if(c==='\t'||c===';')hits[c]++;
        else if(c===','&&!(/\d/.test(text[i-1])&&/\d/.test(text[i+1])))hits[c]++;
      }
    }
    if(hits['\t'])return '\t';
    if(hits[';'])return ';';
    if(hits[',']||/^\s*\d+,\d+,\d+/m.test(text))return ',';
    return '\t';
  }
  function readText(text,name,warnings){
    assert(text.length<=max.file&&!text.includes('\0'),'Нужна текстовая таблица CSV, TSV или книга XLSX.');
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    const hint=/^sep=([;\t,])\n/i.exec(text);
    if(hint)text=text.slice(hint[0].length);
    const sep=hint?hint[1]:separator(text), rows=[],limit=budget();
    let row=[],value='',quoted=false;
    const field=()=>{
      if(/^\s*=/.test(value))warnings.add('Выражения в текстовой таблице остались текстом.');
      row.push(limit.value(value));
      assert(row.length<=max.cols,tooBig);
      value='';
    };
    const end=()=>{field();limit.row(1);limit.width(row.length);rows.push(row);row=[];};
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(quoted){
        if(c==='"'){
          if(text[i+1]==='"'){value+='"';i++;}
          else quoted=false;
        }else value+=c;
      }else if(c==='"'&&!value)quoted=true;
      else if(c===sep)field();
      else if(c==='\n')end();
      else value+=c;
      assert(value.length<=max.cell,tooBig);
    }
    assert(!quoted,'В таблице не закрыты кавычки. Проверь строку с переносом текста.');
    if(value||row.length||text.endsWith('"'))end();
    return [{name,rows}];
  }
  const crcTable=Uint32Array.from({length:256},(_,i)=>{
    for(let k=0;k<8;k++)i=(i&1)?0xedb88320^(i>>>1):i>>>1;
    return i;
  });
  function crc32(data){
    let sum=-1;
    for(const n of data)sum=(sum>>>8)^crcTable[(sum^n)&255];
    return (sum^-1)>>>0;
  }
  // Читаем каталог ZIP один раз. В память распаковываются лишь нужные XML.
  function archive(bytes){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    const decodeUTF8=data=>new TextDecoder('utf-8',{fatal:true}).decode(data);
    let tail=bytes.length-22;
    const stop=Math.max(0,tail-65535);
    while(tail>=stop&&(u32(tail)!==0x06054b50||tail+22+u16(tail+20)!==bytes.length))tail--;
    assert(tail>=stop);
    const count=u16(tail+10),dir=u32(tail+16);
    assert(u32(tail+4)===0&&count===u16(tail+8)&&dir+u32(tail+12)===tail);
    assert(count<=1024,tooBig);
    const index=new Map(),used=new Set();
    let at=dir,total=0;
    for(let n=0;n<count;n++){
      assert(at+46<=tail&&u32(at)===0x02014b50);
      const flags=u16(at+8),method=u16(at+10),crc=u32(at+16),packed=u32(at+20),size=u32(at+24);
      const length=u16(at+28),offset=u32(at+42);
      assert(!(flags&1),'Книга защищена паролем. Сохрани отдельную незашифрованную копию.');
      assert(length>0&&length<=1024&&at+46+length<=tail);
      const name=decodeUTF8(bytes.subarray(at+46,at+46+length));
      assert(!index.has(name)&&!name.startsWith('/')&&!name.includes('\\')&&!name.split('/').includes('..'));
      assert(offset+30<=dir&&u32(offset)===0x04034b50&&u16(offset+8)===method&&u16(offset+6)===flags);
      const start=offset+30+u16(offset+26)+u16(offset+28);
      assert(start+packed<=dir&&decodeUTF8(bytes.subarray(offset+30,offset+30+u16(offset+26)))===name);
      total+=size;
      assert(total<=max.expanded,tooBig);
      index.set(name,{start,packed,size,method,crc});
      at+=46+length+u16(at+30)+u16(at+32);
    }
    assert(at===tail);
    async function xml(name,root){
      const entry=index.get(name);
      assert(entry&&!used.has(name));used.add(name);
      const {start,packed,size,method,crc}=entry;
      assert(size<=max.xml,tooBig);
      let data=bytes.subarray(start,start+packed);
      if(method===8){
        assert(typeof DecompressionStream==='function','Обнови браузер для чтения XLSX или сохрани файл в CSV.');
        const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        const result=new Uint8Array(size);
        let cursor=0;
        try{
          while(true){
            const {done,value}=await stream.read();
            if(done)break;
            assert(cursor+value.length<=size,tooBig);
            result.set(value,cursor);cursor+=value.length;
          }
          assert(cursor===size);
        }finally{await stream.cancel().catch(()=>{});}
        data=result;
      }else assert(method===0&&size===packed);
      assert(crc32(data)===crc);
      const text=decodeUTF8(data);
      // Не принимаем DTD, объявления сущностей, стили обработки и большие деревья разметки.
      assert(!/<!\s*(DOCTYPE|ENTITY)|<\?(?!xml\s)/i.test(text));
      let tags=0;
      for(let pos=text.indexOf('<');pos>=0;pos=text.indexOf('<',pos+1))assert(++tags<=750000,tooBig);
      const doc=new DOMParser().parseFromString(text,'application/xml');
      assert(doc.documentElement.localName===root&&!doc.getElementsByTagNameNS('*','parsererror').length);
      return doc.documentElement;
    }
    return {xml,has:name=>index.has(name)};
  }
  const children=(el,tag)=>Array.from(el?.children||[]).filter(n=>n.localName===tag);
  const child=(el,tag)=>children(el,tag)[0];
  const rich=element=>{
    let s='';
    for(const n of element?.children||[]){
      if(n.localName==='t')s+=n.textContent;
      if(n.localName==='r')s+=child(n,'t')?.textContent||'';
      assert(s.length<=max.cell,tooBig);
    }
    return s.replace(/_x([0-9A-F]{4})_/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)));
  };
  function formatters(styles){
    const custom=new Map();
    for(const el of children(child(styles,'numFmts'),'numFmt')){
      const code=el.getAttribute('formatCode')||'';
      assert(code.length<=1024,tooBig);
      custom.set(+el.getAttribute('numFmtId'),code);
    }
    return children(child(styles,'cellXfs'),'xf').map(el=>{
      const id=+el.getAttribute('numFmtId'),pattern=(custom.get(id)||'').split(';')[0];
      const clean=pattern.replace(/"[^"]*"|\\.|(\[[^\]]*\])/g,'');
      if([9,10].includes(id)||clean.includes('%'))return 'percent';
      if((id>=14&&id<=22)||(id>=45&&id<=47)||/[ydhs]/i.test(clean))return 'date';
      const mask=pattern.replace(/"(-)"|\\-/g,'-');
      if(/^0[0-]*0$/.test(mask)&&mask.length<=64)return mask;
      return '';
    });
  }
  function formatted(value,style,epoch){
    if(!value||!style||!Number.isFinite(Number(value)))return value;
    if(style==='percent')return Number((Number(value)*100).toPrecision(13))+'%';
    if(style==='date'){
      const serial=Number(value);
      if(serial<0||serial>2958465)return value;
      const days=Math.floor(serial), time=Math.round((serial-days)*86400);
      const start=epoch?Date.UTC(1904,0,1):Date.UTC(1899,11,31);
      const d=new Date(start+(days-(!epoch&&days>=60?1:0))*86400000+time*1000);
      const date=days===60&&!epoch?'29.02.1900':d.toISOString().slice(0,10).split('-').reverse().join('.');
      const clock=d.toISOString().slice(11,19);
      return days===0&&time?clock:date+(time?' '+clock:'');
    }
    if(!/^\d+$/.test(value))return value;
    const width=style.replace(/-/g,'').length;
    if(value.length>width)return value;
    let i=0;
    const padded=value.padStart(width,'0');
    return style.replace(/0/g,()=>padded[i++]);
  }
  function sheetRows(sheet,ctx){
    const {shared,styles,epoch,limit,warnings}=ctx, rows=[];
    let previous=0;
    const data=child(sheet,'sheetData');
    assert(data);
    for(const line of children(data,'row')){
      const number=Number(line.getAttribute('r')||previous+1);
      assert(Number.isSafeInteger(number)&&number>previous);
      previous=number;
      if(line.getAttribute('hidden')==='1')warnings.add('В импорт включены скрытые строки.');
      const row=[];
      for(const c of children(line,'c')){
        const t=c.getAttribute('t')||'n', ref=c.getAttribute('r');
        const raw=child(c,'v'),inline=child(c,'is'),formula=child(c,'f');
        if(!raw&&!inline&&!formula)continue;
        let col=row.length;
        if(ref){
          const m=/^([A-Z]{1,3})(\d+)$/.exec(ref);
          assert(m&&Number(m[2])===number);
          col=0;for(const letter of m[1])col=col*26+letter.charCodeAt(0)-64;
          col--;
        }
        assert(col<max.cols,tooBig);assert(col>=row.length);
        let value=raw?.textContent||'';
        if(formula){
          warnings.add(warnFormula);
          if(!value)warnings.add('У части формул нет сохранённого результата. Эти ячейки оставлены пустыми.');
        }
        if(t==='e'){
          value='';warnings.add('Ячейки с ошибками Excel оставлены пустыми.');
        }else if(t==='s'&&value){
          assert(/^\d+$/.test(value)&&Number(value)<shared.length);
          value=shared[Number(value)];
        }else if(t==='inlineStr')value=rich(inline);
        else if(t==='b'&&value)value=value==='1'?'TRUE':'FALSE';
        else if(t==='n')value=formatted(value,styles[+c.getAttribute('s')],epoch);
        while(row.length<col)row.push('');
        row.push(limit.value(value));
      }
      if(!row.length)continue;
      limit.row(number-rows.length);limit.width(row.length);
      while(rows.length<number-1)rows.push([]);
      rows.push(row);
    }
    return rows;
  }
  async function readWorkbook(bytes,warnings){
    const zip=archive(bytes);
    assert(zip.has('xl/workbook.xml'),'В архиве нет книги Excel. Выбери файл XLSX.');
    const book=await zip.xml('xl/workbook.xml','workbook');
    const rels=await zip.xml('xl/_rels/workbook.xml.rels','Relationships');
    const refs=new Map();
    for(const rel of children(rels,'Relationship')){
      const type=(rel.getAttribute('Type')||'').split('/').pop();
      if(rel.getAttribute('TargetMode')==='External')continue;
      if(!['worksheet','sharedStrings','styles'].includes(type))continue;
      const target=rel.getAttribute('Target')||'';
      const path=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');
      assert(/^xl\/[^:?#\\]+\.xml$/i.test(path)&&!path.split('/').includes('..'));
      const key=type==='worksheet'?rel.getAttribute('Id'):type;
      assert(key&&!refs.has(key));refs.set(key,path);
    }
    const shared=[],ss=refs.get('sharedStrings')||'xl/sharedStrings.xml',st=refs.get('styles')||'xl/styles.xml';
    if(zip.has(ss)){
      const strings=await zip.xml(ss,'sst');
      for(const item of children(strings,'si')){
        assert(shared.length<max.cells,tooBig);shared.push(rich(item));
      }
    }
    const styles=zip.has(st)?formatters(await zip.xml(st,'styleSheet')):[];
    const epoch=['1','true'].includes(child(book,'workbookPr')?.getAttribute('date1904'));
    const ctx={shared,styles,epoch,limit:budget(),warnings}, sheets=[];
    for(const tab of children(child(book,'sheets'),'sheet')){
      const id=Array.from(tab.attributes).find(a=>a.localName==='id')?.value;
      if(!refs.has(id)){warnings.add('Пропущены листы без табличных данных.');continue;}
      assert(sheets.length<80,tooBig);
      const name=tab.getAttribute('name')||'Лист '+(sheets.length+1);
      assert(name.length<=255,tooBig);
      if(['hidden','veryHidden'].includes(tab.getAttribute('state')))warnings.add('В импорт включены скрытые листы.');
      const xml=await zip.xml(refs.get(id),'worksheet');
      sheets.push({name,rows:sheetRows(xml,ctx)});
    }
    assert(sheets.length,'В книге нет листов с табличными данными.');
    return sheets;
  }
  window.SHK.readEstimate=async function(fileOrText){
    const warnings=new Set();
    let sheets;
    if(typeof fileOrText==='string')sheets=readText(fileOrText,'Вставка',warnings);
    else{
      const file=fileOrText;
      assert(file&&typeof file.arrayBuffer==='function','Выбери файл или вставь таблицу.');
      assert(file.size<=max.file,'Файл больше 12 МБ. Раздели смету на части.');
      const name=file.name||'Смета',bytes=new Uint8Array(await file.arrayBuffer());
      assert(bytes.length<=max.file,tooBig);
      assert(!(bytes[0]===208&&bytes[1]===207)&&!/\.(xls|xlsb|xlsm|ods)$/i.test(name),'Сохрани таблицу как XLSX без макросов или как CSV.');
      if(/\.xlsx$/i.test(name)||(bytes[0]===80&&bytes[1]===75&&bytes[2]===3&&bytes[3]===4)){
        try{sheets=await readWorkbook(bytes,warnings);}
        catch(error){throw new Error(/^[А-ЯЁ]/.test(error.message)?error.message:invalid);}
      }else sheets=readText(decode(bytes,warnings),name,warnings);
    }
    return {sheets,warnings:[...warnings]};
  };
})();
