'use strict';
// ---------- Cenas de história (estilo anime). Cada plano é descrito em js/anime.js ----------
const COR = { narr: '#9aa3d6', heroi: '#5ef0ff', guarda: '#ffd35e', dir: '#ff6fa8' };
const CENAS = {
  // cena de teste: a chegada ao portão da academia
  portao_a: [
    { who: 'Narrador', color: COR.narr, fx: ['lightning'], voice: 'portao_0', cam: { z: [1, 1.12], px: [0, -14], d: 6 },
      text: 'Chuva fina. Uma carta antiga no bolso e um portão enorme pela frente.',
      chars: [{ id: 'hero_r', x: 0.06, to: 0.4, wt: 3.4, y: 0.83, s: 5.2, dir: 'east', dir2: 'north-east' }] },
    // plano aberto: o guarda vem em direção ao herói
    { dur: 1900, fx: ['lines'], cam: { z: [1.05, 1], px: [10, -10], d: 2 },
      chars: [{ id: 'hero_r', x: 0.28, y: 0.85, s: 5.2, dir: 'north-east' }, { id: 'guarda', x: 1.05, to: 0.66, wt: 1.6, y: 0.85, s: 5.4, dir: 'west', dir2: 'south-west' }] },
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_1', text: 'Alunos novos só entram com convite. Você tem?',
      face: 'guarda_neutro', face2: 'hero_neutro', side: 'r', cam: { z: [1, 1.06], d: 4 }, chars: [] },
    { who: 'Herói', color: COR.heroi, voice: 'portao_2', text: 'Não tenho, mas eu sei duelar. Quero ser duelista!', fx: ['zoom'],
      face: 'hero_sorriso', face2: 'guarda_neutro', side: 'l', chars: [] },
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_3', text: 'Todo mundo diz isso. Mostre, então.', fx: ['lines', 'shake', 'zoom'],
      face: 'guarda_bravo', face2: 'hero_surpreso', side: 'r', chars: [] },
    { title: '⚔ DUELO ⚔', dur: 1600, fx: ['lines', 'flash', 'shake'], cam: { z: [1.3, 1], d: 0.6 }, chars: [] },
  ],
  portao_lose: [
    { dur: 1800, fx: ['dark'], title: '...', chars: [] },
    { who: 'Narrador', color: COR.narr, voice: 'portao_4', text: 'Perder foi só questão de tempo. Mas ele lutou até o fim.', fx: ['dark'],
      face: 'hero_triste', side: 'l', chars: [] },
    { who: '???', color: COR.dir, voice: 'portao_5', text: 'Interessante... Pode parar, Tomás.', fx: ['lightning'], sound: 'riser',
      face: 'dir_neutro', facesil: true, side: 'r', cam: { z: [1, 1.1], d: 3 }, chars: [] },
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_6', text: 'Diretora, ele nem tem convite...',
      face: 'guarda_surpreso', face2: 'dir_neutro', face2sil: true, side: 'l', chars: [] },
    { who: '???', color: COR.dir, voice: 'portao_7', text: 'Eu sei. Você perdeu de propósito ou de verdade?', fx: ['flash'],
      face: 'dir_serio', face2: 'hero_triste', side: 'r', cam: { z: [1, 1.08], d: 4 }, chars: [] },
    { who: 'Herói', color: COR.heroi, voice: 'portao_8', text: 'De verdade. Mas quero aprender.', fx: ['zoom'],
      face: 'hero_neutro', face2: 'dir_serio', side: 'l', chars: [] },
    { who: 'Diretora', color: COR.dir, voice: 'portao_9', text: 'É o suficiente. Um quarto no Rubi e um semestre para me provar que eu não errei.', fx: ['flash', 'lines'], mood: 'hope',
      face: 'dir_sorriso', face2: 'hero_sorriso', side: 'r', cam: { z: [1, 1.1], d: 5 }, chars: [] },
  ],
  portao_win: [
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_win_0', text: 'Impossível... Eu perdi para um novato?!', fx: ['shake'],
      face: 'guarda_surpreso', face2: 'hero_sorriso', side: 'r', chars: [] },
    { who: '???', color: COR.dir, voice: 'portao_5', text: 'Interessante... Pode parar, Tomás.', fx: ['lightning'], sound: 'riser',
      face: 'dir_neutro', facesil: true, side: 'r', cam: { z: [1, 1.1], d: 3 }, chars: [] },
    { who: 'Guarda Tomás', color: COR.guarda, voice: 'portao_6', text: 'Diretora, ele nem tem convite...',
      face: 'guarda_surpreso', face2: 'dir_neutro', face2sil: true, side: 'l', chars: [] },
    { who: '???', color: COR.dir, voice: 'portao_win_1', text: 'Eu sei. E mesmo assim ele derrubou você. Isso diz muita coisa.', fx: ['flash'],
      face: 'dir_serio', face2: 'hero_sorriso', side: 'r', cam: { z: [1, 1.08], d: 4 }, chars: [] },
    { who: 'Herói', color: COR.heroi, voice: 'portao_win_2', text: 'Eu só quero aprender.',
      face: 'hero_neutro', face2: 'dir_serio', side: 'l', chars: [] },
    { who: 'Diretora', color: COR.dir, voice: 'portao_win_3', text: 'Então aprenda aqui. Um quarto no Rubi, e um presente pela sua coragem.', fx: ['flash', 'lines'], mood: 'hope',
      face: 'dir_sorriso', face2: 'hero_sorriso', side: 'r', cam: { z: [1, 1.1], d: 5 }, chars: [] },
  ],
  // depois do portão: a primeira noite no quarto do Rubi
  rubi: [
    { scene: 'quarto', who: 'Narrador', color: COR.narr, voice: 'rubi_0', cam: { z: [1, 1.1], px: [8, -8], d: 7 },
      text: 'O quarto no Rubi era pequeno. Uma cama, uma mesa e uma janela batida pela chuva.',
      chars: [{ id: 'hero_r', x: 0.3, y: 0.78, s: 4.6, dir: 'south' }] },
    { scene: 'quarto', who: 'Diretora', color: COR.dir, voice: 'rubi_1', text: 'Suas cartas são poucas e fracas. Mas ainda são suas.',
      face: 'dir_neutro', face2: 'hero_neutro', side: 'r', chars: [] },
    { scene: 'quarto', who: 'Herói', color: COR.heroi, voice: 'rubi_2', text: 'Eu vou ficar mais forte. Pode apostar.', fx: ['zoom'],
      face: 'hero_sorriso', face2: 'dir_neutro', side: 'l', chars: [] },
    { scene: 'quarto', who: 'Diretora', color: COR.dir, voice: 'rubi_3', text: 'Descanse. Amanhã, o campus inteiro vai estar de olho em você.',
      face: 'dir_sorriso', face2: 'hero_neutro', side: 'r', cam: { z: [1, 1.06], d: 4 }, chars: [] },
    { scene: 'quarto', who: 'Narrador', color: COR.narr, voice: 'rubi_4', text: 'E assim começou a história de um duelista.', fx: ['dark'], mood: 'hope',
      chars: [{ id: 'hero_r', x: 0.3, y: 0.78, s: 4.6, dir: 'south' }] },
    { title: 'DORMITÓRIO ARCANO', dur: 2600, fx: ['flash'], mood: 'hope', chars: [] },
  ],
};

// cena completa do portão: introdução -> duelo de verdade contra o Tomás -> final (muda se o herói vencer ou perder)
function jogarPortao(fim) {
  Anime.play(CENAS.portao_a, () => {
    Duel.startPortao(venceu => {
      if (venceu && typeof Save !== 'undefined') Save.addCoins(150);
      Anime.play(venceu ? CENAS.portao_win : CENAS.portao_lose, () => Anime.play(CENAS.rubi, fim));
    });
  });
}
