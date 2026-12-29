"""Импорт обеих кратких колод в изолированные коллекции Anki. Нужны anki и Pillow.

python tools/check_short.py [папка-для-предпросмотра]
node tools/test-short-views.cjs [та-же-папка]
"""
import argparse
import html
import json
import re
import shutil
import tempfile
from contextlib import contextmanager
from hashlib import sha256
from pathlib import Path

from PIL import Image, ImageSequence
from anki.collection import Collection, ImportAnkiPackageOptions, ImportAnkiPackageRequest
from anki.sound import TTSTag

ANKI = Path(__file__).resolve().parents[1] / "anki"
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


def load(col, code):
    col.import_anki_package(ImportAnkiPackageRequest(
        package_path=str(ANKI / (code + ".apkg")),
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


def check_media(media, name, dest):
    src = media / name
    assert src.read_bytes() == (SHORT / name).read_bytes(), name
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
            assert im.format == "PNG" and im.n_frames == 1, name
            im.load()
    shutil.copyfile(src, dest / name)
    return last_frame_ms


def render(col, deck, dest):
    expected = {c["id"]: c for c in deck["cards"]}
    assert len(expected) == len(deck["cards"]) == col.card_count() == col.note_count()
    result = []
    for cid in col.find_cards(""):
        card = col.get_card(cid)
        assert col.decks.name(card.did) == "Школа щитовика · " + deck["title"]
        code = card.note()["Код"]
        assert re.fullmatch("[a-z0-9-]+", code)
        record = expected.pop(code)
        front, back = card.question(), card.answer()
        for markup, ext, key in [(front, "png", "q"), (back, "gif", "a")]:
            assert '<main class="mini">' in markup and "{{" not in markup, code
            assert record[key] in html.unescape(markup), (code, key)
            filename = f"shk2-{code}.{ext}"
            assert re.findall(r'<img\b[^>]*\bsrc="([^"]+)"', markup) == [filename], code
            frame_ms = check_media(Path(col.media.dir()), filename, dest)
        assert not card.question_av_tags(), code
        tags = card.answer_av_tags()
        assert len(tags) == 1 and isinstance(tags[0], TTSTag) and tags[0].lang == "ru_RU", (code, tags)
        assert html.unescape(tags[0].field_text).strip() == record["speak"], (code, tags)
        text = html.unescape(back)
        for key in ("why", "tip", "source", "label"):
            assert record[key] in text, (code, key)
        assert 'href="https://slowmeow.github.io/shkola-shchitovika/#' + record["route"] + '"' in text, code
        assert ("<details>" in back) == bool(record.get("prompt")), code
        assert record.get("prompt", "") in text, code
        result.append(dict(deck=deck["id"], id=code, front=front, back=back,
                           lastFrameMs=frame_ms, prompt=record.get("prompt", "")))
    assert not expected
    return result


def check(dest):
    dest.mkdir(parents=True, exist_ok=True)
    views = []
    for deck in DECKS:
        with temporary_collection() as col:
            load(col, deck["id"])
            views.extend(render(col, deck, dest))
            remember_answer(col, col.find_cards("")[0])
            first = snapshot(col)
            assert len(first["media"]) == 2 * col.card_count()
            load(col, deck["id"])
            preserved(first, snapshot(col), exact=True)
            print(deck["id"], col.card_count(), "карточек, повторный импорт и ответ сохранены")
    by_id = {c["id"] for c in views}
    assert len(by_id) == len(views)
    # Вопрос о равных токах по 50 А не должен показывать вместо них шкалу 40 А / 30 мА.
    if {"trip", "twoamps"} <= by_id:
        for ext in ("gif", "png"):
            assert (dest / f"shk2-trip.{ext}").read_bytes() != (dest / f"shk2-twoamps.{ext}").read_bytes(), (
                "Одинаковая схема для разных задач об УЗО", ext)
    # Обе колоды поверх старой, в обратном порядке. Проверяем каждую границу импорта.
    with temporary_collection() as col:
        load(col, OLD)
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
        assert len(final["revlog"]) == 1 + len(DECKS)
        print("Вместе", col.note_count(), "записей,", col.card_count(), "карточек. Сохранены все 3 ответа")
    (dest / "views.json").write_text(json.dumps(views, ensure_ascii=False), "utf8")
    (dest / "index.html").write_text('<!doctype html><meta charset="utf-8">'
                                    '<meta name="viewport" content="width=device-width,initial-scale=1">'
                                    '<body class="card"></body>', "utf8")
    print("Anki", 2 * len(views), "сторон и файлов медиа,", len(views), "тегов TTS ru_RU")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dest", nargs="?", type=Path, default=ANKI.parents[1] / "anki2-preview")
    check(parser.parse_args().dest.resolve())
