// Road to Legend — v81 선수 성장 (모든 선수 공통, 매달)
// 원칙: 시즌 끝은 기준점일 뿐 — OVR은 시즌 중 매달(1일) 조금씩 움직이고, 시즌이 바뀌는 날 한꺼번에 오르내리지 않는다.
//  · 전성기 구간은 주 포지션에 따라 다르고 선수마다 조금씩 다르다 (pid로 고정된 난수 + 수명 성향 e[10])
//      풀백 24~27 · 윙어/10번 22~26 · 중앙 미드 24~30 · 수비형 미드 25~30 · 스트라이커 25~30 · 센터백 26~31 · 골키퍼 27~33
//  · 전성기 전: 잘하면 크게 오르고, 못해도 조금만 떨어진다 (큰 부상·최악의 활약 제외)
//  · 전성기: 활약만큼 소폭 오르내림
//  · 전성기 뒤: 해마다 떨어지고, 잘해도 하락을 늦추는 정도, 못하면 더 빨리 떨어진다
//  · 나이 대비 상한: 그 나이 역대 상위 5명 수준(SOFT)을 넘으면 압도적 활약이 아니면 거의 오르지 않고, 역대 최고(HARD)는 넘지 못한다
//  · 돌파·슬럼프·급격한 노쇠 같은 변수도 몇 달에 걸쳐 나눠서 온다
// 선수 배열 칸: e[32] 이번 달까지 쌓인 소수점 변화 · e[33] 진행 중인 변수 [종류, 남은 달, 달마다 변화]
(function (G) {
'use strict';
const C = G.TC; if (!C) return;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const R = () => Math.random();
const DEV = C.DEV = {};
// 포지션 → 전성기 그룹
const PG = { GK: 'GK', CB: 'CB', LB: 'FB', RB: 'FB', LWB: 'FB', RWB: 'FB', CDM: 'DM', DM: 'DM', CM: 'CM', CAM: 'AM', AM: 'AM', LM: 'W', RM: 'W', LW: 'W', RW: 'W', W: 'W', CF: 'ST', ST: 'ST', FB: 'FB' };
const PK = { FB: [24, 27], W: [22, 26], AM: [22, 26], CM: [24, 30], DM: [25, 30], ST: [25, 30], CB: [26, 31], GK: [27, 33] };
DEV.PK = PK; DEV.grp = pos => PG[pos] || 'CM';
// 나이 대비 상한 — SOFT: 그 나이 역대 5위 수준, HARD: 역대 최고
const SOFT = { 16: 72, 17: 75, 18: 82, 19: 85, 20: 86, 21: 88, 22: 88, 23: 89, 24: 91, 25: 91, 26: 91, 27: 91, 28: 91, 29: 91, 30: 91, 31: 91, 32: 90, 33: 90, 34: 90, 35: 89, 36: 88, 37: 88, 38: 86, 39: 85, 40: 82 };
const HARD = { 16: 78, 17: 81, 18: 89, 19: 90, 20: 89, 21: 90, 22: 91, 23: 91, 24: 94, 25: 94, 26: 94, 27: 94, 28: 94, 29: 94, 30: 94, 31: 94, 32: 94, 33: 94, 34: 93, 35: 92, 36: 91, 37: 90, 38: 88, 39: 89, 40: 85 };
DEV.soft = a => SOFT[clamp(Math.floor(a), 16, 40)] - (a < 16 ? 4 : 0) - (a > 40 ? 3 : 0);
DEV.hard = a => HARD[clamp(Math.floor(a), 16, 40)] - (a < 16 ? 4 : 0) - (a > 40 ? 3 : 0);
// pid로 고정된 0~1 난수 (선수마다 늘 같은 값)
DEV.h = (s, salt) => { let x = 2166136261 ^ (salt || 0); for (const ch of String(s)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return ((x >>> 0) % 100003) / 100003; };
// 그 선수의 전성기 구간 [시작, 끝]
DEV.peak = (pid, pos, lon) => { const b = PK[DEV.grp(pos)], s = (DEV.h(pid, 7) - .5) * 3, l = clamp(lon || 0, -3, 3);
  return [b[0] + s * .6 + Math.min(0, l) * .3, b[1] + s * .8 + l * .5]; };
// 1년 기대 변화량. perf: 평점이 나이 기대치보다 얼마나 좋은가 (-0.8~1) · play: 출전 비율 (0~1.15)
DEV.annual = function (age, pk, o, pot, perf, play) {
  let g;
  if (age < pk[0]) { // 전성기 전 — 잘하면 크게, 못해도 조금만
    const yrs = pk[0] - age, room = Math.max(0, (pot || o) - o);
    g = Math.min(room, 6) * (.18 + (age <= 20 ? .08 : 0)) * (.55 + .6 * play) + .3 + Math.min(yrs, 4) * .15 * play;
    if (perf > 0) g += perf * play * (age <= 21 ? 5 : 3.6);
    else g += perf * (perf < -.55 ? 2.2 : .9); // 최악이 아니면 거의 안 떨어진다
    if (play < .15 && age >= 20) g -= .6;
  } else if (age <= pk[1]) { // 전성기
    g = perf * play * 2.2 + (pot > o ? Math.min(pot - o, 4) * .3 : 0) - (play < .2 ? .5 : 0);
    if (perf < 0) g += perf * .8;
  } else { // 전성기 뒤 — 해마다 내려간다. 잘하면 늦추고(순증가 최대 +0.3), 못하면 더 빨리
    const yrs = age - pk[1], dec = .45 + yrs * .75;
    g = -dec + (perf > 0 ? Math.min(dec + .3, perf * play * 2.4) : perf * 1.8) - (play < .2 ? .6 : 0);
  }
  return g;
};
// 이번 시즌 출전 기록 모으기 (리그·컵·대륙 대회) — pid → [경기, 출전 분, 평점합]
DEV.liveAgg = function (w) {
  const m = new Map(); if (!w.cal || !w.cal.h) return m;
  const add = agg => { for (const pid in agg || {}) { const a = agg[pid], r = m.get(pid) || [0, 0, 0]; r[0] += a[1] || 0; r[1] += a[3] || 0; r[2] += (a[8] || 0) / 10; m.set(pid, r); } };
  for (const lid in w.cal.lg || {}) add((w.cal.h[w.cal.lg[lid].k] || {}).agg);
  for (const k in w.cal.cup || {}) add((w.cal.h[k] || {}).agg);
  for (const k in w.cal.cont || {}) add((w.cal.h[k] || {}).agg);
  return m;
};
const ageAdj = a => a <= 18 ? -.35 : a <= 20 ? -.22 : a <= 22 ? -.1 : 0; // 어린 선수는 같은 평점도 더 높게 친다
// 한 선수의 이번 달 변화 (OVR 칸만 바꾼다)
DEV.step = function (e, c, ag, gp, frac) {
  const pid = String(e[0]); if (pid === 'ME') return 0;
  if (e[34] > 0 && !e[14]) { e[2] = Math.min(DEV.hard((e[3] || 25) + frac), e[2] + 1); e[34]--; } // 부상 후 감각 회복 (한 달에 1)
  const age = (e[3] || 25) + frac; let o = e[2], pot = e[4] || o;
  const pk = DEV.peak(pid, e[1], e[10]);
  // 활약: 이번 시즌 기록이 쌓일수록 그쪽을, 시즌 초에는 지난 시즌 기록(e[11] 경기, e[12] 평점×100)을
  const cur = ag.get(pid), lastA = e[11] == null ? 20 : e[11], lastR = e[12] ? e[12] / 100 : 6.9;
  const ca = cur ? cur[0] : 0, cr = cur && ca ? cur[2] / ca : 6.9, cmin = cur ? cur[1] : 0;
  const k = clamp(ca / 10, 0, 1);
  const lastPerf = lastA >= 6 ? clamp(lastR - 6.95 - ageAdj(age), -.8, 1) : 0, curPerf = ca >= 3 ? clamp(cr - 6.95 - ageAdj(age), -.8, 1) : 0;
  const perf = lastPerf * (1 - k) + curPerf * k;
  const lastPlay = clamp(lastA / 30, 0, 1.15), curPlay = gp > 2 ? clamp(cmin / (gp * 90), 0, 1.15) : lastPlay;
  const play = lastPlay * (1 - clamp(gp / 8, 0, 1)) + curPlay * clamp(gp / 8, 0, 1);
  let d = DEV.annual(age, pk, o, pot, perf, play) / 12 * (.6 + R() * .8);
  // 나이 대비 상한
  const sf = DEV.soft(age), hd = DEV.hard(age);
  if (d > 0 && o >= sf) d *= perf > .75 && play > .6 ? .5 : .12;
  if (o > sf + 1 && !(perf > .6 && play > .5) && R() < .25) d -= .5; // 증명하지 못한 '나이 대비 너무 높은' 선수는 천천히 내려온다
  // 진행 중인 변수 (돌파·슬럼프·노쇠): 몇 달에 걸쳐 1씩
  const ev = e[33];
  if (ev && ev[1] > 0) { d += ev[2]; ev[1]--; if (ev[1] <= 0) e[33] = 0; }
  else if (gp > 0) { const r = R(); // 1년 확률을 12로 나눠 매달
    if (age >= 18 && age <= 25 && r < (age <= 22 && pot >= o + 6 ? .09 : .055) / 12) { e[33] = [1, 3 + Math.floor(R() * 3), 1]; e[16] = 1; e[4] = pot = Math.max(pot, o + 3); }
    else if (age >= 24 && age <= 31 && r < .2 / 12 && r >= .1 / 12) { e[33] = [3, 2 + Math.floor(R() * 2), -1]; e[16] = 3; }
    else if (age >= 24 && age <= 27 && r < .03 / 12) { e[33] = [4, 2 + Math.floor(R() * 3), 1]; e[16] = 4; e[4] = pot = Math.max(pot, o + 2); }
    else if (age >= 30 && r > 1 - .1 / 12) { e[33] = [5, 2 + Math.floor(R() * 2), -1]; e[16] = 5; } }
  // 소수점은 쌓아 두었다가 1이 넘으면 반영
  let acc = (e[32] || 0) + d, st = acc >= 1 ? Math.floor(acc) : acc <= -1 ? Math.ceil(acc) : 0;
  if (st) { acc -= st; const o1 = clamp(o + st, 35, hd); e[2] = o1; if ((e[4] || 0) < o1) e[4] = o1;
    if (C._devEv && Math.abs(o1 - (e._o0 || o)) >= 3) { /* 뉴스는 시즌 단위로만 */ } }
  else if (o > hd) e[2] = hd;
  e[32] = Math.round(acc * 100) / 100;
  // 잠재력: 전성기 전에 꾸준히 잘하면 조금씩 오르고, 못 뛰면 조금씩 깎인다 (보이지 않는 값)
  if (age < pk[0] + 1) { const dp = (perf > .1 ? perf * play * .5 : 0) - (play < .2 && age >= 20 ? .12 : 0) - (pot - e[2] >= 8 && age >= 21 ? .08 : 0) + (R() - .55) * .15;
    e[4] = clamp(Math.round(((e[4] || e[2]) + dp) * 10) / 10, e[2], Math.max(e[2], 97)); }
  else if ((e[4] || 0) > e[2] && R() < .15) e[4] = Math.max(e[2], Math.round((e[4] - 1) * 10) / 10);
  return st;
};
// v81: 유리몸(부상이 잦은 체질) — 선수마다 고정. 약 8%
DEV.glass = e => DEV.h(String(e[0]), 11) < .08;
// 매달 1일 — 세계의 모든 선수 (내 선수는 perf.js PV.monthly와 시즌 성장 분할이 맡는다)
DEV.monthly = function (S, d) {
  const w = S.w; if (!w || !w.cal || !w.cal.started) return;
  const [y, m] = C.ymd(d), frac = ((m + 12 - 8) % 12) / 12; // 8월 시작 시즌 기준 경과
  const ag = DEV.liveAgg(w); try { Object.defineProperty(w, '_lagg', { value: ag, writable: true, enumerable: false, configurable: true }); } catch (e) { }
  const gpOf = c => { const L = c.lg && w.cal.lg[c.lg]; return L ? L.ri || 0 : 0; };
  let n = 0;
  for (const id in w.clubs) { const c = w.clubs[id]; if (c.lite || !c.sq) continue; const gp = gpOf(c);
    for (const e of c.sq) { if (e[7] && false) continue; n += DEV.step(e, c, ag, gp, frac) ? 1 : 0; }
    c.str = C.xiStrength ? C.xiStrength(c.sq) : c.str; }
  for (const e of w.fa || []) DEV.step(e, null, ag, 0, frac); // 무소속: 못 뛰니 전성기 전에도 잘 안 오르고, 노장은 떨어진다
  if (C.normStep) try { C.normStep(w, .25); } catch (e) { console.error(e); }
  if (C.topCap) try { C.topCap(w); } catch (e) { console.error(e); }
  w.devM = { d, n };
};
// v81: 몸값 계산에 쓰는 활약 — 지난 시즌 기록(e[11]·e[12])과 이번 시즌 기록을 경기 수만큼 섞는다 (시즌이 끝나는 날 몸값이 튀지 않게)
C.perfBlend = function (w, e) {
  const prev = e[11] ? { rt: (e[12] || 660) / 100, apps: e[11], of: 38 } : null;
  let ag = w._lagg; if (!(ag instanceof Map)) { ag = DEV.liveAgg(w); try { Object.defineProperty(w, '_lagg', { value: ag, writable: true, enumerable: false, configurable: true }); } catch (x) { } }
  const c = ag.get(String(e[0])); if (!c || !c[0]) return prev;
  const lp = { rt: c[2] / c[0], apps: c[0] }; if (!prev) return { rt: lp.rt, apps: lp.apps * 2, of: 38 };
  const wcur = Math.min(lp.apps, 12), wprev = Math.max(0, 12 - lp.apps);
  return { rt: (lp.rt * wcur + prev.rt * wprev) / (wcur + wprev), apps: Math.max(lp.apps * 1.6, prev.apps * .6), of: 38 };
};
// 내 선수: 전성기 구간 (포지션 기준 + 개인 성향 h.peak)
DEV.mePeak = S => { const p = S.p, h = p.hid || {}; const pk = DEV.peak(p.name || 'ME', p.pos, (1 - (h.lon || 1)) * 3); if (h.peak) { const sh = (h.peak - 27.5) * .4; pk[0] += sh; pk[1] += sh; } return pk; };
})(window);
