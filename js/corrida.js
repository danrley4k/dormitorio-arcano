// Corrida do herói (menino): início → loop → freada. Quadros do PixelLab (Heroi topete 80), 5 direções + espelho para o oeste.
// Folha: 8 linhas (ordem SHEET_ROW) x 24 colunas de 128 px: 0-7 início, 8-15 loop, 16-23 freada.
// Regras: depois de ~0,4 s andando começa a correr; correndo >= 1,5 s e parando, toca a freada.
const Corrida = (() => {
  const ROW = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const CELL = 128, K = 0.7, G = { dw: CELL * K, dh: CELL * K, ox: 64 * K, oy: 100 * K };   // âncora do pé igual à do herói parado (40,67 em 80x80)
  const T_GRACE = 380, T_STOP = 70, T_DIR = 130, T_WALK = 400, T_START = 8 * 70, T_BRAKE = 8 * 90, T_MIN = 1500, V_RUN = 1.45, PX_FRAME = 6.2;
  const sheets = {}, cuts = {};
  function sheet(l) {
    if (!sheets[l]) { const im = new Image(); im.src = `img/sheets/run3_${l}.png`; sheets[l] = im; }
    const im = sheets[l]; return im.complete && im.naturalWidth ? im : null;
  }
  function cut(l, r, c) {
    const k = l + r + '_' + c; if (cuts[k]) return cuts[k];
    const im = sheet(l); if (!im) return null;
    const cv = document.createElement('canvas'); cv.width = cv.height = CELL; cv.getContext('2d').drawImage(im, c * CELL, r * CELL, CELL, CELL, 0, 0, CELL, CELL);
    return (cuts[k] = cv);
  }
  const A = { rot: {}, walk: {}, g: G };
  // ---- poeira da freada: cor tirada do chão sob o pé (areia = nuvem clara, grama = folhinhas verdes e terra) ----
  const DV = { south: [0, 1], 'south-east': [.71, .71], east: [1, 0], 'north-east': [.71, -.71], north: [0, -1], 'north-west': [-.71, -.71], west: [-1, 0], 'south-west': [-.71, .71] };
  // 16 quadros a 14 fps (PixelLab VFX): nuvem de poeira no chão; a de grama traz folhinhas e terra
  const DUST = { areia: { w: 55, h: 34, ax: 28, ay: 19 }, grama: { w: 53, h: 41, ax: 26, ay: 26 } }, T_DUST = 16 * 71;
  for (const k in DUST) { const im = new Image(); im.src = `img/fx/freada_${k}.png`; DUST[k].im = im; }
  // tipo de chão pelo mapa (sem ler pixels da tela, que trava a GPU): '.' = grama, o resto = areia/caminho; devolve uma cor que o resto do código entende
  function ground(g, m) {
    try { const mp = World.map, ch = mp.rows[Math.floor((m.py - 1) / 16)][Math.floor(m.px / 16)]; return ch === '.' ? [100, 150, 70] : [210, 177, 105]; } catch (e) {}
    return [210, 177, 105];
  }
  function dustDraw(g, s) {
    const d = s.dust; if (!d) return; if (d.t >= T_DUST) { s.dust = null; return; }
    const q = DUST[d.k], f = Math.min(15, Math.floor(d.t / 71)); if (!q.im.complete || !q.im.naturalWidth) return;
    g.drawImage(q.im, (f % 4) * q.w, Math.floor(f / 4) * q.h, q.w, q.h, Math.round(d.x - q.ax), Math.round(d.y - q.ay + 1), q.w, q.h);
  }
  // poeirinha fraca enquanto corre (PixelLab VFX): 8 quadros a 14 fps, folha 3x3 de 24x18, âncora (14,12), sai para a esquerda (mirrada quando corre para a esquerda)
  const RP = { areia: new Image(), grama: new Image() }; RP.areia.src = 'img/fx/corrida_areia.png'; RP.grama.src = 'img/fx/corrida_grama.png';
  function runPuffs(g, s) {
    const L = s.pf; if (!L || !L.length) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; if (p.t >= 8 * 71) { L.splice(i, 1); continue; }
      const im = RP[p.k], f = Math.floor(p.t / 71); if (!im.complete || !im.naturalWidth) continue;
      g.save(); g.translate(Math.round(p.x), Math.round(p.y + 1)); if (p.fl) g.scale(-1, 1);
      g.drawImage(im, (f % 3) * 24, Math.floor(f / 3) * 18, 24, 18, -14, -12, 24, 18); g.restore();
    }
  }
  const st = m => m._run || (m._run = { s: 'walk', t: 0, mv: 0, rt: 0, d0: 0 });
  const api = {
    on: () => World.gender === 'm',
    // chamado todo quadro com o herói; devolve o multiplicador de velocidade
    tick(m, dt, moving, busy, mag) {
      const s = st(m);
      if (s.dust) s.dust.t += dt;
      // pré-carrega a folha da corrida e recorta os quadros aos poucos, para não travar na primeira corrida
      if (!api.pre && api.on()) { const l = "rasex"[Math.min(4, Save.rank())]; if (api.pi == null) api.pi = 0; if (sheet(l)) { for (let n = 0; n < 6 && api.pi < 192; n++, api.pi++) cut(l, (api.pi / 24) | 0, api.pi % 24); if (api.pi >= 192) api.pre = true; } }
      if (s.pf) for (const p of s.pf) p.t += dt;
      // analógico: só corre empurrado até a borda (mag >= 0.9); empurrar mais de leve = andar (teclado sempre 1)
      const on = s.s === 'start' || s.s === 'loop';
      const run = mag >= (on ? 0.5 : 0.9);   // já correndo: só larga abaixo de 0,5 (subir/descer rápido passa pelo meio do analógico)
      if (moving && !run && on && (s.lo = (s.lo || 0) + dt) < T_GRACE) { s.rt += dt; return s.s === 'loop' ? V_RUN : 1; }
      if (run || !moving) s.lo = 0;
      if (moving && !run) { if (s.s === 'start' || s.s === 'loop' || s.s === 'brake') s.s = 'walk'; s.mv = s.rt = s.gap = 0; return 1; }
      if (!api.on() || busy || m.intro) { s.s = 'walk'; s.mv = s.rt = s.t = 0; return 1; }
      // parada de poucos quadros (trocar de direção, raspar na parede, analógico passando pelo zero) não conta como parar
      if (moving) s.gap = 0; else if ((s.s === 'start' || s.s === 'loop') && (s.gap = (s.gap || 0) + dt) < T_STOP) { s.rt += dt; return s.s === 'loop' ? V_RUN : 1; }
      if (moving) {
        if (s.s === 'brake') { s.s = 'walk'; s.mv = s.rt = 0; }
        s.mv += dt;
        // direção da corrida: só troca depois de ~130 ms firme na nova direção (o analógico oscila entre vizinhas e as vistas de corrida são bem diferentes)
        if (!s.vd || s.s === 'walk') { s.vd = m.dir; s.cd = m.dir; s.ct = 0; }
        else if (m.dir !== s.vd) { if (s.cd !== m.dir) { s.cd = m.dir; s.ct = 0; } s.ct += dt; if (s.ct >= T_DIR) { s.vd = m.dir; s.ct = 0; } }
        else { s.cd = m.dir; s.ct = 0; }
        if (s.s === 'walk' && s.mv >= T_WALK) { s.s = 'start'; s.t = 0; s.rt = 0; sheet('r'); }
        if (s.s === 'start') { s.t += dt; s.rt += dt; if (s.t >= T_START) { s.s = 'loop'; s.t = 0; s.d0 = m.dist; } }
        else if (s.s === 'loop') s.rt += dt;
      } else {
        if (s.s === 'loop') { s.s = 'brake'; s.t = 0; s.gc = null; }   // correndo de verdade (já no loop): parou, freia na hora
        else if (s.s === 'brake') { s.t += dt; if (s.t >= T_BRAKE) { s.s = 'walk'; s.rt = 0; } }
        else s.s = 'walk';
        if (s.s !== 'brake') { s.mv = 0; s.rt = 0; }
      }
      return s.s === 'loop' ? V_RUN : s.s === 'start' ? 1 + (V_RUN - 1) * Math.min(1, s.t / T_START) : 1;
    },
    // desenha o quadro da corrida; devolve false para o jogo desenhar o andar normal
    draw(g, set, m, dir, letter, ns) {
      const s = m._run; if (!s || s.s === 'walk') { if (!ns) { runPuffs(g, s); dustDraw(g, s); } return false; }
      const r = ROW.indexOf(dir); if (r < 0) return false;
      let c = s.s === 'start' ? Math.min(7, Math.floor(s.t / 70)) : s.s === 'loop' ? 8 + Math.floor(Math.max(0, m.dist - s.d0) / PX_FRAME) % 8 : 16 + Math.min(7, Math.floor(s.t / 90));
      const img = cut(letter, r, c); if (!img) return false;
      if (s.s === 'brake' && !ns && !s.gc) { const c = ground(g, m); s.gc = c; s.dust = { k: c[1] > c[0] * 1.08 && c[1] > c[2] * 1.15 ? 'grama' : 'areia', x: m.px, y: m.py, t: 0 }; if (typeof Som !== 'undefined' && Som.ok && Som.ok()) Som.play('freada-deslizando', 0.75, 0.97 + Math.random() * 0.06); }
      if (!ns && s.s === 'loop' && m.dist - (s.pd || 0) >= 15 && DV[dir]) {
        s.pd = m.dist; const c = ground(g, m), v = DV[dir];
        (s.pf || (s.pf = [])).push({ k: c[1] > c[0] * 1.08 && c[1] > c[2] * 1.15 ? 'grama' : 'areia', x: m.px - v[0] * 5, y: m.py - v[1] * 2, t: 0, fl: v[0] < -0.1 });
      }
      if (!ns) { runPuffs(g, s); dustDraw(g, s); }
      drawSpr(g, A, dir, false, m.px, m.py, 0, 0, !!ns, img);
      return true;
    },
    state: m => (m._run ? m._run.s : 'walk')
  };
  return api;
})();
