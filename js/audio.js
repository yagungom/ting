// 소리: 효과음·박자는 파일 없이 Web Audio 로 그때그때 만들고, 목소리 mp3 도 여기서 틀어요
const read = (k) => { try { return localStorage.getItem(`ting.${k}`) !== '0'; } catch { return true; } };
let ctx = null, master = null, voiceGain = null, musicGain = null;
export const sound = { on: read('sound'), music: read('music') };

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0.7; master.connect(comp);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.5; musicGain.connect(comp);
    voiceGain = ctx.createGain(); voiceGain.gain.value = 1; voiceGain.connect(comp);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

// 목소리 파일
const buffers = new Map();
let current = null;
export function stopVoice() {
  try { current?.stop(); } catch { /* 이미 끝남 */ }
  current = null;
  musicGain?.gain.setTargetAtTime(0.5, ctx.currentTime, 0.1);
}
export async function playVoice(url) {
  if (!ctx || ctx.state !== 'running') return false;
  if (!buffers.has(url)) {
    buffers.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)));
  }
  let buf;
  try { buf = await buffers.get(url); } catch { buffers.delete(url); return false; }
  stopVoice();
  const s = ctx.createBufferSource(); s.buffer = buf; s.connect(voiceGain);
  musicGain.gain.setTargetAtTime(0.22, ctx.currentTime, 0.05); // 말할 땐 박자를 작게
  s.onended = () => { if (current === s) stopVoice(); };
  current = s; s.start();
  return true;
}
export function preloadVoice(urls) { for (const u of urls) if (!buffers.has(u) && ctx) buffers.set(u, fetch(u).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b))); }

function tone({ f0, f1 = f0, dur = 0.15, type = 'sine', vol = 0.4, at = 0, attack = 0.004, out = master }) {
  if (!ctx || !(out === musicGain ? sound.music : sound.on)) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out);
  o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf = null;
function noise({ dur = 0.2, vol = 0.4, at = 0, freq = 1200, to = freq, q = 0.8, type = 'bandpass', out = master }) {
  if (!ctx || !(out === musicGain ? sound.music : sound.on)) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out);
  s.start(t); s.stop(t + dur + 0.02);
}

export const sfx = {
  // 팅! 종처럼 맑은 쇳소리 (배음 셋) + 딱 부딪히는 소리. f = 작은 별 노래의 다음 음
  ting(f = 880, perfect = false) {
    tone({ f0: f, dur: 0.7, vol: 0.34 });
    tone({ f0: f * 2.76, dur: 0.32, vol: 0.13 });
    tone({ f0: f * 5.4, dur: 0.14, vol: 0.07 });
    tone({ f0: 240, f1: 90, dur: 0.09, type: 'triangle', vol: 0.4 });
    noise({ dur: 0.05, vol: 0.3, freq: 5200, q: 0.6 });
    if (perfect) { tone({ f0: f * 2, dur: 0.5, vol: 0.16, at: 0.06 }); tone({ f0: f * 3, dur: 0.5, vol: 0.1, at: 0.12 }); }
  },
  shield() { tone({ f0: 420, f1: 760, dur: 0.09, vol: 0.07 }); },
  ouch() { tone({ f0: 190, f1: 60, dur: 0.3, type: 'triangle', vol: 0.55 }); noise({ dur: 0.25, vol: 0.4, freq: 500, to: 120, q: 0.6, type: 'lowpass' }); },
  whiff() { noise({ dur: 0.35, vol: 0.2, freq: 900, to: 300, q: 1.2 }); },
  bigCome() { tone({ f0: 70, f1: 130, dur: 1.4, type: 'sawtooth', vol: 0.12, attack: 0.4 }); noise({ dur: 1.4, vol: 0.12, freq: 160, to: 420, q: 0.7 }); },
  press() { noise({ dur: 0.12, vol: 0.16, freq: 2600 + Math.random() * 1500, q: 2 }); tone({ f0: 95, f1: 105, dur: 0.12, type: 'sawtooth', vol: 0.07 }); },
  boom() {
    tone({ f0: 160, f1: 32, dur: 0.7, vol: 0.8 });
    noise({ dur: 0.7, vol: 0.7, freq: 1600, to: 90, q: 0.4, type: 'lowpass' });
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f0: f, dur: 0.5, type: 'triangle', vol: 0.2, at: 0.12 + i * 0.06 }));
  },
  fuel(k = 0) { tone({ f0: 900 + k * 500, f1: 1300 + k * 500, dur: 0.1, vol: 0.1 }); },
  beep(hi) { tone({ f0: hi ? 1046 : 660, dur: hi ? 0.4 : 0.15, vol: 0.32 }); },
  launch() { noise({ dur: 1.6, vol: 0.4, freq: 200, to: 1800, q: 0.5 }); tone({ f0: 90, f1: 420, dur: 1.5, type: 'sawtooth', vol: 0.08, attack: 0.1 }); },
  arrive() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone({ f0: f, dur: 0.32, type: 'triangle', vol: 0.26, at: i * 0.11 })); },
  heart() { tone({ f0: 784, f1: 1175, dur: 0.14, vol: 0.12 }); },
  end() { [784, 659, 523, 392].forEach((f, i) => tone({ f0: f, dur: 0.3, type: 'triangle', vol: 0.28, at: i * 0.16 })); },
  // 놀이 박자: 별똥별은 이 박자에 맞춰 닿아요. 음은 도·솔만 써서 '팅' 노래와 어울림
  beat(i, hot) {
    const b = i % 8, out = musicGain;
    if (b % 4 === 0) tone({ f0: 130, f1: 48, dur: 0.18, vol: 0.55, out });
    if (b % 4 === 2) noise({ dur: 0.1, vol: 0.16, freq: 1900, q: 0.7, out });
    noise({ dur: 0.03, vol: 0.1, freq: 8000, q: 0.5, out });
    const bass = [131, 0, 131, 196, 131, 0, 196, 98][b];
    if (bass) tone({ f0: bass, dur: 0.24, type: 'triangle', vol: 0.3, out });
    if (hot && b % 2) tone({ f0: 1047, dur: 0.06, type: 'square', vol: 0.02, out });
  },
};
