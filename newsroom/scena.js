// 3D-редакция: комната, десять сотрудников и показ записей журнала за день.
// Комната и люди сделаны в Blender, свет комнаты впечатан в komnata-*.webp. Позы и движения здесь.
import * as T from '../lib/three.js';

// Места те же, что в Blender: x вправо вдоль окон, y вглубь, поворот в градусах. put: путь к столу контролёра.
const SEVER = [6.05, 5.35, 180], YUG = [6.1, 3.32, 0];
export const LYUDI = {
  redaktor: {x: 1.95, y: 7, r: -14, sid: 1, put: [[2.75, 6.6], [4.3, 5.9]], stol: SEVER},
  dizainer: {x: 4.95, y: 7, r: -22, sid: 1, put: [[5.75, 6.5]], stol: SEVER},
  analitik: {x: 8.2, y: 7, r: -18, sid: 1, put: [[7.4, 6.5]], stol: SEVER},
  avtor: {x: 2.5, y: 2.34, r: -160, sid: 1, put: [[3.3, 2.75], [4.7, 3.1]], stol: YUG},
  kontroler: {x: 5.5, y: 4.35, r: -90},
  issledovatel: {x: 1.1, y: 5.35, r: 60, put: [[3, 5.3]], stol: SEVER},
  testirovshchik: {x: 8.95, y: 4.5, r: -90, put: [[8.1, 3.6]], stol: YUG},
  hudozhnik: {x: 8.2, y: 1.2, r: -52, put: [[7.2, 2.5]], stol: YUG},
  konsultant: {x: 5.2, y: 1.35, r: -135, sid: 1, hz: .47, put: [[5.75, 2.2]], stol: YUG},
  koordinator: {x: .98, y: 2.45, r: 45, put: [[2.1, 3.7], [4.4, 3.4]], stol: YUG},
};
const SUSTAVY = ['hips', 'spine', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];
const d = Math.PI / 180, sin = Math.sin, {max, min, abs} = Math;
const plavno = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
// всплеск от a до b с мягкими краями по .5 с
const okno = (t, a, b, k = .5) => plavno((t - a) / k) * (1 - plavno((t - b) / k));

/* Позы. Углы в градусах, оси как в Blender: x вперёд и вверх, z в сторону. */
const SID = hz => ({hz: hz || .55, legL: [88, 0, -4], legR: [88, 0, 4], shinL: [-84], shinR: [-84]});
const STOIT = t => ({spine: [-1 + sin(t * .9)], head: [-3 + sin(t * .5) * 2, 0, sin(t * .33) * 7], armL: [4, 4], armR: [4, -4], foreL: [14], foreR: [14]});
const smes = (a, b, k) => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const o = {hz: (a.hz || .76) + ((b.hz || .76) - (a.hz || .76)) * k};
  for (const j of SUSTAVY) {
    const p = a[j] || [], q = b[j] || [];
    o[j] = [0, 1, 2].map(i => (p[i] || 0) + ((q[i] || 0) - (p[i] || 0)) * k);
  }
  return o;
};
const pechat = (t, k, po = 0) => {
  const rabota = sin(t * .37 + k) > -.7, y = (n, v) => rabota ? sin(t * v + k) * 3.2 : 0;
  return {...SID(), spine: [-6 + sin(t * .7 + k), 0, sin(t * .43 + k) * 2], head: [-3 + sin(t * .5 + k) * 3, 0, po + sin(t * .31 + k) * 8],
    armL: [33, 0, -6], armR: [33, 0, 6], foreL: [52 + y(0, 11), 0, 14], foreR: [52 + y(1, 13), 0, -14]};
};
const dumaet = (t, k) => ({...SID(), spine: [-3 + sin(t * .6 + k)], head: [-5, 0, -8 + sin(t * .4 + k) * 9], armL: [30, 0, -12], foreL: [64, 0, 26], armR: [46, 0, 20], foreR: [112 + sin(t * 1.3) * 3, 0, 8]});
const pyot = (t, k) => {
  const g = okno((t + k * 3) % 7, 2, 4, .8);
  return {...SID(), spine: [2 + g * 3], head: [-2 + g * 9, 0, sin(t * .3 + k) * 14 * (1 - g)], armL: [26, 0, -4], foreL: [44, 0, 20], armR: [28 + g * 30, 0, 6 + g * 12], foreR: [66 + g * 46, 0, 6 + g * 6]};
};
const tyanetsya = (t, k) => ({...SID(), spine: [9 + sin(t * 1.4 + k) * 2], head: [10], armL: [160, 14, 0], armR: [160, -14, 0], foreL: [22], foreR: [22]});
const nesyot = {armR: [24, 0, -4], foreR: [68, 0, 20]};
const shag = (t, papka) => {
  const f = t * 7.4, s = sin(f);
  return {hz: .75 + abs(sin(f + 1.57)) * .02, spine: [-4, 0, 4 * s], legL: [26 * s], legR: [-26 * s], shinL: [-(8 + 24 * max(0, sin(f - 1.9)))], shinR: [-(8 + 24 * max(0, -sin(f - 1.9)))],
    armL: [-22 * s], foreL: [20], ...(papka ? nesyot : {armR: [22 * s], foreR: [20]})};
};
const otdayot = (t, papka) => ({...STOIT(t), spine: [-8], head: [-8], ...(papka ? {armR: [54, 0, 4], foreR: [34, 0, 4]} : {})});

/* Что делает каждый: rabota и otdyh по времени */
const DELA = {
  redaktor: {rabota: t => smes(pechat(t, 0), dumaet(t, 1), okno(t % 11, 7, 9.5)), otdyh: t => smes(pechat(t * .6, 0), pyot(t, 1), okno(t % 17, 6, 12, .9)), kruzhka: 1},
  dizainer: {rabota: t => smes(pechat(t, 2, -8), {...pechat(t, 2, -4), spine: [-16], head: [6]}, okno(t % 9, 5, 7.5)), otdyh: t => smes(pechat(t * .7, 2, -8), tyanetsya(t, 2), okno(t % 23, 12, 15, .8))},
  analitik: {rabota: t => pechat(t, 5), otdyh: t => smes(pyot(t, 2), dumaet(t, 2), okno(t % 19, 10, 16, .9)), kruzhka: 1},
  avtor: {rabota: t => smes(pechat(t, 4, -4), dumaet(t, 4), okno(t % 10, 5.5, 8)), otdyh: t => smes(dumaet(t, 4), pechat(t, 4), okno(t % 14, 3, 9, .8))},
  kontroler: {
    rabota: t => ({spine: [-8 + sin(t * .8)], head: [-12 + sin(t * .5) * 2, 0, -8 + sin(t * .6) * 9], armL: [34, 0, -10], foreL: [60, 0, 22], armR: [56 + sin(t * 1.1) * 5, 0, 2 + sin(t * .7) * 10], foreR: [46, 0, 4], legL: [0, 2], legR: [0, -2]}),
    otdyh: t => ({spine: [-5 + sin(t * .7)], head: [-9 + sin(t * .4) * 3, 0, sin(t * .27) * 16], armL: [34, 0, -10], foreL: [60, 0, 22], armR: [48 + sin(t * .7) * 3, 0, 4], foreR: [52, 0, 6], legL: [0, 2], legR: [0, -2]})},
  issledovatel: {
    rabota: t => smes({...STOIT(t), spine: [-3], head: [6, 0, sin(t * .7) * 14], armR: [112 + sin(t * 1.2) * 14, 0, sin(t * .8) * 16], foreR: [18]}, {...STOIT(t), head: [-16], armL: [34, 0, -12], foreL: [66, 0, 20], armR: [34, 0, 12], foreR: [66 + sin(t * 3) * 4, 0, -20]}, okno(t % 8, 4, 7.2)),
    otdyh: t => ({...STOIT(t), head: [4 + sin(t * .4) * 5, 0, sin(t * .5) * 22], armR: [40, 0, 18], foreR: [108, 0, 8]})},
  testirovshchik: {
    rabota: t => ({spine: [-13 + sin(t * .6) * 2], head: [-8, 0, 12 + sin(t * .7) * 16], armL: [42 + sin(t * 2.1) * 7, 0, -8], foreL: [40, 0, 12], armR: [46 + sin(t * 2.6 + 1) * 8, 0, sin(t * .9) * 14], foreR: [36, 0, -8], legL: [0, 2], legR: [0, -2]}),
    otdyh: t => ({...STOIT(t), spine: [-1, sin(t * 3.1) * 2], head: [-4 + sin(t * 6.2) * 4, 0, 6], armR: [62, 0, 2], foreR: [126, 0, -14]})},
  hudozhnik: {
    rabota: t => ({...STOIT(t), spine: [-6, 0, sin(t * .5) * 4], head: [-2, sin(t * .5) * 6, 0], armL: [30, 0, -8], foreL: [60, 0, 20], armR: [74 + sin(t * 1.9) * 12, 0, sin(t * 1.3) * 12], foreR: [20 + sin(t * 2.3) * 8]}),
    otdyh: t => ({...STOIT(t), head: [0, sin(t * .35) * 9, sin(t * .3) * 6], armL: [28, 0, -14], foreL: [84, 0, 34], armR: [36, 0, 14], foreR: [104, 0, 6]})},
  konsultant: {
    rabota: t => ({...SID(.47), spine: [-2], head: [-16, 0, sin(t * .5) * 8], armL: [24, 0, -2], foreL: [76, 0, 15], armR: [24 + okno(t % 6, 3, 3.6, .4) * 12, 0, 2], foreR: [76, 0, -15]}),
    otdyh: t => ({...SID(.47), spine: [6 + sin(t * .7)], head: [-15 + sin(t * .4) * 2, 0, sin(t * .45) * 7], armL: [18, 0, -2], foreL: [80, 0, 15], armR: [18 + okno(t % 13, 8, 8.7, .4) * 14, 0, 2], foreR: [80, 0, -15]})},
  koordinator: {
    rabota: t => ({...STOIT(t), head: [4, 0, sin(t * .5) * 12], armL: [30, 0, -8], foreL: [78, 0, 22], armR: [92 + sin(t * .9) * 12, 0, 6 + sin(t * .6) * 16], foreR: [12]}),
    otdyh: t => smes({...STOIT(t), head: [-14, 0, 4], armL: [32, 0, -8], foreL: [76, 0, 24], armR: [34 + sin(t * 2.4) * 3, 0, 14], foreR: [62, 0, 22]}, {...STOIT(t), head: [5, 0, sin(t * .6) * 14], armL: [30, 0, -8], foreL: [78, 0, 22], armR: [88 + sin(t) * 8, 0, 8], foreR: [14]}, okno(t % 12, 6, 10, .8))},
};
const V_RUKE = {kontroler: ['lupa', 'R'], hudozhnik: ['kist', 'R'], koordinator: ['planshet', 'L'], konsultant: ['kniga', 'spine']};

/* Показ дня: записи журнала превращаются в шаги. Кто нёс работу контролёру, журнал не пишет,
   поэтому проверка относится к ближайшей следующей записи другой роли. */
export const samo = z => z.role === 'kontroler' && /самопровер/i.test(z.i || '');
export function shagi(vse) {
  const out = [], zhdut = [], glavnye = ['avtor', 'redaktor', 'dizainer'];
  // самопроверку контролёр не делал, хотя она лежит в его журнале: её показывает тот, чья запись рядом, за своим столом
  const svoy = i => (vse.slice(i).find(z => z.role !== 'kontroler' && z.min - vse[i].min <= 10) || vse.slice(0, i).reverse().find(z => z.role !== 'kontroler') || {role: 'koordinator'}).role;
  const zapisi = vse.map((z, i) => samo(z) ? {...z, role: svoy(i)} : z);
  for (let i = 0; i < zapisi.length; i++) {
    const z = zapisi[i];
    if (z.role === 'kontroler') { zhdut.push(i); continue; }
    // записи той же минуты и двух следующих: выбираем, кому принадлежат проверки
    const ryadom = [i];
    while (zapisi[ryadom.at(-1) + 1] && zapisi[ryadom.at(-1) + 1].role !== 'kontroler' && zapisi[ryadom.at(-1) + 1].min - z.min <= 2) ryadom.push(ryadom.at(-1) + 1);
    const hoz = zhdut.length ? ryadom.slice().sort((a, b) => (glavnye.indexOf(zapisi[a].role) + 9) % 9 - (glavnye.indexOf(zapisi[b].role) + 9) % 9)[0] : -1;
    for (const n of ryadom) {
      if (n !== hoz) { out.push({kto: zapisi[n].role, chto: 'rabota', z: n, s: 7}); continue; }
      const r = zapisi[n].role;
      for (const p of zhdut.splice(0)) out.push({kto: r, chto: 'rabota', z: n, s: 4}, {kto: r, chto: 'neset', z: p}, {kto: 'kontroler', chto: 'proverka', z: p, s: 6.5, gost: r}, {kto: r, chto: 'nazad', z: p});
      out.push({kto: r, chto: 'rabota', z: n, s: 6});
    }
    i = ryadom.at(-1);
  }
  for (const p of zhdut) out.push({kto: 'kontroler', chto: 'proverka', z: p, s: 6.5});
  return out;
}

const gruz = (loader, url, hod) => new Promise((ok, no) => loader.load(url, ok, hod, no));

export async function scena(box, {spokoino = false, hod = () => {}, nazhal = () => {}, shagNachat = () => {}} = {}) {
  const r = new T.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance'});
  r.setPixelRatio(min(devicePixelRatio, 2));
  r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const melko = min(innerWidth, innerHeight) < 700 || r.capabilities.maxTextureSize < 4096;
  const baza = new URL('.', import.meta.url).href, gl = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
  const [g, svet] = await Promise.all([gruz(gl, baza + 'komnata.glb', e => hod(e.loaded)), gruz(new T.TextureLoader(), baza + (melko ? 'komnata-2k.webp' : 'komnata-4k.webp'))]);
  box.prepend(r.domElement);
  svet.flipY = false; svet.colorSpace = T.SRGBColorSpace; svet.anisotropy = 8;
  const s = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 80);
  s.add(new T.HemisphereLight('#eef4ff', '#9fb0c8', 2.15));
  const sun = new T.DirectionalLight('#fff1e0', 1.75);
  sun.position.set(13.5, 13.5, 4.2); sun.target.position.set(5.4, 0, -4.3); sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34});
  sun.shadow.mapSize.set(melko ? 1024 : 2048, melko ? 1024 : 2048); sun.shadow.radius = 5; s.add(sun, sun.target);
  const pol = new T.Mesh(new T.PlaneGeometry(11, 8.4), new T.ShadowMaterial({opacity: .3, color: '#16294a'}));
  pol.rotation.x = -Math.PI / 2; pol.position.set(5.5, .024, -4.2); pol.receiveShadow = true; s.add(pol);

  g.scene.updateMatrixWorld(true);
  const kart = [], tkan = new T.MeshStandardMaterial({vertexColors: true, roughness: .8}), sborka = {value: spokoino ? 1 : 0};
  const float = m => { // убрать сжатие координат
    const q = m.geometry.clone();
    for (const n of Object.keys(q.attributes)) {
      const a = q.attributes[n];
      if (!['position', 'normal', 'color', 'uv'].includes(n)) { q.deleteAttribute(n); continue; }
      const k = n === 'color' ? 3 : a.itemSize, f = new Float32Array(a.count * k);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) f[i * k + c] = a.getComponent(i, c);
      q.setAttribute(n, new T.BufferAttribute(f, k));
    }
    return q;
  };
  // комната собирается из своих треугольников
  let komnata = g.scene.getObjectByName('room');
  if (!komnata.isMesh) komnata.traverse(o => { if (o.isMesh) komnata = o; });
  {
    const q = float(komnata).applyMatrix4(komnata.matrixWorld).toNonIndexed(), p = q.attributes.position, c = new Float32Array(p.count * 3), v = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, h = [Math.random(), Math.random() - .5, Math.random() * .8, Math.random() - .5];
      for (let j = 0; j < 3; j++) { c.set([x, y, z], (i + j) * 3); v.set(h, (i + j) * 4); }
    }
    q.setAttribute('aC', new T.BufferAttribute(c, 3)); q.setAttribute('aV', new T.BufferAttribute(v, 4));
    const m = new T.MeshBasicMaterial({map: svet, side: T.DoubleSide});
    m.onBeforeCompile = sh => {
      sh.uniforms.uS = sborka;
      sh.vertexShader = 'attribute vec3 aC;attribute vec4 aV;uniform float uS;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float k=clamp(uS*1.7-aV.x*.7,0.,1.);k=k*k*(3.-2.*k);
        transformed=aC+(transformed-aC)*k+aV.yzw*(1.-k)*vec3(9.,7.,9.);`);
    };
    const o = new T.Mesh(q, m); o.frustumCulled = false; s.add(o);
  }
  const veshch = {};
  g.scene.traverse(o => {
    if (o.name.startsWith('prop_')) veshch[o.name.slice(5)] = o;
    if (o.isMesh && (o.material.map || o.material.emissiveMap) && o !== komnata) {
      const t = o.material.emissiveMap || o.material.map; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
      o.material = new T.MeshBasicMaterial({map: t, side: T.DoubleSide}); kart.push(o);
    }
  });
  for (const k in veshch) { veshch[k].position.set(0, 0, 0); veshch[k].traverse(o => { if (o.isMesh && !o.material.map) o.material = tkan; }); }
  komnata.visible = false;

  // люди: части каждого сливаются в одну сетку на шарнирах
  const P = {}, e = new T.Euler(0, 0, 0, 'ZYX'), q0 = new T.Quaternion(), M = new T.Matrix4();
  const pyatno = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(18,32,60,.5)'); gr.addColorStop(1, 'rgba(18,32,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  for (const k in LYUDI) {
    const L = LYUDI[k], root = g.scene.getObjectByName(k), J = {}, geos = [], ubrat = [];
    for (const n of SUSTAVY) J[n] = g.scene.getObjectByName(k + '_' + n);
    root.traverse(o => {
      if (!o.isMesh) return;
      let j = o.parent; while (j && !SUSTAVY.some(n => J[n] === j)) j = j.parent;
      const n = SUSTAVY.findIndex(x => J[x] === j), q = float(o);
      q.deleteAttribute('uv'); q.applyMatrix4(M.copy(j.matrixWorld).invert().multiply(o.matrixWorld));
      const c = q.attributes.position.count, si = new Uint16Array(c * 4), sw = new Float32Array(c * 4);
      for (let i = 0; i < c; i++) { si[i * 4] = n; sw[i * 4] = 1; }
      q.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
      geos.push(q); ubrat.push(o);
    });
    for (const o of ubrat) o.removeFromParent();
    const m = new T.SkinnedMesh(T.mergeGeometries(geos), tkan);
    m.bindMode = 'detached'; m.bind(new T.Skeleton(SUSTAVY.map(n => J[n]), SUSTAVY.map(() => new T.Matrix4())), new T.Matrix4());
    m.castShadow = true; m.frustumCulled = false; s.add(m);
    const ten = new T.Mesh(new T.PlaneGeometry(.95, .95), new T.MeshBasicMaterial({map: pyatno, transparent: true, depthWrite: false})); ten.rotation.x = -Math.PI / 2; s.add(ten);
    const p = P[k] = {k, root, J, m, ten, x: L.x, y: L.y, rz: L.r, poza: null, lampa: g.scene.getObjectByName('lampa_' + k + '_l') || g.scene.getObjectByName('lampa_' + k), rezh: 'otdyh', s: 0, faza: k.length * 1.7};
    if (p.lampa) { p.lampa = p.lampa.isMesh ? p.lampa : p.lampa.children[0]; p.lampa.material = new T.MeshBasicMaterial({color: '#4b4640'}); }
    const dat = (chto, kuda, pos, rot) => { const c = veshch[chto].clone(); J[kuda].add(c); c.position.set(pos[0], pos[2], -pos[1]); ugol(c, rot); return c; };
    p.papka = dat('papka', 'handR', [-.02, .05, .02], [8, 0, 90]); p.papka.visible = false;
    if (DELA[k].kruzhka) p.kruzhka = dat('kruzhka', 'handR', [0, .05, -.03], [-95]);
    if (k === 'kontroler') { p.lupa = dat('lupa', 'handR', [0, .02, -.05], [62]); p.shtamp = dat('shtamp', 'handR', [0, .02, -.05], [-95]); p.shtamp.visible = false; }
    if (k === 'hudozhnik') dat('kist', 'handR', [0, .02, -.04], [20]);
    if (k === 'koordinator') dat('planshet', 'handL', [.05, .06, 0], [-35, 0, -20]);
    if (k === 'konsultant') p.kniga = dat('kniga', 'spine', [0, .33, .17], [-58]);
  }
  for (const k in veshch) veshch[k].visible = false;
  for (const n in P) { P[n].root.traverse(o => { if (o.name.startsWith('prop_')) o.visible = o !== P[n].papka && o !== P[n].shtamp; }); }
  s.add(g.scene);

  function ugol(o, [x = 0, y = 0, z = 0] = []) { e.set(x * d, y * d, z * d); q0.setFromEuler(e); o.quaternion.set(q0.x, q0.z, -q0.y, q0.w); }
  function odet(p, poza) { for (const n of SUSTAVY) if (n !== 'hips') ugol(p.J[n], poza[n]); p.J.hips.position.y = poza.hz || .76; p.root.position.set(p.x, 0, -p.y); p.root.rotation.set(0, p.rz * d, 0); p.ten.position.set(p.x, .026, -p.y); }

  /* Показ */
  let plan = [], n = 0, ts = 0, vremya = 0, idet = !spokoino, izbran = null, ugolSceny = 0, pribl = 1, bylo = 0, zhiv = true;
  const centr = new T.Vector3(5.5, 1.15, -4.2), cel = centr.clone(), vid = {w: 1};
  const dlina = L => { const t = [[L.x, L.y], ...L.put, L.stol]; let a = 0; for (let i = 1; i < t.length; i++) a += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); return a; };
  const V = 1.55, dolgo = x => x.s || dlina(LYUDI[x.kto]) / V + (x.chto === 'neset' ? 1.5 : 1.3);
  const naPuti = (L, a, nazad) => {
    let t = [[L.x, L.y], ...L.put, L.stol]; if (nazad) t = t.slice().reverse();
    for (let i = 1; i < t.length; i++) { const l = Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); if (a <= l || i === t.length - 1) { const k = min(1, a / l); return {x: t[i - 1][0] + (t[i][0] - t[i - 1][0]) * k, y: t[i - 1][1] + (t[i][1] - t[i - 1][1]) * k, r: Math.atan2(-(t[i][0] - t[i - 1][0]), t[i][1] - t[i - 1][1]) / d}; } a -= l; }
  };
  const povorot = (a, b, k) => a + (((b - a) % 360 + 540) % 360 - 180) * k;
  function chelovek(p, t, dt) {
    const L = LYUDI[p.k], x = plan[n], D = DELA[p.k], v = t + p.faza; let c, rz = L.r, px = L.x, py = L.y, papka = false, skoro = 6;
    const moy = x && (x.kto === p.k || x.gost === p.k);
    c = moy && x.kto === p.k && x.chto === 'rabota' ? D.rabota(v) : D.otdyh(v);
    if (moy && (x.chto === 'neset' || x.chto === 'nazad')) {
      const A = dlina(L), vst = L.sid ? .8 : .2, a = (ts - (x.chto === 'neset' ? vst : .1)) * V, w = naPuti(L, max(0, min(A, a)), x.chto === 'nazad');
      px = w.x; py = w.y; rz = w.r; papka = x.chto === 'neset'; skoro = 9;
      if (a <= 0 && x.chto === 'neset') { c = {...STOIT(v), ...(papka ? nesyot : {})}; rz = povorot(L.r, w.r, plavno(ts / vst)); }
      else if (a >= A) { c = x.chto === 'neset' ? otdayot(v, true) : D.otdyh(v); rz = x.chto === 'neset' ? L.stol[2] : L.r; }
      else c = shag(t, papka);
    } else if (moy && x.gost === p.k) { px = L.stol[0]; py = L.stol[1]; rz = L.stol[2]; papka = ts < .9; c = papka ? otdayot(v, true) : STOIT(v); }
    if (p.k === 'kontroler' && x && x.chto === 'proverka') {
      const bit = x.s - 1.9, u = okno(ts, bit, bit + .55, .18); c = smes(D.rabota(v), {spine: [-14], head: [-14], armL: [34, 0, -10], foreL: [60, 0, 22], armR: [64 - u * 26, 0, 0], foreR: [40 + 18 * (1 - u), 0, 4]}, okno(ts, bit - .7, bit + 1.1, .3));
      if (x.gost) c = smes(c, {...c, head: [4, 0, x.gost && LYUDI[x.gost].stol === SEVER ? 42 : -42]}, okno(ts, 0, 1, .3) + okno(ts, x.s - .7, x.s + 1, .3));
      p.shtamp.visible = ts > bit - .5 && ts < bit + 1.2; p.lupa.visible = !p.shtamp.visible;
    } else if (p.shtamp) { p.shtamp.visible = false; p.lupa.visible = true; }
    // переходы между позами сглаживаются сами
    const k = p.poza && !srazu ? 1 - Math.exp(-dt * skoro) : 1, kp = moy && !srazu && (x.chto === 'neset' || x.chto === 'nazad') ? 1 - Math.exp(-dt * 16) : k; p.poza = smes(p.poza || c, c, k);
    p.x += (px - p.x) * kp; p.y += (py - p.y) * kp; p.rz = povorot(p.rz, rz, k);
    p.papka.visible = papka; if (p.kruzhka) p.kruzhka.visible = !moy && p.poza.foreR[0] > 60; if (p.kniga) p.kniga.visible = !(moy && x.chto !== 'rabota');
    const gorit = moy && x.kto === p.k; p.lampa && p.lampa.material.color.set(gorit ? '#F07A35' : '#4b4640');
    odet(p, p.poza);
  }
  const v3 = new T.Vector3(), SKLON = .52; // синус наклона камеры: во столько раз пол сжат по вертикали
  let svob = null; // куда смотрит камера, когда комнату сдвинули или приблизили руками
  const uzko = () => box.clientWidth < 700, vseVys = () => max(14.6 / (box.clientWidth / box.clientHeight), 10.9);
  const otcepit = () => { if (!svob) { svob = cel.clone(); pribl = vseVys() / vid.h; } };
  // сдвиг на столько-то пикселей экрана: точка пола остаётся под пальцем
  const sdvig = (dx, dy, m) => {
    const c = Math.cos(ugolSceny), q = sin(ugolSceny), fx = -(c + q) / Math.SQRT2, fz = -(c - q) / Math.SQRT2;
    svob.x = max(-.5, min(11.5, svob.x + (fz * dx + fx * dy / SKLON) * m)); svob.z = max(-8.9, min(.5, svob.z + (-fx * dx + fz * dy / SKLON) * m));
  };
  const masshtab = (k, x, y) => { // приближение к точке под курсором
    otcepit(); const b = box.getBoundingClientRect(), v = vseVys() / b.height, bylo = v / pribl; pribl = max(.9, min(5, pribl * k));
    const m = bylo - v / pribl; sdvig(-(x - b.left - b.width / 2), -(y - b.top - b.height / 2), m);
    if (pribl < 1.04 && !uzko()) { svob = null; pribl = 1; }
    zovi();
  };
  function kamera(dt) {
    const a = box.clientWidth / box.clientHeight, x = plan[n], kogo = svob ? null : izbran || (uzko() && x ? x.kto : null);
    let nado = vseVys(), kuda = svob || centr;
    if (kogo) { nado = izbran && !uzko() ? 6.4 : max(5.6 / a, 5.2); kuda = v3.set(P[kogo].x, .95, -P[kogo].y); }
    const k = spokoino && !idet ? 1 : 1 - Math.exp(-dt * (svob ? 14 : 2.6)); cel.lerp(kuda, k); vid.h = vid.h ? vid.h + (nado / pribl - vid.h) * k : nado / pribl;
    cam.top = vid.h / 2; cam.bottom = -vid.h / 2; cam.right = vid.h * a / 2; cam.left = -cam.right; cam.updateProjectionMatrix();
    const c = Math.cos(ugolSceny), q = sin(ugolSceny), vx = c + q, vz = c - q; cam.position.set(cel.x + vx * 20, cel.y + .86 * 20, cel.z + vz * 20); cam.lookAt(cel);
  }
  const tochka = (k, vys = .48) => { P[k].J.head.getWorldPosition(v3); v3.y += vys; v3.project(cam); return [(v3.x + 1) / 2 * box.clientWidth, (1 - v3.y) / 2 * box.clientHeight]; };
  let narisoval = () => {}, srazu = false, nuzhen = 90;
  // dt: время показа, на паузе ноль; dk: настоящее время, им живут сборка комнаты и камера
  function kadr(dt, dk = dt) {
    vremya += dt; if (sborka.value < 1) sborka.value = min(1, sborka.value + dk / 1.9);
    const gotovo = sborka.value > .86; for (const o of kart) if (!o.name.startsWith('x')) o.visible = gotovo || spokoino;
    for (const k in P) { P[k].m.visible = P[k].ten.visible = gotovo; if (P[k].lampa) P[k].lampa.visible = gotovo; }
    if (!gotovo) for (const k in P) P[k].root.visible = false; else for (const k in P) P[k].root.visible = true;
    if (plan.length && gotovo && idet) { ts += dt; if (ts > dolgo(plan[n])) { n = (n + 1) % plan.length; ts = 0; shagNachat(n, plan[n]); } }
    for (const k in P) chelovek(P[k], vremya, dt);
    srazu = false; kamera(dk); r.render(s, cam); narisoval(tochka, plan[n], ts, gotovo);
  }
  function cikl(now) { if (!zhiv) return; requestAnimationFrame(cikl); const dt = min(.05, (now - bylo) / 1000 || 0); bylo = now; if (!idet && !nuzhen && sborka.value === 1) return; nuzhen = max(0, nuzhen - 1); kadr(idet ? dt : 0, dt); }
  const zovi = () => { nuzhen = 90; };
  // на паузе сразу ставит людей в середину шага
  const naPauze = () => { if (!idet) { srazu = true; ts = plan.length && plan[n].chto === 'proverka' ? plan[n].s - 1.2 : 1.5; } zovi(); };
  const razmer = () => { r.setSize(box.clientWidth, box.clientHeight, false); vid.h = 0; zovi(); }; new ResizeObserver(razmer).observe(box); razmer();

  /* Мышь и пальцы. Комната целиком: тянуть значит поворачивать. Приближена или на телефоне: таскать.
     Правая кнопка или Shift поворачивают всегда, два пальца приближают и сдвигают. */
  const pal = new Map(); let nach = null, put = 0;
  const centrPal = () => { const a = [...pal.values()], m = a.reduce((s, p) => [s[0] + p[0] / a.length, s[1] + p[1] / a.length], [0, 0]); return [...m, a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0]; };
  box.addEventListener('pointerdown', ev => { if (ev.target.closest('button:not(.tg)')) { put = 0; return; } pal.set(ev.pointerId, [ev.clientX, ev.clientY]); nach = {t: centrPal(), krutit: ev.button === 2 || ev.shiftKey || (!svob && !izbran && !uzko())}; if (pal.size === 1) put = 0; });
  addEventListener('pointermove', ev => {
    if (!pal.has(ev.pointerId) || !nach) return; pal.set(ev.pointerId, [ev.clientX, ev.clientY]);
    const t = centrPal(), [x, y, r] = nach.t, dx = t[0] - x, dy = t[1] - y; put += Math.hypot(dx, dy); nach.t = t; if (put < 5 && pal.size < 2) return;
    if (pal.size < 2 && nach.krutit) ugolSceny = max(-.4, min(.4, ugolSceny - dx * .003));
    else { otcepit(); sdvig(dx, dy, vid.h / box.clientHeight); cel.copy(svob); if (r && t[2]) masshtab(t[2] / r, t[0], t[1]); }
    zovi();
  });
  const vse = ev => {
    if (!pal.delete(ev.pointerId)) return;
    if (pal.size) { nach.t = centrPal(); return; }
    if (ev.type !== 'pointerup' || ev.button === 2 || put > 6 || ev.target.closest?.('.tg')) return;
    const b = box.getBoundingClientRect(); let luch = null, l = 46;
    for (const k in P) { const [x, y] = tochka(k, -.3), q = Math.hypot(x - ev.clientX + b.left, y - ev.clientY + b.top); if (q < l) { l = q; luch = k; } }
    nazhal(luch);
  };
  box.addEventListener('click', ev => { if (put > 6 && ev.detail) { ev.stopPropagation(); ev.preventDefault(); } put = 0; }, true); // сдвиг начали с ярлыка: это не нажатие
  addEventListener('pointerup', vse); addEventListener('pointercancel', vse); box.addEventListener('contextmenu', ev => ev.preventDefault());
  box.addEventListener('wheel', ev => { ev.preventDefault(); masshtab(Math.exp(-ev.deltaY * .0012), ev.clientX, ev.clientY); }, {passive: false});
  requestAnimationFrame(cikl);

  return {
    den(zapisi) { plan = shagi(zapisi); n = 0; ts = 0; if (plan.length) shagNachat(0, plan[0]); naPauze(); return plan; },
    naZapis(i) { const k = plan.findIndex(x => x.z === i && (x.chto === 'proverka' || x.chto === 'rabota')); if (k >= 0) { n = k; ts = 0; shagNachat(n, plan[n]); naPauze(); } },
    idet(v) { if (v !== undefined) { idet = v; zovi(); } return idet; },
    vybrat(k) { izbran = k; svob = null; pribl = 1; zovi(); },
    sbros() { izbran = svob = null; pribl = 1; ugolSceny = 0; zovi(); },
    svobodno: () => !!svob,
    sdvinuto: () => !!svob || !!izbran || abs(ugolSceny) > .02,
    dvinut(dx, dy) { otcepit(); sdvig(dx, dy, vid.h / box.clientHeight); zovi(); },
    blizhe(k) { const b = box.getBoundingClientRect(); masshtab(k, b.left + b.width / 2, b.top + b.height / 2); },
    povernut(x) { ugolSceny = max(-.4, min(.4, ugolSceny + x)); zovi(); },
    risuet(f) { narisoval = f; }, info: r.info,
    dlyaProverki(t, shagi = 60) { idet = true; for (let i = 0; i < shagi; i++) kadr(t / shagi); idet = false; },
  };
}
