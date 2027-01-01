"""Импорт обеих кратких колод в изолированные коллекции Anki. Нужны Python 3.11+, anki, genanki и Pillow.

python tools/check_short.py [папка-для-предпросмотра] [--previous папка-прежних-APKG]
node tools/test-short-views.cjs [та-же-папка]
"""
import argparse
import html
import json
import re
import shutil
import sqlite3
import tempfile
import zipfile
from contextlib import contextmanager
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit

import genanki

from PIL import Image, ImageSequence
from anki.collection import Collection, ImportAnkiPackageOptions, ImportAnkiPackageRequest
from anki.sound import TTSTag

from deck_inside import CHECK, DECK, INSIDE, PREFIX, ROOT, START, _read, _validate

SCHOOL = Path(__file__).resolve().parents[1]
ANKI = SCHOOL / "anki"
ATLAS = {row["id"]: row for row in _read(SCHOOL, "atlas")}
CAUSES = _read(SCHOOL, "why")
SHORT = ANKI / "short"
DECKS = json.loads((SHORT / "cards.json").read_text("utf8"))
OLD = "shkola-shchitovika"


@contextmanager
def temporary_collection():
    with tempfile.TemporaryDirectory() as tmp:
        col = Collection(str(Path(tmp) / "test.anki2"))
        try:
            yield col
        finally:
            col.close()


def load(col, code, folder=ANKI):
    col.import_anki_package(ImportAnkiPackageRequest(
        package_path=str(folder / (code + ".apkg")),
        options=ImportAnkiPackageOptions(with_scheduling=False),
    ))


def snapshot(col):
    # Контролируем идентификаторы, поля, интервалы, историю ответов и содержимое медиа.
    result = {}
    for table in ("notes", "cards", "revlog"):
        result[table] = {row[0]: row[1:] for row in col.db.all("select * from " + table)}
    result["decks"] = {d.id: d.name for d in col.decks.all_names_and_ids()}
    result["media"] = {f.name: sha256(f.read_bytes()).digest()
                       for f in Path(col.media.dir()).iterdir() if f.is_file()}
    return result


def preserved(before, after, *, exact=False):
    for name, old in before.items():
        new = after[name]
        changed = [key for key, value in old.items() if new.get(key) != value]
        assert not changed, (name, "потеря или изменение", changed[:5])
        if exact:
            assert len(old) == len(new), (name, "новые записи при повторном импорте", len(old), len(new))


def remember_answer(col, cid):
    # Настоящий ответ «хорошо», чтобы выявить сброс прогресса при импорте.
    card = col.get_card(cid)
    before = card.reps
    card.start_timer()
    col.sched.answerCard(card, 3)
    assert col.get_card(cid).reps == before + 1
    assert col.db.scalar("select count(*) from revlog where cid=?", cid) > 0


def package(deck):
    # В APKG позиция задаётся полем due. После импорта Anki может перенумеровать
    # колоды и карточки. Проверяем порядок отдельно до и после перенумерации.
    key = deck["id"]
    with zipfile.ZipFile(ANKI / (key + ".apkg")) as archive:
        assert archive.testzip() is None
        files = json.loads(archive.read("media"))
        assert all(i.isdigit() for i in files)
        assert sorted(archive.namelist()) == sorted(["collection.anki2", "media", *files])
        assert len(set(files.values())) == len(files)
        db = sqlite3.connect(":memory:")
        try:
            db.deserialize(archive.read("collection.anki2"))
            _validate(db, key)
            ordered = db.execute("select n.guid,c.due,c.ord,c.did from notes n "
                                 "join cards c on c.nid=n.id order by c.due").fetchall()
        finally:
            db.close()
        assert ordered == [(genanki.guid_for("school-mini-v1", c["id"]), i, 0, DECK[key])
                           for i, c in enumerate(deck["cards"], 1)], key
        return {name: sha256(archive.read(num)).digest() for num, name in files.items()}


def extension(code, text):
    # Метки сверяем с точками экспорта, а не с CSS, который проверяет браузер.
    if code in CHECK:
        question, answer = CHECK[code]
        assert question in text and answer in text and "Показать ответ" in text, code
        return dict(question=question, answer=answer, frames=[], links=[])
    target, question, caveat, lesson = INSIDE[code]
    chapter, key = target.split(".")
    atlas = ATLAS[chapter]
    part = next(p for p in atlas["items"] if p["key"] == key)
    links = [ROOT + "inside." + target]
    for s in (question, caveat, part["title"], part["why"], atlas["source"]):
        assert s and s in text, (code, s)
    if lesson:
        assert CAUSES[lesson]["link"].startswith(chapter + ".")
        assert CAUSES[lesson]["question"] in text
        links.append(ROOT + "lesson." + lesson)
    links.append(atlas["url"])
    frames = []
    # Сначала разрез, затем два закрытых переключателя дополнительных видов.
    for view in (1, 0, 2):
        data = (SCHOOL / "img" / f"section-{chapter}-{view}.webp").read_bytes()
        name = f"{PREFIX}{chapter}-{view}-{sha256(data).hexdigest()[:14]}.webp"
        pin = part["pin"][view] if view else None
        if pin:
            x, y = pin
            assert 0 <= x <= 1 and 0 <= y <= 1
            assert f"left:{x*100:.3f}%;top:{y*100:.3f}%" in text, code
        frames.append(dict(view=view, name=name, pin=pin))
    return dict(question=question, answer=part["why"], frames=frames, links=links)


def check_media(media, name, dest):
    src = media / name
    if name.endswith(".webp"):
        match = re.fullmatch(re.escape(PREFIX) + r"([a-zA-Z0-9-]+-[012])-[0-9a-f]{14}\.webp", name)
        assert match, name
        source = SCHOOL / "img" / ("section-" + match[1] + ".webp")
    else:
        source = SHORT / name
    assert src.read_bytes() == source.read_bytes(), name
    last_frame_ms = 0
    with Image.open(src) as im:
        assert im.width >= 300 and im.height > 100, name
        if name.endswith(".gif"):
            assert im.format == "GIF" and im.n_frames > 1, name
            frames = set()
            for frame in ImageSequence.Iterator(im):
                assert frame.info.get("duration", 0) > 0, name
                if frame.tell() + 1 < im.n_frames:
                    last_frame_ms += frame.info["duration"]
                frames.add(sha256(frame.convert("RGBA").tobytes()).digest())
            assert len(frames) > 1, name
        else:
            if name.endswith(".webp"):
                assert im.format == "WEBP" and im.size == (720, 720), name
            else:
                assert im.format == "PNG", name
            assert im.n_frames == 1, name
            im.load()
    shutil.copyfile(src, dest / name)
    return last_frame_ms


def render(col, deck, dest):
    expected = {c["id"]: c for c in deck["cards"]}
    assert len(expected) == len(deck["cards"]) == col.card_count() == col.note_count()
    result, refs = [], set()
    for cid in col.db.list("select id from cards order by due,id"):
        card = col.get_card(cid)
        assert col.decks.name(card.did) == "Школа щитовика · " + deck["title"]
        code = card.note()["Код"]
        assert re.fullmatch("[a-z0-9-]+", code)
        record = expected.pop(code)
        note = card.note()
        assert note.guid == genanki.guid_for("school-mini-v1", code), code
        tip, start, _ = note["Память"].partition(START)
        assert html.unescape(tip) == record["tip"] and start and note["Память"].count(START) == 1, code
        front, back = card.question(), card.answer()
        extra = extension(code, html.unescape(back))
        images = [f["name"] for f in extra["frames"]]
        for markup, ext, key in [(front, "png", "q"), (back, "gif", "a")]:
            assert '<main class="mini">' in markup and "{{" not in markup, code
            assert record[key] in html.unescape(markup), (code, key)
            filename = f"shk2-{code}.{ext}"
            expected_images = [filename] + (images if key == "a" else [])
            assert re.findall(r'<img\b[^>]*\bsrc="([^"]+)"', markup) == expected_images, code
            assert not re.search(r'<script\b|\son\w+\s*=', markup, re.I), code
            assert markup.count(START) == int(key == "a"), code
            assert markup.count('class="shk-pin"') == (2 if key == "a" and images else 0), code
            refs.update(expected_images)
            frame_ms = check_media(Path(col.media.dir()), filename, dest)
        for name in images:
            check_media(Path(col.media.dir()), name, dest)
        assert not card.question_av_tags(), code
        tags = card.answer_av_tags()
        assert len(tags) == 1 and isinstance(tags[0], TTSTag) and tags[0].lang == "ru_RU", (code, tags)
        assert html.unescape(tags[0].field_text).strip() == record["speak"], (code, tags)
        text = html.unescape(back)
        for key in ("why", "tip", "source", "label"):
            assert record[key] in text, (code, key)
        footer = [ROOT + record["route"], record["source"]]
        links = [html.unescape(url) for url in re.findall(r'<a\b[^>]*\bhref="([^"]+)"', back)]
        assert links == extra["links"] + footer, code
        assert all(urlsplit(url).scheme == "https" and urlsplit(url).hostname for url in links), code
        assert back.count("<details") == 2 + bool(images) + bool(record.get("prompt")), code
        assert ("Запрос для нейросети" in back) == bool(record.get("prompt")), code
        assert record.get("prompt", "") in text, code
        result.append(dict(deck=deck["id"], id=code, front=front, back=back,
                           lastFrameMs=frame_ms, prompt=record.get("prompt", ""), guid=note.guid,
                           footer=footer, **extra))
    assert not expected and [r["id"] for r in result] == [c["id"] for c in deck["cards"]]
    assert refs == {f.name for f in Path(col.media.dir()).iterdir() if f.is_file()}
    return result


def upgrade(previous, views, media):
    # Обновляем обе прежние короткие колоды с историей реальных ответов.
    with temporary_collection() as col:
        for deck in DECKS:
            load(col, deck["id"], previous)
            remember_answer(col, col.db.scalar("select max(id) from cards"))
        before = snapshot(col)
        assert len(before["notes"]) == 47 and len(before["revlog"]) == 2
        fields = {nid: list(col.get_note(nid).fields) for nid in before["notes"]}
        assert all(START not in f[7] for f in fields.values())
        for deck in DECKS:
            load(col, deck["id"])
        after = snapshot(col)
        assert after["media"] == media
        for key in ("decks", "cards", "revlog"):
            assert before[key] == after[key], key
        assert before["notes"].keys() == after["notes"].keys()
        for nid, old in fields.items():
            note = col.get_note(nid)
            assert note.guid == before["notes"][nid][0]
            updated = list(note.fields)
            assert updated[7].count(START) == 1
            updated[7] = updated[7].partition(START)[0]
            assert updated == old, old[0]
        assert {col.get_card(cid).note().guid for cid in after["cards"]} == {v["guid"] for v in views}


def check(dest, previous=None):
    dest.mkdir(parents=True, exist_ok=True)
    views, media = [], {}
    assert [(d["id"], len(d["cards"])) for d in DECKS] == [("master", 23), ("expert", 24)]
    assert len(INSIDE) == 22 and len(CHECK) == 25 and not CHECK.keys() & INSIDE.keys()
    for deck in DECKS:
        files = package(deck)
        for name, digest in files.items():
            assert media.setdefault(name, digest) == digest, name
        with temporary_collection() as col:
            load(col, deck["id"])
            views.extend(render(col, deck, dest))
            remember_answer(col, col.find_cards("")[0])
            first = snapshot(col)
            assert first["media"] == files
            load(col, deck["id"])
            preserved(first, snapshot(col), exact=True)
            print(deck["id"], col.card_count(), "карточек, повторный импорт и ответ сохранены")
    by_id = {c["id"] for c in views}
    assert by_id == INSIDE.keys() | CHECK.keys()
    assert len(by_id) == len({c["guid"] for c in views}) == len(views) == 47
    assert sum(len(c["frames"]) for c in views) == 22 * 3
    assert sum(bool(c["prompt"]) for c in views) == 6
    if previous:
        upgrade(previous, views, media)
    # Вопрос о равных токах по 50 А не должен показывать вместо них шкалу 40 А / 30 мА.
    if {"trip", "twoamps"} <= by_id:
        for ext in ("gif", "png"):
            assert (dest / f"shk2-trip.{ext}").read_bytes() != (dest / f"shk2-twoamps.{ext}").read_bytes(), (
                "Одинаковая схема для разных задач об УЗО", ext)
    # Обе колоды поверх старой, в обратном порядке. Проверяем каждую границу импорта.
    with temporary_collection() as col:
        load(col, OLD)
        # В публичном выпуске может не быть исходного индекса большой колоды.
        # Сами записи и карточки архива сверяем при каждом импорте.
        with zipfile.ZipFile(ANKI / (OLD + ".apkg")) as archive:
            db = sqlite3.connect(":memory:")
            try:
                db.deserialize(archive.read("collection.anki2"))
                old_guids = sorted(row[0] for row in db.execute("select guid from notes"))
                assert old_guids == sorted(col.db.list("select guid from notes"))
                assert db.execute("select count(*) from cards").fetchone()[0] == col.card_count()
            finally:
                db.close()
        if (ANKI / "cards.json").is_file():
            old_data = json.loads((ANKI / "cards.json").read_text("utf8"))
            assert col.note_count() == sum(len(d["notes"]) for d in old_data["decks"])
        remember_answer(col, col.find_cards("")[0])
        old = snapshot(col)
        print("Исходная колода", col.note_count(), "записей,", col.card_count(), "карточек")
        for deck in reversed(DECKS):
            before = snapshot(col)
            load(col, deck["id"])
            after = snapshot(col)
            preserved(before, after)
            added = after["cards"].keys() - before["cards"].keys()
            assert len(added) == len(deck["cards"])
            assert {col.get_card(cid).note()["Код"] for cid in added} == {c["id"] for c in deck["cards"]}
            remember_answer(col, min(added))
        together = snapshot(col)
        for deck in DECKS:
            load(col, deck["id"])
        final = snapshot(col)
        preserved(together, final, exact=True)
        preserved(old, final)
        assert final["media"] == {**old["media"], **media}
        assert len(final["revlog"]) == 1 + len(DECKS)
        print("Вместе", col.note_count(), "записей,", col.card_count(), "карточек. Сохранены все 3 ответа")
    (dest / "views.json").write_text(json.dumps(views, ensure_ascii=False), "utf8")
    (dest / "index.html").write_text('<!doctype html><meta charset="utf-8">'
                                    '<meta name="viewport" content="width=device-width,initial-scale=1">'
                                    '<body class="card"></body>', "utf8")
    print("Anki", 2 * len(views), "сторон,", len(media), "файлов медиа,", len(views), "тегов TTS ru_RU")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dest", nargs="?", type=Path, default=ANKI.parents[1] / "anki2-preview")
    parser.add_argument("--previous", type=Path, help="Папка прежних master.apkg и expert.apkg без разрезов")
    args = parser.parse_args()
    check(args.dest.resolve(), args.previous.resolve() if args.previous else None)
