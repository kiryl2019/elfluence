#!/usr/bin/env python3
"""Собирает сайт из data/, content/ и layout.html. Запуск: python3 build.py"""
import hashlib
import json
import re
from datetime import date
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
RU = "январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь".split()
# адрес, название, цвет ссылки на главной
SECTIONS = [("news", "НОВОСТИ", ""), ("articles", "СТАТЬИ", ""), ("reviews", "РАЗБОРЫ", ""),
            ("practice", "ПРАКТИКА", "g"), ("basics", "БАЗА", "g"), ("tools", "ИНСТРУМЕНТЫ", "g"),
            ("models", "МОДЕЛИ И ЦЕНЫ", "g"), ("dark-side", "ОБРАТНАЯ СТОРОНА", "b"), ("history", "ХРОНИКА", "b")]
NAMES = {k: t for k, t, _ in SECTIONS}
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
    return f"{d.day:2d} {MON[d.month - 1]}" + (f" {d.year}" if year else "")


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


def nav(r, here=""):
    items = "".join(f'[<a href="{r}{k}/">{"<b>" + t.capitalize() + "</b>" if k == here else t.capitalize()}</a>]' for k, t, _ in SECTIONS)
    return f'<nav>{items} [<button id="lat" type="button">rus-lat</button>]</nav>'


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


def inner(path, key, title, desc, body, h1=None):
    top = f'<div class="top"><h1><a href="../">elfluence.com</a>: {e(h1 or title)}</h1>{nav("../", key)}</div>'
    write(path, f"{title} - elfluence.com", desc, top + body, "../")


def section(key, body):
    inner(f"{key}/index.html", key, NAMES[key].capitalize(), ABOUT[key], f"<p>{ABOUT[key]}</p>\n{body}")


def item_li(i):
    search.append({"t": i["t"], "x": i["x"], "s": i["src"], "u": i["page"] + "#" + nid(i)})
    return (f'<li id="{nid(i)}"><tt><i>{day(i["d"], i.get("year"))}</i> </tt>{ext(i["u"], i["t"])}<br>'
            f'{e(i["x"])} <small>({e(i["src"])})</small></li>')


def post_li(p, r=""):
    more = f' <small>(вывод: {e(p["verdict"])})</small>' if "verdict" in p else ""
    return f'<li><tt><i>{day(p["date"])}</i> </tt><a href="{r}{p["slug"]}.html">{e(p["title"])}</a><br>{e(p["lead"])}{more}</li>'


def post_page(folder, key, p, prefix=""):
    path = f'{folder}/{prefix}{p["slug"]}.html'
    verdict = f'<p><b>Вывод.</b> {e(p["verdict"])}</p>' if "verdict" in p else ""
    body = (f'<div class="text"><h1>{e(p["title"])}</h1><p><span class="date">{plain(p["date"])}</span>. {e(p["lead"])}</p>'
            f'{verdict}\n{markdown(p["body"], "../")}</div>\n<p><a href="./">Все материалы раздела</a></p>')
    inner(path, key, p["title"], p["lead"], body, NAMES[key].capitalize())
    search.append({"t": p["title"], "x": p["lead"] + " " + re.sub(r"[`*#\[\]]|\(\S+\)", "", p["body"]), "s": NAMES[key].capitalize(), "u": path})


# Новости: лента, архив по месяцам, итоги недели
news = load("news.json")
kinds = dict(news["sections"])
items = sorted(news["items"], key=lambda i: i["d"], reverse=True)
months = sorted({i["d"][:7] for i in items}, reverse=True)
for m in months:
    group = [i for i in items if i["d"][:7] == m]
    for i in group:
        i["page"] = f"news/{m}.html"
    name = f"{RU[int(m[5:]) - 1]} {m[:4]}"
    inner(f"news/{m}.html", "news", f"Новости ИИ, {name}", f"Новости ИИ за {name}",
          f'<ul class="list">{"".join(item_li(i) for i in group)}</ul><p><a href="./">Свежие новости</a></p>')
weeks = posts("weeks")
for w in weeks:
    post_page("news", "news", w, "week-")
body = []
for d in sorted({i["d"] for i in items}, reverse=True)[:14]:
    rows = "".join(f'<li>{ext(i["u"], i["t"])}<br>{e(i["x"])} <small>({e(i["src"])}, {kinds[i["s"]].lower()})</small></li>'
                   for i in items if i["d"] == d)
    body.append(f'<h3 class="date">{day(d)}</h3><ul class="list">{rows}</ul>')
section("news", '<p>' + (f'Итоги недели: ' + ", ".join(f'<a href="week-{w["slug"]}.html">{e(w["title"].split(", ", 1)[1])}</a>' for w in weeks[:8]) + ". " if weeks else "")
        + "Архив: " + ", ".join(f'<a href="{m}.html">{RU[int(m[5:]) - 1]} {m[:4]}</a>' for m in months) + ".</p>" + "".join(body))

# Разделы из отдельных публикаций
blog = {k: posts(k) for k in ("articles", "reviews", "practice", "basics")}
for k, group in blog.items():
    for p in group:
        post_page(k, k, p)
    section(k, f'<ul class="list">{"".join(post_li(p) for p in group)}</ul>')

# Инструменты
tools = load("tools.json")
html = []
for key, title in tools["sections"]:
    rows = []
    for i in (i for i in tools["items"] if i["s"] == key):
        review = f' [<a href="../{i["r"]}">разбор</a>]' if "r" in i else ""
        rows.append(f'<li>{ext(i["u"], i["t"])} - {e(i["x"])} <small>({e(i["p"])})</small>{review}</li>')
        search.append({"t": i["t"], "x": i["x"], "s": "Инструменты", "u": "tools/#" + key})
    html.append(f'<h3 id="{key}">{title}</h3><ul class="list">{"".join(rows)}</ul>')
section("tools", "".join(html))

# Модели и цены
models = load("models.json")
rows = "".join(f'<tr data-i="{i}" data-o="{o}"><td>{ext(u, n)} <small>{c}</small></td><td>{i}</td><td>{o}</td><td></td></tr>'
               for n, c, i, o, u in models["prices"])
opened = "".join(f"<tr><td>{ext(u, n)} <small>{c}</small></td><td>{e(size)}</td><td>{e(lic)}</td></tr>" for n, c, size, lic, u in models["open"])
section("models", f'''<div class="calc" id="calc"><p>Сколько миллионов токенов за месяц:</p>
<label for="ci">отправите <input id="ci" type="number" min="0" step="any" value="10"></label>
<label for="co">получите <input id="co" type="number" min="0" step="any" value="2"></label></div>
<table class="num"><thead><tr><th>Модель</th><th>вход, $</th><th>выход, $</th><th>за месяц, $</th></tr></thead><tbody id="ct">{rows}</tbody></table>
<p>Без скидок за кэш и пакеты. У DeepSeek указана цена в часы пик, в остальное время вдвое меньше. Сверено {plain(models["checked"])}.</p>
<h3 id="open">МОЖНО СКАЧАТЬ</h3>
<table><thead><tr><th>Модель</th><th>Параметров</th><th>Лицензия</th></tr></thead><tbody>{opened}</tbody></table>
<p>Что такое <a href="../basics/token.html">токен</a> и <a href="../basics/otkrytye-vesa.html">открытые веса</a>.</p>''')
search += [{"t": n, "x": c, "s": "Модели и цены", "u": "models/"} for n, c, *_ in models["prices"]]

# Обратная сторона
dark = sorted(load("dark-side.json"), key=lambda i: i["d"], reverse=True)
for i in dark:
    i.update(page="dark-side/", year=True)
section("dark-side", f'<ul class="list">{"".join(item_li(i) for i in dark)}</ul>')

# Хроника
hist = load("history.json")
section("history", "<ul>" + "".join(f'<li><b>{h["y"]}</b>. {e(h["x"])} <small>({ext(h["u"], "источник")})</small></li>' for h in hist) + "</ul>")
search += [{"t": str(h["y"]), "x": h["x"], "s": "Хроника", "u": "history/"} for h in hist]

# Главная
count = {"news": len(items), "tools": len(tools["items"]), "models": len(models["prices"]), "dark-side": len(dark), "history": len(hist),
         **{k: len(v) for k, v in blog.items()}}
fresh = {"news": items[0]["d"], "dark-side": dark[0]["d"], **{k: v[0]["date"] for k, v in blog.items() if v}}
upd = date.fromisoformat(news["updated"])
idx = ""
for k, t, c in SECTIONS:
    new = k in fresh and (upd - date.fromisoformat(fresh[k])).days < 60
    when = f"<i>{day(fresh[k])}</i>" if new else " " * 6
    idx += f'<li><tt>({count[k]:3d} ) {when} </tt><a class="{c}" href="{k}/">{t}</a></li>\n'
main = next((i for i in items if i.get("top")), items[0])
box = "".join(f'<p><a href="{i["page"]}#{nid(i)}">{e(i["t"])}</a> <small>({e(i["src"])})</small></p>' for i in [i for i in items if i is not main][:6])
art, rev = blog["articles"][0], blog["reviews"][0]
home = f'''<div class="top" id="top">
<h1><a href="">elfluence.com</a>: Библиотека искусственного интеллекта<small>Новости, программы и цены. Обновляется каждую ночь.</small></h1>
<form id="f"><label for="q"><b>Поиск</b>:</label><input id="q" type="search" size="12"><button>search</button> <span id="n" role="status"></span></form>
{nav("")}
</div>
<ul class="list" id="found" hidden></ul>
<div id="front">
<p><b>{upd.day} {MON[upd.month - 1].lower()} {upd:%y}. {sum(count.values())} записей.</b> Что нового у OpenAI, Anthropic, Google, китайских компаний и остальных, плюс программы, которые стоит попробовать. Картинок нет.</p>
<table class="box"><tr><th>Новинки</th></tr><tr><td>{box}</td></tr></table>
<p><span class="new">[ГЛАВНОЕ]</span> <a href="{main["page"]}#{nid(main)}"><b>{e(main["t"])}</b></a>. {e(main["x"])}</p>
<p><b>Статья:</b> <a href="articles/{art["slug"]}.html">{e(art["title"])}</a><br>
<b>Разбор:</b> <a href="reviews/{rev["slug"]}.html">{e(rev["title"])}</a></p>
<ul class="idx">
{idx}</ul>
</div>'''
write("index.html", "elfluence.com: Библиотека искусственного интеллекта", "Новости ИИ, программы и сервисы, цены на API.", home, "")
(ROOT / "search.json").write_text(json.dumps(search, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("Страниц:", len(pages), "записей:", sum(count.values()))
