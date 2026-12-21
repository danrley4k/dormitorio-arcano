'use strict';

/* ===== maps.js ===== */
'use strict';
const DIR8 = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
// ---------- Mapas: campus externo + interiores (dormitórios e arena) ----------
function rngSeed(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// tiles sólidos
const SOLID_OUT = new Set(['T', '~', 'u', 'r', 'y', 'b', 'g', 's', 'm', 'n', 'o', 'q', 'h']);
const SOLID_IN = new Set(['K', 'C', 'k', 'u', 'd', '#', 'B', 'T', 'P', 'S', 'M', 'L', 'Q', 'X', 'F', 'N', 'Z', 'V', 'Y', 'W']);

// ----- campus (44 x 32) gerado por código -----
function makeCampus() {
  const W = 44, H = 32;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
  const rect = (x1, y1, x2, y2, c) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, c); };

  // caminhos
  rect(3, 16, 40, 17, 'p');   // avenida principal
  rect(14, 15, 29, 20, 'p');  // Pátio da Academia (praça central)
  rect(21, 8, 22, 28, 'p');   // eixo até a arena
  rect(19, 8, 24, 9, 'p');    // praça da arena
  rect(7, 9, 9, 15, 'p');     // Rubi
  rect(34, 9, 36, 15, 'p');   // Âmbar
  rect(7, 26, 9, 28, 'p'); rect(7, 27, 22, 28, 'p');    // Safira
  rect(34, 26, 36, 28, 'p'); rect(21, 27, 36, 28, 'p'); // Esmeralda

  // prédios: telhado (2 linhas) + parede (3 linhas) + porta
  const bld = (x, y, w, roof, wall, door) => {
    rect(x, y, x + w - 1, y + 1, roof);
    rect(x, y + 2, x + w - 1, y + 4, wall);
    set(x + (w >> 1), y + 4, door);
  };
  bld(5, 4, 7, 'r', 'm', '1');
  bld(32, 4, 7, 'y', 'n', '2');
  bld(5, 21, 7, 'b', 'o', '3');
  bld(32, 21, 7, 'g', 'q', '4');
  bld(18, 3, 7, 's', 'h', '5');
  rect(24, 26, 28, 28, 'p'); bld(24, 21, 7, 's', 'h', '6'); set(27, 26, 'p');
  bld(26, 10, 7, 'b', 'o', '7'); rect(29, 15, 29, 15, 'p');

  // lagoa
  for (let y = 18; y < 27; y++) for (let x = 11; x < 21; x++) {
    const dx = (x - 15.5) / 3.6, dy = (y - 22.5) / 2.8;
    if (dx * dx + dy * dy <= 1 && g[y][x] === '.') g[y][x] = '~';
  }

  // árvores nas bordas
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y < 2 || y >= H - 2 || x < 2 || x >= W - 2) g[y][x] = 'T';
  }

  // decoração aleatória (sempre igual)
  const rnd = rngSeed(4242);
  const near = (x, y, r) => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const c = (g[y + j] || [])[x + i];
      if (c && c !== '.' && c !== 'T' && c !== 'u' && c !== 'F' && c !== '~') return true;
    }
    return false;
  };
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    if (g[y][x] !== '.') continue;
    const r = rnd();
    if (!near(x, y, 1)) {
      if (r < 0.12) g[y][x] = 'T';
    }
  }
  // espaços livres para NPCs e ponto de início
  [[14, 15], [13, 19], [24, 10], [22, 18], [21, 18]].forEach(([x, y]) => { if (g[y][x] !== 'p') g[y][x] = '.'; });
  return g.map(r => r.join(''));
}

// ----- interior (25 x 13): lobby, 4 quartos e 2 salas -----
const INTERIOR_ROWS = [
  '#########################',
  '#,T,B,#,T,B,#,T,B,#,T,B,#',
  '#,,,,,#,,,,,#,,,,,#,,,,,#',
  '#,P,,,#,,,P,#,P,,,#,,,P,#',
  '###D#####D#####D#####D###',
  '#.......................#',
  '#.......................#',
  '#.......................#',
  '#########.......#########',
  '#,,SS,,,#.......#,,,SS,,#',
  '#,,,,,,,D.......D,,,,,,,#',
  '#,P,,,,,#.......#,,,,,P,#',
  '############E############',
];

const ROOM_ROWS = {
  rubi: [
  '#########################',
  '#,T,B,#,M,M,#,B,B,#,T,B,#',
  '#,,,,,#,,,,,#,,,,,#,,,,,#',
  '#,P,,,#,,,P,#,P,,,#,,,P,#',
  '###D#####D#####D#####D###',
  '#.M...M...........M....M#',
  '#.......................#',
  '#.....M...........M.....#',
  '#########.......#########',
  '#,,M,M,,#.......#,,,,,,,#',
  '#,,,,,,,D.......D,,,,,,,#',
  '#,M,,,M,#.......#,,,,,P,#',
  '############E############',
],
  ambar: [
  '#########################',
  '#,X,T,#,L,L,#,X,X,#,T,L,#',
  '#,,,,,#,,,,,#,,,,,#,,,,,#',
  '#,P,,,#,,,P,#,P,,,#,,,P,#',
  '###D#####D#####D#####D###',
  '#L...L.L.........L.L...L#',
  '#.......................#',
  '#.T.T.T...........T.T.T.#',
  '#########.......#########',
  '#,X,X,X,#.......#,T,T,T,#',
  '#,,,,,,,D.......D,,,,,,,#',
  '#,L,,,L,#.......#,,T,,L,#',
  '############E############',
],
  safira: [
  '#########################',
  '#,L,B,#,L,L,#,Q,B,#,L,T,#',
  '#,,,,,#,,,,,#,,,,,#,,,,,#',
  '#,P,,,#,,,P,#,P,,,#,,,P,#',
  '###D#####D#####D#####D###',
  '#L...L.L....Q....L.L...L#',
  '#.......................#',
  '#.SS................SS..#',
  '#########.......#########',
  '#,L,L,L,#.......#,SS,Q,,#',
  '#,,,,,,,D.......D,,,,,,,#',
  '#,P,,,Q,#.......#,,,,,P,#',
  '############E############',
],
  esmeralda: [
  '#########################',
  '#,F,B,#,F,F,#,P,F,#,F,B,#',
  '#,,,,,#,,,,,#,,,,,#,,,,,#',
  '#,P,,,#,,,P,#,P,,,#,,,P,#',
  '###D#####D#####D#####D###',
  '#F...F.F.........F.F...F#',
  '#...........N...........#',
  '#P...F.............F...P#',
  '#########.......#########',
  '#,F,F,F,#.......#,F,F,F,#',
  '#,,,,,,,D.......D,,,,,,,#',
  '#,P,,,P,#.......#,P,,,P,#',
  '############E############',
],
  arena: [
  '#########################',
  '#,Z,T,#,Z,,Z,,Z,Z,#,T,Z,#',
  '#,,,,,#,,V,,#,,,,,#,,,,,#',
  '#,P,,,#,,,P,#,P,,,#,,,P,#',
  '###D#####D#####D#####D###',
  '#Z....Z.....Y.....Z....Z#',
  '#.......................#',
  '#.....Z...........Z.....#',
  '#########.......#########',
  '#,Z,Y,Z,#.......#,Z,Y,Z,#',
  '#,,,,,,,D.......D,,,,,,,#',
  '#,P,,,,,#.......#,,,,,P,#',
  '############E############',
],
};

const THEMES = {
  refeitorio: { carpet: ['#c99a5c', '#b78848', '#a07038'], face: '#dcc9a0', hi: '#efe0bb', ln: '#c3ab7e', base: '#9a6a40', top: '#4a2f1c', top2: '#5c3a22', plank: ['#c99a5c', '#b9894d', '#9a6a3a'] },
  rubi:   { carpet: ['#8f3b3b', '#9e4646', '#6f2a2a'], face: '#a85252', hi: '#c46a6a', ln: '#7f3636', base: '#5a2020', top: '#2a1010', top2: '#3a1818' },
  ambar:  { carpet: ['#8f7a2e', '#a38b38', '#6f5e1c'], face: '#b09a45', hi: '#d4be63', ln: '#8a7630', base: '#5a4a14', top: '#2a2208', top2: '#3a300e' },
  safira: { carpet: ['#3b4a8f', '#44559e', '#2f3c78'], face: '#4a5199', hi: '#6a72c4', ln: '#3a4080', base: '#2a2f66', top: '#1b1f45', top2: '#272c5e' },
  esmeralda: { carpet: ['#2f7a4a', '#388a55', '#215c36'], face: '#3f8a58', hi: '#62b078', ln: '#2f6a44', base: '#1c4a2c', top: '#0e2a18', top2: '#163a22' },
  loja:   { carpet: ['#6a3f7a', '#78498a', '#4f2c5e'], face: '#7a4f8c', hi: '#a070b8', ln: '#5a3a6e', base: '#3a2250', top: '#1c1028', top2: '#2a1838' },
  arena:  { carpet: ['#5a3a7a', '#684688', '#43285c'], face: '#6a4a8a', hi: '#8a6aae', ln: '#503a6e', base: '#3a2850', top: '#1c1228', top2: '#2a1c3a' },
};

const S1 = [3, 2], S2 = [9, 2], S3 = [15, 2], S4 = [21, 2];
function npc(id, name, spr, hue, slot, skill, hello, win, tier) {
  return { id, name, spr, hue, x: slot[0], y: slot[1], dir: 'south', skill, tier, hello, win: win || 'Boa partida! Você é mais forte do que parece.' };
}

const SHOP_ROWS = [
  '###############',
  '#.............#',
  '#.............#',
  '#..PTTT.TTTP..#',
  '#.............#',
  '#.SS.......SS.#',
  '#.............#',
  '#.P.........P.#',
  '#######E#######',
];

const CLASS_ROWS = [
  '###############',
  '#.............#',
  '#.............#',
  '#.............#',
  '#..TTT...TTT..#',
  '#.............#',
  '#..TTT...TTT..#',
  '#.P.........P.#',
  '#######E#######',
];

const NPC_STYLE_EXTRA = {};
const MAPS = {
  campus: {
    id: 'campus', name: 'Praça Central', kind: 'out', rows: makeCampus(),
    spawn: [22, 18],
    labels: [['Rubi', 8.5, 3.6], ['Âmbar', 35.5, 3.6], ['Safira', 8.5, 20.6], ['Esmeralda', 35.5, 20.6], ['Arena', 21.5, 2.6], ['Loja', 27.5, 20.6], ['Escola', 29.5, 9.6]],
    blds: [[5, 4, 0], [32, 4, 50], [5, 21, 210], [32, 21, 110], [18, 3, 270], [24, 21, 320], [26, 10, 200]],
    warps: { '1': 'rubi', '2': 'ambar', '3': 'safira', '4': 'esmeralda', '5': 'arena', '6': 'loja', '7': 'escola' },
    npcs: [
    ],
  },
  rubi: {
    id: 'rubi', name: 'Dormitório Rubi', color: 'Vermelho', tier: 1, kind: 'in', theme: 'rubi', rows: ROOM_ROWS.rubi, exit: '1', spawn: [12, 11], spots: [{ id: 'bed', x: 4, y: 1 }],
    npcs: [
      npc('nico', 'Nico', 'nico2', 0, S2, 0.5, 'Fala, calouro! Aposto que você não aguenta três turnos contra mim.'),
      npc('ruby', 'Ruby', 'ruby2', 0, S4, 0.68, 'Eu sou a capitã do Rubi, o primeiro degrau. Se me vencer, o Âmbar abre para você.'),
    ],
  },
  ambar: {
    id: 'ambar', name: 'Dormitório Âmbar', color: 'Amarelo', tier: 2, kind: 'in', theme: 'ambar', rows: ROOM_ROWS.ambar, exit: '2', spawn: [12, 11],
    npcs: [
      npc('clara', 'Clara', 'clara2', 0, S2, 0.62, 'Estudei todas as cartas de Luz. Vamos ver se serve de alguma coisa.'),
      npc('sol', 'Prof. Sol', 'sol2', 0, S4, 0.8, 'No Âmbar a luz sempre vence a sombra. Pelo menos nos meus duelos.'),
    ],
  },
  safira: {
    id: 'safira', name: 'Dormitório Safira', color: 'Azul', tier: 3, kind: 'in', theme: 'safira', rows: ROOM_ROWS.safira, exit: '3', spawn: [12, 11],
    npcs: [
      npc('bruno', 'Bruno', 'bruno2', 0, S2, 0.72, 'Calma, eu sou grandão mas sou gentil. Dentro do duelo, nem tanto.'),
      npc('marina', 'Marina', 'marina2', 0, S4, 0.86, 'A maré sobe devagar e leva tudo. Cuidado com o Kraken.'),
    ],
  },
  esmeralda: {
    id: 'esmeralda', name: 'Dormitório Esmeralda', color: 'Verde', tier: 4, kind: 'in', theme: 'esmeralda', rows: ROOM_ROWS.esmeralda, exit: '4', spawn: [12, 11],
    npcs: [
      npc('pedro', 'Pedro', 'pedro2', 0, S2, 0.8, 'Aqui na Esmeralda ninguém tem pressa. Eu só jogo devagar e certeiro.'),
      npc('flora', 'Dona Flora', 'flora2', 0, S4, 0.94, 'As raízes são lentas, mas ninguém escapa delas.'),
    ],
  },
  arena: {
    id: 'arena', name: 'Arena Arcana', tier: 5, kind: 'in', theme: 'arena', rows: ROOM_ROWS.arena, exit: '5', spawn: [12, 11], spots: [{ id: 'cage', x: 9, y: 2 }],
    npcs: [
      npc('caio', 'Caio', 'caio2', 0, S1, 0.92, 'Veterano da Arena. Pouca gente me impressiona.'),
      npc('vera', 'Vera', 'vera2', 0, S3, 0.92, 'Cada duelo aqui conta pontos. Não vou pegar leve.'),
      npc('alvo', 'Mestre Alvo', 'alvo', 0, S4, 1, 'Poucos passam pela minha porta. Menos ainda saem vitoriosos.', 'Impossível... Você é o novo campeão do Dormitório Arcano!'),
    ],
  },
  escola: {
    id: 'escola', name: 'Sala de Aula', kind: 'in', theme: 'safira', rows: CLASS_ROWS, exit: '7', spawn: [7, 6],
    npcs: [
      { id: 'profsol', name: 'Prof. Sol', spr: 'sol2', hue: 0, x: 7, y: 2, dir: 'south', aula: true, hello: 'Bom dia, turma! Sentem-se. Hoje a aula é sobre o jogo, e a prova de vocês vem depois.' },
    ],
  },
  loja: {
    id: 'loja', name: 'Loja de Cartas', kind: 'in', theme: 'loja', rows: Loja.rows, exit: '6', spawn: [15, 19],
    npcs: [
      { id: 'perola', name: 'Dona Pérola', spr: 'perola', hue: 0, x: 13.3, y: 3.5, dir: 'south', shop: true, hello: 'Bem-vindo à minha loja! Pacotes novos chegaram hoje. Quer dar uma olhada?' },
    ],
  },
};

// campus: NPCs de treino (sem líderes)
MAPS.campus.npcs.push(
  npc('leo', 'Léo', 'leo', 0, [14, 15], 0.5, 'Ei! Estou treinando antes da aula. Topa uma partida rápida?', 'Nossa, você é bom! Tente o Dormitório Rubi, lá tem gente forte.', 1),
  npc('mia', 'Mia', 'mia', 0, [13, 19], 0.58, 'Dizem que a Fada Lanterna só aparece para quem não tem medo do escuro.', 'Hm, anotado. Você joga bem no escuro.', 1),
  npc('tomas', 'Guarda Tomás', 'guarda', 0, [24, 10], 0.8, 'A Arena só abre para quem passar por todos os dormitórios, do Rubi até a Esmeralda. Quer treinar comigo antes?', 'Pode passar. Boa sorte na jornada.', 3),
);
// ----- dormitórios como no Duel Links: o prédio visto de fora, com varanda no 2º andar, escada externa e uma porta
// para cada pessoa. O refeitório é uma sala à parte. Cada cor é mais caprichada que a anterior. -----
(function () {
  const W = 46, SX = W - 4, DX = [2, 6, 10, 14, 18, 22, 26, 30, 34, 38], DCH = d => d < 10 ? String(d) : '0', UCH = d => 'fghijklmno'[d - 1], NP = DX.length;                       // x (em tiles) de cada porta, 2 tiles de largura
  const wall = n => '#'.repeat(W).repeat(1).slice(0, W);
  const mk = (cells) => cells.join('');
  const rowOf = (fill, edge, put) => { const a = Array(W).fill(fill); a[0] = edge; a[W - 1] = edge; Object.keys(put || {}).forEach(x => { a[+x] = put[x]; }); return a.join(''); };
  const doorsRow = (digits, extra) => {            // digits: {1: true...} portas abertas; cada porta ocupa 2 tiles
    const put = Object.assign({}, extra);
    DX.forEach((x, i) => { if (digits[i + 1]) { put[x] = DCH(i + 1); put[x + 1] = DCH(i + 1); } });
    return rowOf('#', '#', put);
  };
  const NOMES = { rubi: 'Dormitório Rubi', ambar: 'Dormitório Âmbar', safira: 'Dormitório Safira', esmeralda: 'Dormitório Esmeralda' };
  // quem mora em cada porta: [id do npc, andar, porta]. O primeiro de cada lista já existe; os outros são novos.
  const MORADORES = {
    rubi:      { A: 'nico',  B: ['kai',  'Kai',  'leo',  30, 0.52, 'fogo', 'agro', 'Ei! Esse é o MEU quarto. Mas se quiser duelar, pode entrar.'], C: ['lia',   'Lia',   'mia',  20, 0.55, 'fogo', 'def', 'Tô estudando para a prova. Dá pra duelar um pouquinho, vai.'], L: 'ruby', hs: 0, hh: 20, sk0: 0.5 },
    ambar:     { A: 'clara', B: ['davi', 'Davi', 'bruno2', 60, 0.66, 'luz', 'mix', 'No Âmbar a gente estuda de manhã e duela de tarde.'], C: ['nina', 'Nina', 'mia', 60, 0.68, 'luz', 'def', 'Cuidado com as estantes, tem carta velha atrás de tudo.'], L: 'sol', hs: 2, hh: 80, sk0: 0.62 },
    safira:    { A: 'bruno', B: ['teo',  'Teo',  'pedro2', 200, 0.76, 'agua', 'agro', 'A Safira tem os melhores aquários e os piores perdedores.'], C: ['iara', 'Iara', 'clara2', 200, 0.78, 'agua', 'mix', 'Silêncio, o peixe está dormindo. Mas o duelo, não.'], L: 'marina', hs: 4, hh: 160, sk0: 0.72 },
    esmeralda: { A: 'pedro', B: ['enzo', 'Enzo', 'nico2', 100, 0.84, 'terra', 'agro', 'Aqui as raízes são fundas. Você vai tropeçar.'], C: ['bia', 'Bia', 'vera2', 100, 0.86, 'terra', 'mix', 'O jardim é bonito, o meu baralho é mais.'], L: 'flora', hs: 6, hh: 260, sk0: 0.8 },
  };
  const DECR = {   // decoração do quarto de cada cor
    rubi: { 3: 'M', 9: 'M' }, ambar: { 3: 'L', 9: 'L' }, safira: { 3: 'Q', 9: 'Q' }, esmeralda: { 3: 'F', 9: 'F' },
  };
  const roomRows = (id, bed) => {   // quarto grande: 17 x 9 tiles (andar livre de 15 x 7 mais a linha da porta)
    const d = DECR[id], line = (y, put) => { const a = ('#' + ','.repeat(15) + '#').split(''); Object.keys(put || {}).forEach(x => { a[+x] = put[x]; }); return a.join(''); };
    const o = d[3] === 'L' ? 'Q' : 'L';
    const rows = ['#'.repeat(17), line(1, { 1: 'T', 3: 'B', 7: 'Q', 12: d[9], 14: o, 15: 'P' }), line(2), line(3)];
    const mid = { 4: { 2: d[3], 14: d[9] }, 9: { 2: o, 14: 'Q' }, 14: { 2: d[9], 14: d[3] }, 18: { 1: 'P', 15: 'P' } };   // móveis soltos no quarto, todos de frente (south)
    for (let y = 4; y <= 19; y++) rows.push(line(y, mid[y] || {}));
    rows.push('#'.repeat(8) + 'E' + '#'.repeat(8));
    return rows;
  };
  Object.keys(MORADORES).forEach(id => {
    const m = MAPS[id], M = MORADORES[id];
    const lider = m.npcs.find(n => n.id === M.L), alunoA = m.npcs.find(n => n.id === M.A);
    const mkNpc = t => { const n = npc(t[0], t[1], t[2], t[3], [6, 3], t[4], t[7]); n.el = t[5]; n.style = t[6]; return n; };
    const nB = mkNpc(M.B), nC = mkNpc(M.C);
    // ----- térreo: pátio, portas 1 (refeitório), 2 (A), 3 (B), 4 (seu quarto no Rubi), escada à direita -----
    const open1 = {}; for (let d = 1; d <= NP; d++) open1[d] = 1;
    const W1 = 74, H1 = 52, g = Array.from({ length: H1 }, () => Array(W1).fill('.'));
    const put = (x, y, ch) => { if (g[y] && g[y][x] === '.') g[y][x] = ch; };
    for (let y = 0; y <= 11; y++) for (let x = 0; x < W; x++) g[y][x] = '#';
    const AX = W, AW = 14, ADOOR = AX + 6;                                   // anexo do refeitório, colado no fim do prédio
    for (let y = 0; y <= 11; y++) for (let x = AX; x < AX + AW; x++) g[y][x] = '#';
    g[11][ADOOR] = g[11][ADOOR + 1] = 'R';
    DX.forEach((x, i) => { if (open1[i + 1]) { g[11][x] = g[11][x + 1] = DCH(i + 1); } });
    DX.forEach((x, i) => { g[4][x] = g[4][x + 1] = UCH(i + 1); });           // portas do 2º andar (varanda)
    for (let y = 5; y <= 6; y++) for (let x = 1; x < W - 1; x++) g[y][x] = '.';   // varanda andável
    for (let y = 8; y <= 11; y++) g[y][SX + 1] = '.';                             // escada: só o meio dos degraus é andável
    for (let x = SX; x < SX + 3; x++) g[7][x] = '.';                             // patamar no topo, junto à varanda
    for (let y = 0; y < H1; y++) { g[y][0] = '#'; g[y][W1 - 1] = '#'; }
    for (let x = 0; x < W1; x++) g[H1 - 1][x] = '#';
    g[H1 - 1][22] = 'E'; g[H1 - 1][23] = 'E';
    const PATHS = [[22, 12, 2, 39], [2, 12, W - 2 + AW, 2], [SX - 1, 12, 5, 3], [24, 30, 46, 2], [58, 14, 2, 17], [10, 30, 14, 2], [10, 14, 2, 17]];
    let seed = 7 + id.length * 13; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    // trilhas de terra com curvas suaves (largura e posição variam), cruzamentos alargados em pracinhas
    const pset = new Set(), ph = [rnd() * 6, rnd() * 6, rnd() * 6];
    const wob = t => Math.round(0.9 * Math.sin(t * 0.11 + ph[0]) + 0.6 * Math.sin(t * 0.05 + ph[1]));
    const addP = (x, y) => { if (x > 0 && y > 0 && x < W1 - 1 && y < H1 - 1) pset.add(x + ',' + y); };
    PATHS.forEach((q, qi) => {
      if (qi === 1 || qi === 2) { for (let y = q[1]; y < q[1] + q[3]; y++) for (let x = q[0]; x < q[0] + q[2]; x++) addP(x, y); return; }   // calçada diante do prédio: reta
      const vert = q[3] > q[2];
      for (let t = 0; t < (vert ? q[3] : q[2]); t++) {
        let o = wob(t + qi * 17), pos = (vert ? q[1] : q[0]) + t;
        if (vert && (pos < 17 || pos > H1 - 9)) o = 0;
        const wd = (vert ? q[2] : q[3]) + (Math.sin(t * 0.37 + ph[2] + qi) > 0.75 ? 1 : 0);
        for (let k = 0; k < wd; k++) vert ? addP(q[0] + o + k, pos) : addP(pos, q[1] + o + k);
      }
    });
    [[23, 31, 3], [55, 31, 3], [11, 31, 3], [23, 47, 3], [SX + 1, 16, 2], [23, 21, 2]].forEach(([cx, cy, rr]) => { for (let y = cy - rr; y <= cy + rr; y++) for (let x = cx - rr; x <= cx + rr; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= rr * rr + 1) addP(x, y); });
    const onPath = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (pset.has((x + i) + ',' + (y + j))) return true; return false; };
    // ---- o rio: desce pelo lado leste, com curvas; a trilha atravessa por uma ponte ----
    const rph = [rnd() * 6, rnd() * 6], rxc = [], rhw = [], wset = new Set();
    for (let y = 0; y < H1; y++) { rxc[y] = Math.round(66 + 1.6 * Math.sin(y * 0.13 + rph[0]) + 0.8 * Math.sin(y * 0.29 + rph[1])); rhw[y] = (Math.sin(y * 0.11 + rph[1]) > 0.55 && rxc[y] <= 66) ? 3 : 2; }
    let yb = 30; for (let y = 28; y <= 34; y++) if (pset.has('52,' + y) && pset.has('52,' + (y + 1))) { yb = y; break; }
    for (let y = yb - 4; y <= yb + 6; y++) { rhw[y] = 2; rxc[y] = rxc[yb]; }
    for (let y = 0; y < H1 - 1; y++) for (let x = rxc[y] - rhw[y]; x <= rxc[y] + rhw[y]; x++) {
      if (y === yb || y === yb + 1) { g[y][x] = '.'; continue; }
      if (g[y][x] !== undefined && x > 0 && x < W1 - 1) { g[y][x] = 'w'; wset.add(x + ',' + y); }
    }
    for (let x = 52; x <= rxc[yb] + 6 && x < W1 - 1; x++) { addP(x, yb); addP(x, yb + 1); }
    // ---- o pátio: árvores de vários tipos em bosquinhos, arbustos, bancos, lampiões, flores e pedras ----
    const YARD = [], DECAL = [], taken = [];
    const nearW = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (wset.has((x + i) + ',' + (y + j))) return true; return false; };
    const free = (x, y, rr, shore) => { if ((!shore && nearW(x, y)) || x < 1 || y < 1 || x >= W1 - 1 || y >= H1 - 2 || g[y][x] !== '.' || onPath(x, y) || (x < W + 1 && y < 15) || (rr === 3 && x >= SX - 8 && x <= SX + 7 && y < 24) || (x > 18 && x < 28 && y > H1 - 8)) return false; return !taken.some(t => (t[0] - x) * (t[0] - x) + (t[1] - y) * (t[1] - y) < rr * rr); };
    const pondNear = (x, y) => id === 'safira' && x > 43 && x < 61 && y > 19 && y < 32;
    const place = (k, x, y, rr, tw) => { tw = tw || 1; if (!free(x, y, rr) || (tw === 2 && !free(x + 1, y, rr)) || pondNear(x, y)) return false; YARD.push({ k, x, y }); g[y][x] = 'y'; if (tw === 2) g[y][x + 1] = 'y'; taken.push([x, y]); return true; };
    // lampiões ao longo das trilhas principais
    for (let y = 17; y < H1 - 6; y += 7) { let x = 18; while (x < 30 && !pset.has(x + ',' + y)) x++; if (x < 30) { place('lampiao', x - 1, y, 5); let x2 = x; while (pset.has(x2 + ',' + y)) x2++; place('lampiao', x2, y + 3, 5); } }
    for (let x = 30; x < 68; x += 8) { let y = 28; while (y < 34 && !pset.has(x + ',' + y)) y++; if (y < 34) { place('lampiao', x, y - 1, 5); let y2 = y; while (pset.has(x + ',' + y2)) y2++; place('lampiao', x + 4, y2, 5); } }
    for (let x = 6; x < W - 2; x += 9) if (Math.abs(x - SX - 1) > 5) place('lampiao', x, 14, 5);
    // juncos e taboas na margem da água
    for (let y = 3; y < H1 - 3; y += 3 + Math.floor(rnd() * 3)) { if (Math.abs(y - yb) < 3) continue; const l = rxc[y] - rhw[y] - 1, rr = rxc[y] + rhw[y] + 1; if (free(l, y, 3, true) && wset.has((l + 1) + ',' + y)) { YARD.push({ k: 'juncos', x: l, y }); g[y][l] = 'y'; taken.push([l, y]); } if (rnd() < 0.6 && free(rr, y + 1, 3, true) && wset.has((rr - 1) + ',' + (y + 1))) { YARD.push({ k: 'juncos', x: rr, y: y + 1 }); g[y + 1][rr] = 'y'; taken.push([rr, y + 1]); } }
    // bancos ao lado das trilhas, de frente para elas
    [[19, 22], [26, 24], [19, 38], [26, 40], [34, 27], [48, 27], [62, 27], [34, 34], [48, 34], [15, 27], [7, 27], [30, 15], [52, 15]].forEach(([x, y]) => { for (let d = 0; d < 4; d++) if (place('banco', x + d, y, 3, 2)) break; });
    // arbustos na base do prédio
    for (let x = 3; x < W - 1; x += 4 + Math.floor(rnd() * 3)) if (Math.abs(x - SX - 1) > 4) place('arbusto', x, 14, 2);
    // bosquinhos: cada um com um tipo dominante
    const centers = []; for (let i = 0; i < 26; i++) centers.push([3 + rnd() * (W1 - 6), 15 + rnd() * (H1 - 19), rnd()]);
    centers.forEach(([cx, cy, tp]) => {
      const n = 3 + Math.floor(rnd() * 5), dom = tp < 0.4 ? 'carvalho' : tp < 0.7 ? 'pinheiro' : 'betula';
      for (let i = 0; i < n; i++) {
        const x = Math.round(cx + (rnd() - 0.5) * 7), y = Math.round(cy + (rnd() - 0.5) * 6), u = rnd();
        const k = u < 0.6 ? dom : u < 0.75 ? 'arbusto' : ['carvalho', 'pinheiro', 'betula'][Math.floor(rnd() * 3)];
        place(k, x, y, k === 'arbusto' ? 2 : 3);
      }
    });
    place('carvalho', SX - 4, 26, 3); place('carvalho', SX + 3, 27, 3);   // as duas árvores grandes ficam mais abaixo, longe da escada
    // beira do terreno: muro verde de pinheiros e carvalhos
    for (let i = 0; i < 160; i++) { const side = Math.floor(rnd() * 3), t = rnd(); let x, y; if (side === 0) { x = 1 + Math.floor(rnd() * 3); y = 15 + Math.floor(t * (H1 - 17)); } else if (side === 1) { x = W1 - 2 - Math.floor(rnd() * 3); y = 2 + Math.floor(t * (H1 - 4)); } else { x = 1 + Math.floor(t * (W1 - 2)); y = H1 - 3 - Math.floor(rnd() * 2); } place(rnd() < 0.5 ? 'pinheiro' : rnd() < 0.6 ? 'carvalho' : 'betula', x, y, 3); }
    // árvores soltas
    for (let i = 0; i < 90; i++) place(['carvalho', 'betula', 'pinheiro', 'arbusto', 'arbusto'][Math.floor(rnd() * 5)], 1 + Math.floor(rnd() * (W1 - 2)), 15 + Math.floor(rnd() * (H1 - 17)), 3);
    // flores e pedras no chão (enfeites sem colisão), perto das trilhas e arbustos
    for (let i = 0; i < 150; i++) { const x = 1 + Math.floor(rnd() * (W1 - 2)), y = 14 + Math.floor(rnd() * (H1 - 16)); if (g[y][x] === '.' && !pset.has(x + ',' + y) && !pondNear(x, y) && (onPath(x, y) || rnd() < 0.35)) DECAL.push({ k: rnd() < 0.78 ? 'flores' : 'pedras', x, y, f: Math.floor(rnd() * 2) }); }
    const DEC1 = {
      rubi: [[8, 16, 'M'], [12, 16, 'M'], [6, 20, 'M'], [14, 20, 'M'], [34, 14, 'S'], [35, 14, 'S'], [40, 34, 'S'], [41, 34, 'S'], [5, 25, 'P'], [41, 14, 'P'], [62, 20, 'P']],
      ambar: [[6, 13, 'F'], [16, 13, 'F'], [38, 18, 'N'], [8, 19, 'F'], [38, 12, 'F'], [31, 14, 'S'], [32, 14, 'S'], [42, 22, 'P'], [44, 34, 'F'], [50, 34, 'F'], [56, 18, 'N'], [44, 40, 'S'], [45, 40, 'S']],
      safira: [[6, 13, 'F'], [14, 13, 'F'], [8, 21, 'Q'], [20, 17, 'F'], [27, 17, 'F'], [31, 12, 'S'], [32, 12, 'S'], [12, 34, 'Q'], [40, 32, 'F'], [66, 20, 'F'], [34, 42, 'S'], [35, 42, 'S']],
      esmeralda: [[6, 13, 'F'], [10, 13, 'F'], [14, 13, 'F'], [20, 13, 'F'], [27, 13, 'F'], [40, 17, 'N'], [21, 48, 'Z'], [24, 48, 'Z'], [8, 19, 'F'], [14, 19, 'F'], [30, 20, 'F'], [31, 12, 'S'], [32, 12, 'S'], [50, 34, 'N'], [64, 34, 'F'], [44, 40, 'F'], [20, 40, 'F'], [8, 40, 'F']],
    }[id];
    DEC1.forEach(t => { t = [t[0], t[1] + 2, t[2]]; if (g[t[1]] && g[t[1]][t[0]] === 'y') g[t[1]][t[0]] = '.'; put(t[0], t[1], t[2]); });
    const pond = id === 'safira' ? [46, 22, 12, 7] : null;
    if (pond) for (let y = pond[1]; y < pond[1] + pond[3]; y++) for (let x = pond[0]; x < pond[0] + pond[2]; x++) g[y][x] = '#';
    const r1 = g.map(a => a.join(''));
    // lugares para procurar coisas (brilhinhos)
    const achados = [[52, 4], [56, 12], [9, 18], [40, 21], [15, 25], [36, 14], [60, 6], [66, 14], [50, 32], [64, 40], [30, 44], [12, 42], [44, 24], [68, 30]].map((c, i) => { let x = c[0], y = c[1] + 2, ok = g[y][x] === '.'; for (let rr = 1; rr < 10 && !ok; rr++) for (let dy = -rr; dy <= rr && !ok; dy++) for (let dx = -rr; dx <= rr && !ok; dx++) { const nx = c[0] + dx, ny = c[1] + 2 + dy; if (g[ny] && g[ny][nx] === '.' && !pset.has(nx + ',' + ny)) { x = nx; y = ny; ok = true; } } return { id: 'achado' + id + i, x, y }; });
    Object.assign(m, { rows: r1, fac: { dorm: id, annex: { x: AX, w: AW, door: ADOOR }, bw: W, sx: SX, gate: 22, doors: DX, upDoors: DX, pond, river: { xc: rxc, hw: rhw, yb }, paths: PATHS, pset: Array.from(pset), yard: YARD.filter(o => g[o.y][o.x] === 'y'), decal: DECAL.filter(o => g[o.y][o.x] === '.' && !(Math.abs(o.x - rxc[yb]) < 9 && o.y >= yb - 1 && o.y <= yb + 4)) }, sub: 'Térreo', spawn: [22, 48], spots: achados,
      warps: Object.assign({ R: id + '_ref' }, Object.fromEntries(DX.map((_, i) => [DCH(i + 1), id + '_t' + (i + 1)])), Object.fromEntries(DX.map((_, i) => [UCH(i + 1), id + '_u' + (i + 1)]))) });
    // ----- os quartos: cada porta é o quarto de um duelista (nenhuma leva a sala de aula) -----
    const EXTRA = {
      rubi: ['Tato', 'Rita', 'Gui', 'Duda', 'Beto', 'Lara', 'Fabi', 'Cacá', 'Juca', 'Pri', 'Zeca', 'Nando', 'Gabi', 'Lúcio', 'Mari', 'Toni'],
      ambar: ['Rafa', 'Sara', 'Hugo', 'Lúcia', 'Dani', 'Otto', 'Jade', 'Vitor', 'Edu', 'Bela', 'Caio', 'Ana', 'Léo', 'Manu', 'Paulo', 'Rosa'],
      safira: ['Marcos', 'Nair', 'Caetano', 'Lívia', 'Ravi', 'Tati', 'Jonas', 'Mel', 'Silvio', 'Cléo', 'Davi', 'Lúcia', 'Iago', 'Nilo', 'Sônia', 'Téo'],
      esmeralda: ['Fábio', 'Lena', 'Arlindo', 'Cida', 'Moisés', 'Nelly', 'Bento', 'Alice', 'Olga', 'Renan', 'Zita', 'Heitor', 'Dora', 'Lauro', 'Maya', 'Íris'],
    }[id];
    const SPRP = ['leo', 'mia', 'nico2', 'clara2', 'bruno2', 'pedro2', 'vera2', 'caio2'];
    const ELD = { rubi: 'fogo', ambar: 'luz', safira: 'agua', esmeralda: 'terra' }[id];
    const STY = ['agro', 'def', 'mix', 'trap'];
    const FALAS = ['Esse é o meu quarto. Quer duelar?', 'Entrou sem bater? Tudo bem, eu aceito um duelo.', 'Estou treinando o baralho aqui dentro. Vamos ver quem é melhor!', 'Fique à vontade, mas no duelo não vou pegar leve.', 'Minhas cartas estão arrumadas e prontas. E as suas?'];
    const duelistas = [alunoA, nB, nC];
    EXTRA.forEach((nome, i) => {
      const n = npc(nome.toLowerCase().replace(/[^a-z]/g, '') + '_' + id, nome, SPRP[(i + M.hs) % SPRP.length], (M.hh + i * 47) % 360, [6, 3], Math.min(0.9, M.sk0 + i * 0.015), FALAS[i % FALAS.length]);
      n.el = ELD; n.style = STY[i % 4]; NPC_STYLE_EXTRA[n.id] = [n.el, n.style]; duelistas.push(n);
    });
    // térreo: portas 1 a 6 (no Rubi a porta 4 é o seu quarto); 2º andar: portas 1 a 5 e o líder na 6
    let k = 0;
    const room = (key, owner, nome, door, floor2, spots) => {
      if (owner) { owner.x = 8; owner.y = 10; owner.dir = 'south'; }
      MAPS[id + '_' + key] = { sala3d: true, id: id + '_' + key, name: NOMES[id], sub: nome, kind: 'in', theme: m.theme, tier: m.tier, color: m.color, rows: roomRows(id), exit: floor2 ? UCH(door) : DCH(door), exitTo: id, spawn: [8, 19], npcs: owner ? [owner] : [], spots: spots || [] };
    };
    for (let d = 1; d <= NP; d++) {
      if (id === 'rubi' && d === 4) room('t4', null, 'Seu quarto', 4, false, [{ id: 'bed', x: 3, y: 1 }]);
      else { const o = duelistas[k++]; room('t' + d, o, 'Quarto de ' + o.name, d, false); }
    }
    for (let d = 1; d <= NP - 1; d++) { const o = duelistas[k++]; room('u' + d, o, 'Quarto de ' + o.name, d, true); }
    room('u' + NP, lider, 'Quarto de ' + lider.name, NP, true);
    // ----- refeitório: ala anexa ao prédio, com balcão da cozinha, mesas compridas e gente almoçando -----
    const REFROWS = ['#################', '#################', '#################', '#################', '#....CCCCCCC....#', '#....CCCCCCC....#', '#...............#', '#KKKKK.....KKKKK#', '#KKKKK.....KKKKK#', '#...............#', '#KKKKK.....KKKKK#', '#KKKKK.....KKKKK#', '#...............#', '#KKKKK.....KKKKK#', '#KKKKK.....KKKKK#', '#...............#', '#KKKKK.....KKKKK#', '#KKKKK.....KKKKK#', '#...............#', '#...............#', '#...............#', '#P.............P#', '#...............#', '#...............#', '#ggggggggggggggg#', '#kkkugggggggukkk#', '#ggggggggggggggg#', '#ggggggggggggggg#', '######EEEEE######'];
    const refN = (nid, nome, spr, hue, x, y, dir, sk, el, st, fala, win) => { const n = npc(nid + '_' + id, nome, spr, hue, [x, y], sk, fala, win); n.dir = dir; n.el = el; n.style = st; NPC_STYLE_EXTRA[n.id] = [el, st]; return n; };
    MAPS[id + '_ref'] = { id: id + '_ref', name: NOMES[id], sub: 'Refeitório', kind: 'in', theme: 'refeitorio', props: [{ im: 'ref_cartaz', x: 20, y: 26 }, { im: 'ref_cartaz', x: 211, y: 26 }], tier: m.tier, color: m.color, rows: REFROWS, exit: 'R', exitTo: id, spawn: [8, 26], fit: true,
      npcs: [
        Object.assign(refN('cida', 'Dona Cida', 'flora2', 30, 3.6, 5, 'east', 0.55, ELD, 'def', 'Hoje tem sopa de abóbora! Mas só sai da cozinha quem aguenta um duelo comigo.', 'Você tem fome de vitória. Pode pegar um pão, é por conta da casa.'), { fixo: true }),
        refN('tico', 'Tico', 'leo', 140, 7, 8, 'east', Math.min(0.9, M.sk0 + 0.05), ELD, 'agro', 'Estou terminando o almoço. Depois de comer, eu duelo melhor.'),
        refN('sofi', 'Sofia', 'mia', 200, 9, 11, 'west', Math.min(0.9, M.sk0 + 0.08), ELD, 'mix', 'Aqui no refeitório a gente troca cartas e fofoca. Quer duelar?'),
        refN('beto', 'Beto', 'bruno2', 60, 7, 14, 'south', Math.min(0.9, M.sk0 + 0.03), ELD, 'def', 'Já almocei! Agora é hora de uma partida antes da aula.'),
        refN('duda', 'Duda', 'vera2', 320, 9, 16, 'north', Math.min(0.9, M.sk0 + 0.06), ELD, 'trap', 'A sobremesa daqui é a melhor do campus. O meu baralho também.'),
        refN('gui', 'Gui', 'caio2', 100, 4, 21, 'east', Math.min(0.9, M.sk0 + 0.1), ELD, 'agro', 'Depois de comer, todo mundo vem aqui trocar carta.'),
        refN('lara', 'Lara', 'nico2', 250, 12, 20, 'west', Math.min(0.9, M.sk0 + 0.04), ELD, 'mix', 'Dá para andar um pouco antes de voltar para o quarto. Topa um duelo?'),
      ] };
    m.npcs = [];
  });
  // NPC_STYLE dos moradores novos
  Object.keys(MORADORES).forEach(id => { ['B', 'C'].forEach(k => { const t = MORADORES[id][k]; NPC_STYLE_EXTRA[t[0]] = [t[5], t[6]]; }); });
})();
MAPS.campus.npcs[0].dir = 'east'; MAPS.campus.npcs[2].dir = 'south';

// elemento preferido e estilo de jogo de cada NPC (agro = ataca muito, def = defende, trap = armadilhas)
const NPC_STYLE = {
  leo: ['fogo', 'agro'], mia: ['agua', 'def'], tomas: ['terra', 'trap'],
  nico: ['fogo', 'agro'], ruby: ['fogo', 'agro'],
  clara: ['luz', 'mix'], sol: ['luz', 'trap'],
  bruno: ['agua', 'def'], marina: ['agua', 'trap'],
  pedro: ['terra', 'def'], flora: ['terra', 'trap'],
  caio: ['sombra', 'agro'], vera: ['luz', 'mix'], alvo: ['sombra', 'trap'],
};
Object.values(MAPS).forEach(m => m.npcs.forEach(n => { const s = NPC_STYLE[n.id] || NPC_STYLE_EXTRA[n.id]; if (s) { n.el = s[0]; n.style = s[1]; } n.tier = n.tier || m.tier || 1; }));

// ----- moradores dos 4 dormitórios: personagens novos (jaqueta de duelista na cor do dormitório), 5 rapazes e 5 moças por cor -----
(function () {
  const FEM = new Set('ruby lia nina iara bia clara marina flora cida sofia duda lara rita fabi pri gabi mari sara lucia dani jade bela ana manu rosa nair livia tati mel cleo sonia lena nelly alice olga zita dora maya iris'.split(' '));
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^dona /, '').replace(/[^a-z]/g, '');
  const KEY = { rubi: 'rubi', ambar: 'ambar', safira: 'safira', esmeralda: 'esm' };
  const cnt = {}, done = {};
  Object.keys(MAPS).forEach(k => {
    const dorm = k.split('_')[0];
    if (!KEY[dorm]) return;
    MAPS[k].npcs.forEach(n => {
      if (done[n.id]) { n.spr = done[n.id]; n.hue = 0; return; }
      const g = FEM.has(norm(n.name)) ? 'f' : 'm', ck = dorm + g;
      cnt[ck] = ((cnt[ck] || 0) % 5) + 1;
      n.spr = done[n.id] = `d_${KEY[dorm]}_${g}${cnt[ck]}`; n.hue = 0;
    });
  });
})();


// ----- ACADEMIA DE DUELO: sala de aula grande. Cada aluno tem a sua carteira e cadeira (itens separados do PixelLab), 4 setores, lousa, faixas, estantes -----
(function () {
  const W = 44, H = 57, DORMS = ['rubi', 'ambar', 'safira', 'esmeralda'], T = 16;
  const SEC = [{ c0: 2.25, f0: 14 }, { c0: 24.25, f0: 14 }, { c0: 2.25, f0: 38 }, { c0: 24.25, f0: 38 }];   // coluna inicial e linha do 1º aluno de cada setor (5 colunas x 4 fileiras)
  const DX = 3.5, DY = 5;
  const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (y <= 4 || y === H - 1 || x === 0 || x === W - 1) ? '#' : '.'));
  g[H - 1][22] = 'E';
  const FALAS = ['Shh, a aula já vai começar. Mas um duelinho rápido eu topo.', 'Anotei tudo da aula passada. Agora quero ver se funciona no duelo!', 'Essa é a minha carteira. Quer me desafiar?', 'O Prof. Sol disse que duelar é a melhor lição. Vamos?', 'Troco um duelo por uma dica da prova. Fechado?', 'Sentei aqui para ficar de olho no professor. E no seu baralho.'];
  const npcs = [MAPS.escola.npcs[0]], items = [], hit = [];
  npcs[0].x = 21.5; npcs[0].y = 7;
  const put = (im, x, y, s, ns) => items.push({ im: 'e_' + im, x: Math.round(x), y: Math.round(y), s: s == null ? y + 47 : s, ns: !!ns });
  // parede do fundo: lousa, faixas, estantes, mural, relógio, troféus
  put('quadro', 256, 0, 0, 1);
  put('faixa_r', 150, 12, 0, 1); put('faixa_a', 192, 12, 0, 1); put('faixa_s', 436, 12, 0, 1); put('faixa_e', 478, 12, 0, 1);
  put('estante', 6, 10, 0, 1); put('mural', 56, 14, 0, 1); put('relogio', 104, 10, 0, 1); put('trofeus', 530, 10, 0, 1); put('estante', 590, 10, 0, 1); put('relogio', 640, 10, 0, 1);
  hit.push([0, 0, W * T, 5 * T]);
  // professor: tapete e mesa
  put('tapete', 288, 92, 1, 1);
  put('mesa_prof', 328, 88, 135); hit.push([330, 120, 374, 135]);
  // mesa de duelo de demonstração no corredor do meio
  put('mesa_duelo', 328, 520, 563); hit.push([331, 540, 373, 563]);
  put('planta', 22, 84, 131); hit.push([30, 120, 44, 131]); put('planta', 660, 84, 131); hit.push([668, 120, 682, 131]);
  put('planta', 22, 800, 847); hit.push([30, 835, 44, 847]); put('planta', 660, 800, 847); hit.push([668, 835, 682, 847]);
  put('lixeira', 270, 846, 888); hit.push([280, 876, 296, 888]); put('lixeira', 420, 846, 888); hit.push([430, 876, 446, 888]);
  let m = 0;
  DORMS.forEach((d, bi) => {
    const lst = [];
    Object.keys(MAPS).forEach(k => { if (k.indexOf(d + '_') === 0 && /^(t|u)\d+$/.test(k.slice(d.length + 1))) MAPS[k].npcs.forEach(n => { if (!LEADERS.includes(n.id)) lst.push(n); }); });
    let k = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
      if (k >= lst.length) break;
      const cx = (SEC[bi].c0 + DX * i + DX / 2) * T, ty = SEC[bi].f0 + DY * j, yf = ty * T + 12, yd = yf - 10;      // centro, linha e pé do aluno; base da mesa
      put('mesa_aluno', cx - 24, yd - 47, yd); hit.push([cx - 18, yd - 9, cx + 18, yd]);
      put('cadeira', cx - 24, yf - 3 - 23, yf + 1);
      if (m++ % 3 === 0) put('mochila', cx + 15, yf - 12, yf);
      npcs.push(Object.assign({}, lst[k], { x: cx / T - 0.5, y: ty, dir: 'north', hello: FALAS[(k + bi * 2) % FALAS.length], sala: true })); k++;
    }
  });
  const COR = ['#c0392b', '#d4a017', '#2f6fd0', '#2e9e5b'], NOME = ['RUBI', 'ÂMBAR', 'SAFIRA', 'ESMERALDA'];
  const deco = (c) => {
    c.imageSmoothingEnabled = false;
    SEC.forEach((s, i) => {                                                         // tapete do setor, com borda e nome
      const x = s.c0 * T - 8, y = (s.f0 - 3) * T, w = 5 * DX * T + 16, h = 4 * DY * T + 10;
      c.fillStyle = COR[i]; c.globalAlpha = 0.3; c.fillRect(x, y, w, h); c.globalAlpha = 1;
      c.strokeStyle = COR[i]; c.lineWidth = 2; c.strokeRect(x + 3, y + 3, w - 6, h - 6);
      c.strokeStyle = '#e8c76a'; c.lineWidth = 1; c.strokeRect(x + 7.5, y + 7.5, w - 15, h - 15);
      c.fillStyle = COR[i]; c.fillRect(x + w / 2 - 36, y + h - 13, 72, 11); c.fillStyle = '#fff'; c.font = 'bold 8px monospace'; c.textAlign = 'center'; c.fillText(NOME[i], x + w / 2, y + h - 5);
    });
  };
  Object.assign(MAPS.escola, { name: 'Academia de Duelo', sub: 'Sala de aula', rows: g.map(a => a.join('')), spawn: [22, 54], npcs, deco, items, hit });
})();


// ----- PÁTIO DA ACADEMIA (Praça Central): fonte com o brasão dos 4 dormitórios, 8 mesas de duelo com duplas de alunos e gente passeando -----
(function () {
  const T = 16, DORMS = ['rubi', 'ambar', 'safira', 'esmeralda'], COR = ['#c0392b', '#d4a017', '#2f6fd0', '#2e9e5b'];
  const pool = DORMS.map(d => { const l = []; Object.keys(MAPS).forEach(k => { if (k.indexOf(d + '_') === 0 && /^(t|u)\d+$/.test(k.slice(d.length + 1))) MAPS[k].npcs.forEach(n => { if (!LEADERS.includes(n.id)) l.push(n); }); }); return l; });
  const cnt = [0, 0, 0, 0], take = d => pool[d][(cnt[d]++ + 7 * d) % pool[d].length];
  const FALAS = ['Estou no meio de um duelo! Mas depois eu aceito o seu desafio.', 'Aqui no pátio todo mundo treina entre as aulas. Quer entrar na fila?', 'Prepare o baralho. Eu não pego leve nem no recreio.', 'Dizem que quem duela perto da fonte tem sorte. Eu duvido.', 'Terminei a lição, agora é hora de duelar!', 'Meu dormitório tem os melhores duelistas. Quer provar o contrário?', 'Essa mesa é minha! Mas dá para dividir, se você me vencer.'];
  const MON = [['brasinha', 'salamandra', 'dragao'], ['anjo', 'fada', 'fenix'], ['kraken', 'sereia', 'peixe'], ['golem', 'urso', 'javali']];
  const ST = [[18.2, 15], [25.8, 15], [18.2, 19], [25.8, 19], [12.2, 13], [31.8, 22], [9.2, 22], [40.4, 13]];
  const rows = MAPS.campus.rows.map(r => r.split(''));
  const clear = (x0, y0, x1, y1) => { for (let y = Math.max(2, y0); y <= Math.min(rows.length - 3, y1); y++) for (let x = Math.max(2, x0); x <= Math.min(rows[0].length - 3, x1); x++) if (rows[y][x] === 'T') rows[y][x] = '.'; };
  const npcs = [], items = [], hit = [], pass = [];
  const put = (im, x, y, s) => items.push({ im: im, x: Math.round(x), y: Math.round(y), s: Math.round(s) });
  ST.forEach(([tc, ny], i) => {
    clear(Math.floor(tc - 4), ny - 3, Math.ceil(tc + 4), ny + 2);
    const da = i % 4, db = (i + 1) % 4, fy = ny * T + 12 + 2, cx = tc * T;
    [[da, cx - 20, 'east'], [db, cx + 20, 'west']].forEach(([d, px, dir], j) => {
      npcs.push(Object.assign({}, take(d), { x: (px - 8) / T, y: ny, dir, hello: FALAS[(i * 2 + j) % FALAS.length], sala: true, mat: i, holo: MON[d][(i + j) % 3] }));
    });
  });
  // passeantes: três do lado oeste, três do lado leste (avenida) e dois no pátio
  [[16, [3.5, 12.5]], [17, [4.5, 13]], [16, [5, 12]], [17, [31, 40]], [16, [32, 39.5]], [17, [30.5, 38]], [20, [15, 28]], [20, [16, 27]]].forEach(([ny, rng], i) => {
    const d = i % 4, n = Object.assign({}, take(d), { x: rng[0] + (rng[1] - rng[0]) * (i % 3) / 3, y: ny, dir: 'east', hello: FALAS[(i + 3) % FALAS.length], sala: true, rng });
    npcs.push(n); pass.push(n);
  });
  // fonte no centro do brasão
  put('fountain', 336, 272, 304); hit.push([338, 292, 366, 304]);
  const deco = (c) => {
    c.imageSmoothingEnabled = false;
    RX.forEach(f => { const x0 = (f(15) + f(18)) / 2 - 1; const bx = Math.round(x0 * T), by = 16 * T;                       // pontes da avenida
      c.fillStyle = '#a8763a'; c.fillRect(bx, by, 4 * T, 2 * T); c.fillStyle = '#8a5a28'; for (let i = 0; i < 4 * T; i += 5) c.fillRect(bx + i, by, 1, 2 * T);
      c.fillStyle = '#5a3a1e'; c.fillRect(bx, by - 2, 4 * T, 4); c.fillRect(bx, by + 2 * T - 3, 4 * T, 4); c.fillStyle = '#7a5530'; [0, 1.5, 3, 4].forEach(q => { c.fillRect(bx + Math.round(q * T) - (q === 4 ? 3 : 0), by - 5, 3, 8); c.fillRect(bx + Math.round(q * T) - (q === 4 ? 3 : 0), by + 2 * T - 4, 3, 8); }); });
    c.fillStyle = '#0000001c'; for (let x = 224; x <= 480; x += 16) c.fillRect(x, 240, 1, 96); for (let y = 240; y <= 336; y += 16) c.fillRect(224, y, 256, 1);
    c.strokeStyle = '#e8c76a'; c.globalAlpha = 0.7; c.strokeRect(225.5, 241.5, 253, 93); c.globalAlpha = 1;
    const cx = 352, cy = 288, circ = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r, 0, 6.3); c.fill(); };
    circ(46, '#8a6a2a'); circ(45, '#d8c690');
    for (let k = 0; k < 4; k++) { c.fillStyle = COR[k]; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 40, k * Math.PI / 2 - Math.PI / 4 * 3 + Math.PI / 4 * 0, (k + 1) * Math.PI / 2 - Math.PI / 4 * 3); c.closePath(); c.fill(); }
    c.globalAlpha = 1; c.strokeStyle = '#e8c76a'; c.lineWidth = 1; [40, 18].forEach(r => { c.beginPath(); c.arc(cx, cy, r, 0, 6.3); c.stroke(); });
    circ(17, '#cdb77a'); c.fillStyle = '#8a6a2a'; c.fillRect(cx - 1, cy - 40, 2, 80); c.fillRect(cx - 40, cy - 1, 80, 2); circ(15, '#cdb77a');
  };
  // sem as casas na praça (os lugares se escolhem no mapa-múndi): ficam só a Arena e o pátio
  [[5, 4], [32, 4], [5, 21], [32, 21], [24, 21], [26, 10]].forEach(([bx, by]) => { for (let y = by; y <= by + 4; y++) for (let x = bx; x <= bx + 6; x++) rows[y][x] = '.'; });
  MAPS.campus.blds = MAPS.campus.blds.filter(b => b[0] === 18 && b[1] === 3);
  // trilhas que levavam às casas viram grama; ficam a avenida, o pátio e o eixo até a Arena
  const keep = (x, y) => (x >= 3 && x <= 40 && y >= 16 && y <= 17) || (x >= 14 && x <= 29 && y >= 15 && y <= 20) || (x >= 21 && x <= 22 && y >= 8 && y <= 28) || (x >= 19 && x <= 24 && y >= 8 && y <= 9);
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[0].length; x++) if (rows[y][x] === 'p' && !keep(x, y)) rows[y][x] = '.';
  // dois rios (oeste e leste) descendo do norte; a avenida cruza os dois por pontes
  const RX = [y => 5 + Math.round(1.3 * Math.sin(y * 0.45)), y => 35 + Math.round(1.3 * Math.sin(y * 0.4 + 1))];
  RX.forEach(f => { for (let y = 2; y <= 29; y++) for (let k = 0; k < 2; k++) { const x = f(y) + k; if (rows[y][x] === '.' || rows[y][x] === 'T') rows[y][x] = '~'; } });
  // árvores grandes (carvalhos, pinheiros e bétulas) no lugar das pequenas; bancos, lampiões, arbustos e flores pela trilha
  const yard = [], HB = { carvalho: [14, 8], pinheiro: [8, 6], betula: [9, 6], arbusto: [9, 5], banco: [15, 6], lampiao: [4, 4] };
  const addY = (k, x, y) => { yard.push({ x, y, k }); const h = HB[k]; if (h) { const cx = x * T + (k === 'banco' ? 16 : 8), by = y * T + 14; hit.push([cx - h[0], by - h[1], cx + h[0], by + 1]); } };
  const farN = (x, y, r) => npcs.every(n => Math.hypot(n.x - x, n.y - y) > r), farY = (x, y, r) => yard.every(o => Math.hypot(o.x - x, o.y - y) > r);
  const nearP = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (keep(x + i, y + j)) return true; return false; };
  const freeAt = (x, y, w) => { for (let i = 0; i < (w || 1); i++) if ((rows[y] || [])[x + i] !== '.') return false; return true; };
  [[9, 15], [31, 15], [39, 15], [9, 18], [31, 18], [19, 12], [23, 12], [23, 23], [19, 27], [26, 27]].forEach(([x, y]) => { if (freeAt(x, y, 2) && farN(x + 1, y, 1.8)) addY('banco', x, y); });
  [[13, 15], [30, 15], [13, 18], [30, 18], [20, 10], [23, 11], [20, 26], [23, 26]].forEach(([x, y]) => { if (freeAt(x, y) && farN(x, y, 1.6)) addY('lampiao', x, y); });
  const hs = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
  const cand = []; for (let y = 2; y < rows.length - 2; y++) for (let x = 2; x < rows[0].length - 2; x++) if (rows[y][x] === 'T') cand.push([x, y, hs(x, y)]);
  cand.sort((a, b) => a[2] - b[2]); cand.forEach(([x, y, h]) => rows[y][x] = '.');                         // tira as árvores pequenas do miolo
  let nt = 0; for (const [x, y, h] of cand) { if (nt >= 26) break; if (nearP(x, y, 2) || !farN(x, y, 3) || !farY(x, y, 5.2) || [-1, 0, 1].some(i => [-1, 0, 1].some(j => rows[y + j][x + i] === '~'))) continue; addY(['carvalho', 'carvalho', 'pinheiro', 'betula'][h % 4], x, y); nt++; }
  let na = 0; for (let i = 0; i < 400 && na < 22; i++) { const x = 3 + hs(i, 7) % 38, y = 3 + hs(i, 11) % 26; if (rows[y][x] !== '.' || nearP(x, y, 1) || !farN(x, y, 2) || !farY(x, y, 1.6)) continue; addY(i % 3 === 0 ? 'arbusto' : 'flores', x, y); na++; }
  MAPS.campus.yard = yard;
  ['1', '2', '3', '4', '6', '7'].forEach(k => delete MAPS.campus.warps[k]);
  MAPS.campus.labels = MAPS.campus.labels.filter(l => l[0] === 'Arena');
  MAPS.campus.rows = rows.map(r => r.join(''));
  MAPS.campus.npcs.push(...npcs);
  Object.assign(MAPS.campus, { spawn: [22, 20], items, hit, deco, pass });
  MAPS.campus.labels.push(['Pátio da Academia', 22, 14.6]);
})();

;

/* ===== tiles.js ===== */
'use strict';
const WANG = {"path":{"uulu":[0,0],"ulul":[16,0],"lull":[32,0],"uull":[48,0],"luul":[0,16],"ulll":[16,16],"llll":[32,16],"lllu":[48,16],"uluu":[0,32],"lluu":[16,32],"llul":[32,32],"lulu":[48,32],"uuuu":[0,48],"uuul":[16,48],"ullu":[32,48],"luuu":[48,48]},"water":{"uulu":[0,0],"ulul":[16,0],"lull":[32,0],"uull":[48,0],"luul":[0,16],"ulll":[16,16],"llll":[32,16],"lllu":[48,16],"uluu":[0,32],"lluu":[16,32],"llul":[32,32],"lulu":[48,32],"uuuu":[0,48],"uuul":[16,48],"ullu":[32,48],"luuu":[48,48]},"floor":{"uulu":[0,0],"ulul":[16,0],"lull":[32,0],"uull":[48,0],"luul":[0,16],"ulll":[16,16],"llll":[32,16],"lllu":[48,16],"uluu":[0,32],"lluu":[16,32],"llul":[32,32],"lulu":[48,32],"uuuu":[0,48],"uuul":[16,48],"ullu":[32,48],"luuu":[48,48]}};

;

/* ===== net.js ===== */
'use strict';
// ---------- Online: usa a "sala" do Claude (quem está com a página aberta agora) ----------
const Net = {
  room: null, ok: false,
  id: 'u' + Math.random().toString(36).slice(2, 8),
  me: { name: 'Jogador', map: 'campus', x: 0, y: 0, dir: 'south', st: 'walk' },
  peers: {}, handlers: {}, lastPub: 0,
  seenAid: {},
};

Net.on = function (type, fn) { Net.handlers[type] = fn; };

Net.init = async function () {
  try {
    if (!window.claude || !claude.use) return;
    const room = await claude.use('room');
    if (!room) return;
    Net.room = room; Net.ok = true;
    room.onPeers(list => Net._peers(list));
    room.on('msg', d => Net._msg(d));
    Net.publish(true);
  } catch (e) { /* modo solo */ }
};

Net.publish = function (force) {
  if (!Net.room) return;
  const now = Date.now();
  if (!force && now - Net.lastPub < 120) { clearTimeout(Net._t); Net._t = setTimeout(() => Net.publish(true), 130); return; }
  Net.lastPub = now;
  try { Net.room.presence({ id: Net.id, name: Net.me.name, map: Net.me.map, x: Math.round(Net.me.x), y: Math.round(Net.me.y), dir: Net.me.dir, st: Net.me.st }); } catch (e) {}
};

Net.set = function (patch) { Object.assign(Net.me, patch); Net.publish(); };

Net._peers = function (list) {
  const arr = Array.isArray(list) ? list : Object.values(list || {});
  const out = {};
  arr.forEach(it => {
    const s = (it && (it.state || it.presence || it.data)) || it;
    if (!s || !s.id || s.id === Net.id) return;
    out[s.id] = {
      id: String(s.id), name: String(s.name || 'Jogador').slice(0, 12),
      map: String(s.map || 'campus'), x: +s.x || 0, y: +s.y || 0, dir: DIR8.includes(s.dir) ? s.dir : 'south', st: s.st === 'duel' ? 'duel' : 'walk',
    };
  });
  Net.peers = out;
  if (Net.handlers.peers) Net.handlers.peers(out);
};

Net._msg = function (d) {
  const m = d && d.type ? d : (d && d.data);
  if (!m || m.from === Net.id || (m.to !== Net.id && m.to !== '*')) return;
  const fn = Net.handlers[m.type];
  if (fn) { try { fn(m.data, m.from); } catch (e) { console.error(e); } }
};

Net.send = function (to, type, data) {
  if (!Net.room) return;
  try { Net.room.emit('msg', { from: Net.id, to, type, data }); } catch (e) {}
};

;

/* ===== facade.js ===== */
'use strict';
// ---------- Fachada dos dormitórios (visto de fora, como no Duel Links) ----------
// O mapa guarda só as colisões; a pintura do prédio sai daqui, peça por peça: telhado, parede, porta, janela,
// varanda, corrimão e escada. Cada cor tem a sua paleta (FAC) e vai ficando mais caprichada.
const FAC = {
  rubi:      { wall: ['#dcc3a0', '#cdb18c', '#b99a74'], trim: '#5a3a28', roof: ['#9e4646', '#8a3a3a', '#6a2a2a'], door: ['#8a5a3a', '#6e4529'], rail: '#b24a4a', deck: ['#8d9db0', '#7a8aa0'], grass: ['#5f9a4f', '#548a45'], extra: 0 },
  ambar:     { wall: ['#e6d29a', '#d6bf80', '#bfa766'], trim: '#6a5018', roof: ['#b9962f', '#a38228', '#7e6318'], door: ['#9a6a34', '#7a5226'], rail: '#d4a93a', deck: ['#a8a890', '#949480'], grass: ['#62a04c', '#58903f'], extra: 1 },
  safira:    { wall: ['#c7d2e6', '#b4c1da', '#9aa9c6'], trim: '#2a3a66', roof: ['#4a5ea8', '#3e4f92', '#2c3a70'], door: ['#6a5a4a', '#52453a'], rail: '#4a6ad0', deck: ['#8fa6c4', '#7d94b4'], grass: ['#58a05a', '#4d8f4f'], extra: 2 },
  esmeralda: { wall: ['#d6e6c8', '#c3d8b2', '#a8c294'], trim: '#24462c', roof: ['#3f8a58', '#347a4a', '#235a35'], door: ['#7a5a3a', '#5e4529'], rail: '#d9b24a', deck: ['#9ab49c', '#869f88'], grass: ['#4f9a58', '#45884c'], extra: 3 },
};

// Porta: 2 tiles de largura por 3 de altura. (x, y) = canto superior esquerdo em pixels.
function facDoor(r, P, x, y, closed) {
  r(x, y, 32, 48, P.trim);
  r(x + 3, y + 3, 26, 45, P.door[0]);
  r(x + 3, y + 3, 26, 2, '#a97a52');
  r(x + 15, y + 3, 2, 45, P.door[1]);                       // fresta entre as folhas
  r(x + 7, y + 8, 7, 9, '#9fd0e8'); r(x + 7, y + 8, 7, 2, '#d6f0fb'); // vidro esquerdo
  r(x + 18, y + 8, 7, 9, '#9fd0e8'); r(x + 18, y + 8, 7, 2, '#d6f0fb');
  r(x + 7, y + 22, 7, 18, P.door[1]); r(x + 18, y + 22, 7, 18, P.door[1]);  // almofadas
  r(x + 12, y + 28, 2, 3, '#e8c75a'); r(x + 18, y + 28, 2, 3, '#e8c75a');  // maçanetas
  r(x - 2, y + 48, 36, 3, '#6a6a72');                        // soleira
  r(x - 2, y + 48, 36, 1, '#9a9aa4');
}
function facVent(r, P, x, y) {
  r(x, y, 14, 9, P.trim); for (let i = 0; i < 4; i++) r(x + 1, y + 1 + i * 2, 12, 1, '#2a3a4e');
}
function facWindow(r, P, x, y) {
  r(x, y, 20, 18, P.trim); r(x + 2, y + 2, 16, 14, '#9fd0e8'); r(x + 2, y + 2, 16, 3, '#d6f0fb'); r(x + 9, y + 2, 2, 14, P.trim);
}

// Parede de 3 tiles de altura (48px) ao longo de toda a largura, com as portas nos módulos.
function facWall(r, P, W, y, doors, doorSet) {
  r(0, y, W * 16, 48, P.wall[0]);
  for (let i = 0; i < 48; i += 8) r(0, y + i, W * 16, 1, P.wall[1]);
  r(0, y + 44, W * 16, 4, P.wall[2]);                           // rodapé
  doors.forEach((dx, i) => {
    facDoor(r, P, dx * 16, y, doorSet && doorSet[i] === 'd');
    // janelas e respiros entre as portas
    const nx = doors[i + 1];
    if (nx !== undefined) {
      const mid = (dx + 2 + nx) / 2 * 16;
      if (P.extra >= 1) facWindow(r, P, mid - 10, y + 8); else facVent(r, P, mid - 7, y + 8);
    }
  });
  r(0, y, W * 16, 2, P.wall[2]);
}


// ---------- arte desenhada no PixelLab (porta, escada e chão); se não carregar, usa o desenho por código ----------
const YARDIMG = {};
['carvalho', 'pinheiro', 'betula', 'arbusto', 'banco', 'lampiao', 'flores', 'pedras', 'peixe', 'ponte', 'vitoria', 'juncos'].forEach(n => { const i = new Image(); i.src = 'img/dorm/y_' + n + '.png'; YARDIMG[n] = i; });
const FACIMG = {};
['porta', 'escada', 'chao', 'telhado', 'piso', 'grade', 'viga', 'ref_janela', 'ref_porta', 'ref_placa'].forEach(n => { const i = new Image(); i.src = 'img/dorm/' + n + '.png'; FACIMG[n] = i; });
const facReady = () => ['porta', 'escada', 'chao', 'telhado', 'piso', 'grade', 'viga', 'ref_janela', 'ref_porta', 'ref_placa'].every(n => FACIMG[n].complete && FACIMG[n].naturalWidth) && Object.keys(YARDIMG).every(n => YARDIMG[n].complete && YARDIMG[n].naturalWidth);
const CHAO = {"uulu":[0,0],"ulul":[16,0],"lull":[32,0],"uull":[48,0],"luul":[0,16],"ulll":[16,16],"llll":[32,16],"lllu":[48,16],"uluu":[0,32],"lluu":[16,32],"llul":[32,32],"lulu":[48,32],"uuuu":[0,48],"uuul":[16,48],"ullu":[32,48],"luuu":[48,48]};
// cores de cada dormitório aplicadas na arte (parede bege e corrimão vermelho)
const FACROOF = { _ref: 16, rubi: null, ambar: 44, safira: 216, esmeralda: 136 };
const FACTINT = { rubi: { wall: [1, 1, 1], rail: 0 }, ambar: { wall: [1.06, 1.0, 0.78], rail: 42 }, safira: { wall: [0.84, 0.94, 1.12], rail: 215 }, esmeralda: { wall: [0.88, 1.04, 0.9], rail: 140 } };
const _facRc = {};
function facRecolor(name, dorm) {
  const key = name + dorm; if (_facRc[key]) return _facRc[key];
  const im = FACIMG[name], T = FACTINT[dorm], cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
  if (name === 'telhado' && FACROOF[dorm] != null) {                           // telhado na cor do dormitório
    const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, H = FACROOF[dorm] / 60;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510;
      const sat = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255)), c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(H % 2 - 1)), m = l - c / 2;
      const rgb = H < 1 ? [c, x, 0] : H < 2 ? [x, c, 0] : H < 3 ? [0, c, x] : H < 4 ? [0, x, c] : H < 5 ? [x, 0, c] : [c, 0, x];
      a[i] = (rgb[0] + m) * 255; a[i + 1] = (rgb[1] + m) * 255; a[i + 2] = (rgb[2] + m) * 255;
      if (dorm === '_ref') { const q = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = (a[i] * 0.55 + q * 0.2) * 0.8; a[i + 1] = (a[i + 1] * 0.55 + q * 0.2) * 0.78; a[i + 2] = (a[i + 2] * 0.55 + q * 0.2) * 0.76; }   // marrom escuro
    }
    g.putImageData(d, 0, 0);
  }
  if (dorm !== 'rubi' && name === 'porta') {
    const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      if (!a[i + 3]) continue;
      const r = a[i], gg = a[i + 1], b = a[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510, sat = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
      let h = 0; if (mx !== mn) { const dd = mx - mn; h = mx === r ? ((gg - b) / dd + 6) % 6 : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4; h *= 60; }
      if ((h < 14 || h > 346) && sat > 0.45 && r > 120 && gg < 110) {          // corrimão vermelho
        const c = (1 - Math.abs(2 * l - 1)) * sat, hp = T.rail / 60, x = c * (1 - Math.abs(hp % 2 - 1)), m = l - c / 2;
        const rgb = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
        a[i] = (rgb[0] + m) * 255; a[i + 1] = (rgb[1] + m) * 255; a[i + 2] = (rgb[2] + m) * 255;
      } else if (h > 18 && h < 50 && sat < 0.5 && l > 0.5) {                      // reboco bege da parede
        a[i] = Math.min(255, r * T.wall[0]); a[i + 1] = Math.min(255, gg * T.wall[1]); a[i + 2] = Math.min(255, b * T.wall[2]);
      }
    }
    g.putImageData(d, 0, 0);
  }
  return (_facRc[key] = cv);
}
// parede feita com a porta do PixelLab repetida em cada módulo de 4 tiles
function facWallImg(g, dorm, BW, wallBottom, wallTop) {
  const im = facRecolor('porta', dorm), h = im.height, top = wallBottom - h;
  const strip = (sx, dx) => { g.drawImage(im, sx, 0, 16, h, dx, top, 16, h); g.drawImage(im, sx, 0, 16, 1, dx, wallTop, 16, top - wallTop); };
  for (let x = 0; x < BW * 16; x += 16) strip(16 * 0, x);                         // base lisa (reboco)
  strip(48, 0);
  for (let k = 0; k < 10; k++) { const mx = 16 + k * 64; g.drawImage(im, 0, 0, 64, h, mx, top, 64, h); g.drawImage(im, 0, 0, 64, 1, mx, wallTop, 64, top - wallTop); }
}

const hs = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vn = (x, y, sc, k) => { const gx = x / sc, gy = y / sc, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sm = t => t * t * (3 - 2 * t);
  const a = hs(x0, y0, k), b = hs(x0 + 1, y0, k), c = hs(x0, y0 + 1, k), d = hs(x0 + 1, y0 + 1, k); return a + (b - a) * sm(fx) + (c - a) * sm(fy) + (a - b - c + d) * sm(fx) * sm(fy); };

function buildFacade(map) {
  const f = map.fac, P = FAC[f.dorm], W = map.rows[0].length, H = map.rows.length, BW = f.bw || W, SX = f.sx || 42;
  const cv = document.createElement('canvas'); cv.width = W * TS; cv.height = H * TS;
  const g = cv.getContext('2d');
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  map.objs = []; map.trees = (f.yard || []).map(o => [o.x, o.y, o.k]);
  const HB = { carvalho: [14, 8], pinheiro: [8, 6], betula: [9, 6], arbusto: [9, 5], banco: [15, 6], lampiao: [4, 4], juncos: [5, 4] };   // meia largura e altura do bloqueio, na base do tronco
  map.hit = (f.yard || []).map(o => { const h = HB[o.k] || [8, 6], cx = o.x * 16 + (o.k === 'banco' ? 16 : 8), by = o.y * 16 + 14; return [cx - h[0], by - h[1], cx + h[0], by + 1]; });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = map.rows[y][x]; if (c === 'W' && !f.yard) map.trees.push([x, y]); else if (c === 'P') map.objs.push({ im: 'plant', x: x * TS - 8, y: y * TS - 16, s: y * TS + 14 }); else if (OBJG[c]) map.objs.push({ im: OBJG[c], x: x * TS + 8 - 16, y: y * TS + 17 - 32, s: y * TS + 14 }); else if (c === 'S' && map.rows[y][x - 1] !== 'S') map.objs.push({ im: 'sofa', x: x * TS, y: y * TS - 13, s: y * TS + 14 }); }
  // chão: grama e trilhas de pedra (tileset do PixelLab; dual-grid pelos cantos)
  const IMG = facReady();
  if (IMG) {
    const ps = f.pset ? new Set(f.pset) : null;
    const isPath = (x, y) => ps ? ps.has(x + ',' + y) : (f.paths || []).some(q => x >= q[0] && x < q[0] + q[2] && y >= q[1] && y < q[1] + q[3]);
    const cell = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 'u' : (isPath(x, y) ? 'l' : 'u');
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
      const k = cell(i - 1, j - 1) + cell(i, j - 1) + cell(i - 1, j) + cell(i, j), t = CHAO[k];
      g.drawImage(FACIMG.chao, t[0], t[1], 16, 16, i * 16 - 8, j * 16 - 8, 16, 16);
    }
    // miolo da grama e da areia sem repetição: o quadradinho do tileset é igual em todo lugar, então o interior é refeito
    // pixel a pixel com ruído contínuo e carimbos (tufos, folhinhas, pedrinhas, ondas de areia) em posições sorteadas
    {
      const hsx = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
      const vnx = (x, y, sc, k) => { const gx = x / sc, gy = y / sc, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sm = t => t * t * (3 - 2 * t);
        const a = hsx(x0, y0, k), b = hsx(x0 + 1, y0, k), c = hsx(x0, y0 + 1, k), d = hsx(x0 + 1, y0 + 1, k); return a + (b - a) * sm(fx) + (c - a) * sm(fy) + (a - b - c + d) * sm(fx) * sm(fy); };
      const GR = ['#379a3a', '#3b983b', '#3ea23d', '#42a840', '#47b042'], SA = ['#c9a878', '#d0b082', '#d6b688', '#dcbd8e', '#e0c18e'];
      const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
      // chão inteiro pixel a pixel: um campo suave (0 = grama, 1 = trilha) mistura as duas cores em degradê, com a beirada irregular
      {
        const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], GP = GR.map(hx), SP = SA.map(hx), DRY = hx('#8fae4a'), EDGE = hx('#9a7a52');
        const M = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) M[y * W + x] = isPath(x, y) ? 1 : 0;
        const mv = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : M[y * W + x];
        const id = g.getImageData(0, 0, W * 16, H * 16), D = id.data, sm = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
        for (let Y = 0; Y < H * 16; Y++) for (let X = 0; X < W * 16; X++) {
          const u = (X + 0.5) / 16 - 0.5, v = (Y + 0.5) / 16 - 0.5, x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0;
          let f = mix(mix(mv(x0, y0), mv(x0 + 1, y0), fx), mix(mv(x0, y0 + 1), mv(x0 + 1, y0 + 1), fx), fy);
          f += (vnx(X, Y, 6, 81) - 0.5) * 0.45 + (vnx(X, Y, 2.5, 82) - 0.5) * 0.18;
          const t = sm(Math.max(0, Math.min(1, (f - 0.5) * 2.1 + 0.5)));
          const n = 0.55 * vnx(X, Y, 9, 61) + 0.3 * vnx(X, Y, 4, 62) + 0.15 * hsx(X, Y, 63), k = Math.max(0, Math.min(4, Math.floor(n * 5.2 - 0.1)));
          const gc = GP[k], sc = SP[k], dry = Math.max(0, 1 - Math.abs(t - 0.25) / 0.3) * 0.3, edge = Math.max(0, 1 - Math.abs(t - 0.5) / 0.28) * 0.3;
          let c0 = mix(gc[0], DRY[0], dry), c1 = mix(gc[1], DRY[1], dry), c2 = mix(gc[2], DRY[2], dry);
          c0 = mix(c0, sc[0], t); c1 = mix(c1, sc[1], t); c2 = mix(c2, sc[2], t);
          c0 = mix(c0, EDGE[0], edge); c1 = mix(c1, EDGE[1], edge); c2 = mix(c2, EDGE[2], edge);
          const o = (Y * W * 16 + X) * 4; D[o] = c0; D[o + 1] = c1; D[o + 2] = c2; D[o + 3] = 255;
        }
        g.putImageData(id, 0, 0);
      }
      const inner = (tx, ty, p) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (isPath(tx + a, ty + b) !== p) return false; return true; };
      const tuft = (x, y, c1, c2) => { px(x, y, c1); px(x + 4, y, c1); px(x + 1, y + 1, c1); px(x + 3, y + 1, c1); px(x + 2, y + 2, c2 || c1); };
      for (let Y = 8; Y < H * 16 - 8; Y += 4) for (let X = 8; X < W * 16 - 8; X += 4) {
        const tx = Math.floor(X / 16), ty = Math.floor(Y / 16), p = isPath(tx, ty); if (!inner(tx, ty, p) || hsx(X, Y, 71) > 0.2) continue;
        const u = hsx(X, Y, 72), ox = X + Math.floor(hsx(X, Y, 73) * 4), oy = Y + Math.floor(hsx(X, Y, 74) * 4);
        if (!p) {
          if (u < 0.3) tuft(ox, oy, '#2d7933', '#348b38');
          else if (u < 0.48) { px(ox, oy, '#56c543'); px(ox, oy + 1, '#348b38'); px(ox, oy + 2, '#2d7933'); px(ox + 1, oy + 1, '#4bb73f'); }
          else if (u < 0.62) { px(ox, oy, '#23612d'); px(ox + 1, oy, '#2d7933'); px(ox, oy + 1, '#2d7933'); }
          else if (u < 0.78) { px(ox, oy, '#56c543'); px(ox + 1, oy, '#4bb73f'); }
          else if (u < 0.9) { px(ox, oy, '#348b38'); px(ox, oy + 1, '#348b38'); px(ox + 2, oy, '#348b38'); px(ox + 2, oy + 1, '#2d7933'); px(ox + 1, oy + 2, '#2d7933'); }
          else { px(ox, oy, '#f6dfa4'); px(ox + 1, oy + 1, '#f6dfa4'); }
        } else {
          if (u < 0.34) { const n = 3 + Math.floor(hsx(X, Y, 75) * 4); for (let i = 0; i < n; i++) { px(ox + i, oy + (i >> 1), '#bf9f75'); px(ox + i, oy + (i >> 1) + 1, '#b3946e'); } if (n > 4) px(ox + 1, oy - 1, '#e6c995'); }
          else if (u < 0.5) { px(ox, oy, '#94795e'); px(ox + 1, oy, '#a58765'); px(ox - 1, oy - 1, '#f6dfa4'); }
          else if (u < 0.68) { px(ox, oy, '#e8cc9c'); px(ox + 1, oy, '#f6dfa4'); }
          else if (u < 0.84) { px(ox, oy, '#b3946e'); px(ox + 1, oy + 1, '#b3946e'); px(ox + 3, oy, '#bf9f75'); }
          else { px(ox, oy, '#a58765'); }
        }
      }
    }
    // variação do chão: manchas suaves de claro e escuro, tufos, florzinhas e pedrinhas (sorteio fixo por posição)
    const hs = (x, y, k) => { let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
    const vn = (x, y, sc, k) => { const gx = x / sc, gy = y / sc, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sm = t => t * t * (3 - 2 * t);
      const a = hs(x0, y0, k), b = hs(x0 + 1, y0, k), c = hs(x0, y0 + 1, k), d = hs(x0 + 1, y0 + 1, k); return a + (b - a) * sm(fx) + (c - a) * sm(fy) + (a - b - c + d) * sm(fx) * sm(fy); };
    const sand = (x, y) => ps ? ps.has(Math.floor(x / 16) + ',' + Math.floor(y / 16)) : false;
    for (let y = 0; y < H * 16; y += 4) for (let x = 0; x < W * 16; x += 4) {
      const sd = sand(x, y), n = 0.55 * vn(x, y, 48, 1) + 0.3 * vn(x, y, 20, 2) + 0.15 * hs(x >> 2, y >> 2, 3) - 0.5;
      if (sd) { if (n > 0.04) r(x, y, 4, 4, 'rgba(255,240,200,' + Math.min(0.2, n * 0.7) + ')'); else if (n < -0.04) r(x, y, 4, 4, 'rgba(110,80,40,' + Math.min(0.22, -n * 0.8) + ')'); }
      else { if (n > 0.05) r(x, y, 4, 4, 'rgba(200,235,120,' + Math.min(0.2, n * 0.7) + ')'); else if (n < -0.05) r(x, y, 4, 4, 'rgba(10,50,40,' + Math.min(0.25, -n * 0.9) + ')'); }
    }
    for (let i = 0; i < W * H * 1.1; i++) {
      const x = Math.floor(hs(i, 1, 11) * W * 16), y = Math.floor(hs(i, 2, 12) * H * 16), sd = sand(x, y), u = hs(i, 3, 13);
      if (sd) { if (u < 0.6) r(x, y, 2, 1, 'rgba(90,65,35,.5)'); else if (u < 0.85) r(x, y, 1, 1, 'rgba(255,245,215,.7)'); else { r(x, y, 3, 1, 'rgba(90,65,35,.28)'); r(x + 3, y + 1, 2, 1, 'rgba(90,65,35,.28)'); } }
      else { if (u < 0.55) { r(x, y, 1, 3, '#2f6b34'); r(x + 2, y + 1, 1, 2, '#3d8240'); r(x - 1, y + 1, 1, 2, '#3d8240'); } else if (u < 0.7) { r(x, y, 2, 2, '#f4f0d0'); r(x, y, 1, 1, '#f4d04a'); } else if (u < 0.78) { r(x, y, 2, 2, '#e08aa8'); } else { r(x, y, 2, 1, 'rgba(255,255,255,.12)'); } }
    }
  } else {
    r(0, 0, W * 16, H * 16, P.grass[0]);
    for (let y = 0; y < H * 16; y += 8) for (let x = ((y / 8) % 2) * 8; x < W * 16; x += 16) r(x, y, 2, 1, P.grass[1]);
    (f.paths || []).forEach(q => { r(q[0] * 16, q[1] * 16, q[2] * 16, q[3] * 16, '#c9b891'); r(q[0] * 16, q[1] * 16, q[2] * 16, 2, '#dccda8'); });
  }
  if (f.river && IMG) {
    // ---- rio: margem com degradê de areia, água em degraus de profundidade (pontilhado) e espuma na beira ----
    const Rv = f.river, PH = H * 16, le = [], re = [];
    for (let y = 0; y < H; y++) { le[y] = (Rv.xc[y] - Rv.hw[y]) * 16; re[y] = (Rv.xc[y] + Rv.hw[y] + 1) * 16; }
    const bl = (a, y) => { let t = 0; for (let k = -3; k <= 3; k++) t += a[Math.max(0, Math.min(H - 1, y + k))]; return t / 7; };
    const Ls = [], Rs = []; for (let y = 0; y < H; y++) { Ls[y] = bl(le, y); Rs[y] = bl(re, y); }
    const L = new Float32Array(PH), Rr = new Float32Array(PH);
    for (let py = 0; py < PH; py++) { const fy = py / 16 - 0.5, y0 = Math.max(0, Math.floor(fy)), y1 = Math.min(H - 1, y0 + 1), t = Math.max(0, fy - y0);
      L[py] = Ls[y0] + (Ls[y1] - Ls[y0]) * t + (vn(py, 0, 7, 31) - 0.5) * 5; Rr[py] = Rs[y0] + (Rs[y1] - Rs[y0]) * t + (vn(py, 0, 7, 32) - 0.5) * 5; }
    let xa = 1e9, xb = 0; for (let py = 0; py < PH; py++) { xa = Math.min(xa, L[py]); xb = Math.max(xb, Rr[py]); }
    xa = Math.max(0, Math.floor(xa) - 22); xb = Math.min(W * 16, Math.ceil(xb) + 22);
    const bw = xb - xa, INF = 1e6, d = new Float32Array(bw * PH).fill(INF), inside = (px, py) => px + xa + 0.5 >= L[py] && px + xa + 0.5 < Rr[py];
    const ins = new Uint8Array(bw * PH); for (let py = 0; py < PH; py++) for (let px = 0; px < bw; px++) ins[py * bw + px] = inside(px, py) ? 1 : 0;
    for (let py = 0; py < PH; py++) for (let px = 0; px < bw; px++) { const i = py * bw + px, v = ins[i]; if ((px + 1 < bw && ins[i + 1] !== v) || (px > 0 && ins[i - 1] !== v) || (py + 1 < PH && ins[i + bw] !== v) || (py > 0 && ins[i - bw] !== v)) d[i] = 0; }
    for (let py = 0; py < PH; py++) for (let px = 0; px < bw; px++) { const i = py * bw + px; let m = d[i];
      if (px > 0) m = Math.min(m, d[i - 1] + 1); if (py > 0) { m = Math.min(m, d[i - bw] + 1); if (px > 0) m = Math.min(m, d[i - bw - 1] + 1.4); if (px + 1 < bw) m = Math.min(m, d[i - bw + 1] + 1.4); } d[i] = m; }
    for (let py = PH - 1; py >= 0; py--) for (let px = bw - 1; px >= 0; px--) { const i = py * bw + px; let m = d[i];
      if (px + 1 < bw) m = Math.min(m, d[i + 1] + 1); if (py + 1 < PH) { m = Math.min(m, d[i + bw] + 1); if (px + 1 < bw) m = Math.min(m, d[i + bw + 1] + 1.4); if (px > 0) m = Math.min(m, d[i + bw - 1] + 1.4); } d[i] = m; }
    const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const WL = ['#c4ebe0', '#93d6d8', '#69bddb', '#489fd0', '#3680b8', '#2a6aa4', '#235a92'].map(hx), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const wcv = document.createElement('canvas'); wcv.width = bw; wcv.height = PH; const wg = wcv.getContext('2d'), id = wg.createImageData(bw, PH), D = id.data;
    const glints = [], deep = [];
    for (let py = 0; py < PH; py++) for (let px = 0; px < bw; px++) {
      const i = py * bw + px, o = i * 4, b = (BAY[(py & 3) * 4 + (px & 3)] + 0.5) / 16, dd = d[i];
      if (ins[i]) {
        if (dd < 1.3) { D[o] = 233; D[o + 1] = 246; D[o + 2] = 240; D[o + 3] = 255; continue; }
        // degradê suave de profundidade (sem pontilhado), com leve variação para não ficar chapado
        const v = Math.max(0, Math.min(WL.length - 1.001, (dd + (vn(px + xa, py, 14, 51) - 0.5) * 3.2) / 9)), k = Math.floor(v), q = v - k, c0 = WL[k], c1 = WL[k + 1];
        D[o] = c0[0] + (c1[0] - c0[0]) * q; D[o + 1] = c0[1] + (c1[1] - c0[1]) * q; D[o + 2] = c0[2] + (c1[2] - c0[2]) * q; D[o + 3] = 255;
      } else if (dd <= 18) {
        // areia que some aos poucos na grama: cor e transparência em degradê
        const ST = [[0, 94, 78, 52], [1.6, 118, 98, 66], [4, 164, 141, 98], [9, 205, 184, 138], [18, 224, 210, 168]];
        let j = 0; while (j < ST.length - 2 && dd > ST[j + 1][0]) j++;
        const A = ST[j], B = ST[j + 1], q = Math.max(0, Math.min(1, (dd - A[0]) / (B[0] - A[0])));
        D[o] = A[1] + (B[1] - A[1]) * q; D[o + 1] = A[2] + (B[2] - A[2]) * q; D[o + 2] = A[3] + (B[3] - A[3]) * q;
        D[o + 3] = dd < 4 ? 255 : Math.round(255 * Math.min(1, Math.pow(1 - dd / 18, 1.15) * 1.25));
      }
    }
    wg.putImageData(id, 0, 0); g.drawImage(wcv, xa, 0);
    for (let k = 0; k < 900; k++) { const py = Math.floor(hs(k, 5, 41) * PH), px = Math.floor(hs(k, 6, 42) * bw), i = py * bw + px; if (ins[i] && d[i] > 7) glints.push([px + xa, py, hs(k, 7, 43) * 6.28]); }
    for (let k = 0; k < 400; k++) { const py = Math.floor(hs(k, 8, 44) * (PH - 40)) + 20, px = Math.floor(hs(k, 9, 45) * bw), i = py * bw + px; if (ins[i] && d[i] > 22 && deep.length < 16 && !deep.some(q => Math.abs(q[0] - px - xa) + Math.abs(q[1] - py) < 70) && Math.abs(py - Rv.yb * 16 - 16) > 64) deep.push([px + xa, py]); }
    for (let k = 0; k < 700 && k >= 0; k++) { const py = Math.floor(hs(k, 10, 46) * PH), px = Math.floor(hs(k, 11, 47) * bw), i = py * bw + px; if (ins[i] && d[i] > 9 && d[i] < 24 && Math.abs(py - Rv.yb * 16 - 16) > 50 && hs(k, 12, 48) < 0.05) g.drawImage(YARDIMG.vitoria, px + xa - 8, py - 8); }
    // ponte de madeira sobre o rio, na altura da trilha; comprida: o miolo se repete e as pontas passam das margens
    const pn = YARDIMG.ponte, bx = Rv.xc[Rv.yb] * 16 + 8 - 48, by = Rv.yb * 16 - 6;
    r(bx + 4, by + 30, 90, 5, 'rgba(0,25,50,.35)');
    [[12, 24, 0], [36, 24, 24], [36, 24, 48], [60, 25, 72]].forEach(([sx, sw, dx]) => g.drawImage(pn, sx, 0, sw, 40, bx + dx, by, sw, 40));
    map.riv = { glints, deep, L, Rr, bridge: [bx + 2, Rv.yb * 16 + 7, bx + 95, Rv.yb * 16 + 23.5] };
  }
  if (f.pond) { const q = f.pond; r(q[0] * 16 - 3, q[1] * 16 - 3, q[2] * 16 + 6, q[3] * 16 + 6, '#7a8a8a'); r(q[0] * 16, q[1] * 16, q[2] * 16, q[3] * 16, '#4a90d0'); for (let i = 0; i < 14; i++) r(q[0] * 16 + 8 + (i * 37) % (q[2] * 16 - 20), q[1] * 16 + 6 + (i * 23) % (q[3] * 16 - 12), 8, 1, '#9fd0f0'); }
  // cerca ao redor do terreno (com o portão aberto)
  const gx = f.gate * 16;
  r(0, (H - 1) * 16 + 5, gx, 3, '#8a6a42'); r(gx + 32, (H - 1) * 16 + 5, W * 16 - gx - 32, 3, '#8a6a42');
  for (let x = 0; x < W * 16; x += 16) if (x < gx || x >= gx + 32) r(x + 6, (H - 1) * 16 + 1, 3, 13, '#6a4a2a');
  r((W - 1) * 16 + 5, 12 * 16, 3, (H - 13) * 16, '#8a6a42');
  for (let y = 12 * 16; y < H * 16; y += 16) r((W - 1) * 16 + 4, y + 2, 5, 12, '#6a4a2a');
  (f.decal || []).forEach(o => { const im = YARDIMG[o.k]; if (im && im.naturalWidth) { g.drawImage(im, o.x * 16, o.y * 16); } });
  (map.spots || []).forEach(o => { if (o.id.indexOf('achado') === 0) { const x = o.x * 16 + 8, y = o.y * 16 + 10; r(x - 1, y - 4, 2, 8, '#fff6a8'); r(x - 4, y - 1, 8, 2, '#fff6a8'); r(x - 1, y - 1, 2, 2, '#ffffff'); } });
  // ---- o prédio: telhado, parede do 2º andar, varanda, corrimão, viga e parede do térreo ----
  if (IMG) {
    const tl = facRecolor('telhado', f.dorm);
    for (let x = 0; x < BW * 16; x += 64) { const w = Math.min(64, BW * 16 - x); g.drawImage(tl, 0, 0, w, 26, x, 0, w, 26); }
    r(0, 26, BW * 16, 2, '#3a2a2e'); r(0, 28, BW * 16, 4, '#352c2f');   // beiral colado na parede
  } else {
    r(0, 0, BW * 16, 32, P.roof[0]);
    for (let y = 0; y < 28; y += 7) { r(0, y, BW * 16, 1, P.roof[2]); for (let x = ((y / 7) % 2) * 8; x < BW * 16; x += 16) r(x, y + 1, 1, 6, P.roof[1]); }
    r(0, 28, BW * 16, 4, P.roof[2]); r(0, 28, BW * 16, 1, P.roof[0]);
  }
  if (IMG) facWallImg(g, f.dorm, BW, 5 * 16, 2 * 16); else facWall(r, P, BW, 32, f.upDoors, null);
  if (IMG) { for (let x = 0; x < BW * 16; x += 32) g.drawImage(FACIMG.piso, x, 5 * 16); }   // piso da varanda desenhado no PixelLab
  else { r(0, 5 * 16, BW * 16, 2 * 16, '#a98258'); for (let y = 5 * 16 + 7; y < 7 * 16; y += 8) r(0, y, BW * 16, 1, '#97744f'); }
  r(0, 5 * 16, BW * 16, 4, 'rgba(0,0,0,.2)');
  if (IMG) {
    r(0, 7 * 16, BW * 16, 16, '#7d5a3a'); r(0, 8 * 16, BW * 16, 16, '#4a3020');
    for (let x = 0; x < BW * 16; x += 13) {                                                                                  // peças de 13px que se repetem sem emendas, cortadas na largura do prédio
      const w = Math.min(13, BW * 16 - x);
      g.drawImage(FACIMG.grade, 13, 0, w, 16, x, 7 * 16, w, 16); g.drawImage(FACIMG.viga, 14, 0, w, 16, x, 8 * 16, w, 16);
    }   // corrimão e viga desenhados no PixelLab
    r(0, 8 * 16 + 13, BW * 16, 2, P.rail);                                                                                  // faixa fina na cor do dormitório
  } else {
    r(0, 7 * 16, BW * 16, 16, '#7d5a3a'); r(0, 7 * 16 + 4, BW * 16, 3, P.rail);
    for (let x = 2; x < BW * 16; x += 8) r(x, 7 * 16 + 7, 2, 9, P.rail);
    r(0, 7 * 16 + 14, BW * 16, 2, P.trim);
    r(0, 8 * 16, BW * 16, 16, '#6a4a30'); r(0, 8 * 16, BW * 16, 3, '#8a6642'); r(0, 8 * 16 + 13, BW * 16, 3, '#3e2a1a');
  }
  if (IMG) facWallImg(g, f.dorm, BW, 12 * 16, 9 * 16); else facWall(r, P, BW, 9 * 16, f.doors, null);
  // ---- escada externa: do pátio até a abertura do corrimão ----
  const sx = SX * 16;
  if (IMG) {
    const si = facRecolor('escada', f.dorm), top = 12 * 16 + 3 - 80;           // a escada (cortada no contorno) apoia no chão
    g.save(); g.beginPath(); g.rect(sx + 6, 7 * 16, 36, 16 + 4); g.clip();      // abertura do corrimão e da viga: o piso desce até o topo da escada
    for (let x = sx + 6 - ((sx + 6) % 32); x < sx + 42; x += 32) for (let y = 7 * 16; y < 8 * 16 + 4; y += 32) g.drawImage(FACIMG.piso, x, y);
    g.restore();
    // a escada cresce até o piso da varanda: o trecho do meio dos degraus se repete uma vez
    g.drawImage(si, 6, 7, 36, 22, sx + 6, top, 36, 22);
    g.drawImage(si, 6, 29, 36, 14, sx + 6, top + 22, 36, 14);
    g.drawImage(si, 6, 29, 36, 14, sx + 6, top + 36, 36, 14);
    g.drawImage(si, 6, 43, 36, 30, sx + 6, top + 50, 36, 30);
  }
  else {
    r(sx - 2, 7 * 16, 52, 5 * 16 + 4, P.trim);
    r(sx, 7 * 16, 48, 5 * 16 + 2, '#7a5230');
    for (let i = 0; i < 13; i++) { const y = 7 * 16 + 2 + i * 6; r(sx + 2, y, 44, 5, i % 2 ? '#b98a5a' : '#a97a4a'); r(sx + 2, y + 5, 44, 1, '#5a3a1a'); }
    r(sx - 2, 7 * 16, 4, 5 * 16 + 4, P.rail); r(sx + 46, 7 * 16, 4, 5 * 16 + 4, P.rail);
  }

  // ---- anexo do refeitório (ala baixa colada no fim do prédio) e as pontas do prédio ----
  const post = (x, y0, y1, w) => { r(x, y0, w, y1 - y0, '#5a3a28'); r(x, y0, 2, y1 - y0, '#7a5236'); r(x + w - 2, y0, 2, y1 - y0, '#3e2a1a'); };
  if (IMG && f.annex) {
    const A = f.annex, ax = A.x * 16, aw = A.w * 16, bot = 12 * 16, roofTop = 0, rEnd = 96, WT = 98;
    const tl = facRecolor('telhado', '_ref');
    for (let row = 0; row < 4; row++) { const hh = Math.min(26, WT - row * 26); for (let x = 0; x < aw; x += 64) { const w = Math.min(64, aw - x); g.drawImage(tl, 0, 0, w, hh, ax + x, row * 26, w, hh); } }
    r(ax, rEnd, aw, 2, '#3a2a2e');
    const wi = facRecolor('porta', f.dorm), wh = wi.height, wtop = bot - wh;
    for (let x = ax; x < ax + aw; x += 16) { g.drawImage(wi, 48, 0, 16, wh, x, wtop, 16, wh); g.drawImage(wi, 48, 22, 16, 1, x, WT, 16, wtop - WT); }
    r(ax, WT, aw, 5, 'rgba(0,0,0,.22)'); r(ax, WT, aw, 2, P.wall[2]);
    for (let x = ax; x < ax + aw; x += 16) g.drawImage(FACIMG.viga, 14, 0, 16, 16, x, WT - 2, 16, 16);      // viga de madeira igual à do prédio
    r(ax, WT + 14, aw, 3, 'rgba(0,0,0,.25)');
    r(ax, bot - 5, aw, 5, '#6a4a30'); r(ax, bot - 5, aw, 1, '#9a7448'); r(ax, bot - 1, aw, 1, '#3e2a1a');         // rodapé de madeira
    for (let x = ax + 12; x < ax + aw; x += 24) r(x, bot - 4, 1, 3, '#4a301c');
    const win = FACIMG.ref_janela, dor = FACIMG.ref_porta, plc = FACIMG.ref_placa;
    g.drawImage(win, ax + 8, bot - win.naturalHeight - 3);
    g.drawImage(win, ax + aw - 8 - win.naturalWidth, bot - win.naturalHeight - 3);
    g.drawImage(win, ax + 8, WT + 10); g.drawImage(win, ax + aw - 8 - win.naturalWidth, WT + 10);
    const dx0 = A.door * 16 + 16 - Math.round(dor.naturalWidth / 2);
    g.drawImage(dor, dx0, bot - dor.naturalHeight);
    g.drawImage(plc, A.door * 16 + 16 - Math.round(plc.naturalWidth / 2), rEnd - plc.naturalHeight + 4);
    post(ax + aw - 8, 0, bot, 8); r(ax + aw - 9, 0, 1, WT, 'rgba(0,0,0,.25)'); r(ax + aw - 14, WT + 2, 5, bot - WT - 2, 'rgba(0,0,0,.2)'); r(ax + aw - 8, bot - 5, 8, 5, '#4a301c');
    r(ax, 0, 3, WT, '#3a2a2e');                                                   // junção do telhado com a parede do prédio
  }
  // pontas do prédio: quina de madeira em toda a altura, beiral e sombra na parede
  { const endR = f.annex ? f.annex.x * 16 : BW * 16, yBot = 12 * 16;
    post(0, 0, yBot, 6); r(6, 32, 4, yBot - 32, 'rgba(0,0,0,.16)'); r(6, 0, 3, 32, 'rgba(0,0,0,.28)');
    if (!f.annex) { post(endR - 6, 0, yBot, 6); r(endR - 10, 32, 4, yBot - 32, 'rgba(0,0,0,.16)'); } }
  return cv;
}

;

/* ===== arvores.js ===== */
'use strict';
// ---------- árvores e mato do PixelLab: várias espécies animadas (brisa e vento), sem repetir vizinhas ----------
// imagens em img/dorm/arv/<especie>_a.png (brisa) e _b.png (vento), uma faixa horizontal de quadros
const ah = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
// ritmo próprio de cada planta (0,7x a 1,3x), para não balançarem todas juntas
const arvRit = ph => { const s = Math.sin(ph * 12.9898 + 4.1) * 43758.5453; return 0.7 + 0.6 * (s - Math.floor(s)); };
const Arv = {
  M: { carvalho: [171, 157, 16, 16], betula: [126, 154, 16, 16], salgueiro: [152, 152, 16, 16], abeto: [83, 152, 16, 16], pinheiro: [77, 163, 8, 8], tilia: [156, 143, 16, 16], nogueira: [170, 150, 16, 16], castanheiro: [166, 153, 16, 16], freixo: [147, 153, 16, 16], olmo: [170, 151, 16, 16], alamo: [49, 152, 16, 16], mato: [47, 52, 8, 0] },
  // o tipo sorteado no mapa (carvalho, pinheiro, betula) vira uma destas espécies
  POOL: { carvalho: ['carvalho', 'nogueira', 'castanheiro', 'olmo', 'freixo', 'tilia'], pinheiro: ['abeto', 'pinheiro'], betula: ['betula', 'salgueiro', 'alamo'] },
  // espécies de cara parecida (copa larga e escura, copa clara, conífera, copa fina) para não ficarem lado a lado
  SIM: { carvalho: 'e', nogueira: 'e', castanheiro: 'e', olmo: 'e', freixo: 'c', tilia: 'c', abeto: 'k', pinheiro: 'k', betula: 'f', alamo: 'f', salgueiro: 's' },
  I: {}, R: {}, BM: new Map(),
  // a imagem já decodificada e pronta para a placa de vídeo (mesmos pixels): desenhar dela é mais barato em celular do que da imagem comum
  px(i) { return (i && Arv.BM.get(i)) || i; },
  pre(i) { if (!i || !window.createImageBitmap) return; const go = () => createImageBitmap(i, { colorSpaceConversion: 'none' }).then(b => Arv.BM.set(i, b)).catch(() => {}); if (i.complete && i.naturalWidth) go(); else i.addEventListener('load', go, { once: true }); },
  load() {
    Object.keys(Arv.M).forEach(n => {
      const mk = suf => { const i = new Image(); i.src = 'img/dorm/arv/' + n + suf + '.png'; return i; };
      Arv.I[n] = n === 'mato' ? { a: mk(''), b: null } : { a: mk('_a'), b: mk('_b') };
      Arv.pre(Arv.I[n].a); Arv.pre(Arv.I[n].b);
    });
  },
  // dados prontos da espécie: quadro parado (para a sombra e a máscara de opacidade)
  get(n) {
    let r = Arv.R[n]; if (r) return r;
    const im = Arv.I[n], m = Arv.M[n]; if (!im || !im.a.naturalWidth) return null;
    const c = document.createElement('canvas'); c.width = m[0]; c.height = m[1]; const q = c.getContext('2d'); q.drawImage(im.a, 0, 0, m[0], m[1], 0, 0, m[0], m[1]);
    const d = q.getImageData(0, 0, m[0], m[1]).data, mask = new Uint8Array(m[0] * m[1]); for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    return (Arv.R[n] = { w: m[0], h: m[1], na: m[2], nb: m[3], still: c, mask });
  },
  // sorteia a espécie de cada árvore: a que menos aparece ao redor (6 tiles), com desempate fixo por posição
  assign(map) {
    const done = [];
    (map.trees || []).forEach(t => {
      const pool = Arv.POOL[t[2]]; if (!pool) return;
      let best = null, bs = 1e9;
      pool.forEach((sp, i) => {
        let s = 0; done.forEach(o => { const d = Math.hypot(o[0] - t[0], o[1] - t[1]), k = o[3] === sp ? 1 : Arv.SIM[o[3]] && Arv.SIM[o[3]] === Arv.SIM[sp] ? 0.45 : 0; if (k) s += k * (d < 6 ? 12 : d < 9 ? 6 : d < 13 ? 2 : 0); });   // mesma espécie pesa 1, espécie de cara parecida pesa 0,45
        s += ah(t[0] * 7 + i, t[1] * 13 + 3) * 2;
        if (s < bs) { bs = s; best = sp; }
      });
      t[3] = best; done.push(t);
    });
  },
  // quadro atual da animação (a sombra balança junto com a copa)
  frame(sp, t, ph, wind) {
    const r = Arv.get(sp); if (!r) return null;
    const im = Arv.I[sp], strong = wind > 0.62 && r.nb, n = strong ? r.nb : r.na, fps = strong ? 9 : 6.5;
    return { im: strong ? im.b : im.a, f: Math.floor(t * fps * arvRit(ph) + ph * 5) % n, r };
  },
  // desenha o quadro da animação: brisa com pouco vento, vento médio com vento forte
  draw(g, sp, x, y, t, ph, wind) {
    const r = Arv.get(sp); if (!r) return false;
    const im = Arv.I[sp], strong = wind > 0.62 && r.nb;
    const n = strong ? r.nb : r.na, fps = strong ? 9 : 6.5, f = Math.floor(t * fps * arvRit(ph) + ph * 5) % n;
    g.drawImage(Arv.px(strong ? im.b : im.a), f * r.w, 0, r.w, r.h, x, y, r.w, r.h);
    return true;
  },
  // o ponto (wx, wy) do mundo cai num pixel da árvore?
  hit(b, wx, wy) {
    const r = Arv.R[b.sp]; if (!r) return false;
    const ix = Math.floor(wx - b.x), iy = Math.floor(wy - b.y);
    return ix >= 0 && iy >= 0 && ix < r.w && iy < r.h && r.mask[iy * r.w + ix] === 1;
  },
  // mato alto espalhado pelos gramados, sem colisão
  mato(map) {
    if (map._mato) return map._mato;
    const L = map._mato = [];
    if (!(map.fac && map.fac.yard && Arv.get('mato'))) return L;
    const ps = map.fac._ps || (map.fac._ps = new Set(map.fac.pset || [])), H = map.rows.length, W = map.rows[0].length;
    for (let y = 15; y < H - 2; y++) for (let x = 1; x < W - 1; x++) {
      if (ah(x * 31 + 5, y * 17 + 9) > 0.02 || ps.has(x + ',' + y)) continue;
      const px = x * TS + 4 + ah(x, y + 1) * 8, py = y * TS + 12;
      if (!boxFree(px, py) || !boxFree(px - 6, py) || !boxFree(px + 6, py)) continue;
      L.push({ x: px, y: py, ph: ah(x + 3, y + 5) * 6.28 });
    }
    return L;
  },
  drawMato(g, o, t, wind, near) {
    const r = Arv.R.mato, im = Arv.I.mato.a, f = Math.floor(t * (near ? 13 : 4 + wind * 5) * arvRit(o.ph) + o.ph * 3) % r.na;
    const sx = Math.round(o.x - r.w / 2), sy0 = Math.round(o.y - r.h + 1);
    comboShadow(g, im, [f * r.w, 0, r.w, r.h], f, sx, sy0, r.w, r.h, o.x, o.y - 1, [[Math.round(r.w * 0.32), 2, 0.26]], 0.42);
    g.drawImage(Arv.px(im), f * r.w, 0, r.w, r.h, Math.round(o.x - r.w / 2), Math.round(o.y - r.h + 1), r.w, r.h);
  },
};
Arv.load();

;
