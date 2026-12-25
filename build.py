#!/usr/bin/env python3
"""Собирает сайт из data/, content/ и layout.html. Запуск: python3 build.py"""
import hashlib
import json
import re
from datetime import date
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RU = "январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь".split()
# меню: группа, затем адрес и название
MENU = [("ЧИТАТЬ", [("news", "Новости"), ("articles", "Статьи"), ("reviews", "Разборы"), ("dark-side", "Обратная сторона")]),
        ("ВЫБРАТЬ", [("tools", "Инструменты"), ("models", "Модели и цены")]),
        ("РАЗОБРАТЬСЯ", [("basics", "База"), ("practice", "Практика"), ("history", "Хроника")])]
NAMES = {k: t for _, group in MENU for k, t in group}
MARK = """     /\\
    /  \\
   /____\\
  /\\ __ /\\
 /  \\\\/ /  \\
/____\\_/____\\"""
WEEK = "понедельник вторник среда четверг пятница суббота воскресенье".split()
RU2 = "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split()
ABOUT = {
    "news": "Свежие сверху. Заголовок ведёт к источнику.",
    "articles": "Свежие сверху.",
    "reviews": "Программы и дополнения к ИИ-сервисам: что умеют, сколько стоят, чего опасаться.",
    "practice": "Готовые решения по шагам.",
    "basics": "Простые ответы на вопросы, которые неловко задавать.",
    "tools": "Программы и сервисы. Цены меняются, перед оплатой смотрите сайт.",
    "models": "Цены за миллион токенов с сайтов компаний.",
    "dark-side": "Ошибки, провалы и побеги. Все случаи настоящие, источник в скобках.",
    "history": "От Тьюринга до наших дней.",
}
search, pages = [], []


def load(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def day(iso, year=False):
    d = date.fromisoformat(iso)
    return f"{d:%d.%m.%Y}" if year else f"{d:%d.%m}"


def plain(iso):
    return f"{date.fromisoformat(iso):%d.%m.%Y}"


def ext(url, title):
    if not url.startswith(("https://", "http://")):
        raise ValueError("Плохая ссылка: " + url)
    return f'<a href="{e(url)}">{e(title)}</a>'


def nid(item):
    return "n" + hashlib.sha1(item["u"].encode()).hexdigest()[:7]


def inline(s, r):
    out = []
    for part in re.split(r"(`[^`]+`)", s):
        if part.startswith("`") and len(part) > 2:
            out.append(f"<code>{e(part[1:-1])}</code>")
            continue
        t = e(part, quote=False)
        t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
        out.append(re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+|/[^)\s]*)\)",
                          lambda m: f'<a href="{r + m[2][1:] if m[2][0] == "/" else m[2]}">{m[1]}</a>', t))
    return "".join(out)


def markdown(text, r):
    html, code = [], None
    for block in re.split(r"(```\n.*?\n```)", text, flags=re.S):
        if block.startswith("```"):
            html.append(f"<pre>{e(block[4:-4])}</pre>")
            continue
        for p in re.split(r"\n\s*\n", block.strip()):
            lines = p.strip().split("\n")
            if not p.strip():
                continue
            if p.startswith("## "):
                html.append(f"<h2>{inline(p[3:], r)}</h2>")
            elif all(l.startswith("- ") for l in lines):
                html.append("<ul>" + "".join(f"<li>{inline(l[2:], r)}</li>" for l in lines) + "</ul>")
            elif all(re.match(r"\d+\. ", l) for l in lines):
                html.append("<ol>" + "".join(f"<li>{inline(l.split('. ', 1)[1], r)}</li>" for l in lines) + "</ol>")
            else:
                html.append(f"<p>{inline(' '.join(lines), r)}</p>")
    return "\n".join(html)


def posts(folder):
    out = []
    for f in (ROOT / "content" / folder).glob("*.md"):
        head, body = f.read_text(encoding="utf-8").split("\n\n", 1)
        p = dict(l.split(": ", 1) for l in head.split("\n"))
        date.fromisoformat(p["date"])
        out.append({**p, "slug": f.stem, "body": body})
    return sorted(out, key=lambda p: (p["date"], p["slug"]), reverse=True)


def menu(r, here=""):
    on = ' class="on"'
    out = []
    for title, group in MENU:
        rows = "".join(f'<a href="{r}{k}/"{on if k == here else ""}>{t} <i>{count[k]}</i></a>' for k, t in group)
        out.append(f"<b>{title}</b>{rows}")
    return f'<nav class="menu">{"".join(out)}</nav>'


def frame(r, here, main):
    right = f"{upd.day} {RU2[upd.month - 1]} {upd.year}<br>{WEEK[upd.weekday()]}"
    return f'''<div class="head"><pre aria-hidden="true">{MARK}</pre>
<div class="name"><a href="{r}">ELFLUENCE</a><br>всё про искусственный интеллект</div>
<div class="today">{right}</div></div>
<div class="page">{menu(r, here)}
<div class="main">{main}</div></div>'''


def write(path, title, desc, body, r):
    tpl = (ROOT / "layout.html").read_text(encoding="utf-8")
    for k, v in {"TITLE": e(title), "DESC": e(desc), "BODY": body, "R": r}.items():
        tpl = tpl.replace(f"@{k}@", v)
    # ссылка на корень с главной не должна быть пустой
    tpl = tpl.replace('href=""', 'href="./"')
    out = ROOT / path
    out.parent.mkdir(exist_ok=True)
    out.write_text(tpl, encoding="utf-8")
    pages.append(path)


def inner(path, key, title, desc, body, bar=True):
    top = f'<h1 class="bar">{e(title)}</h1>' if bar else ""
    write(path, f"{title} - elfluence.com", desc, frame("../", key, top + body), "../")


def section(key, body):
    inner(f"{key}/index.html", key, NAMES[key], ABOUT[key], f'<p class="about">{ABOUT[key]}</p>\n{body}')


def log(rows):
    return f'<table class="log">{"".join(rows)}</table>'


def row(when, html, anchor=""):
    ident = f' id="{anchor}"' if anchor else ""
    return f'<tr{ident}><td>{when}</td><td>{html}</td></tr>'


def item_row(i):
    search.append({"t": i["t"], "x": i["x"], "s": i["src"], "u": i["page"] + "#" + nid(i)})
    return row(day(i["d"], i.get("year")), f'{ext(i["u"], i["t"])}<br>{e(i["x"])} <small>{e(i["src"])}</small>', nid(i))


def post_row(p):
    more = f'<br><b>Вывод:</b> {e(p["verdict"])}' if "verdict" in p else ""
    return row(day(p["date"]), f'<a href="{p["slug"]}.html">{e(p["title"])}</a><br>{e(p["lead"])}{more}')


def post_page(folder, key, p, prefix=""):
    path = f'{folder}/{prefix}{p["slug"]}.html'
    verdict = f'<p class="verdict"><b>Вывод.</b> {e(p["verdict"])}</p>' if "verdict" in p else ""
    body = (f'<div class="path"><a href="./">{NAMES[key]}</a> / {plain(p["date"])}</div><div class="text"><h1>{e(p["title"])}</h1><p class="lead">{e(p["lead"])}</p>'
            f'{verdict}\n{markdown(p["body"], "../")}</div>')
    inner(path, key, p["title"], p["lead"], body, False)
    search.append({"t": p["title"], "x": p["lead"] + " " + re.sub(r"[`*#\[\]]|\(\S+\)", "", p["body"]), "s": NAMES[key], "u": path})


news, tools, models, hist = (load(n + ".json") for n in ("news", "tools", "models", "history"))
items = sorted(news["items"], key=lambda i: i["d"], reverse=True)
dark = sorted(load("dark-side.json"), key=lambda i: i["d"], reverse=True)
blog = {k: posts(k) for k in ("articles", "reviews", "practice", "basics")}
weeks = posts("weeks")
upd = date.fromisoformat(news["updated"])
count = {"news": len(items), "tools": len(tools["items"]), "models": len(models["prices"]), "dark-side": len(dark),
         "history": len(hist), **{k: len(v) for k, v in blog.items()}}

# Новости: лента, архив по месяцам, итоги недели
kinds = dict(news["sections"])
months = sorted({i["d"][:7] for i in items}, reverse=True)
for m in months:
    group = [i for i in items if i["d"][:7] == m]
    for i in group:
        i["page"] = f"news/{m}.html"
    name = f"{RU[int(m[5:]) - 1]} {m[:4]}"
    inner(f"news/{m}.html", "news", f"Новости ИИ, {name}", f"Новости ИИ за {name}",
          log(item_row(i) for i in group))
for w in weeks:
    post_page("news", "news", w, "week-")
fresh = items[:40]
rows = [row(day(i["d"]) if not n or fresh[n - 1]["d"] != i["d"] else "",
            f'{ext(i["u"], i["t"])}<br>{e(i["x"])} <small>{e(i["src"])}, {kinds[i["s"]].lower()}</small>')
        for n, i in enumerate(fresh)]
section("news", '<p>' + (f'Итоги недели: ' + ", ".join(f'<a href="week-{w["slug"]}.html">{e(w["title"].split(", ", 1)[1])}</a>' for w in weeks[:8]) + ". " if weeks else "")
        + "Архив: " + ", ".join(f'<a href="{m}.html">{RU[int(m[5:]) - 1]} {m[:4]}</a>' for m in months) + ".</p>" + log(rows))

# Разделы из отдельных публикаций
for k, group in blog.items():
    for p in group:
        post_page(k, k, p)
    section(k, log(post_row(p) for p in group))

# Инструменты
html = []
for key, title in tools["sections"]:
    rows = []
    for i in (i for i in tools["items"] if i["s"] == key):
        review = f'<br><small><a href="../{i["r"]}">читать разбор</a></small>' if "r" in i else ""
        rows.append(f'<tr><td>{ext(i["u"], i["t"])}{review}</td><td>{e(i["x"])}</td><td>{e(i["p"])}</td></tr>')
        search.append({"t": i["t"], "x": i["x"], "s": "Инструменты", "u": "tools/#" + key})
    html.append(f'<h2 class="bar" id="{key}">{title.capitalize()}</h2><table class="cat">{"".join(rows)}</table>')
section("tools", "".join(html))

# Модели и цены
rows = "".join(f'<tr data-i="{i}" data-o="{o}"><td>{ext(u, n)} <small>{c}</small></td><td>{i}</td><td>{o}</td><td></td></tr>'
               for n, c, i, o, u in models["prices"])
opened = "".join(f"<tr><td>{ext(u, n)} <small>{c}</small></td><td>{e(size)}</td><td>{e(lic)}</td></tr>" for n, c, size, lic, u in models["open"])
section("models", f'''<div class="calc" id="calc"><p>Сколько миллионов токенов за месяц:</p>
<label for="ci">отправите <input id="ci" type="number" min="0" step="any" value="10"></label>
<label for="co">получите <input id="co" type="number" min="0" step="any" value="2"></label></div>
<table class="grid num"><thead><tr><th>Модель</th><th>вход, $</th><th>выход, $</th><th>за месяц, $</th></tr></thead><tbody id="ct">{rows}</tbody></table>
<p>Без скидок за кэш и пакеты. У DeepSeek указана цена в часы пик, в остальное время вдвое меньше. Сверено {plain(models["checked"])}.</p>
<h2 class="bar" id="open">Можно скачать</h2>
<table class="grid"><thead><tr><th>Модель</th><th>Параметров</th><th>Лицензия</th></tr></thead><tbody>{opened}</tbody></table>
<p>Что такое <a href="../basics/token.html">токен</a> и <a href="../basics/otkrytye-vesa.html">открытые веса</a>.</p>''')
search += [{"t": n, "x": c, "s": "Модели и цены", "u": "models/"} for n, c, *_ in models["prices"]]

# Обратная сторона
for i in dark:
    i.update(page="dark-side/", year=True)
section("dark-side", log(item_row(i) for i in dark))

# Хроника
section("history", log(row(h["y"], f'{e(h["x"])} <small>{ext(h["u"], "источник")}</small>') for h in hist))
search += [{"t": str(h["y"]), "x": h["x"], "s": "Хроника", "u": "history/"} for h in hist]

# Главная
main = next((i for i in items if i.get("top")), items[0])
feed = log(row(day(i["d"]), f'<a href="{i["page"]}#{nid(i)}">{e(i["t"])}</a> <small>{e(i["src"])}</small>')
           for i in [i for i in items if i is not main][:10])


def cell(key, url, title, text):
    return f'<td><h2><a href="{key}/">{NAMES[key]}</a></h2><a href="{url}">{e(title)}</a><p>{e(text)}</p></td>'


def post_cell(key):
    p = blog[key][0]
    return cell(key, f'{key}/{p["slug"]}.html', p["title"], p["lead"])


home = f'''<form id="f"><label for="q">Найти на сайте:</label> <input id="q" type="search"> <button>Найти</button> <span id="n" role="status"></span></form>
<ul id="found" hidden></ul>
<div id="front">
<div class="story"><h1><a href="{main["page"]}#{nid(main)}">{e(main["t"])}</a></h1><p>{e(main["x"])} <small>{e(main["src"])}, {day(main["d"])}</small></p></div>
<h2 class="bar">Лента <a href="news/">все новости</a></h2>
{feed}
<table class="four"><tr>{post_cell("articles")}{post_cell("reviews")}</tr>
<tr>{post_cell("practice")}{cell("dark-side", "dark-side/#" + nid(dark[0]), dark[0]["t"], dark[0]["x"].split(". ")[0] + ".")}</tr></table>
</div>'''
write("index.html", "Elfluence: всё про искусственный интеллект", "Новости ИИ, разборы программ, цены на модели и простые объяснения.", frame("", "", home), "")
(ROOT / "search.json").write_text(json.dumps(search, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("Страниц:", len(pages), "записей:", sum(count.values()))
