// Árvores e plantas em 3D, uma por espécie do jogo, com as cores tiradas dos sprites.
import { Malha, cor, mix, rng, V } from './malha.js?v=3';
const cel = (cx, cy) => (u, v) => [(cx + .02 + u * .96) / 2, 1 - (cy + .01 + v * .98) / 2], LARGA = cel(0, 0), AGULHA = cel(1, 0), FIO = cel(0, 1), LEQUE = cel(1, 1);
const F = (n, i) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
// tufo de folhas: miolo escuro + folhas em escama apontando para fora e para baixo (claras em cima, escuras embaixo)
function tufo(m, c, r, n, tam, C, R, o = {}) {
  const [esc, med, cla] = C;
  const u0 = m.u0; m.u0 = [-2, -2]; m.bola(c, V.es(r, .72), 1, q => V.es(mix(esc, med, Math.max(0, q[1]) * .5), .8)); m.u0 = u0;
  for (let i = 0; i < n; i++) {
    const q = F(n, i); if (q[1] < (o.corta == null ? -.55 : o.corta)) continue; q[0] += (R() - .5) * .25; q[2] += (R() - .5) * .25; const nn = V.no(q);
    const p = V.ad(c, [nn[0] * r[0] * .86, nn[1] * r[1] * .86, nn[2] * r[2] * .86]), hor = V.no([nn[0] + (R() - .5) * .7, 0, nn[2] + (R() - .5) * .7]);
    let d = V.no(V.ad(V.ad(V.es(hor, o.fora || .8), V.es(nn, .35)), [0, -(o.cai || .5) * (1 - nn[1] * .3), 0])); const w = V.no(V.cr(d, nn)), t = tam * (.75 + R() * .5), L = (o.larg || .42) * t;
    const luz = Math.min(1, Math.max(0, nn[1] * .62 + .42 + (R() - .5) * .3)), c0 = mix(esc, med, luz * .5), c1 = mix(med, cla, luz * .55), c2 = luz > .5 ? mix(med, cla, luz) : mix(esc, med, luz * 1.6);
    const cj = R() < (o.leque || .35) ? LEQUE : LARGA, T2 = t * 1.75, W = T2 * (cj === LEQUE ? .52 : .46), dobra = V.es(nn, .16 * t), A = V.ad(p, V.es(nn, -.1)), B = V.ad(V.ad(A, V.es(d, T2 * .5)), dobra), E = V.ad(A, V.es(d, T2)), na = V.no(V.ad(nn, V.es(d, -.25))), nb = V.no(V.ad(nn, V.es(d, .35)));
    m.tri(V.ad(A, V.es(w, W)), V.ad(A, V.es(w, -W)), V.ad(B, V.es(w, -W)), c0, c0, c1, na, na, nn, cj(1, 0), cj(0, 0), cj(0, .5)); m.tri(V.ad(A, V.es(w, W)), V.ad(B, V.es(w, -W)), V.ad(B, V.es(w, W)), c0, c1, c1, na, nn, nn, cj(1, 0), cj(0, .5), cj(1, .5));
    m.tri(V.ad(B, V.es(w, W)), V.ad(B, V.es(w, -W)), V.ad(E, V.es(w, -W)), c1, c1, c2, nn, nn, nb, cj(1, .5), cj(0, .5), cj(0, 1)); m.tri(V.ad(B, V.es(w, W)), V.ad(E, V.es(w, -W)), V.ad(E, V.es(w, W)), c1, c2, c2, nn, nb, nb, cj(1, .5), cj(0, 1), cj(1, 1));
  }
}
// galho: do tronco até a base do tufo
const galho = (m, a, b, r0, r1, C, R, l = 5) => { const k = V.ad(mix(a, b, .5), [(R() - .5) * .4, -.25, (R() - .5) * .4]); m.tubo([a, k, b], [r0, (r0 + r1) / 2, r1], l, [C[0], mix(C[0], C[1], .6), C[1]]); };
function tronco(m, h, r, C, R, o = {}) {   // com raízes abertas embaixo
  const n = 5, P = [], ra = [], co = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([Math.sin(t * 2.4 + 1) * (o.torto || 0) * t, t * h, Math.cos(t * 2) * (o.torto || 0) * .6 * t]); ra.push(r * (1 + (o.pe || .7) * Math.pow(1 - t, 4)) * (1 - .28 * t) * (o.alarga ? 1 + o.alarga * Math.max(0, t - .7) * 3 : 1)); co.push(mix(C[0], C[1], .25 + t * .6)); }
  m.tubo(P, ra, o.lados || 9, co, { nos: o.nos || .1, gira: o.gira || 0, risca: 3 });
  for (let i = 0; i < (o.raizes || 0); i++) { const a = i / o.raizes * 6.283 + R() * .5, L = r * (1.9 + R() * .8); m.tubo([[Math.cos(a) * r * .5, r * .9, Math.sin(a) * r * .5], [Math.cos(a) * r * 1.2, r * .3, Math.sin(a) * r * 1.2], [Math.cos(a) * L, -.05, Math.sin(a) * L]], [r * .42, r * .3, r * .08], 5, [C[0], C[1], C[0]]); }
  return P[n];
}
function copa(o) {   // árvores de copa: pontos dos tufos em anéis
  const R = rng(o.s), m = new Malha([-1, -1]), C = o.C.map(cor), T = o.T.map(cor), topo = tronco(m, o.h, o.r, T, R, o);
  o.aneis.forEach(([y, raio, n, tr, of]) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + of + (R() - .5) * .35, rr = raio * (.88 + R() * .24), c = [Math.cos(a) * rr, y + (R() - .5) * .5, Math.sin(a) * rr], k = tr * (.88 + R() * .24); if (raio > .6 && o.galhos !== 0) galho(m, V.ad(topo, [0, -.5 * R(), 0]), V.ad(c, [0, -k * .3, 0]), o.r * .4, .1, T, R); tufo(m, c, [k, k * (o.achata || .72), k], o.folhas, o.tam, C, R, o); if (o.ponto && R() < .6) m.bola(V.ad(c, [Math.cos(a) * k * .7, k * .5, Math.sin(a) * k * .7]), [.16, .13, .16], 0, () => cor(o.ponto)); } });
  return m;
}
function conifera(o) {
  const R = rng(o.s), m = new Malha([-1, -1]), [esc, med, cla] = o.C.map(cor), T = o.T.map(cor); tronco(m, o.h * .3, o.r, T, R, { pe: .5, lados: 7, raizes: 4 });
  { const u0 = m.u0; m.u0 = [-2, -2]; m.tubo([[0, 1.45, 0], [0, o.h * .55, 0], [0, o.h * .95, 0]], [o.raio * .34, o.raio * .2, .04], 8, [V.es(esc, .6), V.es(esc, .8), esc]); m.u0 = u0; }
  for (let k = 0; k < o.niveis; k++) {
    const t = k / (o.niveis - 1), y = 1.75 + (o.h - 2.35) * Math.pow(t, .94), rr = o.raio * (1 - t * .93) + .12, n = Math.max(5, Math.round((o.dens || 15) * (1 - t * .6)));
    for (let i = 0; i < n; i++) {
      const a = (i + (k % 2) * .5) / n * 6.283 + (R() - .5) * .16, L = rr * (.86 + R() * .26), d = [Math.cos(a), 0, Math.sin(a)], w = [-d[2], 0, d[0]], W = 6.283 * L / n * .44, qd = o.queda * L;
      const P = (f, dy, s) => [d[0] * L * f + w[0] * s, y + dy, d[2] * L * f + w[2] * s], n1 = V.no([d[0], .75, d[2]]), lz = .55 + .45 * t + (R() - .5) * .2;
      const cb = mix(esc, med, .35), cm = mix(med, cla, lz * .3), cp = mix(med, cla, Math.min(1, lz)), w2 = Math.max(.34, W * 1.9), I = [[.04, .3 + .1 * rr, .7], [.5, .2 - qd * .25, 1], [1.06, -qd, .8]], n2 = V.no([d[0] * 1.2, .6, d[2] * 1.2]);
      for (let k2 = 0; k2 < 2; k2++) { const [f0, y0, l0] = I[k2], [f1, y1, l1] = I[k2 + 1], a1 = P(f0, y0, w2 * l0), a2 = P(f0, y0, -w2 * l0), b1 = P(f1, y1, w2 * l1), b2 = P(f1, y1, -w2 * l1), ca = k2 ? cm : cb, cc = k2 ? cp : cm, v0 = k2 * .5; m.tri(a1, a2, b2, ca, ca, cc, n1, n1, n2, AGULHA(1, v0), AGULHA(0, v0), AGULHA(0, v0 + .5)); m.tri(a1, b2, b1, ca, cc, cc, n1, n2, n2, AGULHA(1, v0), AGULHA(0, v0 + .5), AGULHA(1, v0 + .5)); }
      if (o.pinha && R() < .12) m.bola(P(.7, -.15, 0), [.09, .17, .09], 0, () => cor(o.pinha));
    }
  }
  for (const [a, b] of [[1, 0], [0, 1], [.7, .7]]) { const T = (s, y) => [a * s, o.h + y, b * s]; m.tri(T(-.3, .35), T(.3, .35), T(.3, -.9), cla, cla, med, [0, .8, .6], null, null, AGULHA(0, 1), AGULHA(1, 1), AGULHA(1, 0)); m.tri(T(-.3, .35), T(.3, -.9), T(-.3, -.9), cla, med, med, [0, .8, .6], null, null, AGULHA(0, 1), AGULHA(1, 0), AGULHA(0, 0)); }
  return m;
}
function chorao(o) {   // salgueiro e bétula: cúpulas com fios caindo
  const R = rng(o.s), m = new Malha([-1, -1]), C = o.C.map(cor), T = o.T.map(cor), topo = tronco(m, o.h, o.r, T, R, o);
  o.aneis.forEach(([y, raio, n, k, of]) => { for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + of + (R() - .5) * .3, c = [Math.cos(a) * raio, y + (R() - .5) * .4, Math.sin(a) * raio]; if (raio > .5) galho(m, topo, V.ad(c, [0, k * .1, 0]), o.r * .4, .11, T, R);
    { const u0 = m.u0; m.u0 = [-2, -2]; m.bola(c, [k * .76, k * .5, k * .76], 1, q => V.es(mix(C[0], C[1], Math.max(0, q[1]) * .7), .8)); m.u0 = u0; }
    for (let j = 0; j < o.fios; j++) {
      const b = j * 2.39996 + R() * .3, f = Math.sqrt((j + .5) / o.fios), rr = k * f, L = o.cai * (.55 + R() * .6) * (.35 + .65 * f), x = c[0] + Math.cos(b) * rr * .55, z = c[2] + Math.sin(b) * rr * .55, y0 = c[1] + k * .6 * Math.sqrt(1 - f * f * .8), W = o.lf * 3.1 * (.8 + R() * .5), wd = [-Math.sin(b) * W, 0, Math.cos(b) * W], d = [Math.cos(b), 0, Math.sin(b)];
      const p = [[x, y0, z], [x + d[0] * rr * .42, y0 - .08, z + d[2] * rr * .42], [x + d[0] * rr * .62, y0 - L * .5, z + d[2] * rr * .62], [x + d[0] * rr * .64, y0 - L, z + d[2] * rr * .64]], cs = [mix(C[1], C[2], .5), C[2], mix(C[1], C[2], .4 + R() * .3), mix(C[0], C[1], .7)], ls = [.8, 1, .95, .8], vs = [0, .16, .55, 1];
      for (let s = 0; s < 3; s++) { const nn = V.no([d[0], s ? .25 : .9, d[2]]); m.quad(V.ad(p[s], V.es(wd, -ls[s])), V.ad(p[s], V.es(wd, ls[s])), V.ad(p[s + 1], V.es(wd, ls[s + 1])), V.ad(p[s + 1], V.es(wd, -ls[s + 1])), cs[s], nn, [FIO(0, vs[s]), FIO(1, vs[s]), FIO(1, vs[s + 1]), FIO(0, vs[s + 1])], cs[s + 1]); }
    } } });
  return m;
}
export const ESPECIES = {
  pinheiro: () => conifera({ s: 3, h: 9.8, r: .26, raio: 2.25, niveis: 11, dens: 19, queda: .42, C: ['#12361f', '#2b6a30', '#6f9f48'], T: ['#3a1f18', '#6a3a28'] }),
  abeto: () => conifera({ s: 5, h: 9.3, r: .33, raio: 2.5, niveis: 12, dens: 21, queda: .36, C: ['#142a20', '#2c4f3a', '#547552'], T: ['#4a2018', '#7a3a2c'], pinha: '#6e2f22' }),
  tilia: () => copa({ s: 11, h: 3, r: .42, C: ['#143822', '#3f7a34', '#a2d068'], T: ['#4a4440', '#8a8478'], aneis: [[4, 2.5, 8, 1.65, 0], [5.6, 2.9, 9, 1.75, .4], [7.1, 1.9, 6, 1.7, .1], [8, 0, 1, 1.9, 0], [5.4, .4, 2, 2, 0]], folhas: 46, tam: 0.69, achata: .82, cai: .35 }),
  freixo: () => copa({ s: 13, h: 3.7, r: .34, C: ['#4c8428', '#86c03c', '#c6ec74'], T: ['#7c7a6c', '#c8c6b6'], aneis: [[4.2, 2.9, 6, 1.35, 0], [5.8, 2.6, 6, 1.5, .5], [7.3, 1.6, 5, 1.45, .2], [8.6, 0, 1, 1.45, 0]], folhas: 51, tam: 0.67, cai: .3, raizes: 5 }),
  olmo: () => copa({ s: 17, h: 3.4, r: .38, C: ['#0f2c1c', '#1f5a33', '#3c8c4c'], T: ['#343836', '#6a6e6a'], aneis: [[4.5, 3.6, 9, 1.55, 0], [5.9, 3.2, 8, 1.6, .4], [7.2, 1.9, 6, 1.6, .1], [8.1, 0, 1, 1.8, 0]], folhas: 49, tam: 0.67, cai: .4, raizes: 4 }),
  nogueira: () => copa({ s: 19, h: 3.1, r: .72, C: ['#19281a', '#3a5224', '#7c9440'], T: ['#2c2c32', '#62626a'], aneis: [[3.4, 4, 7, 1.35, 0], [5, 3.9, 9, 1.5, .4], [6.6, 2.7, 7, 1.5, .1], [7.9, 1, 3, 1.5, 0]], folhas: 46, tam: 0.66, achata: .6, raizes: 7, pe: .5, alarga: .3 }),
  carvalho: () => copa({ s: 23, h: 3.5, r: .8, C: ['#121d18', '#2c4732', '#587552'], T: ['#33261e', '#7a5e48'], aneis: [[3.9, 3.8, 7, 1.4, 0], [5.6, 3.5, 7, 1.5, .4], [7.1, 2.2, 6, 1.5, .1], [8.5, 0, 1, 1.5, 0], [5.8, .8, 3, 1.7, 0]], folhas: 40, tam: 0.97, larg: .3, cai: .4, raizes: 7, gira: .35, ponto: '#a8955a' }),
  castanheiro: () => copa({ s: 29, h: 3.4, r: .7, C: ['#13231a', '#2c5034', '#5a8048'], T: ['#33261e', '#6e5542'], aneis: [[3.8, 3.7, 6, 1.35, 0], [5.8, 3.4, 7, 1.45, .4], [7.4, 1.9, 5, 1.5, .1], [8.6, 0, 1, 1.4, 0]], folhas: 40, tam: 0.93, larg: .3, cai: .55, raizes: 6, gira: .3, ponto: '#c4c04a' }),
  alamo: () => { const R = rng(31), m = new Malha([-1, -1]), C = ['#0f2c1c', '#1d5a35', '#3c9654'].map(cor); tronco(m, 1.6, .22, ['#a09c98', '#eae6e2'].map(cor), R, { raizes: 4 }); for (const [y, r, h] of [[2.4, 1.12, 1.3], [3.9, 1.32, 1.6], [5.5, 1.2, 1.6], [7, .92, 1.5], [8.4, .55, 1.3]]) tufo(m, [0, y, 0], [r, h, r], 60, .66, C, R, { fora: .5, cai: -.75, larg: .34, corta: -.8 }); return m; },
  salgueiro: () => chorao({ s: 37, h: 4.4, r: .62, torto: .5, C: ['#33402c', '#6d8050', '#aabb86'], T: ['#3e2e24', '#7c624c'], aneis: [[5.6, 3.1, 7, 1.7, 0], [7, 2.1, 6, 1.7, .4], [8.2, 0, 1, 1.9, 0]], fios: 46, cai: 4.1, lf: .17, raizes: 6, gira: .25 }),
  betula: () => chorao({ s: 41, h: 4.6, r: .3, torto: .15, C: ['#5e6c2e', '#9aa545', '#ccd274'], T: ['#8a8078', '#f2ece6'], aneis: [[5, 2.7, 6, 1.25, 0], [6.5, 2.3, 6, 1.35, .5], [7.9, 1.1, 4, 1.4, .2], [8.7, 0, 1, 1.3, 0]], fios: 34, cai: 2.3, lf: .19, raizes: 4 }),
  arbusto: () => { const R = rng(43), m = new Malha([-1, -1]), C = ['#143822', '#2f7a34', '#7cc258'].map(cor); for (const [x, y, z, r] of [[0, .62, 0, .78], [.5, .45, .2, .5], [-.45, .42, .25, .52], [.1, .42, -.5, .5]]) tufo(m, [x, y, z], [r, r * .85, r], 34, .42, C, R, { cai: .2 }); for (let i = 0; i < 7; i++) { const q = F(9, i); if (q[1] > -.2) m.bola([q[0] * .85, .62 + q[1] * .72, q[2] * .85], [.1, .1, .1], 0, () => cor('#f08ab0')); } return m; },
};
export function vasoDePlanta() {   // planta do vaso com folhas e flores de verdade
  const R = rng(83), m = new Malha([-1, -1]), C = ['#143c22', '#2f7f3a', '#86cf62'].map(cor); tufo(m, [0, 1.02, 0], [.56, .5, .56], 74, .3, C, R, { cai: .15, fora: .6, corta: -.75 });
  for (let i = 0; i < 13; i++) { const q = F(16, i), c = [q[0] * .56, 1.04 + q[1] * .5, q[2] * .56], n = V.no(q), a = V.no(V.cr(n, [.3, 1, .2])), b = V.cr(n, a); for (let k = 0; k < 5; k++) { const e = k * 1.2566, f = e + .95, P = (g, r) => V.ad(V.ad(c, V.es(n, .06)), V.ad(V.es(a, Math.cos(g) * r), V.es(b, Math.sin(g) * r))); m.tri(V.ad(c, V.es(n, .04)), P(e, .12), P(f, .12), cor('#ffe9a0'), cor('#ffffff'), cor('#f4f0ff'), n); } m.bola(V.ad(c, V.es(n, .06)), [.03, .03, .03], 0, () => cor('#ffc83a')); }
  return m;
}
export function mato() {   // moita alta com espigas amarelas
  const R = rng(51), m = new Malha([-1, -1]), C = ['#0d2c18', '#1f6a2c', '#9cc23a'].map(cor);
  for (let i = 0; i < 62; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * .75, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.1 + R() * 1.35 - r * .5, cv = .25 + R() * .75, w = .07 + R() * .04, d = [Math.cos(a), Math.sin(a)], s = [-d[1] * w, d[0] * w], cl = mix(C[1], C[2], R() * .9), n = V.no([d[0] * .5, .8, d[1] * .5]), P = (t, k) => [x + d[0] * cv * t * t + s[0] * k, h * t * (1 - .18 * t * cv), z + d[1] * cv * t * t + s[1] * k];
    m.quad(P(0, -1), P(0, 1), P(.55, .85), P(.55, -.85), C[0], n, null, C[1]); m.tri(P(.55, -.85), P(.55, .85), P(1, 0), C[1], C[1], cl, n); }
  for (let i = 0; i < 5; i++) { const a = R() * 6.283, d = [Math.cos(a), Math.sin(a)]; let p = [d[0] * .2, 1.5, d[1] * .2]; const Q = [p]; for (let k = 1; k < 5; k++) Q.push([p[0] + d[0] * k * .19, 1.5 + .95 * Math.sin(k * .55), p[2] + d[1] * k * .19]); m.tubo([[d[0] * .1, 0, d[1] * .1], ...Q], [.025, .03, .05, .075, .07, .02], 4, ['#1f6a2c', '#6a7a2a', '#c9a93a', '#f0d05a', '#f0d05a', '#c99a2a'].map(cor)); }
  return m;
}
export function folhasDeCapim() { const R = rng(97), m = new Malha(); for (let i = 0; i < 6; i++) { const a = R() * 6.283, x = (R() - .5) * .26, z = (R() - .5) * .26, h = .2 + R() * .24, l = .1 + R() * .16, d = [Math.cos(a), Math.sin(a)], w = .017 + R() * .01, s = [-d[1] * w, d[0] * w], P = (t, k) => [x + d[0] * l * t * t + s[0] * k, h * t, z + d[1] * l * t * t + s[1] * k], c0 = [.42, .5, .34], c1 = [.8, .86, .66], c2 = [1.25, 1.2, .9], n = V.no([d[0] * .3, 1, d[1] * .3]); m.quad(P(0, -1), P(0, 1), P(.55, .8), P(.55, -.8), c0, n, null, c1); m.tri(P(.55, -.8), P(.55, .8), P(1, 0), c1, c1, c2, n); } return m; }
export function pedraRio(s) { const R = rng(s), m = new Malha(), k = [R() * 9, R() * 9, R() * 9], f = n => 1 + .16 * Math.sin(n[0] * 3.1 + k[0]) * Math.cos(n[2] * 2.7 + k[1]) + .07 * Math.sin(n[1] * 7 + n[0] * 6 + k[2]) + .03 * Math.sin(n[2] * 15 + n[1] * 13); m.bola([0, 0, 0], [1, .72, .92], 3, n => { const mu = Math.max(0, Math.min(1, (n[1] - .35 + .3 * Math.sin(n[0] * 7 + k[0]) * Math.sin(n[2] * 6)) * 2.4)), b = mix(cor('#5d5a54'), cor('#a39d90'), .5 + .5 * n[1]); return n[1] < .02 ? V.es(b, .55) : mix(b, cor('#5c7034'), mu * .8); }, { amassa: f }); return m; }
export function peixe(c) { const m = new Malha(), [A, B, C2] = c.map(cor), N = 10, P = [], r = [], k = []; for (let i = 0; i <= N; i++) { const t = i / N; P.push([0, 0, .34 - t * .68]); r.push(.012 + .085 * Math.sin(Math.PI * Math.min(1, t * .92 + .06)) ** .8 * (1 - t * .45)); k.push(Math.sin(i * 2.1 + 1) > .2 ? A : B); } m.tubo(P, r, 8, k); const T = (a, b, d, q) => { m.tri(a, b, d, q); m.tri(b, a, d, q); }; T([0, 0, -.3], [0, .1, -.52], [0, .01, -.44], C2); T([0, 0, -.3], [0, -.09, -.52], [0, .01, -.44], C2); T([0, .06, .08], [0, .15, -.06], [0, .05, -.14], C2); for (const s of [-1, 1]) T([s * .06, -.02, .12], [s * .19, -.05, .0], [s * .06, -.02, .02], C2); return m; }
export function grama() { const R = rng(61), m = new Malha([-1, -1]); for (let i = 0; i < 5; i++) { const a = R() * 6.283, x = (R() - .5) * .3, z = (R() - .5) * .3, h = .16 + R() * .2, s = [Math.cos(a) * .035, Math.sin(a) * .035], c = mix(cor('#2c8a36'), cor('#7ad05a'), R()); m.tri([x - s[0], 0, z - s[1]], [x + s[0], 0, z + s[1]], [x + (R() - .5) * .15, h, z + (R() - .5) * .15], cor('#2f8f38'), cor('#2f8f38'), c, [0, 1, 0]); } return m; }
export function flores() { const R = rng(67), m = new Malha([-1, -1]), P = ['#ffffff', '#b05ae0', '#ffb02a', '#ff7aa8', '#fff06a'].map(cor); for (let i = 0; i < 9; i++) { const a = R() * 6.283, r = .1 + R() * .3, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .16 + R() * .2, c = P[i % 5]; m.tri([x - .03, 0, z], [x + .03, 0, z], [x, h, z], cor('#2c8a36'), null, null, [0, 1, 0]); for (let k = 0; k < 5; k++) { const b = k * 1.2566, e = b + .75; m.tri([x, h, z], [x + Math.cos(b) * .1, h + .03, z + Math.sin(b) * .1], [x + Math.cos(e) * .1, h + .03, z + Math.sin(e) * .1], cor('#ffd84a'), c, c, [0, 1, 0]); } } return m; }
export function juncos() { const R = rng(71), m = new Malha([-1, -1]); for (let i = 0; i < 22; i++) { const a = R() * 6.283, r = R() * .45, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .9 + R() * .9, s = [Math.cos(a + 1) * .05, Math.sin(a + 1) * .05], b = [x + Math.cos(a) * .3 * R(), h, z + Math.sin(a) * .3 * R()]; m.tri([x - s[0], -.3, z - s[1]], [x + s[0], -.3, z + s[1]], b, cor('#1f4a2a'), cor('#1f4a2a'), cor('#8aa84a'), [Math.cos(a) * .4, .9, Math.sin(a) * .4]); } for (let i = 0; i < 5; i++) { const a = i * 1.3, x = Math.cos(a) * .25, z = Math.sin(a) * .25, h = 1.3 + R() * .5; m.tubo([[x, -.3, z], [x, h, z]], [.02, .02], 4, [cor('#4a7a3a'), cor('#8aa84a')]); m.tubo([[x, h, z], [x, h + .06, z], [x, h + .36, z], [x, h + .42, z]], [.02, .075, .075, .02], 6, ['#7a4426', '#8a4e2c', '#a05e34', '#5a321c'].map(cor)); } return m; }
export function pedras() { const m = new Malha([-1, -1]), R = rng(73); for (const [x, z, r] of [[0, 0, .3], [.36, .12, .2]]) m.bola([x, r * .45, z], [r, r * .72, r * .85], 1, n => mix(cor('#4a5040'), cor('#9aa088'), Math.max(0, n[1] * .7 + .25)), { amassa: n => 1 + .12 * Math.sin(n[0] * 5 + x * 9) * Math.cos(n[2] * 4), min: -r * .4, chapado: 1 }); return m; }
export function vitoria() { const m = new Malha([-1, -1]); for (let k = 1; k < 12; k++) { const a = k * .5236, b = a + .5236; m.tri([0, 0, 0], [Math.cos(b) * .5, .02, Math.sin(b) * .5], [Math.cos(a) * .5, .02, Math.sin(a) * .5], cor('#2f7a3a'), cor(k % 2 ? '#4aa64a' : '#5cb858'), null, [0, 1, 0]); } for (let c = 0; c < 2; c++) for (let k = 0; k < 7; k++) { const a = k * .8976 + c * .4, d = [Math.cos(a), Math.sin(a)], r = .2 - c * .07; m.tri([d[1] * .05, .06, -d[0] * .05], [-d[1] * .05, .06, d[0] * .05], [d[0] * r, .16 + c * .1, d[1] * r], cor('#e0568a'), cor('#e0568a'), cor('#ffd0e4'), [d[0] * .5, .8, d[1] * .5]); } m.bola([0, .14, 0], [.05, .05, .05], 0, () => cor('#ffd84a')); return m; }
