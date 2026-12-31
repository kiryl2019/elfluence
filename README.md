# elfluence

Сайт elfluence.com: портал об ИИ.

- `data/*.json`: новости, инструменты, модели и цены, Обратная сторона, Хроника.
- `content/*/*.md`: статьи, разборы, практика, база, итоги недели.
- `content/en/` и поля `en` в `data/*.json`: английская версия. Собирается в `en/` с теми же адресами, язык выбирается по настройкам браузера.
- `fonts/`: Handjet и Golos Text, лицензия OFL рядом.
- `layout.html`, `style.css`, `site.js`: общий каркас, оформление, поиск, калькулятор.
- `python3 build.py` собирает все страницы, `search.json`, `rss.xml`, `sitemap.xml`.
- `node typo.js` ставит неразрывные пробелы и кавычки (typograf, MIT).
- `python3 check.py` проверяет их перед публикацией.

Файлы `*.html`, кроме `layout.html`, руками не правятся. GitHub Pages публикует ветку `main` после каждого пуша.
