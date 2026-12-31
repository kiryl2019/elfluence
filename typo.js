// Неразрывные пробелы и кавычки в готовых страницах. Запуск после build.py: node typo.js
// Тире не трогаем: длинное тире на сайте запрещено. lib/typograf.js 7.9.1, лицензия MIT рядом.
const fs = require('fs'), path = require('path'), Typograf = require('./lib/typograf.js');
const tp = new Typograf({ locale: ['ru', 'en-US'] });
tp.disableRule('*');
tp.enableRule(['common/nbsp/afterShortWord', 'common/nbsp/beforeShortLastWord', 'common/nbsp/afterNumber', 'ru/nbsp/*', 'common/punctuation/quote']);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(f =>
  f.name.startsWith('.') ? [] : f.isDirectory() ? walk(path.join(d, f.name)) : f.name.endsWith('.html') && f.name !== 'layout.html' ? [path.join(d, f.name)] : []);
let n = 0;
for (const f of walk(__dirname)) {
  const s = fs.readFileSync(f, 'utf8'), i = s.indexOf('<body>'), out = s.slice(0, i) + tp.execute(s.slice(i));
  if (out !== s) { fs.writeFileSync(f, out); n++; }
}
console.log('Типограф: страниц', n);
