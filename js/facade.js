'use strict';
// ---------- Fachada dos dormitórios (visto de fora, como no Duel Links) ----------
// O mapa guarda só as colisões; a pintura do prédio sai daqui, peça por peça: telhado, parede, porta, janela,
// varanda, corrimão e escada. Cada cor tem a sua paleta (FAC) e vai ficando mais caprichada.
const FAC = {
  rubi:      { wall: ['#dcc3a0', '#cdb18c', '#b99a74'], trim: '#5a3a28', roof: ['#9e4646', '#8a3a3a', '#6a2a2a'], door: ['#8a5a3a', '#6e4529'], rail: '#b24a4a', deck: ['#8d9db0', '#7a8aa0'], grass: ['#5f9a4f', '#548a45'], extra: 0 },
  ambar:     { wall: ['#e6d29a', '#d6bf80', '#bfa766'], trim: '#6a5018', roof: ['#b9962f', '#a38228', '#7e6318'], door: ['#9a6a34', '#7a5226'], rail: '#d4a93a', deck: ['#a8a890', '#949480'], grass: ['#62a04c', '#58903f'], extra: 1 },
  safira:    { wall: ['#c7d2e6', '#b4c1da', '#9aa9c6'], trim: '#2a3a66', roof: ['#4a5ea8', '#3e4f92', '#2c3a70'], door: ['#6a5a4a', '#52453a'], rail: '#4a6ad0', deck: ['#8fa6c4', '#7d94b4'], grass: ['#58a05a', '#4d8f4f'], extra: 2 },
  esmeralda: { wall: ['#d6e6c8', '#c3d8b2', '#a8c294'], trim: '#24462c', roof: ['#3f8a58', '#347a4a', '#235a35'], door: ['#7a5a3a', '#5e4529'], rail: '#d9b24a', deck: ['#9ab49c', '#869f88'], grass: ['#4f9a58', '#45884c'], extra: 3 },
};

// Porta: 2 tiles de largura por 3 de altura. (x, y) = canto superior esquerdo em pixels.
function facDoor(r, P, x, y, closed) {
  r(x, y, 32, 48, P.trim);
  r(x + 3, y + 3, 26, 45, P.door[0]);
  r(x + 3, y + 3, 26, 2, '#a97a52');
  r(x + 15, y + 3, 2, 45, P.door[1]);                       // fresta entre as folhas
  r(x + 7, y + 8, 7, 9, '#9fd0e8'); r(x + 7, y + 8, 7, 2, '#d6f0fb'); // vidro esquerdo
  r(x + 18, y + 8, 7, 9, '#9fd0e8'); r(x + 18, y + 8, 7, 2, '#d6f0fb');
  r(x + 7, y + 22, 7, 18, P.door[1]); r(x + 18, y + 22, 7, 18, P.door[1]);  // almofadas
  r(x + 12, y + 28, 2, 3, '#e8c75a'); r(x + 18, y + 28, 2, 3, '#e8c75a');  // maçanetas
  r(x - 2, y + 48, 36, 3, '#6a6a72');                        // soleira
  r(x - 2, y + 48, 36, 1, '#9a9aa4');
}
function facVent(r, P, x, y) {
  r(x, y, 14, 9, P.trim); for (let i = 0; i < 4; i++) r(x + 1, y + 1 + i * 2, 12, 1, '#2a3a4e');
}
function facWindow(r, P, x, y) {
  r(x, y, 20, 18, P.trim); r(x + 2, y + 2, 16, 14, '#9fd0e8'); r(x + 2, y + 2, 16, 3, '#d6f0fb'); r(x + 9, y + 2, 2, 14, P.trim);
}

// Parede de 3 tiles de altura (48px) ao longo de toda a largura, com as portas nos módulos.
function facWall(r, P, W, y, doors, doorSet) {
  r(0, y, W * 16, 48, P.wall[0]);
  for (let i = 0; i < 48; i += 8) r(0, y + i, W * 16, 1, P.wall[1]);
  r(0, y + 44, W * 16, 4, P.wall[2]);                           // rodapé
  doors.forEach((dx, i) => {
    facDoor(r, P, dx * 16, y, doorSet && doorSet[i] === 'd');
    // janelas e respiros entre as portas
    const nx = doors[i + 1];
    if (nx !== undefined) {
      const mid = (dx + 2 + nx) / 2 * 16;
      if (P.extra >= 1) facWindow(r, P, mid - 10, y + 8); else facVent(r, P, mid - 7, y + 8);
    }
  });
  r(0, y, W * 16, 2, P.wall[2]);
}


// ---------- arte desenhada no PixelLab (porta, escada e chão); se não carregar, usa o desenho por código ----------
const YARDIMG = {};
['carvalho', 'pinheiro', 'betula', 'arbusto', 'banco', 'lampiao', 'flores', 'pedras', 'peixe', 'ponte', 'vitoria', 'juncos'].forEach(n => { const i = new Image(); i.src = 'img/dorm/y_' + n + '.png'; YARDIMG[n] = i; });
const FACIMG = {};
['porta', 'escada', 'chao', 'telhado', 'piso', 'grade', 'viga', 'ref_janela', 'ref_porta', 'ref_placa'].forEach(n => { const i = new Image(); i.src = 'img/dorm/' + n + '.png'; FACIMG[n] = i; });
const facReady = () => ['porta', 'escada', 'chao', 'telhado', 'piso', 'grade', 'viga', 'ref_janela', 'ref_porta', 'ref_placa'].every(n => FACIMG[n].complete && FACIMG[n].naturalWidth) && Object.keys(YARDIMG).every(n => YARDIMG[n].complete && YARDIMG[n].naturalWidth);
const CHAO = {"uulu":[0,0],"ulul":[16,0],"lull":[32,0],"uull":[48,0],"luul":[0,16],"ulll":[16,16],"llll":[32,16],"lllu":[48,16],"uluu":[0,32],"lluu":[16,32],"llul":[32,32],"lulu":[48,32],"uuuu":[0,48],"uuul":[16,48],"ullu":[32,48],"luuu":[48,48]};
// cores de cada dormitório aplicadas na arte (parede bege e corrimão vermelho)
const FACROOF = { _ref: 16, rubi: null, ambar: 44, safira: 216, esmeralda: 136 };
const FACTINT = { rubi: { wall: [1, 1, 1], rail: 0 }, ambar: { wall: [1.06, 1.0, 0.78], rail: 42 }, safira: { wall: [0.84, 0.94, 1.12], rail: 215 }, esmeralda: { wall: [0.88, 1.04, 0.9], rail: 140 } };
const _facRc = {};
function facRecolor(name, dorm) {
  const key = name + dorm; if (_facRc[key]) return _facRc[key];
  const im = FACIMG[name], T = FACTINT[dorm], cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
  if (name === 'telhado' && FACROOF[dorm] != null) {                           // telhado na cor do dormitório
    const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, H = FACROOF[dorm] / 60;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510;
      const sat = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255)), c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(H % 2 - 1)), m = l - c / 2;
      const rgb = H < 1 ? [c, x, 0] : H < 2 ? [x, c, 0] : H < 3 ? [0, c, x] : H < 4 ? [0, x, c] : H < 5 ? [x, 0, c] : [c, 0, x];
      a[i] = (rgb[0] + m) * 255; a[i + 1] = (rgb[1] + m) * 255; a[i + 2] = (rgb[2] + m) * 255;
      if (dorm === '_ref') { const q = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = (a[i] * 0.55 + q * 0.2) * 0.8; a[i + 1] = (a[i + 1] * 0.55 + q * 0.2) * 0.78; a[i + 2] = (a[i + 2] * 0.55 + q * 0.2) * 0.76; }   // marrom escuro
    }
    g.putImageData(d, 0, 0);
  }
  if (dorm !== 'rubi' && name === 'porta') {
    const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      if (!a[i + 3]) continue;
      const r = a[i], gg = a[i + 1], b = a[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510, sat = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
      let h = 0; if (mx !== mn) { const dd = mx - mn; h = mx === r ? ((gg - b) / dd + 6) % 6 : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4; h *= 60; }
      if ((h < 14 || h > 346) && sat > 0.45 && r > 120 && gg < 110) {          // corrimão vermelho
        const c = (1 - Math.abs(2 * l - 1)) * sat, hp = T.rail / 60, x = c * (1 - Math.abs(hp % 2 - 1)), m = l - c / 2;
        const rgb = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
        a[i] = (rgb[0] + m) * 255; a[i + 1] = (rgb[1] + m) * 255; a[i + 2] = (rgb[2] + m) * 255;
      } else if (h > 18 && h < 50 && sat < 0.5 && l > 0.5) {                      // reboco bege da parede
        a[i] = Math.min(255, r * T.wall[0]); a[i + 1] = Math.min(255, gg * T.wall[1]); a[i + 2] = Math.min(255, b * T.wall[2]);
      }
    }
    g.putImageData(d, 0, 0);
  }
  return (_facRc[key] = cv);
}
// parede feita com a porta do PixelLab repetida em cada módulo de 4 tiles
function facWallImg(g, dorm, BW, wallBottom, wallTop) {
  const im = facRecolor('porta', dorm), h = im.height, top = wallBottom - h;
  const strip = (sx, dx) => { g.drawImage(im, sx, 0, 16, h, dx, top, 16, h); g.drawImage(im, sx, 0, 16, 1, dx, wallTop, 16, top - wallTop); };
  for (let x = 0; x < BW * 16; x += 16) strip(16 * 0, x);                         // base lisa (reboco)
  strip(48, 0);
  for (let k = 0; k < 10; k++) { const mx = 16 + k * 64; g.drawImage(im, 0, 0, 64, h, mx, top, 64, h); g.drawImage(im, 0, 0, 64, 1, mx, wallTop, 64, top - wallTop); }
}

const hs = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vn = (x, y, sc, k) => { const gx = x / sc, gy = y / sc, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sm = t => t * t * (3 - 2 * t);
  const a = hs(x0, y0, k), b = hs(x0 + 1, y0, k), c = hs(x0, y0 + 1, k), d = hs(x0 + 1, y0 + 1, k); return a + (b - a) * sm(fx) + (c - a) * sm(fy) + (a - b - c + d) * sm(fx) * sm(fy); };

function buildFacade(map) {
  const f = map.fac, P = FAC[f.dorm], W = map.rows[0].length, H = map.rows.length, BW = f.bw || W, SX = f.sx || 42;
  const cv = document.createElement('canvas'); cv.width = W * TS; cv.height = H * TS;
  const g = cv.getContext('2d');
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  map.objs = []; map.trees = (f.yard || []).map(o => [o.x, o.y, o.k]);
  const HB = { carvalho: [14, 8], pinheiro: [8, 6], betula: [9, 6], arbusto: [9, 5], banco: [15, 6], lampiao: [4, 4], juncos: [5, 4] };   // meia largura e altura do bloqueio, na base do tronco
  map.hit = (f.yard || []).map(o => { const h = HB[o.k] || [8, 6], cx = o.x * 16 + (o.k === 'banco' ? 16 : 8), by = o.y * 16 + 14; return [cx - h[0], by - h[1], cx + h[0], by + 1]; });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = map.rows[y][x]; if (c === 'W' && !f.yard) map.trees.push([x, y]); else if (c === 'P') map.objs.push({ im: 'plant', x: x * TS - 8, y: y * TS - 16, s: y * TS + 14 }); else if (OBJG[c]) map.objs.push({ im: OBJG[c], x: x * TS + 8 - 16, y: y * TS + 17 - 32, s: y * TS + 14 }); else if (c === 'S' && map.rows[y][x - 1] !== 'S') map.objs.push({ im: 'sofa', x: x * TS, y: y * TS - 13, s: y * TS + 14 }); }
  // chão: grama e trilhas de pedra (tileset do PixelLab; dual-grid pelos cantos)
  const IMG = facReady();
  if (IMG) {
    const ps = f.pset ? new Set(f.pset) : null;
    const isPath = (x, y) => ps ? ps.has(x + ',' + y) : (f.paths || []).some(q => x >= q[0] && x < q[0] + q[2] && y >= q[1] && y < q[1] + q[3]);
    const cell = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 'u' : (isPath(x, y) ? 'l' : 'u');
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
      const k = cell(i - 1, j - 1) + cell(i, j - 1) + cell(i - 1, j) + cell(i, j), t = CHAO[k];
      g.drawImage(FACIMG.chao, t[0], t[1], 16, 16, i * 16 - 8, j * 16 - 8, 16, 16);
    }
    // miolo da grama e da areia sem repetição: o quadradinho do tileset é igual em todo lugar, então o interior é refeito
    // pixel a pixel com ruído contínuo e carimbos (tufos, folhinhas, pedrinhas, ondas de areia) em posições sorteadas
    {
      const hsx = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
      const vnx = (x, y, sc, k) => { const gx = x / sc, gy = y / sc, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sm = t => t * t * (3 - 2 * t);
        const a = hsx(x0, y0, k), b = hsx(x0 + 1, y0, k), c = hsx(x0, y0 + 1, k), d = hsx(x0 + 1, y0 + 1, k); return a + (b - a) * sm(fx) + (c - a) * sm(fy) + (a - b - c + d) * sm(fx) * sm(fy); };
      const GR = ['#379a3a', '#3b983b', '#3ea23d', '#42a840', '#47b042'], SA = ['#c9a878', '#d0b082', '#d6b688', '#dcbd8e', '#e0c18e'];
      const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
      // chão inteiro pixel a pixel: um campo suave (0 = grama, 1 = trilha) mistura as duas cores em degradê, com a beirada irregular
      {
        const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], GP = GR.map(hx), SP = SA.map(hx), DRY = hx('#8fae4a'), EDGE = hx('#9a7a52');
        const M = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) M[y * W + x] = isPath(x, y) ? 1 : 0;
        const mv = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : M[y * W + x];
        const id = g.getImageData(0, 0, W * 16, H * 16), D = id.data, sm = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
        for (let Y = 0; Y < H * 16; Y++) for (let X = 0; X < W * 16; X++) {
          const u = (X + 0.5) / 16 - 0.5, v = (Y + 0.5) / 16 - 0.5, x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0;
          let f = mix(mix(mv(x0, y0), mv(x0 + 1, y0), fx), mix(mv(x0, y0 + 1), mv(x0 + 1, y0 + 1), fx), fy);
          f += (vnx(X, Y, 6, 81) - 0.5) * 0.45 + (vnx(X, Y, 2.5, 82) - 0.5) * 0.18;
          const t = sm(Math.max(0, Math.min(1, (f - 0.5) * 2.1 + 0.5)));
          const n = 0.55 * vnx(X, Y, 9, 61) + 0.3 * vnx(X, Y, 4, 62) + 0.15 * hsx(X, Y, 63), k = Math.max(0, Math.min(4, Math.floor(n * 5.2 - 0.1)));
          const gc = GP[k], sc = SP[k], dry = Math.max(0, 1 - Math.abs(t - 0.25) / 0.3) * 0.3, edge = Math.max(0, 1 - Math.abs(t - 0.5) / 0.28) * 0.3;
          let c0 = mix(gc[0], DRY[0], dry), c1 = mix(gc[1], DRY[1], dry), c2 = mix(gc[2], DRY[2], dry);
          c0 = mix(c0, sc[0], t); c1 = mix(c1, sc[1], t); c2 = mix(c2, sc[2], t);
          c0 = mix(c0, EDGE[0], edge); c1 = mix(c1, EDGE[1], edge); c2 = mix(c2, EDGE[2], edge);
          const o = (Y * W * 16 + X) * 4; D[o] = c0; D[o + 1] = c1; D[o + 2] = c2; D[o + 3] = 255;
        }
        g.putImageData(id, 0, 0);
      }
      const inner = (tx, ty, p) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (isPath(tx + a, ty + b) !== p) return false; return true; };
      const tuft = (x, y, c1, c2) => { px(x, y, c1); px(x + 4, y, c1); px(x + 1, y + 1, c1); px(x + 3, y + 1, c1); px(x + 2, y + 2, c2 || c1); };
      for (let Y = 8; Y < H * 16 - 8; Y += 4) for (let X = 8; X < W * 16 - 8; X += 4) {
        const tx = Math.floor(X / 16), ty = Math.floor(Y / 16), p = isPath(tx, ty); if (!inner(tx, ty, p) || hsx(X, Y, 71) > 0.2) continue;
        const u = hsx(X, Y, 72), ox = X + Math.floor(hsx(X, Y, 73) * 4), oy = Y + Math.floor(hsx(X, Y, 74) * 4);
        if (!p) {
          if (u < 0.3) tuft(ox, oy, '#2d7933', '#348b38');
          else if (u < 0.48) { px(ox, oy, '#56c543'); px(ox, oy + 1, '#348b38'); px(ox, oy + 2, '#2d7933'); px(ox + 1, oy + 1, '#4bb73f'); }
          else if (u < 0.62) { px(ox, oy, '#23612d'); px(ox + 1, oy, '#2d7933'); px(ox, oy + 1, '#2d7933'); }
          else if (u < 0.78) { px(ox, oy, '#56c543'); px(ox + 1, oy, '#4bb73f'); }
          else if (u < 0.9) { px(ox, oy, '#348b38'); px(ox, oy + 1, '#348b38'); px(ox + 2, oy, '#348b38'); px(ox + 2, oy + 1, '#2d7933'); px(ox + 1, oy + 2, '#2d7933'); }
          else { px(ox, oy, '#f6dfa4'); px(ox + 1, oy + 1, '#f6dfa4'); }
        } else {
          if (u < 0.34) { const n = 3 + Math.floor(hsx(X, Y, 75) * 4); for (let i = 0; i < n; i++) { px(ox + i, oy + (i >> 1), '#bf9f75'); px(ox + i, oy + (i >> 1) + 1, '#b3946e'); } if (n > 4) px(ox + 1, oy - 1, '#e6c995'); }
          else if (u < 0.5) { px(ox, oy, '#94795e'); px(ox + 1, oy, '#a58765'); px(ox - 1, oy - 1, '#f6dfa4'); }
          else if (u < 0.68) { px(ox, oy, '#e8cc9c'); px(ox + 1, oy, '#f6dfa4'); }
          else if (u < 0.84) { px(ox, oy, '#b3946e'); px(ox + 1, oy + 1, '#b3946e'); px(ox + 3, oy, '#bf9f75'); }
          else { px(ox, oy, '#a58765'); }
        }
      }
    }
    // variação do chão: manchas suaves de claro e escuro, tufos, florzinhas e pedrinhas (sorteio fixo por posição)
    const hs = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
    const vn = (x, y, sc, k) => { const gx = x / sc, gy = y / sc, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sm = t => t * t * (3 - 2 * t);
      const a = hs(x0, y0, k), b = hs(x0 + 1, y0, k), c = hs(x0, y0 + 1, k), d = hs(x0 + 1, y0 + 1, k); return a + (b - a) * sm(fx) + (c - a) * sm(fy) + (a - b - c + d) * sm(fx) * sm(fy); };
    const sand = (x, y) => ps ? ps.has(Math.floor(x / 16) + ',' + Math.floor(y / 16)) : false;
    for (let y = 0; y < H * 16; y += 4) for (let x = 0; x < W * 16; x += 4) {
      const sd = sand(x, y), n = 0.55 * vn(x, y, 48, 1) + 0.3 * vn(x, y, 20, 2) + 0.15 * hs(x >> 2, y >> 2, 3) - 0.5;
      if (sd) { if (n > 0.04) r(x, y, 4, 4, 'rgba(255,240,200,' + Math.min(0.2, n * 0.7) + ')'); else if (n < -0.04) r(x, y, 4, 4, 'rgba(110,80,40,' + Math.min(0.22, -n * 0.8) + ')'); }
      else { if (n > 0.05) r(x, y, 4, 4, 'rgba(200,235,120,' + Math.min(0.2, n * 0.7) + ')'); else if (n < -0.05) r(x, y, 4, 4, 'rgba(10,50,40,' + Math.min(0.25, -n * 0.9) + ')'); }
    }
    for (let i = 0; i < W * H * 1.1; i++) {
      const x = Math.floor(hs(i, 1, 11) * W * 16), y = Math.floor(hs(i, 2, 12) * H * 16), sd = sand(x, y), u = hs(i, 3, 13);
      if (sd) { if (u < 0.6) r(x, y, 2, 1, 'rgba(90,65,35,.5)'); else if (u < 0.85) r(x, y, 1, 1, 'rgba(255,245,215,.7)'); else { r(x, y, 3, 1, 'rgba(90,65,35,.28)'); r(x + 3, y + 1, 2, 1, 'rgba(90,65,35,.28)'); } }
      else { if (u < 0.55) { r(x, y, 1, 3, '#2f6b34'); r(x + 2, y + 1, 1, 2, '#3d8240'); r(x - 1, y + 1, 1, 2, '#3d8240'); } else if (u < 0.7) { r(x, y, 2, 2, '#f4f0d0'); r(x, y, 1, 1, '#f4d04a'); } else if (u < 0.78) { r(x, y, 2, 2, '#e08aa8'); } else { r(x, y, 2, 1, 'rgba(255,255,255,.12)'); } }
    }
  } else {
    r(0, 0, W * 16, H * 16, P.grass[0]);
    for (let y = 0; y < H * 16; y += 8) for (let x = ((y / 8) % 2) * 8; x < W * 16; x += 16) r(x, y, 2, 1, P.grass[1]);
    (f.paths || []).forEach(q => { r(q[0] * 16, q[1] * 16, q[2] * 16, q[3] * 16, '#c9b891'); r(q[0] * 16, q[1] * 16, q[2] * 16, 2, '#dccda8'); });
  }
  if (f.river && IMG) {
    // ---- rio: margem com degradê de areia, água em degraus de profundidade (pontilhado) e espuma na beira ----
    const Rv = f.river, PH = H * 16, le = [], re = [];
    for (let y = 0; y < H; y++) { le[y] = (Rv.xc[y] - Rv.hw[y]) * 16; re[y] = (Rv.xc[y] + Rv.hw[y] + 1) * 16; }
    const bl = (a, y) => { let t = 0; for (let k = -3; k <= 3; k++) t += a[Math.max(0, Math.min(H - 1, y + k))]; return t / 7; };
    const Ls = [], Rs = []; for (let y = 0; y < H; y++) { Ls[y] = bl(le, y); Rs[y] = bl(re, y); }
    const L = new Float32Array(PH), Rr = new Float32Array(PH);
    for (let py = 0; py < PH; py++) { const fy = py / 16 - 0.5, y0 = Math.max(0, Math.floor(fy)), y1 = Math.min(H - 1, y0 + 1), t = Math.max(0, fy - y0);
      L[py] = Ls[y0] + (Ls[y1] - Ls[y0]) * t + (vn(py, 0, 7, 31) - 0.5) * 5; Rr[py] = Rs[y0] + (Rs[y1] - Rs[y0]) * t + (vn(py, 0, 7, 32) - 0.5) * 5; }
    let xa = 1e9, xb = 0; for (let py = 0; py < PH; py++) { xa = Math.min(xa, L[py]); xb = Math.max(xb, Rr[py]); }
    xa = Math.max(0, Math.floor(xa) - 22); xb = Math.min(W * 16, Math.ceil(xb) + 22);
    const bw = xb - xa, INF = 1e6, d = new Float32Array(bw * PH).fill(INF), inside = (px, py) => px + xa + 0.5 >= L[py] && px + xa + 0.5 < Rr[py];
    const ins = new Uint8Array(bw * PH); for (let py = 0; py < PH; py++) for (let px = 0; px < bw; px++) ins[py * bw + px] = inside(px, py) ? 1 : 0;
    for (let py = 0; py < PH; py++) for (let px = 0; px < bw; px++) { const i = py * bw + px, v = ins[i]; if ((px + 1 < bw && ins[i + 1] !== v) || (px > 0 && ins[i - 1] !== v) || (py + 1 < PH && ins[i + bw] !== v) || (py > 0 && ins[i - bw] !== v)) d[i] = 0; }
    for (let py = 0; py < PH; py++) for (let px = 0; px < bw; px++) { const i = py * bw + px; let m = d[i];
      if (px > 0) m = Math.min(m, d[i - 1] + 1); if (py > 0) { m = Math.min(m, d[i - bw] + 1); if (px > 0) m = Math.min(m, d[i - bw - 1] + 1.4); if (px + 1 < bw) m = Math.min(m, d[i - bw + 1] + 1.4); } d[i] = m; }
    for (let py = PH - 1; py >= 0; py--) for (let px = bw - 1; px >= 0; px--) { const i = py * bw + px; let m = d[i];
      if (px + 1 < bw) m = Math.min(m, d[i + 1] + 1); if (py + 1 < PH) { m = Math.min(m, d[i + bw] + 1); if (px + 1 < bw) m = Math.min(m, d[i + bw + 1] + 1.4); if (px > 0) m = Math.min(m, d[i + bw - 1] + 1.4); } d[i] = m; }
    const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const WL = ['#c4ebe0', '#93d6d8', '#69bddb', '#489fd0', '#3680b8', '#2a6aa4', '#235a92'].map(hx), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const wcv = document.createElement('canvas'); wcv.width = bw; wcv.height = PH; const wg = wcv.getContext('2d'), id = wg.createImageData(bw, PH), D = id.data;
    const glints = [], deep = [];
    for (let py = 0; py < PH; py++) for (let px = 0; px < bw; px++) {
      const i = py * bw + px, o = i * 4, b = (BAY[(py & 3) * 4 + (px & 3)] + 0.5) / 16, dd = d[i];
      if (ins[i]) {
        if (dd < 1.3) { D[o] = 233; D[o + 1] = 246; D[o + 2] = 240; D[o + 3] = 255; continue; }
        // degradê suave de profundidade (sem pontilhado), com leve variação para não ficar chapado
        const v = Math.max(0, Math.min(WL.length - 1.001, (dd + (vn(px + xa, py, 14, 51) - 0.5) * 3.2) / 9)), k = Math.floor(v), q = v - k, c0 = WL[k], c1 = WL[k + 1];
        D[o] = c0[0] + (c1[0] - c0[0]) * q; D[o + 1] = c0[1] + (c1[1] - c0[1]) * q; D[o + 2] = c0[2] + (c1[2] - c0[2]) * q; D[o + 3] = 255;
      } else if (dd <= 18) {
        // areia que some aos poucos na grama: cor e transparência em degradê
        const ST = [[0, 94, 78, 52], [1.6, 118, 98, 66], [4, 164, 141, 98], [9, 205, 184, 138], [18, 224, 210, 168]];
        let j = 0; while (j < ST.length - 2 && dd > ST[j + 1][0]) j++;
        const A = ST[j], B = ST[j + 1], q = Math.max(0, Math.min(1, (dd - A[0]) / (B[0] - A[0])));
        D[o] = A[1] + (B[1] - A[1]) * q; D[o + 1] = A[2] + (B[2] - A[2]) * q; D[o + 2] = A[3] + (B[3] - A[3]) * q;
        D[o + 3] = dd < 4 ? 255 : Math.round(255 * Math.min(1, Math.pow(1 - dd / 18, 1.15) * 1.25));
      }
    }
    wg.putImageData(id, 0, 0); g.drawImage(wcv, xa, 0);
    for (let k = 0; k < 900; k++) { const py = Math.floor(hs(k, 5, 41) * PH), px = Math.floor(hs(k, 6, 42) * bw), i = py * bw + px; if (ins[i] && d[i] > 7) glints.push([px + xa, py, hs(k, 7, 43) * 6.28]); }
    for (let k = 0; k < 400; k++) { const py = Math.floor(hs(k, 8, 44) * (PH - 40)) + 20, px = Math.floor(hs(k, 9, 45) * bw), i = py * bw + px; if (ins[i] && d[i] > 22 && deep.length < 16 && !deep.some(q => Math.abs(q[0] - px - xa) + Math.abs(q[1] - py) < 70) && Math.abs(py - Rv.yb * 16 - 16) > 64) deep.push([px + xa, py]); }
    for (let k = 0; k < 700 && k >= 0; k++) { const py = Math.floor(hs(k, 10, 46) * PH), px = Math.floor(hs(k, 11, 47) * bw), i = py * bw + px; if (ins[i] && d[i] > 9 && d[i] < 24 && Math.abs(py - Rv.yb * 16 - 16) > 50 && hs(k, 12, 48) < 0.05) g.drawImage(YARDIMG.vitoria, px + xa - 8, py - 8); }
    // ponte de madeira sobre o rio, na altura da trilha; comprida: o miolo se repete e as pontas passam das margens
    const pn = YARDIMG.ponte, bx = Rv.xc[Rv.yb] * 16 + 8 - 48, by = Rv.yb * 16 - 6;
    r(bx + 4, by + 30, 90, 5, 'rgba(0,25,50,.35)');
    [[12, 24, 0], [36, 24, 24], [36, 24, 48], [60, 25, 72]].forEach(([sx, sw, dx]) => g.drawImage(pn, sx, 0, sw, 40, bx + dx, by, sw, 40));
    map.riv = { glints, deep, L, Rr, bridge: [bx + 2, Rv.yb * 16 + 7, bx + 95, Rv.yb * 16 + 23.5] };
  }
  if (f.pond) { const q = f.pond; r(q[0] * 16 - 3, q[1] * 16 - 3, q[2] * 16 + 6, q[3] * 16 + 6, '#7a8a8a'); r(q[0] * 16, q[1] * 16, q[2] * 16, q[3] * 16, '#4a90d0'); for (let i = 0; i < 14; i++) r(q[0] * 16 + 8 + (i * 37) % (q[2] * 16 - 20), q[1] * 16 + 6 + (i * 23) % (q[3] * 16 - 12), 8, 1, '#9fd0f0'); }
  // cerca ao redor do terreno (com o portão aberto)
  const gx = f.gate * 16;
  r(0, (H - 1) * 16 + 5, gx, 3, '#8a6a42'); r(gx + 32, (H - 1) * 16 + 5, W * 16 - gx - 32, 3, '#8a6a42');
  for (let x = 0; x < W * 16; x += 16) if (x < gx || x >= gx + 32) r(x + 6, (H - 1) * 16 + 1, 3, 13, '#6a4a2a');
  r((W - 1) * 16 + 5, 12 * 16, 3, (H - 13) * 16, '#8a6a42');
  for (let y = 12 * 16; y < H * 16; y += 16) r((W - 1) * 16 + 4, y + 2, 5, 12, '#6a4a2a');
  (f.decal || []).forEach(o => { const im = YARDIMG[o.k]; if (im && im.naturalWidth) { g.drawImage(im, o.x * 16, o.y * 16); } });
  (map.spots || []).forEach(o => { if (o.id.indexOf('achado') === 0) { const x = o.x * 16 + 8, y = o.y * 16 + 10; r(x - 1, y - 4, 2, 8, '#fff6a8'); r(x - 4, y - 1, 8, 2, '#fff6a8'); r(x - 1, y - 1, 2, 2, '#ffffff'); } });
  // ---- o prédio: telhado, parede do 2º andar, varanda, corrimão, viga e parede do térreo ----
  if (IMG) {
    const tl = facRecolor('telhado', f.dorm);
    for (let x = 0; x < BW * 16; x += 64) { const w = Math.min(64, BW * 16 - x); g.drawImage(tl, 0, 0, w, 26, x, 0, w, 26); }
    r(0, 26, BW * 16, 2, '#3a2a2e'); r(0, 28, BW * 16, 4, '#352c2f');   // beiral colado na parede
  } else {
    r(0, 0, BW * 16, 32, P.roof[0]);
    for (let y = 0; y < 28; y += 7) { r(0, y, BW * 16, 1, P.roof[2]); for (let x = ((y / 7) % 2) * 8; x < BW * 16; x += 16) r(x, y + 1, 1, 6, P.roof[1]); }
    r(0, 28, BW * 16, 4, P.roof[2]); r(0, 28, BW * 16, 1, P.roof[0]);
  }
  if (IMG) facWallImg(g, f.dorm, BW, 5 * 16, 2 * 16); else facWall(r, P, BW, 32, f.upDoors, null);
  if (IMG) { for (let x = 0; x < BW * 16; x += 32) g.drawImage(FACIMG.piso, x, 5 * 16); }   // piso da varanda desenhado no PixelLab
  else { r(0, 5 * 16, BW * 16, 2 * 16, '#a98258'); for (let y = 5 * 16 + 7; y < 7 * 16; y += 8) r(0, y, BW * 16, 1, '#97744f'); }
  r(0, 5 * 16, BW * 16, 4, 'rgba(0,0,0,.2)');
  if (IMG) {
    r(0, 7 * 16, BW * 16, 16, '#7d5a3a'); r(0, 8 * 16, BW * 16, 16, '#4a3020');
    for (let x = 0; x < BW * 16; x += 13) {                                                                                  // peças de 13px que se repetem sem emendas, cortadas na largura do prédio
      const w = Math.min(13, BW * 16 - x);
      g.drawImage(FACIMG.grade, 13, 0, w, 16, x, 7 * 16, w, 16); g.drawImage(FACIMG.viga, 14, 0, w, 16, x, 8 * 16, w, 16);
    }   // corrimão e viga desenhados no PixelLab
    r(0, 8 * 16 + 13, BW * 16, 2, P.rail);                                                                                  // faixa fina na cor do dormitório
  } else {
    r(0, 7 * 16, BW * 16, 16, '#7d5a3a'); r(0, 7 * 16 + 4, BW * 16, 3, P.rail);
    for (let x = 2; x < BW * 16; x += 8) r(x, 7 * 16 + 7, 2, 9, P.rail);
    r(0, 7 * 16 + 14, BW * 16, 2, P.trim);
    r(0, 8 * 16, BW * 16, 16, '#6a4a30'); r(0, 8 * 16, BW * 16, 3, '#8a6642'); r(0, 8 * 16 + 13, BW * 16, 3, '#3e2a1a');
  }
  if (IMG) facWallImg(g, f.dorm, BW, 12 * 16, 9 * 16); else facWall(r, P, BW, 9 * 16, f.doors, null);
  // ---- escada externa: do pátio até a abertura do corrimão ----
  const sx = SX * 16;
  if (IMG) {
    const si = facRecolor('escada', f.dorm), top = 12 * 16 + 3 - 80;           // a escada (cortada no contorno) apoia no chão
    g.save(); g.beginPath(); g.rect(sx + 6, 7 * 16, 36, 16 + 4); g.clip();      // abertura do corrimão e da viga: o piso desce até o topo da escada
    for (let x = sx + 6 - ((sx + 6) % 32); x < sx + 42; x += 32) for (let y = 7 * 16; y < 8 * 16 + 4; y += 32) g.drawImage(FACIMG.piso, x, y);
    g.restore();
    // a escada cresce até o piso da varanda: o trecho do meio dos degraus se repete uma vez
    g.drawImage(si, 6, 7, 36, 22, sx + 6, top, 36, 22);
    g.drawImage(si, 6, 29, 36, 14, sx + 6, top + 22, 36, 14);
    g.drawImage(si, 6, 29, 36, 14, sx + 6, top + 36, 36, 14);
    g.drawImage(si, 6, 43, 36, 30, sx + 6, top + 50, 36, 30);
  }
  else {
    r(sx - 2, 7 * 16, 52, 5 * 16 + 4, P.trim);
    r(sx, 7 * 16, 48, 5 * 16 + 2, '#7a5230');
    for (let i = 0; i < 13; i++) { const y = 7 * 16 + 2 + i * 6; r(sx + 2, y, 44, 5, i % 2 ? '#b98a5a' : '#a97a4a'); r(sx + 2, y + 5, 44, 1, '#5a3a1a'); }
    r(sx - 2, 7 * 16, 4, 5 * 16 + 4, P.rail); r(sx + 46, 7 * 16, 4, 5 * 16 + 4, P.rail);
  }

  // ---- anexo do refeitório (ala baixa colada no fim do prédio) e as pontas do prédio ----
  const post = (x, y0, y1, w) => { r(x, y0, w, y1 - y0, '#5a3a28'); r(x, y0, 2, y1 - y0, '#7a5236'); r(x + w - 2, y0, 2, y1 - y0, '#3e2a1a'); };
  if (IMG && f.annex) {
    const A = f.annex, ax = A.x * 16, aw = A.w * 16, bot = 12 * 16, roofTop = 0, rEnd = 96, WT = 98;
    const tl = facRecolor('telhado', '_ref');
    for (let row = 0; row < 4; row++) { const hh = Math.min(26, WT - row * 26); for (let x = 0; x < aw; x += 64) { const w = Math.min(64, aw - x); g.drawImage(tl, 0, 0, w, hh, ax + x, row * 26, w, hh); } }
    r(ax, rEnd, aw, 2, '#3a2a2e');
    const wi = facRecolor('porta', f.dorm), wh = wi.height, wtop = bot - wh;
    for (let x = ax; x < ax + aw; x += 16) { g.drawImage(wi, 48, 0, 16, wh, x, wtop, 16, wh); g.drawImage(wi, 48, 22, 16, 1, x, WT, 16, wtop - WT); }
    r(ax, WT, aw, 5, 'rgba(0,0,0,.22)'); r(ax, WT, aw, 2, P.wall[2]);
    for (let x = ax; x < ax + aw; x += 16) g.drawImage(FACIMG.viga, 14, 0, 16, 16, x, WT - 2, 16, 16);      // viga de madeira igual à do prédio
    r(ax, WT + 14, aw, 3, 'rgba(0,0,0,.25)');
    r(ax, bot - 5, aw, 5, '#6a4a30'); r(ax, bot - 5, aw, 1, '#9a7448'); r(ax, bot - 1, aw, 1, '#3e2a1a');         // rodapé de madeira
    for (let x = ax + 12; x < ax + aw; x += 24) r(x, bot - 4, 1, 3, '#4a301c');
    const win = FACIMG.ref_janela, dor = FACIMG.ref_porta, plc = FACIMG.ref_placa;
    g.drawImage(win, ax + 8, bot - win.naturalHeight - 3);
    g.drawImage(win, ax + aw - 8 - win.naturalWidth, bot - win.naturalHeight - 3);
    g.drawImage(win, ax + 8, WT + 10); g.drawImage(win, ax + aw - 8 - win.naturalWidth, WT + 10);
    const dx0 = A.door * 16 + 16 - Math.round(dor.naturalWidth / 2);
    g.drawImage(dor, dx0, bot - dor.naturalHeight);
    g.drawImage(plc, A.door * 16 + 16 - Math.round(plc.naturalWidth / 2), rEnd - plc.naturalHeight + 4);
    post(ax + aw - 8, 0, bot, 8); r(ax + aw - 9, 0, 1, WT, 'rgba(0,0,0,.25)'); r(ax + aw - 14, WT + 2, 5, bot - WT - 2, 'rgba(0,0,0,.2)'); r(ax + aw - 8, bot - 5, 8, 5, '#4a301c');
    r(ax, 0, 3, WT, '#3a2a2e');                                                   // junção do telhado com a parede do prédio
  }
  // pontas do prédio: quina de madeira em toda a altura, beiral e sombra na parede
  { const endR = f.annex ? f.annex.x * 16 : BW * 16, yBot = 12 * 16;
    post(0, 0, yBot, 6); r(6, 32, 4, yBot - 32, 'rgba(0,0,0,.16)'); r(6, 0, 3, 32, 'rgba(0,0,0,.28)');
    if (!f.annex) { post(endR - 6, 0, yBot, 6); r(endR - 10, 32, 4, yBot - 32, 'rgba(0,0,0,.16)'); } }
  return cv;
}
