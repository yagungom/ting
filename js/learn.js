// 따라 하기 — 처음 할 때 한 번: 왼쪽 막기 → 오른쪽 막기 → 큰 별똥별 X자 → 진짜 우주 여행
//  글을 못 읽어도 되게 목소리와 그림(옆에서 똑같이 움직이는 어린이, 폰은 손가락)으로 보여 줌.
//  별똥별은 막을 때까지 앞에서 기다려 주고 하트도 안 깎임. 오래 못 하면 봐주는 넓이가 넓어지다가 저절로 넘어감
import { sfx } from './audio.js';
import { voice } from './voice.js';
import * as D from './draw.js';
import { kid, finger, at, box, star as medal } from './guide-kid.js'; // 무브잼 포털(appagames)의 js/guide-kid.js 와 똑같은 파일. 고칠 때는 포털을 고치고 복사

const STEPS = ['left', 'right', 'big'];
const SAY = {
  camera: { left: '왼쪽으로 팔을 쭉!', right: '오른쪽으로 팔을 쭉!', big: '큰 별똥별은 두 팔 X자!' },
  touch: { left: '왼쪽을 톡!', right: '오른쪽을 톡!', big: '' }, // 큰 별똥별은 놀이 화면 글자(두 손가락 꾹!)가 나옴
};
const WAIT = 0.9;      // 별똥별이 멈춰 기다리는 자리 (1 = 방패에 닿음)
const HELP = 24;       // 이만큼(초) 해도 안 되면 저절로 넘어감
const apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export class Learn {
  constructor(game) { this.G = game; this.i = -1; this.gap = 1.7; this.t = 0; this.away = 0; this.stamp = []; game.mets = []; game.big = null; voice.say(game.input === 'touch' ? 'tap' : 'practice'); }

  get name() { return STEPS[this.i]; }
  get who() { const p = this.G.players; return this.name === 'right' ? p[p.length - 1] : p[0]; }

  next() {
    const G = this.G; this.i++; this.t = 0; this.gap = 0; this.ask = 0;
    if (!this.name) { G.onEvent('learned'); return; }
    if (this.name === 'big') { G.phase = 'big'; G.xHold = 0; G.tapLog = []; G.big = { k: 0, st: 'fall', rot: 0, side: 1 }; sfx.bigCome(); } else {
      const deg = this.name === 'left' ? 180 : 0; G.phase = 'waves';
      G.mets = [{ p: this.who, deg, a: deg * Math.PI / 180, dur: 2.4, wait: 0, k: 0, look: this.i, rot: 0, vr: 1.5, st: 'fly' }];
    }
  }

  // 지금 할 일을 말해 주고, 못 하고 있으면 다시 말해 줌
  prompt() {
    const G = this.G; this.ask = this.t + 6;
    voice.say(this.name !== 'big' ? this.name : G.input === 'touch' ? 'big-touch' : G.n === 2 ? 'big-duo' : 'big');
  }

  win() { this.stamp[this.i] = this.G.t; this.gap = this.name === 'big' ? 2.7 : 1.5; if (this.name !== 'big') setTimeout(() => { if (this.G.state === 'learn') voice.say(this.name === 'left' ? 'good1' : 'good2'); }, 250); }

  step(dt) {
    const G = this.G;
    if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) this.next(); return; }
    // 화면 밖으로 나가면 돌아올 때까지 기다림
    const need = this.name === 'big' ? G.players : [this.who], here = G.input === 'touch' || need.every((p) => G.t - p.seen < 1.2);
    if (!here) { this.away += dt; if (this.away > 1.5 && !this.called) { this.called = true; voice.say('come'); } return; }
    this.away = 0; this.called = false;
    this.t += dt; if (this.t > this.ask && this.t > 0.3) this.prompt();
    const late = this.t > HELP;
    if (this.name === 'big') {
      const b = G.big; b.k = Math.min(1, b.k + dt / 2.4); b.rot = Math.sin(G.t * 5) * 0.08;
      if (b.k < 1) return;
      b.st = 'press'; G.xHold = need.every((p) => p.isX) ? G.xHold + dt : 0;
      if (G.xHold > 0.4 || late) { G._boom(); G.fuels = []; this.win(); }
      return;
    }
    const m = G.mets[0]; m.k = Math.min(WAIT, m.k + dt / m.dur); m.rot += m.vr * dt;
    if (m.k < WAIT * 0.8) return;
    const wide = Math.min(75, 45 + this.t * 2) * Math.PI / 180, arm = m.p.arms.find((q) => apart(q.a, m.a) < wide) || (late && { a: m.a });
    if (arm) { arm.perfect = false; G._block(m, arm); G.mets = []; G.fuels = []; this.win(); }
  }

  draw(g) {
    const G = this.G, { W, H, u } = G, tall = W < H, cam = G.input === 'camera', done = this.i > 1 && this.gap > 0, boom = done && this.gap > 1.4; // 쾅! 하는 동안은 글자를 비켜 줌
    // 세 칸 별: 하나 해낼 때마다 노랗게
    for (let i = 0; i < 3; i++) { const on = this.stamp[i] != null, k = on ? D.backOut((G.t - this.stamp[i]) / 0.35) : 1; medal(g, u * (5 + i * 7), u * 5, u * 2.9 * (0.6 + 0.4 * k), on ? '#ffd23f' : 'rgba(255,255,255,.35)', 0, u * 0.55); }
    const s = this.i < 0 ? '먼저 따라 해 봐요!' : boom ? '' : done ? '준비 끝! 이제 출발!' : this.gap > 0 ? '잘했어요!' : SAY[G.input][this.name];
    if (s) { const k = this.gap > 0 || this.i < 0 ? 1 : 1 + Math.max(0, Math.sin(G.t * 5)) * 0.05; g.save(); g.translate(W / 2, tall ? u * 17 : u * 6.4); g.scale(k, k); D.text(g, s, 0, 0, u * (tall ? 7 : 6.2), this.gap > 0 ? '#fff' : '#ffe04a'); g.restore(); }
    if (this.i < 0 || this.gap > 0) return;
    if (this.away > 1) D.text(g, '화면 안으로 들어와 줘!', W / 2, H * 0.5, u * 6, '#ffe04a');
    if (cam) this.drawKid(g); else this.drawFinger(g);
  }

  // 카메라: 별똥별이 안 오는 쪽 아래(둘이면 두 사람 사이)에서 똑같은 동작을 보여 주는 어린이
  drawKid(g) {
    const { W, H, u, n } = this.G, q = this.t % 1.9, name = this.name, h = n === 2 ? Math.min(H * 0.34, W * 0.3) : Math.min(H * 0.4, W * 0.42), k = h / 270, w = 290 * k;
    const go = at(q, 0.15, 0, 0.5, 1, 1.4, 1, 1.75, 0), out = [58 + 63 * go, 74 - 84 * go];
    g.save(); g.translate(n === 2 ? (W - w) / 2 : name === 'left' ? W - w - u * 2 : u * 2, H - h - u * 2); g.scale(k, k);
    box(g, 0, 0, 290, 270, 34, '#fff', 7);
    g.save(); g.beginPath(); g.roundRect(4, 4, 282, 262, 30); g.clip();
    kid(g, { x: 145, y: 252, s: 0.98, shirt: n === 2 && name !== 'big' ? this.who.c : '#ff6b5e', look: name === 'left' ? -go : name === 'right' ? go : 0, face: go > 0.9 ? 'open' : 'smile', ...(name === 'big' ? { crossed: go } : name === 'left' ? { L: [-out[0], out[1]] } : { R: out }) });
    g.restore(); g.restore();
  }

  // 폰: 눌러야 할 자리를 손가락이 톡톡
  drawFinger(g) {
    const G = this.G, p = G.players[0], q = this.t % 1.1, press = at(q, 0, 0, 0.3, 1, 0.55, 1, 0.85, 0), s = p.R / 190;
    const put = (x, y) => { g.save(); g.translate(x, y); g.scale(s, s); finger(g, 0, 0, press); g.restore(); };
    if (this.name === 'big') { if (G.big.k > 0.6) for (const k of [-1, 1]) put(p.x + k * p.R * 0.95, p.y + p.R * 0.5); return; }
    put(p.x + (this.name === 'left' ? -1 : 1) * p.R * 1.02, p.y + p.R * 0.1);
  }
}
