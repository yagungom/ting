// 팅! 우주 방패 — 놀이 규칙·판정·화면
//  카메라: 가슴 가운데에서 손이 뻗은 쪽에 방패가 생김 → 별똥별이 오는 쪽으로 팔을 대면 팅!
//          큰 별똥별은 두 팔을 X 로 모아 버티면 쾅!
//  폰: 별똥별이 오는 쪽을 톡 누르면 그쪽에 방패. 큰 별똥별은 두 손가락으로 꾹 (한 손가락이면 다다다)
//  별똥별은 늘 박자에 맞춰 닿고, 막을 때마다 '작은 별' 노래가 한 음씩 이어져요
import { sfx } from './audio.js';
import { voice } from './voice.js';
import { PLANETS, RULES, LANES, MELODY } from './levels.js';
import * as D from './draw.js';
import { Learn } from './learn.js';
const { clamp, rand, easeOut, backOut, text, INK } = D;

const RAD = Math.PI / 180;
export const TEAM = [{ c: '#2fb4ff', name: '파랑' }, { c: '#ff6a3d', name: '주황' }];
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const pick = (a) => a[(Math.random() * a.length) | 0];

export class Game {
  constructor(canvas, { camera, onEvent }) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.camera = camera; this.onEvent = onEvent;
    this.timing = 'mid';
    this.state = 'idle'; this.input = 'touch'; this.easy = false; this.n = 1;
    this.t = 0; this.leg = 0; this.speed = 1;
    this.players = []; this.mets = []; this.big = null; this.pointers = new Map(); this.tapLog = [];
    this._clearFx();
    this.resize();
    addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', (e) => this._down(e));
    canvas.addEventListener('pointermove', (e) => this._move(e));
    for (const k of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(k, (e) => this.pointers.delete(e.pointerId));
    this._last = performance.now();
    const loop = (now) => { this.step((now - this._last) / 1000); this._last = now; this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  _clearFx() { this.parts = []; this.texts = []; this.fuels = []; this.flies = []; this.confetti = []; this.shake = 0; this.flash = 0; this.stop = 0; this.banner = null; }

  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(this.input === 'camera' ? 1.5 : 2, devicePixelRatio || 1);
    this.W = r.width || innerWidth; this.H = r.height || innerHeight; this.dpr = dpr;
    this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr);
    this.u = Math.min(this.W * (this.W < this.H ? 1.5 : 1), this.H * 1.5) / 100;
  }

  // ───────── 판 준비 ─────────
  setup({ input, n, easy, leg = 0 }) {
    this.input = input; this.n = n; this.easy = easy; this.mode = easy ? 'easy' : 'normal';
    this.resize();
    this.players = LANES[input + n].map((lanes, id) => ({
      id, lanes, c: TEAM[id].c, x: this.W / 2, y: this.H * 0.55, R: 100, arms: [], taps: [], x2: 0, seen: -9, hurt: -9, hist: [], head: null, wave: 0, blocks: 0,
    }));
    this.leg = leg; this.startLeg = leg; this.fuel = 0; this.midDone = false;
    this.hearts = easy ? Infinity : RULES.hearts;
    this.blocks = 0; this.perfects = 0; this.combo = 0; this.bestCombo = 0; this.note = 0; this.bigs = 0; this.playSec = 0;
    this.mets = []; this.big = null; this.pointers.clear(); this.tapLog = [];
    this.beatT = 0; this.beatI = 0; this.spawned = 0; this.lastLane = -1; this.missed = 0; this.away = 0;
    this.speed = 1; this.xHold = 0; this.phase = 'waves';
    this._clearFx();
    this._layout(1);
  }

  attract() { this.setup({ input: 'touch', n: 1, easy: true }); this.state = 'attract'; this.leg = 3; this._next = 0.5; }
  lobby() { this.state = 'lobby'; this._next = 2; this.xHold = 0; this.stateT = 0; }
  learn() { this.state = 'learn'; this.stateT = 0; this.lesson = new Learn(this); } // 따라 하기: 별똥별이 기다려 줌 (js/learn.js)
  countdown() { this.state = 'count'; this.stateT = 0; this._beep = -1; this.mets = []; }
  pause(on) { this.paused = on; }
  idle() { this.state = 'idle'; }
  get cfg() { return RULES[this.mode][this.leg]; }

  _startLeg() {
    this.state = 'play'; this.phase = 'waves'; this.stateT = 0;
    this.fuel = 0; this.midDone = false; this.mets = []; this.big = null;
    this.beatT = 0; this.beatI = 0; this.spawned = 0;
    this.nextHit = Math.ceil(this.cfg.travel / this.cfg.beat) + 2; // 몇 번째 박자에 첫 별똥별이 닿는지
    this.banner = { big: PLANETS[this.leg].name, small: this.leg ? '다음 별로 출발!' : '별똥별을 막고 달나라까지!', t: 0 };
    sfx.launch();
  }

  // ───────── 별똥별 만들기 ─────────
  _lane(p) {
    let i;
    do i = (Math.random() * p.lanes.length) | 0; while (p.lanes.length > 1 && i === p.lastLane);
    // 처음 몇 개는 왼쪽·오른쪽·위로 쉽게
    if (this.leg === 0 && this.spawned < 3 && this.n === 1) i = p.lanes.indexOf([180, 172, 0, 8, 90].filter((a) => p.lanes.includes(a))[[0, 1, 2][this.spawned]] ?? p.lanes[i]);
    p.lastLane = i;
    return p.lanes[i];
  }
  _present() { return this.input === 'touch' ? this.players : this.players.filter((p) => this.t - p.seen < 1.2); }

  _wave() {
    const c = this.cfg, ps = this._present();
    if (!ps.length) return;
    const fast = Math.random() < c.fast, dur = c.travel * (fast ? 0.68 : 1);
    const hitAt = this.nextHit * c.beat - this.beatT; // 이만큼 뒤에 닿음
    const add = (p, deg, wait = hitAt) => this.mets.push({ p, a: deg * RAD, deg, dur, wait: wait - dur, k: 0, look: this.leg, fast, rot: rand(0, 6), vr: rand(-3, 3), st: 'fly' });
    const both = Math.random() < c.pair && this.spawned > 2;
    if (both) {
      if (ps.length === 2) for (const p of ps) add(p, this._lane(p));
      else {
        const p = ps[0], l = p.lanes, sides = l.filter((d) => Math.cos(d * RAD) < -0.3);
        const d = pick(sides), m = l.reduce((b, q) => (angDiff(q * RAD, (180 - d) * RAD) < angDiff(b * RAD, (180 - d) * RAD) ? q : b));
        if (this.n === 2) add(p, this._lane(p)); else { add(p, d); add(p, m); }
      }
      if (this.easy || this.leg < 2) voice.say('both', { soft: true });
    } else {
      const p = ps.length === 2 ? ps[this.turn = 1 - (this.turn || 0)] : ps[0], deg = this._lane(p);
      add(p, deg);
      if (Math.random() < c.twin) add(p, deg, hitAt + c.beat);
      if (this.leg === 0 || this.easy) { const x = Math.cos(deg * RAD); voice.say(x < -0.4 ? 'left' : x > 0.4 ? 'right' : deg === 270 ? 'down' : 'up', { soft: true }); }
    }
    this.spawned++;
    this.nextHit += c.gap[0] + ((Math.random() * (c.gap[1] - c.gap[0] + 1)) | 0);
  }

  _spawnBig() {
    this.phase = 'big'; this.xHold = 0; this.tapLog = [];
    this.big = { k: 0, st: 'fall', rot: 0, side: Math.random() < 0.5 ? -1 : 1 };
    voice.say(this.input === 'touch' ? 'big-touch' : this.n === 2 && this._present().length === 2 ? 'big-duo' : 'big');
    sfx.bigCome();
  }

  // ───────── 사람 자리·방패 ─────────
  _videoRect() {
    const A = this.camera.aspect; let w = this.W, h = w / A;
    if (h < this.H) { h = this.H; w = h * A; }
    return { x: (this.W - w) / 2, y: (this.H - h) / 2, w, h };
  }

  _layout(dt) {
    const { W, H } = this;
    if (this.input === 'touch') {
      const R = Math.min(W * 0.27, H * 0.25, 230), y = H * 0.54;
      for (const p of this.players) { p.x = W / 2; p.y = y; p.R = R; p.seen = this.t; }
      this._touchArms();
    } else this._body(dt);
  }

  _touchArms() {
    const keep = RULES.tapKeep[this.mode];
    for (const p of this.players) {
      p.taps = p.taps.filter((q) => this.t - q.t < keep || (this.pointers.has(q.id) && this.t - q.t < keep * 1.5)).slice(-2);
      p.arms = p.taps.map((q) => ({ a: q.a, k: easeOut((this.t - q.t) / 0.12) * Math.min(1, (keep - (this.t - q.t)) / 0.25 + (this.pointers.has(q.id) ? 1 : 0)), t: q.t, hit: q.hit })).filter((q) => q.k > 0);
    }
    this.tapLog = this.tapLog.filter((t) => this.t - t < 1.1);
    const x = this.pointers.size >= 2 || this.tapLog.length >= 4;
    for (const p of this.players) { p.isX = x; }
  }

  _body(dt) {
    const cam = this.camera, vr = this._videoRect(), { W, H } = this;
    // 화면은 늘 거울처럼 (뒤 카메라로 비춰도 화면 왼쪽 = 내 왼손)
    const P = (lm, i) => ({ x: vr.x + (1 - lm[i * 3]) * vr.w, y: vr.y + lm[i * 3 + 1] * vr.h, v: lm[i * 3 + 2] });
    const bodies = [];
    if (performance.now() - cam.peopleAt < 700) for (const lm of cam.people) {
      const l = P(lm, 11), r = P(lm, 12);
      if (l.v < 0.4 || r.v < 0.4) continue;
      const hip = [P(lm, 23), P(lm, 24)].filter((q) => q.v > 0.4), cx = (l.x + r.x) / 2, cy = (l.y + r.y) / 2;
      // 옆으로 서면 어깨가 좁아 보여서, 몸통 길이로도 재서 큰 쪽을 씀
      const torso = hip.length ? Math.hypot(hip.reduce((s, q) => s + q.x, 0) / hip.length - cx, hip.reduce((s, q) => s + q.y, 0) / hip.length - cy) : 0;
      bodies.push({ lm, P, l, r, cx, cy, sw: Math.max(14, Math.hypot(l.x - r.x, l.y - r.y), torso * 0.6) });
    }
    // 자리 정하기: 혼자면 하던 사람(없으면 가장 크고 가운데), 둘이면 큰 사람 둘을 왼쪽·오른쪽으로
    let got = [];
    if (this.n === 1) {
      const p = this.players[0], last = this.t - p.seen < 1.2;
      got = [bodies.sort((a, b) => (last ? Math.abs(a.cx - p.x) - Math.abs(b.cx - p.x) : (b.sw - Math.abs(b.cx - W / 2) * 0.3) - (a.sw - Math.abs(a.cx - W / 2) * 0.3)))[0]];
    } else {
      const two = bodies.sort((a, b) => b.sw - a.sw).slice(0, 2).sort((a, b) => a.cx - b.cx);
      if (two.length === 2) { got = two; if (two[1].cx - two[0].cx < Math.max(two[0].sw, two[1].sw) * 1.7 && this.t - (this._apart || -9) > 7) { this._apart = this.t; voice.say('apart', { soft: true }); this.toast = { s: '옆 사람과 한 걸음 떨어져요', t: 0 }; } } else if (two[0]) got[Math.abs(two[0].cx - this.players[0].x) < Math.abs(two[0].cx - this.players[1].x) ? 0 : 1] = two[0];
    }
    const maxR = Math.min(H * 0.38, W * (this.n === 2 ? 0.17 : 0.3));
    this.players.forEach((p, i) => {
      const b = got[i];
      if (!b) { if (this.t - p.seen > 0.4) { p.arms = []; p.isX = false; } if (this.t - p.seen > 1.2) p.head = null; return; }
      const back = this.t - p.seen > 1.2;
      p.seen = this.t; p.sw = b.sw;
      const k = back ? 1 : 1 - Math.exp(-dt * 9), R = clamp(b.sw * 1.75, H * 0.22, maxR);
      p.R += (R - p.R) * k;
      p.x += (clamp(b.cx, p.R * 0.6, W - p.R * 0.6) - p.x) * k;
      p.y += (clamp(b.cy + b.sw * 0.15, H * 0.3, H * 0.75) - p.y) * k;
      const nose = P(b.lm, 0), hr = b.sw * 0.68;
      const hd = nose.v > 0.4 ? { x: nose.x, y: nose.y - hr * 0.12, r: hr } : null;
      if (hd && p.head) { const q = 1 - Math.exp(-dt * 20); for (const f of ['x', 'y', 'r']) p.head[f] += (hd[f] - p.head[f]) * q; } else p.head = hd;
      // 두 손: 가슴 가운데에서 본 방향이 곧 방패 방향
      const cx = b.cx, cy = b.cy + b.sw * 0.12, hands = [15, 16].map((j) => {
        const h = P(b.lm, j); if (h.v < 0.35) return null;
        return { x: h.x, y: h.y, d: Math.hypot(h.x - cx, h.y - cy) / b.sw, a: Math.atan2(cy - h.y, h.x - cx) };
      });
      const [hl, hr2] = hands;
      // X: 두 손목이 엇갈렸거나 가슴~얼굴 앞에서 가까이 모임 (엉덩이 아래로 늘어뜨린 손은 아님)
      let x = false;
      if (hl && hr2) {
        const inBox = (h) => h.y > b.cy - b.sw * 1.5 && h.y < b.cy + b.sw * 0.95 && Math.abs(h.x - b.cx) < b.sw * 1.1;
        const cross = (hr2.x - hl.x) * Math.sign(b.l.x - b.r.x) / b.sw, near = Math.hypot(hl.x - hr2.x, hl.y - hr2.y) / b.sw;
        x = inBox(hl) && inBox(hr2) && (cross > -0.12 || near < (this.easy ? 0.7 : 0.45));
      }
      p.xT = x ? 0.22 : Math.max(0, (p.xT || 0) - dt); p.isX = p.xT > 0; // 잠깐 놓쳐도 이어 줌
      const reach = this.easy ? 0.8 : 0.95;
      p.arms = p.isX ? [] : hands.map((h, j) => {
        const old = (p.old ||= {})[j];
        if (!h || h.d < (old?.on ? reach * 0.85 : reach) || Math.sin(h.a) < -0.42) { if (old) old.on = false; return null; }
        const a = old?.on ? old.a + Math.atan2(Math.sin(h.a - old.a), Math.cos(h.a - old.a)) * (1 - Math.exp(-dt * 25)) : h.a;
        const t = old?.on ? old.t : this.t;
        if (!old?.on && this.state === 'lobby') sfx.shield();
        p.old[j] = { on: true, a, t, hit: old?.hit };
        return { a, k: easeOut((this.t - t) / 0.12), t, j, hit: old?.hit };
      }).filter(Boolean);
      const mv = hands.reduce((s, h, j) => { const o = p.hands?.[j]; return s + (h && o ? Math.hypot(h.x - o.x, h.y - o.y) / b.sw : 0); }, 0);
      p.wave = p.wave * Math.exp(-dt * 2) + mv; p.hands = hands;
    });
    // 방패가 어디 있었는지 0.6초쯤 기억 → 닿기 직전에 갖다 댔는지(번개 방패) 알아봄
    for (const p of this.players) { p.hist.push({ t: this.t, a: p.arms.map((q) => q.a) }); while (p.hist.length && this.t - p.hist[0].t > 0.7) p.hist.shift(); }
  }

  _guard(m) {
    const tol = RULES.tol[this.input][this.mode] * RAD;
    let best = null, bd = tol;
    for (const q of m.p.arms) { const d = angDiff(q.a, m.a); if (d <= bd) { bd = d; best = q; } }
    if (best) {
      const s = RULES.perfectSec[this.input];
      best.perfect = this.input === 'touch' ? this.t - best.t < s : !(m.p.hist.find((h) => this.t - h.t <= s)?.a || []).some((a) => angDiff(a, m.a) <= tol);
    }
    return best;
  }

  // ───────── 폰 손가락 ─────────
  _pos(e) { const r = this.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  _down(e) {
    if (this.paused) return;
    const q = this._pos(e);
    if (this.state === 'attract') { this._attractTap(q); return; }
    if (this.state === 'arrive' || this.state === 'finale') { this._love(q.x, q.y); return; }
    if (this.input !== 'touch' || (this.state !== 'play' && this.state !== 'learn')) return;
    try { this.cv.setPointerCapture(e.pointerId); } catch { /* noop */ }
    this.pointers.set(e.pointerId, q); this.tapLog.push(this.t);
    if (this.phase === 'big') return;
    this._tapShield(e.pointerId, q, true);
  }
  _move(e) { if (this.input === 'touch' && this.pointers.has(e.pointerId)) { const q = this._pos(e); this.pointers.set(e.pointerId, q); if ((this.state === 'play' || this.state === 'learn') && this.phase === 'waves') this._tapShield(e.pointerId, q, false); } }
  _tapShield(id, q, fresh) {
    const p = this.players[this.n === 2 && q.x > this.W / 2 ? 1 : 0], dx = q.x - p.x, dy = p.y - q.y;
    if (Math.hypot(dx, dy) < p.R * 0.25) return;
    const a = Math.atan2(dy, dx), old = p.taps.find((s) => s.id === id);
    if (old && !fresh) { if (angDiff(old.a, a) > 0.35) old.t = this.t; old.a = a; } else if (fresh) { p.taps = p.taps.filter((s) => s.id !== id && angDiff(s.a, a) > 0.5); p.taps.push({ id, a, t: this.t }); sfx.shield(); }
  }

  // ───────── 막기·맞기 ─────────
  _at(m, k = m.k) {
    const { p } = m, ux = Math.cos(m.a), uy = -Math.sin(m.a);
    // 화면 가장자리에서 출발 (방향마다 거리가 달라도 걸리는 시간은 같음)
    const tx = ux ? ((ux > 0 ? this.W - p.x : p.x) / Math.abs(ux)) : 1e9, ty = uy ? ((uy > 0 ? this.H - p.y : p.y) / Math.abs(uy)) : 1e9;
    const far = Math.max(p.R * 1.9, Math.min(tx, ty) + this._mr(p)), q = k < 1 ? far + (p.R * 1.08 - far) * Math.pow(k, 1.15) : p.R * (1.08 - (k - 1) * 1.6);
    return { x: p.x + ux * q, y: p.y + uy * q, ux: -ux, uy: -uy };
  }
  _mr(p) { return p.R * (this.easy ? 0.3 : 0.26); }

  _block(m, arm) {
    const q = this._at(m), perfect = !!arm.perfect, { p } = m;
    m.st = 'gone'; this.blocks++; p.blocks++; this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo); this.missed = 0;
    if (perfect) this.perfects++;
    const f = MELODY[this.note++ % MELODY.length];
    sfx.ting(f, perfect);
    const src = this.input === 'touch' ? p.taps.find((s) => s.t === arm.t) : p.old?.[arm.j]; if (src) src.hit = this.t;
    this.stop = perfect ? 0.075 : 0.045; this.shake = Math.max(this.shake, perfect ? 0.22 : 0.13);
    // 별똥별은 빙글 튕겨 나가고, 연료 별은 우주선으로 날아감
    const s = this.H * rand(1.1, 1.5), b = Math.atan2(-q.uy, -q.ux) + rand(-0.6, 0.6);
    this.flies.push({ x: q.x, y: q.y, vx: Math.cos(b) * s, vy: Math.sin(b) * s, r: this._mr(p), rot: m.rot, vr: rand(14, 22) * (Math.random() < 0.5 ? -1 : 1), look: m.look, t: 0 });
    this._burst(q.x, q.y, m.look, perfect ? 16 : 9, p.R);
    this._gain(q.x, q.y, perfect ? 2 : 1);
    this.texts.push({ s: perfect ? '번개 방패!' : pick(['팅!', '팅!', '티잉!', '팅팅!']), x: q.x - q.ux * p.R * 0.35, y: q.y - q.uy * p.R * 0.3, t: 0, c: perfect ? '#ffe04a' : '#fff', z: perfect ? 5.2 : 4.6 });
    if (perfect) voice.say('perfect', { soft: true }); else if (this.combo % 5 === 0) voice.say(pick(['good1', 'good2']), { soft: true });
  }

  _gain(x, y, n) { for (let i = 0; i < n; i++) this.fuels.push({ x, y, x0: x, y0: y, t: -i * 0.12, k: this.state === 'play' ? 1 : 0 }); }

  _miss(m) {
    m.st = 'gone'; this.combo = 0; this.missed++;
    const q = this._at(m);
    if (this.state !== 'play') return;
    if (this.easy) { // 쉬운 모드: 슝~ 지나가며 반짝 가루만 (연료도 조금)
      sfx.whiff(); this.texts.push({ s: '슝~', x: q.x, y: q.y, t: 0, c: '#d9f3ff', z: 4 }); this.fuel += 0.34;
      this.flies.push({ x: q.x, y: q.y, vx: q.ux * this.H * 0.9, vy: q.uy * this.H * 0.9, r: this._mr(m.p) * 0.8, rot: m.rot, vr: 5, look: m.look, t: 0 });
      return;
    }
    this._hurt(m.p, q.x, q.y, m.look);
  }

  _hurt(p, x, y, look) {
    p.hurt = this.t; this.shake = 0.45; sfx.ouch(); this.hearts--;
    this._burst(x, y, look, 10, p.R);
    this.texts.push({ s: '쿵!', x, y, t: 0, c: '#ff8a6a', z: 6 });
    if (this.hearts <= 0) { this.state = 'over'; this.stateT = 0; this.mets = []; this.big = null; sfx.end(); voice.say('fail'); return; }
    voice.say(this.hearts === 1 ? 'last' : this.missed > 1 ? 'okay' : 'ouch');
  }

  _burst(x, y, look, n, R) {
    this.parts.push({ kind: 'spark', x, y, vx: 0, vy: 0, t: 0, life: 0.22, r: R * 0.42, rot: rand(0, 3) });
    for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(0.3, 1.1) * this.H; this.parts.push({ kind: i % 2 ? 'chip' : 'dot', look, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rand(0.35, 0.7), r: R * rand(0.035, 0.09), rot: rand(0, 6) }); }
  }

  _boom() {
    const { x, y, r: R } = this._bigRest(), look = this.leg;
    this.bigs++; this.blocks++; this.big = null; this.phase = 'waves'; this.flash = 0.5; this.shake = 0.8; this.stop = 0.12;
    sfx.boom(); voice.say('boom');
    for (const [r, l] of [[2.4, 0.75], [1.5, 0.5]]) this.parts.push({ kind: 'cloud', x, y, vx: 0, vy: 0, t: 0, life: l, r: R * r, rot: 0 });
    this._burst(x, y, look, 34, R * 2);
    this.texts.push({ s: '쾅!', x, y, t: -0.05, c: '#ffe04a', z: 13 });
    this.confetti.push(...Array.from({ length: 50 }, () => this._conf()));
    if (!this.midDone && this.fuel < this.cfg.fuel) { this.midDone = true; this._gain(x, y, 2); this.nextHit = Math.ceil((this.beatT + this.cfg.travel) / this.cfg.beat) + 3; } else { this.phase = 'leave'; this.stateT = 0; }
  }
  _conf() { return { x: rand(0, this.W), y: rand(-this.H * 0.5, 0), vx: rand(-30, 30), vy: rand(0.2, 0.45) * this.H, r: rand(0, 6), vr: rand(-8, 8), w: this.u * rand(0.8, 1.5), c: pick(['#ff4b3e', '#ffc928', '#2fb4ff', '#4fd06e', '#fff', '#ff8a2a']) }; }

  // 큰 별똥별이 방패에 닿는 자리. 카메라 혼자면 옆 위쪽에서(머리 위는 화면이 좁음), 둘이면 두 사람 사이 위에서, 폰은 위에서
  _bigRest() {
    const { x, y, R, ps } = this._center(), r = R * 0.72;
    if (this.input === 'touch') return { x, y: y - R - r * 0.86, r, ux: 0, uy: 1 };
    if (ps.length === 2) { const d = (ps[1].x - ps[0].x) / 2, R2 = Math.max(ps[0].R, ps[1].R), rr = Math.max(r, d - R2 * 0.75); return { x, y: Math.max(rr * 0.8 + this.u * 5, y - Math.sqrt(Math.max(0, (R2 + rr * 0.9) ** 2 - d * d))), r: rr, ux: 0, uy: 1 }; }
    const a = 24 * RAD, s = this.big?.side || 1, q = R + r * 0.86;
    return { x: x + s * Math.cos(a) * q, y: y - Math.sin(a) * q, r, ux: -s * Math.cos(a), uy: Math.sin(a) };
  }

  _center() {
    const ps = this._present(), l = ps.length ? ps : this.players;
    if (this.input === 'touch' || l.length === 1) return { x: l[0].x, y: l[0].y, R: l[0].R, ps: l.slice(0, this.input === 'touch' ? 1 : 2) };
    return { x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2, R: Math.max(l[0].R, l[1].R) * 1.15, ps: l };
  }

  _love(x, y) { sfx.heart(); for (let i = 0; i < 3; i++) this.parts.push({ kind: 'heart', x, y, vx: rand(-60, 60), vy: -this.H * rand(0.2, 0.4), t: 0, life: rand(0.7, 1.1), r: this.u * rand(1.2, 2.2), rot: 0 }); }

  _attractTap(q) {
    const f = this.flies.find((m) => Math.hypot(m.x - q.x, m.y - q.y) < m.r * 2.4);
    if (!f) return;
    sfx.ting(MELODY[this.note++ % MELODY.length]); this._burst(f.x, f.y, f.look, 10, f.r * 3); this.texts.push({ s: '팅!', x: f.x, y: f.y, t: 0, c: '#fff', z: 6 });
    const a = Math.atan2(f.y - q.y || -1, f.x - q.x || 1); f.vx = Math.cos(a) * this.H * 1.3; f.vy = Math.sin(a) * this.H * 1.3; f.vr = 18;
  }

  stats(win) {
    return { win, leg: win ? PLANETS.length : this.leg, blocks: this.blocks, perfects: this.perfects, bestCombo: this.bestCombo, bigs: this.bigs, seconds: Math.round(this.playSec), fromStart: this.startLeg === 0, duo: this.n === 2 ? this.players.map((p) => p.blocks) : null };
  }

  // ───────── 한 걸음 ─────────
  step(dt) {
    if (this.paused || this.state === 'idle') return;
    dt = Math.min(dt, 0.05);
    this.t += dt;
    if (this.camera.fake && this.input === 'camera') this._fake();
    this._layout(dt);
    if (this.stop > 0) { this.stop -= dt; return; } // 맞는 순간 멈칫
    this.stateT = (this.stateT || 0) + dt;
    this._fx(dt);
    this[`_${this.state}`]?.(dt);
  }

  _attract(dt) {
    this._next -= dt;
    if (this._next <= 0) {
      this._next = rand(0.7, 1.3); const s = Math.random() < 0.5 ? -1 : 1, r = this.u * rand(3.4, 5.4);
      this.flies.push({ x: this.W / 2 - s * (this.W / 2 + r * 2), y: rand(0, this.H * 0.7), vx: s * this.H * rand(0.3, 0.5), vy: this.H * rand(0.05, 0.22), r, rot: 0, vr: s * 1.5, look: (Math.random() * 6) | 0, t: 0, trail: true, slow: true });
    }
  }

  _lobby(dt) {
    const seen = this._present();
    this.away = seen.length < this.n ? this.away + dt : 0;
    // 연습 별똥별: 천천히, 놓쳐도 괜찮아요
    this._next -= dt;
    if (this._next <= 0 && seen.length && !this.mets.length) { const p = pick(seen); this._next = 1; this.mets.push({ p, deg: 0, a: this._lane(p) * RAD, dur: 3.6, wait: 0, k: 0, look: 0, rot: 0, vr: 1.5, st: 'fly' }); }
    this._fly(dt);
    const x = seen.length === this.n && seen.every((p) => p.isX) && this.stateT > 1.5;
    this.xHold = clamp(this.xHold + (x ? dt : -dt * 2), 0, 0.9);
    if (this.xHold >= 0.9) { this.xHold = 0; this.onEvent('ready'); }
  }

  _learn(dt) { this.lesson.step(dt); }

  _count() {
    const n = Math.floor(this.stateT / 0.85);
    if (n !== this._beep && n <= 3) { this._beep = n; sfx.beep(n === 3); voice.say(['c3', 'c2', 'c1', 'go'][n]); }
    if (this.stateT > 3.1) this._startLeg();
  }

  _play(dt) {
    const c = this.cfg;
    this.playSec += dt;
    // 화면에 아무도 없으면 별똥별이 기다려 줌
    this.away = this._present().length ? 0 : this.away + dt;
    if (this.away > 0) { if (this.away > 1 && !this._called) { this._called = true; voice.say('come'); } return; }
    this._called = false;
    this.beatT += dt;
    const i = Math.floor(this.beatT / c.beat);
    if (i !== this.beatI) { this.beatI = i; sfx.beat(i, this.leg > 2); }
    this.speed += ((this.phase === 'leave' ? 9 : 1 + this.leg * 0.12) - this.speed) * Math.min(1, dt * 3);
    if (this.phase === 'waves') {
      const full = this.fuel >= c.fuel, mid = c.mid && !this.midDone && this.fuel >= c.fuel / 2;
      if (full || mid) { if (!this.mets.length && !this.fuels.length) this._spawnBig(); } else {
        const pend = this.fuel + this.fuels.length + this.mets.length;
        if (pend < c.fuel + 1 && this.beatT >= this.nextHit * c.beat - c.travel) this._wave();
      }
      this._fly(dt);
    } else if (this.phase === 'big') this._bigStep(dt);
    else if (this.stateT > 1.7) { this.state = 'arrive'; this.stateT = 0; this._said = 0; this.speed = 1; this.mets = []; sfx.arrive(); voice.say(`arrive-${PLANETS[this.leg].key}`); if (this.hearts < RULES.hearts) this.hearts++; this.confetti.push(...Array.from({ length: 60 }, () => this._conf())); }
  }

  _fly(dt) {
    const grace = RULES.grace[this.mode] + RULES.timing[this.input === 'camera' ? this.timing : 'small'];
    for (const m of this.mets) {
      if (m.wait > 0) { m.wait -= dt; continue; }
      m.rot += m.vr * dt;
      // 방패에 닿은 뒤에는 느려져서, 조금 늦게 대도 막을 수 있음
      m.k += dt / m.dur * (m.k < 1 ? 1 : 0); if (m.k >= 1) { m.late = (m.late || 0) + dt; m.k = 1 + Math.min(1, m.late / grace) * 0.3; }
      if (m.k >= 1) { const g = this._guard(m); if (g) this._block(m, g); else if (m.late >= grace) this._miss(m); }
      if (this.state !== 'play' && this.state !== 'lobby') return;
    }
    this.mets = this.mets.filter((m) => m.st === 'fly');
  }

  _bigStep(dt) {
    const b = this.big, c = RULES.big[this.mode], { ps } = this._center();
    b.rot = Math.sin(this.t * 5) * 0.08;
    const on = ps.every((p) => p.isX);
    if (b.st === 'fall') { b.k += dt / c.fall; if (b.k >= 1) { b.k = 1; b.st = 'press'; b.t = 0; if (!on) voice.say('hold'); } return; }
    b.t += dt;
    if (on) { this.xHold += dt; this.shake = Math.max(this.shake, 0.12); if (this.t - (this._zz || 0) > 0.1) { this._zz = this.t; sfx.press(); const q = this._bigRest(); this.parts.push({ kind: 'dot', x: q.x + q.ux * q.r * 0.9 + rand(-0.4, 0.4) * q.r, y: q.y + q.uy * q.r * 0.9 + rand(-0.4, 0.4) * q.r, vx: rand(-1, 1) * this.H * 0.6, vy: rand(-0.3, 0.3) * this.H, t: 0, life: 0.3, r: q.r * 0.07, look: this.leg, rot: 0 }); } }
    b.sink = clamp((b.sink || 0) + (on ? -dt * 1.5 : dt / c.limit), 0, 1);
    if (this.xHold >= c.need) this._boom();
    else if (b.sink >= 1) {
      if (this.easy) { this._boom(); return; } // 쉬운 모드는 우주선이 도와줘서 꼭 막음
      const q = this._center(), hit = this._bigRest(); this.big = null; this.phase = 'waves';
      for (const p of q.ps.slice(1)) p.hurt = this.t;
      this._hurt(q.ps[0], hit.x + hit.ux * hit.r, hit.y + hit.uy * hit.r, this.leg);
      if (this.state !== 'play') return;
      if (this.fuel >= this.cfg.fuel) { this.phase = 'leave'; this.stateT = 0; } else { this.midDone = true; this.nextHit = Math.ceil((this.beatT + this.cfg.travel) / this.cfg.beat) + 3; }
    }
  }

  _arrive(dt) {
    if (this.stateT > 3.3 && !this._said) { this._said = 1; voice.say('wave'); }
    for (const p of this.players) if (this.input === 'camera' && p.wave > 1.1 && p.hands) { p.wave = 0; const h = p.hands.find(Boolean); if (h) this._love(h.x, h.y - this.u * 3); }
    if (this.stateT > RULES.arriveSec) {
      if (this.leg + 1 >= PLANETS.length) { this.state = 'finale'; this.stateT = 0; sfx.arrive(); voice.say('finish'); } else { this.leg++; voice.say('next'); this._startLeg(); }
    }
  }
  _finale(dt) {
    if (Math.random() < dt * 14) this.confetti.push(this._conf());
    for (const p of this.players) if (this.input === 'camera' && p.wave > 1.1 && p.hands) { p.wave = 0; const h = p.hands.find(Boolean); if (h) this._love(h.x, h.y); }
    if (this.stateT > 9) { this.state = 'done'; this.onEvent('over', this.stats(true)); }
  }
  _over() { if (this.stateT > 2.6) { this.state = 'done'; this.onEvent('over', this.stats(false)); } }

  _fx(dt) {
    const H = this.H;
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind !== 'heart') { p.vx *= Math.exp(-dt * 3); p.vy = p.vy * Math.exp(-dt * 3) + H * 0.5 * dt * (p.kind === 'chip'); } p.rot += dt * 7; }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const q of this.texts) q.t += dt;
    this.texts = this.texts.filter((q) => q.t < 0.8);
    for (const m of this.flies) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vr * dt; if (!m.slow) m.r *= Math.exp(-dt * 0.9); }
    this.flies = this.flies.filter((m) => m.t < (m.slow ? 14 : 1.4) && m.x > -this.W * 0.3 && m.x < this.W * 1.3 && m.y < H * 1.2 && m.y > -H * 0.4);
    for (const f of this.fuels) {
      f.t += dt / 0.65;
      if (f.t >= 1) { f.done = true; if (f.k) { this.fuel += f.k; this.gulp = this.t; sfx.fuel(Math.min(1, this.fuel / this.cfg.fuel)); } }
    }
    this.fuels = this.fuels.filter((f) => !f.done);
    for (const c of this.confetti) { c.x += (c.vx + Math.sin(this.t * 3 + c.r) * 30) * dt; c.y += c.vy * dt; c.r += c.vr * dt; }
    this.confetti = this.confetti.filter((c) => c.y < H + 20);
    this.shake = Math.max(0, this.shake - dt); this.flash = Math.max(0, this.flash - dt);
    if (this.banner && (this.banner.t += dt) > 2.4) this.banner = null;
    if (this.toast && (this.toast.t += dt) > 3) this.toast = null;
  }

  // ───────── 그리기 ─────────
  draw() {
    const { g, W, H, u } = this;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.save();
    if (this.shake > 0 && !this.paused) g.translate(rand(-1, 1) * this.shake * u * 2.4, rand(-1, 1) * this.shake * u * 1.8);
    const cam = this.input === 'camera' && this.camera.ready, onLand = this.state === 'arrive' || this.state === 'finale' || (this.state === 'done' && this._won);
    this._won = onLand;
    if (onLand) D.land(g, W, H, this.leg, this.t); else D.space(g, W, H, this.leg, this.t, this.speed);
    if (onLand) this._drawLand(g);
    if (cam) this._drawMe(g);
    const live = ['play', 'lobby', 'learn', 'count', 'over'].includes(this.state);
    if (this.input === 'touch' && live) this._drawShip(g);
    if (this.state === 'attract') this._drawAttract(g);
    for (const p of this.players) if (cam && p.head) D.helmet(g, p.head.x, p.head.y, p.head.r, this.t);
    if (live) { this._drawRing(g); for (const m of this.mets) this._drawMet(g, m); this._drawShields(g); if (this.big) this._drawBig(g); }
    if (onLand) this._drawLandText(g);
    this._drawFx(g);
    g.restore();
    if (live && this.state !== 'lobby' && this.state !== 'learn') this._drawHud(g);
    if (this.state === 'learn') this.lesson.draw(g);
    if (this.state === 'lobby') this._drawLobby(g);
    if (this.flash > 0) { g.fillStyle = `rgba(255,255,255,${this.flash * 1.5})`; g.fillRect(0, 0, W, H); }
  }

  // 내 모습: 방은 지우고 사람만 오려서 거울처럼 우주 앞에 띄움
  _drawMe(g) {
    if (this.camera.fake) { this._drawFake(g); return; }
    const vr = this._videoRect();
    this.camera.cutout.draw(g, vr.x, vr.y, vr.w, vr.h, true);
  }

  _drawShip(g) {
    const p = this.players[0], hurt = this.players.some((q) => this.t - q.hurt < 0.6), ok = this.t - (this.gulp || -9) < 0.4;
    const over = this.state === 'over', y = p.y + Math.sin(this.t * 2) * p.R * 0.03 + (over ? this.stateT ** 2 * this.H * 0.12 : 0);
    D.ship(g, p.x + (hurt ? Math.sin(this.t * 60) * p.R * 0.03 : 0), y, p.R * 0.52, { mood: hurt || over ? 'grr' : ok || this.phase === 'leave' ? 'happy' : 'calm', rot: over ? this.stateT * 0.5 : Math.sin(this.t * 1.3) * 0.05, fire: over ? 0.2 : this.speed > 2 ? 1.8 : 0.9, t: this.t });
  }

  _drawAttract(g) {
    const { W, H, u } = this, tall = W < H, r = u * 9.5;
    const x = tall ? W * 0.5 + Math.sin(this.t * 0.7) * W * 0.12 : W * 0.13, y = tall ? H * 0.17 : H * 0.42;
    for (const m of this.flies) if (m.trail) this._flyDraw(g, m);
    D.ship(g, x, y + Math.sin(this.t * 1.6) * u * 1.6, r, { mood: 'happy', rot: 0.18 + Math.sin(this.t * 1.1) * 0.08, t: this.t });
  }

  // 방어막 고리: 별똥별이 올 자리에 빛나는 표시 → 거울 화면에서도 어느 쪽인지 바로 보임
  _drawRing(g) {
    for (const p of this.input === 'touch' ? this.players.slice(0, 1) : this.players) {
      if (this.t - p.seen > 1.2) continue;
      const bad = clamp(1 - (this.t - p.hurt) / 0.5, 0, 1);
      g.save(); g.translate(p.x, p.y);
      g.strokeStyle = bad ? '#ff6a4a' : 'rgba(255,255,255,.55)'; g.lineWidth = p.R * (0.022 + bad * 0.05);
      g.setLineDash([p.R * 0.09, p.R * 0.07]); g.lineDashOffset = -this.t * p.R * 0.12;
      g.beginPath(); if (this.input === 'touch') g.arc(0, 0, p.R, 0, 6.283); else g.arc(0, 0, p.R, Math.PI * 0.86, Math.PI * 2.14); g.stroke(); g.restore();
    }
    for (const m of this.mets) {
      if (m.wait > 0) continue;
      const { p } = m, k = clamp(m.k * 1.6, 0, 1), w = 0.44, near = m.k > 0.6, bl = near ? 0.65 + 0.35 * Math.sin(this.t * 24) : 0.75;
      g.save(); g.translate(p.x, p.y); g.globalAlpha = k * bl; g.lineCap = 'round';
      g.strokeStyle = this.n === 2 ? p.c : '#ffd23f'; g.lineWidth = p.R * 0.085; g.beginPath(); g.arc(0, 0, p.R, -m.a - w * k, -m.a + w * k); g.stroke();
      // 안쪽으로 향한 화살표
      g.rotate(-m.a); const q = p.R * (1.3 - (this.t * 1.6 % 1) * 0.12); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = p.R * 0.03; g.lineJoin = 'round';
      if (m.k < 0.62) { g.beginPath(); g.moveTo(q - p.R * 0.13, 0); g.lineTo(q + p.R * 0.05, -p.R * 0.13); g.lineTo(q + p.R * 0.05, p.R * 0.13); g.closePath(); g.stroke(); g.fill(); }
      g.restore();
    }
  }

  _drawMet(g, m) {
    if (m.wait > 0) return;
    const q = this._at(m), r = this._mr(m.p);
    D.trail(g, m.look, q.x, q.y, r, q.ux, q.uy, r * (m.fast ? 5.2 : 3.4), this.t);
    D.halo(g, q.x, q.y, r);
    D.meteor(g, m.look, q.x, q.y, r, { rot: Math.sin(m.rot) * 0.35 });
    if (this.n === 2) { g.strokeStyle = m.p.c; g.lineWidth = r * 0.14; g.beginPath(); g.arc(q.x, q.y, r * 1.2, 0, 6.283); g.stroke(); }
  }

  _drawShields(g) {
    for (const p of this.players) {
      const w = this.easy ? 0.6 : 0.46;
      for (const q of p.arms) D.shield(g, p.x, p.y, p.R, q.a, w, this.n === 2 ? p.c : '#2fb4ff', clamp(q.k, 0, 1), clamp(1 - (this.t - (q.hit ?? -9)) / 0.25, 0, 1));
    }
    if (this.state === 'lobby' || this.big) for (const p of this.input === 'touch' ? this.players.slice(0, 1) : this.players) {
      p.dome = clamp((p.dome || 0) + (p.isX ? 0.14 : -0.14), 0, 1);
      if (p.dome > 0) D.dome(g, p.x, p.y, p.R * (0.6 + 0.4 * backOut(p.dome)), this.n === 2 && this.input === 'camera' ? p.c : '#2fb4ff', this.t, p.dome);
    } else for (const p of this.players) p.dome = 0;
  }

  _drawBig(g) {
    const b = this.big, { x, y, R, ps } = this._center(), q = this._bigRest(), { H, u } = this;
    // 멀리서 날아와 닿은 뒤에는, 못 버티면 조금씩 밀고 들어옴
    const far = b.st === 'fall' ? (1 - Math.pow(b.k, 1.3)) * Math.max(this.W, H) * (q.ux ? 0.62 : 0.55) : -(b.sink || 0) * R * 0.6 + Math.sin(this.t * 40) * R * 0.012;
    const bx = q.x - q.ux * far, by = q.y - q.uy * far, on = b.st === 'press' && ps.every((p) => p.isX), sq = on ? 0.05 + Math.sin(this.t * 36) * 0.02 : 0;
    D.trail(g, this.leg, bx, by, q.r, q.ux, q.uy, q.r * 3, this.t);
    D.meteor(g, this.leg, bx, by, q.r, { rot: b.rot, big: true, sx: 1 + sq, sy: 1 - sq });
    // 하는 법 그림: X 자 팔 / 두 손가락
    const say = this.input === 'touch' ? '두 손가락 꾹!' : ps.length === 2 ? '둘이 같이 X!' : '두 팔 X!';
    if (!ps.every((p) => p.isX) && (this.state !== 'learn' || this.input === 'touch')) { const s = 1 + Math.sin(this.t * 10) * 0.06, ty = Math.min(H - u * 6, y + R * (this.input === 'touch' ? 1.32 : 0.62)); g.save(); g.translate(x, ty); g.scale(s, s); text(g, say, 0, 0, u * 6, '#ffe04a'); g.restore(); if (this.input === 'touch') for (const k of [-1, 1]) this._finger(g, x + k * R * 0.95, y + R * 0.72 + Math.sin(this.t * 10) * u); }
    if (ps.length === 2) for (const p of ps) if (p.isX && !ps.every((q) => q.isX)) text(g, '버텨요!', p.x, p.y + p.R * 0.55, u * 3.4, '#fff');
  }
  _finger(g, x, y) { const r = this.u * 2; g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x, y, r * (1.3 + Math.sin(this.t * 10) * 0.3), 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = r * 0.25; g.beginPath(); g.arc(x, y, r * 0.75, 0, 6.283); g.fill(); g.stroke(); }

  _flyDraw(g, m) {
    if (m.trail && m.vr < 10 && m.vr > -10) { const s = Math.hypot(m.vx, m.vy) || 1; D.trail(g, m.look, m.x, m.y, m.r, m.vx / s, m.vy / s, m.r * 3.6, this.t + m.y); }
    D.meteor(g, m.look, m.x, m.y, m.r, { rot: m.slow && Math.abs(m.vr) < 10 ? Math.sin(m.rot) * 0.3 : m.rot });
  }

  _drawFx(g) {
    const { u, H } = this;
    for (const m of this.flies) if (!m.trail) this._flyDraw(g, m);
    for (const p of this.parts) {
      const k = p.t / p.life;
      if (p.kind === 'spark') D.spark(g, p.x, p.y, p.r * (0.6 + k * 0.9), p.rot, 1 - k);
      else if (p.kind === 'cloud') D.cloud(g, p.x, p.y, p.r * (0.4 + easeOut(k) * 0.7), 1 - k * k);
      else if (p.kind === 'chip') D.chip(g, p.look, p.x, p.y, p.r, p.rot, 1 - k);
      else if (p.kind === 'heart') { g.globalAlpha = 1 - k * k; D.heart(g, p.x, p.y, p.r, true); g.globalAlpha = 1; } else { g.globalAlpha = 1 - k; g.fillStyle = '#fff3b0'; D.star(g, p.x, p.y, p.r * 1.3, 0.4, 4); g.fill(); g.globalAlpha = 1; }
    }
    for (const f of this.fuels) if (f.t > 0) { const q = this._track(this.fuel / this.cfg.fuel), k = f.t * f.t * (3 - 2 * f.t), x = f.x0 + (q.x - f.x0) * k, y = f.y0 + (q.y - f.y0) * k - Math.sin(k * Math.PI) * H * 0.08; D.fuelStar(g, x, y, u * 2.3 * (1 - k * 0.35), this.t * 8); }
    for (const q of this.texts) if (q.t > 0) { const k = q.t / 0.8, s = backOut(Math.min(1, q.t / 0.16)); g.save(); g.globalAlpha = 1 - Math.max(0, (k - 0.6) / 0.4); g.translate(clamp(q.x, u * 9, this.W - u * 9), Math.max(u * 11, q.y - k * u * 4)); g.scale(s, s); text(g, q.s, 0, 0, u * q.z, q.c); g.restore(); }
    for (const c of this.confetti) { g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.c; const h = c.w * 0.6 * Math.abs(Math.cos(this.t * 5 + c.r)) + 1; g.fillRect(-c.w / 2, -h / 2, c.w, h); g.restore(); }
  }

  // 우주 길: 지구 → 여섯 별. 연료가 찰수록 우주선이 다음 별로 다가감
  _track(k = 0, leg = this.leg) {
    const { W, u } = this, x0 = W * 0.5 - Math.min(u * 27, W * 0.33), x1 = W * 0.5 + Math.min(u * 27, W * 0.33);
    return { x: x0 + (x1 - x0) * (leg + clamp(k, 0, 1)) / PLANETS.length, y: this.W < this.H ? u * 12 : u * 4.6 };
  }
  _drawHud(g) {
    const { W, H, u } = this, a = this._track(0, 0), z = this._track(0, PLANETS.length), portrait = W < H;
    if (['play', 'over', 'count'].includes(this.state)) {
      g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = u * 2.1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(z.x, z.y); g.stroke();
      g.strokeStyle = '#dbe9fa'; g.lineWidth = u * 1.25; g.stroke();
      const s = (this.shownK = (this.shownK ?? 0) + (this.leg + clamp(this.fuel / this.cfg.fuel, 0, 1) - (this.shownK ?? 0)) * 0.12), here = this._track(0, s);
      g.strokeStyle = '#ffc928'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(here.x, a.y); g.stroke();
      D.earth(g, a.x, a.y, u * 1.7);
      for (let i = 0; i < 6; i++) { const q = this._track(0, i + 1); D.planet(g, i, q.x, q.y, u * (i === this.leg ? 2.5 + Math.sin(this.t * 5) * 0.12 : 1.9)); }
      const pop = clamp(1 - (this.t - (this.gulp || -9)) / 0.25, 0, 1);
      D.ship(g, here.x, a.y - u * 0.3, u * (2.3 + pop * 0.7), { rot: Math.PI / 2, mood: 'happy', t: this.t, fire: 0.8 });
      if (Number.isFinite(this.hearts)) { g.strokeStyle = INK; g.lineWidth = u * 4.4; g.beginPath(); g.moveTo(u * 3.4, u * 4.4); g.lineTo(u * 17.4, u * 4.4); g.stroke(); }
      if (Number.isFinite(this.hearts)) for (let i = 0; i < RULES.hearts; i++) D.heart(g, u * (3.4 + i * 3.5), u * 4.4, u * 1.65, i < this.hearts);
      else if (!portrait) text(g, '쉬운 모드', u * 8, u * 4.4, u * 2.4, '#fff');
      const by = portrait ? u * 4.6 : u * 9.4, bx = portrait ? W * 0.5 : u * 3.6;
      D.fuelStar(g, bx, by, u * 1.8); text(g, String(this.blocks), bx + u * 4.2, by + u * 0.15, u * 3.4);
    }
    if (this.state === 'count') {
      const n = Math.floor(this.stateT / 0.85), f = this.stateT / 0.85 - n, s = 1.5 - easeOut(f * 3) * 0.5;
      g.save(); g.translate(W / 2, H * 0.5); g.scale(s, s); text(g, n < 3 ? String(3 - n) : '발사!', 0, 0, u * 17, '#ffd23f'); g.restore();
    }
    if (this.banner) {
      const k = this.banner.t, s = backOut(k / 0.35), o = k > 2 ? 1 - (k - 2) / 0.4 : 1;
      g.save(); g.globalAlpha = Math.max(0, o); g.translate(W / 2, portrait ? H * 0.24 : H * 0.27); g.scale(s, s); text(g, this.banner.big, 0, 0, u * 9, '#ffe04a'); text(g, this.banner.small, 0, u * 7.2, u * 3.9); g.restore();
    }
    // 첫 별: 하는 법을 글로도 알려 줌
    if (this.state === 'play' && this.leg === 0 && this.blocks < 3 && this.phase === 'waves' && !this.banner) text(g, this.input === 'touch' ? '별똥별이 오는 쪽을 톡!' : '빛나는 쪽으로 팔을 쭉!', W / 2, H - u * 5, u * 4.2);
    if (this.state === 'over') text(g, '우주선을 고치고 다시!', W / 2, H * 0.3, u * 5.4, '#ffe04a');
    if (this.away > 1) text(g, '화면 안으로 들어와 줘!', W / 2, H * 0.5, u * 6, '#ffe04a');
    if (this.toast) text(g, this.toast.s, W / 2, H * 0.22, u * 3.8, '#ffe04a');
  }

  _drawLobby(g) {
    const { W, H, u } = this;
    if (this.xHold > 0.04) { const x = W / 2, y = H * 0.42, r = u * 8; g.lineCap = 'round'; for (const [c, w] of [[INK, 2.6], ['#fff', 1.9]]) { g.strokeStyle = c; g.lineWidth = u * w; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke(); } g.strokeStyle = '#ffc928'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + this.xHold / 0.9 * 6.283); g.stroke(); text(g, '출발!', x, y, u * 4.6, '#ffe04a'); }
    if (this.camera.ready && this.away > 1 && !this._present().length) text(g, '화면 안으로 들어와 줘!', W / 2, H * 0.5, u * 6, '#ffe04a');
    if (this.toast) text(g, this.toast.s, W / 2, H * 0.3, u * 3.8, '#ffe04a');
  }

  _drawLand(g) {
    const { W, H, u } = this, k = this.stateT, i = this.leg, tall = W < H;
    if (this.state === 'finale' || this.state === 'done') {
      PLANETS.forEach((_, j) => { const x = tall ? W * (0.2 + 0.3 * (j % 3)) : W * (0.09 + 0.164 * j), r = tall ? u * 8 : Math.min(H * 0.13, W * 0.07), y = (tall && j > 2 ? H * 0.8 : tall ? H * 0.6 : H * 0.79); D.friend(g, j, x, y + (1 - backOut((k - j * 0.18) / 0.5)) * H * 0.5, r, true, this.t + j * 0.35); });
      const cam = this.input === 'camera'; if (!cam) D.ship(g, W / 2, H * (tall ? 0.36 : 0.45) + Math.sin(this.t * 2) * u, u * 11, { mood: 'happy', t: this.t });
      return;
    }
    const { r, side, gy } = this._friendAt();
    const drop = easeOut(k / 1.2), sx = this.input === 'camera' ? W * (this.n === 2 ? 0.92 : 0.85) : W * (tall ? 0.3 : 0.38), leave = clamp((k - RULES.arriveSec + 0.7) / 0.7, 0, 1);
    D.ship(g, sx, gy - (1 - drop) * H * 0.9 - r * 0.25 - leave * leave * H, r * 1.15, { mood: 'happy', t: this.t, fire: drop < 1 || leave > 0 ? 1.1 : 0, landed: drop >= 1 && !leave });
    const up = k > 1.3 && k < 6.4;
    if (k > 0.9) D.friend(g, i, side, gy + (1 - backOut((k - 0.9) / 0.45)) * H * 0.4, r, up, this.t);
  }
  // 친구가 서는 자리 (둘이면 두 사람 사이)
  _friendAt() {
    const { W, H } = this;
    return { r: Math.min(H * 0.17, W * 0.17), side: this.input === 'camera' ? W * (this.n === 2 ? 0.5 : 0.16) : W * (W < H ? 0.7 : 0.62), gy: H * 0.76 };
  }
  _drawLandText(g) {
    const { W, H, u } = this, k = this.stateT, i = this.leg, tall = W < H, { r, side, gy } = this._friendAt();
    if (this.state !== 'arrive') { g.save(); const s = backOut(k / 0.5); g.translate(W / 2, H * 0.12); g.scale(s, s); text(g, '우주 여행 끝!', 0, 0, u * 9.5, '#ffe04a'); g.restore(); return; }
    const s = backOut(k / 0.45); g.save(); g.translate(W / 2, H * (tall ? 0.16 : 0.1)); g.scale(s, s); text(g, `${PLANETS[i].name} 도착!`, 0, 0, u * 8.6, '#ffe04a'); g.restore();
    if (k > 1.4) { const q = backOut((k - 1.4) / 0.3), by = gy - r * 1.95, s2 = k > 3.3 ? (this.input === 'touch' ? '나를 톡톡 해 줘!' : '손 흔들어 줘!') : PLANETS[i].friend; g.save(); g.translate(clamp(side, u * 18, W - u * 18), by); g.scale(q, q); g.font = `900 ${u * 3.6}px ${D.FONT}`; const w = g.measureText(s2).width + u * 5; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = u * 0.5; D.roundRect(g, -w / 2, -u * 3.2, w, u * 6.4, u * 3.2); g.fill(); g.stroke(); text(g, s2, 0, u * 0.2, u * 3.6, INK, null); g.restore(); }
  }

  // ───────── 시험용 (?fake=1, 2): 카메라 대신 가짜 사람이 날아오는 쪽으로 팔을 듦 ─────────
  _fake() {
    const n = this.camera.fake, vr = this._videoRect(), out = [];
    for (let i = 0; i < n; i++) {
      const cx = n === 1 ? 0.5 : i ? 0.72 : 0.28, sw = 0.085, asp = vr.w / vr.h, p = this.players[Math.min(i, this.players.length - 1)];
      const f = (this._fk ||= [])[i] ||= { L: [-0.1, 0.3], R: [0.1, 0.3] };
      const goal = { L: [-0.11, 0.3], R: [0.11, 0.3] };
      const x = this.big?.k > 0.7 || (this.state === 'lobby' && this.stateT > 6);
      if (x) { goal.L = [0.03, 0.02]; goal.R = [-0.03, 0.02]; } else for (const m of this.mets.filter((q) => q.p === p && q.wait <= 0 && q.k > (this.fakeSlow ?? 0.55)).slice(0, 2)) { const c = Math.cos(m.a), s = Math.sin(m.a); goal[c < 0 ? 'L' : 'R'] = [c * 0.16, -s * 0.16 * asp * 0.9]; }
      if (this.state === 'arrive') goal.R = [0.12, -0.28 + Math.sin(this.t * 12) * 0.06];
      for (const k of ['L', 'R']) for (const q of [0, 1]) f[k][q] += (goal[k][q] - f[k][q]) * 0.25;
      const a = new Float32Array(99), set = (j, X, Y) => { a[j * 3] = 1 - X; a[j * 3 + 1] = Y; a[j * 3 + 2] = 0.99; };
      const sy = 0.45; set(0, cx, sy - 0.15); set(11, cx - sw / 2, sy); set(12, cx + sw / 2, sy); set(23, cx - sw * 0.35, sy + 0.27); set(24, cx + sw * 0.35, sy + 0.27);
      set(15, cx + f.L[0], sy + f.L[1]); set(16, cx + f.R[0], sy + f.R[1]);
      out.push(a);
    }
    this.camera.people = this.fakeGone ? [] : out; this.camera.peopleAt = performance.now();
  }
  _drawFake(g) {
    const vr = this._videoRect();
    g.lineCap = 'round';
    for (const lm of this.camera.people) {
      const P = (i) => [vr.x + (1 - lm[i * 3]) * vr.w, vr.y + lm[i * 3 + 1] * vr.h], w = vr.h * 0.05;
      const L = (a, b, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...P(a)); g.lineTo(...P(b)); g.stroke(); };
      g.fillStyle = '#ffd9b0'; g.beginPath(); g.arc(...P(0), vr.h * 0.07, 0, 6.283); g.fill();
      g.fillStyle = '#ff8a2a'; g.beginPath(); for (const i of [11, 12, 24, 23]) g.lineTo(...P(i)); g.fill();
      L(11, 12, '#ff8a2a'); L(11, 23, '#ff8a2a'); L(12, 24, '#ff8a2a'); L(23, 24, '#ff8a2a'); L(11, 15, '#ffb35c'); L(12, 16, '#ffb35c');
    }
  }
}
