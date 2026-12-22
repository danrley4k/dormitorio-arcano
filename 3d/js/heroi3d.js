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

// Gestos parado. Cada um: duração e, por quadro-chave (tempo 0 a 1), alvo de cada mão em relação ao peito (px), cabeça [gira, abaixa] e olhos.
const GESTOS = {
  gola: { d: 2.6, k: [[0, null, null, [0, 0]], [.18, [-7.4, 28.5, 8.6], [7.4, 28.5, 8.6], [0, 13]], [.34, [-7.8, 25.6, 8.8], [7.8, 25.6, 8.8], [0, 11]], [.5, [-7.4, 29.2, 8.4], [7.4, 29.2, 8.4], [0, 5]], [.64, [-8, 25.4, 8.6], [8, 25.4, 8.6], [-4, -4]], [.8, [-7.8, 25.8, 8.6], [7.8, 25.8, 8.6], [0, -5]], [1, null, null, [0, 0]]], face: [[.7, 5], [1, 0]] },
  topete: { d: 2.4, k: [[0, null, null, [0, 0]], [.2, [-11, 40, 11.5], null, [10, 6]], [.42, [-12.4, 44, 3.5], null, [14, 2]], [.6, [-12.2, 44.5, -2.5], null, [16, -4]], [.72, [-12.6, 43, 2], null, [12, 0]], [1, null, null, [0, 0]]], face: [[.3, 4], [.62, 2], [.8, 5], [1, 0]] },
  carta: { d: 4.2, k: [[0, null, null, [0, 0]], [.12, [4.2, 20.5, 9.6], null, [8, 20]], [.2, [4, 20.8, 9.8], null, [6, 20]], [.34, [-8, 27, 12.5], null, [-12, 9]], [.62, [-7.8, 27.6, 12.6], null, [-12, 8]], [.72, [-12.5, 32, 11], null, [-4, -4]], [.84, [-12.5, 31.6, 11], null, [-4, -4]], [.93, [3.8, 21, 9.6], null, [4, 12]], [1, null, null, [0, 0]]], face: [[.1, 0], [.64, 0], [.9, 5], [1, 0]], carta: [.2, .92] },
  quadril: { d: 3.6, k: [[0, null, null, [0, 0]], [.16, [-9.6, 19.6, 3.4], [9.6, 19.6, 3.4], [0, 0]], [.4, [-9.6, 19.6, 3.4], [9.6, 19.6, 3.4], [28, 2]], [.62, [-9.6, 19.6, 3.4], [9.6, 19.6, 3.4], [-28, 2]], [.86, [-9.6, 19.6, 3.4], [9.6, 19.6, 3.4], [0, -3]], [1, null, null, [0, 0]]], face: [[.28, 3], [.52, 4], [.8, 5], [1, 0]] },
};
const suave = t => t * t * (3 - 2 * t);
export const T_START = 8 * 70, T_BRAKE = 8 * 90, T_WALK = 400, T_MIN = 1500, V_RUN = 1.45, VEL = 62 / 16;   // mesmos números do jogo 2D
export async function criarHeroi(material, rostoMat, cartaMat) {
  const d = await (await fetch('data/heroi.json?v=3')).json(), g = new THREE.BufferGeometry();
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
  const S = d.S, base = o.quadril.position.y, pj = o.joelhoD.position.y, pp = o.peD.position.y, v = new THREE.Vector3(), sola = [[0, -5, -2.6], [0, -5, 5.6]], Rq = {};
  for (const b of lista) Rq[b.name] = b.position.clone();
  // carta: frente e verso (metades da textura)
  const cg = new THREE.PlaneGeometry(6.6 * S, 9.4 * S), cv2 = cg.clone(); for (let i = 0; i < 4; i++) { cg.attributes.uv.setX(i, cg.attributes.uv.getX(i) * .5); cv2.attributes.uv.setX(i, .5 + cv2.attributes.uv.getX(i) * .5); } cv2.rotateY(Math.PI);
  const carta = new THREE.Group(); carta.add(new THREE.Mesh(cg, cartaMat || material), new THREE.Mesh(cv2, cartaMat || material)); carta.visible = false; o.peito.add(carta);
  const H = { grupo, malha, ossos: o, est: 'parado', t: 0, mv: 0, rt: 0, fase: 0, ang: 0, atual: PARADO, vel: 0, puff: 0, est2: 1, casaco: 0, vCas: 0, lado: 0, vLado: 0, top: 0, vTop: 0, topL: 0, vTopL: 0, curva: 0, angA: 0, velA: 0, olhaX: 0, olhaY: 0, alvoX: 0, alvoY: 0, face: 0, tPisca: 1.5, pisca: -1, tOlha: 1.2, ocio: 0, gesto: null, tG: 0, proxG: 4 };
  // ---------- braço com alvo: leva a mão até um ponto (em px, espaço do peito) dobrando o cotovelo ----------
  const A = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Vector3(), D1 = new THREE.Vector3(), D2 = new THREE.Vector3(), PL = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QI = new THREE.Quaternion();
  function braco(k, s, alvo, peso) {
    const om = o['ombro' + k], co = o['coto_' + k], l1 = Rq['coto_' + k].length(), l2 = Rq['mao' + k].length(); A.copy(om.position); T.set(alvo[0] * S, (alvo[1] - 27) * S, alvo[2] * S).sub(A); let d = Math.min(T.length(), (l1 + l2) * .995); d = Math.max(d, Math.abs(l1 - l2) + .01); T.normalize();
    const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); PL.set(s * .9, -.75, -.35); PL.addScaledVector(T, -PL.dot(T)).normalize();
    E.copy(T).multiplyScalar(ca * l1).addScaledVector(PL, sa * l1); D1.copy(Rq['coto_' + k]).normalize(); Q1.setFromUnitVectors(D1, D2.copy(E).normalize()); T.multiplyScalar(d).sub(E).normalize(); QI.copy(Q1).invert(); T.applyQuaternion(QI); D1.copy(Rq['mao' + k]).normalize(); Q2.setFromUnitVectors(D1, T);
    om.quaternion.slerp(Q1, peso); co.quaternion.slerp(Q2, peso);
  }
  function gesto(p, tempo) {   // devolve [cabeça gira, cabeça abaixa]
    const G = GESTOS[H.gesto], t = Math.min(1, H.tG / G.d), K = G.k; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], f = suave(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))), saiu = H.fimG ? Math.max(0, 1 - H.fimG / .16) : 1;
    for (const [n, k, s] of [[1, 'D', -1], [2, 'E', 1]]) { const x = a[n], y = b[n]; if (!x && !y) continue; const alvo = x && y ? x.map((v, j) => mixN(v, y[j], f)) : x || y; if (n === 1 && G.carta) { const vira = suave(Math.min(1, Math.max(0, (t - .62) / .1))), esc = Math.min(1, (t - G.carta[0]) / .05, (G.carta[1] - t) / .05); carta.scale.setScalar(Math.max(.01, esc)); carta.position.set((alvo[0] + 1.2) * S, (alvo[1] - 27 + 4.6) * S, (alvo[2] + 1.6) * S); carta.rotation.set(-.12, Math.PI * (1 - vira) + .25 * (1 - vira), .1 - vira * .2); } const w = (x && y ? 1 : x ? 1 - f : f) * saiu; braco(k, s, alvo, w); }
    carta.visible = !!G.carta && t > G.carta[0] && t < G.carta[1] && saiu > .5; H.faceG = 0; for (const [q, n] of G.face) if (t <= q) { H.faceG = n; break; }
    return [mixN(a[3][0], b[3][0], f) * saiu, mixN(a[3][1], b[3][1], f) * saiu];
  }
  function aplicar(p, tempo) {
    const o1 = o, par = H.est === 'parado', calmo = H.calmo, resp = Math.sin(tempo * 2.1), peso = Math.sin(tempo * .55) * calmo, ombros = resp * (par ? 1 : .3);
    // tronco: respira, joga o peso de uma perna para a outra e inclina na curva
    o1.quadril.rotation.set(p.tr * .18 * R, p.tw * .5 * R, (peso * 2.6 + H.curva * 5) * R); o1.espinha.rotation.set((p.tr * .42 + ombros * .5) * R, -p.tw * .6 * R, (-peso * 2.2 + H.curva * 3) * R); o1.peito.rotation.set((p.tr * .4 - ombros * 1.3) * R, -p.tw * .9 * R, -peso * 1.2 * R);
    let gx = 0, gy = 0;
    for (const [k, s, L, B] of [['D', -1, p.A, p.a], ['E', 1, p.B, p.b]]) {
      const apoio = peso * s, dob = Math.max(0, -apoio) * 7 * calmo;
      o1['coxa' + k].rotation.set((-L[0] - p.tr * .18 - dob) * R, 0, s * 2 * R - (peso * 2.6 + H.curva * 5) * R); o1['joelho' + k].rotation.x = (L[1] + dob * 1.8) * R; o1['pe' + k].rotation.x = (L[0] - L[1] - dob * .8) * R * .82 + L[2] * R * .5;
      o1['ombro' + k].rotation.set((-B[0] + ombros * .8) * R, 0, s * (B[2] + ombros * 1.4) * R); o1['coto_' + k].rotation.set((-B[1] - calmo * 4 * (1 + Math.sin(tempo * 1.3 + s))) * R, 0, -s * Math.min(26, B[1] * .22) * R);
      o1['ombro' + k].position.y = Rq['ombro' + k].y + ombros * .28 * S * (par ? 1 : .4);
    }
    if (H.gesto) [gx, gy] = gesto(p, tempo); else carta.visible = false;
    // cabeça e olhos: primeiro olham os olhos, depois a cabeça acompanha
    const cx = H.olhaX * (H.gesto ? .2 : 1) + gx, cy = H.olhaY + gy;
    o1.pescoco.rotation.set((-p.tr * .35 + cy * .4) * R, cx * .4 * R, 0); o1.cabeca.rotation.set((-p.tr * .5 - ombros * .4 + cy * .6) * R, (p.tw * .9 + cx * .6) * R, (-peso * 1.6 - cx * .06 - H.curva * 5) * R);
    o1.topete.rotation.set(H.top * R, 0, H.topL * R);
    // na corrida a passada do sprite é mais comprida que a perna: as juntas afastam um pouco (as pernas esticam, como em desenho animado)
    H.est2 = mixN(H.est2, H.est === 'correr' || H.est === 'inicio' || H.est === 'frear' ? 1.24 : H.est === 'andar' ? 1.08 : 1, H.fixo ? 1 : .2);
    for (const k of ['D', 'E']) { o1['joelho' + k].position.y = pj * H.est2; o1['pe' + k].position.y = pp * H.est2; }
    // casaco: pose do sprite + molas (atraso ao arrancar, frear e virar) + brisa
    const on = Math.sin(tempo * 9) * p.c * .07 + Math.sin(tempo * 1.7) * 1.3 * calmo, c = Math.max(-8, p.c + H.casaco), lt = H.lado;
    for (const [k, s, L] of [['D', -1, p.A], ['E', 1, p.B]]) {
      const emp = Math.max(0, -L[0]) * .55, fr = Math.max(0, L[0]) * .42, br = Math.sin(tempo * 7.3 + s * 1.4) * p.c * .05;
      o1['abaT' + k + '1'].rotation.set((Math.max(c, emp) * .72 + on) * R, 0, (s * c * .1 + lt * .8) * R); o1['abaT' + k + '2'].rotation.set((c * .34 + on * 1.6 + br) * R, 0, lt * .6 * R);
      o1['abaF' + k + '1'].rotation.set((c * .84 - fr * .12) * R, 0, (s * (Math.max(0, c) * .22 + 2 + fr * .75) + lt * .7) * R); o1['abaF' + k + '2'].rotation.set((c * .42 + on + br) * R, 0, lt * .5 * R);
    }
    // apoia o pé mais baixo no chão (e soma o pulo da corrida)
    o1.quadril.position.y = base; o1.quadril.position.x = peso * .9 * S; malha.updateMatrixWorld(true); let m = 9;
    for (const k of ['D', 'E']) for (const c2 of sola) { v.set(c2[0] * S, c2[1] * S, c2[2] * S); o1['pe' + k].localToWorld(v); malha.worldToLocal(v); m = Math.min(m, v.y); }
    const y1 = base - m + p.ar * S; H.vy = y1 - (H.yq == null ? y1 : H.yq); H.yq = y1; o1.quadril.position.y = y1;
    const at = rostoMat.uniforms.quadro; if (at) at.value = H.face;
  }
  const mola = (x, v2, alvo, k, c, dt) => { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { v2 += ((alvo - x) * k - v2 * c) * h; x += v2 * h; } return [x, v2]; }, lim = (x, a) => Math.max(-a, Math.min(a, x));
  // vida própria: piscar, olhar em volta, gestos quando fica parado
  function vida(dt, tempo) {
    let w = (H.ang - H.angA) % 6.28319; if (w > 3.14159) w -= 6.28319; if (w < -3.14159) w += 6.28319; H.angA = H.ang; w = lim(w / Math.max(dt, .004), 9); const ac = lim((H.vel - H.velA) / Math.max(dt, .004), 40); H.velA = H.vel;
    const anda = H.vel > .4, par = H.est === 'parado'; H.calmo = mixN(H.calmo || 0, par ? 1 : 0, Math.min(1, dt * 5));
    H.curva = mixN(H.curva, lim(-w * H.vel * .045, 1.6), Math.min(1, dt * 8));
    [H.casaco, H.vCas] = mola(H.casaco, H.vCas, lim(ac * 1.1, 26), 95, 9, dt); [H.lado, H.vLado] = mola(H.lado, H.vLado, lim(-w * 5.5, 30), 80, 8, dt);
    [H.top, H.vTop] = mola(H.top, H.vTop, lim(-ac * .35 + (H.vy || 0) * 260, 9), 260, 13, dt); [H.topL, H.vTopL] = mola(H.topL, H.vTopL, lim(w * 1.6, 8), 220, 12, dt);
    // piscar (às vezes duas vezes seguidas)
    H.tPisca -= dt; if (H.tPisca <= 0) { H.pisca = 0; H.tPisca = Math.random() < .22 ? .28 : 1.8 + Math.random() * 3.4; } let f = null; if (H.pisca >= 0) { H.pisca += dt; const q = H.pisca; f = q < .04 ? 1 : q < .11 ? 2 : q < .16 ? 1 : null; if (f == null) H.pisca = -1; }
    // olhar
    let olhos = 0; H.tOlha -= dt;
    if (anda) { H.alvoX = lim(w * 9, 26); H.alvoY = 0; H.tOlha = 1.4; H.ocio = 0; H.proxG = 3.5 + Math.random() * 3; }
    else if (par) { H.ocio += dt; if (H.tOlha <= 0) { const r = Math.random(); H.antX = H.alvoX; H.alvoX = r < .34 ? 0 : (Math.random() < .5 ? -1 : 1) * (16 + Math.random() * 30); H.alvoY = r < .34 ? 0 : -5 + Math.random() * 10; H.tOlha = 1.3 + Math.random() * 2.6; H.tMira = 0; } }
    H.tMira = (H.tMira || 0) + dt; const at = H.tMira < .16 ? 0 : 1; H.olhaX = mixN(H.olhaX, H.alvoX, Math.min(1, dt * 6) * at); H.olhaY = mixN(H.olhaY, H.alvoY, Math.min(1, dt * 6) * at); const fal = H.alvoX - H.olhaX; if (Math.abs(fal) > 9) olhos = fal > 0 ? 3 : 4;
    // gestos
    if (H.gesto) { H.tG += dt; if (!par) H.fimG = (H.fimG || 0) + dt; if (H.tG >= GESTOS[H.gesto].d || H.fimG > .16) { H.gesto = null; H.fimG = 0; H.ocio = 0; H.proxG = 5 + Math.random() * 5; } else olhos = H.faceG || 0; }
    else if (par && H.ocio > H.proxG) { const L = Object.keys(GESTOS).filter(k => k !== H.ultG); H.fazer(L[Math.floor(Math.random() * L.length)]); }
    H.face = f != null ? f : olhos;
  }
  H.fazer = k => { if (H.est !== 'parado' || H.gesto) return false; H.gesto = H.ultG = k; H.tG = 0; H.fimG = 0; H.faceG = 0; H.alvoX = H.alvoY = 0; return true; };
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
    H.atual = p; vida(dt, tempo); aplicar(p, tempo);
  };
  H.calmo = 0; H.verGesto = (k, t) => { H.est = 'parado'; H.fixo = 1; H.calmo = 1; H.gesto = k; H.tG = t * GESTOS[k].d; aplicar(PARADO, 1); H.face = H.faceG; aplicar(PARADO, 1); H.gesto = null; };
  H.pose = (nome, f) => { H.calmo = 0; const K = { andar: ANDAR, correr: CORRER, inicio: INICIO, frear: FREAR, parado: [PARADO] }[nome]; H.est = nome; H.fixo = 1; aplicar(amostra(K, f, nome === 'andar' || nome === 'correr'), 0); };
  aplicar(PARADO, 0);
  return H;
}
