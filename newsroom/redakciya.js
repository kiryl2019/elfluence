// Закрытая страница редакции: вход через Google, ключ из Firestore, расшифровка журналов, показ дня.
// Пускать или нет, решает правило в Firestore. Здесь адреса владельца нет и быть не должно.
import cfg from './nastroyki.js';

const EN = document.documentElement.lang === 'en', L = (ru, en) => EN ? en : ru, $ = s => document.querySelector(s);
const sost = t => { $('#sost').textContent = t; };
const IMYA = {
  redaktor: L('Редактор новостей', 'News editor'), dizainer: L('Дизайнер-разработчик', 'Designer-developer'), analitik: L('Аналитик', 'Analyst'),
  avtor: L('Автор', 'Author'), kontroler: L('Контролёр', 'Reviewer'), issledovatel: L('Исследователь', 'Researcher'),
  testirovshchik: L('Тестировщик', 'Tool tester'), hudozhnik: L('Художник', 'Artist'), konsultant: L('Консультант по праву', 'Legal adviser'), koordinator: L('Координатор', 'Coordinator'),
};
// имена персонажей придуманы для этой страницы, на открытых страницах их нет
const ZOVUT = {redaktor: L('Марк', 'Mark'), dizainer: L('Тимур', 'Timur'), analitik: L('Нина', 'Nina'), avtor: L('Лев', 'Lev'), kontroler: L('Вера', 'Vera'), issledovatel: L('Ян', 'Yan'), testirovshchik: L('Гоша', 'Gosha'), hudozhnik: L('Соня', 'Sonya'), konsultant: L('Аркадий', 'Arkady'), koordinator: L('Ася', 'Asya')};
const KRATKO = {redaktor: L('Редактор', 'Editor'), dizainer: L('Дизайнер', 'Designer'), testirovshchik: L('Тестировщик', 'Tester'), konsultant: L('Консультант', 'Adviser')};
const DELO = {
  redaktor: L('Каждую ночь отбирает новости и пересказывает их.', 'Picks and sums up the news every night.'),
  dizainer: L('Делает и чинит страницы, готовит публикацию.', 'Builds and fixes pages, prepares releases.'),
  analitik: L('Раз в месяц смотрит, что читают и откуда приходят.', 'Once a month checks what people read and where they come from.'),
  avtor: L('Пишет статьи, разборы, Практику и Базу.', 'Writes articles, reviews, guides and basics.'),
  kontroler: L('Проверяет материалы перед публикацией и пишет, что исправить. Если запустить его не удалось, исполнитель проверяет себя сам и отмечает это в журнале.', 'Checks the work before release and lists what to fix. If the reviewer could not run, the team checks itself and notes that in the journal.'),
  issledovatel: L('Ищет источники и сверяет факты для больших тем.', 'Finds sources and checks facts for big topics.'),
  testirovshchik: L('Запускает программы и записывает, что вышло на самом деле.', 'Runs the tools and writes down what really happened.'),
  hudozhnik: L('Рисует иконки и иллюстрации.', 'Draws icons and illustrations.'),
  konsultant: L('Ищет риски с данными, правами и лицензиями.', 'Looks for risks with data, rights and licences.'),
  koordinator: L('Раздаёт задачи. Своего журнала у него нет, поэтому движения условные.', 'Hands out the work. Keeps no journal, so the moves here are made up.'),
};
const MES = L('января февраля марта апреля мая июня июля августа сентября октября ноября декабря', 'January February March April May June July August September October November December').split(' ');
const data = s => { const [, m, d] = s.split('-').map(Number); return EN ? `${MES[m - 1]} ${d}` : `${d} ${MES[m - 1]}`; };
const el = (t, c, x) => { const o = document.createElement(t); if (c) o.className = c; if (x) o.textContent = x.replace(/-(?=\d)/g, '-\u2060'); return o; };
// вывод контролёра из строки «Итог»: «невозможно» не считается за «можно», смешанный вывод называется смешанным
const vyvod = z => {
  const t = z.i.toLowerCase(), da = /(^|[^а-яё])можно/.test(t);
  if (/исправить на сайте/.test(t)) return L('Исправить', 'Fix it');
  if (/вернуть/.test(t)) return da ? L('Вернуть часть', 'Send some back') : L('Вернуть', 'Send back');
  return da ? L('Можно', 'Approved') : L('Проверено', 'Checked');
};
const samo = z => z.role === 'kontroler' && /самопровер/i.test(z.i), imya = z => samo(z) ? L('Самопроверка', 'Self-check') : `${ZOVUT[z.role]}, ${IMYA[z.role].toLowerCase()}`;

/* Ключ и расшифровка */
const KR = {name: 'ECDH', namedCurve: 'P-256'}, b64 = a => btoa(String.fromCharCode(...new Uint8Array(a)));
async function firestore(put, token, telo) {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents${put}`, {method: telo ? 'POST' : 'GET', headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}, body: telo && JSON.stringify(telo)});
  return [r.status, await r.json().catch(() => ({}))];
}
async function klyuch(token, raz = 0) {
  const [s, doc] = await firestore('/redakciya/klyuch', token);
  if (s === 200) return {jwk: JSON.parse(doc.fields.jwk.stringValue), noviy: raz > 0};
  if (s === 403) throw new Error('chuzhoy');
  if (s !== 404 || raz) throw new Error('svyaz ' + s);
  // первый вход владельца: пара ключей появляется в этом браузере, закрытый ключ уходит только в Firestore
  const k = await crypto.subtle.generateKey(KR, true, ['deriveBits']), imya = `projects/${cfg.projectId}/databases/(default)/documents/`;
  const [c] = await firestore(':commit', token, {writes: [
    {update: {name: imya + 'redakciya/klyuch', fields: {jwk: {stringValue: JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey))}}}, currentDocument: {exists: false}},
    {update: {name: imya + 'otkryto/klyuch', fields: {klyuch: {stringValue: b64(await crypto.subtle.exportKey('raw', k.publicKey))}}}}]});
  if (c === 403) throw new Error('chuzhoy');
  return klyuch(token, 1);
}
async function zhurnaly(jwk) {
  const r = await fetch(new URL('../data/team.enc', import.meta.url), {cache: 'no-cache'});
  if (!r.ok) return null;
  const d = Uint8Array.from(atob((await r.text()).trim()), c => c.charCodeAt(0)), sol = d.slice(0, 65);
  const moy = await crypto.subtle.importKey('jwk', jwk, KR, false, ['deriveBits']), ih = await crypto.subtle.importKey('raw', sol, KR, false, []);
  const h = await crypto.subtle.importKey('raw', await crypto.subtle.deriveBits({name: 'ECDH', public: ih}, moy, 256), 'HKDF', false, ['deriveKey']);
  const a = await crypto.subtle.deriveKey({name: 'HKDF', hash: 'SHA-256', salt: sol, info: new TextEncoder().encode('redakciya')}, h, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
  const t = await crypto.subtle.decrypt({name: 'AES-GCM', iv: d.slice(65, 77)}, a, d.slice(77));
  return new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}

/* Комната и журнал рядом с ней */
const PORYADOK = Object.keys(IMYA), ves = (k, x) => (x && x.kto === k ? 100 : x && x.gost === k ? 50 : 0) - PORYADOK.indexOf(k);
async function pokazat(zh) {
  const zapisi = (zh ? zh.zapisi : []).filter(z => IMYA[z.role]), dni = [...new Set(zapisi.map(z => z.d))].sort();
  document.body.classList.add('vnutri'); document.title = L('Редакция', 'Newsroom') + ' - elfluence.com'; $('#nr').hidden = false; $('#vhod').hidden = true; $('#gr').hidden = false;
  const spokoino = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let S, nomer = dni.length - 1, den = [], kto = null, chital = 0;
  const tegi = {}; $('#tegi').replaceChildren();
  for (const k in IMYA) { const b = el('button', 'tg'); b.type = 'button'; b.hidden = true; const f = el('b', '', ZOVUT[k]); f.append(' ', el('i', '', (KRATKO[k] || IMYA[k]).toLowerCase())); b.append(f, el('span')); b.onclick = () => vybor(k); $('#tegi').append(tegi[k] = b); }

  const podrobno = z => {
    const o = el('div', 'zp');
    for (const [n, k] of [[L('Сделано. ', 'Done. '), 's'], [L('Проблемы. ', 'Problems. '), 'p'], [L('Дальше. ', 'Next. '), 'n'], [L('Где. ', 'Where. '), 'u']]) if (z[k] && !(k === 'p' && /^нет\.?$/i.test(z[k]))) { const p = el('p'); p.append(el('b', '', n), z[k]); o.append(p); }
    return o;
  };
  // запись: время, кто, задача, итог; подробности открывает нажатие и держит, пока не нажать ещё раз
  const stroka = (z, kogda, nazhat) => {
    const li = el('li'), b = el('button'), t = podrobno(z); b.type = 'button'; t.hidden = true;
    b.append(el('span', 'v', kogda), el('b', '', kto ? z.t : imya(z))); if (!kto) b.append(el('span', 't', z.t)); b.append(el('span', 'it', z.i));
    b.setAttribute('aria-expanded', false);
    b.onclick = () => { t.hidden = !t.hidden; b.setAttribute('aria-expanded', !t.hidden); chital = Date.now(); if (!t.hidden && nazhat) nazhat(); };
    li.append(b, t); return li;
  };
  const kartochka = () => {
    const m = $('#kto'); m.replaceChildren(); m.hidden = !kto; $('#dni').hidden = !!kto;
    if (!kto) return;
    const moi = zapisi.filter(z => z.role === kto).reverse(), b = el('button', '', L('Вся комната', 'Whole room')), sp = el('ol', 'sp');
    b.type = 'button'; b.onclick = () => vybor(null); m.append(el('h2', 'hj', ZOVUT[kto]), el('p', '', IMYA[kto] + '. ' + DELO[kto]), b);
    if (moi.length) { sp.append(...moi.map(z => stroka(z, data(z.d) + ', ' + z.h))); m.append(sp); } else if (kto !== 'koordinator' && zh) m.append(el('p', 'm', L('За последние две недели записей в журнале нет.', 'No journal entries in the last two weeks.')));
  };
  const vybor = k => { kto = k === kto ? null : k; S?.vybrat(kto); kartochka(); $('#kto').scrollTop = 0; if (innerWidth <= 900 && kto) $('#nr').scrollIntoView({block: 'start'}); for (const n in tegi) tegi[n].classList.toggle('vb', n === kto); };
  const spisok = () => {
    $('#den').textContent = dni.length ? data(dni[nomer]) : L('Журнала пока нет', 'No journal yet');
    $('#ran').hidden = $('#poz').hidden = !dni.length; $('#ran').disabled = nomer <= 0; $('#poz').disabled = nomer >= dni.length - 1;
    den = zapisi.filter(z => z.d === dni[nomer]).sort((a, b) => a.h < b.h ? -1 : a.h > b.h ? 1 : 0).map(z => ({...z, min: +z.h.slice(0, 2) * 60 + +z.h.slice(3)}));
    $('#sp').replaceChildren(...den.map((z, i) => stroka(z, z.h, () => S && S.naZapis(i))));
    if (S) S.den(den);
  };
  const nachat = (n, x) => {
    $('#chas').textContent = `${data(dni[nomer])}, ${den[x.z].h}`;
    const sp = $('#sp'), li = sp.children[x.z]; [...sp.children].forEach((o, i) => o.firstChild.toggleAttribute('aria-current', i === x.z));
    if (!kto && Date.now() - chital > 15000 && sp.scrollHeight > sp.clientHeight) sp.scrollTo({top: li.offsetTop - (sp.clientHeight - li.offsetHeight) / 2, behavior: spokoino ? 'auto' : 'smooth'});
  };
  $('#sp').addEventListener('wheel', () => { chital = Date.now(); }, {passive: true});
  spisok();
  $('#ran').onclick = () => { nomer--; spisok(); }; $('#poz').onclick = () => { nomer++; spisok(); };
  const pz = $('#pauza'), zk = $('#zhk'), pm = {get: () => { try { return localStorage.zhurnal; } catch { return ''; } }, set: v => { try { localStorage.zhurnal = v; } catch { /* нет хранилища */ } }};
  const panel = v => { $('#nr').classList.toggle('szh', !v); $('#zh').hidden = !v; zk.textContent = v ? L('Свернуть', 'Collapse') : L('Журнал', 'Journal'); zk.setAttribute('aria-expanded', v); };
  zk.onclick = () => { const v = $('#zh').hidden; panel(v); pm.set(v ? 'da' : 'net'); }; panel(!zh || pm.get() === 'da'); pz.hidden = true;
  try { S = await (await import('./scena.js')).scena($('#sc'), {spokoino, nazhal: k => (k || kto) && vybor(k), shagNachat: nachat}); } catch (e) {
    console.error(e); panel(true); $('#gr').textContent = /webgl/i.test(e.message) ? L('Браузер не смог показать 3D. Журнал работает.', 'The browser could not show 3D. The journal still works.') : L('Комната не загрузилась. Обновите страницу.', 'The room did not load. Refresh the page.'); return;
  }
  $('#gr').hidden = true;
  S.risuet((tochka, x, ts, gotovo) => {
    const w = $('#sc').clientWidth, vys = $('#sc').clientHeight, uzko = w < 700; $('#vid').hidden = !S.sdvinuto();
    const mesto = [], ryad = Object.keys(tegi).sort((a, b) => ves(b, x) - ves(a, x));
    for (const k of ryad) {
      const o = tegi[k], on = x && (x.kto === k || (x.chto === 'proverka' && x.gost === k)), glav = x && x.kto === k, pech = glav && x.chto === 'proverka' && ts > x.s - 1.6;
      const [a, b] = tochka(k), vne = a < 0 || a > w || b < 0 || b > vys;
      o.hidden = !gotovo || (uzko && !S.svobodno() && !glav && k !== kto) || (kto && !uzko && k !== kto && !on) || (vne && !glav); if (o.hidden) continue;
      const t = !glav ? (k === kto && $('#zh').hidden ? DELO[k] : '') : pech ? vyvod(den[x.z]) : x.chto === 'proverka' ? L('Проверяет', 'Reviewing') : x.chto === 'neset' ? L('Несёт на проверку', 'Taking it for review') : x.chto === 'nazad' ? L('Идёт к себе', 'Walking back') : samo(den[x.z]) ? L('Проверяет себя', 'Checking own work') : den[x.z].t;
      if (o.lastChild.textContent !== t) o.lastChild.textContent = t;
      o.classList.toggle('on', !!on); o.classList.toggle('pch', !!pech);
      const s = o.offsetWidth, h = o.offsetHeight, l = Math.max(8, Math.min(w - s - 8, a - s / 2)), v = Math.max(8, Math.min(vys - h - 8, b - h));
      // подписи не ложатся друг на друга: уступает та, что дальше от дела
      const tesno = mesto.some(([q, e, r, g]) => l < q + r && l + s > q && v < e + g && v + h > e); o.style.visibility = tesno ? 'hidden' : ''; if (!tesno) mesto.push([l, v, s, h]);
      o.style.transform = `translate(${l.toFixed(1)}px,${v.toFixed(1)}px)`;
    }
  });
  S.den(den);
  const nadpis = () => { pz.textContent = S.idet() ? L('Пауза', 'Pause') : L('Продолжить', 'Play'); }; pz.onclick = () => { S.idet(!S.idet()); nadpis(); }; nadpis(); pz.hidden = !dni.length && !spokoino;
  const vid = () => { if (kto) vybor(null); S.sbros(); }; $('#vid').onclick = vid;
  $('#sc').onkeydown = e => {
    const x = {ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
    if (x && S.svobodno()) S.dvinut(x[0] * 60, x[1] * 60); else if (x && x[0]) S.povernut(-x[0] * .08); else if (e.key === '+' || e.key === '=') S.blizhe(1.25); else if (e.key === '-') S.blizhe(.8); else if (e.key === 'Escape') return vid(); else return;
    e.preventDefault();
  };
}

/* Вход */
const CHUZHOY = L('Этот аккаунт не подходит. Редакция открывается только владельцу сайта.', 'This account has no access. The newsroom opens only for the site owner.');
async function nachalo() {
  if (!cfg.projectId) return sost(L('Вход ещё не подключён.', 'Sign-in is not connected yet.'));
  const F = await import('../lib/firebase-auth.js');
  const auth = F.initializeAuth(F.initializeApp(cfg), {persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence], popupRedirectResolver: F.browserPopupRedirectResolver});
  auth.languageCode = L('ru', 'en');
  const vy = $('#voyti'); let otkryto = false;
  const otkryt = async u => {
    if (otkryto) return; otkryto = true; vy.hidden = true; sost(L('Проверяю доступ…', 'Checking access…'));
    try {
      const k = await klyuch(await u.getIdToken());
      let z = null, beda = ''; try { z = await zhurnaly(k.jwk); } catch { beda = L('Журналы зашифрованы другим ключом. Их нужно собрать заново.', 'The journals were sealed with another key and need to be rebuilt.'); }
      if (!z) $('#soob').textContent = beda || L('Ключ на месте. Журналы появятся после следующей публикации.', 'The key is in place. Journals will appear after the next release.');
      await pokazat(z);
    } catch (e) {
      otkryto = false; vy.hidden = false; document.body.classList.remove('vnutri'); $('#nr').hidden = true; $('#vhod').hidden = false;
      if (e.message === 'chuzhoy') { await F.deleteUser(u).catch(() => F.signOut(auth)); sost(CHUZHOY); } // чужую учётную запись не храним
      else { console.error(e); sost(/429/.test(e.message) ? L('Исчерпан дневной лимит Firebase. Он обнулится около полудня по Дубаю.', 'The daily Firebase limit is used up. It resets around noon Dubai time.') : L('Не получилось открыть редакцию. Проверьте связь и нажмите ещё раз.', 'The newsroom did not open. Check your connection and try again.')); }
    }
  };
  vy.onclick = async () => {
    if (auth.currentUser) return otkryt(auth.currentUser);
    sost('');
    const p = new F.GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'});
    try { otkryt((await F.signInWithPopup(auth, p)).user); } catch (e) {
      sost({'auth/popup-blocked': L('Браузер не открыл окно входа. Разрешите всплывающие окна для этого сайта.', 'The browser blocked the sign-in window. Allow pop-ups for this site.'),
        'auth/popup-closed-by-user': L('Окно входа закрыто. Можно нажать ещё раз.', 'The sign-in window was closed. You can try again.'), 'auth/cancelled-popup-request': '', 'auth/admin-restricted-operation': CHUZHOY,
        'auth/unauthorized-domain': L('Этот домен не добавлен в настройках Firebase.', 'This domain is not listed in the Firebase settings.')}[e.code] ?? L('Войти не получилось. Проверьте связь и нажмите ещё раз.', 'Sign-in failed. Check your connection and try again.'));
    }
  };
  $('#vyiti').onclick = async () => { await F.signOut(auth); location.reload(); };
  F.onAuthStateChanged(auth, u => { if (u) otkryt(u); else if (!otkryto) { vy.hidden = false; if (!$('#sost').dataset.bylo) { sost(''); $('#sost').dataset.bylo = 1; } } });
}
nachalo().catch(e => { console.error(e); sost(L('Страница не загрузилась. Обновите её.', 'The page did not load. Refresh it.')); });
