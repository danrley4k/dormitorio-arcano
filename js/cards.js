'use strict';
// ---------- Elementos e cartas (tudo original) ----------
const ELEM = {
  fogo:  { nome: 'Fogo',   cor: ['#ffe0a3', '#ff8a3d', '#c23b22', '#4a1410'], glow: '255,138,61',  ico: '🔥', frame: '#ff8a3d', bg: '#4a1f14' },
  agua:  { nome: 'Água',   cor: ['#bff3ff', '#4cc3ff', '#1f6fd1', '#0d2a5c'], glow: '76,195,255',  ico: '💧', frame: '#4cc3ff', bg: '#12305c' },
  terra: { nome: 'Terra',  cor: ['#d9f5a0', '#78c850', '#3b8a3e', '#17361c'], glow: '120,200,80',  ico: '🌿', frame: '#78c850', bg: '#17361c' },
  sombra:{ nome: 'Sombra', cor: ['#e0b8ff', '#a063e8', '#5a2a9c', '#1e0f3d'], glow: '160,99,232',  ico: '🌙', frame: '#a063e8', bg: '#2a1650' },
  luz:   { nome: 'Luz',    cor: ['#fffbd0', '#ffe066', '#e0a21a', '#5a3a05'], glow: '255,224,102', ico: '✨', frame: '#ffe066', bg: '#4a3a10' },
};

// As cartas ficam em js/carddata.js (só dados). Aqui elas viram objetos do jogo.
// own = cópias que você já tem no começo; copies = peso nos decks dos NPCs
function buildCardList(data) {
  return data.map(d => {
    const own = d.own == null ? d.copies : d.own;
    if (d.tipo === 'M') return { id: d.id, nome: d.nome, type: 'M', el: d.el, lv: d.lv, atk: d.atk, def: d.def, copies: d.copies, desc: d.desc, rar: d.rar, own, dbl: d.dbl, pierce: d.pierce, morte: d.morte, mamt: d.mamt, anim: d.anim, inv: d.inv, estados: d.estados, atq: d.atq, voa: d.voa };
    if (d.tipo === 'S') return { id: d.id, nome: d.nome, type: 'S', el: null, ico: d.ico, fx: d.fx, amt: d.amt, amt2: d.amt2, cel: d.cel, grant: d.grant, alvo: d.alvo, maxlv: d.maxlv, copies: d.copies, desc: d.desc, rar: d.rar, own };
    return { id: d.id, nome: d.nome, type: 'T', el: null, ico: d.ico, fx: d.fx, amt: d.amt, alvo: null, maxlv: d.maxlv, copies: d.copies, desc: d.desc, rar: d.rar, own };
  });
}
const CARD_LIST = buildCardList(CARD_DATA);

// ----- orçamento de poder dos monstros: ATK+DEF esperado por nível (±16%) -----
const POWER_BUDGET = { 1: 900, 2: 1400, 3: 2000, 4: 2700, 5: 3500, 6: 4200, 7: 5100, 8: 5500, 9: 6000, 10: 6500 };
function powerCheck(c) {
  if (c.type !== 'M') return null;
  const b = POWER_BUDGET[c.lv]; if (!b) return { ok: false, msg: 'nível ' + c.lv + ' fora da tabela' };
  const pen = (c.dbl ? 0.15 : 0) + (c.pierce ? 0.1 : 0) + (c.morte ? 0.1 : 0);   // efeitos custam poder
  const bb = b * (1 - pen);
  const sum = c.atk + c.def, dev = (sum - bb) / bb;
  const per = c.atk / c.lv;
  const msgs = [];
  if (Math.abs(dev) > 0.16) msgs.push('ATK+DEF ' + sum + ' fora do orçamento ' + Math.round(bb) + ' (' + Math.round(dev * 100) + '%)');
  if (per > 460) msgs.push('ATK por nível ' + Math.round(per) + ' (máx. 460)');
  return { ok: !msgs.length, dev, sum, budget: bb, msg: msgs.join('; ') };
}

// Tipo do monstro, com os mesmos nomes do Yu-Gi-Oh
const RACA = {brasinha:'Piro',fagulha:'Piro',gotinha:'Aqua',sereia:'Aqua',sapo:'Aqua',kraken:'Serpente Marinha',hidra:'Serpente Marinha',peixe:'Peixe',
  cogumelo:'Planta',morcego:'Besta Alada',coruja:'Besta Alada',fenix:'Besta Alada',lobo:'Besta',urso:'Besta',gato:'Besta',rato:'Besta',raposa:'Besta',javali:'Besta',
  fada:'Fada',anjo:'Fada',golem:'Rocha',tita:'Rocha',cavaleiro:'Guerreiro',guardiao:'Máquina',
  dragao:'Dragão',pirilampo:'Inseto',vagalume:'Inseto',libelula:'Inseto',salamandra:'Réptil',aprendiz:'Mago'};
const CARDS = {};
CARD_LIST.forEach(c => { CARDS[c.id] = c; });

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// deck de NPC: 30 cartas sorteadas do conjunto todo, com preferência pelo elemento do NPC
function buildDeck(el, tier) {
  const all = [];
  const cap = [8, 4, 5, 6, 8, 8][tier || 0];   // quanto mais alto o dormitório, mais fortes as cartas
  CARD_LIST.forEach(c => {
    if (c.type === 'M' && c.lv > cap) return;
    const n = c.copies + (el && c.el === el && !(c.type === 'M' && c.lv >= 7) ? 2 : 0);   // cartas de 2 tributos não ganham cópia extra (deixavam o deck pesado)
    for (let i = 0; i < n; i++) all.push(c.id);
  });
  return shuffle(all).slice(0, 30);
}

// Raridades (como no Yu-Gi-Oh): C comum · R rara · S super rara · U ultra rara · X secreta
const RAR_ORDER = ['C', 'R', 'S', 'U', 'X'];
const RAR_FIX = { biblioteca: 'R', vassoura: 'R', ressurge: 'S', campo_fogo: 'R', campo_agua: 'R', espada: 'R', lanca: 'R', espelho: 'S', reflexo: 'S' };
function rarity(c) {
  if (c.rar) return c.rar;
  if (RAR_FIX[c.id]) return RAR_FIX[c.id];
  if (c.type === 'M') return c.lv <= 2 ? 'C' : c.lv <= 4 ? 'R' : c.lv <= 6 ? 'S' : c.lv <= 7 ? 'U' : 'X';
  return c.type === 'T' ? 'R' : 'C';
}
const RARNAME = { C: 'COMUM', R: 'RARA', S: 'SUPER RARA', U: 'ULTRA RARA', X: 'SECRETA' };

function starterCol() {
  const col = {};
  CARD_LIST.forEach(c => { if (c.own) col[c.id] = c.own; });
  return col;
}
// deck sugerido: até 10 magias/armadilhas e o resto de monstros, dos mais fracos aos mais fortes
function autoDeck(col, fraco) {   // fraco = true monta o deck mais fraco possível (usado no duelo do portão)
  const out = [];
  CARD_LIST.filter(c => c.type !== 'M').forEach(c => {
    for (let i = 0; i < Math.min(col[c.id] || 0, 2) && out.length < 10; i++) out.push(c.id);
  });
  CARD_LIST.filter(c => c.type === 'M').sort((a, b) => fraco ? a.lv - b.lv : (b.atk + b.def) - (a.atk + a.def)).forEach(c => {
    for (let i = 0; i < Math.min(col[c.id] || 0, 3) && out.length < 30; i++) out.push(c.id);
  });
  return out;
}
function deckOk(deck, col) {
  if (!Array.isArray(deck) || deck.length !== 30) return false;
  const n = {};
  for (const id of deck) {
    if (!CARDS[id]) return false;
    n[id] = (n[id] || 0) + 1;
    if (n[id] > 3 || (col && n[id] > (col[id] || 0))) return false;
  }
  return true;
}
function rollCard(minR) {
  const r = Math.random();
  let want = r < 0.60 ? 'C' : r < 0.85 ? 'R' : r < 0.95 ? 'S' : r < 0.99 ? 'U' : 'X';
  if (minR && RAR_ORDER.indexOf(want) < RAR_ORDER.indexOf(minR)) want = minR;
  const pool = CARD_LIST.filter(c => rarity(c) === want);
  return (pool.length ? pool : CARD_LIST)[Math.floor(Math.random() * (pool.length || CARD_LIST.length))].id;
}

// monstros de nível 5-6 pedem 1 tributo; 7+ pedem 2
function needTrib(c) { return c.lv >= 7 ? 2 : c.lv >= 5 ? 1 : 0; }
