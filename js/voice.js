'use strict';
// ---------- Vozes dos personagens ----------
// Procura audio/voz/<chave>.mp3 (gerado no ElevenLabs). Sem arquivo, usa a voz do aparelho em português (só nas cenas marcadas com tts).
const VOZ = {   // tom e velocidade da voz do aparelho, por personagem
  'Léo': { p: 1.25, r: 1.12 }, 'Mia': { p: 1.6, r: 1.05 }, 'Ruby': { p: 1.15, r: 1.05 },
  'Narrador': { p: 0.8, r: 0.95 }, 'Prof. Sol': { p: 0.7, r: 0.95 }, 'Marina': { p: 1.4, r: 1 },
  'Dona Flora': { p: 0.9, r: 0.9 }, 'Mestre Alvo': { p: 0.5, r: 0.88 },
};
const Voice = {
  cur: null, ptVoice: null,
  get on() { return typeof Music === 'undefined' || Music.on; },
  pick() {
    if (this.ptVoice || !window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices();
    this.ptVoice = vs.find(v => /pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null;
  },
  stop() {
    if (this.cur) { try { this.cur.pause(); } catch (e) {} this.cur = null; }
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
  },
  say(key, who, text, tts) {
    this.stop();
    if (!this.on || !key) return;
    const fallback = () => {
      if (!tts || !window.speechSynthesis) return;
      this.pick();
      if (!this.ptVoice) return;
      const u = new SpeechSynthesisUtterance(text), c = VOZ[who] || { p: 1, r: 1 };
      u.voice = this.ptVoice; u.lang = this.ptVoice.lang; u.pitch = c.p; u.rate = c.r; u.volume = 1;
      speechSynthesis.speak(u);
    };
    try {
      const a = new Audio('audio/voz/' + key + '.mp3');
      this.cur = a; a.volume = 1;
      a.addEventListener('error', () => { if (this.cur === a) { this.cur = null; fallback(); } });
      const p = a.play();
      if (p && p.catch) p.catch(() => {
        if (this.cur !== a) return;
        // celular bloqueou o autoplay: tenta de novo no próximo toque; sem toque, usa a voz do aparelho
        const retry = () => { document.removeEventListener('pointerdown', retry, true); if (this.cur === a) { const q = a.play(); if (q && q.catch) q.catch(() => {}); } };
        document.addEventListener('pointerdown', retry, true);
        if (tts) { this.cur = null; document.removeEventListener('pointerdown', retry, true); fallback(); }
      });
    } catch (e) { fallback(); }
  },
};
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => Voice.pick();
