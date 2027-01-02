/* Состояние учебной иллюстрации рядом с опытом. Вход — нормированное
   время именно этого макета. Черновики, задание и графики в курсе отдельны. */
(function(){
  'use strict';
  const S=window.SHK;
  const cache=new WeakMap();
  // Изменяем только аргумент из опыта. Формула, пределы и единицы
  // берутся из того же источника, из которого нарисована кривая simAtlas.
  const plots={
    power:['power:2',6,12], cosfi:['cosfi:2',.8,.5],
    'calc-current':['calc-current:1',2,4], 'calc-load':['calc-load:1',.45,1],
    vdrop:['vdrop:1',40,80], vru:['vru:1',120,200],
    resistivity:['resistivity:1',30,60], joule:['joule:1',16,32],
    'gd-pump':['gd-pump:1',0,6]
  };
  const phases={
    rcd:t=>+(t>=.5), meter:t=>+(t>=.5), phases:t=>t<.12?0:t<.88?1:2,
    leak:t=>+(t>=.5), unbalance:t=>+(t>=.5), insulation:t=>+(t>=.5),
    selectivity:t=>+(t>=.5),
    generator:t=>{
      const u=Math.min(1,Math.max(0,(t-.6)/.4))+Math.min(1,t/.4);
      return u<.2?0:u>1.8?2:1;
    },
    'soft-bim':t=>+(t>.64), 'soft-cad':t=>+(t>=.78),
    'first-on':t=>+(3*t>.5)+ +(3*t-1>.5)+ +(t>5/6),
    'gd-flat':t=>+(t>=.14)+ +(t>=.48), 'gd-house3':t=>+(t>=.68),
    sockets:t=>t<=0?0:t>=1?2:1, 'soft-logic':t=>+(t>.45)
  };
  // Обычный текстовый узел не заменяем новым. Сохраняются выбор
  // детали, фокус регулятора, размеры SVG и привязки обработчиков.
  const text=(node,s)=>{
    const child=node?.firstChild;
    if(child?.nodeType===3&&child.data!==s)child.data=s;
  };
  const put=(o,k,v)=>{if(o&&o.getAttribute(k)!==String(v))o.setAttribute(k,String(v));};
  const visible=(o,yes)=>put(o,'visibility',yes?'visible':'hidden');
  const fill=(o,c)=>{if(o)o.style.fill='var(--'+c+')';};
  const fmt=(n,d=3)=>String(+n.toFixed(d)).replace('.',',');
  function plot(ref,i){
    const {id,labels,path,dots}=ref;
    const def=plots[id],arg=id==='calc-load'?(45+i*5)/100:def[1+i],c=S.taskCharts?.[def[0]];
    if(!c||labels.length!==6||path.length!==4||dots.length!==1)return;
    const {low,high,fn,out}=c;
    if(!(arg>=low&&arg<=high&&high>low))return;
    const max=Math.max(fn(low),fn(high)),value=fn(arg);
    if(!(max>0)||!Number.isFinite(value))return;
    const x=36+250*(arg-low)/(high-low),y=108-71*value/max;
    const shown=fmt(value,id==='cosfi'?2:3)+' '+out;
    // Длинные заголовки не должны заходить под результат.
    text(labels[0],id==='power'?'Энергия за 30 дней':c.y);
    text(labels[1],shown);fill(labels[1],'ink');
    put(path[3],'d','M36 '+y+'H'+x+'V108');
    put(dots[0],'cx',x);put(dots[0],'cy',y);
    put(labels[4],'x',x);
    text(labels[4],id==='calc-load'?arg.toFixed(2).replace('.',','):fmt(arg));
    // Скрываем ближайшую крайнюю отметку, когда её занимает подпись движущейся точки.
    visible(labels[2],x-36>=(id==='calc-load'?25:1));
    visible(labels[3],286-x>=(id==='calc-load'?25:1));
    return c.x+' '+fmt(arg)+' '+c.unit+', '+c.y.toLowerCase()+' '+shown;
  }

  function chart(ref,i){
    const {id,labels:l,dots,path,rect,svg,caption}=ref;
    switch(id){
      case 'rcd':
        text(l[1],i?'N · 4,98 А':'N · 5,00 А');
        text(l[3],i?'20 мА':'0 мА');fill(l[3],i?'bad':'ink');
        text(caption,i?ref.note:'По фазе уходит 5,00 А, по нейтрали возвращается 5,00 А. В этой модели разность равна нулю.');
        return l[1].textContent+', разность '+l[3].textContent;
      case 'meter':
        text(l[0],i?'012345,7':'012345,6');
        return l[0].textContent+' кВт·ч';
      case 'phases':{
        const values=[[3,2,1],[2,2,1],[2,2,2]][i];
        for(let j=0;j<3;j++){
          put(rect[2*j+1],'width',149*values[j]/3);
          text(l[j*2+2],values[j]+' кВт');
        }
        text(caption,i===1?'На стенде осталось 5 кВт. Кассета 1 кВт пока вне гнезда.':i?'Перенесли 1 кВт с L1 на L3. На каждой фазе теперь по 2 кВт, вместе по-прежнему 6 кВт.':ref.note);
        return values.map((v,j)=>'L'+(j+1)+' '+v+' кВт').join(', ');
      }
      case 'leak':
        text(l[0],i?'Утечки трёх линий':'Утечки двух линий');
        for(let j=0;j<2;j++){
          put(rect[j],'x',[16,80][j]+(i?0:64));
          put(l[j+1],'x',[48,128][j]+(i?0:64));
        }
        visible(rect[2],!!i);visible(l[3],!!i);
        put(path[0],'d',i?'M16 95V106H304V95M160 106V113':'M80 95V106H240V95M160 106V113');
        text(l[4],i?'2 + 3 + 4 = 9 мА':'2 + 3 = 5 мА');
        return l[4].textContent;
      case 'unbalance':
        text(l[0],i?'Общий ноль оборван':'Общий ноль подключён');
        put(path[0],'d','M17 76H40M100 76H150M283 76H302');
        put(path[1],'d',i?'M125 76V52M125 40V32':'M125 76V32');
        text(l[3],'400 В между фазами');
        text(caption,i?'После обрыва нейтрали резисторы соединены последовательно. Напряжение на 10 Ом стало 100 В, а на 30 Ом — 300 В.':
          'При подключённой нейтрали оба индикатора показывают по 230 В. Между фазами в этом опыте 400 В.');
        return l[0].textContent+(i?', 100 В и 300 В':', по 230 В');
      case 'generator':
        put(path[1],'d',['M66 56L160 94','M160 71V94','M254 56L160 94'][i]);
        fill(dots[0],i===0?'accent':'ink-2');fill(dots[1],i===2?'accent':'ink-2');
        for(let j=0;j<3;j++)fill(l[j],i===[0,2,1][j]?'accent':'ink');
        text(caption,['Нагрузка дома получает питание от сети. При переходе на генератор переключатель пройдёт через нулевое положение.',
          'Переключатель между вводами. Нагрузка дома отделена и от сети, и от генератора.',
          'Теперь нагрузка дома получает питание от генератора. Контакт со стороны сети разомкнут.'][i]);
        return ['Сеть','Нулевое положение','Генератор'][i];
      case 'insulation':
        text(l[0],i?'0,8':'800');text(l[2],i?'А · МОм':'А · кОм');
        text(caption,i?'У линии А те же 800 кОм, записанные как 0,8 МОм. Теперь обе строки даны в одинаковых единицах.':
          'Для линии А результат записан в килоомах, для линии Б — в мегаомах. Сначала приведи обе записи к одной единице.');
        return i?'А 0,8 МОм, Б 1,2 МОм':'А 800 кОм, Б 1,2 МОм';
      case 'selectivity':
        text(l[0],i?'Ввод остался включён':'Ввод включён');
        text(l[6],i?'Отключена':'Работает');fill(l[6],i?'bad':'ink-2');
        text(caption,i?ref.note:'До события работают все три ветви. Проследи за кухней, светом и розетками по отдельности.');
        return 'Кухня '+l[6].textContent.toLowerCase();
      case 'soft-bim':
        visible(rect[3],!!i);visible(l[3],!!i);
        text(caption,i?ref.note:'В перегородках уже установлены два щита. На плане и в ведомости показаны одни и те же объекты.');
        return i?'Три щита':'Два щита';
      case 'soft-cad':
        visible(svg.querySelectorAll('polygon')[2],!i);
        visible(svg.querySelector('g'),!i);
        text(l[2],i?'Свет скрыт':'Свет');fill(l[2],i?'ink-2':'accent');
        return i?'Свет скрыт, стены и трассы видны':'Все слои видны';
      case 'first-on':
        text(l[0],i?'Журнал учебного пуска':'Пуск ещё не начат');
        for(let j=0;j<3;j++)visible(rect[j],i>j);
        visible(path[0],i===3);visible(l[4],i===3);
        text(caption,i===3?ref.note:'На записи линии появляются по очереди. Сопоставь их с отметкой о сбое.');
        return i===3?'На третьей линии отметка о сбое':'Линий в журнале '+i;
      case 'gd-flat':
        for(let j=1;j<=2;j++){
          visible(rect[j],i>=j);fill(l[j],i>=j?'surface':'ink');
          text(l[2+j],i>=j?(j===1?'6,5 кВт':'3,5 кВт'):'Выкл.');
        }
        text(caption,i===2?ref.note:i?'Варочная панель включена. Духовой шкаф пока выключен.':
          'Панель и духовка подключены к разным линиям. Общий лимит для квартиры составляет 11 кВт.');
        return ['Оба прибора выключены','Работает варочная панель','Работают панель и духовка'][i];
      case 'gd-house3':
        text(l[5],i?'3 кВт':'0 кВт');
        fill(rect[4],i?'cyan':'surface-2');fill(l[5],i?'surface':'ink');
        text(caption,i?ref.note:'Плита занимает 9 кВт, прочие нагрузки ещё 3 кВт. Котёл пока выключен.');
        return i?'Котёл 3 кВт':'Котёл выключен';
      case 'sockets':
        put(path[0],'d',i?'M21 49H284M50 49V83M160 49V70M270 49V83':'M21 49H284M50 49V83M160 49V83M270 49V83');
        for(const o of [path[2],...svg.querySelectorAll('line[x1="149"],line[x1="160"]')]){
          if(o)o.style.stroke=i?'var(--ink-2)':'var(--accent)';
        }
        visible(path[4],i===2);
        text(l[1],['Средняя розетка на месте','Механизм смещается','Средняя розетка снята'][i]);
        text(caption,i===2?ref.note:'У трёх розеток отдельные ответвления PE. Проследи защитную связь правой розетки.');
        return l[1].textContent;
      case 'soft-logic':
        put(path[0],'d',i?'M15 66H59V39H71V66H133V39H145V66H304':'M15 66H59V39H71V66H304');
        put(path[1],'d',i?'M15 122H59V92H278V122H304':'M15 122H59V92H204V122H304');
        put(path[2],'d',i?'M133 71V133M278 71V133':'M59 71V133M204 71V133');
        put(l[1],'x',i?206:132);put(l[2],'x',34);
        return i?'Повторное движение продлило свет':'Первое движение';
    }
  }

  function bind(source,id){
    const figure=source.matches?.('.sj-figure,.sl-figure')?source:source.querySelector?.('.sl-figure,.sj-figure');
    const svg=figure?.querySelector('svg');
    if(!svg)return null;
    const get=tag=>svg.querySelectorAll(tag),caption=figure.querySelector('figcaption');
    const ref={id,svg,caption,note:caption?.textContent||'',title:svg.getAttribute('aria-label')||'',
      labels:get('text'),path:get('path'),dots:get('circle'),rect:get('rect'),index:-1};
    cache.set(source,ref);
    return ref;
  }
  S.liveFigure=function(id,t,source){
    if(!source||!Number.isFinite(t))return false;
    const byPlot=Object.hasOwn(plots,id);
    if(!byPlot&&!Object.hasOwn(phases,id))return false;
    const index=id==='calc-load'?Math.round(11*t):byPlot?+(t>=.5):phases[id](t);
    let ref=cache.get(source);
    if(!ref||ref.id!==id||!source.contains(ref.svg))ref=bind(source,id);
    if(!ref||ref.index===index)return false;
    ref.index=index;
    const note=(byPlot?plot:chart)(ref,index);
    if(note)put(ref.svg,'aria-label',ref.title+'. '+note);
    return true;
  };
})();
