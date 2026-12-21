// Pátio do Dormitório Rubi em 3D (1 unidade = 1 tile do jogo). Posições, colisão e texturas vêm do mapa original.
import * as THREE from './three.module.js';
import { Malha, cor, mix, rng, V } from './malha.js?v=2';
import * as P from './plantas3d.js?v=2';
import { mat, matSombra, criarCeu, U } from './mat3d.js?v=2';
export const ALT = 3.7;           // altura do 2º andar
const FZ = 12;                    // parede da frente
const ESC = { x0: 42.1, x1: 44.9, z0: 12, z1: 16.2 }, VAR = { x0: .6, x1: 45.6, z0: 8.9, z1: 11.75 };

export async function criarMundo(cena, rend) {
  const D = await (await fetch('data/rubi.json?v=2')).json(), W = D.W, H = D.H;
  const TL = new THREE.TextureLoader(), tex = (n, rep) => new Promise((ok, er) => TL.load('img/' + n + '.png', t => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; ok(t); }, null, er));
  const [tChao, tGrama, tTel, tPiso, tPorta, tJan, tPlaca, tViga] = await Promise.all([tex('chao'), tex('grama', 1), tex('telhado', 1), tex('piso', 1), tex('porta'), tex('ref_janela'), tex('ref_placa'), tex('viga', 1)]);
  const bits = Uint8Array.from(atob(D.livre), c => c.charCodeAt(0)), livre = (x, z) => { const i = Math.floor(x * 4), j = Math.floor(z * 4); if (i < 0 || j < 0 || i >= D.lw || j >= D.lh) return false; return !!(bits[j * (D.lw / 8) + (i >> 3)] & (128 >> (i & 7))); };
  const rioC = z => { const t = Math.max(0, Math.min(H - 1.001, z - .5)), i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f), a = D.rio; const n = Math.min(H - 1, i + 1); return [a.xc[i] + (a.xc[n] - a.xc[i]) * s + .07, a.hw[i] + (a.hw[n] - a.hw[i]) * s + .62]; };
  const PZ = [D.rio.yb, D.rio.yb + 2], PX = [64.1, 70.7], arco = x => { const t = (x - PX[0]) / (PX[1] - PX[0]); return t > 0 && t < 1 ? .5 * Math.sin(t * Math.PI) ** .8 : 0; };
  const M = { D, alt: ALT, livre, rioC, lampadas: [], inst: [], anima: [] };

  // ---------- altura do piso onde o herói pode pisar; null = bloqueado ----------
  M.piso = (x, z, y) => {
    if (x > ESC.x0 && x < ESC.x1 && z >= ESC.z0 - .3 && z < ESC.z1) { const h = Math.min(ALT, ALT * (ESC.z1 - z) / (ESC.z1 - ESC.z0)); if (Math.abs(h - y) < .55) return h; if (y < 2) return null; }
    if (y > ALT - .6) return x > VAR.x0 && x < VAR.x1 && z > VAR.z0 && (z < VAR.z1 || (x > ESC.x0 && x < ESC.x1)) ? ALT : null;
    if (x > ESC.x0 - .35 && x < ESC.x1 + .35 && z < ESC.z1 && z > 12) return null;
    if (z < FZ + .3) return x > 61 && livre(x, z) ? 0 : null;
    if (z > PZ[0] - .1 && z < PZ[1] + .2 && x > PX[0] - .3 && x < PX[1] + .3) return z > PZ[0] + .15 && z < PZ[1] - .1 ? arco(x) : (x > PX[0] + .3 && x < PX[1] - .3 ? null : livre(x, z) ? 0 : null);
    return livre(x, z) ? 0 : null;
  };

  const add = (g, m, o = {}) => { const k = new THREE.Mesh(g, m); k.matrixAutoUpdate = false; if (o.y) { k.position.y = o.y; k.updateMatrix(); } cena.add(k); if (o.sombra !== false) M.fixos.push(k); return k; }; M.fixos = [];
  const br = [1, 1, 1];

  // ---------- terreno: plano com o leito do rio escavado ----------
  const xs = []; for (let x = 0; x < 58; x += 3) xs.push(x); for (let x = 58; x <= 74; x += .5) xs.push(x);
  const g0 = new THREE.BufferGeometry(), gp = [], gi = [], gn = [], nx = xs.length, altT = (x, z) => { const [c, h] = rioC(z), d = Math.abs(x - c) - h; return d > .25 ? 0 : -1.05 * Math.min(1, (.25 - d) / 1.1); };
  for (let z = 0; z <= H; z++) for (const x of xs) { gp.push(x, altT(x, z), z); gn.push(0, 1, 0); }
  for (let z = 0; z < H; z++) for (let i = 0; i + 1 < nx; i++) { const a = z * nx + i; gi.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  g0.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g0.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3)); g0.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(gp.length / 3 * 2), 2)); g0.setIndex(gi);
  // grama fora do mapa (com um vão no lugar do pátio e do rio)
  const fora = new Malha(), vG = cor('#ffffff'), pl = (x0, z0, x1, z1) => fora.quad([x0, -.02, z1], [x1, -.02, z1], [x1, -.02, z0], [x0, -.02, z0], vG, [0, 1, 0], [[x0 / 4, -z1 / 4], [x1 / 4, -z1 / 4], [x1 / 4, -z0 / 4], [x0 / 4, -z0 / 4]]);
  pl(-60, -40, 0, 95); pl(74, -40, 140, 95); pl(0, 52, 60.6, 95); pl(68.4, 52, 74, 95); pl(0, -40, 62.6, 0); pl(67.8, -40, 74, 0); add(fora.geo(), mat({ mapa: tGrama, livre: 1 }), { sombra: false });

  cena.add(criarCeu());
  // ---------- rio ----------
  const ag = [], ai = [], au = []; let n = 0; for (let z = -40; z <= 95; z += (z < 0 || z >= 52) ? 5 : 1) { const [c, h] = rioC(z); for (const s of [-1, 1]) { ag.push(c + s * (h + .15), -.3, z); au.push(s, z, h); } if (n) { const k = n * 2; ai.push(k - 2, k, k - 1, k - 1, k, k + 1); } n++; }
  const gA = new THREE.BufferGeometry(); gA.setAttribute('position', new THREE.Float32BufferAttribute(ag, 3)); gA.setAttribute('ku', new THREE.Float32BufferAttribute(au, 3)); gA.setIndex(ai);
  const mA = new THREE.ShaderMaterial({ uniforms: Object.assign({ chuva: { value: 0 } }, U), vertexShader: 'attribute vec3 ku; varying vec3 k; varying float vD; varying vec2 w; void main(){ k = ku; w = position.xz; vec4 e = modelViewMatrix * vec4(position,1.); vD = -e.z; gl_Position = projectionMatrix * e; }',
    fragmentShader: `varying vec3 k; varying float vD; varying vec2 w; uniform float tempo, chuva; uniform vec3 corSol, nevoa; uniform vec2 nv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){ vec2 q = floor(w * 12.) / 12.; float d = abs(k.x), v = ns(vec2(q.x * 2.6, q.y * .55 - tempo * 1.35)) * .65 + ns(vec2(q.x * 5., q.y * 1.3 - tempo * 2.1)) * .35, b = d + (v - .5) * .34;
      vec3 c = b < .28 ? vec3(.17,.46,.75) : b < .46 ? vec3(.23,.58,.83) : b < .66 ? vec3(.36,.72,.88) : b < .82 ? vec3(.55,.84,.90) : vec3(.75,.93,.91);
      if (v > .73) c = mix(c, vec3(.88,.98,1.), .75); if (d > .93 - .07 * ns(vec2(q.y * 2.5 - tempo * .8, 3.))) c = vec3(1.);
      if (chuva > 0.) { vec2 g = floor(w * 1.6), f = fract(w * 1.6) - .5; float t = fract(tempo * 1.4 + h(g)); f += (vec2(h(g + 3.), h(g + 7.)) - .5) * .5; float r = length(f); if (abs(r - t * .4) < .035 && t < .8) c = mix(c, vec3(.95), .8 * chuva); }
      c *= corSol; c = mix(c, nevoa, smoothstep(nv.x, nv.y, vD)); gl_FragColor = vec4(c, 1.); }` });
  add(gA, mA, { sombra: false }); M.agua = mA;

  // ---------- prédio ----------
  const BG = ['#3a2622', '#5a3830', '#7a4c3a'].map(cor), VERM = cor('#6b4034');
  const par = new Malha(), mad = new Malha(), tel = new Malha(), piso = new Malha(), por = new Malha(), jan = new Malha(), toldo = new Malha(), vz = new Malha();
  const PW = 64, PH = 41, uvP = (x0, y0, x1, y1) => [[x0 / PW, 1 - y1 / PH], [x1 / PW, 1 - y1 / PH], [x1 / PW, 1 - y0 / PH], [x0 / PW, 1 - y0 / PH]];
  const SO = [.66, .63, .72], reboco = (x0, y0, x1, y1, z) => { for (let x = x0; x < x1 - .01; x += 1.6) { const w = Math.min(1.6, x1 - x); const ym = y1 - .95, uv = (a, b) => uvP(0, 33 - 28 * (b - y0) / (y1 - y0), 16 * w / 1.6, 33 - 28 * (a - y0) / (y1 - y0)); par.quad([x, y0, z], [x + w, y0, z], [x + w, ym, z], [x, ym, z], br, [0, 0, 1], uv(y0, ym)); par.quad([x, ym, z], [x + w, ym, z], [x + w, y1, z], [x, y1, z], br, [0, 0, 1], uv(ym, y1), SO); } };
  const rebL = (x, z0, z1, y0, y1, s) => { for (let z = z0; z < z1 - .01; z += 1.6) { const w = Math.min(1.6, z1 - z); if (s > 0) par.quad([x, y0, z + w], [x, y0, z], [x, y1, z], [x, y1, z + w], br, [1, 0, 0], uvP(0, 5, 16 * w / 1.6, 33)); else par.quad([x, y0, z], [x, y0, z + w], [x, y1, z + w], [x, y1, z], br, [-1, 0, 0], uvP(0, 5, 16 * w / 1.6, 33)); } };
  const porta = (x, y, z) => { const w = 1.12, h = 2.86; por.quad([x - w, y, z], [x + w, y, z], [x + w, y + h, z], [x - w, y + h, z], br, [0, 0, 1], uvP(18, 5, 46, 41)); mad.caixa(x - w - .16, y, z - .16, x - w + .04, y + h + .1, z + .1, BG[1]); mad.caixa(x + w - .04, y, z - .16, x + w + .16, y + h + .1, z + .1, BG[1]); mad.caixa(x - w - .3, y + h, z - .16, x + w + .3, y + h + .24, z + .2, BG[2]); };
  const JW = 64, JH = 41, janela = (x, y, z, w = 1.5, h = 1.75) => { const u = (a, b) => [a / JW, 1 - b / JH]; jan.quad([x - w, y, z + .1], [x + w, y, z + .1], [x + w, y + h, z + .1], [x - w, y + h, z + .1], br, [0, 0, 1], [u(11, 35), u(53, 35), u(53, 9), u(11, 9)]); mad.caixa(x - w - .1, y - .16, z - .1, x + w + .1, y, z + .28, BG[2]); mad.caixa(x - w - .1, y + h, z - .1, x + w + .1, y + h + .18, z + .22, BG[2]); mad.caixa(x - w - .12, y, z - .1, x - w, y + h, z + .14, BG[1]); mad.caixa(x + w, y, z - .1, x + w + .12, y + h, z + .14, BG[1]); };
  const viga = (x0, x1, y, z, h = .5, pf = .35) => { mad.caixa(x0, y, z - .1, x1, y + h, z + pf, BG[1], { topo: BG[2] }); for (let x = x0 + .6; x < x1; x += 1.33) mad.caixa(x - .13, y - .2, z, x + .13, y + .02, z + pf + .22, BG[2]); };
  // ala dos quartos
  const Z2 = 8.6, T2 = ALT + 3.5;
  reboco(0, .4, 46, ALT - .4, FZ); mad.caixa(0, 0, FZ - .1, 46, .45, FZ + .12, BG[0], { topo: BG[2] }); viga(0, 46, ALT - .62, FZ, .42, .3);
  piso.caixa(0, ALT - .2, Z2 - .1, 46, ALT, FZ + .32, br, { uv: .5, lado: [.7, .66, .62] });
  reboco(0, ALT + .3, 46, T2, Z2); mad.caixa(0, ALT, Z2 - .1, 46, ALT + .34, Z2 + .1, BG[0], { topo: BG[2] }); viga(0, 46, T2 - .35, Z2, .4, .3);
  for (let i = 0; i < 10; i++) { porta(3 + i * 4, .02, FZ + .06); porta(3 + i * 4, ALT, Z2 + .06); } for (let i = 0; i <= 11; i++) { const x = Math.min(45.8, 1 + i * 4); mad.caixa(x - .16, 0, FZ - .1, x + .16, ALT - .3, FZ + .16, BG[1]); mad.caixa(x - .14, ALT, Z2 - .1, x + .14, T2, Z2 + .14, BG[1]); if (i < 11) { mad.caixa(x - .1, ALT, FZ + .08, x + .1, T2 - .1, FZ + .28, BG[1]); } }
  // guarda-corpo da varanda
  const grade = (x0, x1) => { mad.caixa(x0, ALT + .92, FZ + .1, x1, ALT + 1.04, FZ + .28, BG[2]); mad.caixa(x0, ALT + .12, FZ + .13, x1, ALT + .22, FZ + .25, BG[1]); for (let x = x0 + .2; x < x1; x += .4) mad.caixa(x - .045, ALT + .2, FZ + .15, x + .045, ALT + .94, FZ + .23, VERM, { semBase: 1 }); };
  grade(0, ESC.x0 - .1); grade(ESC.x1 + .1, 46);
  rebL(0, 0, FZ, 0, ALT, -1); rebL(0, 0, Z2, ALT, T2, -1); rebL(46, Z2 - 8.6, Z2, ALT, T2, 1); par.quad([46, 0, 0], [0, 0, 0], [0, T2, 0], [46, T2, 0], [.85, .85, .85], [0, 0, -1], uvP(0, 5, 16, 33));
  // telhado de duas águas
  const telhado = (x0, x1, zf, yf, zc, yc, zt, c) => { const L = Math.hypot(zf - zc, yc - yf), L2 = Math.hypot(zc - zt, yc - yf), a = [x0, yf, zf], b = [x1, yf, zf], c1 = [x1, yc, zc], d = [x0, yc, zc]; const nf = V.no([0, zf - zc, yc - yf]), nt = V.no([0, zc - zt, -(yc - yf)]);
    tel.quad(a, b, c1, d, c, nf, [[x0 / 4, 0], [x1 / 4, 0], [x1 / 4, L / 2], [x0 / 4, L / 2]]); tel.quad([x1, yf, zt], [x0, yf, zt], d, c1, c, nt, [[x1 / 4, 0], [x0 / 4, 0], [x0 / 4, L2 / 2], [x1 / 4, L2 / 2]]);
    const sub = [.3, .2, .18]; vz.quad(b, a, V.ad(d, [0, -.22, 0]), V.ad(c1, [0, -.22, 0]), sub, [0, -1, 0]); vz.quad([x0, yf, zt], [x1, yf, zt], V.ad(c1, [0, -.22, 0]), V.ad(d, [0, -.22, 0]), sub, [0, -1, 0]); mad.caixa(x0, yf - .26, zf - .12, x1, yf + .02, zf + .06, BG[0]); mad.caixa(x0, yf - .26, zt - .06, x1, yf + .02, zt + .12, BG[0]);
    for (const x of [x0, x1]) for (const [z, s] of [[zf, 1], [zt, -1]]) { const w = .14, p = [[x - w, yf - .28, z], [x + w, yf - .28, z], [x + w, yc - .1, zc], [x - w, yc - .1, zc]], q = p.map(v => V.ad(v, [0, .42, 0])); const Q = (i, j, k, l) => vz.quad(i, j, k, l, BG[1]); if (s > 0) { Q(q[0], q[1], q[2], q[3]); Q(p[0], p[1], q[1], q[0]); } else { Q(q[1], q[0], q[3], q[2]); Q(p[1], p[0], q[0], q[1]); } Q(p[0], q[0], q[3], p[3]); Q(p[3], q[3], q[0], p[0]); Q(p[1], p[2], q[2], q[1]); Q(q[1], q[2], p[2], p[1]); }
    vz.caixa(x0, yc - .02, zc - .22, x1, yc + .24, zc + .22, V.es(c, .55)); };
  telhado(-.7, 46.3, 12.7, T2 - .25, 5, T2 + 3.2, -.8, br); const oit = (x, s, y0, zf, zc, yc, zt, c) => { const a = [x, y0, zf], b = [x, y0, zt], t = [x, yc, zc]; s > 0 ? vz.tri(a, b, t, c, c, c, [1, 0, 0]) : vz.tri(b, a, t, c, c, c, [-1, 0, 0]); }; oit(0, -1, T2 - .2, 12.2, 5, T2 + 3, -.4, cor('#b89c78'));
  // refeitório (anexo)
  const A0 = 46, A1 = 60, TA = 6.1, AX = 53; reboco(A0, .4, A1, TA, FZ + .5); par.quad([A1, 0, FZ + .5], [A1, 0, 0], [A1, TA, 0], [A1, TA, FZ + .5], br, [1, 0, 0], uvP(0, 5, 16, 33)); rebL(A0, FZ - .2, FZ + .5, 0, TA, -1); rebL(A0, Z2, FZ, ALT, TA, -1); par.quad([A1, 0, 0], [A0, 0, 0], [A0, TA, 0], [A1, TA, 0], [.85, .85, .85], [0, 0, -1], uvP(0, 5, 16, 33));
  mad.caixa(A0, 0, FZ + .4, A1 + .05, .5, FZ + .68, BG[0], { topo: BG[2] }); mad.caixa(A0, 2.95, FZ + .4, A1 + .05, 3.3, FZ + .66, BG[1], { topo: BG[2] }); viga(A0, A1, TA - .5, FZ + .5, .45, .35); for (const x of [A0 + .15, A1 - .1]) mad.caixa(x - .2, 0, FZ + .35, x + .2, TA, FZ + .72, BG[1]);
  for (const x of [48.6, 57.4]) { janela(x, .95, FZ + .5); janela(x, 3.75, FZ + .5, 1.5, 1.6); } telhado(A0 - .3, 60.7, 13.6, TA - .1, 5.6, TA + 3.6, -.8, cor('#8a5a4c')); oit(A1, 1, TA - .1, 12.9, 5.6, TA + 3.4, -.2, cor('#a88a68')); oit(A0 - .02, -1, TA - .1, 12.9, 5.6, TA + 3.4, -.2, cor('#a88a68'));
  // porta com toldo listrado
  por.quad([AX - 1.25, .02, FZ + .6], [AX + 1.25, .02, FZ + .6], [AX + 1.25, 2.75, FZ + .6], [AX - 1.25, 2.75, FZ + .6], [1.12, .96, .9], [0, 0, 1], uvP(18, 5, 46, 38)); for (const s of [-1, 1]) toldo.caixa(AX + s * 1.62 - .32, 0, FZ + .45, AX + s * 1.62 + .32, 2.9, FZ + .82, cor('#efe2d2'));
  for (let i = 0; i < 9; i++) { const x0 = AX - 2.25 + i * .5, x1 = x0 + .5, c = cor(i % 2 ? '#f6ece2' : '#c02a30'), za = FZ + .55, zb = FZ + 2.05; toldo.quad([x0, 3.02, zb], [x1, 3.02, zb], [x1, 3.85, za], [x0, 3.85, za], c, V.no([0, .87, .5])); toldo.quad([x1, 2.98, zb], [x0, 2.98, zb], [x0, 3.81, za], [x1, 3.81, za], V.es(c, .6), [0, -1, 0]); toldo.quad([x0, 2.72, zb], [x1, 2.72, zb], [x1, 3.02, zb], [x0, 3.02, zb], V.es(c, .9), [0, 0, 1]); toldo.tri([x0, 2.72, zb], [(x0 + x1) / 2, 2.58, zb], [x1, 2.72, zb], V.es(c, .9), null, null, [0, 0, 1]); }
  const pq = new Malha(); pq.quad([AX - .55, 4.35, FZ + .62], [AX + .55, 4.35, FZ + .62], [AX + .55, 5.45, FZ + .62], [AX - .55, 5.45, FZ + .62], br, [0, 0, 1], [[0, .1], [1, .1], [1, .92], [0, .92]]);
  // escada da varanda
  const ND = 12; for (let i = 0; i < ND; i++) { const y = ALT * (i + 1) / ND, z = ESC.z1 - (ESC.z1 - ESC.z0) * i / ND, z2 = ESC.z1 - (ESC.z1 - ESC.z0) * (i + 1) / ND; piso.caixa(ESC.x0 + .1, y - .13, z2 - .06, ESC.x1 - .1, y, z, [1, .96, .9], { uv: .5, lado: [.6, .5, .45] }); mad.caixa(ESC.x0 + .2, y - .3, z2, ESC.x1 - .2, y - .12, z2 + .05, BG[0]); }
  for (const x of [ESC.x0, ESC.x1]) { const k = (y, z, h, w, c) => { const a = [[x - w, 0 + y, ESC.z1], [x + w, 0 + y, ESC.z1], [x + w, ALT + y, ESC.z0], [x - w, ALT + y, ESC.z0]], b = a.map(v => V.ad(v, [0, h, 0])); mad.quad(b[0], b[1], b[2], b[3], V.es(c, 1.15)); mad.quad(a[1], a[2], b[2], b[1], c); mad.quad(a[3], a[0], b[0], b[3], c); mad.quad(a[0], a[1], b[1], b[0], c); mad.quad(a[1], a[0], a[3], a[2], V.es(c, .6)); }; k(-.32, 0, .42, .09, BG[2]); k(.98, 0, .13, .09, BG[2]); for (let i = 0; i <= 8; i++) { const t = i / 8, y = ALT * t, z = ESC.z1 - (ESC.z1 - ESC.z0) * t, g = i % 8 === 0; mad.caixa(x - (g ? .15 : .05), y, z - (g ? .15 : .05), x + (g ? .15 : .05), y + (g ? 1.35 : 1), z + (g ? .15 : .05), g ? BG[2] : BG[1]); } }
  const mPar = mat({ mapa: tPorta }), mMad = mat({ grao: 1 }), mLiso = mat({}); add(par.geo(), mPar); add(por.geo(), mat({ mapa: tPorta })); add(mad.geo(), mMad); add(vz.geo(), mMad); add(toldo.geo(), mLiso); add(tel.geo(), mat({ mapa: tTel })); add(piso.geo(), mat({ mapa: tPiso })); add(pq.geo(), mat({ mapa: tPlaca }), { sombra: false });
  add(jan.geo(), mat({ mapa: tJan }), { sombra: false });
  // vidros acesos à noite
  const vid = new Malha(), am = cor('#ffd98a'); for (const x of [48.6, 57.4]) for (const y of [1.1, 3.9]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) vid.quad([x - 1.2 + i * .64, y + j * .75, FZ + .615], [x - .82 + i * .64, y + j * .75, FZ + .615], [x - .82 + i * .64, y + .5 + j * .75, FZ + .615], [x - 1.2 + i * .64, y + .5 + j * .75, FZ + .615], am, [0, 0, 1]);
  for (let i = 0; i < 10; i++) if (i % 3 !== 1) for (const [y, z] of [[0, FZ], [ALT, Z2]]) for (const s of [-1, 1]) { const x = 3 + i * 4 + s * .43; vid.quad([x - .2, y + 1.65, z + .075], [x + .2, y + 1.65, z + .075], [x + .2, y + 2.25, z + .075], [x - .2, y + 2.25, z + .075], am, [0, 0, 1]); }
  M.vidros = add(vid.geo(), mat({ livre: 1, brilha: 1 }), { sombra: false }); M.vidros.visible = false;

  // ---------- ponte ----------
  const pt = new Malha(), PM = ['#6a2c22', '#9a4632', '#c06a4a'].map(cor); { const N = 20, L = PX[1] - PX[0]; for (let i = 0; i < N; i++) { const x0 = PX[0] + L * i / N, x1 = x0 + L / N - .05, y = arco((x0 + x1) / 2) || .04; pt.caixa(x0, y - .14, PZ[0] - .02, x1, y, PZ[1] + .02, i % 2 ? PM[1] : V.es(PM[1], 1.12), { topo: i % 3 ? PM[1] : PM[2] }); }
    for (const z of [PZ[0] - .02, PZ[1] + .02]) { for (let i = 0; i <= 6; i++) { const x = PX[0] + .1 + (L - .2) * i / 6, y = arco(x), g = i % 6 === 0; pt.caixa(x - (g ? .16 : .07), y - .3, z - (g ? .16 : .07), x + (g ? .16 : .07), y + (g ? 1.25 : .95), z + (g ? .16 : .07), g ? PM[2] : PM[1]); if (g) pt.caixa(x - .22, y + 1.25, z - .22, x + .22, y + 1.36, z + .22, PM[2]); }
      for (const h of [.45, .9]) { const Q = [], r = [], c = []; for (let i = 0; i <= 12; i++) { const x = PX[0] + L * i / 12; Q.push([x, arco(x) + h, z]); r.push(.06); c.push(PM[h > .5 ? 2 : 1]); } pt.tubo(Q, r, 5, c); } } } add(pt.geo(), mMad);

  // ---------- cerca (com portão embaixo, como no mapa) ----------
  const ce = new Malha(), CC = ['#4a2c24', '#7a4a3c', '#96604c'].map(cor), cerca = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.5), hx = x1 !== x0; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; ce.caixa(x - .09, 0, z - .09, x + .09, 1.15, z + .09, CC[1], { topo: CC[2], semBase: 1 }); } for (const y of [.42, .85]) ce.caixa(hx ? x0 : x0 - .05, y, hx ? z0 - .05 : z0, hx ? x1 : x0 + .05, y + .13, hx ? z0 + .05 : z1, CC[1], { topo: CC[2] }); };
  cerca(.4, 51.4, 21.8, 51.4); cerca(24.2, 51.4, 60.5, 51.4); cerca(68.6, 51.4, 73.4, 51.4); cerca(73.4, 0, 73.4, 51.4); cerca(.4, 12.6, .4, 51.4);
  for (const x of [21.8, 24.2]) { ce.caixa(x - .2, 0, 51.2, x + .2, 2.1, 51.6, CC[1]); ce.caixa(x - .28, 2.1, 51.12, x + .28, 2.3, 51.68, CC[2]); } add(ce.geo(), mMad);

  // ---------- objetos ----------
  const ob = new Malha(), R = rng(9), banco = (x, z) => { const m = ['#8a4430', '#b86444', '#3a2230', '#5a3648'].map(cor); for (let i = 0; i < 4; i++) ob.caixa(x - .92, .49, z - .12 + i * .155, x + .92, .56, z + .005 + i * .155, i % 2 ? m[1] : V.es(m[1], .9), { topo: V.es(m[1], i % 2 ? 1.08 : 1) }); for (let i = 0; i < 3; i++) ob.caixa(x - .92, .74 + i * .17, z - .2 - i * .035, x + .92, .87 + i * .17, z - .14 - i * .035, i === 1 ? m[0] : m[1]);
    for (const s of [-.78, .78]) { const X = x + s, T = (p, r) => ob.tubo(p.map(q => [X, q[0], z + q[1]]), p.map(() => r), 6, p.map((_, i) => m[i % 2 ? 3 : 2])); T([[0, -.3], [.3, -.16], [.5, -.12], [.85, -.2], [1.24, -.3]], .045); T([[0, .52], [.26, .42], [.5, .44]], .045); T([[.47, -.14], [.47, .46]], .04); T([[.84, -.2], [.84, .3], [.78, .46], [.64, .48], [.5, .44]], .04); } };
  const poste = (x, z) => { const p = ['#15151f', '#2e2e3e', '#4a4a5e'].map(cor); ob.tubo([[x, 0, z], [x, .3, z], [x, .4, z], [x, .5, z], [x, 2.7, z], [x, 2.8, z]], [.34, .3, .16, .1, .07, .2], 8, [p[0], p[1], p[2], p[1], p[2], p[1]]); ob.caixa(x - .26, 3.42, z - .26, x + .26, 3.52, z + .26, p[1]); ob.tubo([[x, 3.52, z], [x, 3.8, z]], [.24, .03], 6, [p[1], p[2]]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ob.caixa(x + a * .2 - .03, 2.8, z + b * .2 - .03, x + a * .2 + .03, 3.44, z + b * .2 + .03, p[1]); M.lampadas.push([x, 3.1, z]); };
  const vP = P.vasoDePlanta(), vaso = (x, z, k = 1) => { ob.tubo([[x, 0, z], [x, .06 * k, z], [x, .5 * k, z], [x, .52 * k, z], [x, .64 * k, z], [x, .64 * k, z]], [.3 * k, .27 * k, .37 * k, .45 * k, .45 * k, .36 * k], 14, ['#7a3a20', '#8a4024', '#c0603a', '#c86a40', '#dc8250', '#5a2c18'].map(cor)); ob.tubo([[x, .58 * k, z], [x, .6 * k, z]], [.37 * k, .01], 12, [cor('#3a2418'), cor('#3a2418')]); ob.junta(vP, q => [x + q[0] * k, q[1] * k - .02, z + q[2] * k]); };
  const sofa = (x, z) => { const s = ['#7a1a24', '#b02c36', '#d0505a'].map(cor); ob.caixa(x - 1.2, .15, z - .5, x + 1.2, .55, z + .45, s[1], { topo: s[2] }); ob.caixa(x - 1.2, .15, z - .7, x + 1.2, 1.15, z - .42, s[0], { topo: s[2] }); for (const q of [-1, 1]) ob.caixa(x + q * 1.2 - .17, .1, z - .65, x + q * 1.2 + .17, .8, z + .48, s[0], { topo: s[2] }); for (const [a, b] of [[-1, -.5], [1, -.5], [-1, .35], [1, .35]]) ob.caixa(x + a - .07, 0, z + b - .07, x + a + .07, .16, z + b + .07, BG[0]); };
  const boneco = (x, z) => { const p = ['#6a4426', '#d8b070', '#f0d49a', '#c03030'].map(cor); ob.tubo([[x, 0, z], [x, 1, z]], [.09, .09], 6, [p[0], p[0]]); ob.caixa(x - .4, 0, z - .4, x + .4, .1, z + .4, p[0]); ob.bola([x, 1.25, z], [.42, .58, .34], 1, n => mix(p[1], p[2], n[1] * .5 + .5)); ob.bola([x, 2.02, z], [.29, .3, .28], 1, n => mix(p[1], p[2], n[1] * .5 + .5)); ob.tubo([[x - .85, 1.5, z], [x + .85, 1.5, z]], [.1, .1], 6, [p[1], p[1]]); ob.tubo([[x, .98, z], [x, 1.1, z]], [.44, .44], 9, [p[3], p[3]]); ob.bola([x, 1.35, z + .33], [.15, .15, .05], 1, () => p[3]); };
  for (const [k, x, z] of D.objs) k === 'sofa' ? sofa(x, z) : k === 'plant' ? vaso(x, z, 1.15) : k === 'dummy' ? boneco(x, z) : 0; for (const s of [-1, 1]) vaso(AX + s * 2.5, FZ + 1.15, .95);
  const porEsp = {}; for (const [x, z, k] of D.arv) k === 'banco' ? banco(x + 1, z + .7) : k === 'lampiao' ? poste(x + .5, z + .7) : (porEsp[k] = porEsp[k] || []).push([x + .5, z + .9]);
  add(ob.geo(), mMad);

  // ---------- plantas (instanciadas: uma malha por espécie) ----------
  const mArv = mat({ vento: .012, ventoY: 2.5, pontilha: 1, dupla: 1 }), mBaixa = mat({ vento: .06, dupla: 1 }), mMato = mat({ vento: .06, dupla: 1, pontilha: 1, toco: .05 });
  const inst = (nome, g, m, lista, o = {}) => { const im = new THREE.InstancedMesh(g, m, lista.length), r = g.boundingSphere, itens = lista.map(([x, z, e, a, y]) => { const M4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y || 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a == null ? R() * 6.283 : a), new THREE.Vector3(e || 1, e || 1, e || 1)); return { M4, c: r.center.clone().applyMatrix4(M4), r: r.radius * (e || 1), t: .9 + R() * .2 }; });
    im.frustumCulled = false; itens.forEach((q, i) => { im.setMatrixAt(i, q.M4); }); im.name = nome; cena.add(im); const some = o.copa ? new THREE.InstancedBufferAttribute(new Float32Array(lista.length), 1) : null; if (some) { g.setAttribute('some', some); itens.forEach((q, i) => { q.x = lista[i][0]; q.z = lista[i][1]; q.e = lista[i][2] || 1; q.s = 0; }); } M.inst.push({ im, itens, some, copa: o.copa, resto: o.resto || 1, topo: r.center.y * 2, longe: o.longe || 999 }); if (o.sombra) M.fixos.push(im); return im; };
  const COPA = { pinheiro: 2.4, abeto: 2.6, tilia: 4.3, freixo: 4.2, olmo: 4.9, nogueira: 5.2, carvalho: 5, castanheiro: 4.9, alamo: 1.5, salgueiro: 4.6, betula: 3.9 };
  for (const k in porEsp) if (P.ESPECIES[k]) inst(k, P.ESPECIES[k]().geo(), k === 'arbusto' ? mBaixa : mArv, porEsp[k].map(([x, z]) => [x, z, k === 'arbusto' ? 1.05 : .76 + R() * .14]), { sombra: 1, copa: COPA[k] });
  // floresta em volta do pátio
  const fl = [[], [], []]; for (let i = 0; i < 118; i++) { const s = i % 4; let x, z; if (s === 0) { x = -3 - R() * 14; z = R() * 66 - 4; } else if (s === 1) { x = 77 + R() * 14; z = R() * 66 - 4; } else if (s === 2) { x = R() * 80 - 4; z = 56 + R() * 12; if (Math.abs(x - 64.5) < 7 || Math.abs(x - 23) < 3) continue; } else { x = R() * 80 - 4; z = -5 - R() * 12; if (Math.abs(x - 65) < 6) continue; } fl[i % 3].push([x, z, .9 + R() * .35]); }
  inst('f1', P.ESPECIES.pinheiro().geo(), mArv, fl[0], { copa: 2.4 }); inst('f2', P.ESPECIES.abeto().geo(), mArv, fl[1], { copa: 2.6 }); inst('f3', P.ESPECIES.alamo().geo(), mArv, fl[2], { copa: 1.5 });
  inst('mato', P.mato().geo(), mMato, D.mato.map(([x, z]) => [x, z, .85 + R() * .3]), { sombra: 1, longe: 45, copa: .75, resto: .8 }); inst('juncos', P.juncos().geo(), mBaixa, (porEsp.juncos || []).map(([x, z]) => [x, z, 1]), { longe: 45 });
  inst('flores', P.flores().geo(), mBaixa, D.dec.filter(d => d.k === 'flores').map(d => [d.x + .5, d.y + .5, 1.15]), { longe: 32 }); inst('pedras', P.pedras().geo(), mat({}), D.dec.filter(d => d.k === 'pedras').map(d => [d.x + .4, d.y + .5, 1]), { sombra: 1, longe: 40 });
  const gr = []; function verde(x, z) { if (!livre(x, z)) return false; const p = M.px; const i = (Math.floor(z * 16) * p.width + Math.floor(x * 16)) * 4; return p.data[i + 1] > p.data[i] * 1.35; }
  function lerChao() { const c = document.createElement('canvas'); c.width = tChao.image.width; c.height = tChao.image.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(tChao.image, 0, 0); M.px = x.getImageData(0, 0, c.width, c.height); }
  M.areia = (x, z) => { const p = M.px, i = (Math.min(p.height - 1, Math.floor(z * 16)) * p.width + Math.min(p.width - 1, Math.floor(x * 16))) * 4; return p.data[i] > p.data[i + 1] * 1.05; };
  lerChao(); for (let i = 0; gr.length < 900 && i < 6000; i++) { const x = R() * 73, z = 12.5 + R() * 38; if (verde(x, z)) gr.push([x, z, .9 + R() * .8]); }
  inst('grama', P.grama().geo(), mBaixa, gr, { longe: 26 }); const vr = inst('vit', P.vitoria().geo(), mat({ dupla: 1 }), [[66, 2.8, 1], [66.8, 39, 1], [64.4, 8.6, .8], [67.8, 21.3, .9], [67.1, 34.4, .75], [63.8, 46, 1]].map(v => [v[0], v[1], v[2], null, -.27]), { longe: 45 });

  // ---------- luz dos postes à noite ----------
  const lz = new Malha(); for (const [x, y, z] of M.lampadas) lz.caixa(x - .17, y - .28, z - .17, x + .17, y + .3, z + .17, cor('#ffdf90')); add(lz.geo(), mat({ livre: 1, brilha: 1 }), { sombra: false });
  const hal = new Malha(); for (const [x, , z] of M.lampadas) hal.quad([x - 4.5, .05, z + 4.5], [x + 4.5, .05, z + 4.5], [x + 4.5, .05, z - 4.5], [x - 4.5, .05, z - 4.5], br, [0, 1, 0], [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  const mH = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float noite; void main(){ float r = length(floor(v * 36.) / 36.); float a = r < .35 ? .34 : r < .62 ? .2 : r < .9 ? .09 : 0.; gl_FragColor = vec4(vec3(1.,.78,.4) * a * noite, 1.); }' });
  M.halos = add(hal.geo(), mH, { sombra: false }); M.halos.visible = false;

  // ---------- chuva ----------
  const NC = 700, cp = new Float32Array(NC * 6), cs = new Float32Array(NC * 2); for (let i = 0; i < NC; i++) { const x = R(), y = R(), z = R(); cp.set([x, y, z, x, y, z], i * 6); cs[i * 2 + 1] = 1; }
  const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.BufferAttribute(cp, 3)); gC.setAttribute('s', new THREE.BufferAttribute(cs, 1));
  M.chuva = new THREE.LineSegments(gC, new THREE.ShaderMaterial({ uniforms: Object.assign({ cam: { value: new THREE.Vector3() } }, U), transparent: true, depthWrite: false, vertexShader: 'attribute float s; uniform vec3 cam; uniform float tempo; void main(){ vec3 b = vec3(26., 15., 26.), p = position * b; p.y -= tempo * 19.; p.x -= tempo * 2.5; p = mod(p - cam + b * .5, b) + cam - b * .5; p.y += s * .62; p.x += s * .08; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(.82,.9,1.,.62); }' })); M.chuva.frustumCulled = false; M.chuva.visible = false; cena.add(M.chuva);

  // ---------- chão final: pinta as sombras uma única vez dentro da textura (não custa nada por quadro) ----------
  const rt = new THREE.WebGLRenderTarget(1184, 832, { minFilter: THREE.NearestMipmapLinearFilter, magFilter: THREE.NearestFilter, generateMipmaps: true, depthBuffer: false }), c2 = new THREE.OrthographicCamera(0, W, 0, -H, -50, 50); c2.position.set(0, 20, 0); c2.up.set(0, 0, -1); c2.lookAt(0, 0, 0); c2.updateMatrixWorld();
  const s2 = new THREE.Scene(), rs = new THREE.WebGLRenderTarget(1184, 832, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }), mS = matSombra(0), mSA = mS; const pais = M.fixos.map(k => [k, k.parent, k.material]);
  pais.forEach(([k]) => { k.material = mS; s2.add(k); }); rend.setRenderTarget(rs); rend.setClearColor(0xffffff, 1); rend.clear(); rend.render(s2, c2); pais.forEach(([k, p, m]) => { k.material = m; p.add(k); });
  const lido = new Uint8Array(1184 * 832 * 4); rend.readRenderTargetPixels(rs, 0, 0, 1184, 832, lido); const luz = new Uint8Array(592 * 416); for (let j = 0; j < 416; j++) for (let i = 0; i < 592; i++) luz[j * 592 + i] = lido[((831 - j * 2) * 1184 + i * 2) * 4]; M.naSombra = (x, z) => { const i = Math.floor(x * 8), j = Math.floor(z * 8); return i >= 0 && j >= 0 && i < 592 && j < 416 && luz[j * 592 + i] < 128; };
  const ca = document.createElement('canvas'); ca.width = 592; ca.height = 416; const xa = ca.getContext('2d'); xa.fillStyle = '#fff'; xa.fillRect(0, 0, 592, 416); const borra = (x, z, r, f) => { const g = xa.createRadialGradient(x * 8, z * 8, 0, x * 8, z * 8, r * 8); g.addColorStop(0, `rgba(20,30,50,${f})`); g.addColorStop(.45, `rgba(20,30,50,${f * .6})`); g.addColorStop(1, 'rgba(20,30,50,0)'); xa.fillStyle = g; xa.fillRect((x - r) * 8, (z - r) * 8, r * 16, r * 16); };
  for (const k in porEsp) if (k !== 'juncos') for (const [x, z] of porEsp[k]) borra(x, z, k === 'arbusto' ? 1.3 : 1.9, .5); for (const [x, z] of D.mato) borra(x, z, 1.2, .45); for (const [k, x, z] of D.objs) borra(x, z, k === 'sofa' ? 1.5 : .8, .5); for (const [x, z, k] of D.arv) if (k === 'banco') borra(x + 1, z + .8, 1.2, .35); else if (k === 'lampiao') borra(x + .5, z + .7, .7, .5); for (const s of [-1, 1]) borra(AX + s * 2.5, FZ + 1.15, .8, .5);
  { const g = xa.createLinearGradient(0, FZ * 8, 0, (FZ + 1.5) * 8); g.addColorStop(0, 'rgba(20,30,50,.6)'); g.addColorStop(1, 'rgba(20,30,50,0)'); xa.fillStyle = g; xa.fillRect(0, FZ * 8, 46 * 8, 12); xa.save(); xa.translate(0, 4); xa.fillRect(46 * 8, FZ * 8, 14 * 8, 12); xa.restore(); }
  const tA = new THREE.CanvasTexture(ca); tA.minFilter = tA.magFilter = THREE.LinearFilter; tA.generateMipmaps = false;
  const qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { a: { value: tChao }, b: { value: rs.texture }, o: { value: tA } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D a, b, o; void main(){ vec3 c = texture2D(a, v).rgb * floor(texture2D(o, (floor(v * vec2(1184., 832.)) + .5) / vec2(1184., 832.)).rgb * 10. + .5) / 10.; float s = texture2D(b, v).r; gl_FragColor = vec4(mix(c * vec3(.5, .6, .68), c, s), 1.); }', depthTest: false })), s3 = new THREE.Scene(); qd.frustumCulled = false; s3.add(qd);
  rend.setRenderTarget(rt); rend.render(s3, c2); rend.setRenderTarget(null); rs.dispose();
  const mCh = mat({ mapa: rt.texture, livre: 1, mundoUV: 1, cores: false }); const chao = new THREE.Mesh(g0, mCh); chao.matrixAutoUpdate = false; cena.add(chao); M.chao = chao;

  // só desenha o que a câmera vê
  const fr = new THREE.Frustum(), mm = new THREE.Matrix4(), sp = new THREE.Sphere();
  // e apaga a copa das árvores que estão entre a câmera e o herói
  M.recorta = (cam, alvo, dt) => {
    fr.setFromProjectionMatrix(mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let tot = 0; const c = cam.position, dx = c.x - alvo.x, dz = c.z - alvo.z, dy = c.y - alvo.y, L2 = dx * dx + dz * dz || 1, pas = dt == null ? 1 : Math.min(1, dt * 7);
    for (const g of M.inst) { let n = 0; for (const q of g.itens) {
      if (g.copa) { const t = Math.max(0, Math.min(1.12, ((q.x - alvo.x) * dx + (q.z - alvo.z) * dz) / L2)), d = Math.hypot(alvo.x + dx * t - q.x, alvo.z + dz * t - q.z), y = alvo.y + dy * t, r = g.copa * q.e; const tapa = (t > .03 && d < r + .7 && y < g.topo * q.e + .8) || (g.copa > 1 && Math.hypot(alvo.x - q.x, alvo.z - q.z) < r * .85); q.s += ((tapa ? g.resto : 0) - q.s) * pas; if (q.s < .01) q.s = 0; }
      sp.center = q.c; sp.radius = q.r; if (q.c.distanceTo(c) - q.r < g.longe && fr.intersectsSphere(sp)) { if (g.copa) g.some.array[n] = q.s; g.im.setMatrixAt(n++, q.M4); } }
      g.im.count = n; g.im.visible = n > 0; g.im.instanceMatrix.needsUpdate = true; if (g.copa) g.some.needsUpdate = true; tot += n; } M.vistos = tot; };
  return M;
}
