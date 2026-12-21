'use strict';
// ---------- Tela de duelo ----------
const Duel = {
  mode: null,            // 'ai' | 'host' | 'guest'
  me: 0, game: null, view: null, ai: null, opp: null,
  ui: { sel: null, mode: null, data: null, hint: '' },
  lastSeq: -1, token: 0, built: false, slots: { opp: [], me: [] }, $: {},
};

// ---------- som ----------
const NOTES = {
  summon: [[330, .08], [440, .08], [660, .14]], atk: [[200, .06], [120, .1]], hit: [[90, .12]], heal: [[520, .07], [780, .12]],
  spell: [[600, .06], [900, .06], [1200, .1]], click: [[500, .03]], win: [[523, .1], [659, .1], [784, .1], [1046, .25]],
  lose: [[300, .15], [220, .15], [150, .3]], trap: [[220, .05], [440, .05], [880, .06], [1320, .12]], draw: [[760, .03]],
  revive: [[392, .08], [523, .08], [659, .08], [784, .16]], destroy: [[320, .05], [200, .06], [110, .14]], set: [[300, .04], [240, .07]],
  crit: [[70, .2], [55, .2]], coin: [[988, .05], [1319, .16]],
};
const SMP = { atk: ['ataque-animal', 0.8], destroy: ['destruir-monstro', 0.8], trap: ['armadilha', 0.8], coin: ['moedas', 0.7], win: ['vitoria', 0.8], lose: ['derrota', 0.8], draw: ['carta-comprar', 0.6], set: ['carta-comprar', 0.55], summon: ['invocacao-magica', 0.85], spell: ['magia-ativar', 0.7], spelldark: ['magia-sombria', 0.8], heal: ['magia-cura', 0.7], revive: ['magia-cura', 0.75] };
function sfx(kind) {
  if (!Music.on) return;
  if (typeof Som !== 'undefined' && SMP[kind] && Som.play(SMP[kind][0], SMP[kind][1], 0.95 + Math.random() * 0.1)) return;
  try {
    const ac = getAC(); if (!ac) return;
    let t = ac.currentTime;
    (NOTES[kind] || []).forEach(([f, d]) => {
      const o = ac.createOscillator(), v = ac.createGain();
      o.type = kind === 'hit' || kind === 'atk' || kind === 'crit' || kind === 'destroy' ? 'sawtooth' : 'square'; o.frequency.value = f;
      v.gain.setValueAtTime(0.05, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + d); t += d * 0.9;
    });
  } catch (e) { /* sem som */ }
}

function later(ms, fn) { const tk = Duel.token; setTimeout(() => { if (tk === Duel.token) fn(); }, ms); }

const NEXT_UNLOCK = { ruby: ' O Dormitório Âmbar foi liberado!', sol: ' O Dormitório Safira foi liberado!', marina: ' O Dormitório Esmeralda foi liberado!', flora: ' A Arena foi destravada!' };

// ---------- montagem inicial ----------
Duel.init = function () {
  const $ = Duel.$;
  ['duel', 'opp-name', 'opp-lp', 'opp-lpf', 'opp-lpw', 'opp-deck', 'opp-hand', 'me-name', 'me-lp', 'me-lpf', 'me-lpw', 'me-deck',
    'opp-tz', 'me-tz', 'opp-gy', 'me-gy', 'gyview', 'gy-title', 'gy-list', 'gy-close', 'row-opp', 'row-me', 'turnlbl', 'logline', 'dock', 'hand', 'btn-end', 'btn-skill', 'btn-quit', 'banner', 'result', 'res-title', 'res-text', 'res-btn', 'field']
    .forEach(id => { $[id] = document.getElementById(id); });
  ['opp', 'me'].forEach(side => {
    for (let i = 0; i < 3; i++) {
      const s = h('div', 'slot', '<div class="zone"></div><div class="beam"></div><div class="cardwrap"></div><div class="holo"><img alt="" draggable="false"></div><div class="stat"></div>');
      s.onclick = () => Duel.onSlot(side, i);
      $['row-' + side].append(s);
      Duel.slots[side].push(s);
    }
  });
  $['btn-skill'].onclick = () => { const V = Duel.view; if (V && V.turn === Duel.me && V.winner == null) { sfx('click'); Duel.clear(); Duel.send({ t: 'skill' }); } };
  $['btn-end'].onclick = () => { if (Duel.view && Duel.view.turn === Duel.me && Duel.view.winner == null) { sfx('click'); Duel.clear(); Duel.send({ t: 'end' }); } };
  $['btn-quit'].onclick = () => Duel.quit();
  $['res-btn'].onclick = () => Duel.close();
  $['opp-gy'].onclick = () => Duel.showGY(1 - Duel.me);
  $['me-gy'].onclick = () => Duel.showGY(Duel.me);
  $['gy-close'].onclick = () => $.gyview.classList.add('hidden');
  Stage.init();
  Duel.built = true;
};

// ---------- início ----------
function openDuel(oppName) {
  Duel.token++;
  Duel.ui = { sel: null, mode: null, data: null, hint: '' };
  Duel.lastSeq = -1;
  Duel.opp = Object.assign(Duel.opp || {}, { name: oppName });
  Duel.$.result.classList.add('hidden'); Duel.$.gyview.classList.add('hidden');
  Duel.rewarded = false; Tut.reset();
  Music.play('duel');
  Duel.slots.opp.concat(Duel.slots.me).forEach(s => { s.dataset.k = ''; });
  showScreen('duel');
  Stage.setup((Duel.opp && Duel.opp.name === TOMAS.name) ? 'guarda' : (Duel.mode === 'ai' ? (Duel.npc && Duel.npc.id) : Duel.opp && Duel.opp.id));
  World.pause();
  Net.set({ st: 'duel' });
  Duel.render();
  const first = Duel.view.turn === Duel.me ? 'Você começa!' : Duel.view.names[Duel.view.turn] + ' começa!';
  Duel.banner('⚔ DUELO! ⚔<br><small>' + first + '</small>', 1600);
  sfx('spell');
}

Duel.startAI = function (npc) {
  Duel.mode = 'ai'; Duel.me = 0; Duel.npc = npc;
  const first = Math.random() < 0.5 ? 0 : 1;
  Duel.game = newGame([Game.name, npc.name], first, [Save.deck, { el: npc.el, tier: npc.tier || 1 }]);
  Duel.game.ask = [true, false];   // quem decide sobre armadilhas ao ser atacado
  const D = DIFFS[Save.diff];
  Duel.diff = Save.diff;
  Duel.game.p[0].sk = Save.skillOk();
  Duel.ai = { idx: 1, skill: Math.min(1, npc.skill + D.sk), style: npc.style || 'mix', ctx: { skip: new Set(), err: 0, style: npc.style || 'mix', smart: Save.diff >= 1 }, lastTn: 0 };
  Duel.game.p[1].lp += D.lp + ((npc.tier || 1) - 1) * 300;
  if (Save.diff >= 2 && Duel.game.p[1].deck.length) Duel.game.p[1].hand.push(Duel.game.p[1].deck.pop());
  Duel.opp = { id: null, name: npc.name };
  Duel.view = viewFor(Duel.game, 0);
  WXB = npc.scripted ? null : wxCalc();
  openDuel(npc.name);
  if (WXB) setTimeout(() => toast(WXB.msg), 700);
  Duel.afterAct(true);
};
// clima e hora do lugar dão +300 de ATK a um tipo de monstro (vale para os dois lados, não é vantagem elemental)
function wxCalc() {
  try {
    const h = Clima.hour(), k = Clima.kind, night = h >= 19 || h < 5, r = {}, msg = [];
    const out = World.map && Clima.outdoor(World.map);
    if (out && (k === 'rain' || k === 'storm')) { ['Aqua', 'Peixe', 'Serpente Marinha'].forEach(t => r[t] = 300); msg.push('🌧 Chuva: Aqua, Peixe e Serpente Marinha +300 ATK'); }
    else if (out && k === 'clear' && h >= 10 && h < 16) { r['Piro'] = 300; r['Planta'] = 300; msg.push('☀️ Sol forte: Piro e Planta +300 ATK'); }
    if (night) { ['Fada', 'Besta Alada', 'Inseto'].forEach(t => r[t] = (r[t] || 0) + 300); msg.push('🌙 Noite: Fada, Besta Alada e Inseto +300 ATK'); }
    return msg.length ? { r, msg: msg.join(' · ') } : null;
  } catch (e) { return null; }
}


// ---------- duelo do Portão (abertura da história): Tomás pega leve no começo e depois mostra a força ----------
const TOMAS = { id: 'guarda_tomas', name: 'Guarda Tomás', skill: 0.95, style: 'agro', tier: 5, scripted: true };
function deckTomas() {
  const d = [];
  const add = (id, n) => { for (let i = 0; i < n; i++) d.push(id); };
  add('lobo', 2); add('cavaleiro', 2); add('dragao', 2); add('fenix', 2); add('salamandra', 2); add('hidra', 1); add('guardiao', 1); add('tita', 1);
  add('gato', 2); add('urso', 2); add('sereia', 1); add('golem', 1);
  add('vassoura', 2); add('tonico', 2); add('faisca', 2); add('espelho', 1); add('lunar', 1); add('espinhos', 1); add('biblioteca', 1);
  return d.slice(0, 30);
}
Duel.startPortao = function (done) {
  Duel.mode = 'ai'; Duel.me = 0; Duel.npc = TOMAS; Duel.portao = done;
  const weak = autoDeck(starterCol());
  Duel.game = newGame([Game.name, TOMAS.name], 0, [weak, deckTomas()]);
  Duel.game.ask = [true, false];   // quem decide sobre armadilhas ao ser atacado
  Duel.diff = 0;
  Duel.ai = { idx: 1, skill: TOMAS.skill, style: 'agro', ctx: { skip: new Set(), err: 0, style: 'agro', smart: true, gentle: true }, lastTn: 0, turns: 0, gentleTurns: 2, seen: new Set() };
  Duel.game.p[1].lp += 0;
  Duel.opp = { id: null, name: TOMAS.name };
  Duel.view = viewFor(Duel.game, 0);
  openDuel(TOMAS.name);
  Duel.afterAct(true);
};

Duel.startHost = function (peer) {
  Duel.mode = 'host'; Duel.me = 0;
  Duel.game = newGame([Game.name, peer.name], Math.random() < 0.5 ? 0 : 1, [Save.deck, deckOk(peer.deck, null) ? peer.deck : null]);
  Duel.game.ask = [true, true];   // quem decide sobre armadilhas ao ser atacado
  Duel.opp = { id: peer.id, name: peer.name };
  Duel.view = viewFor(Duel.game, 0);
  openDuel(peer.name);
  Duel.pushState();
  clearInterval(Duel.hb);
  Duel.hb = setInterval(() => { if (Duel.mode === 'host') Duel.pushState(); }, 3000);
};

Duel.startGuest = function (peerId, peerName, view) {
  Duel.mode = 'guest'; Duel.me = 1; Duel.game = null;
  Duel.opp = { id: peerId, name: peerName };
  Duel.view = view; Duel.aid = 0;
  openDuel(peerName);
};

Duel.pushState = function () {
  if (Duel.mode !== 'host' || !Duel.game) return;
  Net.send(Duel.opp.id, 'state', { view: viewFor(Duel.game, 1) });
};

Duel.onState = function (view) {
  if (Duel.mode !== 'guest') return;
  Duel.view = view; Duel.render();
};

// ação vinda do convidado
Duel.onRemoteAct = function (d) {
  if (Duel.mode !== 'host' || !Duel.game) return;
  if (d.aid <= (Duel.lastAid || 0)) { Duel.pushState(); return; }
  Duel.lastAid = d.aid;
  const r = act(Duel.game, 1, d.a);
  if (r.err) { Net.send(Duel.opp.id, 'err', { m: r.err }); }
  Duel.afterAct();
};

Duel.onRemoteQuit = function () {
  if (!Duel.game || Duel.game.winner != null) return;
  endGame(Duel.game, 0, Duel.opp.name + ' desistiu do duelo.');
  Duel.afterAct();
};

// ---------- envio de ações ----------
Duel.send = function (a) {
  if (Duel.mode === 'guest') {
    const aid = ++Duel.aid;
    Net.send(Duel.opp.id, 'act', { a, aid });
    setTimeout(() => Net.send(Duel.opp.id, 'act', { a, aid }), 900);
    return;
  }
  const r = act(Duel.game, Duel.me, a);
  if (r.err) { toast(r.err); return; }
  Duel.afterAct();
};

Duel.afterAct = function (first) {
  const G = Duel.game;
  Duel.view = viewFor(G, Duel.me);
  if (Duel.mode === 'host') Duel.pushState();
  Duel.render();
  if (Duel.mode === 'ai' && G.winner == null && G.turn === Duel.ai.idx) Duel.aiSchedule(first ? 1500 : 1000);
};

Duel.aiSchedule = function (ms) {
  later(ms, () => {
    const G = Duel.game, A = Duel.ai;
    if (!G || G.winner != null || G.turn !== A.idx || G.pend) return;
    // Mestre: a IA compra uma carta extra no início de cada turno dela
    if (Duel.diff >= 2 && A.lastTn !== G.tn) { A.lastTn = G.tn; const P = G.p[A.idx]; if (P.deck.length && P.hand.length < 7) P.hand.push(P.deck.pop()); }
    if (A.gentleTurns && !A.seen.has(G.tn)) {
      A.seen.add(G.tn); A.turns++;
      if (A.turns > A.gentleTurns && A.ctx.gentle) {
        A.ctx.gentle = false; A.gentleTurns = 0;
        Duel.banner('😠 Tomás ficou sério!<br><small>Agora é pra valer</small>', 1900); sfx('crit');
      }
    }
    let a = aiNext(G, A.idx, A.skill, A.ctx) || { t: 'end' };
    const r = act(G, A.idx, a);
    if (r.err) {
      A.ctx.err++;
      if (a.t === 'attack') A.ctx.skip.add(a.s);
      if (A.ctx.err > 4 || a.t !== 'attack') { act(G, A.idx, { t: 'end' }); a = { t: 'end' }; }
    }
    if (a.t === 'end') { A.ctx = { skip: new Set(), err: 0, style: A.style, smart: Duel.diff >= 1 || !!Duel.portao, gentle: A.ctx.gentle }; }
    Duel.afterAct();
  });
};

Duel.quit = function () {
  const V = Duel.view;
  if (!V) return;
  if (V.winner != null) { Duel.close(); return; }
  World.locked = false;
  const box = document.getElementById('dlg');
  box.innerHTML = '';
  box.append(h('div', 'dtitle', 'Desistir?'), h('div', 'dtext', 'Você perde o duelo e volta para o dormitório.'));
  const row = h('div', 'dbtn');
  const y = h('button', 'btn red', 'Desistir'), n = h('button', 'btn alt', 'Continuar');
  y.onclick = () => {
    box.classList.add('hidden');
    if (Duel.mode === 'host') { endGame(Duel.game, 1, Game.name + ' desistiu.'); Duel.pushState(); }
    else if (Duel.mode === 'guest') Net.send(Duel.opp.id, 'quit', {});
    Duel.close();
  };
  n.onclick = () => box.classList.add('hidden');
  row.append(y, n); box.append(row); box.classList.remove('hidden');
};

Duel.close = function () {
  const pt = Duel.portao, pw = Duel.view && Duel.view.winner === Duel.me; Duel.portao = null;
  Duel.token++;
  clearInterval(Duel.hb);
  Duel.mode = null; Duel.game = null; Duel.view = null;
  Net.set({ st: 'walk' });
  Music.play('camp');
  showScreen('world');
  World.locked = false;
  World.resume();
  if (pt) setTimeout(() => pt(pw), 250);
};

// ---------- interação ----------
Duel.clear = function () { Duel.ui = { sel: null, mode: null, data: null, hint: '' }; };

Duel.onHand = function (i) {
  sfx('click');
  Duel.ui = { sel: { k: 'hand', i }, mode: null, data: null, hint: '' };
  Duel.render();
};

Duel.onSlot = function (side, i) {
  const V = Duel.view; if (!V) return;
  const u = Duel.ui, mine = V.turn === Duel.me && V.winner == null;
  const m = V.p[side === 'me' ? Duel.me : 1 - Duel.me].field[i];
  if (mine && u.mode === 'atk' && side === 'opp' && m) { const s = u.data.s; Duel.clear(); Duel.send({ t: 'attack', s, tg: i }); return; }
  if (mine && u.mode === 'kill' && side === 'opp' && m) { const h0 = u.data.h; Duel.clear(); Duel.send({ t: 'spell', h: h0, tg: i }); return; }
  if (mine && u.mode === 'buff' && side === 'me' && m) { const h0 = u.data.h; Duel.clear(); Duel.send({ t: 'spell', h: h0, tg: i }); return; }
  if (mine && u.mode === 'trib' && side === 'me' && m) {
    const tr = u.data.tr, k = tr.indexOf(i);
    if (k >= 0) tr.splice(k, 1); else tr.push(i);
    if (tr.length === u.data.need) { const d = u.data; Duel.clear(); Duel.send({ t: 'summon', h: d.h, tr: d.tr, def: d.def }); return; }
    Duel.render(); return;
  }
  sfx('click');
  if (m) Duel.ui = { sel: { k: 'field', side, i }, mode: null, data: null, hint: '' };
  else Duel.clear();
  Duel.render();
};

function canAtkNow(V, m) { return V.turn === Duel.me && V.winner == null && m && m.pos === 'A' && !m.fresh && !m.att && V.tn > 1; }

// ajusta a arena para que os círculos mágicos fiquem sob os monstros do meio
function fitArena() {
  return; // palco lateral: fundo próprio (Stage)
  const f = Duel.$.field, a = Duel.slots.opp[1], b = Duel.slots.me[1]; if (!f || !a || !b) return;
  const fr = f.getBoundingClientRect(); if (!fr.height) return;
  const zy = el => { const r = el.querySelector('.zone').getBoundingClientRect(); return r.top + r.height / 2 - fr.top; };
  const y1 = zy(a), y2 = zy(b), H = (y2 - y1) / 0.273, W = H * 0.75;
  f.style.backgroundSize = '100% 100%, ' + W + 'px ' + H + 'px';
  f.style.backgroundPosition = '0 0, ' + (fr.width / 2 - 0.49 * W) + 'px ' + (y1 - 0.384 * H) + 'px';
}
addEventListener('resize', () => { if (Duel.built) fitArena(); });

// ---------- renderização ----------
Duel.render = function () {
  const V = Duel.view, $ = Duel.$; if (!V) return;
  const me = Duel.me, op = 1 - me, P = V.p[me], O = V.p[op];
  const mine = V.turn === me && V.winner == null;

  $['opp-name'].textContent = V.names[op];
  $['me-name'].textContent = V.names[me];
  [['opp', O], ['me', P]].forEach(([k, p]) => {
    $[k + '-lp'].textContent = p.lp;
    $[k + '-lpf'].style.width = Math.min(100, p.lp / LP0 * 100) + '%';
    $[k + '-deck'].textContent = '📚 ' + p.deckN;
  });
  $['opp-hand'].innerHTML = O.hand.map(() => '<i class="back"></i>').join('');
  $['opp-gy'].textContent = 'GY ' + O.gy.length; $['me-gy'].textContent = 'GY ' + P.gy.length;
  Duel.renderTraps('opp', O.trap); Duel.renderTraps('me', P.trap);

  Stage.keep(); Stage.snap(V); Stage.sync(V);
  Duel.slots.opp.forEach((s, i) => Duel.updateSlot('opp', i, O.field[i]));
  Duel.slots.me.forEach((s, i) => Duel.updateSlot('me', i, P.field[i]));
  fitArena();
  Stage.fz('opp', O.trap); Stage.fz('me', P.trap);
  if (Stage.W !== Duel.$.field.clientWidth || Stage.H !== Duel.$.field.clientHeight) Stage.resize();

  const hnd = $.hand; hnd.innerHTML = '';
  P.hand.forEach((id, i) => {
    const c = mkCard(id, { small: true });
    if (Duel.ui.sel && Duel.ui.sel.k === 'hand' && Duel.ui.sel.i === i) c.classList.add('sel');
    c.onclick = () => Duel.onHand(i);
    hnd.append(c);
  });

  $.turnlbl.textContent = V.winner != null ? 'FIM' : (mine ? 'SEU TURNO' : 'TURNO DE ' + V.names[V.turn].toUpperCase()) + ' · T' + V.tn + (V.campo ? ' · ' + CARDS[V.campo.id].nome : '');
  $.turnlbl.className = mine ? 'me' : '';
  $.logline.textContent = V.log.length ? V.log[V.log.length - 1] : '';
  $['btn-end'].disabled = !mine;
  { const mp = V.p[Duel.me], sk = SKILLS[mp.sk]; $['btn-skill'].classList.toggle('hidden', !sk);
    if (sk) { $['btn-skill'].textContent = mp.skUsed ? 'Habilidade usada' : sk.nome; $['btn-skill'].disabled = !mine || !!mp.skUsed; $['btn-skill'].title = sk.desc; } }
  $['duel'].classList.toggle('myturn', mine);

  Duel.renderDock();

  if (Duel.lastSeq >= 0 && V.seq > Duel.lastSeq) { Duel.playEvents(V); Tut.events(V); }
  Duel.lastSeq = V.seq;
  Duel.askTrap(V);
  Tut.check(V);

  if (V.winner != null && $.result.classList.contains('hidden')) {
    const win = V.winner === me;
    later(1500, () => {
      $['res-title'].textContent = win ? 'VENCEU!' : 'PERDEU';
      $['res-title'].className = win ? 'win' : 'lose';
      let extra = '';
      if (!Duel.rewarded) {
        Duel.rewarded = true;
        let coins = win ? 40 : 10;
        if (Duel.portao) { coins = 0; extra = win ? ' Você derrubou o guarda!' : ' Você lutou até o fim.'; }
        else if (Duel.mode === 'ai' && Duel.npc) {
          const first = !Save.won[Duel.npc.id];
          coins = win ? Math.round((Math.round(30 + Duel.npc.skill * 50) + (first ? 80 : 0)) * DIFFS[Duel.diff || 0].coin * (1 + ((Duel.npc.tier || 1) - 1) * 0.25)) : 10;
          Life.afterDuel(Duel.npc.id, win, Duel.view && Duel.view.p && Duel.view.p[0].lp, Duel.npc.tier || 1);
          if (win) {
            Save.win(Duel.npc.id);
            extra = ' ' + (Duel.npc.win || '') + (first && LEADERS.includes(Duel.npc.id) ? ' Prova de promoção vencida! ' + Life.promoStatus() : '');
          }
        }
        if (coins) { Save.addCoins(coins); extra += ' +' + coins + ' moedas.'; }
      }
      $['res-text'].textContent = (V.why || '') + extra;
      $.result.classList.remove('hidden');
      sfx(win ? 'win' : 'lose');
    });
  }
};

Duel.updateSlot = function (side, i, m) {
  const V = Duel.view, u = Duel.ui, s = Duel.slots[side][i];
  let cls = 'slot';
  if (m) cls += ' occ' + (m.pos === 'D' ? ' def' : '');
  const sel = side === 'me' && u.sel && u.sel.k === 'field' && u.sel.side === 'me' && u.sel.i === i;
  const osel = side === 'opp' && u.sel && u.sel.k === 'field' && u.sel.side === 'opp' && u.sel.i === i;
  const tgt = m && ((u.mode === 'atk' || u.mode === 'kill') && side === 'opp' || (u.mode === 'trib' || u.mode === 'buff') && side === 'me');
  const picked = m && u.mode === 'trib' && side === 'me' && u.data.tr.includes(i);
  const ready = side === 'me' && canAtkNow(V, m) && !u.mode;
  if (sel || osel) cls += ' sel';
  if (tgt) cls += ' tgt';
  if (picked) cls += ' picked';
  if (ready) cls += ' ready';
  const key = cls + '|' + (m ? m.id + m.pos + (m.bonus || 0) + (m.eq ? m.eq.atk + '/' + m.eq.def : '') + '|' + eatk(m) + '/' + edef(m) : '');   // os valores finais entram na chave: carta de campo e clima também redesenham
  if (s.dataset.k === key) return;
  s.dataset.k = key;
  s.className = cls;
  const wrap = s.querySelector('.cardwrap'), holo = s.querySelector('.holo'), beam = s.querySelector('.beam');
  wrap.innerHTML = '';
  if (m) {
    const c = CARDS[m.id];
    wrap.append(mkCard(m.id, { m }));
    s.style.setProperty('--glow', ELEM[c.el].glow);
    const hi = holo.querySelector('img');
    if (hi.dataset.id !== m.id) { hi.dataset.id = m.id; hi.src = artSrc(m.id); }
    holo.style.display = ''; beam.style.display = '';
    holo.classList.toggle('def', m.pos === 'D'); holo.classList.toggle('fly', Stage.flies(m.id));
    const est = Stage.estado(m), antes = holo.dataset.est || 'normal'; holo.dataset.est = est; s.dataset.last = est;
    if (!Anim.sync(holo, m.id, est)) { Anim.stop(holo); const sp = holo.querySelector('.spr'); if (sp) sp.remove(); hi.style.display = ''; delete holo.dataset.aid; }
    if (est !== antes && s.dataset.vis) Stage.transforma(side, i, est); s.dataset.vis = '1';
    s.querySelector('.stat').innerHTML = '<b class="a' + (eatk(m) > c.atk ? ' up' : '') + '">' + eatk(m) + '</b>/<i>' + edef(m) + '</i>' + (m.pos === 'D' ? '<u>DEF</u>' : '');
  } else {
    holo.style.display = 'none'; beam.style.display = 'none'; s.querySelector('.stat').innerHTML = ''; holo.dataset.est = 'normal'; s.dataset.vis = ''; Anim.stop(holo); delete holo.dataset.aid;
    holo.classList.remove('appear', 'lunge-up', 'lunge-down', 'dissolve');
  }
};

Duel.renderDock = function () {
  const V = Duel.view, u = Duel.ui, d = Duel.$.dock;
  d.innerHTML = '';
  const info = h('div', 'dinfo'), btns = h('div', 'dbtns');
  d.append(info, btns);
  const me = Duel.me, mine = V.turn === me && V.winner == null;
  const btn = (label, fn, cls) => { const b = h('button', 'btn sm ' + (cls || ''), label); b.onclick = () => { sfx('click'); fn(); }; btns.append(b); return b; };

  if (u.mode) {
    info.innerHTML = `<div class="dt">${u.hint}</div>`;
    btn('Cancelar', () => { Duel.clear(); Duel.render(); }, 'alt');
    return;
  }
  if (!u.sel) {
    info.innerHTML = V.winner != null ? '<div class="dt">Duelo encerrado</div>'
      : mine ? ''
        : `<div class="dd">Aguardando ${V.names[V.turn]}...</div>`;
    return;
  }
  const P = V.p[me];
  if (u.sel.k === 'trap') {
    const t = P.trap[u.sel.i];
    if (!t || t.hidden) { Duel.clear(); return; }
    info.innerHTML = cardInfoHTML(CARDS[t.id]) + '<div class="dm">Ativa sozinha quando o oponente atacar.</div>';
    return;
  }
  if (u.sel.k === 'hand') {
    const id = P.hand[u.sel.i];
    if (!id) { Duel.clear(); return; }
    const c = CARDS[id];
    info.innerHTML = cardInfoHTML(c);
    if (!mine) return;
    if (c.type === 'M') {
      const need = needTrib(c), have = P.field.filter(Boolean).length;
      if (V.summoned) { info.innerHTML += '<div class="warn">Você já invocou neste turno.</div>'; return; }
      if (have < need) { info.innerHTML += `<div class="warn">Precisa de ${need} monstro(s) seu(s) para sacrificar.</div>`; return; }
      if (need === 0 && have >= 3) { info.innerHTML += '<div class="warn">Campo cheio.</div>'; return; }
      const go = def => {
        const h0 = u.sel.i;
        if (need === 0) { Duel.clear(); Duel.send({ t: 'summon', h: h0, tr: [], def }); }
        else { Duel.ui = { sel: null, mode: 'trib', data: { h: h0, def, tr: [], need }, hint: `Toque em ${need} monstro(s) seu(s) para sacrificar` }; Duel.render(); }
      };
      btn('Invocar ATK', () => go(false));
      btn('Invocar DEF', () => go(true), 'alt');
    } else if (c.type === 'T') {
      if (P.trap.every(Boolean)) { info.innerHTML += '<div class="warn">As 3 zonas de armadilha estão cheias.</div>'; return; }
      btn('Colocar', () => { const h0 = u.sel.i; Duel.clear(); Duel.send({ t: 'set', h: h0 }); });
    } else {
      btn('Usar', () => {
        const h0 = u.sel.i;
        if (c.alvo === 'own') {
          if (!P.field.some(Boolean)) { toast('Você não tem monstros.'); return; }
          Duel.ui = { sel: null, mode: 'buff', data: { h: h0 }, hint: 'Toque no monstro seu que receberá o bônus' }; Duel.render();
        } else if (c.alvo === 'opp') {
          if (!V.p[1 - me].field.some(Boolean)) { toast('O oponente não tem monstros.'); return; }
          Duel.ui = { sel: null, mode: 'kill', data: { h: h0 }, hint: 'Toque no monstro inimigo que será destruído' }; Duel.render();
        } else { Duel.clear(); Duel.send({ t: 'spell', h: h0 }); }
      });
    }
    return;
  }
  // carta em campo
  const side = u.sel.side, p = V.p[side === 'me' ? me : 1 - me], m = p.field[u.sel.i];
  if (!m) { Duel.clear(); return; }
  info.innerHTML = cardInfoHTML(CARDS[m.id], m) + `<div class="dm">${m.pos === 'A' ? 'Posição de ataque' : 'Posição de defesa'}</div>`;
  if (side !== 'me' || !mine) return;
  const i = u.sel.i;
  if (canAtkNow(V, m)) {
    btn('Atacar', () => {
      if (!V.p[1 - me].field.some(Boolean)) { Duel.clear(); Duel.send({ t: 'attack', s: i, tg: null }); }
      else { Duel.ui = { sel: null, mode: 'atk', data: { s: i }, hint: 'Toque no monstro inimigo que será atacado' }; Duel.render(); }
    });
  } else if (V.tn === 1) info.innerHTML += '<div class="warn">Ninguém ataca no primeiro turno.</div>';
  else if (m.fresh) info.innerHTML += '<div class="warn">Recém-invocado: ainda não age.</div>';
  if (!m.fresh && !m.att) btn(m.pos === 'A' ? 'Defesa' : 'Ataque', () => { Duel.clear(); Duel.send({ t: 'pos', s: i }); }, 'alt');
};

// ---------- armadilhas e cemitério ----------
Duel.renderTraps = function (side, traps) {
  const box = Duel.$[side + '-tz'];
  const key = traps.map(t => t ? (t.id || 'x') : '-').join(',') + (Duel.ui.sel && Duel.ui.sel.k === 'trap' ? Duel.ui.sel.i : '');
  if (box.dataset.k === key + side) return;
  box.dataset.k = key + side; box.innerHTML = '';
  traps.forEach((t, i) => {
    const c = h('div', 'tc' + (t ? ' on' : ''));
    if (t && t.id && side === 'me') {
      const im = artImg(t.id); c.append(im);
      if (Duel.ui.sel && Duel.ui.sel.k === 'trap' && Duel.ui.sel.i === i) c.classList.add('sel');
      c.onclick = () => { sfx('click'); Duel.ui = { sel: { k: 'trap', i }, mode: null, data: null, hint: '' }; Duel.render(); };
    }
    box.append(c);
  });
};

Duel.showGY = function (who) {
  const V = Duel.view; if (!V) return;
  const gy = V.p[who].gy, $ = Duel.$;
  $['gy-title'].textContent = 'Cemitério de ' + V.names[who] + ' (' + gy.length + ')';
  const list = $['gy-list']; list.innerHTML = '';
  if (!gy.length) list.append(h('div', 'dd', 'Vazio por enquanto.'));
  gy.slice().reverse().forEach(id => { const c = mkCard(id, { small: true }); c.onclick = () => toast(CARDS[id].nome + ': ' + CARDS[id].desc); list.append(c); });
  $.gyview.classList.remove('hidden'); sfx('click');
};

// ---------- efeitos ----------
Duel.banner = function (html, ms) {
  const b = Duel.$.banner;
  b.innerHTML = html; b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  later(ms || 1200, () => b.classList.add('hidden'));
};

function strike(side, i, tgSide, tg) {
  const s = Duel.slots[side][i]; if (!s) return;
  const el = s.querySelector('.holo'), a = s.getBoundingClientRect();
  let dx = 0, dy = 0;
  const ts = tg != null ? Duel.slots[tgSide][tg] : null;
  if (ts) { const b = ts.getBoundingClientRect(); dx = b.left - a.left; dy = b.top - a.top + (side === 'me' ? 22 : -22); }
  else { const f = Duel.$.field.getBoundingClientRect(); dx = 0; dy = (side === 'me' ? f.top + 10 : f.bottom - 30) - a.top; }
  el.style.setProperty('--dx', dx + 'px'); el.style.setProperty('--dy', dy + 'px');
  s.style.zIndex = 30;
  el.classList.remove('appear', 'strike'); void el.offsetWidth; el.classList.add('strike');
  setTimeout(() => { el.classList.remove('strike'); s.style.zIndex = ''; }, 900);
}

function holoFx(side, i, cls) {
  const s = Duel.slots[side][i]; if (!s) return;
  const el = s.querySelector('.holo');
  el.classList.remove('appear', 'lunge-up', 'lunge-down');
  void el.offsetWidth; el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 800);
}

function ghost(side, i, id, pos, delay) {
  const s = Duel.slots[side][i]; if (!s || !id) return;
  if (Anim.has(id)) {
    s.style.setProperty('--glow', ELEM[CARDS[id].el].glow);
    Anim.morte(side, i, id, s.dataset.last, delay);
    const flash = h('div', 'flash'); s.append(flash); setTimeout(() => flash.remove(), delay + 1000);
    return;
  }
  const g = h('div', 'holo ghost' + (pos === 'D' ? ' def' : ''), '<img alt="" draggable="false">');
  g.querySelector('img').src = artSrc(id);
  s.style.setProperty('--glow', ELEM[CARDS[id].el].glow);
  s.append(g);
  setTimeout(() => g.classList.add('dissolve'), delay + 250);
  setTimeout(() => g.remove(), delay + 1000);
  const flash = h('div', 'flash'); s.append(flash); setTimeout(() => flash.remove(), delay + 1000);
}

function floatTxt(side, txt, col) {
  const w = Duel.$[side + '-lpw']; if (!w) return;
  const f = h('div', 'float', txt); f.style.color = col;
  w.append(f); setTimeout(() => f.remove(), 1200);
}

function slash(side, i) {
  const s = Duel.slots[side][i]; if (!s) return;
  const el = h('div', 'slash'); s.append(el); setTimeout(() => el.remove(), 500);
}
function lpFx(side, cls) {
  const w = Duel.$[side + '-lpw']; if (!w) return;
  w.classList.remove('hurt', 'healed'); void w.offsetWidth; w.classList.add(cls);
  setTimeout(() => w.classList.remove(cls), 700);
}
function popChip(side, i) {
  const c = Duel.$[side + '-tz'].children[i]; if (!c) return;
  c.classList.add('pop'); setTimeout(() => c.classList.remove('pop'), 600);
}

Duel.playEvents = function (V) {
  const side = p => p === Duel.me ? 'me' : 'opp';
  let t = 0;
  (V.ev || []).forEach(e => {
    const sd = side(e.p);
    switch (e.k) {
      case 'summon': { const hl = Duel.slots[sd][e.s] && Duel.slots[sd][e.s].querySelector('.holo'); if (hl) { hl.style.visibility = 'hidden'; setTimeout(() => { hl.style.visibility = ''; }, t + (Stage.hasAnim && Stage.hasAnim(sd) ? 720 : 400) + 60); } }
        later(t, () => { const f0 = V.p[e.p].field[e.s]; if (f0 && Stage.slam) Stage.slam(sd, e.s, f0.id); }); t += (Stage.hasAnim && Stage.hasAnim(sd) ? 720 : 400); later(t, () => { const f = V.p[e.p].field[e.s]; if (f && CARDS[f.id].inv && Anim.do(sd, e.s, 'invocar', { ms: 105 })) { /* animação própria de invocação */ } else holoFx(sd, e.s, 'appear'); sfx('summon'); if (f) Stage.summon(sd, e.s, f.id); }); t += 350; break;
      case 'atk': {
        const tgSide = sd === 'me' ? 'opp' : 'me';
        const aid = Stage.idOf(V, e);
        later(t, () => { if (aid) Stage.attack(sd, e.s, tgSide, e.tg, aid); else strike(sd, e.s, tgSide, e.tg); sfx('atk'); });
        if (e.tg != null && !e.blocked) later(t + (aid ? Stage.hitDur(aid) : 330), () => slash(tgSide, e.tg));
        t += aid ? Stage.totDur(aid) : 650; break;
      }
      case 'destroy': later(t, () => { sfx('destroy'); Stage.cheer(); }); ghost(sd, e.s, e.id, e.pos, t); t += 250; break;
      case 'dmg': later(t, () => {
        floatTxt(sd, '-' + e.n, '#ff5d73'); lpFx(sd, 'hurt');
        const d = Duel.$.duel, big = e.n >= 1500;
        d.classList.add(big ? 'bigshake' : 'shake'); setTimeout(() => d.classList.remove('shake', 'bigshake'), big ? 500 : 300);
        sfx(big ? 'crit' : 'hit'); if (big) Stage.cheer();
      }); t += 150; break;
      case 'heal': later(t, () => { floatTxt(sd, '+' + e.n, '#7dff9a'); lpFx(sd, 'healed'); sfx('heal'); }); t += 150; break;
      case 'spell': later(t, () => { if (Stage.act) Stage.act(sd, 1, 45); Duel.banner('<img class="bi" src="' + artSrc(e.id) + '" alt=""><br>' + CARDS[e.id].nome, 1000); sfx(CARDS[e.id].fx === 'revive' ? 'revive' : CARDS[e.id].fx === 'heal' ? 'heal' : CARDS[e.id].el === 'sombra' ? 'spelldark' : 'spell'); Stage.spell(sd, e.id); }); t += 900; break;
      case 'set': later(t, () => { popChip(sd, e.s); sfx('set'); }); t += 200; break;
      case 'trap': later(t, () => {
        if (Stage.act) Stage.act(sd, 1, 45);
        popChip(sd, e.s);
        Duel.banner('<small>ARMADILHA!</small><br><img class="bi" src="' + artSrc(e.id) + '" alt=""><br>' + CARDS[e.id].nome, 1100);
        Duel.$.duel.classList.add('trapflash'); setTimeout(() => Duel.$.duel.classList.remove('trapflash'), 600);
        sfx('trap'); Stage.trap(sd, e.s, e.id);
      }); t += 1000; break;
      case 'draw': if (e.p === Duel.me) later(t, () => sfx('draw')); t += 60; break;
      case 'turn': if (V.tn > 1) later(Math.max(0, t), () => Duel.banner(e.p === Duel.me ? 'SEU TURNO' : 'TURNO DE ' + V.names[e.p].toUpperCase(), 900)); break;
    }
  });
};


// ---------- pergunta de armadilha: o oponente declarou um ataque e você tem armadilhas viradas ----------
Duel.askTrap = function (V) {
  let el = document.getElementById('trapask');
  const P = V.pend;
  if (!P || P.who !== Duel.me || V.winner != null) { if (el) el.remove(); return; }
  const key = V.seq + ':' + P.s;
  if (el && el.dataset.k === key) return;
  if (el) el.remove();
  const att = V.p[P.att].field[P.s]; if (!att) return;
  const C = CARDS[att.id];
  el = document.createElement('div'); el.id = 'trapask'; el.dataset.k = key;
  const mine = V.p[Duel.me].trap;
  const btns = mine.map((t, z) => t && t.id ? `<button class="tbtn" data-z="${z}">⚡ ${CARDS[t.id].nome}</button>` : '').join('');
  el.innerHTML = `<div class="tt">⚔️ ${C.nome} vai atacar!</div><div class="tb">ATK ${eatk(att)}${P.tg == null ? ' · ataque direto' : ''}. Quer ativar uma armadilha?</div>${btns}<button class="tbtn alt" data-z="">Deixar passar</button>`;
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    sfx('click'); el.remove();
    Duel.send({ t: 'trapans', z: b.dataset.z === '' ? null : +b.dataset.z });
  };
  document.getElementById('duel').append(el);
};
