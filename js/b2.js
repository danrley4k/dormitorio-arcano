'use strict';

/* ===== engine.js ===== */
'use strict';
// ---------- Regras do duelo (puro, sem DOM) ----------
const LP0 = 4000;
// Habilidades do duelista: uma, uma vez por duelo. 'rank' é o uniforme necessário.
const SKILLS = {
  respiro:  { rank: 0, nome: 'Respiro',        desc: 'Recupera 800 pontos de vida.' },
  palpite:  { rank: 1, nome: 'Palpite',        desc: 'Compra 1 carta.' },
  chance:   { rank: 2, nome: 'Segunda Chance', desc: 'Devolve à mão a última carta do seu cemitério.' },
  reforco:  { rank: 3, nome: 'Reforço',        desc: 'Todos os seus monstros ganham +200 de ataque.' },
};

let WXB = null;   // bônus de clima/hora por tipo de monstro (só em duelo contra a IA)
function wxb(id) { return WXB && typeof Duel !== 'undefined' && Duel.mode === 'ai' ? (WXB.r[RACA[id]] || 0) : 0; }
function eatk(m) { return CARDS[m.id].atk + wxb(m.id) + (m.bonus || 0) + (m.cb || 0) + (m.eq ? m.eq.atk : 0); }
function edef(m) { return CARDS[m.id].def + (m.cb || 0) + (m.eq ? m.eq.def : 0); }
function hasDbl(m) { return !!(CARDS[m.id].dbl || (m.eq && m.eq.g === 'dbl')); }
function hasPierce(m) { return !!(CARDS[m.id].pierce || (m.eq && m.eq.g === 'pierce')); }
// bônus de carta de campo: vale só para os monstros de quem a ativou, do elemento da carta
function refreshCampo(S) {
  S.p.forEach((p, i) => p.field.forEach(m => { if (m) m.cb = (S.campo && S.campo.who === i && CARDS[m.id].el === S.campo.el) ? S.campo.amt : 0; }));
}

function say(S, t) { S.log.push(t); if (S.log.length > 40) S.log.shift(); }

// decks[i]: lista de ids (deck do jogador), ou {el} / null = deck sorteado de NPC
function newGame(names, first, decks) {
  const S = {
    names,
    p: [0, 1].map(i => {
      const d = decks && Array.isArray(decks[i]) ? shuffle(decks[i].slice()) : buildDeck(decks && decks[i] && decks[i].el, decks && decks[i] && decks[i].tier);
      return { lp: LP0, deck: d, hand: [], field: [null, null, null], trap: [null, null, null], gy: [] };
    }),
    turn: first || 0, tn: 1, summoned: false, winner: null, why: '', seq: 0, ev: [], log: [],
  };
  S.p.forEach(p => {
    for (let i = 0; i < 5; i++) p.hand.push(p.deck.pop());
    const low = id => CARDS[id].type === 'M' && CARDS[id].lv <= 4;
    if (!p.hand.some(low)) {
      const k = p.deck.findIndex(low);
      if (k >= 0) { const t = p.deck.splice(k, 1)[0]; p.deck.unshift(p.hand[0]); p.hand[0] = t; }
    }
  });
  startTurn(S);
  return S;
}

function endGame(S, winner, why) {
  if (S.winner == null) { S.winner = winner; S.why = why || ''; say(S, why || ''); }
}
function drawCards(S, who, n) {
  const p = S.p[who];
  for (let i = 0; i < n; i++) {
    if (!p.deck.length) { endGame(S, 1 - who, S.names[who] + ' ficou sem cartas!'); return; }
    p.hand.push(p.deck.pop());
    S.ev.push({ k: 'draw', p: who });
  }
}
function hurt(S, who, n) {
  const p = S.p[who];
  p.lp = Math.max(0, p.lp - n);
  S.ev.push({ k: 'dmg', p: who, n });
  if (p.lp <= 0) endGame(S, 1 - who, S.names[who] + ' ficou sem pontos de vida!');
}
function heal(S, who, n) { S.p[who].lp += n; S.ev.push({ k: 'heal', p: who, n }); }
function destroy(S, who, slot, why) {
  const p = S.p[who]; const m = p.field[slot];
  if (!m) return;
  p.field[slot] = null; p.gy.push(m.id);
  S.ev.push({ k: 'destroy', p: who, s: slot, id: m.id, pos: m.pos, why });
  const mc = CARDS[m.id];
  if (mc.morte && why !== 'tributo' && S.winner == null) {
    say(S, `${mc.nome} deixou um efeito ao cair!`);
    if (mc.morte === 'draw') drawCards(S, who, mc.mamt || 1);
    else if (mc.morte === 'burn') hurt(S, 1 - who, mc.mamt);
    else if (mc.morte === 'heal') heal(S, who, mc.mamt);
  }
}
function startTurn(S) {
  const who = S.turn;
  S.summoned = false;
  S.p[who].field.forEach(m => { if (m) { m.fresh = false; m.att = false; m.na = 0; if (m.frozen) { m.att = true; m.frozen = false; } } });
  S.ev.push({ k: 'turn', p: who });
  say(S, `— Turno ${S.tn}: ${S.names[who]} —`);
  drawCards(S, who, 1);
}

// Executa uma ação. Retorna {ok:true} ou {err:'texto'}.
function act(S, who, a) {
  if (S.winner != null) return { err: 'O duelo acabou.' };
  if (a.t === 'trapans') {            // resposta de quem tem armadilha ao ataque declarado
    const P = S.pend;
    if (!P || P.who !== who) return { err: 'Nada a responder.' };
    S.pend = null;
    return act(S, P.att, a.z == null ? { ...P.a, notrap: true } : { ...P.a, trapz: a.z });
  }
  if (S.pend) return { err: 'Responda ao ataque primeiro.' };
  if (who !== S.turn) return { err: 'Não é o seu turno.' };
  const me = S.p[who], op = S.p[1 - who], nm = S.names[who];
  S.ev = [];
  switch (a.t) {
    case 'summon': {
      const id = me.hand[a.h]; const c = CARDS[id];
      if (!c || c.type !== 'M') return { err: 'Escolha um monstro.' };
      if (S.summoned) return { err: 'Você já invocou neste turno.' };
      const need = needTrib(c); const tr = [...new Set(a.tr || [])];
      if (tr.length !== need || tr.some(i => !me.field[i])) return { err: `Sacrifique ${need} monstro(s).` };
      if (me.field.filter(x => !x).length + need < 1) return { err: 'Sem espaço no campo.' };
      tr.forEach(i => destroy(S, who, i, 'tributo'));
      const slot = me.field.findIndex(x => !x);
      me.hand.splice(a.h, 1);
      me.field[slot] = { id, pos: a.def ? 'D' : 'A', fresh: true, att: false, na: 0, bonus: 0, cb: 0 };
      S.summoned = true;
      S.ev.push({ k: 'summon', p: who, s: slot });
      say(S, `${nm} invocou ${c.nome}${a.def ? ' em defesa' : ''}.`);
      break;
    }
    case 'set': {
      const id = me.hand[a.h]; const c = CARDS[id];
      if (!c || c.type !== 'T') return { err: 'Escolha uma armadilha.' };
      const z = me.trap.findIndex(x => !x);
      if (z < 0) return { err: 'As 3 zonas de armadilha estão cheias.' };
      me.hand.splice(a.h, 1); me.trap[z] = { id };
      S.ev.push({ k: 'set', p: who, s: z });
      say(S, `${nm} colocou uma carta virada.`);
      break;
    }
    case 'spell': {
      const id = me.hand[a.h]; const c = CARDS[id];
      if (!c || c.type !== 'S') return { err: 'Escolha uma magia.' };
      if (c.alvo === 'own' && !me.field[a.tg]) return { err: 'Escolha um monstro seu.' };
      if (c.alvo === 'opp' && !op.field[a.tg]) return { err: 'Escolha um monstro do oponente.' };
      if (c.maxlv && c.alvo === 'opp' && CARDS[op.field[a.tg].id].lv > c.maxlv) return { err: 'Só atinge monstros até o nível ' + c.maxlv + '.' };
      let rv = -1;
      if (c.fx === 'revive') {
        if (!me.field.some(x => !x)) return { err: 'Campo cheio.' };
        me.gy.forEach((g, k) => { if (CARDS[g].type === 'M' && (rv < 0 || CARDS[g].atk > CARDS[me.gy[rv]].atk)) rv = k; });
        if (rv < 0) return { err: 'Nenhum monstro no cemitério.' };
      }
      me.hand.splice(a.h, 1); me.gy.push(id);
      S.ev.push({ k: 'spell', p: who, id });
      say(S, `${nm} usou ${c.nome}.`);
      if (c.fx === 'heal') heal(S, who, c.amt);
      else if (c.fx === 'burn') hurt(S, 1 - who, c.amt);
      else if (c.fx === 'draw') drawCards(S, who, c.amt);
      else if (c.fx === 'buff') { me.field[a.tg].bonus = (me.field[a.tg].bonus || 0) + c.amt; S.ev.push({ k: 'buff', p: who, s: a.tg, n: c.amt }); }
      else if (c.fx === 'campo') { S.campo = { id, who, el: c.cel, amt: c.amt }; S.ev.push({ k: 'campo', p: who, id }); say(S, `${c.nome} cobre o campo de ${nm}.`); }
      else if (c.fx === 'equip') { { const t = me.field[a.tg], o = t.eq; t.eq = { atk: (o ? o.atk : 0) + c.amt, def: (o ? o.def : 0) + (c.amt2 || 0), g: c.grant || (o && o.g) || null }; } S.ev.push({ k: 'buff', p: who, s: a.tg, n: c.amt }); }   // reforços se somam (3 Presas Afiadas = +1500)
      else if (c.fx === 'kill') destroy(S, 1 - who, a.tg, 'magia');
      else if (c.fx === 'sleep') { op.field[a.tg].pos = 'D'; S.ev.push({ k: 'pos', p: 1 - who, s: a.tg }); }
      else if (c.fx === 'revive') {
        const rid = me.gy.splice(rv, 1)[0], slot = me.field.findIndex(x => !x);
        me.field[slot] = { id: rid, pos: 'A', fresh: true, att: false, na: 0, bonus: 0, cb: 0 };
        S.ev.push({ k: 'summon', p: who, s: slot });
        say(S, `${nm} reviveu ${CARDS[rid].nome}.`);
      }
      break;
    }
    case 'pos': {
      const m = me.field[a.s];
      if (!m) return { err: 'Escolha um monstro.' };
      if (m.fresh) return { err: 'Monstro recém-invocado não muda de posição.' };
      if (m.att) return { err: 'Esse monstro já agiu neste turno.' };
      m.pos = m.pos === 'A' ? 'D' : 'A'; m.att = true;
      S.ev.push({ k: 'pos', p: who, s: a.s });
      say(S, `${nm} mudou ${CARDS[m.id].nome} para ${m.pos === 'A' ? 'ataque' : 'defesa'}.`);
      break;
    }
    case 'attack': {
      if (S.tn === 1) return { err: 'Ninguém ataca no primeiro turno.' };
      const m = me.field[a.s];
      if (!m) return { err: 'Escolha um monstro.' };
      if (m.pos !== 'A') return { err: 'Só monstros em ataque podem atacar.' };
      if (m.fresh) return { err: 'Monstro recém-invocado não ataca.' };
      if (m.att) return { err: 'Esse monstro já atacou.' };
      const A = eatk(m); const cn = CARDS[m.id].nome;
      if (a.tg == null && op.field.some(x => x)) return { err: 'Há monstros defendendo.' };
      if (a.tg != null && !op.field[a.tg]) return { err: 'Escolha um alvo.' };
      // armadilha do oponente (a primeira zona preenchida) é ativada quando o ataque é declarado
      if (!a.notrap && a.trapz == null && S.ask && S.ask[1 - who] && op.trap.some(x => x)) {
        S.pend = { who: 1 - who, att: who, a: { t: 'attack', s: a.s, tg: a.tg == null ? null : a.tg }, s: a.s, tg: a.tg == null ? null : a.tg };
        say(S, `${cn} vai atacar! ${S.names[1 - who]} pode ativar uma armadilha.`);
        S.seq++;
        return { ok: true };
      }
      const ti = a.notrap ? -1 : (a.trapz != null ? a.trapz : op.trap.findIndex(x => x));
      if (ti >= 0 && op.trap[ti]) {
        const tid = op.trap[ti].id, tc = CARDS[tid];
        op.trap[ti] = null; op.gy.push(tid); m.att = true;
        S.ev.push({ k: 'atk', p: who, s: a.s, tg: a.tg == null ? null : a.tg, blocked: true });
        S.ev.push({ k: 'trap', p: 1 - who, s: ti, id: tid });
        say(S, `${S.names[1 - who]} ativou ${tc.nome}!`);
        if (tc.fx === 'destroy') { if (tc.maxlv && CARDS[m.id].lv > tc.maxlv) say(S, `${cn} é forte demais e resistiu ao ${tc.nome}, mas o ataque foi anulado.`); else destroy(S, who, a.s, 'armadilha'); }
        else if (tc.fx === 'thorns') hurt(S, who, tc.amt);
        else if (tc.fx === 'negate' && tc.amt) heal(S, 1 - who, tc.amt);
        else if (tc.fx === 'freeze') { m.frozen = true; say(S, `${cn} congelou e não ataca no próximo turno.`); }
        else if (tc.fx === 'reflect') hurt(S, who, Math.round(A / 2));
        else if (tc.fx === 'blanket') { if (!(tc.maxlv && CARDS[m.id].lv > tc.maxlv)) m.pos = 'D'; S.ev.push({ k: 'pos', p: who, s: a.s }); }
        break;
      }
      if (a.tg == null) {
        m.na = (m.na || 0) + 1; m.att = m.na >= (hasDbl(m) ? 2 : 1);
        S.ev.push({ k: 'atk', p: who, s: a.s, tg: null });
        say(S, `${cn} atacou direto!`);
        hurt(S, 1 - who, A);
      } else {
        const t = op.field[a.tg];
        m.na = (m.na || 0) + 1; m.att = m.na >= (hasDbl(m) ? 2 : 1);
        S.ev.push({ k: 'atk', p: who, s: a.s, tg: a.tg });
        say(S, `${cn} atacou ${CARDS[t.id].nome}.`);
        if (t.pos === 'A') {
          const T = eatk(t);
          if (A > T) { destroy(S, 1 - who, a.tg, 'batalha'); hurt(S, 1 - who, A - T); }
          else if (A === T) { destroy(S, 1 - who, a.tg, 'batalha'); destroy(S, who, a.s, 'batalha'); }
          else { destroy(S, who, a.s, 'batalha'); hurt(S, who, T - A); }
        } else {
          const D = edef(t);
          if (A > D) { destroy(S, 1 - who, a.tg, 'batalha'); if (hasPierce(m)) hurt(S, 1 - who, A - D); }
          else if (A < D) hurt(S, who, D - A);
        }
      }
      break;
    }
    case 'skill': {
      const sk = SKILLS[me.sk];
      if (!sk) return { err: 'Você não tem habilidade.' };
      if (me.skUsed) return { err: 'A habilidade só pode ser usada uma vez por duelo.' };
      if (me.sk === 'chance' && !me.gy.length) return { err: 'Seu cemitério está vazio.' };
      me.skUsed = true;
      say(S, `${nm} usou a habilidade ${sk.nome}!`);
      S.ev.push({ k: 'skill', p: who, id: me.sk });
      if (me.sk === 'respiro') heal(S, who, 800);
      else if (me.sk === 'palpite') drawCards(S, who, 1);
      else if (me.sk === 'chance') me.hand.push(me.gy.pop());
      else if (me.sk === 'reforco') me.field.forEach(m => { if (m) m.bonus = (m.bonus || 0) + 200; });
      break;
    }
    case 'end': {
      S.turn = 1 - S.turn; S.tn++;
      startTurn(S);
      break;
    }
    default: return { err: 'Ação desconhecida.' };
  }
  refreshCampo(S);
  S.seq++;
  return { ok: true };
}

// Visão filtrada para um jogador (esconde a mão do adversário e os baralhos)
function viewFor(S, idx) {
  const v = JSON.parse(JSON.stringify(S));
  v.p.forEach((p, i) => {
    p.deckN = p.deck.length; delete p.deck;
    if (i !== idx) { p.hand = p.hand.map(() => null); p.trap = p.trap.map(t => t ? { hidden: true } : null); }
  });
  return v;
}

// ---------- IA ----------
function canAttackM(S, m) { return m && m.pos === 'A' && !m.fresh && !m.att && S.tn > 1; }

function aiNext(S, who, skill, ctx) {
  const me = S.p[who], op = S.p[1 - who];
  const style = (ctx && ctx.style) || 'mix';   // agro | def | trap | mix
  const smart = !!(ctx && ctx.smart);
  const sure = () => Math.random() < (smart ? 0.6 + skill * 0.4 : 0.35 + skill * 0.65);
  const freeTrap = me.trap.some(x => !x);
  const trapIdx = () => me.hand.findIndex(id => CARDS[id].type === 'T');
  const opMons = op.field.map((m, i) => m ? { m, i } : null).filter(Boolean);
  const myMons = me.field.map((m, i) => m ? { m, i } : null).filter(Boolean);

  // 0) armadilhas: o estilo "trap" coloca assim que pode
  if (style === 'trap' && freeTrap && trapIdx() >= 0) return { t: 'set', h: trapIdx() };

  // 1) magias
  for (let h = 0; h < me.hand.length; h++) {
    const c = CARDS[me.hand[h]];
    if (c.type !== 'S') continue;
    if (ctx && ctx.gentle && (c.fx === 'kill' || c.fx === 'burn' || c.fx === 'sleep')) continue;   // pega leve com o novato
    if (c.fx === 'sleep' && opMons.length && myMons.some(x => canAttackM(S, x.m)) && Math.random() < 0.5 && sure()) {
      const best = opMons.filter(x => x.m.pos === 'A').sort((a, b) => eatk(b.m) - eatk(a.m))[0];
      if (best) return { t: 'spell', h, tg: best.i };
    }
    if (c.fx === 'revive' && me.field.some(x => !x) && sure()) {
      const gm = me.gy.filter(id => CARDS[id].type === 'M' && CARDS[id].atk >= 1500);
      if (gm.length) return { t: 'spell', h };
    }
    if (c.fx === 'heal' && me.lp <= 3000 && sure()) return { t: 'spell', h };
    if (c.fx === 'burn' && (op.lp <= c.amt || opMons.length === 0) && sure()) return { t: 'spell', h };
    if (c.fx === 'draw' && me.hand.length <= 5 && sure()) return { t: 'spell', h };
    if (c.fx === 'kill' && opMons.length) {
      const best = opMons.filter(x => !c.maxlv || CARDS[x.m.id].lv <= c.maxlv).sort((a, b) => eatk(b.m) - eatk(a.m))[0];
      if (best && eatk(best.m) >= (smart ? 1200 : 1700) && sure()) return { t: 'spell', h, tg: best.i };
    }
    if (c.fx === 'campo' && !(S.campo && S.campo.who === who && S.campo.id === c.id) && (myMons.some(x => CARDS[x.m.id].el === c.cel) || me.hand.some(id => CARDS[id].el === c.cel)) && sure()) return { t: 'spell', h };
    if (c.fx === 'equip' && myMons.length && sure()) {
      const best = myMons.sort((a, b) => eatk(b.m) - eatk(a.m))[0];
      if (!best.m.eq) return { t: 'spell', h, tg: best.i };
    }
    if (c.fx === 'buff' && myMons.length && sure()) {
      const best = myMons.sort((a, b) => eatk(b.m) - eatk(a.m))[0];
      return { t: 'spell', h, tg: best.i };
    }
  }

  // 2) invocação
  if (!S.summoned) {
    let best = null;
    me.hand.forEach((id, h) => {
      const c = CARDS[id]; if (c.type !== 'M') return;
      if (ctx && ctx.gentle && c.atk > 1500) return;   // guarda as cartas fortes na mão
      const need = needTrib(c);
      const mons = myMons.map(x => ({ i: x.i, v: eatk(x.m) })).sort((a, b) => a.v - b.v);
      if (mons.length < need || mons.length - need > 2) return;
      const trs = mons.slice(0, need);
      const lost = trs.reduce((s, x) => s + x.v, 0);
      if (need > 0 && c.atk - lost <= 300) return;
      const score = c.atk + (need ? 0 : 200);
      if (!best || score > best.score) best = { h, tr: trs.map(x => x.i), score, c };
    });
    if (best && Math.random() < 0.55 + skill * 0.45 + (style === 'agro' ? 0.2 : 0)) {
      const topOp = opMons.reduce((mx, x) => Math.max(mx, x.m.pos === 'A' ? eatk(x.m) : 0), 0);
      const danger = smart && me.lp <= 2500 && topOp > best.c.atk && best.c.def >= best.c.atk - 400;
      const defer = best.c.def > best.c.atk + 300 || (style === 'def' && best.c.def >= best.c.atk - 200) || danger;
      return { t: 'summon', h: best.h, tr: best.tr, def: defer };
    }
  }

  // 2b) armadilhas
  if (freeTrap && trapIdx() >= 0 && (style === 'def' || sure())) return { t: 'set', h: trapIdx() };

  // 3) ataques
  if (S.tn > 1) {
    // com armadilhas do rival à vista, a IA esperta ataca primeiro com o mais fraco (isca)
    const hasTrap = op.trap.some(x => x);
    const order = smart && hasTrap ? myMons.slice().sort((a, b) => eatk(a.m) - eatk(b.m)) : myMons;
    // golpe fatal: soma dos atacantes prontos >= vida do rival e sem defensores
    if (smart && !opMons.length && !(ctx && ctx.gentle)) {
      const rdy = myMons.filter(x => canAttackM(S, x.m) && !ctx.skip.has(x.i));
      if (rdy.length) return { t: 'attack', s: rdy[0].i, tg: null };
    }
    for (const { m, i } of order) {
      if (!canAttackM(S, m) || ctx.skip.has(i)) continue;
      if (!opMons.length) { if (ctx && ctx.gentle) { ctx.skip.add(i); continue; } return { t: 'attack', s: i, tg: null }; }
      const A = eatk(m);
      const good = opMons.filter(({ m: t }) => t.pos === 'A' ? (style === 'agro' ? A >= eatk(t) : A > eatk(t)) : A > edef(t))
                         .sort((a, b) => eatk(b.m) - eatk(a.m));
      if (good.length && sure()) return { t: 'attack', s: i, tg: good[0].i };
      if (!good.length && Math.random() > skill && Math.random() < (style === 'agro' ? 0.6 : style === 'def' ? 0.1 : 0.3)) {
        return { t: 'attack', s: i, tg: opMons[Math.floor(Math.random() * opMons.length)].i };
      }
      ctx.skip.add(i);
    }
  }
  return null; // fim do turno
}

;

/* ===== save.js ===== */
'use strict';
// ---------- Progresso salvo (neste navegador): vitórias, moedas, coleção e deck ----------
const LEADERS = ['ruby', 'sol', 'marina', 'flora'];
const PACK_COST = 120;
const DIFFS = [{ n: 'Normal', lp: 0, sk: 0, coin: 1 }, { n: 'Difícil', lp: 500, sk: 0.15, coin: 1.6 }, { n: 'Mestre', lp: 1500, sk: 0.3, coin: 2.6 }];
// ordem de progressão: cada dormitório só abre depois de vencer o líder do anterior
const GATES = { rubi: null, ambar: 'ruby', safira: 'sol', esmeralda: 'marina', arena: 'flora' };
// promoções: cada degrau exige vencer o líder, ter pontos de duelista (PD) e dias de campus
const DORM_IDX = { rubi: 0, ambar: 1, safira: 2, esmeralda: 3, arena: 4 };
const PROMO = [null,
  { leader: 'ruby',   lname: 'Ruby',        from: 'Rubi',      pd: 120, au: 4,  day: 3,  to: 'Âmbar (amarelo)' },
  { leader: 'sol',    lname: 'Prof. Sol',   from: 'Âmbar',     pd: 360, au: 8,  day: 7,  to: 'Safira (azul)' },
  { leader: 'marina', lname: 'Marina',      from: 'Safira',    pd: 720, au: 14,  day: 12, to: 'Esmeralda (verde)' },
  { leader: 'flora',  lname: 'Dona Flora',  from: 'Esmeralda', pd: 1200, au: 20, day: 18, to: 'da Arena (roxo)' }];
const RANK_NAME = ['Rubi (vermelho)', 'Âmbar (amarelo)', 'Safira (azul)', 'Esmeralda (verde)', 'da Arena (roxo)'];
function gateTxt(id) {
  const p = PROMO[DORM_IDX[id]]; if (!p) return 'Trancado';
  return 'Para entrar você precisa de promoção: passar na prova de ' + p.lname + ', ter ' + p.pd + ' PD, assistir a ' + p.au + ' aulas e chegar ao dia ' + p.day + ' (veja no celular)';
}
const Save = {
  won: {}, diff: 1, skill: 'respiro', coins: 300, col: {}, deck: [], seen: {},
  load() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem('dd-save') || '{}') || {}; } catch (e) { d = {}; }
    this.won = d.won || {};
    this.diff = d.diff === 0 || d.diff === 2 ? d.diff : 1;
    this.skill = SKILLS[d.skill] ? d.skill : 'respiro';
    this.coins = typeof d.coins === 'number' ? d.coins : 300;
    this.col = d.col && typeof d.col === 'object' ? d.col : starterCol();
    Object.keys(this.col).forEach(k => { if (!CARDS[k] || !(this.col[k] > 0)) delete this.col[k]; });
    this.seen = d.seen || {};
    this.life = d.life || null;
    this.pos = d.pos && typeof d.pos.map === 'string' ? d.pos : null;
    this.deck = Array.isArray(d.deck) && deckOk(d.deck, this.col) ? d.deck : autoDeck(this.col);
  },
  store() { try { localStorage.setItem('dd-save', JSON.stringify({ diff: this.diff, skill: this.skill, won: this.won, coins: this.coins, col: this.col, deck: this.deck, seen: this.seen, life: this.life, pos: this.pos })); } catch (e) {} },
  win(id) { this.won[id] = 1; this.store(); if (typeof World !== 'undefined') World.updateHud(); },
  count() { return LEADERS.filter(i => this.won[i]).length; },
  rank() { return this.life && this.life.rank > 0 ? this.life.rank : 0; },
  canEnter(id) { return id !== 'arena' || this.rank() >= DORM_IDX.arena; },  // só a Arena é trancada; os dormitórios ficam abertos
  arenaOpen() { return this.count() >= LEADERS.length; },
  skillOk() { const s = SKILLS[this.skill]; return s && this.rank() >= s.rank ? this.skill : 'respiro'; },
  nextSkill() { const ids = Object.keys(SKILLS).filter(k => SKILLS[k].rank <= this.rank()); this.skill = ids[(ids.indexOf(this.skillOk()) + 1) % ids.length]; this.store(); },
  addCoins(n) { this.coins = Math.max(0, this.coins + n); this.store(); },
  own(id) { return this.col[id] || 0; },
  inDeck(id) { return this.deck.filter(x => x === id).length; },
  deckValid() { return deckOk(this.deck, this.col); },
  addCard(id) { this.col[id] = (this.col[id] || 0) + 1; },
  buyPack() {
    if (this.coins < PACK_COST) return null;
    this.coins -= PACK_COST;
    const out = [rollCard(), rollCard(), rollCard(), rollCard('R')];
    const res = out.map(id => ({ id, isNew: !this.col[id] }));
    out.forEach(id => this.addCard(id));
    this.store();
    return res;
  },
};
Save.load();

;

/* ===== music.js ===== */
'use strict';
// ---------- Áudio: contexto compartilhado e trilha em chiptune (gerada no código) ----------
let _ac = null;
function getAC() {
  try {
    if (!_ac) _ac = new (window.AudioContext || window.webkitAudioContext)();
    if (_ac.state === 'suspended') _ac.resume();
  } catch (e) { _ac = null; }
  return _ac;
}
const mf = n => 440 * Math.pow(2, (n - 69) / 12);

const Music = {
  on: true, theme: null, timer: null, step: 0, nextT: 0,
  themes: {
    camp: { bpm: 96, lead: 'triangle', bass: 'sine',
      mel: [72,0,76,0,79,0,76,0, 74,0,77,0,81,0,77,0, 72,0,76,0,79,0,84,0, 83,0,79,0,76,0,74,0,
            69,0,72,0,76,0,72,0, 67,0,71,0,74,0,71,0, 65,0,69,0,72,0,69,0, 67,0,71,0,74,76,74,0],
      bas: [48,0,0,0,55,0,0,0, 53,0,0,0,55,0,0,0, 48,0,0,0,52,0,0,0, 55,0,0,0,50,0,0,0,
            45,0,0,0,52,0,0,0, 43,0,0,0,50,0,0,0, 41,0,0,0,48,0,0,0, 43,0,0,0,50,0,0,0] },
    duel: { bpm: 148, lead: 'square', bass: 'triangle',
      mel: [69,0,72,0,76,0,72,0, 69,0,71,0,74,0,71,0, 67,0,71,0,74,0,71,0, 69,72,76,0,81,0,76,0,
            65,0,69,0,72,0,69,0, 64,0,68,0,71,0,68,0, 67,0,71,0,74,0,71,0, 69,0,72,0,76,81,76,0],
      bas: [45,45,0,45, 45,0,45,0, 43,43,0,43, 43,0,43,0, 41,41,0,41, 41,0,41,0, 43,43,0,43, 40,0,40,0,
            45,45,0,45, 45,0,45,0, 43,43,0,43, 43,0,43,0, 41,41,0,41, 41,0,41,0, 43,43,0,43, 45,0,45,0] },
  },
  // músicas em arquivo (PixelLab): tocam em loop pelos pontos marcados; enquanto carregam, vale o chiptune do tema de reserva
  files: {
    camp: { src: 'snd/musica/patio.mp3', ls: 51.757, le: 118.984, vol: 0.5, fb: 'camp' },
    ref: { src: 'snd/musica/refeitorio.mp3', ls: 37.872, le: 133.909, vol: 0.5, fb: 'camp' },
    duel: { src: 'snd/musica/duelo.mp3', ls: 45.209, le: 133.195, vol: 0.5, fb: 'duel' },
    title: { src: 'snd/musica/abertura.mp3', vol: 0.4, fb: null },
  },
  _buf: {}, _src: null,
  loadFile(name) {
    const F = this.files[name], ac = getAC(); if (!F || !ac) return Promise.resolve(null);
    if (this._buf[name]) return Promise.resolve(this._buf[name]);
    return fetch(F.src).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(buf => (this._buf[name] = buf)).catch(() => null);
  },
  startFile(name, buf) {
    const ac = _ac, F = this.files[name]; if (!ac || !buf) return;
    clearInterval(this.timer); this.timer = null;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; s.loop = true; if (F.ls) { s.loopStart = F.ls; s.loopEnd = F.le; }
    g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.linearRampToValueAtTime(F.vol, ac.currentTime + 1.2);
    s.connect(g); g.connect(ac.destination); s.start(); this._src = { s, g };
  },
  stopFile() {
    const S = this._src; if (!S) return; this._src = null;
    try { const ac = _ac; S.g.gain.cancelScheduledValues(ac.currentTime); S.g.gain.setValueAtTime(S.g.gain.value, ac.currentTime); S.g.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.6); S.s.stop(ac.currentTime + 0.7); } catch (e) {}
  },
  load() { try { this.on = localStorage.getItem('dd-mute') !== '1'; } catch (e) {} this.sync(); },
  toggle() {
    this.on = !this.on;
    try { localStorage.setItem('dd-mute', this.on ? '0' : '1'); } catch (e) {}
    if (this.on && this.theme) this.play(this.theme, true); else this.halt();
    this.sync();
  },
  sync() { document.querySelectorAll('.btn-mute').forEach(b => { b.textContent = this.on ? '♪' : 'x'; b.classList.toggle('off', !this.on); }); },
  halt() { clearInterval(this.timer); this.timer = null; this.stopFile(); },
  play(name, force) {
    if (!force && this.theme === name && (this.timer || this._src)) return;
    this.theme = name; this.halt();
    if (!this.on) return;
    const ac = getAC(); if (!ac) return;
    const F = this.files[name];
    if (F) {
      const nm = name;
      this.loadFile(nm).then(buf => { if (buf && this.theme === nm && this.on && !this._src) this.startFile(nm, buf); });
      if (this._buf[name] || !F.fb) return;
      name = F.fb;
    }
    this.step = 0; this.nextT = ac.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 100);
  },
  tick() {
    const ac = _ac, th = this.themes[this.theme]; if (!ac || !th) return;
    const dur = 60 / th.bpm / 2;
    while (this.nextT < ac.currentTime + 0.4) {
      const i = this.step % th.mel.length, j = this.step % th.bas.length;
      if (th.mel[i]) this.note(ac, mf(th.mel[i]), th.lead, 0.016, this.nextT, dur * 1.7);
      if (th.bas[j]) this.note(ac, mf(th.bas[j]), th.bass, 0.05, this.nextT, dur * 1.8);
      this.nextT += dur; this.step++;
    }
  },
  note(ac, f, type, vol, t, d) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  },
};

;

/* ===== voice.js ===== */
'use strict';
// ---------- Vozes dos personagens ----------
// Procura audio/voz/<chave>.mp3 (gerado no ElevenLabs). Sem arquivo, usa a voz do aparelho em português (só nas cenas marcadas com tts).
const VOZ = {   // tom e velocidade da voz do aparelho, por personagem
  'Léo': { p: 1.25, r: 1.12 }, 'Mia': { p: 1.6, r: 1.05 }, 'Ruby': { p: 1.15, r: 1.05 },
  'Narrador': { p: 0.8, r: 0.95 }, 'Prof. Sol': { p: 0.7, r: 0.95 }, 'Marina': { p: 1.4, r: 1 },
  'Dona Flora': { p: 0.9, r: 0.9 }, 'Mestre Alvo': { p: 0.5, r: 0.88 },
};
const Voice = {
  cur: null, ptVoice: null,
  get on() { return typeof Music === 'undefined' || Music.on; },
  pick() {
    if (this.ptVoice || !window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices();
    this.ptVoice = vs.find(v => /pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null;
  },
  stop() {
    if (this.cur) { try { this.cur.pause(); } catch (e) {} this.cur = null; }
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
  },
  say(key, who, text, tts) {
    this.stop();
    if (!this.on || !key) return;
    const fallback = () => {
      if (!tts || !window.speechSynthesis) return;
      this.pick();
      if (!this.ptVoice) return;
      const u = new SpeechSynthesisUtterance(text), c = VOZ[who] || { p: 1, r: 1 };
      u.voice = this.ptVoice; u.lang = this.ptVoice.lang; u.pitch = c.p; u.rate = c.r; u.volume = 1;
      speechSynthesis.speak(u);
    };
    try {
      const a = new Audio('audio/voz/' + key + '.mp3');
      this.cur = a; a.volume = 1;
      a.addEventListener('error', () => { if (this.cur === a) { this.cur = null; fallback(); } });
      const p = a.play();
      if (p && p.catch) p.catch(() => {
        if (this.cur !== a) return;
        // celular bloqueou o autoplay: tenta de novo no próximo toque; sem toque, usa a voz do aparelho
        const retry = () => { document.removeEventListener('pointerdown', retry, true); if (this.cur === a) { const q = a.play(); if (q && q.catch) q.catch(() => {}); } };
        document.addEventListener('pointerdown', retry, true);
        if (tts) { this.cur = null; document.removeEventListener('pointerdown', retry, true); fallback(); }
      });
    } catch (e) { fallback(); }
  },
};
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => Voice.pick();

;

/* ===== art.js ===== */
'use strict';
// ---------- Arte (PixelLab) e elementos de carta no DOM ----------
function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function artSrc(id) {
  return Pack.url((CARDS[id].type === 'M' ? 'img/mon/' : 'img/spl/') + id + '.png');  // magias e armadilhas ficam em spl
}
function preloadArt() {
  CARD_LIST.forEach(c => { const i = new Image(); i.src = artSrc(c.id); });
  CARD_LIST.forEach(c => { if (c.anim && typeof Anim !== 'undefined') Anim.preload(c.id); });
}

function h(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

function artImg(id) {
  const im = new Image();
  im.src = artSrc(id); im.alt = ''; im.draggable = false;
  return im;
}

// opts: small (carta da mão), m (monstro em campo)
function mkCard(id, opts) {
  opts = opts || {};
  const c = CARDS[id];
  const el = c.el ? ELEM[c.el] : c.type === 'T' ? { frame: '#ff7a9c', bg: '#4a1830' } : { frame: '#c48bff', bg: '#35205a' };
  const card = h('div', 'card ' + (c.type === 'M' ? 'mon' : c.type === 'T' ? 'spl trap' : 'spl') + (opts.small ? ' small' : ''));
  card.classList.add('r' + rarity(c));
  card.style.setProperty('--ec', el.frame);
  card.style.setProperty('--ec2', el.bg);
  if (!opts.small) card.append(h('div', 'cn', c.nome));
  const art = h('div', 'art');
  art.append(artImg(id));
  if (c.type === 'M' && c.lv) art.append(h('div', 'lv', '★' + c.lv));
  card.append(art);
  const cs = h('div', 'cs');
  if (c.type === 'M') {
    const a = opts.m ? eatk(opts.m) : c.atk, d = opts.m ? edef(opts.m) : c.def;
    const bonus = opts.m && (opts.m.bonus || opts.m.cb || opts.m.eq) ? ' up' : '';
    cs.innerHTML = `<b class="${bonus}">${a}</b>/<i>${d}</i>`;
  } else {
    cs.textContent = c.type === 'T' ? 'ARMADILHA' : 'MAGIA';
  }
  card.append(cs);
  if (rarity(c) !== 'C') card.append(h('i', 'foil'));
  return card;
}

function cardInfoHTML(c, m) {
  if (c.type === 'S' || c.type === 'T') {
    return `<div class="dt">${c.nome}</div><div class="dm">${c.type === 'T' ? 'Armadilha · fica virada até o oponente atacar' : 'Magia'}</div><div class="dd">${c.desc}</div>`;
  }
  const need = needTrib(c);
  const atk = m ? eatk(m) : c.atk, def = m ? edef(m) : c.def;
  return `<div class="dt">${ELEM[c.el].ico} ${c.nome}</div>` +
    `<div class="dm">★${c.lv} · ${ELEM[c.el].nome}${RACA[c.id] ? ' · ' + RACA[c.id] : ''} · ATK <b>${atk}</b> / DEF <b>${def}</b>` +
    (need ? ` · exige ${need} tributo${need > 1 ? 's' : ''}` : '') + '</div>' +
    `<div class="dd">${c.desc}</div>`;
}

;
