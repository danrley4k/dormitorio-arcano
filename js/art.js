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
