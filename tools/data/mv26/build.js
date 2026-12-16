// moves.json → data_mv26.js (새 선수 행은 여기서 정해 둔다: 저장 파일이 F.P 번호로 선수를 가리키므로 불러올 때마다 같아야 한다)
global.SKIP_MV26 = 1;
const { C } = require('../../load.js');
const fs = require('fs'); const M = JSON.parse(fs.readFileSync(__dirname + '/moves.json', 'utf8'));
const F = global.FC27, w = C.buildWorld();
const NATC = {}; { const src = fs.readFileSync(__dirname + '/resolve.js', 'utf8'); const m = /const NATC = (\{[\s\S]*?\});/.exec(src); Object.assign(NATC, Function('return ' + m[1])()); }
const nat = n => NATC[n] || (/^[A-Z]{3}$/.test(n) ? n : '');
let seed = 20260901; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TP = {}; F.P.forEach((p, i) => { if (typeof p[13] === 'string' && p[4] >= 0) (TP[p[2]] = TP[p[2]] || []).push(i); }); for (const k in TP) TP[k].sort((a, b) => F.P[a][11] - F.P[b][11]);
const near = (pos, ov) => { const L = TP[pos] || TP.CM; let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (F.P[L[m]][11] < ov) lo = m + 1; else hi = m; } return F.P[L[Math.min(L.length - 1, lo + ri(0, 3))]]; };
const refDay = Math.round((Date.UTC(2026, 7, 1) - Date.UTC(2000, 0, 1)) / 864e5);
const rows = [], place = []; let nid = 990000;
for (const a of M.adds) { const T = w.clubs[a.club]; if (!T || T.parent || !a.age || a.age < 16 || a.age > 40) continue;
  const val = a.val || 0, st = T.str || 60, vo = val ? C.valueOvr(val) - Math.max(0, 23 - a.age) * 1.6 : st - 4 - Math.max(0, 21 - a.age) * 2;
  const ov = Math.round(clamp(vo + (rnd() - .5) * 2.4, Math.max(40, st - 14), st + 5)), tp = near(a.pos, ov), dl = ov - tp[11];
  const stats = tp[13].split('').map(ch => String.fromCharCode(Math.round(clamp(ch.charCodeAt(0) - 32 + dl, 1, 99)) + 32)).join('');
  rows.push([nid++, a.n, a.pos, tp[3], -1, nat(a.nat) || T.nat || 'ENG', rnd() < .78 ? 'R' : 'L', ri(2, 4), ri(1, 4), Math.round(refDay - a.age * 365.25 - ri(30, 330)), 0, ov, val || Math.round(Math.max(25e3, (ov - 50) * 4e4) / 1e3) * 1e3, stats]);
  place.push([a.club, a.loan || 0]); }
const mv = M.moves.map(([fc, to, k, par]) => [fc, to || 0, k, par || 0]);
const head = `// 자동 생성: tools/data/mv26 (parse.py → resolve.js → build.js) — 2025/26 겨울·2026 여름 이적시장 반영 (Transfermarkt·Wikipedia 이적 목록, 사용자 제공 CSV)
// MV26: [FC id, 행선지 구단 ID(0=없음), 종류(t 이적·f 자유·l 임대·x 은퇴·o 게임 밖 구단·fa 무소속), 원소속 ID(임대)]
// NEW26 행은 FC27.P와 같은 형식으로 F.P 끝에 붙는다 (능력치는 같은 포지션 FC27 선수 틀에 시장가치·나이·구단 전력으로 맞춘 추정치). 자리는 [F.P 번호, 구단 ID, 원소속 ID]
`;
fs.writeFileSync(__dirname + '/../../../data_mv26.js', head + `(function(G){const F=G.FC27;if(!F||G.SKIP_MV26)return;F.MV26=${JSON.stringify(mv)};const R=${JSON.stringify(rows)};const P=${JSON.stringify(place)};F.NEW26=[];R.forEach((r,k)=>{const i=F.P.length;F.P.push(r);F.NEW26.push([i,P[k][0],P[k][1]]);});})(typeof window!=='undefined'?window:globalThis);\n`);
console.log(mv.length, rows.length, fs.statSync(__dirname + '/../../../data_mv26.js').size);
process.exit(0);
