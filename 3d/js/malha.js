// Construtor de malhas: junta tudo num só BufferGeometry com cor por vértice.
import * as THREE from './three.module.js';
export const cor = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const V = { ad: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], su: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], es: (a, k) => [a[0] * k, a[1] * k, a[2] * k], cr: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], no: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, do: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
export class Malha {
  constructor(u0) { this.p = []; this.n = []; this.c = []; this.u = []; this.u0 = u0 || [0, 0]; }
  tri(a, b, c, ca, cb, cc, na, nb, nc, ua, ub, uc) {
    if (!na) { const n = V.no(V.cr(V.su(b, a), V.su(c, a))); na = nb = nc = n; } if (!nb) nb = nc = na;
    this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.c.push(...ca, ...(cb || ca), ...(cc || ca)); this.u.push(...(ua || this.u0), ...(ub || this.u0), ...(uc || this.u0));
  }
  // a b c d no sentido anti-horário visto de fora
  quad(a, b, c, d, co, n, uv, co2) { const k2 = co2 || co; this.tri(a, b, c, co, co, k2, n, n, n, uv && uv[0], uv && uv[1], uv && uv[2]); this.tri(a, c, d, co, k2, k2, n, n, n, uv && uv[0], uv && uv[2], uv && uv[3]); }
  caixa(x0, y0, z0, x1, y1, z1, co, o = {}) {   // o.uv = tiles por unidade (textura contínua)
    const k = o.uv, t = o.topo || co, f = o.lado || co, L = [x1 - x0, y1 - y0, z1 - z0], m = L[1] > L[0] && L[1] > L[2] ? 1 : L[2] > L[0] ? 2 : 0, sx = (x0 * 1.37 + z0 * 2.11 + y0 * .73) % 5;
    // sem escala dada: o veio da madeira corre no lado mais comprido
    const U = (P, a, b) => k ? P.map(q => [q[a] * k, q[b] * k]) : (a === m || b === m ? P.map(q => [q[m] * .42 + sx, q[a === m ? b : a] * .42 + sx * 1.7]) : P.map(q => [q[a] * .42 + sx, q[b] * .42]));
    const Q = (P, c, a, b) => this.quad(P[0], P[1], P[2], P[3], c, null, U(P, a, b));
    Q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], co, 0, 1); Q([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], co, 0, 1);
    Q([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], f, 2, 1); Q([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], f, 2, 1);
    Q([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], t, 0, 2); if (!o.semBase) Q([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], co, 0, 2);
    return this;
  }
  tubo(pts, raios, lados, cores, o = {}) {   // tubo que segue pontos; raios e cores por ponto
    const an = []; let ref = [0, 0, 1];
    for (let i = 0; i < pts.length; i++) {
      const d = V.no(V.su(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])); if (Math.abs(V.do(d, ref)) > .95) ref = [1, 0, 0];
      const u = V.no(V.cr(d, ref)), w = V.cr(d, u), r = []; for (let k = 0; k < lados; k++) { const a = k / lados * 6.2832 + (o.gira || 0) * i, m = 1 + (o.nos || 0) * Math.sin(a * 3 + i * 1.7), n = V.ad(V.es(u, Math.cos(a)), V.es(w, Math.sin(a))); r.push([V.ad(pts[i], V.es(n, raios[i] * m)), n]); } an.push(r);
    }
    for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < lados; k++) {
      const a = an[i][k], b = an[i][(k + 1) % lados], c = an[i + 1][(k + 1) % lados], d = an[i + 1][k], esc = o.risca && (k + i) % o.risca === 0 ? .72 : 1, c0 = V.es(cores[i], esc), c1 = V.es(cores[i + 1], esc);
      const ta = o.uvt ? [[i * .5, k / lados], [i * .5 + .5, (k + 1) / lados], [i * .5, (k + 1) / lados], [i * .5 + .5, k / lados]] : []; this.tri(a[0], c[0], b[0], c0, c1, c0, a[1], c[1], b[1], ta[0], ta[1], ta[2]); this.tri(a[0], d[0], c[0], c0, c1, c1, a[1], d[1], c[1], ta[0], ta[3], ta[1]);
    }
    if (o.tampa) { const T = an[an.length - 1], p = pts[pts.length - 1], n = V.no(V.su(p, pts[pts.length - 2])); for (let k = 0; k < lados; k++) this.tri(p, T[(k + 1) % lados][0], T[k][0], cores[cores.length - 1], null, null, n); }
    return this;
  }
  bola(c, r, det, f, o = {}) {   // elipsoide; f(n) devolve a cor; o.amassa deforma
    const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, vs = [];
    for (let i = 0; i < p.count; i++) { let n = V.no([p.getX(i), p.getY(i), p.getZ(i)]); const k = o.amassa ? o.amassa(n) : 1; let q = [n[0] * r[0] * k, n[1] * r[1] * k, n[2] * r[2] * k]; if (o.min != null) q[1] = Math.max(q[1], o.min); vs.push([V.ad(c, q), V.no([n[0] / r[0], n[1] / r[1], n[2] / r[2]]), f(n)]); }
    for (let i = 0; i < vs.length; i += 3) { const [a, b, d] = [vs[i], vs[i + 1], vs[i + 2]]; if (o.chapado) this.tri(a[0], b[0], d[0], a[2], b[2], d[2]); else this.tri(a[0], b[0], d[0], a[2], b[2], d[2], a[1], b[1], d[1]); } return this;
  }
  junta(m, f) { for (let i = 0; i < m.p.length; i += 3) { const q = f([m.p[i], m.p[i + 1], m.p[i + 2]]); this.p.push(...q); } this.n.push(...m.n); this.c.push(...m.c); this.u.push(...m.u); return this; }
  geo() { const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('uv', F(this.u, 2)); g.computeBoundingSphere(); return g; }
  get tris() { return this.p.length / 9; }
}
