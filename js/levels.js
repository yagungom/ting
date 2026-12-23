// 팅! 우주 방패 — 별(행성) 여섯 곳과 난이도 숫자. 재미·난이도는 여기서만 고치면 돼요
// 방향 각도: 0 = 오른쪽, 90 = 위, 180 = 왼쪽, 270 = 아래 (화면은 늘 거울이라 화면 왼쪽 = 내 왼손 쪽)

export const PLANETS = [
  { key: 'moon', name: '달나라', friend: '달토끼', hello: '안녕! 나는 달토끼야', sky: ['#0f3b93', '#1f6ccf'], body: '#ffe9a8', dark: '#dcae4f', land: ['#fff0bd', '#e6bf66'], landSky: ['#12439f', '#2f83dd'] },
  { key: 'red', name: '빨강 별', friend: '삐빅 로봇', hello: '삐빅! 나는 로봇이야', sky: ['#0b4a7e', '#1d8cbc'], body: '#ff7a4d', dark: '#c9431f', land: ['#ff9a66', '#d9562b'], landSky: ['#ffb45e', '#ffe0a0'] },
  { key: 'ice', name: '얼음 별', friend: '꽁꽁 펭귄', hello: '안녕! 나는 꽁꽁 펭귄이야', sky: ['#08597a', '#22a6c2'], body: '#a8ecff', dark: '#3fa9d6', land: ['#f3fdff', '#a9e2f5'], landSky: ['#2fa4e0', '#a5e6ff'] },
  { key: 'candy', name: '사탕 별', friend: '말랑 젤리', hello: '안녕! 나는 말랑 젤리야', sky: ['#173f9c', '#3a8ae6'], body: '#ff8f8f', dark: '#d94a5a', land: ['#fff1d6', '#ffc27a'], landSky: ['#4cc3f2', '#c9f3ff'] },
  { key: 'flower', name: '꽃 별', friend: '붕붕 꿀벌', hello: '안녕! 나는 붕붕 꿀벌이야', sky: ['#0a5a58', '#22a685'], body: '#8fe06a', dark: '#3f9c3c', land: ['#a5e676', '#5fb948'], landSky: ['#3db7ee', '#c6f2ff'] },
  { key: 'ring', name: '고리 별', friend: '별빛 고양이', hello: '안녕! 나는 별빛 고양이야', sky: ['#142f8a', '#2c66d6'], body: '#ffcf4a', dark: '#d98a12', land: ['#ffe08a', '#eda72f'], landSky: ['#16389a', '#3f8fe8'] },
];

export const RULES = {
  hearts: 5,
  // 별마다: 필요한 연료, 다가오는 시간(초), 박자 간격, 한 박자(초), 양쪽 동시 확률, 빠른 별똥별 확률, 팅팅(이어서 둘) 확률
  normal: [
    { fuel: 8, travel: 2.7, gap: [4, 4], beat: 0.55, pair: 0, fast: 0, twin: 0 },
    { fuel: 10, travel: 2.4, gap: [3, 4], beat: 0.53, pair: 0.15, fast: 0, twin: 0 },
    { fuel: 13, travel: 2.2, gap: [3, 3], beat: 0.51, pair: 0.25, fast: 0.1, twin: 0, mid: true },
    { fuel: 15, travel: 2.05, gap: [2, 3], beat: 0.5, pair: 0.25, fast: 0.2, twin: 0.1, mid: true },
    { fuel: 17, travel: 1.9, gap: [2, 3], beat: 0.48, pair: 0.3, fast: 0.2, twin: 0.2, mid: true },
    { fuel: 20, travel: 1.75, gap: [2, 2], beat: 0.46, pair: 0.35, fast: 0.25, twin: 0.2, mid: true },
  ],
  easy: [
    { fuel: 5, travel: 4.2, gap: [6, 6], beat: 0.58, pair: 0, fast: 0, twin: 0 },
    { fuel: 6, travel: 4.0, gap: [6, 6], beat: 0.58, pair: 0, fast: 0, twin: 0 },
    { fuel: 7, travel: 3.8, gap: [5, 6], beat: 0.56, pair: 0, fast: 0, twin: 0 },
    { fuel: 7, travel: 3.7, gap: [5, 5], beat: 0.56, pair: 0.15, fast: 0, twin: 0 },
    { fuel: 8, travel: 3.6, gap: [5, 5], beat: 0.55, pair: 0.2, fast: 0, twin: 0 },
    { fuel: 8, travel: 3.5, gap: [4, 5], beat: 0.55, pair: 0.25, fast: 0, twin: 0 },
  ],
  // 방패가 막아 주는 넓이(도, 한쪽), 늦게 대도 봐주는 시간(초)
  tol: { camera: { normal: 31, easy: 50 }, touch: { normal: 34, easy: 62 } },
  grace: { normal: 0.3, easy: 0.7 },
  timing: { small: 0, mid: 0.12, big: 0.28 }, // 설정 '타이밍 보정' — TV 로 비춰 늦게 보이는 만큼 더 봐줌
  perfectSec: { camera: 0.6, touch: 0.42 },   // 닿기 바로 앞에 갖다 대면 '번개 방패' (연료 하나 더)
  tapKeep: { normal: 1.5, easy: 3 },          // 폰: 톡 누른 방패가 남아 있는 시간
  big: { normal: { fall: 3.4, need: 0.55, limit: 2.6 }, easy: { fall: 4.6, need: 0.4, limit: 6 } },
  arriveSec: 7,
};

export const LANES = {
  camera1: [[172, 132, 90, 48, 8]],
  camera2: [[176, 134, 98], [4, 46, 82]],
  touch1: [[180, 135, 90, 45, 0, 315, 270, 225]],
  touch2: [[180, 137, 223], [0, 43, 317]],
};

// 팅! 할 때마다 한 음씩: 반짝반짝 작은 별 (저작권 없는 옛 노래). 막을수록 노래가 이어져요
const N = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99, A: 880 };
export const MELODY = [...'CCGGAAG', ...'FFEEDDC', ...'GGFFEED', ...'GGFFEED', ...'CCGGAAG', ...'FFEEDDC'].map((k) => N[k]);

// 말소리: 파일 이름 → 읽을 글 (assets/voice/<이름>.mp3, 없으면 기기 음성)
export const LINES = {
  practice: '팔을 쭉 뻗어서 방패를 만들어 봐!',
  ready: '두 팔을 엑스자로 모으면 출발!',
  tap: '별똥별이 오는 쪽을 톡 눌러 줘!',
  c3: '셋!', c2: '둘!', c1: '하나!', go: '발사!',
  left: '왼쪽!', right: '오른쪽!', up: '위쪽!', down: '아래쪽!', both: '양쪽이야!',
  big: '큰 별똥별이다! 두 팔을 엑스자로!',
  'big-duo': '큰 별똥별이다! 둘이 같이 엑스자!',
  'big-touch': '큰 별똥별이다! 두 손가락으로 꾹 눌러!',
  hold: '버텨라!', boom: '쾅! 막았다!',
  good1: '좋아!', good2: '잘한다!', perfect: '번개 방패!',
  ouch: '아이쿠!', okay: '괜찮아, 다음 거 막자!', last: '하트가 하나 남았어!',
  ...Object.fromEntries(PLANETS.map((p) => [`arrive-${p.key}`, `${p.name}에 도착! ${p.hello}!`])),
  wave: '친구한테 손을 흔들어 줘!',
  next: '다음 별로 출발!',
  finish: '우주 여행 끝! 정말 멋진 우주 대장이야!',
  fail: '우주선을 고치고 다시 떠나자!',
  come: '화면 안으로 들어와 줘!',
  apart: '옆 사람과 한 걸음 떨어져 줘!',
};
