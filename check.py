#!/usr/bin/env python3
"""Проверка перед публикацией. Запуск: python3 build.py && python3 check.py
Ищет шаблонный дизайн, штампы в тексте и ошибки в данных. Код 1: публиковать нельзя."""
import json
import re
import sys
from collections import Counter
from datetime import date
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
page = (ROOT / "index.html").read_text(encoding="utf-8")
news = json.loads((ROOT / "data/news.json").read_text(encoding="utf-8"))
css = " ".join(re.findall(r"<style>(.*?)</style>", page, re.S))
text = unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style)\b.*?</\1>", " ", page, flags=re.S)))
bad = []

for pat, why in {
    r"gradient\(": "градиент", r"border-radius": "скруглённые углы", r"box-shadow|text-shadow": "тени",
    r"backdrop-filter|blur\(": "размытие", r"@keyframes|animation|transition": "анимация",
    r"display:\s*grid": "сетка карточек", r"system-ui|\bInter\b|Roboto": "шрифт из шаблонов",
}.items():
    if re.search(pat, css, re.I):
        bad.append("Дизайн: " + why)
if re.search(r"<(img|svg|canvas)\b|fonts\.googleapis|tailwind|bootstrap", page, re.I):
    bad.append("Дизайн: картинки, иконки или чужие стили")
if "Times New Roman" not in css:
    bad.append("Дизайн: пропал Times New Roman")

if re.search("[\U0001F000-\U0001FAFF\u2600-\u27BF]", text):
    bad.append("Текст: эмодзи или значки")
if "\u2014" in text:
    bad.append("Текст: длинное тире")
for w in ("в современном мире", "в эпоху", "стоит отметить", "важно отметить", "революцион", "не просто",
          "открывает новые", "новый уровень", "меняет правила", "погруз", "бесшовн", "играет ключевую",
          "таким образом", "передов", "инновацион", "как языковая модель"):
    if w in text.lower():
        bad.append("Текст: штамп «" + w + "»")

items = news["items"]
for i in items:
    if not all(i.get(k) for k in ("s", "d", "t", "x", "src", "u")) or not i["u"].startswith("https://"):
        bad.append("Новость: не хватает полей: " + str(i.get("t")))
    elif i["d"] > news["updated"]:
        bad.append("Новость: дата из будущего: " + i["t"])
    if len(i["t"]) > 90 or len(i["x"]) > 330:
        bad.append("Новость: слишком длинно: " + i["t"])
bad += ["Новость: повтор ссылки " + u for u, n in Counter(i["u"] for i in items).items() if n > 1]
last = sorted(items, key=lambda i: i["d"], reverse=True)[:12]
word, n = Counter(re.findall(r"выпустил\w*|показал\w*|представил\w*|открыл\w*", " ".join(i["t"] for i in last)) or ["-"]).most_common(1)[0]
if n > 4:
    bad.append(f"Новости: однообразные заголовки, «{word}» {n} раз")
if page.count("G-NT5B2L8DL7") != 1:
    bad.append("Тег Google должен стоять один раз")
if re.search(r"@[A-Z]+@", page):
    bad.append("Шаблон собран не полностью")
date.fromisoformat(news["updated"])

print("\n".join(bad) if bad else "Проверка пройдена")
sys.exit(bool(bad))
