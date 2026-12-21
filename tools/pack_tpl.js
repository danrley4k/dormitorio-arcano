'use strict';
// ---------- Pack: arquivos pequenos juntos em poucos blocos (o artefato tem limite de 512 arquivos) ----------
// Quem pede 'img/mon/x.png' (Image.src, Audio, artSrc) recebe uma URL de blob do bloco. O visual e o som não mudam.
const Pack = (function () {
  const IDX = /*IDX*/{}/*END*/;   // caminho -> [bloco, início, tamanho]
  const MIME = { png: 'image/png', mp3: 'audio/mpeg', jpg: 'image/jpeg', webp: 'image/webp', ogg: 'audio/ogg' };
  const bins = {}, urls = {};
  function bin(n) {
    if (bins[n]) return bins[n];
    const x = new XMLHttpRequest();
    x.open('GET', 'packs/' + n + '.txt', false);
    x.send(null);
    if (x.status && x.status !== 200 && x.status !== 0) return (bins[n] = null);
    const s = atob(x.responseText.trim()), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255;
    return (bins[n] = u);
  }
  function url(p) {
    if (typeof p !== 'string') return p;
    if (p.startsWith('./')) p = p.slice(2);
    if (urls[p]) return urls[p];
    const e = IDX[p]; if (!e) return p;
    try {
      const b = bin(e[0]); if (!b) return p;
      const ext = p.slice(p.lastIndexOf('.') + 1);
      const sub = b.subarray(e[1], e[1] + e[2]); let bs = '';
      for (let i = 0; i < sub.length; i += 8192) bs += String.fromCharCode.apply(null, sub.subarray(i, i + 8192));
      return (urls[p] = 'data:' + (MIME[ext] || 'application/octet-stream') + ';base64,' + btoa(bs));
    } catch (err) { return p; }
  }
  const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (d && d.set) Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, url(v)); } });
  const m = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  if (m && m.set) Object.defineProperty(HTMLMediaElement.prototype, 'src', { configurable: true, enumerable: m.enumerable, get: m.get, set(v) { m.set.call(this, url(v)); } });
  const A0 = window.Audio;
  window.Audio = function (s) { const a = new A0(); if (s) a.src = s; return a; };
  window.Audio.prototype = A0.prototype;
  return { url, has: p => !!IDX[p] };
})();
