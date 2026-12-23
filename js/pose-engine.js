// 몸 인식 엔진 (MediaPipe Pose Landmarker lite) + 사람 모양 오려 내기. 워커 안에서 돌아요
// 엔진·모델은 이 사이트에 같이 들어 있어 외부 서버를 부르지 않습니다.
// 개인정보: 카메라 영상은 이 기기 안에서만 처리되고 저장·전송되지 않습니다.
export async function createEngine(cfg, progress) {
  progress?.('몸 인식 준비 중… (처음 한 번만 조금 걸려요)');
  const mod = await import(cfg.bundleUrl);
  const fileset = await mod.FilesetResolver.forVisionTasks(cfg.wasmBase);
  const make = (delegate) => mod.PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: cfg.model, delegate },
    runningMode: 'VIDEO', numPoses: cfg.maxPeople, outputSegmentationMasks: !!cfg.mask,
    minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
  });
  let poser, delegate = 'GPU';
  try { poser = await make('GPU'); } catch { delegate = 'CPU'; poser = await make('CPU'); }
  let lastTs = -1;
  return {
    delegate,
    setMask: (on) => poser.setOptions({ outputSegmentationMasks: on }),
    // people: 사람마다 관절 33개 × (x, y, 보이는 정도). mask: 사람들 모양을 합친 투명도 (가로·세로 절반 크기)
    detect(src) {
      let ts = performance.now(); if (ts <= lastTs) ts = lastTs + 1; lastTs = ts;
      const r = poser.detectForVideo(src, ts);
      const people = (r.landmarks || []).map((lm) => {
        const a = new Float32Array(99);
        for (let i = 0; i < 33; i++) { a[i * 3] = lm[i].x; a[i * 3 + 1] = lm[i].y; a[i * 3 + 2] = lm[i].visibility ?? 1; }
        return a;
      });
      let mask = null;
      for (const m of r.segmentationMasks || []) {
        const W = m.width, w = W >> 1, h = m.height >> 1, f = m.getAsFloat32Array();
        mask ||= { w, h, a: new Uint8ClampedArray(w * h) };
        for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
          const v = (f[y * 2 * W + x * 2] - 0.3) * 640; // 0.3~0.7 사이만 부드럽게
          if (v > mask.a[o]) mask.a[o] = v;
        }
        m.close();
      }
      return { people, mask };
    },
  };
}
