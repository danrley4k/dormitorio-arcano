'use strict';
// ---------- Temas do palco do duelo: fundo de cada local, cartas de campo e plateia da Arena ----------
// Tudo é pintado UMA vez (quando o duelo abre ou quando uma carta de campo muda). Nada roda por quadro:
// o custo durante o duelo é zero. A plateia só "pula" por alguns instantes quando algo grande acontece.
(function () {
  const S = Stage;
  const rngOf = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const vgrad = (x, stops, y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };
  const glow = (x, cx, cy, r, col, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); x.globalAlpha = a == null ? 1 : a; x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.globalAlpha = 1; };
  const poly = (x, pts, fill) => { x.fillStyle = fill; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
  const arch = (x, cx, top, wd, ht, fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(cx - wd / 2, top + ht); x.lineTo(cx - wd / 2, top + wd / 2); x.arc(cx, top + wd / 2, wd / 2, Math.PI, 0); x.lineTo(cx + wd / 2, top + ht); x.closePath(); x.fill(); };
  const estrelas = (x, w, ymax, n, rnd) => { for (let i = 0; i < n; i++) { const br = rnd(); x.fillStyle = `rgba(${br > .8 ? '190,220,255' : '255,255,255'},${.25 + br * .7})`; x.fillRect(rnd() * w | 0, rnd() * ymax | 0, br > .93 ? 2 : 1, br > .93 ? 2 : 1); } };
  const tijolos = (x, w, y0, y1, base, linha, claro, rnd, bw, bh) => {
    x.fillStyle = base; x.fillRect(0, y0, w, y1 - y0);
    for (let y = y0, r = 0; y < y1; y += bh, r++) {
      for (let xx = (r % 2) * (bw / 2) - bw; xx < w; xx += bw) if (rnd() > .7) { x.fillStyle = claro; x.fillRect(xx + 1, y + 1, bw - 1, bh - 1); }
      x.fillStyle = linha; x.fillRect(0, y, w, 1);
      for (let xx = (r % 2) * (bw / 2); xx < w; xx += bw) x.fillRect(xx, y, 1, bh);
    }
  };
  const tocha = (x, cx, cy, col, r) => { x.fillStyle = '#2a1a10'; x.fillRect(cx - 1, cy, 3, 8); x.fillStyle = col; x.fillRect(cx - 2, cy - 4, 5, 4); x.fillStyle = '#fff2b0'; x.fillRect(cx - 1, cy - 3, 3, 2); glow(x, cx, cy - 2, r, col, .55); };
  const faixa = (x, cx, top, wd, ht, cor, ouro) => {      // bandeira pendurada com rabo em V
    x.fillStyle = cor; x.beginPath(); x.moveTo(cx - wd / 2, top); x.lineTo(cx + wd / 2, top); x.lineTo(cx + wd / 2, top + ht); x.lineTo(cx, top + ht - wd * .35); x.lineTo(cx - wd / 2, top + ht); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(cx - wd / 2, top, 2, ht - 2);
    x.fillStyle = ouro; x.fillRect(cx - wd / 2 - 1, top - 2, wd + 2, 2);
    x.beginPath(); x.moveTo(cx, top + ht * .22); x.lineTo(cx + wd * .22, top + ht * .36); x.lineTo(cx, top + ht * .5); x.lineTo(cx - wd * .22, top + ht * .36); x.closePath(); x.fill();
  };
  const vinheta = (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h * .5, h * .18, w / 2, h * .5, h * .78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  };
  const chao = (x, w, h, y0, c0, c1, linha) => {
    x.fillStyle = vgrad(x, [[0, c0], [1, c1]], y0, h); x.fillRect(0, y0, w, h - y0);
    x.fillStyle = linha; x.fillRect(0, y0, w, 1);
    for (let i = -6; i <= 6; i++) { x.fillRect(w / 2 + i * w * .09, y0, 1, 0); x.beginPath(); x.strokeStyle = linha; x.globalAlpha = .35; x.moveTo(w / 2 + i * w * .05, y0); x.lineTo(w / 2 + i * w * .16, h); x.stroke(); x.globalAlpha = 1; }
  };

  // coliseu pintado (PixelLab); enquanto não carrega, vale o desenho feito por código
  const ARENA_IMG = new Image();
  ARENA_IMG.onload = () => { try { if (S.theme === 'arena' && S.W) { S.drawBg(); S.drawCrowd(); } } catch (e) {} };
  ARENA_IMG.src = 'img/arena_fundo.png';

  // ----- ilha de duelo (cores do jogador à esquerda e do oponente à direita continuam as mesmas em todos os temas) -----
  const RIM = ['#5ef0ff', '#b79cff', '#ff7ab0'];
  const ILHA0 = { hull: '#120c2a', under: '#1d1442', fill: ['#1d2f5a', '#2a2050', '#5a2050'], ring: '#b79cff' };
  S.ilha = function (x, w, h, P) {
    P = P || ILHA0;
    const cx = w * .5, cy = h * .76, rx = w * .5, ry = h * .19, esp = h * .045;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(cx, cy + esp + ry * .55, rx * .85, ry * .4, 0, 0, 7); x.fill();
    x.fillStyle = P.hull; x.beginPath(); x.ellipse(cx, cy + esp, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.fill();
    x.fillStyle = P.under; x.beginPath(); x.ellipse(cx, cy + esp * .5, rx, ry, 0, 0, Math.PI); x.fill();
    const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, P.fill[0]); gr.addColorStop(.42, P.fill[1]); gr.addColorStop(.58, P.fill[1]); gr.addColorStop(1, P.fill[2]);
    x.fillStyle = gr; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
    if (P.detalhe) { x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.clip(); P.detalhe(x, w, h, cx, cy, rx, ry); x.restore(); }
    const rim = x.createLinearGradient(0, 0, w, 0); rim.addColorStop(0, RIM[0]); rim.addColorStop(.45, RIM[1]); rim.addColorStop(.55, RIM[1]); rim.addColorStop(1, RIM[2]);
    x.strokeStyle = rim; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke();
    x.globalAlpha = .4; x.beginPath(); x.ellipse(cx, cy, rx * .82, ry * .78, 0, 0, 7); x.stroke(); x.globalAlpha = 1;
  };

  // ----- os fundos -----
  const TEMAS = {
    // Praça Central: entardecer no campus, com os prédios ao longe
    praca: {
      ilha: { hull: '#1e1a2e', under: '#2a2440', fill: ['#2c4c5c', '#3c4458', '#5c4458'], ring: '#ffd9a0' },
      fundo(x, w, h) {
        const r = rngOf(7), hz = h * .6;
        x.fillStyle = vgrad(x, [[0, '#141235'], [.3, '#3a2a5e'], [.48, '#b5527a'], [.58, '#f08a5d'], [.66, '#ffc177']], 0, hz + 6); x.fillRect(0, 0, w, h);
        estrelas(x, w, h * .3, 50, r);
        glow(x, w * .5, hz - 4, w * .55, '#ffd28a', .5);
        x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(w * .5, hz - 6, w * .06, 0, 7); x.fill();
        poly(x, [[0, hz], [0, hz - h * .06], [w * .25, hz - h * .1], [w * .55, hz - h * .05], [w * .8, hz - h * .1], [w, hz - h * .06], [w, hz]], '#2a2150');
        // prédios do campus (silhuetas com janelas acesas)
        const pred = (px, pw, ph, cor, tel) => {
          x.fillStyle = cor; x.fillRect(px, hz - ph, pw, ph);
          if (tel) poly(x, [[px - 2, hz - ph], [px + pw / 2, hz - ph - pw * .45], [px + pw + 2, hz - ph]], cor);
          for (let yy = hz - ph + 5; yy < hz - 4; yy += 7) for (let xx = px + 3; xx < px + pw - 3; xx += 6) if (r() > .45) { x.fillStyle = '#ffd27a'; x.fillRect(xx, yy, 2, 3); }
        };
        pred(w * .02, 30, h * .2, '#1a1634', true); pred(w * .2, 26, h * .15, '#211b40', true); pred(w * .72, 30, h * .17, '#1a1634', true); pred(w * .88, 28, h * .22, '#211b40', true);
        // torre do relógio
        x.fillStyle = '#17132e'; x.fillRect(w * .44, hz - h * .27, 14, h * .27); poly(x, [[w * .44 - 2, hz - h * .27], [w * .44 + 7, hz - h * .36], [w * .44 + 16, hz - h * .27]], '#17132e');
        x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(w * .44 + 7, hz - h * .22, 4, 0, 7); x.fill(); x.fillStyle = '#17132e'; x.fillRect(w * .44 + 7, hz - h * .22 - 3, 1, 4);
        // árvores dos lados e postes de luz
        const arv = (px, py, rr) => { x.fillStyle = '#10201e'; x.fillRect(px - 1, py - rr * .2, 3, rr); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#15302a' : '#0f2420'; x.beginPath(); x.arc(px + (r() - .5) * rr * 1.4, py - rr * (.5 + r() * .8), rr * (.55 + r() * .3), 0, 7); x.fill(); } };
        [.05, .14, .86, .95].forEach(p => arv(w * p, hz + 2, 20 + r() * 8));
        [.31, .69].forEach(p => { x.fillStyle = '#14102a'; x.fillRect(w * p, hz - 30, 2, 30); x.fillStyle = '#ffe08a'; x.fillRect(w * p - 2, hz - 33, 6, 4); glow(x, w * p + 1, hz - 31, 16, '#ffd070', .55); });
        for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,240,150,' + (.4 + r() * .5) + ')'; x.fillRect(r() * w | 0, hz - 40 + r() * 36 | 0, 1, 1); }
        chao(x, w, h, hz, '#2a2036', '#120c1c', 'rgba(255,200,140,.25)');
      },
    },
    // Rubi: salão de tijolos vermelhos, janelas em arco e bandeiras
    rubi: {
      ilha: { hull: '#1a0808', under: '#2a1010', fill: ['#5a2a3c', '#4c2230', '#6a2a30'], ring: '#ffb090' },
      fundo(x, w, h) {
        const r = rngOf(3), hz = h * .6;
        tijolos(x, w, 0, hz, '#2c1114', '#1b0709', '#3c1a1d', r, 14, 6);
        x.fillStyle = '#150506'; x.fillRect(0, 0, w, 7); x.fillStyle = '#3a1a14'; x.fillRect(0, 7, w, 1);
        [.2, .8].forEach(p => {
          const cx = w * p; arch(x, cx, h * .1, 34, h * .34, '#0e1030'); x.save(); x.beginPath(); x.rect(cx - 17, h * .1, 34, h * .34); x.clip();
          x.fillStyle = vgrad(x, [[0, '#0d1238'], [1, '#2b3a80']], h * .1, h * .44); x.fillRect(cx - 17, h * .1, 34, h * .34); x.fillStyle = '#fff4c8'; x.beginPath(); x.arc(cx + 5, h * .2, 4, 0, 7); x.fill(); estrelas(x, w, 0, 0, r); x.restore();
          x.strokeStyle = '#4a1e1e'; x.lineWidth = 2; x.strokeRect(cx - 17, h * .1 + 17, 34, h * .34 - 17); x.beginPath(); x.moveTo(cx, h * .1); x.lineTo(cx, h * .44); x.moveTo(cx - 17, h * .26); x.lineTo(cx + 17, h * .26); x.stroke();
          x.fillStyle = '#4a1e1e'; x.fillRect(cx - 20, h * .44, 40, 3);
          poly(x, [[cx - 14, h * .44 + 3], [cx + 14, h * .44 + 3], [cx + 40, hz + 10], [cx - 40, hz + 10]], 'rgba(120,150,255,.08)');
        });
        faixa(x, w * .5, 8, 26, h * .36, '#a02a2e', '#e8c25a');
        faixa(x, w * .36, 8, 14, h * .2, '#7a1f24', '#e8c25a'); faixa(x, w * .64, 8, 14, h * .2, '#7a1f24', '#e8c25a');
        tocha(x, w * .08, h * .34, '#ff8a3a', 20); tocha(x, w * .92, h * .34, '#ff8a3a', 20);
        chao(x, w, h, hz, '#3a1612', '#120606', 'rgba(255,150,110,.28)');
      },
    },
    // Âmbar: salão dourado com raios de luz entrando pelas janelas
    ambar: {
      ilha: { hull: '#2a1e08', under: '#3a2a0e', fill: ['#6e5c2a', '#5c4a20', '#704c28'], ring: '#ffe08a' },
      fundo(x, w, h) {
        const r = rngOf(5), hz = h * .6;
        tijolos(x, w, 0, hz, '#4a3a16', '#33270c', '#5c4a1e', r, 16, 7);
        x.fillStyle = '#2a1f08'; x.fillRect(0, 0, w, 7); x.fillStyle = '#8a6a22'; x.fillRect(0, 7, w, 1);
        // estantes com livros nas pontas
        [[2], [w - 34]].forEach(([sx]) => { x.fillStyle = '#2a1c08'; x.fillRect(sx, h * .12, 32, h * .34); for (let i = 0; i < 4; i++) { const yy = h * .12 + 6 + i * (h * .34 - 8) / 4; x.fillStyle = '#1a1004'; x.fillRect(sx, yy + 15, 32, 2); for (let b = 0; b < 8; b++) { x.fillStyle = ['#a04040', '#d4a82a', '#3a6a9a', '#4a8a4a', '#8a4a9a'][(r() * 5) | 0]; x.fillRect(sx + 2 + b * 3.6, yy + 15 - (7 + r() * 7), 3, 7 + r() * 7); } } });
        // janelas altas e feixes de luz
        [.34, .5, .66].forEach((p, i) => {
          const cx = w * p; arch(x, cx, h * .08, 20, h * .36, '#fff1b8'); x.fillStyle = '#c89a2a'; x.fillRect(cx - 1, h * .08, 2, h * .36); x.fillRect(cx - 10, h * .22, 20, 2);
          poly(x, [[cx - 9, h * .44], [cx + 9, h * .44], [cx + 38 - i * 24 + 14, hz + 14], [cx - 38 - i * 24 + 14, hz + 14]], 'rgba(255,230,140,.13)');
          poly(x, [[cx - 4, h * .44], [cx + 4, h * .44], [cx + 14 - i * 24 + 14, hz + 14], [cx - 14 - i * 24 + 14, hz + 14]], 'rgba(255,240,180,.1)');
        });
        faixa(x, w * .2, 8, 14, h * .22, '#c8962a', '#fff0b0'); faixa(x, w * .8, 8, 14, h * .22, '#c8962a', '#fff0b0');
        for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,240,170,' + (.2 + r() * .5) + ')'; x.fillRect(w * .28 + r() * w * .45 | 0, h * .15 + r() * h * .45 | 0, 1, 1); }
        chao(x, w, h, hz, '#4a3410', '#150e04', 'rgba(255,220,130,.3)');
      },
    },
    // Safira: salão azul com um grande aquário
    safira: {
      ilha: { hull: '#0a1030', under: '#142048', fill: ['#1f3e84', '#26346e', '#4a3070'], ring: '#9ad8ff' },
      fundo(x, w, h) {
        const r = rngOf(9), hz = h * .6;
        x.fillStyle = vgrad(x, [[0, '#0a1230'], [1, '#18286a']], 0, hz); x.fillRect(0, 0, w, hz);
        for (let xx = 0; xx < w; xx += 14) { x.fillStyle = 'rgba(80,120,220,.08)'; x.fillRect(xx, 0, 1, hz); }
        // moldura e água do aquário
        const ax = w * .1, ay = h * .09, aw = w * .8, ah = h * .36;
        x.fillStyle = '#0a1438'; x.fillRect(ax - 4, ay - 4, aw + 8, ah + 8);
        x.fillStyle = vgrad(x, [[0, '#4ab8e8'], [.35, '#1c78b4'], [1, '#08285a']], ay, ay + ah); x.fillRect(ax, ay, aw, ah);
        x.save(); x.beginPath(); x.rect(ax, ay, aw, ah); x.clip();
        for (let i = 0; i < 5; i++) poly(x, [[ax + aw * (.1 + i * .2), ay], [ax + aw * (.16 + i * .2), ay], [ax + aw * (.1 + i * .2) - 14, ay + ah], [ax + aw * (.04 + i * .2) - 14, ay + ah]], 'rgba(200,240,255,.12)');
        for (let i = 0; i < 6; i++) {                                  // peixes
          const fx = ax + 10 + r() * (aw - 30), fy = ay + 8 + r() * (ah - 30), dir = r() > .5 ? 1 : -1, c = ['#ffb03a', '#ff6a8a', '#e8f4ff', '#7affc8'][i % 4];
          x.fillStyle = c; x.beginPath(); x.ellipse(fx, fy, 6, 3, 0, 0, 7); x.fill(); poly(x, [[fx - dir * 5, fy], [fx - dir * 10, fy - 3], [fx - dir * 10, fy + 3]], c);
          x.fillStyle = '#082040'; x.fillRect(fx + dir * 3, fy - 1, 1, 1);
        }
        for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(220,250,255,' + (.3 + r() * .5) + ')'; x.fillRect(ax + r() * aw | 0, ay + r() * ah | 0, 2, 2); }
        x.fillStyle = '#c8b27a'; x.fillRect(ax, ay + ah - 6, aw, 6);                       // areia
        for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#1c8a5a' : '#2aa86a'; x.fillRect(ax + 8 + i * (aw / 9), ay + ah - 6 - (8 + r() * 14), 2, 8 + r() * 14); }
        x.restore();
        faixa(x, w * .04, 6, 12, h * .26, '#2a52b4', '#bfe0ff'); faixa(x, w * .96, 6, 12, h * .26, '#2a52b4', '#bfe0ff');
        poly(x, [[ax, ay + ah + 4], [ax + aw, ay + ah + 4], [w * .98, hz + 12], [w * .02, hz + 12]], 'rgba(80,190,255,.1)');
        chao(x, w, h, hz, '#122056', '#060a1c', 'rgba(120,190,255,.3)');
      },
    },
    // Esmeralda: estufa com cúpula de vidro, cipós e vaga-lumes
    esmeralda: {
      ilha: { hull: '#06180e', under: '#0e2a18', fill: ['#1f5c42', '#1a4a30', '#4c4c30'], ring: '#b0ffc0' },
      fundo(x, w, h) {
        const r = rngOf(13), hz = h * .6;
        x.fillStyle = vgrad(x, [[0, '#04101c'], [1, '#0c2a30']], 0, hz); x.fillRect(0, 0, w, hz);
        estrelas(x, w, hz * .8, 50, r);
        glow(x, w * .5, h * .3, w * .5, '#2a9a6a', .22);
        x.strokeStyle = '#1f6a44'; x.lineWidth = 2;                       // estrutura da cúpula
        for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(w * .5, -h * .05); x.quadraticCurveTo(w * (.1 + i * .16), h * .2, w * (-.05 + i * .22), hz); x.stroke(); }
        x.lineWidth = 1; for (let k = 1; k < 4; k++) { x.beginPath(); x.ellipse(w / 2, -h * .05, w * .62 * k / 3, hz * k / 3.4, 0, 0, Math.PI); x.stroke(); }
        // cipós pendurados
        for (let i = 0; i < 16; i++) {
          const vx = r() * w | 0, vl = h * (.08 + r() * .22); x.fillStyle = '#16603a'; x.fillRect(vx, 0, 1, vl);
          for (let l = 4; l < vl; l += 5) { x.fillStyle = r() > .5 ? '#2a9a58' : '#1f7a46'; x.fillRect(vx + (l % 10 ? 1 : -2), l, 3, 2); }
        }
        // folhas grandes nos cantos
        const folha = (fx, fy, ang, sz, col) => { x.save(); x.translate(fx, fy); x.rotate(ang); x.fillStyle = col; x.beginPath(); x.ellipse(0, -sz / 2, sz * .22, sz / 2, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(-.5, -sz, 1, sz); x.restore(); };
        for (let i = 0; i < 7; i++) { folha(w * .02 + i * 4, hz + 6, -.5 + i * .14, 30 + r() * 20, i % 2 ? '#145a34' : '#1c7a44'); folha(w * .98 - i * 4, hz + 6, .5 - i * .14, 30 + r() * 20, i % 2 ? '#145a34' : '#1c7a44'); }
        for (let i = 0; i < 18; i++) { const fx = r() * w, fy = h * .12 + r() * h * .46; glow(x, fx, fy, 6, '#d8ff7a', .6); x.fillStyle = '#f4ffb0'; x.fillRect(fx | 0, fy | 0, 1, 1); }
        [.3, .7].forEach(p => { x.fillStyle = '#183a24'; x.fillRect(w * p - 1, h * .08, 1, h * .08); x.fillStyle = '#9affb8'; x.fillRect(w * p - 3, h * .16, 6, 7); glow(x, w * p, h * .19, 18, '#7affa8', .5); });
        chao(x, w, h, hz, '#123a22', '#04100a', 'rgba(140,255,170,.25)');
      },
    },
    // Arena Arcana: coliseu com arquibancadas (a plateia é desenhada à parte, em #crowd)
    arena: {
      ilha: { hull: '#120c2a', under: '#1d1442', fill: ['#2c2a68', '#2a2050', '#5a2050'], ring: '#d8b8ff' },
      fundo(x, w, h) {
        if (ARENA_IMG.complete && ARENA_IMG.naturalWidth) { x.drawImage(ARENA_IMG, 0, 0, w, h); return; }
        const r = rngOf(21), hz = h * .6;
        x.fillStyle = vgrad(x, [[0, '#070618'], [1, '#241044']], 0, hz); x.fillRect(0, 0, w, hz);
        estrelas(x, w, h * .08, 14, r);
        tijolos(x, w, h * .07, h * .52, '#1c1230', '#120a22', '#271a40', r, 18, 8);
        x.fillStyle = '#0e0820'; x.fillRect(0, 0, w, h * .07);
        for (let i = 0; i < 7; i++) { const ax = w * (.07 + i * .14); arch(x, ax, h * .1, 16, h * .42, '#0a0618'); }    // arcos atrás da plateia
        faixa(x, w * .22, 4, 14, h * .2, '#6a3ab4', '#e8c25a'); faixa(x, w * .5, 4, 18, h * .24, '#a02a4a', '#e8c25a'); faixa(x, w * .78, 4, 14, h * .2, '#6a3ab4', '#e8c25a');
        tocha(x, w * .06, h * .17, '#ff9a3a', 24); tocha(x, w * .94, h * .17, '#ff9a3a', 24); tocha(x, w * .36, h * .17, '#c88aff', 20); tocha(x, w * .64, h * .17, '#c88aff', 20);
        // mureta da arquibancada, com cartazes coloridos
        x.fillStyle = '#2a1c3a'; x.fillRect(0, h * .5, w, hz - h * .5 + 4); x.fillStyle = '#6a4a9a'; x.fillRect(0, h * .5, w, 2); x.fillStyle = '#12081e'; x.fillRect(0, h * .5 + 2, w, 1);
        ['#c0392b', '#d4a82a', '#2a6ab4', '#2a9a5a', '#8a3ab4', '#c0392b', '#d4a82a', '#2a6ab4'].forEach((c, i) => { x.fillStyle = c; x.fillRect(4 + i * (w - 8) / 8, h * .5 + 5, (w - 8) / 8 - 3, 7); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(4 + i * (w - 8) / 8, h * .5 + 5, (w - 8) / 8 - 3, 1); });
        chao(x, w, h, hz, '#2a1c44', '#0a0618', 'rgba(200,160,255,.3)');
      },
    },
    // ---- cartas de campo ----
    vulcao: {
      ilha: { hull: '#0e0606', under: '#1a0a0a', fill: ['#32201e', '#241210', '#3c1810'], ring: '#ff8a3a',
        detalhe(x, w, h, cx, cy, rx, ry) { const r = rngOf(4); x.strokeStyle = '#ff6a1a'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { let px = cx - rx + r() * rx * 2, py = cy - ry + r() * ry * 2; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 4; s++) { px += (r() - .5) * 18; py += (r() - .3) * 8; x.lineTo(px, py); } x.globalAlpha = .55; x.stroke(); } x.globalAlpha = 1; } },
      fundo(x, w, h) {
        const r = rngOf(31), hz = h * .62;
        x.fillStyle = vgrad(x, [[0, '#140404'], [.35, '#4a0c08'], [.62, '#b8380c'], [.8, '#ff8a2a']], 0, hz + 8); x.fillRect(0, 0, w, h);
        for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(20,6,6,' + (.25 + r() * .3) + ')'; x.beginPath(); x.ellipse(r() * w, h * (.05 + r() * .25), 20 + r() * 30, 5 + r() * 6, 0, 0, 7); x.fill(); }
        const vulcao = (cx, base, topy, bw, tw, cor) => { poly(x, [[cx - bw / 2, base], [cx - tw / 2, topy], [cx + tw / 2, topy], [cx + bw / 2, base]], cor); };
        vulcao(w * .18, hz, h * .4, 70, 14, '#240a08'); vulcao(w * .84, hz, h * .38, 80, 16, '#240a08');
        glow(x, w * .5, h * .3, w * .5, '#ff7a1a', .5);
        vulcao(w * .5, hz + 2, h * .22, w * .95, 30, '#1c0806');
        x.fillStyle = '#ffb03a'; x.beginPath(); x.ellipse(w * .5, h * .22, 15, 4, 0, 0, 7); x.fill(); x.fillStyle = '#fff0a0'; x.beginPath(); x.ellipse(w * .5, h * .22, 8, 2, 0, 0, 7); x.fill();
        x.lineWidth = 2; for (let i = 0; i < 5; i++) { const sx = w * .5 + (i - 2) * 6; x.strokeStyle = i % 2 ? '#ff6a1a' : '#ff9a2a'; x.beginPath(); x.moveTo(sx, h * .23); x.quadraticCurveTo(sx + (i - 2) * 22, h * .4, sx + (i - 2) * 40, hz); x.stroke(); }
        glow(x, w * .5, h * .22, 40, '#ffd060', .6);
        for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,' + (150 + r() * 80 | 0) + ',60,' + (.4 + r() * .6) + ')'; x.fillRect(r() * w | 0, h * .05 + r() * h * .55 | 0, 1, r() > .8 ? 2 : 1); }
        x.fillStyle = vgrad(x, [[0, '#3a0e06'], [1, '#0e0404']], hz, h); x.fillRect(0, hz, w, h - hz);
        x.strokeStyle = '#ff6a1a'; x.lineWidth = 1; for (let i = 0; i < 12; i++) { let px = r() * w, py = hz + r() * (h - hz); x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 3; s++) { px += (r() - .5) * 24; py += (r() - .5) * 8; x.lineTo(px, py); } x.globalAlpha = .5; x.stroke(); } x.globalAlpha = 1;
      },
    },
    lago: {
      ilha: { hull: '#0a3a52', under: '#12506a', fill: ['#2c8494', '#2c7490', '#4c82a0'], ring: '#d8faff' },
      fundo(x, w, h) {
        const r = rngOf(41), hz = h * .5;
        x.fillStyle = vgrad(x, [[0, '#6cc0e8'], [.5, '#bfe6f0'], [1, '#ffe4c4']], 0, hz); x.fillRect(0, 0, w, hz);
        glow(x, w * .5, hz - 10, w * .5, '#fff4c8', .6); x.fillStyle = '#fff8d8'; x.beginPath(); x.arc(w * .5, hz - 12, w * .045, 0, 7); x.fill();
        for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,' + (.35 + r() * .3) + ')'; x.beginPath(); x.ellipse(r() * w, h * (.06 + r() * .18), 14 + r() * 22, 3 + r() * 3, 0, 0, 7); x.fill(); }
        poly(x, [[0, hz], [0, hz - h * .12], [w * .14, hz - h * .2], [w * .3, hz - h * .1], [w * .46, hz - h * .16], [w * .62, hz - h * .08], [w * .8, hz - h * .22], [w, hz - h * .1], [w, hz]], '#6e98b8');
        poly(x, [[0, hz], [0, hz - h * .06], [w * .2, hz - h * .12], [w * .4, hz - h * .05], [w * .65, hz - h * .1], [w * .85, hz - h * .04], [w, hz - h * .08], [w, hz]], '#4a7aa0');
        poly(x, [[w * .14 - 6, hz - h * .2 + 8], [w * .14, hz - h * .2], [w * .14 + 6, hz - h * .2 + 8]], '#f0f8ff'); poly(x, [[w * .8 - 7, hz - h * .22 + 9], [w * .8, hz - h * .22], [w * .8 + 7, hz - h * .22 + 9]], '#f0f8ff');
        x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, hz - 6, w, 7);
        x.fillStyle = vgrad(x, [[0, '#58bcd0'], [.5, '#1a7a9a'], [1, '#0a3a58']], hz, h); x.fillRect(0, hz, w, h - hz);
        for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(255,248,210,' + (.25 + r() * .4) + ')'; x.fillRect(w * .5 + (r() - .5) * w * .3 | 0, hz + 2 + r() * h * .2 | 0, 3 + r() * 6, 1); }
        for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(220,250,255,' + (.15 + r() * .3) + ')'; x.fillRect(r() * w | 0, hz + 3 + r() * (h - hz - 5) | 0, 4 + r() * 10, 1); }
        for (let i = 0; i < 7; i++) { const lx = r() * w, ly = hz + 6 + r() * h * .14; x.fillStyle = '#2a8a4a'; x.beginPath(); x.ellipse(lx, ly, 6, 2, 0, 0, 7); x.fill(); if (i % 3 === 0) { x.fillStyle = '#ffb0d0'; x.fillRect(lx - 1, ly - 2, 3, 2); } }
        [.03, .08, .93, .97].forEach(p => { for (let k = 0; k < 4; k++) { x.fillStyle = '#5a7a3a'; x.fillRect(w * p + k * 3, hz - 18 + k * 2, 1, 26); x.fillStyle = '#6a4a2a'; x.fillRect(w * p + k * 3 - 1, hz - 20 + k * 2, 3, 5); } });
      },
    },
  };
  S.TEMAS = TEMAS;

  // quais temas as cartas de campo ativam (por elemento). Para uma carta nova, é só colocar uma linha aqui.
  const CAMPO_TEMA = { fogo: 'vulcao', agua: 'lago' };
  const LOCAL_TEMA = { campus: 'praca', rubi: 'rubi', ambar: 'ambar', safira: 'safira', esmeralda: 'esmeralda', arena: 'arena' };

  S.local = function () { try { return (World.map && World.map.id) || 'campus'; } catch (e) { return 'campus'; } };

  S.drawBg = function () {
    const k = 2, w = Math.ceil(this.W / k), h = Math.ceil(this.H / k);
    const b = this.bg; b.width = w; b.height = h; const x = b.getContext('2d'); x.imageSmoothingEnabled = false;
    const T = TEMAS[this.theme];
    if (T) { T.fundo(x, w, h); vinheta(x, w, h); }
    else { (this.THEMES[this.theme] || this.THEMES.espaco).call(this, x, w, h); }
  };

  // ----- plateia (só na Arena): 3 fileiras, cada uma num canvas, que dão um pulinho de torcida em lances grandes -----
  S.drawCrowd = function () {
    const box = document.getElementById('crowd'); if (!box) return;
    const on = this.local() === 'arena' && this.W > 0;
    box.style.display = on ? '' : 'none'; if (!on) return;
    while (box.children.length < 3) box.append(document.createElement('canvas'));
    const k = 2, w = Math.ceil(this.W / k), h = Math.ceil(this.H / k), r = rngOf(77);
    const tint = this.theme === 'vulcao' ? 'rgba(255,110,30,.28)' : this.theme === 'lago' ? 'rgba(70,200,230,.22)' : null;
    const pele = ['#f2c9a0', '#d9a066', '#a8703c', '#7a4a28', '#ffdcb8'], cab = ['#1a1010', '#3a2010', '#7a4a1a', '#d4a82a', '#c0c0c8', '#a02a2a', '#2a3a8a'];
    const rou = ['#c0392b', '#d4a82a', '#2a6ab4', '#2a9a5a', '#8a3ab4', '#e8e8f0', '#e87a2a', '#2a8a9a'];
    for (let t = 0; t < 3; t++) {
      const c = box.children[t]; c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      const pe = Math.round(h * (ARENA_IMG.naturalWidth ? .25 + t * .05 : .23 + t * .1)), dg = ['#1a1030', '#22163c', '#2a1c48'][t];      // pé da fileira
      if (!ARENA_IMG.naturalWidth) { g.fillStyle = dg; g.fillRect(0, pe, w, Math.round(h * .045)); g.fillStyle = '#4a3a7a'; g.fillRect(0, pe, w, 1); }
      const sp = 6 + t, sz = 5 + (t > 1 ? 1 : 0);
      for (let px = -2 + (t % 2) * 3; px < w; px += sp) {
        const xx = px + ((r() * 2) | 0), alt = sz + 5 + ((r() * 2) | 0), top = pe - alt;
        const braco = r() < .3, bandeira = r() < .06;
        g.globalAlpha = .88;
        g.fillStyle = rou[(r() * rou.length) | 0]; g.fillRect(xx, top + 4, sz, alt - 4);
        g.fillStyle = pele[(r() * pele.length) | 0]; g.fillRect(xx + 1, top, sz - 2, 4);
        g.fillStyle = cab[(r() * cab.length) | 0]; g.fillRect(xx + 1, top, sz - 2, 1);
        if (braco) { g.fillStyle = pele[(r() * pele.length) | 0]; g.fillRect(xx - 1, top - 3, 1, 5); g.fillRect(xx + sz, top - 3, 1, 5); }
        if (bandeira) { g.fillStyle = '#d8c8a0'; g.fillRect(xx + sz, top - 9, 1, 10); g.fillStyle = rou[(r() * rou.length) | 0]; g.fillRect(xx + sz + 1, top - 9, 5, 3); }
        g.globalAlpha = 1;
      }
      if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    }
  };
  S.cheer = function () {
    const box = document.getElementById('crowd'); if (!box || box.style.display === 'none' || (typeof World !== 'undefined' && World.gfx === 'baixo')) return;
    box.classList.remove('cheer'); void box.offsetWidth; box.classList.add('cheer');
    clearTimeout(this._ct); this._ct = setTimeout(() => box.classList.remove('cheer'), 1200);
  };

  // ----- ligações com o resto do palco -----
  const resize0 = S.resize;
  S.resize = function () { resize0.call(this); this.drawCrowd(); };
  const setup0 = S.setup;
  S.setup = function (oppId) {
    this.base = LOCAL_TEMA[this.local()] || 'praca'; this.theme = this.base;
    setup0.call(this, oppId);
  };
  // a carta de campo ativa troca o visual; sem carta, volta ao cenário do local
  S.sync = function (V) {
    const c = V && V.campo && CARDS[V.campo.id], want = (c && CAMPO_TEMA[c.cel]) || this.base || 'praca';
    if (want === this.theme || !this.W) return;
    this.theme = want; this.drawBg(); this.drawCrowd();
    const b = this.bg; b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap');
    clearTimeout(this._st); this._st = setTimeout(() => b.classList.remove('swap'), 900);
  };
})();
