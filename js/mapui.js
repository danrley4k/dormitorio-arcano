'use strict';
// ---------- Tela de mapa (escolha de destino, estilo Tag Force) ----------
const MapUI = {};
// posição (%) de cada lugar: uma trilha em zigue-zague, da praça (começo) até a Arena (topo)
const LOCS = [
  { id: 'arena',     nome: 'Arena Arcana',    sub: 'Campeonato final',   x: 78,   y: 14.3 },
  { id: 'escola',    nome: 'Sala de Aula',    sub: 'Aulas do dia',       x: 72,   y: 43.8 },
  { id: 'rubi',      nome: 'Dorm. Rubi',      sub: 'Vermelho · nível 1', x: 30,   y: 34.4 },
  { id: 'ambar',     nome: 'Dorm. Âmbar',     sub: 'Amarelo · nível 2',  x: 21.5, y: 49.5 },
  { id: 'safira',    nome: 'Dorm. Safira',    sub: 'Azul · nível 3',     x: 20,   y: 63 },
  { id: 'loja',      nome: 'Loja de Cartas',  sub: 'Pacotes e deck',     x: 60,   y: 63.5 },
  { id: 'esmeralda', nome: 'Dorm. Esmeralda', sub: 'Verde · nível 4',    x: 79,   y: 65 },
  { id: 'campus',    nome: 'Praça Central',   sub: 'Início',             x: 48.8, y: 81.3 },
];

MapUI.init = function () {
  document.getElementById('btn-map').onclick = () => MapUI.open();
  document.getElementById('map-close').onclick = () => MapUI.close();
  const box = document.getElementById('maplocs');
  MapUI.fxInit(box);
  const t = document.createElement('div'); t.id = 'maptitle'; box.parentNode.append(t);
  LOCS.forEach(l => {
    const b = document.createElement('button');
    b.className = 'loc'; b.dataset.id = l.id;
    b.style.left = l.x + '%'; b.style.top = l.y + '%';
    b.innerHTML = '<i>▼</i>';
    b.onclick = () => MapUI.tap(l);
    box.append(b);
  });
};


// animação do mapa: fumaça do vulcão, brilho nas ondas, gaivotas e um barquinho (só roda com o mapa aberto)
MapUI.fxInit = function (box) {
  const cv = document.createElement('canvas'); cv.id = 'mapfx'; cv.width = 128; cv.height = 192; box.append(cv);
  const c = cv.getContext('2d'), W = 128, H = 192, F = MapUI.F = { cv, c, glint: [], smoke: [], t: 0, run: false };
  const im = new Image(); im.src = 'img/map/bg.png';
  im.onload = () => {                                    // acha os pontos de água na própria arte
    const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, r = d[k], g = d[k + 1], b = d[k + 2]; if (b > r + 45 && b >= g - 10 && !(j < 22 && i > 60 && i < 100)) F.glint.push([i, j, Math.random() * 6.3]); }
    F.glint = F.glint.sort(() => Math.random() - .5).slice(0, 70);
  };
};
MapUI.fxStart = function () {
  const F = MapUI.F; if (!F || F.run) return; F.run = true; let last = performance.now();
  const loop = now => {
    if (!F.run) return; const dt = Math.min(.05, (now - last) / 1000); last = now; F.t += dt;
    const c = F.c, t = F.t; c.clearRect(0, 0, 128, 192);
    for (const g of F.glint) { const v = Math.sin(t * 1.6 + g[2]); if (v > .82) { c.fillStyle = v > .95 ? '#ffffffcc' : '#bfeaff99'; c.fillRect(g[0], g[1], 1, 1); if (v > .95) { c.fillRect(g[0] - 1, g[1], 3, 1); } } }
    if (Math.random() < dt * 3.2) F.smoke.push({ x: 49 + Math.random() * 3, y: 14, a: 0, r: 2 + Math.random() * 1.5 });       // fumaça
    F.smoke = F.smoke.filter(p => p.a < 1);
    for (const p of F.smoke) { p.a += dt * .35; p.y -= dt * 7; p.x += dt * (3 + p.a * 5); p.r += dt * 2.2; c.globalAlpha = (1 - p.a) * .5; c.fillStyle = '#6b6470'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.3); c.fill(); c.globalAlpha = (1 - p.a) * .35; c.fillStyle = '#b9b2bf'; c.beginPath(); c.arc(p.x - 1, p.y - 1, p.r * .6, 0, 6.3); c.fill(); }
    c.globalAlpha = 1;
    const bx = 74 + ((t * 2.2) % 56), by = 183 + Math.sin(t * 2) * .8;                                                         // barquinho
    c.fillStyle = '#5a3a1e'; c.fillRect(Math.round(bx) - 3, Math.round(by), 7, 2); c.fillStyle = '#f4efe2'; c.fillRect(Math.round(bx), Math.round(by) - 5, 1, 5); c.fillRect(Math.round(bx) + 1, Math.round(by) - 4, 2, 3);
    c.fillStyle = '#ffffff66'; c.fillRect(Math.round(bx) - 6, Math.round(by) + 2, 3, 1);
    for (let i = 0; i < 3; i++) {                                                                                               // gaivotas
      const u = ((t * (5 + i * 1.5) + i * 47) % 170) - 20, gx = u, gy = 40 + i * 55 + Math.sin(u * .12 + i) * 6, f = Math.sin(t * 9 + i * 2) > 0;
      c.fillStyle = '#fff'; c.fillRect(Math.round(gx), Math.round(gy), 1, 1);
      if (f) { c.fillRect(Math.round(gx) - 2, Math.round(gy) - 1, 2, 1); c.fillRect(Math.round(gx) + 1, Math.round(gy) - 1, 2, 1); } else { c.fillRect(Math.round(gx) - 2, Math.round(gy) + 1, 2, 1); c.fillRect(Math.round(gx) + 1, Math.round(gy) + 1, 2, 1); }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
};
MapUI.fxStop = function () { if (MapUI.F) MapUI.F.run = false; };

// primeiro toque seleciona (mostra o nome), segundo toque no mesmo lugar viaja
MapUI.sel = null;
MapUI.select = function (l) {
  MapUI.sel = l.id;
  document.querySelectorAll('.loc').forEach(b => b.classList.toggle('sel', b.dataset.id === l.id));
  document.getElementById('maptitle').innerHTML = l.nome + '<small>' + l.sub + '</small>';
  if (!Save.canEnter(l.id)) MapUI.info('<b>' + l.nome + '</b> está trancado. ' + gateTxt(l.id) + '.');
  else if (World.map && World.map.id.replace(/2$/, '') === l.id) MapUI.info('<b>' + l.nome + '</b> · você está aqui.');
  else MapUI.info('<b>' + l.nome + '</b> · toque de novo para ir.');
};
MapUI.tap = function (l) {
  if (MapUI.sel === l.id && Save.canEnter(l.id)) return MapUI.pick(l);
  sfx('click'); MapUI.select(l);
};

// a ilha cobre a tela toda (corta um pouco das bordas de mar se a tela for mais estreita)
MapUI.fit = function () {
  const bx = document.getElementById('mapbox'), m = document.getElementById('maplocs'), w = bx.clientWidth, h = bx.clientHeight;
  if (!w || !h) return; const k = Math.max(w / 2, h / 3); m.style.width = (k * 2) + 'px'; m.style.height = (k * 3) + 'px';
};
window.addEventListener('resize', () => MapUI.fit());

MapUI.open = function () {
  if (!World.active || World.locked) return;
  World.locked = true; World.pause();
  MapUI.refresh();
  showScreen('mapscr'); sfx('click'); MapUI.fit();
  const cur = LOCS.find(l => World.map && World.map.id.replace(/2$/, '') === l.id) || LOCS[LOCS.length - 1];
  MapUI.select(cur); MapUI.fxStart();
};
MapUI.close = function () { MapUI.fxStop(); showScreen('world'); World.locked = false; World.resume(); sfx('click'); };

MapUI.refresh = function () {
  document.getElementById('map-prog').textContent = 'PROVAS ' + Save.count() + '/4';
  document.querySelectorAll('.loc').forEach(b => {
    const id = b.dataset.id;
    b.classList.toggle('lock', !Save.canEnter(id));
    b.classList.toggle('here', World.map && World.map.id.replace(/2$/, '') === id);
  });
};
MapUI.info = function (t) { document.getElementById('mapinfo').innerHTML = t; };

MapUI.pick = function (l) {
  sfx('click');
  if (!Save.canEnter(l.id)) { MapUI.info('<b>' + l.nome + '</b> está trancado. ' + gateTxt(l.id) + '.'); return; }
  MapUI.fxStop(); showScreen('world'); World.locked = false; World.resume();
  if (World.map && World.map.id.replace(/2$/, '') === l.id) { toast('Você já está aqui.'); return; }
  World.travel(l.id);
};
