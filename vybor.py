#!/usr/bin/env python3
"""Какая фигура у новости. Поле "f" в data/news.json: имя из proyavka.js или "kristall-0".."kristall-23".

  vybor.py news.json            показать, что предлагается новостям без f, и проверить уже выбранные
  vybor.py news.json --write    вписать предложенное (выбранное руками не меняется)

Решает редактор: предложение по словам заголовка это только черновик.
Код выхода 1: есть неизвестная фигура или повтор внутри одного дня.
"""
import json
import re
import sys
from pathlib import Path

PREDMETY = {
    "zamok": "Замок: взлом, утечка, пароли, защита данных",
    "chip": "Чип: процессоры, видеокарты, экспорт чипов",
    "molotok": "Судейский молоток: суд, иск, штраф, принятый закон",
    "kapitoliy": "Здание власти: парламент, правительство, ведомства, проекты законов",
    "monety": "Монеты: деньги, инвестиции, сделки, цены",
    "telefon": "Телефон: приложения, мобильные версии",
    "oblachko": "Реплика: чат-боты, разговор, советы бота",
    "korobka": "Открытая коробка: открытые веса, выложили бесплатно",
    "nota": "Нота: музыка, звук",
    "mikrofon": "Микрофон: речь, голос, распознавание",
    "kartina": "Картина: генерация и правка изображений",
    "kamera": "Кинокамера: видео, кино",
    "glaz": "Глаз: слежка, зрение модели, распознавание лиц",
    "lupa": "Лупа: поиск, исследование, проверка",
    "kniga": "Книга: обучение, авторское право, тексты",
    "server": "Серверная стойка: дата-центры, облако, мощности",
    "molniya": "Молния: электричество, энергия для ИИ",
    "zhuk": "Жук: ошибка, уязвимость, вредоносный код",
    "maska": "Маска: обман, подделка, дипфейк",
    "robot": "Робот: роботы, автоматизация, агенты",
    "mashina": "Машина: автопилот, такси без водителя",
    "tabletka": "Таблетка: здоровье, медицина, лекарства",
    "kristall": "Кристалл: предмета нет: новая модель, новая версия, отчёт",
}
KR = 24
# порядок важен: сверху то, что ближе к вещи, ниже общее
SLOVA = [
    ("molotok", r"суд(?!ь)|судь|иск[аиу]?\b|штраф|приговор"),
    ("chip", r"чип(?!с)|процессор|видеокарт|gpu\b|tpu\b"),
    ("zamok", r"взлом|украл|утеч|утек|парол|шифр"),
    ("zhuk", r"вредонос|уязвим|вирус"),
    ("tabletka", r"здоров|врач|медиц|лекарств|пациент"),
    ("mashina", r"автопилот|такси|автомобил"),
    ("robot", r"робот"),
    ("mikrofon", r"реч[ьи]|голос|диктор"),
    ("nota", r"музык|звук|песн"),
    ("kamera", r"видео|кино|фильм"),
    ("kartina", r"картин|изображен|рисует|рисова|фото"),
    ("telefon", r"iphone|ipad|android|смартфон"),
    ("server", r"дата-?центр|сервер"),
    ("molniya", r"электр|энерг|аэс\b"),
    ("glaz", r"слеж|следит|наблюден|распознавани\w+ лиц"),
    ("maska", r"обман|поддел|дипфейк|мошенн"),
    ("kniga", r"книг|школ|университет|учебн|авторск|писател"),
    ("monety", r"покупк|купил|сделк|инвест|млрд|миллиард|выручк|акци[ийю]"),
    ("kapitoliy", r"конгресс|сенат|закон|правительств|агентств|министерств|парламент|регулятор"),
    ("lupa", r"исследован|проверк|metr\b"),
    ("oblachko", r"чат-бот|собеседник"),
    ("korobka", r"открыла веса|открыл веса|открытые веса|выложил"),
]
RUBRIKA = {"law": "kapitoliy", "business": "monety"}  # остальным рубрикам сразу кристалл
BEDA = r"погиб|смерт|самоуб|суицид|убий|убит|насил"  # о беде только кристалл, без предметов


def varianty(i):
    t = i["t"].lower()
    if re.search(BEDA, t + " " + i["x"].lower()):
        return []
    v = [f for f, r in SLOVA if re.search(r"(?<![а-яёa-z])(?:" + r + ")", t)]
    return v + ([RUBRIKA[i["s"]]] if i["s"] in RUBRIKA else [])


def rasstavit(items):
    """Вписывает f новостям, где его нет. Возвращает список изменённых."""
    new = []
    last = max([int(i["f"].split("-")[1]) for i in items if i.get("f", "").startswith("kristall-")] or [-1], default=-1)
    for i in sorted(items, key=lambda i: (i["d"], i.get("n", ""))):
        if i.get("f"):
            if i["f"].startswith("kristall-"):
                last = int(i["f"].split("-")[1])
            continue
        busy = {j.get("f") for j in items if j.get("n", j["d"]) == i.get("n", i["d"])}
        f = next((f for f in varianty(i) if f not in busy), None)
        if not f:
            last = (last + 1) % KR
            f = f"kristall-{last}"
        i["f"] = f
        new.append(i)
    return new


def oshibki(items):
    bad, seen = [], {}
    for i in items:
        f = i.get("f")
        if not f:
            continue
        name, _, k = f.partition("-")
        if name not in PREDMETY or (name == "kristall") != k.isdigit() or (k and int(k) >= KR):
            bad.append(f"неизвестная фигура {f}: {i['t']}")
        day = i.get("n", i["d"])
        if (day, f) in seen:
            bad.append(f"выпуск {day}: {f} дважды: {i['t']} / {seen[day, f]}")
        seen[day, f] = i["t"]
    return bad


if __name__ == "__main__":
    p = Path(sys.argv[1])
    data = json.loads(p.read_text(encoding="utf-8"))
    for i in rasstavit(data["items"]):
        print(f"{i['d']}  {i['f']:<12} {i['t']}")
    bad = oshibki(data["items"])
    print("\n".join(bad))
    if "--write" in sys.argv and not bad:
        p.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    sys.exit(bool(bad))
