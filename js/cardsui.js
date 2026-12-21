'use strict';
// ---------- Tela de cartas: deck, coleção e loja de pacotes ----------
const CardsUI = { tab: 'deck', sel: null, busy: false };

CardsUI.init = function () {
  const SK = SKILLS[Save.skillOk()];
  document.getElementById('btn-hab').innerHTML = 'Habilidade: <b>' + SK.nome + '</b> · ' + SK.desc;
  document.querySelectorAll('.ctabs button').forEach(b => {
    b.onclick = () => { CardsUI.tab = b.dataset.tab; CardsUI.sel = null; sfx('click'); CardsUI.render(); };
  });
  document.getElementById('cards-close').onclick = () => CardsUI.close();
  document.getElementById('btn-cards').onclick = () => CardsUI.open();
  document.getElementById('btn-hab').onclick = () => { Save.nextSkill(); sfx('click'); CardsUI.render(); };
  document.getElementById('btn-diff').onclick = () => { Save.diff = (Save.diff + 1) % 3; Save.store(); sfx('click'); CardsUI.render(); };
};

CardsUI.open = function (tab) {
  if (World.locked || !World.active) return;
  World.locked = true; World.pause();
  CardsUI.sel = null; CardsUI.tab = tab === 'shop' || tab === 'col' ? tab : 'deck';
  showScreen('cards'); CardsUI.render(); sfx('click');
};
CardsUI.close = function () {
  if (CardsUI.busy) return;
  Save.store(); showScreen('world'); World.locked = false; World.resume(); sfx('click');
};

const typeOrder = { M: 0, S: 1, T: 2 };
function sortedIds(ids) {
  return ids.slice().sort((a, b) => {
    const A = CARDS[a], B = CARDS[b];
    return typeOrder[A.type] - typeOrder[B.type] || (A.lv || 0) - (B.lv || 0) || A.nome.localeCompare(B.nome);
  });
}
function tileFor(id, count, extra) {
  const t = h('div', 'tile' + (extra || ''));
  t.append(mkCard(id, { small: true }));
  const r = rarity(CARDS[id]);
  t.append(h('i', 'rar r' + r));
  if (count != null) t.append(h('span', 'bdg', 'x' + count));
  return t;
}

CardsUI.add = function (id) {
  if (Save.deck.length >= 30) { toast('O deck já tem 30 cartas.'); return; }
  const lim = Math.min(3, Save.own(id));
  if (Save.inDeck(id) >= lim) { toast(Save.own(id) < 3 ? 'Você não tem mais cópias.' : 'Máximo de 3 cópias no deck.'); return; }
  Save.deck.push(id); Save.store(); sfx('set'); CardsUI.render();
};
CardsUI.remove = function (id) {
  const k = Save.deck.lastIndexOf(id);
  if (k < 0) return;
  Save.deck.splice(k, 1); Save.store(); sfx('click'); CardsUI.render();
};

CardsUI.render = function () {
  document.getElementById('coins').textContent = '$ ' + Save.coins;
  const D = DIFFS[Save.diff];
  document.getElementById('btn-diff').innerHTML = 'Dificuldade: <b>' + D.n + '</b>' + (Save.diff ? ' · +' + D.lp + ' vida, IA mais esperta, moedas x' + D.coin : '');
  document.querySelectorAll('.ctabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === CardsUI.tab));
  const info = document.getElementById('cinfo'), body = document.getElementById('cbody');
  const keep = body.scrollTop;
  // painel de informação
  info.innerHTML = '';
  if (CardsUI.sel && CARDS[CardsUI.sel] && CardsUI.tab !== 'shop') {
    const id = CardsUI.sel, c = CARDS[id];
    const left = h('div', 'cinfo-t', cardInfoHTML(c) + `<div class="dm">${RARNAME[rarity(c)]} · no deck: <b>${Save.inDeck(id)}</b> · você tem: <b>${Save.own(id)}</b></div>`);
    const btns = h('div', 'dbtns');
    const plus = h('button', 'btn sm', '+ Deck'), minus = h('button', 'btn sm alt', '- Deck');
    plus.onclick = () => CardsUI.add(id); minus.onclick = () => CardsUI.remove(id);
    btns.append(plus, minus);
    info.append(left, btns);
  } else if (CardsUI.tab === 'shop') {
    info.append(h('div', 'cinfo-t', '<div class="dt">Loja</div><div class="dd">Cada pacote tem 4 cartas, uma delas rara ou melhor. Você ganha moedas vencendo duelos.</div>'));
  } else {
    info.append(h('div', 'cinfo-t', '<div class="dd">Toque numa carta para ver os detalhes e colocar ou tirar do deck.</div>'));
  }
  body.innerHTML = '';
  if (CardsUI.tab === 'deck') {
    const n = Save.deck.length, ok = Save.deckValid();
    const head = h('div', 'dkhead');
    head.append(h('span', ok ? 'ok' : 'bad', `Deck ${n}/30` + (ok ? ' (pronto)' : n < 30 ? ` · faltam ${30 - n}` : '')));
    const auto = h('button', 'btn sm alt', 'Sugerir deck'); auto.onclick = () => { Save.deck = autoDeck(Save.col); Save.store(); sfx('spell'); CardsUI.render(); };
    const clr = h('button', 'btn sm alt', 'Limpar'); clr.onclick = () => { Save.deck = []; Save.store(); sfx('click'); CardsUI.render(); };
    head.append(auto, clr); body.append(head);
    const grid = h('div', 'cgrid');
    [...new Set(sortedIds(Save.deck))].forEach(id => {
      const t = tileFor(id, Save.inDeck(id), CardsUI.sel === id ? ' sel' : '');
      t.onclick = () => { CardsUI.sel = id; sfx('click'); CardsUI.render(); };
      grid.append(t);
    });
    if (!n) grid.append(h('div', 'dd', 'Deck vazio. Use "Sugerir deck" ou adicione cartas pela Coleção.'));
    body.append(grid);
  } else if (CardsUI.tab === 'col') {
    const have = CARD_LIST.filter(c => Save.own(c.id)).length;
    body.append(h('div', 'dkhead', `<span>Coleção ${have}/${CARD_LIST.length}</span>`));
    const grid = h('div', 'cgrid');
    sortedIds(CARD_LIST.map(c => c.id)).forEach(id => {
      const own = Save.own(id);
      const t = tileFor(id, own || null, (own ? '' : ' none') + (CardsUI.sel === id ? ' sel' : ''));
      t.onclick = () => { CardsUI.sel = id; sfx('click'); CardsUI.render(); };
      grid.append(t);
    });
    body.append(grid);
  } else {
    const box = h('div', 'shop');
    box.append(h('div', 'packimg', '<div class="packcard">?</div>'));
    box.append(h('div', 'dd', `Pacote Arcano · <b>${PACK_COST}</b> moedas<br>Comuns 70% · Raras 25% · Épicas 5%`));
    const buy = h('button', 'btn big', 'Abrir pacote'); buy.disabled = Save.coins < PACK_COST;
    buy.onclick = () => CardsUI.pack();
    box.append(buy);
    if (Save.coins < PACK_COST) box.append(h('div', 'warn', `Faltam ${PACK_COST - Save.coins} moedas. Vença duelos para ganhar mais.`));
    body.append(box);
  }
  body.scrollTop = keep;
};

CardsUI.pack = function () {
  if (CardsUI.busy) return;
  const res = Save.buyPack();
  if (!res) { toast('Moedas insuficientes.'); return; }
  CardsUI.busy = true; sfx('coin'); Life.event('buy');
  const pv = document.getElementById('packview'); pv.innerHTML = ''; pv.classList.remove('hidden');
  pv.append(h('div', 'pk-title', 'NOVO PACOTE!'));
  const row = h('div', 'pk-row'); pv.append(row);
  const cards = res.map(r => {
    const w = h('div', 'pk down');
    const c = mkCard(r.id); c.style.setProperty('--cw', '78px');
    w.append(c, h('div', 'pk-rar r' + rarity(CARDS[r.id]), RARNAME[rarity(CARDS[r.id])] + (r.isNew ? ' · NOVA!' : '')));
    row.append(w); return w;
  });
  cards.forEach((w, i) => setTimeout(() => { w.classList.remove('down'); sfx(rarity(CARDS[res[i].id]) >= 'U' ? 'revive' : 'spell'); }, 500 + i * 600));
  const ok = h('button', 'btn big hidden', 'Guardar na coleção');
  ok.onclick = () => { pv.classList.add('hidden'); CardsUI.busy = false; CardsUI.render(); };
  pv.append(ok);
  setTimeout(() => ok.classList.remove('hidden'), 500 + 4 * 600);
};
