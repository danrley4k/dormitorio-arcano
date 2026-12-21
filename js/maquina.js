// Máquina de pacotes da loja: minijogo de timing (gire a roleta e pare na cápsula certa)
const Maquina = (() => {
  const COST = 60, MAXDAY = 3;
  const used = () => { const L = Life.L; if (!L.mq || L.mq.day !== L.day) L.mq = { day: L.day, n: 0 }; return L.mq; };
  let busy = false;

  function style() {
    if (document.getElementById('mq-css')) return;
    const s = document.createElement('style'); s.id = 'mq-css';
    s.textContent = `#mqv{position:fixed;inset:0;z-index:90;background:rgba(20,8,24,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#fff;font-family:inherit}
#mqv .mq-t{font-size:18px;color:#ffd35e;text-shadow:0 2px 0 #5a2d00;text-align:center;padding:0 14px}
#mqv .mq-ring{position:relative;width:260px;height:260px;border-radius:50%;background:radial-gradient(#3a1f4a 0 38%,#2a1538 39%);border:4px solid #e8a0b4;box-shadow:0 0 24px #e8a0b480}
#mqv .mq-cap{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px solid #1a0a22;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:inset -5px -5px 0 rgba(0,0,0,.25),inset 4px 4px 0 rgba(255,255,255,.35)}
#mqv .mq-ptr{position:absolute;left:50%;top:-14px;margin-left:-14px;width:0;height:0;border-left:14px solid transparent;border-right:14px solid transparent;border-top:26px solid #fff;filter:drop-shadow(0 2px 0 #000);z-index:3}
#mqv .mq-mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;image-rendering:pixelated}
#mqv .mq-leg{font-size:12px;opacity:.85;text-align:center;line-height:1.6}
#mqv .mq-res{font-size:16px;color:#9fe8ff;height:22px}`;
    document.head.append(s);
  }
  const KINDS = [
    { k: 'gold', cor: '#ffd35e', ic: '★', cards: ['S', 'R', 'C', 'C'] },
    { k: 'pack', cor: '#7cc4ff', ic: '▣', cards: ['R', 'C', 'C'] },
    { k: 'one', cor: '#aab0bd', ic: '•', cards: ['C'] },
  ];
  function layout() {                                       // 8 cápsulas: dourada(s), azuis e cinzas (uniforme maior = mais douradas)
    const rk = Save.rank(), gold = rk >= 2 ? [0, 4] : [0];
    return [0, 1, 2, 3, 4, 5, 6, 7].map(i => gold.includes(i) ? KINDS[0] : (i % 2 ? KINDS[1] : KINDS[2]));
  }
  function roll(kind) { return kind.cards.map(r => rollCard(r === 'C' ? undefined : r)); }

  function open() {
    if (busy) return; busy = true; style();
    const u = used(), rk = Save.rank();
    const ov = h('div', ''); ov.id = 'mqv';
    const slots = layout();
    ov.append(h('div', 'mq-t', 'MÁQUINA DE PACOTES'));
    const ring = h('div', 'mq-ring'), spin = h('div', ''); spin.style.cssText = 'position:absolute;inset:0;border-radius:50%';
    slots.forEach((s, i) => {
      const c = h('div', 'mq-cap', s.ic); const a = i * 45 * Math.PI / 180;
      c.style.background = s.cor; c.style.transform = `translate(${Math.sin(a) * 100}px,${-Math.cos(a) * 100}px)`; spin.append(c);
    });
    ring.append(spin, h('div', 'mq-ptr'));
    try { const im = Loja.machineImg(); if (im) { im.className = 'mq-mid'; im.style.width = '84px'; ring.append(im); } } catch (e) { }
    ov.append(ring);
    ov.append(h('div', 'mq-leg', '<span style="color:#ffd35e">★ dourada</span>: pacote com carta Super Rara garantida<br><span style="color:#7cc4ff">▣ azul</span>: pacote de 3 cartas · <span style="color:#aab0bd">• cinza</span>: 1 carta'));
    const res = h('div', 'mq-res', 'Toque em PARAR quando a cápsula estiver na seta!'); ov.append(res);
    const stop = h('button', 'btn big', 'PARAR!'), quit = h('button', 'btn alt', 'Desistir (sem devolver moedas)');
    ov.append(stop, quit); document.body.append(ov);
    Save.addCoins(-COST); u.n++; Save.store();
    let ang = Math.random() * 360, spd = 300 - rk * 28, run = true, last = performance.now();
    const loop = now => { if (!run) return; const dt = Math.min(50, now - last); last = now; ang = (ang + spd * dt / 1000) % 360; spin.style.transform = `rotate(${ang}deg)`; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    const close = () => { run = false; ov.remove(); busy = false; };
    quit.onclick = () => { close(); };
    stop.onclick = () => {
      if (!run) return; run = false; stop.disabled = true; quit.remove();
      const idx = Math.round((((-ang) % 360) + 360) % 360 / 45) % 8, kind = slots[idx];
      try { sfx('coin'); } catch (e) { }
      res.textContent = kind.k === 'gold' ? '★ DOURADA! Pacote especial!' : kind.k === 'pack' ? 'Pacote azul!' : 'Só uma cartinha...';
      setTimeout(() => { close(); reveal(roll(kind), kind); }, 900);
    };
  }

  function reveal(ids, kind) {                               // mostra as cartas no mesmo painel de pacotes da loja
    const out = ids.map(id => ({ id, isNew: !Save.col[id] })); ids.forEach(id => Save.addCard(id)); Save.store();
    const pv = h('div', ''); pv.id = 'mqpk'; pv.style.cssText = 'position:fixed;inset:0;z-index:95;background:#05061af2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:16px'; document.body.append(pv);
    pv.append(h('div', 'pk-title', kind.k === 'gold' ? 'PACOTE DOURADO!' : kind.k === 'pack' ? 'PACOTE DA MÁQUINA!' : 'CARTA DA MÁQUINA'));
    const row = h('div', 'pk-row'); pv.append(row);
    const cards = out.map(r => {
      const w = h('div', 'pk down'), c = mkCard(r.id); c.style.setProperty('--cw', '78px');
      w.append(c, h('div', 'pk-rar r' + rarity(CARDS[r.id]), RARNAME[rarity(CARDS[r.id])] + (r.isNew ? ' · NOVA!' : ''))); row.append(w); return w;
    });
    cards.forEach((w, i) => setTimeout(() => { w.classList.remove('down'); try { sfx(rarity(CARDS[out[i].id]) >= 'U' ? 'revive' : 'spell'); } catch (e) { } }, 500 + i * 600));
    const ok = h('button', 'btn big hidden', 'Guardar na coleção'); ok.onclick = () => pv.remove(); pv.append(ok);
    setTimeout(() => ok.classList.remove('hidden'), 500 + out.length * 600);
  }

  function interact(px, py) {                                // true se o toque foi na máquina
    const p = Loja.machinePos(); if (!p || World.map.id !== 'loja') return false;
    if (Math.hypot(px - p[0], py - (p[1] - 8)) > 46) return false;
    const u = used(), left = MAXDAY - u.n;
    if (left <= 0) { World.dialog({ title: 'Máquina de pacotes', text: 'A máquina está sem cápsulas por hoje. Volte amanhã, depois de dormir!', buttons: [{ label: 'Ok' }] }); return true; }
    if (Save.coins < COST) { World.dialog({ title: 'Máquina de pacotes', text: `Cada giro custa ${COST} moedas e você tem ${Save.coins}. Vença duelos para ganhar mais.`, buttons: [{ label: 'Ok' }] }); return true; }
    World.dialog({ title: 'Máquina de pacotes', text: `Gire a roleta e pare na cápsula certa! Custa ${COST} moedas. Giros restantes hoje: ${left}.`, buttons: [{ label: 'Girar (' + COST + ')', fn: () => setTimeout(open, 30) }, { label: 'Sair', alt: true }] });
    return true;
  }
  return { interact, open };
})();
