'use strict';
// ---------- Cola: telas, convites online, boot ----------
const Game = { name: 'Jogador' };

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id));
}
let _tt;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove('on'), 2200);
}

const Invite = { pending: null, waitingFrom: null };

function setupNet() {
  Net.on('peers', map => {
    World.syncPeers(map);
    // oponente sumiu no meio do duelo online
    if ((Duel.mode === 'host' || Duel.mode === 'guest') && Duel.opp && Duel.opp.id && !map[Duel.opp.id]) {
      Duel._gone = Duel._gone || Date.now();
      if (Date.now() - Duel._gone > 12000 && Duel.view && Duel.view.winner == null) {
        Duel._gone = 0;
        if (Duel.mode === 'host') { endGame(Duel.game, 0, Duel.opp.name + ' saiu da sala.'); Duel.afterAct(); }
        else { toast('O oponente saiu da sala.'); Duel.close(); }
      }
    } else Duel._gone = 0;
  });

  // recebi um desafio
  Net.on('invite', (d, from) => {
    if (Duel.mode || World.locked || !Save.deckValid()) { Net.send(from, 'decline', { busy: true }); return; }
    const name = (d && d.name) || 'Alguém';
    World.dialog({ title: 'Desafio!', text: name + ' quer duelar com você.', buttons: [
      { label: 'Aceitar', fn: () => { Invite.waitingFrom = from; Invite.peerName = name; Net.send(from, 'accept', { name: Game.name, deck: Save.deck }); toast('Aguardando o duelo começar...'); setTimeout(() => { if (Invite.waitingFrom === from && !Duel.mode) { Invite.waitingFrom = null; toast('O duelo não começou. Tente de novo.'); } }, 15000); } },
      { label: 'Recusar', alt: true, fn: () => Net.send(from, 'decline', {}) },
    ] });
  });
  // aceitaram meu desafio -> eu sou o anfitrião
  Net.on('accept', (d, from) => {
    if (!Invite.pending || Invite.pending.id !== from) return;
    const peer = { id: from, name: (d && d.name) || Invite.pending.name, deck: d && d.deck };
    clearTimeout(Invite.timer); Invite.pending = null;
    World.closeDialog();
    Duel.startHost(peer);
  });
  Net.on('decline', (d, from) => {
    if (!Invite.pending || Invite.pending.id !== from) return;
    clearTimeout(Invite.timer);
    toast(Invite.pending.name + (d && d.busy ? ' está ocupado.' : ' recusou o desafio.'));
    Invite.pending = null;
  });
  Net.on('state', (d, from) => {
    if (!d || !d.view) return;
    if (Duel.mode === 'guest' && Duel.opp && Duel.opp.id === from) { Duel.onState(d.view); return; }
    if (!Duel.mode && Invite.waitingFrom === from) {
      Invite.waitingFrom = null;
      Duel.startGuest(from, d.view.names[0], d.view);
    }
  });
  Net.on('act', (d, from) => { if (Duel.mode === 'host' && Duel.opp.id === from) Duel.onRemoteAct(d); });
  Net.on('quit', (d, from) => { if (Duel.mode === 'host' && Duel.opp.id === from) Duel.onRemoteQuit(); });
  Net.on('err', d => { if (d && d.m) toast(d.m); });
}

function challengePeer(peer) {
  if (!Net.ok) { toast('Online indisponível.'); return; }
  if (!Save.deckValid()) { toast('Seu deck precisa ter 30 cartas. Abra Cartas.'); return; }
  Invite.pending = { id: peer.id, name: peer.name };
  Net.send(peer.id, 'invite', { name: Game.name });
  toast('Desafio enviado para ' + peer.name + '...');
  clearTimeout(Invite.timer);
  Invite.timer = setTimeout(() => { if (Invite.pending) { toast(Invite.pending.name + ' não respondeu.'); Invite.pending = null; } }, 20000);
}

function boot() {
  preloadArt(); Duel.init(); Tut.init(); World.init(); setupNet();
  Music.load(); CardsUI.init(); MapUI.init(); Life.fix(); Life.init();
  document.querySelectorAll('.btn-mute').forEach(b => { b.onclick = () => Music.toggle(); });
  World.onNPC = npc => {
    if (!Save.deckValid()) {
      World.dialog({ title: 'Deck incompleto', text: 'Seu deck precisa ter 30 cartas (agora tem ' + Save.deck.length + '). Abra "Cartas" e use "Sugerir deck".', buttons: [{ label: 'Abrir cartas', fn: () => setTimeout(() => CardsUI.open(), 50) }, { label: 'Depois', alt: true }] });
      return;
    }
    Duel.startAI(npc);
  };
  World.onPeer = challengePeer;

  const inp = document.getElementById('name-in');
  try { const s = localStorage.getItem('dd-name'); if (s) inp.value = s; } catch (e) {}
  if (!inp.value) inp.value = 'Aluno' + Math.floor(Math.random() * 900 + 100);

  document.getElementById('btn-start').onclick = () => {
    Game.name = (inp.value || 'Jogador').trim().slice(0, 12) || 'Jogador';
    try { localStorage.setItem('dd-name', Game.name); } catch (e) {}
    Net.set({ name: Game.name });
    World.restorePos && World.restorePos();
    showScreen('world'); World.start(); World.intro && World.intro(); Music.play('camp');
    sfx('click');
  };
  // recomeçar do zero: apaga o progresso salvo (nome e música ficam)
  const wipe = () => { Game.wiping = true; try { localStorage.removeItem('dd-save'); } catch (e) {} location.reload(); };
  const rb = document.getElementById('btn-reset');
  rb.onclick = () => {
    if (rb.dataset.ok) { wipe(); return; }
    rb.dataset.ok = 1; rb.textContent = 'Apagar tudo? Toque de novo'; rb.classList.add('warn');
    setTimeout(() => { delete rb.dataset.ok; rb.textContent = 'Começar do início'; rb.classList.remove('warn'); }, 4000);
  };
  document.getElementById('btn-help').onclick = () => {
    World.dialog({ title: 'Como jogar', text: 'Use o analógico para andar pelo campus, entre nas casas pelas portas e fale com os alunos (botão A) para duelar. O botão +/- muda o zoom. O CEL abre missões, mensagens e amigos. Durma na sua cama (Dormitório Rubi, 4ª porta do térreo) para passar o dia, e dê lanches aos amigos para ficarem mais próximos. Dois jogadores online também podem se desafiar. No duelo: invoque monstros, use magias e ataque. Monstros nível 5-6 pedem 1 tributo e nível 7+ pedem 2. Zere os pontos de vida do rival para vencer!', buttons: [{ label: 'Entendi' }, { label: 'Treino guiado', fn: () => setTimeout(() => Treino.start(), 50) }, { label: 'Recomeçar do zero', alt: true, fn: () => setTimeout(() => World.dialog({ title: 'Recomeçar do zero?', text: 'Isso apaga cartas, moedas, amizades, uniforme e a história. Não dá para desfazer.', buttons: [{ label: 'Apagar e recomeçar', fn: wipe }, { label: 'Cancelar', alt: true }] }), 50) }] });
  };
  const st = document.getElementById('net-status');
  const tick = setInterval(() => {
    if (Net.ok) { st.textContent = '● Online conectado'; st.className = 'ok'; clearInterval(tick); }
  }, 500);
  Net.init();

  // mantém o nome ao republicar a página
  try { window.claude && claude.hot && claude.hot.snapshot && claude.hot.snapshot(() => ({ name: Game.name })); } catch (e) {}
}

document.addEventListener('DOMContentLoaded', boot);
