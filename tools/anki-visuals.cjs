// Материал для оборота карточек и переносимые иллюстрации для Anki.
// Локальные картинки открываются без сети. Ссылки служат для перехода к тренажёру.
'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=function(S,decks,site,root,media){
 const esc=S.esc,out=path.resolve(__dirname,'../anki/visual');
 fs.mkdirSync(out,{recursive:true});
 const img=(file,alt)=>`<figure class="school-pic"><img src="${file}" alt="${esc(alt)}"><figcaption>${esc(alt)}</figcaption></figure>`;
 const ref=(text,url)=>`<a href="${esc(url)}">${esc(text)}</a>`;
 const diagram=(key,svg,caption)=>{
   const file='shk-view-'+key+'.svg';
   fs.writeFileSync(path.join(out,file),svg);
   return img(file,caption);
 };
 const fmt=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:4});
 function curve(key,m){
   const pts=Array.from({length:101},(_,i)=>m.low+(m.high-m.low)*i/100);
   const values=pts.map(m.fn);
   const bot=Math.min(0,...values),top=Math.max(...values);
   if(!Number.isFinite(bot+top)||top===bot)throw Error(key);
   const X=x=>Math.round(54+526*(x-m.low)/(m.high-m.low)),Y=y=>Math.round(207-132*(y-bot)/(top-bot));
   const a=m.start,b=m.fn(a);
   const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="270" viewBox="0 0 640 270">
    <rect width="640" height="270" rx="14" fill="#10253a"/><g fill="#eaf4fb" font-family="Arial,sans-serif" font-size="24">
    <text x="35" y="40" font-size="22">${esc(m.y)} · ${fmt(b)} ${esc(m.out)}</text>
    <path d="M54 68V207H590" stroke="#abd3e4" stroke-width="3" fill="none"/>
    <polyline points="${pts.map((x,i)=>X(x)+','+Y(values[i])).join(' ')}" fill="none" stroke="#59dcc2" stroke-width="5"/>
    <path d="M54 ${Y(b)} H${X(a)} V207" stroke="#ffc53d" stroke-width="3" stroke-dasharray="8 5" fill="none"/>
    <circle cx="${X(a)}" cy="${Y(b)}" r="8" fill="#ffc53d"/>
    <text x="25" y="248">${fmt(m.low)}</text><text x="320" y="248" text-anchor="middle" fill="#ffda77">${esc(m.x)} · ${fmt(a)} ${esc(m.unit)}</text>
    <text x="616" text-anchor="end" y="248">${fmt(m.high)}</text></g></svg>`;
   return diagram(key,svg,m.expr);
 }
 // Для справочных подколод выбираем иллюстрацию по теме термина.
 const topics=[
  [/мультиметр|щуп|прозвон|вольтметр|амперметр|мегомметр|измерен|токоизмерит/,'instruments'],
  [/поражени|допуск|наряд|бригад|охран[аеыу] труд|помощ|перчат|плакат|сняти[яе] напряж/,'five-rules'],
  [/отключающ.*способност|кз\b|коротко[егм]+ замыкан/,'kz'],
  [/дифференциальн|утечк|узо|вдт|rcd/,'rcd'],[/дифавтомат|авдт/,'rcbo'],
  [/зазем|проводник pe|систем[аыу] tn|pen[ -]|зану|нейтрал/,'earth'],
  [/уравниван.*потенциал/,'equip'],[/узип|гроз|перенапряж/,'spd'],[/предохранител/,'fuse'],[/контактор|пускател|катушк|реле времени/,'contactor'],
  [/выключател[ья] свет|проходн|освещен|светильник/,'switches'],[/розетк/,'sockets'],
  [/наконечник|ншви|кримпер|опрессов/,'crimp'],[/двигател|ротор|статор|асинхр/,'motors'],
  [/кабел|провод[аоу ]|жил[ыау]|пвх|сечени|изол[я]|гофр/,'cables'],
  [/защит[ыа] ip|степень защит|оболочк/,'ip'],[/однофазн|трёхфазн|трехфазн|симметри/,'three'],
  [/закон ома|сопротивлени|напряжени[юея]|ампер/,'ohm'],[/киловатт|мощност|энерги/,'power'],
  [/счётчик|счетчик/,'meter'],[/автоматич|расцепит|перегрузк/,'mcb'],[/шина |гребёнк/,'busbars'],
  [/схем|условно.*обозначени/,'schemes'],[/монтаж|зажим|клемм|контакт/,'connections']
 ];
 const figures={ohm:'ohm',power:'power',ac:'ac',three:'three',pen:'pensplit',ground:'ground',equip:'equip',mcb:'mcb','mcb-curves':'curves',rcd:'rcd',rcbo:'rcd',loop:'loop',leak:'leak',vdrop:'vdrop',busbars:'comb',crimp:'ferrule',selectivity:'selectivity',spd:'spd',rn:'rn',ip:'ip',kz:'kz',switches:'switch1',sockets:'socketwiring',din:'din',contactor:'contactor',cables:'cablemark',schemes:'ladder',bathroom:'bath','wiring-rcd':'nmix','three-troubles':'zerobreak','sym-history':'symTimeline','sym-letters':'symCode','sym-wires':'symWireNum','sym-control':'symCtrl','sym-basic':'symSigns',control:'ladder'};
 const related={'gear.cable':'cables','gear.joint':'crimp','gear.instr':'instruments','gear.tools':'tools-panel','gear.points':'sockets','gear.relay':'control','field.rules':'laying','field.stages':'assembly','field.measure':'testing','field.abbr':'symbols','ref.devices':'boards','gear.mount':'din','gear.route':'laying','gear.lowv':'soft-project','exam.g2':'tools-safety','exam.g3':'five-rules','exam.g4':'org-measures'};
 const topicArt=require('./anki-topics.cjs');
 function picture(id){
  const special=topicArt(id);
  if(special)return diagram('topic-'+id,special.svg,special.caption);
  const filename='shk-ill-'+figures[id]+'.webp';
  if(media[filename])return img(filename,'К теме «'+S.lessonIndex[id].title+'»');
  const ph=S.missionMedia(id)[0];
  const file='shk-ref-'+ph.filename;
  const dest=path.join(out,file);
  fs.copyFileSync(path.resolve(__dirname,'../img',ph.filename),dest);
  return img(file,ph.title)+`<small class="photo-credit">${ref(ph.author,ph.source)} · ${ph.licenseUrl?ref(ph.license,ph.licenseUrl):esc(ph.license)} · Викисклад, уменьшено, WebP</small>`;
 }
 const taskCount=new Set();
 for(const d of decks)for(const n of d.notes){
   const f=n.fields;
   const addr=f.link.split('#')[1];
   const q=f.q.toLowerCase().replace(/<[^>]+>/g,' ');
   const lesson=addr?.startsWith('lesson.')?addr.slice(7):'';
   const id=lesson||topics.find(([re])=>re.test(q))?.[1]||related[addr]||'docs';
   const task=(n.sharedProblem||n.guidKey).match(/^([^|]+)\|problem\|(\d+)\|/);
   let visual='';
   if(task){
     const key=task[1]+':'+(+task[2]+1);
     taskCount.add(key);
     f.link=site+'#lesson.'+task[1]+'.task'+(+task[2]+1);
     delete n.sharedProblem;
     if(S.taskCharts[key])visual=curve(key.replace(':','-'),S.taskCharts[key]);
   }
   if(!visual&&!/<img /.test([f.q,f.a,f.why].join('')))visual=picture(id);
   const activity=S.fieldCases.find(c=>c.lesson===id);
   if(visual)f.why=(f.why||'')+visual;
   if(activity)f.why=(f.why||'')+`<div class="visit">${ref('На объекте · '+activity.title,site+'#onsite.'+activity.id)}</div>`;
 }
 const after=[];
 for(const c of S.fieldCases){
   const src=S.fieldSources[c.ref];
   const f={q:'<div class="kind">На объекте</div>'+esc(c.story)+'<p>'+esc(c.ask)+'</p>'+diagram('job-'+c.id,S.caseSVG(c,false),'Ситуация '+(c.i+1)),
     a:esc(c.options[c.correct]),why:esc(c.why[c.correct])+'<p>'+esc(c.tip)+'</p>'+diagram('job-'+c.id+'-2',S.caseSVG(c,true),'Разбор примера'),
     src:ref(src[0],src[1])+' · '+ref('К теории',site+'#lesson.'+c.lesson),
     topic:'Практика → '+c.title,link:site+'#onsite.'+c.id};
   after.push({model:'qa',guidKey:'onsite|'+c.id,fields:f,tags:['тип::практика','урок::'+c.lesson]});
 }
 decks.push({name:root+'::85 На объекте',notes:after});
 console.log('Прямых ссылок на задачи',taskCount.size,'практических ситуаций',after.length);
};
