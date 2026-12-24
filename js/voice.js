// 목소리: assets/voice/<이름>.mp3 가 있으면 그 녹음을, 없으면 기기 음성으로 읽어요 (글은 levels.js LINES)
import { LINES } from './levels.js';
import { playVoice, stopVoice, preloadVoice } from './audio.js';

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let koVoice = null, have = new Set(), unlocked = false, token = 0;
function pick() {
  const ko = (synth?.getVoices() || []).filter((v) => /^ko/i.test(v.lang));
  ko.sort((a, b) => b.localService - a.localService);
  koVoice = ko[0] || null;
}
if (synth) { pick(); synth.addEventListener?.('voiceschanged', pick); }
fetch('assets/voice/index.json').then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) have = new Set(j.files); }).catch(() => {});

const url = (id) => `assets/voice/${id}.mp3?v=2`; // v: 녹음을 새로 바꾸면 숫자를 올리기 (브라우저가 옛 소리를 최대 일주일 기억하므로)
export const voice = {
  on: (() => { try { return localStorage.getItem('ting.voice') !== '0'; } catch { return true; } })(),
  last: -1e9,
  // soft: 급하지 않은 말. 방금 다른 말을 했으면 건너뜀
  async say(id, { soft = false } = {}) {
    if (!this.on) return;
    const now = performance.now();
    if (soft && now - this.last < 1500) return;
    this.last = now;
    const my = ++token;
    synth?.cancel();
    if (have.has(id) && await playVoice(url(id))) return;
    if (my !== token || !synth) return;
    const u = new SpeechSynthesisUtterance(LINES[id] || id);
    u.lang = 'ko-KR'; if (koVoice) u.voice = koVoice;
    u.rate = 1.1; u.pitch = 1.15;
    synth.speak(u);
  },
  stop() { token++; synth?.cancel(); stopVoice(); },
  unlock() {
    if (unlocked) return;
    unlocked = true;
    preloadVoice([...have].map(url));
    if (synth && !have.size) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); }
  },
};
