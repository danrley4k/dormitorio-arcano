'use strict';

/* ===== anime.js ===== */
'use strict';
// ---------- Cenas estilo anime: retratos grandes, linhas de velocidade, tremor, flash, zoom e barras de cinema ----------
// Anime.play(cena, fim)  —  cena = lista de "planos". Cada plano:
//   who, text      fala (caixa de texto com placa de nome); sem text = plano sem fala (use dur em ms)
//   chars          [{ id:'guarda', x:0.72, s:7, dir:'south-west', sil:false, a:1 }]  x = posição horizontal (0 a 1), s = escala
//   fx             lista: 'lines' (linhas de velocidade), 'shake', 'flash', 'zoom' (aproxima), 'dark' (escurece), 'lightning'
//   title          texto grande no centro (cartão de título)
//   color          cor da placa de nome
//   face, side     retrato grande de quem fala (nome do arquivo em img/face/, sem .png) e o lado: 'l' ou 'r'
//   face2, face2sil  retrato menor de quem escuta (apagado); face2sil = só a silhueta
//   cam            câmera: { z:[de,até], px:[de,até], d:segundos }  (zoom e deslize lateral com parallax)
//   scene          'quarto' = interior do quarto no Rubi (o padrão é o portão sob chuva)
//   mood           'tense' (padrão) | 'hope'  — acordes da trilha
//   chars[].to, wt, dir2   o personagem caminha de x até "to" em "wt" segundos (dir = direção da caminhada, dir2 = ao parar)
const Anime = {
  el: null, cv: null, g: null, W: 0, H: 0,
  beats: [], i: 0, done: null, t0: 0, lt: 0, raf: 0, typed: 0, line: '', waiting: false,
  shake: 0, flash: 0, lines: 0, zoom: 1, darken: 0, bars: 0, drops: [], skipBtn: null, tapT: 0, _sil: new Map(), _faces: {}, _th: null,

  play(beats, done) {
    if (Anime.el) return;
    Anime.beats = beats; Anime.i = -1; Anime.done = done || null;
    const app = document.getElementById('app');
    const el = Anime.el = document.createElement('div');
    el.id = 'anime';
    el.innerHTML = '<canvas></canvas><button class="mini" id="anime-skip">Pular ⏭</button>';
    app.append(el);
    Anime.cv = el.querySelector('canvas');
    const r = app.getBoundingClientRect();
    Anime.W = Anime.cv.width = Math.min(480, Math.round(r.width));
    Anime.H = Anime.cv.height = Math.round(Anime.W * r.height / r.width);
    Anime.g = Anime.cv.getContext('2d'); Anime.g.imageSmoothingEnabled = false;
    el.onpointerdown = e => { if (e.target.id === 'anime-skip') return; Anime.tap(); };
    el.querySelector('#anime-skip').onclick = () => Anime.end();
    Anime.drops = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), v: 0.9 + Math.random() * 0.9 }));
    Anime.bars = 0; Anime.darken = 0; Anime.shake = 0; Anime.flash = 0; Anime.lines = 0; Anime.zoom = 1;
    if (typeof World !== 'undefined') { World.locked = true; if (World.pause) World.pause(); }
    Anime.lt = performance.now();
    Anime._th = (typeof Music !== 'undefined') ? Music.theme : null;
    if (typeof Music !== 'undefined') { Music.halt(); try { Music.play('title', true); } catch (e) {} }
    Anime.snd.start();
    Anime.next();
    Anime.raf = requestAnimationFrame(Anime.loop);
  },
  end() {
    cancelAnimationFrame(Anime.raf);
    Anime.snd.stop();
    if (typeof Voice !== 'undefined') Voice.stop();
    if (Anime._th && typeof Music !== 'undefined') { try { Music.play(Anime._th, true); } catch (e) {} }
    if (Anime.el) Anime.el.remove();
    Anime.el = null;
    const d = Anime.done; Anime.done = null;
    if (typeof World !== 'undefined') World.locked = false;
    if (d) d();
  },
  next() {
    Anime.i++;
    if (Anime.i >= Anime.beats.length) { Anime.end(); return; }
    const b = Anime.beats[Anime.i];
    Anime.t0 = performance.now(); Anime.typed = 0; Anime.line = b.text || ''; Anime.waiting = false;
    const fx = b.fx || [];
    if (fx.includes('shake')) Anime.shake = 1;
    if (fx.includes('flash') || fx.includes('lightning')) Anime.flash = 1;
    if (fx.includes('lines')) Anime.lines = 1;
    Anime.zoomTo = fx.includes('zoom') ? 1.22 : 1; Anime.zoom = fx.includes('zoom') ? 1 : Anime.zoom;
    if (b.text && typeof sfx === 'function') sfx('click');
    Anime.snd.beat(b);
    if (b.voice && typeof Voice !== 'undefined') Voice.say(b.voice, b.who || '', b.text || '');
  },
  tap() {
    const b = Anime.beats[Anime.i]; if (!b) return;
    if (!b.text) return;                         // planos sem fala passam sozinhos
    if (Anime.typed < Anime.line.length) { Anime.typed = Anime.line.length; return; }
    Anime.next();
  },

  // silhueta preta de um sprite (para revelar alguém aos poucos)
  sil(img, key) {
    if (Anime._sil.has(key)) return Anime._sil.get(key);
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#05060f'; x.fillRect(0, 0, c.width, c.height);
    Anime._sil.set(key, c); return c;
  },

  loop(now) {
    const A = Anime; if (!A.el) return;
    const dt = Math.min(0.05, (now - A.lt) / 1000); A.lt = now;
    const b = A.beats[A.i]; if (!b) return;
    const el = Math.max(0, (now - A.t0) / 1000);
    // avanço automático dos planos sem fala
    if (!b.text && el * 1000 >= (b.dur || 1500)) { A.next(); A.raf = requestAnimationFrame(A.loop); return; }
    if (b.text) A.typed = Math.min(A.line.length, A.typed + dt * 46);
    A.bars = Math.min(1, A.bars + dt * 2.2);
    A.shake = Math.max(0, A.shake - dt * 2.4); A.flash = Math.max(0, A.flash - dt * 2.6); A.lines = Math.max(0, A.lines - dt * 1.4);
    A.zoom += ((A.zoomTo || 1) - A.zoom) * Math.min(1, dt * 3);
    A.darken += (((b.fx || []).includes('dark') ? 0.8 : 0) - A.darken) * Math.min(1, dt * 4);
    A.draw(b, el);
    A.raf = requestAnimationFrame(A.loop);
  },

  draw(b, el) {
    const g = Anime.g, W = Anime.W, H = Anime.H;
    g.save();
    const sh = Anime.shake * 9;
    g.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh);
    // zoom da câmera (do centro)
    const cam = Anime.camAt(b, el), zz = Anime.zoom * cam.z;
    g.translate(W / 2, H * 0.55); g.scale(zz, zz); g.translate(-W / 2, -H * 0.55);
    g.save(); g.translate(cam.px * 0.45, 0); Anime.bg(g, W, H, el, b); g.restore();   // fundo desliza mais devagar (parallax)
    g.save(); g.translate(cam.px, 0);
    (b.chars || []).forEach(c => Anime.char(g, c, el, W, H));
    g.restore();
    Anime.portraits(g, b, el, W, H);
    g.restore();
    // chuva por cima (parallax: gotas rápidas)
    g.strokeStyle = 'rgba(190,210,255,.35)'; g.lineWidth = 1;
    if (b.scene !== 'quarto') Anime.drops.forEach(d => {
      d.y += d.v * 0.016 * 1.6; d.x -= d.v * 0.003; if (d.y > 1) { d.y = -0.05; d.x = Math.random() * 1.2; }
      const x = d.x * W, y = d.y * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4 * d.v, y + 13 * d.v); g.stroke();
    });
    // linhas de velocidade
    if (Anime.lines > 0.02) Anime.speedLines(g, W, H, Anime.lines);
    // vinheta e escurecimento
    const vg = g.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,10,.62)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (Anime.darken > 0.01) { g.fillStyle = 'rgba(0,0,8,' + Anime.darken + ')'; g.fillRect(0, 0, W, H); }
    // barras de cinema
    const bh = H * 0.1 * Anime.bars;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, bh); g.fillRect(0, H - bh, W, bh);
    // título grande (cartão)
    if (b.title) Anime.titleCard(g, W, H, b.title, el);
    // caixa de fala
    if (b.text) Anime.box(g, b, W, H, el);
    // flash
    if (Anime.flash > 0.01) { g.fillStyle = 'rgba(255,255,255,' + Math.min(1, Anime.flash) + ')'; g.fillRect(0, 0, W, H); }
  },

  // interior: o quarto no Rubi à noite, com chuva na janela e uma luminária
  quarto(g, W, H, el) {
    const fy = H * 0.6;
    const wall = g.createLinearGradient(0, 0, 0, fy); wall.addColorStop(0, '#2a1830'); wall.addColorStop(1, '#4a2a3c');
    g.fillStyle = wall; g.fillRect(-20, -20, W + 40, fy + 20);
    const fl = g.createLinearGradient(0, fy, 0, H); fl.addColorStop(0, '#3a2418'); fl.addColorStop(1, '#1a0f0c');
    g.fillStyle = fl; g.fillRect(-20, fy, W + 40, H);
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 6; k++) g.fillRect(-20, fy + 8 + k * 26, W + 40, 2);
    g.fillStyle = '#2a170f'; g.fillRect(-20, fy - 8, W + 40, 10);               // rodapé
    // janela com luar e chuva
    const wx = W * 0.58, wy = H * 0.12, ww = 120, wh = 150;
    g.fillStyle = '#0c1030'; g.fillRect(wx, wy, ww, wh);
    g.fillStyle = 'rgba(255,240,200,.18)'; g.beginPath(); g.arc(wx + 84, wy + 34, 16, 0, 7); g.fill();
    g.strokeStyle = 'rgba(190,210,255,.5)'; g.lineWidth = 1;
    for (let k = 0; k < 14; k++) { const x = wx + ((k * 37 + el * 90) % ww), y = wy + ((k * 53 + el * 160) % wh); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 11); g.stroke(); }
    g.strokeStyle = '#1a0f0c'; g.lineWidth = 6; g.strokeRect(wx, wy, ww, wh); g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    // cama
    g.fillStyle = '#3b1f1f'; g.fillRect(W * 0.04, fy - 70, W * 0.42, 100);
    g.fillStyle = '#9b2c3a'; g.fillRect(W * 0.04 + 8, fy - 50, W * 0.42 - 16, 70);
    g.fillStyle = '#f2e8d8'; g.fillRect(W * 0.04 + 10, fy - 62, 60, 26);
    g.fillStyle = '#2a1010'; g.fillRect(W * 0.04, fy + 28, 10, 24); g.fillRect(W * 0.04 + W * 0.42 - 10, fy + 28, 10, 24);
    // mesa e luminária (brilho quente)
    g.fillStyle = '#4a2a18'; g.fillRect(W * 0.62, fy - 20, W * 0.34, 12); g.fillRect(W * 0.64, fy - 8, 8, 60); g.fillRect(W * 0.9, fy - 8, 8, 60);
    const lx = W * 0.74, ly = fy - 42;
    const gl = g.createRadialGradient(lx, ly, 4, lx, ly, 150); gl.addColorStop(0, 'rgba(255,200,110,.45)'); gl.addColorStop(1, 'rgba(255,200,110,0)');
    g.fillStyle = gl; g.fillRect(lx - 160, ly - 160, 320, 320);
    g.fillStyle = '#ffd35e'; g.beginPath(); g.moveTo(lx - 12, ly); g.lineTo(lx + 12, ly); g.lineTo(lx + 7, ly - 20); g.lineTo(lx - 7, ly - 20); g.fill();
    g.fillStyle = '#6a4a2a'; g.fillRect(lx - 2, ly, 4, 20);
  },

  bg(g, W, H, el, b) {
    if (b.scene === 'quarto') { Anime.quarto(g, W, H, el); return; }
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0c1030'); sky.addColorStop(0.5, '#2a2459'); sky.addColorStop(0.78, '#56407a'); sky.addColorStop(1, '#1a1030');
    g.fillStyle = sky; g.fillRect(-20, -20, W + 40, H + 40);
    // lua e nuvens
    g.fillStyle = 'rgba(255,240,200,.12)'; g.beginPath(); g.arc(W * 0.78, H * 0.16, 34, 0, 7); g.fill();
    g.fillStyle = 'rgba(20,18,50,.7)';
    for (let k = 0; k < 4; k++) { const x = ((k * 140 + el * 6) % (W + 160)) - 80; g.beginPath(); g.ellipse(x, H * 0.12 + k * 12, 70, 16, 0, 0, 7); g.fill(); }
    // castelo ao fundo (silhueta)
    g.fillStyle = '#120d2a';
    const by = H * 0.52;
    g.fillRect(W * 0.08, by - 70, W * 0.84, 80);
    [[0.08, 110], [0.28, 150], [0.5, 190], [0.72, 140], [0.88, 105]].forEach(([x, h]) => {
      const px = W * x; g.fillRect(px, by - h, 34, h + 10);
      g.beginPath(); g.moveTo(px - 6, by - h); g.lineTo(px + 17, by - h - 40); g.lineTo(px + 40, by - h); g.fill();
      g.fillStyle = '#ffd35e'; g.fillRect(px + 12, by - h + 24, 6, 9); g.fillRect(px + 12, by - h + 54, 6, 9); g.fillStyle = '#120d2a';
    });
    // chão molhado
    const gr = g.createLinearGradient(0, by + 10, 0, H); gr.addColorStop(0, '#1d1840'); gr.addColorStop(1, '#0a0820');
    g.fillStyle = gr; g.fillRect(-20, by + 10, W + 40, H);
    g.fillStyle = 'rgba(255,211,94,.10)'; for (let k = 0; k < 5; k++) g.fillRect(W * (0.1 + k * 0.2), by + 14 + k * 3, 6, H * 0.2);
    // portão de ferro
    g.fillStyle = '#05050f';
    const gx = W * 0.5 - 90, gy = by - 20;
    g.fillRect(gx - 10, gy - 20, 12, 120); g.fillRect(gx + 178, gy - 20, 12, 120);
    g.fillRect(gx, gy - 6, 180, 5); g.fillRect(gx, gy + 70, 180, 5);
    for (let k = 0; k < 12; k++) g.fillRect(gx + 6 + k * 15, gy - 12, 4, 100);
    // relâmpago
    if ((b.fx || []).includes('lightning') && el < 0.5) { g.fillStyle = 'rgba(210,225,255,' + (0.5 - el) * 0.8 + ')'; g.fillRect(-20, -20, W + 40, H + 40); }
  },

  char(g, c, el, W, H) {
    if (typeof CH === 'undefined' || !CH[c.id]) return;
    let dir = c.dir || 'south', cx = c.x, moving = false;
    if (c.to != null) { const p = Math.min(1, el / (c.wt || 2.5)), e = 1 - Math.pow(1 - p, 2); cx = c.x + (c.to - c.x) * e; moving = p < 1; if (!moving && c.dir2) dir = c.dir2; }
    let img = CH[c.id].rot[dir]; if (!img) return;
    if (moving && CH[c.id].walk[dir]) img = CH[c.id].walk[dir][Math.floor(el * 9) % 8];
    const s = (c.s || 6) * (c.pop ? 1 + Math.max(0, 0.25 - el) : 1);
    const crop = c.crop || 68;                           // altura do recorte do sprite (68 = corpo inteiro)
    const G = CH[c.id].g, k = 61 / 54;                  // sprites de 80x80 (herói): mesma altura de tela dos antigos, pés na mesma linha
    const sw = G ? 80 : 64, sh = G ? 80 : crop, w = sw * (G ? k : 1) * s, h = sh * (G ? k : 1) * s;
    const slide = Math.max(0, 1 - Math.min(1, el * 3.2));   // entrada deslizando
    const x = W * cx - w / 2 + (c.from || 0) * slide * 90;
    const bob = moving ? Math.abs(Math.sin(el * 9)) * -3 : Math.sin(el * 2.4) * 2.2;
    const y = (c.y == null ? 0.78 : c.y) * H - h + bob + (G ? (80 - 67) * k * s - 2 * s : 0);
    const a = (c.a == null ? 1 : c.a) * (1 - slide * 0.6);
    g.save(); g.globalAlpha = a;
    // brilho de contorno atrás
    if (c.glow) { g.shadowColor = c.glow; g.shadowBlur = 22; }
    const src = c.sil ? Anime.sil(img, c.id + dir) : img;
    g.drawImage(src, 0, 0, sw, sh, Math.round(x), Math.round(y), w, h);
    g.restore();
  },

  // câmera por plano: zoom e deslize lateral que andam com o tempo
  camAt(b, el) {
    const c = b.cam; if (!c) return { z: 1, px: 0 };
    const p = Math.min(1, el / (c.d || 5)), e = 1 - Math.pow(1 - p, 2);
    return { z: c.z ? c.z[0] + (c.z[1] - c.z[0]) * e : 1, px: c.px ? c.px[0] + (c.px[1] - c.px[0]) * e : 0 };
  },
  face(name) {
    if (!Anime._faces[name]) { const i = new Image(); i.src = 'img/face/' + name + '.png'; Anime._faces[name] = i; }
    return Anime._faces[name];
  },
  tint(img, key, color, alpha) {
    const k = key + color + alpha; if (Anime._sil.has(k)) return Anime._sil.get(k);
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = alpha; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    Anime._sil.set(k, c); return c;
  },
  // retratos grandes de anime: quem fala em destaque, quem ouve menor e apagado
  portraits(g, b, el, W, H) {
    if (!b.face && !b.face2) return;
    const bh = H * 0.1 * Anime.bars, boxTop = H - bh - 112 - 12, base = boxTop + 26;
    const slide = 1 - Math.min(1, el * 5), side = b.side === 'l' ? -1 : 1;
    const put = (name, s, xc, dim, sil, glow) => {
      const im = Anime.face(name); if (!im.complete || !im.naturalWidth) return;
      let src = im; if (sil) src = Anime.tint(im, name, '#05060f', 1); else if (dim) src = Anime.tint(im, name, '#070a1c', 0.5);
      const w = 128 * s, h = 128 * s, br = 1 + Math.sin(el * 2) * 0.006;
      g.save(); g.globalAlpha = Math.min(1, el * 6 + 0.2);
      if (glow) { g.shadowColor = glow; g.shadowBlur = 26; }
      g.translate(xc, base); g.scale(br, br);
      g.drawImage(src, -w / 2, -h, w, h); g.restore();
    };
    if (b.face2) put(b.face2, 2.1, side > 0 ? W * 0.2 : W * 0.8, true, b.face2sil, b.face2sil ? '#ff6fa8' : null);
    if (b.face) put(b.face, 3, W * (side > 0 ? 0.62 : 0.38) + side * slide * 70, false, b.facesil, b.facesil ? '#ff6fa8' : null);
  },

  speedLines(g, W, H, k) {
    g.save(); g.translate(W / 2, H * 0.45);
    const n = 46;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.06;
      const r0 = W * (0.22 + Math.random() * 0.12), r1 = W * (0.8 + Math.random() * 0.3);
      g.strokeStyle = 'rgba(255,255,255,' + (0.12 + 0.5 * k * Math.random()) + ')';
      g.lineWidth = 1 + Math.random() * 3 * k;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
    }
    g.restore();
  },

  titleCard(g, W, H, text, el) {
    const k = Math.min(1, el * 5), s = 1 + (1 - k) * 1.6;
    g.save(); g.translate(W / 2, H * 0.42); g.rotate(-0.06); g.scale(s, s);
    let fs = 26; g.font = fs + 'px "Press Start 2P", monospace'; const mw = g.measureText(text).width; if (mw > W * 0.86) { fs = Math.floor(fs * W * 0.86 / mw); g.font = fs + 'px "Press Start 2P", monospace'; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 8; g.strokeStyle = '#2a33a0'; g.strokeText(text, 3, 4);
    g.strokeStyle = '#000'; g.strokeText(text, 0, 0);
    g.fillStyle = '#fff'; g.fillText(text, 0, 0);
    g.restore();
  },

  box(g, b, W, H, el) {
    const bh = H * 0.1 * Anime.bars;
    const bw = W - 28, bx = 14, boxH = 112, by = H - bh - boxH - 12;
    g.fillStyle = 'rgba(8,10,30,.88)'; g.strokeStyle = b.color || '#5ef0ff'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(bx, by, bw, boxH, 10); g.fill(); g.stroke();
    // placa de nome inclinada
    if (b.who) {
      g.font = '11px "Press Start 2P", monospace';
      const nw = g.measureText(b.who).width + 34;
      g.fillStyle = b.color || '#5ef0ff';
      g.beginPath(); g.moveTo(bx + 10, by - 18); g.lineTo(bx + 10 + nw, by - 18); g.lineTo(bx + nw - 4, by + 8); g.lineTo(bx + 2, by + 8); g.closePath(); g.fill();
      g.fillStyle = '#05061a'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(b.who, bx + 20, by - 5);
    }
    // texto com quebra de linha
    g.font = '11px "Press Start 2P", monospace'; g.fillStyle = '#fff'; g.textBaseline = 'top'; g.textAlign = 'left';
    const full = Anime.line.split(' ');
    // mede com o texto completo para a quebra não "pular" durante a digitação
    const lines = []; let cur = '';
    full.forEach(w => { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > bw - 28 && cur) { lines.push(cur); cur = w; } else cur = t; });
    lines.push(cur);
    let left = Math.floor(Anime.typed);
    lines.forEach((ln, i) => { const part = ln.slice(0, Math.max(0, left)); left -= ln.length + 1; if (part) g.fillText(part, bx + 14, by + 22 + i * 21); });
    if (Anime.typed >= Anime.line.length && Math.floor(el * 2.5) % 2 === 0) { g.fillStyle = b.color || '#5ef0ff'; g.fillText('▼', bx + bw - 28, by + boxH - 24); }
  },

  // ---------- som da cena: chuva, trovão, impactos, trilha tensa -> esperança (tudo sintetizado, respeita o botão ♪) ----------
  snd: {
    ac: null, out: null, mus: null, pad: null, timer: null, step: 0, mood: 'tense', noise: null, rain: null,
    ok() { return typeof Music === 'undefined' || Music.on; },
    start() {
      const S = Anime.snd; if (!S.ok()) return;
      const ac = S.ac = (typeof getAC === 'function') ? getAC() : null; if (!ac) return;
      try {
        S.out = ac.createGain(); S.out.gain.value = 0.9; S.out.connect(ac.destination);
        const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        S.noise = buf;
        const rs = S.rain = ac.createBufferSource(); rs.buffer = buf; rs.loop = true;
        const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1600;
        const rg = ac.createGain(); rg.gain.value = 0.045; rs.connect(hp); hp.connect(rg); rg.connect(S.out); rs.start();
        S.mus = ac.createGain(); S.mus.gain.value = 0; S.mus.connect(S.out); S.mus.gain.setTargetAtTime(0.6, ac.currentTime, 0.8);
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.connect(S.mus);
        S.pad = [55, 82.4].map((f, i) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = i ? 7 : -5; const g = ac.createGain(); g.gain.value = 0.08; o.connect(g); g.connect(lp); o.start(); return o; });
        S.step = 0; S.timer = setInterval(() => S.arp(), 430);
      } catch (e) { S.ac = null; }
    },
    arp() {
      const S = Anime.snd, ac = S.ac; if (!ac || !S.mus) return;
      const seq = S.mood === 'hope' ? [60, 64, 67, 64, 72, 67, 64, 67] : [57, 60, 64, 60, 69, 64, 60, 64];
      const f = mf(seq[S.step++ % seq.length]), t = ac.currentTime;
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g); g.connect(S.mus); o.start(t); o.stop(t + 0.75);
    },
    setMood(m) {
      const S = Anime.snd; if (!S.ac || S.mood === m) return; S.mood = m;
      const root = m === 'hope' ? [65.4, 98] : [55, 82.4];
      S.pad.forEach((o, i) => o.frequency.setTargetAtTime(root[i], S.ac.currentTime, 0.4));
    },
    shot(kind) {
      const S = Anime.snd, ac = S.ac; if (!ac || !S.out) return; const t = ac.currentTime;
      const noise = (f0, f1, type, vol, dur) => {
        const s = ac.createBufferSource(); s.buffer = S.noise; const fl = ac.createBiquadFilter(); fl.type = type;
        fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
        const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.08, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(fl); fl.connect(g); g.connect(S.out); s.start(t); s.stop(t + dur + 0.05);
      };
      const tone = (f0, f1, type, vol, dur) => {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(S.out); o.start(t); o.stop(t + dur + 0.02);
      };
      if (kind === 'thunder') { noise(900, 70, 'lowpass', 0.55, 2.2); tone(70, 35, 'sine', 0.35, 1.4); }
      else if (kind === 'hit') { tone(150, 38, 'sine', 0.6, 0.3); noise(2600, 300, 'lowpass', 0.35, 0.22); }
      else if (kind === 'whoosh') { noise(300, 3600, 'bandpass', 0.3, 0.7); }
      else if (kind === 'stinger') { [220, 277, 330, 440].forEach(f => tone(f, f * 0.98, 'sawtooth', 0.05, 1.1)); noise(4000, 400, 'lowpass', 0.15, 0.5); }
      else if (kind === 'riser') { noise(200, 5000, 'bandpass', 0.22, 1.4); tone(110, 440, 'sawtooth', 0.04, 1.4); }
    },
    beat(b) {
      const S = Anime.snd; if (!S.ac) return;
      const fx = b.fx || [];
      if (fx.includes('lightning')) S.shot('thunder');
      if (fx.includes('shake')) S.shot('hit');
      if (fx.includes('lines')) S.shot('whoosh');
      if (fx.includes('flash') && !fx.includes('lightning') && !fx.includes('shake')) S.shot('stinger');
      if (b.sound) S.shot(b.sound);
      S.setMood(b.mood || S.mood);
      if (S.mus) S.mus.gain.setTargetAtTime(fx.includes('dark') ? 0.25 : (b.text ? 0.55 : 0.9), S.ac.currentTime, 0.25);
    },
    stop() {
      const S = Anime.snd; clearInterval(S.timer); S.timer = null;
      if (!S.ac || !S.out) return;
      const ac = S.ac, out = S.out, rain = S.rain, pad = S.pad;
      try { out.gain.setTargetAtTime(0, ac.currentTime, 0.15); } catch (e) {}
      setTimeout(() => { try { rain && rain.stop(); (pad || []).forEach(o => o.stop()); out.disconnect(); } catch (e) {} }, 700);
      S.ac = null; S.out = null; S.mus = null; S.mood = 'tense';
    },
  },
};

;

/* ===== cenas.js ===== */
'use strict';
// ---------- Cenas de história (estilo anime). Cada plano é descrito em js/anime.js ----------
const COR = { narr: '#9aa3d6', heroi: '#5ef0ff', guarda: '#ffd35e', dir: '#ff6fa8' };
const CENAS = {
  // cena de teste: a chegada ao portão da academia
  portao_a: [
    { who: 'Narrador', color: COR.narr, fx: ['lightning'], voice: 'portao_0', cam: { z: [1, 1.12], px: [0, -14], d: 6 },
      text: 'Chuva fina. Uma carta antiga no bolso e um portão enorme pela frente.',
      chars: [{ id: 'hero_r', x: 0.06, to: 0.4, wt: 3.4, y: 0.83, s: 5.2, dir: 'east', dir2: 'north-east' }] },
    // plano aberto: o guarda vem em direção ao herói
    { dur: 1900, fx: ['lines'], cam: { z: [1.05, 1], px: [10, -10], d: 2 },
      chars: [{ id: 'hero_r', x: 0.28, y: 0.85, s: 5.2, dir: 'north-east' }, { id: 'guarda', x: 1.05, to: 0.66, wt: 1.6, y: 0.85, s: 5.4, dir: 'west', dir2: 'south-west' }] },
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_1', text: 'Alunos novos só entram com convite. Você tem?',
      face: 'guarda_neutro', face2: 'hero_neutro', side: 'r', cam: { z: [1, 1.06], d: 4 }, chars: [] },
    { who: 'Herói', color: COR.heroi, voice: 'portao_2', text: 'Não tenho, mas eu sei duelar. Quero ser duelista!', fx: ['zoom'],
      face: 'hero_sorriso', face2: 'guarda_neutro', side: 'l', chars: [] },
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_3', text: 'Todo mundo diz isso. Mostre, então.', fx: ['lines', 'shake', 'zoom'],
      face: 'guarda_bravo', face2: 'hero_surpreso', side: 'r', chars: [] },
    { title: '⚔ DUELO ⚔', dur: 1600, fx: ['lines', 'flash', 'shake'], cam: { z: [1.3, 1], d: 0.6 }, chars: [] },
  ],
  portao_lose: [
    { dur: 1800, fx: ['dark'], title: '...', chars: [] },
    { who: 'Narrador', color: COR.narr, voice: 'portao_4', text: 'Perder foi só questão de tempo. Mas ele lutou até o fim.', fx: ['dark'],
      face: 'hero_triste', side: 'l', chars: [] },
    { who: '???', color: COR.dir, voice: 'portao_5', text: 'Interessante... Pode parar, Tomás.', fx: ['lightning'], sound: 'riser',
      face: 'dir_neutro', facesil: true, side: 'r', cam: { z: [1, 1.1], d: 3 }, chars: [] },
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_6', text: 'Diretora, ele nem tem convite...',
      face: 'guarda_surpreso', face2: 'dir_neutro', face2sil: true, side: 'l', chars: [] },
    { who: '???', color: COR.dir, voice: 'portao_7', text: 'Eu sei. Você perdeu de propósito ou de verdade?', fx: ['flash'],
      face: 'dir_serio', face2: 'hero_triste', side: 'r', cam: { z: [1, 1.08], d: 4 }, chars: [] },
    { who: 'Herói', color: COR.heroi, voice: 'portao_8', text: 'De verdade. Mas quero aprender.', fx: ['zoom'],
      face: 'hero_neutro', face2: 'dir_serio', side: 'l', chars: [] },
    { who: 'Diretora', color: COR.dir, voice: 'portao_9', text: 'É o suficiente. Um quarto no Rubi e um semestre para me provar que eu não errei.', fx: ['flash', 'lines'], mood: 'hope',
      face: 'dir_sorriso', face2: 'hero_sorriso', side: 'r', cam: { z: [1, 1.1], d: 5 }, chars: [] },
  ],
  portao_win: [
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_win_0', text: 'Impossível... Eu perdi para um novato?!', fx: ['shake'],
      face: 'guarda_surpreso', face2: 'hero_sorriso', side: 'r', chars: [] },
    { who: '???', color: COR.dir, voice: 'portao_5', text: 'Interessante... Pode parar, Tomás.', fx: ['lightning'], sound: 'riser',
      face: 'dir_neutro', facesil: true, side: 'r', cam: { z: [1, 1.1], d: 3 }, chars: [] },
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_6', text: 'Diretora, ele nem tem convite...',
      face: 'guarda_surpreso', face2: 'dir_neutro', face2sil: true, side: 'l', chars: [] },
    { who: '???', color: COR.dir, voice: 'portao_win_1', text: 'Eu sei. E mesmo assim ele derrubou você. Isso diz muita coisa.', fx: ['flash'],
      face: 'dir_serio', face2: 'hero_sorriso', side: 'r', cam: { z: [1, 1.08], d: 4 }, chars: [] },
    { who: 'Herói', color: COR.heroi, voice: 'portao_win_2', text: 'Eu só quero aprender.',
      face: 'hero_neutro', face2: 'dir_serio', side: 'l', chars: [] },
    { who: 'Diretora', color: COR.dir, voice: 'portao_win_3', text: 'Então aprenda aqui. Um quarto no Rubi, e um presente pela sua coragem.', fx: ['flash', 'lines'], mood: 'hope',
      face: 'dir_sorriso', face2: 'hero_sorriso', side: 'r', cam: { z: [1, 1.1], d: 5 }, chars: [] },
  ],
  // depois do portão: a primeira noite no quarto do Rubi
  rubi: [
    { scene: 'quarto', who: 'Narrador', color: COR.narr, voice: 'rubi_0', cam: { z: [1, 1.1], px: [8, -8], d: 7 },
      text: 'O quarto no Rubi era pequeno. Uma cama, uma mesa e uma janela batida pela chuva.',
      chars: [{ id: 'hero_r', x: 0.3, y: 0.78, s: 4.6, dir: 'south' }] },
    { scene: 'quarto', who: 'Diretora', color: COR.dir, voice: 'rubi_1', text: 'Suas cartas são poucas e fracas. Mas ainda são suas.',
      face: 'dir_neutro', face2: 'hero_neutro', side: 'r', chars: [] },
    { scene: 'quarto', who: 'Herói', color: COR.heroi, voice: 'rubi_2', text: 'Eu vou ficar mais forte. Pode apostar.', fx: ['zoom'],
      face: 'hero_sorriso', face2: 'dir_neutro', side: 'l', chars: [] },
    { scene: 'quarto', who: 'Diretora', color: COR.dir, voice: 'rubi_3', text: 'Descanse. Amanhã, o campus inteiro vai estar de olho em você.',
      face: 'dir_sorriso', face2: 'hero_neutro', side: 'r', cam: { z: [1, 1.06], d: 4 }, chars: [] },
    { scene: 'quarto', who: 'Narrador', color: COR.narr, voice: 'rubi_4', text: 'E assim começou a história de um duelista.', fx: ['dark'], mood: 'hope',
      chars: [{ id: 'hero_r', x: 0.3, y: 0.78, s: 4.6, dir: 'south' }] },
    { title: 'DORMITÓRIO ARCANO', dur: 2600, fx: ['flash'], mood: 'hope', chars: [] },
  ],
};

// cena completa do portão: introdução -> duelo de verdade contra o Tomás -> final (muda se o herói vencer ou perder)
function jogarPortao(fim) {
  Anime.play(CENAS.portao_a, () => {
    Duel.startPortao(venceu => {
      if (venceu && typeof Save !== 'undefined') Save.addCoins(150);
      Anime.play(venceu ? CENAS.portao_win : CENAS.portao_lose, () => Anime.play(CENAS.rubi, fim));
    });
  });
}

;

/* ===== main.js ===== */
'use strict';
// ---------- Cola: telas, convites online, boot ----------
const Game = { name: 'Jogador' };

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id));
}
let _tt;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove('on'), 2200);
}

const Invite = { pending: null, waitingFrom: null };

function setupNet() {
  Net.on('peers', map => {
    World.syncPeers(map);
    // oponente sumiu no meio do duelo online
    if ((Duel.mode === 'host' || Duel.mode === 'guest') && Duel.opp && Duel.opp.id && !map[Duel.opp.id]) {
      Duel._gone = Duel._gone || Date.now();
      if (Date.now() - Duel._gone > 12000 && Duel.view && Duel.view.winner == null) {
        Duel._gone = 0;
        if (Duel.mode === 'host') { endGame(Duel.game, 0, Duel.opp.name + ' saiu da sala.'); Duel.afterAct(); }
        else { toast('O oponente saiu da sala.'); Duel.close(); }
      }
    } else Duel._gone = 0;
  });

  // recebi um desafio
  Net.on('invite', (d, from) => {
    if (Duel.mode || World.locked || !Save.deckValid()) { Net.send(from, 'decline', { busy: true }); return; }
    const name = (d && d.name) || 'Alguém';
    World.dialog({ title: 'Desafio!', text: name + ' quer duelar com você.', buttons: [
      { label: 'Aceitar', fn: () => { Invite.waitingFrom = from; Invite.peerName = name; Net.send(from, 'accept', { name: Game.name, deck: Save.deck }); toast('Aguardando o duelo começar...'); setTimeout(() => { if (Invite.waitingFrom === from && !Duel.mode) { Invite.waitingFrom = null; toast('O duelo não começou. Tente de novo.'); } }, 15000); } },
      { label: 'Recusar', alt: true, fn: () => Net.send(from, 'decline', {}) },
    ] });
  });
  // aceitaram meu desafio -> eu sou o anfitrião
  Net.on('accept', (d, from) => {
    if (!Invite.pending || Invite.pending.id !== from) return;
    const peer = { id: from, name: (d && d.name) || Invite.pending.name, deck: d && d.deck };
    clearTimeout(Invite.timer); Invite.pending = null;
    World.closeDialog();
    Duel.startHost(peer);
  });
  Net.on('decline', (d, from) => {
    if (!Invite.pending || Invite.pending.id !== from) return;
    clearTimeout(Invite.timer);
    toast(Invite.pending.name + (d && d.busy ? ' está ocupado.' : ' recusou o desafio.'));
    Invite.pending = null;
  });
  Net.on('state', (d, from) => {
    if (!d || !d.view) return;
    if (Duel.mode === 'guest' && Duel.opp && Duel.opp.id === from) { Duel.onState(d.view); return; }
    if (!Duel.mode && Invite.waitingFrom === from) {
      Invite.waitingFrom = null;
      Duel.startGuest(from, d.view.names[0], d.view);
    }
  });
  Net.on('act', (d, from) => { if (Duel.mode === 'host' && Duel.opp.id === from) Duel.onRemoteAct(d); });
  Net.on('quit', (d, from) => { if (Duel.mode === 'host' && Duel.opp.id === from) Duel.onRemoteQuit(); });
  Net.on('err', d => { if (d && d.m) toast(d.m); });
}

function challengePeer(peer) {
  if (!Net.ok) { toast('Online indisponível.'); return; }
  if (!Save.deckValid()) { toast('Seu deck precisa ter 30 cartas. Abra Cartas.'); return; }
  Invite.pending = { id: peer.id, name: peer.name };
  Net.send(peer.id, 'invite', { name: Game.name });
  toast('Desafio enviado para ' + peer.name + '...');
  clearTimeout(Invite.timer);
  Invite.timer = setTimeout(() => { if (Invite.pending) { toast(Invite.pending.name + ' não respondeu.'); Invite.pending = null; } }, 20000);
}

function boot() {
  preloadArt(); Duel.init(); Tut.init(); World.init(); setupNet();
  Music.load(); CardsUI.init(); MapUI.init(); Life.fix(); Life.init();
  document.querySelectorAll('.btn-mute').forEach(b => { b.onclick = () => Music.toggle(); });
  World.onNPC = npc => {
    if (!Save.deckValid()) {
      World.dialog({ title: 'Deck incompleto', text: 'Seu deck precisa ter 30 cartas (agora tem ' + Save.deck.length + '). Abra "Cartas" e use "Sugerir deck".', buttons: [{ label: 'Abrir cartas', fn: () => setTimeout(() => CardsUI.open(), 50) }, { label: 'Depois', alt: true }] });
      return;
    }
    Duel.startAI(npc);
  };
  World.onPeer = challengePeer;

  const inp = document.getElementById('name-in');
  try { const s = localStorage.getItem('dd-name'); if (s) inp.value = s; } catch (e) {}
  if (!inp.value) inp.value = 'Aluno' + Math.floor(Math.random() * 900 + 100);

  document.getElementById('btn-start').onclick = () => {
    Game.name = (inp.value || 'Jogador').trim().slice(0, 12) || 'Jogador';
    try { localStorage.setItem('dd-name', Game.name); } catch (e) {}
    Net.set({ name: Game.name });
    World.restorePos && World.restorePos();
    showScreen('world'); World.start(); World.intro && World.intro(); Music.play('camp');
    sfx('click');
  };
  // recomeçar do zero: apaga o progresso salvo (nome e música ficam)
  const wipe = () => { Game.wiping = true; try { localStorage.removeItem('dd-save'); } catch (e) {} location.reload(); };
  const rb = document.getElementById('btn-reset');
  rb.onclick = () => {
    if (rb.dataset.ok) { wipe(); return; }
    rb.dataset.ok = 1; rb.textContent = 'Apagar tudo? Toque de novo'; rb.classList.add('warn');
    setTimeout(() => { delete rb.dataset.ok; rb.textContent = 'Começar do início'; rb.classList.remove('warn'); }, 4000);
  };
  document.getElementById('btn-help').onclick = () => {
    World.dialog({ title: 'Como jogar', text: 'Use o analógico para andar pelo campus, entre nas casas pelas portas e fale com os alunos (botão A) para duelar. O botão +/- muda o zoom. O CEL abre missões, mensagens e amigos. Durma na sua cama (Dormitório Rubi, 4ª porta do térreo) para passar o dia, e dê lanches aos amigos para ficarem mais próximos. Dois jogadores online também podem se desafiar. No duelo: invoque monstros, use magias e ataque. Monstros nível 5-6 pedem 1 tributo e nível 7+ pedem 2. Zere os pontos de vida do rival para vencer!', buttons: [{ label: 'Entendi' }, { label: 'Treino guiado', fn: () => setTimeout(() => Treino.start(), 50) }, { label: 'Recomeçar do zero', alt: true, fn: () => setTimeout(() => World.dialog({ title: 'Recomeçar do zero?', text: 'Isso apaga cartas, moedas, amizades, uniforme e a história. Não dá para desfazer.', buttons: [{ label: 'Apagar e recomeçar', fn: wipe }, { label: 'Cancelar', alt: true }] }), 50) }] });
  };
  const st = document.getElementById('net-status');
  const tick = setInterval(() => {
    if (Net.ok) { st.textContent = '● Online conectado'; st.className = 'ok'; clearInterval(tick); }
  }, 500);
  Net.init();

  // mantém o nome ao republicar a página
  try { window.claude && claude.hot && claude.hot.snapshot && claude.hot.snapshot(() => ({ name: Game.name })); } catch (e) {}
}

document.addEventListener('DOMContentLoaded', boot);

;
