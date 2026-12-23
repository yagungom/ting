// 말소리 목록을 JSON 으로 뽑기 (목소리 만들 때 씀): node tools/lines.mjs > lines.json
import { LINES } from '../js/levels.js';
console.log(JSON.stringify(LINES, null, 1));
