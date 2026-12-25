#!/usr/bin/env python3
"""Собирает index.html из data/*.json и template.html. Запуск: python3 build.py"""
import json
from datetime import date
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def load(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def day(iso):
    d = date.fromisoformat(iso)
    return f"{d.day:2d} {MON[d.month - 1]}"


def link(item):
    if not item["u"].startswith(("https://", "http://")):
        raise ValueError("Плохая ссылка: " + item["u"])
    return f'<a href="{e(item["u"])}">{e(item["t"])}</a>'


news, tools = load("news.json"), load("tools.json")
items = sorted(news["items"], key=lambda i: i["d"], reverse=True)

index, news_html, tools_html = [], [], []
for key, title in news["sections"]:
    group = [i for i in items if i["s"] == key]
    if not group:
        continue
    index.append(f'<li><tt>({len(group):3d} ) <i>{day(group[0]["d"])}</i> </tt><a href="#{key}">{title}</a></li>')
    rows = "\n".join(
        f'<li><tt><i>{day(i["d"])}</i> </tt>{link(i)}<br>{e(i["x"])} <small>({e(i["src"])})</small></li>' for i in group)
    news_html.append(f'<section class="list" id="{key}"><h3>{title}</h3><ul>\n{rows}\n</ul></section>')
for key, title in tools["sections"]:
    group = [i for i in tools["items"] if i["s"] == key]
    index.append(f'<li><tt>({len(group):3d} )        </tt><a class="g" href="#{key}">{title}</a></li>')
    rows = "\n".join(f'<li>{link(i)} - {e(i["x"])} <small>({e(i["p"])})</small></li>' for i in group)
    tools_html.append(f'<section class="list" id="{key}"><h3>{title}</h3><ul>\n{rows}\n</ul></section>')
index.append('<li><tt>( $$ )        </tt><a class="b" href="#calc">Калькулятор цен API</a></li>')

upd = date.fromisoformat(news["updated"])
page = (ROOT / "template.html").read_text(encoding="utf-8")
for k, v in {
    "DATE": f"{upd.day} {MON[upd.month - 1].lower()} {upd:%y}",
    "CHECKED": f'{date.fromisoformat(tools["checked"]):%d.%m.%Y}',
    "BOX": "".join(f"<p>{link(i)} <small>({e(i['src'])})</small></p>" for i in items[:7]),
    "INDEX": "\n".join(index), "NEWS": "\n".join(news_html), "TOOLS": "\n".join(tools_html),
    "PRICES": "".join(f'<tr data-i="{i}" data-o="{o}"><td><a href="{e(u)}">{e(n)}</a></td><td>{i}</td><td>{o}</td><td></td></tr>'
                      for n, i, o, u in tools["prices"]),
}.items():
    page = page.replace(f"@{k}@", v)
page = page.replace("@SIZE@", str(round(len(page.encode()) / 1024)))
(ROOT / "index.html").write_text(page, encoding="utf-8")
print("index.html:", len(items), "новостей,", len(tools["items"]), "инструментов")
