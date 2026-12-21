'use strict';
// Giro do herói: ao mudar de direção, passa pelas direções do meio (45° por vez) em vez de trocar de uma vez.
const Giro = (() => {
  const O = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'], PASSO = 50;
  function dir(m) {
    const now = performance.now(), alvo = m.dir;
    if (!m._vd || O.indexOf(m._vd) < 0 || now - (m._vt || 0) > 400) { m._vd = alvo; m._vt = now; return alvo; }   // primeira vez, mapa novo ou pausa longa: sem giro
    if (m._vd !== alvo && now - m._vs >= PASSO) {
      const a = O.indexOf(m._vd), b = O.indexOf(alvo), d = ((b - a + 12) % 8) - 4 || 4, st = d > 0 ? 1 : -1;
      m._vd = O[(a + st + 8) % 8]; m._vs = now;
    }
    if (m._vs == null) m._vs = now;
    m._vt = now; m._tn = m._vd !== alvo; return m._vd;
  }
  // durante a virada o corpo se inclina um pouco para o lado em que olha e fica ~5% mais estreito: dá sensação de volume
  function wrap(g, m, x, y, vd, f) {
    if (!m._tn) return f();
    const lx = /east/.test(vd) ? 1 : /west/.test(vd) ? -1 : 0;
    g.save(); g.translate(x, y); g.rotate(0.05 * lx); g.scale(0.95, 1.01); g.translate(-x, -y); f(); g.restore();
  }
  return { dir, wrap };
})();
