// Loja de Cartas grande (estilo Tag Force): piso rosa brilhante, paredes verdes, balcão curvo no fundo
const Loja = (() => {
  const W = 32, H = 22, TS = 16;
  const NAMES = ['balcao', 'estante', 'vitrineA', 'vitrineB', 'caixa', 'mesa', 'expositor', 'maquina', 'cesto', 'planta', 'lixeira'];
  const R = {"balcao": [0, 0, 109, 64], "estante": [109, 0, 52, 67], "vitrineA": [161, 0, 47, 38], "vitrineB": [208, 0, 39, 55], "caixa": [0, 67, 51, 46], "mesa": [51, 67, 49, 41], "expositor": [100, 67, 31, 57], "maquina": [131, 67, 35, 55], "cesto": [166, 67, 45, 51], "planta": [211, 67, 32, 36], "lixeira": [0, 124, 30, 37], "neon": [30, 124, 57, 21], "janela": [87, 124, 94, 54], "porta": [181, 124, 40, 52], "tapete": [0, 178, 48, 29], "cartaz_dragao": [48, 178, 27, 42], "cartaz_promo": [75, 178, 27, 36]};
  const AT = new Image(); AT.src = 'img/loja_atlas.png';
  const IM = {};
  const ok = () => AT.complete && AT.naturalWidth > 0;
  function cut(n) { if (IM[n]) return IM[n]; const r = R[n], c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; c.getContext('2d').drawImage(AT, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); c.naturalWidth = r[2]; c.naturalHeight = r[3]; return (IM[n] = c); }
  const SC = {};
  function scaled(n, k) {          // ampliação por vizinho mais próximo, uma vez só
    const key = n + '@' + k; if (SC[key]) return SC[key];
    const i = cut(n), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(i, 0, 0, c.width, c.height); return (SC[key] = c);
  }
  // [peça, centro x, pé y, escala]
  const F = [
    ['balcao', 256, 110, 1.15], ['planta', 148, 108, 1.25], ['lixeira', 334, 108, 1.25],
    ['estante', 60, 170, 1.25], ['vitrineB', 452, 170, 1.25], ['expositor', 256, 192, 1.25],
    ['mesa', 140, 262, 1.25], ['vitrineA', 372, 262, 1.25],
    ['maquina', 56, 326, 1.25], ['caixa', 372, 326, 1.25], ['cesto', 456, 326, 1.25],
  ];




  function build(map) {
    if (!ok()) return null;
    const cv = document.createElement('canvas'); cv.width = W * TS; cv.height = H * TS;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    // piso rosa em xadrez com brilho
    for (let y = 4; y < H; y++) for (let x = 0; x < W; x++) {
      g.fillStyle = (x + y) % 2 ? '#e9a597' : '#dd9a8c'; g.fillRect(x * TS, y * TS, TS, TS);
      g.fillStyle = 'rgba(255,230,220,.22)'; g.fillRect(x * TS + 2, y * TS + 2, 5, 1); g.fillRect(x * TS + 2, y * TS + 2, 1, 4);
    }
    g.fillStyle = 'rgba(255,255,255,.10)'; for (let k = 0; k < 6; k++) g.fillRect(40 + k * 80, 80, 26, 250);
    // paredes verdes (fundo 4 linhas, laterais e fundo da porta)
    g.fillStyle = '#4f9b86'; g.fillRect(0, 0, W * TS, 64);
    g.fillStyle = '#5db39a'; g.fillRect(0, 0, W * TS, 6);
    g.fillStyle = '#3d7f6d'; g.fillRect(0, 44, W * TS, 20);
    g.fillStyle = '#2d6556'; g.fillRect(0, 60, W * TS, 4);
    g.fillStyle = '#e8c27a'; g.fillRect(0, 43, W * TS, 2);
    g.fillStyle = '#3d7f6d'; g.fillRect(0, 64, 10, H * TS - 64); g.fillRect(W * TS - 10, 64, 10, H * TS - 64);
    g.fillStyle = '#2d6556'; g.fillRect(10, 64, 2, H * TS - 80); g.fillRect(W * TS - 12, 64, 2, H * TS - 80);
    g.fillStyle = '#3d7f6d'; g.fillRect(0, H * TS - 16, W * TS, 16); g.fillStyle = '#2d6556'; g.fillRect(0, H * TS - 16, W * TS, 2);
    // saída (E): 4 tiles de largura, do tamanho do tapete
    g.fillStyle = '#f0e3c0'; g.fillRect(14 * TS, H * TS - 16, 4 * TS, 16); g.fillStyle = '#d9a86a'; g.fillRect(14 * TS, H * TS - 16, 4 * TS, 2);
    // decoração de parede
    const d = (n, k, x, y) => { const i = scaled(n, k); g.drawImage(i, Math.round(x), Math.round(y)); };
    d('cartaz_promo', 1.5, 6, 4); d('janela', 1.15, 50, 0); d('cartaz_dragao', 1.5, 166, 0); d('neon', 1.7, 208, 10); d('porta', 1.2, 316, 2); d('janela', 1.15, 372, 0);
    d('tapete', 1.3333, 224, 297);
    // quadro de ofertas (giz)
    g.fillStyle = '#8a5a2b'; g.fillRect(118, 8, 46, 34); g.fillStyle = '#5a3a1a'; g.fillRect(118, 40, 46, 2);
    g.fillStyle = '#254a3f'; g.fillRect(121, 11, 40, 28);
    g.fillStyle = '#f4efe0'; g.font = 'bold 7px monospace'; g.fillText('OFERTAS', 124, 20);
    g.fillStyle = '#ffd35e'; g.fillRect(124, 22, 34, 1);
    g.font = '6px monospace'; g.fillStyle = '#ffffff'; g.fillText('3 por 100', 124, 29); g.fillStyle = '#ff9a8a'; g.fillText('raras -10%', 124, 36);
    map.objs = []; map.hit = [];
    F.forEach(([n, cx, fy, k]) => {
      const c = scaled(n, k), key = 'lj_' + n + '@' + k;
      ART[key] = c;
      map.objs.push({ im: key, x: Math.round(cx - c.width / 2), y: fy - c.height, s: fy });
      const dep = Math.min(c.height * 0.45, 22);
      map.hit.push([cx - c.width / 2 + 3, fy - dep, cx + c.width / 2 - 3, fy]);
    });
    return cv;
  }
  const rows = (() => { const r = []; for (let y = 0; y < H; y++) { let s = ''; for (let x = 0; x < W; x++) s += (y < 4 || y === H - 1 || x === 0 || x === W - 1) ? '#' : '.'; r.push(s); }
    r[H - 1] = r[H - 1].slice(0, 14) + 'EEEE' + r[H - 1].slice(18); return r; })();
  const machinePos = () => { const f = F.find(e => e[0] === 'maquina'); return f ? [f[1], f[2]] : null; };
  const machineImg = () => { if (!ok()) return null; const c = scaled('maquina', 3), im = new Image(); im.src = c.toDataURL(); return im; };

  // ================= vida da loja: clientes, luz do sol, etiquetas, sino e sons =================
  let wasIn = false, spawnT = 3000, ambT = 9000, cust = [], cid = 0;
  const BROWSE = [[100, 228], [196, 226], [330, 228], [170, 292], [300, 302], [256, 236], [120, 120], [196, 150]];
  const COUNTER = [240, 126], DOOR = [256, 342];
  const acx = () => { try { return typeof getAC === 'function' ? getAC() : null; } catch (e) { return null; } };
  function bell(vol) {                                                        // sino da porta
    const ac = acx(); if (!ac) return; const t = ac.currentTime;
    [[1568, 1], [2093, 0.6], [3136, 0.25]].forEach(([f, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 1.15); });
  }
  function clink(vol) {                                                       // moeda
    const ac = acx(); if (!ac) return; const t = ac.currentTime;
    [2400, 3200].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.07); g.gain.exponentialRampToValueAtTime(vol, t + i * 0.07 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.25); o.connect(g); g.connect(ac.destination); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.3); });
  }
  function rustle(vol) {                                                      // folhear cartas
    const ac = acx(); if (!ac) return; const t = ac.currentTime, n = Math.floor(ac.sampleRate * 0.22), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2) * (Math.sin(i / 90) > -0.2 ? 1 : 0.3);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 3200; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t);
  }
  const freeAt = (x, y) => typeof boxFree !== 'function' || boxFree(x, y);
  function spawnCust() {
    const pool = (typeof DORM_SPR !== 'undefined' ? DORM_SPR : []).filter(n => typeof CH !== 'undefined' && CH[n] && CH[n].rot && CH[n].rot.south);
    if (!pool.length) return;
    const pts = BROWSE.filter(p => freeAt(p[0], p[1])).sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(Math.random() * 2));
    const route = pts.map(p => [p[0], p[1], 2500 + Math.random() * 3500, 'browse']);
    route.push([COUNTER[0] + (Math.random() - 0.5) * 20, COUNTER[1], 3500, 'buy']); route.push([DOOR[0] + (Math.random() - 0.5) * 24, DOOR[1], 0, 'exit']);
    cust.push({ id: ++cid, spr: pool[Math.floor(Math.random() * pool.length)], x: DOOR[0] + (Math.random() - 0.5) * 24, y: DOOR[1] - 10, dir: 'north', dist: 0, moving: false, route, i: 0, pause: 0, spark: 0 });
    bell(0.035);
  }
  function stepCust(c, dt) {
    const w = c.route[c.i]; if (!w) { c.dead = true; return; }
    if (c.pause > 0) { c.pause -= dt; c.moving = false; if (c.pause <= 0) { c.i++; c.stuck = 0; } return; }
    const dx = w[0] - c.x, dy = w[1] - c.y, d = Math.hypot(dx, dy);
    if (d < 3 || c.stuck > 1200) {
      if (w[3] === 'exit') { bell(0.03); c.dead = true; return; }
      c.pause = w[2]; c.moving = false; c.dir = w[3] === 'buy' ? 'north' : (Math.random() < 0.5 ? 'north' : (Math.random() < 0.5 ? 'north-east' : 'north-west'));
      if (w[3] === 'buy') { c.spark = 1; clink(0.05); }
      if (w[3] === 'browse' && Math.random() < 0.6) rustle(0.03);
      return;
    }
    const k = Math.min(dt, 60) / 1000 * 34, nx = c.x + dx / d * k, ny = c.y + dy / d * k;
    if (freeAt(nx, ny)) { c.x = nx; c.y = ny; c.stuck = 0; } else if (freeAt(nx, c.y)) { c.x = nx; c.stuck = 0; } else if (freeAt(c.x, ny)) { c.y = ny; c.stuck = 0; } else c.stuck = (c.stuck || 0) + dt;
    c.dir = dir8(dx, dy); c.moving = true; c.dist += k;
  }
  function update(dt) {
    const inL = !!(World.map && World.map.id === 'loja');
    if (inL && !wasIn) { bell(0.05); spawnT = 2500; ambT = 8000; cust = []; }
    wasIn = inL; if (!inL) return;
    spawnT -= dt; if (spawnT <= 0) { spawnT = 9000 + Math.random() * 9000; if (cust.length < 3) spawnCust(); }
    cust.forEach(c => stepCust(c, dt)); cust = cust.filter(c => !c.dead);
    ambT -= dt; if (ambT <= 0) { ambT = 14000 + Math.random() * 14000; Math.random() < 0.5 ? rustle(0.025) : clink(0.03); }
  }
  const TAGS = { estante: [-18, '¥ 30', '#f4efe0'], vitrineB: [-2, '¥ 120', '#ffe9a8'], vitrineA: [-4, '¥ 80', '#ffe9a8'], mesa: [-6, '¥ 15', '#f4efe0'], expositor: [-8, '¥ 25', '#f4efe0'], caixa: [-6, 'PROMO', '#ff9a8a'], cesto: [-6, '-30%', '#ff9a8a'] };
  function ents(list, g, map, m) {
    const hh = typeof Clima !== 'undefined' ? Clima.hour() : 12, cl = typeof Clima !== 'undefined' && Clima.cur ? Clima.cur : {}, wx = Math.max(0.15, 1 - (cl.cloud || 0) * 0.6 - (cl.rain || 0) * 0.4);
    const sun = hh >= 7 && hh <= 17.5 ? Math.sin(Math.PI * (hh - 7) / 10.5) : 0, warm = hh > 17.5 && hh < 19.5 ? 1 - Math.abs(hh - 18.5) : 0, a = Math.max(sun * 0.3, warm * 0.22) * wx;
    if (a > 0.01) list.push({ k: 'luz', y: -1000, f: () => {                                          // raios de sol pelas janelas
      const col = warm > sun * 0.5 ? '255,190,120' : '255,242,190', sh = (hh - 12) * 9, t = World.t / 1000;
      [[54, 96], [376, 418]].forEach(([x0, x1]) => {
        const gr = g.createLinearGradient(0, 46, 0, 190); gr.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0, 46); g.lineTo(x1, 46); g.lineTo(x1 + 58 + sh, 190); g.lineTo(x0 + 58 + sh - 6, 190); g.closePath(); g.fill();
        g.fillStyle = 'rgba(' + col + ',' + (a * 0.9).toFixed(3) + ')'; g.beginPath(); g.ellipse((x0 + x1) / 2 + 58 + sh, 196, 34, 9, 0, 0, 6.283); g.fill();       // brilho no chão
        for (let k = 0; k < 7; k++) { const v = (t * 0.05 + k / 7) % 1, px = x0 + (x1 - x0) * ((k * 37 % 10) / 10) + v * (58 + sh) + Math.sin(t + k) * 3, py = 46 + v * 144; g.fillStyle = 'rgba(255,255,230,' + (0.5 * a * 5 * Math.sin(v * Math.PI)).toFixed(3) + ')'; g.fillRect(Math.round(px), Math.round(py), 1, 1); }  // poeira
      });
    } });
    F.forEach(([n, cx, fy, k]) => {                                                                    // etiquetas de preço
      const tg = TAGS[n]; if (!tg) return;
      list.push({ k: 'etiqueta', y: fy + 0.5, f: () => {
        const x = Math.round(cx + tg[0] - 11), y = fy - 5; g.fillStyle = '#3a2a22'; g.fillRect(x - 1, y - 1, 25, 8); g.fillStyle = tg[2]; g.fillRect(x, y, 23, 6);
        g.fillStyle = '#7a1f1f'; g.font = 'bold 5px monospace'; g.fillText(tg[1], x + 2, y + 5);
      } });
    });
    const mesa = F.find(e => e[0] === 'mesa');                                                         // cartas variadas sobre a mesa
    if (mesa) list.push({ k: 'cartas', y: mesa[2] + 0.4, f: () => {
      const cs = ['#d4af37', '#4a7fd4', '#9a9aa8', '#c74a4a', '#58b36a'], sd = Math.floor(World.t / 12000);
      for (let i = 0; i < 4; i++) { const x = mesa[1] - 18 + i * 9, y = mesa[2] - 40 - (i % 2); g.fillStyle = '#2a2230'; g.fillRect(x - 1, y - 1, 8, 11); g.fillStyle = cs[(sd + i * 2) % cs.length]; g.fillRect(x, y, 6, 9); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 1, y + 1, 4, 3); }
    } });
    cust.forEach(c => list.push({ k: 'clientes', y: c.y, f: () => {
      drawSpr(g, CH[c.spr], c.dir, c.moving, c.x, c.y, 0, c.dist);
      if (c.spark > 0) { c.spark -= 0.02; g.fillStyle = 'rgba(255,215,90,' + Math.max(0, c.spark).toFixed(2) + ')'; g.fillRect(Math.round(c.x - 1), Math.round(c.y - 44 - (1 - c.spark) * 8), 3, 3); }
    } }));
  }
  return { build, rows, ok, machinePos, machineImg, update, ents, bell };
})();
