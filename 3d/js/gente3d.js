// Materiais de gente: pele com calor por baixo, olho molhado, cílios, cabelo fio a fio que voa com o vento e pano com trama e dobras.
import * as THREE from './three.module.js';
import { U, RUIDO_P } from './mat3d.js?v=5';
export const G = { tSomb: { value: null }, mSomb: { value: new THREE.Matrix4() }, temS: { value: 0 }, sobe: { value: 0 }, macio: { value: 1 }, pisca: { value: 0 }, sorri: { value: 0 }, olhoC: { value: new THREE.Vector3() }, corre: { value: 0 } };
const VS = `
#include <common>
#include <skinning_pars_vertex>
uniform float tempo, vento, pisca, sorri, sobe, corre; uniform mat4 mSomb; varying vec3 vS; uniform vec3 puxa; varying vec3 vC, vN, vW, vL; varying vec2 vU; varying float vD;
#if defined(PELE) || defined(CILIO)
 attribute vec3 pis, sor, sob;
#endif
#if defined(MECHA)
 #define CAB 1
#elif defined(CABELO)
 #define CAB 1
#endif
#ifdef CAB
 attribute vec3 tg; attribute float so; varying vec3 vT; varying float vO;
#endif
float on(float a){ return sin(a) * .6 + sin(a * 2.3 + 1.1) * .4; }
void main(){
  vec3 objectNormal = normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #if defined(PELE) || defined(CILIO)
    transformed += pis * pisca + sor * sorri + sob * sobe;
  #endif
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vN = normalize(mat3(modelMatrix) * objectNormal);
  #ifdef CAB
    vec3 tt = tg; { vec4 s4 = vec4(tt, 0.); vec4 q = bindMatrix * s4; vec4 r = vec4(0.); r += boneMatX * q * skinWeight.x; r += boneMatY * q * skinWeight.y; r += boneMatZ * q * skinWeight.z; r += boneMatW * q * skinWeight.w; tt = (bindMatrixInverse * r).xyz; } tt = mat3(modelMatrix) * tt;
    // vento: rajadas lentas + tremor das pontas; correr joga tudo para trás
    float raj = .55 + .45 * sin(tempo * .9) * sin(tempo * .37 + 1.) , f = dot(position, vec3(31., 17., 23.)), k = so * so * .35 + so * .65;
    vec3 d = vec3(1., .12, .34) * (.030 + .060 * raj) * vento; d += vec3(on(tempo * 4.1 + f), on(tempo * 5.3 + f * 1.3) * .8, on(tempo * 3.7 + f * .7)) * (.020 + .012 * raj + .02 * corre) * vento; d += puxa; float l = length(d); d *= min(1., .24 / max(l, 1e-4));
    // mecha comprida não entra no peito nem nas costas: tira do empurrão a parte que aponta para dentro
    if (position.y < 2.13) { vec3 fo = normalize(vec3(position.x * .7, 0., position.z)); mat4 bm = boneMatX * skinWeight.x + boneMatY * skinWeight.y; fo = normalize(mat3(modelMatrix) * mat3(bm) * fo); float q = dot(d, fo); d -= fo * min(0., q) * (1. + .15 * smoothstep(2.13, 1.9, position.y)); }
    w.xyz += d * k; vT = normalize(tt + d * so * 2.2); vO = so;
  #endif
  #ifdef PANO
    // barra do casaco: ondinhas que descem pelo pano
    if (uv.x > -1.5) { float k = smoothstep(1.32, .46, position.y) * step(abs(position.x), .36); float f = position.y * 9. + atan(position.x, position.z) * 3.; vec3 d = vN * on(tempo * (2.6 + 5. * corre) + f) * (.006 * vento + .016 * corre) * k; w.xyz += d + vec3(.02, 0., .008) * k * vento * (.5 + .5 * sin(tempo * .9)); }
  #endif
  vS = (mSomb * vec4(w.xyz + vN * .022, 1.)).xyz; vC = color; vU = uv; vW = w.xyz; vL = position; vec4 e = viewMatrix * w; vD = -e.z; gl_Position = projectionMatrix * e;
}`;
const FS = `
uniform vec3 sol, corSol, corSom, nevoa, ceu, olhoC; uniform vec2 nv; uniform float macio, luzH, quente, noite, tempo, temS; uniform sampler2D tSomb; varying vec3 vS; uniform sampler2D mapa; varying vec3 vC, vN, vW, vL; varying vec2 vU; varying float vD;
#if defined(MECHA) || defined(CABELO)
 varying vec3 vT; varying float vO;
#endif
${RUIDO_P}
// sombra do próprio corpo (queixo no pescoço, topete na testa, braço no tronco), com borda macia
float sombra(){ if (temS < .5 || vS.x < .01 || vS.x > .99 || vS.y < .01 || vS.y > .99) return 1.; float s = 0., z = vS.z - .0045, e = 1.5 / 512., a = hh(gl_FragCoord.xy) * 6.283; vec2 d = vec2(cos(a), sin(a)) * e, q = vec2(-d.y, d.x);
  s += step(z, texture2D(tSomb, vS.xy + d).r) + step(z, texture2D(tSomb, vS.xy - d).r) + step(z, texture2D(tSomb, vS.xy + q).r) + step(z, texture2D(tSomb, vS.xy - q).r) + step(z, texture2D(tSomb, vS.xy + (d + q) * 1.3).r) + step(z, texture2D(tSomb, vS.xy - (d + q) * 1.3).r); return s / 6.; }
float bay(vec2 p){ vec2 a = floor(mod(p, 2.)), b = floor(mod(p / 2., 2.)); return (4. * mod(a.x * 2. + a.y * 3., 4.) + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
vec3 relevo(vec3 n, float h){ vec3 a = dFdx(vW), b = dFdy(vW), r = cross(b, n), s = cross(n, a); float d = dot(a, r); vec3 g = sign(d) * (dFdx(h) * r + dFdy(h) * s); return normalize(abs(d) * n - g); }
float n3(vec3 p){ return ns(p.xy + p.z * .7) * .5 + ns(p.zy * 1.1 + p.x * .6) * .5; }
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), h = normalize(sol + v), c = vC; float perto = 1. - smoothstep(1.6, 5., vD), so = .30 + .70 * luzH, amb = n.y * .5 + .5;
  float sb = sombra();
  #if defined(PELE) || defined(OLHO)
    sb = mix(.50, 1., sb) * .86;
  #endif
  float cz = dot(corSom, vec3(.3, .59, .11)); vec3 som = mix(vec3(cz), corSom, .42), lado = normalize(vec3(sol.x, .25, sol.z)); vec3 luzA = mix(som * vec3(.52, .50, .44), som * 1.22, smoothstep(-.1, 1., amb)) * (.86 + .26 * max(0., dot(n, lado))), S = corSol * 1.14 * (.20 + .80 * luzH * sb), r = vec3(0.);
  #ifdef PELE
    if (!gl_FrontFacing) { gl_FragColor = vec4(.12, .04, .04, .5); return; }   // por dentro da boca
    vec4 t = texture2D(mapa, vU); c = pow(c, vec3(.82, 1.04, 1.12)) * t.rgb; float g = dot(t.rgb, vec3(.33)); n = relevo(n, g * .0013 * perto); float d = dot(n, sol);
    vec3 dif = clamp((vec3(d) + vec3(.42, .20, .12)) / vec3(1.42, 1.20, 1.12), 0., 1.); dif *= dif * .35 + .65; r = c * (luzA * vec3(1.06, .97, .93) + S * dif);
    float f = pow(1. - max(0., dot(n, v)), 4.), nh = max(0., dot(n, h)); float zt = 1. + .8 * smoothstep(.055, .0, abs(vL.x)) * step(.1, vL.z); r += S * (pow(nh, 14.) * .035 + pow(nh, 44.) * .045 * zt) * vC.r + (nevoa * .5 + S * .4) * f * .16 * vC.r;
  #elif defined(OLHO)
    vec4 t = texture2D(mapa, vU); c = t.rgb * vec3(.95, .93, .91); float raio = length(vU - .5), iris = smoothstep(.165, .15, raio); vec3 q = vL - olhoC; q.x = abs(vL.x) - olhoC.x; float d = dot(n, sol), pal = mix(.34, 1., smoothstep(.040, -.012, q.y)) * mix(.62, 1., smoothstep(.052, .025, abs(q.x)));
    r = c * (luzA * 1.02 + S * clamp(d * .55 + .5, 0., 1.) * mix(.72, .9, iris)) * pal; vec3 rf = reflect(-v, n); r += c * iris * S * .18 * pow(max(0., dot(normalize(vec3(-sol.x, -sol.y, sol.z)), n)), 2.);
    r += mix(nevoa, ceu, .4) * smoothstep(.15, .75, rf.y) * .10 * pal; vec3 h2 = normalize(normalize(vec3(sol.x, sol.y * .75, sol.z)) + v); r += corSol * (pow(max(0., dot(n, h2)), 420.) * 1.5 + pow(max(0., dot(n, h2)), 60.) * .12) * so; vec3 h3 = normalize(normalize(v + vec3(-.35, .5, 0.)) + v); r += nevoa * pow(max(0., dot(n, h3)), 700.) * .9;
  #elif defined(CILIO)
    vec4 t = texture2D(mapa, vU); if (t.a < mix(.18, .32, perto)) discard; r = vec3(.055, .042, .040) * (luzA + S * .4);
  #elif defined(MECHA)
    // mecha cheia: relevo de fio a fio, dois brilhos anisotrópicos e a ponta que se desfaz em fios
    vec4 t = texture2D(mapa, vec2(vU.x, vU.y)); if (vU.y > .74 && t.a < .5) discard; float fio = mix(.72, t.r, .35 + .65 * perto), hf = t.g; vec3 T = normalize(vT), la = normalize(cross(T, n)); n = normalize(n + la * (hf - .5) * .35 * perto); float sh = (fio - .6) * .34;
    vec3 T1 = normalize(T + n * (.08 + sh)), T2 = normalize(T + n * (-.18 + sh)), up = normalize(vec3(0., 1., .15) + v); float a1 = dot(T1, h), a2 = dot(T2, h), a3 = dot(normalize(T + n * (.04 + sh)), up), s1 = pow(sqrt(max(0., 1. - a1 * a1)), 90.), s2 = pow(sqrt(max(0., 1. - a2 * a2)), 22.), s3 = pow(sqrt(max(0., 1. - a3 * a3)), 16.), d = clamp(dot(n, sol) * .72 + .30, 0., 1.), oc = clamp(vC.r * 7.5, 0., 1.);
    c *= .42 + .98 * fio; r = c * (luzA * .92 + S * d); r += S * d * (vec3(.52, .52, .56) * s1 * .24 + vec3(.36, .27, .23) * s2 * .17) * fio * oc; r += som * vec3(.92, .92, .98) * s3 * .050 * fio * oc * smoothstep(-.4, .6, n.y); r += mix(nevoa, ceu, .4) * pow(1. - max(0., dot(n, v)), 4.) * .035 * oc; r += c * S * pow(max(0., dot(-v, sol)), 4.) * 1.2;
  #elif defined(CABELO)
    vec4 t = texture2D(mapa, vU); vec2 dx = dFdx(vU * vec2(512.)), dy = dFdy(vU * vec2(512.)); float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))), a = t.a * (1. + lod * .42) * mix(1.45, .95, min(1., vO * 2.)) * smoothstep(1.02, .66, vU.y); 
    #ifdef PONTAS
      if (a > .62 || a < .04) discard; float alfa = smoothstep(.02, .62, a);
    #else
      if (a < (macio > .5 ? .62 : .30 + .42 * bay(gl_FragCoord.xy))) discard;
    #endif
   
    vec3 T = normalize(vT); float fio = dot(t.rgb, vec3(.333)), sh = (fio - .7) * .42; vec3 T1 = normalize(T + n * (.10 + sh)), T2 = normalize(T + n * (-.16 + sh)); float a1 = dot(T1, h), a2 = dot(T2, h), s1 = pow(sqrt(max(0., 1. - a1 * a1)), 110.), s2 = pow(sqrt(max(0., 1. - a2 * a2)), 26.), d = clamp(dot(n, sol) * .7 + .35, 0., 1.), tl = sqrt(max(0., 1. - pow(dot(T, sol), 2.)));
    c *= .45 + .95 * fio; float ceuT = pow(sqrt(max(0., 1. - pow(dot(normalize(T + n * (.05 + sh)), normalize(vec3(0., 1., .15) + v)), 2.))), 14.); r = c * (luzA * 1.05 + S * d * (.55 + .45 * tl)) + som * vec3(.92, .92, .98) * ceuT * .075 * fio * smoothstep(-.3, .6, n.y) * (.4 + vC.r * 3.); r += S * d * (vec3(.50, .56, .68) * s1 * .34 + vec3(.34, .26, .24) * s2 * .17) * (.35 + .65 * vC.r * 4.) * fio; r += mix(nevoa, ceu, .5) * pow(1. - max(0., dot(n, v)), 3.) * .05 * fio; r += c * S * pow(max(0., dot(-v, sol)), 4.) * 1.4;
  #else
    // roupa: uv.x negativo diz o material (-1 pano, -2 couro, -3 metal, -4 calça, -5 mão)
    float tp = floor(-vU.x + .5), br = .03, po = 8., fz = .30; vec3 p = vL * 7.45;
    if (tp > 4.5) { float g = n3(p * 9.); n = relevo(n, (n3(p * 26.) * .0012 + g * .0014) * perto); float d = dot(n, sol); vec3 dif = clamp((vec3(d) + vec3(.42, .20, .12)) / vec3(1.42, 1.20, 1.12), 0., 1.); c *= .94 + .12 * g; r = c * (luzA * vec3(1.06, .97, .93) + S * dif) + S * pow(max(0., dot(n, h)), 24.) * .06; }
    else {
      if (tp < 1.5) { vec2 q = vec2(atan(p.x, p.z + .001) * 2.2 + p.x * .35, p.y); float fw = 1. - smoothstep(.5, 1.4, length(fwidth(q)) * 230.), tr = (sin((q.x + q.y) * 230.) * .5 + sin((q.x - q.y) * 230.) * .5) * fw, dob = n3(vec3(p.x * 1.3, p.y * .55, p.z * 1.3) + 3.) * .020 + n3(p * vec3(3.1, 1.5, 3.1)) * .006; float cas = step(vC.g * 2.2, vC.r), xa = abs(p.x), cst = 0.; if (cas > .5) {
          float lg = max(.022, fwidth(p.x) * .9); if (p.z < 0.) { cst = smoothstep(lg, 0., xa) * step(8.6, p.y) * step(p.y, 14.7); float xp = p.y > 11. ? mix(.62, 1.42, smoothstep(11., 14.2, p.y)) : mix(.62, 1.15, smoothstep(11., 4., p.y)); cst = max(cst, smoothstep(lg * 1.2, 0., abs(xa - xp)) * step(p.y, 14.)); }
          else { float xp = mix(1.05, 1.42, smoothstep(9.4, 12.8, p.y)); cst = smoothstep(lg * 1.2, 0., abs(xa - xp)) * step(9.4, p.y) * step(p.y, 12.8); }
          float xs = 1.98 + (13.6 - p.y) * .06; cst = max(cst, smoothstep(lg * 1.3, 0., abs(xa - xs)) * step(12.9, p.y)); float ly = max(.02, fwidth(p.y) * .9), an = atan(p.x, p.z); cst = max(cst, smoothstep(ly, 0., abs(p.y - 3.86)) * smoothstep(.1, .5, sin(an * 95.)) * .8); }
        dob -= cst * .010; n = relevo(n, dob + tr * .00007 * perto + n3(p * 22.) * .0005 * perto); c *= 1. - .34 * cst; c *= .95 + .10 * n3(p * vec3(38., 30., 38.)) * perto + .05 * (1. - perto); c *= (.985 + .015 * tr * perto) * (.92 + .16 * n3(p * 5.)); }
      else if (tp < 2.5) { float g = n3(p * 13.) * .6 + n3(p * 31.) * .4, m = n3(p * 2.3); n = relevo(n, g * .0022 * perto + m * .010); c *= .74 + .5 * g * (.6 + .5 * m); br = .22; po = 26.; fz = .08; }
      else if (tp < 3.5) { br = 0.; fz = 0.; vec3 rf = reflect(-v, n); float a = smoothstep(-.2, .5, rf.y); r = c * (mix(corSom * .35, mix(nevoa, corSol, .5) * 1.15, a) * so) + corSol * pow(max(0., dot(n, h)), 60.) * 1.2 * so; }
      else { float ft = (p.x + p.z) * 120. + p.y * 160., tr = sin(ft) * (1. - smoothstep(.5, 1.4, fwidth(ft))); n = relevo(n, n3(vec3(p.x * 1.6, p.y * .9, p.z * 1.6)) * .016 + n3(p * vec3(4., 1.6, 4.)) * .004 + tr * .0002 * perto); c *= .93 + .07 * tr * perto + .06 * n3(p * 4.); br = .035; po = 12.; }
      if (tp < 2.5 || tp > 3.5) { float d = dot(n, sol), s = smoothstep(-.18, 1., d); r = c * (luzA + S * s); r += S * pow(max(0., dot(n, h)), po) * br; float f = pow(1. - max(0., dot(n, v)), 3.); r += c * mix(luzA, S, .5 * s) * f * fz; r += nevoa * f * .03; }
    }
  #endif
  r = mix(r, c * vec3(1.12, .86, .56) * (.5 + .6 * smoothstep(-.2, .7, n.y * .5 + .3)), quente);
  r = mix(r, .62 + .38 * (1. - exp(-(r - .62) / .38)), step(.62, r));   // clarão suave, sem estourar o branco
  r = mix(r, nevoa, smoothstep(nv.x, nv.y, vD)); 
  #ifdef PONTAS
    gl_FragColor = vec4(r, alfa);
  #else
    gl_FragColor = vec4(r, .5);
  #endif

}`;
export function matGente(tipo, mapa, pontas) { return new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: FS, defines: Object.assign({ [tipo]: 1 }, pontas ? { PONTAS: 1 } : {}), uniforms: Object.assign({}, U, G, { mapa: { value: mapa || null } }), vertexColors: true, side: tipo === 'CABELO' || tipo === 'CILIO' || tipo === 'MECHA' || tipo === 'PELE' ? THREE.DoubleSide : THREE.FrontSide }, pontas ? { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {})); }

// mapa de sombra só do herói: 512x512, com a casca simples do corpo (3.600 triângulos)
export function sombraPropria(geo, esq) {
  const rt = new THREE.WebGLRenderTarget(512, 512, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(512, 512, THREE.UnsignedIntType) }), cena = new THREE.Scene(), g = new THREE.Group(), cam = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, .1, 8), b = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  const m = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false })); m.bind(esq, new THREE.Matrix4()); m.frustumCulled = false; g.add(m); g.matrixAutoUpdate = false; cena.add(g); cena.matrixWorldAutoUpdate = false; G.tSomb.value = rt.depthTexture;
  return (R, grupo, liga) => { G.temS.value = liga ? 1 : 0; if (!liga) return; const p = grupo.position, s = U.sol.value; g.matrix.copy(grupo.matrixWorld); g.updateMatrixWorld(true); m.matrixWorld.copy(grupo.matrixWorld); cam.position.set(p.x + s.x * 4, p.y + 1.15 + s.y * 4, p.z + s.z * 4); cam.lookAt(p.x, p.y + 1.15, p.z); cam.updateMatrixWorld(); G.mSomb.value.copy(b).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); R.setRenderTarget(rt); R.clear(true, true, false); R.render(cena, cam); };
}
