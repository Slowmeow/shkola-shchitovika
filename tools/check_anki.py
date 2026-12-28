"""Проверяет колоду настоящим движком Anki: импорт в пустую коллекцию, отрисовка всех карточек,
повторный импорт без дублей. Нужен пакет anki (pip install anki).

Запуск: python tools/check_anki.py [путь к .apkg] [--upgrade-from путь к предыдущей версии.apkg]
"""
import argparse
import json
import re
import tempfile
from pathlib import Path

from anki.collection import Collection, ImportAnkiPackageRequest, ImportAnkiPackageOptions

ROOT = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('deck', type=Path, nargs='?', default=ROOT / 'anki' / 'shkola-shchitovika.apkg')
parser.add_argument('--upgrade-from', type=Path, help='Сначала импортировать предыдущую версию в пустую коллекцию')
args = parser.parse_args()
APKG = args.deck.resolve()
EXPECTED = json.loads((ROOT / 'anki' / 'cards.json').read_text(encoding='utf-8'))
want_notes = sum(len(d['notes']) for d in EXPECTED['decks'])
want_decks = {d['name'] for d in EXPECTED['decks']}

errors = []
with tempfile.TemporaryDirectory() as tmp:
    col = Collection(str(Path(tmp) / 'test.anki2'))

    def do_import(package=APKG):
        req = ImportAnkiPackageRequest(package_path=str(package), options=ImportAnkiPackageOptions(with_scheduling=False))
        return col.import_anki_package(req)

    if args.upgrade_from:
        do_import(args.upgrade_from.resolve())
        old_ids = dict(col.db.all('select guid, id from notes'))
    do_import()
    if args.upgrade_from:
        new_ids = dict(col.db.all('select guid, id from notes'))
        kept = sum(new_ids.get(guid) == nid for guid, nid in old_ids.items())
        print(f'Обновление поверх старой версии. Сохранено записей с прежним ID: {kept} из {len(old_ids)}')
        if kept != len(old_ids):
            errors.append('При обновлении утрачены исходные идентификаторы')
        # Проверяем, что изменились сами ответы, а старые записи не остались
        # рядом с новыми из-за переименования карточек или старой даты сборки.
        expected = set()
        for d in EXPECTED['decks']:
            for n in d['notes']:
                f = n['fields']
                fields = [f['q']] + ([] if n['model'] == 'cloze' else [f['a']])
                fields.extend([f.get('why', ''), f.get('src', ''), f['topic'], f['link']])
                expected.add('\x1f'.join(fields))
        stale = set(col.db.list('select flds from notes')) - expected
        if stale:
            errors.append(f'Записи со старым или изменённым содержимым: {len(stale)}')
    notes, cards = col.note_count(), col.card_count()
    if notes != want_notes:
        errors.append(f'записей {notes}, ожидалось {want_notes}')
    names = {d.name for d in col.decks.all_names_and_ids()}
    missing = want_decks - names
    if missing:
        errors.append('нет колод: ' + ', '.join(sorted(missing)[:5]))

    # каждая карточка отрисовывается без ошибок и без незаменённых полей
    for cid in col.find_cards(''):
        c = col.get_card(cid)
        q, a = c.question(), c.answer()
        for side, html in (('вопрос', q), ('ответ', a)):
            if '{{' in html or 'error' in html.lower() and 'template' in html.lower():
                errors.append(f'карточка {cid}: ошибка шаблона на стороне «{side}»')
                break
        if not re.sub(r'<[^>]+>|\s', '', q):
            errors.append(f'карточка {cid}: пустой вопрос')

    # картинки: каждая, на которую ссылается карточка, лежит в папке медиа коллекции
    have = {p.name for p in Path(col.media.dir()).iterdir()}
    refs = {m for d in EXPECTED['decks'] for n in d['notes'] for v in n['fields'].values() for m in re.findall(r'<img src="([^"]+)"', str(v))}
    lost = sorted(refs - have)
    if lost:
        errors.append(f'нет картинок в коллекции: {len(lost)} (например, {lost[0]})')

    # повторный импорт той же колоды не создаёт дублей
    do_import()
    if col.note_count() != notes:
        errors.append(f'повторный импорт создал дубли: {col.note_count()} вместо {notes}')

    # пример карточки
    first = col.find_cards('"deck:Школа щитовика::00*"')[:1]
    sample = col.get_card(first[0]).question() if first else ''
    tree = sorted(n for n in names if n.count('::') <= 1)
    col.close()

print(f'Anki: импортировано записей {notes}, карточек {cards}, колод {len(names)}, картинок {len(refs)}')
print('Верхний уровень:', '; '.join(tree[:20]))
if sample:
    print('Пример вопроса:', re.sub(r'<[^>]+>', ' ', sample)[:200].strip())
if errors:
    print('ОШИБКИ:')
    for e in errors[:30]:
        print(' -', e)
    raise SystemExit(1)
print('Ошибок: 0')
