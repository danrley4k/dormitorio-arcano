// ===== Missão "Guia": um aluno novo está perdido na Praça Central; leve-o até o lugar certo e ele te segue =====
const Guia = (() => {
  const Q = [
    { id: 'nina', who: 'Nina', spr: 'd_safira_f2', dest: 'safira', nome: 'Dormitório Safira', day: 2, coins: 120, dica: 'É o prédio de cor azul. Chegue na porta dele.' },
    { id: 'davi', who: 'Davi', spr: 'd_rubi_m3', dest: 'escola', nome: 'Sala de Aula', day: 4, coins: 140, dica: 'É a escola da Praça Central. Procure a porta da sala.' },
    { id: 'lia', who: 'Lia', spr: 'd_ambar_f1', dest: 'loja', nome: 'Loja de Cartas', day: 6, coins: 160, dica: 'É a loja da Dona Pérola, na Praça Central.' },
    { id: 'caua', who: 'Cauã', spr: 'd_esm_m2', dest: 'esmeralda', nome: 'Dormitório Esmeralda', day: 8, coins: 180, dica: 'É o prédio de cor verde. Chegue na porta dele.' },
    { id: 'bia', who: 'Bia', spr: 'd_rubi_f4', dest: 'rubi', nome: 'Dormitório Rubi', day: 10, coins: 200, dica: 'É o prédio de cor vermelha. Chegue na porta dele.' },
  ];
  const G = () => { const L = Life.L; const g = L.guia = L.guia || { off: {}, done: {}, cur: null, pos: null }; return g; };
  const cur = () => { const g = G(); return Q.find(q => q.id === g.cur); };
  const wanted = () => { const g = G(); return Q.find(q => g.off[q.id] && !g.done[q.id]); };
  let F = null, lastMap = null, trail = 0;       // F = posição do aluno que te segue

  function offer() {
    const L = Life.L; if (!L.st || !L.st.intro) return;
    const g = G();
    Q.forEach(q => { if (!g.off[q.id] && L.day >= q.day && !wanted() && Save.canEnter(q.dest)) {
      g.off[q.id] = L.day; Life.msg('Secretaria', q.who + ', aluno novo, está perdido na Praça Central. Ele não sabe onde fica o ' + q.nome + '. Que tal ajudar?'); toast('📱 Nova mensagem da Secretaria'); Save.store(); } });
  }
  function place(q) {
    const g = G(); if (g.pos) return g.pos;
    const m = World.map, w = m.rows[0].length * 16, h = m.rows.length * 16;
    for (let k = 0; k < 150; k++) {
      const x = 60 + Math.random() * (w - 120), y = 60 + Math.random() * (h - 120);
      if (Math.hypot(x - World.me.px, y - World.me.py) > 110 && Math.hypot(x - World.me.px, y - World.me.py) < 260 && boxFree(x, y)) { g.pos = [x, y]; Save.store(); return g.pos; }
    }
    return null;
  }
  const waitPos = () => { const g = G(); return g.pos; };
  function update(dt) {
    const m = World.map, me = World.me; if (!m || !me) return;
    offer();
    const q = wanted(), g = G();
    if (!q) { F = null; return; }
    if (g.cur === q.id) {                        // seguindo você
      if (lastMap !== m.id || !F) { F = { x: me.px - 14, y: me.py, dir: 'south', moving: false, dist: 0 }; lastMap = m.id; }
      if (!World.locked) {
        const dx = me.px - F.x, dy = me.py - F.y, d = Math.hypot(dx, dy);
        F.moving = false;
        if (d > 90) { F.x = me.px - 10; F.y = me.py; }
        else if (d > 24) {
          const k = SPEED * 0.96 * dt / 1000, nx = F.x + dx / d * k, ny = F.y + dy / d * k;
          if (boxFree(nx, ny)) { F.x = nx; F.y = ny; } else if (boxFree(nx, F.y)) F.x = nx; else if (boxFree(F.x, ny)) F.y = ny; else { F.x = me.px - 6; F.y = me.py; }
          F.dist += k; F.moving = true; F.dir = dir8(dx, dy);
        }
        if (m.id.split('_')[0] === q.dest) arrive(q);
      }
    } else { F = null; lastMap = null; if (m.id === 'campus' && !g.pos) place(q); }
  }
  function arrive(q) {
    const g = G(); g.done[q.id] = 1; g.cur = null; g.pos = null; F = null;
    Save.addCoins(q.coins); Life.addPD(15); sfx('win'); Save.store();
    Life.msg(q.who, 'Obrigado por me levar até o ' + q.nome + '! Sem você eu estaria rodando pelo campus até agora.');
    World.dialog({ title: q.who, text: 'Chegamos! É aqui o ' + q.nome + '. Muito obrigado por me guiar! (+' + q.coins + ' moedas, +15 PD)', buttons: [{ label: 'De nada' }] });
  }
  // conversa: no aluno esperando na Praça ou no que já te segue
  function interact(m) {
    if (World.locked) return false;
    const q = wanted(); if (!q) return false; const g = G();
    if (g.cur === q.id) {
      if (!F || Math.hypot(F.x - m.px, F.y - m.py) > 36) return false;
      World.dialog({ title: q.who, text: 'Estamos indo para o ' + q.nome + '. ' + q.dica, buttons: [{ label: 'Vamos lá' }, { label: 'Deixar aqui', alt: true, fn: () => { g.cur = null; g.pos = [m.px, m.py]; F = null; Save.store(); } }] });
      return true;
    }
    if (World.map.id !== 'campus' || !g.pos || Math.hypot(g.pos[0] - m.px, g.pos[1] - m.py) > 34) return false;
    World.dialog({ title: q.who, text: 'Oi! Sou novo aqui e estou perdido. Você sabe chegar ao ' + q.nome + '? Pode me levar até lá? Eu vou te seguindo.', buttons: [{ label: 'Vem comigo', fn: () => { g.cur = q.id; F = null; Save.store(); toast('👣 ' + q.who + ' está te seguindo. Leve até o ' + q.nome + '.'); } }, { label: 'Agora não', alt: true }] });
    return true;
  }
  function ents(list, g, map, me) {
    const q = wanted(), st = G(); if (!q) return;
    const set = CH[q.spr]; if (!set) return;
    if (st.cur === q.id && F) {
      list.push({ k: 'guia', y: F.y, f: () => { drawSpr(g, set, F.dir, F.moving, F.x, F.y, 0, F.dist, false); World.tag(g, q.who, F.x, F.y - 44, '#9fe8ff'); } });
    } else if (map.id === 'campus' && st.pos) {
      const p = st.pos; list.push({ k: 'guia', y: p[1], f: () => {
        drawSpr(g, set, 'south', false, p[0], p[1], 0, 0, false); World.tag(g, q.who, p[0], p[1] - 44, '#9fe8ff');
        if (!World.locked && Math.hypot(me.px - p[0], me.py - p[1]) < 60) World.tag(g, '?', p[0], p[1] - 53 + Math.round(Math.sin(World.t / 180) * 1.5), '#ffd35e');
      } });
    }
  }
  function state() {
    const g = G(), out = [];
    Q.forEach(q => {
      if (!g.off[q.id]) return;
      const t = '🧭 ' + q.who + ' perdido(a)';
      if (g.done[q.id]) out.push({ done: 1, t, s: 'Você levou ' + q.who + ' até o ' + q.nome + '.' });
      else if (g.cur === q.id) out.push({ t, s: q.who + ' está te seguindo. Leve até o ' + q.nome + '. ' + q.dica });
      else out.push({ t, s: q.who + ' espera na Praça Central e quer ir ao ' + q.nome + '. Fale com ele(a).' });
    });
    return out;
  }
  return { update, ents, interact, state, Q };
})();
