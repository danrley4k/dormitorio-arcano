'use strict';
// ---------- Vida no campus: dias, cama, celular, missões, amizade, presentes e história ----------
const FOODS = {
  onigiri: { n: 'Onigiri', e: '🍙', cost: 25, pts: 6 },
  cha:     { n: 'Chá gelado', e: '🧋', cost: 35, pts: 9 },
  choc:    { n: 'Chocolate', e: '🍫', cost: 40, pts: 10 },
  lamen:   { n: 'Lámen', e: '🍜', cost: 50, pts: 12 },
  bolo:    { n: 'Fatia de bolo', e: '🍰', cost: 60, pts: 15 },
};
const FR_LV = [0, 25, 70, 140];
const FR_NAME = ['Conhecido', 'Colega', 'Amigo', 'Melhor amigo'];
// nome, comida favorita, carta de presente (nv.2), 3 frases
const FRIENDS = {
  nico:   ['Nico', 'lamen', 'salamandra', ['Inventei uma estratégia nova. Quase funcionou!', 'Perdi os óculos de novo... estavam na minha cabeça.', 'Quando eu passar de uniforme, você vai ser meu primeiro desafio.']],
  ruby:   ['Ruby', 'bolo', 'fenix', ['Treino de capitã às seis da manhã. Ninguém merece.', 'O Rubi nunca perde a pose, nem depois de perder.', 'Sua última jogada foi ousada. Gostei.']],
  clara:  ['Clara', 'cha', 'cavaleiro', ['Estudei três horas de cartas de Luz. Meu cérebro faz bzzz.', 'Se a luz do corredor apagar, calma, é só a Fada.', 'Anotei suas jogadas num caderninho. Sem pressão.']],
  sol:    ['Prof. Sol', 'cha', 'guardiao', ['A luz da manhã é ótima para pensar em estratégia.', 'Meus alunos acham que eu durmo em pé. É verdade.', 'Anote: toda carta guarda um pouquinho de luz.']],
  bruno:  ['Bruno', 'onigiri', 'urso', ['Fiz amizade com uma gota que mora no ralo. Ela é fofa.', 'Às vezes esqueço minha própria força. Desculpa, porta.', 'Que tal um treino leve? Prometo não me empolgar.']],
  marina: ['Marina', 'choc', 'sereia', ['A maré hoje está calma. É bom sinal.', 'Os livros do Safira cheiram a chuva. Adoro.', 'Não subestime quem fala baixo, tá?']],
  pedro:  ['Pedro', 'onigiri', 'golem', ['Plantei um feijão no vaso do quarto. Ele já tem nome.', 'Devagar e certeiro, esse é o lema.', 'Aqui na Esmeralda o chá é melhor, vem provar.']],
  flora:  ['Dona Flora', 'cha', 'tita', ['As raízes lembram de tudo, querido. Até do que você esqueceu.', 'A biblioteca do dormitório esconde mais do que mostra.', 'Cuide bem das suas cartas. Elas escutam.']],
  caio:   ['Caio', 'lamen', 'lobo', ['Veterano não perde, só ensina.', 'Ontem treinei contra a parede. Ela se rendeu.', 'A Arena tem olhos em todo canto. Cuidado.']],
  vera:   ['Vera', 'choc', 'dragao', ['Cada duelo conta ponto, e eu conto todos.', 'Prata combina com tudo, principalmente vitória.', 'Se for à Arena, vá preparado.']],
  leo:    ['Léo', 'onigiri', 'pirilampo', ['Treinei o dia todo! Quer dizer, a manhã. Tá, dez minutos.', 'Seu deck é demais. Me ensina?', 'Prometo que da próxima eu ganho!']],
  mia:    ['Mia', 'bolo', 'gato', ['Vi uma luzinha azul piscando perto do lago...', 'Dizem que a Fada Lanterna escolhe quem confia nela.', 'Você tem medo do escuro? Eu também, mas finjo que não.']],
  tomas:  ['Guarda Tomás', 'lamen', 'espelho', ['Ronda feita. Nenhuma travessura... até agora.', 'Toque de recolher é lei, mas abro exceções para amigos.', 'Treinar com você me deixa afiado.']],
  perola: ['Dona Pérola', 'choc', 'ressurge', ['Chegaram pacotes novos! Guardei o melhor para você.', 'Hoje tem promoção... de sorriso.', 'Seu melhor amigo é um deck bem montado.']],
};

// ----- missões diárias -----
function questPool() {
  const open = ['rubi', 'ambar', 'safira', 'esmeralda'].filter(i => Save.canEnter(i));
  const names = { rubi: 'Dormitório Rubi', ambar: 'Dormitório Âmbar', safira: 'Dormitório Safira', esmeralda: 'Dormitório Esmeralda' };
  const p = [
    { k: 'duelwin', n: 1, t: 'Vença 1 duelo contra qualquer aluno.', r: 70 },
    { k: 'duelwin', n: 2, t: 'Vença 2 duelos.', r: 140 },
    { k: 'gift', n: 1, t: 'Dê um presente a um amigo.', r: 60 },
    { k: 'buy', n: 1, t: 'Compre 1 pacote de cartas.', r: 90 },
    { k: 'food', n: 2, t: 'Compre 2 lanches na loja.', r: 50 },
    { k: 'talk', n: 3, t: 'Converse com 3 alunos diferentes.', r: 60 },
    { k: 'duelwin', n: 1, t: 'Vença um duelo terminando com 2000 ou mais pontos de vida.', r: 110, hp: 2000 },
  ];
  open.forEach(i => p.push({ k: 'visit', arg: i, n: 1, t: 'Visite o ' + names[i] + '.', r: 50 }));
  return p;
}

const AULAS = [
  ['Teoria de Tributos', 'Prof. Sol', 'Monstros de nível 5 e 6 pedem 1 tributo, e os de nível 7 ou mais pedem 2. Pense antes de sacrificar quem está ganhando o duelo.'],
  ['Elementos', 'Prof. Sol', 'Cada elemento tem um jeito de jogar. Fogo ataca, água aguenta, terra protege, luz organiza e sombra surpreende.'],
  ['Armadilhas', 'Marina', 'Uma armadilha só vale se o oponente não a vê chegando. Deixe duas viradas e ele vai atacar com medo.'],
  ['Posição de Defesa', 'Dona Flora', 'Defender não é fugir. Um monstro com defesa alta segura o turno inteiro e deixa você comprar cartas com calma.'],
  ['Raridades', 'Ruby', 'Comum, Rara, Super, Ultra e Secreta. Quanto mais rara, mais difícil de achar, e não necessariamente melhor para o seu deck.'],
  ['Tipos de Monstro', 'Prof. Sol', 'Besta, Aqua, Inseto, Rocha, Fada... O tipo é o parentesco do monstro, e algumas cartas vão cuidar só de um tipo.'],
];

const Life = {
  queue: [],
  get L() { return Save.life; },

  // ----- estado -----
  fix() {
    const L = Save.life = Save.life && typeof Save.life === 'object' ? Save.life : {};
    L.day = L.day > 0 ? L.day : 1;
    L.alarm = L.alarm !== false;
    if (typeof L.rank !== 'number') L.rank = Math.min(4, LEADERS.filter(i => Save.won[i]).length);  // saves antigos mantêm o uniforme
    L.aulas = L.aulas > 0 ? L.aulas : 0; L.aulaDia = L.aulaDia && L.aulaDia.day === L.day ? L.aulaDia : { day: L.day, n: 0 };
    L.pd = L.pd > 0 ? L.pd : 0; L.pdSeen = L.pdSeen || {};
    L.fr = L.fr || {}; L.food = L.food || {}; L.msgs = L.msgs || []; L.gift = L.gift || {};
    L.st = L.st || { ch: 0, intro: 0, night: 0 };
    L.q = L.q && L.q.day === L.day ? L.q : null;
    if (!L.q) Life.newQuests();
  },
  newQuests() {
    const L = Save.life, rnd = rngSeed(L.day * 7919 + 13), pool = questPool(), out = [], used = new Set();
    let guard = 0;
    while (out.length < 3 && guard++ < 50) {
      const q = pool[Math.floor(rnd() * pool.length)];
      const key = q.k + (q.arg || '') + q.n + (q.hp || '');
      if (used.has(q.k)) continue;
      used.add(q.k); out.push(Object.assign({ p: 0, done: false, key }, q));
    }
    L.q = { day: L.day, list: out, talk: {} };
  },
  lvl(id) { const p = Life.L.fr[id] || 0; let l = 0; FR_LV.forEach((v, i) => { if (p >= v && i) l = i; }); return l; },
  hearts(id) { return '♥'.repeat(Life.lvl(id)) || '·'; },
  unread() { return Life.L.msgs.filter(m => !m.read).length; },
  badge() {
    const b = document.getElementById('btn-cel'); if (!b) return;
    const n = Life.unread(); b.dataset.n = n > 0 ? n : '';
    b.classList.toggle('badge', n > 0);
  },
  msg(from, text) { const L = Life.L; L.msgs.unshift({ from, text, day: L.day, read: false }); L.msgs.length = Math.min(L.msgs.length, 40); Life.badge(); },

  // ----- eventos (missões) -----
  event(k, o) {
    o = o || {};
    const L = Life.L; let any = false;
    L.q.list.forEach(q => {
      if (q.done || q.k !== k) return;
      if (q.arg && q.arg !== o.id) return;
      if (q.hp && !(o.hp >= q.hp)) return;
      if (k === 'talk') { if (L.q.talk[o.id]) return; L.q.talk[o.id] = 1; }
      q.p++;
      if (q.p >= q.n) {
        q.done = true; any = true;
        Save.addCoins(q.r); L.pd += 8;
        toast('Missão concluída! +' + q.r + ' moedas, +8 PD');
        sfx('win');
      }
    });
    Save.store();
    return any;
  },
  afterDuel(id, win, hp, tier) {
    if (win) Life.event('duelwin', { id, hp });
    Life.addFriend(id, win ? 4 : 2, true);
    // pontos de duelista: cada aluno rende no máximo uma vez por dia
    const L = Life.L; tier = tier || 1;
    let pd = 0;
    if (L.pdSeen[id] !== L.day) { pd = win ? 9 * tier : 2; L.pdSeen[id] = L.day; }
    if (win && LEADERS.includes(id) && !Save.won[id]) pd += 40 * tier;
    if (pd) { Life.addPD(pd); toast('+' + pd + ' PD (pontos de duelista)'); }
  },
  aula() {
    const L = Life.L;
    if (L.aulaDia.day !== L.day) L.aulaDia = { day: L.day, n: 0 };
    if (L.aulaDia.n >= 2) return;
    const A = AULAS[(L.aulas + L.day) % AULAS.length];
    L.aulaDia.n++; L.aulas++; Life.addPD(3);
    if (!document.getElementById('phone').classList.contains('hidden')) Life.close();
    Life.scene([['Narrador', (L.aulaDia.n === 1 ? 'Aula da manhã: ' : 'Aula da tarde: ') + A[0] + '.'], [A[1], A[2]], ['Narrador', 'Você anotou tudo. +1 aula e +3 PD.']], () => { Life.promoCheck(); });
  },
  addPD(n) { Life.L.pd += n; Save.store(); },
  promoStatus() {
    const L = Life.L, nx = PROMO[L.rank + 1];
    if (!nx) return 'Você já está no uniforme mais alto!';
    const need = [];
    if (!Save.won[nx.leader]) need.push('passar na prova de ' + nx.lname);
    if (L.pd < nx.pd) need.push((nx.pd - L.pd) + ' PD');
    if (L.aulas < nx.au) need.push((nx.au - L.aulas) + ' aulas');
    if (L.day < nx.day) need.push('chegar ao dia ' + nx.day);
    return need.length ? 'Para a promoção ' + nx.to + ' falta: ' + need.join(', ') + '.' : 'Você já pode ser promovido!';
  },
  promoCheck() {
    const L = Life.L, nx = PROMO[L.rank + 1];
    if (!nx || !Save.won[nx.leader] || L.pd < nx.pd || L.aulas < nx.au || L.day < nx.day) return false;
    L.rank++; Save.store(); sfx('win');
    Life.scene([
      ['Narrador', 'O diretor chama você ao pátio. Seus duelos, dias de estudo e a vitória sobre ' + nx.lname + ' foram notados.'],
      ['Diretor', 'Duelista, você está promovido! Receba o uniforme ' + nx.to + '. A porta do próximo dormitório está aberta.'],
    ], () => {});
    return true;
  },

  // ----- amizade e presentes -----
  addFriend(id, pts, quiet) {
    if (!FRIENDS[id]) return;
    const L = Life.L, before = Life.lvl(id);
    L.fr[id] = (L.fr[id] || 0) + pts;
    const after = Life.lvl(id);
    if (after > before) Life.levelUp(id, after);
    else if (!quiet) toast(FRIENDS[id][0] + ' ♥ +' + pts);
    Save.store();
  },
  levelUp(id, lv) {
    const f = FRIENDS[id], card = f[2];
    let t = f[0] + ' agora é ' + FR_NAME[lv].toLowerCase() + '! ';
    if (lv === 1) { Save.addCoins(80); t += '+80 moedas.'; }
    else if (lv === 2) { Save.addCard(card); t += 'Ganhou a carta ' + CARDS[card].name + '!'; }
    else { Save.addCard(card); Save.addCoins(150); t += 'Ganhou mais uma ' + CARDS[card].name + ' e 150 moedas!'; }
    Life.msg(f[0], lv === 1 ? 'Gostei de conversar com você. Vamos nos falar mais!' : lv === 2 ? 'Guardei uma coisa pra você, já está na sua coleção. Não conta pra ninguém!' : 'Você é meu melhor amigo no campus. Conta comigo sempre.');
    Life.L.pd += 15;
    Save.store(); sfx('win');
    World.dialog({ title: '♥ Amizade', text: t, buttons: [{ label: 'Que legal!' }] });
  },
  give(id, food) {
    const L = Life.L, f = FRIENDS[id], fd = FOODS[food];
    if (!(L.food[food] > 0)) return;
    if (L.gift[id] === L.day) { toast(f[0] + ' já ganhou um presente hoje.'); return; }
    L.food[food]--; L.gift[id] = L.day;
    const fav = f[1] === food, pts = fd.pts * (fav ? 2 : 1);
    Life.event('gift', { id });
    sfx('set'); Life.addFriend(id, pts, true);
    toast(fav ? f[0] + ' ADOROU! ♥ +' + pts : f[0] + ' gostou! ♥ +' + pts);
    Save.store();
  },

  // ----- dormir -----
  bed() {
    const L = Life.L;
    World.dialog({ title: 'Sua cama', text: 'Dormir encerra o dia ' + L.day + '. Vão chegar novas missões e mensagens dos amigos. Seu progresso é salvo.', buttons: [
      { label: 'Dormir', fn: () => Life.sleep() }, { label: 'Agora não', alt: true }] });
  },
  achado(id) {
    const L = Life.L; L.achados = L.achados || {};
    if (L.achados[id] === L.day) { World.dialog({ title: 'Você já olhou aqui', text: 'Não tem mais nada por enquanto. Volte amanhã, depois de dormir.', buttons: [{ label: 'Ok' }] }); return; }
    L.achados[id] = L.day;
    const rnd = Math.random(), comuns = Object.keys(CARDS).filter(k => CARDS[k].rar === 'C');
    let t;
    if (rnd < 0.2 && comuns.length) { const c = comuns[Math.floor(Math.random() * comuns.length)]; Save.addCard(c); t = 'Debaixo das folhas tinha uma carta perdida: ' + CARDS[c].name + '!'; }
    else if (rnd < 0.75) { const n = 20 + Math.floor(Math.random() * 6) * 10; Save.addCoins(n); t = 'Você achou ' + n + ' moedas no meio da grama!'; }
    else t = 'Só tinha uma pedrinha brilhante. Nada de útil, mas é bonita.';
    World.dialog({ title: 'Procurando...', text: t, buttons: [{ label: 'Ok' }] });
  },
  spot(id) {
    if (id === 'bed') { Life.bed(); return; }
    if (id.indexOf('achado') === 0) { Life.achado(id); return; }
    if (id === 'cage') {
      const done = Save.won.alvo, ch = Life.L.st.ch;
      World.dialog({ title: 'Jaula de ferro', text: done ? 'A jaula está aberta e vazia. A Fada Lanterna voltou a iluminar o campus.' : ch >= 7 ? 'Uma luzinha azul pisca fraquinho lá dentro. Derrote o Mestre Alvo para libertá-la!' : 'Uma jaula antiga, coberta de pó azul brilhante. Parece que algo esteve preso aqui.', buttons: [{ label: 'Ok' }] });
    }
  },
  sleep() {
    const L = Life.L, fade = document.getElementById('fade');
    World.locked = true; fade.classList.add('on');
    setTimeout(() => {
      L.day++; L.gift = {};
      // mensagens e presentes dos amigos
      const rnd = rngSeed(L.day * 31 + 5); let n = 0, coins = 0;
      Object.keys(FRIENDS).forEach(id => {
        const lv = Life.lvl(id); if (!lv) return;
        if (rnd() < [0, 0.35, 0.55, 0.75][lv]) {
          const f = FRIENDS[id];
          let t = f[3][Math.floor(rnd() * 3)];
          if (rnd() < 0.5) t += ' Hoje eu comeria ' + FOODS[f[1]].n.toLowerCase() + ' sem pensar duas vezes!';
          if (lv === 3 && rnd() < 0.6) { t += ' Deixei 25 moedas pra você.'; coins += 25; }
          Life.msg(f[0], t); n++;
        }
      });
      if (coins) Save.addCoins(coins);
      Life.newQuests();
      Life.msg('Despertador', 'Bom dia! Hoje é o dia ' + L.day + '. Novas missões esperando no celular.');
      const c = STORY[L.st.ch];
      if (c && c.id === 'noite') L.st.night = 1;
      Save.store(); Life.badge();
      setTimeout(() => {
        fade.classList.remove('on'); World.locked = false;
        if (L.alarm) { sfx('set'); setTimeout(() => sfx('set'), 220); setTimeout(() => sfx('set'), 440); }
        World.dialog({ title: '⏰ Dia ' + L.day, text: 'O despertador tocou! ' + (n ? n + ' amigo' + (n > 1 ? 's mandaram' : ' mandou') + ' mensagem. ' : '') + 'Veja as missões de hoje no celular.', buttons: [{ label: 'Abrir celular', fn: () => setTimeout(() => Life.open('q'), 40) }, { label: 'Levantar', alt: true }] });
      }, 700);
    }, 400);
  },

  // ----- história -----
  scene(lines, done, sid, tts) {
    let i = 0;
    const next = () => {
      if (i >= lines.length) { if (done) done(); return; }
      const [who, text] = lines[i++];
      World.dialog({ title: who, text, voice: sid ? sid + '_' + (i - 1) : null, tts, buttons: [{ label: i >= lines.length ? 'Fim' : 'Continuar', fn: next }] });
    };
    next();
  },
  // abertura: os amigos andam até o jogador e contam o que está acontecendo (com voz)
  opening() {
    const map = World.map, home = {};
    const byId = id => map.npcs.find(n => n.id === id);
    const leo = byId('leo'), mia = byId('mia');
    const me = World.me, mx = (me.px - 8) / TS, my = (me.py - FEET_OFF) / TS;
    const onCampus = map.id === 'campus' && leo && mia;
    const run = () => Life.scene(INTRO, end, 'intro', true);
    let ruby = null;
    const end = () => {
      Life.finish(STORY[0]);          // o recado da Mia já foi dado: capítulo 1 concluído
      Life.msg('Sistema', 'Bem-vindo ao Dormitório Arcano! Seu celular recebe missões diárias e mensagens dos amigos.');
      if (!onCampus) return;
      [leo, mia].forEach(n => World.walk(n, [[n.x, 16.8], [home[n.id][0], 16.8], home[n.id]], () => { n.dir = n.id === 'leo' ? 'east' : 'south'; }));
      if (ruby) World.walk(ruby, [[mx, 16.6], [8, 16.6], [8, 9.4], [8, 8.4]], () => { map.npcs = map.npcs.filter(n => n !== ruby); });
    };
    if (!onCampus) { run(); return; }
    World.locked = true; World.held = []; World.stick.x = World.stick.y = 0;
    home.leo = [leo.x, leo.y]; home.mia = [mia.x, mia.y];
    ruby = { id: 'ruby_tmp', name: 'Ruby', spr: 'ruby2', hue: 0, x: 8, y: 8.6, dir: 'south', skill: 0, tier: 1, temp: true };
    map.npcs.push(ruby);
    let arrived = 0;
    const got = () => { if (++arrived === 3) { [leo, mia, ruby].forEach(World.faceMe); run(); } };
    // dá um instante para o jogador ver a praça, depois todos caminham até ele
    toast('Seus amigos estão vindo falar com você...');
    setTimeout(() => {
      World.walk(leo, [[leo.x, 16.8], [mx - 1.4, 16.8], [mx - 1.4, my]], got, 52);
      World.walk(mia, [[mia.x, 16.8], [mx + 1.4, 16.8], [mx + 1.4, my]], got, 50);
      World.walk(ruby, [[8, 16.6], [mx, 16.6], [mx, my - 2.3]], got, 56);
    }, 800);
  },
  finish(c) {
    const L = Life.L; L.st.ch++;
    if (c.coins) Save.addCoins(c.coins);
    if (c.card) Save.addCard(c.card);
    Save.store();
    toast('Capítulo concluído!' + (c.coins ? ' +' + c.coins + ' moedas' : ''));
    sfx('win');
  },
  talkHook(id) {
    const c = STORY[Life.L.st.ch];
    if (!c || c.talk !== id) return false;
    Life.scene(c.scene, () => Life.finish(c), c.id);
    return true;
  },
  tick() {
    if (!World.active || World.locked || !Save.life) return;
    const L = Life.L;
    if (!L.st.intro) {
      // início de um jogo novo: chegada ao portão e duelo contra o guarda Tomás (a abertura antiga só roda se faltar a cena)
      if (Life._gate) return;
      if (typeof jogarPortao !== 'function') { L.st.intro = 1; Save.store(); Life.opening(); return; }
      Life._gate = true;
      jogarPortao(() => {
        Life._gate = false; L.st.intro = 1;
        Life.finish(STORY[0]);
        Life.msg('Sistema', 'Bem-vindo ao Dormitório Arcano! Você ganhou um quarto no Dormitório Rubi. Seu celular recebe missões e mensagens.');
        Save.store();
        // depois do duelo do portão, o herói vai para o seu quarto no Dormitório Rubi (o vermelho)
        const ir = n => { if (World.locked && n < 40) return setTimeout(() => ir(n + 1), 250); if (MAPS.rubi_t4 && World.map && World.map.id !== 'rubi_t4') World.goto('rubi_t4', null); };
        setTimeout(() => ir(0), 400);
      });
      return;
    }
    if (Life.promoCheck()) return;
    const c = STORY[L.st.ch];
    if (c && !c.talk && c.done && c.done()) Life.scene(c.scene, () => Life.finish(c), c.id);
  },
  goal() { const c = STORY[Life.L.st.ch]; return c ? c.goal : 'Capítulo 1 concluído! Siga duelando, fazendo amizades e completando missões.'; },

  // ----- interface (celular) -----
  open(tab) {
    if (!World.active || World.locked) return;
    World.locked = true; World.pause();
    Life.tab = tab || Life.tab || 'q';
    showScreen('phone'); sfx('click'); Life.render();
  },
  close() {
    showScreen('world'); World.locked = false; World.resume(); sfx('click');
  },
  render() {
    const L = Life.L, body = document.getElementById('ph-body');
    document.getElementById('ph-day').textContent = 'DIA ' + L.day;
    document.getElementById('ph-coins').textContent = '$ ' + Save.coins;
    document.querySelectorAll('#ph-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === Life.tab));
    body.innerHTML = '';
    const T = Life.tab;
    if (T === 'q') {
      const nx = PROMO[L.rank + 1];
      body.append(h('div', 'ph-card', '<b>Uniforme: ' + RANK_NAME[L.rank] + '</b><span>PD: ' + L.pd + (nx ? ' · ' + Life.promoStatus() : ' · máximo') + '</span>'));
      body.append(h('div', 'ph-h', 'Aulas de hoje'));
      const an = L.aulaDia.day === L.day ? L.aulaDia.n : 0;
      const ab = h('button', 'btn' + (an >= 2 ? ' alt' : ''), an >= 2 ? '✔ Aulas de hoje concluídas' : an === 0 ? '📚 Assistir à aula da manhã' : '📚 Assistir à aula da tarde');
      ab.disabled = an >= 2; ab.onclick = () => Life.aula();
      body.append(ab, h('div', 'ph-note', 'Aulas assistidas: ' + L.aulas + '. São 2 por dia (manhã e tarde) e contam para a promoção de uniforme.'));
      body.append(h('div', 'ph-h', 'Missões de hoje'));
      L.q.list.forEach(q => body.append(h('div', 'ph-card' + (q.done ? ' ok' : ''), '<b>' + (q.done ? '✔ ' : '') + q.t + '</b><span>' + Math.min(q.p, q.n) + '/' + q.n + ' · +' + q.r + ' moedas</span>')));
      body.append(h('div', 'ph-note', 'As missões mudam quando você dorme na sua cama (Dormitório Rubi, 4ª porta do térreo).'));
    } else if (T === 'm') {
      if (!L.msgs.length) body.append(h('div', 'ph-note', 'Nenhuma mensagem ainda. Faça amizades para receber mensagens!'));
      L.msgs.forEach(m => body.append(h('div', 'ph-msg' + (m.read ? '' : ' new'), '<b>' + m.from + '</b><i>dia ' + m.day + '</i><p>' + m.text + '</p>')));
      L.msgs.forEach(m => { m.read = true; }); Save.store(); Life.badge();
    } else if (T === 'f') {
      body.append(h('div', 'ph-h', 'Amigos'));
      Object.keys(FRIENDS).forEach(id => {
        const p = L.fr[id] || 0, lv = Life.lvl(id), nx = FR_LV[lv + 1];
        const f = FRIENDS[id];
        body.append(h('div', 'ph-card', '<b>' + f[0] + ' ' + Life.hearts(id) + '</b><span>' + FR_NAME[lv] + (nx ? ' · ' + p + '/' + nx : ' · máximo') + ' · adora ' + FOODS[f[1]].e + '</span>'));
      });
    } else if (T === 'd') {
      body.append(h('div', 'ph-h', 'Diário de missões'));
      const ac = [], dn = [], A_ = Achados.state(), C = L.cat || {};
      ac.push(['📖 História', Life.goal()]);
      A_.forEach(r => (r.done ? dn : ac).push([r.t, r.s]));
      if (typeof Guia !== 'undefined') Guia.state().forEach(r => (r.done ? dn : ac).push([r.t, r.s]));
      if (C.st === 'lost') ac.push(['🐱 Gato perdido', 'Procure o gato laranja pelo campus. Siga o miado e chegue perto devagar.']);
      else if (C.st === 'found') ac.push(['🐱 Gato resgatado', 'Leve o gato até a loja da Dona Pérola.']);
      else if (C.st === 'home') dn.push(['🐱 Mingau', 'Mora na loja da Pérola. Visite, alimente e faça carinho.']);
      const fa = L.ach && L.ach.fada;
      (fa ? dn : ac).push(['🧚 Fada Lanterna', fa ? 'Você a encontrou. Ela volta toda noite, ao ar livre.' : 'Só sai à noite (19h às 5h), ao ar livre. Ela foge se você correr.']);
      body.append(h('div', 'ph-h', 'Em andamento'));
      ac.forEach(r => body.append(h('div', 'ph-card', '<b>' + r[0] + '</b><span>' + r[1] + '</span>')));
      if (dn.length) { body.append(h('div', 'ph-h', 'Concluídas')); dn.forEach(r => body.append(h('div', 'ph-card ok', '<b>✔ ' + r[0] + '</b><span>' + r[1] + '</span>'))); }
    } else if (T === 's') {
      body.append(h('div', 'ph-h', 'História: Mistério da Fada Lanterna'));
      body.append(h('div', 'ph-card', '<b>Objetivo atual</b><span>' + Life.goal() + '</span>'));
      STORY.slice(0, Life.L.st.ch).forEach(c => body.append(h('div', 'ph-card ok', '<b>✔ ' + c.title + '</b>')));
    } else if (T === 'a') {
      body.append(h('div', 'ph-h', 'Despertador'));
      const b = h('button', 'btn', L.alarm ? '⏰ Despertador: LIGADO' : '⏰ Despertador: DESLIGADO');
      b.onclick = () => { L.alarm = !L.alarm; Save.store(); sfx('click'); Life.render(); };
      body.append(b, h('div', 'ph-note', 'Com o despertador ligado, o celular toca quando você acorda depois de dormir.'));
      body.append(h('div', 'ph-h', 'Cenas'));
      const cb = h('button', 'btn alt', '🎬 Cena + duelo: O Portão');
      cb.onclick = () => { Life.close(); jogarPortao(); };
      body.append(cb, h('div', 'ph-note', 'Teste do estilo anime: retratos grandes, linhas de velocidade e câmera. Toque para avançar.'));
      body.append(h('div', 'ph-h', 'Lanches'));
      const inv = Object.keys(FOODS).filter(k => L.food[k] > 0);
      body.append(h('div', 'ph-note', inv.length ? inv.map(k => FOODS[k].e + ' ' + FOODS[k].n + ' x' + L.food[k]).join('  ·  ') : 'Você não tem lanches. Compre na Loja de Cartas.'));
    }
    Life.badge();
  },

  // ----- loja de lanches e escolha de presente -----
  shopFood() {
    Life.mode = 'food'; Life.tab = 'x'; World.locked = true; World.pause();
    showScreen('phone'); Life.renderSub();
  },
  gift(id) {
    Life.mode = 'gift'; Life.target = id; Life.tab = 'x'; World.locked = true; World.pause();
    showScreen('phone'); Life.renderSub();
  },
  renderSub() {
    const L = Life.L, body = document.getElementById('ph-body');
    document.getElementById('ph-day').textContent = 'DIA ' + L.day;
    document.getElementById('ph-coins').textContent = '$ ' + Save.coins;
    document.querySelectorAll('#ph-tabs button').forEach(b => b.classList.remove('on'));
    body.innerHTML = '';
    if (Life.mode === 'food') {
      body.append(h('div', 'ph-h', 'Lanchonete da Pérola'), h('div', 'ph-note', 'Dê lanches aos amigos para ganhar intimidade. Cada um tem sua comida favorita (vale o dobro).'));
      Object.keys(FOODS).forEach(k => {
        const f = FOODS[k], row = h('div', 'ph-card row', '<b>' + f.e + ' ' + f.n + '</b><span>+' + f.pts + ' ♥ · você tem ' + (L.food[k] || 0) + '</span>');
        const b = h('button', 'btn', '$ ' + f.cost);
        b.onclick = () => {
          if (Save.coins < f.cost) { toast('Moedas insuficientes.'); return; }
          Save.addCoins(-f.cost); L.food[k] = (L.food[k] || 0) + 1; Life.event('food'); Save.store(); sfx('set'); Life.renderSub();
        };
        row.append(b); body.append(row);
      });
    } else {
      const id = Life.target, fr = FRIENDS[id];
      body.append(h('div', 'ph-h', 'Presente para ' + fr[0] + ' ' + Life.hearts(id)));
      const keys = Object.keys(FOODS).filter(k => L.food[k] > 0);
      if (!keys.length) body.append(h('div', 'ph-note', 'Você não tem lanches. Compre na Loja de Cartas (Dona Pérola).'));
      keys.forEach(k => {
        const f = FOODS[k], row = h('div', 'ph-card row', '<b>' + f.e + ' ' + f.n + ' x' + L.food[k] + '</b><span>+' + f.pts + ' ♥</span>');
        const b = h('button', 'btn', 'Dar');
        b.onclick = () => { Life.give(id, k); Life.back(); };
        row.append(b); body.append(row);
      });
    }
  },
  back() { Life.mode = null; showScreen('world'); World.locked = false; World.resume(); },
  init() {
    document.getElementById('btn-cel').onclick = () => Life.open();
    document.getElementById('ph-close').onclick = () => { if (Life.tab === 'x') Life.back(); else Life.close(); };
    document.querySelectorAll('#ph-tabs button').forEach(b => { b.onclick = () => { Life.tab = b.dataset.t; Life.mode = null; sfx('click'); Life.render(); }; });
    setInterval(Life.tick, 900);
    Life.badge();
  },
};

// ----- enredo -----
const INTRO = [
  ['Narrador', 'Início do semestre no Dormitório Arcano. Você chegou como calouro e ganhou o uniforme vermelho do Rubi, o primeiro degrau.'],
  ['Léo', 'Novato! Ainda bem que te achei. Está acontecendo uma coisa estranha: cartas estão sumindo do campus à noite!'],
  ['Mia', 'Três cartas minhas sumiram na mesma noite. Só ficou um pozinho brilhante azul no lugar.'],
  ['Mia', 'Dizem que é a Fada Lanterna. Mas ela sempre protegeu as cartas, nunca roubou nenhuma. Tem algo errado.'],
  ['Ruby', 'Eu sou a Ruby, capitã do Rubi. Vi a luz azul passar por cima do telhado, em direção ao Âmbar.'],
  ['Ruby', 'Mostre que sabe duelar e vou te ajudar. Venha me desafiar no Dormitório Rubi!'],
  ['Léo', 'Seu celular guarda as missões do dia e as mensagens dos amigos. E durma na sua cama, no Rubi, para passar o dia.'],
  ['Mia', 'Boa sorte, novato. Conto com você para descobrir quem está levando as cartas!'],
];
const STORY = [
  { id: 'mia1', title: 'Cap. 1: Cartas que somem', goal: 'Fale com a Mia, na Praça Central.', talk: 'mia', coins: 100, scene: [
    ['Mia', 'Você veio! Olha isso: três cartas minhas sumiram na mesma noite, e deixaram um pozinho brilhante azul.'],
    ['Mia', 'Dizem que é a Fada Lanterna. Mas ela sempre protegeu as cartas, nunca roubou nenhuma. Tem algo errado.'],
    ['Mia', 'Ruby, a capitã do Rubi, vigia o campus à noite. Vença-a e ela vai te contar o que viu!'],
  ] },
  { id: 'ruby', title: 'Cap. 2: A capitã do Rubi', goal: 'Vença Ruby, capitã do Dormitório Rubi.', done: () => Save.won.ruby, coins: 150, scene: [
    ['Ruby', 'Você é bom. Eu vi a luz azul passar por cima do telhado do Rubi. Ela ia em direção ao Âmbar.'],
    ['Ruby', 'O Prof. Sol estuda luz. Se alguém sabe o que é aquele brilho, é ele. Boa sorte!'],
  ] },
  { id: 'sol', title: 'Cap. 3: O estudo do professor', goal: 'Vença o Prof. Sol, no Dormitório Âmbar.', done: () => Save.won.sol, coins: 200, scene: [
    ['Prof. Sol', 'Esse pozinho é luz de carta, mas ele só aparece quando alguém a arranca à força. Não é coisa da Fada.'],
    ['Prof. Sol', 'A Fada só trabalha à noite. Descanse, durma, e fique atento: ela pode tentar falar com você.'],
  ] },
  { id: 'noite', title: 'Cap. 4: A noite da luz azul', goal: 'Durma na sua cama (Rubi, primeiro quarto) e veja o celular.', done: () => Life.L.st.night, coins: 120, scene: [
    ['Narrador', 'Você acorda com o celular vibrando. É a Mia, assustada e animada ao mesmo tempo.'],
    ['Mia', 'Vi a Fada! Ela voou na janela do refeitório e deixou uma luzinha na minha mão. Vem me encontrar na Praça!'],
  ] },
  { id: 'mia2', title: 'Cap. 5: O recado', goal: 'Encontre a Mia na Praça Central.', talk: 'mia', coins: 150, scene: [
    ['Mia', 'A luzinha mostrou um símbolo: uma torre redonda. Só pode ser a Arena!'],
    ['Mia', 'Mas ela também apontou o Safira. A Marina cuida dos livros de lá, vença-a e descubra o que ela guarda.'],
  ] },
  { id: 'marina', title: 'Cap. 6: Segredos do Safira', goal: 'Vença Marina, no Dormitório Safira.', done: () => Save.won.marina, coins: 250, scene: [
    ['Marina', 'O meu Kraken de Sabão ficou sem brilho há três noites. Alguém sugou a luz dele.'],
    ['Marina', 'No arquivo antigo, só uma pessoa leu sobre isso: Dona Flora, do Esmeralda.'],
  ] },
  { id: 'flora', title: 'Cap. 7: As raízes lembram', goal: 'Vença Dona Flora, no Dormitório Esmeralda.', done: () => Save.won.flora, coins: 300, scene: [
    ['Dona Flora', 'O campeão da Arena, Mestre Alvo, descobriu como beber a luz das cartas para nunca perder um duelo.'],
    ['Dona Flora', 'A Fada tentou impedi-lo e foi aprisionada na Arena. Só um duelista que passou por todos os dormitórios pode abrir aquela porta.'],
    ['Dona Flora', 'A Arena está aberta para você. Vá libertá-la!'],
  ] },
  { id: 'alvo', title: 'Cap. 8: Mestre Alvo', goal: 'Vença Mestre Alvo, na Arena Arcana.', done: () => Save.won.alvo, coins: 600, card: 'anjo', scene: [
    ['Mestre Alvo', 'Impossível... Eu só queria continuar invicto. A luz das cartas me deixava forte.'],
    ['Fada Lanterna', 'Obrigada, duelista! As cartas voltam a brilhar. Leve esta carta como lembrança: o Anjo do Toque de Recolher.'],
    ['Narrador', 'O campus volta à rotina. Mas todo dia há novos duelos, novas amizades e quem sabe novos mistérios...'],
  ] },
];


// ===== Achados e Perdidos: alunos perdem coisas pelo campus; o brilho aparece quando você chega perto =====
const Achados = (() => {
  const Q = [
    { id: 'caderno', from: 'Clara', nome: 'Caderno de cartas da Clara', map: 'campus', day: 1, msg: 'Perdi meu caderno de cartas na Praça Central! Deve estar no chão, perto de algum banco. Ele brilha quando você chega perto.', ok: 'Achei o caderno da Clara! Mandei uma mensagem para ela.', thx: 'Meu caderno! Obrigada, obrigada! Toma uma ajuda para o seu deck.', coins: 120 },
    { id: 'oculos', from: 'Prof. Sol', nome: 'Óculos do Prof. Sol', map: 'rubi', day: 3, msg: 'Estou sem meus óculos há dois dias. Acho que caíram perto do Dormitório Rubi, onde passeei de manhã. Procure com calma.', ok: 'Os óculos do Prof. Sol estão com você!', thx: 'Ah, agora consigo ler o quadro. Aqui, uma carta que guardo para bons alunos.', coins: 80, card: 'tonico' },
    { id: 'pingente', from: 'Mia', nome: 'Pingente de luz da Mia', map: 'campus', day: 5, night: true, msg: 'Meu pingente de luz sumiu! Ele só brilha à noite, então procure no campus depois das 19h.', ok: 'O pingente azul brilha na sua mão.', thx: 'Meu pingente! A Fada Lanterna vai gostar de saber. Fica com isso.', coins: 150, card: 'fada' },
  ];
  const A = () => { const L = Life.L; const a = L.ach = L.ach || { off: {}, done: {}, pos: {} }; a.carry = a.carry || {}; return a; };
  const WHERE = { caderno: 'no Dormitório Âmbar', oculos: 'na Escola', pingente: 'na Praça Central' };
  const night = () => { const h = Clima.hour(); return h >= 19 || h < 5; };
  let ping = 0, fadaT = 0, fadaP = null, fadaMap = null;

  function offer() {
    const L = Life.L; if (!L.st || !L.st.intro) return;
    const a = A();
    Q.forEach(q => { if (!a.off[q.id] && L.day >= q.day) { a.off[q.id] = L.day; Life.msg(q.from, q.msg); toast('📱 Nova mensagem de ' + q.from); Save.store(); } });
  }
  function active(map) { const a = A(); return Q.find(q => a.off[q.id] && !a.carry[q.id] && !a.done[q.id] && q.map === map.id && (!q.night || night())); }
  function place(q) {
    const a = A(); if (a.pos[q.id]) return a.pos[q.id];
    const m = World.map, w = m.rows[0].length * 16, h = m.rows.length * 16;
    for (let k = 0; k < 120; k++) {
      const x = 40 + Math.random() * (w - 80), y = 50 + Math.random() * (h - 90);
      if (Math.hypot(x - World.me.px, y - World.me.py) > 160 && boxFree(x, y)) { a.pos[q.id] = [x, y]; Save.store(); return a.pos[q.id]; }
    }
    return null;
  }
  function pick(q) {
    const a = A(); a.carry[q.id] = 1; sfx('win'); toast('✨ ' + q.ok + ' Leve para ' + q.from + ' (' + WHERE[q.id] + ').');
    Life.msg('Você', 'Peguei: ' + q.nome + '. Preciso entregar para ' + q.from + ' ' + WHERE[q.id] + '.'); Save.store();
  }
  // conversa com o dono: entrega o item e recebe a recompensa
  function deliver(npc) {
    const a = A(), q = Q.find(o => a.carry[o.id] && !a.done[o.id] && o.from === npc.name); if (!q) return false;
    a.done[q.id] = 1; delete a.carry[q.id]; sfx('win');
    Save.addCoins(q.coins); let t = '+' + q.coins + ' moedas';
    if (q.card) { Save.addCard(q.card); t += ' e a carta ' + (CARDS[q.card] ? CARDS[q.card].nome : q.card); }
    Life.addPD(15); Save.store();
    World.dialog({ title: npc.name, text: q.thx + ' (' + t + ')', buttons: [{ label: 'De nada' }] });
    return true;
  }

  function update(dt) {
    const m = World.map, me = World.me; if (!m || !me) return;
    offer();
    const q = active(m);
    if (q && !World.locked) {
      const p = place(q);
      if (p) {
        const d = Math.hypot(p[0] - me.px, p[1] - me.py);
        if (d < 14) pick(q);
        else if (d < 150) { ping -= dt; if (ping <= 0) { ping = 350 + d * 9; sfx('set'); } }
      }
    }
    fada(dt, m, me);
  }
  // ----- Fada Lanterna: só aparece à noite, ao ar livre -----
  function fada(dt, m, me) {
    const on = night() && Clima.outdoor(m) && !World.locked;
    if (!on) { fadaP = null; return; }
    if (!fadaP || fadaMap !== m.id) {
      fadaMap = m.id; const w = m.rows[0].length * 16, h = m.rows.length * 16;
      for (let k = 0; k < 80; k++) { const x = 40 + Math.random() * (w - 80), y = 50 + Math.random() * (h - 90); if (Math.hypot(x - me.px, y - me.py) > 120 && boxFree(x, y)) { fadaP = { x, y, tx: x, ty: y, t: 0 }; break; } }
      return;
    }
    const f = fadaP, d = Math.hypot(f.x - me.px, f.y - me.py);
    f.t += dt;
    if (d < 70) { const k = dt / 1000 * 70, dx = f.x - me.px, dy = f.y - me.py; const nx = f.x + dx / d * k, ny = f.y + dy / d * k; if (boxFree(nx, ny)) { f.x = nx; f.y = ny; } }   // foge devagar se você correr atrás
    if (d < 24) talkFada();
  }
  function talkFada() {
    const L = Life.L, a = A(); fadaP = null;
    const first = !a.fada, today = a.fadaDay === L.day;
    a.fadaDay = L.day; a.fada = 1;
    let t = 'A Fada Lanterna sorri e deixa um pozinho de luz nas suas mãos. "Eu só saio à noite, para cuidar das cartas." Sumiu como veio.', c = 0;
    if (first) { Save.addCard('fada'); t = 'A Fada Lanterna pousa na sua mão. "Você me procurou com carinho. Fique com uma carta minha." Ela some em uma faísca azul.'; }
    else if (!today) { c = 60; Save.addCoins(c); t += ' (+' + c + ' moedas)'; }
    Save.store(); sfx('win');
    World.dialog({ title: 'Fada Lanterna', text: t, buttons: [{ label: 'Obrigado' }] });
  }
  function ents(list, g, map, me) {
    const q = active(map), a = A();
    if (q && a.pos[q.id]) {
      const p = a.pos[q.id], d = Math.hypot(p[0] - me.px, p[1] - me.py);
      if (d < 120) list.push({ k: 'achado', y: p[1], f: () => {
        const al = Math.min(1, (120 - d) / 70), T = Date.now() / 300, x = Math.round(p[0]), y = Math.round(p[1]);
        g.save(); g.globalAlpha = al; g.fillStyle = 'rgba(255,240,150,.25)'; g.beginPath(); g.ellipse(x, y - 2, 9 + Math.sin(T) * 2, 5, 0, 0, 6.3); g.fill();
        g.fillStyle = '#fff6b0'; for (let i = 0; i < 3; i++) { const s = (T + i * 2.1) % 6.28, sx = x + Math.cos(s) * 6, sy = y - 4 - Math.abs(Math.sin(s * 1.3)) * 8; g.fillRect(Math.round(sx), Math.round(sy), 1, 3); g.fillRect(Math.round(sx) - 1, Math.round(sy) + 1, 3, 1); }
        g.restore();
      } });
    }
    if (fadaP && fadaMap === map.id) { const f = fadaP; list.push({ k: 'fada', y: f.y, f: () => {
      const T = f.t / 260, x = Math.round(f.x), y = Math.round(f.y - 16 + Math.sin(T) * 3), w = Math.sin(T * 5) * 2;
      g.save(); g.fillStyle = 'rgba(120,200,255,.18)'; g.beginPath(); g.arc(x, y, 14, 0, 6.3); g.fill(); g.fillStyle = 'rgba(160,225,255,.3)'; g.beginPath(); g.arc(x, y, 8, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(210,240,255,.85)'; g.fillRect(x - 6, y - 3 - w, 4, 3); g.fillRect(x + 2, y - 3 + w, 4, 3);
      g.fillStyle = '#e8fbff'; g.fillRect(x - 2, y - 2, 4, 5); g.fillStyle = '#ffd9a8'; g.fillRect(x - 1, y - 5, 3, 3);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, Math.round(f.y), 5, 2, 0, 0, 6.3); g.fill(); g.restore();
    } }); }
  }
  // resumo para o diário: pista, onde procurar ou entregar
  function state() {
    const a = A(), out = [];
    Q.forEach(q => {
      if (!a.off[q.id]) return;
      const t = '🔎 ' + q.nome;
      if (a.done[q.id]) out.push({ done: 1, t, s: 'Entregue para ' + q.from + '.' });
      else if (a.carry[q.id]) out.push({ t, s: 'Você já tem o item. Entregue para ' + q.from + ' ' + WHERE[q.id] + '.' });
      else out.push({ t, s: q.msg + (q.night && !night() ? ' (Agora é dia: espere anoitecer.)' : '') });
    });
    return out;
  }
  return { update, ents, deliver, state, Q };
})();


// ===== Quiz de duelo do Prof. Sol: ensina as regras com perguntas e explicações =====
const QuizSol = (() => {
  const B = [
    ['Com quantos pontos de vida (LP) cada duelista começa?', '4000', '2000', '8000', 'Cada duelista começa com 4000 LP. Zerou a vida, perdeu.'],
    ['Seu monstro ataca em ATK e o outro também está em ATK. Quem vence?', 'O de ATK maior; o dono do perdedor perde a diferença', 'Sempre quem atacou', 'O de nível mais alto', 'O maior ATK vence. O perdedor cai e o dono dele perde a diferença de vida.'],
    ['Você ataca um monstro em DEF e seu ATK é menor que a DEF dele. O que acontece?', 'Você perde a diferença de vida', 'O defensor cai', 'Nada acontece', 'ATK menor que a DEF: quem atacou perde a diferença e o defensor fica.'],
    ['Quando o ataque vai direto na vida do oponente?', 'Quando ele não tem monstros em campo', 'Quando você tem mais ATK', 'Só com magias', 'Sem monstros do outro lado, o ataque acerta direto a vida.'],
    ['Quantos monstros você pode invocar por turno?', '1', '2', '3', 'Só 1 invocação por turno. Escolha bem qual vai entrar.'],
    ['Um monstro de nível 5 ou 6 precisa de quê?', 'Um sacrifício', 'Dois sacrifícios', 'Nenhum', 'Nível 1 a 4 entra livre, 5 e 6 pedem 1 sacrifício e 7 ou mais pedem 2.'],
    ['Um monstro de nível 7 ou mais precisa de quantos sacrifícios?', '2', '1', '3', 'Nível 7 ou mais pede 2 sacrifícios. Vale a pena: são os monstros mais fortes.'],
    ['O que acontece no 1º turno do duelo?', 'Ninguém ataca', 'Só o primeiro jogador ataca', 'Todos atacam', 'No 1º turno ninguém ataca. Use-o para montar o campo.'],
    ['Quando um monstro recém-invocado pode atacar?', 'No turno seguinte', 'Na hora', 'Só em DEF', 'Monstro recém-invocado só ataca no turno seguinte.'],
    ['Quantas zonas de armadilha você tem?', '3', '1', '5', 'São 3 zonas. Se estiverem cheias, não dá para colocar outra.'],
    ['Quando a armadilha do oponente pode ser ativada?', 'Quando você declara um ataque', 'Quando você compra uma carta', 'Só no fim do turno', 'A armadilha é ativada quando o ataque é declarado. Cuidado com campos de armadilhas fechadas.'],
    ['Quantas vezes você pode usar a habilidade num duelo?', '1 vez', 'Todo turno', '3 vezes', 'A habilidade vale 1 vez por duelo. Guarde para a hora certa.'],
    ['Na chuva, quem ganha +300 de ATK?', 'Aqua, Peixe e Serpente Marinha', 'Piro e Planta', 'Fada e Inseto', 'Chuva ao ar livre dá +300 ATK aos tipos de água, para os dois lados.'],
    ['À noite (19h às 5h), quem ganha +300 de ATK?', 'Fada, Besta Alada e Inseto', 'Aqua e Peixe', 'Rocha e Máquina', 'À noite os tipos Fada, Besta Alada e Inseto ganham +300 ATK, em duelos contra a IA.'],
    ['Com sol forte (10h às 16h, ao ar livre), quem ganha +300 de ATK?', 'Piro e Planta', 'Fada e Besta Alada', 'Aqua e Peixe', 'Sol forte beneficia Piro e Planta, para os dois lados.'],
    ['O bônus de clima vale para quem?', 'Para os dois duelistas', 'Só para você', 'Só para o oponente', 'O bônus é por tipo e vale para os dois lados. Monte o deck pensando no tempo.'],
    ['Quantas cartas você compra no começo do seu turno?', '1', '2', '3', 'Você compra 1 carta por turno, antes de invocar.'],
    ['O que o botão Fim do turno faz?', 'Passa a vez para o oponente', 'Desiste do duelo', 'Compra uma carta', 'Quando terminar suas jogadas, toque em Fim do turno.'],
  ];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function start() {
    const L = Life.L, qs = shuffle(B.slice()).slice(0, 5);
    if (typeof Loja !== 'undefined' && Loja.bell) Loja.bell(0.06);
    World.dialog({ title: 'Prof. Sol', text: 'Atenção, turma! Cada setor responde uma pergunta. Você fala por todos: vale a nota da sala inteira.', buttons: [{ label: 'Começar', fn: () => setTimeout(() => ask(qs, 0, 0, L.quizDia === L.day), 30) }, { label: 'Agora não', alt: true }] });
  }
  function ask(qs, i, ok, again) {
    if (i >= qs.length) return end(ok, again);
    const q = qs[i], opts = shuffle([q[1], q[2], q[3]]);
    World.dialog({ title: 'Setor ' + ['Rubi', 'Âmbar', 'Safira', 'Esmeralda'][i % 4] + ' · pergunta ' + (i + 1) + '/5', text: q[0], buttons: opts.map(o => ({ label: o, fn: () => setTimeout(() => {
      const hit = o === q[1]; sfx(hit ? 'win' : 'click');
      World.dialog({ title: hit ? 'Correto!' : 'Quase!', text: (hit ? '' : 'A resposta era: ' + q[1] + '. ') + q[4], buttons: [{ label: i < 4 ? 'Próxima' : 'Ver resultado', fn: () => setTimeout(() => ask(qs, i + 1, ok + (hit ? 1 : 0), again), 30) }] });
    }, 30) })) });
  }
  function end(ok, again) {
    const L = Life.L; let t = 'Você acertou ' + ok + ' de 5. ';
    if (again) t += 'O prêmio de hoje você já recebeu, mas treinar sempre ajuda.';
    else if (ok >= 3) { const pd = ok === 5 ? 8 : 4, c = ok === 5 ? 80 : 30; L.quizDia = L.day; Life.addPD(pd); Save.addCoins(c); Save.store(); t += 'Prêmio: +' + pd + ' PD e +' + c + ' moedas.' + (ok === 5 ? ' Nota máxima!' : ''); }
    else t += 'Tente de novo: o prêmio sai com 3 acertos.';
    if (ok >= 3) { t += ' A turma aplaude!'; if (typeof Loja !== 'undefined' && Loja.bell) Loja.bell(0.05); }
    World.dialog({ title: 'Prof. Sol', text: t, buttons: [{ label: 'Outra rodada', fn: () => setTimeout(start, 30) }, { label: 'Sair', alt: true }] });
  }
  return { start };
})();


// ===== Sala de aula viva: alunos olham em volta, cochicham, dormem na chuva; mesa de duelo e mural de ranking =====
const Sala = (() => {
  const on = () => World.map && World.map.id === 'escola';
  const dk = n => { const m = /^d_(rubi|ambar|safira|esm)/.exec(n.spr || ''); return m ? m[1] : null; };
  const NOME = { rubi: 'Rubi', ambar: 'Âmbar', safira: 'Safira', esm: 'Esmeralda' };
  const hash = id => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; };
  let chuva = false, ck = 0;
  function update(dt) {
    if (!on()) return;
    const now = performance.now(), me = World.me;
    if (now > ck) { ck = now + 3000; chuva = Clima.kind === 'rain' || Clima.kind === 'storm'; }
    World.map.npcs.forEach(n => {
      if (!n.sala) { if (n.id === World.map.npcs[0].id && now > (n._lt || 0)) { n._lt = now + 5000 + Math.random() * 4000; n.dir = ['south', 'south', 'south-east', 'south-west'][Math.floor(Math.random() * 4)]; } return; }
      const sl = chuva && hash(n.id) % 4 === 0 && Math.hypot(n.x * 16 + 8 - me.px, n.y * 16 + 12 - me.py) > 38;
      n._zz = sl;
      if (now < (n._lt || 0)) return;
      n._lt = now + 3500 + Math.random() * 8000;
      const r = Math.random();
      n.dir = sl ? 'north' : r < 0.68 ? 'north' : r < 0.78 ? 'north-east' : r < 0.88 ? 'north-west' : r < 0.94 ? 'east' : 'west';   // olha em volta ou cochicha com o vizinho
    });
  }
  function ents(list, g, map) {
    if (!on()) return;
    map.npcs.forEach(n => { if (!n._zz) return; const fy = n.y * 16 + 12, x = n.x * 16 + 8;
      list.push({ k: 'zz', y: fy + 2, f: () => { const T = Date.now() / 500 + n.x; g.save(); g.fillStyle = '#e8f6ff'; g.strokeStyle = '#27405f'; g.lineWidth = 2; g.font = 'bold 6px monospace'; g.textAlign = 'center'; const yy = fy - 38 + Math.sin(T) * 1.5; g.strokeText('Zz', x + 6, yy); g.fillText('Zz', x + 6, yy); g.restore(); } }); });
  }
  function ranking() {
    const tot = {}, win = {};
    World.map.npcs.forEach(n => { if (!n.sala) return; const k = dk(n); if (!k) return; tot[k] = (tot[k] || 0) + 1; if (Save.won[n.id]) win[k] = (win[k] || 0) + 1; });
    const rows = Object.keys(tot).map(k => ({ k, w: win[k] || 0, t: tot[k] })).sort((a, b) => b.w / b.t - a.w / a.t);
    const t = rows.map((r, i) => (i + 1) + 'º ' + NOME[r.k] + ': ' + r.w + ' de ' + r.t + ' vencidos').join(' · ');
    World.dialog({ title: 'Mural: ranking dos setores', text: t + '. Vença os alunos de cada setor para subir o seu dormitório.', buttons: [{ label: 'Ok' }] });
  }
  function demo() {
    const L = Life.L, P = [
      'Vamos simular um turno. Você compra 1 carta no começo da vez e olha a mão.',
      'Invoque 1 monstro por turno. Nível 1 a 4 entra livre, 5 e 6 pedem 1 sacrifício, 7 ou mais pedem 2.',
      'No 1º turno ninguém ataca. Aproveite para colocar até 3 armadilhas viradas para baixo.',
      'A partir do 2º turno, ataque. ATK maior vence e o perdedor paga a diferença. Sem monstros do outro lado, o ataque vai direto na vida.',
      'Chuva, sol e noite dão +300 ATK a certos tipos, para os dois lados. Use a habilidade 1 vez por duelo e termine com Fim do turno.'
    ];
    const step = i => {
      if (i >= P.length) {
        let t = 'Foi isso. Agora mostre na prática: desafie um aluno.';
        if (L.demoDia !== L.day) { L.demoDia = L.day; Life.addPD(3); Save.store(); t += ' (+3 PD pela aula de demonstração)'; }
        World.dialog({ title: 'Prof. Sol', text: t, buttons: [{ label: 'Valeu, professor' }] }); return;
      }
      World.dialog({ title: 'Demonstração ' + (i + 1) + '/' + P.length, text: P[i], buttons: [{ label: i < P.length - 1 ? 'Próximo' : 'Concluir', fn: () => setTimeout(() => step(i + 1), 30) }, { label: 'Sair', alt: true }] });
    };
    if (typeof Loja !== 'undefined' && Loja.bell) Loja.bell(0.05);
    step(0);
  }
  function interact(m, hasBest) {
    if (!on() || hasBest) return false;
    if (m.px > 316 && m.px < 388 && m.py > 560 && m.py < 600) { demo(); return true; }      // mesa de duelo
    if (m.px > 44 && m.px < 124 && m.py > 74 && m.py < 108) { ranking(); return true; }     // mural
    return false;
  }
  return { update, ents, interact };
})();
