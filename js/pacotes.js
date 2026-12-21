'use strict';
// ---------- Moldura nova das cartas, loja de pacotinhos e abertura animada ----------
// (fica num arquivo novo para o navegador não usar cópias velhas de art.js e cardsui.js)

// cor da moldura pelo tipo da carta: monstro normal, monstro com efeito, magia, armadilha
const MOLDURA = { normal: ['#f1d27a', '#8a5a1e'], efeito: ['#ffab5e', '#8f3a12'], magia: ['#5fe0b8', '#0f5f50'], armadilha: ['#ec7fe0', '#5e1a5c'] };
function cardKind(c) {
  if (c.type === 'S') return 'magia';
  if (c.type === 'T') return 'armadilha';
  return c.dbl || c.pierce || c.morte ? 'efeito' : 'normal';
}
function cardTypeLine(c) {
  if (c.type !== 'M') return c.type === 'T' ? 'ARMADILHA' : 'MAGIA';
  return (RACA[c.id] || 'Monstro') + (cardKind(c) === 'efeito' ? '/Efeito' : '');
}

// ícone curto do efeito do monstro (aparece no canto da arte)
function efxChip(c) {
  if (c.type !== 'M') return '';
  if (c.dbl) return '⚔ ATAQUE ×2';
  if (c.pierce) return '➤ PERFURANTE';
  if (c.morte) return '☠ ' + ({ burn: 'DANO', draw: 'COMPRA', heal: 'CURA' }[c.morte] || 'EFEITO');
  return '';
}

// opts: small (carta da mão), m (monstro em campo)
function mkCard(id, opts) {
  opts = opts || {};
  const c = CARDS[id], k = cardKind(c);
  const el0 = c.type === 'M' && c.el ? ELEM[c.el] : null, fr = el0 ? [el0.cor[1], el0.cor[2]] : MOLDURA[k];
  const el = c.el ? ELEM[c.el] : k === 'armadilha' ? { frame: '#ff8ae6', bg: '#3a0f38' } : { frame: '#7cf0cc', bg: '#0c3a33' };
  const card = h('div', 'card nf ' + (c.type === 'M' ? 'mon' : c.type === 'T' ? 'spl trap' : 'spl') + ' k-' + k + (opts.small ? ' small' : ''));
  card.classList.add('r' + rarity(c));
  card.style.setProperty('--ec', el.frame); card.style.setProperty('--ec2', el.bg);
  card.style.setProperty('--fa', fr[0]); card.style.setProperty('--fb', fr[1]);
  if (!opts.small) {
    const cn = h('div', 'cn' + (c.nome.length > 19 ? ' xl' : c.nome.length > 13 ? ' ln' : '')); cn.append(h('span', 'cnt', c.nome));
    cn.append(h('i', 'gem', c.type === 'M' ? '' : c.type === 'T' ? '◆' : '✦'));
    card.append(cn);
    if (c.type === 'M') { const rn = h('div', 'runes'); rn.append(h('i', 'st', '★'), h('span', 'sn', String(c.lv))); card.append(rn); }
  }
  const art = h('div', 'art');
  const aimg = artImg(id); art.append(aimg);
  // monstros com animação própria: a carta mostra o idle em loop (troca depois que a folha carrega)
  if (c.type === 'M' && c.anim && c.inv && c.el) {
    const url = 'img/anim/' + c.anim + '/' + c.el + '/normal.png', pre = new Image();
    pre.onload = () => {
      const sp = h('div', 'idle-sp'); sp.style.backgroundImage = 'url("' + url + '")';
      if (aimg.parentNode) { aimg.style.display = 'none'; art.append(sp); }
    };
    pre.src = url;
  }
  if (opts.small && c.type === 'M' && c.lv) art.append(h('div', 'lv', '◆' + c.lv));
  if (opts.small) art.append(h('i', 'gem sg', c.type === 'M' ? '' : c.type === 'T' ? '◆' : '✦'));
  if (!opts.small) { const ef = efxChip(c); if (ef) art.append(h('b', 'efx', ef)); }
  card.append(art);
  if (!opts.small) {
    const R = rarity(c), tl = h('div', 'tl');
    tl.append(h('span', 'tt', '[' + (c.type === 'M' ? (RACA[c.id] || 'Monstro') : c.type === 'T' ? 'ARMADILHA' : 'MAGIA') + ']'), h('span', 'rb r' + R, RARNAME[R]));
    card.append(tl);
  }
  const cs = h('div', 'cs');
  if (c.type === 'M') {
    const a = opts.m ? eatk(opts.m) : c.atk, d = opts.m ? edef(opts.m) : c.def;
    const bonus = opts.m && (opts.m.bonus || opts.m.cb || opts.m.eq) ? ' up' : '';
    cs.innerHTML = opts.small ? `<b class="${bonus}">${a}</b>/<i>${d}</i>` : `ATK <b class="${bonus}">${a}</b> DEF <i>${d}</i>`;
  } else {
    cs.textContent = opts.small ? (c.type === 'T' ? 'ARMAD.' : 'MAGIA') : (c.ico ? c.ico + ' ' : '') + (c.type === 'T' ? 'ARMADILHA' : 'MAGIA');
  }
  card.append(cs);
  if (rarity(c) !== 'C') card.append(h('i', 'foil'));
  return card;
}

// verso da carta (aparece no pacote antes de virar)
function mkCardBack() {
  const b = h('div', 'cback');
  b.innerHTML = '<i class="cb-ring"></i><i class="cb-ring r2"></i><b class="cb-sig">✦</b><span class="cb-t">ARCANO</span>';
  return b;
}

// desenho do pacotinho (CSS) com a carta de capa na frente
function mkPack(p, big) {
  const el = h('div', 'pack' + (big ? ' big' : ''));
  el.style.setProperty('--pa', p.cor[0]); el.style.setProperty('--pb', p.cor[1]); el.style.setProperty('--pg', p.cor[2]);
  const im = artImg(p.capa);
  el.innerHTML = `<i class="pk-crimp top"></i><div class="pk-face"><div class="pk-logo">◆ ARCANO ◆</div><div class="pk-art"></div><div class="pk-name">${p.nome}</div><div class="pk-sub">${p.sub}</div></div><i class="pk-crimp bot"></i><i class="pk-shine"></i>`;
  el.querySelector('.pk-art').append(im);
  if (p.novo) el.append(h('b', 'pk-new', 'NOVO!'));
  return el;
}

function packOwned(p) { return p.cartas.filter(id => Save.own(id)).length; }

// sons curtos da abertura (arquivo em snd/; sem arquivo usa o som antigo)
function sndPack(file, fb) {
  if (typeof Music !== 'undefined' && !Music.on) return;
  try { const a = new Audio('snd/' + file + '.mp3'); a.volume = 0.9; const p = a.play(); if (p && p.catch) p.catch(() => sfx(fb)); }
  catch (e) { sfx(fb); }
}

// ----- compra: o pacote escolhido define as cartas -----
Save.buyPack = function (pid) {
  const p = PACK[pid] || PACKS[PACKS.length - 1];
  if (this.coins < p.custo) return null;
  this.coins -= p.custo;
  const out = [rollPack(p), rollPack(p), rollPack(p), rollPack(p, 'R')];
  const res = out.map(id => ({ id, isNew: !this.col[id] }));
  out.forEach(id => this.addCard(id));
  this.store();
  return res;
};

// ----- loja: carrossel de pacotes -----
CardsUI.packSel = PACKS[0].id;
CardsUI.shopBody = function (body) {
  const sel = PACK[CardsUI.packSel] || PACKS[0];
  const car = h('div', 'pkcar');
  PACKS.forEach(p => {
    const w = h('div', 'pkslot' + (p === sel ? ' on' : ''));
    w.append(mkPack(p), h('div', 'pks-n', `${packOwned(p)}/${p.cartas.length}`));
    w.onclick = () => { if (CardsUI.packSel !== p.id) { CardsUI.packSel = p.id; sfx('click'); CardsUI.render(); } };
    car.append(w);
  });
  body.append(car);
  const box = h('div', 'shop2');
  box.append(h('div', 'dt', sel.nome + (sel.novo ? ' <span class="nw">NOVO</span>' : '')));
  box.append(h('div', 'dd', sel.desc));
  box.append(h('div', 'dd', `<b>${sel.custo}</b> moedas · 4 cartas, uma Incomum ou melhor · você tem <b>${packOwned(sel)}/${sel.cartas.length}</b>`));
  const buy = h('button', 'btn big', 'Abrir pacote'); buy.disabled = Save.coins < sel.custo;
  buy.onclick = () => CardsUI.pack(sel.id);
  box.append(buy);
  if (Save.coins < sel.custo) box.append(h('div', 'warn', `Faltam ${sel.custo - Save.coins} moedas. Vença duelos para ganhar mais.`));
  box.append(h('div', 'dkhead', '<span>Cartas deste pacote</span>'));
  const grid = h('div', 'cgrid');
  sortedIds(sel.cartas).forEach(id => {
    const own = Save.own(id), t = tileFor(id, own || null, own ? '' : ' none');
    t.onclick = () => { if (own) toast(CARDS[id].nome + ': ' + CARDS[id].desc); else toast('Ainda não tem: ' + CARDS[id].nome + ' (' + RARNAME[rarity(CARDS[id])] + ')'); };
    grid.append(t);
  });
  box.append(grid);
  body.append(box);
};
(function () {
  const old = CardsUI.render;
  CardsUI.render = function () {
    old.call(CardsUI);
    if (CardsUI.tab !== 'shop') return;
    const info = document.getElementById('cinfo'), body = document.getElementById('cbody');
    info.innerHTML = ''; info.append(h('div', 'cinfo-t', '<div class="dt">Loja da Dona Pérola</div><div class="dd">Cada pacote é uma coleção com cartas próprias. Toque num pacote para ver as cartas dele.</div>'));
    body.innerHTML = ''; CardsUI.shopBody(body);
  };
})();

// ----- abertura: toca no pacote, ele rasga, as cartas caem em leque e cada toque vira uma -----
CardsUI.pack = function (pid) {
  if (CardsUI.busy) return;
  const p = PACK[pid] || PACK[CardsUI.packSel] || PACKS[0];
  const res = Save.buyPack(p.id);
  if (!res) { toast('Moedas insuficientes.'); return; }
  CardsUI.busy = true; sfx('coin'); try { Life.event('buy'); } catch (e) {}
  CardsUI.openAnim(p, res, () => { CardsUI.busy = false; CardsUI.render(); });
};

CardsUI.openAnim = function (p, res, done) {
  const pv = document.getElementById('packview'); pv.innerHTML = ''; pv.classList.remove('hidden'); pv.classList.add('po');
  const stage = h('div', 'po-stage'); pv.append(stage);
  const title = h('div', 'po-title', p.nome); pv.prepend(title);
  const hint = h('div', 'po-hint', 'Toque no pacote para abrir'); pv.append(hint);
  const pk = mkPack(p, true); pk.classList.add('po-pack', 'enter'); stage.append(pk);
  const btns = h('div', 'po-btns'); pv.append(btns);
  let opened = false, left = res.length;

  const fan = res.map((r, i) => {
    const n = res.length, a = (i - (n - 1) / 2);
    const w = h('div', 'po-card');
    w.style.setProperty('--x', (a * 86) + 'px'); w.style.setProperty('--y', (Math.abs(a) * Math.abs(a) * 7) + 'px'); w.style.setProperty('--r', (a * 6) + 'deg');
    const inner = h('div', 'po-in'), front = mkCard(r.id); front.classList.add('po-front'); front.style.setProperty('--cw', '84px');
    const back = mkCardBack(); inner.append(back, front); w.append(inner);
    const R = rarity(CARDS[r.id]); w.classList.add('pr' + R);
    w.onclick = () => flip(w, r, R);
    return w;
  });

  function flip(w, r, R) {
    if (w.classList.contains('up')) { zoom(r.id); return; }
    if (!opened || w.classList.contains('charge')) return;
    const hi = RAR_ORDER.indexOf(R) >= 2, mid = R === 'R';
    const go = () => {
      w.classList.remove('charge'); w.classList.add('up');
      sndPack(hi ? 'carta-rara' : 'carta-virar', hi ? 'revive' : 'spell');
      const lab = h('div', 'po-rar r' + R, RARNAME[R] + (r.isNew ? ' · NOVA!' : '')); w.append(lab);
      if (hi) { const b = h('i', 'po-burst'); w.append(b); setTimeout(() => b.remove(), 900); }
      if (--left === 0) finish();
    };
    if (hi || mid) { w.classList.add('charge'); sndPack('carta-brilho', 'set'); setTimeout(go, hi ? 750 : 320); } else go();
  }
  function zoom(id) {   // toque numa carta já virada: mostra grande, com o texto
    const z = h('div', 'po-zoom'), c = mkCard(id); c.style.setProperty('--cw', Math.min(230, innerWidth * .6) + 'px');
    z.append(c, h('div', 'po-zd', cardInfoHTML(CARDS[id]) + '<div class="dm">' + RARNAME[rarity(CARDS[id])] + '</div>')); z.onclick = () => z.remove(); pv.append(z); sfx('click');
  }
  function finish() {
    hint.textContent = '';
    btns.innerHTML = '';
    const ok = h('button', 'btn big', 'Guardar na coleção');
    ok.onclick = () => { pv.classList.add('hidden'); pv.classList.remove('po'); done(); };
    btns.append(ok);
    if (Save.coins >= p.custo) { const again = h('button', 'btn big alt', 'Abrir outro'); again.onclick = () => { pv.classList.add('hidden'); pv.classList.remove('po'); CardsUI.busy = false; CardsUI.pack(p.id); }; btns.append(again); }
  }
  pk.onclick = () => {
    if (pk.classList.contains('shake') || opened) return;
    pk.classList.remove('enter'); pk.classList.add('shake'); hint.textContent = '';
    sndPack('pacote-rasgar', 'coin');
    setTimeout(() => {
      pk.classList.add('torn');
      const fl = h('i', 'po-flash'); stage.append(fl); setTimeout(() => fl.remove(), 700);
      fan.forEach((w, i) => { stage.append(w); setTimeout(() => w.classList.add('out'), 120 + i * 110); });
      setTimeout(() => {
        pk.classList.add('gone'); opened = true; hint.textContent = 'Toque nas cartas para revelar';
        const all = h('button', 'btn alt', 'Revelar todas');
        all.onclick = () => { all.remove(); fan.forEach((w, i) => setTimeout(() => w.click(), i * 260)); };
        btns.append(all);
      }, 120 + fan.length * 110 + 400);
    }, 520);
  };
};

// ----- volume da música: mais baixo (arquivo music.js fica intacto) -----
Music.mv = 0.45; // multiplicador geral da música em arquivo
Music.startFile = function (name, buf) {
  const ac = _ac, F = this.files[name]; if (!ac || !buf) return;
  clearInterval(this.timer); this.timer = null;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; s.loop = true; if (F.ls) { s.loopStart = F.ls; s.loopEnd = F.le; }
  g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.linearRampToValueAtTime(F.vol * this.mv, ac.currentTime + 1.2);
  s.connect(g); g.connect(ac.destination); this._src = { s, g, base: F.vol };
};
// abaixa mais ainda enquanto o pacote é aberto, para ouvir os efeitos
Music.duck = function (on) {
  const S = this._src; if (!S || !_ac) return;
  try { S.g.gain.cancelScheduledValues(_ac.currentTime); S.g.gain.setValueAtTime(S.g.gain.value, _ac.currentTime); S.g.gain.linearRampToValueAtTime(S.base * this.mv * (on ? 0.4 : 1), _ac.currentTime + 0.5); } catch (e) {}
};
if (typeof CardsUI !== 'undefined' && CardsUI.openAnim) {
  const _oa = CardsUI.openAnim;
  CardsUI.openAnim = function (p, res, done) {
    Music.duck(true);
    return _oa.call(this, p, res, function () { Music.duck(false); if (done) done.apply(this, arguments); });
  };
}

'use strict';
// ---------- Abertura de pacote v2: rasgo com luz, cartas saindo, giro suave, raridades épicas ----------
(function () {
  const TIER = { C: 0, R: 300, S: 550, U: 850, X: 1250 };               // tempo de "carga" antes de virar
  const COL = { R: '#6ff09a', S: '#4cc3ff', U: '#b06aff', X: '#ffc93c' };
  const AMP = { C: 0, R: 0.6, S: 1, U: 1.5, X: 2 };

  function sparks(host, n, col, dist, yOff, big) {
    for (let i = 0; i < n; i++) {
      const s = h('i', 'po-sp'), a = Math.random() * 6.283, d = dist * (0.45 + Math.random() * 0.75), z = big ? 4 : 3;
      s.style.cssText = `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;background:${col};width:${z}px;height:${z}px;margin-top:${yOff || 0}px;animation-delay:${(Math.random() * 0.12).toFixed(2)}s`;
      host.append(s); setTimeout(() => s.remove(), 1100);
    }
  }
  function ring(host, col, yOff) {
    const r = h('i', 'po-ring'); r.style.borderColor = col; r.style.marginTop = (yOff || 0) + 'px'; host.append(r); setTimeout(() => r.remove(), 900);
  }

  CardsUI.openAnim = function (p, res, done) {
    const pv = document.getElementById('packview'); pv.innerHTML = ''; pv.classList.remove('hidden', 'dim'); pv.classList.add('po');
    const rays = h('div', 'po-rays'); pv.append(rays);
    const title = h('div', 'po-title', p.nome); pv.append(title);
    const stage = h('div', 'po-stage'); pv.append(stage);
    const hint = h('div', 'po-hint', 'Toque no pacote para abrir'); pv.append(hint);
    const pk = mkPack(p, true); pk.classList.add('po-pack', 'enter'); stage.append(pk);
    const btns = h('div', 'po-btns'); pv.append(btns);
    let opened = false, left = res.length, locked = false;

    const fan = res.map((r, i) => {
      const n = res.length, a = i - (n - 1) / 2;
      const w = h('div', 'po-card');
      w.style.setProperty('--x', (a * 86) + 'px'); w.style.setProperty('--y', (a * a * 7) + 'px'); w.style.setProperty('--r', (a * 6) + 'deg');
      w.style.setProperty('--d', (i * 0.13) + 's');
      const inner = h('div', 'po-in'), front = mkCard(r.id); front.classList.add('po-front'); front.style.setProperty('--cw', '84px');
      inner.append(mkCardBack(), front); w.append(inner);
      const R = rarity(CARDS[r.id]); w.classList.add('pr' + R); w._r = r; w._R = R;
      w.style.setProperty('--amp', AMP[R] + 'px');
      w.onclick = () => flip(w);
      return w;
    });

    function flip(w) {
      const r = w._r, R = w._R;
      if (w.classList.contains('up')) { if (!locked) zoom(r.id); return; }
      if (!opened || locked || w.classList.contains('charge')) return;
      const big = R === 'U' || R === 'X', t = TIER[R];
      if (R !== 'C') { w.classList.add('charge', 'ch' + R); w.append(h('i', 'po-aura')); sndPack('carta-brilho', 'set'); }
      if (big) { locked = true; pv.classList.add('dim'); }
      if (R === 'X') { rays.style.setProperty('--rc', COL.X); rays.classList.add('on'); }
      if (R === 'U') { rays.style.setProperty('--rc', COL.U); rays.classList.add('on'); }
      setTimeout(() => reveal(w), t);
    }

    function reveal(w) {
      const r = w._r, R = w._R, big = R === 'U' || R === 'X', hi = RAR_ORDER.indexOf(R) >= 2;
      w.classList.remove('charge', 'ch' + R); w.classList.add('up', big ? 'flipH' : 'flipa');
      const au = w.querySelector('.po-aura'); if (au) au.remove();
      pv.classList.remove('shk');
      sndPack(hi ? 'carta-rara' : 'carta-virar', hi ? 'revive' : 'spell');
      w.append(h('div', 'po-rar r' + R, RARNAME[R] + (r.isNew ? ' · NOVA!' : '')));
      setTimeout(() => {   // efeitos no momento em que a carta vira de frente
        if (R === 'R') { sparks(w, 6, COL.R, 46); ring(w, COL.R); }
        if (R === 'S') { sparks(w, 12, COL.S, 62); ring(w, COL.S); }
        if (R === 'U') {
          sparks(w, 22, COL.U, 90, 0, true); sparks(w, 10, '#fff', 70); ring(w, COL.U); setTimeout(() => ring(w, '#e3c8ff'), 140);
          const f = h('i', 'po-flash u'); pv.append(f); setTimeout(() => f.remove(), 700); pv.classList.add('shk'); setTimeout(() => pv.classList.remove('shk'), 200);
        }
        if (R === 'X') {
          sparks(w, 34, COL.X, 120, 0, true); sparks(w, 16, '#fff6c8', 90); ring(w, COL.X); setTimeout(() => ring(w, '#fff3c0'), 160); setTimeout(() => ring(w, COL.X), 320);
          const f = h('i', 'po-flash x'); pv.append(f); setTimeout(() => f.remove(), 900); pv.classList.add('shk'); setTimeout(() => pv.classList.remove('shk'), 250);
          w.classList.add('hero');
        }
      }, 260);
      if (big) {
        setTimeout(() => {
          w.classList.remove('hero'); pv.classList.remove('dim'); rays.classList.remove('on'); locked = false;
        }, R === 'X' ? 1600 : 900);
      }
      if (--left === 0) setTimeout(finish, big ? (R === 'X' ? 1700 : 1000) : 500);
    }

    function zoom(id) {
      const z = h('div', 'po-zoom'), c = mkCard(id); c.style.setProperty('--cw', Math.min(230, innerWidth * 0.6) + 'px');
      z.append(c, h('div', 'po-zd', cardInfoHTML(CARDS[id]) + '<div class="dm">' + RARNAME[rarity(CARDS[id])] + '</div>')); z.onclick = () => z.remove(); pv.append(z); sfx('click');
    }
    function finish() {
      hint.textContent = ''; btns.innerHTML = '';
      const ok = h('button', 'btn big', 'Guardar na coleção');
      ok.onclick = () => { pv.classList.add('hidden'); pv.classList.remove('po', 'dim', 'shk'); done(); };
      btns.append(ok);
      if (Save.coins >= p.custo) { const again = h('button', 'btn big alt', 'Abrir outro'); again.onclick = () => { pv.classList.add('hidden'); pv.classList.remove('po', 'dim', 'shk'); CardsUI.busy = false; CardsUI.pack(p.id); }; btns.append(again); }
    }

    function revealAll() {   // vira uma por uma, deixando as melhores para o fim
      const ord = fan.filter(w => !w.classList.contains('up')).sort((a, b) => RAR_ORDER.indexOf(a._R) - RAR_ORDER.indexOf(b._R));
      let t = 0;
      ord.forEach(w => { setTimeout(() => { locked = false; flip(w); }, t); t += 380 + TIER[w._R] + (w._R === 'X' ? 1800 : w._R === 'U' ? 1000 : 0); });
    }

    pk.onclick = () => {
      if (pk.classList.contains('shake2') || opened) return;
      pk.classList.remove('enter'); pk.classList.add('shake2'); hint.textContent = '';
      pk.append(h('i', 'pk-leak'));
      sndPack('pacote-rasgar', 'coin');
      setTimeout(() => {   // o rasgo
        pk.classList.remove('shake2'); pk.classList.add('torn');
        const lk = pk.querySelector('.pk-leak'); if (lk) lk.remove();
        stage.append(h('i', 'po-beam')); setTimeout(() => { const b = stage.querySelector('.po-beam'); if (b) b.remove(); }, 1100);
        const fl = h('i', 'po-flash'); stage.append(fl); setTimeout(() => fl.remove(), 700);
        sparks(stage, 20, '#ffe9a0', 110, -125, true); sparks(stage, 10, '#fff', 80, -125);
        stage.classList.add('kick'); setTimeout(() => stage.classList.remove('kick'), 300);
        fan.forEach((w, i) => {
          stage.append(w);
          setTimeout(() => { w.classList.add('out'); w.addEventListener('animationend', function f(e) { if (e.animationName !== 'porise') return; w.removeEventListener('animationend', f); w.classList.add('set'); }); }, 260 + i * 130);
        });
        setTimeout(() => {
          pk.classList.add('gone'); opened = true; hint.textContent = 'Toque nas cartas para revelar';
          const all = h('button', 'btn alt', 'Revelar todas');
          all.onclick = () => { all.remove(); hint.textContent = ''; revealAll(); };
          btns.append(all);
        }, 260 + fan.length * 130 + 800);
      }, 800);
    };
  };
})();

// música abaixa durante a abertura (como antes)
(function () {
  const _oa = CardsUI.openAnim;
  CardsUI.openAnim = function (p, res, done) {
    if (Music.duck) Music.duck(true);
    return _oa.call(this, p, res, function () { if (Music.duck) Music.duck(false); if (done) done.apply(this, arguments); });
  };
})();

// aviso de turno/log no alto do campo: aparece quando o texto muda e some sozinho
(function () {
  const start = () => {
    const mid = document.getElementById('mid'); if (!mid) return;
    const mo = new MutationObserver(() => {
      if (!mid.textContent.trim()) return;
      mid.classList.remove('show'); void mid.offsetWidth; mid.classList.add('show');
    });
    mo.observe(mid, { childList: true, characterData: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// ===== duelistas: pose de duelo dos líderes + animações do herói (jogar carta no disco / puxar carta do disco) =====
(function () {
  if (typeof Stage === 'undefined') return;
  const mk = src => { const i = new Image(); i.src = src; return i; };
  const HC = mk('img/herocard.png'), DP = mk('img/duelpose.png'), DP2 = mk('img/duelpose2.png'), OC = mk('img/oppcard.png'), OPPROW = { caio2: 0, vera2: 1, alvo: 2, guarda: 3, sol2: 4, leo: 5, mia: 6 }, POSE2 = { leo: 0, mia: 1, perola: 2 };
  const POSEMAP = { caio2: 0, vera2: 1, alvo: 2, guarda: 3, sol2: 4 }, cache = {};
  const p0 = Stage.pose.bind(Stage);
  Stage.pose = function (set, d) {
    const r = p0(set, d);
    if (r !== set.rot[d] || d !== 'west' || !DP.complete || !DP.naturalWidth) return r;
    const nm = Object.keys(CH).find(k => CH[k] === set), ix = POSEMAP[nm];
    if (ix === undefined) {
      const j = POSE2[nm]; if (j === undefined || !DP2.complete || !DP2.naturalWidth) return r;
      if (!cache[nm]) { const cv = document.createElement('canvas'); const z = nm === 'perola' ? 80 : 64; cv.width = cv.height = z; cv.getContext('2d').drawImage(DP2, j * 80 + (80 - z) / 2, (80 - z) / 2, z, z, 0, 0, z, z); cache[nm] = cv; }
      return cache[nm];
    }
    if (!cache[nm]) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; cv.getContext('2d').drawImage(DP, ix * 64, 0, 64, 64, 0, 0, 64, 64); cache[nm] = cv; }
    return cache[nm];
  };
  // Guarda Tomás (usa desenho próprio, fora do conjunto de personagens): pose com o disco de duelo
  const su0 = Stage.setup.bind(Stage);
  Stage.setup = function (oppId) {
    su0(oppId);
    if (oppId !== 'guarda' || !DP.complete || !DP.naturalWidth) return;
    const op = document.querySelector('#dl-opp img'); if (!op) return;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; cv.getContext('2d').drawImage(DP, 3 * 64, 0, 64, 64, 0, 0, 64, 64);
    op.onerror = null; op.src = cv.toDataURL();
  };
  // animação do herói: troca o desenho do duelista quadro a quadro (kind 0 = jogar carta, 1 = puxar carta)
  let busy = null;
  Stage.heroAnim = function (kind, ms) {
    const me = document.querySelector('#dl-me img'); if (!me || !HC.complete || !HC.naturalWidth) return false;
    const idx = (World.gender === 'f' ? 5 : 0) + Math.min(4, Save.rank()), row = idx * 2 + kind;
    if (busy) { clearInterval(busy.t); me.src = busy.orig; }
    const orig = me.src, cv = document.createElement('canvas'); cv.width = cv.height = 60; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    let f = 0; busy = { orig, t: 0 };
    const step = () => {
      if (f >= 16) { clearInterval(busy.t); me.src = orig; busy = null; return; }
      x.clearRect(0, 0, 60, 60); x.drawImage(HC, f * 80 + 10, row * 80 + 9, 60, 60, 0, 0, 60, 60); me.src = cv.toDataURL(); f++;
    };
    step(); busy.t = setInterval(step, ms || 55); return true;
  };
  // o oponente (líderes e NPCs com folha): mesma animação, virado para o outro lado
  let busyO = null;
  const AC = mk('img/alunocard.png'), STU = ["d_safira_m1", "d_safira_m2", "d_safira_m3", "d_safira_m4", "d_safira_m5", "d_safira_f1", "d_safira_f2", "d_safira_f3", "d_safira_f4", "d_safira_f5", "d_rubi_m1", "d_rubi_m2", "d_rubi_m3", "d_rubi_m4", "d_rubi_m5", "d_rubi_f1", "d_rubi_f2", "d_rubi_f3", "d_rubi_f4", "d_rubi_f5", "d_ambar_m1", "d_ambar_m2", "d_ambar_m3", "d_ambar_m4", "d_ambar_m5", "d_ambar_f1", "d_ambar_f2", "d_ambar_f3", "d_ambar_f4", "d_ambar_f5", "d_esm_m1", "d_esm_m2", "d_esm_m3", "d_esm_m4", "d_esm_m5", "d_esm_f1", "d_esm_f2", "d_esm_f3", "d_esm_f4", "d_esm_f5"];
  const oppKey = () => (Duel.opp && typeof TOMAS !== 'undefined' && Duel.opp.name === TOMAS.name) ? 'guarda' : (Duel.mode === 'ai' && Duel.npc ? Duel.npc.spr : null);
  const oppCfg = () => { const k = oppKey(); if (k in OPPROW) return { im: OC, cell: 64, row: OPPROW[k] * 2, two: true }; const j = STU.indexOf(k); return j >= 0 ? { im: AC, cell: 60, row: j, two: false } : null; };
  Stage.oppAnim = function (kind, ms) {
    const c = oppCfg(), im = document.querySelector('#dl-opp img'); if (!c || !im || !c.im.complete || !c.im.naturalWidth) return false;
    if (busyO) { clearInterval(busyO.t); im.src = busyO.orig; }
    const orig = im.src, z = c.cell, cv = document.createElement('canvas'); cv.width = cv.height = z; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
    const rev = !c.two && kind === 1;       // alunos: "puxar carta" = "jogar carta" ao contrário
    let f = 0; busyO = { orig, t: 0 };
    const step = () => { if (f >= 16) { clearInterval(busyO.t); im.src = orig; busyO = null; return; } x.clearRect(0, 0, z, z); x.drawImage(c.im, (rev ? 15 - f : f) * z, (c.row + (c.two ? kind : 0)) * z, z, z, 0, 0, z, z); im.src = cv.toDataURL(); f++; };
    step(); busyO.t = setInterval(step, ms || 55); return true;
  };
  Stage.act = function (side, kind, ms) { return side === 'me' ? this.heroAnim(kind, ms) : this.oppAnim(kind, ms); };
  Stage.hasAnim = function (side) { if (side === 'me') return !!(HC.complete && HC.naturalWidth); const c = oppCfg(); return !!(c && c.im.complete && c.im.naturalWidth > 0); };
  const s0 = Stage.slam;
  Stage.slam = function (side, i, id) {
    if (this.act(side, 0, 45)) { setTimeout(() => s0.call(this, side, i, id), 330); return 330 + 380; }
    return s0.call(this, side, i, id);
  };
})();
