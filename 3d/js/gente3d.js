// Materiais de gente: pele com calor por baixo, olho molhado, cílios, cabelo fio a fio que voa com o vento e pano com trama e dobras.
import * as THREE from './three.module.js';
import { U, RUIDO_P } from './mat3d.js?v=3';
export const G = { pisca: { value: 0 }, sorri: { value: 0 }, olhoC: { value: new THREE.Vector3() }, corre: { value: 0 } };
const VS = `
#include <common>
#include <skinning_pars_vertex>
uniform float tempo, vento, pisca, sorri, corre; uniform vec3 puxa; varying vec3 vC, vN, vW, vL; varying vec2 vU; varying float vD;
#if defined(PELE) || defined(CILIO)
 attribute vec3 pis, sor;
#endif
#ifdef CABELO
 attribute vec3 tg; attribute float so; varying vec3 vT; varying float vO;
#endif
float on(float a){ return sin(a) * .6 + sin(a * 2.3 + 1.1) * .4; }
void main(){
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #if defined(PELE) || defined(CILIO)
    transformed += pis * pisca + sor * sorri;
  #endif
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vN = normalize(mat3(modelMatrix) * objectNormal);
  #ifdef CABELO
    vec3 tt = tg; { vec4 s4 = vec4(tt, 0.); vec4 q = bindMatrix * s4; vec4 r = vec4(0.); r += boneMatX * q * skinWeight.x; r += boneMatY * q * skinWeight.y; r += boneMatZ * q * skinWeight.z; r += boneMatW * q * skinWeight.w; tt = (bindMatrixInverse * r).xyz; } tt = mat3(modelMatrix) * tt;
    // vento: rajadas lentas + tremor das pontas; correr joga tudo para trás
    float raj = .55 + .45 * sin(tempo * .9) * sin(tempo * .37 + 1.) , f = dot(position, vec3(31., 17., 23.)), k = so * so * .35 + so * .65;
    vec3 d = vec3(1., .12, .34) * (.030 + .060 * raj) * vento; d += vec3(on(tempo * 4.1 + f), on(tempo * 5.3 + f * 1.3) * .8, on(tempo * 3.7 + f * .7)) * (.020 + .012 * raj + .02 * corre) * vento; d += puxa; float l = length(d); d *= min(1., .24 / max(l, 1e-4)); w.xyz += d * k; vT = normalize(tt + d * so * 2.2); vO = so;
  #endif
  #ifdef PANO
    // barra do casaco: ondinhas que descem pelo pano
    if (uv.x > -1.5) { float k = smoothstep(1.32, .46, position.y) * step(abs(position.x), .36); float f = position.y * 9. + atan(position.x, position.z) * 3.; vec3 d = vN * on(tempo * (2.6 + 5. * corre) + f) * (.006 * vento + .016 * corre) * k; w.xyz += d + vec3(.02, 0., .008) * k * vento * (.5 + .5 * sin(tempo * .9)); }
  #endif
  vC = color; vU = uv; vW = w.xyz; vL = position; vec4 e = viewMatrix * w; vD = -e.z; gl_Position = projectionMatrix * e;
}`;
const FS = `
uniform vec3 sol, corSol, corSom, nevoa, ceu, olhoC; uniform vec2 nv; uniform float luzH, quente, noite, tempo; uniform sampler2D mapa; varying vec3 vC, vN, vW, vL; varying vec2 vU; varying float vD;
#ifdef CABELO
 varying vec3 vT; varying float vO;
#endif
${RUIDO_P}
float bay(vec2 p){ vec2 a = floor(mod(p, 2.)), b = floor(mod(p / 2., 2.)); return (4. * mod(a.x * 2. + a.y * 3., 4.) + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
vec3 relevo(vec3 n, float h){ vec3 a = dFdx(vW), b = dFdy(vW), r = cross(b, n), s = cross(n, a); float d = dot(a, r); vec3 g = sign(d) * (dFdx(h) * r + dFdy(h) * s); return normalize(abs(d) * n - g); }
float n3(vec3 p){ return ns(p.xy + p.z * .7) * .5 + ns(p.zy * 1.1 + p.x * .6) * .5; }
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), h = normalize(sol + v), c = vC; float perto = 1. - smoothstep(1.6, 5., vD), so = .30 + .70 * luzH, amb = n.y * .5 + .5;
  vec3 luzA = mix(corSom * vec3(.80, .76, .70), mix(corSom, ceu, .22) * 1.02, amb), S = corSol * 1.12 * (.24 + .76 * luzH), r = vec3(0.);
  #ifdef PELE
    vec4 t = texture2D(mapa, vU); c *= t.rgb; float g = dot(t.rgb, vec3(.33)); n = relevo(n, g * .0011 * perto); float d = dot(n, sol);
    vec3 dif = clamp((vec3(d) + vec3(.42, .20, .12)) / vec3(1.42, 1.20, 1.12), 0., 1.); dif *= dif * .35 + .65; r = c * (luzA * vec3(1.06, .97, .93) + S * dif);
    float f = pow(1. - max(0., dot(n, v)), 4.), nh = max(0., dot(n, h)); r += S * (pow(nh, 18.) * .055 + pow(nh, 64.) * .10) * vC.r + (nevoa * .5 + S * .4) * f * .16 * vC.r;
  #elif defined(OLHO)
    vec4 t = texture2D(mapa, vU); c = t.rgb; float raio = length(vU - .5), iris = smoothstep(.165, .15, raio); vec3 q = vL - olhoC; q.x = abs(vL.x) - olhoC.x; float d = dot(n, sol), pal = mix(.34, 1., smoothstep(.040, -.012, q.y)) * mix(.62, 1., smoothstep(.052, .025, abs(q.x)));
    r = c * (luzA * 1.02 + S * clamp(d * .55 + .5, 0., 1.) * mix(.72, .9, iris)) * pal; vec3 rf = reflect(-v, n); r += c * iris * S * .35 * pow(max(0., dot(normalize(vec3(-sol.x, -sol.y, sol.z)), n)), 2.);
    r += mix(nevoa, ceu, .4) * smoothstep(.15, .75, rf.y) * .13 * pal; vec3 h2 = normalize(normalize(vec3(sol.x, sol.y * .75, sol.z)) + v); r += corSol * (pow(max(0., dot(n, h2)), 420.) * 1.5 + pow(max(0., dot(n, h2)), 60.) * .12) * so; vec3 h3 = normalize(normalize(v + vec3(-.35, .5, 0.)) + v); r += nevoa * pow(max(0., dot(n, h3)), 700.) * .9;
  #elif defined(CILIO)
    vec4 t = texture2D(mapa, vU); if (t.a < mix(.18, .32, perto)) discard; r = vec3(.035, .028, .03) * (luzA + S * .4);
  #elif defined(CABELO)
    vec4 t = texture2D(mapa, vU); vec2 dx = dFdx(vU * vec2(512.)), dy = dFdy(vU * vec2(512.)); float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))), a = t.a * (1. + lod * .42) * mix(1.45, .95, min(1., vO * 2.)); if (a < .30 + .42 * bay(gl_FragCoord.xy)) discard;
    vec3 T = normalize(vT); float fio = dot(t.rgb, vec3(.333)), sh = (fio - .7) * .42; vec3 T1 = normalize(T + n * (.10 + sh)), T2 = normalize(T + n * (-.16 + sh)); float a1 = dot(T1, h), a2 = dot(T2, h), s1 = pow(sqrt(max(0., 1. - a1 * a1)), 110.), s2 = pow(sqrt(max(0., 1. - a2 * a2)), 26.), d = clamp(dot(n, sol) * .7 + .35, 0., 1.), tl = sqrt(max(0., 1. - pow(dot(T, sol), 2.)));
    c *= .55 + .75 * fio; r = c * (luzA * .95 + S * d * (.55 + .45 * tl)); r += S * d * (vec3(.50, .56, .68) * s1 * .34 + vec3(.34, .26, .24) * s2 * .17) * (.35 + .65 * vC.r * 4.) * fio; r += mix(nevoa, ceu, .5) * pow(1. - max(0., dot(n, v)), 3.) * .05 * fio; r += c * S * pow(max(0., dot(-v, sol)), 4.) * 1.4;
  #else
    // roupa: uv.x negativo diz o material (-1 pano, -2 couro, -3 metal, -4 calça, -5 mão)
    float tp = floor(-vU.x + .5), br = .03, po = 8., fz = .30; vec3 p = vL * 7.45;
    if (tp > 4.5) { float g = n3(p * 9.); n = relevo(n, (n3(p * 26.) * .0012 + g * .0014) * perto); float d = dot(n, sol); vec3 dif = clamp((vec3(d) + vec3(.42, .20, .12)) / vec3(1.42, 1.20, 1.12), 0., 1.); c *= .94 + .12 * g; r = c * (luzA * vec3(1.06, .97, .93) + S * dif) + S * pow(max(0., dot(n, h)), 24.) * .06; }
    else {
      if (tp < 1.5) { vec2 q = vec2(atan(p.x, p.z + .001) * 2.2 + p.x * .35, p.y); float fw = 1. - smoothstep(.5, 1.4, length(fwidth(q)) * 230.), tr = (sin((q.x + q.y) * 230.) * .5 + sin((q.x - q.y) * 230.) * .5) * fw, dob = n3(vec3(p.x * 1.3, p.y * .55, p.z * 1.3) + 3.) * .020 + n3(p * vec3(3.1, 1.5, 3.1)) * .006; n = relevo(n, dob + tr * .00007 * perto + n3(p * 22.) * .0004 * perto); c *= (.985 + .015 * tr * perto) * (.92 + .16 * n3(p * 5.)); }
      else if (tp < 2.5) { float g = n3(p * 13.) * .6 + n3(p * 31.) * .4, m = n3(p * 2.3); n = relevo(n, g * .0022 * perto + m * .010); c *= .74 + .5 * g * (.6 + .5 * m); br = .22; po = 26.; fz = .08; }
      else if (tp < 3.5) { br = 0.; fz = 0.; vec3 rf = reflect(-v, n); float a = smoothstep(-.2, .5, rf.y); r = c * (mix(corSom * .35, mix(nevoa, corSol, .5) * 1.15, a) * so) + corSol * pow(max(0., dot(n, h)), 60.) * 1.2 * so; }
      else { float ft = (p.x + p.z) * 120. + p.y * 160., tr = sin(ft) * (1. - smoothstep(.5, 1.4, fwidth(ft))); n = relevo(n, n3(vec3(p.x * 1.6, p.y * .9, p.z * 1.6)) * .016 + n3(p * vec3(4., 1.6, 4.)) * .004 + tr * .0002 * perto); c *= .93 + .07 * tr * perto + .06 * n3(p * 4.); br = .035; po = 12.; }
      if (tp < 2.5 || tp > 3.5) { float d = dot(n, sol), s = smoothstep(-.18, 1., d); r = c * (luzA + S * s); r += S * pow(max(0., dot(n, h)), po) * br; float f = pow(1. - max(0., dot(n, v)), 3.); r += c * mix(luzA, S, .5 * s) * f * fz; r += nevoa * f * .03; }
    }
  #endif
  r = mix(r, c * vec3(1.12, .86, .56) * (.5 + .6 * smoothstep(-.2, .7, n.y * .5 + .3)), quente);
  r = mix(r, .62 + .38 * (1. - exp(-(r - .62) / .38)), step(.62, r));   // clarão suave, sem estourar o branco
  r = mix(r, nevoa, smoothstep(nv.x, nv.y, vD)); gl_FragColor = vec4(r, .5);
}`;
export function matGente(tipo, mapa) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines: { [tipo]: 1 }, uniforms: Object.assign({}, U, G, { mapa: { value: mapa || null } }), vertexColors: true, side: tipo === 'CABELO' || tipo === 'CILIO' ? THREE.DoubleSide : THREE.FrontSide }); }
