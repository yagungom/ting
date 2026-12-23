// 카메라 + 몸 인식. 사람마다 관절 33개(0~1 비율)와 사람 모양(배경 지우기용)을 넘겨줌
// 개인정보: 카메라 영상은 이 기기의 메모리 안에서만 처리되고, 저장·전송되지 않습니다.
const abs = (p) => new URL(p, document.baseURI).href;
const CFG = {
  bundleUrl: abs('vendor/mediapipe/vision_bundle.mjs'),
  wasmBase: abs('vendor/mediapipe/wasm'),
  model: abs('models/pose_landmarker_lite.task'),
  maxPeople: 3,
};
const FW = 640; // 인식에 보내는 그림 폭
const saved = (k) => { try { return localStorage.getItem(`ting.${k}`); } catch { return null; } };

export class Camera {
  constructor({ onStatus } = {}) {
    this.onStatus = onStatus || (() => {});
    this.video = document.createElement('video');
    this.video.muted = true; this.video.playsInline = true; this.video.setAttribute('playsinline', '');
    this.people = []; this.peopleAt = 0; this.fps = 0;
    this.on = false; this.ready = false;
    this.facing = saved('facing') || 'user';
    this.wantMask = saved('space') !== '0'; // 설정: 우주 속으로 들어가기 (방 배경 지우기)
    this.slow = false;                      // 기기가 느려서 배경 지우기를 끈 경우
    this.fake = +new URLSearchParams(location.search).get('fake') || 0; // 시험용: 가짜 사람 수
    this.maskCv = document.createElement('canvas'); this.maskCx = this.maskCv.getContext('2d');
    this.cut = document.createElement('canvas'); this.cutCx = this.cut.getContext('2d');
    this.edge = document.createElement('canvas'); this.edgeCx = this.edge.getContext('2d');
    this.maskAt = -1e9;
  }

  get aspect() { return this.fake ? 16 / 9 : (this.video.videoWidth / this.video.videoHeight) || 16 / 9; }
  get maskOn() { return this.wantMask && !this.slow; }

  setSpace(on) { this.wantMask = on; this.slow = false; this._slowMs = 0; this.worker?.postMessage({ type: 'mask', on }); }

  async start() {
    if (this.on) return;
    this.on = true;
    if (this.fake) { this.ready = true; return; }
    this.onStatus('카메라 켜는 중…');
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' });
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: this.facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
    });
    if (!this.on) { this.stream.getTracks().forEach((t) => t.stop()); return; } // 켜는 사이에 뒤로 나감
    this.video.srcObject = this.stream;
    await this.video.play().catch(() => {});
    if (!this.worker) await this._initWorker();
    if (!this.on) return;
    this.ready = true;
    this.onStatus('');
    this._loop();
  }

  _initWorker() {
    return new Promise((resolve, reject) => {
      // 보통(classic) 워커: MediaPipe 가 안에서 importScripts 를 써서 module 워커에서는 안 돌아요
      this.worker = new Worker(new URL('./pose-worker.js', import.meta.url));
      this.busy = false;
      this.worker.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'progress') this.onStatus(m.msg);
        else if (m.type === 'ready') resolve();
        else if (m.type === 'error') { this.worker.terminate(); this.worker = null; reject(new Error(m.message)); }
        else if (m.type === 'result') this._result(m);
      };
      this.worker.onerror = (e) => reject(e);
      this.worker.postMessage({ type: 'init', cfg: { ...CFG, mask: this.maskOn } });
    });
  }

  _result(m) {
    this.busy = false;
    if (!this.on) return; // 끈 뒤에 늦게 온 결과
    const now = performance.now(), gap = now - this.peopleAt;
    if (this.peopleAt && gap < 2000) {
      this.fps = this.fps ? this.fps * 0.9 + (1000 / Math.max(1, gap)) * 0.1 : 1000 / gap;
      // 너무 느리면(초당 9번 아래로 5초) 배경 지우기를 꺼서 방패 반응을 먼저 챙김
      this._slowMs = this.maskOn && this.fps < 9 ? (this._slowMs || 0) + gap : 0;
      if (this._slowMs > 5000) { this.slow = true; this.worker.postMessage({ type: 'mask', on: false }); }
    }
    this.people = m.people; this.peopleAt = now;
    if (m.mask) this._setMask(m.mask, now);
  }

  _setMask({ w, h, a }, now) {
    if (this.maskCv.width !== w || this.maskCv.height !== h) {
      this.maskCv.width = w; this.maskCv.height = h; this.maskIm = this.maskCx.createImageData(w, h);
      this.maskIm.data.fill(255);
    }
    const d = this.maskIm.data;
    for (let i = 0, j = 3; i < a.length; i++, j += 4) d[j] = a[i];
    this.maskCx.putImageData(this.maskIm, 0, 0);
    this.maskAt = now;
  }

  // 사람만 오린 그림(cut)과 하얀 스티커 테두리(edge). 배경 지우기를 못 쓰면 null
  cutout() {
    const v = this.video;
    if (!this.maskOn || performance.now() - this.maskAt > 700 || !v.videoWidth) return null;
    const w = Math.min(960, v.videoWidth), h = Math.round(w / this.aspect), mw = this.maskCv.width, mh = this.maskCv.height;
    if (this.cut.width !== w || this.cut.height !== h) { this.cut.width = w; this.cut.height = h; }
    if (this.edge.width !== mw || this.edge.height !== mh) { this.edge.width = mw; this.edge.height = mh; }
    const c = this.cutCx;
    c.globalCompositeOperation = 'copy'; c.drawImage(v, 0, 0, w, h);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(this.maskCv, 0, 0, w, h);
    const e = this.edgeCx;
    e.clearRect(0, 0, mw, mh);
    for (let i = 0; i < 8; i++) e.drawImage(this.maskCv, Math.cos(i * Math.PI / 4) * 2.2, Math.sin(i * Math.PI / 4) * 2.2);
    return { cut: this.cut, edge: this.edge };
  }

  async _loop() {
    if (!this.on) return;
    const v = this.video;
    if (!this.busy && this.worker && v.readyState >= 2 && v.videoWidth) {
      this.busy = true;
      try {
        const bitmap = await createImageBitmap(v, { resizeWidth: FW, resizeHeight: Math.round(FW / this.aspect), resizeQuality: 'low' });
        this.worker.postMessage({ type: 'frame', bitmap }, [bitmap]);
      } catch { this.busy = false; }
    }
    if (this.on) (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => this._loop()) : setTimeout(() => this._loop(), 30));
  }

  stop() {
    this.on = false; this.ready = false; this.busy = false;
    this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null;
    this.video.srcObject = null;
    this.people = []; this.maskAt = -1e9; this.peopleAt = 0;
  }

  async flip() {
    this.facing = this.facing === 'user' ? 'environment' : 'user';
    try { localStorage.setItem('ting.facing', this.facing); } catch { /* noop */ }
    if (this.on && !this.fake) { this.stop(); await this.start(); }
  }
}
