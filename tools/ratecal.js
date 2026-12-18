// 평점 보정값(REV) 측정 — 역할·OVR마다 가상 선수를 만들어 90분 경기를 여러 번 돌리고, 내 선수 경기력 점수(C.rateEv)의 평균·편차를 잰다
// 사용: node tools/ratecal.js [경기 수=1500]  → season.js의 REV 표에 넣을 값을 출력
const { C } = require('./load.js');
const N = +(process.argv[2] || 1500), POS = { GK: 'GK', CB: 'CB', FB: 'RB', DM: 'CDM', CM: 'CM', AM: 'CAM', W: 'RW', ST: 'ST' }, LV = [62, 70, 78, 86];
const mk = (pos, o) => { const p = C.newPlayer({ pos, name: 'T', nat: 'ENG', num: 9, foot: 'R', height: pos === 'GK' ? 190 : pos === 'CB' ? 187 : 180, year: 2026 }); p.traits = [];
  for (let i = 0; i < 40; i++) { const d = o - C.ovrOf(p); if (Math.abs(d) < .3) break; for (const k in p.a) p.a[k] = Math.max(8, Math.min(99, p.a[k] + d * .9)); } return p; };
const out = {};
for (const [role, pos] of Object.entries(POS)) { const pts = [];
  for (const o of LV) { let s = 0, s2 = 0; for (let r = 0; r < 6; r++) { const p = mk(pos, o);
      for (let i = 0; i < N / 6; i++) { const [lt, lo] = C.lambdas(o, o, i % 2 ? 1 : -1); const st = C.playerMatch(p, { lamT: lt, lamO: lo, minutes: 90, start: true, sT: o, sO: o }).st; if (st.min < 90) continue; const v = C.rateEv(role, st); s += v; s2 += v * v; pts.push([C.ovrOf(p), v]); } } }
  const n = pts.length, mx = pts.reduce((a, x) => a + x[0], 0) / n, my = pts.reduce((a, x) => a + x[1], 0) / n;
  const b = pts.reduce((a, x) => a + (x[0] - mx) * (x[1] - my), 0) / pts.reduce((a, x) => a + (x[0] - mx) ** 2, 0), a0 = my + b * (75 - mx);
  const sd = Math.sqrt(pts.reduce((a, x) => a + (x[1] - (a0 + b * (x[0] - 75))) ** 2, 0) / n);
  out[role] = [+a0.toFixed(3), +b.toFixed(4), +sd.toFixed(3)]; console.error(role, out[role]); }
console.log(JSON.stringify(out).replace(/"/g, '').replace(/,(?=[A-Z])/g, ', '));
