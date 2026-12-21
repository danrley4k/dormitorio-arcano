'use strict';

/* ===== som.js ===== */
'use strict';
// ---------- sons do ambiente, todos sintetizados no código: rio, passarinhos, grilos, passos, respingos ----------
// Respeitam o botão ♪ (Music.on). Rio e bichos só em áreas abertas.
const Som = {
  _i: null, next: { bird: 3, cri: 1 }, _sd: undefined,
  // amostras geradas no PixelLab (snd/*.mp3), carregadas sob demanda
  S: {}, _ld: false,
  load(ac) {
    if (Som._ld) return; Som._ld = true;
    ['passo-andando-1','passo-andando-2','passo-andando-3','passo-andando-4','passo-correndo-1','passo-correndo-2','passo-correndo-3','passo-correndo-4','passo-correndo-5','passo-correndo-6','freada-deslizando','gato-miau','gato-ronronar','porta','escada','carta-comprar','invocacao','ataque-animal','destruir-monstro','magia-relampago','invocacao-magica','magia-ativar','magia-cura','magia-sombria','armadilha','moedas','vitoria','derrota','refeitorio-ambiente','rio','passaros','grilos','chuva','trovao','peixe-splash','peixe-plop','passo-grama-1','passo-grama-2','passo-terra-1','passo-terra-2','passo-madeira-1','passo-madeira-2','passo-poca-1','passo-poca-2','pato-quack-1','pato-quack-2'].forEach(n =>
      fetch('snd/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(buf => { Som.S[n] = buf; }).catch(() => {}));
  },
  // toca amostra única; vol 0..1, rate varia o tom
  play(n, vol, rate) {
    const I = Som._i, b = Som.S[n]; if (!I || !b || vol <= 0.01) return false;
    const ac = I.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol;
    s.connect(g); g.connect(ac.destination); s.start(); return true;
  },
  // camada em loop com volume suave
  layer(n, vol) {
    const I = Som._i; if (!I) return; const b = Som.S[n]; if (!b) return;
    let L = I.L[n];
    if (!L) { const ac = I.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(ac.destination); s.start(0, Math.random() * b.duration); L = I.L[n] = { g }; }
    L.g.gain.setTargetAtTime(vol, I.ac.currentTime, 0.5);
  },
  ok() { return typeof Music !== 'undefined' && Music.on && typeof getAC === 'function'; },
  init(ac) {
    if (Som._i) return Som._i;
    const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const loop = (f, q) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(ac.destination); s.start(); return { g, b }; };
    Som.load(ac); return (Som._i = { ac, L: {}, buf, r1: loop(480, 0.6), r2: loop(2300, 1.1) });
  },
  // rajada curta de ruído filtrado (passos, respingos)
  burst(f, q, dur, vol, type) {
    const I = Som._i; if (!I || vol <= 0.0005) return;
    const ac = I.ac, t0 = ac.currentTime, s = ac.createBufferSource(); s.buffer = I.buf;
    const b = ac.createBiquadFilter(); b.type = type || 'bandpass'; b.frequency.value = f; b.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(b); b.connect(g); g.connect(ac.destination); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.03);
  },
  tone(f0, f1, dur, vol, type, delay) {
    const I = Som._i; if (!I || vol <= 0.0005) return;
    const ac = I.ac, t0 = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.015, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  },
  bird() { const n = 2 + Math.floor(Math.random() * 3), base = 2300 + Math.random() * 1700; for (let k = 0; k < n; k++) Som.tone(base * (0.9 + Math.random() * 0.4), base * (1.1 + Math.random() * 0.5), 0.07 + Math.random() * 0.05, 0.02, 'sine', k * 0.13); },
  grilo(f) { for (let k = 0; k < 3; k++) Som.tone(f, f * 1.01, 0.035, 0.008, 'sine', k * 0.06); },
  // volume pela distância ao jogador (0 a 1)
  vol(x, y) { const me = World.me; if (!me) return 0; return Math.max(0, 1 - Math.hypot(x - me.px, y - me.py) / 240); },
  splash(x, y, amt) { if (!Som.ok() || !Som._i) return; const v = Som.vol(x, y) * Math.min(1.4, amt || 1); if (v < 0.05) return; if (Som.play('peixe-splash', Math.min(1, 0.8 * v), 0.92 + Math.random() * 0.16)) return; Som.burst(1900, 0.7, 0.34, 0.07 * v); Som.burst(700, 0.8, 0.2, 0.04 * v); },
  plop(x, y) { if (!Som.ok() || !Som._i) return; const v = Som.vol(x, y); if (v < 0.05) return; if (Som.play('peixe-plop', Math.min(1, 0.7 * v), 0.9 + Math.random() * 0.2)) return; Som.tone(650, 240, 0.08, 0.05 * v, 'sine'); Som.burst(1500, 1, 0.06, 0.02 * v); },
  passo(map) {
    const me = World.me; let k = 'grama', v = 1;
    if (map.kind === 'in') { k = 'madeira'; v = 0.7; }
    else {
      const b = map.riv && map.riv.bridge;
      if (b && me.px > b[0] && me.px < b[2] && me.py > b[1] - 6 && me.py < b[3] + 4) k = 'madeira';
      else if (map.fac && map.fac.pset && (map.fac._ps || (map.fac._ps = new Set(map.fac.pset))).has(Math.floor(me.px / 16) + ',' + Math.floor(me.py / 16))) k = 'terra';
      if (typeof Natureza !== 'undefined' && Natureza.puddleAt(me.px, me.py) > 0.4) { k = 'poca'; Natureza.splash(me.px, me.py - 2, 7); }
    }
    const run = me._run && me._run.s === 'loop';   // correndo (PixelLab): passos rápidos e secos; no caminho de terra, o andar devagar
    if (run && k !== 'poca' && Som.play('passo-correndo-' + (1 + Math.floor(Math.random() * 6)), (k === 'madeira' ? 0.55 : 0.7) * v, 0.95 + Math.random() * 0.1)) return;
    if (!run && k === 'terra' && Som.play('passo-andando-' + (1 + Math.floor(Math.random() * 4)), 0.8 * v, 0.95 + Math.random() * 0.1)) return;
    const vv = { grama: 0.45, terra: 0.55, madeira: 0.6, poca: 0.7 }[k] * v;
    if (Som.play('passo-' + k + '-' + (1 + Math.floor(Math.random() * 2)), vv, 0.92 + Math.random() * 0.16)) return;
    if (k === 'grama') Som.burst(1600, 0.8, 0.07, 0.035 * v);
    else if (k === 'terra') { Som.burst(900, 1.1, 0.06, 0.05 * v); Som.burst(3000, 2, 0.02, 0.012 * v); }
    else if (k === 'madeira') { Som.tone(150, 75, 0.09, 0.07 * v, 'sine'); Som.burst(700, 1.5, 0.04, 0.03 * v); }
    else { Som.burst(2200, 0.9, 0.16, 0.07); Som.tone(700, 320, 0.1, 0.03, 'sine'); }
  },
  update(map, t, dt) {
    if (!Som.ok()) { if (Som._i) { Som._i.r1.g.gain.value = 0; Som._i.r2.g.gain.value = 0; } return; }
    const ac = getAC(); if (!ac) return; const I = Som.init(ac), me = World.me, out = Clima.outdoor(map);
    let prox = 0;
    if (out && map.riv && me) { const rv = map.riv, py = Math.max(0, Math.min(rv.L.length - 1, Math.round(me.py))), d = me.px < rv.L[py] ? rv.L[py] - me.px : me.px >= rv.Rr[py] ? me.px - rv.Rr[py] : 0; prox = Math.pow(Math.max(0, 1 - d / 190), 1.5); }
    const day0 = Clima.hour() >= 6 && Clima.hour() < 18.5, night0 = Clima.hour() >= 19.5 || Clima.hour() < 5, rn = Clima.cur.rain;
    if (Som.S.rio) {
      I.r1.g.gain.value = 0; I.r2.g.gain.value = 0;
      Som.layer('rio', 0.5 * prox);
      Som.layer('passaros', out && day0 && rn < 0.25 ? 0.22 : 0);
      Som.layer('grilos', out && night0 && rn < 0.4 ? 0.2 : 0);
      Som.layer('chuva', out ? Math.min(0.5, rn * 0.6) : 0);
      Som.layer('refeitorio-ambiente', map.theme === 'refeitorio' ? 0.3 : 0);
    }
    else
    I.r1.g.gain.setTargetAtTime(0.07 * prox, ac.currentTime, 0.3);
    if (!Som.S.rio) I.r2.g.gain.setTargetAtTime(0.02 * prox * (0.7 + 0.3 * Math.sin(t * 1.7)), ac.currentTime, 0.3);
    if (out) {
      const h = Clima.hour(), rain = Clima.cur.rain, day = h >= 6 && h < 18.5, night = h >= 19.5 || h < 5;
      Som.next.bird -= dt / 1000; Som.next.cri -= dt / 1000;
      if (Som.next.bird <= 0) { Som.next.bird = 2 + Math.random() * 6; if (day && rain < 0.25 && !Som.S.passaros) Som.bird(); }
      if (Som.next.cri <= 0) { Som.next.cri = 0.55 + Math.random() * 0.8; if (night && rain < 0.4 && !Som.S.grilos) Som.grilo(4100 + Math.random() * 500); }
    }
    if (me) {
      const rn = !!(me._run && me._run.s === 'loop'), dd = Math.floor((me.dist || 0) / (rn ? 25 : 15));   // correndo: um passo a cada 25 px (o ciclo da corrida tem 2 apoios em ~50 px)
      if (Som._rn !== rn) { Som._rn = rn; Som._sd = dd; }
      if (Som._sd === undefined) Som._sd = dd;
      if (me.moving && dd !== Som._sd) Som.passo(map);
      Som._sd = dd;
    }
  },
};

;

/* ===== natureza.js ===== */
'use strict';
// ---------- natureza viva: chão molhado e poças, borboletas, passarinhos, folhas ao vento e vagalumes ----------
const Natureza = {
  _w: {}, _p: {}, bf: [], bd: [], lv: [], ff: [], sp: [], _cd: 0, _wt: 0, _mid: null, _pm: null,
  day() { const h = Clima.hour(); return h >= 6.3 && h < 18.3; },
  night() { const h = Clima.hour(); return h >= 19.3 || h < 5.2; },
  calm() { return Clima.cur.rain < 0.25 && Clima.cur.storm < 0.1 && Clima.cur.fog < 0.7; },
  // um ponto livre (sem árvore, banco, água) dentro da tela
  livre(camX, camY, vw, vh, margem) {
    for (let k = 0; k < 14; k++) {
      const x = camX - margem + Math.random() * (vw + margem * 2), y = camY - margem + Math.random() * (vh + margem * 2);
      if (boxFree(x, y + 4)) return [x, y];
    }
    return null;
  },
  splash(x, y, n) { for (let k = 0; k < n; k++) Natureza.sp.push({ x, y, vx: (Math.random() - 0.5) * 36, vy: -(14 + Math.random() * 26), a: 0, l: 0.4 + Math.random() * 0.25 }); },

  // ---------- chão molhado: grade de umidade que sobe onde chove e seca devagar ----------
  molhado(map) {
    let W = Natureza._w[map.id];
    if (!W) { const pw = map.rows[0].length * 16, ph = map.rows.length * 16, cw = Math.ceil(pw / 24), ch = Math.ceil(ph / 24); W = Natureza._w[map.id] = { cw, ch, v: new Float32Array(cw * ch) }; }
    return W;
  },
  umidade(map, x, y) { const W = Natureza.molhado(map), cx = Math.max(0, Math.min(W.cw - 1, Math.floor(x / 24))), cy = Math.max(0, Math.min(W.ch - 1, Math.floor(y / 24))); return W.v[cy * W.cw + cx]; },
  passoUmido(map, dt) {
    Natureza._wt += dt; if (Natureza._wt < 400) return; const ds = Natureza._wt / 1000; Natureza._wt = 0;
    const W = Natureza.molhado(map), rv = map.riv;
    for (let cy = 0; cy < W.ch; cy++) for (let cx = 0; cx < W.cw; cx++) {
      const i = cy * W.cw + cx, r = Clima.rainAt(cx * 24 + 12, cy * 24 + 12);
      W.v[i] = r > 0.12 ? Math.min(1, W.v[i] + 0.06 * r * ds) : Math.max(0, W.v[i] - 0.006 * ds);
    }
  },
  // poças: posições sorteadas uma vez por mapa, em lugares onde dá para pisar (mais na terra dos caminhos)
  pocas(map) {
    if (Natureza._p[map.id]) return Natureza._p[map.id];
    const L = [], H = map.rows.length * 16, Wd = map.rows[0].length * 16; let seed = 0; String(map.id).split('').forEach(c => { seed = (seed * 31 + c.charCodeAt(0)) % 100003; });
    const rnd = () => { seed = (seed * 16807 + 12345) % 2147483647; return seed / 2147483647; };
    const pset = map.fac && map.fac.pset && (map.fac._ps || (map.fac._ps = new Set(map.fac.pset)));
    for (let k = 0; k < 500 && L.length < 22; k++) {
      const x = 24 + rnd() * (Wd - 48), y = 24 + rnd() * (H - 48), path = pset && pset.has(Math.floor(x / 16) + ',' + Math.floor(y / 16));
      if (!path && rnd() > 0.22) continue;
      if (!boxFree(x, y + 5) || L.some(p => Math.hypot(p.x - x, p.y - y) < 64)) continue;
      L.push({ x, y, rx: 9 + rnd() * 9, ph: rnd() * 6.28 });
    }
    return (Natureza._p[map.id] = L);
  },
  visivel(map, p) { const u = Natureza.umidade(map, p.x, p.y); return Math.max(0, Math.min(1, (u - 0.35) / 0.5)); },
  puddleAt(x, y) {
    const map = World.map; if (!map || !Clima.outdoor(map) || !Natureza._p[map.id]) return 0;
    let best = 0; Natureza._p[map.id].forEach(p => { const dx = (x - p.x) / p.rx, dy = (y - p.y) / (p.rx * 0.55); if (dx * dx + dy * dy < 1.1) best = Math.max(best, Natureza.visivel(map, p)); });
    return best;
  },
  chao(g, map, camX, camY, vw, vh, t, dt) {
    if (!Clima.outdoor(map)) return;
    Natureza.passoUmido(map, dt);
    const W = Natureza.molhado(map);
    // escurece o chão molhado com manchas macias que se misturam
    if (!Natureza._wet) { const c = document.createElement('canvas'); c.width = c.height = 56; const x = c.getContext('2d'), gr = x.createRadialGradient(28, 28, 0, 28, 28, 28); gr.addColorStop(0, 'rgba(18,30,36,1)'); gr.addColorStop(0.6, 'rgba(18,30,36,.6)'); gr.addColorStop(1, 'rgba(18,30,36,0)'); x.fillStyle = gr; x.fillRect(0, 0, 56, 56); Natureza._wet = c; }
    const c0 = Math.max(0, Math.floor((camX - 24) / 24)), c1 = Math.min(W.cw - 1, Math.floor((camX + vw + 24) / 24)), r0 = Math.max(0, Math.floor((camY - 24) / 24)), r1 = Math.min(W.ch - 1, Math.floor((camY + vh + 24) / 24)), rv = map.riv;
    // manchas de chão molhado: um pixel por célula numa imagem minúscula, ampliada uma vez com suavização (no lugar de ~130 manchas grandes sobrepostas)
    if (c1 >= c0 && r1 >= r0 && World.gfx !== 'baixo') {
      const tw = c1 - c0 + 1, th = r1 - r0 + 1;
      let tc = Natureza._wcv;   // canvas só cresce (nunca é recriado a cada quadro quando a câmera muda de tamanho por uma célula)
      if (!tc || tc.width < tw || tc.height < th) { const cw = Math.max(tw, tc ? tc.width : 0), ch = Math.max(th, tc ? tc.height : 0); tc = Natureza._wcv = document.createElement('canvas'); tc.width = cw; tc.height = ch; Natureza._wcx = tc.getContext('2d'); Natureza._wdt = Natureza._wcx.createImageData(cw, ch); }
      const D = Natureza._wdt.data, stride = Natureza._wdt.width; let any = 0;
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
        const o = ((cy - r0) * stride + (cx - c0)) * 4, v = W.v[cy * W.cw + cx], x = cx * 24 + 12, y = cy * 24 + 12;
        let a = v < 0.04 ? 0 : Math.min(1, v) * 0.5;
        if (a && rv) { const py = Math.max(0, Math.min(rv.L.length - 1, Math.round(y))); if (x > rv.L[py] - 6 && x < rv.Rr[py] + 6) a = 0; }
        D[o] = 18; D[o + 1] = 30; D[o + 2] = 36; D[o + 3] = Math.round(a * 255); if (a) any = 1;
      }
      if (any) { Natureza._wcx.putImageData(Natureza._wdt, 0, 0, 0, 0, tw, th); g.save(); g.imageSmoothingEnabled = true; g.drawImage(tc, 0, 0, tw, th, c0 * 24, r0 * 24, tw * 24, th * 24); g.restore(); }
    }
    P.lap('chão: manchas molhadas');
    // poças
    const luz = Clima.light(), lamps = (map.trees || []).filter(q => q[2] === 'lampiao');
    Natureza.pocas(map).forEach(p => {
      const v = Natureza.visivel(map, p); if (v < 0.03 || p.x < camX - 30 || p.x > camX + vw + 30 || p.y < camY - 20 || p.y > camY + vh + 20) return;
      const blob = (fx, fy, k) => { g.beginPath(); g.ellipse(p.x + fx * p.rx, p.y + fy * p.rx * 0.55, p.rx * k[0], p.rx * 0.55 * k[1], 0, 0, 6.283); g.fill(); };
      const shape = [[0, 0, [1, 1]], [0.45, -0.18, [0.62, 0.72]], [-0.42, 0.16, [0.58, 0.68]]];
      g.fillStyle = 'rgba(52,74,92,' + (0.62 * v).toFixed(3) + ')'; shape.forEach(s => blob(s[0], s[1], s[2]));
      const sky = luz.a > 0.3 ? 0.3 : 0.5; g.fillStyle = 'rgba(160,196,220,' + (sky * v).toFixed(3) + ')';
      g.beginPath(); g.ellipse(p.x - p.rx * 0.12, p.y - p.rx * 0.06, p.rx * 0.7, p.rx * 0.55 * 0.62, 0, 0, 6.283); g.fill();
      g.strokeStyle = 'rgba(30,40,48,' + (0.4 * v).toFixed(3) + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.rx * 0.55, 0, 0, 6.283); g.stroke();
      // reflexo quente dos lampiões à noite
      if (luz.a > 0.25) lamps.forEach(l => { const lx = l[0] * 16 + 8, ly = l[1] * 16, d = Math.hypot(lx - p.x, ly - p.y); if (d < 90) { const a = (1 - d / 90) * v * Math.min(1, luz.a / 0.55); const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.rx); gr.addColorStop(0, 'rgba(255,200,110,' + (0.7 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gr; g.save(); g.translate(0, 0); g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.rx * 0.55, 0, 0, 6.283); g.fill(); g.restore(); } });
      // marolas da chuva
      if (Clima.rainAt(p.x, p.y) > 0.2) for (let k = 0; k < 3; k++) { const u = ((t * 1.3 + p.ph * 0.37 + k / 3) % 1), rx = p.x + Math.sin(p.ph * 7 + k * 2.1 + Math.floor(t * 1.3 + p.ph + k)) * p.rx * 0.5, ry = p.y + Math.cos(p.ph * 5 + k * 1.7 + Math.floor(t * 1.3 + p.ph + k)) * p.rx * 0.2; g.strokeStyle = 'rgba(225,240,250,' + ((1 - u) * 0.55 * v).toFixed(3) + ')'; g.beginPath(); g.ellipse(rx, ry, 1 + u * 5, 0.5 + u * 2.2, 0, 0, 6.283); g.stroke(); }
    });
  },

  // ---------- bichos e folhas (por cima dos personagens, abaixo do clima) ----------
  vida(g, map, camX, camY, vw, vh, t, dt) {
    const out = Clima.outdoor(map), ds = Math.min(0.1, dt / 1000), me = World.me;
    if (Natureza._mid !== map.id) { Natureza._mid = map.id; Natureza.bf.length = Natureza.bd.length = Natureza.lv.length = Natureza.ff.length = Natureza.sp.length = 0; }
    if (!out) return;
    const dia = Natureza.day() && Natureza.calm();
    // borboletas
    const B = Natureza.bf, wantB = dia ? 7 : 0, CB = [['#f3d34a', '#c58a1c'], ['#f6f6f2', '#b9c4d0'], ['#ee8f3c', '#9a4a18'], ['#80b6f0', '#3d6fb0'], ['#e97ba0', '#a8456a']];
    if (B.length < wantB && Math.random() < ds * 1.2) { const p = Natureza.livre(camX, camY, vw, vh, 30); if (p) B.push({ x: p[0], y: p[1], th: Math.random() * 6.283, sp: 12 + Math.random() * 8, ph: Math.random() * 6.28, c: CB[Math.floor(Math.random() * CB.length)] }); }
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i]; b.th += (Math.sin(t * 0.9 + b.ph) * 1.7 + (Math.random() - 0.5) * 3) * ds; b.x += Math.cos(b.th) * b.sp * ds; b.y += Math.sin(b.th) * b.sp * 0.6 * ds;
      if (!dia && Math.random() < ds * 0.6 || b.x < camX - 90 || b.x > camX + vw + 90 || b.y < camY - 90 || b.y > camY + vh + 90) { B.splice(i, 1); continue; }
      const lift = 7 + Math.sin(t * 2.3 + b.ph) * 3, x = Math.round(b.x), y = Math.round(b.y - lift), open = Math.sin(t * 17 + b.ph) > -0.25;
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x - 1, Math.round(b.y), 3, 1);
      g.fillStyle = b.c[0]; if (open) { g.fillRect(x - 3, y - 2, 3, 3); g.fillRect(x + 1, y - 2, 3, 3); g.fillStyle = b.c[1]; g.fillRect(x - 3, y, 1, 1); g.fillRect(x + 3, y, 1, 1); } else { g.fillRect(x - 1, y - 2, 1, 3); g.fillRect(x + 1, y - 2, 1, 3); }
      g.fillStyle = '#2a2018'; g.fillRect(x, y - 2, 1, 3);
    }
    // passarinhos: ciscam no chão e voam quando o jogador chega perto
    const D = Natureza.bd, wantD = dia ? 4 : 0; Natureza._cd -= ds;
    if (D.filter(b => b.st === 'chao').length < wantD && Natureza._cd <= 0) { const p = Natureza.livre(camX, camY, vw, vh, -10); if (p) { D.push({ x: p[0], y: p[1], st: 'chao', dir: Math.random() < 0.5 ? 1 : -1, tm: 1 + Math.random() * 2, hop: 0, peck: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, ph: Math.random() * 6 }); Natureza._cd = 2 + Math.random() * 5; } }
    for (let i = D.length - 1; i >= 0; i--) {
      const b = D[i]; b.age += ds;
      if (b.st === 'chao') {
        const d = me ? Math.hypot(me.px - b.x, me.py - b.y) : 999;
        if (d < 38 || !dia || Math.random() < ds * 0.015) { const k = d < 999 && d > 0 ? d : 1, ax = me ? (b.x - me.px) / k : 1, ay = me ? (b.y - me.py) / k : 0; b.st = 'voo'; b.vx = ax * 62 + (Math.random() - 0.5) * 30; b.vy = ay * 30 - 8; b.vz = 34; b.dir = b.vx >= 0 ? 1 : -1; Som && Som.ok() && Som._i && Som.tone(3200, 4200, 0.05, 0.015, 'sine'); }
        else {
          b.tm -= ds; if (b.hop > 0) { b.hop -= ds * 3.2; b.z = Math.sin(Math.max(0, b.hop) * Math.PI) * 2.4; } else b.z = 0; if (b.peck > 0) b.peck -= ds;
          if (b.tm <= 0) { b.tm = 0.7 + Math.random() * 2; const r = Math.random(); if (r < 0.4) { b.peck = 0.35; } else if (r < 0.85) { const nx = b.x + b.dir * 5; if (boxFree(nx, b.y + 4)) { b.x = nx; b.hop = 1; } else b.dir = -b.dir; } else b.dir = -b.dir; }
        }
      } else {
        b.vz = Math.min(70, b.vz + 26 * ds); b.z += b.vz * ds; b.x += b.vx * ds; b.y += b.vy * ds;
        if (b.age > 9 || b.x < camX - 120 || b.x > camX + vw + 120 || b.y < camY - 150 || b.y > camY + vh + 120) { D.splice(i, 1); Natureza._cd = Math.max(Natureza._cd, 3 + Math.random() * 5); continue; }
      }
      const gx = Math.round(b.x), gy = Math.round(b.y), P = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(b.dir > 0 ? gx + dx : gx - dx - w, gy - Math.round(b.z) + dy, w, h); };
      if (b.st === 'chao') {
        g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(gx - 3, gy, 6, 1);
        const pk = b.peck > 0 ? 1 : 0;
        P(-3, -3, 5, 3, '#8a6540'); P(-3, -3, 5, 1, '#6d4c2c'); P(-2, -1, 4, 1, '#d9c8a4'); P(-5, -3, 2, 1, '#6d4c2c');
        P(2 + pk, -4 + pk * 2, 3, 3, '#7a5535'); P(2 + pk, -4 + pk * 2, 3, 1, '#5a3d24'); P(4 + pk, -3 + pk * 2, 1, 1, '#101010'); P(5 + pk, -3 + pk * 2, 1, 1, '#e6b94a');
        P(-1, 0, 1, 1, '#b8864a'); P(1, 0, 1, 1, '#b8864a');
      } else {
        const sh = 1 - Math.min(0.7, b.z / 90); g.fillStyle = 'rgba(0,0,0,' + (0.2 * sh).toFixed(2) + ')'; g.fillRect(gx - 3, gy, 6, 1);
        const up = Math.floor(t * 16 + b.ph) % 2 === 0;
        P(-3, -3, 5, 3, '#8a6540'); P(-2, -1, 4, 1, '#d9c8a4'); P(-5, -3, 2, 1, '#6d4c2c'); P(2, -4, 3, 3, '#7a5535'); P(4, -3, 1, 1, '#101010'); P(5, -3, 1, 1, '#e6b94a');
        if (up) { P(-3, -8, 3, 5, '#6d4c2c'); P(-1, -9, 2, 4, '#7a5535'); } else { P(-3, -2, 4, 3, '#6d4c2c'); P(-1, 0, 2, 1, '#7a5535'); }
      }
    }
    // folhas soltas pelo vento
    const L = Natureza.lv, wind = World.wind || 0.5;
    if (L.length < 40 && Math.random() < ds * (0.35 + wind * wind * 2.2)) {
      const arv = (map.trees || []).filter(q => (q[2] === 'carvalho' || q[2] === 'betula') && q[0] * 16 > camX - 40 && q[0] * 16 < camX + vw + 40 && q[1] * 16 > camY - 10 && q[1] * 16 < camY + vh + 80);
      if (arv.length) { const q = arv[Math.floor(Math.random() * arv.length)], bet = q[2] === 'betula', cor = bet ? ['#c8d05a', '#e0c24a', '#a8b848'] : ['#6fa84a', '#8fc060', '#b7c85a', '#d0a040']; L.push({ x: q[0] * 16 + 8 + (Math.random() - 0.5) * 22, y: q[1] * 16 - 26 + Math.random() * 12, gy: q[1] * 16 + 8 + Math.random() * 12, vx: wind * 12, vy: 8 + Math.random() * 6, ph: Math.random() * 6.28, c: cor[Math.floor(Math.random() * cor.length)], r: 0 }); }
    }
    for (let i = L.length - 1; i >= 0; i--) {
      const f = L[i];
      if (f.r > 0) { f.r -= ds; if (f.r <= 0) { L.splice(i, 1); continue; } g.globalAlpha = Math.min(1, f.r / 0.8); g.fillStyle = f.c; g.fillRect(Math.round(f.x), Math.round(f.y), 2, 1); g.globalAlpha = 1; continue; }
      f.vx += (wind * 18 - f.vx) * ds * 0.9; f.x += (f.vx + Math.sin(t * 3 + f.ph) * 7) * ds; f.y += (f.vy + Math.cos(t * 2.4 + f.ph) * 3) * ds;
      if (f.y >= f.gy) { f.y = f.gy; f.r = 1.8 + Math.random(); continue; }
      g.fillStyle = f.c; if (Math.sin(t * 5 + f.ph) > 0) g.fillRect(Math.round(f.x), Math.round(f.y), 2, 1); else g.fillRect(Math.round(f.x), Math.round(f.y), 1, 2);
    }
    // respingos do chão (poças, chapinhas)
    g.fillStyle = 'rgba(225,240,250,0.9)';
    for (let i = Natureza.sp.length - 1; i >= 0; i--) { const q = Natureza.sp[i]; q.a += ds; q.vy += 150 * ds; q.x += q.vx * ds; q.y += q.vy * ds; if (q.a > q.l) { Natureza.sp.splice(i, 1); continue; } g.globalAlpha = 1 - q.a / q.l; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); }
    g.globalAlpha = 1;
  },

  // ---------- vagalumes: brilham por cima da escuridão da noite ----------
  brilho(g, map, camX, camY, vw, vh, t, dt) {
    if (!Clima.outdoor(map)) return;
    const ds = Math.min(0.1, dt / 1000), F = Natureza.ff, want = Natureza.night() && Clima.cur.rain < 0.5 ? 20 : 0;
    if (F.length < want && Math.random() < ds * 3) F.push({ x: camX + Math.random() * vw, y: camY + Math.random() * vh, ph: Math.random() * 6.28, a: 0 });
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i], out = f.x < camX - 30 || f.x > camX + vw + 30 || f.y < camY - 30 || f.y > camY + vh + 30;
      f.a += ((want && !out ? 1 : 0) - f.a) * ds * 1.2; if (f.a < 0.02 && (!want || out)) { F.splice(i, 1); continue; }
      f.x += (Math.sin(t * 0.5 + f.ph) * 6 + Math.sin(t * 1.1 + f.ph * 2) * 3) * ds; f.y += (Math.cos(t * 0.43 + f.ph * 1.3) * 5 - 1.2) * ds;
      const b = Math.pow(Math.max(0, Math.sin(t * 1.4 + f.ph * 3)), 2) * f.a, x = f.x, y = f.y; if (b < 0.03) continue;
      const gr = g.createRadialGradient(x, y, 0, x, y, 7); gr.addColorStop(0, 'rgba(200,255,120,' + (0.6 * b).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(160,230,90,0)'); g.fillStyle = gr; g.fillRect(x - 7, y - 7, 14, 14);
      g.fillStyle = 'rgba(255,255,205,' + b.toFixed(3) + ')'; g.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    g.restore();
  },
};

;

/* ===== world.js ===== */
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

;

/* ===== anim.js ===== */
'use strict';
// ---------- Animações de sprite (PixelLab): folhas de 16 quadros por animal/elemento/estado ----------
// img/anim/<animal>/<elemento>/<estado>.png  (6 linhas: idle, correr, atacar, defender, morrer, invocar; cada linha com 16 quadros quadrados lado a lado, virados para a direita)
// Cartas com "anim":"<animal>" no carddata usam isto no lugar da arte parada; sem folha, cai na arte antiga.
const Anim = {
  FR: 16, BASE: 104, SC: 1.2,                       // BASE = tela do lobo normal; SC = ampliação em campo
  ROW: { idle: 0, correr: 1, atacar: 2, defender: 3, morrer: 4, invocar: 5 },
  MS: { idle: 170, correr: 105, atacar: 90, defender: 120, morrer: 150, invocar: 170 },
  cache: {}, live: new Set(), raf: 0, last: 0,

  has(id) { const c = CARDS[id]; return !!(c && c.anim); },
  url(id, est) { const c = CARDS[id]; return 'img/anim/' + c.anim + '/' + c.el + '/' + (c.estados ? est : 'normal') + '.png'; },
  load(u) {
    let o = this.cache[u]; if (o) return o;
    o = this.cache[u] = { img: new Image(), ok: false, bad: false, size: this.BASE, cbs: [] };
    o.img.onload = () => { o.ok = true; o.size = o.img.naturalHeight / 6; o.cbs.splice(0).forEach(f => f()); };
    o.img.onerror = () => { o.bad = true; o.cbs.splice(0).forEach(f => f()); };
    o.img.src = u; return o;
  },
  preload(id, est) { if (this.has(id)) this.load(this.url(id, est || 'normal')); },

  // cria (ou devolve) o sprite dentro de um holograma
  el(holo) {
    let s = holo.querySelector('.spr'); if (s) return s;
    s = document.createElement('div'); s.className = 'spr'; holo.append(s); return s;
  },
  // toca uma animação; loop=true repete; ao terminar (sem loop) volta ao idle ou chama fim()
  play(holo, id, est, nome, o) {
    o = o || {}; const s = this.el(holo), u = this.url(id, est), rec = this.load(u);
    if (s._a) { this.live.delete(s._a); s._a.vivo = false; }
    const st = s._a = { holo, s, id, est, nome, rec, loop: !!o.loop, i: 0, t: 0, ms: o.ms || this.MS[nome] || 60, fim: o.fim, hold: o.hold, vivo: true };
    const apply = () => {
      if (s._a !== st) return;
      if (rec.bad) { s.style.display = 'none'; const im = holo.querySelector('img'); if (im) im.style.display = ''; return; }
      const k = rec.size / this.BASE * this.SC;
      s.style.backgroundImage = 'url(' + u + ')'; s.style.backgroundSize = (this.FR * 100) + '% 600%'; s.style.backgroundPositionY = (this.ROW[nome] / 5 * 100) + '%';
      s.style.width = s.style.height = 'calc(var(--holo) * ' + k.toFixed(4) + ')';
      s.style.display = 'block'; const im = holo.querySelector('img'); if (im) im.style.display = 'none';
      this.frame(st, 0); this.live.add(st); this.kick();
    };
    if (rec.ok || rec.bad) apply(); else rec.cbs.push(apply);
    return st;
  },
  frame(st, i) { st.i = i; st.s.style.backgroundPositionX = (i / (this.FR - 1) * 100) + '%'; },
  stop(holo) { const s = holo.querySelector('.spr'); if (s && s._a) { this.live.delete(s._a); s._a.vivo = false; s._a = null; } },
  kick() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.loop(t)); } },
  loop(t) {
    const dt = t - this.last; this.last = t;
    this.live.forEach(st => {
      if (!st.s.isConnected || st.s._a !== st) { this.live.delete(st); st.vivo = false; return; }       // animação substituída por outra: não deixa as duas brigarem pelo mesmo sprite
      st.t += dt;
      while (st.t >= st.ms) {
        st.t -= st.ms;
        if (st.i < this.FR - 1) this.frame(st, st.i + 1);
        else if (st.loop) this.frame(st, 0);
        else { this.live.delete(st); st.vivo = false; if (st.fim) st.fim(); else if (!st.hold && st.s._a === st) this.idle(st.holo, st.id, st.est); break; }
      }
    });
    if (this.live.size) this.raf = requestAnimationFrame(t2 => this.loop(t2)); else this.raf = 0;
  },

  // ----- atalhos usados pelo duelo -----
  idle(holo, id, est) { return this.play(holo, id, est || 'normal', 'idle', { loop: true }); },
  // lado de quem ataca: segue o monstro do campo; o oponente fica espelhado por CSS
  slotHolo(side, i) { const s = Duel.slots[side][i]; return s ? s.querySelector('.holo') : null; },
  estOf(holo) { return holo.dataset.est || 'normal'; },
  ativo(holo, id) { return holo && holo.querySelector('.spr') && holo.dataset.aid === id; },
  // chamado na renderização do slot: garante o sprite certo para a carta/estado
  sync(holo, id, est) {
    if (!this.has(id)) return false;
    const s = holo.querySelector('.spr'), a = s && s._a;
    holo.dataset.aid = id; if (CARDS[id].estados) delete holo.dataset.gl; else holo.dataset.gl = '1';
    if (a && a.id === id && a.est === est && a.vivo) return true;
    if (a && a.id === id && a.est !== est) { a.est = est; if (a.nome !== 'idle' && a.vivo) return true; }
    this.idle(holo, id, est); return true;
  },
  do(side, i, nome, o) {
    const holo = this.slotHolo(side, i); if (!holo || !holo.dataset.aid) return false;
    this.play(holo, holo.dataset.aid, this.estOf(holo), nome, o); return true;
  },
  // fantasma da carta destruída: toca a morte no lugar do dissolver
  morte(side, i, id, est, delay) {
    const slot = Duel.slots[side][i]; if (!slot || !this.has(id)) return false;
    const g = document.createElement('div'); g.className = 'holo ghost anim'; slot.append(g);
    setTimeout(() => this.play(g, id, est || 'normal', 'morrer', { fim: () => g.remove() }), delay || 0);
    setTimeout(() => g.remove(), (delay || 0) + 1600);
    return true;
  },
};

;

/* ===== stage.js ===== */
'use strict';
// ---------- Palco lateral do duelo: fundo, duelistas, cartas viradas e efeitos ----------
const Stage = {
  parts: [], rings: [], beams: [], raf: 0, c: null, g: null, W: 0, H: 0, last: 0,

  init() {
    this.bg = document.getElementById('stagebg'); this.c = document.getElementById('fxc');
    this.g = this.c.getContext('2d');
    addEventListener('resize', () => { if (Duel.built) this.resize(); });
  },
  resize() {
    const f = document.getElementById('field'), r = f.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = r.width; this.H = r.height;
    this.c.width = r.width * dpr; this.c.height = r.height * dpr; this.dpr = dpr;
    this.drawBg();
  },

  // ----- fundo pintado em baixa resolução (pixel art) -----
  // temas: o fundo atrás das plataformas; cartas de campo poderão trocar o tema
  theme: 'espaco',
  drawBg() {
    const k = 2, w = Math.ceil(this.W / k), h = Math.ceil(this.H / k);
    const b = this.bg; b.width = w; b.height = h; const x = b.getContext('2d');
    x.imageSmoothingEnabled = false;
    (this.THEMES[this.theme] || this.THEMES.espaco).call(this, x, w, h);
    this.plataformas(x, w, h);
  },
  THEMES: {
    espaco(x, w, h) {
      let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#02030a'); g.addColorStop(.55, '#070a1c'); g.addColorStop(1, '#0b0a20');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      const neb = (cx, cy, r, col) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, col); q.addColorStop(1, 'transparent'); x.fillStyle = q; x.fillRect(0, 0, w, h); };
      neb(w * .2, h * .25, w * .5, 'rgba(110,50,190,.28)'); neb(w * .85, h * .6, w * .5, 'rgba(30,120,190,.22)'); neb(w * .5, h * .95, w * .6, 'rgba(180,40,120,.16)');
      let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) { const br = rnd(); x.fillStyle = `rgba(${br > .8 ? '190,220,255' : '255,255,255'},${.25 + br * .75})`; const sz = br > .93 ? 2 : 1; x.fillRect(rnd() * w | 0, rnd() * h | 0, sz, sz); }
      for (let i = 0; i < 4; i++) { const sx = rnd() * w | 0, sy = rnd() * h | 0; x.fillStyle = '#fff'; x.fillRect(sx - 2, sy, 5, 1); x.fillRect(sx, sy - 2, 1, 5); }
      // planeta distante
      const pr = w * .09, pxx = w * .86, pyy = h * .16; const pg = x.createRadialGradient(pxx - pr * .3, pyy - pr * .3, pr * .1, pxx, pyy, pr); pg.addColorStop(0, '#6a5cc8'); pg.addColorStop(1, '#14103a'); x.fillStyle = pg; x.beginPath(); x.arc(pxx, pyy, pr, 0, 7); x.fill();
    },
  },
  plataformas(x, w, h) {
    // ilhas flutuantes: lado do oponente (topo), lado do jogador (base) e a arena do meio (vazia)
    const ilha = (cx, cy, rx, ry, esp, col, fill) => {
      x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(cx, cy + esp + ry * .5, rx * .8, ry * .45, 0, 0, 7); x.fill();
      x.fillStyle = '#120c2a'; x.beginPath(); x.ellipse(cx, cy + esp, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.fill();       // casco
      x.fillStyle = '#1d1442'; x.beginPath(); x.ellipse(cx, cy + esp * .5, rx, ry, 0, 0, Math.PI); x.fill();
      x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
      x.strokeStyle = col; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke();
      x.globalAlpha = .45; x.beginPath(); x.ellipse(cx, cy, rx * .72, ry * .7, 0, 0, 7); x.stroke(); x.globalAlpha = 1;
    };
    // uma ilha comprida: lado do jogador (ciano) | arena livre no meio | lado do oponente (rosa)
    const cx = w * .5, cy = h * .76, rx = w * .5, ry = h * .19, esp = h * .045;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(cx, cy + esp + ry * .55, rx * .85, ry * .4, 0, 0, 7); x.fill();
    x.fillStyle = '#120c2a'; x.beginPath(); x.ellipse(cx, cy + esp, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.fill();
    x.fillStyle = '#1d1442'; x.beginPath(); x.ellipse(cx, cy + esp * .5, rx, ry, 0, 0, Math.PI); x.fill();
    const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#1d2f5a'); gr.addColorStop(.42, '#2a2050'); gr.addColorStop(.58, '#2a2050'); gr.addColorStop(1, '#5a2050');
    x.fillStyle = gr; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
    const rim = x.createLinearGradient(0, 0, w, 0); rim.addColorStop(0, '#5ef0ff'); rim.addColorStop(.45, '#b79cff'); rim.addColorStop(.55, '#b79cff'); rim.addColorStop(1, '#ff7ab0');
    x.strokeStyle = rim; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke();
    x.globalAlpha = .4; x.beginPath(); x.ellipse(cx, cy, rx * .82, ry * .78, 0, 0, 7); x.stroke(); x.globalAlpha = 1;
  },

  // ----- duelistas -----
  // pose de duelo (disco no braço): último quadro da animação de início de duelo; sem ela, a pose normal
  pose(set, d) { const a = set.intro && set.intro[d]; return (a && a[a.length - 1]) || set.rot[d]; },
  setup(oppId) {
    const me = document.querySelector('#dl-me img'), op = document.querySelector('#dl-opp img');
    const hs = typeof CH !== 'undefined' && typeof Save !== 'undefined' ? CH['hero_' + 'rasex'[Math.min(4, Save.rank())]] : null;
    if (hs && hs.rot.east) {                           // o herói novo, na cor do rank (recortado como os oponentes)
      const cv = document.createElement('canvas'); cv.width = cv.height = 60; cv.getContext('2d').drawImage(this.pose(hs, 'east'), 10, 9, 60, 60, 0, 0, 60, 60); me.src = cv.toDataURL();
    } else me.src = 'img/char/player/east.png';
    const n = Duel.mode === 'ai' && oppId !== 'guarda' ? Duel.npc : null;
    const set = n && n.spr && typeof CH !== 'undefined' ? CH[n.spr] : null;
    if (set && set.rot.west) {                       // o mesmo desenho do mundo (com a cor do personagem)
      let src = this.pose(set, 'west');
      if (set.g) { src = document.createElement('canvas'); src.width = src.height = 60; src.getContext('2d').drawImage(this.pose(set, 'west'), 10, 9, 60, 60, 0, 0, 60, 60); }   // personagens de 80x80: recorta a margem vazia para o retrato ter o mesmo tamanho de antes
      const im = n.hue ? tinted(src, n.hue) : src;
      op.onerror = null; op.src = im.toDataURL();
      this.resize(); return;
    }
    op.src = 'img/char/' + (oppId || 'guarda') + '/west.png';
    op.onerror = () => { op.onerror = null; op.src = 'img/char/guarda/west.png'; };
    this.resize();
  },
  cast(side) { const e = document.getElementById('dl-' + side); e.classList.remove('cast'); void e.offsetWidth; e.classList.add('cast'); setTimeout(() => e.classList.remove('cast'), 800); },

  // ----- cartas viradas para baixo -----
  fz(side, traps) {
    const box = document.getElementById('fz-' + side), key = traps.map(t => t ? 1 : 0).join('');
    if (box.dataset.k === key) return; box.dataset.k = key; box.innerHTML = '';
    traps.forEach(t => { const c = document.createElement('div'); c.className = 'fc'; box.append(c); if (t) requestAnimationFrame(() => c.classList.add('on')); });
  },
  fzPos(side, i) {
    const c = document.getElementById('fz-' + side).children[i]; return c ? this.rel(c) : null;
  },
  rel(el) {
    const f = document.getElementById('field').getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height / 2, w: r.width, h: r.height };
  },
  slotPos(side, i) { const s = Duel.slots[side][i]; if (!s) return null; const p = this.rel(s); p.y += p.h * .22; return p; },
  rowPos(side) { return this.slotPos(side, 1) || { x: this.W / 2, y: this.H * (side === 'me' ? .8 : .4) }; },
  dlPos(side) { const p = this.rel(document.getElementById('dl-' + side)); p.y -= p.h * .1; return p; },

  // ----- motor de partículas -----
  add(o) { this.parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, age: 0, r: 2, col: '#fff', fade: 1, shape: 'sq', grow: 0, spin: 0 }, o)); this.kick(); },
  ring(x, y, col, rx, dur, flat) { this.rings.push({ x, y, col, rx, dur: dur || 600, age: 0, flat: flat == null ? .35 : flat }); this.kick(); },
  beam(x1, y1, x2, y2, col, dur, w) { this.beams.push({ x1, y1, x2, y2, col, dur: dur || 300, age: 0, w: w || 4 }); this.kick(); },
  pillar(x, y, col, dur, w) { this.beams.push({ x1: x, y1: y, x2: x, y2: y - this.H * .5, col, dur: dur || 700, age: 0, w: w || 30, pillar: true }); this.kick(); },
  flash(col, dur) { this.flashes = (this.flashes || []); this.flashes.push({ col, dur: dur || 260, age: 0 }); this.kick(); },
  kick() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.loop(t)); } },
  loop(t) {
    const dt = Math.max(0, Math.min(50, t - this.last)); this.last = t;
    const g = this.g, d = this.dpr || 1; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, this.W, this.H);
    g.globalCompositeOperation = 'lighter';
    // feixes e pilares
    this.beams = this.beams.filter(b => { b.age += dt; const k = b.age / b.dur; if (k >= 1) return false;
      const a = b.pillar ? Math.sin(k * Math.PI) : 1 - k;
      g.globalAlpha = a; g.strokeStyle = b.col;
      if (b.pillar) { const gr = g.createLinearGradient(0, b.y1, 0, b.y2); gr.addColorStop(0, b.col); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; const w = b.w * (1 - k * .4); g.fillRect(b.x1 - w / 2, b.y2, w, b.y1 - b.y2); g.fillStyle = '#fff'; g.globalAlpha = a * .8; g.fillRect(b.x1 - w * .12, b.y2, w * .24, b.y1 - b.y2); }
      else { g.lineWidth = b.w * (1 - k * .5); g.beginPath(); g.moveTo(b.x1, b.y1); g.lineTo(b.x2, b.y2); g.stroke(); g.lineWidth = b.w * .35; g.strokeStyle = '#fff'; g.stroke(); }
      return true; });
    this.rings = this.rings.filter(r => { r.age += dt; const k = r.age / r.dur; if (k >= 1) return false;
      g.globalAlpha = (1 - k) * .9; g.strokeStyle = r.col; g.lineWidth = 3 * (1 - k) + 1; g.beginPath(); g.ellipse(r.x, r.y, r.rx * k, r.rx * k * r.flat, 0, 0, 7); g.stroke(); return true; });
    this.parts = this.parts.filter(p => { p.age += dt; if (p.age >= p.life * 1000) return false;
      const s = dt / 1000; p.vy += p.g * s; p.x += p.vx * s; p.y += p.vy * s; p.r += p.grow * s; p.rot = (p.rot || 0) + p.spin * s;
      const k = p.age / (p.life * 1000); g.globalAlpha = Math.max(0, (p.fade ? 1 - k : 1)); g.fillStyle = p.col;
      if (p.shape === 'txt') { g.globalAlpha = Math.max(0, 1 - k); g.font = 'bold ' + p.r + 'px sans-serif'; g.fillText(p.t, p.x, p.y); }
      else if (p.shape === 'star') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.r, -p.r * .25, p.r * 2, p.r * .5); g.fillRect(-p.r * .25, -p.r, p.r * .5, p.r * 2); g.restore(); }
      else if (p.shape === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath(); g.moveTo(0, -p.r * 2); g.lineTo(p.r * .7, 0); g.lineTo(0, p.r * 2); g.lineTo(-p.r * .7, 0); g.fill(); g.restore(); }
      else if (p.shape === 'orb') { const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); gr.addColorStop(0, p.col); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      else g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
      return true; });
    (this.flashes = (this.flashes || []).filter(f => { f.age += dt; const k = f.age / f.dur; if (k >= 1) return false; g.globalAlpha = (1 - k) * .55; g.fillStyle = f.col; g.fillRect(0, 0, this.W, this.H); return true; }));
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (this.parts.length || this.rings.length || this.beams.length || this.flashes.length) this.raf = requestAnimationFrame(t2 => this.loop(t2));
    else { this.raf = 0; g.clearRect(0, 0, this.W, this.H); }
  },
  rnd(a, b) { return a + Math.random() * (b - a); },
  spark(x, y, n, col, o) { o = o || {}; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = this.rnd(o.v0 || 30, o.v1 || 140); this.add({ x: x + this.rnd(-(o.sp || 0), o.sp || 0), y, vx: Math.cos(a) * v * (o.hx == null ? 1 : o.hx), vy: Math.sin(a) * v + (o.up || 0), g: o.g || 0, life: this.rnd(.4, o.life || 1), r: this.rnd(o.r0 || 2, o.r1 || 4), col: Array.isArray(col) ? col[i % col.length] : col, shape: o.shape || 'sq', spin: this.rnd(-6, 6) }); } },

  // ----- estilos de combate -----
  // corpo a corpo = corre até o alvo; longo alcance = atira de onde está; voador = paira no ar
  RANGED: new Set(['fada', 'sereia', 'kraken', 'hidra', 'fenix', 'dragao', 'anjo', 'salamandra', 'peixe', 'fagulha', 'aprendiz', 'tita', 'pirilampo', 'vagalume', 'gotinha', 'coruja']),
  FLY: new Set(['ns_gralha', 'ns_dragaoosseo', 'ns_mariposa', 'ns_dragaozinho', 'mr_gaivota', 'mr_pelicano', 'mr_mosquito', 'mr_garca', 'mr_libelula', 'mr_dragaorecife', 'mr_aguaviva', 'mr_lotus', 'ns_dragao', 'ns_corvo', 'ns_fantasma', 'ns_vampira', 'ns_gargula', 'morcego', 'fada', 'dragao', 'fenix', 'anjo', 'pirilampo', 'libelula', 'vagalume', 'coruja']),
  ranged(id) { const c = CARDS[id]; return c && (c.atq ? c.atq === 'longo' : this.RANGED.has(id)); },
  flies(id) { const c = CARDS[id]; return !!(c && (c.voa != null ? c.voa : this.FLY.has(id))); },
  prev: { me: [], opp: [] },
  snap(V) { const o = {}; ['me', 'opp'].forEach(sd => { const p = V.p[sd === 'me' ? Duel.me : 1 - Duel.me]; o[sd] = p.field.map(m => m ? m.id : null); }); this.cur = o; },
  keep() { this.prev = this.cur || this.prev; },
  idOf(V, e) { const m = V.p[e.p].field[e.s]; const sd = e.p === Duel.me ? 'me' : 'opp'; return m ? m.id : (this.prev[sd] || [])[e.s]; },
  hitDur(id) { return this.ranged(id) ? 480 : 520; },
  totDur(id) { return this.ranged(id) ? 1450 : 1300; },

  attack(side, i, tgSide, tg, id) {
    const c = CARDS[id], col = 'rgb(' + ELEM[c.el].glow + ')', from = this.slotPos(side, i);
    const to = tg != null ? this.slotPos(tgSide, tg) : this.dlPos(tgSide); if (!from || !to) return;
    const holo = Duel.slots[side][i].querySelector('.holo'), slot = Duel.slots[side][i];
    const hit = (delay, big) => setTimeout(() => {
      this.spark(to.x, to.y - 10, big ? 22 : 14, [col, '#fff'], { v0: 40, v1: 170, g: 120, life: .7, r0: 2, r1: 5 });
      this.ring(to.x, to.y - 10, col, 50, 380, .6);
      if (tg != null) { const th = Duel.slots[tgSide][tg].querySelector('.holo');
        if (th.dataset.aid) Anim.do(tgSide, tg, 'defender');
        else if (!th.dataset.aid) { th.classList.remove('flinch'); void th.offsetWidth; th.classList.add('flinch'); setTimeout(() => th.classList.remove('flinch'), 400); } }
    }, delay);
    if (this.ranged(id)) {
      // carrega, dispara o projétil e explode no alvo
      this.ring(from.x, from.y - 20, col, 40, 260, .7);
      for (let k = 0; k < 8; k++) setTimeout(() => this.add({ x: from.x + this.rnd(-18, 18), y: from.y - 20 + this.rnd(-18, 18), vx: (from.x - this.W / 2) * -.2, vy: -10, life: .25, r: 5, col, shape: 'orb' }), k * 16);
      const N = 16, el = c.el;
      for (let k = 0; k < N; k++) setTimeout(() => {
        const u = (k + 1) / N, px = from.x + (to.x - from.x) * u, py = from.y - 20 + (to.y - 10 - from.y + 20) * u - Math.sin(u * Math.PI) * (el === 'terra' ? 26 : 8);
        this.add({ x: px, y: py, vx: this.rnd(-10, 10), vy: this.rnd(-10, 10), life: .35, r: el === 'luz' ? 13 : 16, col, shape: 'orb', grow: -14 });
        this.add({ x: px, y: py, life: .15, r: 5, col: '#fff', shape: el === 'sombra' ? 'star' : 'sq', spin: 8 });
        if (el === 'fogo') this.add({ x: px, y: py, vy: -40, life: .5, r: 3, col: '#ffd35e' });
        if (el === 'agua') this.add({ x: px, y: py, vy: 20, g: 90, life: .5, r: 2, col: '#d8f4ff' });
      }, 150 + k * 18);
      hit(150 + N * 18, true);
      if (holo.dataset.aid) Anim.do(side, i, 'atacar', { ms: 72 });
      holo.classList.remove('recoil'); void holo.offsetWidth; holo.classList.add('recoil'); setTimeout(() => holo.classList.remove('recoil'), 400);
    } else {
      // corpo a corpo: corre até o alvo (voadores mergulham)
      const dx = to.x - from.x + (side === 'me' ? -14 : 14), dy = to.y - from.y;
      holo.style.setProperty('--dx', dx * .86 + 'px'); holo.style.setProperty('--dy', dy * .86 + 'px');
      slot.style.zIndex = 30; holo.classList.remove('appear', 'strike'); void holo.offsetWidth; holo.classList.add('strike');
      if (holo.dataset.aid) { Anim.do(side, i, 'correr', { loop: true }); setTimeout(() => Anim.do(side, i, 'atacar', { ms: 66 }), 150); }
      setTimeout(() => { holo.classList.remove('strike'); slot.style.zIndex = ''; }, 1250);
      // rastro de poeira/imagem residual durante a corrida
      for (let k = 0; k < 9; k++) setTimeout(() => this.add({ x: from.x + dx * .86 * (k / 9), y: from.y + dy * .86 * (k / 9) + 10, life: .4, r: 7, col: this.flies(id) ? col : '#b9a9d9', shape: 'orb', vy: -8 }), 60 + k * 30);
      hit(520, false);
    }
  },

  // ----- estados visuais: normal | furia (+ATK) | fortaleza (+DEF) | maxima (os dois) -----
  // quando existir arte própria, ela entra em img/anim/<animal>/<estado>/...; por enquanto aura de reserva
  estado(m) {
    const atk = (m.bonus || 0) > 0 || (m.eq && m.eq.atk > 0), def = m.eq && m.eq.def > 0;
    return atk && def ? 'maxima' : atk ? 'furia' : def ? 'fortaleza' : 'normal';
  },
  transforma(side, i, est) {
    const p = this.slotPos(side, i); if (!p || est === 'normal') return;
    const col = est === 'furia' ? '#ff4a3a' : est === 'fortaleza' ? '#5ec8ff' : '#d86aff';
    this.flash(col, 260); this.ring(p.x, p.y, col, p.w * 1.1, 600); this.ring(p.x, p.y, '#fff', p.w * .7, 420);
    this.pillar(p.x, p.y, col, 600, p.w * .7);
    this.spark(p.x, p.y - 10, 26, [col, '#fff'], { v0: 30, v1: 150, up: -60, g: 80, life: .9, r0: 2, r1: 5 });
    const th = Duel.slots[side][i].querySelector('.holo'); th.classList.remove('trans'); void th.offsetWidth; th.classList.add('trans'); setTimeout(() => th.classList.remove('trans'), 700);
  },

  // ----- carta descendo no campo: voa da mão, bate no chão e solta poeira -----
  slam(side, i, id) {
    const p = this.slotPos(side, i), f = document.getElementById('field'); if (!p || !f || !CARDS[id] || typeof mkCard !== 'function') return 0;
    const c = mkCard(id, { small: true }); c.classList.add('slamcard');
    const cw = 58, ch = 84; c.style.cssText += ';position:absolute;z-index:40;pointer-events:none;left:0;top:0;width:' + cw + 'px;height:' + ch + 'px;--cw:' + cw + 'px';
    f.append(c);
    const d = this.dlPos(side) || { x: this.W / 2, y: side === 'me' ? this.H : 0 };
    const sx = d.x - cw / 2, sy = d.y - ch / 2 - 10, ex = p.x - cw / 2, ey = p.y - ch / 2 + 6;
    // o disco do duelista acende e lança um feixe de luz até o campo
    this.ring(d.x, d.y - 10, '#8ad8ff', 46, 420, .9); this.ring(d.x, d.y - 10, '#fff', 24, 260, .9);
    const col = ['#8ad8ff', '#fff', '#b79cff'];
    for (let k = 0; k < 14; k++) setTimeout(() => { const u = k / 13;
      this.add({ x: d.x + (p.x - d.x) * u, y: d.y - 10 + (p.y - d.y + 10) * u - Math.sin(u * Math.PI) * 30, vx: this.rnd(-12, 12), vy: this.rnd(-12, 12), life: .35, r: 6 - u * 2, col: col[k % 3], shape: 'orb', grow: -10 }); }, k * 22);
    const T = 380, a = c.animate([
      { transform: `translate(${sx}px,${sy}px) scale(.35) rotate(${side === 'me' ? -20 : 20}deg)`, opacity: 0 },
      { transform: `translate(${sx + (ex - sx) * .45}px,${sy + (ey - sy) * .5 - 24}px) scale(1.25) rotate(${side === 'me' ? 10 : -10}deg)`, opacity: 1, offset: .45 },
      { transform: `translate(${ex}px,${ey}px) scale(.92) rotate(0deg)`, opacity: 1 }], { duration: T, easing: 'cubic-bezier(.4,0,.7,.7)', fill: 'forwards' });
    setTimeout(() => {
      this.ring(p.x, p.y + p.h * .12, '#ffe9a8', p.w * .8, 380, .8); this.ring(p.x, p.y + p.h * .12, '#fff', p.w * .45, 260, .9);
      this.spark(p.x, p.y + p.h * .15, 14, ['#d8c8a0', '#fff'], { v0: 30, v1: 120, g: 160, life: .5, r0: 2, r1: 4 });
      f.classList.remove('thud'); void f.offsetWidth; f.classList.add('thud'); setTimeout(() => f.classList.remove('thud'), 200);
      c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => c.remove();
    }, T);
    return T;
  },

  // ----- invocação -----
  summon(side, i, id) {
    const p = this.slotPos(side, i); if (!p) return; const c = ELEM[CARDS[id].el], col = 'rgb(' + c.glow + ')';
    this.ring(p.x, p.y, col, p.w * 1.1, 700); this.ring(p.x, p.y, '#fff', p.w * .7, 500);
    this.pillar(p.x, p.y, col, 800, p.w * .8);
    this.spark(p.x, p.y, 26, [col, '#fff'], { v0: 20, v1: 90, up: -140, g: 120, life: 1, hx: .6, sp: p.w * .3, r0: 2, r1: 4 });
    this.spark(p.x, p.y, 12, '#b9a9d9', { v0: 30, v1: 90, up: -10, g: 20, life: .9, hx: 1.4, r0: 4, r1: 7 });
    const lvl = CARDS[id].lv || 1; if (lvl >= 5) { this.flash(col, 320); const d = Duel.$.duel; d.classList.add('shake'); setTimeout(() => d.classList.remove('shake'), 300); }
  },

  // ----- magias -----
  spell(side, id) {
    const c = CARDS[id], fx = c.fx, dl = this.dlPos(side), opp = side === 'me' ? 'opp' : 'me', od = this.dlPos(opp), mine = this.rowPos(side), theirs = this.rowPos(opp);
    this.cast(side);
    const ring = (p, col, r) => { this.ring(p.x, p.y, col, r || 70, 700); this.ring(p.x, p.y, '#fff', (r || 70) * .6, 500); };
    ring(dl, '#ffd35e', 60);
    switch (fx) {
      case 'heal': for (let i = 0; i < 22; i++) this.add({ x: dl.x + this.rnd(-26, 26), y: dl.y + 10, vy: this.rnd(-80, -30), vx: this.rnd(-12, 12), life: 1.1, r: this.rnd(7, 11), col: '#7dff9a', shape: i % 2 ? 'star' : 'sq', spin: 3 }); ring(dl, '#7dff9a', 80); break;
      case 'burn': { this.beam(dl.x, dl.y, od.x, od.y, '#ff8a3d', 260, 9);
        const fb = { x: dl.x, y: dl.y }; for (let i = 0; i < 14; i++) setTimeout(() => this.add({ x: dl.x + (od.x - dl.x) * i / 14, y: dl.y + (od.y - dl.y) * i / 14, vy: -20, life: .5, r: 9, col: '#ff9a3a', shape: 'orb', grow: -10 }), i * 18);
        setTimeout(() => { this.flash('#ff7a2a', 280); this.spark(od.x, od.y, 36, ['#ff5a2a', '#ffd35e', '#fff'], { v0: 60, v1: 220, g: 160, life: .9, r0: 3, r1: 6 }); this.ring(od.x, od.y, '#ff7a2a', 90, 500); const d = Duel.$.duel; d.classList.add('bigshake'); setTimeout(() => d.classList.remove('bigshake'), 400); }, 280); break; }
      case 'buff': case 'equip': for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 * 2; this.add({ x: mine.x + Math.cos(a) * 34, y: mine.y - 10 + Math.sin(a) * 10, vy: -90 - i * 3, life: 1, r: this.rnd(3, 6), col: i % 2 ? '#ffd35e' : '#ffb86b', shape: 'star', spin: 4 }); } this.pillar(mine.x, mine.y, '#ffd35e', 700, 60); break;
      case 'kill': this.flash('#6a1b9a', 300); for (let k = 0; k < 4; k++) setTimeout(() => this.beam(theirs.x + this.rnd(-20, 20), theirs.y - 220, theirs.x + this.rnd(-14, 14), theirs.y, '#c58bff', 180, 5), k * 90);
        this.spark(theirs.x, theirs.y, 30, ['#9a4bff', '#1a0833', '#fff'], { v0: 40, v1: 180, g: 100, life: .9, r0: 3, r1: 6 }); break;
      case 'draw': for (let i = 0; i < 18; i++) this.add({ x: this.W * .9, y: this.H * .1 + i * 4, vx: -this.rnd(120, 200), vy: (this.H - 20 - this.H * .1) * .4 + this.rnd(-20, 20), life: .9, r: 4, col: '#8fd0ff', shape: 'orb', grow: -2 }); break;
      case 'sleep': for (let i = 0; i < 7; i++) this.add({ x: theirs.x + this.rnd(-40, 40), y: theirs.y - 20, vy: -35, vx: 10, life: 1.4, r: 12 + i * 2, col: '#b6a0ff', shape: 'txt', t: 'Z' }); ring(theirs, '#9a7cff', 90); break;
      case 'revive': this.pillar(mine.x, mine.y, '#ffffff', 900, 80); this.flash('#fff6c8', 400); this.spark(mine.x, mine.y, 30, ['#fff6c8', '#ffd35e'], { v0: 20, v1: 80, up: -150, g: 60, life: 1.2, sp: 30 }); break;
      case 'campo': { const col = c.cel === 'agua' ? '#5ec8ff' : '#ff7a3a'; for (let k = 0; k < 3; k++) setTimeout(() => this.ring(this.W / 2, this.H * .62, col, this.W * .62, 900, .3), k * 220); this.flash(col, 300);
        for (let i = 0; i < 30; i++) this.add({ x: this.rnd(0, this.W), y: this.H * this.rnd(.45, .95), vy: -this.rnd(30, 90), life: 1.3, r: this.rnd(2, 4), col, shape: c.cel === 'agua' ? 'orb' : 'sq' }); break; }
      default: ring(mine, '#b79cff', 80); this.spark(mine.x, mine.y, 20, ['#b79cff', '#fff'], { v1: 120, g: 30, life: .9 });
    }
  },

  // ----- armadilhas -----
  trap(side, slot, id) {
    const c = CARDS[id], fx = c.fx, fc = this.fzPos(side, slot) || this.dlPos(side), opp = side === 'me' ? 'opp' : 'me', atk = this.rowPos(opp), mine = this.rowPos(side);
    this.cast(side);
    const tmp = document.createElement('div'); tmp.className = 'fc flip big'; tmp.style.cssText = 'position:absolute;z-index:62;left:' + (fc.x - fc.w / 2) + 'px;top:' + (fc.y - fc.h / 2) + 'px;opacity:1';
    tmp.innerHTML = '<img alt="" style="width:100%;height:100%;object-fit:cover;image-rendering:pixelated;border-radius:3px;display:none">';
    tmp.firstChild.src = artSrc(id); document.getElementById('field').append(tmp);
    setTimeout(() => { tmp.firstChild.style.display = 'block'; tmp.style.background = '#1a1240'; }, 250); setTimeout(() => tmp.remove(), 900);
    this.ring(fc.x, fc.y, '#ff5d73', 60, 500); this.spark(fc.x, fc.y, 18, ['#ff5d73', '#fff'], { v1: 140, life: .7 }); this.flash('#ff2a4a', 220);
    setTimeout(() => {
      switch (fx) {
        case 'freeze': this.flash('#bfefff', 300); for (let i = 0; i < 22; i++) this.add({ x: atk.x + this.rnd(-34, 34), y: atk.y + this.rnd(-60, 10), vx: this.rnd(-30, 30), vy: this.rnd(-60, 20), g: 160, life: 1.1, r: this.rnd(4, 8), col: i % 3 ? '#bfefff' : '#fff', shape: 'shard', spin: 3 }); this.ring(atk.x, atk.y, '#8fe4ff', 80, 600); break;
        case 'reflect': this.flash('#e8f4ff', 260); this.ring(mine.x, mine.y - 20, '#e8f4ff', 60, 400, 1); setTimeout(() => { this.beam(mine.x, mine.y - 30, atk.x, atk.y - 30, '#fff', 300, 10); this.spark(atk.x, atk.y, 28, ['#fff', '#8fd0ff'], { v0: 60, v1: 200, g: 120, life: .8 }); const d = Duel.$.duel; d.classList.add('shake'); setTimeout(() => d.classList.remove('shake'), 300); }, 220); break;
        case 'destroy': this.beam(atk.x - 60, atk.y - 60, atk.x + 60, atk.y + 30, '#ff3a3a', 260, 8); this.beam(atk.x + 60, atk.y - 60, atk.x - 60, atk.y + 30, '#ff3a3a', 260, 8); this.spark(atk.x, atk.y, 30, ['#ff3a3a', '#fff'], { v0: 60, v1: 220, g: 140, life: .8 }); break;
        case 'thorns': for (let i = 0; i < 12; i++) this.add({ x: atk.x + this.rnd(-40, 40), y: atk.y + 18, vy: -this.rnd(90, 170), life: .5, r: 5, col: '#7dff9a', shape: 'shard' }); break;
        case 'negate': { this.ring(mine.x, mine.y - 30, '#7a9cff', 70, 600, 1); this.ring(mine.x, mine.y - 30, '#fff', 50, 450, 1); this.spark(mine.x, mine.y - 30, 24, ['#7a9cff', '#fff'], { v0: 40, v1: 170, life: .7, shape: 'shard', r0: 2, r1: 4 }); break; }
        default: this.ring(mine.x, mine.y, '#ffd35e', 90, 600); this.spark(mine.x, mine.y, 20, ['#ffd35e', '#fff'], { v1: 140, life: .8 });
      }
    }, 330);
  },
};

;

/* ===== temas.js ===== */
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

;

/* ===== duel.js ===== */
'use strict';
// ---------- Tela de duelo ----------
const Duel = {
  mode: null,            // 'ai' | 'host' | 'guest'
  me: 0, game: null, view: null, ai: null, opp: null,
  ui: { sel: null, mode: null, data: null, hint: '' },
  lastSeq: -1, token: 0, built: false, slots: { opp: [], me: [] }, $: {},
};

// ---------- som ----------
const NOTES = {
  summon: [[330, .08], [440, .08], [660, .14]], atk: [[200, .06], [120, .1]], hit: [[90, .12]], heal: [[520, .07], [780, .12]],
  spell: [[600, .06], [900, .06], [1200, .1]], click: [[500, .03]], win: [[523, .1], [659, .1], [784, .1], [1046, .25]],
  lose: [[300, .15], [220, .15], [150, .3]], trap: [[220, .05], [440, .05], [880, .06], [1320, .12]], draw: [[760, .03]],
  revive: [[392, .08], [523, .08], [659, .08], [784, .16]], destroy: [[320, .05], [200, .06], [110, .14]], set: [[300, .04], [240, .07]],
  crit: [[70, .2], [55, .2]], coin: [[988, .05], [1319, .16]],
};
const SMP = { atk: ['ataque-animal', 0.8], destroy: ['destruir-monstro', 0.8], trap: ['armadilha', 0.8], coin: ['moedas', 0.7], win: ['vitoria', 0.8], lose: ['derrota', 0.8], draw: ['carta-comprar', 0.6], set: ['carta-comprar', 0.55], summon: ['invocacao-magica', 0.85], spell: ['magia-ativar', 0.7], spelldark: ['magia-sombria', 0.8], heal: ['magia-cura', 0.7], revive: ['magia-cura', 0.75] };
function sfx(kind) {
  if (!Music.on) return;
  if (typeof Som !== 'undefined' && SMP[kind] && Som.play(SMP[kind][0], SMP[kind][1], 0.95 + Math.random() * 0.1)) return;
  try {
    const ac = getAC(); if (!ac) return;
    let t = ac.currentTime;
    (NOTES[kind] || []).forEach(([f, d]) => {
      const o = ac.createOscillator(), v = ac.createGain();
      o.type = kind === 'hit' || kind === 'atk' || kind === 'crit' || kind === 'destroy' ? 'sawtooth' : 'square'; o.frequency.value = f;
      v.gain.setValueAtTime(0.05, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + d); t += d * 0.9;
    });
  } catch (e) { /* sem som */ }
}

function later(ms, fn) { const tk = Duel.token; setTimeout(() => { if (tk === Duel.token) fn(); }, ms); }

const NEXT_UNLOCK = { ruby: ' O Dormitório Âmbar foi liberado!', sol: ' O Dormitório Safira foi liberado!', marina: ' O Dormitório Esmeralda foi liberado!', flora: ' A Arena foi destravada!' };

// ---------- montagem inicial ----------
Duel.init = function () {
  const $ = Duel.$;
  ['duel', 'opp-name', 'opp-lp', 'opp-lpf', 'opp-lpw', 'opp-deck', 'opp-hand', 'me-name', 'me-lp', 'me-lpf', 'me-lpw', 'me-deck',
    'opp-tz', 'me-tz', 'opp-gy', 'me-gy', 'gyview', 'gy-title', 'gy-list', 'gy-close', 'row-opp', 'row-me', 'turnlbl', 'logline', 'dock', 'hand', 'btn-end', 'btn-skill', 'btn-quit', 'banner', 'result', 'res-title', 'res-text', 'res-btn', 'field']
    .forEach(id => { $[id] = document.getElementById(id); });
  ['opp', 'me'].forEach(side => {
    for (let i = 0; i < 3; i++) {
      const s = h('div', 'slot', '<div class="zone"></div><div class="beam"></div><div class="cardwrap"></div><div class="holo"><img alt="" draggable="false"></div><div class="stat"></div>');
      s.onclick = () => Duel.onSlot(side, i);
      $['row-' + side].append(s);
      Duel.slots[side].push(s);
    }
  });
  $['btn-skill'].onclick = () => { const V = Duel.view; if (V && V.turn === Duel.me && V.winner == null) { sfx('click'); Duel.clear(); Duel.send({ t: 'skill' }); } };
  $['btn-end'].onclick = () => { if (Duel.view && Duel.view.turn === Duel.me && Duel.view.winner == null) { sfx('click'); Duel.clear(); Duel.send({ t: 'end' }); } };
  $['btn-quit'].onclick = () => Duel.quit();
  $['res-btn'].onclick = () => Duel.close();
  $['opp-gy'].onclick = () => Duel.showGY(1 - Duel.me);
  $['me-gy'].onclick = () => Duel.showGY(Duel.me);
  $['gy-close'].onclick = () => $.gyview.classList.add('hidden');
  Stage.init();
  Duel.built = true;
};

// ---------- início ----------
function openDuel(oppName) {
  Duel.token++;
  Duel.ui = { sel: null, mode: null, data: null, hint: '' };
  Duel.lastSeq = -1;
  Duel.opp = Object.assign(Duel.opp || {}, { name: oppName });
  Duel.$.result.classList.add('hidden'); Duel.$.gyview.classList.add('hidden');
  Duel.rewarded = false; Tut.reset();
  Music.play('duel');
  Duel.slots.opp.concat(Duel.slots.me).forEach(s => { s.dataset.k = ''; });
  showScreen('duel');
  Stage.setup((Duel.opp && Duel.opp.name === TOMAS.name) ? 'guarda' : (Duel.mode === 'ai' ? (Duel.npc && Duel.npc.id) : Duel.opp && Duel.opp.id));
  World.pause();
  Net.set({ st: 'duel' });
  Duel.render();
  const first = Duel.view.turn === Duel.me ? 'Você começa!' : Duel.view.names[Duel.view.turn] + ' começa!';
  Duel.banner('⚔ DUELO! ⚔<br><small>' + first + '</small>', 1600);
  sfx('spell');
}

Duel.startAI = function (npc) {
  Duel.mode = 'ai'; Duel.me = 0; Duel.npc = npc;
  const first = Math.random() < 0.5 ? 0 : 1;
  Duel.game = newGame([Game.name, npc.name], first, [Save.deck, { el: npc.el, tier: npc.tier || 1 }]);
  Duel.game.ask = [true, false];   // quem decide sobre armadilhas ao ser atacado
  const D = DIFFS[Save.diff];
  Duel.diff = Save.diff;
  Duel.game.p[0].sk = Save.skillOk();
  Duel.ai = { idx: 1, skill: Math.min(1, npc.skill + D.sk), style: npc.style || 'mix', ctx: { skip: new Set(), err: 0, style: npc.style || 'mix', smart: Save.diff >= 1 }, lastTn: 0 };
  Duel.game.p[1].lp += D.lp + ((npc.tier || 1) - 1) * 300;
  if (Save.diff >= 2 && Duel.game.p[1].deck.length) Duel.game.p[1].hand.push(Duel.game.p[1].deck.pop());
  Duel.opp = { id: null, name: npc.name };
  Duel.view = viewFor(Duel.game, 0);
  WXB = npc.scripted ? null : wxCalc();
  openDuel(npc.name);
  if (WXB) setTimeout(() => toast(WXB.msg), 700);
  Duel.afterAct(true);
};
// clima e hora do lugar dão +300 de ATK a um tipo de monstro (vale para os dois lados, não é vantagem elemental)
function wxCalc() {
  try {
    const h = Clima.hour(), k = Clima.kind, night = h >= 19 || h < 5, r = {}, msg = [];
    const out = World.map && Clima.outdoor(World.map);
    if (out && (k === 'rain' || k === 'storm')) { ['Aqua', 'Peixe', 'Serpente Marinha'].forEach(t => r[t] = 300); msg.push('🌧 Chuva: Aqua, Peixe e Serpente Marinha +300 ATK'); }
    else if (out && k === 'clear' && h >= 10 && h < 16) { r['Piro'] = 300; r['Planta'] = 300; msg.push('☀️ Sol forte: Piro e Planta +300 ATK'); }
    if (night) { ['Fada', 'Besta Alada', 'Inseto'].forEach(t => r[t] = (r[t] || 0) + 300); msg.push('🌙 Noite: Fada, Besta Alada e Inseto +300 ATK'); }
    return msg.length ? { r, msg: msg.join(' · ') } : null;
  } catch (e) { return null; }
}


// ---------- duelo do Portão (abertura da história): Tomás pega leve no começo e depois mostra a força ----------
const TOMAS = { id: 'guarda_tomas', name: 'Guarda Tomás', skill: 0.95, style: 'agro', tier: 5, scripted: true };
function deckTomas() {
  const d = [];
  const add = (id, n) => { for (let i = 0; i < n; i++) d.push(id); };
  add('lobo', 2); add('cavaleiro', 2); add('dragao', 2); add('fenix', 2); add('salamandra', 2); add('hidra', 1); add('guardiao', 1); add('tita', 1);
  add('gato', 2); add('urso', 2); add('sereia', 1); add('golem', 1);
  add('vassoura', 2); add('tonico', 2); add('faisca', 2); add('espelho', 1); add('lunar', 1); add('espinhos', 1); add('biblioteca', 1);
  return d.slice(0, 30);
}
Duel.startPortao = function (done) {
  Duel.mode = 'ai'; Duel.me = 0; Duel.npc = TOMAS; Duel.portao = done;
  const weak = autoDeck(starterCol());
  Duel.game = newGame([Game.name, TOMAS.name], 0, [weak, deckTomas()]);
  Duel.game.ask = [true, false];   // quem decide sobre armadilhas ao ser atacado
  Duel.diff = 0;
  Duel.ai = { idx: 1, skill: TOMAS.skill, style: 'agro', ctx: { skip: new Set(), err: 0, style: 'agro', smart: true, gentle: true }, lastTn: 0, turns: 0, gentleTurns: 2, seen: new Set() };
  Duel.game.p[1].lp += 0;
  Duel.opp = { id: null, name: TOMAS.name };
  Duel.view = viewFor(Duel.game, 0);
  openDuel(TOMAS.name);
  Duel.afterAct(true);
};

Duel.startHost = function (peer) {
  Duel.mode = 'host'; Duel.me = 0;
  Duel.game = newGame([Game.name, peer.name], Math.random() < 0.5 ? 0 : 1, [Save.deck, deckOk(peer.deck, null) ? peer.deck : null]);
  Duel.game.ask = [true, true];   // quem decide sobre armadilhas ao ser atacado
  Duel.opp = { id: peer.id, name: peer.name };
  Duel.view = viewFor(Duel.game, 0);
  openDuel(peer.name);
  Duel.pushState();
  clearInterval(Duel.hb);
  Duel.hb = setInterval(() => { if (Duel.mode === 'host') Duel.pushState(); }, 3000);
};

Duel.startGuest = function (peerId, peerName, view) {
  Duel.mode = 'guest'; Duel.me = 1; Duel.game = null;
  Duel.opp = { id: peerId, name: peerName };
  Duel.view = view; Duel.aid = 0;
  openDuel(peerName);
};

Duel.pushState = function () {
  if (Duel.mode !== 'host' || !Duel.game) return;
  Net.send(Duel.opp.id, 'state', { view: viewFor(Duel.game, 1) });
};

Duel.onState = function (view) {
  if (Duel.mode !== 'guest') return;
  Duel.view = view; Duel.render();
};

// ação vinda do convidado
Duel.onRemoteAct = function (d) {
  if (Duel.mode !== 'host' || !Duel.game) return;
  if (d.aid <= (Duel.lastAid || 0)) { Duel.pushState(); return; }
  Duel.lastAid = d.aid;
  const r = act(Duel.game, 1, d.a);
  if (r.err) { Net.send(Duel.opp.id, 'err', { m: r.err }); }
  Duel.afterAct();
};

Duel.onRemoteQuit = function () {
  if (!Duel.game || Duel.game.winner != null) return;
  endGame(Duel.game, 0, Duel.opp.name + ' desistiu do duelo.');
  Duel.afterAct();
};

// ---------- envio de ações ----------
Duel.send = function (a) {
  if (Duel.mode === 'guest') {
    const aid = ++Duel.aid;
    Net.send(Duel.opp.id, 'act', { a, aid });
    setTimeout(() => Net.send(Duel.opp.id, 'act', { a, aid }), 900);
    return;
  }
  const r = act(Duel.game, Duel.me, a);
  if (r.err) { toast(r.err); return; }
  Duel.afterAct();
};

Duel.afterAct = function (first) {
  const G = Duel.game;
  Duel.view = viewFor(G, Duel.me);
  if (Duel.mode === 'host') Duel.pushState();
  Duel.render();
  if (Duel.mode === 'ai' && G.winner == null && G.turn === Duel.ai.idx) Duel.aiSchedule(first ? 1500 : 1000);
};

Duel.aiSchedule = function (ms) {
  later(ms, () => {
    const G = Duel.game, A = Duel.ai;
    if (!G || G.winner != null || G.turn !== A.idx || G.pend) return;
    // Mestre: a IA compra uma carta extra no início de cada turno dela
    if (Duel.diff >= 2 && A.lastTn !== G.tn) { A.lastTn = G.tn; const P = G.p[A.idx]; if (P.deck.length && P.hand.length < 7) P.hand.push(P.deck.pop()); }
    if (A.gentleTurns && !A.seen.has(G.tn)) {
      A.seen.add(G.tn); A.turns++;
      if (A.turns > A.gentleTurns && A.ctx.gentle) {
        A.ctx.gentle = false; A.gentleTurns = 0;
        Duel.banner('😠 Tomás ficou sério!<br><small>Agora é pra valer</small>', 1900); sfx('crit');
      }
    }
    let a = aiNext(G, A.idx, A.skill, A.ctx) || { t: 'end' };
    const r = act(G, A.idx, a);
    if (r.err) {
      A.ctx.err++;
      if (a.t === 'attack') A.ctx.skip.add(a.s);
      if (A.ctx.err > 4 || a.t !== 'attack') { act(G, A.idx, { t: 'end' }); a = { t: 'end' }; }
    }
    if (a.t === 'end') { A.ctx = { skip: new Set(), err: 0, style: A.style, smart: Duel.diff >= 1 || !!Duel.portao, gentle: A.ctx.gentle }; }
    Duel.afterAct();
  });
};

Duel.quit = function () {
  const V = Duel.view;
  if (!V) return;
  if (V.winner != null) { Duel.close(); return; }
  World.locked = false;
  const box = document.getElementById('dlg');
  box.innerHTML = '';
  box.append(h('div', 'dtitle', 'Desistir?'), h('div', 'dtext', 'Você perde o duelo e volta para o dormitório.'));
  const row = h('div', 'dbtn');
  const y = h('button', 'btn red', 'Desistir'), n = h('button', 'btn alt', 'Continuar');
  y.onclick = () => {
    box.classList.add('hidden');
    if (Duel.mode === 'host') { endGame(Duel.game, 1, Game.name + ' desistiu.'); Duel.pushState(); }
    else if (Duel.mode === 'guest') Net.send(Duel.opp.id, 'quit', {});
    Duel.close();
  };
  n.onclick = () => box.classList.add('hidden');
  row.append(y, n); box.append(row); box.classList.remove('hidden');
};

Duel.close = function () {
  const pt = Duel.portao, pw = Duel.view && Duel.view.winner === Duel.me; Duel.portao = null;
  Duel.token++;
  clearInterval(Duel.hb);
  Duel.mode = null; Duel.game = null; Duel.view = null;
  Net.set({ st: 'walk' });
  Music.play('camp');
  showScreen('world');
  World.locked = false;
  World.resume();
  if (pt) setTimeout(() => pt(pw), 250);
};

// ---------- interação ----------
Duel.clear = function () { Duel.ui = { sel: null, mode: null, data: null, hint: '' }; };

Duel.onHand = function (i) {
  sfx('click');
  Duel.ui = { sel: { k: 'hand', i }, mode: null, data: null, hint: '' };
  Duel.render();
};

Duel.onSlot = function (side, i) {
  const V = Duel.view; if (!V) return;
  const u = Duel.ui, mine = V.turn === Duel.me && V.winner == null;
  const m = V.p[side === 'me' ? Duel.me : 1 - Duel.me].field[i];
  if (mine && u.mode === 'atk' && side === 'opp' && m) { const s = u.data.s; Duel.clear(); Duel.send({ t: 'attack', s, tg: i }); return; }
  if (mine && u.mode === 'kill' && side === 'opp' && m) { const h0 = u.data.h; Duel.clear(); Duel.send({ t: 'spell', h: h0, tg: i }); return; }
  if (mine && u.mode === 'buff' && side === 'me' && m) { const h0 = u.data.h; Duel.clear(); Duel.send({ t: 'spell', h: h0, tg: i }); return; }
  if (mine && u.mode === 'trib' && side === 'me' && m) {
    const tr = u.data.tr, k = tr.indexOf(i);
    if (k >= 0) tr.splice(k, 1); else tr.push(i);
    if (tr.length === u.data.need) { const d = u.data; Duel.clear(); Duel.send({ t: 'summon', h: d.h, tr: d.tr, def: d.def }); return; }
    Duel.render(); return;
  }
  sfx('click');
  if (m) Duel.ui = { sel: { k: 'field', side, i }, mode: null, data: null, hint: '' };
  else Duel.clear();
  Duel.render();
};

function canAtkNow(V, m) { return V.turn === Duel.me && V.winner == null && m && m.pos === 'A' && !m.fresh && !m.att && V.tn > 1; }

// ajusta a arena para que os círculos mágicos fiquem sob os monstros do meio
function fitArena() {
  return; // palco lateral: fundo próprio (Stage)
  const f = Duel.$.field, a = Duel.slots.opp[1], b = Duel.slots.me[1]; if (!f || !a || !b) return;
  const fr = f.getBoundingClientRect(); if (!fr.height) return;
  const zy = el => { const r = el.querySelector('.zone').getBoundingClientRect(); return r.top + r.height / 2 - fr.top; };
  const y1 = zy(a), y2 = zy(b), H = (y2 - y1) / 0.273, W = H * 0.75;
  f.style.backgroundSize = '100% 100%, ' + W + 'px ' + H + 'px';
  f.style.backgroundPosition = '0 0, ' + (fr.width / 2 - 0.49 * W) + 'px ' + (y1 - 0.384 * H) + 'px';
}
addEventListener('resize', () => { if (Duel.built) fitArena(); });

// ---------- renderização ----------
Duel.render = function () {
  const V = Duel.view, $ = Duel.$; if (!V) return;
  const me = Duel.me, op = 1 - me, P = V.p[me], O = V.p[op];
  const mine = V.turn === me && V.winner == null;

  $['opp-name'].textContent = V.names[op];
  $['me-name'].textContent = V.names[me];
  [['opp', O], ['me', P]].forEach(([k, p]) => {
    $[k + '-lp'].textContent = p.lp;
    $[k + '-lpf'].style.width = Math.min(100, p.lp / LP0 * 100) + '%';
    $[k + '-deck'].textContent = '📚 ' + p.deckN;
  });
  $['opp-hand'].innerHTML = O.hand.map(() => '<i class="back"></i>').join('');
  $['opp-gy'].textContent = 'GY ' + O.gy.length; $['me-gy'].textContent = 'GY ' + P.gy.length;
  Duel.renderTraps('opp', O.trap); Duel.renderTraps('me', P.trap);

  Stage.keep(); Stage.snap(V); Stage.sync(V);
  Duel.slots.opp.forEach((s, i) => Duel.updateSlot('opp', i, O.field[i]));
  Duel.slots.me.forEach((s, i) => Duel.updateSlot('me', i, P.field[i]));
  fitArena();
  Stage.fz('opp', O.trap); Stage.fz('me', P.trap);
  if (Stage.W !== Duel.$.field.clientWidth || Stage.H !== Duel.$.field.clientHeight) Stage.resize();

  const hnd = $.hand; hnd.innerHTML = '';
  P.hand.forEach((id, i) => {
    const c = mkCard(id, { small: true });
    if (Duel.ui.sel && Duel.ui.sel.k === 'hand' && Duel.ui.sel.i === i) c.classList.add('sel');
    c.onclick = () => Duel.onHand(i);
    hnd.append(c);
  });

  $.turnlbl.textContent = V.winner != null ? 'FIM' : (mine ? 'SEU TURNO' : 'TURNO DE ' + V.names[V.turn].toUpperCase()) + ' · T' + V.tn + (V.campo ? ' · ' + CARDS[V.campo.id].nome : '');
  $.turnlbl.className = mine ? 'me' : '';
  $.logline.textContent = V.log.length ? V.log[V.log.length - 1] : '';
  $['btn-end'].disabled = !mine;
  { const mp = V.p[Duel.me], sk = SKILLS[mp.sk]; $['btn-skill'].classList.toggle('hidden', !sk);
    if (sk) { $['btn-skill'].textContent = mp.skUsed ? 'Habilidade usada' : sk.nome; $['btn-skill'].disabled = !mine || !!mp.skUsed; $['btn-skill'].title = sk.desc; } }
  $['duel'].classList.toggle('myturn', mine);

  Duel.renderDock();

  if (Duel.lastSeq >= 0 && V.seq > Duel.lastSeq) { Duel.playEvents(V); Tut.events(V); }
  Duel.lastSeq = V.seq;
  Duel.askTrap(V);
  Tut.check(V);

  if (V.winner != null && $.result.classList.contains('hidden')) {
    const win = V.winner === me;
    later(1500, () => {
      $['res-title'].textContent = win ? 'VENCEU!' : 'PERDEU';
      $['res-title'].className = win ? 'win' : 'lose';
      let extra = '';
      if (!Duel.rewarded) {
        Duel.rewarded = true;
        let coins = win ? 40 : 10;
        if (Duel.portao) { coins = 0; extra = win ? ' Você derrubou o guarda!' : ' Você lutou até o fim.'; }
        else if (Duel.mode === 'ai' && Duel.npc) {
          const first = !Save.won[Duel.npc.id];
          coins = win ? Math.round((Math.round(30 + Duel.npc.skill * 50) + (first ? 80 : 0)) * DIFFS[Duel.diff || 0].coin * (1 + ((Duel.npc.tier || 1) - 1) * 0.25)) : 10;
          Life.afterDuel(Duel.npc.id, win, Duel.view && Duel.view.p && Duel.view.p[0].lp, Duel.npc.tier || 1);
          if (win) {
            Save.win(Duel.npc.id);
            extra = ' ' + (Duel.npc.win || '') + (first && LEADERS.includes(Duel.npc.id) ? ' Prova de promoção vencida! ' + Life.promoStatus() : '');
          }
        }
        if (coins) { Save.addCoins(coins); extra += ' +' + coins + ' moedas.'; }
      }
      $['res-text'].textContent = (V.why || '') + extra;
      $.result.classList.remove('hidden');
      sfx(win ? 'win' : 'lose');
    });
  }
};

Duel.updateSlot = function (side, i, m) {
  const V = Duel.view, u = Duel.ui, s = Duel.slots[side][i];
  let cls = 'slot';
  if (m) cls += ' occ' + (m.pos === 'D' ? ' def' : '');
  const sel = side === 'me' && u.sel && u.sel.k === 'field' && u.sel.side === 'me' && u.sel.i === i;
  const osel = side === 'opp' && u.sel && u.sel.k === 'field' && u.sel.side === 'opp' && u.sel.i === i;
  const tgt = m && ((u.mode === 'atk' || u.mode === 'kill') && side === 'opp' || (u.mode === 'trib' || u.mode === 'buff') && side === 'me');
  const picked = m && u.mode === 'trib' && side === 'me' && u.data.tr.includes(i);
  const ready = side === 'me' && canAtkNow(V, m) && !u.mode;
  if (sel || osel) cls += ' sel';
  if (tgt) cls += ' tgt';
  if (picked) cls += ' picked';
  if (ready) cls += ' ready';
  const key = cls + '|' + (m ? m.id + m.pos + (m.bonus || 0) + (m.eq ? m.eq.atk + '/' + m.eq.def : '') + '|' + eatk(m) + '/' + edef(m) : '');   // os valores finais entram na chave: carta de campo e clima também redesenham
  if (s.dataset.k === key) return;
  s.dataset.k = key;
  s.className = cls;
  const wrap = s.querySelector('.cardwrap'), holo = s.querySelector('.holo'), beam = s.querySelector('.beam');
  wrap.innerHTML = '';
  if (m) {
    const c = CARDS[m.id];
    wrap.append(mkCard(m.id, { m }));
    s.style.setProperty('--glow', ELEM[c.el].glow);
    const hi = holo.querySelector('img');
    if (hi.dataset.id !== m.id) { hi.dataset.id = m.id; hi.src = artSrc(m.id); }
    holo.style.display = ''; beam.style.display = '';
    holo.classList.toggle('def', m.pos === 'D'); holo.classList.toggle('fly', Stage.flies(m.id));
    const est = Stage.estado(m), antes = holo.dataset.est || 'normal'; holo.dataset.est = est; s.dataset.last = est;
    if (!Anim.sync(holo, m.id, est)) { Anim.stop(holo); const sp = holo.querySelector('.spr'); if (sp) sp.remove(); hi.style.display = ''; delete holo.dataset.aid; }
    if (est !== antes && s.dataset.vis) Stage.transforma(side, i, est); s.dataset.vis = '1';
    s.querySelector('.stat').innerHTML = '<b class="a' + (eatk(m) > c.atk ? ' up' : '') + '">' + eatk(m) + '</b>/<i>' + edef(m) + '</i>' + (m.pos === 'D' ? '<u>DEF</u>' : '');
  } else {
    holo.style.display = 'none'; beam.style.display = 'none'; s.querySelector('.stat').innerHTML = ''; holo.dataset.est = 'normal'; s.dataset.vis = ''; Anim.stop(holo); delete holo.dataset.aid;
    holo.classList.remove('appear', 'lunge-up', 'lunge-down', 'dissolve');
  }
};

Duel.renderDock = function () {
  const V = Duel.view, u = Duel.ui, d = Duel.$.dock;
  d.innerHTML = '';
  const info = h('div', 'dinfo'), btns = h('div', 'dbtns');
  d.append(info, btns);
  const me = Duel.me, mine = V.turn === me && V.winner == null;
  const btn = (label, fn, cls) => { const b = h('button', 'btn sm ' + (cls || ''), label); b.onclick = () => { sfx('click'); fn(); }; btns.append(b); return b; };

  if (u.mode) {
    info.innerHTML = `<div class="dt">${u.hint}</div>`;
    btn('Cancelar', () => { Duel.clear(); Duel.render(); }, 'alt');
    return;
  }
  if (!u.sel) {
    info.innerHTML = V.winner != null ? '<div class="dt">Duelo encerrado</div>'
      : mine ? ''
        : `<div class="dd">Aguardando ${V.names[V.turn]}...</div>`;
    return;
  }
  const P = V.p[me];
  if (u.sel.k === 'trap') {
    const t = P.trap[u.sel.i];
    if (!t || t.hidden) { Duel.clear(); return; }
    info.innerHTML = cardInfoHTML(CARDS[t.id]) + '<div class="dm">Ativa sozinha quando o oponente atacar.</div>';
    return;
  }
  if (u.sel.k === 'hand') {
    const id = P.hand[u.sel.i];
    if (!id) { Duel.clear(); return; }
    const c = CARDS[id];
    info.innerHTML = cardInfoHTML(c);
    if (!mine) return;
    if (c.type === 'M') {
      const need = needTrib(c), have = P.field.filter(Boolean).length;
      if (V.summoned) { info.innerHTML += '<div class="warn">Você já invocou neste turno.</div>'; return; }
      if (have < need) { info.innerHTML += `<div class="warn">Precisa de ${need} monstro(s) seu(s) para sacrificar.</div>`; return; }
      if (need === 0 && have >= 3) { info.innerHTML += '<div class="warn">Campo cheio.</div>'; return; }
      const go = def => {
        const h0 = u.sel.i;
        if (need === 0) { Duel.clear(); Duel.send({ t: 'summon', h: h0, tr: [], def }); }
        else { Duel.ui = { sel: null, mode: 'trib', data: { h: h0, def, tr: [], need }, hint: `Toque em ${need} monstro(s) seu(s) para sacrificar` }; Duel.render(); }
      };
      btn('Invocar ATK', () => go(false));
      btn('Invocar DEF', () => go(true), 'alt');
    } else if (c.type === 'T') {
      if (P.trap.every(Boolean)) { info.innerHTML += '<div class="warn">As 3 zonas de armadilha estão cheias.</div>'; return; }
      btn('Colocar', () => { const h0 = u.sel.i; Duel.clear(); Duel.send({ t: 'set', h: h0 }); });
    } else {
      btn('Usar', () => {
        const h0 = u.sel.i;
        if (c.alvo === 'own') {
          if (!P.field.some(Boolean)) { toast('Você não tem monstros.'); return; }
          Duel.ui = { sel: null, mode: 'buff', data: { h: h0 }, hint: 'Toque no monstro seu que receberá o bônus' }; Duel.render();
        } else if (c.alvo === 'opp') {
          if (!V.p[1 - me].field.some(Boolean)) { toast('O oponente não tem monstros.'); return; }
          Duel.ui = { sel: null, mode: 'kill', data: { h: h0 }, hint: 'Toque no monstro inimigo que será destruído' }; Duel.render();
        } else { Duel.clear(); Duel.send({ t: 'spell', h: h0 }); }
      });
    }
    return;
  }
  // carta em campo
  const side = u.sel.side, p = V.p[side === 'me' ? me : 1 - me], m = p.field[u.sel.i];
  if (!m) { Duel.clear(); return; }
  info.innerHTML = cardInfoHTML(CARDS[m.id], m) + `<div class="dm">${m.pos === 'A' ? 'Posição de ataque' : 'Posição de defesa'}</div>`;
  if (side !== 'me' || !mine) return;
  const i = u.sel.i;
  if (canAtkNow(V, m)) {
    btn('Atacar', () => {
      if (!V.p[1 - me].field.some(Boolean)) { Duel.clear(); Duel.send({ t: 'attack', s: i, tg: null }); }
      else { Duel.ui = { sel: null, mode: 'atk', data: { s: i }, hint: 'Toque no monstro inimigo que será atacado' }; Duel.render(); }
    });
  } else if (V.tn === 1) info.innerHTML += '<div class="warn">Ninguém ataca no primeiro turno.</div>';
  else if (m.fresh) info.innerHTML += '<div class="warn">Recém-invocado: ainda não age.</div>';
  if (!m.fresh && !m.att) btn(m.pos === 'A' ? 'Defesa' : 'Ataque', () => { Duel.clear(); Duel.send({ t: 'pos', s: i }); }, 'alt');
};

// ---------- armadilhas e cemitério ----------
Duel.renderTraps = function (side, traps) {
  const box = Duel.$[side + '-tz'];
  const key = traps.map(t => t ? (t.id || 'x') : '-').join(',') + (Duel.ui.sel && Duel.ui.sel.k === 'trap' ? Duel.ui.sel.i : '');
  if (box.dataset.k === key + side) return;
  box.dataset.k = key + side; box.innerHTML = '';
  traps.forEach((t, i) => {
    const c = h('div', 'tc' + (t ? ' on' : ''));
    if (t && t.id && side === 'me') {
      const im = artImg(t.id); c.append(im);
      if (Duel.ui.sel && Duel.ui.sel.k === 'trap' && Duel.ui.sel.i === i) c.classList.add('sel');
      c.onclick = () => { sfx('click'); Duel.ui = { sel: { k: 'trap', i }, mode: null, data: null, hint: '' }; Duel.render(); };
    }
    box.append(c);
  });
};

Duel.showGY = function (who) {
  const V = Duel.view; if (!V) return;
  const gy = V.p[who].gy, $ = Duel.$;
  $['gy-title'].textContent = 'Cemitério de ' + V.names[who] + ' (' + gy.length + ')';
  const list = $['gy-list']; list.innerHTML = '';
  if (!gy.length) list.append(h('div', 'dd', 'Vazio por enquanto.'));
  gy.slice().reverse().forEach(id => { const c = mkCard(id, { small: true }); c.onclick = () => toast(CARDS[id].nome + ': ' + CARDS[id].desc); list.append(c); });
  $.gyview.classList.remove('hidden'); sfx('click');
};

// ---------- efeitos ----------
Duel.banner = function (html, ms) {
  const b = Duel.$.banner;
  b.innerHTML = html; b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  later(ms || 1200, () => b.classList.add('hidden'));
};

function strike(side, i, tgSide, tg) {
  const s = Duel.slots[side][i]; if (!s) return;
  const el = s.querySelector('.holo'), a = s.getBoundingClientRect();
  let dx = 0, dy = 0;
  const ts = tg != null ? Duel.slots[tgSide][tg] : null;
  if (ts) { const b = ts.getBoundingClientRect(); dx = b.left - a.left; dy = b.top - a.top + (side === 'me' ? 22 : -22); }
  else { const f = Duel.$.field.getBoundingClientRect(); dx = 0; dy = (side === 'me' ? f.top + 10 : f.bottom - 30) - a.top; }
  el.style.setProperty('--dx', dx + 'px'); el.style.setProperty('--dy', dy + 'px');
  s.style.zIndex = 30;
  el.classList.remove('appear', 'strike'); void el.offsetWidth; el.classList.add('strike');
  setTimeout(() => { el.classList.remove('strike'); s.style.zIndex = ''; }, 900);
}

function holoFx(side, i, cls) {
  const s = Duel.slots[side][i]; if (!s) return;
  const el = s.querySelector('.holo');
  el.classList.remove('appear', 'lunge-up', 'lunge-down');
  void el.offsetWidth; el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 800);
}

function ghost(side, i, id, pos, delay) {
  const s = Duel.slots[side][i]; if (!s || !id) return;
  if (Anim.has(id)) {
    s.style.setProperty('--glow', ELEM[CARDS[id].el].glow);
    Anim.morte(side, i, id, s.dataset.last, delay);
    const flash = h('div', 'flash'); s.append(flash); setTimeout(() => flash.remove(), delay + 1000);
    return;
  }
  const g = h('div', 'holo ghost' + (pos === 'D' ? ' def' : ''), '<img alt="" draggable="false">');
  g.querySelector('img').src = artSrc(id);
  s.style.setProperty('--glow', ELEM[CARDS[id].el].glow);
  s.append(g);
  setTimeout(() => g.classList.add('dissolve'), delay + 250);
  setTimeout(() => g.remove(), delay + 1000);
  const flash = h('div', 'flash'); s.append(flash); setTimeout(() => flash.remove(), delay + 1000);
}

function floatTxt(side, txt, col) {
  const w = Duel.$[side + '-lpw']; if (!w) return;
  const f = h('div', 'float', txt); f.style.color = col;
  w.append(f); setTimeout(() => f.remove(), 1200);
}

function slash(side, i) {
  const s = Duel.slots[side][i]; if (!s) return;
  const el = h('div', 'slash'); s.append(el); setTimeout(() => el.remove(), 500);
}
function lpFx(side, cls) {
  const w = Duel.$[side + '-lpw']; if (!w) return;
  w.classList.remove('hurt', 'healed'); void w.offsetWidth; w.classList.add(cls);
  setTimeout(() => w.classList.remove(cls), 700);
}
function popChip(side, i) {
  const c = Duel.$[side + '-tz'].children[i]; if (!c) return;
  c.classList.add('pop'); setTimeout(() => c.classList.remove('pop'), 600);
}

Duel.playEvents = function (V) {
  const side = p => p === Duel.me ? 'me' : 'opp';
  let t = 0;
  (V.ev || []).forEach(e => {
    const sd = side(e.p);
    switch (e.k) {
      case 'summon': { const hl = Duel.slots[sd][e.s] && Duel.slots[sd][e.s].querySelector('.holo'); if (hl) { hl.style.visibility = 'hidden'; setTimeout(() => { hl.style.visibility = ''; }, t + (Stage.hasAnim && Stage.hasAnim(sd) ? 720 : 400) + 60); } }
        later(t, () => { const f0 = V.p[e.p].field[e.s]; if (f0 && Stage.slam) Stage.slam(sd, e.s, f0.id); }); t += (Stage.hasAnim && Stage.hasAnim(sd) ? 720 : 400); later(t, () => { const f = V.p[e.p].field[e.s]; if (f && CARDS[f.id].inv && Anim.do(sd, e.s, 'invocar', { ms: 105 })) { /* animação própria de invocação */ } else holoFx(sd, e.s, 'appear'); sfx('summon'); if (f) Stage.summon(sd, e.s, f.id); }); t += 350; break;
      case 'atk': {
        const tgSide = sd === 'me' ? 'opp' : 'me';
        const aid = Stage.idOf(V, e);
        later(t, () => { if (aid) Stage.attack(sd, e.s, tgSide, e.tg, aid); else strike(sd, e.s, tgSide, e.tg); sfx('atk'); });
        if (e.tg != null && !e.blocked) later(t + (aid ? Stage.hitDur(aid) : 330), () => slash(tgSide, e.tg));
        t += aid ? Stage.totDur(aid) : 650; break;
      }
      case 'destroy': later(t, () => { sfx('destroy'); Stage.cheer(); }); ghost(sd, e.s, e.id, e.pos, t); t += 250; break;
      case 'dmg': later(t, () => {
        floatTxt(sd, '-' + e.n, '#ff5d73'); lpFx(sd, 'hurt');
        const d = Duel.$.duel, big = e.n >= 1500;
        d.classList.add(big ? 'bigshake' : 'shake'); setTimeout(() => d.classList.remove('shake', 'bigshake'), big ? 500 : 300);
        sfx(big ? 'crit' : 'hit'); if (big) Stage.cheer();
      }); t += 150; break;
      case 'heal': later(t, () => { floatTxt(sd, '+' + e.n, '#7dff9a'); lpFx(sd, 'healed'); sfx('heal'); }); t += 150; break;
      case 'spell': later(t, () => { if (Stage.act) Stage.act(sd, 1, 45); Duel.banner('<img class="bi" src="' + artSrc(e.id) + '" alt=""><br>' + CARDS[e.id].nome, 1000); sfx(CARDS[e.id].fx === 'revive' ? 'revive' : CARDS[e.id].fx === 'heal' ? 'heal' : CARDS[e.id].el === 'sombra' ? 'spelldark' : 'spell'); Stage.spell(sd, e.id); }); t += 900; break;
      case 'set': later(t, () => { popChip(sd, e.s); sfx('set'); }); t += 200; break;
      case 'trap': later(t, () => {
        if (Stage.act) Stage.act(sd, 1, 45);
        popChip(sd, e.s);
        Duel.banner('<small>ARMADILHA!</small><br><img class="bi" src="' + artSrc(e.id) + '" alt=""><br>' + CARDS[e.id].nome, 1100);
        Duel.$.duel.classList.add('trapflash'); setTimeout(() => Duel.$.duel.classList.remove('trapflash'), 600);
        sfx('trap'); Stage.trap(sd, e.s, e.id);
      }); t += 1000; break;
      case 'draw': if (e.p === Duel.me) later(t, () => sfx('draw')); t += 60; break;
      case 'turn': if (V.tn > 1) later(Math.max(0, t), () => Duel.banner(e.p === Duel.me ? 'SEU TURNO' : 'TURNO DE ' + V.names[e.p].toUpperCase(), 900)); break;
    }
  });
};


// ---------- pergunta de armadilha: o oponente declarou um ataque e você tem armadilhas viradas ----------
Duel.askTrap = function (V) {
  let el = document.getElementById('trapask');
  const P = V.pend;
  if (!P || P.who !== Duel.me || V.winner != null) { if (el) el.remove(); return; }
  const key = V.seq + ':' + P.s;
  if (el && el.dataset.k === key) return;
  if (el) el.remove();
  const att = V.p[P.att].field[P.s]; if (!att) return;
  const C = CARDS[att.id];
  el = document.createElement('div'); el.id = 'trapask'; el.dataset.k = key;
  const mine = V.p[Duel.me].trap;
  const btns = mine.map((t, z) => t && t.id ? `<button class="tbtn" data-z="${z}">⚡ ${CARDS[t.id].nome}</button>` : '').join('');
  el.innerHTML = `<div class="tt">⚔️ ${C.nome} vai atacar!</div><div class="tb">ATK ${eatk(att)}${P.tg == null ? ' · ataque direto' : ''}. Quer ativar uma armadilha?</div>${btns}<button class="tbtn alt" data-z="">Deixar passar</button>`;
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    sfx('click'); el.remove();
    Duel.send({ t: 'trapans', z: b.dataset.z === '' ? null : +b.dataset.z });
  };
  document.getElementById('duel').append(el);
};

;

/* ===== tutorial.js ===== */
'use strict';
// ---------- Tutorial e missões do duelo ----------
// 1) Na primeira vez, páginas explicam vida, ATK/DEF, posições e o turno.
// 2) Depois, dicas curtas aparecem NA HORA em que servem (uma vez cada): invocar, sacrificar, magia, armadilha, atacar.
// 3) Missões (botão "?") dão moedas uma vez cada. Tudo fica salvo em Save.seen.tut.
const Tut = {
  MOEDAS: 20,
  MISSOES: [
    { id: 'invocar',   nome: 'Invocar um monstro',               how: 'Toque num monstro da mão e escolha Invocar ATK ou DEF.' },
    { id: 'atacar',    nome: 'Atacar com um monstro',            how: 'A partir do 2º turno: toque no seu monstro, em Atacar, e no alvo.' },
    { id: 'sacrificar', nome: 'Sacrificar para invocar um forte', how: 'Monstro nível 5 ou 6 pede 1 sacrifício; nível 7 ou mais pede 2.' },
    { id: 'magia',     nome: 'Usar uma carta mágica',            how: 'Toque na magia da mão e escolha Usar.' },
    { id: 'armadilha', nome: 'Colocar uma armadilha',            how: 'Toque na armadilha da mão e escolha Colocar.' },
    { id: 'ativar',    nome: 'Ver uma armadilha ativar',         how: 'Ela ativa sozinha quando alguém ataca. Pode ser a sua ou a do oponente.' },
  ],
  cur: null, modal: null,

  st() {
    const s = Save.seen || (Save.seen = {});
    if (!s.tut) s.tut = { intro: 0, tips: {}, done: {} };
    return s.tut;
  },
  pend() { const T = this.st(); return this.MISSOES.filter(m => !T.done[m.id]).length; },

  // ----- construção da interface -----
  init() {
    const b = document.getElementById('btn-duelhelp'); if (b) b.onclick = () => { sfx('click'); this.panel(); };
    this.badge();
  },
  badge() { const b = document.getElementById('btn-duelhelp'); if (!b) return; const n = this.pend(); if (n) b.dataset.n = n; else delete b.dataset.n; },
  reset() {
    this.hide(); this.closeModal();
  },

  // ----- balão de dica (no topo do campo, sem tapar a sua mão nem seus monstros) -----
  tip(t) {
    this.hide();
    const T = this.st(); T.tips[t.id] = 1; Save.store();
    const f = document.getElementById('field'); if (!f) return;
    const box = h('div', 'coach');
    box.append(h('div', 'ct', t.titulo), h('div', 'cx', t.texto(Duel.view)));
    const ok = h('button', 'btn sm', 'Entendi'); ok.onclick = () => { sfx('click'); this.hide(); };
    box.append(ok); f.append(box);
    this.cur = t; this.box = box; sfx('click');
    if (t.mark) t.mark();
  },
  hide() {
    if (this.box) this.box.remove(); this.box = null; this.cur = null;
    document.querySelectorAll('.tutp').forEach(e => e.classList.remove('tutp'));
  },
  pulse(els) { document.querySelectorAll('.tutp').forEach(e => e.classList.remove('tutp')); els.forEach(e => e && e.classList.add('tutp')); },
  handEls(V, fn) { const P = V.p[Duel.me], kids = [...document.querySelectorAll('#hand > *')]; return kids.filter((_, i) => P.hand[i] && fn(CARDS[P.hand[i]])); },

  // ----- as dicas: id, quando valem, título, texto -----
  TIPS: [
    { id: 'invocar', titulo: 'INVOCAR UM MONSTRO',
      quando: (V, P) => !V.summoned && P.field.filter(Boolean).length < 3 && P.hand.some(id => CARDS[id].type === 'M' && needTrib(CARDS[id]) === 0),
      texto: () => 'Toque num monstro da sua mão e escolha <b>Invocar ATK</b> (ele ataca) ou <b>Invocar DEF</b> (ele protege). Níveis 1 a 4 entram sem sacrifício. Só <b>1 invocação por turno</b>.',
      mark() { Tut.pulse(Tut.handEls(Duel.view, c => c.type === 'M' && needTrib(c) === 0)); } },
    { id: 'armadilha', titulo: 'CARTA ARMADILHA',
      quando: (V, P) => P.trap.some(z => !z) && P.hand.some(id => CARDS[id].type === 'T'),
      texto: () => 'Toque na armadilha e escolha <b>Colocar</b>. Ela fica <b>virada para baixo</b> (o oponente não vê) em uma das 3 zonas e <b>ativa sozinha quando o oponente atacar</b>. Depois de usada, ela some.',
      mark() { Tut.pulse(Tut.handEls(Duel.view, c => c.type === 'T')); } },
    { id: 'magia', titulo: 'CARTA MÁGICA',
      quando: (V, P) => P.hand.some(id => CARDS[id].type === 'S'),
      texto: () => 'Magias funcionam na hora: curam, dão dano, compram cartas ou reforçam um monstro. Toque nela e escolha <b>Usar</b> (algumas pedem um alvo). Depois ela vai para o cemitério. <b>Cartas de Campo</b> mudam o cenário e dão bônus a um elemento.',
      mark() { Tut.pulse(Tut.handEls(Duel.view, c => c.type === 'S')); } },
    { id: 'atacar', titulo: 'ATACAR',
      quando: (V, P) => P.field.some(m => m && canAtkNow(V, m)),
      texto: () => 'Toque no seu monstro e em <b>Atacar</b>, depois no monstro inimigo. <b>ATK contra ATK</b>: o maior vence e o dono do perdedor perde a diferença de vida. <b>Contra DEF</b>: se seu ATK for maior, o inimigo cai. Se o outro lado não tem monstros, o ataque é <b>direto na vida</b>.',
      mark() { const V = Duel.view, P = V.p[Duel.me]; Tut.pulse(P.field.map((m, i) => m && canAtkNow(V, m) ? Duel.slots.me[i] : null).filter(Boolean)); } },
    { id: 'sacrificio', titulo: 'SACRIFÍCIO',
      quando: (V, P) => !V.summoned && P.hand.some(id => CARDS[id].type === 'M' && needTrib(CARDS[id]) > 0),
      texto: (V) => {
        const P = V.p[Duel.me], n = P.field.filter(Boolean).length;
        return 'Monstros fortes custam <b>sacrifícios</b>: nível 5 ou 6 pede <b>1</b> monstro seu, nível 7 ou mais pede <b>2</b>. ' + (n ? 'Toque no monstro forte, escolha Invocar e depois toque no monstro seu que será sacrificado.' : 'Você ainda não tem monstros em campo: invoque um pequeno primeiro e use-o como sacrifício depois.');
      },
      mark() { Tut.pulse(Tut.handEls(Duel.view, c => c.type === 'M' && needTrib(c) > 0)); } },
    { id: 'fim', titulo: 'FIM DO TURNO',
      quando: (V, P) => V.tn === 1 || P.field.some(m => m && m.fresh),
      texto: (V) => V.tn === 1 ? 'No <b>1º turno ninguém ataca</b>. Quando terminar suas jogadas, toque em <b>Fim do turno</b>. Monstro recém-invocado também só ataca no turno seguinte.' : 'Monstro recém-invocado só ataca no turno seguinte. Quando terminar, toque em <b>Fim do turno</b>.',
      mark() { Tut.pulse([document.getElementById('btn-end')]); } },
  ],

  // ----- chamado no fim de cada Duel.render -----
  check(V) {
    return;   // dicas e telas de tutorial no duelo desligadas a pedido (as missões e o botão ? continuam)
    if (!V || Duel.mode === 'guest') return;
    const T = this.st();
    if (V.winner != null) { this.hide(); return; }
    if (this.modal) return;
    if (!T.intro) { T.intro = 1; Save.store(); this.pages(0); return; }
    const mine = V.turn === Duel.me, P = V.p[Duel.me];
    if (this.cur) {
      if (!mine) { this.hide(); return; }
      if (this.cur.quando && !this.cur.quando(V, P)) { this.hide(); return; }
      if (this.cur.mark) this.cur.mark();
      return;
    }
    if (!mine || (Duel.ui && (Duel.ui.sel || Duel.ui.mode))) return;     // não interrompe uma jogada em andamento
    for (const t of this.TIPS) { if (!T.tips[t.id] && t.quando(V, P)) { this.tip(t); return; } }
  },

  // ----- eventos da última ação: conta missões e mostra a dica da armadilha -----
  events(V) {
    const me = Duel.me, ev = V.ev || [];
    const tributo = ev.some(e => e.k === 'destroy' && e.why === 'tributo' && e.p === me);
    ev.forEach(e => {
      if (e.p !== me && e.k !== 'trap') return;
      if (e.k === 'summon') { this.cumpre('invocar'); if (tributo) this.cumpre('sacrificar'); }
      else if (e.k === 'atk') this.cumpre('atacar');
      else if (e.k === 'spell') this.cumpre('magia');
      else if (e.k === 'set') this.cumpre('armadilha');
    });
    if (ev.some(e => e.p === me && ['summon', 'atk', 'spell', 'set'].includes(e.k))) this.hide();
    const tr = ev.find(e => e.k === 'trap');
    if (tr) {
      this.cumpre('ativar');
      const T = this.st();
      if (!T.tips.trapfire) {
        T.tips.trapfire = 1; Save.store();
        setTimeout(() => { if (!this.modal && Duel.view) this.aviso('ARMADILHA ATIVADA!', tr.p === me ? 'Sua armadilha escondida reagiu ao ataque do oponente e o interrompeu. Depois de ativada, ela é gasta.' : 'O oponente tinha uma armadilha escondida! Ela interrompeu o seu ataque. Armadilhas ficam viradas, então você só descobre quando ativam.'); }, 1800);
      }
    }
  },
  aviso(titulo, texto) {
    this.hide();
    const f = document.getElementById('field'); if (!f) return;
    const box = h('div', 'coach'); box.append(h('div', 'ct', titulo), h('div', 'cx', texto));
    const ok = h('button', 'btn sm', 'Entendi'); ok.onclick = () => { sfx('click'); this.hide(); }; box.append(ok);
    f.append(box); this.box = box; this.cur = { id: 'aviso' };
    setTimeout(() => { if (this.box === box) this.hide(); }, 14000);
  },
  cumpre(id) {
    const T = this.st(); if (T.done[id]) return;
    T.done[id] = 1; Save.addCoins(this.MOEDAS); Save.store(); this.badge();
    const m = this.MISSOES.find(x => x.id === id);
    toast('✔ Missão cumprida: ' + m.nome + ' (+' + this.MOEDAS + ' moedas)');
    if (typeof sfx === 'function') sfx('heal');
  },

  // ----- janelas (páginas do tutorial e painel de missões) -----
  closeModal() { if (this.modal) this.modal.remove(); this.modal = null; },
  abre(corpo) {
    this.closeModal(); this.hide();
    const m = h('div', 'tutm'), c = h('div', 'tutc'); m.append(c); c.append(corpo);
    document.getElementById('duel').append(m); this.modal = m; return c;
  },
  pages(i) {
    const V = Duel.view, me = Duel.me, sk = V && SKILLS[V.p[me].sk];
    const P = [
      { t: 'VIDA (LP)', html: '<p>Cada duelista começa com <b>4000 pontos de vida</b>.</p><p>Você vence quando a vida do oponente chega a <b>0</b>. Se a sua chegar a 0 primeiro, você perde.</p>' + (sk ? '<p>Sua <b>habilidade</b> (botão no canto) pode ser usada <b>1 vez por duelo</b>: <b>' + sk.nome + '</b>. ' + sk.desc + '</p>' : '') },
      { t: 'CARTAS DE MONSTRO', card: 'lobo', html: '<p>Embaixo de cada monstro há dois números, como <b>900 / 800</b>.</p><p><b>ATK</b> (900) é a força para atacar.<br><b>DEF</b> (800) é a força para se defender.</p><p>A estrela mostra o <b>nível</b>: quanto maior, mais forte.</p>' },
      { t: 'ATAQUE E DEFESA', html: '<p>Cada monstro fica em <b>posição de ATK</b> (ataca) ou <b>de DEF</b> (protege).</p><p>⚔ <b>ATK contra ATK</b>: o maior vence. O perdedor cai e o dono dele perde a diferença de vida.</p><p>🛡 <b>ATK contra DEF</b>: se o ataque for maior, o defensor cai. Se for menor, quem atacou perde a diferença.</p><p>👊 Sem monstros do outro lado, o ataque vai <b>direto na vida</b>.</p>' },
      { t: 'COMO É UM TURNO', html: '<p>1. Você compra uma carta.<br>2. <b>Invoca 1 monstro</b> (nível 5-6 pede 1 sacrifício, nível 7+ pede 2).<br>3. Usa <b>magias</b> e coloca <b>armadilhas</b> à vontade.<br>4. Ataca com monstros que já estavam em campo.<br>5. Toca em <b>Fim do turno</b>.</p><p>No 1º turno ninguém ataca.</p>' },
      { t: 'MISSÕES', html: '<p>Cumpra <b>missões</b> durante os duelos e ganhe <b>' + Tut.MOEDAS + ' moedas</b> por cada uma.</p><p>O botão <b>?</b> no canto mostra as missões e repete este tutorial. Dicas curtas vão aparecer na hora certa. Boa sorte!</p>' },
    ];
    const pg = P[i], c = h('div', 'tutp-wrap');
    c.append(h('div', 'tt', pg.t), h('div', 'tb', pg.html));
    if (pg.card) { try { const cd = mkCard(pg.card, { small: true }); cd.style.margin = '6px auto'; c.insertBefore(cd, c.lastChild); } catch (e) {} }
    const row = h('div', 'tbtn');
    c.append(h('div', 'tdots', P.map((_, k) => k === i ? '●' : '○').join(' ')), row);
    if (i < P.length - 1) {
      const sk2 = h('button', 'btn sm alt', 'Pular'); sk2.onclick = () => { sfx('click'); this.fim(); };
      const nx = h('button', 'btn sm', 'Próximo ▶'); nx.onclick = () => { sfx('click'); this.pages(i + 1); };
      row.append(sk2, nx);
    } else {
      const go = h('button', 'btn sm', 'Vamos lá!'); go.onclick = () => { sfx('click'); this.fim(); }; row.append(go);
    }
    this.abre(c);
  },
  fim() { this.closeModal(); if (Duel.view) this.check(Duel.view); },
  panel() {
    const T = this.st(), c = h('div', 'tutp-wrap');
    c.append(h('div', 'tt', 'MISSÕES'));
    const list = h('div', 'tlist');
    this.MISSOES.forEach(m => {
      const ok = !!T.done[m.id], r = h('div', 'tm' + (ok ? ' ok' : ''));
      r.append(h('span', 'tk', ok ? '✔' : '○'), h('span', 'tx', '<b>' + m.nome + '</b><br><small>' + m.how + '</small>'), h('span', 'tc2', ok ? 'feita' : '+' + this.MOEDAS));
      list.append(r);
    });
    c.append(list, h('div', 'tb', '<small>Vida: você começa com 4000. Oponentes mais fortes e as dificuldades Difícil e Mestre podem começar com mais.</small>'));
    const row = h('div', 'tbtn');
    const re = h('button', 'btn sm alt', 'Rever tutorial'); re.onclick = () => { sfx('click'); T.tips = {}; Save.store(); this.pages(0); };
    const fc = h('button', 'btn sm', 'Fechar'); fc.onclick = () => { sfx('click'); this.fim(); };
    row.append(re, fc); c.append(row);
    this.abre(c);
  },
};

;

/* ===== cardsui.js ===== */
'use strict';
// ---------- Tela de cartas: deck, coleção e loja de pacotes ----------
const CardsUI = { tab: 'deck', sel: null, busy: false };

CardsUI.init = function () {
  const SK = SKILLS[Save.skillOk()];
  document.getElementById('btn-hab').innerHTML = 'Habilidade: <b>' + SK.nome + '</b> · ' + SK.desc;
  document.querySelectorAll('.ctabs button').forEach(b => {
    b.onclick = () => { CardsUI.tab = b.dataset.tab; CardsUI.sel = null; sfx('click'); CardsUI.render(); };
  });
  document.getElementById('cards-close').onclick = () => CardsUI.close();
  document.getElementById('btn-cards').onclick = () => CardsUI.open();
  document.getElementById('btn-hab').onclick = () => { Save.nextSkill(); sfx('click'); CardsUI.render(); };
  document.getElementById('btn-diff').onclick = () => { Save.diff = (Save.diff + 1) % 3; Save.store(); sfx('click'); CardsUI.render(); };
};

CardsUI.open = function (tab) {
  if (World.locked || !World.active) return;
  World.locked = true; World.pause();
  CardsUI.sel = null; CardsUI.tab = tab === 'shop' || tab === 'col' ? tab : 'deck';
  showScreen('cards'); CardsUI.render(); sfx('click');
};
CardsUI.close = function () {
  if (CardsUI.busy) return;
  Save.store(); showScreen('world'); World.locked = false; World.resume(); sfx('click');
};

const typeOrder = { M: 0, S: 1, T: 2 };
function sortedIds(ids) {
  return ids.slice().sort((a, b) => {
    const A = CARDS[a], B = CARDS[b];
    return typeOrder[A.type] - typeOrder[B.type] || (A.lv || 0) - (B.lv || 0) || A.nome.localeCompare(B.nome);
  });
}
function tileFor(id, count, extra) {
  const t = h('div', 'tile' + (extra || ''));
  t.append(mkCard(id, { small: true }));
  const r = rarity(CARDS[id]);
  t.append(h('i', 'rar r' + r));
  if (count != null) t.append(h('span', 'bdg', 'x' + count));
  return t;
}

CardsUI.add = function (id) {
  if (Save.deck.length >= 30) { toast('O deck já tem 30 cartas.'); return; }
  const lim = Math.min(3, Save.own(id));
  if (Save.inDeck(id) >= lim) { toast(Save.own(id) < 3 ? 'Você não tem mais cópias.' : 'Máximo de 3 cópias no deck.'); return; }
  Save.deck.push(id); Save.store(); sfx('set'); CardsUI.render();
};
CardsUI.remove = function (id) {
  const k = Save.deck.lastIndexOf(id);
  if (k < 0) return;
  Save.deck.splice(k, 1); Save.store(); sfx('click'); CardsUI.render();
};

CardsUI.render = function () {
  document.getElementById('coins').textContent = '$ ' + Save.coins;
  const D = DIFFS[Save.diff];
  document.getElementById('btn-diff').innerHTML = 'Dificuldade: <b>' + D.n + '</b>' + (Save.diff ? ' · +' + D.lp + ' vida, IA mais esperta, moedas x' + D.coin : '');
  document.querySelectorAll('.ctabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === CardsUI.tab));
  const info = document.getElementById('cinfo'), body = document.getElementById('cbody');
  const keep = body.scrollTop;
  // painel de informação
  info.innerHTML = '';
  if (CardsUI.sel && CARDS[CardsUI.sel] && CardsUI.tab !== 'shop') {
    const id = CardsUI.sel, c = CARDS[id];
    const left = h('div', 'cinfo-t', cardInfoHTML(c) + `<div class="dm">${RARNAME[rarity(c)]} · no deck: <b>${Save.inDeck(id)}</b> · você tem: <b>${Save.own(id)}</b></div>`);
    const btns = h('div', 'dbtns');
    const plus = h('button', 'btn sm', '+ Deck'), minus = h('button', 'btn sm alt', '- Deck');
    plus.onclick = () => CardsUI.add(id); minus.onclick = () => CardsUI.remove(id);
    btns.append(plus, minus);
    info.append(left, btns);
  } else if (CardsUI.tab === 'shop') {
    info.append(h('div', 'cinfo-t', '<div class="dt">Loja</div><div class="dd">Cada pacote tem 4 cartas, uma delas rara ou melhor. Você ganha moedas vencendo duelos.</div>'));
  } else {
    info.append(h('div', 'cinfo-t', '<div class="dd">Toque numa carta para ver os detalhes e colocar ou tirar do deck.</div>'));
  }
  body.innerHTML = '';
  if (CardsUI.tab === 'deck') {
    const n = Save.deck.length, ok = Save.deckValid();
    const head = h('div', 'dkhead');
    head.append(h('span', ok ? 'ok' : 'bad', `Deck ${n}/30` + (ok ? ' (pronto)' : n < 30 ? ` · faltam ${30 - n}` : '')));
    const auto = h('button', 'btn sm alt', 'Sugerir deck'); auto.onclick = () => { Save.deck = autoDeck(Save.col); Save.store(); sfx('spell'); CardsUI.render(); };
    const clr = h('button', 'btn sm alt', 'Limpar'); clr.onclick = () => { Save.deck = []; Save.store(); sfx('click'); CardsUI.render(); };
    head.append(auto, clr); body.append(head);
    const grid = h('div', 'cgrid');
    [...new Set(sortedIds(Save.deck))].forEach(id => {
      const t = tileFor(id, Save.inDeck(id), CardsUI.sel === id ? ' sel' : '');
      t.onclick = () => { CardsUI.sel = id; sfx('click'); CardsUI.render(); };
      grid.append(t);
    });
    if (!n) grid.append(h('div', 'dd', 'Deck vazio. Use "Sugerir deck" ou adicione cartas pela Coleção.'));
    body.append(grid);
  } else if (CardsUI.tab === 'col') {
    const have = CARD_LIST.filter(c => Save.own(c.id)).length;
    body.append(h('div', 'dkhead', `<span>Coleção ${have}/${CARD_LIST.length}</span>`));
    const grid = h('div', 'cgrid');
    sortedIds(CARD_LIST.map(c => c.id)).forEach(id => {
      const own = Save.own(id);
      const t = tileFor(id, own || null, (own ? '' : ' none') + (CardsUI.sel === id ? ' sel' : ''));
      t.onclick = () => { CardsUI.sel = id; sfx('click'); CardsUI.render(); };
      grid.append(t);
    });
    body.append(grid);
  } else {
    const box = h('div', 'shop');
    box.append(h('div', 'packimg', '<div class="packcard">?</div>'));
    box.append(h('div', 'dd', `Pacote Arcano · <b>${PACK_COST}</b> moedas<br>Comuns 70% · Raras 25% · Épicas 5%`));
    const buy = h('button', 'btn big', 'Abrir pacote'); buy.disabled = Save.coins < PACK_COST;
    buy.onclick = () => CardsUI.pack();
    box.append(buy);
    if (Save.coins < PACK_COST) box.append(h('div', 'warn', `Faltam ${PACK_COST - Save.coins} moedas. Vença duelos para ganhar mais.`));
    body.append(box);
  }
  body.scrollTop = keep;
};

CardsUI.pack = function () {
  if (CardsUI.busy) return;
  const res = Save.buyPack();
  if (!res) { toast('Moedas insuficientes.'); return; }
  CardsUI.busy = true; sfx('coin'); Life.event('buy');
  const pv = document.getElementById('packview'); pv.innerHTML = ''; pv.classList.remove('hidden');
  pv.append(h('div', 'pk-title', 'NOVO PACOTE!'));
  const row = h('div', 'pk-row'); pv.append(row);
  const cards = res.map(r => {
    const w = h('div', 'pk down');
    const c = mkCard(r.id); c.style.setProperty('--cw', '78px');
    w.append(c, h('div', 'pk-rar r' + rarity(CARDS[r.id]), RARNAME[rarity(CARDS[r.id])] + (r.isNew ? ' · NOVA!' : '')));
    row.append(w); return w;
  });
  cards.forEach((w, i) => setTimeout(() => { w.classList.remove('down'); sfx(rarity(CARDS[res[i].id]) >= 'U' ? 'revive' : 'spell'); }, 500 + i * 600));
  const ok = h('button', 'btn big hidden', 'Guardar na coleção');
  ok.onclick = () => { pv.classList.add('hidden'); CardsUI.busy = false; CardsUI.render(); };
  pv.append(ok);
  setTimeout(() => ok.classList.remove('hidden'), 500 + 4 * 600);
};

;

/* ===== mapui.js ===== */
'use strict';
// ---------- Tela de mapa (escolha de destino, estilo Tag Force) ----------
const MapUI = {};
// posição (%) de cada lugar: uma trilha em zigue-zague, da praça (começo) até a Arena (topo)
const LOCS = [
  { id: 'arena',     nome: 'Arena Arcana',    sub: 'Campeonato final',   x: 78,   y: 14.3 },
  { id: 'escola',    nome: 'Sala de Aula',    sub: 'Aulas do dia',       x: 72,   y: 43.8 },
  { id: 'rubi',      nome: 'Dorm. Rubi',      sub: 'Vermelho · nível 1', x: 30,   y: 34.4 },
  { id: 'ambar',     nome: 'Dorm. Âmbar',     sub: 'Amarelo · nível 2',  x: 21.5, y: 49.5 },
  { id: 'safira',    nome: 'Dorm. Safira',    sub: 'Azul · nível 3',     x: 20,   y: 63 },
  { id: 'loja',      nome: 'Loja de Cartas',  sub: 'Pacotes e deck',     x: 60,   y: 63.5 },
  { id: 'esmeralda', nome: 'Dorm. Esmeralda', sub: 'Verde · nível 4',    x: 79,   y: 65 },
  { id: 'campus',    nome: 'Praça Central',   sub: 'Início',             x: 48.8, y: 81.3 },
];

MapUI.init = function () {
  document.getElementById('btn-map').onclick = () => MapUI.open();
  document.getElementById('map-close').onclick = () => MapUI.close();
  const box = document.getElementById('maplocs');
  MapUI.fxInit(box);
  const t = document.createElement('div'); t.id = 'maptitle'; box.parentNode.append(t);
  LOCS.forEach(l => {
    const b = document.createElement('button');
    b.className = 'loc'; b.dataset.id = l.id;
    b.style.left = l.x + '%'; b.style.top = l.y + '%';
    b.innerHTML = '<i>▼</i>';
    b.onclick = () => MapUI.tap(l);
    box.append(b);
  });
};


// animação do mapa: fumaça do vulcão, brilho nas ondas, gaivotas e um barquinho (só roda com o mapa aberto)
MapUI.fxInit = function (box) {
  const cv = document.createElement('canvas'); cv.id = 'mapfx'; cv.width = 128; cv.height = 192; box.append(cv);
  const c = cv.getContext('2d'), W = 128, H = 192, F = MapUI.F = { cv, c, glint: [], smoke: [], t: 0, run: false };
  const im = new Image(); im.src = 'img/map/bg.png';
  im.onload = () => {                                    // acha os pontos de água na própria arte
    const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, r = d[k], g = d[k + 1], b = d[k + 2]; if (b > r + 45 && b >= g - 10 && !(j < 22 && i > 60 && i < 100)) F.glint.push([i, j, Math.random() * 6.3]); }
    F.glint = F.glint.sort(() => Math.random() - .5).slice(0, 70);
  };
};
MapUI.fxStart = function () {
  const F = MapUI.F; if (!F || F.run) return; F.run = true; let last = performance.now();
  const loop = now => {
    if (!F.run) return; const dt = Math.min(.05, (now - last) / 1000); last = now; F.t += dt;
    const c = F.c, t = F.t; c.clearRect(0, 0, 128, 192);
    for (const g of F.glint) { const v = Math.sin(t * 1.6 + g[2]); if (v > .82) { c.fillStyle = v > .95 ? '#ffffffcc' : '#bfeaff99'; c.fillRect(g[0], g[1], 1, 1); if (v > .95) { c.fillRect(g[0] - 1, g[1], 3, 1); } } }
    if (Math.random() < dt * 3.2) F.smoke.push({ x: 49 + Math.random() * 3, y: 14, a: 0, r: 2 + Math.random() * 1.5 });       // fumaça
    F.smoke = F.smoke.filter(p => p.a < 1);
    for (const p of F.smoke) { p.a += dt * .35; p.y -= dt * 7; p.x += dt * (3 + p.a * 5); p.r += dt * 2.2; c.globalAlpha = (1 - p.a) * .5; c.fillStyle = '#6b6470'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.3); c.fill(); c.globalAlpha = (1 - p.a) * .35; c.fillStyle = '#b9b2bf'; c.beginPath(); c.arc(p.x - 1, p.y - 1, p.r * .6, 0, 6.3); c.fill(); }
    c.globalAlpha = 1;
    const bx = 74 + ((t * 2.2) % 56), by = 183 + Math.sin(t * 2) * .8;                                                         // barquinho
    c.fillStyle = '#5a3a1e'; c.fillRect(Math.round(bx) - 3, Math.round(by), 7, 2); c.fillStyle = '#f4efe2'; c.fillRect(Math.round(bx), Math.round(by) - 5, 1, 5); c.fillRect(Math.round(bx) + 1, Math.round(by) - 4, 2, 3);
    c.fillStyle = '#ffffff66'; c.fillRect(Math.round(bx) - 6, Math.round(by) + 2, 3, 1);
    for (let i = 0; i < 3; i++) {                                                                                               // gaivotas
      const u = ((t * (5 + i * 1.5) + i * 47) % 170) - 20, gx = u, gy = 40 + i * 55 + Math.sin(u * .12 + i) * 6, f = Math.sin(t * 9 + i * 2) > 0;
      c.fillStyle = '#fff'; c.fillRect(Math.round(gx), Math.round(gy), 1, 1);
      if (f) { c.fillRect(Math.round(gx) - 2, Math.round(gy) - 1, 2, 1); c.fillRect(Math.round(gx) + 1, Math.round(gy) - 1, 2, 1); } else { c.fillRect(Math.round(gx) - 2, Math.round(gy) + 1, 2, 1); c.fillRect(Math.round(gx) + 1, Math.round(gy) + 1, 2, 1); }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};
MapUI.fxStop = function () { if (MapUI.F) MapUI.F.run = false; };

// primeiro toque seleciona (mostra o nome), segundo toque no mesmo lugar viaja
MapUI.sel = null;
MapUI.select = function (l) {
  MapUI.sel = l.id;
  document.querySelectorAll('.loc').forEach(b => b.classList.toggle('sel', b.dataset.id === l.id));
  document.getElementById('maptitle').innerHTML = l.nome + '<small>' + l.sub + '</small>';
  if (!Save.canEnter(l.id)) MapUI.info('<b>' + l.nome + '</b> está trancado. ' + gateTxt(l.id) + '.');
  else if (World.map && World.map.id.replace(/2$/, '') === l.id) MapUI.info('<b>' + l.nome + '</b> · você está aqui.');
  else MapUI.info('<b>' + l.nome + '</b> · toque de novo para ir.');
};
MapUI.tap = function (l) {
  if (MapUI.sel === l.id && Save.canEnter(l.id)) return MapUI.pick(l);
  sfx('click'); MapUI.select(l);
};

// a ilha cobre a tela toda (corta um pouco das bordas de mar se a tela for mais estreita)
MapUI.fit = function () {
  const bx = document.getElementById('mapbox'), m = document.getElementById('maplocs'), w = bx.clientWidth, h = bx.clientHeight;
  if (!w || !h) return; const k = Math.max(w / 2, h / 3); m.style.width = (k * 2) + 'px'; m.style.height = (k * 3) + 'px';
};
window.addEventListener('resize', () => MapUI.fit());

MapUI.open = function () {
  if (!World.active || World.locked) return;
  World.locked = true; World.pause();
  MapUI.refresh();
  showScreen('mapscr'); sfx('click'); MapUI.fit();
  const cur = LOCS.find(l => World.map && World.map.id.replace(/2$/, '') === l.id) || LOCS[LOCS.length - 1];
  MapUI.select(cur); MapUI.fxStart();
};
MapUI.close = function () { MapUI.fxStop(); showScreen('world'); World.locked = false; World.resume(); sfx('click'); };

MapUI.refresh = function () {
  document.getElementById('map-prog').textContent = 'PROVAS ' + Save.count() + '/4';
  document.querySelectorAll('.loc').forEach(b => {
    const id = b.dataset.id;
    b.classList.toggle('lock', !Save.canEnter(id));
    b.classList.toggle('here', World.map && World.map.id.replace(/2$/, '') === id);
  });
};
MapUI.info = function (t) { document.getElementById('mapinfo').innerHTML = t; };

MapUI.pick = function (l) {
  sfx('click');
  if (!Save.canEnter(l.id)) { MapUI.info('<b>' + l.nome + '</b> está trancado. ' + gateTxt(l.id) + '.'); return; }
  MapUI.fxStop(); showScreen('world'); World.locked = false; World.resume();
  if (World.map && World.map.id.replace(/2$/, '') === l.id) { toast('Você já está aqui.'); return; }
  World.travel(l.id);
};

;

/* ===== life.js ===== */
'use strict';
// ---------- Vida no campus: dias, cama, celular, missões, amizade, presentes e história ----------
const FOODS = {
  onigiri: { n: 'Onigiri', e: '🍙', cost: 25, pts: 6 },
  cha:     { n: 'Chá gelado', e: '🧋', cost: 35, pts: 9 },
  choc:    { n: 'Chocolate', e: '🍫', cost: 40, pts: 10 },
  lamen:   { n: 'Lámen', e: '🍜', cost: 50, pts: 12 },
  bolo:    { n: 'Fatia de bolo', e: '🍰', cost: 60, pts: 15 },
};
const FR_LV = [0, 25, 70, 140];
const FR_NAME = ['Conhecido', 'Colega', 'Amigo', 'Melhor amigo'];
// nome, comida favorita, carta de presente (nv.2), 3 frases
const FRIENDS = {
  nico:   ['Nico', 'lamen', 'salamandra', ['Inventei uma estratégia nova. Quase funcionou!', 'Perdi os óculos de novo... estavam na minha cabeça.', 'Quando eu passar de uniforme, você vai ser meu primeiro desafio.']],
  ruby:   ['Ruby', 'bolo', 'fenix', ['Treino de capitã às seis da manhã. Ninguém merece.', 'O Rubi nunca perde a pose, nem depois de perder.', 'Sua última jogada foi ousada. Gostei.']],
  clara:  ['Clara', 'cha', 'cavaleiro', ['Estudei três horas de cartas de Luz. Meu cérebro faz bzzz.', 'Se a luz do corredor apagar, calma, é só a Fada.', 'Anotei suas jogadas num caderninho. Sem pressão.']],
  sol:    ['Prof. Sol', 'cha', 'guardiao', ['A luz da manhã é ótima para pensar em estratégia.', 'Meus alunos acham que eu durmo em pé. É verdade.', 'Anote: toda carta guarda um pouquinho de luz.']],
  bruno:  ['Bruno', 'onigiri', 'urso', ['Fiz amizade com uma gota que mora no ralo. Ela é fofa.', 'Às vezes esqueço minha própria força. Desculpa, porta.', 'Que tal um treino leve? Prometo não me empolgar.']],
  marina: ['Marina', 'choc', 'sereia', ['A maré hoje está calma. É bom sinal.', 'Os livros do Safira cheiram a chuva. Adoro.', 'Não subestime quem fala baixo, tá?']],
  pedro:  ['Pedro', 'onigiri', 'golem', ['Plantei um feijão no vaso do quarto. Ele já tem nome.', 'Devagar e certeiro, esse é o lema.', 'Aqui na Esmeralda o chá é melhor, vem provar.']],
  flora:  ['Dona Flora', 'cha', 'tita', ['As raízes lembram de tudo, querido. Até do que você esqueceu.', 'A biblioteca do dormitório esconde mais do que mostra.', 'Cuide bem das suas cartas. Elas escutam.']],
  caio:   ['Caio', 'lamen', 'lobo', ['Veterano não perde, só ensina.', 'Ontem treinei contra a parede. Ela se rendeu.', 'A Arena tem olhos em todo canto. Cuidado.']],
  vera:   ['Vera', 'choc', 'dragao', ['Cada duelo conta ponto, e eu conto todos.', 'Prata combina com tudo, principalmente vitória.', 'Se for à Arena, vá preparado.']],
  leo:    ['Léo', 'onigiri', 'pirilampo', ['Treinei o dia todo! Quer dizer, a manhã. Tá, dez minutos.', 'Seu deck é demais. Me ensina?', 'Prometo que da próxima eu ganho!']],
  mia:    ['Mia', 'bolo', 'gato', ['Vi uma luzinha azul piscando perto do lago...', 'Dizem que a Fada Lanterna escolhe quem confia nela.', 'Você tem medo do escuro? Eu também, mas finjo que não.']],
  tomas:  ['Guarda Tomás', 'lamen', 'espelho', ['Ronda feita. Nenhuma travessura... até agora.', 'Toque de recolher é lei, mas abro exceções para amigos.', 'Treinar com você me deixa afiado.']],
  perola: ['Dona Pérola', 'choc', 'ressurge', ['Chegaram pacotes novos! Guardei o melhor para você.', 'Hoje tem promoção... de sorriso.', 'Seu melhor amigo é um deck bem montado.']],
};

// ----- missões diárias -----
function questPool() {
  const open = ['rubi', 'ambar', 'safira', 'esmeralda'].filter(i => Save.canEnter(i));
  const names = { rubi: 'Dormitório Rubi', ambar: 'Dormitório Âmbar', safira: 'Dormitório Safira', esmeralda: 'Dormitório Esmeralda' };
  const p = [
    { k: 'duelwin', n: 1, t: 'Vença 1 duelo contra qualquer aluno.', r: 70 },
    { k: 'duelwin', n: 2, t: 'Vença 2 duelos.', r: 140 },
    { k: 'gift', n: 1, t: 'Dê um presente a um amigo.', r: 60 },
    { k: 'buy', n: 1, t: 'Compre 1 pacote de cartas.', r: 90 },
    { k: 'food', n: 2, t: 'Compre 2 lanches na loja.', r: 50 },
    { k: 'talk', n: 3, t: 'Converse com 3 alunos diferentes.', r: 60 },
    { k: 'duelwin', n: 1, t: 'Vença um duelo terminando com 2000 ou mais pontos de vida.', r: 110, hp: 2000 },
  ];
  open.forEach(i => p.push({ k: 'visit', arg: i, n: 1, t: 'Visite o ' + names[i] + '.', r: 50 }));
  return p;
}

const AULAS = [
  ['Teoria de Tributos', 'Prof. Sol', 'Monstros de nível 5 e 6 pedem 1 tributo, e os de nível 7 ou mais pedem 2. Pense antes de sacrificar quem está ganhando o duelo.'],
  ['Elementos', 'Prof. Sol', 'Cada elemento tem um jeito de jogar. Fogo ataca, água aguenta, terra protege, luz organiza e sombra surpreende.'],
  ['Armadilhas', 'Marina', 'Uma armadilha só vale se o oponente não a vê chegando. Deixe duas viradas e ele vai atacar com medo.'],
  ['Posição de Defesa', 'Dona Flora', 'Defender não é fugir. Um monstro com defesa alta segura o turno inteiro e deixa você comprar cartas com calma.'],
  ['Raridades', 'Ruby', 'Comum, Rara, Super, Ultra e Secreta. Quanto mais rara, mais difícil de achar, e não necessariamente melhor para o seu deck.'],
  ['Tipos de Monstro', 'Prof. Sol', 'Besta, Aqua, Inseto, Rocha, Fada... O tipo é o parentesco do monstro, e algumas cartas vão cuidar só de um tipo.'],
];

const Life = {
  queue: [],
  get L() { return Save.life; },

  // ----- estado -----
  fix() {
    const L = Save.life = Save.life && typeof Save.life === 'object' ? Save.life : {};
    L.day = L.day > 0 ? L.day : 1;
    L.alarm = L.alarm !== false;
    if (typeof L.rank !== 'number') L.rank = Math.min(4, LEADERS.filter(i => Save.won[i]).length);  // saves antigos mantêm o uniforme
    L.aulas = L.aulas > 0 ? L.aulas : 0; L.aulaDia = L.aulaDia && L.aulaDia.day === L.day ? L.aulaDia : { day: L.day, n: 0 };
    L.pd = L.pd > 0 ? L.pd : 0; L.pdSeen = L.pdSeen || {};
    L.fr = L.fr || {}; L.food = L.food || {}; L.msgs = L.msgs || []; L.gift = L.gift || {};
    L.st = L.st || { ch: 0, intro: 0, night: 0 };
    L.q = L.q && L.q.day === L.day ? L.q : null;
    if (!L.q) Life.newQuests();
  },
  newQuests() {
    const L = Save.life, rnd = rngSeed(L.day * 7919 + 13), pool = questPool(), out = [], used = new Set();
    let guard = 0;
    while (out.length < 3 && guard++ < 50) {
      const q = pool[Math.floor(rnd() * pool.length)];
      const key = q.k + (q.arg || '') + q.n + (q.hp || '');
      if (used.has(q.k)) continue;
      used.add(q.k); out.push(Object.assign({ p: 0, done: false, key }, q));
    }
    L.q = { day: L.day, list: out, talk: {} };
  },
  lvl(id) { const p = Life.L.fr[id] || 0; let l = 0; FR_LV.forEach((v, i) => { if (p >= v && i) l = i; }); return l; },
  hearts(id) { return '♥'.repeat(Life.lvl(id)) || '·'; },
  unread() { return Life.L.msgs.filter(m => !m.read).length; },
  badge() {
    const b = document.getElementById('btn-cel'); if (!b) return;
    const n = Life.unread(); b.dataset.n = n > 0 ? n : '';
    b.classList.toggle('badge', n > 0);
  },
  msg(from, text) { const L = Life.L; L.msgs.unshift({ from, text, day: L.day, read: false }); L.msgs.length = Math.min(L.msgs.length, 40); Life.badge(); },

  // ----- eventos (missões) -----
  event(k, o) {
    o = o || {};
    const L = Life.L; let any = false;
    L.q.list.forEach(q => {
      if (q.done || q.k !== k) return;
      if (q.arg && q.arg !== o.id) return;
      if (q.hp && !(o.hp >= q.hp)) return;
      if (k === 'talk') { if (L.q.talk[o.id]) return; L.q.talk[o.id] = 1; }
      q.p++;
      if (q.p >= q.n) {
        q.done = true; any = true;
        Save.addCoins(q.r); L.pd += 8;
        toast('Missão concluída! +' + q.r + ' moedas, +8 PD');
        sfx('win');
      }
    });
    Save.store();
    return any;
  },
  afterDuel(id, win, hp, tier) {
    if (win) Life.event('duelwin', { id, hp });
    Life.addFriend(id, win ? 4 : 2, true);
    // pontos de duelista: cada aluno rende no máximo uma vez por dia
    const L = Life.L; tier = tier || 1;
    let pd = 0;
    if (L.pdSeen[id] !== L.day) { pd = win ? 9 * tier : 2; L.pdSeen[id] = L.day; }
    if (win && LEADERS.includes(id) && !Save.won[id]) pd += 40 * tier;
    if (pd) { Life.addPD(pd); toast('+' + pd + ' PD (pontos de duelista)'); }
  },
  aula() {
    const L = Life.L;
    if (L.aulaDia.day !== L.day) L.aulaDia = { day: L.day, n: 0 };
    if (L.aulaDia.n >= 2) return;
    const A = AULAS[(L.aulas + L.day) % AULAS.length];
    L.aulaDia.n++; L.aulas++; Life.addPD(3);
    if (!document.getElementById('phone').classList.contains('hidden')) Life.close();
    Life.scene([['Narrador', (L.aulaDia.n === 1 ? 'Aula da manhã: ' : 'Aula da tarde: ') + A[0] + '.'], [A[1], A[2]], ['Narrador', 'Você anotou tudo. +1 aula e +3 PD.']], () => { Life.promoCheck(); });
  },
  addPD(n) { Life.L.pd += n; Save.store(); },
  promoStatus() {
    const L = Life.L, nx = PROMO[L.rank + 1];
    if (!nx) return 'Você já está no uniforme mais alto!';
    const need = [];
    if (!Save.won[nx.leader]) need.push('passar na prova de ' + nx.lname);
    if (L.pd < nx.pd) need.push((nx.pd - L.pd) + ' PD');
    if (L.aulas < nx.au) need.push((nx.au - L.aulas) + ' aulas');
    if (L.day < nx.day) need.push('chegar ao dia ' + nx.day);
    return need.length ? 'Para a promoção ' + nx.to + ' falta: ' + need.join(', ') + '.' : 'Você já pode ser promovido!';
  },
  promoCheck() {
    const L = Life.L, nx = PROMO[L.rank + 1];
    if (!nx || !Save.won[nx.leader] || L.pd < nx.pd || L.aulas < nx.au || L.day < nx.day) return false;
    L.rank++; Save.store(); sfx('win');
    Life.scene([
      ['Narrador', 'O diretor chama você ao pátio. Seus duelos, dias de estudo e a vitória sobre ' + nx.lname + ' foram notados.'],
      ['Diretor', 'Duelista, você está promovido! Receba o uniforme ' + nx.to + '. A porta do próximo dormitório está aberta.'],
    ], () => {});
    return true;
  },

  // ----- amizade e presentes -----
  addFriend(id, pts, quiet) {
    if (!FRIENDS[id]) return;
    const L = Life.L, before = Life.lvl(id);
    L.fr[id] = (L.fr[id] || 0) + pts;
    const after = Life.lvl(id);
    if (after > before) Life.levelUp(id, after);
    else if (!quiet) toast(FRIENDS[id][0] + ' ♥ +' + pts);
    Save.store();
  },
  levelUp(id, lv) {
    const f = FRIENDS[id], card = f[2];
    let t = f[0] + ' agora é ' + FR_NAME[lv].toLowerCase() + '! ';
    if (lv === 1) { Save.addCoins(80); t += '+80 moedas.'; }
    else if (lv === 2) { Save.addCard(card); t += 'Ganhou a carta ' + CARDS[card].nome + '!'; }
    else { Save.addCard(card); Save.addCoins(150); t += 'Ganhou mais uma ' + CARDS[card].nome + ' e 150 moedas!'; }
    Life.msg(f[0], lv === 1 ? 'Gostei de conversar com você. Vamos nos falar mais!' : lv === 2 ? 'Guardei uma coisa pra você, já está na sua coleção. Não conta pra ninguém!' : 'Você é meu melhor amigo no campus. Conta comigo sempre.');
    Life.L.pd += 15;
    Save.store(); sfx('win');
    World.dialog({ title: '♥ Amizade', text: t, buttons: [{ label: 'Que legal!' }] });
  },
  give(id, food) {
    const L = Life.L, f = FRIENDS[id], fd = FOODS[food];
    if (!(L.food[food] > 0)) return;
    if (L.gift[id] === L.day) { toast(f[0] + ' já ganhou um presente hoje.'); return; }
    L.food[food]--; L.gift[id] = L.day;
    const fav = f[1] === food, pts = fd.pts * (fav ? 2 : 1);
    Life.event('gift', { id });
    sfx('set'); Life.addFriend(id, pts, true);
    toast(fav ? f[0] + ' ADOROU! ♥ +' + pts : f[0] + ' gostou! ♥ +' + pts);
    Save.store();
  },

  // ----- dormir -----
  bed() {
    const L = Life.L;
    World.dialog({ title: 'Sua cama', text: 'Dormir encerra o dia ' + L.day + '. Vão chegar novas missões e mensagens dos amigos. Seu progresso é salvo.', buttons: [
      { label: 'Dormir', fn: () => Life.sleep() }, { label: 'Agora não', alt: true }] });
  },
  achado(id) {
    const L = Life.L; L.achados = L.achados || {};
    if (L.achados[id] === L.day) { World.dialog({ title: 'Você já olhou aqui', text: 'Não tem mais nada por enquanto. Volte amanhã, depois de dormir.', buttons: [{ label: 'Ok' }] }); return; }
    L.achados[id] = L.day;
    const rnd = Math.random(), comuns = Object.keys(CARDS).filter(k => CARDS[k].rar === 'C');
    let t;
    if (rnd < 0.2 && comuns.length) { const c = comuns[Math.floor(Math.random() * comuns.length)]; Save.addCard(c); t = 'Debaixo das folhas tinha uma carta perdida: ' + CARDS[c].nome + '!'; }
    else if (rnd < 0.75) { const n = 20 + Math.floor(Math.random() * 6) * 10; Save.addCoins(n); t = 'Você achou ' + n + ' moedas no meio da grama!'; }
    else t = 'Só tinha uma pedrinha brilhante. Nada de útil, mas é bonita.';
    World.dialog({ title: 'Procurando...', text: t, buttons: [{ label: 'Ok' }] });
  },
  spot(id) {
    if (id === 'bed') { Life.bed(); return; }
    if (id.indexOf('achado') === 0) { Life.achado(id); return; }
    if (id === 'cage') {
      const done = Save.won.alvo, ch = Life.L.st.ch;
      World.dialog({ title: 'Jaula de ferro', text: done ? 'A jaula está aberta e vazia. A Fada Lanterna voltou a iluminar o campus.' : ch >= 7 ? 'Uma luzinha azul pisca fraquinho lá dentro. Derrote o Mestre Alvo para libertá-la!' : 'Uma jaula antiga, coberta de pó azul brilhante. Parece que algo esteve preso aqui.', buttons: [{ label: 'Ok' }] });
    }
  },
  sleep() {
    const L = Life.L, fade = document.getElementById('fade');
    World.locked = true; fade.classList.add('on');
    setTimeout(() => {
      L.day++; L.gift = {};
      // mensagens e presentes dos amigos
      const rnd = rngSeed(L.day * 31 + 5); let n = 0, coins = 0;
      Object.keys(FRIENDS).forEach(id => {
        const lv = Life.lvl(id); if (!lv) return;
        if (rnd() < [0, 0.35, 0.55, 0.75][lv]) {
          const f = FRIENDS[id];
          let t = f[3][Math.floor(rnd() * 3)];
          if (rnd() < 0.5) t += ' Hoje eu comeria ' + FOODS[f[1]].n.toLowerCase() + ' sem pensar duas vezes!';
          if (lv === 3 && rnd() < 0.6) { t += ' Deixei 25 moedas pra você.'; coins += 25; }
          Life.msg(f[0], t); n++;
        }
      });
      if (coins) Save.addCoins(coins);
      Life.newQuests();
      Life.msg('Despertador', 'Bom dia! Hoje é o dia ' + L.day + '. Novas missões esperando no celular.');
      const c = STORY[L.st.ch];
      if (c && c.id === 'noite') L.st.night = 1;
      Save.store(); Life.badge();
      setTimeout(() => {
        fade.classList.remove('on'); World.locked = false;
        if (L.alarm) { sfx('set'); setTimeout(() => sfx('set'), 220); setTimeout(() => sfx('set'), 440); }
        World.dialog({ title: '⏰ Dia ' + L.day, text: 'O despertador tocou! ' + (n ? n + ' amigo' + (n > 1 ? 's mandaram' : ' mandou') + ' mensagem. ' : '') + 'Veja as missões de hoje no celular.', buttons: [{ label: 'Abrir celular', fn: () => setTimeout(() => Life.open('q'), 40) }, { label: 'Levantar', alt: true }] });
      }, 700);
    }, 400);
  },

  // ----- história -----
  scene(lines, done, sid, tts) {
    let i = 0;
    const next = () => {
      if (i >= lines.length) { if (done) done(); return; }
      const [who, text] = lines[i++];
      World.dialog({ title: who, text, voice: sid ? sid + '_' + (i - 1) : null, tts, buttons: [{ label: i >= lines.length ? 'Fim' : 'Continuar', fn: next }] });
    };
    next();
  },
  // abertura: os amigos andam até o jogador e contam o que está acontecendo (com voz)
  opening() {
    const map = World.map, home = {};
    const byId = id => map.npcs.find(n => n.id === id);
    const leo = byId('leo'), mia = byId('mia');
    const me = World.me, mx = (me.px - 8) / TS, my = (me.py - FEET_OFF) / TS;
    const onCampus = map.id === 'campus' && leo && mia;
    const run = () => Life.scene(INTRO, end, 'intro', true);
    let ruby = null;
    const end = () => {
      Life.finish(STORY[0]);          // o recado da Mia já foi dado: capítulo 1 concluído
      Life.msg('Sistema', 'Bem-vindo ao Dormitório Arcano! Seu celular recebe missões diárias e mensagens dos amigos.');
      if (!onCampus) return;
      [leo, mia].forEach(n => World.walk(n, [[n.x, 16.8], [home[n.id][0], 16.8], home[n.id]], () => { n.dir = n.id === 'leo' ? 'east' : 'south'; }));
      if (ruby) World.walk(ruby, [[mx, 16.6], [8, 16.6], [8, 9.4], [8, 8.4]], () => { map.npcs = map.npcs.filter(n => n !== ruby); });
    };
    if (!onCampus) { run(); return; }
    World.locked = true; World.held = []; World.stick.x = World.stick.y = 0;
    home.leo = [leo.x, leo.y]; home.mia = [mia.x, mia.y];
    ruby = { id: 'ruby_tmp', name: 'Ruby', spr: 'ruby2', hue: 0, x: 8, y: 8.6, dir: 'south', skill: 0, tier: 1, temp: true };
    map.npcs.push(ruby);
    let arrived = 0;
    const got = () => { if (++arrived === 3) { [leo, mia, ruby].forEach(World.faceMe); run(); } };
    // dá um instante para o jogador ver a praça, depois todos caminham até ele
    toast('Seus amigos estão vindo falar com você...');
    setTimeout(() => {
      World.walk(leo, [[leo.x, 16.8], [mx - 1.4, 16.8], [mx - 1.4, my]], got, 52);
      World.walk(mia, [[mia.x, 16.8], [mx + 1.4, 16.8], [mx + 1.4, my]], got, 50);
      World.walk(ruby, [[8, 16.6], [mx, 16.6], [mx, my - 2.3]], got, 56);
    }, 800);
  },
  finish(c) {
    const L = Life.L; L.st.ch++;
    if (c.coins) Save.addCoins(c.coins);
    if (c.card) Save.addCard(c.card);
    Save.store();
    toast('Capítulo concluído!' + (c.coins ? ' +' + c.coins + ' moedas' : ''));
    sfx('win');
  },
  talkHook(id) {
    const c = STORY[Life.L.st.ch];
    if (!c || c.talk !== id) return false;
    Life.scene(c.scene, () => Life.finish(c), c.id);
    return true;
  },
  tick() {
    if (!World.active || World.locked || !Save.life) return;
    const L = Life.L;
    if (!L.st.intro) {
      // início de um jogo novo: sem abertura e sem duelo do portão; o jogo abre direto no seu quarto do Dormitório Rubi
      L.st.intro = 1;
      Life.finish(STORY[0]);
      Life.msg('Sistema', 'Bem-vindo ao Dormitório Arcano! Você ganhou um quarto no Dormitório Rubi. Seu celular recebe missões e mensagens.');
      Save.store();
      if (World.map) { World.setMap('rubi', 'R'); World.unstick && World.unstick(); }
      return;
    }
    if (Life.promoCheck()) return;
    const c = STORY[L.st.ch];
    if (c && !c.talk && c.done && c.done()) Life.scene(c.scene, () => Life.finish(c), c.id);
  },
  goal() { const c = STORY[Life.L.st.ch]; return c ? c.goal : 'Capítulo 1 concluído! Siga duelando, fazendo amizades e completando missões.'; },

  // ----- interface (celular) -----
  open(tab) {
    if (!World.active || World.locked) return;
    World.locked = true; World.pause();
    Life.tab = tab || Life.tab || 'q';
    showScreen('phone'); sfx('click'); Life.render();
  },
  close() {
    showScreen('world'); World.locked = false; World.resume(); sfx('click');
  },
  render() {
    const L = Life.L, body = document.getElementById('ph-body');
    document.getElementById('ph-day').textContent = 'DIA ' + L.day;
    document.getElementById('ph-coins').textContent = '$ ' + Save.coins;
    document.querySelectorAll('#ph-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === Life.tab));
    body.innerHTML = '';
    const T = Life.tab;
    if (T === 'q') {
      const nx = PROMO[L.rank + 1];
      body.append(h('div', 'ph-card', '<b>Uniforme: ' + RANK_NAME[L.rank] + '</b><span>PD: ' + L.pd + (nx ? ' · ' + Life.promoStatus() : ' · máximo') + '</span>'));
      body.append(h('div', 'ph-h', 'Aulas de hoje'));
      const an = L.aulaDia.day === L.day ? L.aulaDia.n : 0;
      const ab = h('button', 'btn' + (an >= 2 ? ' alt' : ''), an >= 2 ? '✔ Aulas de hoje concluídas' : an === 0 ? '📚 Assistir à aula da manhã' : '📚 Assistir à aula da tarde');
      ab.disabled = an >= 2; ab.onclick = () => Life.aula();
      body.append(ab, h('div', 'ph-note', 'Aulas assistidas: ' + L.aulas + '. São 2 por dia (manhã e tarde) e contam para a promoção de uniforme.'));
      body.append(h('div', 'ph-h', 'Missões de hoje'));
      L.q.list.forEach(q => body.append(h('div', 'ph-card' + (q.done ? ' ok' : ''), '<b>' + (q.done ? '✔ ' : '') + q.t + '</b><span>' + Math.min(q.p, q.n) + '/' + q.n + ' · +' + q.r + ' moedas</span>')));
      body.append(h('div', 'ph-note', 'As missões mudam quando você dorme na sua cama (Dormitório Rubi, 4ª porta do térreo).'));
    } else if (T === 'm') {
      if (!L.msgs.length) body.append(h('div', 'ph-note', 'Nenhuma mensagem ainda. Faça amizades para receber mensagens!'));
      L.msgs.forEach(m => body.append(h('div', 'ph-msg' + (m.read ? '' : ' new'), '<b>' + m.from + '</b><i>dia ' + m.day + '</i><p>' + m.text + '</p>')));
      L.msgs.forEach(m => { m.read = true; }); Save.store(); Life.badge();
    } else if (T === 'f') {
      body.append(h('div', 'ph-h', 'Amigos'));
      Object.keys(FRIENDS).forEach(id => {
        const p = L.fr[id] || 0, lv = Life.lvl(id), nx = FR_LV[lv + 1];
        const f = FRIENDS[id];
        body.append(h('div', 'ph-card', '<b>' + f[0] + ' ' + Life.hearts(id) + '</b><span>' + FR_NAME[lv] + (nx ? ' · ' + p + '/' + nx : ' · máximo') + ' · adora ' + FOODS[f[1]].e + '</span>'));
      });
    } else if (T === 'd') {
      body.append(h('div', 'ph-h', 'Diário de missões'));
      const ac = [], dn = [], A_ = Achados.state(), C = L.cat || {};
      ac.push(['📖 História', Life.goal()]);
      A_.forEach(r => (r.done ? dn : ac).push([r.t, r.s]));
      if (typeof Guia !== 'undefined') Guia.state().forEach(r => (r.done ? dn : ac).push([r.t, r.s]));
      if (C.st === 'lost') ac.push(['🐱 Gato perdido', 'Procure o gato laranja pelo campus. Siga o miado e chegue perto devagar.']);
      else if (C.st === 'found') ac.push(['🐱 Gato resgatado', 'Leve o gato até a loja da Dona Pérola.']);
      else if (C.st === 'home') dn.push(['🐱 Mingau', 'Mora na loja da Pérola. Visite, alimente e faça carinho.']);
      const fa = L.ach && L.ach.fada;
      (fa ? dn : ac).push(['🧚 Fada Lanterna', fa ? 'Você a encontrou. Ela volta toda noite, ao ar livre.' : 'Só sai à noite (19h às 5h), ao ar livre. Ela foge se você correr.']);
      body.append(h('div', 'ph-h', 'Em andamento'));
      ac.forEach(r => body.append(h('div', 'ph-card', '<b>' + r[0] + '</b><span>' + r[1] + '</span>')));
      if (dn.length) { body.append(h('div', 'ph-h', 'Concluídas')); dn.forEach(r => body.append(h('div', 'ph-card ok', '<b>✔ ' + r[0] + '</b><span>' + r[1] + '</span>'))); }
    } else if (T === 's') {
      body.append(h('div', 'ph-h', 'História: Mistério da Fada Lanterna'));
      body.append(h('div', 'ph-card', '<b>Objetivo atual</b><span>' + Life.goal() + '</span>'));
      STORY.slice(0, Life.L.st.ch).forEach(c => body.append(h('div', 'ph-card ok', '<b>✔ ' + c.title + '</b>')));
    } else if (T === 'a') {
      body.append(h('div', 'ph-h', 'Despertador'));
      const b = h('button', 'btn', L.alarm ? '⏰ Despertador: LIGADO' : '⏰ Despertador: DESLIGADO');
      b.onclick = () => { L.alarm = !L.alarm; Save.store(); sfx('click'); Life.render(); };
      body.append(b, h('div', 'ph-note', 'Com o despertador ligado, o celular toca quando você acorda depois de dormir.'));
      body.append(h('div', 'ph-h', 'Cenas'));
      const cb = h('button', 'btn alt', '🎬 Cena + duelo: O Portão');
      cb.onclick = () => { Life.close(); jogarPortao(); };
      body.append(cb, h('div', 'ph-note', 'Teste do estilo anime: retratos grandes, linhas de velocidade e câmera. Toque para avançar.'));
      body.append(h('div', 'ph-h', 'Lanches'));
      const inv = Object.keys(FOODS).filter(k => L.food[k] > 0);
      body.append(h('div', 'ph-note', inv.length ? inv.map(k => FOODS[k].e + ' ' + FOODS[k].n + ' x' + L.food[k]).join('  ·  ') : 'Você não tem lanches. Compre na Loja de Cartas.'));
    }
    Life.badge();
  },

  // ----- loja de lanches e escolha de presente -----
  shopFood() {
    Life.mode = 'food'; Life.tab = 'x'; World.locked = true; World.pause();
    showScreen('phone'); Life.renderSub();
  },
  gift(id) {
    Life.mode = 'gift'; Life.target = id; Life.tab = 'x'; World.locked = true; World.pause();
    showScreen('phone'); Life.renderSub();
  },
  renderSub() {
    const L = Life.L, body = document.getElementById('ph-body');
    document.getElementById('ph-day').textContent = 'DIA ' + L.day;
    document.getElementById('ph-coins').textContent = '$ ' + Save.coins;
    document.querySelectorAll('#ph-tabs button').forEach(b => b.classList.remove('on'));
    body.innerHTML = '';
    if (Life.mode === 'food') {
      body.append(h('div', 'ph-h', 'Lanchonete da Pérola'), h('div', 'ph-note', 'Dê lanches aos amigos para ganhar intimidade. Cada um tem sua comida favorita (vale o dobro).'));
      Object.keys(FOODS).forEach(k => {
        const f = FOODS[k], row = h('div', 'ph-card row', '<b>' + f.e + ' ' + f.n + '</b><span>+' + f.pts + ' ♥ · você tem ' + (L.food[k] || 0) + '</span>');
        const b = h('button', 'btn', '$ ' + f.cost);
        b.onclick = () => {
          if (Save.coins < f.cost) { toast('Moedas insuficientes.'); return; }
          Save.addCoins(-f.cost); L.food[k] = (L.food[k] || 0) + 1; Life.event('food'); Save.store(); sfx('set'); Life.renderSub();
        };
        row.append(b); body.append(row);
      });
    } else {
      const id = Life.target, fr = FRIENDS[id];
      body.append(h('div', 'ph-h', 'Presente para ' + fr[0] + ' ' + Life.hearts(id)));
      const keys = Object.keys(FOODS).filter(k => L.food[k] > 0);
      if (!keys.length) body.append(h('div', 'ph-note', 'Você não tem lanches. Compre na Loja de Cartas (Dona Pérola).'));
      keys.forEach(k => {
        const f = FOODS[k], row = h('div', 'ph-card row', '<b>' + f.e + ' ' + f.n + ' x' + L.food[k] + '</b><span>+' + f.pts + ' ♥</span>');
        const b = h('button', 'btn', 'Dar');
        b.onclick = () => { Life.give(id, k); Life.back(); };
        row.append(b); body.append(row);
      });
    }
  },
  back() { Life.mode = null; showScreen('world'); World.locked = false; World.resume(); },
  init() {
    document.getElementById('btn-cel').onclick = () => Life.open();
    document.getElementById('ph-close').onclick = () => { if (Life.tab === 'x') Life.back(); else Life.close(); };
    document.querySelectorAll('#ph-tabs button').forEach(b => { b.onclick = () => { Life.tab = b.dataset.t; Life.mode = null; sfx('click'); Life.render(); }; });
    setInterval(Life.tick, 900);
    Life.badge();
  },
};

// ----- enredo -----
const INTRO = [
  ['Narrador', 'Início do semestre no Dormitório Arcano. Você chegou como calouro e ganhou o uniforme vermelho do Rubi, o primeiro degrau.'],
  ['Léo', 'Novato! Ainda bem que te achei. Está acontecendo uma coisa estranha: cartas estão sumindo do campus à noite!'],
  ['Mia', 'Três cartas minhas sumiram na mesma noite. Só ficou um pozinho brilhante azul no lugar.'],
  ['Mia', 'Dizem que é a Fada Lanterna. Mas ela sempre protegeu as cartas, nunca roubou nenhuma. Tem algo errado.'],
  ['Ruby', 'Eu sou a Ruby, capitã do Rubi. Vi a luz azul passar por cima do telhado, em direção ao Âmbar.'],
  ['Ruby', 'Mostre que sabe duelar e vou te ajudar. Venha me desafiar no Dormitório Rubi!'],
  ['Léo', 'Seu celular guarda as missões do dia e as mensagens dos amigos. E durma na sua cama, no Rubi, para passar o dia.'],
  ['Mia', 'Boa sorte, novato. Conto com você para descobrir quem está levando as cartas!'],
];
const STORY = [
  { id: 'mia1', title: 'Cap. 1: Cartas que somem', goal: 'Fale com a Mia, na Praça Central.', talk: 'mia', coins: 100, scene: [
    ['Mia', 'Você veio! Olha isso: três cartas minhas sumiram na mesma noite, e deixaram um pozinho brilhante azul.'],
    ['Mia', 'Dizem que é a Fada Lanterna. Mas ela sempre protegeu as cartas, nunca roubou nenhuma. Tem algo errado.'],
    ['Mia', 'Ruby, a capitã do Rubi, vigia o campus à noite. Vença-a e ela vai te contar o que viu!'],
  ] },
  { id: 'ruby', title: 'Cap. 2: A capitã do Rubi', goal: 'Vença Ruby, capitã do Dormitório Rubi.', done: () => Save.won.ruby, coins: 150, scene: [
    ['Ruby', 'Você é bom. Eu vi a luz azul passar por cima do telhado do Rubi. Ela ia em direção ao Âmbar.'],
    ['Ruby', 'O Prof. Sol estuda luz. Se alguém sabe o que é aquele brilho, é ele. Boa sorte!'],
  ] },
  { id: 'sol', title: 'Cap. 3: O estudo do professor', goal: 'Vença o Prof. Sol, no Dormitório Âmbar.', done: () => Save.won.sol, coins: 200, scene: [
    ['Prof. Sol', 'Esse pozinho é luz de carta, mas ele só aparece quando alguém a arranca à força. Não é coisa da Fada.'],
    ['Prof. Sol', 'A Fada só trabalha à noite. Descanse, durma, e fique atento: ela pode tentar falar com você.'],
  ] },
  { id: 'noite', title: 'Cap. 4: A noite da luz azul', goal: 'Durma na sua cama (Dormitório Rubi, 4ª porta do térreo) e veja o celular.', done: () => Life.L.st.night, coins: 120, scene: [
    ['Narrador', 'Você acorda com o celular vibrando. É a Mia, assustada e animada ao mesmo tempo.'],
    ['Mia', 'Vi a Fada! Ela voou na janela do refeitório e deixou uma luzinha na minha mão. Vem me encontrar na Praça!'],
  ] },
  { id: 'mia2', title: 'Cap. 5: O recado', goal: 'Encontre a Mia na Praça Central.', talk: 'mia', coins: 150, scene: [
    ['Mia', 'A luzinha mostrou um símbolo: uma torre redonda. Só pode ser a Arena!'],
    ['Mia', 'Mas ela também apontou o Safira. A Marina cuida dos livros de lá, vença-a e descubra o que ela guarda.'],
  ] },
  { id: 'marina', title: 'Cap. 6: Segredos do Safira', goal: 'Vença Marina, no Dormitório Safira.', done: () => Save.won.marina, coins: 250, scene: [
    ['Marina', 'O meu Kraken de Sabão ficou sem brilho há três noites. Alguém sugou a luz dele.'],
    ['Marina', 'No arquivo antigo, só uma pessoa leu sobre isso: Dona Flora, do Esmeralda.'],
  ] },
  { id: 'flora', title: 'Cap. 7: As raízes lembram', goal: 'Vença Dona Flora, no Dormitório Esmeralda.', done: () => Save.won.flora, coins: 300, scene: [
    ['Dona Flora', 'O campeão da Arena, Mestre Alvo, descobriu como beber a luz das cartas para nunca perder um duelo.'],
    ['Dona Flora', 'A Fada tentou impedi-lo e foi aprisionada na Arena. Só um duelista que passou por todos os dormitórios pode abrir aquela porta.'],
    ['Dona Flora', 'A Arena está aberta para você. Vá libertá-la!'],
  ] },
  { id: 'alvo', title: 'Cap. 8: Mestre Alvo', goal: 'Vença Mestre Alvo, na Arena Arcana.', done: () => Save.won.alvo, coins: 600, card: 'anjo', scene: [
    ['Mestre Alvo', 'Impossível... Eu só queria continuar invicto. A luz das cartas me deixava forte.'],
    ['Fada Lanterna', 'Obrigada, duelista! As cartas voltam a brilhar. Leve esta carta como lembrança: o Anjo do Toque de Recolher.'],
    ['Narrador', 'O campus volta à rotina. Mas todo dia há novos duelos, novas amizades e quem sabe novos mistérios...'],
  ] },
];


// ===== Achados e Perdidos: alunos perdem coisas pelo campus; o brilho aparece quando você chega perto =====
const Achados = (() => {
  const Q = [
    { id: 'caderno', from: 'Clara', nome: 'Caderno de cartas da Clara', map: 'campus', day: 1, msg: 'Perdi meu caderno de cartas na Praça Central! Deve estar no chão, perto de algum banco. Ele brilha quando você chega perto.', ok: 'Achei o caderno da Clara! Mandei uma mensagem para ela.', thx: 'Meu caderno! Obrigada, obrigada! Toma uma ajuda para o seu deck.', coins: 120 },
    { id: 'oculos', from: 'Prof. Sol', nome: 'Óculos do Prof. Sol', map: 'rubi', day: 3, msg: 'Estou sem meus óculos há dois dias. Acho que caíram perto do Dormitório Rubi, onde passeei de manhã. Procure com calma.', ok: 'Os óculos do Prof. Sol estão com você!', thx: 'Ah, agora consigo ler o quadro. Aqui, uma carta que guardo para bons alunos.', coins: 80, card: 'tonico' },
    { id: 'pingente', from: 'Mia', nome: 'Pingente de luz da Mia', map: 'campus', day: 5, night: true, msg: 'Meu pingente de luz sumiu! Ele só brilha à noite, então procure no campus depois das 19h.', ok: 'O pingente azul brilha na sua mão.', thx: 'Meu pingente! A Fada Lanterna vai gostar de saber. Fica com isso.', coins: 150, card: 'fada' },
  ];
  const A = () => { const L = Life.L; const a = L.ach = L.ach || { off: {}, done: {}, pos: {} }; a.carry = a.carry || {}; return a; };
  const WHERE = { caderno: 'no Dormitório Âmbar', oculos: 'na Escola', pingente: 'na Praça Central' };
  const night = () => { const h = Clima.hour(); return h >= 19 || h < 5; };
  let ping = 0, fadaT = 0, fadaP = null, fadaMap = null;

  function offer() {
    const L = Life.L; if (!L.st || !L.st.intro) return;
    const a = A();
    Q.forEach(q => { if (!a.off[q.id] && L.day >= q.day) { a.off[q.id] = L.day; Life.msg(q.from, q.msg); toast('📱 Nova mensagem de ' + q.from); Save.store(); } });
  }
  function active(map) { const a = A(); return Q.find(q => a.off[q.id] && !a.carry[q.id] && !a.done[q.id] && q.map === map.id && (!q.night || night())); }
  function place(q) {
    const a = A(); if (a.pos[q.id]) return a.pos[q.id];
    const m = World.map, w = m.rows[0].length * 16, h = m.rows.length * 16;
    for (let k = 0; k < 120; k++) {
      const x = 40 + Math.random() * (w - 80), y = 50 + Math.random() * (h - 90);
      if (Math.hypot(x - World.me.px, y - World.me.py) > 160 && boxFree(x, y)) { a.pos[q.id] = [x, y]; Save.store(); return a.pos[q.id]; }
    }
    return null;
  }
  function pick(q) {
    const a = A(); a.carry[q.id] = 1; sfx('win'); toast('✨ ' + q.ok + ' Leve para ' + q.from + ' (' + WHERE[q.id] + ').');
    Life.msg('Você', 'Peguei: ' + q.nome + '. Preciso entregar para ' + q.from + ' ' + WHERE[q.id] + '.'); Save.store();
  }
  // conversa com o dono: entrega o item e recebe a recompensa
  function deliver(npc) {
    const a = A(), q = Q.find(o => a.carry[o.id] && !a.done[o.id] && o.from === npc.name); if (!q) return false;
    a.done[q.id] = 1; delete a.carry[q.id]; sfx('win');
    Save.addCoins(q.coins); let t = '+' + q.coins + ' moedas';
    if (q.card) { Save.addCard(q.card); t += ' e a carta ' + (CARDS[q.card] ? CARDS[q.card].nome : q.card); }
    Life.addPD(15); Save.store();
    World.dialog({ title: npc.name, text: q.thx + ' (' + t + ')', buttons: [{ label: 'De nada' }] });
    return true;
  }

  function update(dt) {
    const m = World.map, me = World.me; if (!m || !me) return;
    offer();
    const q = active(m);
    if (q && !World.locked) {
      const p = place(q);
      if (p) {
        const d = Math.hypot(p[0] - me.px, p[1] - me.py);
        if (d < 14) pick(q);
        else if (d < 150) { ping -= dt; if (ping <= 0) { ping = 350 + d * 9; sfx('set'); } }
      }
    }
    fada(dt, m, me);
  }
  // ----- Fada Lanterna: só aparece à noite, ao ar livre -----
  function fada(dt, m, me) {
    const on = night() && Clima.outdoor(m) && !World.locked;
    if (!on) { fadaP = null; return; }
    if (!fadaP || fadaMap !== m.id) {
      fadaMap = m.id; const w = m.rows[0].length * 16, h = m.rows.length * 16;
      for (let k = 0; k < 80; k++) { const x = 40 + Math.random() * (w - 80), y = 50 + Math.random() * (h - 90); if (Math.hypot(x - me.px, y - me.py) > 120 && boxFree(x, y)) { fadaP = { x, y, tx: x, ty: y, t: 0 }; break; } }
      return;
    }
    const f = fadaP, d = Math.hypot(f.x - me.px, f.y - me.py);
    f.t += dt;
    if (d < 70) { const k = dt / 1000 * 70, dx = f.x - me.px, dy = f.y - me.py; const nx = f.x + dx / d * k, ny = f.y + dy / d * k; if (boxFree(nx, ny)) { f.x = nx; f.y = ny; } }   // foge devagar se você correr atrás
    if (d < 24) talkFada();
  }
  function talkFada() {
    const L = Life.L, a = A(); fadaP = null;
    const first = !a.fada, today = a.fadaDay === L.day;
    a.fadaDay = L.day; a.fada = 1;
    let t = 'A Fada Lanterna sorri e deixa um pozinho de luz nas suas mãos. "Eu só saio à noite, para cuidar das cartas." Sumiu como veio.', c = 0;
    if (first) { Save.addCard('fada'); t = 'A Fada Lanterna pousa na sua mão. "Você me procurou com carinho. Fique com uma carta minha." Ela some em uma faísca azul.'; }
    else if (!today) { c = 60; Save.addCoins(c); t += ' (+' + c + ' moedas)'; }
    Save.store(); sfx('win');
    World.dialog({ title: 'Fada Lanterna', text: t, buttons: [{ label: 'Obrigado' }] });
  }
  function ents(list, g, map, me) {
    const q = active(map), a = A();
    if (q && a.pos[q.id]) {
      const p = a.pos[q.id], d = Math.hypot(p[0] - me.px, p[1] - me.py);
      if (d < 120) list.push({ k: 'achado', y: p[1], f: () => {
        const al = Math.min(1, (120 - d) / 70), T = Date.now() / 300, x = Math.round(p[0]), y = Math.round(p[1]);
        g.save(); g.globalAlpha = al; g.fillStyle = 'rgba(255,240,150,.25)'; g.beginPath(); g.ellipse(x, y - 2, 9 + Math.sin(T) * 2, 5, 0, 0, 6.3); g.fill();
        g.fillStyle = '#fff6b0'; for (let i = 0; i < 3; i++) { const s = (T + i * 2.1) % 6.28, sx = x + Math.cos(s) * 6, sy = y - 4 - Math.abs(Math.sin(s * 1.3)) * 8; g.fillRect(Math.round(sx), Math.round(sy), 1, 3); g.fillRect(Math.round(sx) - 1, Math.round(sy) + 1, 3, 1); }
        g.restore();
      } });
    }
    if (fadaP && fadaMap === map.id) { const f = fadaP; list.push({ k: 'fada', y: f.y, f: () => {
      const T = f.t / 260, x = Math.round(f.x), y = Math.round(f.y - 16 + Math.sin(T) * 3), w = Math.sin(T * 5) * 2;
      g.save(); g.fillStyle = 'rgba(120,200,255,.18)'; g.beginPath(); g.arc(x, y, 14, 0, 6.3); g.fill(); g.fillStyle = 'rgba(160,225,255,.3)'; g.beginPath(); g.arc(x, y, 8, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(210,240,255,.85)'; g.fillRect(x - 6, y - 3 - w, 4, 3); g.fillRect(x + 2, y - 3 + w, 4, 3);
      g.fillStyle = '#e8fbff'; g.fillRect(x - 2, y - 2, 4, 5); g.fillStyle = '#ffd9a8'; g.fillRect(x - 1, y - 5, 3, 3);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, Math.round(f.y), 5, 2, 0, 0, 6.3); g.fill(); g.restore();
    } }); }
  }
  // resumo para o diário: pista, onde procurar ou entregar
  function state() {
    const a = A(), out = [];
    Q.forEach(q => {
      if (!a.off[q.id]) return;
      const t = '🔎 ' + q.nome;
      if (a.done[q.id]) out.push({ done: 1, t, s: 'Entregue para ' + q.from + '.' });
      else if (a.carry[q.id]) out.push({ t, s: 'Você já tem o item. Entregue para ' + q.from + ' ' + WHERE[q.id] + '.' });
      else out.push({ t, s: q.msg + (q.night && !night() ? ' (Agora é dia: espere anoitecer.)' : '') });
    });
    return out;
  }
  return { update, ents, deliver, state, Q };
})();


// ===== Quiz de duelo do Prof. Sol: ensina as regras com perguntas e explicações =====
const QuizSol = (() => {
  const B = [
    ['Com quantos pontos de vida (LP) cada duelista começa?', '4000', '2000', '8000', 'Cada duelista começa com 4000 LP. Zerou a vida, perdeu.'],
    ['Seu monstro ataca em ATK e o outro também está em ATK. Quem vence?', 'O de ATK maior; o dono do perdedor perde a diferença', 'Sempre quem atacou', 'O de nível mais alto', 'O maior ATK vence. O perdedor cai e o dono dele perde a diferença de vida.'],
    ['Você ataca um monstro em DEF e seu ATK é menor que a DEF dele. O que acontece?', 'Você perde a diferença de vida', 'O defensor cai', 'Nada acontece', 'ATK menor que a DEF: quem atacou perde a diferença e o defensor fica.'],
    ['Quando o ataque vai direto na vida do oponente?', 'Quando ele não tem monstros em campo', 'Quando você tem mais ATK', 'Só com magias', 'Sem monstros do outro lado, o ataque acerta direto a vida.'],
    ['Quantos monstros você pode invocar por turno?', '1', '2', '3', 'Só 1 invocação por turno. Escolha bem qual vai entrar.'],
    ['Um monstro de nível 5 ou 6 precisa de quê?', 'Um sacrifício', 'Dois sacrifícios', 'Nenhum', 'Nível 1 a 4 entra livre, 5 e 6 pedem 1 sacrifício e 7 ou mais pedem 2.'],
    ['Um monstro de nível 7 ou mais precisa de quantos sacrifícios?', '2', '1', '3', 'Nível 7 ou mais pede 2 sacrifícios. Vale a pena: são os monstros mais fortes.'],
    ['O que acontece no 1º turno do duelo?', 'Ninguém ataca', 'Só o primeiro jogador ataca', 'Todos atacam', 'No 1º turno ninguém ataca. Use-o para montar o campo.'],
    ['Quando um monstro recém-invocado pode atacar?', 'No turno seguinte', 'Na hora', 'Só em DEF', 'Monstro recém-invocado só ataca no turno seguinte.'],
    ['Quantas zonas de armadilha você tem?', '3', '1', '5', 'São 3 zonas. Se estiverem cheias, não dá para colocar outra.'],
    ['Quando a armadilha do oponente pode ser ativada?', 'Quando você declara um ataque', 'Quando você compra uma carta', 'Só no fim do turno', 'A armadilha é ativada quando o ataque é declarado. Cuidado com campos de armadilhas fechadas.'],
    ['Quantas vezes você pode usar a habilidade num duelo?', '1 vez', 'Todo turno', '3 vezes', 'A habilidade vale 1 vez por duelo. Guarde para a hora certa.'],
    ['Na chuva, quem ganha +300 de ATK?', 'Aqua, Peixe e Serpente Marinha', 'Piro e Planta', 'Fada e Inseto', 'Chuva ao ar livre dá +300 ATK aos tipos de água, para os dois lados.'],
    ['À noite (19h às 5h), quem ganha +300 de ATK?', 'Fada, Besta Alada e Inseto', 'Aqua e Peixe', 'Rocha e Máquina', 'À noite os tipos Fada, Besta Alada e Inseto ganham +300 ATK, em duelos contra a IA.'],
    ['Com sol forte (10h às 16h, ao ar livre), quem ganha +300 de ATK?', 'Piro e Planta', 'Fada e Besta Alada', 'Aqua e Peixe', 'Sol forte beneficia Piro e Planta, para os dois lados.'],
    ['O bônus de clima vale para quem?', 'Para os dois duelistas', 'Só para você', 'Só para o oponente', 'O bônus é por tipo e vale para os dois lados. Monte o deck pensando no tempo.'],
    ['Quantas cartas você compra no começo do seu turno?', '1', '2', '3', 'Você compra 1 carta por turno, antes de invocar.'],
    ['O que o botão Fim do turno faz?', 'Passa a vez para o oponente', 'Desiste do duelo', 'Compra uma carta', 'Quando terminar suas jogadas, toque em Fim do turno.'],
  ];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function start() {
    const L = Life.L, qs = shuffle(B.slice()).slice(0, 5);
    if (typeof Loja !== 'undefined' && Loja.bell) Loja.bell(0.06);
    World.dialog({ title: 'Prof. Sol', text: 'Atenção, turma! Cada setor responde uma pergunta. Você fala por todos: vale a nota da sala inteira.', buttons: [{ label: 'Começar', fn: () => setTimeout(() => ask(qs, 0, 0, L.quizDia === L.day), 30) }, { label: 'Agora não', alt: true }] });
  }
  function ask(qs, i, ok, again) {
    if (i >= qs.length) return end(ok, again);
    const q = qs[i], opts = shuffle([q[1], q[2], q[3]]);
    World.dialog({ title: 'Setor ' + ['Rubi', 'Âmbar', 'Safira', 'Esmeralda'][i % 4] + ' · pergunta ' + (i + 1) + '/5', text: q[0], buttons: opts.map(o => ({ label: o, fn: () => setTimeout(() => {
      const hit = o === q[1]; sfx(hit ? 'win' : 'click');
      World.dialog({ title: hit ? 'Correto!' : 'Quase!', text: (hit ? '' : 'A resposta era: ' + q[1] + '. ') + q[4], buttons: [{ label: i < 4 ? 'Próxima' : 'Ver resultado', fn: () => setTimeout(() => ask(qs, i + 1, ok + (hit ? 1 : 0), again), 30) }] });
    }, 30) })) });
  }
  function end(ok, again) {
    const L = Life.L; let t = 'Você acertou ' + ok + ' de 5. ';
    if (again) t += 'O prêmio de hoje você já recebeu, mas treinar sempre ajuda.';
    else if (ok >= 3) { const pd = ok === 5 ? 8 : 4, c = ok === 5 ? 80 : 30; L.quizDia = L.day; Life.addPD(pd); Save.addCoins(c); Save.store(); t += 'Prêmio: +' + pd + ' PD e +' + c + ' moedas.' + (ok === 5 ? ' Nota máxima!' : ''); }
    else t += 'Tente de novo: o prêmio sai com 3 acertos.';
    if (ok >= 3) { t += ' A turma aplaude!'; if (typeof Loja !== 'undefined' && Loja.bell) Loja.bell(0.05); }
    World.dialog({ title: 'Prof. Sol', text: t, buttons: [{ label: 'Outra rodada', fn: () => setTimeout(start, 30) }, { label: 'Sair', alt: true }] });
  }
  return { start };
})();


// ===== Sala de aula viva: alunos olham em volta, cochicham, dormem na chuva; mesa de duelo e mural de ranking =====
const Sala = (() => {
  const on = () => World.map && World.map.id === 'escola';
  const dk = n => { const m = /^d_(rubi|ambar|safira|esm)/.exec(n.spr || ''); return m ? m[1] : null; };
  const NOME = { rubi: 'Rubi', ambar: 'Âmbar', safira: 'Safira', esm: 'Esmeralda' };
  const hash = id => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; };
  let chuva = false, ck = 0;
  function update(dt) {
    if (!on()) return;
    const now = performance.now(), me = World.me;
    if (now > ck) { ck = now + 3000; chuva = Clima.kind === 'rain' || Clima.kind === 'storm'; }
    World.map.npcs.forEach(n => {
      if (!n.sala) { if (n.id === World.map.npcs[0].id && now > (n._lt || 0)) { n._lt = now + 5000 + Math.random() * 4000; n.dir = ['south', 'south', 'south-east', 'south-west'][Math.floor(Math.random() * 4)]; } return; }
      const sl = chuva && hash(n.id) % 4 === 0 && Math.hypot(n.x * 16 + 8 - me.px, n.y * 16 + 12 - me.py) > 38;
      n._zz = sl;
      if (now < (n._lt || 0)) return;
      n._lt = now + 3500 + Math.random() * 8000;
      const r = Math.random();
      n.dir = sl ? 'north' : r < 0.68 ? 'north' : r < 0.78 ? 'north-east' : r < 0.88 ? 'north-west' : r < 0.94 ? 'east' : 'west';   // olha em volta ou cochicha com o vizinho
    });
  }
  function ents(list, g, map) {
    if (!on()) return;
    map.npcs.forEach(n => { if (!n._zz) return; const fy = n.y * 16 + 12, x = n.x * 16 + 8;
      list.push({ k: 'zz', y: fy + 2, f: () => { const T = Date.now() / 500 + n.x; g.save(); g.fillStyle = '#e8f6ff'; g.strokeStyle = '#27405f'; g.lineWidth = 2; g.font = 'bold 6px monospace'; g.textAlign = 'center'; const yy = fy - 38 + Math.sin(T) * 1.5; g.strokeText('Zz', x + 6, yy); g.fillText('Zz', x + 6, yy); g.restore(); } }); });
  }
  function ranking() {
    const tot = {}, win = {};
    World.map.npcs.forEach(n => { if (!n.sala) return; const k = dk(n); if (!k) return; tot[k] = (tot[k] || 0) + 1; if (Save.won[n.id]) win[k] = (win[k] || 0) + 1; });
    const rows = Object.keys(tot).map(k => ({ k, w: win[k] || 0, t: tot[k] })).sort((a, b) => b.w / b.t - a.w / a.t);
    const t = rows.map((r, i) => (i + 1) + 'º ' + NOME[r.k] + ': ' + r.w + ' de ' + r.t + ' vencidos').join(' · ');
    World.dialog({ title: 'Mural: ranking dos setores', text: t + '. Vença os alunos de cada setor para subir o seu dormitório.', buttons: [{ label: 'Ok' }] });
  }
  function demo() {
    const L = Life.L, P = [
      'Vamos simular um turno. Você compra 1 carta no começo da vez e olha a mão.',
      'Invoque 1 monstro por turno. Nível 1 a 4 entra livre, 5 e 6 pedem 1 sacrifício, 7 ou mais pedem 2.',
      'No 1º turno ninguém ataca. Aproveite para colocar até 3 armadilhas viradas para baixo.',
      'A partir do 2º turno, ataque. ATK maior vence e o perdedor paga a diferença. Sem monstros do outro lado, o ataque vai direto na vida.',
      'Chuva, sol e noite dão +300 ATK a certos tipos, para os dois lados. Use a habilidade 1 vez por duelo e termine com Fim do turno.'
    ];
    const step = i => {
      if (i >= P.length) {
        let t = 'Foi isso. Agora mostre na prática: desafie um aluno.';
        if (L.demoDia !== L.day) { L.demoDia = L.day; Life.addPD(3); Save.store(); t += ' (+3 PD pela aula de demonstração)'; }
        World.dialog({ title: 'Prof. Sol', text: t, buttons: [{ label: 'Valeu, professor' }] }); return;
      }
      World.dialog({ title: 'Demonstração ' + (i + 1) + '/' + P.length, text: P[i], buttons: [{ label: i < P.length - 1 ? 'Próximo' : 'Concluir', fn: () => setTimeout(() => step(i + 1), 30) }, { label: 'Sair', alt: true }] });
    };
    if (typeof Loja !== 'undefined' && Loja.bell) Loja.bell(0.05);
    step(0);
  }
  function interact(m, hasBest) {
    if (!on() || hasBest) return false;
    if (m.px > 316 && m.px < 388 && m.py > 560 && m.py < 600) { demo(); return true; }      // mesa de duelo
    if (m.px > 44 && m.px < 124 && m.py > 74 && m.py < 108) { ranking(); return true; }     // mural
    return false;
  }
  return { update, ents, interact };
})();

;
