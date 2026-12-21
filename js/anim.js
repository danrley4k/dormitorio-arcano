'use strict';
// ---------- Animações de sprite (PixelLab): folhas de 16 quadros por animal/elemento/estado ----------
// img/anim/<animal>/<elemento>/<estado>.png  (6 linhas: idle, correr, atacar, defender, morrer, invocar; cada linha com 16 quadros quadrados lado a lado, virados para a direita)
// Cartas com "anim":"<animal>" no carddata usam isto no lugar da arte parada; sem folha, cai na arte antiga.
const Anim = {
  FR: 16, BASE: 104, SC: 1.2,                       // BASE = tela do lobo normal; SC = ampliação em campo
  ROW: { idle: 0, correr: 1, atacar: 2, defender: 3, morrer: 4, invocar: 5 },
  MS: { idle: 170, correr: 105, atacar: 90, defender: 120, morrer: 150, invocar: 170 },
  cache: {}, live: new Set(), raf: 0, last: 0,

  has(id) { const c = CARDS[id]; return !!(c && c.anim); },
  url(id, est) { const c = CARDS[id]; return 'img/anim/' + c.anim + '/' + c.el + '/' + (c.estados ? est : 'normal') + '.png'; },
  load(u) {
    let o = this.cache[u]; if (o) return o;
    o = this.cache[u] = { img: new Image(), ok: false, bad: false, size: this.BASE, cbs: [] };
    o.img.onload = () => { o.ok = true; o.size = o.img.naturalHeight / 6; o.cbs.splice(0).forEach(f => f()); };
    o.img.onerror = () => { o.bad = true; o.cbs.splice(0).forEach(f => f()); };
    o.img.src = u; return o;
  },
  preload(id, est) { if (this.has(id)) this.load(this.url(id, est || 'normal')); },

  // cria (ou devolve) o sprite dentro de um holograma
  el(holo) {
    let s = holo.querySelector('.spr'); if (s) return s;
    s = document.createElement('div'); s.className = 'spr'; holo.append(s); return s;
  },
  // toca uma animação; loop=true repete; ao terminar (sem loop) volta ao idle ou chama fim()
  play(holo, id, est, nome, o) {
    o = o || {}; const s = this.el(holo), u = this.url(id, est), rec = this.load(u);
    if (s._a) { this.live.delete(s._a); s._a.vivo = false; }
    const st = s._a = { holo, s, id, est, nome, rec, loop: !!o.loop, i: 0, t: 0, ms: o.ms || this.MS[nome] || 60, fim: o.fim, hold: o.hold, vivo: true };
    const apply = () => {
      if (s._a !== st) return;
      if (rec.bad) { s.style.display = 'none'; const im = holo.querySelector('img'); if (im) im.style.display = ''; return; }
      const k = rec.size / this.BASE * this.SC;
      s.style.backgroundImage = 'url(' + u + ')'; s.style.backgroundSize = (this.FR * 100) + '% 600%'; s.style.backgroundPositionY = (this.ROW[nome] / 5 * 100) + '%';
      s.style.width = s.style.height = 'calc(var(--holo) * ' + k.toFixed(4) + ')';
      s.style.display = 'block'; const im = holo.querySelector('img'); if (im) im.style.display = 'none';
      this.frame(st, 0); this.live.add(st); this.kick();
    };
    if (rec.ok || rec.bad) apply(); else rec.cbs.push(apply);
    return st;
  },
  frame(st, i) { st.i = i; st.s.style.backgroundPositionX = (i / (this.FR - 1) * 100) + '%'; },
  stop(holo) { const s = holo.querySelector('.spr'); if (s && s._a) { this.live.delete(s._a); s._a.vivo = false; s._a = null; } },
  kick() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(t => this.loop(t)); } },
  loop(t) {
    const dt = t - this.last; this.last = t;
    this.live.forEach(st => {
      if (!st.s.isConnected || st.s._a !== st) { this.live.delete(st); st.vivo = false; return; }       // animação substituída por outra: não deixa as duas brigarem pelo mesmo sprite
      st.t += dt;
      while (st.t >= st.ms) {
        st.t -= st.ms;
        if (st.i < this.FR - 1) this.frame(st, st.i + 1);
        else if (st.loop) this.frame(st, 0);
        else { this.live.delete(st); st.vivo = false; if (st.fim) st.fim(); else if (!st.hold && st.s._a === st) this.idle(st.holo, st.id, st.est); break; }
      }
    });
    if (this.live.size) this.raf = requestAnimationFrame(t2 => this.loop(t2)); else this.raf = 0;
  },

  // ----- atalhos usados pelo duelo -----
  idle(holo, id, est) { return this.play(holo, id, est || 'normal', 'idle', { loop: true }); },
  // lado de quem ataca: segue o monstro do campo; o oponente fica espelhado por CSS
  slotHolo(side, i) { const s = Duel.slots[side][i]; return s ? s.querySelector('.holo') : null; },
  estOf(holo) { return holo.dataset.est || 'normal'; },
  ativo(holo, id) { return holo && holo.querySelector('.spr') && holo.dataset.aid === id; },
  // chamado na renderização do slot: garante o sprite certo para a carta/estado
  sync(holo, id, est) {
    if (!this.has(id)) return false;
    const s = holo.querySelector('.spr'), a = s && s._a;
    holo.dataset.aid = id; if (CARDS[id].estados) delete holo.dataset.gl; else holo.dataset.gl = '1';
    if (a && a.id === id && a.est === est && a.vivo) return true;
    if (a && a.id === id && a.est !== est) { a.est = est; if (a.nome !== 'idle' && a.vivo) return true; }
    this.idle(holo, id, est); return true;
  },
  do(side, i, nome, o) {
    const holo = this.slotHolo(side, i); if (!holo || !holo.dataset.aid) return false;
    this.play(holo, holo.dataset.aid, this.estOf(holo), nome, o); return true;
  },
  // fantasma da carta destruída: toca a morte no lugar do dissolver
  morte(side, i, id, est, delay) {
    const slot = Duel.slots[side][i]; if (!slot || !this.has(id)) return false;
    const g = document.createElement('div'); g.className = 'holo ghost anim'; slot.append(g);
    setTimeout(() => this.play(g, id, est || 'normal', 'morrer', { fim: () => g.remove() }), delay || 0);
    setTimeout(() => g.remove(), (delay || 0) + 1600);
    return true;
  },
};
