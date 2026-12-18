// 터치라인 커리어 — v78 활약 평가 (내 선수)
// OVR이 아니라 '지금 어떤 활약을 하고 있는가'로 몸값·이적 제의·팀 내 역할·재계약·주급을 정한다.
//  · 경기마다: 그 경기 팀 평균 평점(결과로 추정) 대비 내 평점 = 상대 활약 (출전 시간 가중)
//  · 활약 OVR(pOVR) = 소속 팀 수준(베스트 11 평균) + 상대 활약 × 6.5 + 선발 비중 보정 + 이번 시즌 수상
//    → 같은 평점이라도 강팀·상위 리그에서 낸 활약이 더 높게 평가된다
//  · 매달 1일: 실제 OVR이 활약 OVR 쪽으로 움직인다 (오를 때 최대 +3/월, 내릴 때 최대 -1/월, 한 시즌 최대 +15)
//  · 시즌 끝 성장은 나이·재능(유망주 성장) 부분만 남긴다 — 활약 부분은 이미 매달 반영
(function (G) {
'use strict';
const C = G.TC; if (!C) return;
const { clamp } = C;
const PF = C.PV = {};
const PRO = m => m && m.played && m.rating && !['nt', 'ntY', 'youth'].includes(m.comp);
// 그 경기 팀 평균 평점 (내 평점 제외). 경기 상세 통계와 맞춘 추정: 무승부 6.65 · 1골 차 승 6.98 · 패 6.40 ...
PF.teamR = m => { if (m.tr) return m.tr; const gd = (m.gf || 0) - (m.ga || 0); return 6.95 + (gd > 0 ? .33 + .04 * (Math.min(gd, 4) - 1) : gd < 0 ? -.25 - .04 * (Math.min(-gd, 4) - 1) : 0); };
PF.rel = m => m.rating - PF.teamR(m);
// 최근 활약: n경기 (기본 12), 오래된 경기는 덜 친다, 표본이 적으면 0 쪽으로 당긴다
PF.form = function (S, n, upTo) {
  const ss = S.ss; if (!ss || !ss.matches) return { rel: 0, n: 0, start: 0, min: 0, apps: 0 };
  const today = upTo != null ? upTo : S.w.cal ? S.w.cal.d : 1e9;
  const club = ss.matches.filter(m => !['nt', 'ntY', 'youth'].includes(m.comp) && m.d <= today && (m.club == null || m.club === ss.club) && m.why !== '부상'); // v80.1: 부상으로 빠진 경기는 선발·출전 시간 계산에서 뺀다
  // v81: 이번 시즌 경기가 모자라면 지난 시즌 마지막 경기들로 채운다 (시즌 경계에서 활약 평가가 끊기지 않게)
  const want = n || 12; if (club.length < want && S.wc && S.wc.prevTail && upTo == null) { const pt = S.wc.prevTail.filter(m => m.why !== '부상' && m.club === ss.club); /* v81.3: 다른 구단에서 뛴 경기는 채우지 않는다 */ club.unshift(...pt.slice(-(want - club.length))); }
  const L = club.slice(-(n || 12)); let a = 0, w = 0, k = 1, st = 0, mins = 0, apps = 0;
  for (let i = L.length - 1; i >= 0; i--) { const m = L[i]; if (m.start) st++; if (m.played) { apps++; mins += m.min || 0; }
    if (PRO(m)) { const q = clamp((m.min || 0) / 90, .3, 1) * k; a += PF.rel(m) * q; w += q; } k *= .93; }
  return { rel: w ? a / (w + 2.5) * (1 + 2.5 / Math.max(6, w + 2.5)) : 0, n: w, start: L.length ? st / L.length : 0, min: L.length ? mins / (L.length * 90) : 0, apps, games: L.length };
};
// 소속 팀 수준 (OVR 척도) — 1군이 아닌 경우(유스·임대 전)는 그대로 팀 수준
PF.teamLv = S => { const c = S.w.clubs[S.ss ? S.ss.club : S.car.club]; return c ? (c.str || 66) : 66; };
// 이번 시즌 수상 가산 (이달의 선수 등)
PF.awB = S => { const A = (S.ss && S.ss.mAw) || []; return Math.min(2.5, A.filter(a => a.k === 'potm').length * 1 + A.filter(a => a.k === 'totw').length * .15); };
// 활약 OVR: 표본이 모자라면 null
PF.level = function (S, f) {
  f = f || PF.form(S); if (f.n < 2.5 || f.apps < 3) return null;
  const T = PF.teamLv(S);
  return T + clamp(f.rel, -1.2, 1.6) * 6.5 + (clamp(f.start, 0, 1) - .5) * 4 + (f.min < .25 ? -2 : 0) + PF.awB(S);
};
// 시장·구단이 보는 수준: 표본 신뢰도만큼 OVR에서 활약 OVR 쪽으로 (지난 시즌 기록도 조금)
PF.view = function (S) {
  const o = C.ovrOf(S.p), f = PF.form(S), lv = PF.level(S, f);
  if (lv == null) return { o, v: o, lv: null, f, conf: 0 };
  const conf = clamp((f.n - 2) / 8, 0, 1) * .85;
  return { o, v: o + clamp(lv - o, -8, 14) * conf, lv, f, conf };
};
// 매달 1일: OVR 조정 (월드 커리어)
PF.monthly = function (S, d) {
  const W = S.wc; if (W && S.p && C.WC && C.WC.growTick) try { const g = C.WC.growTick(S); if (g && W.pfY) { if (g > 0) W.pfY.gUp = (W.pfY.gUp || 0) + g; else W.pfY.gDn = (W.pfY.gDn || 0) - g; } } catch (e) { console.error(e); } // v81: 시즌 성장 나눠 반영
  if (W && S.p && C.WC && C.WC.injRecover) try { C.WC.injRecover(S); } catch (e) { console.error(e); }
  if (!W || !S.p || !S.ss || S.car.status === 'youth') return;
  const [y, mo] = C.ymd(d), pm = mo === 1 ? 12 : mo - 1, py = mo === 1 ? y - 1 : y;
  const inM = m => { const [yy, mm] = C.ymd(m.d); return yy === py && mm === pm; };
  const M = (S.ss.matches || []).filter(m => PRO(m) && inM(m) && (m.club == null || m.club === S.ss.club));
  const mins = M.reduce((a, m) => a + (m.min || 0), 0);
  if (W.pfY && W.pfY.y !== S.ss.year && W.pfY.log) { const r = (S.hist || []).filter(z => z.y === W.pfY.y).pop(); if (r && !r.pfl) r.pfl = W.pfY.log.filter(x => x.dv).map(x => [x.d, x.dv]); } // v79: 지난 시즌 매달 변화 (특별 카드의 그때 OVR)
  const Y = W.pfY && W.pfY.y === S.ss.year ? W.pfY : (W.pfY = { y: S.ss.year, up: 0, dn: 0, acc: 0, log: [] });
  if (M.length < 2 || mins < 150) { Y.log.push({ d, n: M.length, dv: 0 }); return; }
  const f = PF.form(S, 10, d), lv = PF.level(S, f); if (lv == null) return;
  const o = C.ovrOf(S.p), gap = lv - o, age = S.p.age;
  // v81: 나이(전성기 구간)에 따라 — 전성기 전엔 잘하면 크게, 못해도 조금만 / 전성기 뒤엔 잘해도 조금, 못하면 크게
  const pk = C.DEV ? C.DEV.mePeak(S) : [23, 29], yrs = age - pk[1];
  const upK = age < pk[0] ? 1.25 : age <= pk[1] ? 1 : Math.max(.25, .7 - yrs * .15), dnK = age < pk[0] ? .45 : age <= pk[1] ? .9 : 1.2 + yrs * .15;
  let dv = gap > 0 ? clamp(gap * .3, 0, 3) * upK : clamp(gap * .12 * dnK, -1.6, 0);
  if (dv > 0 && C.DEV && o >= C.DEV.soft(age)) dv *= f.rel > .8 ? .5 : .2; // 나이 대비 상한 (압도적 활약만 넘는다)
  if (C.DEV && o + dv > C.DEV.hard(age)) dv = Math.max(0, C.DEV.hard(age) - o);
  if (dv > 0) dv = Math.min(dv, 15 - Y.up);
  Y.acc += dv; const step = Y.acc >= 0 ? Math.floor(Y.acc) : Math.ceil(Y.acc);
  if (step) { Y.acc -= step; const h = S.p.hid;
    if (step > 0 && h) { h.cap = Math.max(h.cap || 0, o + step + 1); h.pot = Math.max(h.pot || 0, o + step); }
    C.applyOvrDelta(S.p, step); if (C.WC && C.WC.norm) C.WC.norm(S.p);
    const o1 = C.ovrOf(S.p), real = o1 - o; if (real > 0) Y.up += real; else Y.dn += -real;
    Y.log.push({ d, n: M.length, dv: real, lv: Math.round(lv * 10) / 10 });
    if (real && C.news) C.news(S, `${S.p.name}, ${pm}월 활약으로 OVR ${o} → ${o1}`, real > 0 ? 'mile' : 'info', false);
  } else Y.log.push({ d, n: M.length, dv: 0, lv: Math.round(lv * 10) / 10 });
  if (Y.log.length > 14) Y.log.shift();
};
// 지난 시즌 평점 대신 쓰는 '지금 활약의 평점 환산' — 팀 평균 대비 +0.6이면 7.4쯤으로 본다. 표본이 적으면 지난 시즌 쪽
PF.ratingEq = function (S, last) {
  const f = PF.form(S), cur = 7.1 + clamp(f.rel, -1, 1.4) * 1.1 + (f.start - .5) * .2, k = clamp((f.n - 2) / 8, 0, 1);
  return last != null ? last * (1 - k) + cur * k : k > 0 ? cur : 7.05;
};
// 경기 뒤: 팀 내 역할을 최근 출전·활약으로 다시 본다 (시즌 시작 때 정해진 역할에 묶이지 않게) + 올라가면 재계약 제의
const RK = ['reserve', 'backup', 'rotation', 'starter', 'key'];
PF.roleTick = function (S) {
  const ss = S.ss; if (!ss || !S.wc || !ss.role || ss.role === 'youth' || S.car.status === 'youth' || ss.club !== S.car.club) return;
  // v81.3: 입단 때 합의한 역할 — 보장 기록이 없는 예전 세이브도 이번 이적 기준으로 되살리고, 이미 내려가 있으면 되돌린다
  { const P = S.car.prom, mv = S.wc.moved, d0 = S.w.cal ? S.w.cal.d : 0, L0 = S.wc.roleLock;
    if (P && P.club === S.car.club && mv && mv.club === S.car.club && !mv.later && d0 - mv.d < 183 && (!L0 || L0.club !== S.car.club)) S.wc.roleLock = { club: S.car.club, role: P.role, until: mv.d + 183 };
    const L = S.wc.roleLock; if (L && L.club === S.car.club && d0 < L.until && RK.indexOf(ss.role) >= 0 && RK.indexOf(ss.role) < RK.indexOf(L.role)) { const from = ss.role; ss.role = L.role; ss._roleK = ss.role; ss.roleD = d0; if (C.WC && C.WC.note) C.WC.note(S, `팀 내 역할: ${C.ROLELABEL[from]} → ${C.ROLELABEL[L.role]} (입단 때 합의한 역할)`, 1); } }
  const f = PF.form(S, 8); if (f.games < 5) return;
  const cur = RK.indexOf(ss.role); if (cur < 0) return;
  let tgt = f.start >= .75 ? 3 : f.start >= .5 ? 2 : f.start >= .25 ? 1 : 0;
  if (tgt === 3 && f.rel >= .35 && (PF.level(S, f) || 0) >= PF.teamLv(S) + 1.5) tgt = 4;
  let nw = cur; if (tgt > cur) nw = tgt; else if (tgt < cur - 1 && f.games >= 8 && f.rel < .05) nw = cur - 1; // 내려갈 때는 한 칸씩, 활약이 괜찮으면 그대로
  { const L = S.wc.roleLock, d0 = S.w.cal ? S.w.cal.d : 0; if (L && L.club === S.car.club && d0 < L.until) { const li = RK.indexOf(L.role); if (li >= 0 && nw < li) nw = Math.max(nw, Math.min(cur, li)); } } // v81: 합의한 역할 6개월 보장
  if (nw === cur) return;
  const from = ss.role; ss.role = RK[nw]; ss._roleK = ss.role; ss.roleD = S.w.cal ? S.w.cal.d : 0;
  if (C.WC && C.WC.note) C.WC.note(S, `팀 내 역할: ${C.ROLELABEL[from]} → ${C.ROLELABEL[ss.role]} (최근 ${f.games}경기 선발 ${Math.round(f.start * f.games)}번)`, nw > cur ? 1 : -1);
  if (nw > cur && C.news) C.news(S, `${S.p.name}, ${C.ROLELABEL[ss.role]}(으)로 자리 잡다`, 'mile', false);
  // 위상이 올라가면 시즌 중에도 재계약 (넉 달 안에 서명했으면 생략)
  if (nw > cur && nw >= 2 && S.car.status === 'first' && C.NEG && C.NEG.renewOffer && C.TX && C.TX.st) {
    const X = C.TX.st(S), d = S.w.cal ? S.w.cal.d : 0, last = S.wc.renewL, open = X.deals.some(x => x.type === 'renew' && !x.done && !x.dead);
    if (!open && (!last || d - last.d >= 120) && S.p.age <= 31) C.NEG.renewOffer(S, { why: `팀 내 위상이 ${C.ROLELABEL[from]}에서 ${C.ROLELABEL[ss.role]}(으)로 올라감`, exp: 30 });
  }
};
// 이번 시즌 OVR 변화 (표시용)
PF.seasonDelta = S => { const W = S.wc; if (!W || !W.pfY || !S.ss || W.pfY.y !== S.ss.year) return 0; return (W.pfY.up || 0) - (W.pfY.dn || 0); };
// 글로 된 요약 (프로필 표시용)
PF.summary = function (S) {
  const V = PF.view(S); if (V.lv == null) return null;
  const r = V.f.rel, tag = r >= .6 ? '팀 최상위 활약' : r >= .3 ? '팀 평균보다 확실히 위' : r >= .08 ? '팀 평균보다 조금 위' : r > -.12 ? '팀 평균 수준' : r > -.35 ? '팀 평균보다 아래' : '부진';
  return { tag, rel: r, lv: V.lv, v: V.v, conf: V.conf, start: V.f.start };
};
})(window);
