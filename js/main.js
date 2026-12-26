// 팅! 우주 방패 — 화면 흐름 (첫 화면 → 누가 → 카메라 준비 → 3·2·1 → 우주 여행 → 결과)
import { Game } from './game.js';
import { Camera } from './camera.js';
import { PLANETS } from './levels.js';
import { unlockAudio, sound } from './audio.js';
import { voice } from './voice.js';
import * as fs from './fullscreen.js';
import { loadArt } from './sprites.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem(`ting.${k}`); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`ting.${k}`, JSON.stringify(v)); } catch { /* 저장 못 해도 놀이는 됨 */ } },
};

const camera = new Camera({ onStatus: setLobby });
const game = new Game($('#game'), { camera, onEvent });
if (/[?&](fake|debug)/.test(location.search)) window.__g = game; // 시험용
game.timing = store.get('timing', 'mid');

let screen = 'title', back = 'title', input = 'camera', last = null, wake = null;
let practice = false; // 하는 법에서 [따라 하기]를 고르면 다음 판을 연습부터
let n = store.get('n', 1), easy = store.get('easy', false);

function show(name) {
  for (const s of $$('.screen')) s.classList.toggle('on', s.id === `scr-${name}`);
  screen = name; document.body.dataset.screen = name;
}
const radio = (row, attr, val) => { for (const b of $$(`${row} .seg-btn`)) b.setAttribute('aria-checked', String(b.dataset[attr] === String(val))); };

addEventListener('pointerdown', () => { unlockAudio(); voice.unlock(); }, { capture: true });
addEventListener('pointerup', () => unlockAudio(), { capture: true }); // 아이폰은 손을 뗄 때 소리가 켜짐

// ───────── 첫 화면 ─────────
function toTitle() {
  camera.stop(); wakeOff(); game.pause(false); game.attract(); show('title');
  const b = store.get('best', null);
  $('#best-line').textContent = b ? `최고 기록: ${b.leg >= 6 ? '우주 한 바퀴' : `${PLANETS[b.leg - 1]?.name || '지구'}까지`} · ${b.blocks}개` : '';
}
$('#btn-cam').addEventListener('click', () => openSetup('camera'));
$('#btn-phone').addEventListener('click', () => openSetup('touch'));
$('#btn-help').addEventListener('click', () => { back = screen; show('help'); });
$('#btn-practice').addEventListener('click', () => { practice = true; show('title'); toast('카메라로 할지 폰으로 할지 고르면 따라 하기부터 시작해요', 4500); });
$('#btn-settings').addEventListener('click', () => { back = screen; renderSettings(); show('settings'); });
for (const b of $$('[data-close]')) b.addEventListener('click', () => show(back));
for (const b of $$('[data-back]')) b.addEventListener('click', () => show('title'));

// ───────── 누가·난이도 ─────────
function openSetup(kind) {
  input = kind;
  $('#one-note').textContent = '사방을 혼자 막아요';
  $('#two-note').textContent = '왼쪽·오른쪽을 나눠 막아요';
  $('#privacy').hidden = kind !== 'camera';
  renderSetup(); show('setup');
}
function renderSetup() { radio('#count-row', 'n', n); radio('#easy-row', 'easy', easy ? 1 : 0); }
for (const b of $$('#count-row .seg-btn')) b.addEventListener('click', () => { n = +b.dataset.n; store.set('n', n); renderSetup(); });
for (const b of $$('#easy-row .seg-btn')) b.addEventListener('click', () => { easy = b.dataset.easy === '1'; store.set('easy', easy); renderSetup(); });
$('#btn-go').addEventListener('click', () => begin(0));

async function begin(leg) {
  if (input === 'touch') { game.setup({ input, n, easy, leg }); play(); return; }
  game.setup({ input, n, easy, leg }); game.idle();
  show('lobby'); setLobby('카메라 켜는 중…');
  try {
    await camera.start();
    if (screen !== 'lobby') return; // 켜지는 동안 뒤로 나감
    game.lobby(); setLobby('');
    voice.say('practice'); setTimeout(() => { if (screen === 'lobby') voice.say('ready'); }, 5000);
    wakeOn();
  } catch (e) {
    console.warn(e);
    if (screen !== 'lobby') return;
    camera.stop();
    const no = e?.name === 'NotAllowedError' || e?.name === 'SecurityError';
    toast(no ? '카메라 사용을 허락해 주세요. 주소창 옆 자물쇠에서 바꿀 수 있어요.' : '카메라를 켤 수 없어요. 폰으로 하기를 눌러 볼까요?', 5000);
    game.attract(); show('setup');
  }
}

// ───────── 카메라 준비 ─────────
function setLobby(t) { $('#lobby-msg').textContent = t || (n === 2 ? '둘이 떨어져 서서 팔을 쭉!' : '팔을 쭉 뻗어 방패를 만들어요'); }
$('#btn-lobby-back').addEventListener('click', () => { camera.stop(); voice.stop(); game.attract(); show('setup'); });
$('#btn-lobby-go').addEventListener('click', () => { if (camera.ready) play(); });
$('#btn-flip').addEventListener('click', () => camera.flip().catch(() => toast('카메라를 바꿀 수 없어요')));

// ───────── 따라 하기 (처음 한 번: 왼쪽 → 오른쪽 → 큰 별똥별) ─────────
// 카메라와 폰은 노는 법이 달라서 따로 기억함
const learned = () => store.get('learned', {});
function play() {
  if (!practice && (game.startLeg > 0 || learned()[input])) { start(); return; }
  practice = false; show('learn'); game.learn(); wakeOn();
}
function learnDone() {
  store.set('learned', { ...learned(), [input]: true });
  game.setup({ input, n, easy, leg: 0 }); start(); // 연습에서 막은 개수는 지우고 새로 시작
}
$('#btn-skip').addEventListener('click', () => { voice.stop(); learnDone(); });

// ───────── 놀기 ─────────
function start() { show('play'); game.countdown(); wakeOn(); if (input === 'touch') voice.say('tap'); }
function pause() { if (screen !== 'play') return; voice.stop(); game.pause(true); show('pause'); }
$('#btn-pause').addEventListener('click', pause);
$('#btn-resume').addEventListener('click', () => { game.pause(false); show('play'); });
$('#btn-finish').addEventListener('click', () => { game.pause(false); const s = game.stats(false); game.idle(); finish(s); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (wake) wakeOn(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') pause(); });

function onEvent(type, data) {
  if (type === 'ready' && screen === 'lobby') play();
  else if (type === 'learned' && screen === 'learn') learnDone();
  else if (type === 'over') finish(data);
}

function finish(s) {
  last = s; wakeOff();
  const best = store.get('best', null);
  const better = s.fromStart && s.blocks > 0 && (!best || s.leg > best.leg || (s.leg === best.leg && s.blocks > best.blocks));
  if (better) store.set('best', { leg: s.leg, blocks: s.blocks });
  $('#r-label').textContent = s.win ? '우주 한 바퀴 성공!' : s.leg ? `${PLANETS[s.leg - 1].name}까지 갔어요` : '달나라로 가는 길이에요';
  $('#r-blocks').textContent = String(s.blocks);
  $('#r-perfect').textContent = `${s.perfects}번`;
  $('#r-combo').textContent = `${s.bestCombo}개`;
  $('#r-k3').textContent = s.duo ? '파랑 · 주황' : '큰 별똥별';
  $('#r-best').textContent = s.duo ? `${s.duo[0]} · ${s.duo[1]}` : `${s.bigs}개`;
  $('#r-msg').textContent = better && best ? '새 기록이에요!' : s.win ? '정말 멋진 우주 대장이에요!' : s.blocks >= 20 ? '방패 솜씨가 대단해요!' : '우주선을 고치고 다시 떠나요!';
  $('#btn-continue').hidden = s.win || s.leg === 0;
  $('#btn-continue').textContent = `${PLANETS[Math.min(5, s.leg)].name} 가는 길부터`;
  show('result');
}
$('#btn-again').addEventListener('click', () => begin(0));
$('#btn-continue').addEventListener('click', () => begin(last.leg));
$('#btn-home').addEventListener('click', toTitle);

// ───────── 설정 ─────────
function renderSettings() {
  $('#set-sound').checked = sound.on; $('#set-music').checked = sound.music; $('#set-voice').checked = voice.on;
  radio('#timing-row', 'v', game.timing);
}
const flag = (k, v) => { try { localStorage.setItem(`ting.${k}`, v ? '1' : '0'); } catch { /* noop */ } };
$('#set-sound').addEventListener('change', (e) => { sound.on = e.target.checked; flag('sound', sound.on); });
$('#set-music').addEventListener('change', (e) => { sound.music = e.target.checked; flag('music', sound.music); });
$('#set-voice').addEventListener('change', (e) => { voice.on = e.target.checked; flag('voice', voice.on); if (!voice.on) voice.stop(); });
for (const b of $$('#timing-row .seg-btn')) b.addEventListener('click', () => { game.timing = b.dataset.v; store.set('timing', game.timing); renderSettings(); });

// ───────── 전체화면·화면 꺼짐 막기·알림 ─────────
const fsBtn = $('[data-fs]');
if (fs.isStandalone()) fsBtn.hidden = true;
fsBtn.addEventListener('click', () => {
  if (fs.supported()) { fs.toggle(); return; }
  const g = fs.guide(); toast(g.steps.length ? `${g.title} ${g.steps.join(' → ')}` : g.note, 7000);
});
async function wakeOn() { try { wake = await navigator.wakeLock?.request('screen'); } catch { wake = null; } }
function wakeOff() { wake?.release().catch(() => {}); wake = null; }
let toastTimer = 0;
function toast(t, ms = 3500) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms); }

toTitle();
loadArt();
