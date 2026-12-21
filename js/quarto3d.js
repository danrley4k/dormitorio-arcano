// Quarto em perspectiva montado por código. Tamanho ajustável (cols = largura em peças, fundo = profundidade em peças).
// Chão, parede e móveis são peças separadas (img/quarto/*.png): mudar o tamanho não mexe em nenhuma peça.
class Quarto3D {
  constructor(cv, o) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
    this.o = Object.assign({ cols: 4, fundo: 3, piso: 'piso_madeira', parede: 'parede_fundo' }, o || {});
    this.img = {}; this.itens = []; this.sobre = []; this.cartazes = [];
  }
  load(names) {
    return Promise.all(names.map(n => new Promise(r => {
      const i = new Image(); i.onload = () => { this.img[n] = i; r(); }; i.onerror = r; i.src = 'img/quarto/' + n + '.png';
    })));
  }
  _tex(n) {
    const i = this.img[n]; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 8) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const tr = /^(piso|parede)/.test(n) ? 1 : 0; x0 += tr; y0 += tr; x1 -= tr; y1 -= tr;
    const w = x1 - x0 + 1, h = y1 - y0 + 1; const o = x.getImageData(x0, y0, w, h);
    return { w, h, d: o.data };
  }
  geo() {
    const W = this.cv.width, H = this.cv.height, g = {};
    g.W = W; g.H = H; g.cx = W / 2; g.bw = W * 0.56; g.by0 = H * 0.06; g.by1 = H * 0.5; g.y0 = g.by0 + (g.by1 - g.by0) * 0.62;
    g.smax = (H - g.y0) / (g.by1 - g.y0); g.zf = 1 / g.smax; g.tile = g.bw / this.o.cols;
    return g;
  }
  sOf(z, g) { return 1 / (g.zf + (1 - g.zf) * z); }
  draw() {
    const g = this.geo(), ctx = this.ctx, W = g.W, H = g.H, Wm = this.o.cols, Dm = this.o.fundo;
    const pf = this._tex(this.o.piso), pw = this._tex(this.o.parede);
    const out = ctx.createImageData(W, H), D = out.data;
    for (let i = 0; i < D.length; i += 4) { D[i] = 26; D[i + 1] = 22; D[i + 2] = 30; D[i + 3] = 255; }
    const put = (x, y, t, u, v, shade) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const tx = ((Math.floor(u) % t.w) + t.w) % t.w, ty = ((Math.floor(v) % t.h) + t.h) % t.h, k = (ty * t.w + tx) * 4, o = (y * W + x) * 4;
      if (t.d[k + 3] < 8) return;
      D[o] = t.d[k] * shade; D[o + 1] = t.d[k + 1] * shade; D[o + 2] = t.d[k + 2] * shade; D[o + 3] = 255;
    };
    // parede do fundo (retângulo)
    const bx0 = Math.round(g.cx - g.bw / 2), bx1 = Math.round(g.cx + g.bw / 2), by0 = Math.round(g.by0), by1 = Math.round(g.by1);
    for (let y = by0; y < by1; y++) for (let x = bx0; x < bx1; x++) put(x, y, pw, (x - bx0) / g.bw * Wm * pw.w, (y - by0) / (by1 - by0) * pw.h, 1);
    // chão: varredura por linha
    for (let y = by1; y < H; y++) {
      const s = (y - g.y0) / (g.by1 - g.y0), z = 1 / s, zn = (z - g.zf) / (1 - g.zf), d = zn * Dm;
      const sh = 0.62 + 0.38 * Math.min(1, zn * 1.2 + 0.2);
      for (let x = 0; x < W; x++) {
        const xw = (x - g.cx) / s / g.bw * Wm; if (xw < -Wm / 2 || xw > Wm / 2) continue;
        put(x, y, pf, (xw + Wm / 2) * pf.w, (Dm - d) * pf.h, sh);
      }
    }
    // paredes laterais: varredura por coluna
    for (const lado of [-1, 1]) {
      const xe = lado < 0 ? bx0 : bx1;
      for (let x = lado < 0 ? 0 : W - 1; lado < 0 ? x < xe : x >= xe; x += lado < 0 ? 1 : -1) {
        const s = Math.abs(x - g.cx) / (g.bw / 2); if (s < 1) continue;
        const z = 1 / s, zn = (z - g.zf) / (1 - g.zf), d = zn * Dm;
        const top = g.y0 + (g.by0 - g.y0) * s, bot = g.y0 + (g.by1 - g.y0) * s, sh = 0.7 + 0.3 * zn;
        for (let y = Math.max(0, Math.floor(top)); y < Math.min(H, Math.ceil(bot)); y++) put(x, y, pw, (Dm - d) * pw.w * 0.9, (y - top) / (bot - top) * pw.h, sh * (lado < 0 ? 0.92 : 0.82));
      }
    }
    ctx.putImageData(out, 0, 0);
    // cartazes nas paredes
    for (const c of this.cartazes) this._cartaz(c, g);
    // peças (de trás para frente)
    this.rects = {};
    const lista = this.itens.slice().sort((a, b) => (b.z === undefined ? 1 : b.z) - (a.z === undefined ? 1 : a.z));
    for (const it of lista) { this._item(it, g); for (const s of this.sobre) if (s.em === it.n) this._sobre(s); }
  }
  _item(it, g) {
    const im = this.img[it.n]; if (!im) return;
    const Wm = this.o.cols, t = this._tex(it.n), ar = t.h / t.w;
    let z = it.z === undefined ? 1 : it.z, xw;
    if (it.lado === 'e') xw = -Wm / 2 + it.w / 2; else if (it.lado === 'd') xw = Wm / 2 - it.w / 2; else if (it.lado === 'f') { xw = it.x * Wm; z = 1; } else xw = it.x * Wm;
    const s = this.sOf(z, g), px = g.cx + xw * g.tile * s, py = g.y0 + (g.by1 - g.y0) * s;
    const w = it.w * g.tile * s, h = w * ar * (it.chao ? 0.55 : 1);
    let dy = 0; if (it.alto) dy = (g.by1 - g.by0) * 0.45 * s;
    const sx = Math.round(px - w / 2), sy = Math.round(py - h - dy);
    this._blit(it.n, sx, sy, Math.round(w), Math.round(h));
    this.rects[it.n] = { x: sx, y: sy, w: Math.round(w), h: Math.round(h) };
  }
  _sobre(s) {
    const r = this.rects[s.em]; if (!r || !this.img[s.n]) return;
    const t = this._tex(s.n), w = r.w * s.w / 0.9 * 0.9, h = w * t.h / t.w;
    this._blit(s.n, Math.round(r.x + r.w / 2 - w / 2 + (s.dx || 0) * r.w), Math.round(r.y + r.h * 0.32 - h), Math.round(w), Math.round(h));
  }
  _blit(n, x, y, w, h) {
    const t = this._tex(n), c = document.createElement('canvas'); c.width = t.w; c.height = t.h;
    c.getContext('2d').putImageData(new ImageData(t.d, t.w, t.h), 0, 0);
    this.ctx.drawImage(c, x, y, w, h);
  }
  _cartaz(c, g) {
    const im = this.img[c.img]; if (!im) return;
    const t = this._tex(c.img), cv = document.createElement('canvas'); cv.width = t.w; cv.height = t.h;
    cv.getContext('2d').putImageData(new ImageData(t.d, t.w, t.h), 0, 0);
    const lado = c.lado === 'e' ? -1 : 1, z0 = c.z, z1 = Math.max(0, c.z - c.w);
    const xa = g.cx + lado * (g.bw / 2) * this.sOf(z0, g), xb = g.cx + lado * (g.bw / 2) * this.sOf(z1, g);
    const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
    for (let x = Math.floor(x0); x < x1; x++) {
      const s = Math.abs(x - g.cx) / (g.bw / 2), base = g.y0 + (g.by1 - g.y0) * s, hw = (g.by1 - g.by0) * s;
      const u = lado < 0 ? (x - x0) / (x1 - x0) : 1 - (x - x0) / (x1 - x0);
      this.ctx.drawImage(cv, Math.floor(u * t.w), 0, 1, t.h, x, Math.round(base - hw * 0.8), 1, Math.round(hw * 0.4));
    }
  }
}
