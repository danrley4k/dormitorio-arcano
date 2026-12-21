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
