'use strict';
// ---------- Áudio: contexto compartilhado e trilha em chiptune (gerada no código) ----------
let _ac = null;
function getAC() {
  try {
    if (!_ac) _ac = new (window.AudioContext || window.webkitAudioContext)();
    if (_ac.state === 'suspended') _ac.resume();
  } catch (e) { _ac = null; }
  return _ac;
}
const mf = n => 440 * Math.pow(2, (n - 69) / 12);

const Music = {
  on: true, theme: null, timer: null, step: 0, nextT: 0,
  themes: {
    camp: { bpm: 96, lead: 'triangle', bass: 'sine',
      mel: [72,0,76,0,79,0,76,0, 74,0,77,0,81,0,77,0, 72,0,76,0,79,0,84,0, 83,0,79,0,76,0,74,0,
            69,0,72,0,76,0,72,0, 67,0,71,0,74,0,71,0, 65,0,69,0,72,0,69,0, 67,0,71,0,74,76,74,0],
      bas: [48,0,0,0,55,0,0,0, 53,0,0,0,55,0,0,0, 48,0,0,0,52,0,0,0, 55,0,0,0,50,0,0,0,
            45,0,0,0,52,0,0,0, 43,0,0,0,50,0,0,0, 41,0,0,0,48,0,0,0, 43,0,0,0,50,0,0,0] },
    duel: { bpm: 148, lead: 'square', bass: 'triangle',
      mel: [69,0,72,0,76,0,72,0, 69,0,71,0,74,0,71,0, 67,0,71,0,74,0,71,0, 69,72,76,0,81,0,76,0,
            65,0,69,0,72,0,69,0, 64,0,68,0,71,0,68,0, 67,0,71,0,74,0,71,0, 69,0,72,0,76,81,76,0],
      bas: [45,45,0,45, 45,0,45,0, 43,43,0,43, 43,0,43,0, 41,41,0,41, 41,0,41,0, 43,43,0,43, 40,0,40,0,
            45,45,0,45, 45,0,45,0, 43,43,0,43, 43,0,43,0, 41,41,0,41, 41,0,41,0, 43,43,0,43, 45,0,45,0] },
  },
  // músicas em arquivo (PixelLab): tocam em loop pelos pontos marcados; enquanto carregam, vale o chiptune do tema de reserva
  files: {
    camp: { src: 'snd/musica/patio.mp3', ls: 51.757, le: 118.984, vol: 0.5, fb: 'camp' },
    ref: { src: 'snd/musica/refeitorio.mp3', ls: 37.872, le: 133.909, vol: 0.5, fb: 'camp' },
    duel: { src: 'snd/musica/duelo.mp3', ls: 45.209, le: 133.195, vol: 0.5, fb: 'duel' },
    title: { src: 'snd/musica/abertura.mp3', vol: 0.4, fb: null },
  },
  _buf: {}, _src: null,
  loadFile(name) {
    const F = this.files[name], ac = getAC(); if (!F || !ac) return Promise.resolve(null);
    if (this._buf[name]) return Promise.resolve(this._buf[name]);
    return fetch(F.src).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(buf => (this._buf[name] = buf)).catch(() => null);
  },
  startFile(name, buf) {
    const ac = _ac, F = this.files[name]; if (!ac || !buf) return;
    clearInterval(this.timer); this.timer = null;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; s.loop = true; if (F.ls) { s.loopStart = F.ls; s.loopEnd = F.le; }
    g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.linearRampToValueAtTime(F.vol, ac.currentTime + 1.2);
    s.connect(g); g.connect(ac.destination); s.start(); this._src = { s, g };
  },
  stopFile() {
    const S = this._src; if (!S) return; this._src = null;
    try { const ac = _ac; S.g.gain.cancelScheduledValues(ac.currentTime); S.g.gain.setValueAtTime(S.g.gain.value, ac.currentTime); S.g.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.6); S.s.stop(ac.currentTime + 0.7); } catch (e) {}
  },
  load() { try { this.on = localStorage.getItem('dd-mute') !== '1'; } catch (e) {} this.sync(); },
  toggle() {
    this.on = !this.on;
    try { localStorage.setItem('dd-mute', this.on ? '0' : '1'); } catch (e) {}
    if (this.on && this.theme) this.play(this.theme, true); else this.halt();
    this.sync();
  },
  sync() { document.querySelectorAll('.btn-mute').forEach(b => { b.textContent = this.on ? '♪' : 'x'; b.classList.toggle('off', !this.on); }); },
  halt() { clearInterval(this.timer); this.timer = null; this.stopFile(); },
  play(name, force) {
    if (!force && this.theme === name && (this.timer || this._src)) return;
    this.theme = name; this.halt();
    if (!this.on) return;
    const ac = getAC(); if (!ac) return;
    const F = this.files[name];
    if (F) {
      const nm = name;
      this.loadFile(nm).then(buf => { if (buf && this.theme === nm && this.on && !this._src) this.startFile(nm, buf); });
      if (this._buf[name] || !F.fb) return;
      name = F.fb;
    }
    this.step = 0; this.nextT = ac.currentTime + 0.1;
    this.timer = setInterval(() => this.tick(), 100);
  },
  tick() {
    const ac = _ac, th = this.themes[this.theme]; if (!ac || !th) return;
    const dur = 60 / th.bpm / 2;
    while (this.nextT < ac.currentTime + 0.4) {
      const i = this.step % th.mel.length, j = this.step % th.bas.length;
      if (th.mel[i]) this.note(ac, mf(th.mel[i]), th.lead, 0.016, this.nextT, dur * 1.7);
      if (th.bas[j]) this.note(ac, mf(th.bas[j]), th.bass, 0.05, this.nextT, dur * 1.8);
      this.nextT += dur; this.step++;
    }
  },
  note(ac, f, type, vol, t, d) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  },
};
