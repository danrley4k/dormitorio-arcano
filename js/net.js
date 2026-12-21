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
