"""Собирает колоду Anki «Школа щитовика» из anki/cards.json.

Запуск из корня репозитория:
    node tools/export-cards.cjs
    python tools/build_anki.py          (нужен пакет genanki: pip install genanki)

Правила, на которых построена колода:
- подколода на каждый урок («модуль::урок»), номера в названиях держат порядок курса;
- идентификаторы колод, типов записей и записей постоянные: при повторном импорте
  Anki обновляет изменённые карточки и сохраняет историю повторений;
- типы записей после выпуска не меняются (иначе обновления не дойдут) — новые поля
  добавляются только новым типом записи.
"""
import hashlib
import json
import re
from pathlib import Path

import genanki

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'anki' / 'cards.json').read_text(encoding='utf-8'))
OUT = ROOT / 'anki' / 'shkola-shchitovika.apkg'

CSS = """
.card{font:19px/1.53 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;background:#f7f9fb;color:#192838;max-width:680px;text-align:left;margin:0 auto;padding:clamp(12px,4vw,36px);overflow-wrap:anywhere;-webkit-text-size-adjust:100%}
*{box-sizing:border-box}
.topic{font-size:15px;line-height:1.45;color:#526477;padding-bottom:13px;border-bottom:1px solid #bdcddb;margin:0 0 19px}
.q{font-size:clamp(21px,4vw,26px);font-weight:550;line-height:1.36;letter-spacing:-.012em}
.kind,.lbl{font-size:16px;font-weight:650;display:block;margin-bottom:8px;color:#24578a}
.q p,.why p,.a p{margin:8px 0}
#answer{height:0;border:0;margin:20px 0 0}
.a{color:#0e4237;background:#def6eb;border-left:5px solid #24865b;font-size:21px;font-weight:600;line-height:1.45;padding:14px 18px;border-radius:4px 13px 13px 4px;margin-bottom:18px}
.a img,.q img,.why img{display:block;max-width:100%;height:auto;margin:8px auto;border-radius:10px}
.why{font-size:18px;line-height:1.6}
.why ol,.why ul{padding-left:24px}
.why li{padding-left:4px;margin:9px 0}
.why li::marker{font-weight:bold;color:#30719d}
.src,.photo-credit,.school-pic figcaption{font-size:15px;color:#526477;display:block;line-height:1.45;margin:8px 0 0}
.src{padding-top:12px;margin:18px 0;border-top:1px solid #bdcddb}
.school-pic{margin:15px 0 6px}
.school-pic img{width:auto;max-height:300px;object-fit:contain}
.school-pic figcaption{text-align:center}
a{color:#075ead;text-decoration:underline;text-underline-offset:3px}
.visit a{display:block;font-weight:600;margin:12px 0}
.lnk a{display:block;text-align:center;border-radius:10px;background:#165889;color:#fff;text-decoration:none;padding:13px 8px;font-size:18px;font-weight:600;margin:20px 0 8px}
table{width:100%;border-collapse:collapse;font-size:16px}
td,th{border:1px solid #8494a2;padding:6px;vertical-align:top}
pre{white-space:pre-wrap}
.nightMode.card,.night_mode.card,.nightMode .card,.night_mode .card{background:#101b28;color:#eef6ff}
:is(.nightMode,.night_mode) .a{background:#113c35;color:#befae0;border-color:#64d5a5}
:is(.nightMode,.night_mode) :is(.topic,.src,.photo-credit,.school-pic figcaption){color:#bbcbdf;border-color:#465a6a}
:is(.nightMode,.night_mode) :is(.lbl,a,.kind){color:#8acbff}
:is(.nightMode,.night_mode) .lnk a{color:white;background:#236196}
@media(max-width:370px){.q,.a{font-size:20px}.a{padding:10px 12px}.why{font-size:17px}}
"""

BACK_EXTRA = (
    '{{#Пояснение}}<div class="why"><span class="lbl">Разбор</span>{{Пояснение}}</div>{{/Пояснение}}'
    '{{#Источник}}<div class="src"><span class="lbl">Источник</span>{{Источник}}</div>{{/Источник}}'
    '{{#Ссылка}}<div class="lnk"><a href="{{text:Ссылка}}">Открыть в школе ↗</a></div>{{/Ссылка}}'
)

# Постоянные идентификаторы. НЕ МЕНЯТЬ после первого выпуска.
QA = genanki.Model(
    1740515001, 'Школа щитовика: вопрос — ответ',
    fields=[{'name': 'Вопрос'}, {'name': 'Ответ'}, {'name': 'Пояснение'}, {'name': 'Источник'}, {'name': 'Тема'}, {'name': 'Ссылка'}],
    templates=[{
        'name': 'Карточка',
        'qfmt': '<div class="topic">{{Тема}}</div><div class="q">{{Вопрос}}</div>',
        'afmt': '{{FrontSide}}<hr id="answer"><div class="a">{{Ответ}}</div>' + BACK_EXTRA,
    }],
    css=CSS, sort_field_index=0)

CLOZE = genanki.Model(
    1740515002, 'Школа щитовика: пропуски',
    fields=[{'name': 'Текст'}, {'name': 'Пояснение'}, {'name': 'Источник'}, {'name': 'Тема'}, {'name': 'Ссылка'}],
    templates=[{
        'name': 'Пропуск',
        'qfmt': '<div class="topic">{{Тема}}</div>{{cloze:Текст}}',
        'afmt': '<div class="topic">{{Тема}}</div>{{cloze:Текст}}' + BACK_EXTRA,
    }],
    css=CSS, model_type=genanki.Model.CLOZE)


def stable_id(name: str) -> int:
    """Постоянный id колоды по её имени (в диапазоне, который Anki принимает)."""
    return (1 << 30) + int(hashlib.sha1(name.encode('utf-8')).hexdigest()[:12], 16) % (1 << 30)


ROOT_DESC = (
    'Колода курса «Школа щитовика». Каждая подколода — один урок.<br><br>'
    '<b>Как заниматься.</b> Прошёл урок — открой его подколоду и пройди новые карточки. '
    'Повторения удобнее делать с верхней колоды «Школа щитовика»: карточки всех тем перемешаются, '
    'и ответ не будет подсказан порядком.<br><br>'
    '<b>Правила колоды.</b> Один факт — одна карточка; ответ короткий, причина — в поле «Почему»; '
    'у норм указан пункт документа; задачи помечены тегом «тип::задача» и уровнем 1–3.<br><br>'
    '<b>Отдельные колоды.</b> «83 Экзамены» — вопросы экзаменов с пояснениями; «84 Узнай по виду» — аппараты по рисунку, '
    'обозначения на схемах, твои щиты на фото, графики характеристик и схемы систем заземления. «85 На объекте» — разбор практических ситуаций.<br><br>'
    'Обновление: скачай новую версию и импортируй поверх — изменённые карточки обновятся, '
    'история повторений сохранится.'
)

decks = {}


def deck(name: str, desc: str = '') -> genanki.Deck:
    if name not in decks:
        decks[name] = genanki.Deck(stable_id(name), name, description=desc)
    elif desc and not decks[name].description:
        decks[name].description = desc
    return decks[name]


deck(DATA['root'], ROOT_DESC)
# В исходной версии GUID зависел от текста вопроса. Сохраняем идентификаторы
# исправленных записей при импорте поверх колоды fd0eb4e. При переформулировке
# вопроса перенеси его прежний GUID в таблицу под новым ключом из cards.json.
legacy_guids = json.loads((ROOT / 'tools' / 'anki-guids.json').read_text(encoding='utf-8'))
used_guids = set()
total = 0
for d in DATA['decks']:
    parts = d['name'].split('::')
    for i in range(2, len(parts)):  # промежуточные колоды модулей
        deck('::'.join(parts[:i]))
    dk = deck(d['name'], d.get('desc', ''))
    for n in d['notes']:
        f = n['fields']
        guid = legacy_guids.get(n['guidKey']) or genanki.guid_for('shkola', n['guidKey'])
        if guid in used_guids:
            raise SystemExit(f'Повтор GUID у записи {n["guidKey"]}')
        used_guids.add(guid)
        tags = [t.replace(' ', '_') for t in n['tags']]
        if n['model'] == 'cloze':
            note = genanki.Note(model=CLOZE, fields=[f['q'], f.get('why', ''), f.get('src', ''), f['topic'], f['link']], tags=tags, guid=guid)
        else:
            note = genanki.Note(model=QA, fields=[f['q'], f['a'], f.get('why', ''), f.get('src', ''), f['topic'], f['link']], tags=tags, guid=guid)
        dk.add_note(note)
        total += 1

# картинки: в колоду попадают только файлы, на которые ссылаются карточки (anki/media, рисует tools/render-media.mjs)
MEDIA = ROOT / 'anki' / 'media'
used = sorted({m for d in DATA['decks'] for n in d['notes'] for v in n['fields'].values() for m in re.findall(r'<img src="([^"]+)"', str(v))})
def media_path(m):
    if Path(m).name!=m:
        raise ValueError('Ожидалось имя файла')
    return (ROOT / 'anki' / 'visual' / m) if m.startswith(('shk-view-','shk-ref-')) else (MEDIA / m)
missing = [m for m in used if not media_path(m).exists()]
if missing:
    raise SystemExit('Нет файлов картинок: ' + ', '.join(missing[:10]) + ' — запусти node tools/render-media.mjs')

pkg = genanki.Package(list(decks.values()), media_files=[str(media_path(m)) for m in used])
pkg.write_to_file(str(OUT))
print(f'Готово: {OUT.relative_to(ROOT)} — колод {len(decks)}, карточек {total}, картинок {len(used)}, {OUT.stat().st_size // 1024} КБ')
