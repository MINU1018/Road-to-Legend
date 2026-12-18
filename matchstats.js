// Road to Legend — 경기 세부 통계 엔진 (FotMob 스타일)
// 저장하지 않는다: 경기 키로 시드를 고정해 언제 열어도 같은 값이 나온다.
// 원칙: 이미 기록된 사실(골·도움·카드·교체 시간·평점)은 그대로 두고, 그 사실과 어긋나지 않게 나머지를 만든다.
//  - 골 이벤트 = 결과가 '골'인 슈팅 (득점자·시간 동일), 도움 = 그 슈팅의 키 패스
//  - 팀 합계 = 선수 합계, 유효 슈팅 ≥ 골, 골키퍼 선방 = 상대 유효 슈팅 − 실점, 차단 = 상대의 막힌 슛
//  - 전반/후반은 이벤트 시간으로 나누고, 나머지 누적 기록은 시간 비율로 나눈다
(function (G) {
'use strict';
const C = G.TC;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ROLEOF = pos => (C.ROLE && C.ROLE[pos]) || 'CM';
const ATK = new Set(['ST', 'W', 'AM']);
// FC27 능력치 (stats 순서)
const SI = { pace: 0, accel: 1, fin: 2, shotPow: 3, longSh: 4, posi: 5, fk: 12, curve: 13, vision: 8, cross: 9, longPass: 10, shortPass: 11, drib: 14, ctrl: 15, agil: 16, react: 18, mark: 19, intc: 20, slide: 21, stand: 22, head: 23, jump: 24, stam: 25, str: 26, aggr: 27, gkDiv: 28, gkHand: 29, gkKick: 30, gkRef: 31, gkPos: 32 };
const DEF_ATTR = { GK: [48, 62], CB: [64, 70], FB: [77, 76], DM: [66, 78], CM: [70, 78], AM: [76, 72], W: [83, 74], ST: [79, 72] }; // [속도, 체력]
function attrOf(id, role) {
  const F = G.FC27; let a = null;
  if (/^\d+$/.test(String(id)) && F && F.P[+id]) {
    const p = F.P[+id], s = p[13] || '';
    const v = k => { const c = s.charCodeAt(SI[k]); return c ? c - 32 : 60; };
    a = { pace: v('pace'), accel: v('accel'), stam: v('stam'), fin: v('fin'), head: v('head'), cross: v('cross'), pass: (v('shortPass') + v('vision')) / 2, longPass: v('longPass'), drib: v('drib'), tack: (v('stand') + v('slide')) / 2, intc: v('intc'), str: v('str'), jump: v('jump'), aggr: v('aggr'), gk: (v('gkDiv') + v('gkRef') + v('gkPos')) / 3, lsh: (v('longSh') + v('shotPow')) / 2, fk: v('fk') * .7 + v('curve') * .3, foot: p[6] === 'L' ? 'L' : 'R', weak: p[7] || 3 };
  } else {
    const r = C.seeded('pa|' + id), d = DEF_ATTR[role] || [70, 72], n = () => (r() + r() + r() - 1.5) * 8;
    a = { fk: ({ AM: 68, W: 66, CM: 64, FB: 60, ST: 60, DM: 60 }[role] || 52) + n(), pace: clamp(d[0] + n(), 40, 95), accel: clamp(d[0] + n(), 40, 95), stam: clamp(d[1] + n(), 45, 95), fin: 60 + n(), head: 60 + n(), cross: 60 + n(), pass: 65 + n(), longPass: 62 + n(), drib: 62 + n(), tack: 60 + n(), intc: 60 + n(), str: 66 + n(), jump: 66 + n(), aggr: 62 + n(), gk: role === 'GK' ? 70 + n() : 15, foot: r() < .22 ? 'L' : 'R', weak: 2 + ((r() * 3) | 0) };
  }
  return a;
}
// v54 기대 득점 모델 (로지스틱): z = b0 + b1·골문 각도 + b2·거리 + 압박·부위·상황 보정, xG = 1/(1+e^-z)
// 골문 각도 = 두 골대가 슈팅 지점에서 이루는 사잇각. 같은 위치·같은 조건이면 같은 값
C.XG = (function () {
  const ang = (dx, dy) => { let t = Math.atan2(7.32 * dx, dx * dx + dy * dy - 13.3956); if (t < 0) t += Math.PI; return t; };
  const B = { b0: -1.65, ang: 1.5, dist: -.095, pr: -1.0, head: -.85, weak: -.2, counter: .25, one: 1.0, fk: .2 };
  const z = q => B.b0 + B.ang * ang(q.dx, q.dy) + B.dist * Math.hypot(q.dx, q.dy) + B.pr * ((q.pr == null ? .45 : q.pr) - .45) + (q.head ? B.head : 0) + (q.weak ? B.weak : 0) + (q.sit === '역습' ? B.counter : 0) + (q.one ? B.one : 0) + (q.fk ? B.fk : 0);
  const sig = x => 1 / (1 + Math.exp(-x)), lgt = p => Math.log(p / (1 - p));
  const calc = q => clamp(sig(z(q)), .005, .97);
  // 골문 안 위치 점수: 골대 가까이·구석일수록 높다 (가운데는 골키퍼 정면)
  const place = (gy, gz) => clamp(.75 * Math.pow(Math.min(1, Math.abs(gy) / 3.66), 1.3) + .35 * Math.pow(Math.abs(2 * clamp(gz / 2.44, 0, 1) - 1), 2), 0, 1);
  const xgot = (xg, gy, gz) => clamp(sig(lgt(clamp(xg, .005, .97)) - .6 + 3.2 * place(gy, gz)), .01, .99);
  // 위치·부위가 정해진 슈팅에서 기록된 xG가 나오려면 어느 정도 압박이었는지 (나머지 차이는 압박으로 본다)
  const prFor = sh => { const base = { dx: sh.dx, dy: sh.dy, head: sh.type === '헤더', sit: sh.sit, one: sh.one, fk: sh.fk, weak: sh.weak, pr: .45 }; return .45 + (lgt(clamp(sh.xg, .01, .97)) - z(base)) / B.pr; };
  // 기록된 xG에 맞는 위치 (season.js 내 슈팅 기록용): 좌우를 먼저 정하고 거리를 맞춘다
  const spotFor = (xg, o, rnd) => {
    const head = !!o.head, out = !!o.out, lo = head ? 3 : out ? 17 : 2.5, hi = head ? 12.5 : out ? 33 : 16.4;
    for (let t = 0; t < 6; t++) {
      const dy = (rnd() * 2 - 1) * (head ? 6 : out ? 18 : 12) * (1 - t * .15);
      const f = dx => calc({ dx, dy, head, pr: .45 });
      if (f(lo) < xg) { if (t < 5) continue; return [lo, dy * .3]; }
      if (f(hi) > xg) return [hi, dy];
      let a = lo, b = hi; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (f(m) > xg) a = m; else b = m; }
      return [(a + b) / 2, dy];
    }
    return [lo, 0];
  };
  return { ang, calc, xgot, place, prFor, spotFor, z, B, PEN: .79 };
})();
C.MS = C.MS || {};
const cache = new Map();
// o: { key, sa, sb, ga, gb, d: {ev, ln}, posOf(id, side, idx, start) }
// 경기 고유 키: 어디서 열든(리그 화면·뉴스·선수 기록·상대 전적) 같은 경기는 같은 통계가 나오도록 경기 내용으로 만든다
C.MS.keyOf = o => { const d = o.d || {}; const ev = (d.ev || []).map(e => e.k + e.m + '.' + e.s + '.' + e.p).join(','); const ln = d.ln ? d.ln.map(l => l.slice(0, 4).map(x => x.id).join('.')).join('/') : ''; return `${o.a}|${o.b}|${o.ga}-${o.gb}|${ev}|${ln}`; };
// 팀 전력: 선발 선수의 FC27 기본 능력치 평균 (시간이 지나도 바뀌지 않는 값)
C.MS.strOf = (d, s) => { const F = G.FC27, xs = ((d.ln && d.ln[s]) || []).filter(x => x.start).map(x => /^\d+$/.test(String(x.id)) && F && F.P[+x.id] ? F.P[+x.id][11] : 64); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 66; };
C.MS.gen = function (o) {
  if (o.d && o.d.ln && o.d.ln.length === 2 && o.d.ln[0].length) o = Object.assign({}, o, { key: C.MS.keyOf(o), sa: C.MS.strOf(o.d, 0), sb: C.MS.strOf(o.d, 1) });
  if (o.mine === undefined) { let mn = null; try { mn = C.MS.mineOf ? C.MS.mineOf(o) : null; } catch (e) { mn = null; } o = Object.assign({}, o, { mine: mn }); }
  const ck = o.key + '|' + o.ga + '|' + o.gb + (o.mine ? '|me' + (o.mine.st ? o.mine.st.min : 'l') : '');
  if (cache.has(ck)) return cache.get(ck);
  const res = build(o);
  if (o.nc) return res;
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  cache.set(ck, res);
  return res;
};
// 기본 배치 (선발 순서: GK, 수비 4, 미드 3, 공격 3) — 포지션 정보가 없을 때
const ORDER_POS = ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'ST', 'RW'];
function build(o) {
  const r = C.seeded('ms|' + o.key);
  const g = () => { const u = r() || 1e-9, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const U = (a, b) => a + (b - a) * r();
  const poi = l => { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; };
  const pick = (list, wf) => { let t = 0; const ws = list.map(x => { const v = Math.max(0, wf(x)); t += v; return v; }); if (!list.length) return null; if (t <= 0) return list[(r() * list.length) | 0]; let q = r() * t; for (let i = 0; i < list.length; i++) { q -= ws[i]; if (q <= 0) return list[i]; } return list[list.length - 1]; };
  const multi = (n, ws) => { const out = ws.map(() => 0), t = ws.reduce((a, x) => a + x, 0); if (!t || n <= 0) return out; for (let k = 0; k < n; k++) { let q = r() * t; for (let i = 0; i < ws.length; i++) { q -= ws[i]; if (q <= 0) { out[i]++; break; } } } return out; };
  const d = o.d || { ev: [], ln: null }, sa = o.sa || 72, sb = o.sb || 72, S = [sa, sb], GL = [o.ga, o.gb];
  const ts = C.MD.teamStats(o.key, sa, sb, o.ga, o.gb);
  // ---- 선수 ----
  const PL = [[], []];
  if (d.ln && d.ln.length === 2) d.ln.forEach((list, s) => {
    let si = 0;
    list.forEach(x => {
      const idx = x.start ? si++ : -1;
      let pos = x.sp || (o.posOf && o.posOf(x.id, s, idx, x.start)) || (x.start ? ORDER_POS[Math.min(idx, 10)] : 'CM'); // 포메이션 자리가 기록돼 있으면 그 자리
      const role = ROLEOF(pos);
      const on = x.on || 0, off = x.off == null ? 90 : x.off, min = Math.max(1, off - on);
      PL[s].push({ id: x.id, s, pos, role, sl: x.sl, on, off, min, start: !!x.start, rt: x.rt || 6.9, A: attrOf(x.id, role), st: {} });
    });
  });
  const has = PL[0].length && PL[1].length;
  const onAt = (s, m) => PL[s].filter(p => p.on <= m && (p.off >= m || p.off >= 90));
  const gkAt = (s, m) => onAt(s, m).find(p => p.role === 'GK') || PL[s].find(p => p.role === 'GK') || null;
  const perf = p => Math.exp((p.rt - 6.9) * .45);
  const half = m => m <= 45 ? 0 : 1;
  // ---- 점유율 (전·후반) ----
  const p1 = clamp(Math.round(ts.pos[0] + g() * 4), 22, 78), p2 = clamp(2 * ts.pos[0] - p1, 22, 78);
  const POS = [[p1, 100 - p1], [p2, 100 - p2]];
  // 퇴장 (v44): 10명이 된 뒤로는 점유가 상대 쪽으로 기운다 (그 반의 남은 시간만큼)
  { const red = [99, 99]; for (const e of (o.d && o.d.ev) || []) if (e.k === 'r' || e.k === '2') red[e.s] = Math.min(red[e.s], e.m);
    for (let hf = 0; hf < 2; hf++) for (let s = 0; s < 2; s++) { if (red[s] >= 90) continue; const h0 = hf * 45, fr = clamp((h0 + 45 - Math.max(h0, red[s])) / 45, 0, 1); if (!fr) continue; const dv = Math.round(10 * fr); POS[hf][s] = clamp(POS[hf][s] - dv, 20, 80); POS[hf][1 - s] = 100 - POS[hf][s]; } }
  // ---- 슈팅 ----
  const shots = [];
  const SW = { ST: 1, W: .62, AM: .58, CM: .3, DM: .14, FB: .13, CB: .2, GK: 0 };
  const AWT = { AM: 1, W: .9, CM: .62, FB: .5, ST: .42, DM: .3, CB: .12, GK: .02 };
  const taker = [0, 1].map(s => { const c = PL[s].filter(p => p.start && p.role !== 'GK'); return c.sort((a, b) => (b.A.cross + (b.role === 'AM' || b.role === 'W' ? 8 : 0)) - (a.A.cross + (a.role === 'AM' || a.role === 'W' ? 8 : 0)))[0] || null; });
  // v54: 슈팅 위치를 먼저 정하고 xG는 위치(거리·골문 각도)·부위·상황·압박으로 계산한다 (C.XG). 골이 된 슈팅은 xG에 비례해 위치를 고른다
  const spotOf = (role, head, inBox, side) => {
    if (head) return [clamp(4 + 8 * Math.pow(r(), .85), 3, 12.5), clamp(g() * 3.4 + side * U(0, 2.5), -9, 9)];
    if (inBox) { const dx = clamp(3.5 + 13 * Math.pow(r(), .7), 2.5, 16.4), mY = Math.min(19.5, 4 + dx * 1.05); return [dx, clamp(g() * mY * .36 + side * U(0, mY * .45), -mY, mY)]; }
    return [clamp(17 + 15 * Math.pow(r(), 1.35), 17, 34), clamp(g() * 9.5 + side * U(0, 7), -26, 26)];
  };
  function placeOn(sh, kind) { // 골문 안 도착 위치 (gy: 골문 중앙에서 좌우 m, gz: 높이 m) → xGOT
    let best = null, bv = -1;
    for (let t = 0; t < 30; t++) {
      const gy = (r() * 2 - 1) * 3.5, gz = .08 + 2.28 * Math.pow(r(), 1.35), xo = C.XG.xgot(sh.xg, gy, gz);
      const w = kind === 'goal' ? xo : Math.pow(1 - xo, 1.6);
      if (r() < w) { best = [gy, gz, xo]; break; } if (w > bv) { bv = w; best = [gy, gz, xo]; }
    }
    sh.gy = Math.round(best[0] * 100) / 100; sh.gz = Math.round(best[1] * 100) / 100; sh.xgot = Math.round(best[2] * 100) / 100 || .01;
  }
  function placeOff(sh) { // 빗나감: 골대 옆이나 위 / 골대: 프레임 / 막힘: 슈팅 지점 앞에서 막힘
    if (sh.res === '골대') { if (r() < .7) { sh.gy = (r() < .5 ? -1 : 1) * 3.66; sh.gz = U(.2, 2.3); } else { sh.gy = U(-3.4, 3.4); sh.gz = 2.44; } }
    else if (sh.res === '막힘') { sh.bd = Math.round(Math.min(sh.dx * .6, U(1.2, 6)) * 10) / 10; sh.gy = Math.round(U(-3, 3) * 100) / 100; }
    else if (r() < .55) { sh.gy = (r() < .5 ? -1 : 1) * U(3.9, 3.66 + 2.8 + sh.dx * .05); sh.gz = U(.05, 2.2); }
    else { sh.gy = U(-4.5, 4.5); sh.gz = U(2.6, 3.6 + sh.dx * .03); }
    if (sh.gy != null) sh.gy = Math.round(sh.gy * 100) / 100; if (sh.gz != null) sh.gz = Math.round(sh.gz * 100) / 100;
  }
  function mkShot(s, m, p, kind, assist) {
    // kind: 'goal' | 'pen' | 'saved' | 'off' | 'block'
    const role = p ? p.role : 'ST', A = p ? p.A : attrOf('x', 'ST');
    const sh = { s, m, p: p ? p.id : null, res: kind === 'goal' || kind === 'pen' ? '골' : kind === 'saved' ? '선방' : kind === 'block' ? '막힘' : '빗나감' };
    sh.as = assist !== undefined ? assist : null;
    if (kind === 'pen') { sh.sit = '페널티킥'; sh.type = A.foot === 'L' ? '왼발' : '오른발'; sh.inBox = 1; sh.xg = C.XG.PEN; sh.dx = 11; sh.dy = 0; sh.big = 1; sh.pr = 0; placeOn(sh, 'goal'); return sh; }
    const goal = kind === 'goal';
    const setP = r() < ({ CB: .62, DM: .32, FB: .26, ST: .22 }[role] || .18);
    sh.sit = setP ? (r() < .62 ? '코너킥' : '세트피스') : r() < .14 ? '역습' : '일반 플레이';
    const hdrP = setP ? ({ CB: .7, ST: .4, DM: .36 }[role] || .24) : ({ ST: .14, CB: .45, FB: .08 }[role] || .06);
    const head = r() < hdrP * (A.head > 75 ? 1.2 : 1);
    const weak = !head && r() >= .8 - (A.weak - 3) * .04;
    sh.type = head ? '헤더' : ((A.foot === 'L') !== weak ? '왼발' : '오른발');
    // 박스 밖 비율 (실제 리그 수준): 골은 전체의 12~15% — 스트라이커 8~10%, 윙어·공격형 미드 18~22%, 중앙 미드 25% 안팎. 중거리 능력이 좋을수록 더
    const lsh = A.lsh || 65, lb = clamp((lsh - 70) * .006, -.06, .1);
    const outP = head ? 0 : goal ? clamp(({ ST: .08, W: .16, AM: .2, CM: .22, DM: .24, FB: .13, CB: .05 }[role] || .12) + lb, .02, .38)
      : clamp(({ ST: .3, W: .48, AM: .55, CM: .6, DM: .66, FB: .55, CB: .22 }[role] || .45) + lb * 1.5, .1, .8);
    sh.inBox = r() < 1 - outP ? 1 : 0;
    const fk = sh.sit === '세트피스' && !sh.inBox && !head && r() < .55; // 직접 프리킥
    const side = (p && (p.pos[0] === 'L' ? -1 : p.pos[0] === 'R' ? 1 : 0)) || 0;
    let best = null, bw = -1;
    for (let t = 0; t < (goal ? 60 : 12); t++) {
      const [dx, dy] = spotOf(role, head, sh.inBox, side);
      const one = sh.inBox && !head && !setP && dx < 15 && r() < (sh.sit === '역습' ? .3 : .085) ? 1 : 0;
      const pr = one ? U(.02, .22) : clamp(.45 + g() * .2 + (dx < 7 ? .12 : 0) - (fk ? .3 : 0), .05, .95);
      const q = { dx, dy, head, weak, one, pr, sit: sh.sit, fk };
      const xg = C.XG.calc(q), w = goal ? Math.min(1, xg / .7) : 1 - xg * .8;
      if (r() < w) { best = [q, xg]; break; } if (w > bw) { bw = w; best = [q, xg]; }
    }
    const [q, xg] = best;
    sh.dx = Math.round(q.dx * 10) / 10; sh.dy = Math.round(q.dy * 10) / 10; sh.pr = Math.round(q.pr * 100) / 100; if (q.one) sh.one = 1; if (fk) sh.fk = 1; if (weak) sh.weak = 1;
    sh.xg = Math.max(.01, Math.round(xg * 100) / 100); sh.big = sh.xg >= .3 || q.one ? 1 : 0;
    if (kind === 'off' && r() < .08) sh.res = '골대';
    if (goal || kind === 'saved') placeOn(sh, goal ? 'goal' : 'saved'); else placeOff(sh);
    return sh;
  }
  // 내 경기 기록의 슈팅 (season.js: x 0~100 가로, y 골라인에서 거리) → 경기 상세 슈팅
  function recShot(s, m, p, rs, kind) {
    const A = p ? p.A : attrOf('x', 'ST'), pen = rs.t === 'P';
    const sh = { s, m, p: p ? p.id : null, res: kind === 'goal' ? '골' : kind === 'saved' ? '선방' : kind === 'block' ? '막힘' : '빗나감', as: null, rec: 1 };
    sh.type = pen ? (A.foot === 'L' ? '왼발' : '오른발') : rs.t === 'H' ? '헤더' : rs.t === 'L' ? '왼발' : '오른발';
    sh.sit = pen ? '페널티킥' : rs.t === 'F' && rs.ob !== 0 && (rs.y || 0) >= 17 ? '세트피스' : r() < .12 ? '역습' : '일반 플레이';
    sh.dx = pen ? 11 : Math.round(clamp(rs.y || 12, 1.5, rs.t === 'H' ? 12.5 : 40) * 10) / 10; // v76: 헤더는 12.5m 안에서
    sh.dy = pen ? 0 : Math.round(clamp(((rs.x == null ? 50 : rs.x) - 50) * .68, -30, 30) * 10) / 10;
    sh.inBox = sh.dx <= 16.5 && Math.abs(sh.dy) <= 20.16 ? 1 : 0; sh.xg = Math.max(.01, Math.round((rs.xg || .05) * 100) / 100); sh.big = sh.xg >= .3 || rs.big ? 1 : 0;
    if (!pen && rs.big && rs.t !== 'H' && sh.dx < 15) sh.one = 1; if (sh.sit === '세트피스') sh.fk = 1;
    sh.pr = pen ? 0 : Math.round(clamp(C.XG.prFor(sh), .02, .98) * 100) / 100;
    if (kind === 'off' && r() < .08) sh.res = '골대';
    if (kind === 'goal' || kind === 'saved') placeOn(sh, kind); else placeOff(sh);
    return sh;
  }
  // 직접 프리킥 골로 바꾸기: 박스 밖 18~30m, 벽을 넘겨 구석으로
  function fkShot(sh, p) {
    sh.sit = '세트피스'; sh.fk = 1; sh.inBox = 0; sh.one = 0; sh.as = null; const A = p.A; sh.type = A.foot === 'L' ? '왼발' : '오른발'; delete sh.weak;
    sh.dx = Math.round(U(18, 29) * 10) / 10; sh.dy = Math.round(clamp(g() * 7, -15, 15) * 10) / 10; sh.pr = Math.round(U(.05, .2) * 100) / 100;
    sh.xg = Math.max(.02, Math.round(C.XG.calc({ dx: sh.dx, dy: sh.dy, pr: sh.pr, fk: 1, sit: sh.sit }) * 100) / 100); sh.big = 0;
    let bb = null; for (let t = 0; t < 30; t++) { const gy = (r() < .5 ? -1 : 1) * U(1.8, 3.55), gz = r() < .65 ? U(1.5, 2.38) : U(.1, .7), xo = C.XG.xgot(sh.xg, gy, gz); if (!bb || xo > bb[2]) bb = [gy, gz, xo]; if (r() < xo) { bb = [gy, gz, xo]; break; } }
    sh.gy = Math.round(bb[0] * 100) / 100; sh.gz = Math.round(bb[1] * 100) / 100; sh.xgot = Math.round(bb[2] * 100) / 100;
  }
  // 푸스카스상 후보 골: 기록된 거리·종류로 슈팅 정보를 맞춘다
  function specShot(sh, sp) {
    sh.dx = sp.dx; sh.dy = sp.dy; sh.inBox = sp.dx < 16.5 && Math.abs(sp.dy) < 20.16 ? 1 : 0; sh.pk = sp.k;
    if (sp.k === 'fk') sh.sit = '세트피스'; else if (sp.k === 'solo') sh.sit = '일반 플레이'; else if (sh.sit === '코너킥' || sh.sit === '세트피스') sh.sit = '일반 플레이';
    if (sp.k === 'bike' || sp.k === 'scorp' || sp.k === 'heel') sh.type = sp.k === 'bike' ? '오버헤드킥' : sp.k === 'heel' ? '백힐' : '스콜피온 킥';
    else if (sh.type === '헤더') sh.type = '오른발';
    const acro = sp.k === 'bike' || sp.k === 'scorp' || sp.k === 'heel';
    sh.pr = .55; sh.one = 0; sh.fk = sp.k === 'fk' ? 1 : 0;
    sh.xg = Math.max(.01, Math.round(C.XG.calc({ dx: sh.dx, dy: sh.dy, pr: .55, head: acro, fk: sh.fk, sit: sh.sit }) * 100) / 100); sh.big = 0;
    let bb = null; for (let t = 0; t < 30; t++) { const gy = (r() < .5 ? -1 : 1) * U(2.4, 3.55), gz = r() < .6 ? U(1.7, 2.38) : U(.1, .6), xo = C.XG.xgot(sh.xg, gy, gz); if (!bb || xo > bb[2]) bb = [gy, gz, xo]; if (xo > .45) break; }
    sh.gy = Math.round(bb[0] * 100) / 100; sh.gz = Math.round(bb[1] * 100) / 100; sh.xgot = Math.round(bb[2] * 100) / 100;
  }
  // v54: 내가 뛴 경기는 내 경기 기록(슈팅 목록·세부 기록)을 그대로 쓴다 → 커리어 기록·선수 프로필·경기 상세가 같은 값
  const mine = has ? (o.mine !== undefined ? o.mine : (C.MS.mineOf ? C.MS.mineOf(o) : null)) : null;
  const ME = mine ? [0, 1].map(s => PL[s].find(x => x.id === 'ME') || null) : [null, null];
  const meS = ME[0] ? 0 : ME[1] ? 1 : -1, meP = meS >= 0 ? ME[meS] : null;
  const recSh = mine && mine.shots ? mine.shots : null;
  if (has) for (let s = 0; s < 2; s++) {
    const evG = d.ev.filter(e => e.s === s && (e.k === 'g' || e.k === 'p'));
    const nG = evG.length;
    let sh = Math.max(ts.sh[s], nG + 2), sot = clamp(Math.round(nG + Math.max(0, ts.sot[s] - nG) * .78), nG, sh);
    // 내 슈팅 (골 제외): 기록 그대로
    const myG = s === meS ? evG.filter(e => e.p === 'ME') : [];
    let myN = [];
    if (s === meS && mine) {
      if (recSh) { for (const x of recSh.filter(x => !x.g)) myN.push(x.on ? 'saved' : (r() < .36 ? 'block' : 'off')); }
      else if (mine.lg) { const n = Math.max(0, (mine.lg.sh || 0) - myG.length), so = clamp((mine.lg.sot || 0) - myG.length, 0, n); for (let i = 0; i < n; i++) myN.push(i < so ? 'saved' : (r() < .36 ? 'block' : 'off')); }
    }
    const mySv = myN.filter(k => k === 'saved').length;
    sh = Math.max(sh, nG + myN.length + 1); sot = clamp(Math.max(sot, nG + mySv), nG, sh);
    // 내가 골키퍼면 상대 유효 슈팅 = 실점 + 내 선방 (내가 뛴 시간 기준)
    let fixedSaved = null;
    if (meP && meP.role === 'GK' && s === 1 - meS && mine) { const sv = mine.st ? mine.st.saves : mine.lg ? mine.lg.sv : null; if (sv != null) fixedSaved = sv; }
    let saved = sot - nG; if (fixedSaved != null) { saved = fixedSaved; sot = nG + saved; sh = Math.max(sh, sot + 1); }
    const nonG = sh - nG, rest = nonG - saved, blk = Math.round(rest * U(.28, .45)), off = rest - blk;
    let gi = 0; const recG = recSh ? recSh.filter(x => x.g) : [];
    for (const e of evG) { const p = PL[s].find(x => x.id === e.p) || null; const asP = e.a ? PL[s].find(x => x.id === e.a) : null;
      let sh0;
      if (e.p === 'ME' && s === meS && recG.length) { const rs = recG.find(x => (x.t === 'P') === (e.k === 'p')) || recG[0]; recG.splice(recG.indexOf(rs), 1); sh0 = recShot(s, e.m, p, rs, 'goal'); sh0.as = asP ? asP.id : null; if (e.k === 'p') sh0.sit = '페널티킥'; }
      else { sh0 = mkShot(s, e.m, p, e.k === 'p' ? 'pen' : 'goal', asP ? asP.id : null);
        // v55 직접 프리킥 골: 도움 없는 골 중, 그 팀 프리킥 전담(현재 뛰는 선수 중 프리킥 능력 1~2위)일수록 (실제 리그 전체 골의 2% 안팎)
        if (e.k === 'g' && !asP && p && p.id !== 'ME' && p.role !== 'GK') { const on = onAt(s, e.m).filter(x => x.role !== 'GK').sort((a, b) => (b.A.fk || 55) - (a.A.fk || 55)), top = on.slice(0, 2).includes(p), fk = p.A.fk || 55;
          if (r() < (top ? clamp(.05 + (fk - 65) * .02, .04, .5) : .012)) fkShot(sh0, p); } }
      const sp = e.k === 'g' && o.spec && o.spec.find(z => z.s === s && z.p === e.p && z.m === e.m); if (sp) specShot(sh0, sp); shots.push(sh0); gi++; }
    // 내 나머지 슈팅
    const myRec = recSh ? recSh.filter(x => !x.g) : [];
    const mySh = [];
    myN.forEach((k, i) => { const m = clamp(Math.round(U(meP.on + 1, Math.min(90, meP.off))), 1, 90); const z = myRec[i] ? recShot(s, m, meP, myRec[i], k) : mkShot(s, m, meP, k, undefined); mySh.push(z); shots.push(z); });
    // 기록에 슈팅 목록이 없으면(지난 시즌) 내 xG 합을 기록에 맞춘다 (압박 정도로 흡수)
    if (!recSh && mine && mine.lg && mine.lg.xg != null && mySh.length) { const gx = shots.filter(z => z.s === s && z.p === 'ME' && z.res === '골').reduce((a, z) => a + z.xg, 0), tgt = Math.max(.01 * mySh.length, mine.lg.xg - gx);
      let lo = -3, hi = 3; const f = dl => mySh.reduce((a, z) => a + 1 / (1 + Math.exp(-(Math.log(z.xg / (1 - z.xg)) + dl))), 0);
      for (let k = 0; k < 24; k++) { const mdl = (lo + hi) / 2; if (f(mdl) > tgt) hi = mdl; else lo = mdl; }
      const dl = (lo + hi) / 2; for (const z of mySh) { z.xg = Math.max(.01, Math.round(100 / (1 + Math.exp(-(Math.log(z.xg / (1 - z.xg)) + dl)))) / 100); z.pr = Math.round(clamp(C.XG.prFor(z), .02, .98) * 100) / 100; z.big = z.xg >= .3 || z.one ? 1 : 0; if (z.res === '골' || z.res === '선방') z.xgot = Math.round(C.XG.xgot(z.xg, z.gy, z.gz) * 100) / 100; } }
    const myCnt = { saved: mySv, off: myN.filter(k => k === 'off').length, block: myN.filter(k => k === 'block').length };
    const kinds = [].concat(Array(Math.max(0, saved - myCnt.saved)).fill('saved'), Array(Math.max(0, off - myCnt.off)).fill('off'), Array(Math.max(0, blk - myCnt.block)).fill('block'));
    for (const k of kinds) {
      const m = clamp(Math.round(r() < .53 ? U(46, 91.5) : U(1, 46.5)), 1, 90);
      const on = onAt(s, m).filter(x => x.role !== 'GK' && !(mine && x.id === 'ME'));
      const p = pick(on, x => SW[x.role] * perf(x) * (.5 + x.A.fin / 140));
      const shot = mkShot(s, m, p, k, undefined);
      shots.push(shot);
    }
  }
  // 키 패스 (도움 포함): 골의 도움은 기록 그대로, 나머지 슈팅은 70% 정도 키 패스가 있다
  for (const sh of shots) {
    if (sh.as !== null && sh.as !== undefined) continue;
    if (sh.sit === '페널티킥') { sh.as = null; continue; }
    if (sh.res === '골') { sh.as = null; continue; } // 기록상 도움 없는 골
    const pr = sh.sit === '코너킥' ? .92 : sh.sit === '세트피스' ? .55 : .7;
    if (r() >= pr) { sh.as = null; continue; }
    const on = onAt(sh.s, sh.m).filter(x => x.id !== sh.p && x.role !== 'GK');
    const tk = taker[sh.s];
    const a = sh.sit === '코너킥' && tk && on.includes(tk) && r() < .8 ? tk : pick(on, x => AWT[x.role] * perf(x) * (.6 + x.A.pass / 160));
    sh.as = a ? a.id : null;
  }
  // 내 키 패스 수 = 기록의 기회 창출 (도움 포함)
  if (meP && mine) { const tgt = mine.st ? mine.st.chances : mine.lg ? mine.lg.kp : null;
    if (tgt != null) { const fixed = shots.filter(z => z.s === meS && z.res === '골' && z.as === 'ME').length; let cur = shots.filter(z => z.s === meS && z.as === 'ME').length;
      const pool = shots.filter(z => z.s === meS && z.res !== '골' && z.p !== 'ME' && z.sit !== '페널티킥' && z.m >= meP.on && z.m <= meP.off);
      for (const z of pool) { if (cur >= tgt) break; if (z.as !== 'ME') { z.as = 'ME'; cur++; } }
      for (const z of pool) { if (cur <= Math.max(tgt, fixed)) break; if (z.as === 'ME') { const on = onAt(meS, z.m).filter(x => x.id !== z.p && x.id !== 'ME' && x.role !== 'GK'); const a = pick(on, x => AWT[x.role]); z.as = a ? a.id : null; cur--; } } } }
  // 막힌 슛: 막은 수비수 / 유효 슈팅: 상대 골키퍼
  for (const sh of shots) {
    if (sh.res === '막힘') { const b = pick(onAt(1 - sh.s, sh.m).filter(x => x.role !== 'GK'), x => ({ CB: 1, FB: .6, DM: .55, CM: .3 }[x.role] || .12)); sh.by = b ? b.id : null; }
    if (sh.res === '선방' || sh.res === '골') { const k = gkAt(1 - sh.s, sh.m); sh.gk = k ? k.id : null; if (sh.res === '선방') sh.dive = sh.xgot > .16 && r() < .7 ? 1 : 0; }
  }
  shots.sort((a, b) => a.m - b.m || a.s - b.s);
  // ---- 선수 기록 ----
  const P = new Map(); for (const s of [0, 1]) for (const p of PL[s]) P.set(p.id, p);
  const st = p => p.st;
  // v55 키 패스 종류: 크로스·컷백·스루패스·짧은 패스 (헤더는 대부분 크로스, 코너킥·세트피스는 크로스)
  for (const sh of shots) { if (!sh.as || sh.at) continue; const ap = P.get(sh.as), ar = ap ? ap.role : 'CM', cr = ap && ap.A ? ap.A.cross || 65 : 65;
    if (sh.sit === '코너킥') sh.at = '코너킥 크로스'; else if (sh.sit === '세트피스') sh.at = '프리킥 크로스';
    else if (sh.type === '헤더') sh.at = r() < .8 ? '크로스' : '짧은 패스';
    else { const pc = ({ W: .2, FB: .3, AM: .08, CM: .08, ST: .05, DM: .06, CB: .04 }[ar] || .07) * (.7 + cr / 220); const q = r();
      sh.at = q < pc ? '크로스' : q < pc + ({ W: .2, FB: .16, AM: .1, ST: .08 }[ar] || .05) ? '컷백' : q < pc + .2 + ({ AM: .22, CM: .18, ST: .12, W: .1, DM: .12 }[ar] || .05) ? '스루패스' : '짧은 패스'; } }
  const isCrs = z => z.at === '크로스' || z.at === '코너킥 크로스' || z.at === '프리킥 크로스';
  const addTo = (id, k, v = 1) => { const p = P.get(id); if (p) p.st[k] = (p.st[k] || 0) + v; };
  for (const sh of shots) if (sh.as && isCrs(sh)) { addTo(sh.as, 'crsKp'); if (sh.res === '골') addTo(sh.as, 'crsAs'); }
  for (const sh of shots) {
    if (sh.p) { addTo(sh.p, 'sh'); addTo(sh.p, 'xg', sh.xg); if (sh.sit !== '페널티킥') addTo(sh.p, 'npxg', sh.xg); if (sh.res === '골' || sh.res === '선방') { addTo(sh.p, 'sot'); addTo(sh.p, 'xgot', sh.xgot); } if (sh.res === '빗나감' || sh.res === '골대') addTo(sh.p, 'shOff'); if (sh.res === '골대') addTo(sh.p, 'post'); if (sh.res === '막힘') addTo(sh.p, 'shBlk'); if (sh.inBox) addTo(sh.p, 'shIn'); if (sh.big && sh.res !== '골') addTo(sh.p, 'bigMiss'); }
    if (sh.as) { addTo(sh.as, 'kp'); addTo(sh.as, 'xa', sh.xg); if (sh.big) addTo(sh.as, 'bigC'); }
    if (sh.by) addTo(sh.by, 'blk');
    if (sh.gk) { addTo(sh.gk, 'faced'); addTo(sh.gk, 'xgotF', sh.xgot); if (sh.res === '선방') { addTo(sh.gk, 'sav'); if (sh.dive) addTo(sh.gk, 'dive'); if (sh.inBox) addTo(sh.gk, 'savIn'); } }
  }
  // 실점 (자책골 포함, 골키퍼가 뛰던 시간)
  for (const e of d.ev) if ('gpo'.includes(e.k)) { const k = gkAt(1 - e.s, e.m); if (k) { addTo(k.id, 'conc'); if (e.k !== 'o') addTo(k.id, 'concNO'); } }
  // v79: 뛰던 시간의 팀 실점 (모든 선수 — 평점 이유 '무실점'·'N실점'은 이것으로)
  for (const e of d.ev) if ('gpo'.includes(e.k)) for (const q of onAt(1 - e.s, e.m)) addTo(q.id, 'cOn');
  for (const e of d.ev) { if (e.k === 'g' || e.k === 'p') addTo(e.p, 'g'); if (e.a) addTo(e.a, 'a'); if (e.k === 'y') addTo(e.p, 'y'); if (e.k === 'r' || e.k === '2') addTo(e.p, 'r'); }
  // 팀 수준 목표치 → 선수에게 분배 (합계 보존)
  const tot = [{}, {}];
  const role = p => p.role;
  const W = {
    touch: { GK: 38, CB: 72, FB: 70, DM: 78, CM: 72, AM: 60, W: 52, ST: 36 },
    pass: { GK: 40, CB: 60, FB: 50, DM: 64, CM: 58, AM: 42, W: 32, ST: 20 },
    lng: { GK: 10, CB: 5, FB: 2.5, DM: 3.5, CM: 2.6, AM: 1.2, W: .6, ST: .4 },
    crs: { GK: 0, CB: .1, FB: 3, DM: .4, CM: 1, AM: 1.6, W: 3.4, ST: .5 },
    fin3: { GK: .3, CB: 3.5, FB: 4, DM: 6, CM: 6.5, AM: 5, W: 3, ST: 1.4 },
    lineBr: { GK: .4, CB: 4, FB: 2.5, DM: 4.5, CM: 4, AM: 3, W: 2, ST: 1.6 },
    tkl: { GK: 0, CB: 1.6, FB: 2.1, DM: 2.6, CM: 1.9, AM: 1.1, W: 1, ST: .5 },
    int: { GK: .1, CB: 1.8, FB: 1.4, DM: 1.9, CM: 1.1, AM: .5, W: .45, ST: .25 },
    clr: { GK: .6, CB: 5, FB: 2.2, DM: 1.4, CM: .6, AM: .2, W: .25, ST: .5 },
    rec: { GK: 4, CB: 5, FB: 5, DM: 6.5, CM: 5.5, AM: 3.5, W: 3.2, ST: 2.2 },
    gdW: { GK: .1, CB: 3, FB: 3.4, DM: 4.2, CM: 3.8, AM: 3.4, W: 4, ST: 3 },
    adW: { GK: .5, CB: 3.4, FB: 1, DM: 1.5, CM: 1, AM: .5, W: .5, ST: 2.6 },
    drb: { GK: 0, CB: .2, FB: 1, DM: .6, CM: 1, AM: 2.2, W: 3, ST: 1.6 },
    foul: { GK: .05, CB: 1.2, FB: 1, DM: 1.6, CM: 1.1, AM: .8, W: .7, ST: 1 },
    fouled: { GK: .1, CB: .5, FB: .8, DM: 1, CM: 1.1, AM: 1.5, W: 1.6, ST: 1.4 },
    disp: { GK: 0, CB: .2, FB: .7, DM: .7, CM: 1, AM: 1.6, W: 2.2, ST: 2 },
    offs: { GK: 0, CB: .05, FB: .1, DM: .05, CM: .15, AM: .4, W: .8, ST: 2 },
    thr: { GK: 0, CB: .3, FB: 6, DM: .4, CM: .4, AM: .2, W: 1, ST: .1 },
    past: { GK: 0, CB: 1, FB: 1.4, DM: 1, CM: .8, AM: .4, W: .5, ST: .2 }
  };
  const share = (s, key, n, extra) => { const L = PL[s]; const ws = L.map(p => (W[key][role(p)] || .5) * p.min / 90 * (extra ? extra(p) : 1)); const out = multi(Math.max(0, Math.round(n)), ws); L.forEach((p, i) => p.st[key] = (p.st[key] || 0) + out[i]); };
  if (has) {
    const totP = 830 + (sa + sb - 144) * 5 + g() * 60;
    for (let s = 0; s < 2; s++) {
      const o2 = 1 - s, pos = (POS[0][s] + POS[1][s]) / 2, str = S[s], dS = S[s] - S[o2];
      const T = tot[s];
      T.pass = Math.round(totP * pos / 100 * (1 + g() * .03));
      T.acc = clamp(.785 + (str - 72) * .0065 + (pos - 50) * .0018 + g() * .018, .58, .93);
      share(s, 'pass', T.pass, p => .7 + p.A.pass / 230);
      share(s, 'touch', T.pass * 1.22 + 70 + g() * 12);
      share(s, 'lng', T.pass * U(.075, .12));
      share(s, 'crs', U(8, 20) * Math.sqrt(pos / 50) + g() * 2, p => .6 + p.A.cross / 160);
      share(s, 'fin3', T.pass * U(.1, .14) * (pos / 50));
      share(s, 'lineBr', U(14, 26) * (.7 + (str - 60) / 80));
      share(s, 'tkl', U(12, 21) * (1 + (50 - pos) * .01), p => .6 + p.A.tack / 170);
      share(s, 'int', U(5, 13) * (1 + (50 - pos) * .012), p => .6 + p.A.intc / 170);
      const oppSh = shots.filter(x => x.s === o2).length;
      share(s, 'clr', 8 + (50 - pos) * .35 + oppSh * .75 + g() * 3);
      share(s, 'rec', U(38, 55) * (1 + (50 - pos) * .006));
      share(s, 'offs', Math.max(0, poi(1.6 + dS * .03)));
      share(s, 'thr', U(13, 24));
      share(s, 'foul', U(8, 15) * (1 + (50 - pos) * .01), p => .6 + p.A.aggr / 160);
      share(s, 'disp', U(6, 13));
    }
    // 볼 경합: 한 번의 경합엔 승자 하나 (양 팀 합 = 전체)
    const gTot = Math.round(U(82, 112)), aTot = Math.round(U(26, 50));
    const gW0 = Math.round(gTot * clamp(.5 + (sa - sb) * .006 + g() * .05, .3, .7)), aW0 = Math.round(aTot * clamp(.5 + (sa - sb) * .004 + g() * .08, .25, .75));
    const GW = [gW0, gTot - gW0], AWn = [aW0, aTot - aW0];
    for (let s = 0; s < 2; s++) {
      share(s, 'gdW', GW[s], p => .6 + p.A.str / 200 + p.A.drib / 300);
      share(s, 'adW', AWn[s], p => .3 + (p.A.head + p.A.jump) / 160);
      // 진 경합 = 상대가 이긴 경합 (같은 수만큼 이 팀 선수들에게)
      const Lg = PL[s], wsg = Lg.map(p => (W.gdW[p.role] || .5) * p.min / 90), wsa = Lg.map(p => (W.adW[p.role] || .5) * p.min / 90);
      const lg = multi(GW[1 - s], wsg), la = multi(AWn[1 - s], wsa);
      Lg.forEach((p, i) => { p.st.gdL = lg[i]; p.st.adL = la[i]; });
    }
    for (let s = 0; s < 2; s++) {
      const att = Math.round(U(11, 22)), suc = Math.round(att * clamp(.48 + (S[s] - S[1 - s]) * .008 + g() * .06, .25, .75));
      tot[s].drbA = att; share(s, 'drb', suc, p => .5 + p.A.drib / 120);
      const Lg = PL[s], wa = Lg.map(p => (W.drb[p.role] || .3) * p.min / 90 * (.5 + p.A.drib / 120)); const ex = multi(att - suc, wa); Lg.forEach((p, i) => p.st.drbF = ex[i]);
      tot[s].drbW = suc;
    }
    // 당한 파울 = 상대 반칙, 돌파 허용 = 상대 드리블 성공
    for (let s = 0; s < 2; s++) { const of = PL[1 - s].reduce((a, p) => a + (p.st.foul || 0), 0); share(s, 'fouled', of); share(s, 'past', tot[1 - s].drbW); }
    // 패스 성공·긴 패스·크로스 성공 (선수별 정확도)
    // v79.9: 실제 리그 포지션별 평균(센터백 87~92% · 수미/중미 85~90% · 풀백 80~85% · 공미 77~83% · 윙어 73~80% · 공격수 70~78% · 골키퍼 70~85%)에
    //        팀 전력·점유율, 감독 성향(점유율·직선적·역습, 상대 압박), 선수 패스 능력·경기력을 더한다
    const STY = [0, 1].map(sd => { try { const w = C._w || (globalThis.TCUI && TCUI.S && (TCUI.S() || {}).w), id = sd ? o.b : o.a; if (!w || o.nat || !C.mgrOf || !w.clubs[id]) return null; const M = C.mgrOf(w, id); return M ? C.mgrStyle(M, w.clubs[id].nat) : null; } catch (e) { return null; } });
    const ACC0 = { CB: .895, DM: .875, CM: .865, FB: .825, AM: .80, W: .765, ST: .74 };
    for (let s = 0; s < 2; s++) for (const p of PL[s]) {
      if (p.st.pass < p.st.lng) p.st.pass = p.st.lng;
      const M = STY[s] || {}, Mo = STY[1 - s] || {}, bld = M.build || '';
      const gk0 = bld === '점유율' ? .86 : bld === '직선적' ? .69 : bld === '역습' ? .73 : .785;
      const sty = (bld === '점유율' ? .015 : bld === '직선적' ? -.03 : bld === '역습' ? -.02 : 0) + ((bld === '측면 공략' && (p.role === 'W' || p.role === 'FB')) ? -.01 : 0) - ((Mo.press || 55) - 55) * .0005;
      const a = clamp((p.role === 'GK' ? gk0 : (ACC0[p.role] || .82)) + (tot[s].acc - .785) * .55 + sty + (p.rt - 6.9) * .014 + (p.role === 'GK' ? ((p.A.longPass || p.A.pass || 60) - 60) * .001 : (p.A.pass - 72) * .0016) + g() * (p.role === 'GK' ? .03 : .022), .58, .97);
      p.st.passA = Math.min(p.st.pass, Math.round(p.st.pass * a));
      p.st.lngA = Math.min(p.st.lng, Math.round(p.st.lng * clamp(.48 + (p.A.longPass - 70) * .006 + g() * .1, .1, .9)));
      p.st.crsA = Math.min(p.st.crs, Math.round(p.st.crs * clamp(.26 + (p.A.cross - 70) * .005 + g() * .1, 0, .7)));
      // 박스 안 터치: 슈팅 수 + 역할
      p.st.boxT = Math.min(p.st.touch, (p.st.shIn || 0) + Math.max(0, Math.round(({ ST: 3.2, W: 2.2, AM: 1.8, CM: .8, DM: .3, FB: .8, CB: .7, GK: 0 }[p.role] || .5) * p.min / 90 * (POS[0][s] + POS[1][s]) / 100 * 2 + g() * .9)));
      // 골키퍼 전용
      if (p.role === 'GK') {
        const oppCr = PL[1 - s].reduce((a, q) => a + (q.st.crs || 0), 0);
        p.st.claim = Math.max(0, Math.round(oppCr * U(.05, .14) + g() * .6)); p.st.punch = r() < .35 ? 1 + (r() < .2 ? 1 : 0) : 0; p.st.sweep = r() < .3 ? 1 : 0; p.st.gkThr = Math.max(0, Math.round(U(1, 7)));
      }
      // 신체 능력
      const BASE = { GK: 5.4, CB: 10.1, FB: 10.9, DM: 11.3, CM: 11.6, AM: 11.1, W: 10.7, ST: 10.1 };
      const km = (BASE[p.role] || 10.5) * (1 + (p.A.stam - 72) * .0042) * (p.min / 90) * (p.start ? 1 : 1.07) * (1 + g() * .045);
      const sprS = clamp(({ GK: .006, CB: .028, FB: .046, DM: .03, CM: .034, AM: .038, W: .048, ST: .043 }[p.role] || .035) * (1 + (p.A.pace - 75) * .012) * (1 + g() * .15), .003, .09);
      const walkS = clamp((p.role === 'GK' ? .52 : .25) + g() * .025, .15, .6), runS = clamp((p.role === 'GK' ? .08 : .25) + (p.A.stam - 72) * .001 + g() * .02, .05, .35);
      p.st.km = km; p.st.walk = km * walkS; p.st.run = km * runS; p.st.spr = km * sprS; p.st.jog = Math.max(0, km - p.st.walk - p.st.run - p.st.spr);
      p.st.sprN = Math.max(0, Math.round(p.st.spr * 1000 / U(17, 25)));
      // v79.9: 경기 최고 속도 — 골키퍼 22~25(스위퍼·높은 라인이면 더), 필드 28.5~35. 좁은 공간의 중앙 미드는 낮고,
      //        긴 활주로가 있는 풀백·윙어·침투형 공격수는 높다. 우리 라인이 높으면 센터백이, 상대 라인이 높거나 역습 팀이면 공격수·윙어가 더 빨리 달린다
      { const M = STY[s] || {}, Mo = STY[1 - s] || {}, line = M.line || 50, oLine = Mo.line || 50, ctr = M.build === '역습' || M.build === '직선적';
        let v;
        if (p.role === 'GK') v = 22.6 + (line - 50) * .035 + ((C.mgrPref && M.n && M.build === '점유율') ? .6 : 0) + (p.A.pace - 50) * .03 + g() * .7;
        else { const RB = { CB: -1.0, FB: .35, DM: -1.45, CM: -1.2, AM: -.45, W: .55, ST: -.6 }[p.role] || 0;
          v = 27.3 + p.A.pace * .072 + (p.A.accel - 75) * .012 + RB + g() * .6
            + (p.role === 'CB' ? (line - 50) * .025 : 0) + ((p.role === 'W' || p.role === 'ST') ? (oLine - 50) * .02 + (ctr ? .45 : 0) : 0) + (p.role === 'FB' && M.build === '측면 공략' ? .3 : 0)
            - (p.min < 25 ? .9 : p.min < 60 ? .3 : 0); }
        p.st.top = Math.round(clamp(v, p.role === 'GK' ? 20.5 : 26.8, p.role === 'GK' ? 28.5 : 36.4) * 10) / 10; }
    }
  }
  // 내 세부 기록을 경기 기록 값으로 (차이는 같은 팀 동료가 흡수해 팀 합계 유지)
  if (meP && mine && has) {
    const mates = PL[meS].filter(x => x !== meP);
    const absorb = (k, v) => { if (v == null || isNaN(v)) return; v = Math.max(0, Math.round(v)); let dl = v - (meP.st[k] || 0); meP.st[k] = v;
      const ws = mates.map(x => Math.max(0, x.st[k] || 0)), tw = ws.reduce((a, b) => a + b, 0); if (!tw || !dl) return;
      if (dl > 0) { let left = dl; const out = multi(Math.min(left, tw), ws); mates.forEach((x, i) => { const t = Math.min(out[i], x.st[k] || 0); x.st[k] = (x.st[k] || 0) - t; }); }
      else { const out = multi(-dl, ws.map(w => w + .3)); mates.forEach((x, i) => { x.st[k] = (x.st[k] || 0) + out[i]; }); } };
    const R0 = mine.st;
    if (R0) {
      absorb('pass', R0.passAtt); absorb('passA', Math.min(R0.passOk, R0.passAtt)); absorb('lng', R0.longAtt); absorb('lngA', R0.longOk); absorb('touch', R0.touches); absorb('boxT', R0.boxTouch);
      absorb('drb', R0.dribOk); absorb('drbF', Math.max(0, R0.dribAtt - R0.dribOk)); absorb('gdW', R0.duelW); absorb('gdL', Math.max(0, R0.duelA - R0.duelW)); absorb('adW', R0.aerW); absorb('adL', Math.max(0, R0.aerA - R0.aerW));
      absorb('tkl', R0.tackles); absorb('int', R0.ints); absorb('clr', R0.clear); absorb('rec', R0.recov); absorb('foul', R0.fouls); absorb('fouled', R0.foulsWon); absorb('disp', R0.disp); absorb('past', R0.dribPast);
      meP.st.xa = R0.xa || 0; meP.st.bigC = R0.bigCh || 0; meP.st.blk = R0.blocks || 0; if (meP.role === 'GK') { meP.st.claim = R0.claims || 0; }
      for (const x of PL[meS]) { if (x.st.passA > x.st.pass) x.st.passA = x.st.pass; if (x.st.lngA > x.st.lng) x.st.lngA = x.st.lng; if (x.st.boxT > x.st.touch) x.st.boxT = x.st.touch; }
      meP.st.mine = 1;
    } else if (mine.lg) { const L = mine.lg;
      if (L.dr != null) absorb('drb', L.dr);
      if (L.tk != null) { const t0 = (meP.st.tkl || 0) + (meP.st.int || 0), fr = t0 ? (meP.st.tkl || 0) / t0 : .55, tk = Math.round(L.tk * fr); absorb('tkl', tk); absorb('int', L.tk - tk); }
      if (L.pa != null && meP.st.pass) absorb('passA', Math.round(meP.st.pass * L.pa / 100));
      if (L.clr != null) absorb('clr', L.clr); meP.st.mine = 1; }
  }
  // 선수 파생: 수비적 행동, 볼 경합 합
  for (const p of P.values()) {
    const t = p.st;
    for (const k of ['g', 'a', 'sh', 'sot', 'shOff', 'shBlk', 'post', 'shIn', 'kp', 'bigC', 'bigMiss', 'blk', 'sav', 'dive', 'savIn', 'faced', 'conc', 'concNO', 'cOn', 'y', 'r']) t[k] = t[k] || 0;
    for (const k of ['xg', 'npxg', 'xgot', 'xa', 'xgotF']) t[k] = t[k] || 0;
    t.def = (t.tkl || 0) + (t.int || 0) + (t.blk || 0) + (t.clr || 0);
    t.duelW = (t.gdW || 0) + (t.adW || 0);
    t.gd = (t.gdW || 0) + (t.gdL || 0); t.ad = (t.adW || 0) + (t.adL || 0);
    t.drbT = (t.drb || 0) + (t.drbF || 0);
    t.prev = t.xgotF ? t.xgotF - t.concNO : 0;
    t.min = p.min;
  }
  // ---- 팀 합계 (전반/후반) ----
  // 시간 비율로 나누는 누적 기록: 전반 비율 f (팀·항목별로 조금씩 다름)
  const TEAMK = ['pass', 'passA', 'touch', 'boxT', 'lng', 'lngA', 'crs', 'crsA', 'tkl', 'int', 'clr', 'gdW', 'adW', 'drb', 'foul', 'offs', 'thr', 'km', 'walk', 'run', 'spr', 'sprN'];
  const H = [[{}, {}], [{}, {}]]; // H[half][side]
  for (let s = 0; s < 2; s++) {
    const sum = k => PL[s].reduce((a, p) => a + (k === 'run' ? (p.st.run || 0) + (p.st.jog || 0) : (p.st[k] || 0)), 0);
    for (const k of TEAMK) {
      const v = sum(k);
      // 선수 출전 시간에서 전반 비율
      const m1 = PL[s].reduce((a, p) => a + Math.max(0, Math.min(45, p.off) - Math.min(45, p.on)), 0), mt = PL[s].reduce((a, p) => a + p.min, 0) || 1;
      let f = clamp(m1 / mt + g() * .035 + (['km', 'walk', 'run', 'spr', 'sprN'].includes(k) ? .012 : 0), .3, .7);
      const isF = ['km', 'walk', 'run', 'spr'].includes(k);
      const a = isF ? v * f : Math.round(v * f);
      H[0][s][k] = a; H[1][s][k] = isF ? v - a : v - a;
    }
    // 정확한 패스 진영: 상대 진영 비율은 점유율·전력과 함께 오른다
    for (let hh = 0; hh < 2; hh++) { const pa = H[hh][s].passA, oppSh = clamp(.38 + (POS[hh][s] - 50) * .007 + (S[s] - 72) * .004 + g() * .03, .2, .62); H[hh][s].passOpp = Math.round(pa * oppSh); H[hh][s].passOwn = pa - H[hh][s].passOpp; H[hh][s].pos = POS[hh][s]; }
    // 코너킥: 슈팅·점유율과 함께
    const corn = Math.max(0, Math.round(shots.filter(x => x.s === s).length * .3 + (POS[0][s] - 50) * .05 + g() * 1.6 + .5));
    const cf = Math.round(corn * clamp(.5 + g() * .12, .2, .8)); H[0][s].corn = cf; H[1][s].corn = corn - cf;
    // 공격 구역 (좌·중앙·우)
    const lft = clamp(Math.round(36 + g() * 5), 22, 50), ctr = clamp(Math.round(26 + g() * 4), 16, 36); tot[s].zone = [lft, ctr, 100 - lft - ctr];
  }
  // 이벤트에서 나오는 값 (반별)
  for (let hh = 0; hh < 2; hh++) for (let s = 0; s < 2; s++) {
    const T = H[hh][s], SH = shots.filter(x => x.s === s && half(x.m) === hh);
    T.sh = SH.length; T.sot = SH.filter(x => x.res === '골' || x.res === '선방').length; T.shOff = SH.filter(x => x.res === '빗나감' || x.res === '골대').length; T.shBlk = SH.filter(x => x.res === '막힘').length; T.post = SH.filter(x => x.res === '골대').length;
    T.shIn = SH.filter(x => x.inBox).length; T.shOut = T.sh - T.shIn; T.bigC = SH.filter(x => x.big).length; T.bigMiss = SH.filter(x => x.big && x.res !== '골').length;
    T.xg = SH.reduce((a, x) => a + x.xg, 0); T.xgOpen = SH.filter(x => x.sit === '일반 플레이' || x.sit === '역습').reduce((a, x) => a + x.xg, 0); T.xgSet = SH.filter(x => x.sit === '코너킥' || x.sit === '세트피스').reduce((a, x) => a + x.xg, 0);
    T.crsG = SH.filter(x => x.res === '골' && isCrs(x)).length; T.crsGo = SH.filter(x => x.res === '골' && x.at === '크로스').length; T.fkG = SH.filter(x => x.res === '골' && x.fk).length; T.crsSh = SH.filter(x => isCrs(x)).length;
    T.npxg = SH.filter(x => x.sit !== '페널티킥').reduce((a, x) => a + x.xg, 0); T.xgot = SH.filter(x => x.xgot != null && (x.res === '골' || x.res === '선방')).reduce((a, x) => a + x.xgot, 0);
    const OSH = shots.filter(x => x.s === 1 - s && half(x.m) === hh);
    T.blk = OSH.filter(x => x.res === '막힘').length; T.sav = OSH.filter(x => x.res === '선방').length;
    const evH = d.ev.filter(e => e.s === s && half(e.m) === hh);
    T.y = evH.filter(e => e.k === 'y').length; T.r = evH.filter(e => e.k === 'r' || e.k === '2').length;
    T.goals = evH.filter(e => 'gpo'.includes(e.k)).length;
  }
  // 골 취소 (VAR·오프사이드 등): 기록에는 없고 타임라인에만 나온다
  const vars = [];
  if (has) { const rv = C.seeded('var|' + o.key);
    for (let s = 0; s < 2; s++) if (rv() < .07 + shots.filter(x => x.s === s).length * .006) { const m = 3 + Math.floor(rv() * 87), on = onAt(s, m).filter(x => x.role !== 'GK'); if (!on.length) continue; let t = 0; for (const x of on) t += SW[x.role] + .05; let q = rv() * t, p = on[0]; for (const x of on) { q -= SW[x.role] + .05; if (q <= 0) { p = x; break; } } const z = rv(); vars.push({ m, s, p: p.id, why: z < .62 ? '오프사이드' : z < .8 ? '핸드볼' : '공격자 반칙' }); } }
  return { PL, P, shots, H, tot, POS, has: !!has, vars, key: o.key, fm: d.fm || null };
};
// 반 선택: 0 = 전반, 1 = 후반, 2 = 모두
C.MS.team = function (ms, s, hf) {
  if (hf === 0 || hf === 1) return ms.H[hf][s];
  const a = ms.H[0][s], b = ms.H[1][s], o = {};
  for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] || 0) : a[k];
  o.pos = Math.round((a.pos + b.pos) / 2);
  return o;
};
})(typeof window !== 'undefined' ? window : globalThis);
