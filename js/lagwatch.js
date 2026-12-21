// Vigia de lag: toda vez que o FPS (janela de 0,5 s) fica abaixo de 58, anota num chat o que pesou no pior quadro da janela.
// Botão "LAG" no topo (ao lado de LOG) abre/fecha o chat; "copiar" leva tudo para a área de transferência.
const Lag = (() => {
  const MAX = 80, TH = 58;
  const L = { on: true, items: [], open: false, el: null, btn: null, box: null, n: 0, t0: 0, worst: 0, snap: null, lastHeap: 0, gcHit: 0, prevRun: '', runChg: '', prevMap: '', mapChg: 0, ctxAt: 0 };
  const hp = () => (performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0);
  const ctx = () => {
    const m = typeof World !== 'undefined' && World.me, mp = typeof World !== 'undefined' && World.map, r = m && m._run;
    const V = typeof Duel !== 'undefined' && Duel.view; return { duel: V ? 'tn' + V.tn + ' lp ' + V.p[0].lp + '/' + V.p[1].lp + ' venc ' + V.winner + ' DOM ' + document.getElementsByTagName('*').length + ' mem ' + Math.round(hp()) + 'MB' : '', run: r ? r.s : '-', mov: m ? (m.moving ? 'andando' : 'parado') : '-', map: mp ? mp.id : '-', pf: r && r.pf ? r.pf.length : 0, tree: mp && mp.trees ? mp.trees.length : 0,
      rain: typeof Clima !== 'undefined' && Clima.cur ? '' : '' };
  };
  function init() {
    const st = document.body; if (!st || L.el) return;
    L.btn = document.createElement('button'); L.btn.textContent = 'LAG'; L.btn.style.cssText = 'position:fixed;right:52px;top:54px;z-index:9998;font:bold 11px monospace;background:#6a2a8a;color:#fff;border:1px solid #caa;border-radius:5px;padding:4px 8px';
    L.btn.onclick = e => { e.stopPropagation(); L.open = !L.open; render(); };
    L.el = document.createElement('div'); L.el.style.cssText = 'position:fixed;left:4px;right:4px;top:34px;max-height:42%;z-index:9999;display:none;flex-direction:column;background:rgba(10,8,18,.9);border:1px solid #96c;border-radius:6px;font:10px/1.3 monospace;color:#ddd';
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:6px;padding:4px;border-bottom:1px solid #54a;align-items:center';
    const mk = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:bold 10px monospace;background:#3a2a5a;color:#fff;border:1px solid #96c;border-radius:4px;padding:3px 7px'; b.onclick = e => { e.stopPropagation(); f(); }; return b; };
    const tt = document.createElement('span'); tt.textContent = 'Vigia de lag (FPS < ' + TH + ')'; tt.style.cssText = 'flex:1;color:#c9f;font-weight:bold';
    bar.append(tt, mk('copiar', () => { const t = L.items.map(i => i.txt).join('\n\n'); try { navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } }), mk('limpar', () => { L.items = []; render(); }), mk('x', () => { L.open = false; render(); }));
    const tg = document.createElement('div'); tg.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-bottom:1px solid #54a;align-items:center';
    const lb = document.createElement('span'); lb.textContent = 'Teste (toque p/ desligar):'; lb.style.cssText = 'color:#c9f'; tg.append(lb);
    [['rio', 'rio'], ['chão', 'chao'], ['árvores', 'arv'], ['sombras', 'sombra'], ['clima', 'clima'], ['borboletas', 'vida'], ['gente', 'gente'], ['terreno', 'terreno']].forEach(([n, k]) => {
      const b = document.createElement('button'); const paint = () => { const off = World.off && World.off[k]; b.textContent = n + (off ? ' OFF' : ''); b.style.background = off ? '#a22' : '#2a5a3a'; };
      b.style.cssText = 'font:bold 10px monospace;color:#fff;border:1px solid #96c;border-radius:4px;padding:3px 7px'; b.onclick = e => { e.stopPropagation(); World.off = World.off || {}; World.off[k] = !World.off[k]; paint(); L.items.push({ txt: 'TESTE: ' + n + (World.off[k] ? ' DESLIGADO' : ' ligado') + ' (a partir daqui)' }); }; paint(); tg.append(b);
    });
    L.box = document.createElement('div'); L.box.style.cssText = 'overflow:auto;padding:4px;white-space:pre-wrap;flex:1';
    L.el.append(bar, tg, L.box); st.append(L.btn, L.el);
  }
  // no mundo: ao lado do LOG, embaixo da barra (antes cobria os botões de salvar e de gráfico); no duelo: à esquerda
  function place() {
    if (!L.btn) return; const d = !!(typeof Duel !== 'undefined' && Duel.view), b = L.btn.style; let k;
    if (L.pd === d && (L.pn = (L.pn || 0) + 1) % 15) return; L.pd = d;   // confere a posição só 4 vezes por segundo
    const o = typeof World !== 'undefined' && World._fps && World._fps.btn, r = o && o.getBoundingClientRect();
    if (d) k = 'auto|6px|200px|';
    else if (r && r.width) k = Math.round(innerWidth - r.left + 6) + 'px|auto|' + Math.round(r.top) + 'px|';
    else k = '||| none';   // celular, cartas, mapa e título: some, para não cobrir as abas
    if (L.pk === k) return; L.pk = k; const q = k.split('|'); if (!q[3]) { b.right = q[0]; b.left = q[1]; b.top = q[2]; } b.display = q[3].trim();
  }
  function render() {
    if (!L.el) return;
    place();
    L.btn.textContent = 'LAG' + (L.items.length ? ' ' + L.items.length : '');
    L.el.style.display = L.open ? 'flex' : 'none';
    if (!L.open) return;
    L.box.textContent = L.items.length ? L.items.map(i => i.txt).join('\n\n') : 'Nenhuma queda de FPS até agora.';
    L.box.scrollTop = L.box.scrollHeight;
  }
  function report(fps, ms) {
    const s = L.snap; if (!s) return;
    const c = s.c, rows = s.parts.map((v, i) => [P.names[i], v]).filter(r => r[1] > 0.05).sort((a, b) => b[1] - a[1]);
    const sumParts = rows.reduce((a, r) => a + r[1], 0), other = Math.max(0, s.js - sumParts), jsTot = s.js;
    let cause;
    const why = [];
    if (s.gc) why.push('coleta de lixo do navegador (a memória caiu ' + s.gc.toFixed(1) + ' MB neste quadro)');
    if (s.runChg) why.push('troca de estado da corrida (' + s.runChg + ')');
    if (s.mapChg) why.push('troca de mapa (carregando)');
    if (jsTot < s.dt * 0.55) why.push('GPU/pintura do navegador: o JS gastou só ' + jsTot.toFixed(1) + ' ms dos ' + s.dt.toFixed(0) + ' ms do quadro');
    else if (rows.length && rows[0][1] > jsTot * 0.35) why.push('"' + rows[0][0] + '" pesou ' + rows[0][1].toFixed(1) + ' ms');
    if (other > Math.max(3, jsTot * 0.4)) why.push('lógica do jogo/atualização (fora do desenho): ' + other.toFixed(1) + ' ms');
    cause = why.length ? why.join(' + ') : 'sem causa clara (variação normal do aparelho/vsync)';
    const d = new Date(), hh = [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
    const top = rows.slice(0, 4).map(r => r[1].toFixed(2) + ' ' + r[0]).join(' · ');
    const txt = hh + ' · ' + fps.toFixed(0) + ' FPS · pior quadro ' + s.dt.toFixed(0) + ' ms (JS ' + jsTot.toFixed(1) + ')\n  causa: ' + cause + '\n  mais pesados: ' + (top || '-') + '\n  ' + (c.duel ? 'DUELO ' + c.duel + ' · ' : '') + c.map + ' · ' + c.mov + ' · corrida ' + c.run + ' · poeiras ' + c.pf + ' · árvores ' + c.tree + '\n  memória: heap ' + Math.round(hp()) + ' MB · canvas ' + (() => { const q = cvInfo(); return q.n + ' (' + q.mb + ' MB, ' + q.big + ' grandes)'; })();
    L.low = fps < 40 ? (L.low || 0) + 1 : 0;
    L.items.push({ txt: txt + (L.low >= 3 && typeof World !== 'undefined' && World.gfx === 'alto' ? '\n  dica: FPS baixo seguido; o botão ALTO no topo troca para MÉD e alivia a GPU' : '') }); if (L.items.length > MAX) L.items.shift();
    render();
  }
  // ---- caixa-preta: grava o estado a cada segundo; se o jogo fechar sozinho, na próxima abertura o chat mostra o último estado ----
  // conta os canvas vivos e o tamanho deles (memória de vídeo/GPU): é o suspeito de o celular matar o jogo
  const CV = []; const _ce = document.createElement.bind(document);
  document.createElement = function (t) { const e = _ce.apply(document, arguments); if (String(t).toLowerCase() === 'canvas') { try { CV.push(new WeakRef(e)); } catch (x) {} } return e; };
  function cvInfo() { let n = 0, px = 0, big = 0, k = 0; for (let i = CV.length - 1; i >= 0; i--) { const c = CV[i].deref(); if (!c) { CV.splice(i, 1); continue; } n++; const v = c.width * c.height; px += v; if (v > 1500000) big++; } return { n, mb: Math.round(px * 4 / 1048576), big }; }
  const KEY = 'dd-blackbox';
  function snap() {
    let d = {}; try {
      const V = typeof Duel !== 'undefined' && Duel.view;
      const ci = cvInfo(); d = { h: new Date().toLocaleTimeString('pt-BR'), heap: Math.round(hp()), canvas: ci.n + ' (' + ci.mb + ' MB, ' + ci.big + ' grandes)', dom: document.getElementsByTagName('*').length,
        map: typeof World !== 'undefined' && World.map ? World.map.id : '-', fps: L.lastFps || 0, tela: (document.querySelector('.screen:not(.hidden)') || {}).id || '-',
        duelo: V ? 'tn' + V.tn + ' vez' + V.turn + ' lp ' + V.p[0].lp + '/' + V.p[1].lp + ' campo ' + V.p.map(q => q.field.filter(Boolean).length).join('/') + ' vencedor ' + V.winner + ' ev ' + (V.ev || []).map(e => e.k).slice(-6).join(',') : '-',
        modo: typeof Duel !== 'undefined' ? Duel.mode : '-', treino: typeof Treino !== 'undefined' && Treino.on ? 'passo' + Treino.step : '-', dica: typeof Tut !== 'undefined' && Tut.cur ? Tut.cur.id : '-' };
    } catch (e) { d = { erro: String(e) }; }
    return d;
  }
  function bb() { try { localStorage.setItem(KEY, JSON.stringify({ ok: 0, d: snap() })); } catch (e) {} }
  function bbCheck() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o && !o.ok) { L.items.push({ txt: 'SESSÃO ANTERIOR FECHOU SOZINHA (travou ou o navegador matou o jogo)\n  último registro: ' + JSON.stringify(o.d) }); render(); }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); o.ok = document.hidden ? 1 : 0; if (!document.hidden) { o.ok = 0; } localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} });
  window.addEventListener('pagehide', () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); o.ok = 1; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} });
  window.addEventListener('error', e => { L.items.push({ txt: 'ERRO DE JS: ' + e.message + ' (' + String(e.filename || '').split('/').pop() + ':' + e.lineno + ')\n  estado: ' + JSON.stringify(snap()) }); render(); });
  window.addEventListener('unhandledrejection', e => { L.items.push({ txt: 'PROMESSA COM ERRO: ' + String(e.reason && e.reason.message || e.reason) }); render(); });
  setTimeout(() => { bbCheck(); bb(); setInterval(bb, 1000); }, 1500);

  // no duelo o loop do mundo para: este relógio próprio mede o FPS e o chat continua valendo lá
  let _pf = 0;
  (function raf(t) { if (_pf && t - (L.lastWorld || 0) > 250 && t - _pf < 400) L.tick(t - _pf, t, 0, true); _pf = t; requestAnimationFrame(raf); })(0);
  L.tick = function (dt, now, jsMs, own) {
    if (!L.on) return; if (!L.el) init(); place();
    if (!own) L.lastWorld = now;
    // tela de carregamento: não conta como lag; vira uma linha própria "CARREGAMENTO" com o tempo total e a pior travada
    const ld = document.getElementById('loading'), ldOn = !!(ld && ld.classList.contains('on'));
    if (ldOn) { if (!L.ld) L.ld = { t: now, w: 0, n: 0, mapa: (typeof World !== 'undefined' && World.map ? World.map.id : '-') }; L.ld.n++; if (dt > L.ld.w && dt < 2000) L.ld.w = dt; }
    else if (L.ld) { const q = L.ld; L.ld = null; L.items.push({ txt: 'CARREGAMENTO ' + q.mapa + ': ' + ((now - q.t) / 1000).toFixed(1) + ' s · pior quadro ' + q.w.toFixed(0) + ' ms · ' + q.n + ' quadros' + (q.w > 120 ? '  ← travada forte (carga de imagens/sombras)' : '') }); if (L.items.length > MAX) L.items.shift(); render(); }
    if (ldOn || (L.ldEnd && now - L.ldEnd < 400)) { L.t0 = now; L.n = 0; L.worst = 0; L.snap = null; if (ldOn) L.ldEnd = now; return; }
    if (!L.t0) { L.t0 = now; L.lastHeap = hp(); }
    L.n++;
    // memória caindo de um quadro para outro = o navegador limpou lixo (coleta) naquele quadro
    const h = hp(), drop = L.lastHeap - h; L.lastHeap = h;
    if (dt > L.worst && dt < 400) {   // ignora pausas de aba escondida
      L.worst = dt; const c = ctx(); L.snap = { dt, js: jsMs, parts: P.fr.slice(), c, gc: drop > 0.8 ? drop : 0, runChg: L.runChg, mapChg: L.mapChg };
    }
    const rs = ctx().run; if (rs !== L.prevRun) { if (L.prevRun) L.runChg = L.prevRun + ' → ' + rs; L.prevRun = rs; L.runFrames = 0; } else if (++L.runFrames > 2) L.runChg = '';
    const mp = ctx().map; if (mp !== L.prevMap) { L.prevMap = mp; L.mapChg = 20; } else if (L.mapChg) L.mapChg--;
    if (now - L.t0 >= 500) {
      const fps = L.n * 1000 / (now - L.t0); L.lastFps = Math.round(fps);
      if (fps < TH && L.worst < 400) report(fps, jsMs);
      L.n = 0; L.t0 = now; L.worst = 0; L.snap = null;
    }
  };
  return L;
})();
