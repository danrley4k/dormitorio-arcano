// ---------- clima e luz: hora do dia (relógio real), chuva, tempestade, neblina, vento, lampiões ----------
// O tempo muda a cada ~25 minutos, igual para todos os jogadores (sorteio pelo relógio). O botão do clima força um tempo para testar.
function smooth01(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
const Clima = {
  hourOv: null, wxOv: null,
  cur: { rain: 0, cloud: 0.1, fog: 0, storm: 0 }, kind: 'clear', drops: [], splash: [], flash: 0, nextFlash: 8, thunder: [], _oc: null, _s: null,
  KINDS: {
    clear:   { rain: 0,    cloud: 0.1,  fog: 0,   storm: 0, nome: 'Céu limpo' },
    cloudy:  { rain: 0,    cloud: 0.65, fog: 0,   storm: 0, nome: 'Nublado' },
    drizzle: { rain: 0.35, cloud: 0.75, fog: 0,   storm: 0, nome: 'Garoa' },
    rain:    { rain: 0.8,  cloud: 0.9,  fog: 0.1, storm: 0, nome: 'Chuva' },
    storm:   { rain: 1,    cloud: 1,    fog: 0.1, storm: 1, nome: 'Tempestade' },
    fog:     { rain: 0,    cloud: 0.5,  fog: 0.85, storm: 0, nome: 'Neblina' },
  },
  hash(n) { let h = (n * 374761393) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; },
  // cada lugar tem o seu tempo: chove no Rubi enquanto faz sol na Safira
  pick(id) {
    if (Clima.wxOv && Clima.wxOv !== 'auto') return Clima.wxOv;
    let hs = 0; String(id || '').split('').forEach(c => { hs = (hs * 31 + c.charCodeAt(0)) % 100003; });
    const r = Clima.hash(Math.floor(Date.now() / (25 * 60000)) + 77 + hs * 13);
    return r < 0.38 ? 'clear' : r < 0.58 ? 'cloudy' : r < 0.70 ? 'drizzle' : r < 0.84 ? 'rain' : r < 0.90 ? 'storm' : 'fog';
  },
  // ---- frentes de chuva: nuvens que andam pelo mapa; chove só embaixo delas ----
  // cada lugar tem 4 células (posição sorteada pelo nome do lugar, andando com o vento pelo relógio real).
  // o tipo de tempo do lugar decide quantas estão carregadas e quanto chove nelas.
  CELL: {
    clear:   { n: 1, rain: 0,    cloud: 0.45, storm: 0, base: 0.05 },
    cloudy:  { n: 4, rain: 0,    cloud: 0.85, storm: 0, base: 0.25 },
    drizzle: { n: 3, rain: 0.45, cloud: 0.9,  storm: 0, base: 0.3 },
    rain:    { n: 3, rain: 0.9,  cloud: 1,    storm: 0, base: 0.35 },
    storm:   { n: 4, rain: 1,    cloud: 1,    storm: 1, base: 0.45 },
    fog:     { n: 2, rain: 0,    cloud: 0.5,  storm: 0, base: 0.2 },
  },
  cells(map) {
    if (Clima._cm !== map.id) {
      const W = map.rows[0].length * 16, H = map.rows.length * 16; let hs = 0; String(map.id).split('').forEach(c => { hs = (hs * 31 + c.charCodeAt(0)) % 100003; });
      Clima._cm = map.id; Clima._W = W; Clima._H = H; Clima._first = true;
      Clima._c = [0, 1, 2, 3].map(i => { const q = k => Clima.hash(hs * 7 + i * 31 + k); return { x0: q(1) * (W + 520), y0: q(2) * H, vx: 4 + q(3) * 5, vy: (q(4) - 0.5) * 3, r: 140 + q(5) * 110, s: { rain: 0, cloud: 0, storm: 0 }, x: 0, y: 0 }; });
    }
    return Clima._c;
  },
  // lugar da célula agora (igual para todos: vem do relógio) e força dela, que sobe e desce devagar
  stepCells(map, dt, k) {
    const cs = Clima.cells(map), T = Date.now() / 1000, K = Clima.CELL[k] || Clima.CELL.clear, W = Clima._W, H = Clima._H, e = Clima._first ? 1 : Math.min(1, dt * 0.0006);
    cs.forEach((c, i) => {
      const L = W + 520; c.x = ((c.x0 + c.vx * T) % L + L) % L - 260; c.y = ((c.y0 + c.vy * T) % (H + 200) + H + 200) % (H + 200) - 100;
      const on = i < K.n ? 1 : 0;
      ['rain', 'cloud', 'storm'].forEach(p => { c.s[p] += (K[p] * on - c.s[p]) * e; });
    });
    Clima._first = false; Clima._base = K.base;
  },
  // quanto chove / quanto está nublado / tempestade num ponto do mapa
  at(x, y) {
    if (Clima.wxOv && Clima.wxOv !== 'auto') { const T = Clima.KINDS[Clima.wxOv] || Clima.KINDS.clear; return { rain: T.rain, cloud: T.cloud, storm: T.storm }; }
    let rain = 0, cloud = Clima._base || 0, storm = 0;
    const C = Clima._c; if (C) for (let i = 0; i < C.length; i++) {
      const c = C[i], d = Math.hypot(x - c.x, (y - c.y) * 1.25), kr = smooth01(1 - d / c.r), kc = smooth01(1 - d / (c.r * 1.6));
      if (c.s.rain * kr > rain) rain = c.s.rain * kr; if (c.s.cloud * kc > cloud) cloud = c.s.cloud * kc; if (c.s.storm * kr > storm) storm = c.s.storm * kr;
    }
    return { rain, cloud, storm };
  },
  rainAt(x, y) {   // só a chuva naquele ponto, sem criar objeto (usado muitas vezes por quadro)
    if (Clima.wxOv && Clima.wxOv !== 'auto') return (Clima.KINDS[Clima.wxOv] || Clima.KINDS.clear).rain;
    let rain = 0; const C = Clima._c; if (C) for (let i = 0; i < C.length; i++) {
      const c = C[i], kr = smooth01(1 - Math.hypot(x - c.x, (y - c.y) * 1.25) / c.r); if (c.s.rain * kr > rain) rain = c.s.rain * kr;
    }
    return rain;
  },
  hour() { if (Clima.hourOv != null) return Clima.hourOv; const d = new Date(); return d.getHours() + d.getMinutes() / 60; },
  // escuridão (0 a 0.6) e cor: noite azul, entardecer alaranjado
  light() {
    const h = Clima.hour(), C = Clima.cur;
    let a = 0, col = [10, 18, 66];
    if (h < 5) a = 0.6; else if (h < 7) { const k = (h - 5) / 2; a = 0.6 * (1 - k); col = [10 + 68 * k, 18 + 16 * k, 66 - 14 * k]; }
    else if (h < 17.5) a = 0; else if (h < 19.5) { const k = (h - 17.5) / 2; a = 0.55 * k; col = [78 - 68 * k, 34 - 16 * k, 52 + 14 * k]; } else a = 0.6;
    a = Math.min(0.66, a + C.cloud * 0.1 + C.rain * 0.1 + C.storm * 0.1);
    if (a > 0.02 && h >= 7 && h < 17.5) col = [26, 34, 52];
    return { a, col };
  },
  wind(t) {
    const C = Clima.cur, base = 0.45 + C.rain * 0.35 + C.storm * 0.9;
    return base * (0.75 + 0.25 * Math.sin(t * 0.37) + 0.3 * Math.max(0, Math.sin(t * 0.9 + Math.sin(t * 0.21) * 2)));
  },
  outdoor(map) { return !!map && (map.kind === 'out' || !!map.fac); },
  set(k) { Clima.wxOv = k; try { localStorage.setItem('dd-clima', JSON.stringify([Clima.wxOv, Clima.hourOv])); } catch (e) {} },
  setHour(h) { Clima.hourOv = h; try { localStorage.setItem('dd-clima', JSON.stringify([Clima.wxOv, Clima.hourOv])); } catch (e) {} },
  load() { try { const q = JSON.parse(localStorage.getItem('dd-clima') || 'null'); if (q) { Clima.wxOv = q[0]; Clima.hourOv = q[1]; } } catch (e) {} },
  update(dt, out, id, map) {
    const k = Clima.pick(id), T = Clima.KINDS[k] || Clima.KINDS.clear, C = Clima.cur;
    let r = Math.min(1, dt * 0.0012);
    if (map && out) Clima.stepCells(map, dt, k);
    if (Clima._id !== id) { Clima._id = id; r = 1; Clima.drops.length = 0; }       // ao chegar num lugar novo, o tempo dele já está valendo
    Clima.kind = k;
    // o que o jogador sente é o tempo do ponto onde ele está; a neblina é do lugar todo
    const me = World.me, L = (map && out && me) ? Clima.at(me.px, me.py) : T;
    C.rain += (L.rain - C.rain) * r; C.cloud += (L.cloud - C.cloud) * r; C.storm += (L.storm - C.storm) * r; C.fog += (T.fog - C.fog) * Math.min(1, dt * 0.00045 + (r === 1 ? 1 : 0));
    Clima.audio(out);
  },
  // ---- som: chuva (ruído filtrado) e trovão ----
  audio(out) {
    if (typeof Music === 'undefined' || !Music.on || typeof getAC !== 'function') { if (Clima._rg) Clima._rg.gain.value = 0; return; }
    const ac = getAC(); if (!ac) return;
    if (!Clima._rg) {
      try {
        const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        Clima._buf = buf; const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.5;
        const g = ac.createGain(); g.gain.value = 0; src.connect(bp); bp.connect(g); g.connect(ac.destination); src.start(); Clima._rg = g;
      } catch (e) { return; }
    }
    Clima._rg.gain.setTargetAtTime(out && !(typeof Som !== 'undefined' && Som.S.chuva) ? 0.07 * Clima.cur.rain : 0, ac.currentTime, 0.5);
  },
  boom() {
    if (typeof Music === 'undefined' || !Music.on || typeof getAC !== 'function' || !Clima._buf) return;
    const ac = getAC(); if (!ac) return;
    if (typeof Som !== 'undefined' && Som._i && Som.play('trovao', 0.9, 0.9 + Math.random() * 0.2)) return;
    try {
      const s = ac.createBufferSource(); s.buffer = Clima._buf; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240;
      const g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      s.connect(lp); lp.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + 2.3);
    } catch (e) {}
  },
  // ---- desenho: tudo em coordenadas do mundo, por cima dos objetos ----
  draw(g, map, camX, camY, vw, vh, t, dt) {
    const out = Clima.outdoor(map); Clima.update(dt, out, map.id, map);
    if (!out) return;
    const C = Clima.cur, wind = World.wind || 0.5;
    const w = Math.ceil(vw), h = Math.ceil(vh);
    // nuvens passando: sombras suaves que andam com o vento
    const ov = Clima.wxOv && Clima.wxOv !== 'auto';
    if (!ov && World.gfx !== 'baixo') (Clima._c || []).forEach(c => {
      const a = c.s.cloud, x = c.x, y = c.y;
      if (a < 0.05 || x < camX - c.r * 1.7 || x > camX + w + c.r * 1.7 || y < camY - c.r * 1.7 || y > camY + h + c.r * 1.7) return;
      const r = c.r * 1.5, A = 0.2 * a + 0.16 * c.s.rain; Clima.blob(g, 'c', x, y, r, A);
    });
    if (ov && C.cloud > 0.3) for (let i = 0; i < 4; i++) {
      const x = camX + ((i * 131 + t * (5 + wind * 8) + i * 40) % (w + 200)) - 100, y = camY + ((i * 83 + 40) % (h + 40)) - 20, r = 70 + i * 14;
      Clima.blob(g, 'o', x, y, r, 0.14 * C.cloud);
    }
    P.lap('clima: nuvens');
    // chuva
    if (ov || Clima._c) Clima.rain(g, camX, camY, w, h, dt, wind);
    P.lap('clima: chuva');
    // neblina
    if (C.fog > 0.03) {
      g.fillStyle = 'rgba(205,214,220,' + (0.2 * C.fog).toFixed(3) + ')'; g.fillRect(camX, camY, w, h);
      for (let i = 0; i < (World.gfx === 'baixo' ? 1 : World.gfx === 'medio' ? 3 : 6); i++) {
        const x = camX + ((i * 97 + t * (2 + i * 0.7)) % (w + 240)) - 120, y = camY + ((i * 61) % h), r = 90 + (i % 3) * 30;
        Clima.blob(g, 'f', x, y, r, 0.34 * C.fog);
      }
    }
    P.lap('clima: névoa');
    // luz do dia ou da noite, com os lampiões acesos
    const L = Clima.light();
    if (L.a > 0.03) Clima.dark(g, map, camX, camY, w, h, t, L);
    // relâmpago
    if (C.storm > 0.5) {
      Clima.nextFlash -= dt / 1000;
      if (Clima.nextFlash <= 0) { Clima.flash = 1; Clima.nextFlash = 5 + Math.random() * 11; Clima.thunder.push(0.4 + Math.random() * 1.8); if (Math.random() < 0.5) setTimeout(() => { Clima.flash = 0.8; }, 150); }
    }
    if (Clima.flash > 0.02) { g.fillStyle = 'rgba(225,232,255,' + (Clima.flash * 0.6).toFixed(3) + ')'; g.fillRect(camX, camY, w, h); Clima.flash *= Math.pow(0.002, dt / 1000); }
    for (let i = Clima.thunder.length - 1; i >= 0; i--) { Clima.thunder[i] -= dt / 1000; if (Clima.thunder[i] <= 0) { Clima.thunder.splice(i, 1); Clima.boom(); } }
  },
  blob(g, kind, x, y, r, A) {   // mancha suave de gradiente: desenhada uma vez numa imagem e só colada depois
    const B = Clima._bl || (Clima._bl = {});
    let c = B[kind];
    if (!c) {
      c = B[kind] = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 0, 64, 64, 64), col = { c: '8,16,30', o: '10,20,35', f: '225,232,236' }[kind];
      gr.addColorStop(0, 'rgba(' + col + ',1)'); if (kind === 'c') gr.addColorStop(0.55, 'rgba(' + col + ',0.55)'); gr.addColorStop(1, 'rgba(' + col + ',0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
    }
    g.globalAlpha = Math.min(1, A); g.drawImage(c, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
  },
  rain(g, camX, camY, w, h, dt, wind) {
    const R = Clima.cur.rain, want = Math.round(w * h / (World.gfx === 'baixo' ? 420 : World.gfx === 'medio' ? 190 : 95)), D = Clima.drops, sl = 0.25 + wind * 0.35, ds = dt / 1000;
    // cada gota nasce onde chove: a borda da frente de chuva fica falhada e anda com a nuvem
    const wet = (x, y) => Math.random() < Clima.rainAt(camX + x, camY + y);
    const reset = d => { d.y = -8; d.x = Math.random() * (w + 60) - 30; d.gy = 20 + Math.random() * (h - 20); d.on = wet(d.x, d.gy); };
    while (D.length < want) { const near = Math.random() < 0.4, d = { v: near ? 230 + Math.random() * 60 : 150 + Math.random() * 40, l: near ? 7 : 4 }; reset(d); d.y = Math.random() * h; D.push(d); }
    if (D.length > want) D.length = want;
    g.lineWidth = 1; g.beginPath();
    for (const d of D) {
      d.y += d.v * ds; d.x += d.v * sl * ds;
      if (d.y > d.gy) { if (d.on && Clima.splash.length < (World.gfx === 'baixo' ? 8 : World.gfx === 'medio' ? 30 : 70) && d.l > 5) Clima.splash.push({ x: d.x, y: d.y, a: 0 }); reset(d); }
      if (!d.on) continue;
      g.moveTo(camX + d.x, camY + d.y); g.lineTo(camX + d.x - d.l * sl, camY + d.y - d.l);
    }
    g.strokeStyle = 'rgba(200,218,245,0.6)'; g.stroke();
    g.strokeStyle = 'rgba(235,245,255,0.5)';
    for (let i = Clima.splash.length - 1; i >= 0; i--) { const p = Clima.splash[i]; p.a += ds * 4; if (p.a >= 1) { Clima.splash.splice(i, 1); continue; } g.globalAlpha = 1 - p.a; g.beginPath(); g.ellipse(camX + p.x, camY + p.y, 1 + p.a * 3, 0.5 + p.a * 1, 0, 0, 6.283); g.stroke(); }
    g.globalAlpha = 1;
  },
  dark(g, map, camX, camY, w, h, t, L) {
    // sem lampião na tela (dia ou chuva): mesma película, mas sem a tela extra do tamanho do mundo visível; só um pequeno recorte em volta do personagem
    if (!(map.trees || []).some(([tx, ty, k]) => k === 'lampiao' && tx * 16 + 8 - camX > -90 && tx * 16 + 8 - camX < w + 90 && ty * 16 - 22 - camY > -90 && ty * 16 - 22 - camY < h + 120)) {
      const col = 'rgba(' + L.col.map(Math.round).join(',') + ',' + L.a.toFixed(3) + ')', me = World.me;
      g.fillStyle = col;
      if (!me || World.gfx !== 'alto') { g.fillRect(camX, camY, w, h); return; }   // Médio: sem o clarão em volta do personagem
      const R = 34, mx = me.px - camX, my = me.py - camY - 8, x0 = Math.max(0, Math.floor(mx - R)), y0 = Math.max(0, Math.floor(my - R)), x1 = Math.min(w, Math.ceil(mx + R)), y1 = Math.min(h, Math.ceil(my + R));
      if (x1 <= x0 || y1 <= y0) { g.fillRect(camX, camY, w, h); return; }
      let sc = Clima._ms; if (!sc) { sc = Clima._ms = document.createElement('canvas'); Clima._mq = sc.getContext('2d'); }
      const bw = x1 - x0, bh = y1 - y0; if (sc.width !== bw || sc.height !== bh) { sc.width = bw; sc.height = bh; }
      const q = Clima._mq; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, bw, bh); q.fillStyle = col; q.fillRect(0, 0, bw, bh);
      q.globalCompositeOperation = 'destination-out'; q.save(); q.translate(mx - x0, my - y0);
      const gr = q.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(0.5, 'rgba(0,0,0,' + 0.5 * 0.55 + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = gr; q.fillRect(-R, -R, R * 2, R * 2); q.restore();
      g.fillRect(camX, camY, w, y0); g.fillRect(camX, camY + y1, w, h - y1); g.fillRect(camX, camY + y0, x0, bh); g.fillRect(camX + x1, camY + y0, w - x1, bh);
      g.drawImage(sc, camX + x0, camY + y0);
      return;
    }
    let oc = Clima._oc; if (!oc || oc.width !== w || oc.height !== h) { oc = Clima._oc = document.createElement('canvas'); oc.width = w; oc.height = h; Clima._s = oc.getContext('2d'); }
    const o = Clima._s; o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, w, h);
    o.fillStyle = 'rgba(' + L.col.map(Math.round).join(',') + ',' + L.a.toFixed(3) + ')'; o.fillRect(0, 0, w, h);
    o.globalCompositeOperation = 'destination-out';
    const lamps = [];
    (map.trees || []).forEach(([tx, ty, k]) => { if (k === 'lampiao') { const x = tx * 16 + 8 - camX, y = ty * 16 - 22 - camY; if (x > -90 && x < w + 90 && y > -90 && y < h + 120) lamps.push([x, y, tx * 7 + ty]); } });
    const cut = (x, y, r, a, sy) => { o.save(); o.translate(x, y); o.scale(1, sy || 1); const gr = o.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(0.5, 'rgba(0,0,0,' + a * 0.55 + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = gr; o.fillRect(-r, -r, r * 2, r * 2); o.restore(); };
    const fl = ph => 1 + Math.sin(t * 7 + ph) * 0.025 + Math.sin(t * 13.3 + ph * 2) * 0.02;
    lamps.forEach(([x, y, ph]) => { const f = fl(ph); cut(x, y + 4, 62 * f, 0.9); cut(x, y + 28, 46 * f, 0.7, 0.45); });
    const me = World.me; if (me) cut(me.px - camX, me.py - camY - 8, 34, 0.5);
    g.drawImage(oc, camX, camY);
    // brilho quente dos lampiões, somado por cima
    g.save(); g.globalCompositeOperation = 'lighter';
    lamps.forEach(([x, y, ph]) => {
      const f = fl(ph), gx = camX + x, gy = camY + y, gr = g.createRadialGradient(gx, gy + 3, 0, gx, gy + 3, 40 * f);
      gr.addColorStop(0, 'rgba(255,196,96,' + (0.42 * L.a / 0.6).toFixed(3) + ')'); gr.addColorStop(0.35, 'rgba(255,150,60,' + (0.16 * L.a / 0.6).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = gr; g.fillRect(gx - 42, gy - 38, 84, 84);
      g.save(); g.translate(gx, gy + 28); g.scale(1, 0.42); const g2 = g.createRadialGradient(0, 0, 0, 0, 0, 42 * f); g2.addColorStop(0, 'rgba(255,190,100,' + (0.2 * L.a / 0.6).toFixed(3) + ')'); g2.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = g2; g.fillRect(-44, -44, 88, 88); g.restore();
      g.fillStyle = 'rgba(255,236,170,' + (0.8 * Math.min(1, L.a / 0.3)).toFixed(2) + ')'; g.fillRect(gx - 1, gy - 1, 3, 3);
    });
    g.restore();
  },
};
Clima.load();
