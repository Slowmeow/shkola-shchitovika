"""Extend the two short school APKG packages. No access to an Anki profile.

Python 3.11+ with SQLite serialization. In tools/build_short.py import enrich
from this file, then pass the freshly generated package through it. See README.
The original cards.json and mini-data.js stay plain text. All three views use
the school's own exported images and projections, never hand-placed pins.
"""
import argparse
import hashlib
import html
from io import BytesIO
import json
import math
from pathlib import Path
import re
import sqlite3
import time
from urllib.parse import urlsplit
import zipfile


MODEL = 1875016461
DECK = {'master': 1832159012, 'expert': 1832159013}
FIELDS = 'Код Тема Вопрос Рисунок Ответ Движение Почему Память Голос Запрос Страница Ссылка Источник'.split()
ROOT = 'https://slowmeow.github.io/shkola-shchitovika/#'
START = '<details class="shk-inside"'
PREFIX = 'shk3-section-'

# The map names an actual component, never an approximate position. Where
# the model and the card refer to different products that distinction is
# displayed next to the figure, before any text about the mechanism.
# (chapter.part, short observation cue, comparison note, optional cause id)
INSIDE = {
    'feed': ('breaker.fixed', 'Где внутри автомата прерывается путь от W1 к W2?',
             'Здесь показан путь через контакты. Бирки W1 и W2 относятся только к рисунку выше.', ''),
    'direction': ('breaker.upper', 'Что определяет место зажима на этом макете?',
                  'Вид сверху не подтверждает, с какой стороны подано питание.', ''),
    'reserve': ('transfer.common', 'Какой вывод общий для двух путей питания?',
                'Разрез ручного переключателя резерва. Назначение клемм сверяют по схеме конкретного аппарата.', 'five-rules'),
    'dark': ('indicator.diode', 'Из-за какой детали окно может остаться тёмным?',
             'Учебная сигнальная лампа. Её состояние не подтверждает отсутствие напряжения.', ''),
    'cable': ('cable.l', 'Где выделяется тепло при прохождении тока?',
              'Нагреваются нагруженные жилы. Отвод тепла зависит и от того, что окружает кабель.', ''),
    'c16': ('breaker.thermal', 'Почему небольшой перегруз не всегда отключается сразу?',
            'Для нагрева нужно время. Макет показывает принцип, время отключения по нему не определяют.', 'choose'),
    'imbalance': ('rcd.core', 'Как кольцо замечает недостающие 40 мА?',
                  'Пример относится к однофазной цепи с двумя рабочими проводниками.', 'rcd'),
    'combined': ('rcbo.magnet', 'Какой узел нужен при коротком замыкании?',
                 'Пример дифавтомата. Общее кольцо следит за утечкой, а у защиты от сверхтока свои узлы.', ''),
    'twoamps': ('rcd.sense', 'Как сигнал об утечке доходит до расцепителя?',
                'Найди тонкие сигнальные выводы рядом с кольцом. Номинальный ток нагрузки по ним не идёт.', 'rcd'),
    'continuity': ('cabinet.pe', 'Где сходятся защитные проводники щита?',
                   'На макете можно найти нужные точки. Сопротивление цепи по виду не определить.', ''),
    'insulation': ('cable.lSkin', 'Какой слой разделяет металл соседних жил?',
                   'Иллюстрация к примеру про изоляцию. Значение из протокола по ней не оценить.', 'insulation'),
    'testkey': ('rcd.test', 'Где возникает разница токов при нажатии «Т»?',
                'Это путь проверки в модели. Секундомера в нём нет.', 'rcd-test'),
    'core': ('cable.l', 'У какой части кабеля сечение 2,5 мм²?',
             'Условный разрез ВВГнг(А)-LS 3×2,5 на 0,66 кВ. Толщина слоёв на рисунке условна.', ''),
    'jacket': ('cable.nSkin', 'Чем изоляция одной жилы отличается от оболочки кабеля?',
               'Здесь показан только вариант без дополнительной внутренней оболочки. Оба размера сравни по таблице ИВКЗ.', ''),
    'space': ('din.hook', 'Почему два свободных места на разных рейках не складываются?',
              'Здесь один аппарат на фрагменте рейки. Для широкого аппарата нужен непрерывный участок.', 'din'),
    'node': ('lever.bridge', 'Что связывает соседние гнёзда?',
             'Для сравнения показана двухместная 221-412. В вопросе трёхместная 221-413. В обеих клеммах общий проводящий узел.', 'connections'),
    'shell': ('voltage.terminals', 'Где заканчивается передняя панель и начинаются клеммы?',
              'Это другой прибор, IEK РН-д. Сравни только расположение узлов. Значения IP для РН-106 бери из его паспорта.', ''),
    'restart': ('voltage.delay', 'Почему после восстановления напряжения выход может включиться позже?',
                'Для сравнения показана логика IEK РН-д. Условия и выдержку РН-104 сверяют по его руководству.', 'rn'),
    'breaking': ('breaker.chute', 'Куда уходит дуга при размыкании контактов?',
                 'Типовой автомат на один полюс. По числу пластин нельзя определить отключающую способность RX³.', 'mcb'),
    'curve': ('breaker.coil', 'Что в автомате быстро реагирует на большой ток?',
              'Это схема работы узла. Границы для RX³ взяты из техлиста Legrand.', 'mcb-curves'),
    'poles': ('breaker.fixed', 'Как выглядит разрыв цепи одного полюса?',
              'На макете один полюс. На нём нельзя проверить характеристики двухполюсного исполнения RX³.', ''),
    'trip': ('rcd.phase', 'Почему даже при 50 А УЗО может не заметить перегрузку?',
             'Два одинаковых встречных тока дают нулевую разность. В примере превышен номинальный ток УЗО.', 'rcd'),
}

# Deliberate retrieval before revealing the answer. These do not become new
# notes and do not replace the original facts, sources, TTS or AI prompts.
CHECK = {
    'labels': ('Наклейку заменили по старой схеме. Расхождение устранено?',
               'Нет. Теперь надписи совпали, но фактическую линию ещё не подтвердили.'),
    'step': ('Провод лежит тихо. Что изменилось для прохожего?',
             'По виду состояние провода неизвестно. Оставайся на расстоянии, предупреди других и сообщи об обрыве по номеру 112.'),
    'rescue': ('Что первым делом сообщить диспетчеру?',
               'Назови место и предупреди, что человек может быть под напряжением. Не прикасайся к нему, пока сохраняется опасность.'),
    'retest': ('Исправили общий контакт нескольких линий. Достаточно проверить только одну?',
               'Нужно выяснить, на какие результаты влиял общий контакт. Специалист повторит неудачную проверку и все затронутые испытания.'),
    'handover': ('Можно найти измерения одной розеточной группы без устных подсказок?',
                 'Сопоставь обозначение группы на схеме со строкой отчёта. Если связь потерялась, запроси уточнение.'),
    'redact': ('Телефон удалён, но в примечании остались адрес и фамилия. Можно отправлять?',
               'Нет. Вынеси в новую таблицу только нужные позиции. Ещё раз проверь текст каждой передаваемой строки.'),
    'origin': ('На двух листах есть строка 17. Как избежать путаницы?',
               'Сохрани разные пары, например «А / 17» и «Б / 17». Оставь исходное описание рядом с каждой парой.'),
    'blanks': ('У десяти строк есть цены, у одной нет. Как подписать сумму?',
               '«Сумма по десяти позициям. Одна цена не указана». Итог всего заказа пока неизвестен.'),
    'skus': ('Таблица превратила 0016 в 16. Что проверить?',
             'Верни исходную строку и сверь оба кода по каталогу. Если потеряны нули, нельзя восстановить точный код догадкой.'),
    'packs': ('Если одна пачка стоит 280 ₽, сколько уйдёт на закупку?',
              'За три пачки заплатишь 840 ₽. В расчёт берут целые пачки, даже если используют только 23 клеммы.'),
    'freight': ('При какой доставке у поставщика А суммы сравняются?',
                'При 500 ₽. Тогда 5 000 ₽ за товар и доставка вместе дадут те же 5 500 ₽.'),
    'flat': ('В предложении остался единственный размер 5,6 мм. Чего не хватает?',
             'Второго габарита 11,7 мм. У плоского кабеля ширина и толщина различаются.'),
    'screen': ('Можно ли по букве Э сразу заключить, что кабель бронированный?',
               'Нет. Здесь Э указывает на экран. Наличие брони проверяют отдельно в конструкции кабеля.'),
    'pairs': ('Сколько жил в записи 3×2×0,5 при том же порядке чисел?',
              'Шесть. Три пары по две жилы, сечение каждой жилы 0,5 мм².'),
    'voltage': ('Нашёл 9,7 мм в правильной строке. Что мог пропустить?',
                'Заголовок столбца. В таблице без внутренней оболочки 9,7 мм относятся к 660 В.'),
    'coil': ('Сколько весит 200 м без упаковки при той же удельной массе?',
             '35,42 кг. Это пятая часть километра. Упаковку и барабан считают отдельно.'),
    'typo': ('Можно заменить 3,6 мм на 13,6 мм, если так правдоподобнее?',
             'Нет. Расчёт помогает заметить несостыковку. Исправленное число должен подтвердить изготовитель.'),
    'size': ('На плане стены есть только ширина и высота. Как подписать их для этого щита?',
             'Ширина 330 мм, высота 540 мм. Для крепежа нужен монтажный чертёж.'),
    'package': ('Можно ли принять 120 мм за свободную глубину для аппаратов?',
                'Нет. Это наружный размер корпуса. Полезное место внутри проверяют по монтажным данным.'),
    'rows': ('На одной рейке занято 9 из 12 мест. Сколько свободно именно на ней?',
             'Три места. По общему количеству пока не видно, расположены ли они рядом.'),
    'strip': ('Откуда начинается мерка длины зачистки?',
              'От края изоляции до кончика проводника. Для 221-413 в техлисте указано 11 мм.'),
    'six': ('В заказе записано только «WAGO 221». Этого достаточно для выбора мерки?',
            'Нет. Найди полный артикул и соответствующий ему технический лист. У 221-612 указан диапазон.'),
    'solid': ('Какая строка важнее первой проверки по числу 1,5?',
              'Строка о типе проводника. В листе 2273-203 диапазон относится к однопроволочной жиле.'),
    'current': ('Нагрузка оказалась двигателем. Достаточно найденных 40 А и 63 А?',
                'Нет. Эти значения относятся к активной нагрузке. Условия коммутации двигателя требуют отдельной проверки.'),
    'power': ('Почему вычисление 14 × 0,4 не даёт искомого предела?',
              'У предела коммутации своя строка в таблице. Для cos φ = 0,4 изготовитель указывает 2 кВА.'),
}


def _read(root, name):
    s = (root / 'js' / (name+'-data.js')).read_text('utf-8')
    return json.JSONDecoder().raw_decode(s.split('=', 1)[1].lstrip())[0]


def _safe(url):
    if urlsplit(url).scheme != 'https' or not urlsplit(url).hostname:
        raise ValueError('Ожидалась HTTPS-ссылка')
    return html.escape(url, quote=True)


class Frames:
    def __init__(self, root):
        self.school = Path(root)
        self.atlas = {c['id']: c for c in _read(self.school, 'atlas')}
        self.causes = _read(self.school, 'why')
        self.media = {}

    def picture(self, chapter, item, view):
        cid = chapter['id']
        if not re.fullmatch('[a-zA-Z0-9-]+', cid):
            raise ValueError('Некорректный ключ модели')
        src = f'section-{cid}-{view}.webp'
        data = (self.school / 'img' / src).read_bytes()
        if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
            raise ValueError(src)
        filename = f'{PREFIX}{cid}-{view}-{hashlib.sha256(data).hexdigest()[:14]}.webp'
        self.media[filename] = data
        x, y = item['pin'][view]
        if not (math.isfinite(x) and math.isfinite(y) and 0 <= x <= 1 and 0 <= y <= 1):
            raise ValueError(f'Некорректная проекция {cid}.{item["key"]}')
        title = html.escape(item['title'])
        alt = html.escape(chapter['title']) + (' снаружи' if not view else ' · ' + title)
        # A closed cover obscures the actual part. Never put a pin on it.
        marker = '' if not view else (
            '<span aria-hidden="true" class="shk-pin" style="position:absolute;'
            f'left:{x*100:.3f}%;top:{y*100:.3f}%;transform:translate(-50%,-50%);'
            'box-sizing:border-box;width:7%;aspect-ratio:1;border:3px solid #ffd23f;'
            'border-radius:50%;box-shadow:0 0 0 1px #111, inset 0 0 0 1px #111;pointer-events:none"></span>')
        return (f'<span class="shk-image" style="display:block;position:relative;max-width:320px;margin:10px auto 0">'
                f'<img src="{filename}" alt="{alt}" width="720" height="720" style="display:block;width:100%;height:auto;max-width:100%;border-radius:12px;margin:0">'
                f'{marker}</span>')

    def extend(self, key):
        if key in CHECK:
            question, answer = map(html.escape, CHECK[key])
            return (START+'><summary>Проверь себя</summary><p>'+question+'</p>'
                    '<details><summary style="padding-top:2px">Показать ответ</summary>'
                    '<p>'+answer+'</p></details></details>')
        target, question, caveat, lesson = INSIDE[key]
        cid, component = target.split('.')
        c = self.atlas[cid]
        item = next(i for i in c['items'] if i['key'] == component)
        why = html.escape(item['why'])
        if lesson:
            node = self.causes[lesson]
            if not node.get('link','').startswith(cid+'.'):
                raise ValueError('Сменилась привязка урока '+lesson)
            extra = (f'<a style="display:block;margin-top:12px;font-size:.95em" href="{ROOT}lesson.{lesson}">'
                     f'{html.escape(node["question"])} ↗</a>')
        else:
            extra = ''
        out = [START+'><summary>Почему здесь</summary>',
               '<p style="font-size:1.07em;font-weight:650">'+html.escape(question)+'</p>',
               '<p>'+html.escape(caveat)+'</p>', self.picture(c,item,1),
               '<div style="text-align:center;padding:8px 0 0;font-weight:650">'+html.escape(item['title'])+'</div>',
               '<p>'+why+'</p>']
        for mode, title in ((0,'Посмотреть снаружи'),(2,'Раздвинуть детали')):
            out.append('<details><summary style="padding-top:9px">'+title+'</summary>'+self.picture(c,item,mode)+'</details>')
        out.extend(['<a style="display:block;margin:15px 0 6px" href="'+ROOT+'inside.'+target+'">Открыть узел в 3D ↗</a>', extra,
                    '<span style="display:block;font-size:.92em">Учебная модель · <a href="'+_safe(c["url"])+'">'+html.escape(c['source'])+' ↗</a></span>',
                    '</details>'])
        return ''.join(out)


def _validate(db, code):
    if db.execute('pragma integrity_check').fetchone()[0] != 'ok':
        raise ValueError('Повреждён исходный APKG')
    model = json.loads(db.execute('select models from col').fetchone()[0])[str(MODEL)]
    if ([field['name'] for field in model['flds']] != FIELDS or
        '{{Память}}' not in model['tmpls'][0]['afmt'] or
        '{{tts ru_RU:Голос}}' not in model['tmpls'][0]['afmt']):
        raise ValueError('Изменился формат модели')
    notes = db.execute('select id, guid, mid, flds, mod from notes order by id').fetchall()
    cards = dict(db.execute('select nid,did from cards'))
    if (len(notes) != {'master':23,'expert':24}[code] or len(cards) != len(notes) or
        len(set(x[1] for x in notes)) != len(notes) or
        any(x[2]!=MODEL or cards[x[0]]!=DECK[code] for x in notes)):
        raise ValueError('Проверить идентификаторы колод и записей')
    return notes


def enrich(package, school, code, modified=None):
    """Return APKG bytes. Reapplying to the same output is a no-op."""
    root = Path(school)
    if code not in DECK:
        raise ValueError('Только две короткие колоды')
    groups = json.loads((root / 'anki' / 'short' / 'cards.json').read_text('utf-8'))
    expected = {c['id'] for g in groups if g['id']==code for c in g['cards']}
    if INSIDE.keys() & CHECK.keys() or INSIDE.keys() | CHECK.keys() != {c['id'] for g in groups for c in g['cards']}:
        raise ValueError('Проверь привязки карточек после изменения списка')
    frames = Frames(root)
    with zipfile.ZipFile(BytesIO(package)) as archive:
        files = {f.filename: archive.read(f) for f in archive.infolist()}
    if 'collection.anki2' not in files or 'collection.anki21' in files or 'collection.anki21b' in files:
        raise ValueError('Ожидался стандартный пакет из build_short.py')
    db = sqlite3.connect(':memory:')
    changed = False
    try:
        db.deserialize(files['collection.anki2'])
        notes = _validate(db, code)
        if {n[3].split('\x1f')[0] for n in notes} != expected:
            raise ValueError('Список заметок не совпадает с исходными данными')
        now = int(time.time()) if modified is None else int(modified)
        for nid, guid, mid, old, stamp in notes:
            fields = old.split('\x1f')
            key = fields[0]
            if len(fields)!=len(FIELDS) or not fields[7]:
                raise ValueError(f'Некорректная запись {key}')
            memory = fields[7].partition(START)[0]
            fields[7] = memory + frames.extend(key)
            new = '\x1f'.join(fields)
            if new != old:
                # Only field 7 changes. sfld is the question and csum covers
                # the first field (key), so neither cache should be replaced.
                db.execute('update notes set flds=?,mod=? where id=?', (new,max(stamp+1,now),nid))
                changed = True
        if not changed:
            return package
        db.commit()
        _validate(db, code)
        files['collection.anki2'] = db.serialize()
    finally:
        db.close()
    media = json.loads(files['media'])
    if set(files) != {'collection.anki2','media',*media.keys()} or not all(i.isdigit() for i in media):
        raise ValueError('Неизвестный формат списка медиафайлов')
    for i,filename in tuple(media.items()):
        if filename.startswith(PREFIX):
            del files[i], media[i]
    for name,payload in sorted(frames.media.items()):
        index = str(max(map(int, media),default=-1)+1)
        files[index] = payload
        media[index] = name
    files['media'] = json.dumps(media, ensure_ascii=False, separators=(',',':')).encode('utf-8')
    out = BytesIO()
    with zipfile.ZipFile(out, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for name, payload in files.items():
            archive.writestr(name,payload)
    return out.getvalue()


def main():
    cmd = argparse.ArgumentParser(description='Собрать копии двух коротких колод для проверки')
    cmd.add_argument('--school',type=Path,required=True)
    cmd.add_argument('--out',type=Path,required=True)
    args = cmd.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    for code in DECK:
        src = args.school / 'anki' / (code+'.apkg')
        dst = args.out / src.name
        if dst.resolve() == src.resolve() or (dst.exists() and src.samefile(dst)):
            raise ValueError('Для прогона нужен отдельный каталог')
        blob = enrich(src.read_bytes(), args.school, code)
        dst.write_bytes(blob)
        print(code, len(blob), 'bytes', hashlib.sha256(blob).hexdigest()[:12])


if __name__ == '__main__':
    main()
