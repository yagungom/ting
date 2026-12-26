// 카메라 + 몸 인식. 사람마다 관절 33개(0~1 비율)와 방을 지우고 오려 낸 사람 그림(cutout)을 넘겨줌
// 개인정보: 카메라 영상은 이 기기의 메모리 안에서만 처리되고, 저장·전송되지 않습니다.
import { Cutout } from './cutout.js';

const abs = (p) => new URL(p, document.baseURI).href;
const CFG = {
  bundleUrl: abs('vendor/mediapipe/vision_bundle.mjs'),
  wasmBase: abs('vendor/mediapipe/wasm'),
  model: abs('models/pose_landmarker_lite.task'),
  maxPeople: 3,
};
const FW = 640;  // 인식에 보내는 그림의 긴 쪽
const SHOW = 960; // 화면에 보여 줄 사람 그림의 긴 쪽
const saved = (k) => { try { return localStorage.getItem(`ting.${k}`); } catch { return null; } };

export class Camera {
  constructor({ onStatus } = {}) {
    this.onStatus = onStatus || (() => {});
    this.video = document.createElement('video');
    this.video.muted = true; this.video.playsInline = true; this.video.setAttribute('playsinline', '');
    this.people = []; this.peopleAt = 0; this.fps = 0;
    this.on = false; this.ready = false;
    this.facing = saved('facing') || 'user';
    this.cutout = new Cutout();
    this.fake = +new URLSearchParams(location.search).get('fake') || 0; // 시험용: 가짜 사람 수
  }

  get aspect() { return this.fake ? 16 / 9 : (this.video.videoWidth / this.video.videoHeight) || 16 / 9; }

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
      this.worker.postMessage({ type: 'init', cfg: CFG });
    });
  }

  _result(m) {
    this.busy = false;
    if (!this.on) { m.mask?.close(); return; } // 끈 뒤에 늦게 온 결과
    const now = performance.now(), gap = now - this.peopleAt;
    if (this.peopleAt && gap < 2000) this.fps = this.fps ? this.fps * 0.9 + (1000 / Math.max(1, gap)) * 0.1 : 1000 / gap;
    this.people = m.people; this.peopleAt = now;
    this.cutout.apply(m.mask);
  }

  async _loop() {
    if (!this.on) return;
    const v = this.video;
    if (!this.busy && this.worker && v.readyState >= 2 && v.videoWidth) {
      this.busy = true;
      try {
        const vw = v.videoWidth, vh = v.videoHeight, long = Math.max(vw, vh), k = Math.min(1, SHOW / long), q = Math.min(1, FW / long);
        const frame = this.cutout.hold(Math.round(vw * k), Math.round(vh * k), (c, w, h) => c.drawImage(v, 0, 0, w, h));
        const bitmap = await createImageBitmap(frame, { resizeWidth: Math.round(vw * q), resizeHeight: Math.round(vh * q), resizeQuality: 'low' });
        this.worker.postMessage({ type: 'frame', bitmap }, [bitmap]);
      } catch { this.busy = false; }
    }
    if (this.on) (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => this._loop()) : setTimeout(() => this._loop(), 30));
  }

  stop() {
    this.on = false; this.ready = false;
    this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null;
    this.video.srcObject = null;
    this.people = []; this.cutout.clear(); this.peopleAt = 0;
  }

  async flip() {
    this.facing = this.facing === 'user' ? 'environment' : 'user';
    try { localStorage.setItem('ting.facing', this.facing); } catch { /* noop */ }
    if (this.on && !this.fake) { this.stop(); await this.start(); }
  }
}
