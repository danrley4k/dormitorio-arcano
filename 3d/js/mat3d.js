// Material único do jogo 3D: 3 tons de luz como nos sprites, vento, névoa, e árvore que fica pontilhada quando tapa o herói.
import * as THREE from './three.module.js';
export const U = { sol: { value: new THREE.Vector3(-.46, .74, .5).normalize() }, corSol: { value: new THREE.Color(1, 1, 1) }, corSom: { value: new THREE.Color(.6, .64, .8) }, nevoa: { value: new THREE.Color(.62, .82, .95) }, nv: { value: new THREE.Vector2(34, 78) }, tempo: { value: 0 }, heroi: { value: new THREE.Vector3() }, heroiD: { value: 10 }, tela: { value: new THREE.Vector2(1, 1) }, noite: { value: 0 }, vento: { value: 1 } };
const VS = `
#include <common>
#include <skinning_pars_vertex>
uniform float tempo, vento; varying vec3 vC, vN; varying vec2 vU; varying float vD;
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
  vec4 e = viewMatrix * w; vD = -e.z; gl_Position = projectionMatrix * e;
}`;
const FS = `
uniform vec3 sol, corSol, corSom, nevoa, heroi; uniform vec2 nv, tela; uniform float heroiD, noite; uniform sampler2D mapa; varying vec3 vC, vN; varying vec2 vU; varying float vD;
#ifdef PONTILHA
 varying float vS; varying vec3 vP;
#endif
float bay(vec2 p){ vec2 a = floor(mod(p, 2.)), b = floor(mod(p / 2., 2.)); return (4. * mod(a.x * 2. + a.y * 3., 4.) + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
void main(){
  #ifdef PONTILHA
    float so = vS * smoothstep(.75, 1.25, vP.y); if (so > .02 && bay(gl_FragCoord.xy) < so) discard;   // copa que tapa o herói vai sumindo em pontinhos
    vec3 cel = floor(vP * 6.5); float rd = fract(sin(dot(cel, vec3(12.99, 78.23, 37.72))) * 43758.55);
  #endif
  vec4 t = vec4(1.);
  #ifdef MAPA
    t = texture2D(mapa, vU); if (t.a < .5) discard;
  #endif
  vec3 c = vC * t.rgb;
  #ifdef PONTILHA
    c *= rd < .24 ? .74 : rd > .8 ? 1.2 : 1.;
  #endif
  #ifdef LIVRE
    c *= corSol;
  #else
    float d = dot(normalize(vN), sol); float s = d > .42 ? 1. : d > -.02 ? .62 : .22; c *= mix(corSom, corSol, s);
  #endif
  #ifdef BRILHA
    c = mix(c, vC * t.rgb * 1.15, noite);
  #endif
  c = mix(c, nevoa, smoothstep(nv.x, nv.y, vD));
  gl_FragColor = vec4(c, 1.);
}`;
export function mat(o = {}) {
  const defines = {}; if (o.vento) { defines.VENTO = o.vento.toFixed(4); defines.VENTO_Y = (o.ventoY || 0).toFixed(2); } if (o.mapa) defines.MAPA = 1; if (o.livre) defines.LIVRE = 1; if (o.pontilha) defines.PONTILHA = 1; if (o.mundoUV) defines.MUNDO_UV = 1; if (o.brilha) defines.BRILHA = 1;
  return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines, uniforms: Object.assign({}, U, { mapa: { value: o.mapa || null } }), vertexColors: o.cores !== false, side: o.dupla ? THREE.DoubleSide : THREE.FrontSide });
}
// sombra "achatada" no chão: a mesma malha projetada na direção do sol
export function matSombra(y, o = {}) {
  const s = U.sol.value, defines = { SOMBRA: 1, SOL: `vec3(${s.x.toFixed(4)},${s.y.toFixed(4)},${s.z.toFixed(4)})`, SY: y.toFixed(3) };
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'uniform float op; void main(){ gl_FragColor = vec4(' + (o.cor || '0.,0.03,0.08') + ', op); }', defines, uniforms: Object.assign({}, U, { op: { value: o.op == null ? 1 : o.op } }), side: THREE.DoubleSide, transparent: (o.op || 1) < 1, depthWrite: false });
  if (o.stencil) { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.NotEqualStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp; }
  return m;
}
