// Herói em 3D: malha com esqueleto + animações com as poses e os tempos dos sprites (andar 8 quadros, início 8x70 ms, corrida 8, freada 8x90 ms).
import * as THREE from './three.module.js';
const R = Math.PI / 180, b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };

// Cada pose: tr = inclinação do tronco, A/B = [coxa p/ frente, joelho, pé] (A = perna direita), a/b = [braço p/ frente, cotovelo, abrir], c = casaco para trás, ar = altura do pulo (px)
const giro4 = (v, i) => v[(i + 4) % 8];
const ciclo = o => Array.from({ length: 8 }, (_, i) => ({
  tr: o.tr, ar: o.ar[i % 4], c: o.c + (o.cw || 0) * Math.sin(i * Math.PI / 2), tw: (o.tw || 0) * Math.cos(i * Math.PI / 4),
  A: [o.coxa[i], o.joelho[i], o.pe[i]], B: [giro4(o.coxa, i), giro4(o.joelho, i), giro4(o.pe, i)],
  a: [o.braco[i], o.cot, o.abre], b: [giro4(o.braco, i), o.cot, o.abre] }));
const ANDAR = ciclo({ tr: 3, coxa: [27, 15, 1, -13, -24, -12, 14, 29], joelho: [5, 12, 7, 9, 24, 54, 50, 16], pe: [18, 2, -6, -4, 16, 30, 0, 14].map(v => -v * .6), braco: [-24, -15, 0, 14, 24, 15, 0, -14], cot: 20, abre: -4, ar: [0, 0, 0, 0], c: 9, cw: 5, tw: 7 });
const CORRER = ciclo({ tr: 27, coxa: [26, 0, -34, -42, -12, 30, 60, 56], joelho: [34, 28, 14, 72, 108, 102, 74, 22], pe: [-4, 0, 34, 42, 24, 6, -6, -16], braco: [-38, -2, 36, 48, 28, 0, -36, -56], cot: 98, abre: 9, ar: [0, 0, .5, 2.6], c: 76, cw: 9, tw: 13 });
const q = (tr, ar, c, A, B, a, b, tw = 0) => ({ tr, ar, c, tw, A, B, a, b });
const INICIO = [
  q(20, 0, 22, [32, 52, -18], [-8, 42, -28], [-22, 45, 8], [14, 45, 8]),
  q(48, 0, 50, [64, 96, -22], [-46, 14, 40], [-62, 112, 12], [48, 92, 8], -10),
  q(51, 0, 60, [66, 100, -24], [-49, 12, 42], [-66, 114, 12], [50, 94, 8], -12),
  q(52, 0, 62, [66, 101, -24], [-50, 11, 44], [-66, 114, 12], [50, 94, 8], -12),
  q(53, 0, 66, [54, 78, -14], [-52, 10, 48], [-36, 104, 10], [22, 96, 8], -4),
  q(46, 0, 78, [6, 40, 4], [22, 112, 10], [8, 98, 9], [-10, 98, 9], 2),
  q(36, .6, 70, [-34, 15, 34], [58, 78, -6], [38, 98, 9], [-40, 98, 9], 10),
  q(28, 2.6, 66, [-42, 72, 42], [56, 22, -16], [48, 98, 9], [-56, 98, 9], 12)];
const PARADO = q(0, 0, 0, [2, 3, 0], [-1, 3, 0], [2, 14, -7], [2, 14, -7]);
const FREAR = [
  q(10, 0, 56, [72, 10, -8], [2, 76, 12], [-42, 62, 18], [44, 60, 14], 8),
  q(-13, 0, 6, [54, 18, -20], [34, 38, 0], [-34, 26, 44], [42, 26, 40], 6),
  q(-15, 0, 10, [52, 18, -20], [32, 38, 0], [-36, 24, 50], [44, 24, 44], 6),
  q(-13, 0, 20, [50, 20, -18], [30, 38, 2], [-34, 26, 46], [40, 26, 40], 5),
  q(-9, 0, 26, [46, 24, -14], [27, 38, 3], [-26, 28, 34], [32, 28, 30], 4),
  q(-4, 0, 20, [34, 24, -6], [16, 26, 2], [-14, 24, 20], [18, 24, 18], 2),
  q(0, 0, 9, [12, 9, 0], [2, 6, 0], [-4, 18, 9], [6, 18, 9]),
  PARADO];
const mixN = (a, b, t) => a + (b - a) * t;
function mixP(p, r, t) { const m = k => p[k].map((v, i) => mixN(v, r[k][i], t)); return { tr: mixN(p.tr, r.tr, t), ar: mixN(p.ar, r.ar, t), c: mixN(p.c, r.c, t), tw: mixN(p.tw, r.tw, t), A: m('A'), B: m('B'), a: m('a'), b: m('b') }; }
const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function amostra(K, f, loop) {   // Catmull-Rom entre os quadros do sprite: passa exatamente por cada pose e fica liso no meio
  const n = K.length, i = Math.floor(f), t = f - i, g = j => K[loop ? ((j % n) + n) % n : Math.max(0, Math.min(n - 1, j))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  const v = k => b[k].map((_, j) => cr(a[k][j], b[k][j], c[k][j], d[k][j], t)), s = k => cr(a[k], b[k], c[k], d[k], t);
  return { tr: s('tr'), ar: Math.max(0, s('ar')), c: s('c'), tw: s('tw'), A: v('A'), B: v('B'), a: v('a'), b: v('b') };
}

export const T_START = 8 * 70, T_BRAKE = 8 * 90, T_WALK = 400, T_MIN = 1500, V_RUN = 1.45, VEL = 62 / 16;   // mesmos números do jogo 2D
export async function criarHeroi(material, rostoMat) {
  const d = await (await fetch('data/heroi.json')).json(), g = new THREE.BufferGeometry();
  const pos = b64(d.pos, Int16Array), P = new Float32Array(pos.length); for (let i = 0; i < P.length; i++) P[i] = pos[i] / 8000;
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(b64(d.nor, Int8Array), 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(b64(d.cor, Uint8Array), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(b64(d.uv, Uint16Array), 2, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(b64(d.si, Uint8Array), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(b64(d.sw, Uint8Array), 4, true));
  g.setIndex(new THREE.BufferAttribute(b64(d.idx, Uint16Array), 1));
  const pele = d.grupos[0]; g.addGroup(0, pele[2] * 3, 1); g.addGroup(pele[2] * 3, (d.nt - pele[2]) * 3, 0);
  const o = {}, lista = d.ossos.map(([n, p, c]) => { const b = new THREE.Bone(); b.name = n; o[n] = b; b.userData.c = c; b.userData.p = p; return b; });
  lista.forEach(b => { const p = b.userData.p; if (p >= 0) { lista[p].add(b); const q = lista[p].userData.c, c = b.userData.c; b.position.set(c[0] - q[0], c[1] - q[1], c[2] - q[2]); } });
  const malha = new THREE.SkinnedMesh(g, [material, rostoMat]); malha.add(lista[0]); malha.updateMatrixWorld(true); malha.bind(new THREE.Skeleton(lista)); malha.frustumCulled = false;
  const grupo = new THREE.Group(); grupo.add(malha);
  const S = d.S, base = o.quadril.position.y, pj = o.joelhoD.position.y, pp = o.peD.position.y, v = new THREE.Vector3(), sola = [[0, -5, -2.6], [0, -5, 5.6]];
  const H = { grupo, malha, ossos: o, est: 'parado', t: 0, mv: 0, rt: 0, fase: 0, ang: 0, atual: PARADO, vel: 0, puff: 0, cabo: 0, est2: 1 };
  function aplicar(p, tempo) {
    const o1 = o, resp = Math.sin(tempo * 2.1) * (H.est === 'parado' ? 1 : .3);
    o1.quadril.rotation.set(p.tr * .18 * R, p.tw * .5 * R, 0); o1.espinha.rotation.set(p.tr * .42 * R, -p.tw * .6 * R, 0); o1.peito.rotation.set((p.tr * .4 + resp * 1.1) * R, -p.tw * .9 * R, 0);
    o1.pescoco.rotation.x = -p.tr * .35 * R; o1.cabeca.rotation.set((-p.tr * .5 - resp * .5) * R, p.tw * .9 * R, 0);
    // na corrida a passada do sprite é mais comprida que a perna: as juntas afastam um pouco (as pernas esticam, como em desenho animado)
    H.est2 = mixN(H.est2, H.est === 'correr' || H.est === 'inicio' || H.est === 'frear' ? 1.24 : H.est === 'andar' ? 1.08 : 1, H.fixo ? 1 : .2);
    for (const k of ['D', 'E']) { o1['joelho' + k].position.y = pj * H.est2; o1['pe' + k].position.y = pp * H.est2; }
    for (const [k, s, L, B] of [['D', -1, p.A, p.a], ['E', 1, p.B, p.b]]) {
      o1['coxa' + k].rotation.set((-L[0] - p.tr * .18) * R, 0, s * 2 * R); o1['joelho' + k].rotation.x = L[1] * R; o1['pe' + k].rotation.x = (L[0] - L[1]) * R * .82 + L[2] * R * .5;
      o1['ombro' + k].rotation.set(-B[0] * R, 0, s * (B[2] + resp * .8) * R); o1['coto_' + k].rotation.set(-B[1] * R, 0, -s * Math.min(26, B[1] * .22) * R);
    }
    // casaco: segue o movimento com atraso de mola e balança
    const on = Math.sin(tempo * 9) * p.c * .07, c = p.c + H.cabo;
    for (const [k, s, L] of [['D', -1, p.A], ['E', 1, p.B]]) {
      const emp = Math.max(0, -L[0]) * .55, fr = Math.max(0, L[0]) * .42;
      o1['abaT' + k + '1'].rotation.set((Math.max(c, emp) * .72 + on) * R, 0, s * c * .1 * R); o1['abaT' + k + '2'].rotation.x = (c * .34 + on * 1.6) * R;
      o1['abaF' + k + '1'].rotation.set((c * .84 - fr * .12) * R, 0, s * (c * .22 + 2 + fr * .75) * R); o1['abaF' + k + '2'].rotation.x = (c * .42 + on) * R;
    }
    // apoia o pé mais baixo no chão (e soma o pulo da corrida)
    o1.quadril.position.y = base; malha.updateMatrixWorld(true); let m = 9;
    for (const k of ['D', 'E']) for (const c2 of sola) { v.set(c2[0] * S, c2[1] * S, c2[2] * S); o1['pe' + k].localToWorld(v); malha.worldToLocal(v); m = Math.min(m, v.y); }
    o1.quadril.position.y = base - m + p.ar * S;
  }
  // mag = quanto o analógico está empurrado (0 a 1); devolve a velocidade em tiles/s
  H.tick = (dt, mag, tempo) => {
    const ms = dt * 1000, anda = mag > .08, corr = H.est === 'inicio' || H.est === 'correr', forte = mag >= (corr ? .5 : .9), antes = H.est;
    if (anda) {
      if (H.est === 'parado' || H.est === 'frear') { H.est = 'andar'; H.mv = 0; H.t = 0; }
      if (forte) H.mv += ms; else { H.mv = 0; if (corr) { H.est = 'andar'; H.rt = 0; } }
      if (H.est === 'andar' && H.mv >= T_WALK) { H.est = 'inicio'; H.t = 0; H.rt = 0; }
      if (H.est === 'inicio') { H.t += ms; H.rt += ms; if (H.t >= T_START) { H.est = 'correr'; H.fase = 4; } } else if (H.est === 'correr') H.rt += ms;
      H.gap = 0;
    } else if (corr && (H.gap = (H.gap || 0) + ms) < 70) { H.rt += ms; }
    else if (corr) { H.est = H.rt >= T_MIN ? 'frear' : 'parado'; H.t = 0; H.mv = H.rt = 0; H.v0 = H.vel; }
    else if (H.est === 'andar') { H.est = 'parado'; H.mv = 0; }
    else if (H.est === 'frear') { H.t += ms; if (H.t >= T_BRAKE) H.est = 'parado'; }
    if (antes !== H.est) { H.de = H.atual; H.mx = 0; H.mudou = H.est; }
    const alvo = H.est === 'andar' ? VEL * Math.min(1, mag) : H.est === 'inicio' ? VEL * (1 + .45 * H.t / T_START) : H.est === 'correr' ? VEL * V_RUN : H.est === 'frear' ? H.v0 * Math.max(0, 1 - H.t / 420) ** 1.5 : 0;
    H.vel = H.est === 'frear' ? alvo : H.vel + (alvo - H.vel) * Math.min(1, dt * 16);
    H.fase += H.vel * dt * 16 / (H.est === 'correr' ? 6.2 : 3.4);
    let p = H.est === 'andar' ? amostra(ANDAR, H.fase, true) : H.est === 'inicio' ? amostra(INICIO, H.t / 70, false) : H.est === 'correr' ? amostra(CORRER, H.fase, true) : H.est === 'frear' ? amostra(FREAR, H.t / 90, false) : PARADO;
    if (H.de) { H.mx += ms / (H.est === 'frear' ? 80 : 130); if (H.mx >= 1) H.de = null; else p = mixP(H.de, p, H.mx * H.mx * (3 - 2 * H.mx)); }
    H.atual = p; aplicar(p, tempo);
  };
  H.pose = (nome, f) => { const K = { andar: ANDAR, correr: CORRER, inicio: INICIO, frear: FREAR, parado: [PARADO] }[nome]; H.est = nome; H.fixo = 1; aplicar(amostra(K, f, nome === 'andar' || nome === 'correr'), 0); };
  aplicar(PARADO, 0);
  return H;
}
