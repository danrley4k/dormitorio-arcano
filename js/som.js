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
