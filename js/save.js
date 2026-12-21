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
