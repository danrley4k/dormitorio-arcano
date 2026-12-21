'use strict';
// ---------- Coleções (pacotinhos) ----------
// Cada lançamento é um pacote com a sua própria lista de cartas, como os boxes dos jogos de cartas.
// Para lançar um pacote novo: acrescente as cartas em NOVAS_CARTAS (se forem novas) e uma entrada em PACKS.
// As cartas novas ficam aqui (e não no carddata.js) para o navegador não usar uma cópia velha daquele arquivo.

const NOVAS_CARTAS = [
  // ----- Noite Sombria (lançamento 1) -----
  {"id":"ns_vela","inv":1,"anim":"ns_vela","tipo":"M","nome":"Velinha Assombrada","el":"sombra","lv":1,"atk":450,"def":350,"copies":0,"own":0,"rar":"C","morte":"burn","mamt":300,"desc":"Quando cai no cemitério, causa 300 de dano ao oponente."},
  {"id":"ns_corvo","inv":1,"anim":"ns_corvo","tipo":"M","nome":"Corvo Sentinela","el":"sombra","lv":2,"atk":700,"def":550,"copies":0,"own":0,"rar":"C","morte":"draw","mamt":1,"desc":"Vigia os telhados do campus. Quando cai no cemitério, você compra 1 carta."},
  {"id":"ns_aranha","inv":1,"anim":"ns_aranha","tipo":"M","nome":"Aranha Tecelã","el":"terra","lv":2,"atk":750,"def":500,"copies":0,"own":0,"rar":"C","pierce":1,"desc":"Perfurante: se destruir um monstro em defesa, o dano que sobra vai na vida do oponente."},
  {"id":"ns_fantasma","inv":1,"anim":"ns_fantasma","tipo":"M","nome":"Fantasminha Travesso","el":"sombra","lv":3,"atk":900,"def":800,"copies":0,"own":0,"rar":"R","dbl":1,"desc":"Ataque duplo: pode atacar 2 vezes no mesmo turno. Adora esconder meias."},
  {"id":"ns_lobis","inv":1,"anim":"ns_lobis","tipo":"M","nome":"Lobisomem Uivante","el":"sombra","lv":4,"atk":1500,"def":1200,"copies":0,"own":0,"rar":"R","desc":"Durante o dia é o monitor do dormitório. À noite, ninguém sabe."},
  {"id":"ns_vampira","inv":1,"anim":"ns_vampira","tipo":"M","nome":"Condessa Vampira","el":"sombra","lv":5,"atk":1800,"def":1350,"copies":0,"own":0,"rar":"S","morte":"heal","mamt":600,"desc":"Quando cai no cemitério, você recupera 600 de vida."},
  {"id":"ns_cavaleiro","inv":1,"anim":"ns_cavaleiro","tipo":"M","nome":"Cavaleiro da Lua Negra","el":"sombra","lv":6,"atk":2200,"def":1600,"copies":0,"own":0,"rar":"U","pierce":1,"desc":"Perfurante: se destruir um monstro em defesa, o dano que sobra vai na vida do oponente."},
  {"id":"ns_dragao","inv":1,"anim":"ns_dragao","tipo":"M","nome":"Dragão do Eclipse","el":"sombra","lv":8,"atk":3000,"def":2500,"copies":0,"own":0,"rar":"X","desc":"Quando o sol e a lua se cruzam, ele abre as asas e a noite cai sobre o campo."},
  {"id":"ns_nevoa","tipo":"S","nome":"Névoa da Meia-Noite","ico":"🌫","fx":"sleep","amt":0,"alvo":"opp","copies":0,"own":0,"rar":"C","desc":"Força um monstro do oponente a ficar em defesa."},
  {"id":"ns_uivo","tipo":"S","nome":"Uivo da Lua Cheia","ico":"🌕","fx":"buff","amt":600,"alvo":"own","copies":0,"own":0,"rar":"R","desc":"Um monstro seu ganha +600 de ATK para sempre."},
  {"id":"ns_teia","tipo":"T","nome":"Teia Pegajosa","ico":"🕸","fx":"freeze","amt":0,"copies":0,"own":0,"rar":"R","desc":"Quando o oponente atacar: anula o ataque e o atacante não pode atacar no próximo turno dele."},
  {"id":"ns_espelho","tipo":"T","nome":"Espelho Partido","ico":"🪞","fx":"reflect","amt":0,"copies":0,"own":0,"rar":"S","desc":"Quando o oponente atacar: anula o ataque e devolve metade do ATK do atacante como dano a ele."},
  // ----- Noite Sombria: segunda leva -----
  {"id":"ns_abobora","inv":1,"anim":"ns_abobora","tipo":"M","nome":"Abóbora Assombrada","el":"terra","lv":2,"atk":700,"def":650,"copies":0,"own":0,"rar":"C","desc":"O brilho nos olhos só aparece depois da meia-noite. Cuidado com os espinhos."},
  {"id":"ns_esqueleto","inv":1,"anim":"ns_esqueleto","tipo":"M","nome":"Esqueleto Guerreiro","el":"sombra","lv":3,"atk":1100,"def":900,"copies":0,"own":0,"rar":"C","desc":"Já perdeu a cabeça uma vez, mas continua firme com a espada enferrujada."},
  {"id":"ns_bruxa","inv":1,"anim":"ns_bruxa","tipo":"M","nome":"Bruxa da Lua","el":"sombra","lv":4,"atk":1300,"def":1100,"copies":0,"own":0,"rar":"R","morte":"draw","mamt":1,"desc":"Quando cai no cemitério, você compra 1 carta."},
  {"id":"ns_gargula","inv":1,"anim":"ns_gargula","tipo":"M","nome":"Gárgula de Pedra","el":"terra","lv":4,"atk":1100,"def":1600,"copies":0,"own":0,"rar":"R","desc":"Fica imóvel nos telhados durante o dia. À noite, protege o dormitório."},
  {"id":"ns_mumia","inv":1,"anim":"ns_mumia","tipo":"M","nome":"Múmia Ancestral","el":"sombra","lv":5,"atk":1600,"def":1550,"copies":0,"own":0,"rar":"S","morte":"burn","mamt":500,"desc":"Quando cai no cemitério, causa 500 de dano ao oponente."},
  {"id":"ns_boneca","inv":1,"anim":"ns_boneca","tipo":"M","nome":"Boneca Amaldiçoada","el":"sombra","lv":5,"atk":1700,"def":1250,"copies":0,"own":0,"rar":"S","dbl":1,"desc":"Ataque duplo: pode atacar 2 vezes no mesmo turno. Não olhe nos olhos dela."},
  {"id":"ns_ceifador","inv":1,"anim":"ns_ceifador","tipo":"M","nome":"Ceifador","el":"sombra","lv":7,"atk":2800,"def":1800,"copies":0,"own":0,"rar":"U","pierce":1,"desc":"Perfurante: se destruir um monstro em defesa, o dano que sobra vai na vida do oponente."},
  {"id":"ns_lich","inv":1,"anim":"ns_lich","tipo":"M","nome":"Rei Lich","el":"sombra","lv":9,"atk":2900,"def":2500,"copies":0,"own":0,"rar":"X","morte":"draw","mamt":2,"desc":"Quando cai no cemitério, você compra 2 cartas. Seu reino nunca dorme."},
  {"id":"ns_lua","tipo":"S","nome":"Lua Sangrenta","ico":"🌕","fx":"campo","cel":"sombra","amt":300,"alvo":null,"copies":0,"own":0,"rar":"R","desc":"Campo: seus monstros de Sombra ganham +300 de ATK e DEF enquanto esta carta estiver ativa. Outra carta de campo a substitui."},
  {"id":"ns_pocao","tipo":"S","nome":"Poção Sombria","ico":"🧪","fx":"heal","amt":800,"alvo":null,"copies":0,"own":0,"rar":"C","desc":"Recupera 800 pontos de vida."},
  {"id":"ns_maldicao","tipo":"T","nome":"Maldição","ico":"☠","fx":"thorns","amt":800,"copies":0,"own":0,"rar":"S","desc":"Quando o oponente atacar: anula o ataque e causa 800 de dano a ele."},
  {"id":"ns_cemiterio","tipo":"S","nome":"Cemitério Assombrado","ico":"🪦","fx":"revive","amt":0,"alvo":null,"copies":0,"own":0,"rar":"R","desc":"Traz de volta o monstro mais forte do seu cemitério."},
];
Object.assign(RACA, { ns_vela: 'Demônio', ns_corvo: 'Besta Alada', ns_aranha: 'Inseto', ns_fantasma: 'Zumbi', ns_lobis: 'Besta-Guerreiro', ns_vampira: 'Zumbi', ns_cavaleiro: 'Guerreiro', ns_dragao: 'Dragão', ns_abobora: 'Planta', ns_esqueleto: 'Zumbi', ns_bruxa: 'Mago', ns_gargula: 'Rocha', ns_mumia: 'Zumbi', ns_boneca: 'Demônio', ns_ceifador: 'Demônio', ns_lich: 'Mago' });
// nomes das raridades: Comum · Incomum · Rara · Épica · Lendária (os códigos internos continuam C R S U X)
Object.assign(RARNAME, { C: 'COMUM', R: 'INCOMUM', S: 'RARA', U: 'ÉPICA', X: 'LENDÁRIA' });
buildCardList(NOVAS_CARTAS).forEach(c => { if (!CARDS[c.id]) { CARD_LIST.push(c); CARDS[c.id] = c; } });

// cor = [clara, escura, brilho]; capa = carta que aparece na frente do pacote. O mais novo fica primeiro na loja.
const PACKS = [
  { id: 'noite', nome: 'Noite Sombria', sub: 'Lançamento 1', novo: true, custo: 150, capa: 'ns_dragao', cor: ['#6b3fb8', '#120a2a', '#b98cff'],
    desc: 'Quando as luzes do dormitório se apagam, as criaturas da madrugada saem para duelar.',
    cartas: NOVAS_CARTAS.filter(c => c.id.startsWith('ns_')).map(c => c.id) },
  { id: 'despertar', nome: 'Despertar Arcano', sub: 'Coleção básica', custo: 120, capa: 'dragao', cor: ['#2f6fd8', '#0c1640', '#7cc4ff'],
    desc: 'As cartas de sempre da Academia: as primeiras criaturas que todo duelista conhece.',
    cartas: CARD_DATA.map(c => c.id) },
];
const PACK = {}; PACKS.forEach(p => { PACK[p.id] = p; });

// sorteia uma carta do pacote com a raridade pedida; sem carta dessa raridade, usa a mais próxima abaixo (e depois acima)
function rollPack(p, minR) {
  const r = Math.random();
  let want = r < 0.60 ? 'C' : r < 0.86 ? 'R' : r < 0.955 ? 'S' : r < 0.99 ? 'U' : 'X';   // épica ~3,5% e lendária 1% por carta
  if (minR && RAR_ORDER.indexOf(want) < RAR_ORDER.indexOf(minR)) want = minR;
  const by = k => p.cartas.filter(id => CARDS[id] && rarity(CARDS[id]) === k);
  let i = RAR_ORDER.indexOf(want), pool = by(want);
  for (let k = i - 1; !pool.length && k >= 0; k--) pool = by(RAR_ORDER[k]);
  for (let k = i + 1; !pool.length && k < RAR_ORDER.length; k++) pool = by(RAR_ORDER[k]);
  if (!pool.length) pool = p.cartas;
  return pool[Math.floor(Math.random() * pool.length)];
}
