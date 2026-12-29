/* Смета в рублях. Без зависимости от формата файла, DOM и внешних сервисов. */
(function(){
  'use strict';
  const empty=()=>({head:-1,name:-1,sku:-1,unit:-1,qty:-1,price:-1,second:-1,sum:-1,pack:-1});
  const keys=['name','sku','unit','qty','price','second','sum','pack'];
  const text=x=>String(x??'').trim();
  const label=x=>text(x).toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
  const normal=s=>s.toLowerCase().replace(/\s+/g,' ');
  const totalLabel=c=>/^(?:итого|итог|всего|подытог|к оплате|в том числе ндс|в т ч ндс|ндс|общая стоимость|сумма к оплате|total)( |$)/.test(label(c));
  // В прежней Смета.csv счётчик шёл в первой колонке, «Итого» — в пятой.
  // Совпадения одного слова недостаточно, чтобы исключить товар из заказа.
  function builderFooter(row){
    const first=text(row[0]),fifth=text(row[4]);
    if(text(row[1])||text(row[2])||text(row[3])||!text(row[5]))return null;
    const count=fifth==='Итого'?first:first==='Итого'?fifth:'';
    return /^Заполнено (\d+) из (\d+)$/.exec(count);
  }
  const isTotal=(row,get)=>builderFooter(row)||totalLabel(get('name'))||totalLabel(get('sku'))||(!get('name')&&!get('sku')&&row.some(totalLabel));
  function builderFile(rows,m){
    if(m.head!==1 || !['Учебная оценка','Ошибки проекта'].includes(text(rows[0]?.[1])))return false;
    const fields=['Позиция','Количество','Ед.','Артикул','Цена, руб.','Сумма, руб.'];
    const keys=['name','qty','unit','sku','price','sum'];
    return fields.every((title,i)=>m[keys[i]]===i && text(rows[1]?.[i])===title);
  }
  const foreign=s=>/[€$£¥₸₴₼]|(?:^|[^a-zа-я])(?:usd|eur|cny|byn|kzt|uah|gbp|chf|uzs|jpy|долл[а-я]*|евро|юан[а-я]*|тенге|у\.?\s?е\.)(?:$|[^a-zа-я])/i.test(s);
  const bulk=s=>/(?:^| )(?:упак[а-я]*|уп|пачк[ауи]|рулон|бухт[ауи]|за \d{2,})(?: |$)/.test(label(s));
  function field(s){
    if(!s)return '';
    if(/^(?:артикул|арт|код|номенклатурный номер|каталожный номер|позиционный код|sku|article|part number|code)( |$)/.test(s))return 'sku';
    if(/^(?:наименовани[ея]|наим|название|номенклатура|позиция|товар|материал[ы]?|оборудование|описание|вид работ|товары|name|item|description|product)( |$)/.test(s))return 'name';
    if(/^(?:ед|един|единиц[аы]|едизм|единицаизмерения|unit|uom)( |$)/.test(s)&&!s.startsWith('unit price'))return 'unit';
    if(/^(?:сумма|итого|всего|общая стоимость|стоимость всего|стоимость общая|sum|amount|total)( |$)/.test(s))return 'sum';
    if(/^(?:цена|расценка|стоим|стоимость|прайс|поставщик|магазин|поставщик[12]|цена[12абab]|price|unit price|cost|предложение)( |$)/.test(s)||/^(?:а|б|a|b) цена/.test(s)){
      if(/^(?:стоимость|стоим)(?: руб| рубли| р| с ндс| без ндс)?$/.test(s))return 'sum';
      if(/(?:^| )(?:б|b|2|второй|цена[2бb]|поставщик2)( |$)/.test(s))return 'second';
      if(/(?:^| )(?:а|a|1|первый|цена[1аa]|поставщик1)( |$)/.test(s))return 'first';
      return 'price';
    }
    if(/(?:^| )(?:упаковк[аеуи]|упак|уп|в пачке|кратность|фасовка|pack)( |$)/.test(s))return 'pack';
    if(/^(?:кол(?: во|ичество)?|колво|к во|колич|объем|требуется|потребность|нужно|qty|quantity|count)( |$)/.test(s))return 'qty';
    return '';
  }
  function detect(rows){
    let best=empty(),score=0;
    // Пусть титульные строки и название объекта находятся перед шапкой.
    for(let i=0;i<Math.min(rows.length,100);i++){
      const m=empty(),prices=[];
      rows[i].forEach((value,j)=>{
        const title=label(value),key=field(title);
        if(key==='price')prices.push(j);
        else if(key==='first'&&m.price<0)m.price=j;
        else if(key==='name'&&/^(?:наименовани[ея]|название)( |$)/.test(title))m.name=j;
        else if(key==='sku'&&/^(?:артикул|sku)( |$)/.test(title))m.sku=j;
        else if(key&&m[key]===-1)m[key]=j;
      });
      if(m.price<0&&prices.length)m.price=prices.shift();
      if(m.second<0&&prices.length)m.second=prices.shift();
      const points=keys.filter(k=>m[k]>=0).length;
      if(points<2||(m.qty<0&&m.price<0&&m.second<0&&m.sum<0))continue;
      if(points>score){best=m;best.head=i;score=points;}
    }
    return best;
  }

  // Десятичные значения с точностью до 6 знаков. Умножение, округление
  // упаковок и сравнение предложений не зависят от погрешности float.
  const scale=1000000n,cent=10000n;
  const rounded=(n,d)=>(n+d/2n)/d;
  const amount=(q,p)=>q===null||p===null?null:rounded(q*p,scale*cent);
  const number=x=>x===null?null:Number(x)/Number(scale);
  const rub=c=>c===null?null:Number(c)/100;
  const maxCents=1000000000000000n;
  function decimal(value,money){
    let s=text(value);
    if(!s||s.length>80)return null;
    if(money)s=s.replace(/(?:₽|р\.?|руб(?:\.|ль|ля|лей)?|rub|rur)$/i,'').trim();
    s=s.replace(/[\u00a0\u202f\u2009]/g,' ').replace(/^\+/,'');
    if(/^\d{1,3}(?:\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');
    if(/^[.,]/.test(s))s='0'+s;
    if(!/^(?:\d+|\d{1,3}(?: \d{3})+)(?:[.,]\d+)?$/.test(s))return null;
    const [whole,tail='']=s.replace(/ /g,'').split(/[.,]/);
    const fraction=tail.replace(/0+$/,'');
    if(fraction.length>6)return null;
    const n=BigInt(whole)*scale+BigInt(fraction.padEnd(6,'0'));
    return n<=9000000000000000n?n:null;
  }
  function shipping(value,warnings,store){
    const n=decimal(value,true);
    if(n===null||n%cent!==0n){
      warnings.add('Уточни стоимость доставки '+store+' в рублях и копейках.');
      return null;
    }
    return n/cent;
  }
  function plansFor(lines,fareA,fareB,warnings){
    const variants=[];
    for(const id of ['a','b','mix']){
      let sum=0n,missing=0;
      const picks=lines.map(({a,b})=>{
        let pick=id;
        if(id==='mix')pick=b===null||a!==null&&a<=b?'a':'b';
        const cost=pick==='a'?a:b;
        if(cost===null){missing++;return null;}
        sum+=cost;
        return pick;
      });
      const da=picks.includes('a')?fareA:0n,db=picks.includes('b')?fareB:0n;
      const shipping=da===null||db===null?null:da+db;
      const known=lines.length>missing;
      const cost=shipping===null||!known?null:sum+shipping;
      if(sum>maxCents||cost>maxCents)warnings.add('Слишком большая сумма. Проверь разряды и единицы измерения.');
      const partial=cost!==null&&cost<=maxCents?rub(cost):null;
      variants.push({picks,missing,sum:known&&sum<=maxCents?rub(sum):null,shipping:rub(shipping),
        total:missing?null:partial,partial});
    }
    // Для двух магазинов с фиксированной доставкой достаточно трёх кандидатов.
    // При одинаковом покрытии выбираем меньший итог с доставкой.
    let best=variants[2];
    for(const x of variants.slice(0,2)){
      if(x.missing===best.missing&&x.partial!==null&&(best.partial===null||x.partial<best.partial||
        x.partial===best.partial&&best.picks.includes('a')&&best.picks.includes('b')))best=x;
    }
    return [variants[0],variants[1],best].map(({sum,shipping,total,missing,picks},i)=>
      ({id:['a','b','mix'][i],sum,shipping,total,missing,picks:picks.slice()}));
  }

  function calc(rows,map=detect(rows),deliveryA=0,deliveryB=0){
    const warnings=new Set(),items=[],lines=[],duplicates=new Map(),totals=[];
    const m=empty(),used=new Set();
    for(const k of Object.keys(m)){
      const col=map[k];
      if(!Number.isInteger(col)||col<0)continue;
      if(k!=='head'){
        if(used.has(col)){warnings.add('Один столбец назначен дважды. Проверь соответствие полей.');continue;}
        used.add(col);
      }
      m[k]=col;
    }
    const header=rows[m.head]||[];
    const builder=builderFile(rows,m);
    let footer=null;
    if(m.head<0)warnings.add('Заголовок не выбран. Проверь назначение столбцов.');
    if(m.name<0&&m.sku<0)warnings.add('Выбери название или артикул.');
    if(m.qty<0)warnings.add('Выбери количество.');
    if(m.price<0)warnings.add('Выбери столбец цены А за единицу.');
    if(m.price>=0&&m.second>=0){
      const prices=[label(header[m.price]),label(header[m.second])];
      if(prices.some(s=>s.includes('без ндс'))&&prices.some(s=>s.includes('с ндс'))){
        warnings.add('У цен разная база НДС. Сравнивай предложения на одинаковых условиях.');
      }else if(prices.every(s=>field(s)==='price')){
        warnings.add('Проверь, что выбраны цены двух поставщиков за одну и ту же единицу товара.');
      }
    }
    const invalid=new Set();
    for(const k of ['price','second','sum']){
      const s=text(header[m[k]]);
      if(foreign(s)){
        invalid.add(k);warnings.add('В смете есть другая валюта. Пересчитай цены в рубли.');
      }else if(k!=='sum'&&bulk(s)){
        invalid.add(k);warnings.add('В цене указана упаковка или партия. Для расчёта нужна цена одной единицы.');
      }
    }
    for(let i=m.head+1;i<rows.length;i++){
      const row=rows[i],get=k=>text(row[m[k]]);
      if(!row.some(x=>text(x)))continue;
      if(m.head>=0&&used.size>=2&&keys.every(k=>m[k]<0||get(k)===text(header[m[k]]))){
        warnings.add('Повтор заголовка пропущен. Проверь, что порядок столбцов не меняется.');continue;
      }
      if(isTotal(row,get)){
        if(builder && builderFooter(row)){footer=row;continue;}
        totals.push(i+1);continue;
      }
      if(!keys.some(k=>get(k)))continue;
      const name=get('name'),sku=get('sku'),unit=get('unit'),issues=[];
      if(!name&&!sku)issues.push('Нет названия и артикула.');
      if(/^(?:доставка|транспортные расходы|доставка товара)( |$)/.test(label(name))){
        warnings.add('В смете есть доставка. Проверь, что она не добавлена дважды.');
      }
      if([name,sku,unit].some(s=>/^[=+@-]/.test(s)))issues.push('В текстовой ячейке может быть выражение. Проверь исходную строку.');
      // В конструкторе 0 вводят явно. В чужих прайсах ноль по-прежнему
      // требует уточнения цены. Пустая цена неизвестна в обоих случаях.
      const explicitZero=builder && decimal(get('sum'),true)===0n && decimal(get('price'),true)===0n;
      function positive(k,title,money=false){
        const raw=get(k),n=invalid.has(k)?null:decimal(raw,money);
        if(n===null||n===0n&&!(k==='price'&&explicitZero)){
          issues.push(title+(raw?' — проверь значение. Нужно положительное число.':' — нет значения.'));
          return null;
        }
        return n;
      }
      const q=positive('qty','Количество'),pack=get('pack')?positive('pack','Упаковка'):null;
      const order=q===null||get('pack')&&!pack?null:pack?((q+pack-1n)/pack)*pack:q;
      if(q!==null&&q%scale&&/^(шт|штук[аи]?|компл|комплект)$/.test(label(unit)))issues.push('У штучного товара дробное количество.');
      const a=positive('price','Цена А',true),b=m.second<0?null:positive('second','Цена Б',true);
      if(get('sum')){
        const declared=invalid.has('sum')?null:decimal(get('sum'),true);
        const expected=amount(q,a);
        if(declared===null)issues.push('Проверь сумму в исходном файле.');
        else if(expected!==null&&rounded(declared,cent)!==expected)issues.push('Сумма отличается от количества × цены А до округления по упаковке.');
      }
      function lineCost(price,store){
        if(!name&&!sku)return null;
        const cost=amount(order,price);
        if(cost===0n&&!(store==='А'&&explicitZero)||cost>maxCents){
          issues.push('Проверь сумму '+store+' и единицы измерения.');
          return null;
        }
        return cost;
      }
      const sumA=lineCost(a,'А'),sumB=lineCost(b,'Б');
      const item={row:i+1,name,sku,unit,qty:number(q),ordered:number(order),a:number(a),b:number(b),sumA:rub(sumA),sumB:rub(sumB),issues};
      if(sku||name){
        const key=sku?'#'+normal(sku):JSON.stringify([normal(name),normal(unit)]);
        const first=duplicates.get(key);
        if(first){
          if(!first.seen)first.item.issues.push('Возможный дубль в строке '+item.row+'. Обе строки учтены отдельно.');
          first.seen=true;
          issues.push('Возможный дубль строки '+first.item.row+'. Позиции не объединены.');
        }else duplicates.set(key,{item,seen:false});
      }
      items.push(item);lines.push({a:sumA,b:sumB});
    }
    if(totals.length)warnings.add('Строки итогов и НДС пропущены ('+totals.slice(0,6).join(', ')+(totals.length>6?'…':'')+'). Проверь скидки, налог и доставку отдельно.');
    if(!items.length)warnings.add('Нет строк для расчёта. Проверь лист и заголовки.');
    const plans=plansFor(lines,shipping(deliveryA,warnings,'А'),shipping(deliveryB,warnings,'Б'),warnings);
    if(footer){
      const [,filled,total]=builderFooter(footer),amount=decimal(footer[5],true);
      if(Number(total)!==items.length || Number(filled)!==items.length-plans[0].missing ||
         amount===null || rub(rounded(amount,cent))!==(plans[0].sum??0))
        warnings.add('Итог конструктора не совпадает с пересчётом. Проверь количество позиций и суммы.');
    }
    return {items,plans,warnings:[...warnings]};
  }
  // Сопоставление предложений. Код — строка: 0012, 12 и 00-12 различаются.
  function offer(rows,m,side){
    const fail=msg=>{throw Error('Смета '+side+'. '+msg);};
    const header=rows[m.head];
    if(!header||!header.some(x=>text(x)))fail('Укажи строку заголовков.');
    if(!text(header[m.sku]))fail('Нужен столбец с артикулом.');
    if(side==='А'&&!text(header[m.qty]))fail('Нужен столбец с количеством.');
    const selected=keys.map(k=>m[k]).filter(i=>Number.isInteger(i)&&i>=0);
    if(new Set(selected).size!==selected.length)fail('Один столбец назначен дважды.');
    const fields=header.map(x=>field(label(x)));
    if((m.second>=0&&m.price>=0)||fields.filter(x=>['first','second','price'].includes(x)).length>1)
      fail('Оставь только одну колонку цены за единицу.');
    const price=side==='Б'&&m.price<0?m.second:m.price;
    if(!text(header[price]))fail('Нужен столбец цены за единицу.');
    if(fields[price]==='sum'||bulk(header[price]))fail('Проверь, что цена указана за одну единицу.');
    if(foreign(header[price]))fail('Цены должны быть в рублях. Проверь валюту.');
    for(const k of ['sku','unit','qty','pack']){
      const positions=fields.flatMap((f,i)=>f===k?[i]:[]);
      if(positions.length>1||positions.length&&positions[0]!==m[k])fail('Неоднозначные столбцы артикула, количества, единицы или упаковки.');
    }
    const findOne=re=>{
      const found=header.flatMap((x,i)=>re.test(label(x))?[i]:[]);
      if(found.length>1)fail('Неоднозначные условия НДС или валюты.');
      return found[0]??-1;
    };
    const currency=findOne(/^(?:валюта|currency)( |$)/);
    const tax=findOne(/^(?:ставка ндс|ндс|условия ндс|с ндс|без ндс|vat)$/);
    const basis=vat(header[price]);
    function read(i){
      const row=rows[i],get=k=>text(row[m[k]]);
      if(!keys.some(k=>get(k))||isTotal(row,get))return null;
      if(selected.every(j=>text(row[j])===text(header[j])))return {repeat:true};
      const sku=get('sku'),raw=text(row[price]),currencyName=text(row[currency]);
      const taxText=text(row[tax]),rate=taxText?vat(taxText,true):'';
      const badCurrency=foreign(raw)||(currencyName&&!/^(?:р\.?|руб\.?|₽|rub|rur|643|российский рубль)$/i.test(currencyName));
      const quantity=get('qty'),pack=get('pack');
      return {i,sku,name:normal(get('name')),unit:normal(get('unit')).replace(/\.$/,''),
        qty:quantity?decimal(quantity,false):undefined,pack:pack?decimal(pack,false):undefined,
        raw,value:decimal(raw,true),badCurrency,basis,rate,sum:get('sum')};
    }
    return {read,head:m.head};
  }
  function vat(value,separate=false){
    const s=label(value);
    const no=/(?:^| )(?:без(?: учета)? ндс|ндс не облагается|нет)(?: |$)/.test(s);
    const yes=/(?:^| )(?:с(?: учетом)? ндс|вкл ндс|в т ч ндс|включая ндс|ндс включен|да)(?: |$)/.test(s);
    const rate=/(\d{1,2})\s*%/.exec(value);
    if(no&&yes)return '?';
    if(no)return 'без';
    if(rate)return (yes?'с ':'')+rate[1]+'%';
    if(yes)return 'с';
    if(separate&&/^\d{1,2}$/.test(s))return s+'%';
    return separate||/(^| )(?:ндс|vat)( |$)/.test(s)?'?':'';
  }
  function join(rowsA,mapA,rowsB,mapB){
    const a=offer(rowsA,mapA,'А'),b=offer(rowsB,mapB,'Б');
    const second=rowsA.reduce((n,r)=>Math.max(n,r.length),0);
    if(second>=256||rowsA.length*(second+1)>800000||rowsA.length>25000||rowsB.length>25000)
      throw Error('Для добавления цен Б сократи число строк или столбцов в смете.');
    const notes=new Map(),index=new Map(),order=new Set(),matched=new Set();
    const usable=sku=>sku&&sku.length<=256&&!/^[=+@-]|[\u0000-\u001f\u200b-\u200f]|^(?:нет|н\/д|б\/а|—|–|#n\/a)$/i.test(sku);
    function note(why,side,i){
      if(!notes.has(why))notes.set(why,{side,count:0,examples:[]});
      const info=notes.get(why);
      if(++info.count<=4)info.examples.push(i+1);
    }
    for(let i=b.head+1;i<rowsB.length;i++){
      const x=b.read(i);
      if(!x||x.repeat)continue;
      if(!usable(x.sku)){note('Нет однозначного артикула Б','Б',i);continue;}
      if(!index.has(x.sku))index.set(x.sku,[]);
      index.get(x.sku).push(x);
    }
    const rows=rowsA.map(row=>Array.from({length:second+1},(_,j)=>row[j]??''));
    rows[a.head][second]='Цена Б';
    let count=0;
    for(let i=a.head+1;i<rows.length;i++){
      const x=a.read(i);
      if(!x)continue;
      if(x.repeat){rows[i][second]='Цена Б';continue;}
      const skip=reason=>note(reason,'А',i);
      if(!usable(x.sku)){skip('Нет однозначного артикула А');continue;}
      order.add(x.sku);
      const found=index.get(x.sku);
      if(!found){skip('Артикул не найден у Б');continue;}
      if(found.length!==1){skip('Дубли артикула у Б');continue;}
      const y=found[0];
      if(x.badCurrency||y.badCurrency){skip('Проверь валюту');continue;}
      if(x.basis!==y.basis||x.rate!==y.rate||x.basis==='?'||x.rate==='?'){skip('Разные или неясные условия НДС');continue;}
      if(x.unit!==y.unit||/^[=+@-]/.test(x.unit)){skip('Единицы измерения не совпадают или неясны');continue;}
      if(!x.qty||(y.qty!==undefined&&x.qty!==y.qty)){skip('Количество отличается или не указано корректно');continue;}
      if(x.pack!==y.pack||x.pack!==undefined&&!x.pack){skip('Кратность упаковки различается или неясна');continue;}
      if(!y.value){skip('Нет корректной цены Б');continue;}
      if(y.sum&&y.qty){
        const sum=decimal(y.sum,true);
        if(sum===null||rounded(sum,cent)!==amount(y.qty,y.value)){skip('Сумма Б не сходится с количеством и ценой');continue;}
      }
      if(!x.unit)note('Обе единицы не указаны. Сверь вручную','А',i);
      if(x.name!==y.name)note('Названия различаются. Сверь по артикулу','А',i);
      rows[i][second]=y.raw;
      matched.add(x.sku);
      count++;
    }
    for(const [sku,entries] of index){
      if(!order.has(sku))for(const y of entries)note('Вне заказа А','Б',y.i);
    }
    const warnings=['Совпали артикулы А — '+matched.size+' из '+order.size+'. Добавлено цен Б — '+count+'.'];
    for(const [msg,{count,examples,side}] of notes)
      warnings.push(msg+' ('+count+'). Строки '+side+' № '+examples.join(', ')+(count>examples.length?'…':'.'));
    if(!count)throw Error('Нет подходящих совпадений. '+warnings.slice(1,5).join(' '));
    return {rows,map:{...mapA,second},warnings};
  }
  const S=window.SHK=window.SHK||{};
  S.estimateMath={detect,calc,join};
})();
