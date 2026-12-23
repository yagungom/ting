// 그림 파일 불러오기 — GPT(ChatGPT·Codex)가 그려 넣은 그림이 있으면 쓰고, 없으면 코드 그림(draw.js)을 씀
//  · 무엇을 어디에: docs/PROMPTS.md. 파일은 .webp 를 먼저 찾고 없으면 .png. 일부만 넣어도 됨
//  · 시트(3칸 × 2줄)는 칸마다 그림이 있는 곳만 잘라 씀. 흰 배경이면 가장자리 흰색을 자동으로 지움
import { PLANETS } from './levels.js';

const KEYS = PLANETS.map((p) => p.key);
// 시트 칸 순서: meteors·bigs·friends·cheer·planets 는 별 순서(달·빨강·얼음·사탕·꽃·고리)
// ship: ① 나는 우주선 ② 활짝 웃는 우주선 ③ 아야! 우주선 ④ 땅에 내린 우주선 ⑤ 불꽃 ⑥ 지구
// fx: ① 팅! 불꽃 ② 연료 별 ③ 꽉 찬 하트 ④ 빈 하트 ⑤ 쾅! 구름 ⑥ 별똥별 조각
export const SHEETS = { meteors: 'meteor/meteors', bigs: 'meteor/bigs', friends: 'friends/friends', cheer: 'friends/cheer', planets: 'planet/planets', ship: 'ship/ship', fx: 'fx/fx' };
export const ART = { space: {}, land: {} };

function loadImg(base) {
  return new Promise((resolve) => {
    const exts = ['webp', 'png'];
    const next = () => {
      const ext = exts.shift();
      if (!ext) { resolve(null); return; }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = next;
      img.src = `assets/${base}.${ext}`;
    };
    next();
  });
}

// 흰 배경 → 가장자리에서 이어진 흰색만 투명하게 (캐릭터 안의 흰색은 그대로)
function clearWhiteBg(cv) {
  const { width: w, height: h } = cv, c = cv.getContext('2d', { willReadFrequently: true });
  const im = c.getImageData(0, 0, w, h), d = im.data;
  let clear = 0, n = 0;
  for (let x = 0; x < w; x += 7) for (const y of [0, h - 1]) { n++; if (d[(y * w + x) * 4 + 3] < 20) clear++; }
  if (clear / n > 0.5) return;
  const white = (i) => d[i + 3] > 0 && Math.min(d[i], d[i + 1], d[i + 2]) > 222 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 26;
  const seen = new Uint8Array(w * h), stack = [];
  const push = (x, y) => { const p = y * w + x; if (!seen[p] && white(p * 4)) { seen[p] = 1; stack.push(p); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const p = stack.pop(), x = p % w, y = (p / w) | 0;
    d[p * 4 + 3] = 0;
    if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
  }
  c.putImageData(im, 0, 0);
}

function slice(cv) {
  const W = cv.width, H = cv.height, cw = Math.floor(W / 3), ch = Math.floor(H / 2);
  const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const frames = [];
  for (let r = 0; r < 2; r++) for (let col = 0; col < 3; col++) {
    const x0 = col * cw, y0 = r * ch;
    let minX = 1e9, minY = 1e9, maxX = -1, maxY = -1;
    for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) {
      if (d[(y * W + x) * 4 + 3] > 24) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    if (maxX < 0) { frames.push(null); continue; }
    const out = document.createElement('canvas'); out.width = maxX - minX + 1; out.height = maxY - minY + 1;
    out.getContext('2d').drawImage(cv, -minX, -minY);
    frames.push(out);
  }
  return frames;
}

export async function loadArt() {
  const jobs = [];
  for (const [k, path] of Object.entries(SHEETS)) jobs.push(loadImg(path).then((img) => {
    if (!img) return;
    const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    cv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
    clearWhiteBg(cv); ART[k] = slice(cv);
  }));
  for (const kind of ['space', 'land']) for (const k of KEYS) jobs.push(loadImg(`${kind}/${k}`).then((img) => { if (img) ART[kind][k] = img; }));
  await Promise.all(jobs.map((p) => p.catch((e) => console.warn('그림 처리 실패', e))));
}
