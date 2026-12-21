'use strict';
// ---------- árvores e mato do PixelLab: várias espécies animadas (brisa e vento), sem repetir vizinhas ----------
// imagens em img/dorm/arv/<especie>_a.png (brisa) e _b.png (vento), uma faixa horizontal de quadros
const ah = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
// ritmo próprio de cada planta (0,7x a 1,3x), para não balançarem todas juntas
const arvRit = ph => { const s = Math.sin(ph * 12.9898 + 4.1) * 43758.5453; return 0.7 + 0.6 * (s - Math.floor(s)); };
const Arv = {
  M: { carvalho: [171, 157, 16, 16], betula: [126, 154, 16, 16], salgueiro: [152, 152, 16, 16], abeto: [83, 152, 16, 16], pinheiro: [77, 163, 8, 8], tilia: [156, 143, 16, 16], nogueira: [170, 150, 16, 16], castanheiro: [166, 153, 16, 16], freixo: [147, 153, 16, 16], olmo: [170, 151, 16, 16], alamo: [49, 152, 16, 16], mato: [47, 52, 8, 0] },
  // o tipo sorteado no mapa (carvalho, pinheiro, betula) vira uma destas espécies
  POOL: { carvalho: ['carvalho', 'nogueira', 'castanheiro', 'olmo', 'freixo', 'tilia'], pinheiro: ['abeto', 'pinheiro'], betula: ['betula', 'salgueiro', 'alamo'] },
  // espécies de cara parecida (copa larga e escura, copa clara, conífera, copa fina) para não ficarem lado a lado
  SIM: { carvalho: 'e', nogueira: 'e', castanheiro: 'e', olmo: 'e', freixo: 'c', tilia: 'c', abeto: 'k', pinheiro: 'k', betula: 'f', alamo: 'f', salgueiro: 's' },
  I: {}, R: {}, BM: new Map(),
  // a imagem já decodificada e pronta para a placa de vídeo (mesmos pixels): desenhar dela é mais barato em celular do que da imagem comum
  px(i) { return (i && Arv.BM.get(i)) || i; },
  pre(i) { if (!i || !window.createImageBitmap) return; const go = () => createImageBitmap(i, { colorSpaceConversion: 'none' }).then(b => Arv.BM.set(i, b)).catch(() => {}); if (i.complete && i.naturalWidth) go(); else i.addEventListener('load', go, { once: true }); },
  load() {
    Object.keys(Arv.M).forEach(n => {
      const mk = suf => { const i = new Image(); i.src = 'img/dorm/arv/' + n + suf + '.png'; return i; };
      Arv.I[n] = n === 'mato' ? { a: mk(''), b: null } : { a: mk('_a'), b: mk('_b') };
      Arv.pre(Arv.I[n].a); Arv.pre(Arv.I[n].b);
    });
  },
  // dados prontos da espécie: quadro parado (para a sombra e a máscara de opacidade)
  get(n) {
    let r = Arv.R[n]; if (r) return r;
    const im = Arv.I[n], m = Arv.M[n]; if (!im || !im.a.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = m[0]; c.height = m[1]; const q = c.getContext('2d'); q.drawImage(im.a, 0, 0, m[0], m[1], 0, 0, m[0], m[1]);
    const d = q.getImageData(0, 0, m[0], m[1]).data, mask = new Uint8Array(m[0] * m[1]); for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    return (Arv.R[n] = { w: m[0], h: m[1], na: m[2], nb: m[3], still: c, mask });
  },
  // sorteia a espécie de cada árvore: a que menos aparece ao redor (6 tiles), com desempate fixo por posição
  assign(map) {
    const done = [];
    (map.trees || []).forEach(t => {
      const pool = Arv.POOL[t[2]]; if (!pool) return;
      let best = null, bs = 1e9;
      pool.forEach((sp, i) => {
        let s = 0; done.forEach(o => { const d = Math.hypot(o[0] - t[0], o[1] - t[1]), k = o[3] === sp ? 1 : Arv.SIM[o[3]] && Arv.SIM[o[3]] === Arv.SIM[sp] ? 0.45 : 0; if (k) s += k * (d < 6 ? 12 : d < 9 ? 6 : d < 13 ? 2 : 0); });   // mesma espécie pesa 1, espécie de cara parecida pesa 0,45
        s += ah(t[0] * 7 + i, t[1] * 13 + 3) * 2;
        if (s < bs) { bs = s; best = sp; }
      });
      t[3] = best; done.push(t);
    });
  },
  // quadro atual da animação (a sombra balança junto com a copa)
  frame(sp, t, ph, wind) {
    const r = Arv.get(sp); if (!r) return null;
    const im = Arv.I[sp], strong = wind > 0.62 && r.nb, n = strong ? r.nb : r.na, fps = strong ? 9 : 6.5;
    return { im: strong ? im.b : im.a, f: Math.floor(t * fps * arvRit(ph) + ph * 5) % n, r };
  },
  // desenha o quadro da animação: brisa com pouco vento, vento médio com vento forte
  draw(g, sp, x, y, t, ph, wind) {
    const r = Arv.get(sp); if (!r) return false;
    const im = Arv.I[sp], strong = wind > 0.62 && r.nb;
    const n = strong ? r.nb : r.na, fps = strong ? 9 : 6.5, f = Math.floor(t * fps * arvRit(ph) + ph * 5) % n;
    g.drawImage(Arv.px(strong ? im.b : im.a), f * r.w, 0, r.w, r.h, x, y, r.w, r.h);
    return true;
  },
  // o ponto (wx, wy) do mundo cai num pixel da árvore?
  hit(b, wx, wy) {
    const r = Arv.R[b.sp]; if (!r) return false;
    const ix = Math.floor(wx - b.x), iy = Math.floor(wy - b.y);
    return ix >= 0 && iy >= 0 && ix < r.w && iy < r.h && r.mask[iy * r.w + ix] === 1;
  },
  // mato alto espalhado pelos gramados, sem colisão
  mato(map) {
    if (map._mato) return map._mato;
    const L = map._mato = [];
    if (!(map.fac && map.fac.yard && Arv.get('mato'))) return L;
    const ps = map.fac._ps || (map.fac._ps = new Set(map.fac.pset || [])), H = map.rows.length, W = map.rows[0].length;
    for (let y = 15; y < H - 2; y++) for (let x = 1; x < W - 1; x++) {
      if (ah(x * 31 + 5, y * 17 + 9) > 0.02 || ps.has(x + ',' + y)) continue;
      const px = x * TS + 4 + ah(x, y + 1) * 8, py = y * TS + 12;
      if (!boxFree(px, py) || !boxFree(px - 6, py) || !boxFree(px + 6, py)) continue;
      L.push({ x: px, y: py, ph: ah(x + 3, y + 5) * 6.28 });
    }
    return L;
  },
  drawMato(g, o, t, wind, near) {
    const r = Arv.R.mato, im = Arv.I.mato.a, f = Math.floor(t * (near ? 13 : 4 + wind * 5) * arvRit(o.ph) + o.ph * 3) % r.na;
    const sx = Math.round(o.x - r.w / 2), sy0 = Math.round(o.y - r.h + 1);
    comboShadow(g, im, [f * r.w, 0, r.w, r.h], f, sx, sy0, r.w, r.h, o.x, o.y - 1, [[Math.round(r.w * 0.32), 2, 0.26]], 0.42);
    g.drawImage(Arv.px(im), f * r.w, 0, r.w, r.h, Math.round(o.x - r.w / 2), Math.round(o.y - r.h + 1), r.w, r.h);
  },
};
Arv.load();
