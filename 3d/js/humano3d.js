// Herói humano em 3D: corpo e rosto de proporção real (base MakeHuman, CC0), roupa costurada peça a peça, cabelo solto; as poses e os tempos vêm dos sprites (andar 8 quadros, início 8x70 ms, corrida 8, freada 8x90 ms).
import * as THREE from './three.module.js';
import { matGente, sombraPropria, G as GU } from './gente3d.js?v=4';
import { U } from './mat3d.js?v=4';
const R = Math.PI / 180, b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };

// Cada pose: tr = inclinação do tronco, A/B = [coxa p/ frente, joelho, pé] (A = perna direita), a/b = [braço p/ frente, cotovelo, abrir], c = casaco para trás, ar = altura do pulo (px)
const giro4 = (v, i) => v[(i + 4) % 8];
const ciclo = o => Array.from({ length: 8 }, (_, i) => ({
  tr: o.tr, ar: o.ar[i % 4], c: o.c + (o.cw || 0) * Math.sin(i * Math.PI / 2), tw: (o.tw || 0) * Math.cos(i * Math.PI / 4),
  A: [o.coxa[i], o.joelho[i], o.pe[i]], B: [giro4(o.coxa, i), giro4(o.joelho, i), giro4(o.pe, i)],
  a: [o.braco[i], o.cot, o.abre], b: [giro4(o.braco, i), o.cot, o.abre] }));
const ANDAR = ciclo({ tr: 3, coxa: [24, 14, 1, -12, -20, -8, 14, 26], joelho: [4, 14, 8, 8, 22, 54, 50, 14], pe: [18, 2, -6, -4, 16, 30, 0, 14].map(v => -v * .6), braco: [-22, -14, 0, 14, 22, 14, 0, -14], cot: 16, abre: 0, ar: [0, 0, 0, 0], c: 5, cw: 3, tw: 5 });
const CORRER = ciclo({ tr: 17, coxa: [26, 0, -34, -42, -12, 30, 60, 56], joelho: [34, 28, 14, 72, 108, 102, 74, 22], pe: [-4, 0, 34, 42, 24, 6, -6, -16], braco: [-38, -2, 36, 48, 28, 0, -36, -56], cot: 92, abre: 7, ar: [0, 0, .04, .15], c: 44, cw: 8, tw: 11 });
const q = (tr, ar, c, A, B, a, b, tw = 0) => ({ tr, ar, c, tw, A, B, a, b });
const INICIO = [
  q(14, 0, 13, [32, 52, -18], [-8, 42, -28], [-22, 45, 8], [14, 45, 8]),
  q(33, 0, 30, [64, 96, -22], [-46, 14, 40], [-62, 112, 12], [48, 92, 8], -10),
  q(35, 0, 36, [66, 100, -24], [-49, 12, 42], [-66, 114, 12], [50, 94, 8], -12),
  q(35, 0, 37, [66, 101, -24], [-50, 11, 44], [-66, 114, 12], [50, 94, 8], -12),
  q(36, 0, 40, [54, 78, -14], [-52, 10, 48], [-36, 104, 10], [22, 96, 8], -4),
  q(31, 0, 47, [6, 40, 4], [22, 112, 10], [8, 98, 9], [-10, 98, 9], 2),
  q(24, 0.0348, 42, [-34, 15, 34], [58, 78, -6], [38, 98, 9], [-40, 98, 9], 10),
  q(19, 0.151, 40, [-42, 72, 42], [56, 22, -16], [48, 98, 9], [-56, 98, 9], 12)];
const PARADO = q(0, 0, 0, [2, 3, 0], [-2, 4, 0], [1, 7, 0], [1, 7, 0]);
const FREAR = [
  q(10, 0, 35, [72, 10, -8], [2, 76, 12], [-42, 62, 18], [44, 60, 14], 8),
  q(-13, 0, 4, [54, 18, -20], [34, 38, 0], [-34, 26, 44], [42, 26, 40], 6),
  q(-15, 0, 6, [52, 18, -20], [32, 38, 0], [-36, 24, 50], [44, 24, 44], 6),
  q(-13, 0, 12, [50, 20, -18], [30, 38, 2], [-34, 26, 46], [40, 26, 40], 5),
  q(-9, 0, 16, [46, 24, -14], [27, 38, 3], [-26, 28, 34], [32, 28, 30], 4),
  q(-4, 0, 12, [34, 24, -6], [16, 26, 2], [-14, 24, 20], [18, 24, 18], 2),
  q(0, 0, 6, [12, 9, 0], [2, 6, 0], [-4, 18, 9], [6, 18, 9]),
  PARADO];
const mixN = (a, b, t) => a + (b - a) * t;
function mixP(p, r, t) { const m = k => p[k].map((v, i) => mixN(v, r[k][i], t)); return { tr: mixN(p.tr, r.tr, t), ar: mixN(p.ar, r.ar, t), c: mixN(p.c, r.c, t), tw: mixN(p.tw, r.tw, t), A: m('A'), B: m('B'), a: m('a'), b: m('b') }; }
const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function amostra(K, f, loop) {   // Catmull-Rom entre os quadros do sprite: passa exatamente por cada pose e fica liso no meio
  const n = K.length, i = Math.floor(f), t = f - i, g = j => K[loop ? ((j % n) + n) % n : Math.max(0, Math.min(n - 1, j))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  const v = k => b[k].map((_, j) => cr(a[k][j], b[k][j], c[k][j], d[k][j], t)), s = k => cr(a[k], b[k], c[k], d[k], t);
  return { tr: s('tr'), ar: Math.max(0, s('ar')), c: s('c'), tw: s('tw'), A: v('A'), B: v('B'), a: v('a'), b: v('b') };
}

// Gestos parado. Cada um: duração e, por quadro-chave (tempo 0 a 1), alvo de cada pulso (decímetros, corpo de 17,5), cabeça [gira, abaixa]; mD/mE = giro da mão.
const GESTOS = {
  gola: { d: 2.6, mD: [-34, 0, -30], mE: [-34, 0, 30], k: [[0, null, null, [0, 0]], [.18, [-1.75, 13.15, 1.95], [1.75, 13.15, 1.95], [0, 12]], [.34, [-1.8, 12.75, 2.0], [1.8, 12.75, 2.0], [0, 10]], [.5, [-1.72, 13.3, 1.9], [1.72, 13.3, 1.9], [0, 5]], [.64, [-1.85, 12.7, 1.98], [1.85, 12.7, 1.98], [-4, -3]], [.8, [-1.8, 12.75, 1.98], [1.8, 12.75, 1.98], [0, -4]], [1, null, null, [0, 0]]], face: [[.7, 5], [1, 0]] },
  topete: { d: 2.6, mD: [-14, 0, -56], k: [[0, null, null, [0, 0]], [.2, [-1.75, 17.0, 1.7], null, [8, 6]], [.42, [-1.75, 17.5, 1.0], null, [12, 2]], [.6, [-1.8, 17.5, .0], null, [14, -4]], [.72, [-1.9, 17.4, .7], null, [10, 0]], [1, null, null, [0, 0]]], face: [[.3, 4], [.62, 2], [.8, 5], [1, 0]] },
  carta: { d: 4.4, mD: [-24, 0, 0], k: [[0, null, null, [0, 0]], [.12, [-.9, 11.2, 2.2], null, [4, 18]], [.2, [-.9, 11.3, 2.3], null, [4, 18]], [.34, [-.75, 12.7, 3.1], null, [-3, 13]], [.64, [-.7, 12.8, 3.1], null, [-3, 12]], [.76, [-1.9, 14.0, 2.7], null, [-3, -3]], [.85, [-1.9, 13.9, 2.7], null, [-3, -3]], [.93, [-.9, 11.3, 2.2], null, [4, 10]], [1, null, null, [0, 0]]], face: [[.1, 0], [.66, 0], [.9, 5], [1, 0]], carta: [.2, .92] },
  quadril: { d: 3.8, mD: [30, 0, 62], mE: [30, 0, -62], k: [[0, null, null, [0, 0]], [.16, [-2.15, 10.5, .55], [2.15, 10.5, .55], [0, 0]], [.4, [-2.15, 10.5, .55], [2.15, 10.5, .55], [26, 2]], [.62, [-2.15, 10.5, .55], [2.15, 10.5, .55], [-26, 2]], [.86, [-2.15, 10.5, .55], [2.15, 10.5, .55], [0, -3]], [1, null, null, [0, 0]]], face: [[.28, 3], [.52, 4], [.8, 5], [1, 0]] },
};
const suave = t => t * t * (3 - 2 * t);
export const T_START = 8 * 70, T_BRAKE = 8 * 90, T_WALK = 400, T_MIN = 1500, V_CORRE = 5.6, VEL = 2.55;   // tempos do jogo 2D; velocidades de gente (1 unidade = 75 cm)
const CICLO_A = 2.15, CICLO_C = 3.7;   // quanto o corpo avança em um ciclo (dois passos)
export async function criarHeroi(tx, cartaMat) {
  const d = await (await fetch('data/humano.json?v=4')).json(), K = d.K, o = {}, lista = d.ossos.map(([n, p, c]) => { const b = new THREE.Bone(); b.name = n; o[n] = b; b.userData.c = c; b.userData.p = p; return b; }), grupo = new THREE.Group();
  lista.forEach(b => { const p = b.userData.p, c = b.userData.c; if (p >= 0) { lista[p].add(b); const q = lista[p].userData.c; b.position.set((c[0] - q[0]) * K, (c[1] - q[1]) * K, (c[2] - q[2]) * K); } }); grupo.add(lista[0]); grupo.updateMatrixWorld(true); const esq = new THREE.Skeleton(lista), I = new THREE.Matrix4();
  const f = (s, T, k) => { const a = b64(s, T), v = new Float32Array(a.length); for (let i = 0; i < v.length; i++) v[i] = a[i] / k; return v; }, geo = {};
  for (const p of d.partes) { const g = geo[p.nome] = new THREE.BufferGeometry(), A = (n, v, k, z) => g.setAttribute(n, new THREE.BufferAttribute(v, k, z)); A('position', f(p.pos, Int16Array, 10000), 3); A('normal', b64(p.nor, Int8Array), 3, true); A('color', b64(p.cor, Uint8Array), 3, true); A('uv', f(p.uv, Int16Array, 4096), 2); A('skinIndex', b64(p.si, Uint8Array), 4); A('skinWeight', b64(p.sw, Uint8Array), 4, true); g.setIndex(new THREE.BufferAttribute(b64(p.idx, Uint16Array), 1)); if (p.pis) { A('pis', f(p.pis, Int16Array, 60000), 3); A('sor', f(p.sor, Int16Array, 60000), 3); A('sob', f(p.sob, Int16Array, 60000), 3); } if (p.tg) { A('tg', b64(p.tg, Int8Array), 3, true); A('so', b64(p.so, Uint8Array), 1, true); } }
  const parte = (n, m, pai) => { const k = new THREE.SkinnedMesh(geo[n], m); k.bind(esq, I); k.frustumCulled = false; (pai || grupo).add(k); return k; }, mR = matGente('PANO'), mP = matGente('PELE', tx.pele); { const c = o.olhoE.userData.c; GU.olhoC.value.set(c[0] * K, c[1] * K, c[2] * K); }
  const mM = matGente('MECHA', tx.mecha), det = [parte('roupa', mR), parte('pele', mP), parte('mecha', mM)], lev = [parte('roupa_l', mR), parte('pele_l', mP), parte('mecha_l', mM)]; parte('olho', matGente('OLHO', tx.olho)); const cil = parte('cilio', matGente('CILIO', tx.cilio)); parte('cabelo', matGente('CABELO', tx.cabelo)); const pontas = parte('cabelo', matGente('CABELO', tx.cabelo, 1)); pontas.renderOrder = 4; const somP = sombraPropria(geo.sombra, esq);
  const base = o.quadril.position.y, v = new THREE.Vector3(), sola = [[0, -.72, -.62], [0, -.72, 1.45], [0, -.62, 2.0]], Rq = {};
  for (const b of lista) Rq[b.name] = b.position.clone();
  // carta: frente e verso (metades da textura), presa entre os dedos
  const cg = new THREE.PlaneGeometry(.74 * K, 1.07 * K), cv2 = cg.clone(); for (let i = 0; i < 4; i++) { cg.attributes.uv.setX(i, cg.attributes.uv.getX(i) * .5); cv2.attributes.uv.setX(i, .5 + cv2.attributes.uv.getX(i) * .5); } cv2.rotateY(Math.PI);
  const carta = new THREE.Group(); carta.add(new THREE.Mesh(cg, cartaMat), new THREE.Mesh(cv2, cartaMat)); carta.visible = false; o.maoD.add(carta); carta.position.set(.12 * K, -1.75 * K, .42 * K);
  const H = { grupo, geoSombra: geo.sombra, esq, puxa: U.puxa.value, vPx: 0, vPz: 0, pisc: 0, sorr: 0, sobr: 0, alvoS: 0, tMic: 0, mX: 0, mY: 0, oX: 0, oY: 0, sombraP: R2 => somP(R2, grupo, H.px > 170), ossos: o, est: 'parado', t: 0, mv: 0, rt: 0, fase: 0, ang: 0, atual: PARADO, vel: 0, puff: 0, est2: 1, casaco: 0, vCas: 0, lado: 0, vLado: 0, top: 0, vTop: 0, topL: 0, vTopL: 0, curva: 0, angA: 0, velA: 0, olhaX: 0, olhaY: 0, alvoX: 0, alvoY: 0, face: 0, tPisca: 1.5, pisca: -1, tOlha: 1.2, ocio: 0, gesto: null, tG: 0, proxG: 4 };
  // ---------- braço com alvo: leva a mão até um ponto (em px, espaço do peito) dobrando o cotovelo ----------
  const A = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Vector3(), D1 = new THREE.Vector3(), D2 = new THREE.Vector3(), PL = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QI = new THREE.Quaternion();
  function braco(k, s, alvo, peso) {
    const om = o['ombro' + k], co = o['coto_' + k], l1 = Rq['coto_' + k].length(), l2 = Rq['mao' + k].length(); A.copy(om.position); T.set(alvo[0] * K, (alvo[1] - 12.4) * K, (alvo[2] + .25) * K).sub(A); let d = Math.min(T.length(), (l1 + l2) * .995); d = Math.max(d, Math.abs(l1 - l2) + .01); T.normalize();
    const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); PL.set(s * .8, -.8, -.45); PL.addScaledVector(T, -PL.dot(T)).normalize();
    E.copy(T).multiplyScalar(ca * l1).addScaledVector(PL, sa * l1); D1.copy(Rq['coto_' + k]).normalize(); Q1.setFromUnitVectors(D1, D2.copy(E).normalize()); T.multiplyScalar(d).sub(E).normalize(); QI.copy(Q1).invert(); T.applyQuaternion(QI); D1.copy(Rq['mao' + k]).normalize(); Q2.setFromUnitVectors(D1, T);
    om.quaternion.slerp(Q1, peso); co.quaternion.slerp(Q2, peso); const m = GESTOS[H.gesto]['m' + k]; if (m) o['mao' + k].rotation.set(m[0] * R * peso, m[1] * R * peso, m[2] * R * peso);
  }
  function gesto(p, tempo) {   // devolve [cabeça gira, cabeça abaixa]
    const G = GESTOS[H.gesto], t = Math.min(1, H.tG / G.d), Q = G.k; let i = 0; while (i < Q.length - 2 && t > Q[i + 1][0]) i++; const a = Q[i], b = Q[i + 1], f = suave(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))), saiu = H.fimG ? Math.max(0, 1 - H.fimG / .16) : 1;
    for (const [n, k, s] of [[1, 'D', -1], [2, 'E', 1]]) { const x = a[n], y = b[n]; if (!x && !y) continue; const alvo = x && y ? x.map((v, j) => mixN(v, y[j], f)) : x || y; if (n === 1 && G.carta) { const vira = suave(Math.min(1, Math.max(0, (t - .62) / .1))), esc = Math.min(1, (t - G.carta[0]) / .05, (G.carta[1] - t) / .05); carta.scale.setScalar(Math.max(.01, esc)); carta.rotation.set(Math.PI + .1, Math.PI * vira, 0); } const w = (x && y ? 1 : x ? 1 - f : f) * saiu; braco(k, s, alvo, w); }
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
      o1['ombro' + k].position.y = Rq['ombro' + k].y + ombros * .045 * K * (par ? 1 : .4); o1['mao' + k].rotation.set(0, 0, 0);
    }
    if (H.gesto) [gx, gy] = gesto(p, tempo); else carta.visible = false;
    // cabeça e olhos: primeiro olham os olhos, depois a cabeça acompanha
    const cx = H.olhaX * (H.gesto ? .2 : 1) + gx, cy = H.olhaY + gy;
    o1.pescoco.rotation.set((-p.tr * .35 + cy * .4) * R, cx * .4 * R, 0); o1.cabeca.rotation.set((-p.tr * .5 - ombros * .4 + cy * .6) * R, (p.tw * .9 + cx * .6) * R, (-peso * 1.6 - cx * .06 - H.curva * 5) * R);
    o1.topete.rotation.set(H.top * R, 0, H.topL * R);
    // olhos giram no lugar; pálpebra e sorriso deformam o rosto
    const ex = (H.oX + H.mX) * R, ey = (H.oY + H.mY + cy * .12) * R; o1.olhoE.rotation.set(ey, ex + .015, 0); o1.olhoD.rotation.set(ey, ex - .015, 0); GU.pisca.value = .05 + .95 * H.pisc; GU.sorri.value = H.sorr; GU.sobe.value = H.sobr;
    // casaco: pose do sprite + molas (atraso ao arrancar, frear e virar) + brisa
    const on = Math.sin(tempo * 9) * p.c * .07 + Math.sin(tempo * 1.7) * 1.3 * calmo, c = Math.max(-8, p.c + H.casaco), lt = H.lado;
    for (const [k, s, L] of [['D', -1, p.A], ['E', 1, p.B]]) {
      const emp = Math.max(0, -L[0]) * .95, canela = Math.max(0, L[1] - L[0]) * (L[0] < 8 ? .92 : 0), fr = Math.max(0, L[0]) * .42, br = Math.sin(tempo * 7.3 + s * 1.4) * p.c * .05, dz = -(peso * 2.6 + H.curva * 5);
      o1['abaT' + k + '1'].rotation.set((Math.max(c * .72, emp) + on) * R, 0, (s * c * .1 + lt * .8 + dz) * R); o1['abaT' + k + '2'].rotation.set((Math.max(c * .34, Math.min(46, canela - Math.max(c * .72, emp))) + on * 1.6 + br) * R, 0, lt * .6 * R);
      o1['abaF' + k + '1'].rotation.set((c * .84 - fr * .12) * R, 0, (s * (Math.max(0, c) * .22 + 2 + fr * .75) + lt * .7 + dz) * R); o1['abaF' + k + '2'].rotation.set((c * .42 + on + br) * R, 0, lt * .5 * R);
    }
    // apoia o pé mais baixo no chão (e soma o pulo da corrida)
    o1.quadril.position.y = base; o1.quadril.position.x = peso * .22 * K; grupo.updateMatrixWorld(true); let m = 9;
    for (const k of ['D', 'E']) for (const c2 of sola) { v.set(c2[0] * K, c2[1] * K, c2[2] * K); o1['pe' + k].localToWorld(v); grupo.worldToLocal(v); m = Math.min(m, v.y); }
    const y1 = base - m + p.ar; H.vy = y1 - (H.yq == null ? y1 : H.yq); H.yq = y1; o1.quadril.position.y = y1;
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
    H.face = f != null ? f : olhos; const k1 = Math.min(1, dt * 26); H.pisc += ((f != null ? 1 : olhos === 2 ? .92 : 0) - H.pisc) * k1; H.sorr += ((olhos === 5 ? 1 : 0) - H.sorr) * Math.min(1, dt * 7); H.oX += ((olhos === 3 ? 20 : olhos === 4 ? -20 : 0) - H.oX) * k1; H.tMic -= dt; if (H.tMic <= 0) { H.tMic = .35 + Math.random() * 1.3; H.mX = (Math.random() - .5) * 3.2; H.mY = (Math.random() - .5) * 2; } if (olhos === 3 || olhos === 4) H.alvoS = Math.random() < .02 ? .8 : H.alvoS; else if (Math.random() < dt * .5) H.alvoS = 0; const sb = H.gesto === 'carta' && H.tG > 2.7 && H.tG < 3.9 ? 1 : H.gesto === 'carta' && H.tG > .5 && H.tG < 2.6 ? -.35 : anda ? 0 : H.alvoS; H.sobr += (sb - H.sobr) * Math.min(1, dt * 9); H.oY += ((H.gesto === 'carta' && H.tG < 2.8 && H.tG > .4 ? 12 : 0) - H.oY) * Math.min(1, dt * 10);
    // cabelo e casaco ficam para trás quando ele anda (mola no espaço do mundo)
    const P = H.puxa, vx = -Math.sin(H.ang) * H.vel * .036, vz = -Math.cos(H.ang) * H.vel * .036; [P.x, H.vPx] = mola(P.x, H.vPx, vx, 70, 7, dt); [P.z, H.vPz] = mola(P.z, H.vPz, vz, 70, 7, dt); P.y = Math.hypot(P.x, P.z) * .22; GU.corre.value += (Math.min(1, H.vel / V_CORRE) - GU.corre.value) * Math.min(1, dt * 5);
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
    const alvo = H.est === 'andar' ? VEL * Math.min(1, mag) : H.est === 'inicio' ? VEL + (V_CORRE - VEL) * Math.min(1, H.t / T_START * 1.15) : H.est === 'correr' ? V_CORRE : H.est === 'frear' ? H.v0 * Math.max(0, 1 - H.t / 420) ** 1.5 : 0;
    H.vel = H.est === 'frear' ? alvo : H.vel + (alvo - H.vel) * Math.min(1, dt * 16);
    H.fase += H.vel * dt * 8 / (H.est === 'correr' ? CICLO_C : CICLO_A * (.55 + .45 * Math.min(1, H.vel / VEL)));
    let p = H.est === 'andar' ? amostra(ANDAR, H.fase, true) : H.est === 'inicio' ? amostra(INICIO, H.t / 70, false) : H.est === 'correr' ? amostra(CORRER, H.fase, true) : H.est === 'frear' ? amostra(FREAR, H.t / 90, false) : PARADO;
    if (H.de) { H.mx += ms / (H.est === 'frear' ? 80 : 130); if (H.mx >= 1) H.de = null; else p = mixP(H.de, p, H.mx * H.mx * (3 - 2 * H.mx)); }
    H.atual = p; vida(dt, tempo); aplicar(p, tempo);
  };
  H.calmo = 0; H.verGesto = (k, t) => { H.est = 'parado'; H.fixo = 1; H.calmo = 1; H.gesto = k; H.tG = t * GESTOS[k].d; aplicar(PARADO, 1); const f = H.faceG; H.pisc = f === 2 ? 1 : 0; H.sorr = f === 5 ? 1 : 0; H.oX = f === 3 ? 20 : f === 4 ? -20 : 0; H.oY = k === 'carta' && t < .64 ? 12 : 0; aplicar(PARADO, 1); H.gesto = null; };
  // detalhe conforme o tamanho na tela (de longe a malha leve é idêntica)
  H.detalhe = px => { const g = px > 520; det.forEach(k => { k.visible = g; }); lev.forEach(k => { k.visible = !g; }); cil.visible = px > 260; H.px = px; GU.macio.value = px > 230 ? 1 : 0; pontas.visible = px > 230; };
  H.pose = (nome, f) => { H.calmo = 0; const K = { andar: ANDAR, correr: CORRER, inicio: INICIO, frear: FREAR, parado: [PARADO] }[nome]; H.est = nome; H.fixo = 1; aplicar(amostra(K, f, nome === 'andar' || nome === 'correr'), 0); };
  aplicar(PARADO, 0); H.detalhe(900);
  return H;
}
