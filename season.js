// 터치라인 커리어 — 시즌: 일정, 출전, 경기별 세부 기록·평점, 대회 진행, 시즌 종료 처리
(function (G) {
'use strict';
const C = G.TC;
const { R, rnd, rint, clamp, N, poisson, pick, wpick, shuffle, bern } = C;

// ---------- 날짜 ----------
const D0 = Date.UTC(2000, 0, 1);
const day = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - D0) / 864e5);
const toDate = n => new Date(D0 + n * 864e5);
C.day = day;
const fmtDate = n => { const d = toDate(n); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
const fmtDateY = n => { const d = toDate(n); return `${d.getUTCFullYear()}.${d.getUTCMonth() + 1}.${d.getUTCDate()}`; };
Object.assign(C, { day, toDate, fmtDate, fmtDateY });
const nextDow = (n, dow) => { while (toDate(n).getUTCDay() !== dow) n++; return n; };
const ymdOf = n => { const t = toDate(n); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
C.ymd = ymdOf; C.nextDow = nextDow;

// ---------- 경기 기록 항목 ----------
const STATKEYS = ['apps', 'starts', 'min', 'goals', 'xg', 'xgot', 'npxg', 'shots', 'sot', 'headShots', 'penGoals', 'penTaken', 'assists', 'xa', 'passOk', 'passAtt', 'longOk', 'longAtt', 'thru', 'chances', 'bigCh', 'dribOk', 'dribAtt', 'duelW', 'duelA', 'aerW', 'aerA', 'touches', 'boxTouch', 'disp', 'foulsWon', 'defAct', 'tackles', 'ints', 'blocks', 'fouls', 'recov', 'ftRec', 'dribPast', 'clear', 'cs', 'concOn', 'xgaOn', 'yellow', 'red', 'saves', 'sotFaced', 'xgotFaced', 'gPrev', 'claims', 'ratingSum', 'rated', 'motm', 'wins', 'draws', 'losses'];
C.STATKEYS = STATKEYS;
const blankStats = () => Object.fromEntries(STATKEYS.map(k => [k, 0]));
function addStats(a, b) { for (const k of STATKEYS) a[k] += b[k] || 0; return a; }
C.blankStats = blankStats; C.addStats = addStats;

// 역할별 90분당 기준치
// pass, passAcc, long, thru, drib, duel, aer, box, disp, foulsWon, tck, int, clr, blk, rec, ftr, dribPast, fouls, yel
const RT = {
  ST: [22, 70, 1.0, .35, 2.0, 7, 5.5, 6.5, 1.9, 1.4, .45, .2, .7, .1, 2.5, .9, .3, 1.1, .12],
  W: [30, 77, 1.1, .5, 4.2, 9, 1.4, 4.0, 2.1, 1.5, .9, .4, .4, .2, 3.5, .8, .6, .8, .1],
  AM: [42, 80, 2.0, .9, 2.6, 8, 1.4, 2.6, 1.6, 1.6, 1.1, .5, .4, .2, 4.4, .9, .7, 1.0, .12],
  CM: [56, 85, 4.5, .8, 1.3, 7, 2.0, 1.1, .9, 1.1, 1.8, 1.0, 1.0, .3, 6.0, .7, .9, 1.1, .17],
  DM: [58, 87, 5.0, .5, .7, 8, 2.8, .4, .6, 1.0, 2.4, 1.6, 2.0, .4, 7.0, .6, .9, 1.3, .22],
  FB: [48, 81, 3.5, .35, 1.2, 8, 2.0, 1.0, .7, .9, 2.0, 1.2, 2.6, .4, 5.5, .5, 1.1, 1.0, .16],
  CB: [60, 88, 5.5, .25, .2, 5, 5.0, .4, .2, .5, 1.4, 1.4, 5.5, .8, 5.0, .2, .6, .9, .15],
  GK: [30, 76, 8, 0, 0, .3, .3, 0, .05, .1, 0, .1, .6, 0, 7.5, 0, 0, .05, .02]
};
// 팀 기대 득점 중 본인 슈팅 비중, 슈팅 1개당 평균 xG, 도움 비중, 헤더 비율, 박스 밖 비율
const SH = { ST: [.25, .14, .13, .24, .12], W: [.14, .10, .135, .08, .3], AM: [.085, .09, .135, .07, .42], CM: [.06, .07, .095, .1, .5], DM: [.028, .06, .05, .15, .55], FB: [.026, .06, .1, .12, .35], CB: [.04, .11, .02, .62, .08], GK: [0, .1, 0, 0, 0] };
const DEFW = { GK: 1, CB: .55, FB: .32, DM: .32, CM: .14, AM: 0, W: 0, ST: 0 };

function roleOf(p) { return C.ROLE[p.pos]; }
function q(a, k) { return a[k] || 50; }

// 한 경기 개인 기록 생성
// o: { lamT, lamO, minutes, start, sT, sO, penTaker, fkTaker, comp }
function playerMatch(p, o) {
  const a = p.a, role = roleOf(p), rt = RT[role], sh = SH[role];
  const st = blankStats();
  const mod = C.modSum(p) * .9 + (o.adj || 0); // 컨디션/일시 보정 (능력치 단위), 유스 리그는 리그 수준 보정
  const A = k => q(a, k) + mod;
  // v44: 퇴장은 미리 정한다 — 퇴장당하면 그 순간까지만 뛰고, 남은 시간은 10명이라 실점 위험이 커진다
  const fullMin = o.minutes, red = R() < .004 * (fullMin / 90) * (A('aggression') / 70);
  if (red) { o = Object.assign({}, o, { minutes: Math.max(3, Math.round(fullMin * rnd(.3, .97))) }); st.red = 1; st.redLeft = fullMin - o.minutes; }
  const f = o.minutes / 90;
  st.apps = 1; st.starts = o.start ? 1 : 0; st.min = o.minutes; if (o.sT != null && o.sO != null) st._ref = Math.round((o.sT + o.sO) / 2 * 10) / 10; // v81.5: 평점 기준(양 팀 수준)
  const poss = clamp(.5 + (o.sT - o.sO) * .012, .3, .72);
  const shots = [];
  const TR = {}; for (const t of (p.traits || [])) TR[t] = 1;
  // --- 슈팅 ---
  const qa = (A('attPos') + A('finishing')) / 2, qa2 = qa > 84 ? 84 + (qa - 84) * .45 : qa; // 최상위 구간은 효과 체감
  const attQ = role === 'GK' ? 0 : Math.exp((qa2 - 72) * .028);
  const share = sh[0] * attQ;
  const myXGexp = Math.pow(o.lamT, .8) * Math.pow(1.36, .2) * share * f; // 강팀 소속이어도 개인 몫은 완만하게 증가
  // 강팀일수록 슈팅 수보다 슈팅 질이 오른다 (슈팅당 xG 상승)
  const xgK = clamp(Math.sqrt(o.lamT / 1.36), .78, 1.3);
  let nSh = poisson(myXGexp / (sh[1] * xgK));
  let goals = 0;
  const kq = 1 - (o.sO - 70) * .006;
  for (let i = 0; i < nSh; i++) {
    const r = R();
    const type = r < sh[3] * (A('heading') / 70) * (TR.header ? 1.35 : 1) ? 'head' : r < sh[3] * (A('heading') / 70) + sh[4] * (A('longShots') / 70) ? 'out' : 'in';
    let xg = clamp((type === 'head' ? rnd(.03, .2) : type === 'out' ? rnd(.02, .08) : clamp(.04 + Math.exp(N(-2.35, .85)), .03, .78)) * xgK, .02, .85);
    const qual = type === 'head' ? A('heading') : type === 'out' ? (A('longShots') * .7 + A('shotPower') * .3) : (A('finishing') * .8 + A('composure') * .2);
    const conv = clamp(.76 + (Math.min(qual, 88) - 65) * .013 + Math.max(0, qual - 88) * .004, .45, 1.12) * kq * (type === 'in' && TR.finisher ? 1.1 : type === 'head' && TR.header ? 1.15 : type === 'out' && TR.rocket ? 1.3 : 1);
    const goal = R() < xg * conv;
    const onT = goal || R() < clamp(.24 + (qual - 60) * .006, .15, .55);
    const sp = shotSpot(type, xg);
    shots.push({ x: sp[0], y: sp[1], xg: +xg.toFixed(2), g: goal ? 1 : 0, t: type === 'head' ? 'H' : (p.foot === 'L' ? (R() < .75 ? 'L' : 'R') : (R() < .78 ? 'R' : 'L')), on: onT ? 1 : 0, ob: type === 'out' ? 1 : 0 });
    st.shots++; st.xg += xg; st.npxg += xg; if (type === 'head') st.headShots++;
    if (onT) { st.sot++; st.xgot += goal ? xg * rnd(1.1, 1.9) : xg * rnd(.5, 1.1); }
    if (goal) goals++;
  }
  // 페널티
  if (o.penTaker && R() < .11 * f) {
    st.penTaken++; st.shots++; st.xg += .79; st.sot++;
    const pc = clamp(.55 + (A('penalties') - 55) * .009 + (A('composure') - 60) * .002 + (TR.spot ? .07 : 0), .55, .97);
    const g = R() < pc; if (g) { goals++; st.penGoals++; st.xgot += .95; } else st.xgot += .5;
    shots.push({ x: 50, y: 11, xg: .79, g: g ? 1 : 0, t: 'P', on: 1 });
  }
  // 직접 프리킥
  if ((o.fkTaker || TR.deadball) && R() < .09 * f * (TR.deadball ? 1.5 : 1)) {
    st.shots++; const xg = rnd(.04, .09); st.xg += xg; st.npxg += xg;
    const g = R() < xg * clamp(.6 + (A('fkAcc') + A('curve') - 120) * .02, .5, 2.6) * (TR.deadball ? 1.4 : 1);
    const on = g || R() < .35; if (on) st.sot++; if (g) { goals++; st.xgot += .5; }
    shots.push({ x: rnd(30, 70), y: rnd(19, 27), xg: +xg.toFixed(2), g: g ? 1 : 0, t: 'F', on: on ? 1 : 0 });
  }
  st.goals = goals;
  // --- 팀 득점 (본인 외) ---
  const others = poisson(Math.max(.04, o.lamT - myXGexp));
  // --- 도움 ---
  const cre = role === 'W' || role === 'FB' ? (A('crossing') * .45 + A('dribbling') * .25 + A('vision') * .3) : (A('vision') * .5 + A('shortPass') * .35 + A('ballControl') * .15);
  const aq = Math.exp((cre - 70) * .016);
  const ash = sh[2] * aq * (TR.maestro ? 1.15 : 1);
  let assists = 0; const othersOn = binom(others, f);
  for (let i = 0; i < othersOn; i++) if (R() < ash * 1.08) assists++;
  st.assists = assists;
  st.xa = o.lamT * f * ash * N(1, .3) * .9 + assists * .12; if (st.xa < 0) st.xa = 0;
  st.chances = Math.max(assists, poisson(st.xa / .1));
  st.bigCh = Math.min(st.chances, poisson(st.chances * .2 + assists * .4));
  // --- 패스 ---
  const posF = role === 'GK' ? 1 : (.6 + poss * .8);
  st.passAtt = poisson(rt[0] * f * posF * (role === 'GK' ? 1 : (.85 + (A('shortPass') - 65) / 200)));
  const pAcc = role === 'GK' ? clamp(rt[1] + (A('gkKicking') - 60) * .35 + N(0, 6), 45, 96) : clamp(rt[1] + ((A('shortPass') + A('vision') + A('composure')) / 3 - 72) * .38 + (poss - .5) * 14 + N(0, 4.5), 50, 97);
  st.passOk = Math.round(st.passAtt * pAcc / 100);
  st.longAtt = poisson(rt[2] * f * (role === 'GK' ? 1 : (A('longPass') / 70)));
  st.longOk = binom(st.longAtt, clamp(.38 + ((role === 'GK' ? A('gkKicking') : A('longPass')) - 60) * .012, .25, .88));
  st.thru = poisson(rt[3] * f * Math.pow(A('vision') / 70, 2.2));
  // --- 드리블·경합 ---
  st.dribAtt = poisson(rt[4] * f * Math.pow(A('dribbling') / 70, 2) * (1 + (p.skill - 3) * .12));
  st.dribOk = binom(st.dribAtt, clamp(.32 + ((A('dribbling') + A('agility') + A('balance')) / 3 - 62) * .011, .2, .82));
  st.duelA = poisson(rt[5] * f) + st.dribAtt;
  const duelP = clamp(.42 + (A('strength') - 62) * .004 + (A('balance') - 62) * .002 + (['CB', 'FB', 'DM', 'CM'].includes(role) ? (A('standTackle') - 60) * .004 : (A('dribbling') - 60) * .003) + (C.hasTrait && C.hasTrait(p, 'wall') ? .06 : 0), .25, .8);
  st.duelW = st.dribOk + binom(st.duelA - st.dribAtt, duelP);
  st.aerA = poisson(rt[6] * f * (1 + (p.height - 180) * .02));
  st.aerW = binom(st.aerA, clamp(.28 + (A('heading') - 60) * .006 + (A('jumping') - 60) * .005 + (A('strength') - 60) * .003 + (p.height - 180) * .009, .1, .88));
  st.boxTouch = poisson(rt[7] * f * (A('attPos') / 70) * (.7 + poss * .6));
  st.disp = poisson(rt[8] * f * clamp(1.25 - (A('ballControl') - 60) / 90, .4, 1.6));
  st.foulsWon = poisson(rt[9] * f * (A('dribbling') / 70));
  // --- 수비 ---
  const dq = (A('defAware') + A('standTackle') + A('interceptions')) / 3;
  const defF = (1.35 - poss) * clamp(dq / 65, .5, 1.5);
  st.tackles = poisson(rt[10] * f * defF * (TR.engine ? 1.3 : 1) * (TR.wall ? 1.15 : 1));
  st.ints = poisson(rt[11] * f * defF * (A('interceptions') / 70) * (TR.engine ? 1.25 : 1) * (TR.wall ? 1.15 : 1));
  st.clear = poisson(rt[12] * f * (1.3 - poss) * (role === 'GK' ? 1 : (A('heading') + A('defAware')) / 140));
  st.blocks = poisson(rt[13] * f * (1.3 - poss));
  st.recov = poisson(rt[14] * f * (.7 + A('reactions') / 200));
  st.ftRec = poisson(rt[15] * f * (A('aggression') / 70) * (A('stamina') / 70));
  st.dribPast = poisson(rt[16] * f * clamp(1.4 - (dq - 55) / 70, .4, 1.5));
  st.fouls = poisson(rt[17] * f * (A('aggression') / 65));
  st.defAct = st.tackles + st.ints + st.clear + st.blocks;
  if (R() < rt[18] * f * Math.pow(A('aggression') / 65, 1.3)) st.yellow = 1;
  st.touches = Math.round(st.passAtt * 1.18 + st.dribAtt + st.shots + st.recov * .6 + st.duelA * .3 + st.boxTouch * .4 + N(4, 2) * f);
  // --- 실점 ---
  let defMod = 1;
  if (role === 'GK') defMod = Math.exp(-((A('gkDiving') + A('gkReflexes') + A('gkPos') + A('gkHandling')) / 4 - 72) * .014);
  else defMod = 1 - (dq - 70) * .006 * DEFW[role] * f;
  const lamO = o.lamO * clamp(defMod, .6, 1.4);
  // 내가 퇴장당한 뒤 (10명): 상대 득점 기대가 커지고 우리 팀 득점은 줄어든다
  const redL = (st.redLeft || 0) / 90, extraO = redL ? poisson(o.lamO * redL * .5) : 0, lostT = redL ? -poisson(o.lamT * redL * .35) : 0;
  const oppG = poisson(lamO) + extraO;
  const concOn = binom(oppG - extraO, f);
  st.concOn = concOn; st.xgaOn = o.lamO * f * N(1, .2);
  if (o.minutes >= 60 && concOn === 0) st.cs = 1;
  if (role === 'GK') {
    st.sotFaced = Math.max(concOn, poisson(o.lamO * 2.9 * f));
    st.saves = st.sotFaced - concOn;
    st.xgotFaced = o.lamO * f * N(1.05, .25); if (st.xgotFaced < .05) st.xgotFaced = .05;
    st.gPrev = st.xgotFaced - concOn;
    st.claims = poisson(1.3 * f * (A('gkPos') / 70));
  }
  delete st.redLeft;
  return { st, gf: Math.max(goals, goals + others + lostT), ga: oppG, shots, redOff: red ? o.minutes : 0 };
}
function binom(n, p) { let k = 0; for (let i = 0; i < n; i++) if (R() < p) k++; return k; }
function shotSpot(type, xg) {
  // x: 0~100(가로), y: 골라인에서의 거리(m). v54: 기대 득점 모델(C.XG)에 맞는 위치 — 같은 xG면 비슷한 거리·각도
  if (C.XG) { const [dx, dy] = C.XG.spotFor(xg, { head: type === 'head', out: type === 'out' }, R); return [clamp(50 + dy / .68, 2, 98), Math.round(dx * 10) / 10]; }
  if (type === 'head') return [rnd(38, 62), rnd(4, 12)];
  if (type === 'out') return [rnd(18, 82), rnd(18, 31)];
  const dist = clamp(22 - xg * 26 + N(0, 2.5), 4, 17);
  return [clamp(N(50, 9 + dist), 22, 78), dist];
}
C.playerMatch = playerMatch;

// 평점 (FotMob 스타일) — v81.5: 내 선수와 다른 모든 선수(세계 경기 matchdb)가 같은 식 C.rateCore를 쓴다.
//  공통: 기준점 + 포지션 + 실력(경기에 나온 양 팀 선발 평균 OVR 대비) + 결과 + 골·도움 + 무실점·실점 + 카드 + PK 실축 + 교체 출전 압축
//  다른 점은 '경기력' 한 항목뿐: 세계 선수는 세부 기록이 없어 흔들림(평균 0 · 표준편차 0.3), 내 선수는 실제 경기 기록(기회 창출·슈팅·드리블·경합·수비·패스·선방)을
//  같은 크기(같은 실력 선수의 평균 대비 0, 표준편차 0.3)로 바꾼 값. 그래서 같은 실력·같은 결과면 평균 평점이 같다
const RBASE = 6.95, RSUB = 6.62, RPSD = .3; // v81.5: 전체 평점 +0.35 (FotMob 분포: 선발 평균 7.0 안팎, 교체 6.6~6.8)
const ROLEB = { GK: .06, CB: .12, FB: .1, DM: .16, CM: .11, AM: .03, W: -.02, ST: -.07 };
const GAM = { ST: .1, W: .07, AM: .07, CM: .03, DM: .015, FB: .015, CB: .01, GK: 0 };
const ATT = r => ['ST', 'W', 'AM'].includes(r);
C.gaW = (role, g, a) => g * (ATT(role) ? .82 : 1.05) + a * .62 + (g + a >= 2 ? .1 : 0);
C.rateCore = function (o) { // o: role, dev, res, start, f, g, a, y, red, pkf, cs, cn, perf
  const role = o.role, f = clamp(o.f, 0, 1), ga = C.gaW(role, o.g || 0, o.a || 0);
  const csB = o.cs ? ({ GK: .45, CB: .32, FB: .26, DM: .16, CM: .06 }[role] || 0) : 0, concP = (o.cn || 0) * ({ GK: .13, CB: .085, FB: .07, DM: .04, CM: .02 }[role] || 0);
  let r = RBASE + (ROLEB[role] || 0) + (o.dev || 0) * .033 + (o.res || 0) * .22 * (o.start ? 1 : Math.max(.35, f)) + ga - (GAM[role] || 0) + csB - concP - (o.y || 0) * .15 - (o.red || 0) * 1.2 - (o.pkf || 0) * .35 + (o.perf || 0);
  // 짧게 뛴 교체 선수: 실수(카드·실점)가 없으면 6점대 중반에 모인다 (골·도움 몫은 거의 그대로)
  if (!o.start) { r = RSUB + (r - ga - RSUB) * (.45 + .25 * f) + ga * .85; if (!o.y && !o.red && !o.cn) r = Math.max(r, RSUB - .35); }
  return Math.round(clamp(r, 4.5, 10) * 10) / 10;
};
C.ROLEB = ROLEB;
// 내 선수의 경기력(세부 기록) 점수 — 출전 시간이 짧으면 쌓은 기록(플러스)은 90분 쪽으로 늘려 준다(최대 1.5배), 실수는 그대로
function rateEv(role, st) {
  const f = Math.max(st.min, 10) / 90, n = k => st[k] || 0;
  let r = n('chances') * .09 + n('bigCh') * .12;
  r += n('sot') * .06 - (n('shots') - n('sot')) * .025;
  r += n('dribOk') * .07 - (n('dribAtt') - n('dribOk')) * .025;
  r += n('aerW') * .045 + n('duelW') * .025 - (n('duelA') - n('duelW')) * .018;
  r += n('tackles') * .065 + n('ints') * .07 + n('clear') * .03 + n('blocks') * .08 + n('recov') * .014 + n('ftRec') * .04;
  r -= n('disp') * .05 + n('dribPast') * .07 + n('fouls') * .03;
  if (n('passAtt') > 5) r += ((n('passOk') / n('passAtt') * 100) - RT[role][1]) * .012 * f;
  r += n('passOk') * .004 + n('thru') * .05 + n('longOk') * .015;
  if (role === 'GK') r += n('saves') * .17 + n('gPrev') * .35 + n('claims') * .04;
  return r;
}
// 같은 실력 선수의 평균 경기력 점수·편차 (90분, 양 팀 수준 = 내 OVR). [평균(OVR 75), OVR 1당 기울기, 표준편차] — tools/ratecal.js로 잰 값
const REV = { GK: [.938, .0181, .676], CB: [.735, .0204, .221], FB: [.684, .0228, .272], DM: [.802, .0237, .252], CM: [.739, .0253, .279], AM: [.62, .0264, .311], W: [.569, .0321, .324], ST: [.416, .0231, .276] };
C.rateEv = rateEv; C.REV = REV;
C.ratePerf = (role, st, ovr) => { const k = REV[role] || REV.CM, f = clamp(Math.max(st.min, 10) / 90, 0, 1), exp = (k[0] + k[1] * ((ovr || 75) - 75)) * f;
  let D = rateEv(role, st) - exp; if (st.min < 90) D *= clamp(Math.sqrt(90 / Math.max(st.min, 10)), 1, st.min < 15 ? 1.25 : 1.5); // 짧게 뛰면 기록 차이를 90분 쪽으로 늘린다 (잘한 몫·못한 몫 똑같이 — 세계 선수의 흔들림과 같은 크기)
  return D / k[2] * RPSD; };
function matchRating(p, st, res) {
  const role = roleOf(p);
  // 10분 미만은 평점 없음 — 단, 그 사이 골·도움을 올리면 예외로 평점을 준다
  if (st.min < 10 && !(st.goals || st.assists)) return 0;
  const ovr = C.ovrOf ? C.ovrOf(p) : 70, ref = st._ref != null ? st._ref : ovr; // _ref: 이 경기 양 팀 수준 (세계 선수 평점의 '양 팀 선발 평균 OVR'과 같은 기준)
  const perf = C.ratePerf(role, st, ovr) + N(0, .06);
  return C.rateCore({ role, dev: ovr - ref, res, start: !!st.starts, f: st.min / 90, g: st.goals || 0, a: st.assists || 0, y: st.yellow || 0, red: st.red || 0, pkf: (st.penTaken || 0) - (st.penGoals || 0), cs: st.cs || 0, cn: st.concOn || 0, perf });
}
C.matchRating = matchRating;
// v81.5: 예전 저장(평점 기준 +0.3 이전)을 새 기준으로 옮긴다 — 이번 시즌 세계 경기 누적·선수별 지난 시즌 평점·내 경기 기록·지난 시즌 기록
C.RSV = 2;
C.rsMigrate = function (S) {
  if (!S || (S.rsv || 0) >= C.RSV) return false; const D = .3, w = S.w;
  const add = v => typeof v === 'number' && v > 0 ? Math.round((v + D) * 100) / 100 : v;
  if (w) {
    const sq = L => { for (const e of L || []) if (Array.isArray(e) && e[12] > 0) e[12] = Math.round(e[12] + D * 100); };
    for (const id in w.clubs || {}) sq(w.clubs[id].sq); sq(w.fa);
    const walkAgg = o => { if (!o || typeof o !== 'object') return; for (const k in o) { const v = o[k]; if (k === 'agg' && v && typeof v === 'object') { for (const pid in v) { const a = v[pid]; if (Array.isArray(a) && a[1] > 0) a[8] += Math.round(D * 10) * a[1]; else if (a && typeof a === 'object' && a.apps > 0 && typeof a.rs === 'number') a.rs += D * a.apps; } } else if (v && typeof v === 'object' && !Array.isArray(v)) walkAgg(v); } };
    if (w.cal && w.cal.h) walkAgg({ h: w.cal.h });
    try { w._lagg = null; } catch (e) { /* */ }
  }
  const rec = m => { if (!m || typeof m !== 'object') return; if (m.rating > 0) m.rating = add(m.rating); if (m.tr > 0) m.tr = add(m.tr); if (m.st && m.st.ratingSum > 0) m.st.ratingSum = add(m.st.ratingSum); };
  const tot = t => { if (t && t.ratingSum > 0 && t.rated > 0) t.ratingSum = Math.round((t.ratingSum + D * t.rated) * 100) / 100; };
  const ss = S.ss; if (ss) { const seen = new Set(); for (const L of [ss.matches, ss.tmatches]) for (const m of L || []) if (!seen.has(m)) { seen.add(m); rec(m); }
    if (Array.isArray(ss.recent)) ss.recent = ss.recent.map(add); if (ss.yth && ss.yth.avg > 0) ss.yth.avg = add(ss.yth.avg); for (const k of ['total', 'youthTot']) tot(ss[k]);
    if (ss.mx) walkMx(ss.mx); }
  function walkMx(o) { if (o && o.P) for (const a of Object.values(o.P || {})) if (a && a.apps > 0 && typeof a.rs === 'number') a.rs += D * a.apps; }
  for (const h of S.hist || []) { for (const k of ['rating', 'ratingW', 'youthRating']) if (h[k] > 0) h[k] = add(h[k]); for (const k of ['total', 'youth', 'cup', 'cont', 'lg', 'nt']) tot(h[k]); }
  if (S.wc && Array.isArray(S.wc.prevTail)) for (const m of S.wc.prevTail) rec(m);
  S.rsv = C.RSV; return true;
};
// v76: 평점 이유 — matchRating과 같은 항목을 묶어서 '올린 요인 · 깎은 요인'을 큰 순서로 (경기 기록 칩용, 무작위 흔들림은 제외)
C.rateParts = function (pos, st, res) { // v81.5: C.rateCore와 같은 무게 — 공통 항목(결과·골·도움·무실점·카드·PK)은 그대로, 경기 기록 항목은 경기력 환산 비율로
  if (!st || !st.min) return { up: [], dn: [] };
  const role = C.ROLE[pos] || 'CM', f = Math.max(st.min, 10) / 90, att = ATT(role), P = [], sub = !st.starts, kS = sub ? .45 + .25 * clamp(st.min / 90, 0, 1) : 1;
  const k = REV[role] || REV.CM, ev = RPSD / k[2] * (st.min < 90 ? clamp(Math.sqrt(90 / Math.max(st.min, 10)), 1, st.min < 15 ? 1.25 : 1.5) : 1) * kS;
  const a = (v, t, raw) => { if (v) P.push([raw ? v : v * ev, t]); }, n = q => st[q] || 0;
  a(n('goals') * (att ? .82 : 1.05) * (sub ? .85 : 1), n('goals') >= 3 ? `해트트릭 (${n('goals')}골)` : n('goals') === 2 ? '멀티골' : '득점', 1);
  a(n('assists') * .62 * (sub ? .85 : 1), n('assists') >= 2 ? `도움 ${n('assists')}개` : '도움', 1);
  a(n('chances') * .09 + n('bigCh') * .12, `기회 창출 ${n('chances')}회${n('bigCh') ? ` (결정적 ${n('bigCh')})` : ''}`);
  const sh = n('sot') * .06 - (n('shots') - n('sot')) * .025; a(sh, sh >= 0 ? `유효 슈팅 ${n('sot')}/${n('shots')}` : `슈팅 ${n('shots')}회 중 유효 ${n('sot')}`);
  a(-(n('penTaken') - n('penGoals')) * .35 * kS, 'PK 실축', 1);
  const db = n('dribOk') * .07 - (n('dribAtt') - n('dribOk')) * .025; a(db, `드리블 ${n('dribOk')}/${n('dribAtt')}`);
  const du = n('aerW') * .045 + n('duelW') * .025 - (n('duelA') - n('duelW')) * .018; a(du, `볼 경합 ${n('duelW')}/${n('duelA')}`);
  { const D = [['태클', n('tackles'), .065], ['가로채기', n('ints'), .07], ['걷어내기', n('clear'), .03], ['슈팅 블록', n('blocks'), .08], ['볼 회수', n('recov'), .014], ['전방 압박 회수', n('ftRec'), .04]].filter(x => x[1]).sort((x, y) => y[1] * y[2] - x[1] * x[2]);
    a(D.reduce((t, x) => t + x[1] * x[2], 0), '수비 기여 (' + D.slice(0, 2).map(x => `${x[0]} ${x[1]}`).join(' · ') + ')'); }
  a(-n('disp') * .05, `볼 소유권 상실 ${n('disp')}회`); a(-n('dribPast') * .07, `돌파 허용 ${n('dribPast')}회`); a(-n('fouls') * .03, `반칙 ${n('fouls')}회`);
  a(-n('yellow') * .15 * kS, '경고', 1); a(-n('red') * 1.2 * kS, '퇴장', 1);
  let ps = n('passOk') * .004 + n('thru') * .05 + n('longOk') * .015; const pr = n('passAtt') ? n('passOk') / n('passAtt') * 100 : 0;
  if (n('passAtt') > 5) ps += (pr - RT[role][1]) * .012 * f; a(ps, `패스 정확도 ${Math.round(pr)}%${n('thru') ? ` · 스루패스 ${n('thru')}` : ''}`);
  a((res || 0) * .22 * (sub ? Math.max(.35, f) * kS : 1), res > 0 ? '팀 승리' : '팀 패배', 1);
  if (['GK', 'CB', 'FB', 'DM', 'CM'].includes(role)) { a(st.cs ? ({ GK: .45, CB: .32, FB: .26, DM: .16, CM: .06 }[role] || 0) * kS : 0, '무실점', 1); a(-n('concOn') * ({ GK: .13, CB: .085, FB: .07, DM: .04, CM: .02 }[role] || 0) * kS, `출전 중 ${n('concOn')}실점`, 1); }
  if (role === 'GK') a(n('saves') * .17 + n('gPrev') * .35 + n('claims') * .04, `선방 ${n('saves')}회`);
  const up = P.filter(x => x[0] >= .1).sort((x, y) => y[0] - x[0]).slice(0, 3).map(x => x[1]);
  const dn = P.filter(x => x[0] <= -.08).sort((x, y) => x[0] - y[0]).slice(0, 3).map(x => x[1]);
  return { up, dn };
};

// ---------- 스쿼드 내 역할 ----------
const ROLELABEL = { key: '핵심 선수', starter: '주전', rotation: '로테이션', backup: '백업', reserve: '스쿼드 외', youth: '유스' };
C.ROLELABEL = ROLELABEL;
// v70: 내 선수도 여러 자리 중 감독이 쓸 자리에 선다 — 주 포지션 + 숙련 40 이상(가능·능숙) 자리를 비교해 서열이 가장 좋은 곳
const famPenAt = (p, q) => { const f = p.fam && p.fam[q] != null ? p.fam[q] : (q === p.pos ? 100 : 0); return f >= 65 ? 0 : Math.round((65 - f) / 65 * 6); };
C.famPenAt = famPenAt;
C.effAt = (p, q) => C.ovrOf(p, q) + C.modSum(p) - famPenAt(p, q);
// v83: 이번 시즌 구단 포메이션(감독 주·보조)에 있는 자리 — 내가 설 자리는 이 안에서만 고른다 (기록·라인업·숙련도가 모두 같은 자리)
C.formPos = (w, cid) => { const M = C.mgrOf ? C.mgrOf(w, cid) : null, FS = C.FORMS || {}, out = new Set(); if (M && C.mgrStyle) try { C.mgrStyle(M, (w.clubs[cid] || {}).nat); } catch (e) {}
  for (const f of M ? [M.f, M.f2] : ['4-2-3-1']) for (const x of FS[f] || []) out.add(x[0]); return out.size ? out : null; };
C.fitPos = (q, set) => { if (!set || set.has(q)) return q; const NB = (C.NEARPOS || {})[q] || {}, sd = z => /^L/.test(z) ? 'L' : /^R/.test(z) ? 'R' : 'C'; let b = null, bv = -1;
  for (const k of set) { if (k === 'GK') continue; const v = (NB[k] || 0) + (sd(k) === sd(q) ? .05 : 0); if (v > bv) { bv = v; b = k; } } return b || q; };
C.posCands = S => { const p = S.p; if (p.pos === 'GK') return ['GK']; const F = C.famOf(p), L = [p.pos]; for (const q of Object.keys(F).sort((a, b) => F[b] - F[a])) if (q !== p.pos && q !== 'GK' && F[q] >= 40 && L.length < 5) L.push(q);
  const PP = S.wc && S.wc.posPlan; if (PP && PP.club === S.car.club && PP.q && !L.includes(PP.q) && PP.q !== 'GK' && (!PP.until || !S.w.cal || PP.until > S.w.cal.d)) L.push(PP.q); // v73: 감독 구상 자리는 미숙해도 후보
  return L; };
// 주 포지션이 아닌 자리는 조금 덜 고려된다. 감독과 정한 자리(posPlan)·내가 원한 자리(posPref)는 치우침
C.posBias = (S, q) => { const W = S.wc || {}; let b = (q === S.p.pos ? 0 : -1.2) + (C.WC && C.WC.capOn && C.WC.capOn(S) ? .8 : W.vcap && W.vcap.club === S.car.club ? .3 : 0); /* 주장은 감독이 웬만해선 빼지 않는다 */ if (W.posPlan && W.posPlan.q === q && W.posPlan.club === S.car.club && (!W.posPlan.until || !S.w.cal || W.posPlan.until > S.w.cal.d)) b += 4.5; /* v83: 감독이 정한 자리는 실제로 그 자리에 세운다 */ if (W.posPref && W.posPref.club === S.car.club && W.posPref.q !== q) b -= 1.4; return b; };
const RKX = ['reserve', 'backup', 'rotation', 'starter', 'key'];
function squadRole(S, clubId) {
  const FP = S.w && clubId ? C.formPos(S.w, clubId) : null, L = [...new Set(C.posCands(S).map(q => C.fitPos(q, FP)))]; let best = null;
  for (const q of L) { const r = squadRole1(S, clubId, q); r.pos = q; const sc = RKX.indexOf(r.role) * 10 - r.rank + (q === S.p.pos ? .5 : 0); if (!best || sc > best.sc) { best = r; best.sc = sc; } }
  return best;
}
function squadRole1(S, clubId, q0) {
  const p = S.p, c = S.w.clubs[clubId], q = q0 || p.pos, slot = C.SLOT[q];
  const me = C.effAt(p, q) + C.posBias(S, q) + (S.car.trust - 50) * .06 + (S.car.formAdj || 0) + (S.car.bias || 0) + (S.wc ? clamp(S.wc.rb || 0, -3, 3) : 0) // 월드 커리어: 감독과의 관계가 작은 치우침으로
    + (S.wc && C.perfEdge && S.hist ? C.perfEdge(S, c) : 0); // v60: 직전·이번 시즌 활약(평점·출전·수상)도 서열에 들어간다 — 리그 베스트가 다음 시즌 갑자기 백업이 되지 않게
  const riv = c.lite ? C.liteRivals(c, slot, S.w.year) : c.sq.filter(e => C.SLOT[e[1]] === slot).map(e => e[2]).sort((a, b) => b - a);
  const rank = riv.filter(v => v > me + .5).length;
  const n = C.SLOTN[slot];
  let role = rank < n ? (me >= c.str + 3 ? 'key' : 'starter') : rank === n ? 'rotation' : rank === n + 1 ? 'backup' : 'reserve';
  // 선수층이 얇아도 팀 수준에 한참 못 미치면 주전이 될 수 없다
  const RK = ['reserve', 'backup', 'rotation', 'starter', 'key'], gap = me - c.str;
  const cap = gap < -12 ? 0 : gap < -8 ? 1 : gap < -5 ? 2 : 4;
  if (RK.indexOf(role) > cap) role = RK[cap];
  return { role, rank, n, rivals: riv.slice(0, n + 2), me };
}
C.squadRole = squadRole;
const STARTP = { key: .94, starter: .86, rotation: .46, backup: .16, reserve: .04 };
const SUBP = { key: .8, starter: .65, rotation: .6, backup: .42, reserve: .14 };

// ---------- 시즌 준비 ----------
function clubOf(S) { return S.w.clubs[S.car.club]; }
C.clubOf = clubOf;
function leagueOf(S, id) { const c = S.w.clubs[id || S.car.club]; return c && c.lg ? S.w.lg[c.lg] : null; }
C.leagueOf = leagueOf;

// 내 시즌 = 내 리그 달력 기준 한 시즌 (유럽식: 8월 2일 ~ 다음 8월 1일, 캘린더식: 1월 2일 ~ 다음 1월 1일).
// 세계 달력(calendar.js)이 모든 경기를 날짜대로 치르고, 내 구단 경기·국가대표·유스 경기만 내가 직접 뛴다
function seasonWindow(nat, today) {
  const cy = C.calType(nat) === 'cy', [ty] = ymdOf(today);
  let end = cy ? day(ty + 1, 1, 2) : (today < day(ty, 8, 2) ? day(ty, 8, 2) : day(ty + 1, 8, 2));
  if (end - today < 25) end = cy ? day(ty + 2, 1, 2) : end + (day(ty + 1, 8, 2) - day(ty, 8, 2));
  // 시즌 중간 휴식기·이적시장: 유럽식은 1월 1일, 캘린더식은 7월 1일
  const cands = [ty, ty + 1, ty + 2].map(y => cy ? day(y, 7, 1) : day(y, 1, 1));
  const split = cands.find(x => x > today + 20 && x < end - 20) || null;
  return { start: today, end, split, cy };
}
C.seasonWindow = seasonWindow;
function setupSeason(S) {
  const w = S.w, p = S.p, car = S.car;
  if (!w.cal) C.calInit(S);
  const club = clubOf(S), lg = leagueOf(S);
  const nat = lg ? lg.nation : club.nat;
  const win = seasonWindow(nat, w.cal.d + 1);
  const LS = lg ? w.cal.lg[lg.id] : null;
  const label = LS && LS.start < win.end ? LS.label : C.wLabel(w.year);
  const ss = { year: w.year, label, club: club.id, status: car.status, start: win.start, end: win.end, split: win.split, cy: win.cy, on: true, half: win.split ? 1 : 2, matches: [], tables: {}, alive: {}, cont: null, inj: 0, susp: 0, yellows: 0, events: [], moments: [], momentsLeft: 0, trustStart: car.trust, ufx: [], ui: 0, lgId: lg ? lg.id : null, nat };
  S.ss = ss;
  car.bias = N(0, 1.8); // 이번 시즌 감독이 나를 얼마나 선호하는지
  car.formAdj = clamp((p.morale - 60) / 25, -1.2, 1.2); // 사기가 시즌 초반 폼을 정한다
  if (LS) { ss.tables[lg.id] = LS.tb; ss.lgFmt = C.lgFormat(lg); }
  // 유스 리그 (유스 선수, 또는 출전이 적은 21세 이하 1군 선수의 U21·B팀 경기)
  // v59: 리저브(2군) 경기 일정은 1군 선수에게도 만들어 두고, 실제로 뛸 자격(스쿼드 외·출전 부족한 로테이션·명단 제외가 이어진 선수)이 있을 때만 보여 주고 치른다
  ss.reserve = car.status !== 'youth' && car.status !== 'free';
  if (car.status === 'youth' || ss.reserve) {
    const a = Math.max(win.start + 7, LS ? LS.start : win.start), b = Math.min(win.end - 10, LS ? LS.end : win.end - 30);
    for (let i = 0; i < 22 && b > a; i++) ss.ufx.push({ d: nextDow(a + Math.round(i * (b - a) / 22), 0), k: 'Y' });
  }
  // 국내 컵: 이번 시즌 안에 열리는 우리나라 컵 (전 라운드 대진, 리그 등급에 맞는 라운드부터)
  for (const k in w.cal.cup) {
    const st = w.cal.cup[k]; if (st.nat !== nat || st.dates[st.dates.length - 1] < win.start || st.dates[0] >= win.end) continue;
    const e = C.cupEntry(st, club.id); if (e < 0 && !st.alive.includes(club.id)) continue;
    const kk = st.kind === 'cup' ? 'C' : 'LC';
    ss.alive[kk] = true; ss[kk === 'C' ? 'cupName' : 'lcupName'] = st.n; ss[kk === 'C' ? 'cupKey' : 'lcupKey'] = k;
  }
  // 국가대표
  setupNational(S, ss);
  ss.ufx.sort((a, b) => a.d - b.d);
  // 출전 확률 계산용 역할
  updateRole(S, true); // 새 시즌: 서열로 다시 정한다
  ss.penTaker = isPenTaker(S); ss.fkTaker = isFkTaker(S);
  ss.momentsLeft = momentQuota(S);
  return ss;
}
C.setupSeason = setupSeason;
function momentQuota(S) { const r = S.ss.role; const m = { off: 0, low: .5, normal: 1, high: 1.8 }[C.cfg.moments]; const base = S.car.status === 'youth' ? 1 : ({ key: 2, starter: 2, rotation: 1, backup: 1, reserve: 0 })[r] || 1; return m === 0 ? 0 : Math.max(m >= 1 ? base : 0, Math.round(base * (m == null ? 1 : m))); }
function updateRole(S, fresh) {
  const ss = S.ss;
  if (S.car.status === 'youth') {
    const sr = squadRole(S, S.car.club);
    ss.role = 'youth'; ss.sr = sr;
    // 1군 데뷔 확률: 1군 언저리 수준(팀 전력 −10)과의 차이로 결정
    const gap = sr.me - (S.w.clubs[S.car.club].str - 10);
    ss.fteam = clamp(.36 * Math.exp(gap * .11), .035, .7);
    // 가끔 감독이 유스를 과감하게 기용하는 시즌 (깜짝 신성)
    if (ss.breakout == null) { ss.breakout = gap > -17 && R() < .22 && !(S.wc && S.p.age <= 15); if (ss.breakout) { S.p.mods.push({ ovr: 5, seasons: 1, why: '겁 없는 신예' }); if (C.news) C.news(S, `감독, "${S.p.name}은 이번 시즌 1군에서 기회를 받을 것"`, 'youth', true); } }
    if (ss.breakout) ss.fteam = clamp(ss.fteam * 2.6 + .12, 0, .8);
    if (S.wc && S.p.age <= 15) { ss.fteam = 0; ss.breakout = false; } // 월드 커리어 아카데미(14·15세): 1군 기회 없음
  } else {
    const before = ss.role, sr = squadRole(S, S.car.club); ss.role = sr.role; ss.sr = sr;
    // 약속받은 역할이 살아 있으면 그 역할 (입단 직후 서열이 낮게 나와도)
    const P = S.car.prom; if (P && P.club === S.car.club && !P.off && (P.n || 0) < 34 && (!P.lb || P.lb === ss.label || (P.n || 0) < 8) && (RKI[P.role] || 0) > (RKI[ss.role] || 0)) ss.role = P.role;
    // v55: 데려온 첫 시즌은 최소 '백업' (사 와 놓고 아예 안 쓰는 일 없게). 그 뒤 기대에 못 미치면 스쿼드 외로
    if (ss.role === 'reserve' && S.car.status !== 'loan' && (S.car.years || 0) === 0 && S.car.joined != null) { ss.role = 'backup'; ss.newGrace = 1; }
    // v81.6: 시즌 중(사건 선택·후반기 시작 등)에는 역할이 한꺼번에 뒤집히지 않는다 — 한 번에 한 칸씩, 최근 선발로 잘 뛰고 있으면 내리지 않는다
    const prev = ss._roleK || before, ci = RKX.indexOf(prev), ti = RKX.indexOf(ss.role);
    if (!fresh && prev && ci >= 0 && ti >= 0 && ti !== ci && ss.club === S.car.club) {
      let nw = ti > ci ? ci + 1 : ci - 1;
      if (ti < ci && C.PV && C.PV.form) { const f = C.PV.form(S, 8); if (f.games >= 4 && f.start >= .5 && f.rel >= -.05) nw = ci; }
      const L = S.wc && S.wc.roleLock, d0 = S.w.cal ? S.w.cal.d : 0; if (L && L.club === S.car.club && d0 < L.until && nw < RKX.indexOf(L.role)) nw = Math.max(nw, Math.min(ci, RKX.indexOf(L.role)));
      ss.role = RKX[nw];
    }
    // v83: 새 시즌 서열 재정리 — 지난 시즌 같은 구단에서 리그 선발로 자리 잡은 선수(선발 55% 이상·평점 6.7 이상)는 한 번에 한 칸까지만 내려간다.
    // 세계 선수들이 직전 선발(prevXI)·감독 선호(핵심 선수)로 자리를 지키는 것과 같은 식 (주전이 하루아침에 백업이 되지 않는다)
    if (fresh && S.hist && S.hist.length && ss.club === S.car.club) { const r = S.hist[S.hist.length - 1];
      if (r && r.club === S.car.club && r.status !== 'youth' && r.role && RKX.indexOf(r.role) >= 2) { const L = (r.log || []).filter(l => l.c === 'league' && (!l.cl || l.cl === r.club)), n = L.length, sh = n ? L.filter(l => l.st).length / n : 0;
        if (n >= 8 && sh >= .55 && (r.rating || 0) >= 6.7) { const fl = RKX.indexOf(r.role) - 1; if (RKX.indexOf(ss.role) < fl) ss.role = RKX[fl]; if (sh >= .6 && !ss.xs) ss.xs = 'S'; } } }
    ss._roleK = ss.role;
  }
}
C.updateRole = updateRole;
function isPenTaker(S) { if (S.car && S.car.kick >= 1 && S.ss && ['key', 'starter', 'rotation'].includes(S.ss.role)) return true; const a = S.p.a, r = roleOf(S.p); return a.penalties >= (['ST', 'AM', 'W'].includes(r) ? 68 : 80) && ['key', 'starter'].includes(S.ss.role); }
function isFkTaker(S) { if (S.car && S.car.kick >= 2 && S.ss && ['key', 'starter', 'rotation'].includes(S.ss.role)) return true; const a = S.p.a; return (a.fkAcc + a.curve) / 2 >= 74 && ['key', 'starter'].includes(S.ss.role); }

// 대륙 대회 구성
// 국가대표 일정
function setupNational(S, ss) {
  const p = S.p;
  const pools = C.nationPools(S.w); ss.pools = pools;
  const pool = pools[p.nat];
  const g = C.NTG[p.pos];
  const me = C.effOvr(p) + (S.wc && S.wc.rel ? clamp((S.wc.rel.nt || 0) * 2, -2, 2) : 0); // 월드 커리어: 대표팀 감독과의 관계
  const arr = pool ? pool[g] : [];
  const rank = arr.filter(v => v > me).length;
  const [squadN, startN] = C.NTSLOTS[g];
  ss.ntStr = C.nationStrength(pool);
  ss.ntRank = rank;
  const age = p.age;
  if (rank < squadN && me >= 58) ss.nt = { lvl: 'A', start: rank < startN ? .85 : rank < startN + 2 ? .45 : .18 };
  else if (age <= 20 && me >= ss.ntStr - 20) ss.nt = { lvl: age <= 17 ? 'U17' : 'U20', start: me >= ss.ntStr - 14 ? .85 : .5 };
  else if (age <= 22 && me >= ss.ntStr - 15) ss.nt = { lvl: 'U21', start: .7 };
  else ss.nt = null;
  if (!ss.nt) return;
  if (ss.nt.lvl === 'A') return; // A대표: 세계 달력의 A매치(네이션스리그·친선전)로 치른다
  // A매치 기간 (9·10·11·3·6월)에 두 경기씩: 이번 시즌 기간 안의 날짜만
  const wins = [[9, 5], [9, 9], [10, 10], [10, 14], [11, 14], [11, 18], [3, 26], [3, 30], [6, 6], [6, 10]];
  const [y0] = ymdOf(ss.start);
  for (const yy of [y0, y0 + 1]) wins.forEach(([m, d], i) => { const dd = day(yy, m, d); if (dd >= ss.start && dd < ss.end) ss.ufx.push({ d: dd, k: 'N', r: i }); });
}

// v55 대표팀 재평가: A매치 기간·대회 시작마다 최근 폼(소속팀 평점·출전 비중)을 더해 다시 고른다
// 매치데이 명단: 월드컵·유로 26명 전원, 아시안컵·코파·네이션스컵·예선·네이션스리그·친선전 23명 (그 밖은 관중석)
const MD23 = { GK: 3, DEF: 8, MID: 7, ATT: 5 };
C.ntMd26 = k => ['WC', 'EURO'].includes(k);
function ntReeval(S, d) {
  const ss = S.ss, p = S.p; if (!ss || !ss.pools || S.mode === 'world') return;
  if (ss.ntEvalD != null && Math.abs(d - ss.ntEvalD) < 20) return; ss.ntEvalD = d;
  const pool = ss.pools[p.nat]; if (!pool) return;
  const g = C.NTG[p.pos], arr = pool[g] || [], [squadN, startN] = C.NTSLOTS[g];
  const recent = ss.matches.filter(m => m.d != null && m.d <= d && m.d > d - 80 && !['nt', 'ntY', 'youth'].includes(m.comp));
  const rated = recent.filter(m => m.played && m.rating), avg = rated.length ? C.ratingW(rated) : null; // v61: 출전 시간 가중
  let form = avg == null ? (recent.length >= 4 ? -3 : 0) : clamp((avg - 7.1) * 4.5, -4, 6);
  if (recent.length >= 4) { const sh = recent.filter(m => m.played).length / recent.length; if (sh < .35) form -= 2.5; else if (sh > .8) form += .8; }
  const me = C.effOvr(p) + (S.wc && S.wc.rel ? clamp((S.wc.rel.nt || 0) * 2, -2, 2) : 0) + form;
  const rank = arr.filter(v => v > me).length, was = ss.nt && ss.nt.lvl === 'A';
  ss.ntForm = Math.round(form * 10) / 10; ss.ntRank = rank;
  if (rank < squadN && C.effOvr(p) >= 58) { ss.nt = { lvl: 'A', start: rank < startN ? .85 : rank < startN + 2 ? .45 : .18, md: rank < (MD23[g] || 5) ? 1 : .35 };
    if (!was && C.news) C.news(S, `${p.name}, ${C.natName(p.nat)} 대표팀 발탁${form >= 2 ? ' — 최근 활약을 인정받았다' : ''}`, 'good', true); }
  else if (was) { ss.nt = null; if (C.news) C.news(S, `${p.name}, ${C.natName(p.nat)} 대표팀 명단 제외${form <= -1.5 ? ' — 최근 폼이 아쉬웠다' : ''}`, 'bad', true); }
}
C.ntReeval = ntReeval;
// v58 포지션 숙련도: 보통은 주 포지션 + 2~3개 (주로 뛰는 사이드가 있다). 양발·약발 4성 이상이면 반대편도.
// 아주 드물게(3%) 골키퍼 말고 거의 다 뛰는 멀티 플레이어. 능력치가 그 자리와 맞지 않으면 한 단계 낮춘다
const FAMNB = {
  GK: [], CB: [['CDM', .45, 40, 80], ['FB', .35, 25, 62]],
  LB: [['LWB', .9, 68, 96], ['LM', .3, 25, 58], ['CB', .3, 22, 55]], RB: [['RWB', .9, 68, 96], ['RM', .3, 25, 58], ['CB', .3, 22, 55]],
  LWB: [['LB', .9, 65, 93], ['LM', .6, 42, 80], ['LW', .3, 22, 52]], RWB: [['RB', .9, 65, 93], ['RM', .6, 42, 80], ['RW', .3, 22, 52]],
  CDM: [['CM', .85, 58, 90], ['CB', .45, 28, 66]], CM: [['CDM', .55, 42, 85], ['CAM', .55, 42, 85], ['M', .15, 18, 45]],
  CAM: [['CM', .5, 40, 80], ['W', .6, 42, 85], ['ST', .3, 22, 58]],
  LM: [['LW', .85, 60, 92], ['LWB', .3, 22, 55], ['CM', .22, 18, 48]], RM: [['RW', .85, 60, 92], ['RWB', .3, 22, 55], ['CM', .22, 18, 48]],
  LW: [['LM', .7, 50, 88], ['ST', .35, 28, 65], ['CAM', .35, 28, 65]], RW: [['RM', .7, 50, 88], ['ST', .35, 28, 65], ['CAM', .35, 28, 65]],
  ST: [['W', .4, 30, 70], ['CAM', .35, 28, 65]]
};
const FAMMIR = { LB: 'RB', RB: 'LB', LWB: 'RWB', RWB: 'LWB', LM: 'RM', RM: 'LM', LW: 'RW', RW: 'LW' };
C.famGen = function (p) {
  const o = C.ovrOf(p), main = p.pos, f = { [main]: 100 }, rr = Math.random, rn = (a, b) => a + rr() * (b - a);
  const right = p.foot !== 'L', side = k => k === 'FB' ? (right ? 'RB' : 'LB') : k === 'M' ? (right ? 'RM' : 'LM') : k === 'W' ? ((rr() < .6) === right ? 'RW' : 'LW') : k;
  const fit = x => { const d = C.ovrOf(p, x) - o; return d < -11 ? null : d < -5 ? -15 : 0; };
  const put = (x, v) => { if (x === main || !C.POS.includes(x)) return; const g = fit(x); if (g == null) return; v = Math.round(v + g); if (v >= 15) f[x] = Math.max(f[x] || 0, Math.min(97, v)); };
  if (main !== 'GK' && rr() < .03) { for (const x of C.POS) if (x !== 'GK' && x !== main) put(x, rn(42, 72)); return f; }
  for (const [k, pr, a, b] of FAMNB[main] || []) if (rr() < pr) put(side(k), rn(a, b));
  const mir = FAMMIR[main], wk = p.weak || 2;
  if (mir) { if (wk >= 5 || p.foot === 'B') put(mir, rn(65, 88)); else if (wk >= 4 && rr() < .8) put(mir, rn(40, 66)); else if (rr() < .15) put(mir, rn(15, 40)); }
  // 보통 2~3개, 많아야 4개
  const L = Object.entries(f).filter(([x]) => x !== main).sort((a, b) => b[1] - a[1]), cap = rr() < .75 ? 2 : 3; // 주 포지션 포함 보통 2~3개, 많아야 4개
  for (const [x] of L.slice(cap)) delete f[x];
  return f;
};
// v60: 데이터에 다른 포지션 정보가 없는 선수(새로 생긴 유망주 등)도 주 포지션 하나만 뛰지 않는다 — 선수 ID로 고정된 2~3개 소화 포지션
C.altPosGen = function (pid, pos) {
  if (!pos || pos === 'GK') return [];
  let hv = 17; const hs = String(pid) + pos; for (let i = 0; i < hs.length; i++) hv = (hv * 31 + hs.charCodeAt(i)) % 1000003;
  const rr = () => { hv = (hv * 1103515245 + 12345) % 2147483648; return hv / 2147483648; };
  const right = rr() < .72, side = k => k === 'FB' ? (right ? 'RB' : 'LB') : k === 'M' ? (right ? 'RM' : 'LM') : k === 'W' ? (right ? 'RW' : 'LW') : k;
  const out = []; for (const [k, pr] of FAMNB[pos] || []) if (rr() < Math.min(.95, pr + .15)) { const x = side(k); if (x !== pos && !out.includes(x)) out.push(x); }
  const mir = FAMMIR[pos]; if (mir && rr() < .3 && !out.includes(mir)) out.push(mir);
  if (!out.length && FAMNB[pos] && FAMNB[pos][0]) out.push(side(FAMNB[pos][0][0]));
  return out.slice(0, rr() < .6 ? 2 : 3).map(x => x === 'CDM' ? 'DM' : x === 'CAM' ? 'AM' : x);
};
C.famOf = function (p) {
  if (p.fam && p.famV === 58) { if (p.fam[p.pos] == null) p.fam[p.pos] = 25; return p.fam; }
  const g = C.famGen(p);
  if (p.fam) for (const x in p.fam) if (p.fam[x] > 36 && x !== p.pos) g[x] = Math.max(g[x] || 0, p.fam[x]); // 예전 저장: 실제로 뛰며 익힌 자리는 남긴다
  if (p.prevPos && p.prevPos !== p.pos) g[p.prevPos] = Math.max(g[p.prevPos] || 0, 85);
  p.famV = 58; return (p.fam = g);
};
// 경기에서 실제로 선 자리(rec.pp)에서 뛴 시간·평점만큼 익숙해진다 (미숙 → 익숙 → 능숙). 한 시즌 주전이면 대략 미숙 → 능숙
C.famSync = function (S, skip) {
  const ss = S.ss, p = S.p; if (!ss || !p) return; const F = C.famOf(p), NB = C.NEARPOS || {}, N = ss.posN = ss.posN || {};
  if (!ss.posV2) { ss.posV2 = 1; ss.posN = {}; for (const m of ss.matches) if (m.played && m.ppd && m.comp !== 'youth' && (m.start || (m.min || 0) >= 45)) { const q = m.pp || p.pos; ss.posN[q] = (ss.posN[q] || 0) + 1; } return C.famSync(S, skip); } /* v83: 실제 라인업 자리로 다시 센다 */
  for (const m of ss.matches) { if (!m.played || m.ppd || m === skip) continue; /* v83: 라인업에서 자리가 정해지기 전의 경기는 세지 않는다 */ m.ppd = 1; const q = m.pp || p.pos; if (!q) continue;
    const g = (m.min || 0) / 90 * clamp(2.6 + ((m.rating || 6.9) - 6.9) * 2.2, .6, 5.5), old = F[q] || 0; F[q] = Math.min(100, old + g);
    if (m.comp !== 'youth' && (m.start || (m.min || 0) >= 45)) N[q] = (N[q] || 0) + 1;
    // v70: 아주 가까운 자리도 조금 익숙해진다 (CDM에서 계속 뛰면 CM·CB 쪽으로 분화)
    if (q !== 'GK' && (F[q] || 0) >= 40) for (const k in NB[q] || {}) if (NB[q][k] >= .9 && k !== p.pos && (F[k] || 0) < 45) F[k] = Math.min(45, (F[k] || 0) + g * .1);
    const L0 = C.FAMLV(old)[0], L1 = C.FAMLV(F[q])[0]; if (L0 !== L1 && F[q] >= 15 && C.news) C.news(S, `${p.name}, ${q} 자리가 ${L1} 단계가 됐다`, 'info', false); }
};
// v70: 시즌 끝 — 안 쓴 자리는 줄고(능숙한 다른 자리는 많아야 2개: 덜 쓴 쪽이 더 빨리 준다), 한 시즌 대부분을 다른 자리에서 뛰었으면 주 포지션 변경을 묻는다
C.famSeason = function (S) {
  const ss = S.ss, p = S.p; if (!ss || !p || p.pos === 'GK') return; C.famSync(S); const F = C.famOf(p), N = ss.posN || {}, main = p.pos;
  let bq = null, bn = 0, tot = 0; for (const q in N) { tot += N[q]; if (q !== main && N[q] > bn) { bn = N[q]; bq = q; } }
  if (bq && bn >= 15 && bn >= tot * .55 && (F[bq] || 0) >= 75 && S.wc) S.wc.q.push({ id: 'posSwitch', q: bq, n: bn, tot, force: 1 });
  const hi = Object.keys(F).filter(q => q !== main && F[q] >= 65).sort((a, b) => (N[b] || 0) - (N[a] || 0) || F[b] - F[a]);
  // v73: 한 자리에 자리 잡으면(그 자리 선발이 60% 이상) 다른 자리는 더 빨리 줄고, 몇 시즌 연속 안 뛴 자리는 지운다 (3시즌 · 자연스러운 자리는 4시즌)
  const settled = tot >= 12 && (N[main] || 0) >= tot * .6, IDL = p.famIdle = p.famIdle || {};
  for (const q of Object.keys(F)) { if (q === main) { delete IDL[q]; continue; } const n = N[q] || 0; let d = n >= 6 ? 0 : n >= 3 ? 3 : n ? 6 : 10; if (settled && n < 3) d += 5; if (hi.indexOf(q) >= 2) d += 8;
    IDL[q] = n ? 0 : (IDL[q] || 0) + 1; F[q] = Math.max(0, F[q] - d);
    if (F[q] < 12 || IDL[q] >= (F[q] >= 90 ? 4 : 3)) { if (F[q] >= 15 && C.news) C.news(S, `${p.name}, 오래 뛰지 않은 ${q} 자리를 잊었다`, 'info', false); delete F[q]; delete IDL[q]; } }
  for (const q in IDL) if (F[q] == null) delete IDL[q];
};
// ---------- 시즌 진행 ----------
// hooks.moment(ctx) → Promise<{goal?, saved?, ok}>  (없으면 자동 처리)
// untilDay 전날까지 세계 달력을 진행 (내 경기는 달력 안에서 치른다)
async function simUntil(S, untilDay, hooks, onDay, stop) {
  S.ss.on = true;
  await C.calRun(S, untilDay - 1, hooks, onDay, stop);
}
C.simUntil = simUntil;
const halfEnd = S => S.ss.half === 1 && S.ss.split ? S.ss.split : S.ss.end;
C.halfEnd = halfEnd;
// 이번 시즌 내 일정 (화면용·남은 경기 계산용): 리그·컵·대륙 대회·국가대표·유스
function userFixtures(S) {
  const ss = S.ss, w = S.w; if (!ss || !w.cal) return [];
  const me = ss.club, mi = C.cix(w, me), out = [];
  const inWin = d => d >= ss.start && d < ss.end;
  const LS = ss.lgId && w.cal.lg[ss.lgId];
  if (LS && LS.splitDone && !LS.top && LS.R[LS.nreg]) try { // v81.6: 예전 저장 — 스플릿 첫 라운드 대진에서 내 그룹을 찾고, 선두 구단이 있으면 상위 그룹
    const G = new Set([mi]); for (let k = LS.nreg; k < LS.R.length; k++) for (const [a, b] of LS.R[k]) if (G.has(a) || G.has(b)) { G.add(a); G.add(b); }
    const lead = C.cix(w, C.sortTable(LS.tb)[0].id); LS.top = G.has(lead) ? [...G] : (LS.tb ? C.sortTable(LS.tb).slice(0, C.lgFormat(w.lg[LS.id]).split[0]).map(r => C.cix(w, r.id)) : []); } catch (e) { /* */ }
  if (LS) LS.dates.forEach((d, i) => { if (!inWin(d)) return; const m = (LS.R[i] || []).find(x => x[0] === mi || x[1] === mi); if (m || (i >= LS.nreg && !(LS.npo && i >= LS.nreg + (LS.nsplit || 0)))) out.push({ d, k: 'L', done: i < LS.ri, opp: m ? C.cidOf(w, m[0] === mi ? m[1] : m[0]) : null, home: m ? m[0] === mi : null, rd: i + 1, nR: LS.nreg || LS.dates.length, po: i >= (LS.nreg || 1e9) ? 1 : 0, ns: LS.nsplit || 0, grp: LS.top ? (LS.top.includes(mi) ? 1 : 2) : 0, pol: LS.npo && i >= (LS.nreg || 0) + (LS.nsplit || 0) ? C.rdLabel(LS, i) : '' }); }); // v69: 라운드
  for (const k of [ss.cupKey, ss.lcupKey]) { const st = k && w.cal.cup[k]; if (!st) continue; const kk = st.kind === 'cup' ? 'C' : 'LC'; const e = C.cupEntry(st, me); st.dates.forEach((d, i) => { if (!inWin(d) || i < Math.max(0, e)) return; if (i >= st.ri && !ss.alive[kk]) return; out.push({ d, k: kk, done: i < st.ri, stage: st.rounds[i].n }); }); }
  for (const k in w.cal.cont) { const cs = w.cal.cont[k]; if (!cs.teams.includes(me) || ss.noCont) continue; cs.dates.forEach((d, i) => { if (!inWin(d)) return; if (i < cs.phaseN) { { const pr = (cs.md[i] || []).find(p => p[0] === me || p[1] === me); if (pr) out.push({ d, k: 'E', done: i < cs.di, comp: cs.k, stage: `리그 페이즈 ${i + 1}/${cs.phaseN}차전`, md: i + 1, nMd: cs.phaseN, opp: pr[0] === me ? pr[1] : pr[0], home: pr[0] === me }); } } else if (!cs.userOut) { const km = cs.kmap && cs.kmap[i - cs.phaseN], rd = km && cs.rounds && cs.rounds[km[0]]; out.push({ d, k: 'E', done: i < cs.di, comp: cs.k, stage: rd ? rd[2] + (rd[1] ? (km[1] ? ' 2차전' : ' 1차전') : '') : '토너먼트' }); } }); } // v69: 대륙 대회 단계
  const yOK = resOK(S);
  ss.ufx.forEach((f, i) => { if (f.k === 'N' && ss.nt && ss.nt.lvl === 'A' && w.cal.am) return; const done = i < ss.ui;
    if (f.k === 'Y' && (done ? !ss.matches.some(m => m.comp === 'youth' && m.d === f.d) : !yOK)) return; // v59: 안 뛰는 유스·리저브 경기는 일정·결과에서 뺀다
    out.push({ d: f.d, k: f.k, done }); });
  const nat = S.p && S.p.nat;
  if (ss.nt && ss.nt.lvl === 'A' && w.cal.am) for (const f of w.cal.am.fx) if ((f.a === nat || f.b === nat) && inWin(f.d)) out.push({ d: f.d, k: 'N', done: !!f.done, opp: f.a === nat ? f.b : f.a, home: f.n ? null : f.a === nat, stage: f.stage, nat: 1, comp: f.c });
  out.sort((a, b) => a.d - b.d);
  // v60: 대회마다 이번 시즌 마지막 경기 표시 (리그 최종전·컵 결승 등)
  const lastOf = {}; for (const f of out) if (f.k !== 'N') lastOf[f.k === 'E' ? 'E:' + f.comp : f.k] = f; for (const k in lastOf) lastOf[k].last = 1;
  return out;
}
C.userFixtures = userFixtures;

function teamStr(S, clubId, withMe) {
  const c = S.w.clubs[clubId];
  const adj = (c.fm || 0) + (c.injd || 0) + (c.mo || 0); // 시즌 폼·부상 공백·흐름 (세계 달력과 같은 기준)
  if (!withMe) return c.str + adj;
  return C.xiStrength(c.sq.filter(e => !e[14]), ['me', S.p.pos, C.effOvr(S.p) + clamp(((S.ss && S.ss.mo) || [0, 0])[1], -5, 5), S.p.age]) + (c.fm || 0) + (c.mo || 0);
}
// 이번 시즌 1군 출전 현황 (유스·대표팀 제외)
// v59: 유스·리저브 구분 — 유스 계약은 나이대별 U-12·U-15·U-18, 18세 이상 유스와 1군 선수는 리저브(2군)
const yLab = S => S.car.status === 'youth' ? (S.p.age <= 12 ? 'U-12' : S.p.age <= 15 ? 'U-15' : S.p.age <= 17 ? 'U-18' : '리저브') : '리저브';
C.yLab = yLab;
// v59: 리저브 경기 출전 자격 — 유스 계약은 항상, 스쿼드 외는 항상, 로테이션은 최근 1군 출전이 적을 때,
// 백업·주전·핵심은 최근 1군 경기에서 연달아 명단 제외됐을 때만 (나이와 무관)
function resOK(S) {
  const ss = S.ss; if (!ss || S.car.status === 'free') return false;
  if (S.car.status === 'youth') return ss.role === 'youth';
  if (ss.inj > 0) return false;
  const r = ss.role; if (r === 'reserve') return true;
  const cm = ss.matches.filter(m => !['youth', 'nt', 'ntY'].includes(m.comp)), l3 = cm.slice(-3), l2 = cm.slice(-2);
  if (r === 'rotation') return l3.reduce((a, m) => a + (m.played ? (m.min || 0) : 0), 0) < 60;
  return l2.length >= 2 && l2.every(m => !m.played && !m.bench && m.why === '명단 제외');
}
C.resOK = resOK;
function proForm(ss) {
  const ms = ss.matches.filter(m => !['youth', 'nt', 'ntY'].includes(m.comp));
  const pl = ms.filter(m => m.played), rated = pl.filter(m => m.rating);
  const last = ms.slice(-5).filter(m => m.played).length;
  const ym = ss.matches.filter(m => m.comp === 'youth' && m.played && m.rating);
  ss.yth = { n: ym.length, avg: ym.length ? ym.reduce((a, m) => a + m.rating, 0) / ym.length : 0 };
  return { apps: pl.length, avg: rated.length ? rated.reduce((a, m) => a + m.rating, 0) / rated.length : 0, recent: last };
}
C.proForm = proForm;
// ---------- 출전 판단 (v43) ----------
// 경기마다 새로 굴리는 확률이 아니라 '팀 안에서의 위치'로 정한다:
//  같은 자리 경쟁자들과 비교한 서열(능력치 + 흐름 + 최근 평점 + 감독 시각 + 직전 경기 선발 관성)이 n번째 안이면 선발, 그다음 한두 명은 교체 명단, 나머지는 명단 제외
//  · 리그는 주전이 잘 바뀌지 않고(관성), 대륙 대회는 정예, 국내 컵은 로테이션
//  · 한 번 교체 명단에 들면 한동안 명단에 남는다(콜업 기간) · 좋은 활약 뒤에는 기회가 이어진다
//  · 이적할 때 약속받은 역할, 감독이 약속한 기회는 실제로 지킨다 (부진하면 약속도 끝난다)
const RKI = { reserve: 0, backup: 1, rotation: 2, starter: 3, key: 4 };
function moOf(S) { return clamp(((S.ss && S.ss.mo) || [0, 0])[1], -5, 5); }
// v81.6: 직전 구단 경기 활약 — 나와 경쟁자 모두 같은 식: (그 경기 평점 − 7.05) × 1.2 (선발 1배 · 교체 0.6배), −0.8 ~ +2. 잘한 다음 경기는 다시 쓰고 싶어진다
function lastHot(S) {
  const ss = S.ss, D = S.w.cal && S.w.cal.h && S.w.cal.h.D; if (!ss || !D || !C.MD || !C.MD.decode) return null;
  let m = null; for (let i = ss.matches.length - 1; i >= 0; i--) { const x = ss.matches[i]; if (['youth', 'nt', 'ntY'].includes(x.comp)) continue; if (x.club != null && x.club !== ss.club) break; if (x.mx && x.mx.l) { m = x; break; } }
  if (!m) return null; if (ss._hotK === m && ss._hot) return ss._hot;
  const out = new Map();
  try { const d = C.MD.decode({ P: D.P }, [0, 0, 0, 0, 0, m.mx.e, m.mx.l]), side = d.ln && d.ln[m.mx.s] || [];
    for (const x of side) if (x && x.rt && (x.off - x.on) >= 10) out.set(String(x.id), clamp((x.rt - 7.05) * 1.2, -.8, 2) * (x.start ? 1 : .6)); } catch (e) { return null; }
  try { Object.defineProperty(ss, '_hot', { value: out, writable: true, enumerable: false, configurable: true }); Object.defineProperty(ss, '_hotK', { value: m, writable: true, enumerable: false, configurable: true }); } catch (e) { /* */ }
  return out;
}
C.lastHot = lastHot;
function standing(S, kind) {
  const ss = S.ss, p = S.p, w = S.w, c = w.clubs[ss.club], MD = C.MD, HOT = kind === 'Y' ? null : lastHot(S);
  // v82: 일정 과밀 피로 — 세계 선수 선발(matchdb)과 같은 식: 55분 이상 뛴 지 2일 이내 −6 · 3일 −3.2 · 4일 −1 (골키퍼는 35%)
  const d0 = w.cal ? w.cal.d : 0, LP = w.lastPl || {}, fatG = (gap, gk) => { const v = gap <= 2 ? 6 : gap === 3 ? 3.2 : gap === 4 ? 1 : 0; return gk ? v * .35 : v; };
  const myLast = (() => { const A = (ss.matches || []).concat((ss.tmatches || []).filter(m => !(ss.matches || []).includes(m))); let L = null; for (const m of A) if (m.played && (m.min || 0) >= 55 && m.d < d0 && (!L || m.d > L)) L = m.d; return L; })();
  const myFat = myLast != null ? fatG(d0 - myLast, p.pos === 'GK') : 0;
  const prev = MD && MD.prevXI ? MD.prevXI(w, c.id) : null, SU = w.susp || {}, MK = MD && MD.mgrKey ? MD.mgrKey(w, c.id) : '';
  const nz = () => N(0, .35), car = S.car, myPf = MD && MD.prefOf ? MD.prefOf(c.id, 'ME', w.year, MK, ss.xs === 'S') : 0; // v82: 내 감독 선호도 같은 식
  const base = -myFat + myPf + moOf(S) * .75 + (car.trust - 50) * .05 + (car.formAdj || 0) * .6 * Math.min(1, (ss.recent || []).length / 4) + (car.bias || 0) * .5 + (S.wc ? clamp(S.wc.rb || 0, -3, 3) : 0) + (ss.xs === 'S' ? 1.7 : ss.xs === 'R' ? 1 : 0) + (HOT ? HOT.get('ME') || 0 : 0) + clamp(ss.resF || 0, -.5, 1.8);
  let best = null; const FP = C.formPos(w, ss.club), QS = [...new Set(C.posCands(S).map(q => C.fitPos(q, FP)))];
  for (const q of QS) {
    const slot = C.SLOT[q], n = C.SLOTN[slot] || 1; let riv;
    if (c.lite || !c.sq) riv = C.liteRivals(c, slot, w.year).map(v => v + nz());
    else riv = c.sq.filter(e => C.SLOT[e[1]] === slot && !e[14] && !SU[String(e[0])]).map(e => { const id = String(e[0]); return e[2] + (MD ? MD.moOf(w, id) * .75 + MD.prefOf(c.id, id, w.year, MK, !!(prev && prev.get(id) === 1)) + (prev ? (prev.get(id) || 0) * 1.7 : 0) : 0) + (HOT ? HOT.get(id) || 0 : 0) - (LP[id] != null ? fatG(d0 - LP[id], e[1] === 'GK') : 0) + nz(); });
    riv.sort((a, b) => b - a);
    const mq = C.fitPos(p.pos, FP), me = C.effAt(p, q) + C.posBias(S, q) + (q === mq && q !== p.pos ? 1.2 : 0) + base + nz(), rank = riv.filter(v => v > me).length; /* 주 포지션이 포메이션에 없으면 가장 가까운 자리가 내 자리 */
    const sc = (n - rank) * 10 + (me - (riv[n - 1] != null ? riv[n - 1] : me - 3)) * .3 + (q === mq ? .6 : 0);
    if (!best || sc > best.sc) best = { rank, n, me, riv, pos: q, sc };
  }
  ss._mp = best.pos; // 이번 경기에 설 자리
  return best;
}
C.standing = standing;
// v82: 경쟁자 보기 — standing과 같은 계산(무작위 흔들림 제외): 능력치 + 흐름 + 감독 선호 + 직전 선발 + 직전 경기 활약
C.rivalBoard = function (S) {
  const ss = S.ss, w = S.w; if (!ss || !ss.club || !w.clubs[ss.club]) return null; const c = w.clubs[ss.club], MD = C.MD, p = S.p, car = S.car;
  const q = ss._mp || p.pos, slot = C.SLOT[q], n = C.SLOTN[slot] || 1, prev = MD && MD.prevXI ? MD.prevXI(w, c.id) : null, HOT = lastHot(S), SU = w.susp || {};
  const base = moOf(S) * .75 + (car.trust - 50) * .05 + (car.formAdj || 0) * .6 * Math.min(1, (ss.recent || []).length / 4) + (car.bias || 0) * .5 + (S.wc ? clamp(S.wc.rb || 0, -3, 3) : 0) + (ss.xs === 'S' ? 1.7 : ss.xs === 'R' ? 1 : 0) + (HOT ? HOT.get('ME') || 0 : 0) + clamp(ss.resF || 0, -.5, 1.8);
  const MK = MD && MD.mgrKey ? MD.mgrKey(w, c.id) : '', myPf = MD ? MD.prefOf(c.id, 'ME', w.year, MK, ss.xs === 'S') : 0;
  const L = (c.sq || []).filter(e => C.SLOT[e[1]] === slot).map(e => { const id = String(e[0]), mo = MD ? MD.moOf(w, id) : 0, pf = MD ? MD.prefOf(c.id, id, w.year, MK, !!(prev && prev.get(id) === 1)) : 0, pv = prev ? (prev.get(id) || 0) * 1.7 : 0, ht = HOT ? HOT.get(id) || 0 : 0;
    return { id, name: C.pName ? C.pName(w, e) : id, pos: e[1], age: e[3], ovr: e[2], mo, pf, pv, ht, out: e[14] ? '부상' : SU[id] ? '징계' : '', sc: e[14] || SU[id] ? -99 : e[2] + mo * .75 + pf + pv + ht }; });
  const meSc = C.effAt(p, q) + C.posBias(S, q) + base + myPf;
  L.push({ id: 'ME', name: p.name, pos: q, age: p.age, ovr: Math.round(C.effAt(p, q)), mo: moOf(S), pf: myPf, pv: ss.xs === 'S' ? 1.7 : 0, ht: HOT ? HOT.get('ME') || 0 : 0, out: ss.inj > 0 ? '부상' : '', sc: ss.inj > 0 ? -99 : meSc, me: 1 });
  L.sort((a, b) => b.sc - a.sc); return { slot, n, q, list: L };
};
// 이적 때 약속받은 역할이 지금 살아 있는가: 최근 5경기 평균 평점 6.25 미만이면 약속도 끝난다
function promAlive(S) {
  // 약속은 입단한 그 시즌 동안 (다음 시즌부터는 다시 경쟁). 부진하면 그 전에 끝난다
  const P = S.car.prom, ss = S.ss; if (!P || P.club !== ss.club || P.n >= 34 || P.off) return null;
  if (!P.lb) P.lb = ss.label; else if (P.lb !== ss.label && P.n >= 8) { P.off = 1; return null; }
  const rt = ss.matches.filter(m => m.played && m.rating && !['youth', 'nt', 'ntY'].includes(m.comp)).slice(-5).map(m => m.rating);
  if (rt.length >= 5 && rt.reduce((a, b) => a + b, 0) / rt.length < 6.55) { P.off = 1; return null; }
  return P;
}
C.promAlive = promAlive;
const subMin = () => Math.round(clamp(N(21, 9), 3, 45)); // 교체 투입: 대부분 60~85분
const startMin = (S, rotate) => (R() < (S.p.a.stamina > 75 ? .72 : .58) * (rotate ? .8 : 1) ? 90 : rint(58, 88));
// v81.1: 출전 정지는 대회 규정대로 — 리그·국내 컵 퇴장은 국내 대회(dom), 리그 경고 누적은 리그만(lg), 대륙 대회는 대륙 대회만(cont), 유스 경기 퇴장은 유스 경기만(yth), 대표팀은 따로
const SBANK = { L: ['dom', 'lg'], C: ['dom'], LC: ['dom'], E: ['cont'], Y: ['yth'], N: [] };
const SSCOPE = k => k === 'E' ? 'cont' : k === 'Y' ? 'yth' : k === 'N' ? null : 'dom';
C.suspOf = (ss, kind) => { const B = ss && ss.suspC || {}; return (SBANK[kind] || ['dom']).reduce((a, k) => a + (B[k] || 0), 0); };
C.suspAll = ss => { const B = ss && ss.suspC || {}; return Object.values(B).reduce((a, b) => a + (b || 0), 0) + (ss && ss.susp || 0); };
// v82: 부상 복귀 단계 — 2주 이상 쉬고 돌아오면 처음 2~3경기는 교체로 들어가거나 60~75분만 뛰며 출전 시간을 늘린다
function selection(S, kind, imp) {
  const r = selection0(S, kind, imp), ss = S.ss;
  if (r && ss && ss.ramp > 0 && ['L', 'C', 'LC', 'E'].includes(kind) && !r.bench) {
    const k = ss.ramp; ss.ramp--;
    if (r.start && R() < (k >= 3 ? .55 : k === 2 ? .35 : .15)) return { start: false, minutes: Math.round(clamp(N(k >= 3 ? 18 : 25, 6), 10, 35)), ramp: 1 };
    if (r.start) return Object.assign({}, r, { minutes: Math.min(r.minutes, k >= 3 ? rint(52, 63) : k === 2 ? rint(60, 72) : rint(68, 80)), ramp: 1 });
  }
  return r;
}
function selection0(S, kind, imp) {
  const ss = S.ss; ss.susHit = 0;
  if (ss.susp > 0) { ss.suspC = ss.suspC || {}; ss.suspC.dom = (ss.suspC.dom || 0) + ss.susp; ss.susp = 0; } // 예전 저장: 하나로 묶인 징계는 국내 대회 징계로
  if (ss.inj > 0) return null;
  { const B = ss.suspC || {}; for (const k of SBANK[kind] || ['dom']) if (B[k] > 0) { B[k]--; ss.susHit = 1; return null; } }
  if (kind !== 'N' && kind !== 'Y' && S.car.noPlay && S.w.cal && S.w.cal.d < S.car.noPlay) return null;
  if (C.RL && C.RL.block(S, kind)) return null; // v66: 유럽대회 명단 미등록 · 국내 컵 출전 제한 // v60: FIFA — 이번 시즌 이미 두 구단에서 공식 경기를 뛰었다 (등록은 되지만 출전 불가)
  const pro = proForm(ss);
  // 구단 상황(v44): 리그 우승이 멀거나 중위권이면 컵 정예, 강등 싸움이면 컵 로테이션·리그 올인
  const fo = C.focusOf && S.w && S.w.cal ? C.focusOf(S.w, ss.club) : { lg: 0, cup: 0, cont: 0 };
  const cup = kind === 'C' || kind === 'LC', cupLow = cup && (imp || 0) < 2 && (fo.cup < .1 || R() < .35), cont = kind === 'E';
  const START = (rot) => ({ start: true, minutes: startMin(S, rot) }), BENCH = sp => (R() < sp ? { start: false, minutes: subMin() } : { bench: true });
  // 유스 리그
  if (kind === 'Y') {
    if (ss.role === 'youth') {
      if (pro.apps >= 12 || pro.recent >= 3 || (ss.cu > 0 && R() < .6)) return null; // 1군 명단에 있는 동안은 유스 경기를 자주 거른다
      return R() < (pro.apps >= 6 ? .2 : .88) ? { start: true, minutes: startMin(S) } : R() < .8 ? { start: false, minutes: subMin() } : null;
    }
    if (!resOK(S)) return null;
    return R() < .85 ? { start: true, minutes: startMin(S) } : R() < .7 ? { start: false, minutes: subMin() } : null;
  }
  // 감독이 약속한 기회: 다음 몇 경기는 선발
  if (ss.chance > 0) { ss.chance--; return START(); }
  const sd = standing(S, kind), { rank, n } = sd, bs = 2;
  // 유스 선수: 콜업 기간(몇 경기 연속 1군 명단) 단위로
  if (ss.role === 'youth') {
    if (!(ss.cu > 0)) {
      const yb = ss.yth.n >= 4 ? clamp((ss.yth.avg - 7.15) * 1.5, -.6, 1.6) : 0;
      const pb2 = pro.apps >= 2 ? clamp((pro.avg - 6.9) * 1.2, -.5, 1.2) : 0;
      const f = clamp(ss.fteam * (1 + yb + pb2) + (pro.apps >= 4 ? .12 : 0) + (pro.apps >= 3 && pro.avg >= 7.3 ? .15 : 0), 0, .92);
      const pc = clamp(f * .3 * (cup ? 1.9 : 1) + (rank < n + bs ? .25 : 0), 0, .6);
      if (R() >= pc) return null;
      ss.cu = ss.breakout ? rint(6, 11) : rint(3, 7); ss.cuN = (ss.cuN || 0) + 1;
    }
    ss.cu--;
    if (rank < n) return START();
    if (cupLow && R() < (ss.breakout ? .55 : .35)) return START(true);
    return BENCH(clamp(.22 + ss.fteam * .5 + (ss.breakout ? .15 : 0) + (pro.avg >= 7.3 && pro.apps >= 2 ? .1 : 0), .15, .62));
  }
  // 1군: 약속받은 역할
  const P = promAlive(S);
  if (P) {
    P.n++;
    const pr = RKI[P.role] || 0;
    if (pr >= 3) { if ((cupLow && R() < .35) || R() < .04) return BENCH(.6); return START(); }
    if (pr === 2) { if (rank < n || R() < (cupLow ? .75 : .5)) return START(); return BENCH(.75); }
  }
  // 1군: 서열
  if (rank < n) {
    const rest = cupLow ? (ss.role === 'key' ? .38 : .5) + Math.max(0, -fo.cup) : cont ? .02 + Math.max(0, -fo.cont) * .4 : kind === 'L' ? .05 + Math.max(0, -fo.lg) * .4 : .05;
    if (R() < rest) return BENCH(.45);
    return START();
  }
  if (rank < n + bs) {
    if (cupLow && R() < .6) return START(true);
    return BENCH(rank === n ? .62 : .42);
  }
  // 서열 밖: 좋은 활약 뒤(keep) · 콜업 기간(cu) · 컵 로테이션이면 명단에
  if (ss.keep > 0) { ss.keep--; return cupLow && R() < .45 ? START(true) : BENCH(.32); }
  if (cupLow && R() < .35) return R() < .5 ? START(true) : BENCH(.5);
  if (!(ss.cu > 0)) { const gap = sd.me - (sd.riv[n + bs - 1] != null ? sd.riv[n + bs - 1] : sd.me); if (R() < clamp(.1 + gap * .03, .02, .25)) ss.cu = rint(3, 6); }
  if (ss.cu > 0) { ss.cu--; return BENCH(.25); }
  return null;
}
C.selection = selection;
// 경기 뒤: 선발 관성·명단 유지·흐름·유망주 성장 보너스
function afterSel(S, rec, sel, o) {
  const ss = S.ss, p = S.p, pro1 = !['youth', 'nt', 'ntY'].includes(rec.comp) && o.kind !== 'Y';
  // v81.6: 1군 선수가 리저브 경기에서 잘하면 1군 경쟁에 반영 (리저브 활약 점수, 1군 경기를 뛰면 서서히 사라진다)
  if (o.kind === 'Y' && ss.role !== 'youth' && S.car.status !== 'youth' && rec.played && rec.rating) ss.resF = clamp((ss.resF || 0) * .8 + clamp((rec.rating - 7.05) * .5, -.3, .8), -.5, 1.8);
  if (pro1 && rec.played) ss.resF = (ss.resF || 0) * .6;
  if (!pro1) return;
  if (o.kind === 'L' || o.kind === 'E') ss.xs = !sel ? 'O' : sel.start ? 'S' : 'B'; // 컵 로테이션은 리그 주전 구상을 바꾸지 않는다
  if (!rec.played) { ss.mo = ss.mo ? [ss.mo[0] * .97, ss.mo[1] * .97] : [0, 0]; return; }
  const r = rec.rating || 0;
  if (r >= 7.6) ss.keep = Math.max(ss.keep || 0, rec.motm ? 5 : 3);
  if (rec.motm && !rec.start) ss.xs = 'R'; // 교체로 들어가 MOM → 다음 경기 선발 후보
  if (ss.role === 'youth' && ss.cu >= 0) { if (rec.motm) ss.cu += 4; else if (r >= 7.3) ss.cu += 2; }
  if (!r || rec.min < 15) return;
  // 흐름: 기대 평점(능력치·팀 수준) 대비. 비선형·점진적 (최대 약 ±5)
  const c = S.w.clubs[ss.club], eff = C.effOvr(p), gap = eff - ((c && c.str) || eff);
  const expR = 6.98 + clamp(gap, -15, 12) * .028;
  const perf = clamp(r - expR, -1.6, 2);
  ss.mo = C.MD && C.MD.moStep ? C.MD.moStep(ss.mo || [0, 0], perf, Math.min(1, rec.min / 90), 5, .5) : [0, 0];
  // 유망주(21세 이하)가 1군 전력보다 낮은 능력치로 기대 이상 활약 → 시즌 끝 성장 보너스
  if (p.age <= 21 && gap < 0 && perf > 0) ss.ygb = Math.min(4, (ss.ygb || 0) + perf * clamp(-gap / 10, .3, 1.5) * Math.min(1, rec.min / 90) * .35);
}
C.afterSel = afterSel;

// 경기 하나 처리 (본인 팀)
async function userMatch(S, o, hooks) {
  // o: { d, kind, compKey, compName, opp, oppName, oppStr, home, imp(중요도 0~3), stage, ko, natTeam }
  const ss = S.ss, p = S.p;
  let sel = o.sel !== undefined ? o.sel : selection(S, o.kind, o.imp || 0);
  // v45: 같은 날·바로 전날 이미 뛰었으면 (일정이 겹친 경우) 선발하지 않는다 — 같은 날이면 벤치, 전날이면 교체로만
  if (sel && !sel.bench && o.d != null) { const prev = ss.matches.filter(m => m.played && m.d != null && o.d - m.d >= 0 && o.d - m.d <= 1).pop(); if (prev) sel = o.d === prev.d ? { bench: true } : sel.start ? (R() < .5 ? { start: false, minutes: rint(10, 30) } : { bench: true }) : sel; }
  const myStr = o.myStr != null ? o.myStr : teamStr(S, ss.club, !!(sel && sel.start));
  const home = o.home === null ? 0 : o.home ? 1 : -1;
  let [lamT, lamO] = C.lambdas(myStr, o.oppStr, home);
  let rec = { d: o.d, comp: o.compKey, compName: o.compName, stage: o.stage || '', opp: o.opp, oppName: o.oppName, home: o.home, gf: 0, ga: 0, played: false, club: S.car.club || ss.club }; // v57: 시즌 중 이적 — 경기마다 뛴 구단
  if (sel && !sel.bench) {
    C._qm = null; // 내가 뛴 경기는 내 경기 결과를 쓴다
    // v70: 이번 경기에 선 자리 (감독 기용). 기록·평점·포지션 숙련도·라인업이 이 자리 기준
    const mp = o.kind === 'N' || o.kind === 'Y' ? p.pos : (ss._mp || (ss.sr && ss.sr.pos) || p.pos); ss._mp = null;
    const pq = mp === p.pos ? p : Object.assign(Object.create(p), { pos: mp }); rec.pp = mp; rec.pos = mp;
    const r = playerMatch(pq, { adj: (o.adj || (ss.breakout && ss.role === 'youth' ? 4 : 0)) + (o.kind === 'Y' ? 0 : moOf(S)), lamT, lamO, minutes: sel.minutes, start: sel.start, sT: myStr, sO: o.oppStr, penTaker: ss.penTaker && sel.start, fkTaker: ss.fkTaker && sel.start, comp: o.kind });
    rec.gf = r.gf; rec.ga = r.ga; rec.st = r.st; rec.shots = r.shots; rec.played = true; rec.start = sel.start; rec.min = r.st.min; rec.on = sel.start ? 0 : 90 - sel.minutes; // 퇴장이면 그 순간까지
    // 결정적 순간
    // 결정적 순간: 유스·친선전·대승/대패 경기는 제외하고, 승부가 걸린 접전에서만
    const close = Math.abs(rec.gf - rec.ga) <= 1;
    const meaningful = o.kind !== 'Y' && o.stage !== '친선전' && close && ((o.imp || 0) >= 1 || o.ko || o.stage === '결승' || R() < .5);
    if (hooks && meaningful && ss.momentsLeft > 0 && sel.minutes >= 25) {
      const remaining = userFixtures(S).filter(f => !f.done && f.d >= o.d).length + 1;
      const chance = clamp(ss.momentsLeft / Math.max(3, remaining * .3) * (1 + (o.imp || 0) * .9), 0, .95);
      if (o.stage === '결승' || R() < chance) {
        ss.momentsLeft--;
        const mc = C.makeMoment(S, rec, o);
        if (mc) {
          const res = hooks.moment ? await hooks.moment(mc) : C.autoMoment(S, mc);
          C.applyMoment(S, rec, mc, res);
          ss.moments.push({ d: o.d, type: mc.type, title: mc.title, ok: res.ok, opp: o.oppName, comp: o.compName, text: res.text || '' });
          if (C.ach) C.ach.fire(S, 'moment', { ok: res.ok, type: mc.type });
        }
      }
    }
    const res = rec.gf > rec.ga ? 1 : rec.gf < rec.ga ? -1 : 0;
    rec.rating = matchRating(pq, rec.st, res);
    if ((o.imp || 0) >= 2 && C.hasTrait && C.hasTrait(p, 'bigGame')) rec.rating = Math.min(10, +(rec.rating + .2).toFixed(1));
    if (rec.rating) { rec.st.ratingSum = rec.rating; rec.st.rated = 1; }
    if (C.RL) try { C.RL.after(S, rec, o); } catch (e) { console.error(e); } // v66: 해외 적응 보정 · 컵 출전 기록
    if (res > 0) rec.st.wins = 1; else if (res < 0) rec.st.losses = 1; else rec.st.draws = 1;
    // MOM: 세계 경기 기록(matchdb)이 함께 만들어지면 거기서 다시 고른다(모든 선수 같은 규칙). 없을 때만 이 기준
    if (rec.rating >= 8.2 || (rec.rating >= 7.9 && res > 0 && rec.st.goals + rec.st.assists >= 2)) { rec.st.motm = 1; rec.motm = true; }
    // 신뢰도·폼 (v79: 평점 척도를 맞춰 기준점도 평균 7.05로 (v81.5 +0.3))
    S.car.trust = clamp(S.car.trust + (rec.rating - 7.05) * 1.6 * (sel.start ? 1 : .5), 0, 100);
    ss.recent = (ss.recent || []).concat(rec.rating).slice(-6);
    S.car.formAdj = clamp(((ss.recent.reduce((a, b) => a + b, 0) / ss.recent.length) - 7.05) * 2.4, -3, 3);
    // 카드·부상
    { const B = ss.suspC = ss.suspC || {}, sc = SSCOPE(o.kind); if (rec.st.red && sc) B[sc] = (B[sc] || 0) + (o.kind === 'Y' ? 1 : rint(1, 3));
      if (rec.st.yellow && o.kind === 'L') { ss.yellows++; if (ss.yellows % 5 === 0) B.lg = (B.lg || 0) + 1; } }
    injuryRoll(S, rec, sel.minutes);
  } else {
    const [a, b] = C.quickMatch(myStr, o.oppStr, home); rec.gf = a; rec.ga = b; if (!o.home && C._qm) C._qm = C.qmSwap(C._qm); // 경기 기록은 홈 기준
    if (sel && sel.bench) { rec.bench = true; rec.why = '벤치'; }
    else rec.why = ss.inj > 0 ? '부상' : ss.susHit ? '징계' : o.kind === 'Y' ? '미출전' : o.kind !== 'N' && S.car.noPlay && o.d < S.car.noPlay ? '출전 불가 (FIFA 등록 규정)' : (C.RL && C.RL.block(S, o.kind)) || '명단 제외';
  }
  try { afterSel(S, rec, sel, o); } catch (e) { console.error(e); }
  ss.matches.push(rec);
  if (C.extras) C.extras.onMatch(S, rec); if (C.WCL && C.WCL.matchPay) try { C.WCL.matchPay(S, rec); if (C.WCL.ctLive) C.WCL.ctLive(S, rec); } catch (e) { console.error(e); } // v60: 경기 보너스는 경기마다
  if (hooks && hooks.match) await hooks.match(rec);
  return rec;
}
// 부상: 최근 부상 이력·복귀 직후·누적 출전 부담·나이에 따라 확률과 기간이 달라지고,
// 부상을 당할 때마다 일정 확률로 커리어 수명(노쇠화 속도)·부상 체질이 나빠진다
function injuryState(S, d) {
  const p = S.p, hist = p.injHist || [];
  const dayNow = d || (S.ss && S.ss.lastDay) || 0;
  const recent = hist.filter(x => dayNow - x.d < 365);
  const last = hist[hist.length - 1];
  const sinceBack = last ? dayNow - (last.d + last.days) + (last.safe ? 20 : 0) : 999; // v61: 최고 병원 치료는 복귀 직후 재발 위험 기간을 줄인다
  const ms = S.ss ? S.ss.matches.filter(m => m.played && dayNow - m.d <= 14) : [];
  const load = ms.reduce((a, m) => a + (m.min || 0), 0);
  const fatigue = clamp((load - 270) / 180, 0, 1.5); // 2주에 270분 넘게 뛰면 피로 누적
  const mk = S.wc && C.WC && C.WC.supEf ? 1 - .22 * C.WC.supEf(S, 'med') : 1; // v61: 의료팀 등급이 높을수록 재발 위험·누적 영향이 줄어든다
  const mult = (1 + (recent.length * .28 + recent.filter(x => x.days >= 36).length * .25) * mk) * (sinceBack < 21 ? 1 + .8 * mk : sinceBack < 45 ? 1 + .3 * mk : 1) * (1 + fatigue * .35);
  return { recent: recent.length, sinceBack, fatigue, mult, total: hist.length, days: hist.reduce((a, x) => a + x.days, 0) };
}
C.injuryState = injuryState;
// v61: 경기 밖 부상 — 훈련·일상에서도 피로·체질·나이에 따라 확률적으로 (월드 커리어, 하루 단위)
C.trainInj = function (S, d) {
  const p = S.p, ss = S.ss; if (!S.wc || !ss || ss.inj > 0 || !['first', 'loan', 'youth'].includes(S.car.status)) return;
  const stt = injuryState(S, d), medF = C.WC && C.WC.supEf ? 1 - .14 * C.WC.supEf(S, 'med') : 1;
  const pr = .00045 * stt.mult * medF * p.hid.inj * C.diff().inj * ({ low: .6, normal: 1, high: 1.4 }[C.cfg.injuries] || 1) * (p.age > 30 ? 1 + (p.age - 30) * .08 : 1);
  if (R() >= pr) return;
  const days = Math.round((R() < .7 ? rint(4, 12) : rint(13, 30)) * clamp(p.hid.inj, .8, 1.5) * (1 - .07 * (C.WC && C.WC.supEf ? C.WC.supEf(S, 'med') : 0)));
  const kind = pick(['훈련 중 근육 부상', '훈련 중 발목 염좌', '허리 통증', '종아리 근육 경직', '훈련 중 타박상']);
  ss.inj = days; ss.injT = null; ss.injD = d; ss.injDays = days; ss.injuries = (ss.injuries || []).concat({ d, days, kind });
  (p.injHist = p.injHist || []).push({ y: ss.year, d, age: p.age, club: ss.club, comp: '훈련', opp: '', days, kind, reinj: 0, after: [] });
  if (C.WC && C.WC.note) C.WC.note(S, `${kind} — ${days}일 결장 예상`, -1);
  if (C.TX && C.TX.inbox) C.TX.inbox(S, { k: 'req', t: `훈련 중 부상 — ${kind} (${days}일)${days >= 10 ? ' · 치료 방법을 고를 수 있습니다' : ''}`, go: 'life', big: days >= 10 ? 1 : 0 });
};
function injuryRoll(S, rec, minutes) {
  const p = S.p, ss = S.ss;
  const it = C.INTENSITY[S.car.intensity || 'normal'][2] * (S.car.focus === 'care' ? .75 : 1);
  const stt = injuryState(S, rec.d);
  const medF = S.wc && C.WC && C.WC.supEf ? 1 - .14 * C.WC.supEf(S, 'med') : 1; // v61
  const pr = (S.wc ? .0105 : .0062) * medF * stt.mult * (1 + Math.min(3, p.hid.chronic || 0) * .3) /* v81: 큰 부상 이력 */ * (C.hasTrait && C.hasTrait(p, 'iron') ? .75 : 1) * p.hid.inj * C.diff().inj * ({ low: .6, normal: 1, high: 1.4 }[C.cfg.injuries] || 1) * it * (p.age > 30 ? 1 + (p.age - 30) * .09 : 1) * (minutes / 90);
  if (R() < pr) {
    const t = R();
    let days = t < .55 ? rint(6, 14) : t < .85 ? rint(15, 35) : t < .96 ? rint(36, 90) : rint(120, 260);
    // 복귀 직후 재발·나이·부상 체질이면 더 길어진다
    const reinj = stt.sinceBack < 30;
    days = Math.round(days * (reinj ? rnd(1.2, 1.6) : 1) * (p.age > 28 ? 1 + (p.age - 28) * .03 : 1) * clamp(p.hid.inj, .8, 1.6) * (S.wc && C.WC && C.WC.supEf ? 1 - .07 * C.WC.supEf(S, 'med') : 1));
    const kinds = days < 15 ? ['발목 염좌', '타박상', '근육 피로', '허벅지 경미한 부상'] : days < 36 ? ['햄스트링 부상', '종아리 근육 부상', '사타구니 부상', '발목 인대 부상'] : days < 91 ? ['허벅지 근육 파열', '중족골 골절', '무릎 내측 인대 부상'] : ['전방십자인대 파열', '아킬레스건 파열', '정강이뼈 골절'];
    const kind = reinj && p.injHist && p.injHist.length ? p.injHist[p.injHist.length - 1].kind + ' 재발' : pick(kinds);
    if (S.wc && S.wc.life && S.wc.life.hyper) days = Math.max(1, Math.round(days * .9)); // v81.1: 고압 산소 챔버
    ss.inj = days; rec.injury = { days, kind }; ss.injT = null; ss.injD = rec.d; ss.injDays = days;
    if (S.wc && C.TX && C.TX.inbox && days >= 10) C.TX.inbox(S, { k: 'req', t: `부상 — ${kind} (${days}일) · 치료 방법을 고를 수 있습니다 (내 선수 > 에이전트·생활)`, go: 'life', big: 1 });
    ss.injuries = (ss.injuries || []).concat({ d: rec.d, days, kind });
    // 후유증: 확률적으로 커리어 수명 단축·부상 체질화
    const after = [];
    const sev = days >= 120 ? 3 : days >= 36 ? 2 : days >= 15 ? 1 : 0;
    const pAfter = [.04, .12, .4, .75][sev] * (reinj ? 1.6 : 1) * (stt.recent >= 2 ? 1.4 : 1);
    if (R() < pAfter) { const k = [1.02, 1.04, 1.07, 1.12][sev]; p.hid.lon = clamp(p.hid.lon * k, .35, 2.4); after.push('노쇠화 가속'); }
    if (R() < [.05, .1, .25, .45][sev] * (reinj ? 1.5 : 1)) { p.hid.inj = clamp(p.hid.inj * 1.08, .4, 2.6); after.push('부상 체질화'); }
    if (sev >= 2) { // 장기 부상: 신체 능력 저하
      for (const k of ['accel', 'sprint', 'agility']) C.bump(p, k, -rnd(.5, 2) * sev);
      p.hid.pot -= rint(0, sev);
      after.push('스피드 저하');
    }
    rec.injury.after = after;
    (p.injHist = p.injHist || []).push({ y: ss.year, d: rec.d, age: p.age, club: ss.club, comp: rec.compName, opp: rec.oppName, days, kind, reinj: reinj ? 1 : 0, after });
    if (after.length && C.news) C.news(S, `${p.name} 부상 후유증 우려: ${after.join(', ')}`, 'injury', sev >= 2);
  }
}
C.userMatch = userMatch;

// 유스 리그 (v42): 같은 나라 구단 12팀의 U18/U21 리그. 내 경기는 실제로 치르고, 나머지 대진은 전력으로 결과만
function ylgSetup(S, u) {
  const ss = S.ss, w = S.w, my = w.clubs[ss.club];
  if (ss.ylg && ss.ylg.u === u && ss.ylg.c === ss.club) return ss.ylg;
  const pool = Object.values(w.clubs).filter(c => c.nat === my.nat && c.id !== my.id && c.lg && !c.lite && c.str).sort((a, b) => b.str - a.str).slice(0, 44);
  const near = pool.sort((a, b) => Math.abs(a.str - my.str) - Math.abs(b.str - my.str)).slice(0, 11);
  const teams = [my.id].concat(near.map(c => c.id));
  if (teams.length % 2) teams.pop();
  const n = teams.length, idx = teams.map((_, i) => i), rounds = [];
  for (let r = 0; r < n - 1; r++) { const pr = []; for (let i = 0; i < n / 2; i++) { const a = idx[i], b = idx[n - 1 - i]; pr.push(r % 2 ? [b, a] : [a, b]); } rounds.push(pr); idx.splice(1, 0, idx.pop()); }
  const sched = rounds.concat(rounds.map(pr => pr.map(([a, b]) => [b, a])));
  const tab = {}; for (const id of teams) tab[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
  return (ss.ylg = { u, c: ss.club, name: `${C.natName(my.nat)} ${u} 리그`, teams, tab, r: 0, sched });
}
const ylgRes = (L, a, b, ga, gb) => { const A = L.tab[a], B = L.tab[b]; if (!A || !B) return; A.p++; B.p++; A.gf += ga; A.ga += gb; B.gf += gb; B.ga += ga; if (ga > gb) { A.w++; A.pts += 3; B.l++; } else if (gb > ga) { B.w++; B.pts += 3; A.l++; } else { A.d++; B.d++; A.pts++; B.pts++; } };
C.ylgTable = L => !L ? [] : Object.entries(L.tab).map(([id, t]) => Object.assign({ id }, t)).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
async function doYouth(S, fx, hooks) {
  const u = yLab(S), u21 = u === '리저브';
  const ss = S.ss, w = S.w, lv = 47 + (w.clubs[ss.club].str - 70) * .5 + (u21 ? 5 : u === 'U-18' ? 0 : u === 'U-15' ? -6 : -12);
  const L = ylgSetup(S, u), pairs = L.sched[L.r % L.sched.length], mi = L.teams.indexOf(ss.club);
  const mine = pairs.find(([a, b]) => a === mi || b === mi) || [mi, (mi + 1) % L.teams.length];
  const home = mine[0] === mi, oid = L.teams[home ? mine[1] : mine[0]], opp = w.clubs[oid] || w.clubs[ss.club];
  const oppStr = N(lv + ((opp.str || 70) - (w.clubs[ss.club].str || 70)) * .35, 2.5), myStr = lv + 2 + (C.effOvr(S.p) - lv) * .12;
  // v59: 이번 경기에 안 뛰면 기록·알림 없이 결과만 리그 표에 반영
  const sel = selection(S, 'Y', 0);
  if (!sel || sel.bench) { const df = (myStr - oppStr) * .045 + (home ? .15 : -.15); const a = C.poisson(Math.max(.3, 1.45 + df)), b = C.poisson(Math.max(.3, 1.45 - df)); if (home) ylgRes(L, ss.club, oid, a, b); else ylgRes(L, oid, ss.club, b, a); }
  else {
    await userMatch(S, { d: fx.d, kind: 'Y', compKey: 'youth', compName: `${u} 리그`, opp: opp.id, oppName: opp.name + ' ' + (u === '리저브' ? 'B' : u), oppStr, myStr, adj: clamp(69 - lv, 0, 24), home, imp: 0, sel }, hooks);
    const rec = ss.matches[ss.matches.length - 1];
    if (rec && rec.comp === 'youth' && rec.d === fx.d) { if (home) ylgRes(L, ss.club, oid, rec.gf, rec.ga); else ylgRes(L, oid, ss.club, rec.ga, rec.gf); }
  }
  // 같은 라운드 나머지 경기
  for (const [a, b] of pairs) { if (a === mi || b === mi) continue; const A = w.clubs[L.teams[a]] || {}, B = w.clubs[L.teams[b]] || {}, df = ((A.str || 70) - (B.str || 70)) * .045;
    ylgRes(L, L.teams[a], L.teams[b], C.poisson(Math.max(.3, 1.45 + df + .15)), C.poisson(Math.max(.3, 1.45 - df))); }
  L.r++;
}
// 국가대표 경기
async function doNational(S, fx, hooks) {
  const ss = S.ss, p = S.p;
  if (!ss.nt) return;
  const conf = C.confOf(p.nat);
  const opps = Object.keys(ss.pools).filter(n => n !== p.nat && C.confOf(n) === conf && ss.pools[n].all.length >= 8);
  const opp = fx.opp || (opps.length ? pick(opps) : pick(Object.keys(ss.pools).filter(n => n !== p.nat)));
  const youth = ss.nt.lvl !== 'A';
  const myS = youth ? ss.ntStr - 14 : ss.ntStr, oS = (youth ? -14 : 0) + (fx.oppStr != null ? fx.oppStr : ss.pools[opp] ? C.nationStrength(ss.pools[opp]) : 60) + N(0, 1.5);
  const label = youth ? `${C.natName(p.nat)} ${ss.nt.lvl}` : C.natName(p.nat);
  const save = ss.role; ss.role = '__nt';
  const outMd = !youth && ss.nt.md != null && R() > ss.nt.md; // 23명 매치데이 명단 밖 (관중석)
  const sel0 = { start: !outMd && R() < ss.nt.start, minutes: 0 };
  ss.role = save;
  // 국가대표는 별도 출전 판정
  const inj = ss.inj > 0;
  const rec = { d: fx.d, comp: youth ? 'ntY' : 'nt', compName: fx.compName || (youth ? `${ss.nt.lvl} 대표팀` : 'A매치'), stage: fx.stage || (youth ? '친선전' : '친선전'), opp, oppName: C.natName(opp) + (youth ? ` ${ss.nt.lvl}` : ''), home: fx.home !== undefined ? fx.home : R() < .5, natTeam: label, gf: 0, ga: 0, played: false };
  const [lamT, lamO] = C.lambdas(myS, oS, rec.home ? 1 : rec.home === null ? 0 : -1);
  if (!inj && !outMd && (sel0.start || R() < .55)) {
    const minutes = sel0.start ? (R() < .65 ? 90 : rint(60, 88)) : rint(10, 35);
    const r = playerMatch(p, { lamT, lamO, minutes, start: sel0.start, sT: myS, sO: oS, penTaker: ss.penTaker && sel0.start });
    Object.assign(rec, { gf: r.gf, ga: r.ga, st: r.st, shots: r.shots, played: true, start: sel0.start, min: minutes });
    const res = rec.gf > rec.ga ? 1 : rec.gf < rec.ga ? -1 : 0;
    rec.rating = matchRating(p, rec.st, res); rec.st.ratingSum = rec.rating; rec.st.rated = rec.rating ? 1 : 0;
    if (C.RL) try { C.RL.nt(S, rec); } catch (e) { console.error(e); } // v66: 공식 A매치 (대표팀 변경 규정)
    if (res > 0) rec.st.wins = 1; else if (res < 0) rec.st.losses = 1; else rec.st.draws = 1;
  } else { const [a, b] = C.quickMatch(myS, oS, rec.home ? 1 : -1); rec.gf = a; rec.ga = b; rec.why = inj ? '부상' : outMd ? '명단 제외 (23명)' : '미출전'; }
  ss.matches.push(rec);
  if (C.extras) C.extras.onMatch(S, rec); if (C.WCL && C.WCL.matchPay) try { C.WCL.matchPay(S, rec); if (C.WCL.ctLive) C.WCL.ctLive(S, rec); } catch (e) { console.error(e); } // v60: 경기 보너스는 경기마다
  if (hooks && hooks.match) await hooks.match(rec);
  return rec;
}
C.doNational = doNational; C.doYouth = doYouth;

// ---------- 시즌 종료 ----------
function compAgg(ms) {
  const by = {};
  for (const m of ms) {
    if (!m.played) continue;
    const k = m.comp; by[k] = by[k] || { st: blankStats(), name: m.compName };
    addStats(by[k].st, m.st);
  }
  return by;
}
C.compAgg = compAgg;
function totalAgg(ms, filter) { const t = blankStats(); for (const m of ms) if (m.played && (!filter || filter(m))) addStats(t, m.st); return t; }
C.totalAgg = totalAgg;
// 경기 로그용 세부 기록: 골 유형(프리킥·페널티·헤더·중거리), 슈팅, 상대 ID, 클럽
C.logExtra = m => {
  if (!m.played || !m.st) return { oi: m.opp, cl: m.club || null, mx: m.mx || undefined };
  const sh = m.shots || [], gl = sh.filter(x => x.g);
  return { oi: m.opp, em: m.evm && m.evm.length ? m.evm : undefined, fk: gl.filter(x => x.t === 'F').length, pk: gl.filter(x => x.t === 'P').length, hd: gl.filter(x => x.t === 'H').length, ob: gl.filter(x => x.ob).length, sh: m.st.shots, sot: m.st.sot, xg: +(m.st.xg || 0).toFixed(2), kp: m.st.chances, pa: m.st.passAtt ? Math.round(m.st.passOk / m.st.passAtt * 100) : 0, tk: m.st.tackles + m.st.ints, dr: m.st.dribOk, ca: m.st.concOn || 0, sv: m.st.saves || 0, cs: m.st.cs || 0, clr: m.st.clear || 0, bl: m.st.blocks || 0, mx: m.mx || undefined };
};
const avgRating = st => st.rated ? +(st.ratingSum / st.rated).toFixed(2) : 0;
C.avgRating = avgRating;
// v61: 출전 시간 가중 평균 평점 — 평가(성장·구단 신뢰·시장 평가·역할)용. 교체로 짧게 뛴 경기는 덜 반영 (가중치 = 분/90, 최소 0.35)
C.ratingW = function (M) { let a = 0, w = 0; for (const m of M || []) { if (!m.played || !m.rating) continue; const k = clamp((m.min || 0) / 90, .35, 1); a += m.rating * k; w += k; } return w ? a / w : null; };
// 리그 우승 경력에 필요한 최소 출전 (경기 수의 15%, 최소 3경기)
C.lgMinApps = gp => Math.max(3, Math.ceil((gp || 30) * .15));

function finishSeason(S) {
  const ss = S.ss, w = S.w, p = S.p;
  ss.on = false;
  try { if (C.famSeason) C.famSeason(S); } catch (e) { console.error(e); } // v70
  // 내 리그 시즌 결과 (세계 달력이 시즌을 마감할 때 남긴 값)
  const lgD = ss.lgDone;
  const lg = lgD ? w.lg[lgD.id] : leagueOf(S, ss.club);
  ss.lgId = lgD ? lgD.id : lg ? lg.id : null;
  ss.lgPos = lgD ? lgD.pos : 0; ss.lgN = lgD ? lgD.n : 0;
  ss.final = {}; if (lgD) ss.final[lgD.id] = lgD.t.map(r => ({ id: r[0], p: r[1], w: r[2], d: r[3], l: r[4], gf: r[5], ga: r[6], pts: r[7] }));
  const trophies = [], miss = [];
  const cname = ss.club && w.clubs[ss.club] ? w.clubs[ss.club].name : '';
  // 우승 경력은 대회마다 최소 출전이 있어야 붙는다 (v42): 리그는 경기 수의 15%(최소 3경기), 컵·대륙 대회·국가대표 대회는 1경기 이상
  const appsIn = f => ss.matches.filter(m => m.played && f(m) && (m.comp === 'nt' || m.comp === 'ntY' || !m.club || m.club === ss.club)).length; // v57: 우승 경력은 우승한 구단에서 뛴 경기만
  const tro = (t, need, have) => { if (have >= need) trophies.push(t); else miss.push(Object.assign({ need, have }, t)); };
  if (lgD && lgD.pos === 1) { const gp = lgD.t && lgD.t[0] ? lgD.t[0][1] : 30; tro({ t: w.lg[lgD.id].name, k: 'league', club: cname, y: lgD.label }, C.lgMinApps(gp), appsIn(m => m.comp === 'league')); }
  if (ss.CWon) tro({ t: ss.cupName, k: 'cup', club: cname, y: ss.label }, 1, appsIn(m => m.comp === 'cup'));
  if (ss.LCWon) tro({ t: ss.lcupName, k: 'lcup', club: cname, y: ss.label }, 1, appsIn(m => m.comp === 'lcup'));
  if (ss.contWon && ss.cont) tro({ t: C.COMPS[ss.cont].name, k: 'cont', club: cname, y: ss.label }, 1, appsIn(m => m.comp === 'cont'));
  for (const t of ss.ntTro || []) trophies.push(t); // v79.8: 대회 종료 때 이미 확정한 국가대표 우승
  if (ss.tourn && ss.tourn.won && !trophies.some(x => x.k === 'nt' && x.t === ss.tourn.name)) tro({ t: ss.tourn.name, k: 'nt', club: C.natName(p.nat), y: String(ss.tourn.y) }, 1, appsIn(m => m.comp === 'nt' && m.compName === ss.tourn.name));
  ss.trophyMiss = miss;
  // 시즌 중 이미 준 트로피(우승 확정 순간)는 그대로 이번 시즌 기록에
  for (const t of ss.nowTro || []) if (!trophies.some(x => x.k === t.k && x.t === t.t)) trophies.push(t);
  ss.trophies = trophies;
  ss.promo = ss.promo ? { [ss.club]: ss.promo } : null;
  return ss;
}
C.finishSeason = finishSeason;
// v80.1: 우승을 확정하는 순간 바로 트로피를 준다 (시즌 끝까지 기다리지 않음). 출전 조건을 아직 못 채웠으면 시즌 끝 판정으로 넘긴다
C.trophyApps = function (S, f) { const ss = S.ss; if (!ss) return 0; return ss.matches.filter(m => m.played && f(m) && (!m.club || m.club === ss.club)).length; };
C.trophyNow = function (S, t, need, have) {
  const ss = S.ss; if (!ss || have < need) return false;
  const same = x => x && x.k === t.k && x.t === t.t && String(x.y) === String(t.y);
  if ((S.trophies || []).some(same)) return false;
  (S.trophies = S.trophies || []).push(t); (ss.nowTro = ss.nowTro || []).push(t);
  if (C.WCL && C.WCL.titlePay) try { C.WCL.titlePay(S, t); } catch (e) { console.error(e); }
  if (C.news) try { C.news(S, `${t.club}, ${t.t} 우승${t.k === 'league' ? ' 확정' : ''}`, 'trophy', true); } catch (e) { console.error(e); }
  return true;
};
// 리그 우승 확정: 남은 경기를 다 이겨도 2위가 따라올 수 없을 때 (스플릿·플레이오프 리그는 시즌 끝 판정)
C.lgClinch = function (S, LS) {
  const ss = S.ss, w = S.w; if (!ss || !ss.on || ss.lgClinch === LS.label || LS.nsplit || LS.po) return;
  const me = ss.club, lg = w.lg[LS.id]; if (!lg || !lg.clubs.includes(me)) return;
  const rows = C.sortTable(LS.tb); if (rows.length < 2 || rows[0].id !== me) return;
  const n = LS.nreg || LS.dates.length, gp = Math.max(...rows.map(r => r.p));
  const left2 = Math.max(0, (rows.length - 1) * 2 - rows[1].p); // 더블 라운드로빈 기준 2위의 남은 경기
  const tot = Math.max(n, (rows.length - 1) * 2), l2 = Math.max(left2, tot - rows[1].p);
  if (rows[0].pts - rows[1].pts <= l2 * 3 && LS.ri < n) return;
  ss.lgClinch = LS.label;
  const t = { t: lg.name, k: 'league', club: (w.clubs[me] || {}).name || '', y: LS.label };
  C.trophyNow(S, t, C.lgMinApps(tot), C.trophyApps(S, m => m.comp === 'league'));
};
// v79.8: 국가대표 대회 우승 기록 — 시즌 중이면 이번 시즌에, 시즌이 끝난 뒤(여름 대회)면 방금 끝난 시즌 기록에 붙인다
C.ntTrophy = function (S, t) {
  const same = x => x && x.k === 'nt' && x.t === t.t && Math.abs((parseInt(x.y) || 0) - (parseInt(t.y) || 0)) <= 1;
  if ((S.trophies || []).some(same) || (S.ss && (S.ss.trophies || []).some(same))) return false;
  const ss = S.ss;
  if (ss && ss.on) { (ss.ntTro = ss.ntTro || []).push(t); (ss.trophies = ss.trophies || []).push(t); }
  else { const r = S.hist && S.hist[S.hist.length - 1]; if (r) { (r.trophies = r.trophies || []).push(t); r.tourn = { name: t.t, stage: '우승', won: true }; } (S.trophies = S.trophies || []).push(t); }
  if (C.news) try { C.news(S, `${t.club}, ${t.t} 우승`, 'trophy', true); } catch (e) { console.error(e); }
  return true;
};
// 팀 내 평점 순위: 동료들의 시즌 평점은 능력치·팀 성적으로 추정 (시즌 동안 고정된 시드)
function teamRank(S, ssArg) {
  const ss = ssArg || S.ss, w = S.w, c = w.clubs[ss.club];
  if (!c || !c.sq || !c.sq.length) return null;
  // 시즌이 끝났으면 경기 기록으로 집계한 리그 평점 (선수 시즌 기록과 같은 값)
  if (ss.myAgg && ss.myAgg.length) {
    const me = ss.myAgg.find(x => x.id === 'ME');
    if (me && me.apps >= 3) {
      const all = ss.myAgg.filter(x => x.apps >= 3).map(x => x.id === 'ME' ? { n: S.p.name, pos: S.p.pos, r: x.r, apps: x.apps, me: true } : { n: C.MD.nameOf(x.id), pos: x.pos, r: x.r, apps: x.apps, pid: x.id[0] === '~' ? '' : x.id }).sort((a, b) => b.r - a.r);
      return { rank: all.findIndex(x => x.me) + 1, n: all.length, myR: me.r, top: all.slice(0, 5), final: 1, basis: '리그 경기 기록 (3경기 이상 출전)' };
    }
  }
  // 시즌 중: 세계 달력의 리그 경기 기록(지금까지)으로 집계
  const LS = S.w.cal && ss.lgId && S.w.cal.lg[ss.lgId], hh = LS && S.w.cal.h[LS.k];
  if (hh && hh.agg && !ssArg) {
    const list = [], posOf = {}; for (const e of (S.w.clubs[ss.club].sq || [])) posOf[String(e[0])] = e[1];
    for (const pid in hh.agg) { const a = hh.agg[pid]; if (C.cidOf(S.w, a[0]) !== ss.club || a[1] < 3) continue; const r = +(a[8] / 10 / a[1]).toFixed(2);
      list.push(pid === 'ME' ? { n: S.p.name, pos: S.p.pos, r, apps: a[1], me: true } : { n: C.MD.nameOf(pid), pos: posOf[pid] || (S.w.ps && S.w.ps[pid] && S.w.ps[pid].pos) || '', r, apps: a[1], pid: pid[0] === '~' ? '' : pid }); }
    const me = list.find(x => x.me);
    if (me) { list.sort((a, b) => b.r - a.r); return { rank: list.indexOf(me) + 1, n: list.length, myR: me.r, top: list.slice(0, 5), basis: '이번 시즌 리그 경기 기록 (3경기 이상 출전, 진행 중)' }; }
  }
  const ms = ss.matches.filter(m => !['youth', 'nt', 'ntY'].includes(m.comp));
  const mine = ms.filter(m => m.played && m.rating);
  if (mine.length < 3) return null;
  const myR = mine.reduce((a, m) => a + m.rating, 0) / mine.length;
  const lg = leagueOf(S, ss.club), tb = lg && ss.tables[lg.id] ? ss.tables[lg.id][ss.club] : null;
  const ppg = tb && tb.p ? tb.pts / tb.p : 1.4;
  const sorted = c.sq.slice().sort((a, b) => b[2] - a[2]), top = sorted.slice(0, 18);
  const avg = top.reduce((a, e) => a + e[2], 0) / top.length;
  const r0 = C.seeded(c.id + '|tr|' + ss.year);
  const list = top.map((e, i) => {
    const r = r0(), r2 = r0();
    const g = Math.sqrt(-2 * Math.log(r || 1e-9)) * Math.cos(2 * Math.PI * r2);
    const atk = ['ST', 'LW', 'RW', 'CAM'].includes(e[1]) ? .1 : ['CB', 'GK'].includes(e[1]) ? -.08 : 0;
    return { n: C.pName(w, e), pid: String(e[0]), pos: e[1], r: +(6.92 + (e[2] - 72) * .035 + (ppg - 1.4) * .18 + atk + g * .2 - (i >= 13 ? .15 : 0)).toFixed(2) };
  }).filter(x => x.pos !== 'GK' || true);
  const all = list.concat({ n: S.p.name, pos: S.p.pos, r: +myR.toFixed(2), me: true }).sort((a, b) => b.r - a.r);
  return { rank: all.findIndex(x => x.me) + 1, n: all.length, myR: +myR.toFixed(2), top: all.slice(0, 5), basis: '시즌 중 추정치 (시즌 종료 후 경기 기록으로 확정)' };
}
C.teamRank = teamRank;
})(typeof window !== 'undefined' ? window : globalThis);
