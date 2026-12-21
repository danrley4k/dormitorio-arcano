// Gato da Dona Pérola: missão de achar o gato e, depois, ele mora no balcão da loja
const Gato = (() => {
  const CELL = 96, SC = 0.55, FY = 74;                       // quadro 96x96, escala na tela, linha dos pés dentro do quadro
  const AN = { run: [0, 0, 16], walk: [0, 768, 8], sleep: [768, 768, 8], eat: [0, 1536, 12], sleepin: [1152, 1536, 4], lick: [0, 2304, 12], meow: [0, 3072, 12], prep: [0, 0, 12, 1], jump: [0, 768, 16, 1], desce: [0, 1536, 16, 1] };
  const FPS = { sleep: 6, run: 16, jump: 12.3, prep: 9, desce: 12.3 }, fpsOf = n => FPS[n] || 9;
  const AT = new Image(); AT.src = 'img/gato_atlas.png'; const AT2 = new Image(); AT2.src = 'img/gato2_atlas.png';
  const SPOTS = [[190, 138], [256, 146], [330, 138], [168, 154]];           // onde o gato espera no chão antes de pular na vitrine
  let jp = { ph: 'top', cx: 0, cy: 0, sx: 0, sy: 0 };
  // ---- carinho: cena animada do herói com o gato (PixelLab), quadros 128x128 no fim do gato2_atlas.png ----
  const PC = { y0: 2304, names: ['f_s', 'f_se', 'f_e', 'f_ne', 'f_n', 'v_n', 'v_ne'], anc: {"f_s": [72.0, 110], "f_se": [70.5, 110], "f_e": [65.5, 111], "f_ne": [66.5, 108], "f_n": [75.0, 111], "v_n": [50.0, 113, 92.3, 53], "v_ne": [47.8, 116, 87.7, 58]}, fps: 6, dur: 5400 };
  // cores do casaco do herói (o carinho foi desenhado com o casaco vermelho): [r,g,b origem, r,g,b destino]
  const RC = {"a":[[103,41,47,150,93,21],[74,22,32,127,76,11],[108,24,35,180,115,22],[54,6,8,114,60,7],[90,19,28,150,93,21],[156,64,65,234,170,36],[131,22,35,200,131,24],[159,51,55,234,165,38],[69,6,11,114,60,7],[121,25,37,191,126,23],[181,53,55,235,174,37],[173,58,60,234,170,36],[175,52,55,234,170,36],[133,46,53,200,131,24],[185,51,51,235,174,37],[190,51,52,235,174,37]],"s":[[103,41,47,45,44,91],[74,22,32,45,44,91],[41,4,6,15,14,40],[108,24,35,37,51,119],[54,6,8,22,28,74],[90,19,28,38,47,106],[156,64,65,62,80,158],[131,22,35,41,58,132],[159,51,55,55,78,162],[69,6,11,22,28,74],[121,25,37,41,58,132],[181,53,55,60,83,167],[173,58,60,62,80,158],[175,52,55,62,80,158],[133,46,53,45,57,125],[185,51,51,60,83,167],[190,51,52,56,82,172]],"e":[[103,41,47,23,87,66],[74,22,32,23,60,49],[41,4,6,19,20,19],[108,24,35,22,80,61],[54,6,8,26,29,29],[90,19,28,23,60,49],[156,64,65,38,132,81],[131,22,35,23,87,66],[159,51,55,38,132,81],[69,6,11,19,35,29],[121,25,37,23,87,66],[181,53,55,38,138,84],[173,58,60,38,138,84],[175,52,55,38,138,84],[133,46,53,30,106,72],[185,51,51,38,138,84],[190,51,52,35,141,86]],"x":[[108,24,35,62,17,56],[90,19,28,55,16,47],[156,64,65,97,31,84],[131,22,35,62,17,56],[159,51,55,94,31,76],[69,6,11,35,7,25],[121,25,37,62,17,56],[181,53,55,90,30,78],[173,58,60,97,31,84],[175,52,55,90,30,78],[133,46,53,69,19,61],[185,51,51,90,30,78],[190,51,52,85,28,76]]};
  function petSheet() {
    const k = 'rasex'[Math.min(4, Save.rank())];
    if (k === 'r' || !RC[k]) return [AT2, 0];
    if (PC.k !== k) {
      PC.k = k; PC.cv = null;
      try {
        const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1280; const q = cv.getContext('2d'); q.drawImage(AT2, 0, PC.y0, 1024, 1280, 0, 0, 1024, 1280);
        const im = q.getImageData(0, 0, 1024, 1280), d = im.data, tb = [].concat(...RC[k]), memo = new Map();
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 8) continue;
          const r = d[i], gg = d[i + 1], b = d[i + 2], key = (r << 16) | (gg << 8) | b; let v = memo.get(key);
          if (v === undefined) {
            v = null; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
            if (mx > 0 && (mx - mn) / mx >= 0.45 && r === mx && gg - b < 0.35 * (r - b) + 6 && gg <= b + (r - b) * 0.3) {   // vermelho (casaco), não laranja do gato
              let bd = 1e9; for (let j = 0; j < tb.length; j += 6) { const dd = Math.hypot(r - tb[j], gg - tb[j + 1], b - tb[j + 2]); if (dd < bd) { bd = dd; v = [tb[j + 3], tb[j + 4], tb[j + 5]]; } }
              if (bd > 70) v = null;
            }
            memo.set(key, v);
          }
          if (v) { d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; PC.n = (PC.n || 0) + 1; }
        }
        q.putImageData(im, 0, 0); PC.cv = cv;
      } catch (e) { PC.cv = null; }
    }
    return PC.cv ? [PC.cv, PC.y0] : [AT2, 0];
  }
  let pet = null, ctT = 0, ctCool = 0;
  function petStart() {
    const p = pos(), m = World.me; if (!p || pet) return;
    const top = World.map.id === 'loja' && st().st === 'home' && jp.ph === 'top';
    let a, flip = false, cx, cy, sy;
    let walk = null;
    if (top) {                                                                // herói sobe na ponta dos pés ao lado da vitrine e o gato baixa a cabeça
      const dx = p[0] - m.px; a = Math.abs(dx) < 10 ? 5 : 6; flip = dx < -10;
      const A = PC.anc[PC.names[a]], S = 0.5, ax = flip ? 128 - A[0] : A[0], cfx = flip ? 128 - A[2] : A[2];
      walk = [p[0] + (ax - cfx) * S, p[1] + (A[1] - A[3]) * S];                 // onde os pés do herói ficam para o gato continuar no mesmo lugar
      cx = walk[0]; cy = walk[1]; sy = Math.max(cy, p[1] + 64);
    } else {
      const d = dir8(p[0] - m.px, p[1] - m.py), map = { 'south': ['f_s', 0], 'south-east': ['f_se', 0], 'east': ['f_e', 0], 'north-east': ['f_ne', 0], 'north': ['f_n', 0], 'south-west': ['f_se', 1], 'west': ['f_e', 1], 'north-west': ['f_ne', 1] }[d] || ['f_s', 0];
      a = PC.names.indexOf(map[0]); flip = !!map[1]; cx = (m.px + p[0]) / 2; cy = (m.py + p[1]) / 2; sy = Math.max(m.py, p[1]);
    }
    pet = { t: 0, a, flip, cx, cy, sy, hx: p[0], hy: p[1] + (top ? 0 : 14), walk, w: 0, m0: walk ? [m.px, m.py] : null, back: false };
    World.locked = true; World.stick.x = World.stick.y = 0;
    if (!walk) try { if (!(typeof Som !== 'undefined' && Som.play('gato-ronronar', 0.8, 1))) meowSound(true); } catch (e) { }
  }
  function petEnt(list) {
    if (!pet) return;
    const q = pet;
    list.push({ k: 'carinho', y: q.sy, f: () => {
      const fr = Math.floor(q.t / 1000 * PC.fps) % 16, an_ = PC.anc[PC.names[q.a]], ax = q.flip ? 128 - an_[0] : an_[0], S = 0.5;
      const dx = Math.round(q.cx - ax * S), dy = Math.round(q.cy - an_[1] * S + 1), sx = (fr % 8) * 128, sy0 = PC.y0 + (q.a * 2 + Math.floor(fr / 8)) * 128;
      g_shadow(q.cx, q.cy);
      const SH = petSheet(), g = q.g, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
      if (q.flip) { g.save(); g.translate(dx + 128 * S, dy); g.scale(-1, 1); g.drawImage(SH[0], sx, sy0 - SH[1], 128, 128, 0, 0, 128 * S, 128 * S); g.restore(); }
      else g.drawImage(SH[0], sx, sy0 - SH[1], 128, 128, dx, dy, 128 * S, 128 * S);
      g.imageSmoothingEnabled = sm;
      for (let k = 0; k < 3; k++) {                                              // corações subindo
        const v = (q.t / 1000 * 0.7 + k / 3) % 1, hx = Math.round(q.hx + Math.sin(v * 6 + k * 2) * 5 + (k - 1) * 5), hy = Math.round(q.hy - 36 - v * 20);
        g.globalAlpha = Math.max(0, 1 - v) * 0.95; g.fillStyle = '#ff5f8f';
        [[1, 0, 2], [4, 0, 2], [0, 1, 7], [0, 2, 7], [1, 3, 5], [2, 4, 3], [3, 5, 1]].forEach(([x0, y0, w]) => g.fillRect(hx + x0 - 3, hy + y0, w, 1)); g.globalAlpha = 1;
      }
    } });
  }
  function g_shadow(x, y) { const g = pet.g; g.fillStyle = 'rgba(20,12,30,0.28)'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y) - 1, 15, 3.4, 0, 0, 6.283); g.fill(); }
  let food = null, bag = [];
  function nextAct() {                                                         // sorteio sem repetir a mesma animação em seguida
    if (!bag.length) { bag = ['lick', 'eat', 'sleepin', 'meow', 'lick', 'eat', 'sleepin']; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
    let k = bag.findIndex(x => x !== an.n && !(x === 'sleepin' && an.n === 'sleep')); if (k < 0) k = 0;
    return bag.splice(k, 1)[0];
  }
  function idleStep() {                                                        // ciclo de ações do gato parado: nunca congela
    const fps = fpsOf(an.n), fr = AN[an.n][2], idx = Math.floor(an.t / 1000 * fps), now = performance.now();
    const act = () => {
      const n = nextAct(), dirs = ['south', 'south-east', 'east', 'south-west', 'west'];
      play(n, false, Math.random() < 0.4 ? dirs[Math.floor(Math.random() * dirs.length)] : an.dir);
      if (n === 'meow') meowSound();
    };
    if (an.n === 'sleepin' && idx >= fr) { play('sleep', true); an.next = now + 14000 + Math.random() * 9000; }   // dorme bastante
    else if (an.n === 'sleep') { if (an.next < now) act(); }
    else if (!an.loop && idx >= fr) act();
    else if (an.loop) act();
  }
  function startJump() { const s = SPOTS[Math.floor(Math.random() * SPOTS.length)]; jp = { ph: 'floor', sx: s[0], sy: s[1], cx: s[0], cy: s[1], wait: 6000 + Math.random() * 5000, t: 0 }; an = { n: 'lick', t: 0, loop: false, next: 0, dir: dir8(HOME.x - s[0], HOME.y - s[1]) }; }
  function pickWay() {                                                        // ponto livre do chão da loja para passear
    for (let k = 0; k < 40; k++) { const x = 40 + Math.random() * 430, y = 160 + Math.random() * 150; if (typeof boxFree !== 'function' || boxFree(x, y)) return [x, y]; }
    return SPOTS[0];
  }
  function walkTo(dt, tx, ty, sp, run) {                                       // anda até o alvo; devolve true quando chegou
    const dx = tx - jp.cx, dy = ty - jp.cy, d = Math.hypot(dx, dy);
    if (d < 3) return true;
    const k = Math.min(dt, 60) / 1000 * sp, nx = jp.cx + dx / d * k, ny = jp.cy + dy / d * k, free = (x, y) => typeof boxFree !== 'function' || boxFree(x, y);
    if (free(nx, ny)) { jp.cx = nx; jp.cy = ny; } else if (free(nx, jp.cy)) jp.cx = nx; else if (free(jp.cx, ny)) jp.cy = ny; else { jp.stuck = (jp.stuck || 0) + dt; if (jp.stuck > 700) return true; }
    const want = run ? 'run' : 'walk', dr = dir8(dx, dy);
    if (an.n !== want || !an.loop) an = { n: want, t: an.n === want ? an.t : 0, loop: true, next: 0, dir: dr }; else an.dir = dr;
    return false;
  }
  function startDown(tg, pa) { const s = tg || SPOTS[Math.floor(Math.random() * SPOTS.length)]; jp = { ph: 'down', sx: HOME.x, sy: HOME.y, ex: s[0], ey: s[1], cx: HOME.x, cy: HOME.y, t: 0, pa: !!pa }; an = { n: 'desce', t: 0, loop: false, next: 0, dir: dir8(s[0] - HOME.x, s[1] - HOME.y) }; }
  function stepJump(dt) {
    if (food && (jp.ph === 'floor' || jp.ph === 'wander')) jp = { ph: 'food', cx: jp.cx, cy: jp.cy, t: 0 };
    jp.t += dt; const dirJ = dir8(HOME.x - jp.sx, HOME.y - jp.sy);
    if (jp.ph === 'floor') { idleStep(); if (jp.t > jp.wait && (an.n === 'sleep' || (!an.loop && an.t / 1000 * fpsOf(an.n) >= AN[an.n][2]))) { jp.ph = 'prep'; jp.t = 0; an = { n: 'prep', t: 0, loop: true, next: 0, dir: dirJ }; meowSound(); } }
    else if (jp.ph === 'prep') { if (jp.t > 2400) { jp.ph = 'jump'; jp.t = 0; an = { n: 'jump', t: 0, loop: false, next: 0, dir: dirJ }; } }
    else if (jp.ph === 'jump') {
      const T = 1300, t = Math.min(1, jp.t / T);
      jp.cx = jp.sx + (HOME.x - jp.sx) * t; jp.cy = jp.sy + (HOME.y - jp.sy) * t - Math.sin(Math.PI * t) * 34;
      if (t >= 1) { jp.ph = 'top'; jp.topEnd = performance.now() + (window.__fastcat ? 500 : 30000 + Math.random() * 15000); an = { n: 'lick', t: 0, loop: false, next: performance.now() + 2500, dir: 'south' }; }
    }
    else if (jp.ph === 'food') {                                                // vai até a comida no chão e come
      if (!food) { jp = { ph: 'wander', cx: jp.cx, cy: jp.cy, n: 2, tg: pickWay(), pause: 0, t: 0 }; return; }
      const tx = food.x - 11, ty = food.y;
      if (!jp.arr) { if (walkTo(dt, tx, ty, 70, false)) { jp.arr = true; jp.eats = 0; an = { n: 'eat', t: 0, loop: false, next: 0, dir: dir8(1, 0.2) }; } }
      else {
        const fr = AN.eat[2];
        if (an.n === 'eat' && an.t / 1000 * fpsOf('eat') >= fr) { if (++jp.eats >= 3) { food = null; try { if (!(typeof Som !== 'undefined' && Som.play('gato-ronronar', 0.7, 1))) meowSound(true); } catch (e) { } toast('Mingau comeu tudo e ronrona ♥'); jp = { ph: 'wander', cx: jp.cx, cy: jp.cy, n: 2, tg: pickWay(), pause: 0, t: 0 }; an = { n: 'lick', t: 0, loop: false, next: 0, dir: 'south' }; } else an = { n: 'eat', t: 0, loop: false, next: 0, dir: dir8(1, 0.2) }; }
      }
    }
    else if (jp.ph === 'down') {                                                // pula da vitrine para o chão
      const T = 1300, t = Math.min(1, jp.t / T);
      jp.cx = jp.sx + (jp.ex - jp.sx) * t; jp.cy = jp.sy + (jp.ey - jp.sy) * t - Math.sin(Math.PI * t) * 30;
      if (t >= 1) { jp.cx = jp.ex; jp.cy = jp.ey; const pa = jp.pa; jp = { ph: 'wander', cx: jp.ex, cy: jp.ey, n: 3 + Math.floor(Math.random() * 3), tg: pickWay(), pause: pa ? 4000 : 0, t: 0 }; an = { n: 'lick', t: 0, loop: false, next: 0, dir: an.dir }; if (pa) { World.locked = false; petStart(); if (!pet) World.locked = false; } }
    }
    else if (jp.ph === 'wander') {                                              // passeia pela loja
      if (jp.pause > 0) { jp.pause -= dt; if (an.n === 'walk' && an.loop) an = { n: 'walk', t: 0, loop: false, next: 0, dir: an.dir }; if (jp.pause <= 0) { if (--jp.n <= 0) { const s = SPOTS[Math.floor(Math.random() * SPOTS.length)]; jp.tg = s; jp.go = true; } else jp.tg = pickWay(); } return; }
      const run = Math.hypot(jp.tg[0] - jp.cx, jp.tg[1] - jp.cy) > 150 && Math.random() < 0.02 ? true : (an.n === 'run');
      if (walkTo(dt, jp.tg[0], jp.tg[1], run ? 95 : 42, run)) {
        if (jp.go) { jp = { ph: 'floor', sx: jp.cx, sy: jp.cy, cx: jp.cx, cy: jp.cy, wait: 900, t: 0 }; an = { n: 'walk', t: 0, loop: false, next: 0, dir: dir8(HOME.x - jp.cx, HOME.y - jp.cy) }; }
        else { jp.pause = 1200 + Math.random() * 2200; jp.stuck = 0; const r = Math.random(); if (r < 0.35) an = { n: 'lick', t: 0, loop: false, next: 0, dir: an.dir }; else if (r < 0.5) an = { n: 'meow', t: 0, loop: false, next: 0, dir: 'south' }; else an = { n: 'walk', t: 0, loop: false, next: 0, dir: an.dir }; }
      }
    }
  }
  const MAPS_OK = ['campus', 'rubi', 'ambar', 'safira', 'esmeralda', 'escola'];
  const HOME = { x: 285, y: 52 };                            // em cima do balcão da loja (pixels)
  const st = () => { const L = Life.L; return L.cat || (L.cat = { st: 'none', map: null, x: 0, y: 0, hint: 0 }); };
  let fol = { map: null, x: 0, y: 0, mv: false }, an = { n: 'walk', t: 0, loop: true, next: 0, dir: 'south' }, lastMap = null, lastDay = -1, meowAt = 0;

  const gv = { dir: 'south' };
  function play(n, loop, dir) { an = { n, t: 0, loop: !!loop, next: an.next, dir: dir || an.dir }; }
  let _mAt = 0, _prevN = '';
  function meowSound(force) {
    const nw = performance.now(); if (force ? nw - _mAt < 800 : nw - _mAt < 15000) return; _mAt = nw;
    try { if (typeof Som !== 'undefined' && Som.play('gato-miau', 0.8, Math.random() < 0.65 ? 0.95 + Math.random() * 0.1 : 1.25 + Math.random() * 0.12)) return; } catch (e) { }
    try {
      const ac = getAC(); if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(860, t + 0.18); o.frequency.linearRampToValueAtTime(560, t + 0.5);
      f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1700, t + 0.2); f.frequency.linearRampToValueAtTime(800, t + 0.5); f.Q.value = 3;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(f); f.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.6);
    } catch (e) { }
  }
  function pickSpot() {                                       // ponto livre aleatório no mapa atual
    const m = World.map, w = m.rows[0].length * 16, h = m.rows.length * 16;
    for (let i = 0; i < 400; i++) {
      const x = 24 + Math.random() * (w - 48), y = 30 + Math.random() * (h - 50);
      if (typeof boxFree === 'function' && boxFree(x, y) && Math.hypot(x - World.me.px, y - World.me.py) > 70) return [Math.round(x), Math.round(y)];
    }
    return [Math.round(World.me.px + 60), Math.round(World.me.py)];
  }
  function hideCat() { const c = st(); c.map = MAPS_OK[Math.floor(Math.random() * MAPS_OK.length)]; c.x = 0; c.y = 0; c.hint = 0; }

  let LS = { mode: 'idle', n: 0, pause: 1500, tg: null, mt: 0 };                // estado do gato escondido: parado, andando ou fugindo
  function freePoint(minD, maxD) {                                                // ponto livre perto do gato, longe do jogador
    for (let k = 0; k < 60; k++) {
      const a = Math.random() * 6.283, r = minD + Math.random() * (maxD - minD), m = World.map, w = m.rows[0].length * 16, h = m.rows.length * 16;
      const x = Math.min(w - 24, Math.max(24, World.me.px + Math.cos(a) * r)), y = Math.min(h - 24, Math.max(30, World.me.py + Math.sin(a) * r));
      if (typeof boxFree !== 'function' || boxFree(x, y)) return [x, y];
    } return null;
  }
  function mv(c, dt, tx, ty, sp, run) {                                           // move o gato escondido; true ao chegar
    const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d < 3) return true;
    const k = Math.min(dt, 60) / 1000 * sp, nx = c.x + dx / d * k, ny = c.y + dy / d * k, free = (x, y) => typeof boxFree !== 'function' || boxFree(x, y);
    if (free(nx, ny)) { c.x = nx; c.y = ny; } else if (free(nx, c.y)) c.x = nx; else if (free(c.x, ny)) c.y = ny; else { LS.mt += dt; if (LS.mt > 600) return true; }
    const want = run ? 'run' : 'walk', dr = dir8(dx, dy);
    if (an.n !== want || !an.loop) an = { n: want, t: 0, loop: true, next: 0, dir: dr }; else an.dir = dr;
    return false;
  }
  function visAlpha(c) {                                                          // o gato só aparece quando você chega perto
    const d = Math.hypot(World.me.px - c.x, World.me.py - c.y); return d < 90 ? 1 : d > 150 ? 0 : (150 - d) / 60;
  }
  function stepLost(dt, c) {
    const d = Math.hypot(World.me.px - c.x, World.me.py - c.y), now = performance.now();
    if (d > 90 && d < 260 && now > meowAt) { meowAt = now + 18000; meowSound(); }          // dica sonora enquanto ele está escondido
    if (LS.mode === 'flee') { if (mv(c, dt, LS.tg[0], LS.tg[1], 105, true)) { LS.mode = 'idle'; LS.pause = 2200; LS.mt = 0; play('lick', false); } return; }
    if (d < 52 && LS.n < 3) { const p = freePoint(130, 240); if (p) { LS.n++; LS.tg = p; LS.mode = 'flee'; LS.mt = 0; meowSound(true); toast(LS.n < 3 ? 'O Mingau saiu correndo!' : 'O Mingau está cansado de correr...'); return; } }
    if (LS.mode === 'walk') { if (mv(c, dt, LS.tg[0], LS.tg[1], 38, false)) { LS.mode = 'idle'; LS.pause = 1500 + Math.random() * 2500; LS.mt = 0; Math.random() < 0.5 ? play('sleep', true) : play('lick', false); } return; }
    LS.pause -= dt;
    if (d < 70 && an.n !== 'meow' && now > meowAt) { play('meow', false); meowAt = now + 15000; meowSound(); }
    if (LS.pause <= 0) {
      const a = Math.random() * 6.283, r = 50 + Math.random() * 80, tx = c.x + Math.cos(a) * r, ty = c.y + Math.sin(a) * r, ok = typeof boxFree !== 'function' || boxFree(tx, ty);
      if (ok) { LS.mode = 'walk'; LS.tg = [tx, ty]; LS.mt = 0; } else LS.pause = 800;
    }
  }
  function update(dt) {
    // encostar no balcão (andando para cima) abre a conversa com a Dona Pérola, que fica atrás dele
    if (World.map && World.map.id === 'loja' && !World.locked && !pet) {
      const m = World.me, pn = (World.map.npcs || []).find(n => n.id === 'perola'), nx = pn ? pn.x * 16 + 8 : 221;
      const inp = World.input ? World.input() : [0, 0, 0], push = inp[2] && inp[1] < -0.3 && m.py >= 108 && m.py <= 124 && Math.abs(m.px - nx) < 46;
      ctT = push ? ctT + Math.min(dt, 60) : 0;
      if (ctCool > 0) ctCool -= dt;
      if (ctT > 260 && ctCool <= 0) { ctT = 0; ctCool = 2500; World.stick.x = World.stick.y = 0; World.interact(); }
    }
    if (pet) {
      if (pet.walk) {                                                           // o herói se aproxima da posição certa antes da cena
        const m = World.me, dx = pet.walk[0] - m.px, dy = pet.walk[1] - m.py, d = Math.hypot(dx, dy), k = Math.min(dt, 60) / 1000 * 80; pet.w += dt;
        if (d <= k || pet.w > 1100) { m.px = pet.walk[0]; m.py = pet.walk[1]; pet.walk = null; pet.t = 0; try { if (!(typeof Som !== 'undefined' && Som.play('gato-ronronar', 0.8, 1))) meowSound(true); } catch (e) { } }
        else { m.px += dx / d * k; m.py += dy / d * k; m.dir = dir8(dx, dy); m.moving = true; m.dist = (m.dist || 0) + k; }
        return;
      }
      if (pet.back) {                                                           // volta andando para onde estava
        const m = World.me, dx = pet.m0[0] - m.px, dy = pet.m0[1] - m.py, d = Math.hypot(dx, dy), k = Math.min(dt, 60) / 1000 * 80; pet.w += dt;
        if (d > k && pet.w < 1800) { m.px += dx / d * k; m.py += dy / d * k; m.dir = dir8(dx, dy); m.moving = true; m.dist = (m.dist || 0) + k; return; }
        m.px = pet.m0[0]; m.py = pet.m0[1]; m.moving = false; pet = null; World.locked = false; an.next = performance.now() + 3000; return;
      }
      pet.t += dt;
      if (pet.t >= PC.dur && pet.m0) { pet.back = true; pet.w = 0; return; }
      if (pet.t >= PC.dur) {
        pet = null; World.locked = false; an.next = performance.now() + 3000; const m = World.me;
        if (typeof boxFree === 'function') for (let i = 0; i < 30 && !boxFree(m.px, m.py); i++) m.py += 2;   // sai da frente da vitrine
        m.moving = false;
      } else return;
    }
    if (!World.map || !Life.L) return;
    const c = st(), id = World.map.id;
    if (c.st === 'lost') {
      if (lastDay !== Life.L.day) { if (lastDay >= 0 && c.map) hideCat(); lastDay = Life.L.day; }   // dormir esconde o gato de novo
      if (id !== lastMap && id === c.map) {
        if (!c.x) { const p = pickSpot(); c.x = p[0]; c.y = p[1]; }
        setTimeout(() => { toast('Miau... tem um gato por aqui!'); meowSound(true); }, 900);
      }
    }
    if (id !== 'loja') food = null;
    if (id !== lastMap) LS = { mode: 'idle', n: 0, pause: 1500, tg: null, mt: 0 };
    if (id !== lastMap && id === 'loja' && c.st === 'home') startJump();
    lastMap = id;
    an.t += dt;
    if (an.n === 'meow' && _prevN !== 'meow' && st().st !== 'none' && st().st !== 'refused') meowSound();   // som sempre que a animação de miar começa
    _prevN = an.n;
    if (c.st === 'found') {                                   // o gato segue você até a loja
      if (fol.map !== id) { fol.map = id; fol.x = World.me.px - 10; fol.y = World.me.py + 8; }
      const dx = World.me.px - fol.x, dy = World.me.py - fol.y, d = Math.hypot(dx, dy);
      let mv = false;
      if (d > 64) fol.go = 1; else if (d < 36) fol.go = 0;      // segue de longe, com folga: só anda quando você se afasta
      if (d > 110) fol.run = 1; else if (d < 70 || !fol.go) fol.run = 0;   // histerese: não troca andar/correr a cada quadro
      if (fol.go) {
        const sp = d > 200 ? 190 : fol.run ? 120 : 64, k = Math.min(dt, 60) / 1000 * sp, nx = fol.x + dx / d * k, ny = fol.y + dy / d * k;
        const free = (x, y) => typeof boxFree !== 'function' || boxFree(x, y);
        if (free(nx, ny)) { fol.x = nx; fol.y = ny; mv = true; } else if (free(nx, fol.y)) { fol.x = nx; mv = true; } else if (free(fol.x, ny)) { fol.y = ny; mv = true; }
        if (d > 600) { fol.x = World.me.px - 10; fol.y = World.me.py + 8; }   // último recurso (muito longe, fora da tela)
      }
      if (d > 6) an.dir = dir8(dx, dy);
      if (mv) fol.idle = 0; else fol.idle = (fol.idle || 0) + Math.min(dt, 60);
      const resting = !mv && fol.idle > 0;                   // parado perto de você: lambe e mia, sem congelar
      const want = mv ? (fol.run ? 'run' : 'walk') : resting ? (['lick', 'meow', 'lick', 'eat', 'sleepin', 'lick'][Math.floor(fol.idle / 3200) % 6]) : 'walk';
      const lp = mv || resting;
      if (an.n !== want || an.loop !== lp) { an = { n: want, t: (mv && an.loop && (an.n === 'walk' || an.n === 'run') && (want === 'walk' || want === 'run')) ? an.t : 0, loop: lp, next: an.next, dir: an.dir }; }
      fol.mv = mv; return;
    }
    const fps = fpsOf(an.n), fr = AN[an.n][2], idx = Math.floor(an.t / 1000 * fps);
    const where = (id === 'loja' && c.st === 'home') || (c.st === 'lost' && id === c.map && c.x);
    if (!where) return;
    if (c.st === 'home' && id === 'loja' && jp.ph !== 'top') { stepJump(dt); return; }
    if (c.st === 'home' && id === 'loja' && jp.ph === 'top' && jp.topEnd && performance.now() > jp.topEnd && an.n !== 'sleep' && an.n !== 'sleepin') { startDown(); return; }
    if (c.st === 'lost') { stepLost(dt, c); return;
    } else idleStep();                                                                              // gato em cima da vitrine: sempre animando
  }

  function pos() {
    const c = st(), id = World.map.id;
    if (c.st === 'home' && id === 'loja') return jp.ph === 'top' ? [HOME.x, HOME.y] : [jp.cx, jp.cy];
    if (c.st === 'lost' && id === c.map && c.x) return [c.x, c.y];
    if (c.st === 'found' && fol.map === id) return [fol.x, fol.y];
    return null;
  }
  function ents(list, g, map, m) {
    if (pet && !pet.walk && !pet.back) { pet.g = g; petEnt(list); return; }
    if (food && map.id === 'loja') list.push({ k: 'comida', y: food.y, f: () => {        // tigela de ração no chão
      const x = Math.round(food.x), y = Math.round(food.y);
      g.fillStyle = 'rgba(20,12,30,0.25)'; g.beginPath(); g.ellipse(x, y, 8, 2.6, 0, 0, 6.283); g.fill();
      g.fillStyle = '#b8453f'; g.beginPath(); g.ellipse(x, y - 1, 6.5, 2.8, 0, 0, 6.283); g.fill();
      g.fillStyle = '#e07a5f'; g.beginPath(); g.ellipse(x, y - 2, 5.2, 2, 0, 0, 6.283); g.fill();
      g.fillStyle = '#8a5a2b'; g.beginPath(); g.ellipse(x, y - 2.4, 4.2, 1.4, 0, 0, 6.283); g.fill();
      g.fillStyle = '#c28a4b'; [[-2, -3], [0, -3.4], [2, -3], [-1, -2], [1, -2.2]].forEach(([dx, dy]) => g.fillRect(x + dx, y + dy, 1, 1));
    } });
    const p = pos(); if (!p || !AT.complete) return;
    list.push({ k: 'gato', y: p[1] + (map.id === 'loja' && st().st === 'home' && (jp.ph === 'top' || (jp.ph === 'jump' && jp.t > 400) || (jp.ph === 'down' && jp.t < 800)) ? 64 : 0), f: () => {
      const a = AN[an.n], fr = a[2], fps = fpsOf(an.n);
      let i = Math.floor(an.t / 1000 * fps); i = an.loop ? i % fr : Math.min(i, fr - 1); if (an.n === 'walk' && !an.loop) i = 0;
      gv.dir = an.dir; const row = SHEET_ROW.indexOf(typeof Giro !== 'undefined' ? Giro.dir(gv) : an.dir), s = CELL * SC;
      const sm = g.imageSmoothingEnabled, ga = g.globalAlpha, va = st().st === 'lost' ? visAlpha(st()) : 1; g.imageSmoothingEnabled = false; g.globalAlpha = va;
      const sh = (jp.ph === 'jump' || jp.ph === 'down') && st().st === 'home' ? 0 : 1;   // sombra no chão (some no ar durante o salto)
      if (sh) { g.fillStyle = 'rgba(20,12,30,' + (0.3 * va).toFixed(2) + ')'; g.beginPath(); g.ellipse(Math.round(p[0]), Math.round(p[1]) - 1, 8, 2.8, 0, 0, 6.283); g.fill(); }
      g.drawImage(a[3] ? AT2 : AT, a[0] + i * CELL, a[1] + row * CELL, CELL, CELL, Math.round(p[0] - 48 * SC), Math.round(p[1] - FY * SC), s, s);
      g.imageSmoothingEnabled = sm; g.globalAlpha = ga;
      if (st().st !== 'found' && !(st().st === 'lost' && va < 1) && !World.locked && Math.hypot(m.px - p[0], m.py - p[1]) < 34) World.tag(g, '!', p[0], p[1] - 40 + Math.round(Math.sin(World.t / 180) * 1.5), '#ff6fa8');
    } });
  }
  function interact(px, py, hasBetter) {                       // true se o toque foi no gato
    const p = pos(); if (!p || Math.hypot(px - p[0], py - (p[1] + (World.map.id === 'loja' && st().st === 'home' && jp.ph === 'top' ? 40 : 0))) > 36) return false;
    const c = st();
    if (c.st === 'lost') {
      c.st = 'found'; c.map = null; Save.store(); meowSound(true); fol = { map: World.map.id, x: c.x || World.me.px - 10, y: c.y || World.me.py + 8, mv: false }; an.next = 0;
      Life.msg('Dona Pérola', 'Você achou o Mingau? Volte à loja, estou ansiosa!');
      World.dialog({ title: 'Gato Laranja', text: 'Miau! O Mingau ronrona e passa a seguir você. Leve o gatinho de volta para a Dona Pérola, lá na loja!', buttons: [{ label: 'Ok' }] });
      return true;
    }
    if (c.st === 'found') { meowSound(true); toast('Mingau está seguindo você. Leve-o até a Dona Pérola!'); return true; }
    if (c.st === 'home' && World.map.id === 'loja') {
            World.dialog({ title: 'Mingau', text: 'O Mingau olha para você com os olhinhos brilhando.', buttons: [
        ...(jp.ph === 'top' ? [] : [{ label: 'Dar comida', fn: () => { if (food) { toast('Já tem comida no chão!'); return; } let fx = World.me.px + 6, fy = World.me.py + 6; if (typeof boxFree === 'function' && !boxFree(fx, fy)) { fx = World.me.px; fy = World.me.py; } food = { x: fx, y: fy }; toast('A comida caiu no chão. O Mingau vem comer!'); } }]),
        { label: 'Fazer carinho', fn: () => {
          if (jp.ph !== 'top') { petStart(); return; }
          const m = World.me, ok = (x, y) => typeof boxFree !== 'function' || boxFree(x, y);   // a vitrine é grande e alta demais: o Mingau desce até você
          const cand = [[m.px + 18, m.py + 2], [m.px - 18, m.py + 2], [m.px, m.py + 20], [m.px + 14, m.py + 14], [m.px - 14, m.py + 14]], t = cand.find(q => ok(q[0], q[1])) || [m.px, m.py + 10];
          World.locked = true; World.stick.x = World.stick.y = 0; startDown(t, true);
        } },
        { label: 'Voltar', alt: true, fn: () => { } },
      ] });
      return true;
    }
    if (c.st === 'home') { play('meow', false); an.next = performance.now() + 5000; try { if (!(typeof Som !== 'undefined' && Som.play('gato-ronronar', 0.7, 1))) meowSound(); } catch (e) { meowSound(); } toast('Mingau ronrona e esfrega a cabeça em você ♥'); return true; }
    return false;
  }
  function perola(npc) {                                       // true se a Pérola falou da missão
    const c = st();
    if (c.st === 'none') {
      World.dialog({ title: npc.name, text: 'Ai, meu gatinho Mingau sumiu! Ele é laranja e adora cochilar em cantinhos quietos. Se você escutar um miau pelo campus, procure por ele. Pode me ajudar? Dou uma recompensa!', buttons: [
        { label: 'Eu ajudo!', fn: () => { c.st = 'lost'; hideCat(); lastMap = null; lastDay = Life.L.day; Save.store(); Life.msg('Dona Pérola', 'Procure o Mingau pelo campus, dormitórios e sala de aula. Ele mia quando você chega perto!'); toast('Missão: ache o gato da Dona Pérola'); } },
        { label: 'Agora não', alt: true, fn: () => { c.st = 'refused'; Save.store(); } },
      ] });
      return true;
    }
    if (c.st === 'lost') { World.dialog({ title: npc.name, text: 'Ainda nada do Mingau... Ele pode estar em qualquer lugar do campus. Cada vez que você dorme, ele se esconde em outro canto!', buttons: [{ label: 'Vou procurar' }] }); return true; }
    if (c.st === 'found') {
      World.dialog({ title: npc.name, text: 'Mingau! Meu gatinho! Muito obrigada! Fique com esta recompensa e a carta dele. Agora ele vai morar aqui no balcão.', buttons: [{ label: 'De nada!', fn: () => {
        c.st = 'home'; fol.map = null; Save.addCoins(250); Save.addCard('gato'); Life.addPD(40); Save.store(); an.next = 0; startJump();
        toast('Recompensa: 250 moedas, +40 PD e a carta Gato do Corredor Escuro'); Life.msg('Dona Pérola', 'O Mingau já se acomodou no balcão. Passe lá para fazer carinho nele!');
      } }] });
      return true;
    }
    return false;
  }
  function extraBtn() { return st().st === 'refused' ? [{ label: 'Sobre o gato', fn: () => { st().st = 'none'; setTimeout(() => perola(World.map.npcs[0]), 30); } }] : []; }
  return { update, ents, interact, petting: () => !!(pet && !pet.walk && !pet.back), petStart, perola, extraBtn, dbg: () => ({ pk: PC.k, pcv: !!PC.cv, pn: PC.n, a2: AT2.naturalWidth + 'x' + AT2.naturalHeight, at: Math.round(an.t), al: an.loop, fm: fol.mv, go: fol.go, ls: LS.mode, n: LS.n, c: [Math.round(st().x), Math.round(st().y)], ph: jp.ph, x: Math.round(jp.cx), y: Math.round(jp.cy), an: an.n, dir: an.dir }) };
})();
