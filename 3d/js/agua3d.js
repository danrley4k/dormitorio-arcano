// Rio realista: transparente, com fundo de seixos, reflexo de verdade (árvores, ponte, herói e céu), ondas que descem a correnteza,
// espuma na margem e nas pedras, luz dançando no fundo e anéis de chuva.
import * as THREE from './three.module.js';
import { U, CEU } from './mat3d.js?v=3';
export function criarAgua(rioC, pedras, tOnda, H) {
  const ag = [], ai = [], ab = []; let n = 0; for (let z = -40; z <= 95; z += (z < 0 || z >= H) ? 5 : 1) { const [c, h] = rioC(z); for (const s of [-1, 1]) { ag.push(c + s * (h + 1.1), U.aguaY.value, z); ab.push(s * (h + 1.1), h); } if (n) { const k = n * 2; ai.push(k - 2, k, k - 1, k - 1, k, k + 1); } n++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ag, 3)); g.setAttribute('lado', new THREE.Float32BufferAttribute(ab, 2)); g.setIndex(ai);
  const P = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(pedras[i] || [0, -999, 0]))), mt = new THREE.Matrix4();
  const m = new THREE.ShaderMaterial({ defines: { OIT: 3 }, uniforms: Object.assign({ cor: { value: null }, prof: { value: null }, onda: { value: tOnda }, refl: { value: null }, temR: { value: 0 }, mR: { value: mt }, chuva: { value: 0 }, ped: { value: P } }, U), transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'attribute vec2 lado; uniform mat4 mR; varying vec3 w; varying vec4 r; varying float vD; varying vec2 ld; void main(){ ld = lado; w = position; vec4 e = modelViewMatrix * vec4(position, 1.); vD = -e.z; r = mR * vec4(position, 1.); gl_Position = projectionMatrix * e; }',
    fragmentShader: `varying vec3 w; varying vec4 r; varying float vD; varying vec2 ld; uniform sampler2D cor, prof, onda, refl; uniform float temR, chuva; uniform vec2 tela, nv; uniform vec3 corSom, ped[8]; ${CEU}
    float L(vec2 p){ float d = texture2D(prof, p).r * 2. - 1.; return 130. / (130.5 - d * 129.5); }
    void main(){
      vec2 s = gl_FragCoord.xy / tela; float z0 = L(s); if (z0 < vD - .015) discard;
      vec3 v = normalize(cameraPosition - w); float ce = 1. - min(1., abs(ld.x) / ld.y), ve = .55 + .6 * smoothstep(0., .5, ce), t = tempo, perto = smoothstep(46., 9., vD);
      // ondas: três camadas de relevo descendo o rio (mais rápido no meio)
      vec2 p = w.xz; vec4 a = texture2D(onda, p * vec2(.13, .075) - vec2(t * .006, t * .040)), b = texture2D(onda, p * vec2(.27, .16) - vec2(-t * .010, t * .085)), c = texture2D(onda, p * vec2(.62, .40) - vec2(t * .016, t * .20));
      vec2 nx = (a.rg - .5) * 1.15 + (b.rg - .5) * .55 + (c.rg - .5) * .16 * perto; float esp = 0.;
      // pedras: a água desvia, levanta e deixa um rastro de espuma
      for (int i = 0; i < 8; i++) { vec2 q = p - ped[i].xy; float R = ped[i].z; if (R > 0.) { float d = length(q), k = q.y / R; esp += smoothstep(R * 1.55, R * .95, d) * .75; if (k > 0. && k < 7.) { float lg = R * (.75 + k * .1), e = smoothstep(lg, lg * .45, abs(abs(q.x) - R * (.55 + k * .12))) * exp(-k * .42); esp += e * .75; nx += vec2(sign(q.x), 0.) * e * .25; } } }
      if (chuva > 0.) for (int i = 0; i < 2; i++) { vec2 g = p * (1.5 + float(i) * .9) + float(i) * 7.3, k = floor(g), f = fract(g) - .5; float h = hh(k), q = fract(t * 1.25 + h); f += (vec2(hh(k + 3.), hh(k + 7.)) - .5) * .5; float d = length(f), o = sin((d - q * .42) * 60.) * smoothstep(.09, .0, abs(d - q * .42)) * (1. - q); nx += normalize(f + 1e-4) * o * .55 * chuva; }
      vec3 n = normalize(vec3(nx.x * .40, 1., nx.y * .40));
      // o que se vê através da água: o fundo entorta com as ondas e perde cor com a profundidade
      float e0 = max(0., z0 - vD), f0 = e0 * v.y; vec2 s2 = s + n.xz * vec2(.022, .032) * min(1., f0 * 2.2) * min(1., 12. / vD); float z1 = L(s2); if (z1 < vD) { s2 = s; z1 = z0; } float esq = max(0., z1 - vD), fun = esq * v.y;
      vec3 bd = texture2D(cor, s2).rgb; vec2 pf = p - v.xz / max(.2, v.y) * fun; float ca = texture2D(onda, pf * .26 + vec2(t * .015, -t * .034)).b * texture2D(onda, pf * .20 - vec2(t * .018, t * .022)).b; bd *= 1.12; bd += bd * corSol * min(1.1, ca * 4.6) * exp(-fun * 1.1) * smoothstep(.02, .2, fun) * (1. - nublado * .8) * (1. - noite * .85);
      vec3 ab = exp(-vec3(1.25, .30, .24) * (fun * 1.05 + esq * .16)), fd = mix(vec3(.05, .40, .46), vec3(.12, .54, .54), .5 + .5 * n.x) * (corSol * .75 + corSom * .25); vec3 k = bd * ab + fd * (1. - ab) * mix(1., .62, noite);
      // reflexo: cena espelhada; onde não há nada, o céu
      vec3 rv = reflect(-v, normalize(vec3(n.x * .6, 1., n.z * .6))); rv.y = abs(rv.y); vec3 rf = corCeu(rv); if (temR > .5) { vec2 q = r.xy / r.w + n.xz * vec2(.075, .11); vec4 h = texture2D(refl, clamp(q, .002, .998)); rf = mix(rf, h.rgb, smoothstep(.1, .4, h.a)); } else rf = mix(rf, vec3(.10, .24, .14) * corSol, smoothstep(.62, .3, rv.y) * .7);
      float cs = max(0., dot(n, v)), F = .03 + .97 * pow(1. - cs, 4.2); F = clamp(F * 1.05 + .03, 0., .86); k = mix(k, rf, F);
      // brilho do sol na crista das ondas
      vec3 l1 = normalize(sol + v), l2 = normalize(normalize(vec3(sol.x, sol.y * .7, -sol.z)) + v); vec3 nf = normalize(vec3(nx.x * .8, 1., nx.y * .8)); float gl = pow(max(0., dot(nf, l1)), 260.) + pow(max(0., dot(nf, l2)), 190.) * .9; k += corSol * vec3(1., .96, .85) * gl * 1.5 * (1. - nublado) * mix(1., .55, noite);
      // espuma: renda na margem, nas pedras e fiapos no meio da correnteza
      float rd = texture2D(onda, p * vec2(.8, .55) - vec2(0., t * .16)).b * .6 + texture2D(onda, p * vec2(1.7, 1.2) - vec2(t * .03, t * .24)).b * .55, mar = smoothstep(.24 + .08 * sin(t * 1.1 + p.y * 1.7), .02, f0) * .95; esp = min(1.15, esp + mar) + smoothstep(.62, .95, a.b + b.b * .5) * .2 * ve;
      float es = smoothstep(.52, .86, rd * .85 + esp * .62) * smoothstep(.02, .3, esp); k = mix(k, (corSol * .8 + corSom * .25) * vec3(.96, .99, 1.), es * .82);
      k = mix(k, nevoa, smoothstep(nv.x, nv.y, vD)); gl_FragColor = vec4(k, smoothstep(0., .045, f0)); }` });
  const malha = new THREE.Mesh(g, m); malha.frustumCulled = false;
  // câmera espelhada pela superfície do rio
  const cr = new THREE.PerspectiveCamera(), al = new THREE.Vector3(), up = new THREE.Vector3(), dr = new THREE.Vector3(); let rt = null;
  const cx = []; for (let z = -4; z < H + 6; z += 5) { const [c, h] = rioC(z); cx.push(new THREE.Sphere(new THREE.Vector3(c, -.3, z), h + 3.2)); } const fr = new THREE.Frustum(), mm = new THREE.Matrix4();
  return { malha, m, tamanho(w, h) { const k = Math.min(1, 260 / w); if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(Math.round(w * k), Math.round(h * k), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); m.uniforms.refl.value = rt.texture; },
    visivel(cam) { fr.setFromProjectionMatrix(mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); return cx.some(s => fr.intersectsSphere(s)); },
    espelha(R, cena, cam, antes, depois) { const y = U.aguaY.value; cr.projectionMatrix.copy(cam.projectionMatrix); cr.projectionMatrixInverse.copy(cam.projectionMatrixInverse); cr.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z); cam.getWorldDirection(dr); al.set(cr.position.x + dr.x, cr.position.y - dr.y, cr.position.z + dr.z); up.set(0, 1, 0).applyQuaternion(cam.quaternion); up.y *= -1; cr.up.copy(up); cr.lookAt(al); cr.updateMatrixWorld(); cr.matrixWorldInverse.copy(cr.matrixWorld).invert();
      mt.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cr.projectionMatrix).multiply(cr.matrixWorldInverse); antes(cr); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(true, true, false); R.render(cena, cr); depois(); } };
}
