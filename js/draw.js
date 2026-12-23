// 코드로 그리는 그림 (GPT 그림이 들어오면 그걸 먼저 씀). 한 번 그린 건 작은 캔버스에 담아 두고 계속 씀
import { ART } from './sprites.js';
import { PLANETS } from './levels.js';

export const INK = '#12264f';
export const FONT = 'Pretendard, system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const rand = (a, b) => a + Math.random() * (b - a);
export const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
export const backOut = (k) => { k = clamp(k, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };

const cache = new Map();
// 그림 상자 256칸(가운데가 0,0, 반지름 100쯤)
function sprite(key, fn) {
  let cv = cache.get(key);
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = cv.height = 384;
    const g = cv.getContext('2d'); g.translate(192, 192); g.scale(1.5, 1.5);
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 7;
    fn(g); cache.set(key, cv);
  }
  return cv;
}
// 큰 그림을 아주 작게 그리면 가장자리가 깨져 보임 → 반씩 줄여 둔 그림에서 알맞은 것을 골라 씀
const dpr = (g) => { const m = g.getTransform(); return Math.hypot(m.a, m.b); };
const minis = new WeakMap();
function mini(art, w) {
  let list = minis.get(art);
  if (!list) {
    list = [art];
    for (let a = art; Math.max(a.width, a.height) > 48;) {
      const c = document.createElement('canvas'); c.width = Math.ceil(a.width / 2); c.height = Math.ceil(a.height / 2);
      const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, c.width, c.height);
      list.push(c); a = c;
    }
    minis.set(art, list);
  }
  let i = 0; while (i < list.length - 1 && list[i + 1].width >= w) i++;
  return list[i];
}
// r = 코드 그림의 반지름 100 이 화면에서 몇 px 인지
function put(g, art, key, fn, x, y, r, { rot = 0, sx = 1, sy = 1, fit = 2.1 } = {}) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(sx, sy);
  if (art) { const k = (r * fit) / Math.max(art.width, art.height); g.drawImage(mini(art, art.width * k * dpr(g)), -art.width * k / 2, -art.height * k / 2, art.width * k, art.height * k); }
  else g.drawImage(sprite(key, fn), -r * 1.28, -r * 1.28, r * 2.56, r * 2.56);
  g.restore();
}
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const oval = (g, x, y, a, b, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); };
const fs = (g, c) => { g.fillStyle = c; g.fill(); g.stroke(); };
const fill = (g, c) => { g.fillStyle = c; g.fill(); };
export function star(g, x, y, r, inner = 0.5, n = 5) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath();
}
export function text(g, s, x, y, size, color = '#fff', stroke = INK, sw = 0.16) {
  g.font = `900 ${Math.round(size)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = size * sw * 2; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
}
function face(g, y, mood, s = 1) {
  g.save(); g.translate(0, y); g.scale(s, s);
  g.fillStyle = INK; g.lineWidth = 7;
  if (mood === 'happy') { for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 30, 2, 12, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } } else {
    for (const k of [-1, 1]) { oval(g, k * 30, 0, 9, 13); g.fill(); g.fillStyle = '#fff'; circle(g, k * 30 + 3, -5, 4); g.fill(); g.fillStyle = INK; }
    if (mood === 'grr') for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 46, -26); g.lineTo(k * 18, -15); g.stroke(); }
  }
  if (mood === 'grr') { g.beginPath(); g.arc(0, 38, 14, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } else if (mood === 'happy') { g.beginPath(); g.arc(0, 14, 17, 0, Math.PI); g.closePath(); fs(g, '#ff6b6b'); } else { g.beginPath(); g.arc(0, 14, 12, 0.2, Math.PI - 0.2); g.stroke(); }
  g.fillStyle = 'rgba(255,110,90,.45)'; for (const k of [-1, 1]) { oval(g, k * 54, 18, 11, 7); g.fill(); }
  g.restore();
}

// ───────── 별똥별 ─────────
const LOOK = [
  { c: '#ffd45e', d: '#dc9a26', spot: '#eab53c' }, { c: '#ff8551', d: '#c8431f', spot: '#e0602f' }, { c: '#b5f0ff', d: '#45b4de', spot: '#e8fcff' },
  { c: '#ff9c9c', d: '#dc4f62', spot: '#fff3ea' }, { c: '#9be873', d: '#48a63f', spot: '#d6f7a5' }, { c: '#ffe27a', d: '#e59a17', spot: '#fff6cf' },
];
function rock(g, i, big) {
  const L = LOOK[i];
  g.beginPath();
  if (i === 5) star(g, 0, 4, 104, 0.66);
  else if (i === 2) for (const [x, y] of [[-20, -98], [48, -84], [96, -22], [82, 56], [22, 98], [-56, 82], [-98, 20], [-76, -58]]) g.lineTo(x, y);
  else for (let k = 0; k < 12; k++) {
    const a = k / 12 * TAU, q = i === 3 || i === 4 ? 92 : 88 + [8, -5, 10, 0, -8, 7][k % 6], b = a + TAU / 24, q2 = i === 4 ? 104 : q + 5;
    if (!k) g.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    g.quadraticCurveTo(Math.cos(b) * q2 * 1.02, Math.sin(b) * q2 * 1.02, Math.cos(a + TAU / 12) * (i === 3 || i === 4 ? 92 : 88 + [8, -5, 10, 0, -8, 7][(k + 1) % 6]), Math.sin(a + TAU / 12) * (i === 3 || i === 4 ? 92 : 88 + [8, -5, 10, 0, -8, 7][(k + 1) % 6]));
  }
  g.closePath();
  g.save(); fill(g, L.c); g.clip();
  g.fillStyle = L.d; g.globalAlpha = 0.75; g.beginPath(); g.arc(0, 0, 130, 0, TAU); g.arc(-22, -24, 104, 0, TAU, true); g.fill(); g.globalAlpha = 1;
  g.fillStyle = L.spot;
  if (i === 3) { g.lineWidth = 17; g.strokeStyle = L.spot; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(0, 0, 118, k * TAU / 5, k * TAU / 5 + 0.01); g.quadraticCurveTo(60 * Math.cos(k * TAU / 5 + 1), 60 * Math.sin(k * TAU / 5 + 1), 0, 0); g.stroke(); } } else if (i === 2) { g.globalAlpha = 0.8; g.beginPath(); g.moveTo(-60, -50); g.lineTo(-20, -84); g.lineTo(-8, -66); g.lineTo(-54, -26); g.fill(); g.globalAlpha = 1; } else if (i === 4) { for (const [x, y] of [[-58, -48], [60, -40], [-62, 46], [52, 60], [0, -78]]) { star(g, x, y, 17, 0.55); g.fill(); } } else if (i !== 5) for (const [x, y, r] of [[-54, -50, 17], [58, -44, 12], [62, 44, 18], [-60, 44, 12], [4, -76, 9]]) { circle(g, x, y, r); g.fill(); }
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 8; g.beginPath();
  if (i === 5) { star(g, 0, 4, 104, 0.66); g.stroke(); } else outline(g, i);
  g.fillStyle = 'rgba(255,255,255,.7)'; oval(g, -44, -58, 9, 19, 0.8); g.fill();
  face(g, 6, big ? 'grr' : 'calm', big ? 1.15 : 1);
}
function outline(g, i) {
  g.beginPath();
  if (i === 2) for (const [x, y] of [[-20, -98], [48, -84], [96, -22], [82, 56], [22, 98], [-56, 82], [-98, 20], [-76, -58]]) g.lineTo(x, y);
  else { const R = (k) => (i >= 3 ? 92 : 88 + [8, -5, 10, 0, -8, 7][k % 6]); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, b = a + TAU / 24, q2 = (i === 4 ? 104 : R(k) + 5) * 1.02, e = a + TAU / 12; if (!k) g.moveTo(R(0), 0); g.quadraticCurveTo(Math.cos(b) * q2, Math.sin(b) * q2, Math.cos(e) * R(k + 1), Math.sin(e) * R(k + 1)); } }
  g.closePath(); g.stroke();
}
// 별똥별 뒤의 밝은 테: 하늘색·풀색 우주에서도, 배경의 별과 섞여도 눈에 띄게
export function halo(g, x, y, r) { circle(g, x, y, r * 1.19); fill(g, '#fffbe6'); }
export function meteor(g, i, x, y, r, { rot = 0, big = false, sx = 1, sy = 1 } = {}) {
  put(g, (big ? ART.bigs : ART.meteors)?.[i], `m${i}${big}`, (c) => rock(c, i, big), x, y, r, { rot, sx, sy });
}
// 꼬리: 날아온 쪽으로 길게. (ux,uy) = 날아가는 방향
export function trail(g, i, x, y, r, ux, uy, len, t) {
  const cols = i === 2 ? ['#37c4f0', '#b9f4ff'] : ['#ff7a2e', '#ffd84a'];
  g.save(); g.translate(x, y); g.rotate(Math.atan2(uy, ux));
  for (let k = 0; k < 2; k++) {
    const w = r * (k ? 0.55 : 0.92), l = len * (k ? 0.62 : 1) * (1 + Math.sin(t * 30 + k) * 0.06);
    g.fillStyle = cols[k]; g.globalAlpha = k ? 0.95 : 0.8;
    g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(-l * 0.5, -w * 0.8, -l, Math.sin(t * 17) * w * 0.3); g.quadraticCurveTo(-l * 0.5, w * 0.8, 0, w); g.fill();
  }
  g.restore();
}

// ───────── 우주선 (작은 창에 아이 우주인) ─────────
function rocket(g, mood) {
  g.beginPath(); g.moveTo(-34, 44); g.quadraticCurveTo(-82, 52, -78, 98); g.quadraticCurveTo(-48, 78, -26, 78); fs(g, '#ff4b3e');
  g.beginPath(); g.moveTo(34, 44); g.quadraticCurveTo(82, 52, 78, 98); g.quadraticCurveTo(48, 78, 26, 78); fs(g, '#ff4b3e');
  g.beginPath(); g.moveTo(0, -112); g.bezierCurveTo(56, -70, 62, 20, 36, 82); g.lineTo(-36, 82); g.bezierCurveTo(-62, 20, -56, -70, 0, -112); g.closePath();
  g.save(); fill(g, '#fffdf4'); g.clip();
  g.fillStyle = '#d5e4f5'; g.beginPath(); g.moveTo(24, -120); g.bezierCurveTo(44, -50, 40, 30, 16, 100); g.lineTo(90, 100); g.lineTo(90, -120); g.fill();
  g.fillStyle = '#ff4b3e'; g.fillRect(-80, -130, 160, 66); g.fillStyle = '#ffc928'; g.fillRect(-80, 52, 160, 16); g.restore();
  g.beginPath(); g.moveTo(-41, -64); g.lineTo(41, -64); g.stroke();
  g.beginPath(); g.moveTo(0, -112); g.bezierCurveTo(56, -70, 62, 20, 36, 82); g.lineTo(-36, 82); g.bezierCurveTo(-62, 20, -56, -70, 0, -112); g.closePath(); g.stroke();
  circle(g, 0, -12, 37); fs(g, '#ffc928'); circle(g, 0, -12, 28); fs(g, '#bff0ff');
  g.save(); circle(g, 0, -12, 25); g.clip(); circle(g, 0, -4, 22); fill(g, '#ffdcb8'); g.fillStyle = '#6b3e22'; g.beginPath(); g.arc(0, -10, 23, Math.PI, TAU); g.quadraticCurveTo(0, -22, -23, -10); g.fill(); g.restore();
  face(g, -4, mood, 0.32);
}
export function flame(g, x, y, r, t, power = 1) {
  const a = ART.ship?.[4]; const l = r * (0.7 + Math.sin(t * 34) * 0.12) * power;
  if (a) { g.drawImage(mini(a, r * 0.7 * dpr(g)), x - r * 0.35, y, r * 0.7, l * 1.4); return; }
  for (const [c, w, k] of [['#ff6a2b', 0.32, 1], ['#ffd23f', 0.2, 0.68], ['#fff8d8', 0.1, 0.4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - r * w, y); g.quadraticCurveTo(x - r * w * 1.2, y + l * k * 0.6, x, y + l * k * 1.5); g.quadraticCurveTo(x + r * w * 1.2, y + l * k * 0.6, x + r * w, y); g.fill(); }
}
export function ship(g, x, y, r, { mood = 'calm', rot = 0, fire = 1, t = 0, landed = false } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot);
  if (fire > 0) flame(g, 0, r * 0.8, r, t, fire);
  const i = landed ? 3 : mood === 'happy' ? 1 : mood === 'grr' ? 2 : 0;
  put(g, ART.ship?.[i], `ship${mood}`, (c) => rocket(c, mood), 0, 0, r, { fit: 2.2 });
  g.restore();
}

// ───────── 별(행성) ─────────
function planetPic(g, i) {
  const p = PLANETS[i], ringed = i === 5;
  const half = (front) => { g.save(); g.rotate(-0.32); g.beginPath(); g.ellipse(0, 6, 116, 30, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); g.lineWidth = 27; g.strokeStyle = INK; g.stroke(); g.lineWidth = 14; g.strokeStyle = '#ff7a4d'; g.stroke(); g.restore(); };
  if (ringed) half(false);
  const R = ringed ? 72 : 96;
  g.strokeStyle = INK; g.lineWidth = 8;
  circle(g, 0, 0, R); g.save(); fill(g, p.body); g.clip();
  g.fillStyle = p.dark;
  if (i === 0) for (const [x, y, r] of [[-38, -40, 20], [30, -10, 26], [-26, 40, 15], [52, 50, 13], [14, -66, 10]]) { circle(g, x, y, r); g.fill(); }
  if (i === 1) { for (const y of [-46, 6, 54]) { g.beginPath(); g.moveTo(-110, y); g.bezierCurveTo(-40, y - 26, 30, y + 26, 110, y - 6); g.lineTo(110, y + 14); g.bezierCurveTo(30, y + 42, -40, y - 4, -110, y + 18); g.fill(); } }
  if (i === 2) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-110, -110); g.lineTo(110, -110); g.lineTo(110, -40); for (const [x, y] of [[70, -16], [38, -42], [4, -8], [-34, -40], [-70, -14], [-110, -38]]) g.lineTo(x, y); g.fill(); g.fillStyle = p.dark; for (const [x, y] of [[-40, 40], [34, 52], [10, 18]]) { star(g, x, y, 15, 0.35, 6); g.fill(); } }
  if (i === 3) { g.fillStyle = '#fff6ea'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 120, k * TAU / 6, k * TAU / 6 + 0.5); g.fill(); } }
  if (i === 4) for (const [x, y, c] of [[-44, -34, '#ff7a7a'], [36, -46, '#ffd23f'], [6, 12, '#fff'], [-50, 44, '#ffd23f'], [50, 40, '#ff9a4d']]) { g.fillStyle = c; for (let k = 0; k < 5; k++) { circle(g, x + Math.cos(k * TAU / 5) * 12, y + Math.sin(k * TAU / 5) * 12, 9); g.fill(); } g.fillStyle = '#b3561e'; circle(g, x, y, 7); g.fill(); }
  if (i === 5) for (const y of [-34, 10, 42]) { g.fillRect(-100, y, 200, 12); }
  g.fillStyle = 'rgba(8,24,70,.22)'; g.beginPath(); g.arc(0, 0, R + 30, 0, TAU); g.arc(-R * 0.25, -R * 0.25, R * 1.05, 0, TAU, true); g.fill();
  g.restore(); g.strokeStyle = INK; g.lineWidth = 8; circle(g, 0, 0, R); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.75)'; oval(g, -R * 0.5, -R * 0.58, 9, 21, 0.85); g.fill();
  if (ringed) half(true);
}
export function planet(g, i, x, y, r) { put(g, ART.planets?.[i], `p${i}`, (c) => planetPic(c, i), x, y, r, { fit: i === 5 ? 2.5 : 2.05 }); }
export function earth(g, x, y, r) {
  put(g, ART.ship?.[5], 'earth', (c) => {
    circle(c, 0, 0, 96); c.save(); fill(c, '#35a9f5'); c.clip(); c.fillStyle = '#5cc95a';
    for (const [a, b, w, h] of [[-46, -38, 46, 30], [52, 14, 40, 46], [-30, 60, 38, 22]]) { oval(c, a, b, w, h, 0.4); c.fill(); }
    c.fillStyle = '#fff'; oval(c, 10, -78, 50, 14); c.fill(); oval(c, -60, 14, 30, 9); c.fill(); c.restore(); circle(c, 0, 0, 96); c.stroke();
  }, x, y, r);
}

// ───────── 별나라 친구들 ─────────
function friendPic(g, i, up) {
  const mood = up ? 'happy' : 'calm', armY = up ? -34 : 48;
  const arms = (c, w = 24) => { for (const k of [-1, 1]) { g.lineWidth = w + 12; g.strokeStyle = INK; g.beginPath(); g.moveTo(k * 40, 34); g.lineTo(k * 78, armY); g.stroke(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.lineWidth = 7; g.strokeStyle = INK; };
  const feet = (c) => { for (const k of [-1, 1]) { oval(g, k * 27, 98, 23, 13); fs(g, c); } };
  if (i === 0) { // 달토끼
    for (const k of [-1, 1]) { oval(g, k * 28, -86, 15, 36, k * 0.16); fs(g, '#fffdf6'); oval(g, k * 28, -84, 6, 24, k * 0.16); fill(g, '#ffb3a6'); }
    feet('#fffdf6'); arms('#fffdf6'); oval(g, 0, 50, 48, 46); fs(g, '#3a9ef5'); oval(g, 0, -14, 60, 50); fs(g, '#fffdf6'); face(g, -14, mood);
  } else if (i === 1) { // 로봇
    g.beginPath(); g.moveTo(0, -70); g.lineTo(0, -96); g.stroke(); circle(g, 0, -100, 12); fs(g, '#ffd23f');
    feet('#5b7390'); arms('#8fa9c4', 18); rr(g, -46, 22, 92, 68, 16); fs(g, '#ff7043'); circle(g, 0, 56, 14); fs(g, '#ffe27a');
    rr(g, -66, -70, 132, 92, 26); fs(g, '#d6e6f5'); rr(g, -50, -54, 100, 60, 18); fs(g, '#aef0ff'); face(g, -28, mood, 0.85);
  } else if (i === 2) { // 펭귄
    feet('#ffa62b'); arms('#1d4b8f'); oval(g, 0, 18, 62, 82); fs(g, '#1d4b8f'); oval(g, 0, 36, 43, 56); fill(g, '#fff'); oval(g, 0, -20, 48, 34); fill(g, '#fff');
    face(g, -22, up ? 'happy' : 'calm', 0.85); if (!up) { g.beginPath(); g.moveTo(-13, -6); g.lineTo(13, -6); g.lineTo(0, 10); g.closePath(); fs(g, '#ffa62b'); }
    g.lineWidth = 7; g.beginPath(); g.moveTo(-50, 26); g.quadraticCurveTo(0, 48, 50, 26); g.lineTo(50, 40); g.quadraticCurveTo(0, 64, -50, 40); g.closePath(); fs(g, '#ff4b3e');
  } else if (i === 3) { // 젤리
    arms('#7fe0a0'); g.beginPath(); g.moveTo(-68, 98); g.quadraticCurveTo(-80, -78, 0, -80); g.quadraticCurveTo(80, -78, 68, 98); for (const x of [45, 22, 0, -22, -45, -68]) g.quadraticCurveTo(x + 11, 80, x, 98); g.closePath(); fs(g, '#7fe0a0');
    g.fillStyle = 'rgba(255,255,255,.7)'; oval(g, -38, -42, 9, 20, 0.6); g.fill(); g.fillStyle = '#ff7a7a'; for (const [x, y] of [[-30, 60], [34, 44], [2, 74]]) { circle(g, x, y, 8); g.fill(); } face(g, 0, mood);
  } else if (i === 4) { // 꿀벌
    for (const k of [-1, 1]) { oval(g, k * 66, -24, 40, 25, k * -0.5); fs(g, '#dff7ff'); g.beginPath(); g.moveTo(k * 18, -58); g.quadraticCurveTo(k * 26, -92, k * 40, -92); g.stroke(); circle(g, k * 42, -92, 9); fs(g, '#ffd23f'); }
    arms('#ffd23f'); oval(g, 0, 50, 48, 48); g.save(); fill(g, '#ffd23f'); g.clip(); g.fillStyle = INK; g.fillRect(-60, 42, 120, 15); g.fillRect(-60, 72, 120, 15); g.restore(); oval(g, 0, 50, 48, 48); g.stroke(); oval(g, 0, -18, 58, 48); fs(g, '#ffd23f'); face(g, -18, mood);
  } else { // 별빛 고양이
    g.beginPath(); g.moveTo(42, 76); g.quadraticCurveTo(104, 74, 88, 26); g.lineWidth = 27; g.stroke(); g.lineWidth = 14; g.strokeStyle = '#ff9d3c'; g.stroke(); g.lineWidth = 7; g.strokeStyle = INK;
    feet('#ff9d3c'); arms('#ff9d3c'); oval(g, 0, 52, 46, 44); fs(g, '#ff9d3c'); oval(g, 0, 60, 26, 28); fill(g, '#fff3dc');
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 58, -36); g.lineTo(k * 54, -88); g.lineTo(k * 14, -58); g.closePath(); fs(g, '#ff9d3c'); }
    oval(g, 0, -16, 62, 48); fs(g, '#ff9d3c'); star(g, 0, -48, 15); fs(g, '#ffe27a'); face(g, -10, mood); g.lineWidth = 4; for (const k of [-1, 1]) for (const y of [2, 12]) { g.beginPath(); g.moveTo(k * 48, y); g.lineTo(k * 74, y - 3); g.stroke(); }
  }
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export { rr as roundRect };
export function friend(g, i, x, y, r, up, t = 0) {
  const b = Math.abs(Math.sin(t * (up ? 7 : 2.4))) * (up ? 0.28 : 0.04), q = up ? Math.sin(t * 14) * 0.05 : Math.sin(t * 4.8) * 0.02;
  g.fillStyle = 'rgba(18,38,79,.22)'; oval(g, x, y + r * 1.08, r * (0.75 - b), r * 0.13); g.fill();
  put(g, (up ? ART.cheer : ART.friends)?.[i], `f${i}${up}`, (c) => friendPic(c, i, up), x, y - r * b, r, { sx: 1 - q, sy: 1 + q, fit: 2.25 });
}

// ───────── 하늘 ─────────
const STARS = Array.from({ length: 90 }, (_, i) => ({ a: Math.random() * TAU, z: Math.random(), s: 0.6 + ((i * 13) % 10) / 9, c: ['#fff', '#fff3b8', '#bdeeff'][i % 3] }));
export function space(g, W, H, i, t, speed = 1) {
  const im = ART.space[PLANETS[i].key];
  if (im) cover(g, im, W, H);
  else {
    const p = PLANETS[i], s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, p.sky[0]); s.addColorStop(1, p.sky[1]);
    g.fillStyle = s; g.fillRect(0, 0, W, H);
    // 멀리 보이는 다른 별들 (천천히 둥실)
    const m = Math.min(W, H);
    planet(g, (i + 2) % 6, W * 0.09, H * 0.74 + Math.sin(t * 0.5) * H * 0.012, m * 0.085);
    planet(g, (i + 4) % 6, W * 0.92, H * 0.36 + Math.sin(t * 0.4 + 2) * H * 0.012, m * 0.06);
    earth(g, W * 0.84, H * 0.86 + Math.sin(t * 0.3 + 1) * H * 0.01, m * 0.05);
  }
  // 가운데에서 밖으로 흐르는 별빛 → 앞으로 날아가는 느낌
  const D = Math.hypot(W, H) * 0.6;
  for (const q of STARS) {
    const z = (q.z + t * 0.07 * speed) % 1, d = z * z * D, x = W / 2 + Math.cos(q.a) * d, y = H / 2 + Math.sin(q.a) * d;
    if (x < -9 || x > W + 9 || y < -9 || y > H + 9) continue;
    const r = q.s * (0.7 + z * 2.6) * H / 720, l = z * z * 12 * speed * H / 720;
    g.strokeStyle = g.fillStyle = q.c; g.globalAlpha = Math.min(1, z * 3);
    if (speed > 2) { g.lineWidth = r; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q.a) * l, y + Math.sin(q.a) * l); g.stroke(); } else if (q.s > 1.5) { star(g, x, y, r * 2, 0.35, 4); g.fill(); } else { circle(g, x, y, r); g.fill(); }
  }
  g.globalAlpha = 1;
}
function cover(g, im, W, H) { const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.drawImage(im, (W - w) / 2, (H - h), w, h); }
export function land(g, W, H, i, t) {
  const p = PLANETS[i], im = ART.land[p.key];
  if (im) { cover(g, im, W, H); return; }
  const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, p.landSky[0]); s.addColorStop(1, p.landSky[1]); g.fillStyle = s; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; for (let k = 0; k < 26; k++) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + k); star(g, (k * 137 % 100) / 100 * W, (k * 61 % 52) / 100 * H, H * (0.005 + (k % 3) * 0.003), 0.4, 4); g.fill(); } g.globalAlpha = 1;
  const m = Math.min(W, H); earth(g, W * 0.14, H * 0.2, m * 0.08); planet(g, (i + 1) % 6, W * 0.87, H * 0.24, m * 0.1);
  const hill = (y, a, f, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= 24; x++) g.lineTo(x / 24 * W, y + Math.sin(x / 24 * f + i) * a); g.lineTo(W, H); g.fill(); };
  hill(H * 0.66, H * 0.05, 7, p.land[1]);
  // 별마다 다른 언덕 장식
  for (let k = 0; k < 7; k++) {
    const x = W * (k + 0.5) / 7, y = H * 0.67 + Math.sin(k * 2.1 + i) * H * 0.03, r = m * (0.04 + (k % 3) * 0.014);
    g.strokeStyle = INK; g.lineWidth = m * 0.006;
    if (i === 0) { oval(g, x, y, r, r * 0.35); fs(g, '#c99b3f'); } else if (i === 1) { g.beginPath(); g.moveTo(x - r, y + r); g.lineTo(x - r * 0.5, y - r * 1.4); g.lineTo(x + r * 0.6, y - r * 1.1); g.lineTo(x + r, y + r); fs(g, '#e8693c'); } else if (i === 2) { g.beginPath(); g.moveTo(x - r * 0.7, y + r); g.lineTo(x, y - r * 2); g.lineTo(x + r * 0.7, y + r); fs(g, '#d9f8ff'); } else if (i === 3) { g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, y - r); g.stroke(); circle(g, x, y - r * 1.4, r); fs(g, ['#ff8f8f', '#7fe0a0', '#ffd23f'][k % 3]); circle(g, x, y - r * 1.4, r * 0.5); g.stroke(); } else if (i === 4) { g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, y - r); g.stroke(); for (let q = 0; q < 6; q++) { circle(g, x + Math.cos(q * TAU / 6) * r * 0.62, y - r * 1.2 + Math.sin(q * TAU / 6) * r * 0.62, r * 0.4); fs(g, ['#ff7a7a', '#fff', '#ffb03a'][k % 3]); } circle(g, x, y - r * 1.2, r * 0.42); fs(g, '#ffd23f'); } else { star(g, x, y - r * 0.4, r * 1.3); fs(g, '#fff0b0'); }
  }
  hill(H * 0.76, H * 0.02, 5, p.land[0]);
}

// ───────── 방패 ─────────
// 둥근 띠 모양 방패. a = 가운데 각도(라디안, 위가 +), w = 반쪽 너비
export function shield(g, x, y, R, a, w, color, k = 1, hit = 0) {
  g.save(); g.translate(x, y); g.lineCap = 'round';
  const T = R * 0.13 * (1 + hit * 0.5), s = -a - w * k, e = -a + w * k, q = R * (1 + hit * 0.05);
  const arc = (r, c, l, al = 1) => { g.globalAlpha = al * Math.min(1, k * 1.5); g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.arc(0, 0, r, s, e); g.stroke(); };
  arc(q, INK, T * 1.75); arc(q, '#fff', T * 1.35); arc(q, color, T * 0.9); arc(q + T * 0.18, '#fff', T * 0.18, 0.85);
  // 방패 가운데 별 단추
  g.translate(Math.cos(-a) * q, Math.sin(-a) * q); g.rotate(-a + Math.PI / 2);
  star(g, 0, 0, T * 0.95); g.lineWidth = T * 0.3; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffe27a'; g.fill();
  g.restore();
}
export function dome(g, x, y, R, color, t, k) {
  g.save(); g.translate(x, y); g.globalAlpha = 0.3 * k; g.fillStyle = color; circle(g, 0, 0, R); g.fill(); g.globalAlpha = k;
  for (const [c, l] of [[INK, 0.17], ['#fff', 0.125], [color, 0.075]]) { g.strokeStyle = c; g.lineWidth = R * l; circle(g, 0, 0, R * (1 + Math.sin(t * 26) * 0.008)); g.stroke(); }
  // 번쩍 X
  g.lineCap = 'round'; for (const [c, l] of [[INK, 0.2], ['#fff', 0.15], ['#ffd23f', 0.09]]) { g.strokeStyle = c; g.lineWidth = R * l; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-R * 0.3 * s, R * 0.26); g.lineTo(R * 0.3 * s, -R * 0.34); g.stroke(); } }
  g.restore();
}
export function helmet(g, x, y, r, t) {
  g.save(); g.translate(x, y);
  g.strokeStyle = INK; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(0, -r); g.lineTo(0, -r * 1.32); g.stroke(); circle(g, 0, -r * 1.38, r * 0.11); fs(g, Math.sin(t * 6) > 0 ? '#ff4b3e' : '#ffd23f');
  g.fillStyle = 'rgba(190,240,255,.16)'; circle(g, 0, 0, r); g.fill();
  g.lineWidth = r * 0.15; circle(g, 0, 0, r); g.stroke(); g.lineWidth = r * 0.085; g.strokeStyle = '#fff'; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineCap = 'round'; g.lineWidth = r * 0.09; g.beginPath(); g.arc(0, 0, r * 0.78, Math.PI * 1.08, Math.PI * 1.38); g.stroke();
  g.restore();
}

// ───────── 작은 조각들 ─────────
export function heart(g, x, y, r, full) {
  put(g, ART.fx?.[full ? 2 : 3], `h${full}`, (c) => { c.lineWidth = 14; c.beginPath(); c.moveTo(0, 86); c.bezierCurveTo(-150, -10, -72, -118, 0, -44); c.bezierCurveTo(72, -118, 150, -10, 0, 86); fs(c, full ? '#ff4b4b' : '#dbe6f2'); if (full) { c.fillStyle = 'rgba(255,255,255,.8)'; oval(c, -46, -38, 11, 20, 0.7); c.fill(); } }, x, y, r);
}
export function fuelStar(g, x, y, r, rot = 0) { put(g, ART.fx?.[1], 'fuel', (c) => { c.lineWidth = 12; star(c, 0, 4, 100, 0.55); fs(c, '#ffd23f'); star(c, -6, -4, 52, 0.55); fill(c, '#fff3b0'); }, x, y, r, { rot }); }
export function spark(g, x, y, r, rot, a) { g.globalAlpha = a; put(g, ART.fx?.[0], 'spark', (c) => { star(c, 0, 0, 116, 0.4, 8); fill(c, '#ffd23f'); star(c, 0, 0, 82, 0.42, 8); fill(c, '#fff'); }, x, y, r, { rot }); g.globalAlpha = 1; }
export function cloud(g, x, y, r, a) { g.globalAlpha = a; put(g, ART.fx?.[4], 'boom', (c) => { for (const [q, l] of [['#ff9d3c', 104], ['#ffd23f', 84], ['#fff', 60]]) { c.fillStyle = q; for (let k = 0; k < 9; k++) { circle(c, Math.cos(k * TAU / 9) * l * 0.62, Math.sin(k * TAU / 9) * l * 0.62, l * 0.36); c.fill(); } circle(c, 0, 0, l * 0.7); c.fill(); } }, x, y, r); g.globalAlpha = 1; }
export function chip(g, i, x, y, r, rot, a) { g.globalAlpha = a; put(g, ART.fx?.[5], `chip${i}`, (c) => { c.lineWidth = 16; c.beginPath(); c.moveTo(-70, 40); c.lineTo(-30, -70); c.lineTo(66, -40); c.lineTo(50, 60); c.closePath(); fs(c, LOOK[i].c); }, x, y, r, { rot }); g.globalAlpha = 1; }
