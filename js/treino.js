'use strict';
// ---------- Treino guiado: um duelo de mentira, passo a passo, em que o jogo manda tocar em cada carta ----------
// Turno 1: invocar em ATK -> fim do turno. Turno 2: armadilha -> equipamento -> atacar a DEF do oponente.
const Treino = {
  on: false, step: 0, box: null,
  STEPS: [
    { id: 'invocar', t: 'PASSO 1: INVOCAR EM ATAQUE',
      x: () => 'Toque no <b>Lobo de Cinza</b> na sua mão e escolha <b>Invocar ATK</b>. Em ataque ele pode atacar nos próximos turnos.',
      ok: a => a.t === 'summon' && !a.def, err: 'Escolha Invocar ATK (e não DEF).',
      mark: () => Treino.hand(c => c.id === 'lobo') },
    { id: 'fim1', t: 'PASSO 2: PASSAR O TURNO',
      x: () => 'Monstro recém-invocado e o 1º turno não atacam. Toque em <b>Fim do turno</b> para passar a vez.',
      ok: a => a.t === 'end', err: 'Toque em Fim do turno.',
      mark: () => [document.getElementById('btn-end')] },
    { id: 'espera', t: 'VEZ DO OPONENTE', espera: 1,
      x: () => 'O oponente joga agora. Ele tem um <b>Golem de Musgo em DEFESA</b> (DEF 1800). Aguarde…',
      ok: () => false, mark: () => [] },
    { id: 'armadilha', t: 'PASSO 3: COLOCAR UMA ARMADILHA',
      x: () => 'Seu turno! Toque no <b>Trepadeira de Espinhos</b> e escolha <b>Colocar</b>. Ela fica <b>escondida</b> e ativa sozinha quando o oponente atacar (anula e causa 600 de dano).',
      ok: a => a.t === 'set', err: 'Toque na armadilha e escolha Colocar.',
      mark: () => Treino.hand(c => c.id === 'espinhos') },
    { id: 'equip', t: 'PASSO 4: EQUIPAR O MONSTRO',
      x: () => 'Seu Lobo tem <b>ATK 1600</b>, mas o Golem tem <b>DEF 1800</b>: ainda perderia. Toque em <b>Presas Afiadas</b>, escolha <b>Usar</b> e depois toque no <b>seu Lobo</b>: ele ganha <b>+500 ATK</b>.',
      ok: a => a.t === 'spell', err: 'Use a carta Presas Afiadas no seu Lobo.',
      mark: () => Treino.hand(c => c.id === 'espada') },
    { id: 'atacar', t: 'PASSO 5: ATACAR A DEFESA',
      x: () => 'Agora o Lobo tem <b>ATK 2100</b>. Contra um monstro em <b>DEF</b>, se o ATK for maior (2100 &gt; 1800) o defensor cai. Toque no seu Lobo, em <b>Atacar</b> e no <b>Golem</b>.',
      ok: a => a.t === 'attack' && a.tg != null && !!Duel.game && !!Duel.game.p[1].field[a.tg] && Duel.game.p[1].field[a.tg].id === 'golem', err: 'Toque no Lobo, em Atacar e no Golem inimigo.',
      mark: () => { const V = Duel.view, P = V.p[Duel.me], k = P.field.findIndex(Boolean); return k >= 0 ? [Duel.slots.me[k]] : []; } },
    { id: 'fim', t: 'TREINO CONCLUÍDO!', fim: 1,
      x: () => 'Você invocou em ataque, colocou uma armadilha, equipou o monstro e venceu uma defesa. Contra DEF o dono do monstro <b>não perde vida</b>; contra ATK, quem perde paga a <b>diferença</b>.',
      ok: () => false, mark: () => [] },
  ],

  hand(fn) { const P = Duel.view.p[Duel.me], k = [...document.querySelectorAll('#hand > *')]; return k.filter((_, i) => P.hand[i] && fn(CARDS[P.hand[i]])); },

  start(cb) {
    try { if (Duel.view) return; } catch (e) {}
    this.cb = cb || null;
    const filler = []; for (let i = 0; i < 12; i++) filler.push('rato');
    const opd = []; for (let i = 0; i < 12; i++) opd.push('lanca');
    Duel.mode = 'ai'; Duel.me = 0; Duel.npc = { id: 'bruno', name: 'Instrutor', el: 'terra', tier: 1, scripted: true };
    const G = newGame([Game.name, 'Instrutor'], 0, [filler, opd]);
    G.p[0].hand = ['lobo', 'espinhos', 'espada', 'rato'];
    G.p[1].hand = [];
    G.p[1].field[1] = { id: 'golem', pos: 'D', fresh: false, att: false, na: 0, bonus: 0, cb: 0 };
    G.p[0].sk = null;
    G.ask = [true, false];
    Duel.game = G; Duel.diff = 0;
    Duel.ai = { idx: 1, skill: 0, style: 'def', ctx: { skip: new Set(), err: 0, style: 'def', smart: false }, lastTn: 0 };
    Duel.opp = { id: null, name: 'Instrutor' };
    Duel.view = viewFor(G, 0);
    WXB = null;
    this.on = true; this.step = 0;
    openDuel('Instrutor');
    Duel.afterAct(true);
  },

  cur() { return this.STEPS[this.step]; },
  go(n) { this.step = n; this.show(); },
  hide() { if (this.box) this.box.remove(); this.box = null; document.querySelectorAll('.tutp').forEach(e => e.classList.remove('tutp')); },

  show() {
    this.hide();
    const s = this.cur(), f = document.getElementById('field'); if (!f || !s) return;
    const box = h('div', 'coach'); box.append(h('div', 'ct', s.t), h('div', 'cx', s.x()));
    if (s.fim) {
      const b = h('button', 'btn sm', this.real ? 'Continuar o duelo!' : (this.cb ? 'Ir para o duelo' : 'Terminar treino')); b.onclick = () => { sfx('click'); this.end(); }; box.append(b);
    } else {
      const k = h('button', 'btn sm alt', 'Pular treino'); k.onclick = () => { sfx('click'); this.end(true); }; box.append(k);
    }
    f.append(box); this.box = box;
    Tut.pulse((s.mark ? s.mark() : []).filter(Boolean));
  },

  // chamado depois de cada render do duelo
  check(V) {
    if (!this.on) return;
    const s = this.cur(), P = V.p[Duel.me], O = V.p[1 - Duel.me];
    if (s.id === 'invocar' && P.field.some(Boolean)) return this.go(1);
    if (s.id === 'fim1' && V.turn !== Duel.me) return this.go(2);
    if (s.id === 'espera' && V.turn === Duel.me) return this.go(3);
    if (s.id === 'armadilha' && P.trap.some(Boolean)) return this.go(4);
    if (s.id === 'equip' && P.field.some(m => m && m.eq)) return this.go(5);
    if (s.id === 'atacar' && !O.field.some(m => m && m.id === 'golem')) return setTimeout(() => this.on && this.go(6), 1800);
    // cartas da mão aparecem de novo a cada render: refaz o destaque
    if (!this.box || this.box.dataset.s !== String(this.step)) { this.show(); if (this.box) this.box.dataset.s = this.step; }
    else Tut.pulse((s.mark ? s.mark() : []).filter(Boolean));
  },

  // só deixa passar a jogada que o passo pede
  gate(a) {
    if (!this.on) return true;
    const s = this.cur();
    if (s.espera || s.fim) return false;
    if (s.ok(a)) return true;
    toast(s.err || 'Siga o passo indicado.');
    return false;
  },

  // treino dentro do duelo de verdade: depois do último passo o duelo segue de onde parou
  inDuel() {
    const G = Duel.game; if (!G) return;
    G.p[0].hand = ['lobo', 'espinhos', 'espada', 'rato', 'tonico'];
    G.p[1].field = [null, { id: 'golem', pos: 'D', fresh: false, att: false, na: 0, bonus: 0, cb: 0 }, null];
    G.p[1].hand = ['rato'];
    G.p[1].deck.push('rato', 'rato', 'rato');
    Duel.view = viewFor(G, 0);
    this.on = true; this.real = true; this.step = 0;
    Duel.render();
  },
  end(skip) {
    if (this.real) {
      this.on = false; this.real = false; this.hide();
      const T = Tut.st(); T.intro = 1; const first = !T.treino; T.treino = 1; ['invocar', 'armadilha', 'magia', 'atacar', 'fim'].forEach(k => T.tips[k] = 1); Save.store();
      if (!skip && first) { Save.addCoins(30); toast('Treino concluído! +30 moedas'); }
      if (Duel.view) Tut.check(Duel.view);
      return;
    }
    this.on = false; this.hide();
    const T = Tut.st(); T.intro = 1; Save.store();
    const first = !T.treino; T.treino = 1;
    if (!skip && first) { Save.addCoins(30); toast('Treino concluído! +30 moedas'); }
    const cb = this.cb; this.cb = null;
    Duel.close();
    if (cb) setTimeout(cb, 400);
  },
};

// ---- ligações com o duelo (sem mexer nos arquivos grandes) ----
(function () {
  const send0 = Duel.send;
  Duel.send = function (a) { if (!Treino.gate(a)) return; return send0.call(Duel, a); };
  const as0 = Duel.aiSchedule;
  Duel.aiSchedule = function (ms) {
    if (!Treino.on || Treino.real) return as0.call(Duel, ms);
    later(Math.max(ms, 1400), () => {
      const G = Duel.game; if (!G || G.winner != null || G.turn !== Duel.ai.idx) return;
      act(G, Duel.ai.idx, { t: 'end' }); Duel.afterAct();
    });
  };
  const ck0 = Tut.check.bind(Tut);
  Tut.check = function (V) { if (Treino.on) { Treino.check(V); return; } ck0(V); };
  const cu0 = Tut.cumpre.bind(Tut);
  Tut.cumpre = function (id) { if (!Treino.on) return cu0(id); const T = Tut.st(); if (T.done[id]) return; T.done[id] = 1; Save.addCoins(Tut.MOEDAS); Save.store(); Tut.badge(); };
  const rs0 = Tut.reset.bind(Tut);
  Tut.reset = function () { if (!Treino.on) Treino.hide(); rs0(); };
  const cl0 = Duel.close;
  Duel.close = function () { Treino.on = false; Treino.real = false; Treino.hide(); return cl0.apply(Duel, arguments); };
  // o treino roda antes do primeiro duelo de verdade
  const sp0 = Duel.startPortao, sa0 = Duel.startAI;
  Duel.startPortao = function (done) { const need = !Tut.st().treino; if (need) { Treino.on = true; Treino.real = true; Treino.step = 0; } const r = sp0.call(Duel, done); if (need) Treino.inDuel(); return r; };
  Duel.startAI = function (npc) { if (Tut.st().treino) return sa0.call(Duel, npc); Treino.start(() => sa0.call(Duel, npc)); };
  const q0 = Duel.quit;
  Duel.quit = function () { if (Treino.on && !Treino.real) { Treino.end(true); return; } return q0.apply(Duel, arguments); };
})();
