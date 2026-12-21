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
