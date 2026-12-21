'use strict';
// ---------- Palco lateral do duelo: fundo, duelistas, cartas viradas e efeitos ----------
const Stage = {
  parts: [], rings: [], beams: [], raf: 0, c: null, g: null, W: 0, H: 0, last: 0,

  init() {
    this.bg = document.getElementById('stagebg'); this.c = document.getElementById('fxc');
    this.g = this.c.getContext('2d');
    addEventListener('resize', () => { if (Duel.built) this.resize(); });
  },
  resize() {
    const f = document.getElementById('field'), r = f.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = r.width; this.H = r.height;
    this.c.width = r.width * dpr; this.c.height = r.height * dpr; this.dpr = dpr;
    this.drawBg();
  },

  // ----- fundo pintado em baixa resolução (pixel art) -----
  // temas: o fundo atrás das plataformas; cartas de campo poderão trocar o tema
  theme: 'espaco',
  drawBg() {
    const k = 2, w = Math.ceil(this.W / k), h = Math.ceil(this.H / k);
    const b = this.bg; b.width = w; b.height = h; const x = b.getContext('2d');
    x.imageSmoothingEnabled = false;
    (this.THEMES[this.theme] || this.THEMES.espaco).call(this, x, w, h);
    this.plataformas(x, w, h);
  },
  THEMES: {
    espaco(x, w, h) {
      let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#02030a'); g.addColorStop(.55, '#070a1c'); g.addColorStop(1, '#0b0a20');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      const neb = (cx, cy, r, col) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, col); q.addColorStop(1, 'transparent'); x.fillStyle = q; x.fillRect(0, 0, w, h); };
      neb(w * .2, h * .25, w * .5, 'rgba(110,50,190,.28)'); neb(w * .85, h * .6, w * .5, 'rgba(30,120,190,.22)'); neb(w * .5, h * .95, w * .6, 'rgba(180,40,120,.16)');
      let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) { const br = rnd(); x.fillStyle = `rgba(${br > .8 ? '190,220,255' : '255,255,255'},${.25 + br * .75})`; const sz = br > .93 ? 2 : 1; x.fillRect(rnd() * w | 0, rnd() * h | 0, sz, sz); }
      for (let i = 0; i < 4; i++) { const sx = rnd() * w | 0, sy = rnd() * h | 0; x.fillStyle = '#fff'; x.fillRect(sx - 2, sy, 5, 1); x.fillRect(sx, sy - 2, 1, 5); }
      // planeta distante
      const pr = w * .09, pxx = w * .86, pyy = h * .16; const pg = x.createRadialGradient(pxx - pr * .3, pyy - pr * .3, pr * .1, pxx, pyy, pr); pg.addColorStop(0, '#6a5cc8'); pg.addColorStop(1, '#14103a'); x.fillStyle = pg; x.beginPath(); x.arc(pxx, pyy, pr, 0, 7); x.fill();
    },
  },
  plataformas(x, w, h) {
    // ilhas flutuantes: lado do oponente (topo), lado do jogador (base) e a arena do meio (vazia)
    const ilha = (cx, cy, rx, ry, esp, col, fill) => {
      x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(cx, cy + esp + ry * .5, rx * .8, ry * .45, 0, 0, 7); x.fill();
      x.fillStyle = '#120c2a'; x.beginPath(); x.ellipse(cx, cy + esp, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.fill();       // casco
      x.fillStyle = '#1d1442'; x.beginPath(); x.ellipse(cx, cy + esp * .5, rx, ry, 0, 0, Math.PI); x.fill();
      x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
      x.strokeStyle = col; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke();
      x.globalAlpha = .45; x.beginPath(); x.ellipse(cx, cy, rx * .72, ry * .7, 0, 0, 7); x.stroke(); x.globalAlpha = 1;
    };
    // uma ilha comprida: lado do jogador (ciano) | arena livre no meio | lado do oponente (rosa)
    const cx = w * .5, cy = h * .76, rx = w * .5, ry = h * .19, esp = h * .045;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(cx, cy + esp + ry * .55, rx * .85, ry * .4, 0, 0, 7); x.fill();
    x.fillStyle = '#120c2a'; x.beginPath(); x.ellipse(cx, cy + esp, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.fill();
    x.fillStyle = '#1d1442'; x.beginPath(); x.ellipse(cx, cy + esp * .5, rx, ry, 0, 0, Math.PI); x.fill();
    const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#1d2f5a'); gr.addColorStop(.42, '#2a2050'); gr.addColorStop(.58, '#2a2050'); gr.addColorStop(1, '#5a2050');
    x.fillStyle = gr; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
    const rim = x.createLinearGradient(0, 0, w, 0); rim.addColorStop(0, '#5ef0ff'); rim.addColorStop(.45, '#b79cff'); rim.addColorStop(.55, '#b79cff'); rim.addColorStop(1, '#ff7ab0');
    x.strokeStyle = rim; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke();
    x.globalAlpha = .4; x.beginPath(); x.ellipse(cx, cy, rx * .82, ry * .78, 0, 0, 7); x.stroke(); x.globalAlpha = 1;
  },

  // ----- duelistas -----
  // pose de duelo (disco no braço): último quadro da animação de início de duelo; sem ela, a pose normal
  pose(set, d) { const a = set.intro && set.intro[d]; return (a && a[a.length - 1]) || set.rot[d]; },
  setup(oppId) {
    const me = document.querySelector('#dl-me img'), op = document.querySelector('#dl-opp img');
    const hs = typeof CH !== 'undefined' && typeof Save !== 'undefined' ? CH['hero_' + 'rasex'[Math.min(4, Save.rank())]] : null;
    if (hs && hs.rot.east) {                           // o herói novo, na cor do rank (recortado como os oponentes)
      const cv = document.createElement('canvas'); cv.width = cv.height = 60; cv.getContext('2d').drawImage(this.pose(hs, 'east'), 10, 9, 60, 60, 0, 0, 60, 60); me.src = cv.toDataURL();
    } else me.src = 'img/char/player/east.png';
    const n = Duel.mode === 'ai' && oppId !== 'guarda' ? Duel.npc : null;
    const set = n && n.spr && typeof CH !== 'undefined' ? CH[n.spr] : null;
    if (set && set.rot.west) {                       // o mesmo desenho do mundo (com a cor do personagem)
      let src = this.pose(set, 'west');
      if (set.g) { src = document.createElement('canvas'); src.width = src.height = 60; src.getContext('2d').drawImage(this.pose(set, 'west'), 10, 9, 60, 60, 0, 0, 60, 60); }   // personagens de 80x80: recorta a margem vazia para o retrato ter o mesmo tamanho de antes
      const im = n.hue ? tinted(src, n.hue) : src;
      op.onerror = null; op.src = im.toDataURL();
      this.resize(); return;
    }
    op.src = 'img/char/' + (oppId || 'guarda') + '/west.png';
    op.onerror = () => { op.onerror = null; op.src = 'img/char/guarda/west.png'; };
    this.resize();
  },
  cast(side) { const e = document.getElementById('dl-' + side); e.classList.remove('cast'); void e.offsetWidth; e.classList.add('cast'); setTimeout(() => e.classList.remove('cast'), 800); },

  // ----- cartas viradas para baixo -----
  fz(side, traps) {
    const box = document.getElementById('fz-' + side), key = traps.map(t => t ? 1 : 0).join('');
    if (box.dataset.k === key) return; box.dataset.k = key; box.innerHTML = '';
    traps.forEach(t => { const c = document.createElement('div'); c.className = 'fc'; box.append(c); if (t) requestAnimationFrame(() => c.classList.add('on')); });
  },
  fzPos(side, i) {
    const c = document.getElementById('fz-' + side).children[i]; return c ? this.rel(c) : null;
  },
  rel(el) {
    const f = document.getElementById('field').getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height / 2, w: r.width, h: r.height };
  },
  slotPos(side, i) { const s = Duel.slots[side][i]; if (!s) return null; const p = this.rel(s); p.y += p.h * .22; return p; },
  rowPos(side) { return this.slotPos(side, 1) || { x: this.W / 2, y: this.H * (side === 'me' ? .8 : .4) }; },
  dlPos(side) { const p = this.rel(document.getElementById('dl-' + side)); p.y -= p.h * .1; return p; },

  // ----- motor de partículas -----
  add(o) { this.parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, age: 0, r: 2, col: '#fff', fade: 1, shape: 'sq', grow: 0, spin: 0 }, o)); this.kick(); },
  ring(x, y, col, rx, dur, flat) { this.rings.push({ x, y, col, rx, dur: dur || 600, age: 0, flat: flat == null ? .35 : flat }); this.kick(); },
  beam(x1, y1, x2, y2, col, dur, w) { this.beams.push({ x1, y1, x2, y2, col, dur: dur || 300, age: 0, w: w || 4 }); this.kick(); },
  pillar(x, y, col, dur, w) { this.beams.push({ x1: x, y1: y, x2: x, y2: y - this.H * .5, col, dur: dur || 700, age: 0, w: w || 30, pillar: true }); this.kick(); },
  flash(col, dur) { this.flashes = (this.flashes || []); this.flashes.push({ col, dur: dur || 260, age: 0 }); this.kick(); },
  kick() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.loop(t)); } },
  loop(t) {
    const dt = Math.max(0, Math.min(50, t - this.last)); this.last = t;
    const g = this.g, d = this.dpr || 1; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, this.W, this.H);
    g.globalCompositeOperation = 'lighter';
    // feixes e pilares
    this.beams = this.beams.filter(b => { b.age += dt; const k = b.age / b.dur; if (k >= 1) return false;
      const a = b.pillar ? Math.sin(k * Math.PI) : 1 - k;
      g.globalAlpha = a; g.strokeStyle = b.col;
      if (b.pillar) { const gr = g.createLinearGradient(0, b.y1, 0, b.y2); gr.addColorStop(0, b.col); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; const w = b.w * (1 - k * .4); g.fillRect(b.x1 - w / 2, b.y2, w, b.y1 - b.y2); g.fillStyle = '#fff'; g.globalAlpha = a * .8; g.fillRect(b.x1 - w * .12, b.y2, w * .24, b.y1 - b.y2); }
      else { g.lineWidth = b.w * (1 - k * .5); g.beginPath(); g.moveTo(b.x1, b.y1); g.lineTo(b.x2, b.y2); g.stroke(); g.lineWidth = b.w * .35; g.strokeStyle = '#fff'; g.stroke(); }
      return true; });
    this.rings = this.rings.filter(r => { r.age += dt; const k = r.age / r.dur; if (k >= 1) return false;
      g.globalAlpha = (1 - k) * .9; g.strokeStyle = r.col; g.lineWidth = 3 * (1 - k) + 1; g.beginPath(); g.ellipse(r.x, r.y, r.rx * k, r.rx * k * r.flat, 0, 0, 7); g.stroke(); return true; });
    this.parts = this.parts.filter(p => { p.age += dt; if (p.age >= p.life * 1000) return false;
      const s = dt / 1000; p.vy += p.g * s; p.x += p.vx * s; p.y += p.vy * s; p.r += p.grow * s; p.rot = (p.rot || 0) + p.spin * s;
      const k = p.age / (p.life * 1000); g.globalAlpha = Math.max(0, (p.fade ? 1 - k : 1)); g.fillStyle = p.col;
      if (p.shape === 'txt') { g.globalAlpha = Math.max(0, 1 - k); g.font = 'bold ' + p.r + 'px sans-serif'; g.fillText(p.t, p.x, p.y); }
      else if (p.shape === 'star') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.r, -p.r * .25, p.r * 2, p.r * .5); g.fillRect(-p.r * .25, -p.r, p.r * .5, p.r * 2); g.restore(); }
      else if (p.shape === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath(); g.moveTo(0, -p.r * 2); g.lineTo(p.r * .7, 0); g.lineTo(0, p.r * 2); g.lineTo(-p.r * .7, 0); g.fill(); g.restore(); }
      else if (p.shape === 'orb') { const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); gr.addColorStop(0, p.col); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      else g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
      return true; });
    (this.flashes = (this.flashes || []).filter(f => { f.age += dt; const k = f.age / f.dur; if (k >= 1) return false; g.globalAlpha = (1 - k) * .55; g.fillStyle = f.col; g.fillRect(0, 0, this.W, this.H); return true; }));
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (this.parts.length || this.rings.length || this.beams.length || this.flashes.length) this.raf = requestAnimationFrame(t2 => this.loop(t2));
    else { this.raf = 0; g.clearRect(0, 0, this.W, this.H); }
  },
  rnd(a, b) { return a + Math.random() * (b - a); },
  spark(x, y, n, col, o) { o = o || {}; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = this.rnd(o.v0 || 30, o.v1 || 140); this.add({ x: x + this.rnd(-(o.sp || 0), o.sp || 0), y, vx: Math.cos(a) * v * (o.hx == null ? 1 : o.hx), vy: Math.sin(a) * v + (o.up || 0), g: o.g || 0, life: this.rnd(.4, o.life || 1), r: this.rnd(o.r0 || 2, o.r1 || 4), col: Array.isArray(col) ? col[i % col.length] : col, shape: o.shape || 'sq', spin: this.rnd(-6, 6) }); } },

  // ----- estilos de combate -----
  // corpo a corpo = corre até o alvo; longo alcance = atira de onde está; voador = paira no ar
  RANGED: new Set(['fada', 'sereia', 'kraken', 'hidra', 'fenix', 'dragao', 'anjo', 'salamandra', 'peixe', 'fagulha', 'aprendiz', 'tita', 'pirilampo', 'vagalume', 'gotinha', 'coruja']),
  FLY: new Set(['ns_gralha', 'ns_dragaoosseo', 'ns_mariposa', 'ns_dragaozinho', 'mr_gaivota', 'mr_pelicano', 'mr_mosquito', 'mr_garca', 'mr_libelula', 'mr_dragaorecife', 'mr_aguaviva', 'mr_lotus', 'ns_dragao', 'ns_corvo', 'ns_fantasma', 'ns_vampira', 'ns_gargula', 'morcego', 'fada', 'dragao', 'fenix', 'anjo', 'pirilampo', 'libelula', 'vagalume', 'coruja']),
  ranged(id) { const c = CARDS[id]; return c && (c.atq ? c.atq === 'longo' : this.RANGED.has(id)); },
  flies(id) { const c = CARDS[id]; return !!(c && (c.voa != null ? c.voa : this.FLY.has(id))); },
  prev: { me: [], opp: [] },
  snap(V) { const o = {}; ['me', 'opp'].forEach(sd => { const p = V.p[sd === 'me' ? Duel.me : 1 - Duel.me]; o[sd] = p.field.map(m => m ? m.id : null); }); this.cur = o; },
  keep() { this.prev = this.cur || this.prev; },
  idOf(V, e) { const m = V.p[e.p].field[e.s]; const sd = e.p === Duel.me ? 'me' : 'opp'; return m ? m.id : (this.prev[sd] || [])[e.s]; },
  hitDur(id) { return this.ranged(id) ? 480 : 520; },
  totDur(id) { return this.ranged(id) ? 1450 : 1300; },

  attack(side, i, tgSide, tg, id) {
    const c = CARDS[id], col = 'rgb(' + ELEM[c.el].glow + ')', from = this.slotPos(side, i);
    const to = tg != null ? this.slotPos(tgSide, tg) : this.dlPos(tgSide); if (!from || !to) return;
    const holo = Duel.slots[side][i].querySelector('.holo'), slot = Duel.slots[side][i];
    const hit = (delay, big) => setTimeout(() => {
      this.spark(to.x, to.y - 10, big ? 22 : 14, [col, '#fff'], { v0: 40, v1: 170, g: 120, life: .7, r0: 2, r1: 5 });
      this.ring(to.x, to.y - 10, col, 50, 380, .6);
      if (tg != null) { const th = Duel.slots[tgSide][tg].querySelector('.holo');
        if (th.dataset.aid) Anim.do(tgSide, tg, 'defender');
        else if (!th.dataset.aid) { th.classList.remove('flinch'); void th.offsetWidth; th.classList.add('flinch'); setTimeout(() => th.classList.remove('flinch'), 400); } }
    }, delay);
    if (this.ranged(id)) {
      // carrega, dispara o projétil e explode no alvo
      this.ring(from.x, from.y - 20, col, 40, 260, .7);
      for (let k = 0; k < 8; k++) setTimeout(() => this.add({ x: from.x + this.rnd(-18, 18), y: from.y - 20 + this.rnd(-18, 18), vx: (from.x - this.W / 2) * -.2, vy: -10, life: .25, r: 5, col, shape: 'orb' }), k * 16);
      const N = 16, el = c.el;
      for (let k = 0; k < N; k++) setTimeout(() => {
        const u = (k + 1) / N, px = from.x + (to.x - from.x) * u, py = from.y - 20 + (to.y - 10 - from.y + 20) * u - Math.sin(u * Math.PI) * (el === 'terra' ? 26 : 8);
        this.add({ x: px, y: py, vx: this.rnd(-10, 10), vy: this.rnd(-10, 10), life: .35, r: el === 'luz' ? 13 : 16, col, shape: 'orb', grow: -14 });
        this.add({ x: px, y: py, life: .15, r: 5, col: '#fff', shape: el === 'sombra' ? 'star' : 'sq', spin: 8 });
        if (el === 'fogo') this.add({ x: px, y: py, vy: -40, life: .5, r: 3, col: '#ffd35e' });
        if (el === 'agua') this.add({ x: px, y: py, vy: 20, g: 90, life: .5, r: 2, col: '#d8f4ff' });
      }, 150 + k * 18);
      hit(150 + N * 18, true);
      if (holo.dataset.aid) Anim.do(side, i, 'atacar', { ms: 72 });
      holo.classList.remove('recoil'); void holo.offsetWidth; holo.classList.add('recoil'); setTimeout(() => holo.classList.remove('recoil'), 400);
    } else {
      // corpo a corpo: corre até o alvo (voadores mergulham)
      const dx = to.x - from.x + (side === 'me' ? -14 : 14), dy = to.y - from.y;
      holo.style.setProperty('--dx', dx * .86 + 'px'); holo.style.setProperty('--dy', dy * .86 + 'px');
      slot.style.zIndex = 30; holo.classList.remove('appear', 'strike'); void holo.offsetWidth; holo.classList.add('strike');
      if (holo.dataset.aid) { Anim.do(side, i, 'correr', { loop: true }); setTimeout(() => Anim.do(side, i, 'atacar', { ms: 66 }), 150); }
      setTimeout(() => { holo.classList.remove('strike'); slot.style.zIndex = ''; }, 1250);
      // rastro de poeira/imagem residual durante a corrida
      for (let k = 0; k < 9; k++) setTimeout(() => this.add({ x: from.x + dx * .86 * (k / 9), y: from.y + dy * .86 * (k / 9) + 10, life: .4, r: 7, col: this.flies(id) ? col : '#b9a9d9', shape: 'orb', vy: -8 }), 60 + k * 30);
      hit(520, false);
    }
  },

  // ----- estados visuais: normal | furia (+ATK) | fortaleza (+DEF) | maxima (os dois) -----
  // quando existir arte própria, ela entra em img/anim/<animal>/<estado>/...; por enquanto aura de reserva
  estado(m) {
    const atk = (m.bonus || 0) > 0 || (m.eq && m.eq.atk > 0), def = m.eq && m.eq.def > 0;
    return atk && def ? 'maxima' : atk ? 'furia' : def ? 'fortaleza' : 'normal';
  },
  transforma(side, i, est) {
    const p = this.slotPos(side, i); if (!p || est === 'normal') return;
    const col = est === 'furia' ? '#ff4a3a' : est === 'fortaleza' ? '#5ec8ff' : '#d86aff';
    this.flash(col, 260); this.ring(p.x, p.y, col, p.w * 1.1, 600); this.ring(p.x, p.y, '#fff', p.w * .7, 420);
    this.pillar(p.x, p.y, col, 600, p.w * .7);
    this.spark(p.x, p.y - 10, 26, [col, '#fff'], { v0: 30, v1: 150, up: -60, g: 80, life: .9, r0: 2, r1: 5 });
    const th = Duel.slots[side][i].querySelector('.holo'); th.classList.remove('trans'); void th.offsetWidth; th.classList.add('trans'); setTimeout(() => th.classList.remove('trans'), 700);
  },

  // ----- carta descendo no campo: voa da mão, bate no chão e solta poeira -----
  slam(side, i, id) {
    const p = this.slotPos(side, i), f = document.getElementById('field'); if (!p || !f || !CARDS[id] || typeof mkCard !== 'function') return 0;
    const c = mkCard(id, { small: true }); c.classList.add('slamcard');
    const cw = 58, ch = 84; c.style.cssText += ';position:absolute;z-index:40;pointer-events:none;left:0;top:0;width:' + cw + 'px;height:' + ch + 'px;--cw:' + cw + 'px';
    f.append(c);
    const d = this.dlPos(side) || { x: this.W / 2, y: side === 'me' ? this.H : 0 };
    const sx = d.x - cw / 2, sy = d.y - ch / 2 - 10, ex = p.x - cw / 2, ey = p.y - ch / 2 + 6;
    // o disco do duelista acende e lança um feixe de luz até o campo
    this.ring(d.x, d.y - 10, '#8ad8ff', 46, 420, .9); this.ring(d.x, d.y - 10, '#fff', 24, 260, .9);
    const col = ['#8ad8ff', '#fff', '#b79cff'];
    for (let k = 0; k < 14; k++) setTimeout(() => { const u = k / 13;
      this.add({ x: d.x + (p.x - d.x) * u, y: d.y - 10 + (p.y - d.y + 10) * u - Math.sin(u * Math.PI) * 30, vx: this.rnd(-12, 12), vy: this.rnd(-12, 12), life: .35, r: 6 - u * 2, col: col[k % 3], shape: 'orb', grow: -10 }); }, k * 22);
    const T = 380, a = c.animate([
      { transform: `translate(${sx}px,${sy}px) scale(.35) rotate(${side === 'me' ? -20 : 20}deg)`, opacity: 0 },
      { transform: `translate(${sx + (ex - sx) * .45}px,${sy + (ey - sy) * .5 - 24}px) scale(1.25) rotate(${side === 'me' ? 10 : -10}deg)`, opacity: 1, offset: .45 },
      { transform: `translate(${ex}px,${ey}px) scale(.92) rotate(0deg)`, opacity: 1 }], { duration: T, easing: 'cubic-bezier(.4,0,.7,.7)', fill: 'forwards' });
    setTimeout(() => {
      this.ring(p.x, p.y + p.h * .12, '#ffe9a8', p.w * .8, 380, .8); this.ring(p.x, p.y + p.h * .12, '#fff', p.w * .45, 260, .9);
      this.spark(p.x, p.y + p.h * .15, 14, ['#d8c8a0', '#fff'], { v0: 30, v1: 120, g: 160, life: .5, r0: 2, r1: 4 });
      f.classList.remove('thud'); void f.offsetWidth; f.classList.add('thud'); setTimeout(() => f.classList.remove('thud'), 200);
      c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => c.remove();
    }, T);
    return T;
  },

  // ----- invocação -----
  summon(side, i, id) {
    const p = this.slotPos(side, i); if (!p) return; const c = ELEM[CARDS[id].el], col = 'rgb(' + c.glow + ')';
    this.ring(p.x, p.y, col, p.w * 1.1, 700); this.ring(p.x, p.y, '#fff', p.w * .7, 500);
    this.pillar(p.x, p.y, col, 800, p.w * .8);
    this.spark(p.x, p.y, 26, [col, '#fff'], { v0: 20, v1: 90, up: -140, g: 120, life: 1, hx: .6, sp: p.w * .3, r0: 2, r1: 4 });
    this.spark(p.x, p.y, 12, '#b9a9d9', { v0: 30, v1: 90, up: -10, g: 20, life: .9, hx: 1.4, r0: 4, r1: 7 });
    const lvl = CARDS[id].lv || 1; if (lvl >= 5) { this.flash(col, 320); const d = Duel.$.duel; d.classList.add('shake'); setTimeout(() => d.classList.remove('shake'), 300); }
  },

  // ----- magias -----
  spell(side, id) {
    const c = CARDS[id], fx = c.fx, dl = this.dlPos(side), opp = side === 'me' ? 'opp' : 'me', od = this.dlPos(opp), mine = this.rowPos(side), theirs = this.rowPos(opp);
    this.cast(side);
    const ring = (p, col, r) => { this.ring(p.x, p.y, col, r || 70, 700); this.ring(p.x, p.y, '#fff', (r || 70) * .6, 500); };
    ring(dl, '#ffd35e', 60);
    switch (fx) {
      case 'heal': for (let i = 0; i < 22; i++) this.add({ x: dl.x + this.rnd(-26, 26), y: dl.y + 10, vy: this.rnd(-80, -30), vx: this.rnd(-12, 12), life: 1.1, r: this.rnd(7, 11), col: '#7dff9a', shape: i % 2 ? 'star' : 'sq', spin: 3 }); ring(dl, '#7dff9a', 80); break;
      case 'burn': { this.beam(dl.x, dl.y, od.x, od.y, '#ff8a3d', 260, 9);
        const fb = { x: dl.x, y: dl.y }; for (let i = 0; i < 14; i++) setTimeout(() => this.add({ x: dl.x + (od.x - dl.x) * i / 14, y: dl.y + (od.y - dl.y) * i / 14, vy: -20, life: .5, r: 9, col: '#ff9a3a', shape: 'orb', grow: -10 }), i * 18);
        setTimeout(() => { this.flash('#ff7a2a', 280); this.spark(od.x, od.y, 36, ['#ff5a2a', '#ffd35e', '#fff'], { v0: 60, v1: 220, g: 160, life: .9, r0: 3, r1: 6 }); this.ring(od.x, od.y, '#ff7a2a', 90, 500); const d = Duel.$.duel; d.classList.add('bigshake'); setTimeout(() => d.classList.remove('bigshake'), 400); }, 280); break; }
      case 'buff': case 'equip': for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 * 2; this.add({ x: mine.x + Math.cos(a) * 34, y: mine.y - 10 + Math.sin(a) * 10, vy: -90 - i * 3, life: 1, r: this.rnd(3, 6), col: i % 2 ? '#ffd35e' : '#ffb86b', shape: 'star', spin: 4 }); } this.pillar(mine.x, mine.y, '#ffd35e', 700, 60); break;
      case 'kill': this.flash('#6a1b9a', 300); for (let k = 0; k < 4; k++) setTimeout(() => this.beam(theirs.x + this.rnd(-20, 20), theirs.y - 220, theirs.x + this.rnd(-14, 14), theirs.y, '#c58bff', 180, 5), k * 90);
        this.spark(theirs.x, theirs.y, 30, ['#9a4bff', '#1a0833', '#fff'], { v0: 40, v1: 180, g: 100, life: .9, r0: 3, r1: 6 }); break;
      case 'draw': for (let i = 0; i < 18; i++) this.add({ x: this.W * .9, y: this.H * .1 + i * 4, vx: -this.rnd(120, 200), vy: (this.H - 20 - this.H * .1) * .4 + this.rnd(-20, 20), life: .9, r: 4, col: '#8fd0ff', shape: 'orb', grow: -2 }); break;
      case 'sleep': for (let i = 0; i < 7; i++) this.add({ x: theirs.x + this.rnd(-40, 40), y: theirs.y - 20, vy: -35, vx: 10, life: 1.4, r: 12 + i * 2, col: '#b6a0ff', shape: 'txt', t: 'Z' }); ring(theirs, '#9a7cff', 90); break;
      case 'revive': this.pillar(mine.x, mine.y, '#ffffff', 900, 80); this.flash('#fff6c8', 400); this.spark(mine.x, mine.y, 30, ['#fff6c8', '#ffd35e'], { v0: 20, v1: 80, up: -150, g: 60, life: 1.2, sp: 30 }); break;
      case 'campo': { const col = c.cel === 'agua' ? '#5ec8ff' : '#ff7a3a'; for (let k = 0; k < 3; k++) setTimeout(() => this.ring(this.W / 2, this.H * .62, col, this.W * .62, 900, .3), k * 220); this.flash(col, 300);
        for (let i = 0; i < 30; i++) this.add({ x: this.rnd(0, this.W), y: this.H * this.rnd(.45, .95), vy: -this.rnd(30, 90), life: 1.3, r: this.rnd(2, 4), col, shape: c.cel === 'agua' ? 'orb' : 'sq' }); break; }
      default: ring(mine, '#b79cff', 80); this.spark(mine.x, mine.y, 20, ['#b79cff', '#fff'], { v1: 120, g: 30, life: .9 });
    }
  },

  // ----- armadilhas -----
  trap(side, slot, id) {
    const c = CARDS[id], fx = c.fx, fc = this.fzPos(side, slot) || this.dlPos(side), opp = side === 'me' ? 'opp' : 'me', atk = this.rowPos(opp), mine = this.rowPos(side);
    this.cast(side);
    const tmp = document.createElement('div'); tmp.className = 'fc flip big'; tmp.style.cssText = 'position:absolute;z-index:62;left:' + (fc.x - fc.w / 2) + 'px;top:' + (fc.y - fc.h / 2) + 'px;opacity:1';
    tmp.innerHTML = '<img alt="" style="width:100%;height:100%;object-fit:cover;image-rendering:pixelated;border-radius:3px;display:none">';
    tmp.firstChild.src = artSrc(id); document.getElementById('field').append(tmp);
    setTimeout(() => { tmp.firstChild.style.display = 'block'; tmp.style.background = '#1a1240'; }, 250); setTimeout(() => tmp.remove(), 900);
    this.ring(fc.x, fc.y, '#ff5d73', 60, 500); this.spark(fc.x, fc.y, 18, ['#ff5d73', '#fff'], { v1: 140, life: .7 }); this.flash('#ff2a4a', 220);
    setTimeout(() => {
      switch (fx) {
        case 'freeze': this.flash('#bfefff', 300); for (let i = 0; i < 22; i++) this.add({ x: atk.x + this.rnd(-34, 34), y: atk.y + this.rnd(-60, 10), vx: this.rnd(-30, 30), vy: this.rnd(-60, 20), g: 160, life: 1.1, r: this.rnd(4, 8), col: i % 3 ? '#bfefff' : '#fff', shape: 'shard', spin: 3 }); this.ring(atk.x, atk.y, '#8fe4ff', 80, 600); break;
        case 'reflect': this.flash('#e8f4ff', 260); this.ring(mine.x, mine.y - 20, '#e8f4ff', 60, 400, 1); setTimeout(() => { this.beam(mine.x, mine.y - 30, atk.x, atk.y - 30, '#fff', 300, 10); this.spark(atk.x, atk.y, 28, ['#fff', '#8fd0ff'], { v0: 60, v1: 200, g: 120, life: .8 }); const d = Duel.$.duel; d.classList.add('shake'); setTimeout(() => d.classList.remove('shake'), 300); }, 220); break;
        case 'destroy': this.beam(atk.x - 60, atk.y - 60, atk.x + 60, atk.y + 30, '#ff3a3a', 260, 8); this.beam(atk.x + 60, atk.y - 60, atk.x - 60, atk.y + 30, '#ff3a3a', 260, 8); this.spark(atk.x, atk.y, 30, ['#ff3a3a', '#fff'], { v0: 60, v1: 220, g: 140, life: .8 }); break;
        case 'thorns': for (let i = 0; i < 12; i++) this.add({ x: atk.x + this.rnd(-40, 40), y: atk.y + 18, vy: -this.rnd(90, 170), life: .5, r: 5, col: '#7dff9a', shape: 'shard' }); break;
        case 'negate': { this.ring(mine.x, mine.y - 30, '#7a9cff', 70, 600, 1); this.ring(mine.x, mine.y - 30, '#fff', 50, 450, 1); this.spark(mine.x, mine.y - 30, 24, ['#7a9cff', '#fff'], { v0: 40, v1: 170, life: .7, shape: 'shard', r0: 2, r1: 4 }); break; }
        default: this.ring(mine.x, mine.y, '#ffd35e', 90, 600); this.spark(mine.x, mine.y, 20, ['#ffd35e', '#fff'], { v1: 140, life: .8 });
      }
    }, 330);
  },
};
