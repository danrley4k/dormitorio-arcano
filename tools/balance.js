#!/usr/bin/env node
'use strict';
// Testador de equilíbrio do Dormitório Arcano.
//   node tools/balance.js orcamento             confere o orçamento de poder e erros de dados
//   node tools/balance.js relatorio [N]         taxa de vitória por elemento e por carta (N = duelos, padrão 6000)
//   node tools/balance.js testar '<json>' [N]   mede quanto uma carta NOVA pesa no duelo antes de entrar no jogo
//   node tools/balance.js curva [N]             deck inicial do jogador contra cada duelista
// Exemplo de carta nova:
//   node tools/balance.js testar '{"id":"x","tipo":"M","nome":"X","el":"fogo","lv":4,"atk":1700,"def":1000,"copies":2,"own":0,"desc":"..."}'
const fs = require('fs'), path = require('path');
const J = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const EXPORT = ';return {CARD_DATA,CARD_LIST,CARDS,buildDeck,newGame,aiNext,act,starterCol,autoDeck,powerCheck,ELEM};';

function sandbox(extra) {
  const add = extra ? ';CARD_DATA.push(' + JSON.stringify(extra) + ');' : '';
  return new Function(J('carddata.js') + add + J('cards.js') + J('engine.js') + EXPORT)();
}
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function play(X, decks, styles, skill) {
  const S = X.newGame(['A', 'B'], Math.random() < 0.5 ? 0 : 1, decks);
  const mk = i => ({ skip: new Set(), err: 0, style: styles[i], smart: true });
  const ctx = [mk(0), mk(1)];
  for (let st = 0; S.winner == null && st < 3000; st++) {
    const w = S.turn, c = ctx[w];
    let a = X.aiNext(S, w, skill, c) || { t: 'end' };
    const r = X.act(S, w, a);
    if (r.err) { c.err++; if (a.t === 'attack') c.skip.add(a.s); if (c.err > 4 || a.t !== 'attack') { X.act(S, w, { t: 'end' }); a = { t: 'end' }; } }
    if (a.t === 'end') ctx[w] = mk(w);
  }
  return S.winner;
}
const pct = (w, n) => (w / n * 100);
const se = (p, n) => Math.sqrt(p * (100 - p) / n);

function cmdOrcamento() {
  const X = sandbox(); let bad = 0;
  const ids = new Set();
  const FX = { S: ['heal', 'burn', 'buff', 'kill', 'draw', 'sleep', 'revive', 'campo', 'equip'], T: ['destroy', 'negate', 'thorns', 'blanket', 'freeze', 'reflect'] };
  X.CARD_DATA.forEach(d => {
    const erros = [];
    if (ids.has(d.id)) erros.push('id repetido'); ids.add(d.id);
    if (!['M', 'S', 'T'].includes(d.tipo)) erros.push('tipo inválido');
    if (!d.nome || !d.desc) erros.push('falta nome ou descrição');
    if (!(d.copies >= 0)) erros.push('copies inválido');
    if (d.tipo === 'M') { if (!X.ELEM[d.el]) erros.push('elemento inválido'); if (!(d.lv >= 1 && d.atk > 0 && d.def > 0)) erros.push('lv/atk/def inválidos'); }
    else if (!FX[d.tipo].includes(d.fx)) erros.push('efeito "' + d.fx + '" desconhecido');
    const pc = X.CARDS[d.id] && X.powerCheck(X.CARDS[d.id]);
    if (erros.length || (pc && !pc.ok)) { bad++; console.log('⚠ ' + d.id.padEnd(11) + [...erros, pc && !pc.ok ? pc.msg : ''].filter(Boolean).join('; ')); }
  });
  console.log(bad ? bad + ' carta(s) precisam de atenção.' : '✔ ' + X.CARD_DATA.length + ' cartas dentro do orçamento e sem erros.');
  return bad;
}

function cmdRelatorio(N) {
  const X = sandbox(); Math.random = seeded(7);
  const els = ['fogo', 'agua', 'terra', 'sombra', 'luz'];
  const win = {}, gm = {}; els.forEach(e => { win[e] = 0; gm[e] = 0; });
  const per = Math.max(20, Math.round(N / 20));
  for (const a of els) for (const b of els) if (a !== b) for (let i = 0; i < per; i++) {
    const w = play(X, [{ el: a, tier: 5 }, { el: b, tier: 5 }], ['mix', 'mix'], 0.8); gm[a]++; gm[b]++; win[w === 0 ? a : b]++;
  }
  console.log('— Elementos (alvo: 47% a 53%) —');
  els.forEach(e => { const p = pct(win[e], gm[e]); console.log(e.padEnd(7), p.toFixed(1) + '%', Math.abs(p - 50) > Math.max(3, 3 * se(p, gm[e])) ? '  ⚠ fora da faixa' : ''); });
  const cs = {}; X.CARD_LIST.forEach(c => { cs[c.id] = { w: 0, g: 0 }; });
  for (let i = 0; i < N; i++) {
    const d = [X.buildDeck(null, 5), X.buildDeck(null, 5)];
    const w = play(X, [d[0].slice(), d[1].slice()], ['mix', 'mix'], 0.8);
    [0, 1].forEach(p => new Set(d[p]).forEach(id => { cs[id].g++; if (w === p) cs[id].w++; }));
  }
  console.log('\n— Cartas (taxa de vitória dos decks que a levam) —');
  const rows = X.CARD_LIST.map(c => ({ id: c.id, t: c.type, n: cs[c.id].g, p: pct(cs[c.id].w, cs[c.id].g) })).sort((a, b) => b.p - a.p);
  rows.forEach(r => { const flag = Math.abs(r.p - 50) > Math.max(3, 3 * se(r.p, r.n)) ? (r.p > 50 ? '  ⚠ forte demais' : '  ⚠ fraca demais') : ''; console.log(r.id.padEnd(11), r.t, ('n=' + r.n).padEnd(9), r.p.toFixed(1) + '%' + flag); });
}

function cmdTestar(json, N) {
  let card; try { card = JSON.parse(json); } catch (e) { console.log('JSON inválido: ' + e.message); process.exit(1); }
  card.copies = card.copies == null ? 2 : card.copies;
  const base = sandbox(), com = sandbox(card), nc = com.CARDS[card.id];
  if (!nc) { console.log('A carta não entrou: confira o campo tipo (M, S ou T).'); process.exit(1); }
  const pc = com.powerCheck(nc); if (pc && !pc.ok) console.log('⚠ orçamento: ' + pc.msg);
  Math.random = seeded(11);
  let wC = 0, wT = 0;
  const inject = deck => { const d = deck.slice(); for (let k = 0; k < 3; k++) d[Math.floor(Math.random() * d.length)] = card.id; return d; };
  for (let i = 0; i < N; i++) {
    const A = base.buildDeck(null, 5), B = base.buildDeck(null, 5);
    const first = Math.random() < 0.5;   // mesmo sorteio e mesmos decks nos dois testes (pareado)
    const seed = Math.floor(Math.random() * 1e9);
    const r = Math.random; 
    Math.random = seeded(seed); if (play(base, [A.slice(), B.slice()], ['mix', 'mix'], 0.8) === 0) wC++;
    Math.random = seeded(seed); if (play(com, [inject(A), B.slice()], ['mix', 'mix'], 0.8) === 0) wT++;
    Math.random = r;
  }
  const pC = pct(wC, N), pT = pct(wT, N), d = pT - pC, e = Math.sqrt(2 * 0.25 / N) * 100;
  console.log(`Sem a carta: ${pC.toFixed(1)}%   Com 3 cópias: ${pT.toFixed(1)}%   diferença: ${d >= 0 ? '+' : ''}${d.toFixed(1)} pontos (±${(1.96 * e).toFixed(1)})`);
  const ci = 1.96 * e;
  if (Math.abs(d) > 3 && Math.abs(d) <= ci) console.log('? Inconclusivo: rode de novo com mais duelos (ex.: ... ' + N * 4 + ').');
  else console.log(d > 3 ? '✖ FORTE DEMAIS: reduza o poder antes de liberar.' : d < -3 ? '✖ FRACA DEMAIS: ninguém vai querer usar.' : '✔ Dentro da faixa saudável (±3 pontos).');
}

function cmdCurva(N) {
  const X = sandbox(); Math.random = seeded(5);
  const deck = X.autoDeck(X.starterCol());
  console.log('Deck inicial do jogador contra cada tier (IA média, dificuldade Normal):');
  for (let t = 1; t <= 5; t++) {
    let w = 0, n = 0;
    for (const e of ['fogo', 'agua', 'terra', 'sombra', 'luz']) for (let i = 0; i < N / 5; i++) { const S0 = play(X, [deck.slice(), { el: e, tier: t }], ['mix', 'mix'], 0.7); if (S0 === 0) w++; n++; }
    console.log('tier', t, pct(w, n).toFixed(0) + '%');
  }
}

const [, , cmd, a1, a2] = process.argv;
if (cmd === 'orcamento') process.exit(cmdOrcamento() ? 1 : 0);
else if (cmd === 'relatorio') cmdRelatorio(+a1 || 6000);
else if (cmd === 'testar') cmdTestar(a1 || '', +a2 || 10000);
else if (cmd === 'curva') cmdCurva(+a1 || 2000);
else console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(2, 10).join('\n').replace(/^\/\/ ?/gm, ''));
