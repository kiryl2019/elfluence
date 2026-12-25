# elfluence

Сайт elfluence.com: новости и полезные инструменты ИИ в стиле lib.ru.

- `data/news.json`: новости, `data/tools.json`: инструменты и цены.
- `template.html`: шаблон страницы.
- `python3 build.py` собирает `index.html` из данных и шаблона.

- `python3 check.py` проверяет страницу перед публикацией: дизайн, штампы в тексте, данные.

`index.html` руками не правится. GitHub Pages публикует ветку `main` после каждого пуша.
