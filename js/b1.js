'use strict';

/* ===== carddata.js ===== */
'use strict';
// ---------- Cartas como DADOS (uma linha por carta) ----------
// Para criar uma carta nova: acrescente uma linha aqui e rode  node tools/balance.js orcamento
// tipo: M monstro | S magia | T armadilha.  copies = peso nos decks dos NPCs.  own = cópias que o jogador já tem no início.
// Monstros: nível 1-4 sem tributo, 5-6 um tributo, 7+ dois tributos. Efeitos: monstros dbl pierce morte(draw|burn|heal)+mamt; S: heal burn buff kill draw sleep revive campo(cel) equip(amt amt2 grant); T: destroy negate thorns blanket freeze reflect.
const CARD_DATA_VERSION = 1;
const CARD_DATA = [
  {"id":"brasinha","inv":1,"anim":"brasinha","tipo":"M","nome":"Brasinha","el":"fogo","lv":2,"atk":700,"def":500,"copies":3,"own":2,"desc":"Uma chama pequena e teimosa. Aparece sempre que alguém esquece o fogão ligado."},
  {"id":"gotinha","inv":1,"anim":"gotinha","tipo":"M","nome":"Gotinha Guardiã","el":"agua","lv":2,"atk":500,"def":900,"copies":3,"own":2,"desc":"Cai do teto do banheiro e protege o ralo com a própria vida."},
  {"id":"cogumelo","inv":1,"anim":"cogumelo","tipo":"M","nome":"Cogumelo Sonolento","el":"terra","lv":3,"atk":1000,"def":1100,"copies":3,"own":2,"desc":"Dorme o dia todo atrás da geladeira. Acorda só para bocejar."},
  {"id":"morcego","inv":1,"anim":"morcego","tipo":"M","nome":"Morcego da Meia-Noite","el":"sombra","lv":3,"atk":900,"def":800,"copies":3,"own":2,"desc":"Só aparece depois do toque de recolher."},
  {"id":"fada","inv":1,"anim":"fada","tipo":"M","nome":"Fada Lanterna","el":"luz","lv":3,"atk":1200,"def":1100,"copies":3,"own":2,"desc":"Ilumina o corredor quando acaba a luz."},
  {"id":"lobo","anim":"lobo","inv":1,"estados":1,"tipo":"M","nome":"Lobo de Cinza","el":"fogo","lv":4,"atk":1600,"def":1000,"copies":2,"own":1,"desc":"Nasceu da última fogueira do acampamento da turma."},
  {"id":"golem","inv":1,"anim":"golem","tipo":"M","nome":"Golem de Musgo","el":"terra","lv":4,"atk":1200,"def":1800,"copies":2,"own":1,"desc":"Lento, teimoso e impossível de empurrar."},
  {"id":"sereia","inv":1,"anim":"sereia","tipo":"M","nome":"Sereia da Banheira","el":"agua","lv":4,"atk":1400,"def":1300,"copies":2,"own":1,"desc":"Canta no chuveiro e ninguém tem coragem de reclamar."},
  {"id":"cavaleiro","inv":1,"anim":"cavaleiro","tipo":"M","nome":"Cavaleiro de Giz","el":"luz","lv":5,"atk":2300,"def":1600,"copies":2,"own":0,"desc":"Desenhado no quadro por um aluno entediado. Ganhou vida."},
  {"id":"dragao","inv":1,"anim":"dragao","tipo":"M","nome":"Dragão de Fumaça","el":"sombra","lv":6,"atk":2100,"def":1700,"copies":2,"own":0,"desc":"Sobe pela chaminé do refeitório às terças-feiras."},
  {"id":"fenix","inv":1,"anim":"fenix","tipo":"M","nome":"Fênix de Papel","el":"fogo","lv":6,"atk":2300,"def":1600,"copies":2,"own":0,"desc":"Dobrada com cuidado, queimada com carinho, renasce sempre."},
  {"id":"kraken","inv":1,"anim":"kraken","tipo":"M","nome":"Kraken de Sabão","el":"agua","lv":7,"atk":2700,"def":2200,"copies":1,"own":0,"desc":"Mora na máquina de lavar do porão. Respeite."},
  {"id":"tita","inv":1,"anim":"tita","tipo":"M","nome":"Titã da Biblioteca","el":"terra","lv":7,"atk":2700,"def":2300,"copies":1,"own":0,"desc":"Guarda os livros proibidos e nunca devolve nenhum."},
  {"id":"anjo","inv":1,"anim":"anjo","tipo":"M","nome":"Anjo do Toque de Recolher","el":"luz","lv":8,"atk":2800,"def":2000,"copies":1,"own":0,"desc":"Quando ele aparece, todas as luzes do dormitório se apagam."},
  {"id":"cafe","tipo":"S","nome":"Café Forte","ico":"☕","fx":"heal","amt":1000,"alvo":null,"copies":2,"own":1,"desc":"Recupera 1000 pontos de vida."},
  {"id":"faisca","tipo":"S","nome":"Faísca","ico":"⚡","fx":"burn","amt":800,"alvo":null,"copies":2,"own":1,"desc":"Causa 800 de dano direto ao oponente."},
  {"id":"tonico","tipo":"S","nome":"Tônico de Fúria","ico":"💪","fx":"buff","amt":500,"alvo":"own","copies":0,"own":0,"desc":"Um monstro seu ganha +500 de ATK para sempre."},
  {"id":"vassoura","tipo":"S","nome":"Vassoura Mágica","ico":"🧹","fx":"kill","amt":0,"alvo":"opp","maxlv":5,"copies":2,"own":1,"desc":"Destrói um monstro do oponente de nível 5 ou menos."},
  {"id":"biblioteca","tipo":"S","nome":"Biblioteca Secreta","ico":"📚","fx":"draw","amt":2,"alvo":null,"copies":2,"own":1,"desc":"Compre 2 cartas."},
  {"id":"pirilampo","inv":1,"anim":"pirilampo","tipo":"M","nome":"Pirilampo Faceiro","el":"luz","lv":2,"atk":900,"def":700,"copies":2,"own":0,"desc":"Acende a barriga para achar o controle remoto no escuro."},
  {"id":"sapo","inv":1,"anim":"sapo","tipo":"M","nome":"Sapo da Chuva","el":"agua","lv":3,"atk":1000,"def":1000,"copies":2,"own":0,"desc":"Só sai de casa de capa amarela. Nunca esquece o guarda-chuva."},
  {"id":"urso","inv":1,"anim":"urso","tipo":"M","nome":"Urso de Remendos","el":"terra","lv":4,"atk":1600,"def":1500,"copies":2,"own":0,"desc":"Costurado com meias perdidas. Abraça forte demais."},
  {"id":"gato","inv":1,"anim":"gato","tipo":"M","nome":"Gato do Corredor Escuro","el":"sombra","lv":4,"atk":1500,"def":900,"copies":2,"own":0,"desc":"Aparece onde ninguém acendeu a luz. Mia só para o Mestre Alvo."},
  {"id":"salamandra","inv":1,"anim":"salamandra","tipo":"M","nome":"Salamandra de Vela","el":"fogo","lv":5,"atk":2200,"def":1300,"copies":2,"own":0,"desc":"Dorme enrolada numa vela de aniversário esquecida."},
  {"id":"hidra","inv":1,"anim":"hidra","tipo":"M","nome":"Hidra Encanada","el":"agua","lv":6,"atk":2300,"def":1900,"copies":1,"own":0,"desc":"Cada cabeça é um cano diferente. Todas vazam."},
  {"id":"guardiao","inv":1,"anim":"guardiao","tipo":"M","nome":"Guardião do Relógio","el":"luz","lv":7,"atk":2700,"def":1900,"copies":1,"own":0,"desc":"Marca o toque de recolher e nunca atrasa um segundo."},
  {"id":"sono","tipo":"S","nome":"Soneca Forçada","ico":"😴","fx":"sleep","amt":0,"alvo":"opp","copies":2,"own":0,"desc":"Força um monstro do oponente a ficar em defesa."},
  {"id":"ressurge","tipo":"S","nome":"Segunda Chance","ico":"💚","fx":"revive","amt":0,"alvo":null,"copies":1,"own":0,"desc":"Traz de volta o monstro mais forte do seu cemitério."},
  {"id":"espelho","tipo":"T","nome":"Espelho Arcano","ico":"🪞","fx":"destroy","amt":0,"maxlv":5,"copies":2,"own":0,"desc":"Quando o oponente atacar: anula o ataque e destrói o atacante, se for de nível 5 ou menos."},
  {"id":"lunar","tipo":"T","nome":"Escudo Lunar","ico":"🛡","fx":"negate","amt":500,"copies":2,"own":0,"desc":"Quando o oponente atacar: anula o ataque e você recupera 500 de vida."},
  {"id":"espinhos","tipo":"T","nome":"Trepadeira de Espinhos","ico":"🌵","fx":"thorns","amt":600,"copies":2,"own":0,"desc":"Quando o oponente atacar: anula o ataque e causa 600 de dano a ele."},
  {"id":"cobertor","tipo":"T","nome":"Cobertor Pesado","ico":"🛏","fx":"blanket","amt":0,"maxlv":6,"copies":2,"own":0,"desc":"Quando o oponente atacar: anula o ataque e o atacante vai para defesa (se for de nível 6 ou menos)."},
  {"id":"fagulha","inv":1,"anim":"fagulha","tipo":"M","nome":"Fagulha Viva","el":"fogo","lv":1,"atk":450,"copies":2,"own":2,"morte":"burn","mamt":300,"desc":"Quando cai no cemitério, causa 300 de dano ao oponente.","def":350},
  {"id":"rato","inv":1,"anim":"rato","tipo":"M","nome":"Rato de Biblioteca","el":"terra","lv":1,"atk":400,"copies":2,"own":2,"morte":"draw","mamt":1,"desc":"Quando cai no cemitério, você compra 1 carta.","def":400},
  {"id":"vagalume","inv":1,"anim":"vagalume","tipo":"M","nome":"Vagalume Mensageiro","el":"luz","lv":1,"atk":400,"copies":2,"own":2,"morte":"heal","mamt":400,"desc":"Quando cai no cemitério, você recupera 400 de vida.","def":400},
  {"id":"libelula","inv":1,"anim":"libelula","tipo":"M","nome":"Libélula Veloz","el":"agua","lv":2,"atk":600,"copies":2,"own":2,"dbl":1,"desc":"Ataque duplo: pode atacar 2 vezes no mesmo turno.","def":500},
  {"id":"peixe","voa":1,"inv":1,"anim":"peixe","tipo":"M","nome":"Peixe-lança","el":"agua","lv":2,"atk":800,"copies":2,"own":2,"pierce":1,"desc":"Perfurante: se destruir um monstro em defesa, o dano que sobra vai na vida do oponente.","def":500},
  {"id":"coruja","inv":1,"anim":"coruja","tipo":"M","nome":"Coruja Noturna","el":"sombra","lv":2,"atk":700,"copies":2,"own":2,"morte":"draw","mamt":1,"desc":"Quando cai no cemitério, você compra 1 carta.","def":500},
  {"id":"aprendiz","inv":1,"anim":"aprendiz","tipo":"M","nome":"Aprendiz de Luz","el":"luz","lv":2,"atk":800,"copies":2,"own":2,"desc":"Um aluno novo, mas com boa pontaria. Ainda não aprendeu truques.","def":700},
  {"id":"raposa","inv":1,"anim":"raposa","tipo":"M","nome":"Raposa Ágil","el":"fogo","lv":3,"atk":900,"copies":2,"own":2,"dbl":1,"desc":"Ataque duplo: pode atacar 2 vezes no mesmo turno.","def":800},
  {"id":"javali","inv":1,"anim":"javali","tipo":"M","nome":"Javali Cavador","el":"terra","lv":3,"atk":1100,"copies":2,"own":2,"pierce":1,"desc":"Perfurante: se destruir um monstro em defesa, o dano que sobra vai na vida do oponente.","def":800},
  {"id":"campo_fogo","tipo":"S","nome":"Chão Vulcânico","ico":"🌋","fx":"campo","cel":"fogo","amt":300,"alvo":null,"copies":2,"own":1,"desc":"Campo: seus monstros de Fogo ganham +300 de ATK e DEF enquanto esta carta estiver ativa. Outra carta de campo a substitui."},
  {"id":"campo_agua","tipo":"S","nome":"Lago Sereno","ico":"🌊","fx":"campo","cel":"agua","amt":300,"alvo":null,"copies":2,"own":1,"desc":"Campo: seus monstros de Água ganham +300 de ATK e DEF enquanto esta carta estiver ativa. Outra carta de campo a substitui."},
  {"id":"espada","tipo":"S","nome":"Presas Afiadas","ico":"🐺","fx":"equip","amt":500,"amt2":0,"alvo":"own","copies":2,"own":1,"desc":"Reforço de ataque: o monstro ganha +500 ATK e fica em Fúria enquanto estiver em campo."},
  {"id":"lanca","tipo":"S","nome":"Casco de Pedra","ico":"🪨","fx":"equip","amt":0,"amt2":500,"alvo":"own","copies":2,"own":1,"desc":"Reforço de defesa: o monstro ganha +500 DEF e fica em Fortaleza enquanto estiver em campo."},
  {"id":"gelo","tipo":"T","nome":"Gelo Súbito","ico":"🧊","fx":"freeze","amt":0,"copies":2,"own":1,"desc":"Quando o oponente atacar: anula o ataque e o atacante não pode atacar no próximo turno dele."},
  {"id":"reflexo","tipo":"T","nome":"Reflexo Cruel","ico":"🔰","fx":"reflect","amt":0,"copies":2,"own":1,"desc":"Quando o oponente atacar: anula o ataque e devolve metade do ATK do atacante como dano a ele."},
];

;

/* ===== cards.js ===== */
'use strict';
// ---------- Elementos e cartas (tudo original) ----------
const ELEM = {
  fogo:  { nome: 'Fogo',   cor: ['#ffe0a3', '#ff8a3d', '#c23b22', '#4a1410'], glow: '255,138,61',  ico: '🔥', frame: '#ff8a3d', bg: '#4a1f14' },
  agua:  { nome: 'Água',   cor: ['#bff3ff', '#4cc3ff', '#1f6fd1', '#0d2a5c'], glow: '76,195,255',  ico: '💧', frame: '#4cc3ff', bg: '#12305c' },
  terra: { nome: 'Terra',  cor: ['#d9f5a0', '#78c850', '#3b8a3e', '#17361c'], glow: '120,200,80',  ico: '🌿', frame: '#78c850', bg: '#17361c' },
  sombra:{ nome: 'Sombra', cor: ['#e0b8ff', '#a063e8', '#5a2a9c', '#1e0f3d'], glow: '160,99,232',  ico: '🌙', frame: '#a063e8', bg: '#2a1650' },
  luz:   { nome: 'Luz',    cor: ['#fffbd0', '#ffe066', '#e0a21a', '#5a3a05'], glow: '255,224,102', ico: '✨', frame: '#ffe066', bg: '#4a3a10' },
};

// As cartas ficam em js/carddata.js (só dados). Aqui elas viram objetos do jogo.
// own = cópias que você já tem no começo; copies = peso nos decks dos NPCs
function buildCardList(data) {
  return data.map(d => {
    const own = d.own == null ? d.copies : d.own;
    if (d.tipo === 'M') return { id: d.id, nome: d.nome, type: 'M', el: d.el, lv: d.lv, atk: d.atk, def: d.def, copies: d.copies, desc: d.desc, rar: d.rar, own, dbl: d.dbl, pierce: d.pierce, morte: d.morte, mamt: d.mamt, anim: d.anim, inv: d.inv, estados: d.estados, atq: d.atq, voa: d.voa };
    if (d.tipo === 'S') return { id: d.id, nome: d.nome, type: 'S', el: null, ico: d.ico, fx: d.fx, amt: d.amt, amt2: d.amt2, cel: d.cel, grant: d.grant, alvo: d.alvo, maxlv: d.maxlv, copies: d.copies, desc: d.desc, rar: d.rar, own };
    return { id: d.id, nome: d.nome, type: 'T', el: null, ico: d.ico, fx: d.fx, amt: d.amt, alvo: null, maxlv: d.maxlv, copies: d.copies, desc: d.desc, rar: d.rar, own };
  });
}
const CARD_LIST = buildCardList(CARD_DATA);

// ----- orçamento de poder dos monstros: ATK+DEF esperado por nível (±16%) -----
const POWER_BUDGET = { 1: 900, 2: 1400, 3: 2000, 4: 2700, 5: 3500, 6: 4200, 7: 5100, 8: 5500, 9: 6000, 10: 6500 };
function powerCheck(c) {
  if (c.type !== 'M') return null;
  const b = POWER_BUDGET[c.lv]; if (!b) return { ok: false, msg: 'nível ' + c.lv + ' fora da tabela' };
  const pen = (c.dbl ? 0.15 : 0) + (c.pierce ? 0.1 : 0) + (c.morte ? 0.1 : 0);   // efeitos custam poder
  const bb = b * (1 - pen);
  const sum = c.atk + c.def, dev = (sum - bb) / bb;
  const per = c.atk / c.lv;
  const msgs = [];
  if (Math.abs(dev) > 0.16) msgs.push('ATK+DEF ' + sum + ' fora do orçamento ' + Math.round(bb) + ' (' + Math.round(dev * 100) + '%)');
  if (per > 460) msgs.push('ATK por nível ' + Math.round(per) + ' (máx. 460)');
  return { ok: !msgs.length, dev, sum, budget: bb, msg: msgs.join('; ') };
}

// Tipo do monstro, com os mesmos nomes do Yu-Gi-Oh
const RACA = {brasinha:'Piro',fagulha:'Piro',gotinha:'Aqua',sereia:'Aqua',sapo:'Aqua',kraken:'Serpente Marinha',hidra:'Serpente Marinha',peixe:'Peixe',
  cogumelo:'Planta',morcego:'Besta Alada',coruja:'Besta Alada',fenix:'Besta Alada',lobo:'Besta',urso:'Besta',gato:'Besta',rato:'Besta',raposa:'Besta',javali:'Besta',
  fada:'Fada',anjo:'Fada',golem:'Rocha',tita:'Rocha',cavaleiro:'Guerreiro',guardiao:'Máquina',
  dragao:'Dragão',pirilampo:'Inseto',vagalume:'Inseto',libelula:'Inseto',salamandra:'Réptil',aprendiz:'Mago'};
const CARDS = {};
CARD_LIST.forEach(c => { CARDS[c.id] = c; });

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// deck de NPC: 30 cartas sorteadas do conjunto todo, com preferência pelo elemento do NPC
function buildDeck(el, tier) {
  const all = [];
  const cap = [8, 4, 5, 6, 8, 8][tier || 0];   // quanto mais alto o dormitório, mais fortes as cartas
  CARD_LIST.forEach(c => {
    if (c.type === 'M' && c.lv > cap) return;
    const n = c.copies + (el && c.el === el && !(c.type === 'M' && c.lv >= 7) ? 2 : 0);   // cartas de 2 tributos não ganham cópia extra (deixavam o deck pesado)
    for (let i = 0; i < n; i++) all.push(c.id);
  });
  return shuffle(all).slice(0, 30);
}

// Raridades (como no Yu-Gi-Oh): C comum · R rara · S super rara · U ultra rara · X secreta
const RAR_ORDER = ['C', 'R', 'S', 'U', 'X'];
const RAR_FIX = { biblioteca: 'R', vassoura: 'R', ressurge: 'S', campo_fogo: 'R', campo_agua: 'R', espada: 'R', lanca: 'R', espelho: 'S', reflexo: 'S' };
function rarity(c) {
  if (c.rar) return c.rar;
  if (RAR_FIX[c.id]) return RAR_FIX[c.id];
  if (c.type === 'M') return c.lv <= 2 ? 'C' : c.lv <= 4 ? 'R' : c.lv <= 6 ? 'S' : c.lv <= 7 ? 'U' : 'X';
  return c.type === 'T' ? 'R' : 'C';
}
const RARNAME = { C: 'COMUM', R: 'RARA', S: 'SUPER RARA', U: 'ULTRA RARA', X: 'SECRETA' };

function starterCol() {
  const col = {};
  CARD_LIST.forEach(c => { if (c.own) col[c.id] = c.own; });
  return col;
}
// deck sugerido: até 10 magias/armadilhas e o resto de monstros, dos mais fracos aos mais fortes
function autoDeck(col, fraco) {   // fraco = true monta o deck mais fraco possível (usado no duelo do portão)
  const out = [];
  CARD_LIST.filter(c => c.type !== 'M').forEach(c => {
    for (let i = 0; i < Math.min(col[c.id] || 0, 2) && out.length < 10; i++) out.push(c.id);
  });
  CARD_LIST.filter(c => c.type === 'M').sort((a, b) => fraco ? a.lv - b.lv : (b.atk + b.def) - (a.atk + a.def)).forEach(c => {
    for (let i = 0; i < Math.min(col[c.id] || 0, 3) && out.length < 30; i++) out.push(c.id);
  });
  return out;
}
function deckOk(deck, col) {
  if (!Array.isArray(deck) || deck.length !== 30) return false;
  const n = {};
  for (const id of deck) {
    if (!CARDS[id]) return false;
    n[id] = (n[id] || 0) + 1;
    if (n[id] > 3 || (col && n[id] > (col[id] || 0))) return false;
  }
  return true;
}
function rollCard(minR) {
  const r = Math.random();
  let want = r < 0.60 ? 'C' : r < 0.85 ? 'R' : r < 0.95 ? 'S' : r < 0.99 ? 'U' : 'X';
  if (minR && RAR_ORDER.indexOf(want) < RAR_ORDER.indexOf(minR)) want = minR;
  const pool = CARD_LIST.filter(c => rarity(c) === want);
  return (pool.length ? pool : CARD_LIST)[Math.floor(Math.random() * (pool.length || CARD_LIST.length))].id;
}

// monstros de nível 5-6 pedem 1 tributo; 7+ pedem 2
function needTrib(c) { return c.lv >= 7 ? 2 : c.lv >= 5 ? 1 : 0; }

;
