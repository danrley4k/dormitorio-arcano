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
