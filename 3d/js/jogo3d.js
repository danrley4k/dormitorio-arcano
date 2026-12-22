// Dormitório Arcano 3D (teste): pátio do Rubi.
import * as THREE from './three.module.js';
import { mat, matSombra, U } from './mat3d.js?v=5';
import { criarHeroi } from './humano3d.js?v=5';
import { criarMundo } from './mundo3d.js?v=5';
THREE.ColorManagement.enabled = false;
const $ = i => document.getElementById(i), cv = $('cv'), J = window.J = { q: 0, esc: 1, clima: 'sol', zoom: 2 };
const QUAL = [['AUTO', 0], ['LEVE', .67], ['PIXEL', 1], ['FINO', 2]], DEGRAU = [.67, 1, 1.5, 2], CLIMA = ['sol', 'chuva', 'noite'], ZOOM = [2.5, 5.2, 9.4, 15];
const aviso = t => { $('carga').innerHTML = '<p>' + t + '</p>'; $('carga').hidden = false; };
let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); } catch (e) { aviso('Este aparelho não abriu o 3D (WebGL). Me manda o modelo do celular.'); throw e; }
R.outputColorSpace = THREE.LinearSRGBColorSpace; R.autoClear = false; R.info.autoReset = false;
let M = null, H = null;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .5, 130);

// ---------- imagem: desenha pequeno, contorna como nos sprites e amplia sem borrar ----------
let rt = null, rt2 = null; const VQ = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', cq = new THREE.Camera(), sq = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sq.add(quad);
// contorno: no cenário só nas silhuetas; no herói (marcado pelo alfa) também entre braço, casaco e perna, como no sprite
const mCont = new THREE.ShaderMaterial({ uniforms: { c: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, vertexShader: VQ,
  fragmentShader: `varying vec2 v; uniform sampler2D c, z; uniform vec2 px; float L(vec2 p){ float d = texture2D(z, p).r * 2. - 1.; return 130. / (130.5 - d * 129.5); }
  void main(){ vec4 k = texture2D(c, v); float a = L(v); if (a < 46.) { float h = L(v - vec2(px.x, 0.)) + L(v + vec2(px.x, 0.)) - 2. * a, w = L(v - vec2(0., px.y)) + L(v + vec2(0., px.y)) - 2. * a, e = max(h, w), H = step(k.a, .75), t = mix(.34 + a * .035, .05 + a * .0065, H); k.rgb *= mix(1., mix(.86, 1., H), smoothstep(t, t * 1.7, e) * (1. - smoothstep(26., 46., a))); } gl_FragColor = vec4(k.rgb, 1.); }` });
// suavização das bordas (FXAA), só nas resoluções altas
const mAA = new THREE.ShaderMaterial({ uniforms: { c: { value: null }, px: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, vertexShader: VQ,
  fragmentShader: `varying vec2 v; uniform sampler2D c; uniform vec2 px; float l(vec3 k){ return dot(k, vec3(.299, .587, .114)); }
  void main(){ vec3 m = texture2D(c, v).rgb; float a = l(texture2D(c, v + vec2(-1., -1.) * px * .5).rgb), b = l(texture2D(c, v + vec2(1., -1.) * px * .5).rgb), d = l(texture2D(c, v + vec2(-1., 1.) * px * .5).rgb), e = l(texture2D(c, v + px * .5).rgb), o = l(m), mn = min(o, min(min(a, b), min(d, e))), mx = max(o, max(max(a, b), max(d, e)));
    if (mx - mn < max(.05, mx * .12)) { gl_FragColor = vec4(m, 1.); return; } vec2 r = vec2(-((a + b) - (d + e)), (a + d) - (b + e)); float k = 1. / (min(abs(r.x), abs(r.y)) + max((a + b + d + e) * .03125, .0078)); r = clamp(r * k, -6., 6.) * px;
    vec3 A = .5 * (texture2D(c, v + r * (1. / 3. - .5)).rgb + texture2D(c, v + r * (2. / 3. - .5)).rgb), B = A * .5 + .25 * (texture2D(c, v - r * .5).rgb + texture2D(c, v + r * .5).rgb); float q = l(B); gl_FragColor = vec4(q < mn || q > mx ? A : B, 1.); }` });
function tamanho() {
  const w = innerWidth, h = innerHeight, k = J.k = J.q ? QUAL[J.q][1] : Math.min(J.esc, Math.max(1, devicePixelRatio || 1)), W = Math.round(w * k), H = Math.round(h * k); R.setPixelRatio(1); R.setSize(W, H, false); cv.style.imageRendering = k > 1.2 ? 'auto' : 'pixelated';
  if (rt) { rt.depthTexture.dispose(); rt.dispose(); } if (rt2) { rt2.dispose(); rt2 = null; } rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, stencilBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedInt248Type) }); rt.depthTexture.format = THREE.DepthStencilFormat;
  if (k > 1.2) { rt2 = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); mAA.uniforms.c.value = rt2.texture; mAA.uniforms.px.value.set(1 / W, 1 / H); }
  mCont.uniforms.c.value = rt.texture; mCont.uniforms.z.value = rt.depthTexture; const g = k >= 2 ? 1.35 : 1; mCont.uniforms.px.value.set(g / W, g / H); U.tela.value.set(W, H); cam.aspect = w / h; cam.fov = w < h ? 52 : 42; cam.updateProjectionMatrix(); J.res = W + 'x' + H; if (M) ligaAgua(W, H);
}
// detalhes por qualidade: reflexo real, quantidade de capim
function ligaAgua(W, H) { const u = M.agua.m.uniforms; u.cor.value = rt.texture; u.prof.value = rt.depthTexture; M.chuva.material.uniforms.prof.value = rt.depthTexture; M.agua.tamanho(W, H); J.det = J.k < .9 ? 0 : J.k < 1.4 ? 1 : 2; u.temR.value = J.det ? 1 : 0; M.nCapim([.0, .55, 1][J.det]); }
// AUTO: sobe a definição enquanto o celular aguenta e desce se o FPS cair
const auto = { ruim: 0, bom: 0, teto: 3, t: 0 }; function regula(f) { if (J.q || J.testando || document.hidden) return; const i = DEGRAU.indexOf(J.esc), mx = DEGRAU.filter(d => d <= Math.max(1, devicePixelRatio || 1)).length - 1; auto.t++; if (auto.t < 5) return; if (f < 48) { auto.bom = 0; if (++auto.ruim >= 3 && i > 0) { auto.teto = i - 1; J.esc = DEGRAU[i - 1]; auto.ruim = 0; auto.t = 0; tamanho(); } } else { auto.ruim = 0; if (f > 57 && ++auto.bom > 9 && i < Math.min(mx, auto.teto)) { J.esc = DEGRAU[i + 1]; auto.bom = 0; auto.t = 0; tamanho(); } } }
addEventListener('resize', tamanho); tamanho();

// ---------- clima ----------
const CEU = { sol: ['#c4e2ee', '#fff1d8', '#7f94bd', 34, 95, '#3f8fdc'], chuva: ['#93a3ae', '#b4bec6', '#75829a', 16, 62, '#667886'], noite: ['#1b2548', '#6f80bd', '#323c74', 18, 66, '#080c22'] };
function clima(k) { J.clima = k; const c = CEU[k], S = (u, h) => u.value.set(h); S(U.nevoa, c[0]); S(U.corSol, c[1]); S(U.corSom, c[2]); U.nv.value.set(c[3], c[4]); U.noite.value = k === 'noite' ? 1 : 0; S(U.ceu, c[5]); U.nublado.value = k === 'chuva' ? 1 : 0; U.vento.value = k === 'chuva' ? 2 : 1; U.molhado.value = k === 'chuva' ? 1 : 0; if (M) { M.chuva.visible = k === 'chuva'; M.agua.m.uniforms.chuva.value = k === 'chuva' ? 1 : 0; M.vidros.visible = M.halos.visible = k === 'noite'; } $('b-clima').textContent = { sol: 'SOL', chuva: 'CHUVA', noite: 'NOITE' }[k]; }

// ---------- carregar ----------
const pos = new THREE.Vector3(53, 0, 13.7), vis = pos.clone();
const lisa = async (n, vira = true) => { const t = await new THREE.TextureLoader().loadAsync('img/' + n + '?v=5'); t.flipY = vira; t.anisotropy = 4; if (n === 'h_mecha.png') t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
const carrega = async (n, mip) => { const t = await new THREE.TextureLoader().loadAsync('img/' + n + '.png'); t.magFilter = THREE.NearestFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = !!mip; return t; };
const [pele, olho, cilio, cabelo, mecha, tC] = await Promise.all([lisa('h_pele.jpg'), lisa('h_olho.jpg'), lisa('h_cilio.png', false), lisa('h_cabelo.png', false), lisa('h_mecha.png', false), carrega('carta')]);
H = await criarHeroi({ pele, olho, cilio, cabelo, mecha }, mat({ mapa: tC, heroi: 1, cores: false })); M = await criarMundo(cena, R); cena.add(H.grupo); H.grupo.traverse(k => k.layers.enable(1)); ligaAgua(rt.width, rt.height);
const somb = new THREE.SkinnedMesh(H.geoSombra, matSombra(.03, { op: .42, stencil: 1 })); somb.bind(H.esq, new THREE.Matrix4()); somb.frustumCulled = false; somb.renderOrder = 2; H.grupo.add(somb); M.capim.renderOrder = 3;
clima('sol');

// ---------- poeira ----------
const mPo = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: 'varying vec2 v; varying vec3 c; varying float a; void main(){ v = uv - .5; c = instanceColor; vec4 o = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); float s = instanceMatrix[0][0]; a = instanceMatrix[1][1]; o.xy += position.xy * s; gl_Position = projectionMatrix * o; }',
  fragmentShader: 'varying vec2 v; varying vec3 c; varying float a; uniform vec3 corSol, corSom; void main(){ float d = length(v) * 2., k = pow(max(0., 1. - d), 1.4); gl_FragColor = vec4(c * mix(corSom, corSol, .65 - v.y * .5), k * a); }' });   // nuvem macia de pó
const NP = 26, pg = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mPo, NP), pz = [], m4 = new THREE.Matrix4(); pg.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3).fill(1), 3); pg.frustumCulled = false; pg.count = 0; cena.add(pg); let dP = 0;
function solta(n, f, k) { const ar = M.areia(pos.x, pos.z), c = ar ? [.86, .74, .53] : [.62, .64, .46]; for (let i = 0; i < n; i++) if (pz.length < NP) pz.push({ x: pos.x - Math.sin(H.ang) * f + (Math.random() - .5) * .35, y: pos.y + .06, z: pos.z - Math.cos(H.ang) * f + (Math.random() - .5) * .35, vx: (Math.random() - .5) * .9 + Math.sin(H.ang) * k, vz: (Math.random() - .5) * .9 + Math.cos(H.ang) * k, vy: .5 + Math.random() * .7, g: !ar, t: 0, d: .45 + Math.random() * .22, c, e: .6 + Math.random() * .8 }); }
function poeira(dt) { let n = 0; for (let i = pz.length - 1; i >= 0; i--) { const p = pz[i]; p.t += dt; if (p.t > p.d) { pz.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 1.6 * dt; const f = p.t / p.d, s = p.e * (.35 + .75 * f); m4.makeScale(s, (p.g ? .26 : .5) * Math.sin(Math.min(1, f + .12) * Math.PI), s); m4.setPosition(p.x, p.y, p.z); pg.setMatrixAt(n, m4); pg.instanceColor.setXYZ(n, ...p.c); n++; } pg.count = n; pg.visible = n > 0; if (n) { pg.instanceMatrix.needsUpdate = true; pg.instanceColor.needsUpdate = true; } }

// ---------- controles: analógico à esquerda, câmera arrastando o resto da tela ----------
const joy = $('joy'), pino = $('pino'), an = { x: 0, y: 0, id: null }, gira = { id: null, x: 0, y: 0 }, tec = {}; J.yaw = 0; J.pit = .62;
joy.addEventListener('pointerdown', e => { an.id = e.pointerId; joy.setPointerCapture(e.pointerId); mv(e); e.preventDefault(); }); joy.addEventListener('pointermove', e => { if (e.pointerId === an.id) mv(e); }); const larga = e => { if (e.pointerId === an.id) { an.id = null; an.x = an.y = 0; pino.style.transform = ''; } }; joy.addEventListener('pointerup', larga); joy.addEventListener('pointercancel', larga);
function mv(e) { const r = joy.getBoundingClientRect(), R0 = r.width * .36; let x = (e.clientX - r.left - r.width / 2) / R0, y = (e.clientY - r.top - r.height / 2) / R0; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } an.x = x; an.y = y; pino.style.transform = `translate(${x * R0}px,${y * R0}px)`; }
cv.addEventListener('pointerdown', e => { if (gira.id == null) { gira.id = e.pointerId; gira.x = gira.x0 = e.clientX; gira.y = gira.y0 = e.clientY; gira.t = e.timeStamp; cv.setPointerCapture(e.pointerId); $('dica').hidden = true; } }); cv.addEventListener('pointermove', e => { if (e.pointerId !== gira.id) return; J.yaw -= (e.clientX - gira.x) * .0085; J.pit = Math.max(.16, Math.min(1.25, J.pit + (e.clientY - gira.y) * .006)); gira.x = e.clientX; gira.y = e.clientY; }); const lg = e => { if (e.pointerId !== gira.id) return; gira.id = null; if (e.type === 'pointerup' && e.timeStamp - gira.t < 300 && Math.hypot(e.clientX - gira.x0, e.clientY - gira.y0) < 12) { const q = U.heroi.value, dx = e.clientX - q.x * innerWidth, dy = e.clientY - (1 - q.y) * innerHeight; if (Math.hypot(dx, dy * .7) < 85) H.fazer(['gola', 'topete', 'carta', 'quadril'][J.gst = ((J.gst || 0) + 1) % 4]); } }; cv.addEventListener('pointerup', lg); cv.addEventListener('pointercancel', lg);
addEventListener('keydown', e => { tec[e.key.toLowerCase()] = 1; if (e.key.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => { tec[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in tec) tec[k] = 0; }); addEventListener('contextmenu', e => e.preventDefault());
$('b-clima').onclick = () => clima(CLIMA[(CLIMA.indexOf(J.clima) + 1) % 3]); $('b-q').onclick = () => { J.q = (J.q + 1) % 4; $('b-q').textContent = QUAL[J.q][0]; tamanho(); }; $('b-zoom').onclick = () => { J.zoom = (J.zoom + 3) % 4; }; $('b-cam').onclick = () => { J.yaw = Math.round(J.yaw / 6.2832) * 6.2832; J.pit = .62; };
$('b-zoom').textContent = '+/-'; $('b-q').textContent = QUAL[J.q][0];

// ---------- jogo ----------
let ant = performance.now(), tempo = 0, dist = ZOOM[2], fps = 0, nF = 0, tF = ant, amost = null; const alvo = new THREE.Vector3(), dif = (a, b) => { let d = (b - a) % 6.28319; if (d > 3.14159) d -= 6.28319; if (d < -3.14159) d += 6.28319; return d; };
function passo(dt) {
  let x = an.x + (tec.arrowright || tec.d ? 1 : 0) - (tec.arrowleft || tec.a ? 1 : 0), y = an.y + (tec.arrowdown || tec.s ? 1 : 0) - (tec.arrowup || tec.w ? 1 : 0); if (J.auto) { x = J.auto[0]; y = J.auto[1]; } let mag = Math.min(1, Math.hypot(x, y)); if (tec.shift) mag = Math.min(mag, .6); if (mag < .12) mag = 0;
  if (mag) { const a = Math.atan2(x, y) + J.yaw; H.ang += dif(H.ang, a) * Math.min(1, dt * 13); }
  H.tick(dt, mag, tempo); if (H.mudou === 'frear') { solta(9, -.35, 1.1); H.mudou = 0; } dP += H.vel * dt; if (H.est === 'correr' && dP > .95) { dP = 0; solta(2, .35, -.3); }
  // anda e escorrega nas paredes
  const dx = Math.sin(H.ang) * H.vel * dt, dz = Math.cos(H.ang) * H.vel * dt; let h = M.piso(pos.x + dx, pos.z + dz, pos.y);
  if (h != null) { pos.x += dx; pos.z += dz; } else if ((h = M.piso(pos.x + dx, pos.z, pos.y)) != null) pos.x += dx; else if ((h = M.piso(pos.x, pos.z + dz, pos.y)) != null) pos.z += dz; else { h = null; H.vel *= .5; } if (h != null) pos.y += (h - pos.y) * Math.min(1, dt * 30);
  H.grupo.position.copy(pos); H.grupo.rotation.y = H.ang; H.grupo.updateMatrixWorld(true); somb.material.uniforms.op.value = (J.clima === 'sol' ? .42 : .26) * U.luzH.value; { let q = 0; if (J.clima === 'noite') for (const l of M.lampadas) q = Math.max(q, 1 - Math.hypot(l[0] - pos.x, l[2] - pos.z) / 4.6); U.quente.value = Math.max(0, q) * .85; } U.luzH.value += ((J.clima === 'chuva' ? .55 : pos.y > .6 || !M.naSombra(pos.x, pos.z) ? 1 : 0) - U.luzH.value) * Math.min(1, dt * 7); somb.visible = pos.y < .2 && !(pos.x > 64 && pos.x < 70.8);
}
function camera(dt) {
  // na varanda a câmera desce para o telhado não tapar
  dist += (ZOOM[J.zoom] - dist) * Math.min(1, dt * 7); vis.lerp(pos, Math.min(1, dt * 9)); alvo.set(vis.x, vis.y + 1.3 + .78 * Math.max(0, Math.min(1, (6.5 - dist) / 4)), vis.z); const naV = pos.y > 2.6 && pos.z < 12.6; J.pv = (J.pv || 0) + ((naV ? 1 : 0) - (J.pv || 0)) * Math.min(1, dt * 5); const pit = J.pit + (Math.min(J.pit, .2) - J.pit) * J.pv, cp = Math.cos(pit), sp = Math.sin(pit); let d = dist;
  // não deixa a câmera entrar no prédio
  for (let i = 0; i < 14; i++) { const x = alvo.x + Math.sin(J.yaw) * cp * d, z = alvo.z + Math.cos(J.yaw) * cp * d, y = alvo.y + sp * d; if (x > -1 && x < 61 && z < (x > 45.5 ? 13.9 : 13) && z > -1.5 && y < 10.8 && !(pos.y > 2 && z > 9.2)) d -= .6; else break; } d = Math.max(1.5, d);
  cam.position.set(alvo.x + Math.sin(J.yaw) * cp * d, Math.max(.4, alvo.y + sp * d), alvo.z + Math.cos(J.yaw) * cp * d); cam.lookAt(alvo); cam.updateMatrixWorld(); const v = alvo.clone().project(cam); U.heroi.value.set(v.x * .5 + .5, v.y * .5 + .5, 0); U.heroiD.value = d; H.detalhe(2.35 / d * rt.height / (2 * Math.tan(cam.fov * Math.PI / 360)));
}
let nR = 0; J.desenha = dt => {
  R.info.reset(); const n = U.nevoa.value, vA = M.agua.visivel(cam); M.agua.malha.visible = vA; U.centro.value.set(pos.x, pos.z); M.chuva.material.uniforms.cam.value.copy(cam.position);
  // 1) cena espelhada para o rio (um quadro a cada três); 2) cena; 3) contorno leve; 4) água e chuva por cima, lendo cor e profundidade; 5) suavização
  if (vA && J.det && (nR++ % 3 === 0 || dt == null)) M.agua.espelha(R, cena, cam, c => { c.layers.set(1); M.recorta(c, alvo, null, true); }, () => {});
  H.sombraP(R); M.recorta(cam, alvo, dt); R.setRenderTarget(rt); R.setClearColor(n, 1); R.clear(true, true, true); R.render(cena, cam);
  quad.material = mCont; R.setRenderTarget(rt2); R.render(sq, cq); if (vA || M.chuva.visible) R.render(M.sobre, cam); if (rt2) { quad.material = mAA; R.setRenderTarget(null); R.render(sq, cq); }
};
J.passo = (dt, n = 1) => { for (let i = 0; i < n; i++) { tempo += dt; U.tempo.value = tempo; passo(dt); poeira(dt); M.peixes(dt, tempo, pos); camera(dt); } J.desenha(); }; J.pos = pos; J.vis = vis; J.H = H; J.M = M; J.R = R; J.clima_ = clima; J.tam = tamanho; J.cam = cam;
function quadro(t) {
  requestAnimationFrame(quadro); if (J.parado) return; const dt = Math.min(.05, (t - ant) / 1000), real = t - ant; ant = t; if (dt <= 0) return; const j0 = performance.now(); tempo += dt; U.tempo.value = tempo; passo(dt); poeira(dt); M.peixes(dt, tempo, pos); camera(dt); J.desenha(dt); const js = performance.now() - j0;
  nF++; if (amost && real < 1000) amost.push([real, js]); if (t - tF >= 500) { fps = nF * 1000 / (t - tF); nF = 0; tF = t; $('fps').textContent = fps.toFixed(0) + ' FPS · ' + js.toFixed(1) + ' ms · ' + (R.info.render.triangles / 1000).toFixed(0) + ' mil tri · ' + J.k + 'x'; regula(fps); }
}
// ---------- teste de peso: mede cada qualidade e clima e gera um texto para copiar ----------
const espera = ms => new Promise(r => setTimeout(r, ms)), mede = async ms => { amost = []; await espera(ms); const a = amost; amost = null; const d = a.map(v => v[0]).sort((x, y) => x - y), n = d.length || 1; return { fps: 1000 / (d.reduce((s, v) => s + v, 0) / n), p95: d[Math.floor(n * .95)] || 0, pior: d[n - 1] || 0, js: a.reduce((s, v) => s + v[1], 0) / n, tri: R.info.render.triangles, cal: R.info.render.calls }; };
$('b-teste').onclick = async () => {
  if (J.testando) return; J.testando = 1; const q0 = J.q, c0 = J.clima, z0 = J.zoom, L = []; $('nota').hidden = false;
  const casos = []; for (const q of [2, 1, 3]) for (const c of CLIMA) casos.push([q, c, 2]); casos.push([2, 'chuva', 3]);
  for (let i = 0; i < casos.length; i++) { const [q, c, z] = casos[i]; J.q = q; J.zoom = z; tamanho(); clima(c); J.auto = i % 2 ? [-1, 0] : [1, 0]; $('nota').textContent = `teste ${i + 1}/${casos.length}: ${QUAL[q][0]} · ${c}`; await espera(600); const r = await mede(2200); L.push(`${r.fps.toFixed(0).padStart(3)} FPS · p95 ${r.p95.toFixed(0)} ms · pior ${r.pior.toFixed(0)} ms · JS ${r.js.toFixed(1)} ms · ${(r.tri / 1000).toFixed(0)} mil tri · ${r.cal} chamadas · ${QUAL[q][0]} ${J.res} · ${c}${z === 3 ? ' · câmera longe' : ''}`); }
  J.auto = null; J.q = q0; J.zoom = z0; tamanho(); clima(c0); $('b-q').textContent = QUAL[J.q][0]; $('nota').hidden = true; J.testando = 0; const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info');
  $('txt').value = ['=== TESTE 3D · Dormitório Arcano ===', new Date().toLocaleString('pt-BR'), navigator.userAgent, 'GPU: ' + (e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'), `tela ${innerWidth}x${innerHeight} · dpr ${devicePixelRatio} · memória ${navigator.deviceMemory || '?'} GB · núcleos ${navigator.hardwareConcurrency || '?'}`, '', ...L].join('\n'); $('res').hidden = false;
};
$('b-copia').onclick = async () => { try { await navigator.clipboard.writeText($('txt').value); } catch (e) { $('txt').select(); document.execCommand('copy'); } $('b-copia').textContent = 'COPIADO'; setTimeout(() => { $('b-copia').textContent = 'COPIAR'; }, 1500); }; $('b-fecha').onclick = () => { $('res').hidden = true; };
passo(.016); vis.copy(pos); camera(.016); J.desenha(); $('carga').hidden = true; window.ok = 1; requestAnimationFrame(t => { ant = t; quadro(t); });
