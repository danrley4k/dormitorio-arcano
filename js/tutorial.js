'use strict';
// ---------- Tutorial e missões do duelo ----------
// 1) Na primeira vez, páginas explicam vida, ATK/DEF, posições e o turno.
// 2) Depois, dicas curtas aparecem NA HORA em que servem (uma vez cada): invocar, sacrificar, magia, armadilha, atacar.
// 3) Missões (botão "?") dão moedas uma vez cada. Tudo fica salvo em Save.seen.tut.
const Tut = {
  MOEDAS: 20,
  MISSOES: [
    { id: 'invocar',   nome: 'Invocar um monstro',               how: 'Toque num monstro da mão e escolha Invocar ATK ou DEF.' },
    { id: 'atacar',    nome: 'Atacar com um monstro',            how: 'A partir do 2º turno: toque no seu monstro, em Atacar, e no alvo.' },
    { id: 'sacrificar', nome: 'Sacrificar para invocar um forte', how: 'Monstro nível 5 ou 6 pede 1 sacrifício; nível 7 ou mais pede 2.' },
    { id: 'magia',     nome: 'Usar uma carta mágica',            how: 'Toque na magia da mão e escolha Usar.' },
    { id: 'armadilha', nome: 'Colocar uma armadilha',            how: 'Toque na armadilha da mão e escolha Colocar.' },
    { id: 'ativar',    nome: 'Ver uma armadilha ativar',         how: 'Ela ativa sozinha quando alguém ataca. Pode ser a sua ou a do oponente.' },
  ],
  cur: null, modal: null,

  st() {
    const s = Save.seen || (Save.seen = {});
    if (!s.tut) s.tut = { intro: 0, tips: {}, done: {} };
    return s.tut;
  },
  pend() { const T = this.st(); return this.MISSOES.filter(m => !T.done[m.id]).length; },

  // ----- construção da interface -----
  init() {
    const b = document.getElementById('btn-duelhelp'); if (b) b.onclick = () => { sfx('click'); this.panel(); };
    this.badge();
  },
  badge() { const b = document.getElementById('btn-duelhelp'); if (!b) return; const n = this.pend(); if (n) b.dataset.n = n; else delete b.dataset.n; },
  reset() {
    this.hide(); this.closeModal();
  },

  // ----- balão de dica (no topo do campo, sem tapar a sua mão nem seus monstros) -----
  tip(t) {
    this.hide();
    const T = this.st(); T.tips[t.id] = 1; Save.store();
    const f = document.getElementById('field'); if (!f) return;
    const box = h('div', 'coach');
    box.append(h('div', 'ct', t.titulo), h('div', 'cx', t.texto(Duel.view)));
    const ok = h('button', 'btn sm', 'Entendi'); ok.onclick = () => { sfx('click'); this.hide(); };
    box.append(ok); f.append(box);
    this.cur = t; this.box = box; sfx('click');
    if (t.mark) t.mark();
  },
  hide() {
    if (this.box) this.box.remove(); this.box = null; this.cur = null;
    document.querySelectorAll('.tutp').forEach(e => e.classList.remove('tutp'));
  },
  pulse(els) { document.querySelectorAll('.tutp').forEach(e => e.classList.remove('tutp')); els.forEach(e => e && e.classList.add('tutp')); },
  handEls(V, fn) { const P = V.p[Duel.me], kids = [...document.querySelectorAll('#hand > *')]; return kids.filter((_, i) => P.hand[i] && fn(CARDS[P.hand[i]])); },

  // ----- as dicas: id, quando valem, título, texto -----
  TIPS: [
    { id: 'invocar', titulo: 'INVOCAR UM MONSTRO',
      quando: (V, P) => !V.summoned && P.field.filter(Boolean).length < 3 && P.hand.some(id => CARDS[id].type === 'M' && needTrib(CARDS[id]) === 0),
      texto: () => 'Toque num monstro da sua mão e escolha <b>Invocar ATK</b> (ele ataca) ou <b>Invocar DEF</b> (ele protege). Níveis 1 a 4 entram sem sacrifício. Só <b>1 invocação por turno</b>.',
      mark() { Tut.pulse(Tut.handEls(Duel.view, c => c.type === 'M' && needTrib(c) === 0)); } },
    { id: 'armadilha', titulo: 'CARTA ARMADILHA',
      quando: (V, P) => P.trap.some(z => !z) && P.hand.some(id => CARDS[id].type === 'T'),
      texto: () => 'Toque na armadilha e escolha <b>Colocar</b>. Ela fica <b>virada para baixo</b> (o oponente não vê) em uma das 3 zonas e <b>ativa sozinha quando o oponente atacar</b>. Depois de usada, ela some.',
      mark() { Tut.pulse(Tut.handEls(Duel.view, c => c.type === 'T')); } },
    { id: 'magia', titulo: 'CARTA MÁGICA',
      quando: (V, P) => P.hand.some(id => CARDS[id].type === 'S'),
      texto: () => 'Magias funcionam na hora: curam, dão dano, compram cartas ou reforçam um monstro. Toque nela e escolha <b>Usar</b> (algumas pedem um alvo). Depois ela vai para o cemitério. <b>Cartas de Campo</b> mudam o cenário e dão bônus a um elemento.',
      mark() { Tut.pulse(Tut.handEls(Duel.view, c => c.type === 'S')); } },
    { id: 'atacar', titulo: 'ATACAR',
      quando: (V, P) => P.field.some(m => m && canAtkNow(V, m)),
      texto: () => 'Toque no seu monstro e em <b>Atacar</b>, depois no monstro inimigo. <b>ATK contra ATK</b>: o maior vence e o dono do perdedor perde a diferença de vida. <b>Contra DEF</b>: se seu ATK for maior, o inimigo cai. Se o outro lado não tem monstros, o ataque é <b>direto na vida</b>.',
      mark() { const V = Duel.view, P = V.p[Duel.me]; Tut.pulse(P.field.map((m, i) => m && canAtkNow(V, m) ? Duel.slots.me[i] : null).filter(Boolean)); } },
    { id: 'sacrificio', titulo: 'SACRIFÍCIO',
      quando: (V, P) => !V.summoned && P.hand.some(id => CARDS[id].type === 'M' && needTrib(CARDS[id]) > 0),
      texto: (V) => {
        const P = V.p[Duel.me], n = P.field.filter(Boolean).length;
        return 'Monstros fortes custam <b>sacrifícios</b>: nível 5 ou 6 pede <b>1</b> monstro seu, nível 7 ou mais pede <b>2</b>. ' + (n ? 'Toque no monstro forte, escolha Invocar e depois toque no monstro seu que será sacrificado.' : 'Você ainda não tem monstros em campo: invoque um pequeno primeiro e use-o como sacrifício depois.');
      },
      mark() { Tut.pulse(Tut.handEls(Duel.view, c => c.type === 'M' && needTrib(c) > 0)); } },
    { id: 'fim', titulo: 'FIM DO TURNO',
      quando: (V, P) => V.tn === 1 || P.field.some(m => m && m.fresh),
      texto: (V) => V.tn === 1 ? 'No <b>1º turno ninguém ataca</b>. Quando terminar suas jogadas, toque em <b>Fim do turno</b>. Monstro recém-invocado também só ataca no turno seguinte.' : 'Monstro recém-invocado só ataca no turno seguinte. Quando terminar, toque em <b>Fim do turno</b>.',
      mark() { Tut.pulse([document.getElementById('btn-end')]); } },
  ],

  // ----- chamado no fim de cada Duel.render -----
  check(V) {
    return;   // dicas e telas de tutorial no duelo desligadas a pedido (as missões e o botão ? continuam)
    if (!V || Duel.mode === 'guest') return;
    const T = this.st();
    if (V.winner != null) { this.hide(); return; }
    if (this.modal) return;
    if (!T.intro) { T.intro = 1; Save.store(); this.pages(0); return; }
    const mine = V.turn === Duel.me, P = V.p[Duel.me];
    if (this.cur) {
      if (!mine) { this.hide(); return; }
      if (this.cur.quando && !this.cur.quando(V, P)) { this.hide(); return; }
      if (this.cur.mark) this.cur.mark();
      return;
    }
    if (!mine || (Duel.ui && (Duel.ui.sel || Duel.ui.mode))) return;     // não interrompe uma jogada em andamento
    for (const t of this.TIPS) { if (!T.tips[t.id] && t.quando(V, P)) { this.tip(t); return; } }
  },

  // ----- eventos da última ação: conta missões e mostra a dica da armadilha -----
  events(V) {
    const me = Duel.me, ev = V.ev || [];
    const tributo = ev.some(e => e.k === 'destroy' && e.why === 'tributo' && e.p === me);
    ev.forEach(e => {
      if (e.p !== me && e.k !== 'trap') return;
      if (e.k === 'summon') { this.cumpre('invocar'); if (tributo) this.cumpre('sacrificar'); }
      else if (e.k === 'atk') this.cumpre('atacar');
      else if (e.k === 'spell') this.cumpre('magia');
      else if (e.k === 'set') this.cumpre('armadilha');
    });
    if (ev.some(e => e.p === me && ['summon', 'atk', 'spell', 'set'].includes(e.k))) this.hide();
    const tr = ev.find(e => e.k === 'trap');
    if (tr) {
      this.cumpre('ativar');
      const T = this.st();
      if (!T.tips.trapfire) {
        T.tips.trapfire = 1; Save.store();
        setTimeout(() => { if (!this.modal && Duel.view) this.aviso('ARMADILHA ATIVADA!', tr.p === me ? 'Sua armadilha escondida reagiu ao ataque do oponente e o interrompeu. Depois de ativada, ela é gasta.' : 'O oponente tinha uma armadilha escondida! Ela interrompeu o seu ataque. Armadilhas ficam viradas, então você só descobre quando ativam.'); }, 1800);
      }
    }
  },
  aviso(titulo, texto) {
    this.hide();
    const f = document.getElementById('field'); if (!f) return;
    const box = h('div', 'coach'); box.append(h('div', 'ct', titulo), h('div', 'cx', texto));
    const ok = h('button', 'btn sm', 'Entendi'); ok.onclick = () => { sfx('click'); this.hide(); }; box.append(ok);
    f.append(box); this.box = box; this.cur = { id: 'aviso' };
    setTimeout(() => { if (this.box === box) this.hide(); }, 14000);
  },
  cumpre(id) {
    const T = this.st(); if (T.done[id]) return;
    T.done[id] = 1; Save.addCoins(this.MOEDAS); Save.store(); this.badge();
    const m = this.MISSOES.find(x => x.id === id);
    toast('✔ Missão cumprida: ' + m.nome + ' (+' + this.MOEDAS + ' moedas)');
    if (typeof sfx === 'function') sfx('heal');
  },

  // ----- janelas (páginas do tutorial e painel de missões) -----
  closeModal() { if (this.modal) this.modal.remove(); this.modal = null; },
  abre(corpo) {
    this.closeModal(); this.hide();
    const m = h('div', 'tutm'), c = h('div', 'tutc'); m.append(c); c.append(corpo);
    document.getElementById('duel').append(m); this.modal = m; return c;
  },
  pages(i) {
    const V = Duel.view, me = Duel.me, sk = V && SKILLS[V.p[me].sk];
    const P = [
      { t: 'VIDA (LP)', html: '<p>Cada duelista começa com <b>4000 pontos de vida</b>.</p><p>Você vence quando a vida do oponente chega a <b>0</b>. Se a sua chegar a 0 primeiro, você perde.</p>' + (sk ? '<p>Sua <b>habilidade</b> (botão no canto) pode ser usada <b>1 vez por duelo</b>: <b>' + sk.nome + '</b>. ' + sk.desc + '</p>' : '') },
      { t: 'CARTAS DE MONSTRO', card: 'lobo', html: '<p>Embaixo de cada monstro há dois números, como <b>900 / 800</b>.</p><p><b>ATK</b> (900) é a força para atacar.<br><b>DEF</b> (800) é a força para se defender.</p><p>A estrela mostra o <b>nível</b>: quanto maior, mais forte.</p>' },
      { t: 'ATAQUE E DEFESA', html: '<p>Cada monstro fica em <b>posição de ATK</b> (ataca) ou <b>de DEF</b> (protege).</p><p>⚔ <b>ATK contra ATK</b>: o maior vence. O perdedor cai e o dono dele perde a diferença de vida.</p><p>🛡 <b>ATK contra DEF</b>: se o ataque for maior, o defensor cai. Se for menor, quem atacou perde a diferença.</p><p>👊 Sem monstros do outro lado, o ataque vai <b>direto na vida</b>.</p>' },
      { t: 'COMO É UM TURNO', html: '<p>1. Você compra uma carta.<br>2. <b>Invoca 1 monstro</b> (nível 5-6 pede 1 sacrifício, nível 7+ pede 2).<br>3. Usa <b>magias</b> e coloca <b>armadilhas</b> à vontade.<br>4. Ataca com monstros que já estavam em campo.<br>5. Toca em <b>Fim do turno</b>.</p><p>No 1º turno ninguém ataca.</p>' },
      { t: 'MISSÕES', html: '<p>Cumpra <b>missões</b> durante os duelos e ganhe <b>' + Tut.MOEDAS + ' moedas</b> por cada uma.</p><p>O botão <b>?</b> no canto mostra as missões e repete este tutorial. Dicas curtas vão aparecer na hora certa. Boa sorte!</p>' },
    ];
    const pg = P[i], c = h('div', 'tutp-wrap');
    c.append(h('div', 'tt', pg.t), h('div', 'tb', pg.html));
    if (pg.card) { try { const cd = mkCard(pg.card, { small: true }); cd.style.margin = '6px auto'; c.insertBefore(cd, c.lastChild); } catch (e) {} }
    const row = h('div', 'tbtn');
    c.append(h('div', 'tdots', P.map((_, k) => k === i ? '●' : '○').join(' ')), row);
    if (i < P.length - 1) {
      const sk2 = h('button', 'btn sm alt', 'Pular'); sk2.onclick = () => { sfx('click'); this.fim(); };
      const nx = h('button', 'btn sm', 'Próximo ▶'); nx.onclick = () => { sfx('click'); this.pages(i + 1); };
      row.append(sk2, nx);
    } else {
      const go = h('button', 'btn sm', 'Vamos lá!'); go.onclick = () => { sfx('click'); this.fim(); }; row.append(go);
    }
    this.abre(c);
  },
  fim() { this.closeModal(); if (Duel.view) this.check(Duel.view); },
  panel() {
    const T = this.st(), c = h('div', 'tutp-wrap');
    c.append(h('div', 'tt', 'MISSÕES'));
    const list = h('div', 'tlist');
    this.MISSOES.forEach(m => {
      const ok = !!T.done[m.id], r = h('div', 'tm' + (ok ? ' ok' : ''));
      r.append(h('span', 'tk', ok ? '✔' : '○'), h('span', 'tx', '<b>' + m.nome + '</b><br><small>' + m.how + '</small>'), h('span', 'tc2', ok ? 'feita' : '+' + this.MOEDAS));
      list.append(r);
    });
    c.append(list, h('div', 'tb', '<small>Vida: você começa com 4000. Oponentes mais fortes e as dificuldades Difícil e Mestre podem começar com mais.</small>'));
    const row = h('div', 'tbtn');
    const re = h('button', 'btn sm alt', 'Rever tutorial'); re.onclick = () => { sfx('click'); T.tips = {}; Save.store(); this.pages(0); };
    const fc = h('button', 'btn sm', 'Fechar'); fc.onclick = () => { sfx('click'); this.fim(); };
    row.append(re, fc); c.append(row);
    this.abre(c);
  },
};
