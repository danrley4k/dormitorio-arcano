'use strict';
// ---------- Mundo: campus, dormitórios, movimento livre com analógico ----------
const TS = 16;
const SPEED = 62;                 // px/s
const ZOOMS = [4.7, 4, 3, 2];          // escala por tamanho de tela (menor = câmera mais longe)
const FEET_OFF = 12;              // pés dentro do tile (de cima para baixo)

const World = {
  active: false, locked: false, canvas: null, ctx: null, stage: null,
  map: null, mapCv: {}, zi: 1, s: 3, vw: 0, vh: 0,
  me: { px: 0, py: 0, dir: 'south', dist: 0, moving: false },
  peers: {}, held: [], stick: { x: 0, y: 0, on: false, id: null }, last: 0, t: 0,
  warpCd: 0, onNPC: null, onPeer: null,
};

// ---------- mapa ----------
function tileAt(map, x, y) {
  if (y < 0 || x < 0 || y >= map.rows.length || x >= map.rows[0].length) return map.kind === 'in' ? '#' : 'T';
  return map.rows[y][x];
}
function isSolidCh(map, ch) { return !(map.warps && map.warps[ch]) && (map.kind === 'in' ? SOLID_IN : SOLID_OUT).has(ch); }   // porta nunca é sólida (a letra 'k' também é a sapateira do refeitório)
// perfil de desempenho (toque no FPS para trocar o modo): mede quanto cada parte do desenho custa por quadro
const BUILD = 'v132 · personagens novos dos dormitórios (jaqueta na cor de cada um)';
const P = {
  mode: 0, acc: {}, cnt: {}, last: 0, g: null, frames: 0,
  idx: {}, names: [], fr: [],   // tempo de cada parte no quadro atual (sempre ligado, barato): usado pelo vigia de lag (js/lagwatch.js)
  begin(g) { P.g = g; P.last = performance.now(); P.fr.fill(0); },
  lap(label, nf) {
    if (P.mode < 1) {
      const n0 = performance.now(); let i = P.idx[label]; if (i === undefined) { i = P.idx[label] = P.names.length; P.names.push(label); P.fr.push(0); }
      P.fr[i] += n0 - P.last; P.last = n0; return;
    }
    if (P.mode === 2 && !nf) { try { P.g.getImageData(0, 0, 1, 1); } catch (e) {} }   // força a GPU a terminar o que veio antes: o tempo vai para quem pesou de verdade
    const n = performance.now(), d = n - P.last; P.acc[label] = (P.acc[label] || 0) + d; P.cnt[label] = (P.cnt[label] || 0) + 1; P.last = n;
    if (P.log) { P.log.acc[label] = (P.log.acc[label] || 0) + d; P.log.cnt[label] = (P.log.cnt[label] || 0) + 1; }
    let i = P.idx[label]; if (i === undefined) { i = P.idx[label] = P.names.length; P.names.push(label); P.fr.push(0); } P.fr[i] += d;
  },
};
function hsh(x, y) { return ((x * 73856093) ^ (y * 19349663)) >>> 0; }

const ROOF = { r: ['#b8403a', '#d4635b', '#7e2723'], y: ['#d9a62e', '#f0c653', '#9a741a'], b: ['#3f6fc4', '#6590e0', '#2a4a8c'], g: ['#3f9a55', '#62bd78', '#26663a'], s: ['#7a4fb0', '#9d76d4', '#52307c'] };
const WALL = { m: '#e8cfc0', n: '#f2e6b0', o: '#c9d8f2', q: '#cfe6c9', h: '#d8cfe8' };
const DOORWALL = { 1: 'm', 2: 'n', 3: 'o', 4: 'q', 5: 'h' };

function drawOut(g, map, ch, px, py, tx, ty) {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(px + x, py + y, w, h); };
  const hh = hsh(tx, ty);
  const grass = () => {
    r(0, 0, 16, 16, '#4f9f4f');
    if (hh % 5 === 0) { r(3 + hh % 7, 4, 1, 2, '#62b45c'); r(10, 11, 1, 2, '#62b45c'); }
    if (hh % 7 === 1) { r(6, 9, 2, 1, '#418a43'); r(12, 3, 1, 1, '#418a43'); }
  };
  if (ch === '.') { grass(); return; }
  if (ch === 'p') {
    r(0, 0, 16, 16, '#cdb88e');
    if (hh % 3 === 0) r(2 + hh % 9, 3 + hh % 6, 3, 2, '#b8a276');
    if (hh % 4 === 1) r(9, 11, 2, 2, '#e0cda4');
    const L = tileAt(map, tx - 1, ty), Rr = tileAt(map, tx + 1, ty), U = tileAt(map, tx, ty - 1), D = tileAt(map, tx, ty + 1);
    const edge = c => !(c === 'p' || /[1-6]/.test(c));
    if (edge(L)) r(0, 0, 1, 16, '#a89168');
    if (edge(Rr)) r(15, 0, 1, 16, '#a89168');
    if (edge(U)) r(0, 0, 16, 1, '#a89168');
    if (edge(D)) r(0, 15, 16, 1, '#a89168');
    return;
  }
  if (ch === '~') {
    r(0, 0, 16, 16, '#3a7bd5');
    r(0, 0, 16, 16, '#3a7bd5');
    const w = (hh >> 3) % 3;
    r(2 + w * 3, 4, 5, 1, '#6aa6f0'); r(8 - w * 2, 11, 5, 1, '#6aa6f0');
    if (tileAt(map, tx, ty - 1) !== '~') r(0, 0, 16, 2, '#2c63b0');
    return;
  }
  if (ch === 'T') {
    grass();
    r(6, 11, 4, 5, '#6b4226'); r(6, 11, 1, 5, '#8a5a3c');
    r(1, 2, 14, 10, '#2f7d3a'); r(3, 0, 10, 3, '#2f7d3a'); r(0, 5, 16, 5, '#2f7d3a');
    r(3, 2, 6, 3, '#4aa354'); r(10, 6, 3, 3, '#4aa354'); r(2, 9, 12, 2, '#245f2d');
    return;
  }
  if (ch === 'u') {
    grass();
    r(2, 6, 12, 8, '#3a8f46'); r(4, 4, 8, 4, '#3a8f46'); r(4, 6, 4, 3, '#58b565'); r(3, 13, 10, 1, '#2a6b34');
    r(10, 8, 2, 2, '#e4577a'); r(5, 10, 2, 2, '#e4577a');
    return;
  }
  if (ch === 'F') {
    grass();
    const cols = ['#ffd35e', '#ff8aa6', '#fff', '#9fb4ff'];
    const c1 = cols[hh % 4], c2 = cols[(hh >> 4) % 4];
    r(4, 5, 2, 2, c1); r(3, 6, 4, 1, c1); r(10, 10, 2, 2, c2); r(9, 11, 4, 1, c2); r(5, 6, 1, 1, '#ff9d2e'); r(10, 11, 1, 1, '#ff9d2e');
    return;
  }
  if (ROOF[ch]) {
    const [c0, c1, c2] = ROOF[ch];
    r(0, 0, 16, 16, c0);
    for (let i = 3; i < 16; i += 4) r(0, i, 16, 1, c2);
    const off = ((ty % 2) * 4 + (tx % 2) * 4);
    for (let i = 0; i < 16; i += 4) r((off + 2 + i * 2) % 16, i + 1, 1, 3, c2);
    if (tileAt(map, tx, ty - 1) !== ch) r(0, 0, 16, 2, c1);
    if (tileAt(map, tx, ty + 1) !== ch) { r(0, 11, 16, 5, c0); r(0, 13, 16, 3, c2); r(0, 12, 16, 1, c1); }
    return;
  }
  if (WALL[ch] || /[1-5]/.test(ch)) {
    const wc = WALL[ch] || WALL[DOORWALL[ch]];
    r(0, 0, 16, 16, wc);
    r(0, 0, 16, 1, 'rgba(0,0,0,.18)');
    r(0, 13, 16, 3, '#8a7a6a'); r(0, 13, 16, 1, '#a89a88');
    const same = c => c === (WALL[ch] ? ch : DOORWALL[ch]) || /[1-6]/.test(c);
    if (/[1-5]/.test(ch)) {
      r(1, 1, 14, 15, '#3a2414'); r(2, 2, 12, 14, '#7a4a2a'); r(2, 2, 12, 3, '#9a6a3a'); r(7, 2, 2, 14, '#5a3416');
      r(10, 9, 2, 2, '#ffd35e'); r(4, 9, 2, 2, '#ffd35e');
      r(0, 15, 16, 1, '#e0cda4');
    } else if (tileAt(map, tx, ty - 1) !== 'x' && same(tileAt(map, tx, ty - 1)) && same(tileAt(map, tx, ty + 1)) && tx % 2 === 0) {
      r(3, 3, 10, 9, '#2b3a67'); r(4, 4, 8, 7, '#9fe0ff'); r(7, 4, 2, 7, '#2b3a67'); r(4, 7, 8, 1, '#2b3a67'); r(4, 4, 3, 2, '#d7f4ff');
    }
    return;
  }
  r(0, 0, 16, 16, '#ff00ff');
}

function drawIn(g, map, ch, px, py, tx, ty) {
  if (ch === 'a' || ch === 'd' || ch === 'q') ch = 'D';
  const th = THEMES[map.theme];
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(px + x, py + y, w, h); };
  const wood = () => {
    const pk = th.plank || ['#8a5a3c', '#74492f', '#6f4630'];
    r(0, 0, 16, 16, pk[0]);
    for (let i = 0; i < 16; i += 4) r(0, i, 16, 1, pk[2]);
    const off = ((tx + ty) % 2) * 8;
    for (let i = 0; i < 16; i += 4) r((off + i * 3) % 16, i + 1, 1, 3, pk[1]);
  };
  const carpet = () => {
    r(0, 0, 16, 16, th.carpet[0]);
    if ((tx + ty) % 2 === 0) { r(0, 0, 8, 8, th.carpet[1]); r(8, 8, 8, 8, th.carpet[1]); }
    r(0, 15, 16, 1, th.carpet[2]);
  };
  if (ch === '#' && th.plank && ty <= 3) {                                    // parede alta do refeitório: 3 fileiras de reboco com viga no alto
    r(0, 0, 16, 16, '#e4d3aa'); r(((tx + 1) % 2) * 8, 0, 1, 16, '#cdb98c'); if (ty > 0) r(0, 0, 16, 1, 'rgba(120,90,50,.18)');
    if (ty === 0) { r(0, 0, 16, 6, '#6a4328'); r(0, 0, 16, 1, '#8a5a38'); r(0, 5, 16, 1, '#3a2414'); r(0, 6, 16, 3, 'rgba(0,0,0,.22)'); }
    if (ty === 3) { r(0, 11, 16, 5, '#8a5a38'); r(0, 11, 16, 1, '#c99a5c'); r(0, 15, 16, 1, '#3a2414'); r(0, 0, 16, 2, 'rgba(0,0,0,.08)'); }
    if (tx === 0 || tx === map.rows[0].length - 1) r(tx === 0 ? 0 : 12, 0, 4, 16, '#6a4328');
    return;
  }
  if (ch === '#' && th.plank && (tx === 0 || tx === map.rows[0].length - 1) && ty >= 2 && ty < map.rows.length - 1) {   // parede lateral inclinada (perspectiva)
    const H = map.rows.length, L = tx === 0, f0 = 5 + 11 * (ty / H), f1 = 5 + 11 * ((ty + 1) / H);
    wood();
    for (let yy = 0; yy < 16; yy++) {
      const wv = Math.round(f0 + (f1 - f0) * yy / 16), x0 = L ? 0 : 16 - wv;
      r(x0, yy, wv, 1, ((ty * 16 + yy) % 24 < 2) ? '#d8c08f' : '#efe0b8');
      r(L ? wv - 1 : x0, yy, 1, 1, '#9a7a4a');
      const bx = L ? 0 : 16 - Math.max(2, wv >> 2); r(bx, yy, Math.max(2, wv >> 2), 1, '#7a4f2c');
      r(L ? wv : x0 - 2, yy, 2, 1, 'rgba(40,20,5,.28)');
    }
    if (ty === 2 || ty === H - 3) r(L ? 0 : 16 - 3, 0, 3, 16, '#6a4328');
    return;
  }
  if (ch === '#') {
    const below = tileAt(map, tx, ty + 1);
    if (below !== '#') {
      r(0, 0, 16, 16, th.face); r(0, 0, 16, 2, th.hi);
      for (let i = 4; i < 14; i += 5) r(0, i, 16, 1, th.ln);
      r(((tx + ty) % 2) * 8 + 3, 2, 1, 5, th.ln); r(((tx + ty) % 2) * 8 + 11 & 15, 7, 1, 5, th.ln);
      r(0, 13, 16, 3, th.base);
    } else { r(0, 0, 16, 16, th.top); r(0, 0, 16, 1, th.top2); }
    return;
  }
  if (ch === '.') { wood(); return; }
  if (ch === 'g' || ch === 'k' || ch === 'u') {                               // entrada rebaixada: lajotas azuis com degrau de madeira e luz vinda da porta
    r(0, 0, 16, 16, '#2c3d66'); r(0, 7, 16, 1, '#232f55'); r(7, 0, 1, 16, '#232f55'); r(0, 15, 16, 1, '#232f55');
    r(1, 1, 5, 1, '#3a4d7a'); r(9, 8, 5, 1, '#3a4d7a'); r(((tx * 5 + ty * 3) % 5) + 2, ((tx + ty * 2) % 5) + 9, 1, 1, '#4a5f8f');
    const ER = map.rows.length - 1, dist = Math.hypot(tx - 8, (ER - ty) * 1.25);
    if (dist < 9) { g.fillStyle = 'rgba(255,238,190,' + (0.22 - dist * 0.024).toFixed(3) + ')'; g.fillRect(px, py, 16, 16); }
    if (tileAt(map, tx, ty + 1) === 'E') { r(1, 4, 14, 11, '#8e2f36'); r(2, 5, 12, 9, '#a53b42'); r(3, 6, 10, 1, '#d98a6a'); r(3, 12, 10, 1, '#d98a6a'); r(4, 8, 8, 3, '#7c2630'); }
    if (tileAt(map, tx, ty - 1) !== 'g' && tileAt(map, tx, ty - 1) !== 'k' && tileAt(map, tx, ty - 1) !== 'u') { r(0, 0, 16, 5, '#8a5a38'); r(0, 0, 16, 1, '#e0b27a'); r(0, 1, 16, 1, '#c99a5c'); r(0, 4, 16, 1, '#4a2f1c'); r(0, 5, 16, 4, 'rgba(0,0,0,.3)'); }
    return;
  }
  if (ch === 'E') {                                                           // porta aberta: soleira de pedra e a luz do dia lá fora
    r(0, 0, 16, 16, '#fff4c8'); r(0, 0, 16, 3, '#b8b2a4'); r(0, 3, 16, 1, '#8a8478'); r(0, 4, 16, 6, '#ffeeb0'); r(0, 10, 16, 6, '#d6f0a8');
    r(2, 6, 3, 1, '#ffffff'); r(10, 9, 4, 1, '#ffffff'); r(6, 12, 2, 1, '#bde68a');
    if (tileAt(map, tx - 1, ty) !== 'E') { r(0, 0, 3, 16, '#6a4328'); r(0, 0, 1, 16, '#8a5a38'); }
    if (tileAt(map, tx + 1, ty) !== 'E') { r(13, 0, 3, 16, '#6a4328'); r(15, 0, 1, 16, '#3a2414'); }
    return;
  }
  if (ch === 'U' || ch === 'H') {
    // escada na parede: degraus subindo (U) ou uma abertura escura descendo (H)
    wood(); r(0, 0, 16, 16, '#2a1a10');
    const up = ch === 'U';
    for (let i = 0; i < 5; i++) {
      const w = up ? 14 - i * 2 : 6 + i * 2, y = up ? 11 - i * 3 : i * 3 + 1;
      r((16 - w) / 2, y, w, 3, up ? ['#c8a06a', '#b68e58', '#a37d4a', '#8f6b3c', '#7a5a30'][i] : ['#5a3d22', '#6e4b2b', '#83593a', '#98694a', '#ad7a58'][i]);
      r((16 - w) / 2, y + 2, w, 1, '#3a2414');
    }
    r(0, 0, 2, 16, '#3a2414'); r(14, 0, 2, 16, '#3a2414');
    r(5, 0, 6, 2, up ? '#ffd35e' : '#9fe8ff');
    return;
  }
  if (ch === 'D') {
    if (tileAt(map, tx, ty - 1) === '#' && tileAt(map, tx, ty + 1) !== '#') { wood(); r(0, 0, 2, 16, '#3a2414'); r(14, 0, 2, 16, '#3a2414'); r(0, 0, 16, 3, '#3a2414'); r(4, 8, 8, 6, '#b3874a'); }
    else { wood(); r(0, 0, 16, 3, '#3a2414'); }
    return;
  }
  carpet();
  if (ch === 'B') {
    r(1, 0, 14, 16, '#6b4226'); r(2, 1, 12, 14, '#9fb4ff'); r(3, 2, 10, 4, '#ffffff'); r(3, 2, 10, 1, '#dfe6ff');
    r(2, 7, 12, 8, '#e4577a'); r(2, 7, 12, 1, '#ff8aa6'); r(2, 14, 12, 1, '#b83a5c');
  } else if (ch === 'T') {
    r(1, 4, 14, 9, '#a8733f'); r(1, 4, 14, 1, '#c99358'); r(1, 12, 14, 1, '#7a4f28'); r(2, 13, 2, 3, '#7a4f28'); r(12, 13, 2, 3, '#7a4f28');
    r(4, 5, 8, 5, '#cfd8ff'); r(5, 6, 6, 3, '#5ef0ff'); r(5, 6, 3, 1, '#b8fbff'); r(11, 5, 3, 3, '#ff6fa8');
  } else if (ch === 'P') {
    r(5, 10, 6, 5, '#b5532f'); r(5, 10, 6, 1, '#d77a52'); r(4, 3, 8, 8, '#3fa34d'); r(3, 5, 10, 4, '#3fa34d');
    r(6, 4, 3, 3, '#6bd36f'); r(9, 7, 2, 2, '#6bd36f'); r(7, 8, 2, 3, '#2b7a38');
  } else if (ch === 'S') {
    r(0, 2, 16, 5, '#7d2746'); r(0, 6, 16, 8, '#a43b5e'); r(0, 6, 16, 1, '#c85a7e'); r(0, 14, 16, 1, '#5a1c33');
    r(7, 6, 1, 8, '#7d2746'); r(0, 4, 2, 10, '#7d2746'); r(14, 4, 2, 10, '#7d2746');
  }
}

const ART = {};
function loadArt() {
  ART.path = ldImg('img/tiles/path.png'); ART.water = ldImg('img/tiles/water.png');
  ART.house = ldImg('img/tiles/house.png'); ART.tree = ldImg('img/tiles/tree.png');
  NEWOBJ.forEach(k => { ART[k] = ldImg(`img/tiles/${k}.png`); });
  // itens da Academia de Duelo: recortados do atlas (img/loja_atlas.png, abaixo da loja)
  const EA = new Image(); EA.onload = () => {
    const R = { mesa_aluno: [0, 220], cadeira: [48, 220], mesa_prof: [96, 220], mochila: [144, 220], faixa_r: [192, 220], planta: [0, 268], livros: [48, 268], lixeira: [96, 268], estante: [144, 268], mesa_redonda: [192, 268], relogio: [0, 316], lapis: [48, 316], mural: [96, 316], trofeus: [144, 316], armario: [192, 316], mesa_duelo: [0, 364], faixa_a: [48, 364], faixa_s: [96, 364], faixa_e: [144, 364] };
    Object.keys(R).forEach(k => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; if (k === 'cadeira') { c.height = 23; x.drawImage(EA, R[k][0], R[k][1] + 3, 48, 23, 0, 0, 48, 23); } else if (k === 'mochila') { c.width = 16; c.height = 16; x.imageSmoothingEnabled = false; x.drawImage(EA, R[k][0] + 10, R[k][1] + 11, 30, 31, 0, 0, 15, 16); } else x.drawImage(EA, R[k][0], R[k][1], 48, 48, 0, 0, 48, 48); ART['e_' + k] = c; });
    [['e_quadro', 0, 412, 192, 80], ['e_tapete', 0, 492, 128, 96]].forEach(a => { const c = document.createElement('canvas'); c.width = a[3]; c.height = a[4]; c.getContext('2d').drawImage(EA, a[1], a[2], a[3], a[4], 0, 0, a[3], a[4]); ART[a[0]] = c; });
    World._bakeAgain = true;
  }; EA.src = 'img/loja_atlas.png';
  ['floor', 'bed', 'desk', 'plant', 'sofa'].forEach(k => ART[k] = ldImg(`img/tiles/${k}.png`));
}
// móveis novos: glifo -> imagem
const NEWOBJ = ['dummy', 'shelf', 'aquarium', 'labbench', 'flowerbed', 'fountain', 'pillar', 'cage', 'podium'];
const OBJG = { M: 'dummy', L: 'shelf', Q: 'aquarium', X: 'labbench', F: 'flowerbed', N: 'fountain', Z: 'pillar', V: 'cage', Y: 'podium' };
function artReady() { return ['path', 'water', 'house', 'tree', 'floor', 'bed', 'desk', 'plant', 'sofa'].concat(NEWOBJ).every(k => ART[k] && ART[k].complete && ART[k].naturalWidth); }

function terrain(map, x, y) {
  if (y < 0 || x < 0 || y >= map.rows.length || x >= map.rows[0].length) return 'g';
  const c = map.rows[y][x];
  return c === 'p' || /[1-6]/.test(c) ? 'p' : c === '~' ? 'w' : 'g';
}
function buildOut(map) {
  const W = map.rows[0].length, H = map.rows.length;
  const cv = document.createElement('canvas'); cv.width = W * TS; cv.height = H * TS;
  const g = cv.getContext('2d');
  const vert = (i, j, t) => terrain(map, i - 1, j - 1) === t || terrain(map, i, j - 1) === t || terrain(map, i - 1, j) === t || terrain(map, i, j) === t;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const vs = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
    let set = 'path', tf = 'p';
    if (vs.some(v => vert(v[0], v[1], 'w'))) { set = 'water'; tf = 'w'; }
    const key = vs.map(v => vert(v[0], v[1], tf) ? 'l' : 'u').join('');
    const pos = WANG[set][key] || WANG.path.uuuu;
    g.drawImage(ART[set], pos[0], pos[1], 16, 16, x * TS, y * TS, 16, 16);
  }
  map.trees = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (map.rows[y][x] === 'T') map.trees.push([x, y]);
  (map.yard || []).forEach(o => map.trees.push([o.x, o.y, o.k]));
  map.objs = []; if (map.deco) map.deco(g, TS); (map.items || []).forEach(p => map.objs.push(p));
  return cv;
}
// o mapa base nunca muda depois de pronto: uma cópia em ImageBitmap (imagem imutável, que a GPU guarda como textura) é desenhada no lugar do canvas, com os mesmos pixels
function mapBM(map, mcv) {
  const c = World._mbm;
  if (c && c.id === map.id) return c.bm;
  if (c && c.bm) { try { c.bm.close(); } catch (e) {} }
  const n = World._mbm = { id: map.id, bm: null };
  if (window.createImageBitmap) createImageBitmap(mcv, { colorSpaceConversion: 'none' }).then(b => { if (World._mbm === n) n.bm = b; else b.close(); }, () => {});
  return null;
}
// confere (uma vez por mapa) se não há nenhum pixel transparente
function mapOpaque(mcv) {
  if (mcv._op !== undefined) return mcv._op;
  const W = mcv.width, H = mcv.height, st = 64, c = document.createElement('canvas'); c.width = W; c.height = st;
  const q = c.getContext('2d', { willReadFrequently: true }); let ok = true;
  for (let y = 0; y < H && ok; y += st) {
    const h = Math.min(st, H - y); q.clearRect(0, 0, W, st); q.drawImage(mcv, 0, y, W, h, 0, 0, W, h);
    const d = q.getImageData(0, 0, W, h).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) { ok = false; break; }
  }
  return (mcv._op = ok);
}
function mapCanvas(map) {
  if (World.mapCv[map.id]) return World.mapCv[map.id];
  if (map.kind === 'out') {
    if (!artReady()) return null;
    return (World.mapCv[map.id] = buildOut(map));
  }
  if (!artReady()) return null;
  if (map.sala3d && !map._r3) { if (!map._b3) map._b3 = Sala3D.build(map).catch(e => { console.error('sala3d', e && e.message); map.sala3d = false; map._b3 = null; }); return null; }
  return (World.mapCv[map.id] = buildIn(map));
}

const CARPET = ',BTPS';
function buildIn(map) {
  if (map.fac) return buildFacade(map);
  if (map.sala3d) { const c = document.createElement('canvas'); c.width = Sala3D.cw(map); c.height = Math.ceil(map._r3.ch); map.objs = []; return c; }
  if (map.id === 'loja' && typeof Loja !== 'undefined') return Loja.build(map);
  const W = map.rows[0].length, H = map.rows.length;
  const cv = document.createElement('canvas'); cv.width = W * TS; cv.height = H * TS;
  const g = cv.getContext('2d');
  const nearCar = (x, y) => { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((map.rows[y + j] || '')[x + i] === ',') n++; return n >= 3; };
  const car = (x, y) => { if (!(x >= 0 && y >= 0 && x < W && y < H)) return false; const c = map.rows[y][x]; return CARPET.includes(c) || (OBJG[c] && nearCar(x, y)); };
  const vert = (i, j) => car(i - 1, j - 1) || car(i, j - 1) || car(i - 1, j) || car(i, j);
  map.objs = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = map.rows[y][x];
    const key = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(v => vert(v[0], v[1]) ? 'l' : 'u').join('');
    const pos = WANG.floor[key] || WANG.floor.uuuu;
    g.drawImage(ART.floor, pos[0], pos[1], 16, 16, x * TS, y * TS, 16, 16);
    if (ch === '#' || ch === 'g' || ch === 'k' || ch === 'u' || ch === 'D' || ch === 'E' || ch === 'U' || ch === 'H' || ch === 'a' || ch === 'd' || ch === 'q') drawIn(g, map, ch, x * TS, y * TS, x, y);
    else if (ch === 'B') map.objs.push({ im: 'bed', x: x * TS - 8, y: y * TS - 15, s: y * TS + 14 });
    else if (ch === 'T') map.objs.push({ im: 'desk', x: x * TS - 8, y: y * TS - 15, s: y * TS + 14 });
    else if (ch === 'P') map.objs.push({ im: 'plant', x: x * TS - 8, y: y * TS - 16, s: y * TS + 14 });
    else if (OBJG[ch]) map.objs.push({ im: OBJG[ch], x: x * TS + 8 - 16, y: y * TS + 17 - 32, s: y * TS + 14 });
    else if (ch === 'S' && map.rows[y][x - 1] !== 'S') map.objs.push({ im: 'sofa', x: x * TS, y: y * TS - 13, s: y * TS + 14 });
    else if (ch === 'K' && map.rows[y][x - 1] !== 'K' && map.rows[y - 1][x] !== 'K') map.objs.push({ im: 'ref_mesa', x: x * TS - 3, y: (y + 2) * TS - 41, s: (y + 1) * TS + 14 });
    else if (ch === 'k' && map.rows[y][x - 1] !== 'k') map.objs.push({ im: 'ref_sapateira', x: x * TS + 1, y: (y + 1) * TS - 33, s: y * TS + 14 });
    else if (ch === 'u') map.objs.push({ im: 'ref_cabideiro', x: x * TS - 4, y: (y + 1) * TS - 53, s: y * TS + 14 });
    else if (ch === 'C' && map.rows[y][x - 1] !== 'C' && map.rows[y - 1][x] !== 'C') map.objs.push({ im: 'ref_balcao', x: x * TS - 2, y: (y + 2) * TS - 93, s: (y + 1) * TS + 14 });
  }
  if (map.deco) map.deco(g, TS);
  (map.items || []).forEach(p => map.objs.push(p));
  (map.props || []).forEach(p => map.objs.push({ im: p.im, x: p.x, y: p.y, s: 0 }));
  return cv;
}

// ---------- personagens (PixelLab Pro Flash, 64px, 8 direções) ----------
const CH = {};
function getRA() { return World._ra || (World._ra = { sh: ldImg('img/dorm/agua_brilho.png'), li: [ldImg('img/dorm/agua_lirio_flor.png'), ldImg('img/dorm/agua_lirio.png')], dr: ldImg('img/dorm/libelula_anim.png'), fo: ldImg('img/dorm/agua_espuma.png'), co: ldImg('img/dorm/agua_corrente.png') }); }
function ldImg(src) { const i = new Image(); i.src = src; return i; }
ART.ref_mesa = ldImg('img/dorm/ref_mesa.png'); ART.ref_balcao = ldImg('img/dorm/ref_balcao.png'); ART.ref_cartaz = ldImg('img/dorm/ref_cartaz.png'); ART.ref_sapateira = ldImg('img/dorm/ref_sapateira.png'); ART.ref_cabideiro = ldImg('img/dorm/ref_cabideiro.png');
const DORM_SPR = ['safira', 'rubi', 'ambar', 'esm'].flatMap(d => ['m', 'f'].flatMap(g => [1, 2, 3, 4, 5].map(i => `d_${d}_${g}${i}`)));
function loadChars() {
  ['player', 'nico', 'ruby', 'alvo', 'leo', 'mia', 'guarda', 'clara', 'bruno', 'nico2', 'ruby2', 'clara2', 'sol2', 'bruno2', 'marina2', 'pedro2', 'flora2', 'caio2', 'vera2', 'hero_r', 'hero_a', 'hero_s', 'hero_e', 'hero_x', 'perola'].concat(DORM_SPR).forEach(n => {
    CH[n] = { rot: {}, walk: {} };
    const big = n.startsWith('d_') || n.startsWith('hero_') || n === 'perola', cw = big ? 80 : 64, chh = big ? 80 : 68;   // personagens novos dos dormitórios: quadros de 80x80, desenhados na mesma altura de tela de antes
    if (big) CH[n].g = { dw: 56, dh: 56, ox: 28, oy: 46.9 };
    const im = ldImg(`img/sheets/${n}.png`), hero = n.startsWith('hero_');
    CH[n]._im = im;
    CH[n]._fill = () => DIR8.forEach(d => {
      const r = SHEET_ROW.indexOf(d) + (hero && World.gender === 'f' ? 8 : 0);   // heróis: linhas 0-7 menino, 8-15 menina
      const cut = c => { const cv = document.createElement('canvas'); cv.width = cw; cv.height = chh; cv.getContext('2d').drawImage(im, c * cw, r * chh, cw, chh, 0, 0, cw, chh); return cv; };
      // os quadros só são recortados na primeira vez que a direção é usada (antes eram ~9000 canvas de uma vez, ~230 MB: o celular matava o jogo)
      const lazy = (o, k, f) => { let v; Object.defineProperty(o, k, { enumerable: true, configurable: true, get() { return v || (v = f()); }, set(x) { v = x; } }); };
      lazy(CH[n].rot, d, () => cut(0));
      lazy(CH[n].walk, d, () => [1, 2, 3, 4, 5, 6, 7, 8].map(cut));
      // animação "iniciar duelo" (13 quadros): heróis nas linhas 16-23 (menino) e 24-31 (menina); alunos nas linhas 8-15
      if (hero ? im.naturalHeight > 1280 : im.naturalHeight > 640) {
        const ir = SHEET_ROW.indexOf(d) + (hero ? (World.gender === 'f' ? 24 : 16) : 8);
        lazy(CH[n].intro = CH[n].intro || {}, d, () => Array.from({ length: 13 }, (_, c) => { const cv = document.createElement('canvas'); cv.width = cw; cv.height = chh; cv.getContext('2d').drawImage(im, c * cw, ir * chh, cw, chh, 0, 0, cw, chh); return cv; }));
      }
    });
    im.onload = CH[n]._fill;
  });
}
World.gender = (() => { try { return localStorage.getItem('dd-gender') === 'f' ? 'f' : 'm'; } catch (e) { return 'm'; } })();
World.heroGender = function (g) {
  World.gender = g === 'f' ? 'f' : 'm';
  try { localStorage.setItem('dd-gender', World.gender); } catch (e) {}
  Object.keys(CH).forEach(n => { if (n.startsWith('hero_') && CH[n]._im && CH[n]._im.complete && CH[n]._im.naturalWidth) CH[n]._fill(); });
};
// ---------- tela de título: escolha do personagem ----------
World.titleUI = function () {
  const box = document.querySelector('#title .tbox'), lab = box && box.querySelector('.nlabel');
  if (!box || !lab || document.getElementById('pick')) return;
  const wrap = document.createElement('div'); wrap.id = 'pickwrap';
  wrap.innerHTML = '<div class="nlabel">Escolha seu duelista</div><div id="pick">' +
    ['m', 'f'].map(g => `<button class="pc${World.gender === g ? ' sel' : ''}" data-g="${g}"><span class="pglow"></span><canvas width="80" height="80"></canvas><b>${g === 'm' ? 'MENINO' : 'MENINA'}</b><i>${g === 'm' ? 'Herói de uniforme vermelho' : 'Heroína de uniforme vermelho'}</i></button>`).join('') + '</div>';
  box.insertBefore(wrap, lab);
  const cards = [...wrap.querySelectorAll('.pc')];
  cards.forEach(c => c.onclick = () => { cards.forEach(x => x.classList.toggle('sel', x === c)); World.heroGender(c.dataset.g); try { sfx('click'); } catch (e) {} });
  const DR = ['south', 'east', 'north', 'west'], im = ldImg('img/sheets/hero_r.png'); let t = 0;
  setInterval(() => {
    if (!im.complete || !im.naturalWidth || document.getElementById('title').classList.contains('hidden')) return;
    t++;
    cards.forEach(c => {
      const g = c.dataset.g, sel = c.classList.contains('sel'), cx = c.querySelector('canvas').getContext('2d');
      const d = DR[Math.floor(t / 14) % 4], flip = d === 'west', sd = flip ? 'east' : d;
      const row = SHEET_ROW.indexOf(sd) + (g === 'f' ? 8 : 0), col = sel ? 1 + (t % 8) : 0;
      cx.clearRect(0, 0, 80, 80); cx.imageSmoothingEnabled = false;
      cx.save(); if (flip) { cx.translate(80, 0); cx.scale(-1, 1); }
      cx.drawImage(im, col * 80, row * 80, 80, 80, 0, 0, 80, 80); cx.restore();
    });
  }, 110);
};
const SHEET_ROW = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

const _tint = new Map(); let _tid = 0;
function tinted(img, deg) {
  if (!img._id) img._id = ++_tid;
  const key = img._id + '|' + deg;
  if (_tint.has(key)) return _tint.get(key);
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
  const rad = deg * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], gg = a[i + 1], b = a[i + 2];
    a[i]     = Math.max(0, Math.min(255, r * (0.213 + cs * 0.787 - sn * 0.213) + gg * (0.715 - cs * 0.715 - sn * 0.715) + b * (0.072 - cs * 0.072 + sn * 0.928)));
    a[i + 1] = Math.max(0, Math.min(255, r * (0.213 - cs * 0.213 + sn * 0.143) + gg * (0.715 + cs * 0.285 + sn * 0.140) + b * (0.072 - cs * 0.072 - sn * 0.283)));
    a[i + 2] = Math.max(0, Math.min(255, r * (0.213 - cs * 0.213 - sn * 0.787) + gg * (0.715 - cs * 0.715 + sn * 0.715) + b * (0.072 + cs * 0.928 + sn * 0.072)));
  }
  g.putImageData(d, 0, 0);
  _tint.set(key, cv);
  return cv;
}

// (fx, fy) = pés do personagem em pixels do mapa
// sombra suave em pixels (elipse achatada) debaixo de árvores, objetos e personagens
const _shc = new Map();
function shadowSprite(rx, ry) {
  const key = rx * 1024 + ry; let c = _shc.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = rx * 2 + 1; c.height = ry * 2 + 1; const q = c.getContext('2d'); q.fillStyle = 'rgb(8,12,30)';
    for (let dy = -ry; dy <= ry; dy++) { const half = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) * (dy / (ry + 0.5)))); q.fillRect(rx - half, ry + dy, half * 2, 1); }
    _shc.set(key, c);
  }
  return c;
}
function shadow(g, cx, cy, rx, ry, a) {
  if (World.off && World.off.sombra) return;
  rx = Math.round(rx); ry = Math.round(ry);
  const c = shadowSprite(rx, ry);
  g.globalAlpha = (a || 0.3) * sunNow().m; g.drawImage(c, Math.round(cx) - rx, Math.round(cy) - ry); g.globalAlpha = 1;
}
// sombra projetada: a silhueta do desenho deitada no chão, caindo para a direita e para a frente (sol no alto à esquerda)
const _sil = new Map();
function silhouette(img) {
  let c = _sil.get(img); if (c) return c;
  c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgb(10,14,34)'; x.fillRect(0, 0, c.width, c.height);
  _sil.set(img, c); return c;
}
// posição do sol pela hora do dia: de manhã as sombras caem para a esquerda e compridas, ao meio-dia curtas e para a frente, à tarde para a direita; à noite ficam fracas (luar)
let _sunT = -1, _sunV = null;
function sunNow() {
  if (_sunV && _sunT === World.t) return _sunV;   // uma vez por quadro (antes recalculava a hora a cada sombra)
  _sunT = World.t; return (_sunV = sunCalc());
}
function sunCalc() {
  const h = (typeof Clima !== 'undefined' && Clima.hour) ? Clima.hour() : 12, C = (typeof Clima !== 'undefined' && Clima.cur) || { cloud: 0, rain: 0, storm: 0 };
  const ang = Math.max(-1, Math.min(1, (h - 12) / 6)), ad = Math.abs(ang);
  const fade = Math.max(0, Math.min(1, (h - 5.5) / 1.5)) * Math.max(0, Math.min(1, (19.5 - h) / 1.5));
  const wx = Math.max(0.2, 1 - C.cloud * 0.55 - C.rain * 0.3 - C.storm * 0.3);
  return { k: ang * 1.25, sy: 0.3 - 0.17 * ad * ad, m: (0.22 + 1.0 * fade) * wx * (1 - 0.35 * ad * ad * ad) };
}
const _silf = new WeakMap();
function silhouetteFrame(img, sr) {   // silhueta só do quadro atual (imagem pequena, em cache), em vez da faixa inteira com todos os quadros
  let m = _silf.get(img); if (!m) _silf.set(img, m = new Map());
  const k = sr[0] * 4096 + sr[1]; let c = m.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = sr[2]; c.height = sr[3]; const x = c.getContext('2d');
  x.drawImage(img, sr[0], sr[1], sr[2], sr[3], 0, 0, sr[2], sr[3]); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgb(10,14,34)'; x.fillRect(0, 0, sr[2], sr[3]);
  m.set(k, c); return c;
}
// várias sombras de um mesmo objeto (elipses de base + a silhueta deitada) numa imagem só, guardada por imagem, quadro, faixa de sol e de luz: 1 desenho em vez de 2 ou 3
// L = lista de elipses [rx, ry, alfa]; castA = alfa da silhueta; sr = recorte do quadro na faixa (ou null para a imagem inteira)
let _cbT = -1, _cbN = 0;
function comboShadow(g, im, sr, f, x, y, w, h, cx, by, L, castA) {
  if (World.off && World.off.sombra) return;
  const S = sunNow(), mq = Math.round(S.m * 16), lv = World.gfx === 'baixo' ? 1 : 0;
  const tag = ((Math.round(S.k * 20) + 500) * 1000 + Math.round(S.sy * 20) + 500) * 32 + mq;
  if (_cbT !== World.t) { _cbT = World.t; _cbN = World._warm ? 4 : 1; }   // no máximo 4 sombras refeitas por quadro: quando o sol ou a luz mudam, as velhas continuam valendo por uns instantes e são trocadas aos poucos
  const cm = im._cm || (im._cm = new Map());
  const rcx = Math.round(cx), rby = Math.round(by), key = (f * 1048576 + (L.length ? L[0][0] << 12 : 0) + Math.round(rby - y)) * 2 + lv;
  let b = cm.get(key);
  if (_cbN > 0 && !World._warm && performance.now() - (World._p0 || 0) > 7) _cbN = 0;   // o quadro já gastou 7 ms: deixa a sombra para o próximo
  if (!b && _cbN <= 0) return;   // sombra nova ainda na fila: aparece nos próximos quadros (2 por quadro) em vez de travar tudo ao entrar no mapa
  if (!b || (b.tag !== tag && _cbN > 0)) {
    _cbN--;
    const k = Math.round(S.k * 20) / 20, sy = Math.round(S.sy * 20) / 20, m = mq / 16, dx = x - rcx, dy = y - rby;
    const xs = [dx - k * dy, dx + w - k * dy, dx - k * (dy + h), dx + w - k * (dy + h)];
    let x0 = Math.floor(Math.min(0, ...xs)), x1 = Math.ceil(Math.max(1, ...xs)), y0 = Math.floor(Math.min(0, -sy * (dy + h))), y1 = Math.ceil(Math.max(1, -sy * dy));
    L.forEach(e => { x0 = Math.min(x0, -e[0]); x1 = Math.max(x1, e[0] + 1); y0 = Math.min(y0, -e[1]); y1 = Math.max(y1, e[1] + 1); });
    const cw = Math.max(1, x1 - x0), ch = Math.max(1, y1 - y0);
    let c = b && b.c.width === cw && b.c.height === ch ? b.c : document.createElement('canvas');   // reaproveita a imagem velha se o tamanho for o mesmo
    c.width = cw; c.height = ch;
    const q = c.getContext('2d'); q.translate(-x0, -y0);
    L.forEach(e => { q.globalAlpha = e[2] * m; q.drawImage(shadowSprite(e[0], e[1]), -e[0], -e[1]); });
    if (!lv) { q.globalAlpha = castA * m; q.transform(1, 0, -k, -sy, 0, 0); q.drawImage(sr ? silhouetteFrame(im, sr) : silhouette(im), dx, dy, w, h); }
    b = { c, x0, y0, tag }; cm.set(key, b);
  }
  g.drawImage(b.c, rcx + b.x0, rby + b.y0);
}
function treeShadows(g, fa, x, y, iw, ih, cx, by, sh) {
  comboShadow(g, fa.im, [fa.f * fa.r.w, 0, fa.r.w, fa.r.h], fa.f, x, y, iw, ih, cx, by, [[sh, 3, 0.34], [Math.round(sh * 0.6), 2, 0.3]], 0.3);
}
let _shBk = -1, _shBake = new Map(), _sidN = 0;
function castShadow(g, img, dx, dy, w, h, bx, by, a, k, sy, sr) {
  if (!img || !img.width || World.gfx === 'baixo' || (World.off && World.off.sombra)) return;
  const S = sunNow();
  if (sr) {   // sombra já "deitada" (cisalhada) e guardada pronta por faixa de sol: um drawImage reto em vez de um desenho transformado a cada quadro
    const bk = (Math.round(S.k * 20) + 500) * 1000 + Math.round(S.sy * 20) + 500;
    if (!img._bm || img._bk !== bk) { img._bm = new Map(); img._bk = bk; }
    const key = (sr[0] << 17) | ((w | 0) << 8) | (h | 0), bm = img._bm;
    let b = bm.get(key);
    if (!b) {
      const k = Math.round(S.k * 20) / 20, sy = Math.round(S.sy * 20) / 20, ry = dy - by, bs = Math.max(1, sr[2] / w);
      const xs = [dx - bx - k * ry, dx - bx + w - k * ry, dx - bx - k * (ry + h), dx - bx + w - k * (ry + h)];
      const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(-sy * (ry + h)), y1 = Math.ceil(-sy * ry);
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((x1 - x0) * bs)); c.height = Math.max(1, Math.ceil((y1 - y0) * bs));
      const q = c.getContext('2d'); q.scale(bs, bs); q.translate(-x0, -y0); q.transform(1, 0, -k, -sy, 0, 0);
      q.drawImage(silhouetteFrame(img, sr), dx - bx, dy - by, w, h);
      b = { c, x0, y0, w: c.width / bs, h: c.height / bs }; bm.set(key, b);
    }
    g.globalAlpha = (a || 0.3) * S.m; g.drawImage(b.c, bx + b.x0, by + b.y0, b.w, b.h); g.globalAlpha = 1;
    return;
  }
  g.save(); g.globalAlpha = (a || 0.3) * S.m;
  g.translate(bx, by); g.transform(1, 0, -S.k, -S.sy, 0, 0);   // x' = x + k*altura ; y' = sy*altura (para baixo); k e sy vêm do sol
  if (sr) g.drawImage(silhouetteFrame(img, sr), dx - bx, dy - by, w, h); else g.drawImage(silhouette(img), dx - bx, dy - by, w, h);
  g.restore();
}
function drawSpr(g, set, dir, moving, fx, fy, hue, dist, ns, over) {
  let img = set.rot[dir];
  if (moving && set.walk[dir]) img = set.walk[dir][Math.floor(dist / 3.4) % 8];
  if (over) img = over;
  if (!img) return;
  const G = set.g || { dw: 40, dh: 42.5, ox: 20, oy: 41.25 };
  if (!ns) { shadow(g, fx, fy - 1, 6, 2, 0.3); castShadow(g, img, snap(fx - G.ox), snap(fy - G.oy), G.dw, G.dh, fx, fy - 1, 0.3); }
  g.drawImage(hue ? tinted(img, hue) : img, snap(fx - G.ox), snap(fy - G.oy), G.dw, G.dh);
}
function snap(v) { return Math.round(v * World.s) / World.s; }
function hueOf(id) { return [60, 120, 180, 240, 300][strHash(id) % 5]; }
function dir8(dx, dy) {
  const a = Math.atan2(dy, dx);
  return DIR8[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}

// ---------- colisão ----------
function boxFree(fx, fy) {
  const m = World.map;
  const xs = [fx - 4, fx + 3.99], ys = [fy - 5, fy - 0.01];
  for (const yy of ys) for (const xx of xs) {
    if (isSolidCh(m, tileAt(m, Math.floor(xx / TS), Math.floor(yy / TS)))) return false;
  }
  if (m.hit && m.hit.some(h => fx + 3.99 > h[0] && fx - 4 < h[2] && fy > h[1] && fy - 5 < h[3])) return false;       // objetos do pátio: bloqueio no pé do tronco, não no quadrado inteiro
  if (m.riv) { const rv = m.riv, b = rv.bridge;
    for (const yy of ys) for (const xx of xs) { const py = Math.floor(yy); if (py < 0 || py >= rv.L.length) continue; if (xx >= rv.L[py] && xx < rv.Rr[py] && !(xx >= b[0] && xx < b[2] && yy >= b[1] && yy < b[3])) return false; } }
  return !m.npcs.some(n => Math.abs(fx - (n.x * TS + 8)) < 9 && Math.abs(fy - (n.y * TS + FEET_OFF)) < 7);
}

// água viva: brilhos que piscam, peixes que pulam e ondinhas onde eles saem e caem
function drawRiver(g, rv, t, camX, camY, mcv) {
  const vw = World.vw, vh = World.vh;
  const RA = getRA();
  const PHr = rv.L.length, ctr = y => { y = Math.max(0, Math.min(PHr - 1, Math.round(y))); return [rv.L[y], rv.Rr[y]]; };
  // brilho do sol na água (PixelLab VFX, 16 quadros em loop), recortado para ficar só dentro do rio
  if (RA.sh.complete && RA.sh.naturalWidth) {
    const f0 = Math.floor(t * 8);
    for (let y0 = Math.floor((camY - 32) / 36) * 36; y0 < camY + vh; y0 += 36) {
      if (y0 < 0 || y0 + 32 >= PHr) continue;
      const [l, r] = ctr(y0 + 16), w = r - l; if (w < 24) continue;
      const k = (y0 / 36) | 0, px = Math.round(l + (w - 64) / 2 + (hsh(k, 3) - 0.5) * w * 0.7), f = (f0 + Math.floor(hsh(k, 4) * 16)) % 16;
      for (let sy = 0; sy < 4; sy++) {
        const [l2, r2] = ctr(y0 + sy * 8 + 4), c0 = Math.max(px, Math.ceil(l2 + 3)), c1 = Math.min(px + 64, Math.floor(r2 - 3));
        if (c1 > c0) g.drawImage(RA.sh, (f % 4) * 64 + (c0 - px), Math.floor(f / 4) * 32 + sy * 8, c1 - c0, 8, c0, y0 + sy * 8, c1 - c0, 8);
      }
    }
  }
  P.lap('rio: brilho do sol');
  // correnteza + espuma (VFX do PixelLab): cada um dos 16 quadros é pré-desenhado uma vez no tamanho do rio inteiro, e por quadro de tela é uma chamada só
  if (RA.co.naturalWidth && RA.fo.naturalWidth && World.gfx !== 'baixo') {
    if (!rv._fb) { let a = 1e9, b = 0; for (let k = 0; k < PHr; k++) { if (rv.L[k] < a) a = rv.L[k]; if (rv.Rr[k] > b) b = rv.Rr[k]; } rv._fb = { x0: Math.floor(a) - 16, w: Math.ceil(b - a) + 36, c: [] }; }
    const FB = rv._fb, ff = Math.floor(t * 8) % 16;
    const bake = ff => {   // desenha um dos 16 quadros da correnteza (uma vez); na tela de carga os 16 saem de uma vez, para não pesar no meio do jogo
      const cv = FB.c[ff] = document.createElement('canvas'); cv.width = FB.w; cv.height = PHr; const q = cv.getContext('2d'), sx0 = (ff % 4) * 64, sy0 = Math.floor(ff / 4) * 64;
      q.globalAlpha = 0.42;
      for (let y = 0; y < PHr; y += 4) {
        const [l, r] = ctr(y + 2), a0 = Math.ceil(l + 5), a1 = Math.floor(r - 5), ty = y % 64, hh = Math.min(4, 64 - ty);
        if (a1 <= a0) continue;
        for (let cx = Math.floor(a0 / 64); cx * 64 < a1; cx++) {
          const x0 = Math.max(a0, cx * 64), x1 = Math.min(a1, cx * 64 + 64); if (x1 <= x0) continue;
          q.drawImage(RA.co, sx0 + (x0 - cx * 64), sy0 + ty, x1 - x0, hh, x0 - FB.x0, y, x1 - x0, hh);
        }
      }
      q.globalAlpha = 1;
      for (let y = 0; y < PHr; y += 4) {
        const blk = Math.floor(y / 48), f = (ff + blk * 5) % 16, ty = y % 48, hh = Math.min(4, 48 - ty), [l, r] = ctr(y + 2);
        q.drawImage(RA.fo, f * 16, ty, 16, hh, Math.round(l) - 3 - FB.x0, y, 16, hh);
        q.drawImage(RA.fo, f * 16, 48 + ty, 16, hh, Math.round(r) - 12 - FB.x0, y, 16, hh);
      }
      return cv;
    };
    if (World._warm && !FB.all) { FB.all = 1; for (let k = 0; k < 16; k++) if (!FB.c[k]) bake(k); }
    const cv = FB.c[ff] || bake(ff);
    const sy = Math.max(0, Math.floor(camY)), sh = Math.min(PHr, Math.ceil(camY + vh)) - sy;
    if (sh > 0 && FB.x0 < camX + vw && FB.x0 + FB.w > camX) g.drawImage(cv, 0, sy, FB.w, sh, FB.x0, sy, FB.w, sh);
  }
  P.lap('rio: correnteza e espuma');
  // vitórias-régias paradas perto das margens (balançam de leve)
  if (!rv._li) { rv._li = []; for (let y = 36; y < PHr - 36; y += 29) { if (hsh(y, 77) > 0.5) continue; const [l, r] = ctr(y); if (r - l < 44 || (rv.bridge && Math.abs(y - (rv.bridge[1] + 8)) < 40)) continue; const s = hsh(y, 78) < 0.5, v = hsh(y, 80) < 0.5 ? 0 : 1; rv._li.push([s ? l + 5 + hsh(y, 79) * 8 : r - 36 - hsh(y, 79) * 8, y, v, hsh(y, 81) * 6.28]); } }
  rv._li.forEach(([x, y, v, ph]) => { const im = RA.li[v]; if (!im.naturalWidth || x < camX - 40 || x > camX + vw || y < camY - 30 || y > camY + vh) return; g.drawImage(im, Math.round(x + Math.sin(t * 0.7 + ph) * 0.8), Math.round(y + Math.sin(t * 1.1 + ph) * 0.6)); });
  P.lap('rio: vitórias-régias');
  // folhas boiando rio abaixo
  for (let i = 0, nl = World.gfx === 'baixo' ? 4 : 12; i < nl; i++) {
    const y = (hsh(i, 1) * PHr + t * (4 + hsh(i, 2) * 4)) % PHr; if (y < camY - 4 || y > camY + vh + 4) continue;
    const [l, r] = ctr(y), x = (l + r) / 2 + Math.sin(t * 0.5 + i * 2.1) * (r - l) * 0.28; if (x < camX - 4 || x > camX + vw + 4) continue;
    const c = ['#d9822b', '#c9a227', '#7aa32f', '#b8552a'][i % 4], rx = Math.round(x), ry = Math.round(y);
    g.fillStyle = 'rgba(0,30,60,.25)'; g.fillRect(rx, ry + 2, 3, 1); g.fillStyle = c; g.fillRect(rx, ry, 3, 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(rx - 2, ry - 1, 2, 1);
  }
  P.lap('rio: folhas');
  rv.glints.forEach(([x, y, ph]) => {
    if (x < camX - 4 || x > camX + vw || y < camY - 2 || y > camY + vh) return;
    const a = 0.5 + 0.5 * Math.sin(t * 1.5 + ph);
    if (a > 0.6) { g.fillStyle = 'rgba(255,255,255,' + ((a - 0.55) * 0.9).toFixed(2) + ')'; g.fillRect(x + Math.round(Math.sin(t * 0.6 + ph) * 2), y, 4, 1); g.fillRect(x + 1, y + 1, 2, 1); }
  });
  if (Clima.cur.rain > 0.02 || Clima._c) rv.glints.forEach(([x, y, ph], i) => {
    if (i % 4 || x < camX - 6 || x > camX + vw + 6 || y < camY - 4 || y > camY + vh + 4) return;
    const v = (t * 1.1 + ph) % 1.6 / 1.6, rn = Clima.rainAt(x, y); if (hsh(i, 9) > rn) return;
    g.strokeStyle = 'rgba(235,248,255,' + ((1 - v) * 0.6).toFixed(2) + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 1 + v * 5, 0.5 + v * 2, 0, 0, 6.283); g.stroke();
  });
  P.lap('rio: brilhos e ondas de chuva');
  drawFish(g, rv, t, camX, camY);
  P.lap('peixes');
  drawDucks(g, rv, t, camX, camY);
  P.lap('patos');
  // libélulas passeando por cima do rio de dia
  if (RA.dr.naturalWidth && World.gfx !== 'baixo' && typeof Natureza !== 'undefined' && Natureza.day() && Natureza.calm()) for (let i = 0; i < 3; i++) {
    const ph = i * 2.3, by = hsh(i, 5) * PHr, yy = by + Math.sin(t * 0.23 + ph) * 70, [l, r] = ctr(yy), w = r - l;
    const x = (l + r) / 2 + Math.sin(t * 0.55 + ph * 1.7) * w * 0.6, y = yy + Math.sin(t * 1.3 + ph) * 6;
    if (x < camX - 20 || x > camX + vw + 20 || y < camY - 20 || y > camY + vh + 20) continue;
    const vx = Math.cos(t * 0.55 + ph * 1.7) * 0.55 * w * 0.6, vy = Math.cos(t * 0.23 + ph) * 0.23 * 70 + Math.cos(t * 1.3 + ph) * 7.8, ang = Math.atan2(vy, vx) + Math.PI / 2;
    g.fillStyle = 'rgba(0,30,60,.14)'; g.beginPath(); g.ellipse(Math.round(x) + 3, Math.round(y) + 12, 6, 2.5, 0, 0, 6.283); g.fill();
    const di = ((Math.round((ang - Math.PI / 2) / (Math.PI / 4)) % 8) + 8) % 8, fr = Math.floor(t * 18 + ph * 5) % 16; g.drawImage(RA.dr, fr * 30, di * 27, 30, 27, Math.round(x) - 15, Math.round(y) - 13, 30, 27);
  }
  P.lap('libélulas');
  // a ponte passa por cima dos peixes, só onde é madeira e corrimão: pelos vãos eles continuam aparecendo na água
  const bb = rv.bridge, pn = YARDIMG.ponte;
  if (bb && pn && pn.naturalWidth) { const bx = Math.round(bb[0] - 2), by = Math.round(bb[1] - 13); if (bx < camX + vw && bx + 97 > camX && by < camY + vh && by + 40 > camY) [[12, 24, 0], [36, 24, 24], [36, 24, 48], [60, 25, 72]].forEach(([sx, sw, dx]) => g.drawImage(pn, sx, 0, sw, 40, bx + dx, by, sw, 40)); }
  P.lap('rio: ponte');
  if (rv.fx && rv.fx.top) rv.fx.top();
  P.lap('rio: efeitos');
}

// ---- patos do rio (PixelLab, 8 direções): passeiam pela água, desviam das margens e fogem quando o jogador chega perto ----
const VFXSPL = new Image(), VFXMAR = new Image(); VFXSPL.src = 'img/dorm/vfx_splash.png'; VFXMAR.src = 'img/dorm/vfx_marola.png';
// efeitos de água feitos no PixelLab: respingo 46x38 (10 quadros, 4 colunas) e marola 30x16 (12 quadros, 4 colunas); o centro é a origem
function vfxSplash(g, x, y, a) { if (!VFXSPL.complete || !VFXSPL.naturalWidth) return; const i = Math.min(9, Math.floor(a * 10)); g.drawImage(VFXSPL, (i % 4) * 46, Math.floor(i / 4) * 38, 46, 38, Math.round(x - 23), Math.round(y - 19), 46, 38); }
function vfxMarola(g, x, y, a, al) { if (!VFXMAR.complete || !VFXMAR.naturalWidth) return; const i = Math.min(11, Math.floor(a * 12)); if (al < 1) g.globalAlpha = al; g.drawImage(VFXMAR, (i % 4) * 30, Math.floor(i / 4) * 16, 30, 16, Math.round(x - 15), Math.round(y - 8), 30, 16); g.globalAlpha = 1; }
const DUCKIMG = new Image(); DUCKIMG.src = 'img/dorm/pato_nadar2.png';
const DK = { w: 28, h: 28 };
const _duckC = new Map();
function duckFloat(di, fr, wl) {
  const k = di * 16 + fr; let c = _duckC.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = DK.w; c.height = DK.h; const q = c.getContext('2d');
  q.drawImage(DUCKIMG, fr * DK.w, di * DK.h, DK.w, wl, 0, 0, DK.w, wl);
  q.globalCompositeOperation = 'source-atop'; const gr = q.createLinearGradient(0, wl - 4, 0, wl); gr.addColorStop(0, 'rgba(60,130,180,0)'); gr.addColorStop(1, 'rgba(60,130,180,0.65)'); q.fillStyle = gr; q.fillRect(0, wl - 4, DK.w, 4);
  _duckC.set(k, c); return c;
}
function drawDucks(g, rv, t, camX, camY) {
  if (!rv.L || !DUCKIMG.complete || !DUCKIMG.naturalWidth) return;
  const dt = Math.min(0.1, (World.dt || 16) / 1000), H = rv.L.length, vw = World.vw, vh = World.vh, me = World.me, PI4 = Math.PI / 4;
  if (!rv.ducks) {
    let seed = 31; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    rv.ducks = []; const n = 5;
    for (let i = 0; i < n; i++) {
      const y = 30 + rnd() * (H - 80), iy = Math.max(0, Math.min(H - 1, Math.round(y)));
      rv.ducks.push({ x: rv.L[iy] + 14 + rnd() * Math.max(4, rv.Rr[iy] - rv.L[iy] - 28), y, th: rnd() * 6.283, sp: 7 + rnd() * 4, tm: 2 + rnd() * 6, idle: 0, ph: rnd() * 16, rg: rnd() });
    }
  }
  const list = rv.ducks;
  list.forEach(d => {
    // foge do jogador
    const dist = me ? Math.hypot(me.px - d.x, me.py - d.y) : 999, nightD = typeof Natureza !== 'undefined' && Natureza.night();
    d.sl = nightD && dist > 30 && !d.sc;   // dorme à noite; acorda se o jogador chega muito perto
    const scared = dist < (nightD ? 30 : 46);
    d.tm -= dt; d.idle -= dt;
    if (d.sl) { d.moving = false; d.sc = false; d.q = 0; return; }
    if (scared && !d.q && typeof Som !== 'undefined') { d.q = 1; Som.play('pato-quack-' + (1 + Math.floor(Math.random() * 2)), Math.min(0.8, 0.9 * Som.vol(d.x, d.y)), 0.95 + Math.random() * 0.15); }
    if (!scared) d.q = 0;
    if (!scared && d.idle > 0 && Math.random() < dt * 0.04 && typeof Som !== 'undefined' && Som._i) Som.play('pato-quack-1', Math.min(0.6, 0.6 * Som.vol(d.x, d.y)), 0.9 + Math.random() * 0.2);
    if (scared) { d.th = Math.atan2(d.y - me.py, d.x - me.px) + (Math.random() - 0.5) * 0.6; d.tm = 1.2; d.idle = 0; }
    else if (d.tm <= 0) { d.tm = 3 + Math.random() * 6; if (Math.random() < 0.3) d.idle = 1.5 + Math.random() * 2.5; else d.th += (Math.random() - 0.5) * 2.2; }
    const spd = d.idle > 0 ? 0 : d.sp * (scared ? 2.2 : 1);
    const nx = d.x + Math.cos(d.th) * spd * dt, ny = d.y + Math.sin(d.th) * spd * dt * 0.8;
    if (spd > 0) {
      if (fishWater(rv, 0, nx, ny, 10) && ny > 18 && ny < H - 24) { d.x = nx; d.y = ny; }
      else { d.th += Math.PI * (0.55 + Math.random() * 0.5); d.tm = 2 + Math.random() * 3; }
    }
    d.moving = spd > 0; d.sc = scared;
  });
  list.slice().sort((a, b) => a.y - b.y).forEach(d => {
    if (d.x < camX - 20 || d.x > camX + vw + 20 || d.y < camY - 20 || d.y > camY + vh + 20) return;
    const di = ((Math.round(d.th / PI4) % 8) + 8) % 8, fr = d.moving ? Math.floor(t * (d.sc ? 16 : 9) + d.ph) % 16 : Math.floor(t * (d.sl ? 0.7 : 2) + d.ph) % 16;
    const bob = Math.round(Math.sin(t * 2.1 + d.ph) * 0.6), x = Math.round(d.x - DK.w / 2), y = Math.round(d.y - DK.h / 2 + bob);
    // rastro na água atrás do pato
    if (d.moving) {
      const v = (t * 0.9 + d.rg) % 1;
      vfxMarola(g, d.x - Math.cos(d.th) * (5 + v * 8), d.y + 4 - Math.sin(d.th) * (2 + v * 3), v, 0.55 * (1 - v * 0.5));
    }
    // boiando: some a parte de baixo (patas e base do corpo ficam debaixo d'água) e a marola abraça o corpo
    const wl = DK.h - 2, wy = y + DK.h - 8, ox = Math.round(d.x), pu = (t * 0.9 + d.rg) % 1;
    g.fillStyle = 'rgba(8,40,70,0.2)'; g.beginPath(); g.ellipse(ox, wy, 10, 3.2, 0, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(235,250,255,0.28)'; g.lineWidth = 1; g.beginPath(); g.ellipse(ox, wy, 11 + pu * 3, 3.6 + pu * 1.2, 0, Math.PI, 6.283); g.stroke();   // arco de trás
    g.drawImage(duckFloat(di, fr, wl), x, y);
    if (d.sl) { // Zz
      g.fillStyle = 'rgba(235,245,255,0.85)'; g.font = 'bold 5px monospace';
      for (let k = 0; k < 2; k++) { const v = (t * 0.35 + d.ph * 0.1 + k * 0.5) % 1; g.globalAlpha = 1 - v; g.fillText(k ? 'z' : 'Z', ox + 5 + v * 6, y + 2 - v * 9); }
      g.globalAlpha = 1;
    }
    g.strokeStyle = 'rgba(240,252,255,' + (0.8 - pu * 0.3).toFixed(2) + ')'; g.beginPath(); g.ellipse(ox, wy, 10 + pu * 2, 3.2 + pu * 0.8, 0, 0, Math.PI); g.stroke();      // arco da frente cobre a base
  });
}
// ---- truta do rio (PixelLab, 8 direções): nada por baixo d'água, sobe pra comer e salta com sombra na superfície ----
const FISHIMG = {}, FISHSUB = {}, FDIR = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
['nadar', 'comer', 'pular'].forEach(n => { const i = new Image(); i.src = 'img/dorm/fish_' + n + '.png'; FISHIMG[n] = i; });
// versão "debaixo d'água": mais escura e azulada, feita uma vez
function fishSub(n) {
  if (FISHSUB[n]) return FISHSUB[n];
  const im = FISHIMG[n]; if (!im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(14,58,92,0.55)'; x.fillRect(0, 0, c.width, c.height);
  return (FISHSUB[n] = c);
}
function fishDark(n) {
  if (FISHSUB['d' + n]) return FISHSUB['d' + n];
  const im = FISHIMG[n]; if (!im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(4,18,36,0.82)'; x.fillRect(0, 0, c.width, c.height);
  return (FISHSUB['d' + n] = c);
}
function fishInit(rv) {
  const H = rv.L.length, b = rv.bridge, f = rv.fx = { fish: [], sp: [], rings: [], last: 0 };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 9; i++) {
    const sec = 0, y0 = 24, y1 = H - 40, y = y0 + rnd() * Math.max(10, y1 - y0), iy = Math.max(0, Math.min(H - 1, Math.round(y)));
    f.fish.push({ sec, x: rv.L[iy] + 12 + rnd() * Math.max(4, rv.Rr[iy] - rv.L[iy] - 24), y, th: rnd() * 6.283, v: 13 + rnd() * 9, st: 'swim', tm: 1.5 + rnd() * 5, et: 0, ph: rnd() * 16, dx: 0, dy: 0, sx: 0, sy: 0, dirI: 0, turn: 0, lp: i % 3 === 0, dur: 1, hg: 20, hops: 0, leap: 0 });
  }
}
function fishWater(rv, sec, x, y, m) {
  const iy = Math.round(y), b = rv.bridge; if (iy < 0 || iy >= rv.L.length) return false;
  return x >= rv.L[iy] + m && x < rv.Rr[iy] - m;
}
function drawFish(g, rv, t, camX, camY) {
  if (!rv.L || !rv.bridge) return;
  if (!rv.fx) fishInit(rv);
  const f = rv.fx, vw = World.vw, vh = World.vh, dt = Math.min(0.1, (World.dt || 16) / 1000), PI4 = Math.PI / 4;
  const ring = (x, y, v, k) => { if (v < 0 || v > 1) return; g.strokeStyle = 'rgba(235,250,255,' + ((1 - v) * 0.7 * (k || 1)).toFixed(2) + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 2 + v * 11, 1 + v * 4.5, 0, 0, 6.283); g.stroke(); if (v > 0.25) { g.beginPath(); g.ellipse(x, y, 1 + (v - 0.25) * 8, 0.5 + (v - 0.25) * 3, 0, 0, 6.283); g.stroke(); } };
  const splash = (x, y, n, up) => { if (typeof Som !== 'undefined') Som.splash(x, y, n / 8); (f.vfx || (f.vfx = [])).push({ x, y, a: 0 }); if (n < 14) return; for (let k = 0; k < n; k++) f.sp.push({ x, y, vx: (Math.random() - 0.5) * 34, vy: -(up * 0.6 + Math.random() * up), l: 0.55 + Math.random() * 0.3, a: 0 }); };
  const mk = (x, y) => f.rings.push({ x, y, a: 0 });
  // movimento e estados
  const calmN = typeof Natureza !== 'undefined' && Natureza.night();
  f.fish.forEach(F => {
    F.tm -= dt;
    if (F.st === 'swim') {
      const dir = 0.9 + 0.1 * Math.sin(t * 0.8 + F.ph);
      F.turn += (Math.sin(t * 0.37 + F.ph * 3) * 0.9 - F.turn) * dt * 1.2; F.th += F.turn * dt;
      if (F.lp && F.tm < 7) { // alguns peixes vão até a ponte para o salto grande
        const b = rv.bridge, ty = F.y < (b[1] + b[3]) / 2 ? b[1] - 36 : b[3] + 36, iy2 = Math.max(0, Math.min(rv.L.length - 1, Math.round(F.y))), cx2 = (rv.L[iy2] + rv.Rr[iy2]) / 2;
        const w2 = Math.atan2(ty - F.y, (cx2 - F.x) * 0.4), d2 = Math.atan2(Math.sin(w2 - F.th), Math.cos(w2 - F.th)); F.th += Math.sign(d2 || 1) * Math.min(Math.abs(d2), 1.6 * dt);
      }
      const ax = F.x + Math.cos(F.th) * 16, ay = F.y + Math.sin(F.th) * 16;
      if (!fishWater(rv, F.sec, ax, ay, 9)) { // vira para o meio do rio, sem bater na margem nem passar pela ponte
        const iy = Math.max(0, Math.min(rv.L.length - 1, Math.round(F.y))), cx = (rv.L[iy] + rv.Rr[iy]) / 2;
        const want = Math.atan2(F.y < 50 ? 30 : F.y > rv.L.length - 60 ? -30 : (Math.sin(F.th) >= 0 ? 30 : -30), cx - F.x), d = Math.atan2(Math.sin(want - F.th), Math.cos(want - F.th)); F.th += Math.sign(d || 1) * Math.min(Math.abs(d), 3.2 * dt);
      }
      const sl = calmN ? 0.35 : 1, nx = F.x + Math.cos(F.th) * F.v * dir * sl * dt, ny = F.y + Math.sin(F.th) * F.v * dir * sl * dt;
      if (fishWater(rv, F.sec, nx, ny, 5)) { F.x = nx; F.y = ny; } else F.th += 2.4 * dt;
      F.dirI = ((Math.round(F.th / PI4) % 8) + 8) % 8;
      if (F.tm <= 0 && calmN) F.tm = 3 + Math.random() * 4;   // à noite: sem saltos nem bicadas
      if (F.tm <= 0) {
        const r = hsh(F.ph * 7 + Math.floor(t), 3), dv = [Math.cos(F.dirI * PI4), Math.sin(F.dirI * PI4)];
        const bb = rv.bridge, north = F.y < (bb[1] + bb[3]) / 2, dyb = north ? bb[1] - F.y : F.y - bb[3], ly = north ? bb[3] + 30 : bb[1] - 30;
        const jx = F.x + dv[0] * 24, jy = F.y + dv[1] * 24, nb = y => y > bb[1] - 40 && y < bb[3] + 40;
        if (dyb > 16 && dyb < 70 && fishWater(rv, F.sec, F.x, ly, 10) && (F.lp || r < 0.4)) { // salto grande: de um lado da ponte ao outro
          F.st = 'jump'; F.leap = 1; F.dur = 1.5; F.hg = 46; F.dirI = north ? 2 : 6; F.et = 0; F.sx = F.x; F.sy = F.y; F.dx = 0; F.dy = ly - F.y; F.hops = 0; F.tm = 0;
        } else if (nb(F.y) || nb(jy)) { F.tm = F.lp ? 0.5 : 1.5; }
        else if (r < 0.62 && fishWater(rv, F.sec, jx, jy, 10)) { // saltinhos na água, às vezes em sequência
          F.st = 'jump'; F.leap = 0; F.dur = 0.72; F.hg = 13; F.et = 0; F.sx = F.x; F.sy = F.y; F.dx = dv[0] * 22; F.dy = dv[1] * 22; F.hops = r < 0.3 ? 2 : r < 0.45 ? 1 : 0; F.tm = 0;
        } else { F.st = 'eat'; F.et = 0; F.fl = 0; F.tm = 0; }
      }
    } else if (F.st === 'eat') {
      F.et += dt;
      if (F.et > 0.55 && !F.r1) { F.r1 = 1; if (typeof Som !== 'undefined') Som.plop(F.x, F.y); mk(F.x + Math.cos(F.dirI * PI4) * 10, F.y + Math.sin(F.dirI * PI4) * 6); }
      if (F.et > 1.0 && !F.r2) { F.r2 = 1; mk(F.x + Math.cos(F.dirI * PI4) * 10, F.y + Math.sin(F.dirI * PI4) * 6); }
      if (F.et > 1.6) { F.st = 'swim'; F.tm = 4 + hsh(F.ph, Math.floor(t)) * 7; F.r1 = F.r2 = 0; F.th = F.dirI * PI4; }
    } else { // jump
      const was = F.et; F.et += dt;
      if (was === 0) { mk(F.sx, F.sy); splash(F.sx, F.sy, 7, 38); }
      if (F.et >= F.dur) {
        F.x = F.sx + F.dx; F.y = F.sy + F.dy; F.th = F.dirI * PI4; mk(F.x, F.y); splash(F.x, F.y, F.leap ? 14 : 8, F.leap ? 56 : 40);
        const dv = [Math.cos(F.dirI * PI4), Math.sin(F.dirI * PI4)];
        if (F.hops > 0 && fishWater(rv, F.sec, F.x + dv[0] * 24, F.y + dv[1] * 24, 10)) { F.hops--; F.et = 0; F.sx = F.x; F.sy = F.y; F.dx = dv[0] * 22; F.dy = dv[1] * 22; } // outro saltinho logo em seguida
        else { F.st = 'swim'; F.leap = 0; F.tm = 4 + hsh(F.ph * 3, Math.floor(t)) * 7; }
      }
    }
  });
  // marolas, respingos
  for (let i = f.rings.length - 1; i >= 0; i--) { const r = f.rings[i]; r.a += dt / 1.0; if (r.a >= 1) f.rings.splice(i, 1); else if (r.x > camX - 20 && r.x < camX + vw + 20 && r.y > camY - 20 && r.y < camY + vh + 20) vfxMarola(g, r.x, r.y, r.a, 0.9); }
  if (f.vfx) for (let i = f.vfx.length - 1; i >= 0; i--) { const v = f.vfx[i]; v.a += dt / 0.72; if (v.a >= 1) f.vfx.splice(i, 1); else if (v.x > camX - 30 && v.x < camX + vw + 30 && v.y > camY - 30 && v.y < camY + vh + 30) vfxSplash(g, v.x, v.y, v.a); }
  // peixes, de trás para frente
  const drawF = (F, top) => {
    let anim = 'nadar', fr = 0, x = F.x, y = F.y, lift = 0, m = 0, sh = 1;
    if (F.st === 'swim') fr = Math.floor((t * 11 * (F.v / 17) + F.ph) % 16);
    else if (F.st === 'eat') { anim = 'comer'; const e = F.et; m = e < 0.3 ? e / 0.3 : e > 1.3 ? Math.max(0, 1 - (e - 1.3) / 0.3) : 1; fr = Math.max(0, Math.min(15, Math.floor((e - 0.2) / 1.2 * 16))); }
    else { anim = 'pular'; const u = Math.min(1, F.et / F.dur); fr = Math.min(15, Math.floor(u * 16)); x = F.sx + F.dx * u; y = F.sy + F.dy * u; lift = F.hg * 4 * u * (1 - u); m = Math.min(1, lift / 7); sh = 1 - 0.5 * lift / F.hg; }
    if (x < camX - 40 || x > camX + vw + 40 || y < camY - 50 || y > camY + vh + 40) return;
    const im = FISHIMG[anim]; if (!im.complete || !im.naturalWidth) return; const sub = fishSub(anim), sx = fr * 38, sy = F.dirI * 38, px = Math.round(x - 19), py = Math.round(y - 19 - lift);
    // sombra: no fundo do rio quando nada; na superfície da água quando salta (encolhe e escurece com a altura)
    // só o peixe que salta projeta sombra (na água, ou na madeira da ponte se passar por cima dela)
    const leap = F.st === 'jump' && F.leap, bb = rv.bridge, onDeck = leap && x > bb[0] && x < bb[2] && y > bb[1] - 2 && y < bb[3] + 2;
    g.save();
    if (F.st === 'jump' && !top) { g.fillStyle = 'rgba(0,18,40,' + (0.34 * sh).toFixed(3) + ')'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y + 3), 11 * sh, 3.8 * sh, 0, 0, 6.283); g.fill(); }
    if (top && onDeck) { g.fillStyle = 'rgba(30,14,6,' + (0.32 * sh).toFixed(3) + ')'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y + 3), 11 * sh, 3.8 * sh, 0, 0, 6.283); g.fill(); }
    if (leap && !top) { g.restore(); return; }
    // debaixo d'água: tingido e meio apagado; ao subir (comer, saltar) vai ficando nítido
    // sob a ponte: a sombra dela escurece e turva o peixe aos poucos (mais forte bem embaixo do tabuleiro)
    let kb = 0; if (F.st !== 'jump' && x > bb[0] - 6 && x < bb[2] + 6) { const dd = y < bb[1] ? bb[1] - y : y > bb[3] ? y - bb[3] : 0; kb = Math.max(0, 1 - dd / 18); }
    if (sub && m < 1) { g.globalAlpha = (1 - m) * 0.82 * (1 - kb * 0.45); g.drawImage(sub, sx, sy, 38, 38, px, py, 38, 38); }
    if (kb > 0 && m < 1) { const dk = fishDark(anim); if (dk) { g.globalAlpha = (1 - m) * kb * 0.85; g.drawImage(dk, sx, sy, 38, 38, px, py, 38, 38); } }
    if (m > 0) { g.globalAlpha = m; g.drawImage(im, sx, sy, 38, 38, px, py, 38, 38); }
    g.restore();
    // a mosca que ele vai comer
    if (F.st === 'eat' && F.et < 0.85) { const mx = F.x + Math.cos(F.dirI * PI4) * 10, my = F.y + Math.sin(F.dirI * PI4) * 6; g.fillStyle = 'rgba(25,20,18,' + (F.et < 0.5 ? 0.95 : 0.95 * (0.85 - F.et) / 0.35).toFixed(2) + ')'; g.fillRect(Math.round(mx), Math.round(my), 2, 2); g.fillStyle = 'rgba(220,235,245,0.6)'; g.fillRect(Math.round(mx) - 1 + (Math.floor(t * 14) % 2 ? 0 : 3), Math.round(my) - 1, 1, 1); }
  };
  f.fish.slice().sort((a, b) => a.y - b.y).forEach(F => drawF(F, false));
  f.top = () => f.fish.forEach(F => { if (F.st === 'jump' && F.leap) drawF(F, true); }); // o salto grande passa por cima da ponte
  // respingos por cima
  g.fillStyle = 'rgba(235,248,255,0.9)';
  for (let i = f.sp.length - 1; i >= 0; i--) {
    const q = f.sp[i]; q.a += dt; q.vy += 120 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.a > q.l) { f.sp.splice(i, 1); continue; }
    g.globalAlpha = 1 - q.a / q.l; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
  }
  g.globalAlpha = 1;
}
function hsh(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }

// árvore ao vento: cada faixa de 2px balança mais quanto mais alta (a base fica parada), em passos inteiros para manter o pixel art nítido
function swayDraw(g, im, x, y, amp, ph, t) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, A = amp * (World.wind || 0.5);
  if (A < 0.3) { g.drawImage(im, x, y); return; }
  for (let ry = 0; ry < h; ry += 2) {
    const k = 1 - ry / h, off = Math.round(k * k * A * (0.7 + Math.sin(t * 1.9 + ph - ry * 0.05) * 0.9));
    g.drawImage(im, 0, ry, w, Math.min(2, h - ry), x + off, y + ry, w, Math.min(2, h - ry));
  }
}

// último pixel opaco da imagem (a base real do tronco), guardado em cache
const _yb = new Map();
function yardBottom(im) {
  if (_yb.has(im)) return _yb.get(im);
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const q = c.getContext('2d'); q.drawImage(im, 0, 0);
  const d = q.getImageData(0, 0, c.width, c.height).data; let bot = c.height - 1;
  for (let y = c.height - 1; y >= 0; y--) { let any = false; for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 60) { any = true; break; } if (any) { bot = y; break; } }
  _yb.set(im, bot + 1); return bot + 1;
}

// se o personagem ficou dentro de algo sólido (mapa mudou, posição salva antiga), leva ao ponto livre mais próximo
World.unstick = function () {
  const me = World.me; if (!me || !World.map || boxFree(me.px, me.py)) return false;
  for (let r = 4; r <= 160; r += 4) for (let a = 0; a < 16; a++) {
    const nx = me.px + Math.cos(a * Math.PI / 8) * r, ny = me.py + Math.sin(a * Math.PI / 8) * r;
    if (boxFree(nx, ny)) { me.px = nx; me.py = ny; return true; }
  }
  return false;
};

// ---------- setup ----------
World.init = function () {
  World.canvas = document.getElementById('wcv');
  World.stage = document.getElementById('stage');
  World.ctx = World.canvas.getContext('2d');
  loadChars(); loadArt(); World.titleUI();
  try { const z = localStorage.getItem('dd-zoom'); if (z !== null && +z >= 0 && +z < ZOOMS.length) World.zi = +z; } catch (e) {}
  World.setMap('campus');
  // salva onde o personagem está (automático a cada poucos segundos e no botão SALVAR)
  World.savePos = function (aviso) {
    if (!World.map || !World.me || !MAPS[World.map.id]) return;
    World.unstick();
    Save.pos = { map: World.map.id, x: Math.round(World.me.px), y: Math.round(World.me.py) };
    Save.store();
    if (aviso) toast('Jogo salvo aqui: ' + World.map.name + (World.map.sub ? ' · ' + World.map.sub : '') + '.');
  };
  setInterval(() => { if (World.active && !World.locked) World.savePos(); }, 3000);
  addEventListener('pagehide', () => { if (World.active) World.savePos(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && World.active) World.savePos(); });
  document.getElementById('btn-save').addEventListener('click', () => World.savePos(true));
  World.restorePos = function () {
    const q = Save.pos;
    if (!q || !MAPS[q.map] || !Save.canEnter(q.map.replace(/2$/, '').replace(/_[tu]\d$/, ''))) return;
    World.setMap(q.map);
    if (Number.isFinite(q.x) && Number.isFinite(q.y)) { World.me.px = q.x; World.me.py = q.y; }
    if (!boxFree(World.me.px, World.me.py) && !World.unstick()) World.setMap(q.map);   // posição salva perdida fora do mapa: volta para a entrada
  };

  const keyVec = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  addEventListener('keydown', e => {
    if (!World.active) return;
    if (e.target && /input|textarea/i.test(e.target.tagName)) return;
    const d = keyVec[e.key];
    if (d) { e.preventDefault(); if (!World.held.includes(d)) World.held.push(d); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') { e.preventDefault(); World.interact(); }
  });
  addEventListener('keyup', e => { const d = keyVec[e.key]; if (d) World.held = World.held.filter(x => x !== d); });

  // analógico virtual
  const st = document.getElementById('stick'), kn = document.getElementById('knob');
  const R = () => st.clientWidth / 2 - kn.clientWidth / 2;
  const upd = e => {
    const b = st.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy; const rr = R(), len = Math.hypot(dx, dy);
    if (len > rr) { dx *= rr / len; dy *= rr / len; }
    kn.style.transform = `translate(${dx}px,${dy}px)`;
    World.stick.x = dx / rr; World.stick.y = dy / rr;
  };
  st.addEventListener('pointerdown', e => {
    e.preventDefault(); World.stick.on = true; World.stick.id = e.pointerId;
    try { st.setPointerCapture(e.pointerId); } catch (_) {}
    upd(e);
  });
  st.addEventListener('pointermove', e => { if (World.stick.on && e.pointerId === World.stick.id) { e.preventDefault(); upd(e); } });
  const rel = e => {
    if (e.pointerId !== World.stick.id) return;
    World.stick.on = false; World.stick.x = World.stick.y = 0; kn.style.transform = '';
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => st.addEventListener(ev, rel));
  st.addEventListener('contextmenu', e => e.preventDefault());

  document.getElementById('btn-a').addEventListener('click', () => World.interact());
  const CL = [['auto', 'Clima automático'], ['clear', 'Céu limpo'], ['cloudy', 'Nublado'], ['rain', 'Chuva'], ['storm', 'Tempestade'], ['fog', 'Neblina'], ['night', 'Noite'], ['dusk', 'Entardecer'], ['day', 'Dia']];
  document.getElementById('btn-clima').addEventListener('click', () => {
    World.ci = ((World.ci == null ? 0 : World.ci) + 1) % CL.length; const k = CL[World.ci][0];
    if (k === 'night') Clima.setHour(23); else if (k === 'dusk') Clima.setHour(18.5); else if (k === 'day') Clima.setHour(12); else { Clima.set(k); if (k === 'auto') Clima.setHour(null); }
    toast(CL[World.ci][1] + '.');
  });
  const bg = document.getElementById('btn-gfx');
  if (bg) {
    const lab = () => { bg.textContent = World.gfx === 'baixo' ? 'BAI' : World.gfx === 'medio' ? 'MÉD' : 'ALTO'; };
    lab();
    bg.addEventListener('click', () => {
      World.gfx = World.gfx === 'alto' ? 'medio' : World.gfx === 'medio' ? 'baixo' : 'alto'; lab();
      try { localStorage.setItem('dd-gfx', World.gfx); } catch (e) {}
      World.resize(); Clima.drops && (Clima.drops.length = 0);
      toast(World.gfx === 'baixo' ? 'Gráfico baixo: o mais leve (sem sombras que balançam, sem espuma do rio, chuva bem rala).' : World.gfx === 'medio' ? 'Gráfico médio: mais leve (chuva e névoa mais ralas, resolução menor).' : 'Gráfico alto.');
    });
  }
  document.getElementById('btn-zoom').addEventListener('click', () => {
    World.zi = (World.zi + 1) % ZOOMS.length;
    try { localStorage.setItem('dd-zoom', World.zi); } catch (e) {}
    World.resize();
  });
  if (window.ResizeObserver) new ResizeObserver(() => World.resize()).observe(World.stage);
  addEventListener('resize', () => World.resize());
};

World.updateHud = function () {
  const an = document.getElementById('areaName');
  if (an && World.map) an.textContent = World.map.name + (World.map.sub ? ' · ' + World.map.sub : '') + (World.map.id === 'campus' ? '  *' + Save.count() + '/4' : '');
};

World.gfx = (() => { try { const v = localStorage.getItem('dd-gfx'); return v === 'medio' || v === 'baixo' ? v : 'alto'; } catch (e) { return 'alto'; } })();
World.resize = function () {
  const w = World.stage.clientWidth, h = World.stage.clientHeight;
  if (!w || !h) return;
  const dpr0 = window.devicePixelRatio || 1, dv = dpr0 >= 2.5 ? 2 : 1;
  let dpr = dpr0 / dv;
  const sA = Math.max(1, Math.round(ZOOMS[World.zi] * dpr / 2)); let sT = sA;
  if (World.gfx !== 'alto' && sA >= 2) { sT = Math.ceil(sA / 2); dpr = dpr * sT / sA; }   // Médio: menos pixels para pintar, mesma área do mundo na tela (o CSS amplia)
    // telas muito densas: desenha na metade da resolução e o CSS amplia (pixel art continua nítida, 4x menos pixels para pintar)
  World.canvas.width = Math.round(w * dpr); World.canvas.height = Math.round(h * dpr);
  World.s = sT !== sA ? sT : Math.max(1, Math.round(ZOOMS[World.zi] * dpr / 2));
  const fm = World.map && World.map.fit && World.map.rows;
  if (fm) World.s = Math.max(1, Math.round(100 * Math.max(World.canvas.width / (fm[0].length * TS), World.canvas.height / (fm.length * TS))) / 100);   // o salão cobre a tela inteira, sem faixas pretas; a câmera acompanha você
  if (World.map && World.map.sala3d && typeof Sala3D !== 'undefined') { const M3 = World.map, h3 = M3._r3 ? M3._r3.ch : 300; World.s = Math.max(1, Math.round(100 * Math.max(World.canvas.width / Sala3D.cw(M3), World.canvas.height / h3)) / 100); }   // igual ao refeitório: cobre a tela inteira e a câmera acompanha você
  if (World.map && World.map.zoomMul) World.s = Math.max(1, Math.round(World.s * World.map.zoomMul * 100) / 100);   // salões grandes: câmera mais longe
  World.vw = World.canvas.width / World.s; World.vh = World.canvas.height / World.s;
};

World.setMap = function (id, from) {
  const map = MAPS[id];
  if (typeof Life !== 'undefined' && Save.life) Life.event('visit', { id });
  World.map = map;
  World.resize();
  let fx, fy;
  const door = from && map.rows.join('').length ? findCh(map, from) : null;
  if (door) { fx = door[0] * TS + 8; fy = (door[1] + 1) * TS + FEET_OFF; }
  else { fx = map.spawn[0] * TS + 8; fy = map.spawn[1] * TS + FEET_OFF; }
  const ov = from && map.arrive && map.arrive[from];
  if (ov) { fx = ov[0] * TS + 8; fy = ov[1] * TS + FEET_OFF; }
  World.me.px = fx; World.me.py = fy; World.me.moving = false;
  if (map.kind === 'in') World.me.dir = 'north'; else if (door) World.me.dir = 'south';
  Net.set({ map: id, x: fx, y: fy, dir: World.me.dir });
  World.updateHud();
  World.syncPeers(Net.peers || {});
};
function findCh(map, ch) {
  for (let y = 0; y < map.rows.length; y++) { const x = map.rows[y].indexOf(ch); if (x >= 0) return [x, y]; }
  return null;
}

// tela de carregamento: baixa e prepara as imagens da área e deixa o jogo desenhar alguns quadros por baixo (aquece sombras, rio e chão) antes de mostrar
const LD_TIPS = ['Fale com os alunos (botão A) para duelar.', 'O uniforme sobe de cor conforme você vence duelos.', 'Na chuva o chão molha e as poças aparecem.', 'Os patos e os peixes do rio reagem a você por perto.', 'O botão ALTO/MÉD troca a qualidade do gráfico.', 'O sol muda de lado ao longo do dia, e as sombras acompanham.', 'Dormitórios mais fortes exigem um uniforme melhor.'];
World.prepare = function (map, onP) {
  if (map.trees && !map._arv) { Arv.assign(map); map._arv = 1; }
  const imgs = new Set();
  (map.trees || []).forEach(t => { if (t[3] && Arv.I[t[3]]) { imgs.add(Arv.I[t[3]].a); if (Arv.I[t[3]].b) imgs.add(Arv.I[t[3]].b); } else if (t[2] && typeof YARDIMG !== 'undefined' && YARDIMG[t[2]]) imgs.add(YARDIMG[t[2]]); });
  if (Arv.I.mato) imgs.add(Arv.I.mato.a);
  if (map.riv) { const R = getRA(); [R.sh, R.li[0], R.li[1], R.dr, R.fo, R.co].forEach(i => imgs.add(i)); imgs.add(DUCKIMG); ['nadar', 'comer', 'pular'].forEach(n => FISHIMG[n] && imgs.add(FISHIMG[n])); imgs.add(VFXSPL); imgs.add(VFXMAR); }
  const list = [...imgs].filter(Boolean); let done = 0;
  const one = im => new Promise(res => {
    let fin = false; const ok = () => { if (fin) return; fin = true; done++; onP && onP(done / Math.max(1, list.length)); res(); };
    if (im.complete && im.naturalWidth) { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(ok); return; }
    im.addEventListener('load', () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(ok), { once: true }); im.addEventListener('error', ok, { once: true }); setTimeout(ok, 8000);
  });
  if (map.sala3d && !map._r3) list.push({ complete: false, addEventListener(t, f) { (map._b3 || (map._b3 = Sala3D.build(map).catch(() => { map.sala3d = false; }))).then(() => f()); }, _s3: 1 });
  return Promise.all(list.map(one)).then(() => new Promise(res => {   // prepara as espécies de árvore uma por quadro (tudo de uma vez travava ~100 ms)
    const nm = Object.keys(Arv.I); let i = 0;
    const st = () => { if (i >= nm.length) return res(); try { Arv.get(nm[i++]); } catch (e) {} requestAnimationFrame(st); };
    st();
  }));
};
World.warm = function (frames, onP) {
  World._warm = true;   // com a tela de carga na frente, as sombras podem ser refeitas em maior número por quadro
  return new Promise(res => { let n = 0; const step = () => { n++; onP && onP(n / frames); if (n >= frames) { World._warm = false; res(); } else requestAnimationFrame(step); }; requestAnimationFrame(step); });
};
// carregamento da primeira entrada no jogo (depois do botão iniciar): mesma tela, sobre o mapa onde o personagem está
World.intro = function () {
  const ld = document.getElementById('loading'), map = World.map; if (!ld || !map) return;
  const was = World.locked; World.locked = true; const t0 = performance.now();   // só destrava no fim se não estava travado por outra coisa (cena de abertura)
  ld.querySelector('.ld-name').textContent = map.name + (map.sub ? ' · ' + map.sub : '');
  ld.querySelector('.ld-tip').textContent = LD_TIPS[Math.floor(Math.random() * LD_TIPS.length)];
  ld.querySelector('.ld-st').textContent = 'Carregando…';
  const bar = p => { ld.querySelector('i').style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%'; };
  bar(0); ld.classList.add('on');
  World.prepare(map, p => bar(p * 0.65)).then(() => World.warm(36, p => bar(0.65 + p * 0.35))).then(() => {
    setTimeout(() => { map._loaded = 1; bar(1); ld.classList.remove('on'); if (!was) setTimeout(() => { World.locked = false; }, 160); }, Math.max(0, 700 - (performance.now() - t0)));
  });
};
World.goto = function (id, from) {
  if (World.locked) return;
  World.locked = true; World.stick.x = World.stick.y = 0;
  const fade = document.getElementById('fade'), ld = document.getElementById('loading');
  fade.classList.add('on');
  setTimeout(() => {
    const map = MAPS[id], first = !map._loaded, t0 = performance.now();
    const bar = p => { if (ld) ld.querySelector('i').style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%'; };
    if (ld) {
      ld.querySelector('.ld-name').textContent = map.name + (map.sub ? ' · ' + map.sub : '');
      ld.querySelector('.ld-tip').textContent = LD_TIPS[Math.floor(Math.random() * LD_TIPS.length)];
      ld.querySelector('.ld-st').textContent = first ? 'Carregando…' : 'Entrando…'; bar(0); ld.classList.add('on');
    }
    World.setMap(id, from);
    requestAnimationFrame(() => fade.classList.remove('on'));
    if (typeof Som !== 'undefined' && Music.on) Som.play('porta', 0.6, 1);
    if (typeof Music !== 'undefined' && (Music.theme === 'camp' || Music.theme === 'ref')) Music.play(MAPS[id].theme === 'refeitorio' ? 'ref' : 'camp');
    World.prepare(map, p => bar(p * 0.65)).then(() => World.warm(first ? 36 : 4, p => bar(0.65 + p * 0.35))).then(() => {
      const wait = Math.max(0, (first ? 550 : 100) - (performance.now() - t0));
      setTimeout(() => {
        map._loaded = 1; bar(1);
        World.warpCd = World.t + 600;
        const a = document.getElementById('area');
        a.textContent = map.name + (map.sub ? ' · ' + map.sub : ''); a.classList.add('show');
        setTimeout(() => a.classList.remove('show'), 1800);
        if (ld) ld.classList.remove('on');
        setTimeout(() => { World.locked = false; }, 160);
      }, wait);
    });
  }, 240);
};

// aviso ao entrar num dormitório bem acima do seu uniforme (pede confirmação uma vez por sessão)
World.warned = {};
World.warn = function (dest, go) {
  return false;                                   // aviso removido: entra direto, sem pedir confirmação
  const t = MAPS[dest] && MAPS[dest].tier, r = Save.rank();
  if (!t || t > 4 || t <= r + 1 || World.warned[dest]) return false;
  World.dialog({ title: 'Cuidado!', text: 'Os duelistas do ' + MAPS[dest].name + ' são muito mais fortes que o seu uniforme. Você pode perder bastante. Tem certeza?', buttons: [
    { label: 'Entrar mesmo assim', fn: () => { World.warned[dest] = 1; go(); } }, { label: 'Voltar', alt: true }] });
  return true;
};

// viagem direta pela tela de mapa
World.travel = function (id) {
  if (World.locked || !MAPS[id]) return false;
  if (!Save.canEnter(id)) { toast(gateTxt(id) + '.'); return false; }
  if (World.map.id === id) return true;
  if (World.warn(id, () => World.goto(id, null))) return true;
  World.goto(id, null);
  return true;
};

// ao sair de qualquer lugar (dormitórios, escola, loja, arena) para a praça, abre o mapa para escolher o destino (como no Tag Force)
World.mapHook = function () {
  if (World._mapHook || typeof MapUI === 'undefined') return; World._mapHook = true;
  const DORMS = ['rubi', 'ambar', 'safira', 'esmeralda'], here = id => World.map && World.map.id.replace(/2$/, '') === id;
  const stepBack = () => {                       // volta um passinho para dentro, para a porta não disparar de novo
    const m = World.me, V = { north: [0, 1], 'north-east': [-1, 1], east: [-1, 0], 'south-east': [-1, -1], south: [0, -1], 'south-west': [1, -1], west: [1, 0], 'north-west': [1, 1] }[m.dir] || [0, -1];
    m.px += V[0] * 14; m.py += V[1] * 14; World.warpCd = World.t + 1500;
  };
  const g0 = World.goto, c0 = MapUI.close, p0 = MapUI.pick, r0 = MapUI.refresh;
  World.goto = function (id, from) {
    const cur = World.map && World.map.id.replace(/2$/, '');
    if (id === 'campus' && World.map && World.map.kind === 'in' && performance.now() > (World._mpT || 0) && !World.locked) { MapUI._ex = true; MapUI.open(); return; }
    return g0.call(World, id, from);
  };
  MapUI.close = function () { c0.apply(MapUI, arguments); if (MapUI._ex) { MapUI._ex = false; stepBack(); } };
  MapUI.pick = function (l) {
    const ex = MapUI._ex, ok = Save.canEnter(l.id), same = here(l.id);
    if (ok && !same) { MapUI._ex = false; World._mpT = performance.now() + 5000; }   // viagem escolhida no mapa: não abrir de novo
    p0.call(MapUI, l);
    if (ex && ok && same) { MapUI._ex = false; stepBack(); }
  };
  MapUI.refresh = function () { r0.apply(MapUI, arguments); if (MapUI._ex) MapUI.info('<b>Para onde agora?</b> Toque num lugar para ir até lá, ou feche o mapa para ficar no dormitório.'); };
};
World.start = function () {
  World.mapHook();
  World.active = true; World.last = performance.now();
  World.resize();
  requestAnimationFrame(World.loop);
};
World.pause = function () { World.active = false; World.held = []; World.stick.x = World.stick.y = 0; };
World.resume = function () { if (!World.active) World.start(); };

World.syncPeers = function (map) {
  const out = {};
  Object.values(map).forEach(p => {
    const old = World.peers[p.id];
    out[p.id] = Object.assign(p, { rx: old ? old.rx : p.x, ry: old ? old.ry : p.y, dist: old ? old.dist : 0, moving: false });
  });
  World.peers = out;
  const n = Object.keys(out).length + 1;
  const el = document.getElementById('online');
  if (el) el.textContent = Net.ok ? n : 'solo';
};

World.interact = function () {
  if (!World.active || World.locked) return;
  const m = World.me, near = (x, y) => Math.hypot(x - m.px, y - m.py);
  let best = null, bd = 28;
  (World.map.spots || []).forEach(o => { const d = near(o.x * TS + 8, o.y * TS + FEET_OFF + 10); if (d < 30) { bd = d; best = { obj: o }; } });
  World.map.npcs.forEach(n => { const d = near(n.x * TS + 8, n.y * TS + FEET_OFF); if (d < (n.shop ? 66 : bd)) { bd = d; best = { npc: n }; } });
  Object.values(World.peers).forEach(p => { if (p.map !== World.map.id) return; const d = near(p.rx, p.ry); if (d < bd) { bd = d; best = { peer: p }; } });
  if (typeof Guia !== 'undefined' && Guia.interact(m)) return;
  if (typeof Gato !== 'undefined' && Gato.interact(m.px, m.py, !!best)) return;
  if (typeof Maquina !== 'undefined' && Maquina.interact(m.px, m.py)) return;
  if (typeof Sala !== 'undefined' && Sala.interact(m, !!best)) return;
  if (!best) return;
  if (best.obj) { Life.spot(best.obj.id); return; }
  if (best.npc) {
    const npc = best.npc;
    if (typeof Achados !== 'undefined' && Achados.deliver(npc)) return;
    npc.dir = dir8(m.px - (npc.x * TS + 8), m.py - (npc.y * TS + FEET_OFF));
    if (npc.aula) {
      const L = Life.L, an = L.aulaDia && L.aulaDia.day === L.day ? L.aulaDia.n : 0;
      World.dialog({ title: npc.name, text: an >= 2 ? 'Por hoje chega de aula. Volte amanhã, depois de dormir.' : npc.hello + (an === 1 ? ' (Aula da tarde.)' : ' (Aula da manhã.)'), buttons: (an >= 2 ? [] : [{ label: 'Assistir à aula', fn: () => setTimeout(() => Life.aula(), 30) }]).concat([{ label: 'Quiz de duelo', fn: () => setTimeout(() => QuizSol.start(), 30) }, { label: 'Sair', alt: true }]) });
      return;
    }
    if (npc.shop) {
      if (typeof Gato !== 'undefined' && Gato.perola(npc)) return;
      World.dialog({ title: npc.name, text: npc.hello, voice: 'hello_' + npc.id, buttons: [
        { label: 'Comprar pacotes', fn: () => setTimeout(() => CardsUI.open('shop'), 30) },
        { label: 'Lanches', fn: () => setTimeout(() => Life.shopFood(), 30) },
        { label: 'Montar deck', fn: () => setTimeout(() => CardsUI.open('deck'), 30) },
        ...(typeof Gato !== 'undefined' ? Gato.extraBtn() : []),
        { label: 'Sair', alt: true },
      ] });
      return;
    }
    Life.event('talk', { id: npc.id });
    if (Life.talkHook(npc.id)) return;
    const fl = FRIENDS[npc.id] ? ' ' + Life.hearts(npc.id) : '';
    const btns = [{ label: 'Duelar!', fn: () => { if (!World.onNPC) return; if (Save.deckValid() && World.duelIntro) World.duelIntro(npc, () => World.onNPC(npc)); else World.onNPC(npc); } }];
    if (FRIENDS[npc.id]) { Life.addFriend(npc.id, 0, true); btns.push({ label: 'Dar presente', fn: () => setTimeout(() => Life.gift(npc.id), 30) }); }
    btns.push({ label: 'Agora não', alt: true });
    World.dialog({ title: npc.name + fl, text: npc.hello, voice: 'hello_' + npc.id, buttons: btns });
    return;
  }
  const peer = best.peer;
  if (peer.st === 'duel') { toast(peer.name + ' está em duelo.'); return; }
  World.dialog({ title: peer.name, text: 'Outro jogador! Quer desafiar ' + peer.name + ' para um duelo?', buttons: [
    { label: 'Desafiar', fn: () => World.onPeer && World.onPeer(peer) },
    { label: 'Cancelar', alt: true },
  ] });
};

World.dialog = function (o) {
  const box = document.getElementById('dlg');
  World.locked = true; World.held = []; World.stick.x = World.stick.y = 0;
  box.innerHTML = '';
  box.append(h('div', 'dtitle', o.title), h('div', 'dtext', o.text));
  if (typeof Voice !== 'undefined') { if (o.voice) Voice.say(o.voice, o.title, o.text, o.tts); else Voice.stop(); }
  const row = h('div', 'dbtn');
  (o.buttons || [{ label: 'Ok' }]).forEach(b => {
    const bt = h('button', 'btn' + (b.alt ? ' alt' : ''), b.label);
    bt.onclick = () => { World.closeDialog(); if (b.fn) b.fn(); };
    row.append(bt);
  });
  box.append(row);
  box.classList.remove('hidden');
};
World.closeDialog = function () {
  if (typeof Voice !== 'undefined') Voice.stop();
  document.getElementById('dlg').classList.add('hidden');
  World.locked = false;
};

// ---------- loop ----------
World.input = function () {
  const k = World.held;
  let x = (k.includes('right') ? 1 : 0) - (k.includes('left') ? 1 : 0);
  let y = (k.includes('down') ? 1 : 0) - (k.includes('up') ? 1 : 0);
  if (x || y) { const l = Math.hypot(x, y); return [x / l, y / l, 1]; }
  const s = World.stick, len = Math.hypot(s.x, s.y);
  if (len < 0.2) return [0, 0, 0];
  return [s.x / len, s.y / len, 0.55 + 0.45 * Math.min(1, len)];
};

World.climb = function (up, to, from) {
  const m = World.me, sx = (World.map.fac && World.map.fac.sx) || 26, cx = (sx + 1) * TS + 8;
  World.stick.x = World.stick.y = 0; World.held = [];
  World.locked = true;
  World.climbing = { up, to, from, t: 0, dur: 1100, x0: m.px, y0: m.py, x1: cx, y1: up ? 6 * TS + 12 : 9 * TS + 6 };
};
World.loop = function (now) {
  if (!World.active) return;
  const dt = Math.min(50, now - World.last); World.last = now; World.t += dt; World.dt = dt;
  const _p0 = performance.now(); World._p0 = _p0;
  const m = World.me; let moved = 0;
  const cl = World.climbing;
  if (cl) {                                   // subindo ou descendo a escada andando, sem pular a cena
    cl.t += dt; const k = Math.min(1, cl.t / cl.dur), kx = Math.min(1, k * 3);
    const ox = m.px, oy = m.py;
    m.px = cl.x0 + (cl.x1 - cl.x0) * kx; m.py = cl.y0 + (cl.y1 - cl.y0) * k;
    m.dir = cl.up ? 'north' : 'south'; m.dist += Math.hypot(m.px - ox, m.py - oy); m.moving = true;
    Net.set({ x: m.px, y: m.py, dir: m.dir });
    if (k >= 1) { World.climbing = null; m.moving = false; World.locked = false; World.goto(cl.to, cl.from); }
  }
  if (!World.locked && !cl) {
    const [ix, iy, mag] = World.input();
    if (mag) {
      m.dir = dir8(ix, iy);
      const step = SPEED * mag * (typeof Corrida !== 'undefined' ? m._rv || 1 : 1) * dt / 1000, ox = m.px, oy = m.py;
      if (boxFree(m.px + ix * step, m.py)) m.px += ix * step;
      if (boxFree(m.px, m.py + iy * step)) m.py += iy * step;
      moved = Math.hypot(m.px - ox, m.py - oy);
      m.dist += moved;
    }
    m.moving = moved > 0.01;
    if (typeof Corrida !== 'undefined') m._rv = Corrida.tick(m, dt, m.moving, !!(typeof Gato !== 'undefined' && Gato.petting()), mag);
    if (m.moving) Net.set({ x: m.px, y: m.py, dir: m.dir });
    // portas
    if (World.t > World.warpCd) {
      const ch = tileAt(World.map, Math.floor(m.px / TS), Math.floor((m.py - 3) / TS));
      if (World.map.kind === 'out' && World.map.warps[ch]) {
        const dest = World.map.warps[ch];
        if (!Save.canEnter(dest)) {
          m.py += 12; World.warpCd = World.t + 1500;
          toast(gateTxt(dest) + '.');
        } else if (World.warn(dest, () => World.goto(dest, ch))) { m.py += 12; World.warpCd = World.t + 1500; }
        else World.goto(dest, ch);
      }
      else if (World.map.kind === 'in' && ch === 'E') World.goto(World.map.exitTo || 'campus', World.map.exit);
      else if (World.map.kind === 'in' && World.map.warps && World.map.warps[ch]) World.goto(World.map.warps[ch], ch);
      else if (World.map.kind === 'in' && ch === 'U') World.climb(true, World.map.id + '2', 'H');
      else if (World.map.kind === 'in' && ch === 'H') World.climb(false, World.map.id.replace(/2$/, ''), 'U');
    }
  } else if (!cl) { m.moving = false; if (typeof Corrida !== 'undefined') m._rv = Corrida.tick(m, dt, false, true); }

  for (const id in World.peers) { const p = World.peers[id];
    const dx = p.x - p.rx, dy = p.y - p.ry, d = Math.hypot(dx, dy);
    if (d > 80) { p.rx = p.x; p.ry = p.y; p.moving = false; continue; }
    const k = Math.min(1, dt / 110);
    p.rx += dx * k; p.ry += dy * k;
    p.moving = d > 0.8; if (p.moving) p.dist += Math.hypot(dx * k, dy * k);
  }
  World.ambient();
  World.stepWalkers(dt);
  if (typeof Gato !== 'undefined') Gato.update(dt);
  if (typeof Achados !== 'undefined') Achados.update(dt);
  if (typeof Guia !== 'undefined') Guia.update(dt);
  if (typeof Sala !== 'undefined') Sala.update(dt);
  if (typeof Loja !== 'undefined' && Loja.update) Loja.update(dt);
  World.draw();
  { // contador de FPS e perfil: toque para trocar o modo (compacto, por parte, por parte com GPU, escondido)
    const F = World._fps || (World._fps = { n: 0, t0: now, el: null, cost: 0, worst: 0, hide: false });
    if (typeof Lag !== 'undefined') Lag.tick(dt, now, performance.now() - _p0);
    F.n++; F.cost += performance.now() - _p0; if (dt > F.worst) F.worst = dt; if (P.log) P.log.dts.push(dt);
    if (now - F.t0 >= 500) {
      if (!F.el) {
        F.el = document.createElement('div'); F.el.id = 'fps';
        F.el.style.cssText = 'position:absolute;left:4px;top:4px;z-index:30;font:bold 10px/1.25 monospace;color:#8f8;background:rgba(0,0,0,.68);padding:3px 6px;border-radius:4px;pointer-events:auto;white-space:pre;max-width:96%';
        F.el.onclick = () => { P.mode = (P.mode + 1) % 4; if (P.mode === 3) { F.hide = true; F.el.style.display = 'none'; } else { F.hide = false; F.el.style.display = 'block'; } P.acc = {}; P.cnt = {}; P.frames = 0; };
        const st = document.getElementById('stage'); if (st) st.appendChild(F.el);
        F.btn = document.createElement('button'); F.btn.textContent = 'LOG'; F.btn.style.cssText = 'position:absolute;right:6px;top:4px;z-index:31;font:bold 11px monospace;background:#2a3a8a;color:#fff;border:1px solid #8aa;border-radius:5px;padding:4px 8px';
        F.btn.onclick = e => { e.stopPropagation(); World.logPerf(); }; if (st) st.appendChild(F.btn);
      }
      const fps = F.n * 1000 / (now - F.t0), c = F.cost / F.n;
      let txt = fps.toFixed(0) + ' FPS · ' + c.toFixed(1) + ' ms · pior ' + F.worst.toFixed(0) + (P.mode === 1 ? '  [por parte]' : P.mode === 2 ? '  [por parte+GPU: mais lento]' : '');
      if (P.mode === 1 || P.mode === 2) {
        const fr = Math.max(1, P.frames), rows = Object.keys(P.acc).map(k => [k, P.acc[k] / fr, P.cnt[k] / fr]).sort((a, b) => b[1] - a[1]), tot = rows.reduce((s, r) => s + r[1], 0);
        txt += '\ndesenho total ' + tot.toFixed(1) + ' ms';
        rows.slice(0, 16).forEach(r => { const bar = '█'.repeat(Math.min(14, Math.round(r[1] / Math.max(0.1, tot) * 28))); txt += '\n' + r[1].toFixed(2).padStart(5) + ' ' + bar + ' ' + r[0] + (r[2] > 1.05 ? ' x' + r[2].toFixed(0) : ''); });
        const nT = World.map && World.map.trees ? World.map.trees.length : 0; txt += '\n' + (World.map ? World.map.id : '') + ' · árvores ' + nT + ' · tela ' + World.canvas.width + 'x' + World.canvas.height + ' · escala ' + World.s;
      }
      F.el.textContent = txt;
      F.el.style.color = fps >= 50 ? '#8f8' : fps >= 30 ? '#fd6' : '#f77';
      F.n = 0; F.cost = 0; F.worst = 0; F.t0 = now; P.acc = {}; P.cnt = {}; P.frames = 0;
    }
  }
  requestAnimationFrame(World.loop);
};

// ---------- personagens que andam sozinhos (cenas) ----------
World.walkers = [];
// refeitório: depois de comer, os alunos passeiam pelo corredor central e pela área livre perto da entrada
World.ambient = function () {
  const map = World.map;
  if (map && map.id === 'campus') { World.pracaTick(); return; }
  if (!map || !/_ref$/.test(map.id) || World.locked) return;
  const A = { x: [6.6, 10.4], y: [6.9, 18.5] }, B = { x: [1.5, 14.5], y: [19.6, 23.4] };
  const rnd = (a, b) => a + Math.random() * (b - a), inA = n => n.y < 19.2, cl = x => Math.min(10.4, Math.max(6.6, x));
  const pathTo = (n, toA, tx, ty) => inA(n) === toA ? [[tx, ty]] : !toA ? [[cl(n.x), 19.3], [tx, ty]] : [[cl(n.x), n.y], [tx, 18.5], [tx, ty]];
  const near = n => Math.hypot(World.me.px - (n.x * TS + 8), World.me.py - (n.y * TS + FEET_OFF)) < 44;
  // gente chegando pela porta e saindo depois de comer
  if (!map._vt) map._vt = World.t + 5000;
  if (World.t > map._vt) {
    map._vt = World.t + 8000 + Math.random() * 9000;
    const vis = map.npcs.filter(n => n.vis && !near(n) && !World.walkers.some(w => w.n === n));
    if (map.npcs.length < 11 && (Math.random() < 0.65 || !vis.length)) {
      const P = [['Rui', 'leo', 20], ['Ana', 'mia', 300], ['Téo', 'bruno2', 80], ['Lia', 'vera2', 170], ['Caco', 'caio2', 210], ['Bia', 'nico2', 340]], p = P[(map._vi = (map._vi || 0) + 1) % P.length];
      const dk = { rubi: 'rubi', ambar: 'ambar', safira: 'safira', esmeralda: 'esm' }[map.id.split('_')[0]], sp = dk ? 'd_' + dk + '_' + 'mfmfmf'[map._vi % 6] + (1 + map._vi % 5) : p[1];   // só gente do uniforme do próprio dormitório
      const n = npc('vis' + map._vi + '_' + map.id, p[0], sp, dk ? 0 : p[2], [8, 28], 0.45 + Math.random() * 0.35, 'Cheguei agora! Vou pegar a bandeja, depois eu duelo.');
      n.dir = 'north'; n.vis = true; n.el = map.npcs[1].el; n.style = 'mix'; NPC_STYLE_EXTRA[n.id] = [n.el, n.style];
      map.npcs.push(n);
      World.walk(n, [[8, 22.2], [8, 7.0]], () => { n.dir = 'north'; n._wt = World.t + 2500; }, 34);
    } else if (vis.length) {
      const n = vis[Math.floor(Math.random() * vis.length)];
      const path = inA(n) ? [[cl(n.x), 19.3], [8, 22.5], [8, 28.4]] : [[8, n.y], [8, 28.4]];
      World.walk(n, path, () => { map.npcs = map.npcs.filter(o => o !== n); }, 34);
    }
  }
  map.npcs.forEach(n => {
    if (n.fixo || World.walkers.some(w => w.n === n)) return;
    if (!n._wt) n._wt = World.t + 1200 + Math.random() * 3500;
    if (World.t < n._wt) return;
    n._wt = World.t + 2500 + Math.random() * 5500;
    if (near(n)) return;
    if (Math.random() < 0.3) {                                   // vai pegar ou devolver a bandeja no balcão
      const tx = rnd(6.8, 10.2);
      World.walk(n, pathTo(n, true, tx, 6.95), () => { n.dir = 'north'; n._wt = World.t + 3500; }, 26 + Math.random() * 10);
      return;
    }
    const toA = Math.random() < 0.45, T = toA ? A : B;
    World.walk(n, pathTo(n, toA, rnd(T.x[0], T.x[1]), rnd(T.y[0], T.y[1])), null, 26 + Math.random() * 10);
  });
};
// Praça Central: os alunos que passeiam vão e voltam pelo seu trecho da avenida (ou da praça)
World.pracaTick = function () {
  const map = World.map; if (World.locked || !map.pass) return;
  const near = n => Math.hypot(World.me.px - (n.x * TS + 8), World.me.py - (n.y * TS + FEET_OFF)) < 44;
  map.pass.forEach(n => {
    if (World.walkers.some(w => w.n === n)) return;
    if (!n._wt) n._wt = World.t + 500 + Math.random() * 4000;
    if (World.t < n._wt) return;
    n._wt = World.t + 1500 + Math.random() * 4500;
    if (near(n)) return;
    const R = n.rng, tx = R[0] + Math.random() * (R[1] - R[0]);
    World.walk(n, [[tx, n.y]], () => { n.dir = Math.random() < 0.5 ? 'south' : 'north'; }, 20 + Math.random() * 10);
  });
};
// Pátio: cada dupla duela com monstros em holograma (azulado, com linhas e tremida) entre os dois, que avançam e dão um clarão no choque
World.holos = function (ents, g, map) {
  if (map.id !== 'campus') return;
  const H = World._hl || (World._hl = {});
  const pairs = map._pairs || (map._pairs = (() => { const o = {}; map.npcs.forEach(n => { if (n.mat != null) (o[n.mat] = o[n.mat] || []).push(n); }); return Object.values(o).filter(a => a.length === 2); })());
  const get = id => {
    const o = H[id] || (H[id] = { im: ldImg('img/mon/' + id + '.png'), c: null });
    if (o.c || !o.im.complete || !o.im.naturalWidth) return o.c;
    const c = document.createElement('canvas'); c.width = c.height = 44; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(o.im, 0, 0, 44, 44); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(70,225,255,.42)'; x.fillRect(0, 0, 44, 44);
    x.globalCompositeOperation = 'destination-out'; for (let y = 1; y < 44; y += 4) x.fillRect(0, y, 44, 1);
    return (o.c = c);
  };
  pairs.forEach(([a, b], k) => {
    const T = World.t / 1000 + k * 1.7, cyc = (T % 5) / 5, ax = a.x * TS + 8, bx = b.x * TS + 8, fy = a.y * TS + FEET_OFF, mid = (ax + bx) / 2;
    const lunge = cyc > 0.55 && cyc < 0.75 ? Math.sin((cyc - 0.55) / 0.2 * Math.PI) : 0, hit = cyc > 0.63 && cyc < 0.7;
    ents.push({ k: 'holo', y: fy + 3, f: () => {
      g.save();
      [[a, mid - 15 + lunge * 10, 1, ax], [b, mid + 15 - lunge * 10, -1, bx]].forEach(([n, x, fl, sx]) => {
        const c = get(n.holo); if (!c) return;
        const y = fy - 52 + Math.sin(T * 3 + k) * 1.5, hx = sx + fl * 7, hy = fy - 14;
        g.globalAlpha = 0.2; g.fillStyle = '#5af0ff'; g.beginPath(); g.moveTo(hx, hy); g.lineTo(x - 10, y + 38); g.lineTo(x + 10, y + 38); g.closePath(); g.fill();
        g.globalAlpha = 0.88 + 0.1 * Math.sin(World.t / 90 + k) - (Math.random() < 0.04 ? 0.4 : 0);
        if (fl < 0) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(c, -22, Math.round(y)); g.restore(); } else g.drawImage(c, Math.round(x) - 22, Math.round(y));
      });
      if (hit) { const cx = Math.round(mid), cy = Math.round(fy - 26); g.globalAlpha = 0.9; g.fillStyle = '#fff'; g.fillRect(cx - 1, cy - 7, 2, 14); g.fillRect(cx - 7, cy - 1, 14, 2); g.fillStyle = '#7ff3ff'; g.fillRect(cx - 4, cy - 4, 2, 2); g.fillRect(cx + 3, cy - 4, 2, 2); g.fillRect(cx - 4, cy + 3, 2, 2); g.fillRect(cx + 3, cy + 3, 2, 2); }
      g.restore();
    } });
  });
};
World.walk = function (n, path, cb, spd) {
  World.walkers = World.walkers.filter(w => w.n !== n);
  World.walkers.push({ n, path: path.slice(), cb, v: spd || 50 });
};
World.walking = () => World.walkers.length > 0;
World.stepWalkers = function (dt) {
  World.walkers = World.walkers.filter(w => {
    const n = w.n;
    let left = w.v * dt / 1000;
    while (left > 0 && w.path.length) {
      const [tx, ty] = w.path[0], dx = (tx - n.x) * TS, dy = (ty - n.y) * TS, d = Math.hypot(dx, dy);
      n.dir = dir8(dx, dy);
      if (d <= left) { n.x = tx; n.y = ty; n.dist = (n.dist || 0) + d; left -= d; w.path.shift(); }
      else { n.x += dx / d * left / TS; n.y += dy / d * left / TS; n.dist = (n.dist || 0) + left; left = 0; }
    }
    n.moving = w.path.length > 0;
    if (!w.path.length) { if (w.cb) w.cb(); return false; }
    return true;
  });
};
World.faceMe = function (n) { n.dir = dir8(World.me.px - (n.x * TS + 8), World.me.py - (n.y * TS + FEET_OFF)); };

const AMP_ARV = { carvalho: 2.2, pinheiro: 1.6, betula: 2.8, arbusto: 1.1, juncos: 2.4, banco: 0, lampiao: 0 };
const _CDX = [-9, -3, 3, 9], _CDY = [-36, -26, -16, -6];
function coberto(behind, m) {   // o personagem está atrás da copa de alguma árvore? (laços simples, sem criar arrays nem funções a cada quadro)
  for (let i = 0; i < behind.length; i++) {
    const b = behind[i]; if (!(b.by > m.py && b.y < m.py)) continue;
    for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) if (Arv.hit(b, m.px + _CDX[a], m.py + _CDY[c])) return true;
  }
  return false;
}
World.draw = function () {
  const g = World.ctx, m = World.me, map = World.map, s = World.s;
  const cv = World.canvas;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  const mw = map.sala3d ? Sala3D.cw(map) : map.rows[0].length * TS, mh = map.sala3d ? (map._r3 ? map._r3.ch : Sala3D.ch(map)) : map.rows.length * TS;
  const mcv = mapCanvas(map);
  // se o mapa cobre a tela toda e não tem nenhum pixel transparente, o fundo escuro nunca aparece: não precisa pintar a tela antes (mesmo resultado)
  if (!(mcv && mw >= World.vw && mh >= World.vh && mapOpaque(mcv))) { g.fillStyle = '#05060f'; g.fillRect(0, 0, cv.width, cv.height); }
  let cx = snap(m.px - 16) + 16, cy = snap(m.py - 31) + 21;   // mesmo arredondamento do sprite: sem tremor
  if (map.sala3d && map._r3) { const pj = map._r3.proj(m.px, m.py); cx = pj[0]; cy = pj[1] - 14; }   // câmera presa no personagem, sem arredondar
  const sn3 = snap, camX = mw <= World.vw ? -sn3((World.vw - mw) / 2) : sn3(Math.max(0, Math.min(mw - World.vw, cx - World.vw / 2)));
  const camY = mh <= World.vh ? -sn3((World.vh - mh) / 2) : sn3(Math.max(0, Math.min(mh - World.vh, cy - World.vh / 2)));
  g.setTransform(s, 0, 0, s, -camX * s, -camY * s);
  g.imageSmoothingEnabled = false;
  P.begin(g);
  World.wind = Clima.wind(World.t / 1000);
  if (!mcv) return;
  if (World._calib) { World._calib = false; try { World.calibrar(g, mcv); } catch (e) {} }
  { // só a parte do mapa que aparece na tela (antes desenhava o mapa inteiro a cada quadro)
    const sx = Math.max(0, Math.floor(camX) - 1), sy = Math.max(0, Math.floor(camY) - 1), sw = Math.min(mcv.width - sx, Math.ceil(World.vw) + 3), sh = Math.min(mcv.height - sy, Math.ceil(World.vh) + 3);
    if (map.sala3d && map._r3) g.drawImage(map._r3.fundo, 0, 0, map._r3.fundo.width, map._r3.fundo.height, 0, 0, mw, mh);
    else if (sw > 0 && sh > 0 && !(World.off && World.off.terreno)) g.drawImage(mapBM(map, mcv) || mcv, sx, sy, sw, sh, sx, sy, sw, sh);
  }
  P.lap('terreno (mapa base)');
  const OFF = World.off || (World.off = {});   // teste de peso (painel LAG): camadas desligadas só enquanto o teste durar
  if (map.riv && !OFF.rio) drawRiver(g, map.riv, World.t / 1000, camX, camY, mcv);
  if (!OFF.chao) Natureza.chao(g, map, camX, camY, World.vw, World.vh, World.t / 1000, World.dt || 16);
  P.lap('chão: flores, poças, grama');

  if (map.labels) map.labels.forEach(l => World.tag(g, l[0], l[1] * TS, l[2] * TS, '#ffffff'));

  const ents = [];
  if (map.objs) map.objs.forEach(o => ents.push({ k: 'objetos', y: o.s, f: () => { const im = ART[o.im]; if (im && im.width && o.ns) { g.drawImage(im, o.x, o.y); return; } if (im && im.width) comboShadow(g, im, null, 0, o.x, o.y, im.width, im.height, o.x + im.width / 2, o.s - 1, o.im !== 'bed' ? [[Math.round(Math.max(5, im.width * 0.3)), 2, 0.22]] : [], 0.28); g.drawImage(im, o.x, o.y); } }));
  if (map.trees && !map._arv) { Arv.assign(map); map._arv = 1; }
  const behind = World._behind || (World._behind = []); behind.length = 0;
  if (map.trees) map.trees.forEach(tr => {
    const tx = tr[0], ty = tr[1], k = tr[2], R = tr[3] ? Arv.get(tr[3]) : null;
    const im = !R && k && typeof YARDIMG !== 'undefined' && YARDIMG[k] && YARDIMG[k].naturalWidth ? YARDIMG[k] : null;
    const iw = R ? R.w : im ? im.naturalWidth : 32, ih = R ? R.h : im ? im.naturalHeight : 32, tw = k === 'banco' ? 2 : 1;
    const bb = R ? R.h : im ? yardBottom(im) : 0, x = Math.round(tx * TS + 8 * tw - iw / 2), y = R || im ? ty * TS + 15 - bb : ty * TS + 16 - 32, cx = x + iw / 2, by = ty * TS + 14;
    if (x + iw < camX || x > camX + World.vw || y + ih < camY || y > camY + World.vh) return;
    const pic = R ? R.still : im || ART.tree, sh = R ? Math.round(iw * 0.16) : k === 'juncos' ? 5 : k === 'carvalho' ? 12 : k === 'banco' ? 11 : k === 'arbusto' ? 7 : k === 'lampiao' ? 3 : 8;
    const amp = AMP_ARV[k]; const am = amp === undefined ? 1.6 : amp, ph = (tx * 13 + ty * 7) % 6.28;
    if (R) behind.push({ sp: tr[3], x, y, by });
    ents.push({ k: 'árvores', y: by, f: () => { { const fa = R ? Arv.frame(tr[3], World.t / 1000, ph, World.wind || 0.5) : null; if (fa) treeShadows(g, fa, x, y, iw, ih, cx, by, sh); else { shadow(g, cx, by, sh, 3, 0.34); shadow(g, cx, by, Math.round(sh * 0.6), 2, 0.3); castShadow(g, pic, x, y, iw, ih, cx, by, 0.3, 0.7, 0.3); } } if (R) Arv.draw(g, tr[3], x, y, World.t / 1000, ph, World.wind || 0.5); else swayDraw(g, pic, x, y, am, ph, World.t / 1000); } });
  });
  Arv.mato(map).forEach(o => {
    if (o.x < camX - 20 || o.x > camX + World.vw + 20 || o.y < camY || o.y > camY + World.vh + 30) return;
    ents.push({ k: 'mato', y: o.y, f: () => Arv.drawMato(g, o, World.t / 1000, World.wind || 0.5, Math.hypot(m.px - o.x, m.py - o.y) < 16) });
  });
  if (map.blds) map.blds.forEach(([bx, by, hue]) => {
    const bottom = (by + 5) * TS, x = bx * TS + 56 - 64, y = bottom - 118;
    ents.push({ k: 'prédios', y: bottom - 2, f: () => g.drawImage(hue ? tinted(ART.house, hue) : ART.house, x, y) });
  });
  map.npcs.forEach(n => {
    const fx = n.x * TS + 8, fy = n.y * TS + FEET_OFF;
    ents.push({ k: 'NPCs', y: fy, x: fx, f: () => {
      const nd = typeof Giro !== 'undefined' ? Giro.dir(n) : n.dir; const dn = () => drawSpr(g, CH[n.spr], nd, !!n.moving, fx, fy, n.hue, n.dist || 0, false, World.introFrame(n.spr, n, nd)); if (typeof Giro !== 'undefined') Giro.wrap(g, n, fx, fy, nd, dn); else dn();
      if (!n.sala || Math.hypot(m.px - fx, m.py - fy) < 30) World.tag(g, n.name + (Save.won[n.id] ? ' *' : ''), fx, fy - 44, Save.won[n.id] ? '#7dff9a' : '#ffd35e');   // na sala grande só o nome de quem está perto
      if (!World.locked && Math.hypot(m.px - fx, m.py - fy) < 40) World.tag(g, '!', fx, fy - 53 + Math.round(Math.sin(World.t / 180) * 1.5), '#ff6fa8');
    } });
  });
  if (typeof Gato !== 'undefined') Gato.ents(ents, g, map, m);
  if (typeof Achados !== 'undefined') Achados.ents(ents, g, map, m);
  if (typeof Guia !== 'undefined') Guia.ents(ents, g, map, m);
  if (typeof Sala !== 'undefined') Sala.ents(ents, g, map);
  // World.holos(ents, g, map);   // hologramas dos monstros na praça: desligados a pedido
  if (typeof Loja !== 'undefined' && Loja.ents && map.id === 'loja') Loja.ents(ents, g, map, m);
  Object.values(World.peers).forEach(p => {
    if (p.map !== map.id) return;
    ents.push({ k: 'jogadores', y: p.ry, x: p.rx, f: () => {
      drawSpr(g, CH.player, typeof Giro !== 'undefined' ? Giro.dir(p) : p.dir, p.moving, p.rx, p.ry, hueOf(p.id), p.dist);
      World.tag(g, p.name, p.rx, p.ry - 44, p.st === 'duel' ? '#ff6fa8' : '#9fe8ff');
      if (p.st === 'duel') World.tag(g, '⚔', p.rx, p.ry - 53, '#ffd35e');
    } });
  });
  const heroSet = CH['hero_' + 'rasex'[Math.min(4, Save.rank())]] || CH.player;
  ents.push({ k: 'você', y: m.py, x: m.px, f: () => { if (typeof Gato !== 'undefined' && Gato.petting()) return; const vd = (typeof Giro !== 'undefined' && !m.intro) ? Giro.dir(m) : m.dir; const dh = () => { if (typeof Corrida !== 'undefined' && Corrida.draw(g, heroSet, m, vd, 'rasex'[Math.min(4, Save.rank())])) return; drawSpr(g, heroSet, vd, m.moving, m.px, m.py, 0, m.dist, false, World.introFrame(heroSet, 'me', vd)); }; if (typeof Giro !== 'undefined') Giro.wrap(g, m, m.px, m.py, vd, dh); else dh(); World.tag(g, Net.me.name, m.px, m.py - 44, '#ffffff'); } });
  P.lap('montar a lista de desenho');
  if (map.sala3d && map._r3) { Sala3D.ents(ents, g, map); ents.forEach(e => { if (e.x != null) { const f0 = e.f; e.f = () => Sala3D.wrap(g, map, e.x, e.y, f0); } }); }
  ents.sort((a, b) => a.y - b.y).forEach(e => { if (OFF.arv && (e.k === 'árvores' || e.k === 'mato')) return; if (OFF.gente && (e.k === 'NPCs' || e.k === 'jogadores')) return; e.f(); P.lap(e.k || 'outros', true); });   // na medida com GPU forçada, espera uma vez só no fim (esperar a cada entidade custava ~50 esperas por quadro)
  P.lap('entidades: GPU pendente (árvores, mato, objetos, gente)');
  // atrás de uma árvore (copa por cima do personagem): ele reaparece com 50% de opacidade por cima da copa
  if (coberto(behind, m)) {
    g.save(); g.globalAlpha = 0.5; if (!(typeof Corrida !== 'undefined' && Corrida.draw(g, heroSet, m, m._vd || m.dir, 'rasex'[Math.min(4, Save.rank())], true))) drawSpr(g, heroSet, m.dir, m.moving, m.px, m.py, 0, m.dist, true); g.restore();
    World.tag(g, Net.me.name, m.px, m.py - 44, '#ffffff');
  }
  P.lap('copa transparente');
  if (!OFF.vida) Natureza.vida(g, map, camX, camY, World.vw, World.vh, World.t / 1000, World.dt || 16);
  P.lap('natureza: borboletas e vaga-lumes');
  if (!OFF.clima) Clima.draw(g, map, camX, camY, World.vw, World.vh, World.t / 1000, World.dt || 16);
  P.lap('clima: chuva, luz, nuvens');
  if (!OFF.vida) Natureza.brilho(g, map, camX, camY, World.vw, World.vh, World.t / 1000, World.dt || 16);
  P.lap('natureza: brilhos');
  Som.update(map, World.t / 1000, World.dt || 16);
  P.lap('som');
  P.frames++; if (P.log) P.log.frames++;
};


// relatório de desempenho para copiar e colar: mede ~3 s por parte e ~3 s por parte com GPU
// calibração: mede quanto custa, neste aparelho, cada tipo de desenho (cada medida termina com a GPU parada)
World.calibrar = function (g, mcv) {
  const out = [], fl = () => { try { g.getImageData(0, 0, 1, 1); } catch (e) {} };
  const T = (nome, n, f) => { fl(); const a = performance.now(); for (let i = 0; i < n; i++) f(i); fl(); out.push([nome, (performance.now() - a) / n]); };
  const W = World.canvas.width, H = World.canvas.height, s = World.s;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  T('tela vazia (só esperar a GPU)', 6, () => {});
  T('pintar a tela inteira (cor lisa)', 6, () => { g.fillStyle = '#05060f'; g.fillRect(0, 0, W, H); });
  T('pintar a tela inteira (50% transparente)', 6, () => { g.globalAlpha = 0.5; g.fillStyle = '#102030'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; });
  const sw = Math.min(mcv.width, Math.ceil(W / s)), sh = Math.min(mcv.height, Math.ceil(H / s));
  T('terreno na tela inteira, vindo do canvas', 6, () => g.drawImage(mcv, 0, 0, sw, sh, 0, 0, sw * s, sh * s));
  const bm = World._mbm && World._mbm.bm;
  if (bm) T('terreno na tela inteira, vindo do ImageBitmap', 6, () => g.drawImage(bm, 0, 0, sw, sh, 0, 0, sw * s, sh * s));
  const fi = FISHIMG.nadar, fs = fishSub('nadar');
  if (fi && fi.complete && fi.naturalWidth) T('40 sprites pequenos, vindos de Image', 6, () => { for (let j = 0; j < 40; j++) g.drawImage(fi, (j % 16) * 38, 0, 38, 38, (j % 8) * 60, Math.floor(j / 8) * 50, 38, 38); });
  if (fs) T('40 sprites pequenos, vindos de canvas', 6, () => { for (let j = 0; j < 40; j++) g.drawImage(fs, (j % 16) * 38, 0, 38, 38, (j % 8) * 60, Math.floor(j / 8) * 50, 38, 38); });
  if (World._cbm) T('40 sprites pequenos, vindos de ImageBitmap', 6, () => { for (let j = 0; j < 40; j++) g.drawImage(World._cbm, (j % 16) * 38, 0, 38, 38, (j % 8) * 60, Math.floor(j / 8) * 50, 38, 38); });
  g.restore(); World._cal = out;
};
World.logPerf = async function () {
  if (World._logging) return; World._logging = true;
  const F = World._fps, old = P.mode, st = document.getElementById('stage');
  const note = document.createElement('div'); note.style.cssText = 'position:absolute;left:50%;top:40%;transform:translateX(-50%);z-index:40;background:rgba(0,0,0,.8);color:#fff;font:bold 13px monospace;padding:10px 14px;border-radius:8px;text-align:center'; note.textContent = 'medindo… fique andando por ~8 s (depois o teste dos cenários, ~40 s, parado)'; st.appendChild(note);
  const run = (mode, ms) => new Promise(res => { P.mode = mode; P.acc = {}; P.cnt = {}; P.log = { acc: {}, cnt: {}, frames: 0, dts: [] }; setTimeout(() => { const L = P.log; P.log = null; res(L); }, ms); });
  try { const fs = fishSub('nadar'); if (fs && window.createImageBitmap) World._cbm = await createImageBitmap(fs, { colorSpaceConversion: 'none' }); } catch (e) {}
  const L0 = await run(0, 2500), L1 = await run(1, 3000); World._calib = true; const L2 = await run(2, 3000);
  // ---- bateria de cenários: força clima, hora, gráfico e camadas e mede o FPS de cada um (fique parado) ----
  const CEN = [];
  try {
    const stT = L => { const d = L.dts.slice().sort((x, y) => x - y), n = d.length || 1, avg = d.reduce((u, x) => u + x, 0) / n; return { fps: 1000 / avg, p95: d[Math.floor(n * 0.95)] || 0, worst: d[n - 1] || 0 }; };
    const oldW = Clima.wxOv, oldH = Clima.hourOv, oldG = World.gfx, oldOff = Object.assign({}, World.off || {}), outd = Clima.outdoor(World.map);
    const lista = [];
    if (outd) {
      lista.push(['ref', 'clima atual (referência)', () => {}]);
      [['clear', 'céu limpo'], ['cloudy', 'nublado'], ['drizzle', 'garoa'], ['rain', 'chuva'], ['storm', 'tempestade'], ['fog', 'neblina']].forEach(([k, n]) => lista.push(['clima', n, () => { Clima.wxOv = k; }]));
      [[12, 'meio-dia, céu limpo'], [22, 'noite, céu limpo'], [6.3, 'amanhecer, céu limpo']].forEach(([h, n]) => lista.push(['hora', n, () => { Clima.wxOv = 'clear'; Clima.hourOv = h; }]));
      [['medio', 'gráfico MÉD, chuva'], ['baixo', 'gráfico BAIXO, chuva']].forEach(([gf, n]) => lista.push(['gfx', n, () => { Clima.wxOv = 'rain'; World.gfx = gf; }]));
      lista.push(['off', 'chuva (referência das camadas)', () => { Clima.wxOv = 'rain'; }]);
      [['rio', 'rio'], ['chao', 'chão (flores, poças, manchas)'], ['arv', 'árvores e mato'], ['sombra', 'sombras'], ['clima', 'clima (chuva, luz, nuvens)'], ['vida', 'borboletas e brilhos'], ['gente', 'gente'], ['terreno', 'terreno']].forEach(([k, n]) => lista.push(['off', 'chuva SEM ' + n, () => { Clima.wxOv = 'rain'; World.off = {}; World.off[k] = true; }]));
    } else {
      lista.push(['ref', 'sala interna (referência)', () => {}]);
      [['gfx', 'medio', 'gráfico MÉD'], ['gfx', 'baixo', 'gráfico BAIXO']].forEach(([t, gf, n]) => lista.push(['gfx', n, () => { World.gfx = gf; }]));
      [['chao', 'chão'], ['arv', 'objetos e mato'], ['sombra', 'sombras'], ['clima', 'clima'], ['vida', 'borboletas e brilhos'], ['gente', 'gente'], ['terreno', 'terreno']].forEach(([k, n]) => lista.push(['off', 'sem ' + n, () => { World.off = {}; World.off[k] = true; }]));
    }
    for (let i = 0; i < lista.length; i++) {
      const [tp, nome, ap] = lista[i];
      Clima.wxOv = oldW; Clima.hourOv = oldH; World.gfx = oldG; World.off = {};
      ap(); note.textContent = 'cenário ' + (i + 1) + '/' + lista.length + ': ' + nome + ' · fique parado';
      await new Promise(r => setTimeout(r, 700));
      const L = await run(0, 2000); CEN.push([tp, nome, stT(L)]);
    }
    Clima.wxOv = oldW; Clima.hourOv = oldH; World.gfx = oldG; World.off = oldOff;
  } catch (e) { CEN.push(['erro', 'falha na bateria: ' + (e && e.message), { fps: 0, p95: 0, worst: 0 }]); }
  P.mode = old; World._logging = false; note.remove();
  const cenTxt = () => {
    if (!CEN.length) return [];
    const f = r => r[2].fps.toFixed(0).padStart(3) + ' FPS · p95 ' + r[2].p95.toFixed(0).padStart(2) + ' ms · pior ' + r[2].worst.toFixed(0).padStart(3) + ' ms';
    const ref = CEN.filter(r => r[0] === 'off')[0] || CEN[0], out = ['', 'CENÁRIOS FORÇADOS (parado, 2 s cada; compare entre si)'];
    CEN.forEach(r => { let d = ''; if (r[0] === 'off' && r !== ref && ref) { const g = Math.round(r[2].fps - ref[2].fps); d = '  (' + (g >= 0 ? '+' : '') + g + ' FPS vs chuva)'; } out.push('  ' + f(r) + '  ' + r[1] + d); });
    const offs = CEN.filter(r => r[0] === 'off' && r !== ref && ref).sort((a, b) => b[2].fps - a[2].fps);
    if (offs.length) out.push('', 'MAIOR GANHO ao desligar: ' + offs[0][1].replace('chuva SEM ', '') + ' (' + (Math.round(offs[0][2].fps - ref[2].fps) >= 0 ? '+' : '') + Math.round(offs[0][2].fps - ref[2].fps) + ' FPS). Ganhos pequenos (±3) são ruído da medida.');
    return out;
  };
  const stats = L => { const d = L.dts.slice().sort((a, b) => a - b), n = d.length || 1, avg = d.reduce((s, x) => s + x, 0) / n; return { fps: 1000 / avg, avg, p95: d[Math.floor(n * 0.95)] || 0, worst: d[n - 1] || 0, n }; };
  const tab = (L, title) => { const fr = Math.max(1, L.frames), rows = Object.keys(L.acc).map(k => [k, L.acc[k] / fr, L.cnt[k] / fr]).sort((a, b) => b[1] - a[1]), tot = rows.reduce((s, r) => s + r[1], 0); return title + ' (total ' + tot.toFixed(1) + ' ms/quadro)\n' + rows.map(r => '  ' + r[1].toFixed(2).padStart(6) + ' ms  ' + r[0] + (r[2] > 1.05 ? ' x' + r[2].toFixed(0) : '')).join('\n'); };
  const s0 = stats(L0), m = World.map || {}, c = Clima.cur || {};
  const txt = [
    '=== LOG DESEMPENHO · Dormitório Arcano ===',
    new Date().toLocaleString('pt-BR'),
    'aparelho: ' + navigator.userAgent,
    'versão ' + BUILD + ' · gráfico ' + World.gfx + ' · tela CSS ' + innerWidth + 'x' + innerHeight + ' · dpr ' + (devicePixelRatio || 1) + ' · canvas ' + World.canvas.width + 'x' + World.canvas.height + ' · escala ' + World.s + ' · zoom ' + World.zi + ' · mundo visível ' + World.vw.toFixed(0) + 'x' + World.vh.toFixed(0),
    'mapa ' + (m.id || '?') + ' · hora ' + Clima.hour().toFixed(1) + ' · clima ' + (Clima.kind || '?') + ' (chuva ' + (c.rain || 0).toFixed(2) + ', nuvem ' + (c.cloud || 0).toFixed(2) + ', tempestade ' + (c.storm || 0).toFixed(2) + ')',
    'árvores no mapa ' + (m.trees ? m.trees.length : 0) + ' · npcs ' + (m.npcs ? m.npcs.length : 0) + ' · jogadores ' + Object.keys(World.peers || {}).length,
    'bateria/modo: ' + (navigator.getBattery ? 'ok' : 'n/d') + ' · memória ' + (navigator.deviceMemory || '?') + ' GB · núcleos ' + (navigator.hardwareConcurrency || '?'),
    '',
    'SEM perfil: ' + s0.fps.toFixed(0) + ' FPS · média ' + s0.avg.toFixed(1) + ' ms · p95 ' + s0.p95.toFixed(0) + ' ms · pior ' + s0.worst.toFixed(0) + ' ms (' + s0.n + ' quadros)',
    '',
    tab(L1, 'POR PARTE (tempo de JS)'),
    '',
    tab(L2, 'POR PARTE com GPU forçada (o mais fiel; FPS cai de propósito durante esta medida)'),
    '',
    'CALIBRAÇÃO (ms por operação, medida com a GPU parada)',
    ...(World._cal || []).map(r => r[1].toFixed(2).padStart(7) + ' ms  ' + r[0]),
    ...cenTxt(),
  ].join('\n');
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.92);display:flex;flex-direction:column;padding:10px;gap:8px';
  const ta = document.createElement('textarea'); ta.value = txt; ta.readOnly = true; ta.style.cssText = 'flex:1;font:11px/1.3 monospace;background:#0b1020;color:#cfe;border:1px solid #567;border-radius:6px;padding:8px';
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px';
  const mk = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'flex:1;font:bold 14px monospace;padding:12px;background:#2a3a8a;color:#fff;border:1px solid #8aa;border-radius:8px'; b.onclick = f; return b; };
  const copy = () => { ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} try { navigator.clipboard && navigator.clipboard.writeText(txt).then(() => { cb.textContent = 'COPIADO ✓'; }, () => {}); } catch (e) {} if (ok) cb.textContent = 'COPIADO ✓'; };
  const cb = mk('COPIAR', copy); row.appendChild(cb); row.appendChild(mk('FECHAR', () => box.remove()));
  box.appendChild(ta); box.appendChild(row); document.body.appendChild(box); copy();
};

World.tag = function (g, text, x, y, col) {
  g.font = '6px "Press Start 2P", monospace'; g.textAlign = 'center'; g.textBaseline = 'bottom';
  g.lineWidth = 2; g.strokeStyle = '#000'; g.strokeText(text, snap(x), snap(y));
  g.fillStyle = col; g.fillText(text, snap(x), snap(y));
};


// ---------- cena de início de duelo: os dois ativam o disco, a tela escurece e aparece a arena ----------
World.introAnim = null;
World.introFrame = function (setOrName, who, dir) {
  const A = World.introAnim; if (!A) return null;
  const set = typeof setOrName === 'string' ? CH[setOrName] : setOrName;
  if (!set || !set.intro || !set.intro[dir]) return null;
  if (who === 'me' ? !A.me : who !== A.npc) return null;
  return set.intro[dir][Math.min(12, Math.floor((performance.now() - A.t0) / 105))];
};
World.duelIntro = function (npc, cb) {
  const m = World.me; if (!m || World.introAnim) { cb(); return; }
  const fx = npc.x * TS + 8, fy = npc.y * TS + FEET_OFF;
  m.dir = dir8(fx - m.px, fy - (m.py - 4)); npc.dir = dir8(m.px - fx, (m.py - 4) - fy); npc.moving = false; m.moving = false;
  World.locked = true; World.introAnim = { me: true, npc, t0: performance.now() };
  try { if (typeof Som !== 'undefined' && Som._i && Music.on) fetch('snd/disco-duelo.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => Som._i.ac.decodeAudioData(b, ok, no))).then(buf => { const ac = Som._i.ac, sr = ac.createBufferSource(), gn = ac.createGain(); sr.buffer = buf; gn.gain.value = 0.8; sr.connect(gn); gn.connect(ac.destination); sr.start(); }).catch(() => {}); } catch (e) {}
  setTimeout(() => { try { if (typeof Voice !== 'undefined') Voice.say('duelo-inicio', 'Narrador', 'Hora do duelo!', true); } catch (e) {} }, 700);
  const fade = document.getElementById('fade');
  setTimeout(() => { fade.style.transition = 'opacity .7s'; fade.classList.add('on'); }, 1900);
  setTimeout(() => {
    World.introAnim = null; World.locked = false;
    cb();
    const d = document.getElementById('duel'); if (d) { d.classList.add('arena-in'); setTimeout(() => d.classList.remove('arena-in'), 1100); }
    setTimeout(() => { fade.classList.remove('on'); fade.style.transition = ''; }, 500);
  }, 2700);
};
