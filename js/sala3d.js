'use strict';
// Quartos em 3D de verdade (Three.js carregado só ao entrar num quarto). A lógica (tiles, colisão, duelos) não muda:
// o chão, as paredes e os cartazes são desenhados uma vez em perspectiva, e cada móvel vira um sprite que ordena com os personagens.
// Os personagens são projetados na mesma câmera (posição e tamanho mudam com a profundidade).
const Sala3D = (() => {
  const CW = 208, K = 3, TSZ = 16;
  const cw = map => map.rows[0].length * TSZ, ch = map => Math.round(map.rows[0].length * TSZ * 0.78);
  const CORES = { rubi: ['piso_madeira', 'parede_fundo'], ambar: ['piso_claro', 'parede_papel'], safira: ['piso_pedra', 'parede_tijolo'], esmeralda: ['piso_claro', 'parede_fundo'] };
  // móveis por letra do mapa: imagem, largura em tiles, fração da altura onde fica o tampo (para objetos em cima), objetos em cima
  const PPT = 26;   // pixels da arte por tile (a escala é igual para todos os móveis; f ajusta uma peça)
  const DEF = {
    B: { b: 'cama', f: 1, dx: 1.0, top: 0.55, sobre: [['ursinho', 0.3, -0.5]] },
    T: { b: 'escrivaninha', f: 0.78, dx: 1.0, top: 0.62, sobre: [['livros', 0.35, -0.45], ['pocao', 0.2, 0.4], ['abajur', 0.35, 0.05]] },
    M: { b: 'guardaroupa', f: 0.62 }, L: { b: 'estante', f: 0.62 }, Q: { b: 'comoda', f: 0.62 }, F: { b: 'vaso', f: 0.8 },
    P: { b: 'vaso', f: 0.75, dx: 0.5 },
  };
  const nomeDe = (d, tx, half, ty) => 'm_' + d.b + '_south';
  const ALT = 5.2, CACHE = {};
  let THREE = null, R = null;

  const imgP = n => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = 'img/quarto/' + n + '.png'; });
  function crop(im) {   // recorta pela caixa dos pixels visíveis (a base do móvel encosta no chão)
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 8) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
  }
  const mkTex = (cv, rx, ry) => { const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } t.needsUpdate = true; return t; };

  async function build(map) {
    if (map._r3) return map._r3;
    const cor = map.id.split('_')[0], key = cor + '|' + map.rows.join('');
    const fim = r => { map._r3 = r; if (typeof World !== 'undefined' && World.map === map && World.resize) World.resize(); return r; };
    // só uma sala 3D fica pronta na memória (cada uma pesa ~85 MB): as outras são soltas e refeitas se o jogador voltar
    if (typeof MAPS !== 'undefined') for (const id in MAPS) { const m = MAPS[id]; if (m !== map && m._r3) { const k2 = id.split('_')[0] + '|' + m.rows.join(''); if (k2 !== key) { delete CACHE[k2]; m._r3 = null; m._b3 = null; m._bm = null; } } }
    if (CACHE[key]) return fim(await CACHE[key]);
    return fim(await (CACHE[key] = make(map, cor)));
  }

  async function make(map, cor) {
    if (!THREE) THREE = await import('./three.module.js');
    const [pn, wn] = CORES[cor] || CORES.rubi;
    const names = new Set(['m_parede_reta', 'm_parede_janela', 'quadro', 'tocha']);
    map.rows.forEach(r => [...r].forEach((ch, tx) => { const d = DEF[ch]; if (d) { names.add(nomeDe(d, tx, map.rows[0].length / 2, 3)); names.add(nomeDe(d, tx, 0, 1)); (d.sobre || []).forEach(s => names.add(s[0])); } }));
    const IM = {}; const chaoP = Promise.all([imgP('chao'), fetch('img/quarto/chao.json').then(r => r.json())]);
    await Promise.all([...names].map(async n => { const i = await imgP(n); if (i) IM[n] = n.endsWith('_t') ? i : crop(i); }));
    const CWm = cw(map), CHm = Math.round(cw(map) * 1.9), W = CWm * K, H = CHm * K;
    if (!R) { R = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); }
    R.setSize(W, H, false);
    // câmera alta e inclinada. Unidade = 1 tile; x para a direita, z para a frente (a linha y do mapa)
    const X0 = 1, X1 = map.rows[0].length - 1, Z0 = 1, Z1 = map.rows.length - 1, cxr = (X0 + X1) / 2, zc = (Z0 + Z1) / 2, kk = (X1 - X0) / 11, asp = (ch(map) / cw(map)) / (0.5 + 0.0345 * 7) * 0.75 / (150 / 208) * 0.75;
    const cam = new THREE.PerspectiveCamera(2 * Math.atan(0.37 / (CWm / CHm)) * 180 / Math.PI, W / H, 0.1, 100);
    cam.position.set(cxr, 1.0 + 17.2 * kk, zc - 0.1 + 10.8 * kk); cam.lookAt(cxr, 1.0, zc - 0.1); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const pitch = Math.atan2(cam.position.y - 1.0, cam.position.z - (zc - 0.1)), fixH = 1 / Math.cos(pitch);
    const bm = (t, c = 0xffffff, tr) => new THREE.MeshBasicMaterial({ map: t, color: c, transparent: !!tr, alphaTest: tr ? 0.4 : 0 });
    const scn = new THREE.Scene(), roomG = new THREE.Group(); scn.add(roomG);
    const TINT = { rubi: [0xffffff, 0xffffff], ambar: [0xfff0cf, 0xffe9b0], safira: [0xb4c2e6, 0x9db2e8], esmeralda: [0xd6ecbf, 0xaee3a6] }[cor] || [0xffffff, 0xffffff];
    // chão: tileset do PixelLab (madeira + tapete vermelho com borda dourada), montado por tiles de canto (Wang)
    const [chImg, chMeta] = await chaoP, TS32 = 32, nx = X1 - X0, nz = Z1 - Z0;
    const fc = document.createElement('canvas'); fc.width = nx * TS32; fc.height = nz * TS32; const fg = fc.getContext('2d'); fg.imageSmoothingEnabled = false;
    const rx0 = Math.round(nx / 2) - 3, rx1 = rx0 + 6, ry0 = Math.round(nz / 2) - 3, ry1 = ry0 + 4;   // vértices do tapete
    const up = (vx, vy) => vx >= rx0 && vx <= rx1 && vy >= ry0 && vy <= ry1 ? 'u' : 'l';
    const byK = {}; chMeta.forEach(t => { byK[t.k] = t; });
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const t = byK[up(i, j) + up(i + 1, j) + up(i, j + 1) + up(i + 1, j + 1)] || byK.llll; if (!t || !chImg) continue;
      const lisa = t.k === 'llll', h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, r1 = h - Math.floor(h), r2 = (h * 7.3) - Math.floor(h * 7.3), r3 = (h * 3.7) - Math.floor(h * 3.7);
      fg.save(); fg.translate(i * TS32 + TS32 / 2, j * TS32 + TS32 / 2);
      if (lisa) { fg.scale(r1 < 0.5 ? -1 : 1, r2 < 0.5 ? -1 : 1); if (r3 < 0.25) { fg.rotate(Math.PI); }   // madeira lisa: espelha, gira e desloca (com volta) cada tile
        const ox = Math.floor(r3 * 97 % 1 * TS32), oy = Math.floor(r1 * 53 % 1 * TS32); fg.beginPath(); fg.rect(-TS32 / 2, -TS32 / 2, TS32, TS32); fg.clip();
        for (let a = 0; a <= 1; a++) for (let b = 0; b <= 1; b++) fg.drawImage(chImg, t.x, t.y, TS32, TS32, -TS32 / 2 - ox + a * TS32, -TS32 / 2 - oy + b * TS32, TS32, TS32); }
      else fg.drawImage(chImg, t.x, t.y, TS32, TS32, -TS32 / 2, -TS32 / 2, TS32, TS32);
      fg.restore();
      if (lisa) { const d = (r2 - 0.5) * 0.3; fg.fillStyle = d > 0 ? 'rgba(255,230,190,' + d + ')' : 'rgba(20,8,0,' + (-d) + ')'; fg.fillRect(i * TS32, j * TS32, TS32, TS32); }   // cada tábua com um tom um pouco diferente
    }
    // manchas largas de luz e sombra no chão todo (quebra o padrão de longe)
    for (let k = 0; k < 60; k++) { const h = Math.sin(k * 91.7 + 3.1) * 43758.5453, u = h - Math.floor(h), v = (h * 5.1) - Math.floor(h * 5.1), w = (h * 2.3) - Math.floor(h * 2.3), rr = 25 + w * 70, gr = fg.createRadialGradient(u * fc.width, v * fc.height, 0, u * fc.width, v * fc.height, rr);
      const cl = k % 2 ? '255,225,170' : '25,10,0'; gr.addColorStop(0, 'rgba(' + cl + ',' + (k % 2 ? 0.14 : 0.22) + ')'); gr.addColorStop(1, 'rgba(' + cl + ',0)'); fg.fillStyle = gr; fg.fillRect(0, 0, fc.width, fc.height); }
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(nx, nz), bm(mkTex(fc), TINT[0])); fl.rotation.x = -Math.PI / 2; fl.position.set((X0 + X1) / 2, 0, (Z0 + Z1) / 2); roomG.add(fl);
    // paredes: painéis de madeira do PixelLab (rodapé e viga no alto), emendados lado a lado; a janela é um painel próprio
    const trimX = c => { const o = document.createElement('canvas'); o.width = c.width - 6; o.height = c.height; o.getContext('2d').drawImage(c, 3, 0, o.width, o.height, 0, 0, o.width, o.height); return o; };
    const pr = trimX(crop(IM.m_parede_reta)), pj = trimX(crop(IM.m_parede_janela)), segW = ALT * pr.width / pr.height * 0.75;
    const wallTex = (len, jan) => { const n = Math.max(1, Math.round(len / segW)), c = document.createElement('canvas'); c.width = n * pr.width; c.height = pr.height; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      for (let k = 0; k < n; k++) g.drawImage(jan === k ? pj : pr, k * pr.width, 0, pr.width, pr.height); return mkTex(c); };
    const nWB = Math.max(1, Math.round((X1 - X0) / segW)), wb = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ALT), bm(wallTex(X1 - X0, Math.min(nWB - 1, Math.round(nWB * 0.62))), TINT[1])); wb.position.set((X0 + X1) / 2, ALT / 2, Z0); roomG.add(wb);
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(Z1 - Z0, ALT), bm(wallTex(Z1 - Z0, -1), new THREE.Color(TINT[1]).multiplyScalar(0.82))); wl.rotation.y = Math.PI / 2; wl.position.set(X0, ALT / 2, (Z0 + Z1) / 2); roomG.add(wl);
    const wr = new THREE.Mesh(new THREE.PlaneGeometry(Z1 - Z0, ALT), bm(wallTex(Z1 - Z0, -1), new THREE.Color(TINT[1]).multiplyScalar(0.66))); wr.rotation.y = -Math.PI / 2; wr.position.set(X1, ALT / 2, (Z0 + Z1) / 2); roomG.add(wr);
    const sprite = (n, w, x, y, z, flat) => {   // plano com a imagem recortada; em pé (de frente para a câmera) ou deitado no chão
      const cv = IM[n]; if (!cv) return null; const h = w * cv.height / cv.width;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bm(mkTex(cv), 0xffffff, true));
      if (flat) { m.rotation.x = -Math.PI / 2; m.scale.y = 1.35; m.position.set(x, 0.02, z); }
      else { m.scale.y = fixH; m.position.set(x, y + h * fixH / 2, z); }
      m.userData.h = h * fixH; return m;
    };
    const cart = (par, pos, w, y, n) => { const cv = IM[n]; if (!cv) return; const h = w * cv.height / cv.width, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bm(mkTex(cv), 0xffffff, true));
      if (par === 'e') { m.rotation.y = Math.PI / 2; m.position.set(X0 + 0.02, y, pos); } else if (par === 'd') { m.rotation.y = -Math.PI / 2; m.position.set(X1 - 0.02, y, pos); } else m.position.set(pos, y, Z0 + 0.02); roomG.add(m); };
    // peças da decoração fixa (paredes e chão)
    cart('f', cxr - 1.2, 0.8, 2.6, 'tocha'); cart('f', cxr + 5.2, 0.8, 2.6, 'tocha'); cart('f', cxr - 2.9, 0.8, 2.6, 'quadro');
    [3.0, 5.6, 8.0, 11.5, 14.5, 17.5].forEach((z, i) => { cart('e', z, i % 2 ? 0.8 : 1.0, 2.3, 'quadro'); cart('d', z + 0.2, i % 2 ? 1.0 : 0.8, 2.3, 'quadro'); });
    const tr = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * CWm, (1 - v.y) / 2 * CHm]; };
    const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
    const grab = (opaque) => { R.render(scn, cam); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (opaque) { x.fillStyle = '#05060f'; x.fillRect(0, 0, W, H); } x.drawImage(R.domElement, 0, 0); return c; };
    R.setClearColor(0x05060f, 1);
    const fundo = grab(true);
    // móveis: um sprite por peça (com o que fica em cima), renderizado sozinho, com transparência
    roomG.visible = false; R.setClearColor(0x000000, 0);
    const pecas = [];
    for (let ty = 0; ty < map.rows.length; ty++) for (let tx = 0; tx < map.rows[ty].length; tx++) {
      const d = DEF[map.rows[ty][tx]]; if (!d) continue;
      const g = new THREE.Group(); scn.add(g);
      const half = map.rows[0].length / 2, lat = false, nm = nomeDe(d, tx, half, ty), cv0 = IM[nm]; if (!cv0) { scn.remove(g); continue; }
      const wP = cv0.width / PPT * (d.f || 1);
      let cx = tx + (d.dx || 0.5), z = ty + 0.9;
      if (lat) { const e = tx < half; cx = e ? X0 + wP / 2 + 0.05 : X1 - wP / 2 - 0.05; z = ty + 0.9; }   // encostado na parede lateral, virado para o quarto
      const p = sprite(nm, wP, cx, 0, z); if (!p) { scn.remove(g); continue; } g.add(p);
      (d.sobre || []).forEach(s => { const o = sprite(s[0], s[1], cx + s[2] * wP * 0.5, p.userData.h * (d.top || 0.7), z + 0.02); o && g.add(o); });
      const full = grab(false), x = full.getContext('2d'), dd = x.getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (dd[(y * W + xx) * 4 + 3] > 8) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      scn.remove(g);
      if (x1 < x0) continue;
      const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(full, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
      pecas.push({ cv: o, x: x0 / K, y: y0 / K, w: o.width / K, h: o.height / K, s: ty * TSZ + 14 });
    }
    // corta a imagem rente ao quarto (sem faixa vazia): o quarto preenche a altura toda
    const pts = [[X0, 0, Z0], [X1, 0, Z0], [X0, 0, Z1], [X1, 0, Z1], [X0, ALT, Z0], [X1, ALT, Z0], [X0, ALT, Z1], [X1, ALT, Z1]].map(p => tr(p[0], p[1], p[2]));
    const topPx = Math.min(...pts.map(p => p[1])), botPx = Math.max(...pts.map(p => p[1]));
    const dy0 = Math.max(0, Math.floor((topPx - 14) * K)), dy1 = Math.min(H, Math.ceil((botPx + 2) * K)), CHf = (dy1 - dy0) / K;
    const crp = document.createElement('canvas'); crp.width = W; crp.height = dy1 - dy0; crp.getContext('2d').drawImage(fundo, 0, dy0, W, dy1 - dy0, 0, 0, W, dy1 - dy0);
    pecas.forEach(p => { p.y -= dy0 / K; });
    const proj = (fx, fy) => { const X = fx / TSZ, Z = fy / TSZ, a = tr(X, 0, Z), b = tr(X + 1, 0, Z); return [a[0], a[1] - dy0 / K, (b[0] - a[0]) / TSZ]; };
    return { fundo: crp, pecas, proj, cw: CWm, ch: CHf };
  }

  // sprites dos móveis, ordenados com os personagens pela linha do chão
  function ents(list, g, map) {
    const r = map._r3; if (!r) return;
    r.pecas.forEach(p => list.push({ k: 'objetos', y: p.s, f: () => g.drawImage(p.cv, 0, 0, p.cv.width, p.cv.height, Math.round(p.x), Math.round(p.y), Math.round(p.w), Math.round(p.h)) }));
  }
  // desenha uma entidade (personagem) projetada: posição e tamanho vêm da câmera 3D
  function wrap(g, map, ex, ey, f) {
    const r = map._r3; if (!r || ex == null) { f(); return; }
    const [u, v, k] = r.proj(ex, ey);
    g.save(); g.translate(u, v); g.scale(k, k); g.translate(-ex, -ey); f(); g.restore();
  }
  return { CW, cw, ch, build, ents, wrap, proj: (map, x, y) => map._r3 ? map._r3.proj(x, y) : null };
})();
