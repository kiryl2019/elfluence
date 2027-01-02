#!/usr/bin/env python3
"""Проверка перед публикацией. Запуск: python3 build.py && python3 check.py
Ищет шаблонный дизайн, штампы, битые ссылки и ошибки в данных. Код 1: публиковать нельзя.
Дизайн «Проявка» утверждён владельцем 31.12.2026: разрешены сетка, движение и рисунок из треугольников.
Свечение, тени, скругления и шрифты из шаблонов по-прежнему запрещены."""
import json
import re
import sys
import xml.dom.minidom

import vybor
from collections import Counter
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
bad = []

LOOK = {
    r"gradient\(": "градиент", r"border-radius": "скруглённые углы", r"box-shadow|text-shadow": "тени",
    r"backdrop-filter|blur\(": "размытие", r"system-ui|\bInter\b|Roboto": "шрифт из шаблонов",
}
CLICHES = ("в современном мире", "в эпоху", "стоит отметить", "важно отметить", "революцион", "не просто",
           "открывает новые", "новый уровень", "меняет правила", "погруз", "бесшовн", "играет ключевую",
           "таким образом", "передов", "инновацион", "как языковая модель", "давайте разберёмся", "подведём итог",
           "in today's world", "game-chang", "cutting-edge", "seamless", "delve", "it's worth noting", "unlock the", "harness the", "revolutioni", "groundbreaking", "state-of-the-art", "ever-evolving", "in conclusion")

css = (ROOT / "style.css").read_text(encoding="utf-8")
pages = {str(p.relative_to(ROOT)): p.read_text(encoding="utf-8") for p in ROOT.rglob("*.html") if p.name != "layout.html"}
ids = {k: set(re.findall(r'id="([^"]+)"', v)) for k, v in pages.items()}


def look(name, code):
    for pat, why in LOOK.items():
        if re.search(pat, code, re.I):
            bad.append(f"{name}: дизайн, {why}")


look("style.css", css)
for font in ("Handjet", "Golos Text"):
    if font not in css:
        bad.append("style.css: пропал шрифт " + font)
for name, page in pages.items():
    look(name, " ".join(a or b for a, b in re.findall(r"<style>(.*?)</style>|style=\"([^\"]*)\"", page, re.S)))
    if re.search(r"<img (?!src=\"(\.\./)*figures/)|fonts\.googleapis|tailwind|bootstrap", page, re.I):
        bad.append(f"{name}: чужие картинки или стили")
    text = unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style)\b.*?</\1>", " ", page, flags=re.S)))
    if re.search("[\U0001F000-\U0001FAFF\u2600-\u27BF]", text):
        bad.append(f"{name}: эмодзи или значки")
    if re.search(r"lib\.ru|мошков", page, re.I):
        bad.append(f"{name}: упоминание lib.ru, владелец просил убрать")
    pair = name.removeprefix("en/") if name.startswith("en/") else "en/" + name
    if pair not in pages:
        bad.append(f"{name}: нет пары на другом языке")
    if name.startswith("en/") and re.search("[А-Яа-яЁё]", text.replace("Русский", "")):
        bad.append(f"{name}: русский текст в английской версии: " + re.search("[А-Яа-яЁё ]+", text.replace("Русский", ""))[0])
    if "\u2014" in text:
        bad.append(f"{name}: длинное тире")
    bad += [f"{name}: штамп «{w}»" for w in CLICHES if w in text.lower()]
    if 'content="noindex"' in page:  # закрытая страница редакции: журналы видит только владелец, счётчика там быть не должно
        if name.removeprefix("en/") != "newsroom/index.html" or "googletagmanager" in page or "G-NT5B2L8DL7" in page:
            bad.append(f"{name}: закрытая страница может быть только одна и без тега Google")
    elif page.count("G-NT5B2L8DL7") != 1:
        bad.append(f"{name}: тег Google должен стоять один раз")
    if re.search(r"@[A-Z]+@", page):
        bad.append(f"{name}: шаблон собран не полностью")
    if len(re.findall(r"<h1\b", page)) < 1:
        bad.append(f"{name}: нет заголовка")
    for url in re.findall(r'(?:href|src)="([^"]*)"', page):
        if re.match(r"https?://", url) or url == "mailto:k@elfluence.com":
            continue
        path, _, frag = url.partition("#")
        target = (ROOT / name).parent / path if path else ROOT / name
        if target.is_dir():
            target /= "index.html"
        rel = str(target.resolve().relative_to(ROOT))
        if not target.exists() or (frag and frag not in ids.get(rel, ())):
            bad.append(f"{name}: битая ссылка {url}")

for root in ("", "en/"):
    for s in json.loads((ROOT / root / "search.json").read_text(encoding="utf-8")):
        path, _, frag = s["u"].partition("#")
        rel = root + (path + "index.html" if path.endswith("/") else path)
        if rel not in pages or (frag and frag not in ids[rel]):
            bad.append(root + "search.json: битая ссылка " + s["u"])
    for f in ("rss.xml", "sitemap.xml"):
        if (ROOT / root / f).exists():
            xml.dom.minidom.parse(str(ROOT / root / f))

news = json.loads((ROOT / "data/news.json").read_text(encoding="utf-8"))
items = news["items"]
for i in items:
    if not all(i.get(k) for k in ("s", "d", "t", "x", "src", "u", "n", "slug")) or not i["u"].startswith("https://"):
        bad.append("Новость: не хватает полей: " + str(i.get("t")))
    elif i["d"] > news["updated"]:
        bad.append("Новость: дата из будущего: " + i["t"])
    if not i.get("en", {}).get("t") or not i["en"].get("x") or ("w" in i) != ("w" in i["en"]):
        bad.append("Новость: нет английского текста: " + i["t"])
    elif len(i["en"]["t"]) > 100 or len(i["en"]["x"]) > 380:
        bad.append("Новость: слишком длинно по-английски: " + i["t"])
    if len(i["t"]) > 90 or len(i["x"]) > 330:
        bad.append("Новость: слишком длинно: " + i["t"])
bad += ["Новость: повтор ссылки " + u for u, n in Counter(i["u"] for i in items).items() if n > 1]
bad += ["Новость: повтор адреса " + u for u, n in Counter(i["slug"] for i in items).items() if n > 1]
for n in {i["n"] for i in items}:
    day = [i for i in items if i["n"] == n]
    if not 1 <= sum("w" in i for i in day) <= 7:
        bad.append(f"Выпуск {n}: главных новостей с полем w должно быть от 1 до 7")
    if len({i.get("w") for i in day if "w" in i}) != sum("w" in i for i in day) or any(len(i.get("w", "")) > 200 for i in day):
        bad.append(f"Выпуск {n}: строка «почему важно» повторяется или длиннее 200 знаков")
last = sorted(items, key=lambda i: i["d"], reverse=True)[:12]
bad += ["Фигура: " + b for b in vybor.oshibki(items)]
word, n = Counter(re.findall(r"выпустил\w*|показал\w*|представил\w*|открыл\w*", " ".join(i["t"] for i in last)) or ["-"]).most_common(1)[0]
if n > 4:
    bad.append(f"Новости: однообразные заголовки, «{word}» {n} раз")

for i in json.loads((ROOT / "data/tools.json").read_text(encoding="utf-8"))["items"]:
    if not re.fullmatch(r"20\d\d-\d\d-\d\d", i.get("checked", "2026-12-25")):
        bad.append(f"tools.json: дата проверки {i['t']}")
print("\n".join(bad) if bad else f"Проверка пройдена, страниц: {len(pages)}")
sys.exit(bool(bad))
