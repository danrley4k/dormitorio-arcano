// Materiais do jogo 3D (versão realista): luz suave, texturas HD, folhas com transparência, chão misturado e céu.
import * as THREE from './three.module.js';
export const U = { sol: { value: new THREE.Vector3(-.46, .74, .5).normalize() }, corSol: { value: new THREE.Color(1, 1, 1) }, corSom: { value: new THREE.Color(.6, .64, .8) }, nevoa: { value: new THREE.Color(.62, .82, .95) }, ceu: { value: new THREE.Color(.3, .6, .88) }, nublado: { value: 0 }, nv: { value: new THREE.Vector2(34, 78) }, tempo: { value: 0 }, heroi: { value: new THREE.Vector3() }, heroiD: { value: 10 }, tela: { value: new THREE.Vector2(1, 1) }, noite: { value: 0 }, molhado: { value: 0 }, luzH: { value: 1 }, quente: { value: 0 }, vento: { value: 1 },
  centro: { value: new THREE.Vector2() }, tLuz: { value: null }, tMasc: { value: null }, puxa: { value: new THREE.Vector3() }, yaw: { value: 0 }, aguaY: { value: -.3 } };
const tR = (() => { const n = 64, d = new Uint8Array(n * n * 4); let s = 90127; for (let i = 0; i < d.length; i += 4) { s = (s * 16807) % 2147483647; d[i] = d[i + 1] = d[i + 2] = s % 256; d[i + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })(); U.tRuido = { value: tR };
// ruído lido de uma textura pequena (bem mais leve no celular que calcular a cada ponto); RUIDO_P é o calculado, para relevo bem de perto
export const RUIDO = `uniform sampler2D tRuido; float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ns(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.-2.*f); return texture2D(tRuido, (i + f + .5) / 64.).r; }`;
export const RUIDO_P = `float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }`;
const VS = `
#include <common>
#include <skinning_pars_vertex>
uniform float tempo, vento; varying vec3 vC, vN, vW; varying vec2 vU; varying float vD;
#ifdef HEROI
 varying vec3 vL;
#endif
#ifdef PONTILHA
 attribute float some; varying float vS; varying vec3 vP;
#endif
#ifdef CHAO
 attribute float mg; varying float vM;
#endif
void main(){
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
  #endif
  vec4 w = M * vec4(transformed, 1.);
  #ifdef VENTO
    float k = max(0., transformed.y - VENTO_Y); float f = tempo * 1.5 + w.x * .5 + w.z * .37;
    w.x += (sin(f) + .4 * sin(f * 2.3 + transformed.x * 3.)) * VENTO * k * vento; w.z += cos(f * .8 + transformed.z * 2.) * VENTO * .6 * k * vento;
    #ifdef FOLHA
      if (uv.x > -.5) { float g = uv.y * step(0., uv.x) * .05 * vento; w.xyz += g * vec3(sin(tempo * 5.1 + w.y * 7. + w.x * 9.), .6 * sin(tempo * 6.3 + w.x * 11. + w.z * 5.), cos(tempo * 4.7 + w.z * 8.)); }
    #endif
  #endif
  #ifdef SOMBRA
    w.x += -SOL.x / SOL.y * max(0., w.y - SY); w.z += -SOL.z / SOL.y * max(0., w.y - SY); w.y = SY;
  #endif
  vN = normalize(mat3(M) * objectNormal);
  vC = vec3(1.);
  #ifdef USE_COLOR
    vC = color;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vC *= instanceColor;
  #endif
  vU = uv; vW = w.xyz;
  #ifdef PONTILHA
    vS = some; vP = position;
  #endif
  #ifdef HEROI
    vL = position;
  #endif
  #ifdef CHAO
    vM = mg;
  #endif
  vec4 e = viewMatrix * w; vD = -e.z; gl_Position = projectionMatrix * e;
}`;
const FS = `
uniform vec3 sol, corSol, corSom, nevoa, heroi; uniform vec2 nv, tela; uniform float heroiD, noite, tempo, molhado; uniform sampler2D mapa; varying vec3 vC, vN, vW; varying vec2 vU; varying float vD;
#ifdef HEROI
 varying vec3 vL; uniform float luzH, quadro, quente;
#endif
#ifdef PONTILHA
 varying float vS; varying vec3 vP;
#endif
#ifdef CHAO
 varying float vM; uniform sampler2D tG, tT, tP, tLuz, tMasc;
#endif
${RUIDO}
float bay(vec2 p){ vec2 a = floor(mod(p, 2.)), b = floor(mod(p / 2., 2.)); return (4. * mod(a.x * 2. + a.y * 3., 4.) + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
void main(){
  #ifdef PONTILHA
    float so = vS * smoothstep(TOCO, TOCO + .5, vP.y); if (so > .02 && bay(gl_FragCoord.xy) < so) discard;
    if (vD < 2.6) discard;
  #endif
  vec4 t = vec4(1.); vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  #ifdef CHAO
    // chão: grama e terra em alta definição, misturadas pela máscara do mapa original; margem e leito do rio com seixos
    vec2 q = vW.xz / vec2(74., 52.); vec3 g = texture2D(tG, vW.xz * .27).rgb, a = texture2D(tT, vW.xz * .23).rgb, p = texture2D(tP, vW.xz * .36).rgb; bool dentro = q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.;
    float gr = ns(vW.xz * .19) * .6 + ns(vW.xz * .6) * .4, ms = dentro ? texture2D(tMasc, q).r : 0.; g *= mix(vec3(.74, .86, .72), vec3(1.16, 1.1, .92), gr); g = mix(g, texture2D(tG, vW.zx * .071).rgb * 1.05, .3);
    float m = smoothstep(.36, .62, ms + (lum(g) - .42) * -.55 + (ns(vW.xz * 5.) - .5) * .3); vec3 c = mix(g, a * mix(.86, 1.1, gr), m); float n3 = (ns(vW.xz * 2.7) - .5);
    float b = smoothstep(.05, .5, vM + n3 * .35), f = smoothstep(.45, .8, vM + n3 * .25); c = mix(c, a * vec3(.62, .56, .5), b); c = mix(c, p, f); c *= mix(1., .80, smoothstep(.12, -.12, vW.y - (-.3)) );
    vec2 l = dentro ? texture2D(tLuz, q).rg : vec2(1.); float luz = mix(.3, 1., l.x) * step(-.05, vW.y) + (1. - step(-.05, vW.y)) * mix(.55, 1., l.x); c *= mix(corSom * .82, corSol * 1.06, luz) * mix(.45, 1., l.y); c *= 1. - .28 * molhado * (1. - f);
    float pz = molhado * smoothstep(.56, .64, ns(vW.xz * .7) * .6 + ns(vW.xz * 1.7) * .4) * m; if (pz > .01) { vec3 r = reflect(-v, normalize(vec3(ns(vW.xz * 9. + tempo * 3.) - .5, 14., ns(vW.zx * 9. - tempo * 3.) - .5))); c = mix(c, nevoa * (.75 + .4 * r.y), pz * .45); }
  #else
  #ifdef MAPA
    #ifdef QUADROS
      vec2 qd = vec2(mod(quadro, 3.), floor(quadro / 3.)); t = texture2D(mapa, vec2((clamp(vU.x, .006, .994) + qd.x) / 3., (clamp(vU.y, .006, .994) + 1. - qd.y) / 2.));
    #elif defined(FOLHA)
      if (vU.x >= 0.) { t = texture2D(mapa, vU); if (t.a < .42) discard; t.rgb = t.rgb * 1.42 + .02; }
      else if (vU.x < -1.5) t.rgb = vec3(.55 + .5 * ns(vP.xy * 6. + vP.z * 5.)); else { float an = atan(vP.x, vP.z); float k = ns(vec2(an * 7. + vP.y * .6, vP.y * 2.2)) * .55 + ns(vec2(an * 19., vP.y * 5.)) * .45; t.rgb = vec3(.55 + .8 * k * k); }
    #else
      t = texture2D(mapa, vU); if (t.a < .5) discard;
    #endif
    #ifdef LUMI
      t.rgb = vec3(lum(t.rgb) / LUMI);
    #endif
  #endif
  vec3 c = vC * t.rgb;
  #ifdef GRAO
    c *= .82 + .36 * (ns(vW.xz * 5. + vW.y * 7.) * .5 + ns(vW.xy * 21. + vW.z * 17.) * .5);
  #endif
  #ifdef LIVRE
    c *= corSol;
  #elif defined(HEROI)
    HEROI_LUZ
  #else
    float d = dot(n, sol), s = smoothstep(-.45, 1., d); vec3 lz = mix(corSom * .8, corSol * 1.12, s) + corSol * .1 * max(0., n.y);
    #ifdef FOLHA
      // folha deixa passar um pouco de sol e brilha de leve
      if (vU.x > -.5) { lz += corSol * vec3(.55, .6, .2) * pow(max(0., dot(-v, sol)), 3.) * .7; lz += corSol * pow(max(0., dot(n, normalize(sol + v))), 18.) * .16; }
    #endif
    c *= lz; c *= 1. - .16 * molhado;
    #ifdef BRILHO
      vec3 hf = normalize(sol + v); c += corSol * pow(max(0., dot(n, hf)), 40.) * BRILHO;
    #endif
  #endif
  #endif
  #ifdef BRILHA
    c = mix(c, vC * t.rgb * 1.2, noite);
  #endif
  c = mix(c, nevoa, smoothstep(nv.x, nv.y, vD));
  #if defined(HEROI) && !defined(OPACO)
    gl_FragColor = vec4(c, .5);
  #else
    gl_FragColor = vec4(c, 1.);
  #endif
}`;
// luz do herói: pele, pano, couro e cabelo respondem diferente (uv.x negativo diz o material: -1 pano, -2 couro, -3 metal, -4 calça)
const HEROI_LUZ = `
    float d = dot(n, sol), tipo = floor(-vU.x + .5), br = 0., po = 20.; vec3 nn = n;
    if (vU.x < -.5) {
      vec2 f = vec2(vL.x * 1.2 + vL.z, vL.y) * 190.; float tr = sin(f.x) * sin(f.y);
      if (tipo < 1.5) { c *= .93 + .07 * tr; c *= .9 + .2 * ns(vL.xy * 9. + vL.z * 7.); br = .05; po = 9.; }
      else if (tipo < 2.5) { c *= .74 + .5 * (ns(vL.xy * 34. + vL.z * 29.) * .5 + ns(vL.zy * 11.) * .5); br = .34; po = 26.; }
      else if (tipo < 3.5) { br = 1.1; po = 36.; }
      else { c *= .9 + .1 * sin(f.x * .7 + f.y * .7); br = .04; }
    } else { br = .07; po = 14.; }
    float s = smoothstep(-.42, .95, d); s = mix(min(s, .34) * .85, s, luzH); vec3 cb = c; vec3 lz = mix(corSom * .84, corSol * 1.14, s) + corSol * .1 * max(0., n.y);
    #ifdef PELE
      lz += vec3(.20, .055, .02) * smoothstep(.5, .0, abs(d - .06)) * (.35 + .65 * luzH);   // calor da pele na passagem da luz
    #endif
    c *= lz; c = mix(c, cb * vec3(1.12, .86, .56) * (.5 + .6 * smoothstep(-.2, .7, n.y * .5 + .3)), quente);
    c += corSol * pow(max(0., dot(n, normalize(sol + v))), po) * br * (.25 + .75 * luzH);
    float rim = pow(1. - max(0., dot(n, v)), 3.4); c += mix(nevoa, corSol, .5) * (c * .8 + .05) * rim * (.35 + .5 * luzH);
`;
export function mat(o = {}) {
  const defines = {}; if (o.vento) { defines.VENTO = o.vento.toFixed(4); defines.VENTO_Y = (o.ventoY || 0).toFixed(2); } if (o.mapa) defines.MAPA = 1; if (o.livre) defines.LIVRE = 1; if (o.pontilha) { defines.PONTILHA = 1; defines.TOCO = (o.toco == null ? .75 : o.toco).toFixed(2); } if (o.brilha) defines.BRILHA = 1; if (o.heroi) defines.HEROI = 1; if (o.opaco) defines.OPACO = 1; if (o.grao) defines.GRAO = 1; if (o.quadros) defines.QUADROS = 1; if (o.folha) defines.FOLHA = 1; if (o.lumi) defines.LUMI = o.lumi.toFixed(3); if (o.pele) defines.PELE = 1; if (o.brilho) defines.BRILHO = o.brilho.toFixed(3); if (o.chao) defines.CHAO = 1;
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS.replace('HEROI_LUZ', HEROI_LUZ), defines, uniforms: Object.assign({}, U, { mapa: { value: o.mapa || null }, quadro: { value: 0 } }, o.chao || {}), vertexColors: o.cores !== false, side: o.dupla ? THREE.DoubleSide : THREE.FrontSide });
}
// sombra "achatada" no chão: a mesma malha projetada na direção do sol
export function matSombra(y, o = {}) {
  const s = U.sol.value, defines = { SOMBRA: 1, SOL: `vec3(${s.x.toFixed(4)},${s.y.toFixed(4)},${s.z.toFixed(4)})`, SY: y.toFixed(3) }; if (o.mapa) defines.RECORTE = 1;
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'uniform float op; uniform sampler2D mapa; varying vec2 vU; void main(){\n#ifdef RECORTE\n if (vU.x >= 0. && texture2D(mapa, vU).a < .42) discard;\n#endif\n gl_FragColor = vec4(' + (o.cor || '0.,0.03,0.08') + ', op); }', defines, uniforms: Object.assign({}, U, { op: { value: o.op == null ? 1 : o.op }, mapa: { value: o.mapa || null } }), side: THREE.DoubleSide, transparent: (o.op || 1) < 1, depthWrite: false });
  if (o.stencil) { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.NotEqualStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; }
  return m;
}
// céu: degradê, sol ou lua, nuvens macias e estrelas (a água usa a mesma função no reflexo)
export const CEU = `uniform vec3 nevoa, ceu, corSol, sol; uniform float tempo, noite, nublado; ${RUIDO}
  float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < OIT; i++) { s += a * ns(p); p = p * 2.07 + vec2(3.1, 1.7); a *= .5; } return s; }
  vec3 corCeu(vec3 n){ float y = max(0., n.y); vec3 c = mix(nevoa, ceu, smoothstep(.0, .6, y)); vec3 dl = normalize(vec3(sol.x, sol.y * .62, -abs(sol.z))); float s = dot(n, dl);
    if (nublado < .5) { if (noite < .5) { c += vec3(1., .85, .6) * (pow(max(0., s), 24.) * .28 + pow(max(0., s), 900.) * 1.4); } else { c = mix(c, vec3(.96, .96, .88), smoothstep(.9972, .9980, s)); c += vec3(.3, .35, .5) * pow(max(0., s), 60.) * .5; vec2 g = n.xz / (.35 + n.y) * 60., k = floor(g); float h = hh(k); if (h > .975 && n.y > .05) c += vec3(.8, .88, 1.) * smoothstep(.22, .0, length(fract(g) - .5)) * (.55 + .45 * sin(tempo * 2. + h * 900.)); } }
    if (n.y > .02) { vec2 p = n.xz / (n.y + .16) * 1.15; p.x += tempo * .008; float v = fb(p * 1.5), k = smoothstep(.47 - nublado * .3, .74 - nublado * .3, v) * smoothstep(.02, .2, n.y), lu = smoothstep(.25, -.2, fb(p * 1.5 + dl.xz * .14) - v); vec3 nc = mix(vec3(.72, .79, .9), vec3(1.05, 1.02, .98), lu); nc = mix(nc * corSol, nevoa * (1. + .3 * lu), noite * .82 + nublado * .85); c = mix(c, nc, k * .94); }
    return c; }`;
export function criarCeu() {
  const m = new THREE.ShaderMaterial({ uniforms: U, defines: { OIT: 5 }, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }', fragmentShader: `varying vec3 d; ${CEU} void main(){ gl_FragColor = vec4(corCeu(normalize(d)), 1.); }` });
  const k = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); k.frustumCulled = false; k.renderOrder = -10; return k;
}
