#!/usr/bin/env python3
"""Собирает сайт из data/, content/ и layout.html. Запуск: python3 build.py
Русская версия лежит в корне, английская в en/ с теми же адресами. L(ru, en) выбирает строку."""
import hashlib
import json
import re
import subprocess
import sys
from datetime import date
from html import escape as e
from pathlib import Path
from xml.sax.saxutils import escape as x

ROOT = Path(__file__).resolve().parent
if len(sys.argv) < 2:
    for lang in ("ru", "en"):
        subprocess.run([sys.executable, __file__, lang], check=True)
    sys.exit()
EN = sys.argv[1] == "en"
PRE = "en/" if EN else ""


def L(ru, en):
    return en if EN else ru


SITE = "https://elfluence.com/"
RU = L("январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь",
       "January February March April May June July August September October November December").split()
RU2 = L("января февраля марта апреля мая июня июля августа сентября октября ноября декабря", " ".join(RU)).split()
NAMES = {"news": L("Новости", "News"), "articles": L("Статьи", "Articles"), "reviews": L("Разборы", "Reviews"),
         "dark-side": L("Обратная сторона", "The Flip Side"), "tools": L("Инструменты", "Tools"),
         "models": L("Модели и цены", "Models & Pricing"), "basics": L("База", "Basics"),
         "practice": L("Практика", "Guides"), "history": L("Хроника", "Timeline")}
ABOUT = {
    "news": L("Каждый день короткий выпуск. Источник указан под каждой новостью.", "A short issue every day. Every item links to its source."),
    "articles": L("Свежие сверху.", "Newest first."),
    "reviews": L("Программы и дополнения к ИИ-сервисам: что умеют, сколько стоят, чего опасаться.", "Programs and add-ons for AI services: what they can do, what they cost, what to watch out for."),
    "practice": L("Готовые решения по шагам.", "Step-by-step guides."),
    "basics": L("Простые ответы на вопросы, которые неловко задавать.", "Simple answers to questions people feel awkward asking."),
    "tools": L("Программы и сервисы. Цены меняются, перед оплатой смотрите сайт.", "Programs and services. Prices change, so check the website before you pay."),
    "models": L("Цены за миллион токенов с сайтов компаний.", "Prices per million tokens from the companies' websites."),
    "dark-side": L("Ошибки, провалы и побеги. Все случаи настоящие, у каждого есть источник.", "Mistakes, failures and escapes. Every case is real, with its source."),
    "history": L("От Тьюринга до наших дней.", "From Turing to today."),
}
VHOD = False  # ссылка «Вход» в подвале: включить, когда K проверит вход на сайте
search, pages = [], []


def load(name):
    """Данные. В английской версии поля из en заменяют русские."""
    data = json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
    rows_ = data if isinstance(data, list) else data.get("items", [])
    if EN:
        for i in rows_:
            i.update(i["en"])
        if "sections_en" in data:
            data["sections"] = data["sections_en"]
    return data


def day(iso, year=False):
    d = date.fromisoformat(iso)
    if EN:
        return f"{d:%b} {d.day}" + (f", {d.year}" if year else "")
    return f"{d:%d.%m.%Y}" if year else f"{d:%d.%m}"


def human(iso, year=True):
    d = date.fromisoformat(iso)
    if EN:
        return f"{RU[d.month - 1]} {d.day}" + (f", {d.year}" if year else "")
    return f"{d.day} {RU2[d.month - 1]}" + (f" {d.year}" if year else "")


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
        out.append(re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+|mailto:[^)\s]+|/[^)\s]*)\)",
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
    for f in (ROOT / "content" / PRE / folder).glob("*.md"):
        head, body = f.read_text(encoding="utf-8").split("\n\n", 1)
        p = dict(l.split(": ", 1) for l in head.split("\n"))
        date.fromisoformat(p["date"])
        out.append({**p, "slug": f.stem, "body": body})
    return sorted(out, key=lambda p: (p["date"], p["slug"]), reverse=True)


def pyramid(here="", size=600, active=False):
    """Девять разделов это девять треугольников знака. here подсвечен."""
    side, h, out, keys = 200, 173.2, [], list(NAMES)
    for row_ in range(3):
        for i in range(2 * row_ + 1):
            cx, up = 300 - row_ * side / 2 + i * side / 2, i % 2 == 0
            cy = row_ * h + (2 * h / 3 if up else h / 3)
            sign = 1 if up else -1
            pts = [(cx + dx * .916, cy + dy * sign * .916) for dx, dy in ((0, -2 * h / 3), (side / 2, h / 3), (-side / 2, h / 3))]
            key = keys[len(out)]
            out.append(f'<path data-k="{key}"{" class=on" if key == here else ""} d="M{"L".join(f"{a:.0f} {b:.0f}" for a, b in pts)}Z"/>')
    return f'<svg class="pyr" viewBox="0 0 600 520" aria-hidden="true">{"".join(out)}</svg>'


def menu(r, here=""):
    return "".join(f'<a{" aria-current=page" if k == here else ""} href="{r}{k}/">{t}</a>' for k, t in NAMES.items())


def head(r, here="", home=False):
    word = "Elfluence" if home else f'<a href="{r}">Elfluence</a>'
    return f'''<header class="hd in"><{"h1" if home else "b"} class="wm">{word}</{"h1" if home else "b"}>
<nav aria-label="{L("Разделы", "Sections")}">{menu(r, here)}</nav><button id="so" type="button">{L("Найти", "Search")}</button><a class="lg" href="@OTHER@" hreflang="{L("en", "ru")}" lang="{L("en", "ru")}">{L("English", "Русский")}</a>
<details class="mn"><summary>{L("Разделы", "Sections")}</summary><div>{menu(r, here)}</div></details></header>'''


def foot(r, home=False):
    rows = "".join(f'<li data-k="{k}"><a href="{r}{k}/"><span>{t}</span><span>{count[k]}</span></a></li>' for k, t in NAMES.items())
    return f'''<footer class="nine in{"" if home else " low"}">{pyramid("news") if home else ""}<ul>{rows}</ul>
<p><a href="{r}">{L("Главная", "Home")}</a> <a href="{r}about/">{L("Как мы работаем", "How we work")}</a> <a href="{r}rss.xml">RSS</a>{VHOD and f' <a href="{r}newsroom/">{L("Вход", "Sign in")}</a>' or ""}</p></footer>
<dialog id="sd"><form id="f" method="dialog"><label for="q">{L("Что найти", "Search")}</label><input id="q" type="search" autocomplete="off"><button value="x" formnovalidate>{L("Закрыть", "Close")}</button></form><p id="n" role="status"></p><ul id="found"></ul></dialog>'''


def ai(what=L("Текст написан ИИ.", "Written by AI.")):
    return f'<p class="ai">{what}</p>'


def frame(r, here, title, path, lead, main, fig="", cls=""):
    """Внутренняя страница: чёрная шапка с названием, ниже светлое поле для чтения."""
    art = fig or (pyramid(here) if here in NAMES else "")
    return f'''{head(r, here)}<div class="band in {cls}"><div>{path}<h1>{e(title)}</h1>{lead}</div>{art}</div>
<main class="pg in {cls}">{main}</main>{foot(r)}'''


def heads(html):
    """В заголовках не рвём короткие слова с дефисом и число после названия."""
    def words(t):
        t = re.sub(r"(?<=\w) (?=\d+(?:\.\d+)?\b)", "\u00a0", t)
        return re.sub(r"\w+(?:-[\w.]*\w)+", lambda m: f'<span class="nb">{m[0]}</span>' if len(m[0]) < 17 else m[0], t)
    return re.sub(r"(<h[123][^>]*>)(.*?)(</h[123]>)", lambda m: m[1] + "".join(p if p.startswith("<") else words(p) for p in re.split(r"(<[^>]+>)", m[2])) + m[3], html, flags=re.S)


def write(path, title, desc, body, r, kind="website", closed=""):
    tpl = (ROOT / "layout.html").read_text(encoding="utf-8").replace("<body", "<body class=home" if path == "index.html" else "<body")
    clean = path.removesuffix("index.html")
    up = r + ("../" if EN else "")
    for k, v in {"TITLE": e(title), "DESC": e(desc), "BODY": heads(body), "R": r, "A": up, "KIND": kind, "URL": SITE + PRE + clean, "SITE": SITE,
                 "LANG": L("ru", "en"), "SUB": L("cyrillic", "latin"), "RU": SITE + clean, "EN": SITE + "en/" + clean, "OTHER": (up + clean) if EN else r + "en/" + clean}.items():
        tpl = tpl.replace(f"@{k}@", v)
    if closed:  # закрытая страница: не для поиска, свои стили и скрипт
        tpl = re.sub(r"<!-- Google tag -->.*?</script>\n<script>.*?</script>\n", "", tpl, flags=re.S)  # рядом с журналами счётчику не место
        tpl = tpl.replace("</head>", f'<meta name="robots" content="noindex">\n<link rel="stylesheet" href="{up}{closed}.css">\n</head>')
        tpl = tpl.replace("</body>", f'<script type="module" src="{up}{closed}.js"></script>\n</body>')
    if "<canvas" in body:
        tpl = tpl.replace("</body>", f'<script src="{up}proyavka.js"></script>\n</body>')
    # ссылка на корень с главной не должна быть пустой
    tpl = tpl.replace('href=""', 'href="./"')
    out = ROOT / PRE / path
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(tpl, encoding="utf-8")
    if not closed:
        pages.append(path)


def inner(path, key, title, desc, body, h1=None, crumb="", lead="", kind="website", fig="", cls=""):
    crumb = f'<p class="path">{crumb}</p>' if crumb else ""
    lead = f'<p class="lead">{lead}</p>' if lead else ""
    write(path, f"{title} - elfluence.com", desc, frame("../", key, h1 or title, crumb, lead, body, fig, cls), "../", kind)


def section(key, body, cls=""):
    inner(f"{key}/index.html", key, NAMES[key], ABOUT[key], body, lead=ABOUT[key], cls=cls)


def log(rows):
    return f'<table class="log">{"".join(rows)}</table>'


def row(when, html, anchor=""):
    ident = f' id="{anchor}"' if anchor else ""
    return f'<tr{ident}><td>{when}</td><td>{html}</td></tr>'


def item_row(i):
    search.append({"t": i["t"], "x": i["x"], "s": i["src"], "u": i["page"] + "#" + nid(i)})
    return row(day(i["d"], i.get("year")), f'{ext(i["u"], i["t"])}<br>{e(i["x"])} <small>{e(i["src"])}</small>', nid(i))


def news_row(i, when, anchor=""):
    return row(when, f'<a href="{i["slug"]}.html">{e(i["t"])}</a><br>{e(i["x"])} <small>{ext(i["u"], i["src"])}, {kinds[i["s"]].lower()}</small>', anchor)


def why(i):
    return f'<p class="why"><b>{L("Почему важно.", "Why it matters.")}</b> {e(i["w"])}</p>' if "w" in i else ""


def post_row(p):
    more = f'<br><b>{L("Вывод:", "Verdict:")}</b> {e(p["verdict"])}' if "verdict" in p else ""
    return row(day(p["date"]), f'<a href="{p["slug"]}.html">{e(p["title"])}</a><br>{e(p["lead"])}{more}')


def post_page(folder, key, p, prefix=""):
    path = f'{folder}/{prefix}{p["slug"]}.html'
    verdict = f'<p class="verdict"><b>{L("Вывод.", "Verdict.")}</b> {e(p["verdict"])}</p>' if "verdict" in p else ""
    body = f'<div class="text">{verdict}{markdown(p["body"], "../")}{ai()}</div>'
    inner(path, key, p["title"], p["lead"], body, crumb=f'<a href="./">{NAMES[key]}</a>, {human(p["date"])}', lead=e(p["lead"]), kind="article")
    search.append({"t": p["title"], "x": p["lead"] + " " + re.sub(r"[`*#\[\]]|\(\S+\)", "", p["body"]), "s": NAMES[key], "u": path})


news, tools, models, hist = (load(n + ".json") for n in ("news", "tools", "models", "history"))
items = sorted(news["items"], key=lambda i: i["d"], reverse=True)
dark = sorted(load("dark-side.json"), key=lambda i: i["d"], reverse=True)
blog = {k: posts(k) for k in ("articles", "reviews", "practice", "basics")}
weeks = posts("weeks")
upd = date.fromisoformat(news["updated"])
count = {"news": len(items), "tools": len(tools["items"]), "models": len(models["prices"]), "dark-side": len(dark),
         "history": len(hist), **{k: len(v) for k, v in blog.items()}}



def figure(i, r):
    """Предмет новости из треугольников, имя в поле f (vybor.py). Рисует proyavka.js."""
    return f'<canvas class="fig" data-f="{i.get("f", "kristall-0")}" aria-hidden="true"></canvas>'


stage = f'''<canvas class="cv" aria-hidden="true"></canvas>@FIG@<div class="ctl in"><label>{L("Шум", "Noise")} <input type="range" min="0" max="100" value="0"></label></div>'''


# Новости: лента, архив по месяцам, итоги недели
kinds = dict(news["sections"])
months = sorted({i["d"][:7] for i in items}, reverse=True)
# выпуск собирает новости с одинаковым полем n: главные с полем w, остальные идут в «Коротко»
issues = []
for n in sorted({i["n"] for i in items}, reverse=True):
    group = [i for i in items if i["n"] == n]
    major = sorted((i for i in group if "w" in i), key=lambda i: (not i.get("lead"), not i.get("top")))
    rest = [i for i in group if "w" not in i]
    words = sum(len((i["x"] + " " + i.get("w", "")).split()) for i in group)
    d = date.fromisoformat(n)
    issues.append({"n": n, "major": major, "rest": rest, "min": max(1, round(words / 180)), "name": human(n, False)})


def plural(n, one, few, many):
    if EN:
        return f"{n} {one if n == 1 else many}"
    return f"{n} " + (one if n % 10 == 1 and n % 100 != 11 else few if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else many)


for k, s in enumerate(issues):
    s["info"] = f'{plural(len(s["major"]) + len(s["rest"]), L("новость", "story"), "новости", L("новостей", "stories"))}, {plural(s["min"], L("минута", "min"), "минуты", L("минут", "min"))} {L("чтения", "read")}'
    prev = issues[k + 1] if k + 1 < len(issues) else None
    body = ""
    for i in s["major"]:
        body += f'<h2><a href="{i["slug"]}.html">{e(i["t"])}</a></h2><p>{e(i["x"])} <small>{ext(i["u"], i["src"])}</small></p>{why(i)}'
    if s["rest"]:
        body += '<h2 class="hj">'+L("Коротко", "In brief")+'</h2>' + "".join(f'<h3><a href="{i["slug"]}.html">{e(i["t"])}</a></h3><p>{e(i["x"])} <small>{ext(i["u"], i["src"])}</small></p>' for i in s["rest"])
    body += '<p class="end"><b>' + L("На сегодня всё.", "That's all for today.") + '</b> ' + (f'<a href="issue-{prev["n"]}.html">{L("Прошлый выпуск,", "Previous issue,")} {prev["name"]}</a>' if prev else "") + f'</p>{ai(L("Новости отобрал и пересказал ИИ.", "News selected and summarized by AI."))}'
    inner(f'news/issue-{s["n"]}.html', "news", L("Новости ИИ, выпуск за ", "AI news, ") + s["name"], s["major"][0]["t"] + ". " + s["info"] + ".", f'<div class="text">{body}</div>',
          L("Выпуск за ", "") + s["name"] + L("", " issue"), f'<a href="./">{NAMES["news"]}</a>', s["info"], "article", figure(s["major"][0], "../"))

for i in items:
    near = [j for j in items if j["s"] == i["s"] and j is not i][:4]
    also = "".join(f'<li><a href="{j["slug"]}.html">{e(j["t"])}</a> <small>{human(j["d"], False)}</small></li>' for j in near)
    inner(f'news/{i["slug"]}.html', "news", i["t"], i["x"],
          f'<div class="text"><p>{e(i["x"])}</p>{why(i)}<p><b>{L("Источник:", "Source:")}</b> {ext(i["u"], i["src"])}, {human(i["d"])}</p>{ai(L("Новость пересказал ИИ.", "Summarized by AI."))}'
          + (f'<h2>{L("Ещё по теме", "More on this topic")}</h2><ul class="also">{also}</ul>' if also else "") + '</div>',
          crumb=f'<a href="./">{NAMES["news"]}</a>, <a href="issue-{i["n"]}.html">{L("выпуск за ", "")}{human(i["n"], False)}{L("", " issue")}</a>, {kinds[i["s"]].lower()}', kind="article", fig=figure(i, "../"))
    i["page"] = f'news/{i["slug"]}.html'
    search.append({"t": i["t"], "x": i["x"], "s": i["src"], "u": i["page"]})

for m in months:
    group = [i for i in items if i["d"][:7] == m]
    name = f"{RU[int(m[5:]) - 1]} {m[:4]}"
    inner(f"news/{m}.html", "news", L("Новости ИИ, ", "AI news, ") + name, L("Новости ИИ за ", "AI news for ") + name, h1=name[0].upper() + name[1:], crumb=f'<a href="./">{NAMES["news"]}</a>', body=log(news_row(i, day(i["d"]), nid(i)) for i in group))
for w in weeks:
    post_page("news", "news", w, "week-")
fresh = items[:40]
rows = [news_row(i, day(i["d"]) if not n or fresh[n - 1]["d"] != i["d"] else "") for n, i in enumerate(fresh)]
section("news", '<p>' + L("Выпуски: ", "Issues: ") + ", ".join(f'<a href="issue-{s["n"]}.html">{s["name"]}</a>' for s in issues[:7]) + ". " + (L("Итоги недели: ", "Weekly reviews: ") + ", ".join(f'<a href="week-{w["slug"]}.html">{e(w["title"].split(", ", 1)[1])}</a>' for w in weeks[:8]) + ". " if weeks else "")
        + L("Архив: ", "Archive: ") + ", ".join(f'<a href="{m}.html">{RU[int(m[5:]) - 1]} {m[:4]}</a>' for m in months) + ".</p>" + log(rows))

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
        review = f'<br><small><a href="../{i["r"]}">{L("читать разбор", "read the review")}</a></small>' if "r" in i else ""
        seen = f'<br><small>{L("проверено", "checked")} {human(i["checked"], False)}</small>' if "checked" in i else ""
        rows.append(f'<tr><td>{ext(i["u"], i["t"])}{review}</td><td>{e(i["x"])}</td><td>{e(i["p"])}{seen}</td></tr>')
        search.append({"t": i["t"], "x": i["x"], "s": NAMES["tools"], "u": "tools/#" + key})
    html.append(f'<h2 class="hj" id="{key}">{title if EN else title[0] + title[1:].lower().replace(" api", " API").replace(" ии", " ИИ")}</h2><table class="cat">{"".join(rows)}</table>')
section("tools", f'<p>{L("Цены проверены", "Prices checked")} {human(tools["checked"])}{L(". Если проверяли позже, дата стоит рядом с ценой.", ". A later check is dated next to the price.")}</p>' + "".join(html))

# Модели и цены
rows = "".join(f'<tr data-i="{i}" data-o="{o}"><td>{ext(u, n)} <small>{c}</small></td><td>{i}</td><td>{o}</td><td></td></tr>'
               for n, c, i, o, u in models["prices"])
tr = lambda t: models["en"].get(t, t) if EN else t
opened = "".join(f"<tr><td>{ext(u, n)} <small>{c}</small></td><td>{e(tr(size))}</td><td>{e(tr(lic))}</td></tr>" for n, c, size, lic, u in models["open"])
section("models", f'''<div class="calc" id="calc"><p>{L('Сколько миллионов токенов за месяц:', 'Millions of tokens per month:')}</p>
<label for="ci">{L('отправите <input', 'you send <input')} id="ci" type="number" min="0" step="any" value="10"></label>
<label for="co">{L('получите <input', 'you get back <input')} id="co" type="number" min="0" step="any" value="2"></label></div>
<table class="grid num"><thead><tr>{L('<th>Модель</th><th>вход, $</th><th>выход, $</th><th>за месяц, $</th>', '<th>Model</th><th>input, $</th><th>output, $</th><th>per month, $</th>')}</tr></thead><tbody id="ct">{rows}</tbody></table>
<p>{L('Без скидок за кэш и пакеты. У DeepSeek указана цена в часы пик, в остальное время вдвое меньше. Сверено', 'No cache or batch discounts. DeepSeek prices are for peak hours, at other times they are half that. Checked')} {human(models["checked"])}.</p>
<h2 class="hj" id="open"{L('>Можно скачать<', '>Available to download<')}/h2>
<table class="grid"><thead><tr>{L('<th>Модель</th><th>Параметров</th><th>Лицензия</th>', '<th>Model</th><th>Parameters</th><th>License</th>')}</tr></thead><tbody>{opened}</tbody></table>
<p>{L('Что такое <a', 'What is a <a')} href="../basics/token.html"{L('>токен</a> и <a', '>token</a> and what are <a')} href="../basics/otkrytye-vesa.html"{L('>открытые веса</a>.</p>', '>open weights</a>?</p>')}''')
search += [{"t": n, "x": c, "s": NAMES["models"], "u": "models/"} for n, c, *_ in models["prices"]]

# Обратная сторона
for i in dark:
    i.update(page="dark-side/", year=True)
section("dark-side", log(item_row(i) for i in dark), "ink")

# Хроника
section("history", log(row(h["y"], anchor=f'y{h["y"]}', html=f'{e(h["x"])} <small>{ext(h["u"], L("источник", "source"))}</small>') for h in hist), "years")
search += [{"t": str(h["y"]), "x": h["x"], "s": NAMES["history"], "u": "history/"} for h in hist]

# Как мы работаем
about = (ROOT / "content" / PRE / "about.md").read_text(encoding="utf-8")
inner("about/index.html", "about", L("Как мы работаем", "How we work"), L("Кто делает elfluence.com, что пишет ИИ и как проверяются факты.", "Who runs elfluence.com, what AI writes and how facts are checked."),
      f'<div class="text">{markdown(about, "../")}</div>')

# Редакция: закрытая страница, внутри 3D-комната и журналы команды (newsroom/redakciya.js)
write("newsroom/index.html", L("Редакция - elfluence.com", "Newsroom - elfluence.com"), L("Закрытая страница редакции Elfluence.", "The private newsroom page of Elfluence."), f'''{head("../", "newsroom")}
<main><section class="band in" id="vhod"><div><h1>{L("Редакция", "Newsroom")}</h1><p class="lead">{L("Закрытая страница. Здесь владелец сайта смотрит, чем занята команда Elfluence.", "A private page where the site owner watches the Elfluence team at work.")}</p>
<button id="voyti" type="button" hidden>{L("Войти через Google", "Sign in with Google")}</button><p id="sost" role="status">{L("Проверяю вход…", "Checking sign-in…")}</p><noscript><p>{L("Для входа нужен включённый JavaScript.", "Sign-in needs JavaScript.")}</p></noscript>
<p class="m">{L("Другой аккаунт страница не откроет. Если им войти, Google передаст сервису Firebase имя, почту и фото, и запись о них страница сразу удалит.", "Other accounts will not open the page. If you sign in with one, Google passes the name, email and photo to Firebase, and the page deletes that record right away.")}</p></div><canvas class="fig" data-f="zamok" aria-hidden="true"></canvas></section>
<section class="nr" id="nr" hidden><div class="sc" id="sc" tabindex="0" role="group" aria-label="{L("Комната редакции. Стрелки влево и вправо поворачивают её", "The newsroom. Left and right arrows turn it")}"><div id="tegi"></div><p id="gr" class="hj" hidden>{L("Собираю редакцию…", "Building the newsroom…")}</p><div class="upr"><button id="pauza" type="button">{L("Пауза", "Pause")}</button></div></div>
<div class="zh" id="zh"><div id="dni"><div class="dn"><h2 class="hj" id="den"></h2><button id="ran" type="button">{L("Раньше", "Earlier")}</button><button id="poz" type="button">{L("Позже", "Later")}</button></div>
<p id="soob"></p><ol id="sp" class="sp"></ol></div><div id="kto" hidden></div><p class="m">{L("Задачи, время и результаты взяты из журналов команды, движения условные. Контролёр не записывает, чью работу смотрел: кто стоит рядом с ним, выбрано по соседним записям и может не совпадать.", "Tasks, times and results come from the team journals (in Russian), the moves are made up. The reviewer does not note whose work it was: who stands nearby is a guess from the neighbouring entries.")}</p><button id="vyiti" type="button">{L("Выйти", "Sign out")}</button></div></section></main>
{foot("../")}''', "../", closed="newsroom/redakciya")

# Главная


issue = issues[0]
hero = "".join(f'''<article class="n" data-f="{i.get("f", "kristall-0")}"><h2><a href="{i["page"]}">{e(i["t"])}</a></h2><p>{e(i["x"])}</p>{why(i)}
<p class="m">{human(i["d"], False)}, {ext(i["u"], i["src"])}</p></article>''' for i in issue["major"])
later = issue["rest"] + [i for i in items if i["n"] != issue["n"]][:4]
more = "".join(f'''<article><h3><a href="{i["page"]}">{e(i["t"])}</a></h3><p>{e(i["x"])}</p><p class="m">{human(i["d"], False)}, {ext(i["u"], i["src"])}</p></article>''' for i in later)
prev = f'<a href="news/issue-{issues[1]["n"]}.html">{L("Прошлый выпуск,", "Previous issue,")} {issues[1]["name"]}</a>' if len(issues) > 1 else ""

def material():
    """Материал дня: data/day.json {"d", "k", "id", "f"}. Держится в день выхода и на следующий."""
    if not (ROOT / "data/day.json").exists():
        return None, ""
    m = load("day.json")
    if not m or (upd - date.fromisoformat(m["d"])).days > 1:
        return None, ""
    k, key = m["k"], m["id"]
    if k in blog:
        p = next(p for p in blog[k] if p["slug"] == key)
        t, text, url = p["title"], p["lead"], f"{k}/{key}.html"
    elif k == "dark-side":
        p = next(i for i in dark if i["u"] == key)
        t, text, url = p["t"], p["x"], f"{k}/#{nid(p)}"
    elif k == "tools":
        p = next(i for i in tools["items"] if i["u"] == key)
        t, text, url = p["t"], f'{p["x"]}. {L("Цена:", "Price:")} {p["p"]}.', f'{k}/#{p["s"]}'
    elif k == "history":
        p = next(h for h in hist if str(h["y"]) == key)
        t, text, url = key, p["x"], f'{k}/#y{key}'
    else:
        raise ValueError("day.json: раздел " + k)
    return (k, key), f'''<section class="day"><div class="in"><div><p class="m">{L("Материал дня", "Read of the day")}, {human(m["d"], False)}. <a href="{k}/">{NAMES[k]}</a></p>
<h2 class="hj"><a href="{url}">{e(t)}</a></h2><p>{e(text)}</p></div><img src="{L("", "../")}figures/{m["f"]}.webp" width="720" height="720" alt="" loading="lazy"></div></section>'''


daily, day_html = material()
pick = lambda k, n=0: [p for p in blog[k] if (k, p["slug"]) != daily][n:n + 1]
picks = [(k, p) for k in ("articles", "reviews", "practice") for p in pick(k)] + [("basics", p) for p in pick("basics", upd.toordinal() % max(1, len(blog["basics"]) - (daily is not None and daily[0] == "basics")))]
read = "".join(f'<article><p class="m"><a href="{k}/">{NAMES[k]}</a></p><h3><a href="{k}/{p["slug"]}.html">{e(p["title"])}</a></h3><p>{e(p["lead"])}</p></article>' for k, p in picks)
price = "".join(f'<tr><td>{e(n)}</td><td><i style="width:{o / 2 * 17:.0f}px"></i></td><td>${o:g}</td></tr>' for n, c, i, o, u in sorted(models["prices"], key=lambda m: -m[3]))
home = f'''{head("", home=True)}
<section id="show"><div id="stage">{stage.replace("@FIG@", chr(60) + "noscript><img src=" + chr(34) + L("", "../") + "figures/" + issue["major"][0].get("f", "kristall-0") + ".webp" + chr(34) + " alt=" + chr(34) * 2 + "></noscript>")}</div><div id="txt">{hero}</div></section>
<main><section class="more in"><h2 class="hj">{L("Выпуск за ", "")}{issue["name"]}{L("", " issue")}<small>{issue["info"]}</small></h2>{more}
<p class="end"><b>{L("На сегодня всё.", "That's all for today.")}</b> {prev} <a href="news/">{L("Все новости", "All news")}</a></p></section>
{day_html}<section class="more read in"><h2 class="hj"{L('>Почитать</h2>', '>Worth reading</h2>')}{read}</section>
<section class="pc in"><div><h2 class="hj"{L('>Сколько стоят модели</h2>', '>What models cost</h2>')}<p>{L('Один треугольник это $2 за миллион токенов на выходе. Проверено', 'One triangle is $2 per million output tokens. Checked')} {human(models["checked"], False)}.</p><p><a href="models/"{L('>Посчитать свой месяц<', '>Work out your own month<')}/a></p></div><table>{price}</table></section></main>
{foot("", True)}'''
write("index.html", L("Elfluence: всё про искусственный интеллект", "Elfluence: all about artificial intelligence"), L("Новости ИИ, разборы программ, цены на модели и простые объяснения.", "AI news, software reviews, model prices and simple explanations."), home, "")
# RSS, карта сайта
def rfc(iso):
    d = date.fromisoformat(iso)
    return f'{"Mon Tue Wed Thu Fri Sat Sun".split()[d.weekday()]}, {d.day:02} {"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()[d.month - 1]} {d.year} 00:00:00 +0400'


entries = [(i["n"], i["t"], i["x"] + (L(" Почему важно: ", " Why it matters: ") + i["w"] if "w" in i else ""), i["page"]) for i in items]
entries += [(p["date"], p["title"], p["lead"], f'{k}/{p["slug"]}.html') for k in ("articles", "reviews", "practice") for p in blog[k]]
entries += [(w["date"], w["title"], w["lead"], f'news/week-{w["slug"]}.html') for w in weeks]
entries.sort(key=lambda t: t[0], reverse=True)
feed = "".join(f"<item><title>{x(t)}</title><link>{SITE}{PRE}{u}</link><guid>{SITE}{PRE}{u}</guid><pubDate>{rfc(d)}</pubDate><description>{x(text)}</description></item>\n"
               for d, t, text, u in entries[:40])
(ROOT / PRE / "rss.xml").write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Elfluence</title><link>{SITE}{PRE}</link>
<atom:link href="{SITE}{PRE}rss.xml" rel="self" type="application/rss+xml"/>
<description>{L("Новости и статьи об искусственном интеллекте", "News and articles about artificial intelligence")}</description><language>{L("ru", "en")}</language>
{feed}</channel></rss>
''', encoding="utf-8")
urls = "".join(f"<url><loc>{SITE}{l}{p.removesuffix('index.html')}</loc></url>\n" for l in ("", "en/") for p in sorted(pages))
(ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n', encoding="utf-8")
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n", encoding="utf-8")
(ROOT / PRE / "search.json").write_text(json.dumps(search, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(sys.argv[1], "страниц:", len(pages), "записей:", sum(count.values()))
