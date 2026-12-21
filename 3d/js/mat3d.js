// Material único do jogo 3D: 3 tons de luz como nos sprites, vento, névoa, e árvore que fica pontilhada quando tapa o herói.
import * as THREE from './three.module.js';
export const U = { sol: { value: new THREE.Vector3(-.46, .74, .5).normalize() }, corSol: { value: new THREE.Color(1, 1, 1) }, corSom: { value: new THREE.Color(.6, .64, .8) }, nevoa: { value: new THREE.Color(.62, .82, .95) }, nv: { value: new THREE.Vector2(34, 78) }, tempo: { value: 0 }, heroi: { value: new THREE.Vector3() }, heroiD: { value: 10 }, tela: { value: new THREE.Vector2(1, 1) }, noite: { value: 0 }, luzH: { value: 1 }, quente: { value: 0 }, ceu: { value: new THREE.Color(.3, .6, .88) }, nublado: { value: 0 }, vento: { value: 1 } };
const VS = `
#include <common>
#include <skinning_pars_vertex>
uniform float tempo, vento; varying vec3 vC, vN; varying vec2 vU; varying float vD;
#ifdef HEROI
 varying vec3 vV;
#endif
#ifdef GRAO
 varying vec3 vW;
#endif
#ifdef PONTILHA
 attribute float some; varying float vS; varying vec3 vP;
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
  vU = uv;
  #ifdef MUNDO_UV
    vU = w.xz / vec2(74., 52.); vU.y = 1. - vU.y;
  #endif
  #ifdef PONTILHA
    vS = some; vP = position;
  #endif
  #ifdef HEROI
    vV = cameraPosition - w.xyz;
  #endif
  #ifdef GRAO
    vW = w.xyz;
  #endif
  vec4 e = viewMatrix * w; vD = -e.z; gl_Position = projectionMatrix * e;
}`;
const FS = `
uniform vec3 sol, corSol, corSom, nevoa, heroi; uniform vec2 nv, tela; uniform float heroiD, noite; uniform sampler2D mapa; varying vec3 vC, vN; varying vec2 vU; varying float vD;
#ifdef HEROI
 varying vec3 vV; uniform float luzH, quadro, quente;
#endif
#ifdef GRAO
 varying vec3 vW;
#endif
#ifdef PONTILHA
 varying float vS; varying vec3 vP;
#endif
float bay(vec2 p){ vec2 a = floor(mod(p, 2.)), b = floor(mod(p / 2., 2.)); return (4. * mod(a.x * 2. + a.y * 3., 4.) + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
void main(){
  #ifdef PONTILHA
    float so = vS * smoothstep(TOCO, TOCO + .5, vP.y); if (so > .02 && bay(gl_FragCoord.xy) < so) discard;   // copa que tapa o herói vai sumindo em pontinhos
    vec3 cel = floor(vP * 6.5); float rd = fract(sin(dot(cel, vec3(12.99, 78.23, 37.72))) * 43758.55);
  #endif
  vec4 t = vec4(1.);
  #ifdef MAPA
    
    #ifdef QUADROS
      t = texture2D(mapa, vec2((clamp(vU.x, .006, .994) + quadro) / QUADROS, vU.y));
    #else
      t = texture2D(mapa, vU);
    #endif
    if (t.a < .5) discard;
  #endif
  vec3 c = vC * t.rgb;
  #ifdef PONTILHA
    c *= rd < .24 ? .74 : rd > .8 ? 1.2 : 1.;
  #endif
  #ifdef GRAO
    vec3 gq = floor(vW * vec3(8., 15., 8.) + .01); float gr = fract(sin(dot(gq, vec3(12.99, 78.23, 37.72))) * 43758.55); c *= gr < .2 ? .87 : gr > .84 ? 1.09 : 1.;
  #endif
  #ifdef LIVRE
    c *= corSol;
  #elif defined(HEROI)
    // luz do herói: tons com passagem curta, brilho de contorno, e escurece quando ele entra na sombra de uma árvore
    vec3 n = normalize(vN), v = normalize(vV); float d = dot(n, sol), s = .2 + .42 * smoothstep(-.06, .02, d) + .38 * smoothstep(.38, .46, d); s = mix(min(s, .3) * .8, s, luzH);
    vec3 cb = c; c *= mix(corSom, corSol, s); c = mix(c, cb * vec3(1.05, .84, .56) * (.55 + .45 * smoothstep(-.2, .5, n.y * .4 + .3)), quente); float rim = smoothstep(.62, .78, 1. - abs(dot(n, v))) * smoothstep(-.1, .5, n.y * .6 + d * .5); c += corSol * (c * .55 + .035) * rim * (.35 + .65 * luzH);
  #else
    float d = dot(normalize(vN), sol); float s = d > .42 ? 1. : d > -.02 ? .62 : .22; c *= mix(corSom, corSol, s);
  #endif
  #ifdef BRILHA
    c = mix(c, vC * t.rgb * 1.15, noite);
  #endif
  c = mix(c, nevoa, smoothstep(nv.x, nv.y, vD));
  #if defined(HEROI) && !defined(OPACO)
    gl_FragColor = vec4(c, .5);
  #else
    gl_FragColor = vec4(c, 1.);
  #endif
}`;
export function mat(o = {}) {
  const defines = {}; if (o.vento) { defines.VENTO = o.vento.toFixed(4); defines.VENTO_Y = (o.ventoY || 0).toFixed(2); } if (o.mapa) defines.MAPA = 1; if (o.livre) defines.LIVRE = 1; if (o.pontilha) { defines.PONTILHA = 1; defines.TOCO = (o.toco == null ? .75 : o.toco).toFixed(2); } if (o.mundoUV) defines.MUNDO_UV = 1; if (o.brilha) defines.BRILHA = 1; if (o.heroi) defines.HEROI = 1; if (o.opaco) defines.OPACO = 1; if (o.grao) defines.GRAO = 1; if (o.quadros) defines.QUADROS = o.quadros.toFixed(1);
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines, uniforms: Object.assign({}, U, { mapa: { value: o.mapa || null }, quadro: { value: 0 } }), vertexColors: o.cores !== false, side: o.dupla ? THREE.DoubleSide : THREE.FrontSide });
}
// sombra "achatada" no chão: a mesma malha projetada na direção do sol
export function matSombra(y, o = {}) {
  const s = U.sol.value, defines = { SOMBRA: 1, SOL: `vec3(${s.x.toFixed(4)},${s.y.toFixed(4)},${s.z.toFixed(4)})`, SY: y.toFixed(3) };
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'uniform float op; void main(){ gl_FragColor = vec4(' + (o.cor || '0.,0.03,0.08') + ', op); }', defines, uniforms: Object.assign({}, U, { op: { value: o.op == null ? 1 : o.op } }), side: THREE.DoubleSide, transparent: (o.op || 1) < 1, depthWrite: false });
  if (o.stencil) { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.NotEqualStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; }
  return m;
}

// céu: degradê, sol ou lua, nuvens em blocos e estrelas
export function criarCeu() {
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 e = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = e; }',
    fragmentShader: `varying vec3 d; uniform vec3 nevoa, ceu, corSol, sol; uniform float tempo, noite, nublado; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){ vec3 n = normalize(d); float y = max(0., n.y); vec3 c = mix(nevoa, ceu, smoothstep(.02, .55, y));
      float s = dot(n, normalize(vec3(sol.x, sol.y * .62, -abs(sol.z)))); if (nublado < .5) { if (noite < .5) { c = mix(c, vec3(1., .96, .8), smoothstep(.93, 1., s) * .5); if (s > .996) c = vec3(1., .98, .86); } else { if (s > .9965) c = vec3(.94, .95, .84); vec2 g = floor(n.xz / (.35 + n.y) * 70.); if (n.y > .06 && h(g) > .985) c += vec3(.8, .85, 1.) * (.5 + .5 * sin(tempo * 2. + h(g + 5.) * 40.)); } }
      if (n.y > .03) { vec2 p = n.xz / (n.y + .14) * 1.5; p = floor(p * 22.) / 22.; p.x += tempo * .012; float v = ns(p) * .55 + ns(p * 2.3 + 4.) * .3 + ns(p * 5.1) * .15, k = smoothstep(.55 - nublado * .3, .57 - nublado * .3, v) * smoothstep(.03, .14, n.y); vec3 nc = mix(vec3(1.), vec3(.8, .87, .96), smoothstep(.76, .6, v)); nc = mix(nc * corSol, nevoa * 1.12, noite * .75 + nublado * .8); c = mix(c, nc, k * (.92 - noite * .45)); }
      gl_FragColor = vec4(c, 1.); }` });
  const k = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 14), m); k.frustumCulled = false; k.renderOrder = -10; return k;
}
