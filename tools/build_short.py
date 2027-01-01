"""Сборка двух независимых APKG. Перед сборкой иллюстраций: node tools/anki_art.cjs."""
from pathlib import Path
from io import BytesIO
from deck_inside import CHECK, INSIDE, enrich
import genanki,html,json,re
from urllib.parse import urlparse
root=Path(__file__).resolve().parents[1]
folder=root/'anki/short'
data=json.loads((folder/'cards.json').read_text('utf8'))
css=(root/'styles/mini.css').read_text('utf8')
fields='Код Тема Вопрос Рисунок Ответ Движение Почему Память Голос Запрос Страница Ссылка Источник'.split()
model=genanki.Model(1875016461,'Школа щитовика · один пример',
 fields=[{'name':x}for x in fields],sort_field_index=2,
 templates=[dict(name='Вопрос с иллюстрацией',
 qfmt="""<main class="mini"><header>{{Тема}}</header><h2>{{Вопрос}}</h2><div class="mini-fig">{{Рисунок}}</div></main>""",
 afmt="""<main class="mini"><header>{{Тема}}</header><h2 class="mini-a">{{Ответ}}</h2><div class="mini-fig">{{Движение}}</div>
 <div class="mini-why">{{tts ru_RU:Голос}}{{Почему}}</div>
 <div class="mini-tip">{{Память}}</div>
 {{#Запрос}}<details><summary>Запрос для нейросети</summary><p>{{Запрос}}</p></details>{{/Запрос}}
 <footer><a href="{{Страница}}">Открыть в школе ↗</a><a href="{{Ссылка}}">{{Источник}} ↗</a></footer></main>""")],
 css='.card{margin:0;padding:16px 12px;color:#182538;background:#fff}.card.nightMode,.nightMode .card,.night_mode .card,.card.night_mode{color:#ecf3fa;background:#151b23}'+css)
seen=set()
preview=[]
for ix,group in enumerate(data):
 code=group['id']
 assert code in ('master','expert')
 deck=genanki.Deck(1832159012+ix,'Школа щитовика · '+group['title'],description='Одна ситуация за раз. Русский голос включается в настройках устройства. Учебные схемы условны.')
 media=[]
 items=[]
 for i,c in enumerate(group['cards'],1):
  key=c['id']
  assert re.fullmatch('[a-z0-9-]+',key) and key not in seen
  seen.add(key)
  assert urlparse(c['source']).scheme=='https' and re.fullmatch(r'[\w.-]+',c['route'])
  label=c['topic']
  esc=lambda k:html.escape(c.get(k,''))
  def figure(ext):
   filename='shk2-'+key+'.'+ext
   f=folder/filename
   assert f.is_file() and f.stat().st_size>500
   media.append(str(f))
   return '<img src="'+filename+'" alt="'+('Рисунок к вопросу' if ext=='png' else esc('art'))+'">'
  page='https://slowmeow.github.io/shkola-shchitovika/#'+esc('route')
  values=[key,esc('topic'),esc('q'),figure('png'),esc('a'),figure('gif'),esc('why'),esc('tip'),esc('speak'),esc('prompt'),page,esc('source'),esc('label')]
  note=genanki.Note(model=model,fields=values,tags=['школа_щитовика',code,'ИИ' if 'prompt'in c else 'практика'],guid=genanki.guid_for('school-mini-v1',key),due=i)
  deck.add_note(note)
  preview_card={k:v for k,v in c.items() if k!='art'}
  if key in INSIDE:
   target,ask,note,lesson=INSIDE[key]
   preview_card['check']=dict(target=target,ask=ask,note=note,lesson=lesson)
  else:
   ask,answer=CHECK[key]
   preview_card['check']=dict(ask=ask,answer=answer)
  items.append(preview_card)
 dest=root/'anki'/(code+'.apkg')
 packet=BytesIO()
 genanki.Package(deck,media_files=media).write_to_file(packet)
 dest.write_bytes(enrich(packet.getvalue(),root,code))
 print(code,len(items),len(media),dest.stat().st_size)
 preview.append(dict(id=code,title=group['title'],cards=items))
(root/'js/mini-data.js').write_text('/* Сборка tools/build_short.py */\nwindow.SHK.shortDecks='+json.dumps(preview,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+';\n','utf8',newline='\n')
