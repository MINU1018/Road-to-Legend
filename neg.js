// Road to Legend — 개인 협상 (v57): FM식 계약 항목 · 구단 판단(재정·스쿼드·허용치·인내심) · 수정안 · 메디컬·등록 일정
// 약속(출전 시간·포지션·주장·등번호·보강) → 기본 조건(주급·기간·합류 시점) → 보너스·계약금 → 부대 조항
(function (G) {
'use strict';
const C = G.TC, GM = G.TCG, TX = C.TX; if (!TX) return;
const R = () => (C.rng ? C.rng() : Math.random());
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rnd = (a, b) => a + R() * (b - a);
const sig = x => 1 / (1 + Math.exp(-x));
const today = S => S.w.cal ? S.w.cal.d : 0;
const cname = (S, id) => (S.w.clubs[id] || {}).name || '구단';
const note = (S, t, v) => { if (C.WC && C.WC.note) C.WC.note(S, t, v || 0); };
const news = (S, t, k) => { if (C.news) C.news(S, t, k || 'transfer', true); };
const r100 = x => Math.round((x || 0) / 100) * 100;
const r1e4 = x => Math.round((x || 0) / 1e4) * 1e4;
const ROLES = () => C.WC.ROLES; // reserve backup rotation starter key
const lgOf = (S, c) => S.w.lg[(c || {}).lg] || {};
const NEG = C.NEG = {};
const ow = GM.retire; if (ow) GM.retire = function (S) { try { NEG.retireNote(S); } catch (e) { console.error(e); } return ow.apply(this, arguments); };

// ---------- 항목 정의 (화면 순서) ----------
// kind: role 역할 · bool 예/아니오 · sel 선택 · num 숫자 · eur 금액 · wage 주급 · pct 비율 · pair 횟수+금액
NEG.GROUPS = [
  ['약속', [['role', '합의된 출전 시간', 'role'], ['posP', '선호 포지션 기용', 'bool'], ['capt', '주장단', 'sel', [[0, '없음'], [1, '부주장'], [2, '주장']]], ['squad', '선수단 보강 약속', 'bool']]],
  ['기본 조건', [['wage', '주급', 'wage'], ['years', '계약 기간', 'sel', [[1, '1년'], [2, '2년'], [3, '3년'], [4, '4년'], [5, '5년']]], ['start', '합류 시점', 'sel', [['now', '즉시 합류'], ['end', '시즌 종료 후 합류']]], ['num', '선호 등번호', 'num', 1, 99]]],
  ['보너스·계약금', [['loyal', '충성 보너스 (계약금)', 'eur'], ['agent', '에이전트 수수료', 'eur'], ['app', '출전 수당 (경기당)', 'eur'], ['unused', '미출전 교체 수당 (경기당)', 'eur'], ['goal', '득점 보너스 (골당)', 'eur'], ['ast', '도움 보너스 (도움당)', 'eur'], ['csb', '무실점 보너스 (경기당)', 'eur'],
    ['sg', '시즌 득점 달성 보너스', 'pair', '골'], ['toty', '올해의 팀 선정 보너스', 'eur'], ['promo', '승격·잔류 보너스', 'eur'], ['title', '대회 우승 보너스 (우승마다)', 'eur'], ['cont', '대륙 대회 진출 보너스', 'eur']]],
  ['부대 조항', [['bo', '방출 허용 최소 이적료 (바이아웃)', 'eur'], ['boK', '바이아웃 적용 대상', 'sel', [['all', '모든 구단'], ['foreign', '해외 구단만'], ['cont', '대륙 대회 출전 구단만'], ['dom', '국내 구단만']]], ['relF', '강등 시 방출 허용 이적료', 'eur'], ['npF', '승격 실패 시 방출 허용 이적료', 'eur'], ['sellOn', '재이적 시 이적료 일부 지급 (셀온)', 'pct', 0, 30],
    ['rise', '연간 주급 인상률', 'pct', 0, 20], ['top', '최고 주급자 대우', 'bool'], ['appsR', '리그 출전 후 주급 인상', 'pair', '경기'], ['promoR', '승격 시 주급 인상', 'pct', 0, 50], ['relegC', '강등 시 주급 삭감', 'pct', 0, 50], ['capsR', 'A매치 출전 후 주급 인상', 'pair', '경기'],
    ['optExt', '구단 측 선택적 연장', 'sel', [[0, '없음'], [1, '1년'], [2, '2년'], [3, '3년']]], ['autoApps', '마지막 시즌 리그 출전 시 자동 1년 연장', 'num', 0, 38], ['autoPromo', '승격 시 자동 1년 연장', 'bool'], ['coach', '은퇴 후 코칭스태프 전환', 'bool'], ['noSale', '1년 내 이적·임대 불가', 'bool']]]
];
NEG.LBL = {}; for (const [, L] of NEG.GROUPS) for (const it of L) NEG.LBL[it[0]] = it;
// 이 거래에서 쓸 수 있는 항목
NEG.usable = (S, o, k) => {
  const c = S.w.clubs[o.club], gk = S.p.pos === 'GK', df = ['CB', 'LB', 'RB'].includes(S.p.pos), t2 = (lgOf(S, c).tier || 1) >= 2;
  if (o.type === 'loan') return ['role', 'posP', 'wage', 'app'].includes(k);
  if (k === 'agent') return !!(C.WC.agOf && C.WC.agOf(S));
  if (k === 'csb') return gk || df;
  if (k === 'goal' || k === 'ast' || k === 'sg') return !gk;
  if (k === 'npF') return t2;
  if (k === 'coach') return S.p.age >= 30;
  if (k === 'start') return !o.pre && !TX.seasonOver(S);
  if (k === 'boK') return true;
  return true;
};

// ---------- 예상 기록 (보너스 비용 계산용) ----------
function expect(S, role) {
  const p = S.p, ap = { key: 38, starter: 33, rotation: 24, backup: 13, reserve: 5 }[role] || 20, bench = { key: 1, starter: 3, rotation: 8, backup: 14, reserve: 8 }[role] || 6;
  const H = S.hist.filter(r => r.total && r.total.apps >= 8).slice(-2), A = H.reduce((a, r) => (a.g += r.total.goals || 0, a.a += r.total.assists || 0, a.n += r.total.apps || 0, a), { g: 0, a: 0, n: 0 });
  const tl = S.ss ? C.totalAgg(S.ss.matches.filter(m => !['nt', 'ntY', 'youth'].includes(m.comp))) : null; if (tl && tl.apps) { A.g += tl.goals || 0; A.a += tl.assists || 0; A.n += tl.apps; }
  const POSG = { ST: .45, LW: .3, RW: .3, CAM: .25, LM: .2, RM: .2, CM: .1, CDM: .05, LB: .04, RB: .04, CB: .04, GK: 0 }, POSA = { ST: .15, LW: .22, RW: .22, CAM: .25, LM: .2, RM: .2, CM: .12, CDM: .07, LB: .1, RB: .1, CB: .03, GK: 0 };
  const gpa = A.n >= 10 ? A.g / A.n : POSG[p.pos] || .1, apa = A.n >= 10 ? A.a / A.n : POSA[p.pos] || .1;
  return { apps: ap, bench, g: gpa * ap, a: apa * ap, cs: ap * .32 };
}
// ---------- 구단이 처음 내미는 기본 협상안 ----------
TX.defTerms = function (S, o) {
  const c = S.w.clubs[o.club] || {}, w = o.wage || 1000, t2 = (lgOf(S, c).tier || 1) >= 2, esp = lgOf(S, c).nation === 'ESP', val = TX.val(S), gk = S.p.pos === 'GK', young = S.p.age <= 22;
  const t = { role: o.role, posP: 0, capt: 0, squad: 0, wage: w, years: o.years, start: 'now', num: 0,
    loyal: o.type === 'loan' ? 0 : r1e4(w * (o.fee ? 4 : 8)), agent: C.WC.agOf && C.WC.agOf(S) ? r1e4(w * 3) : 0, app: r100(w * .05), unused: 0, goal: gk ? 0 : r100(w * .12), ast: gk ? 0 : r100(w * .06), csb: gk || ['CB', 'LB', 'RB'].includes(S.p.pos) ? r100(w * .06) : 0,
    sg: { n: 0, v: 0 }, toty: 0, promo: t2 ? r1e4(w * 6) : 0, title: r1e4(w * 3), cont: 0,
    bo: esp ? r1e4(val * 3.2) : 0, boK: 'all', relF: 0, npF: 0, sellOn: 0, rise: 0, top: 0, appsR: { n: 0, v: 0 }, promoR: 0, relegC: t2 ? 0 : 0, capsR: { n: 0, v: 0 }, optExt: young && !o.pre ? 1 : 0, autoApps: 0, autoPromo: 0, coach: 0, noSale: 0 };
  if (o.type === 'loan') Object.assign(t, { loyal: 0, title: 0, promo: 0, goal: 0, ast: 0, csb: 0, optExt: 0, bo: 0 });
  return t;
};
const cp = t => JSON.parse(JSON.stringify(t));
// ---------- 비용 (구단 입장, 기준 주급 1년치 대비 %) ----------
TX.cost = function (S, o, t) {
  const ng = TX.negInit(S, o), c = S.w.clubs[o.club] || {}, base = ng.w0, Y = Math.max(1, base * 52), rs = ROLES(), r0 = ng.r0;
  const E = expect(S, t.role), val = TX.val(S), big = (c.str || 70) >= 80;
  const up = rs.indexOf(t.role) - rs.indexOf(r0);
  let D = (t.wage / Math.max(1, base) - 1) * 100;
  D += up <= 0 ? 0 : up === 1 ? 8 : up === 2 ? 22 : 40;
  if (S.p.age >= 30 && t.years >= 3) D += (t.years - 2) * 6; if (S.p.age <= 23 && t.years <= 2) D += 4;
  if (t.start === 'end') D -= 1;
  if (t.posP) D += 1.5; if (t.capt) D += (t.capt === 2 ? 6 : 3) * (big ? 1.4 : 1) + (S.p.age <= 23 ? 3 : 0); if (t.squad) D += 3;
  if (t.num) D += [7, 9, 10, 11].includes(+t.num) ? 2.5 : .4;
  const eur = v => (v || 0) / Y * 100; // 1년치 주급 대비 %
  D += eur(t.loyal) / Math.max(1, t.years) + eur(t.agent) * .8 / Math.max(1, t.years);
  D += eur((t.app || 0) * E.apps + (t.unused || 0) * E.bench + (t.goal || 0) * E.g + (t.ast || 0) * E.a + (t.csb || 0) * E.cs) * .85; // 성과급은 고정 주급보다 덜 부담
  if (t.sg && t.sg.n > 0 && t.sg.v > 0) D += eur(t.sg.v) * sig((E.g - t.sg.n) / 3) * .9;
  D += eur(t.toty) * (['key', 'starter'].includes(t.role) ? .18 : .05) + eur(t.promo) * .35 + eur(t.title) * clamp(((c.str || 70) - 72) / 30, .05, .5) + eur(t.cont) * .3;
  if (t.bo > 0) { const m = t.bo / Math.max(1, val); let x = m >= 3 ? 0 : m >= 2 ? (3 - m) * 4 : m >= 1.2 ? 4 + (2 - m) * 9 : 12 + (1.2 - m) * 25; x *= { all: 1, foreign: .55, cont: .45, dom: .6 }[t.boK || 'all']; D += x; }
  if (t.relF > 0) D += (c.str || 70) < 72 ? 3 : 1.2; if (t.npF > 0) D += 2;
  D += (t.sellOn || 0) * .35 + (t.rise || 0) * Math.max(0, t.years - 1) * .9 + (t.top ? (big ? 7 : 4) : 0);
  if (t.appsR && t.appsR.n > 0 && t.appsR.v > 0) D += t.appsR.v / Math.max(1, base) * 100 * sig((E.apps * .8 - t.appsR.n) / 4) * .7;
  D += (t.promoR || 0) * .25 - (t.relegC || 0) * .2;
  if (t.capsR && t.capsR.n > 0 && t.capsR.v > 0) D += t.capsR.v / Math.max(1, base) * 100 * .3;
  D -= (t.optExt || 0) * 2.2; if (t.autoApps > 0) D += 1.5; if (t.autoPromo) D += .6; if (t.coach) D += .5; if (t.noSale) D += 3;
  return D;
};
// ---------- 구단의 허용치 (재정·스쿼드·나를 원하는 정도·인내심) ----------
TX.negInit = function (S, o) {
  if (o.ng2 && o.ng2.v === 57) return o.ng2;
  const c = S.w.clubs[o.club] || {}, ng = C.WC.negInit(S, o), ag = C.WC.agA ? (C.WC.agA(S, 'neg') + C.WC.agA(S, 'rel')) / 2 : 0;
  const head = (ng.max / Math.max(1, ng.w0) - 1) * 100 + ((c.str || 70) >= 80 ? 0 : 3);
  const fin = clamp(((c.cash || 0) / Math.max(1, (c.rev || 1) * .25) - 1) * 4, -6, 6);
  const slot = C.SLOT[S.p.pos], n = C.SLOTN[slot] || 1, me = C.ovrOf(S.p);
  const depth = c.sq ? c.sq.filter(e => C.SLOT[e[1]] === slot && e[2] >= me - 2).length : n;
  const need = clamp((n - depth) * 2.5, -4, 6);
  const want = clamp(((o.fee || 0) / Math.max(1, TX.val(S)) - .8) * 6, -3, 6) + (o.src === 'direct' ? -2 : 0);
  const locks = {};
  if (R() < .25) locks.num = 1; // 원하는 등번호는 이미 주인이 있다
  if ((c.str || 70) >= 78 && R() < .55) locks.capt = 1; // 주장단은 이미 정해져 있다
  if ((c.str || 70) >= 82 && R() < .35) locks.boMin = r1e4(TX.val(S) * 2.5); // 빅클럽: 바이아웃은 높게만
  const hasAg = C.WC.agOf && C.WC.agOf(S) ? 1 : 0; // v58: 에이전트가 협상하면 구단이 더 참고, 더 많이 양보한다
  const pat = clamp(Math.round(60 + hasAg * 10 + ag * 8 + rnd(0, 20)), 50, 100);
  const agB = hasAg * 3 + ag * 1.5;
  const parts = { head, fin, need, want, ag: agB };
  return (o.ng2 = { v: 57, w0: ng.w0, r0: ng.r0, head, parts, P: head + 2 + fin + need + want + agB, pat, pat0: pat, locks, n: 0, hist: [], base: cp(TX.defTerms(S, o)), club: null, mine: null });
};
NEG.tol = (S, o) => { const ng = TX.negInit(S, o); return ng.P - (1 - ng.pat / 100) * 4; };
// 고칠 순서: 부담이 큰 약속·조항부터 구단 기본안 쪽으로 되돌린다
const FIX = ['capt', 'top', 'noSale', 'squad', 'sellOn', 'rise', 'boK', 'bo', 'relF', 'npF', 'capsR', 'appsR', 'promoR', 'toty', 'sg', 'cont', 'title', 'promo', 'agent', 'loyal', 'unused', 'app', 'goal', 'ast', 'csb', 'optExt', 'relegC', 'autoApps', 'autoPromo', 'posP', 'coach', 'role', 'years', 'wage'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
NEG.diff = (a, b) => Object.keys(Object.assign({}, a, b)).filter(k => !same(a[k], b[k]));
// 조건 제시 → { ok } | { counter, why, ch:[바뀐 항목] } | { gone, why } | { no, why }
TX.ask2 = function (S, o, t) {
  const ng = TX.negInit(S, o);
  if (o.negRes === 'deal') return { no: 1, why: '이미 합의한 계약입니다. 조건을 바꿀 수 없습니다.' };
  if (ng.locks.num && t.num && t.num !== ng.base.num) return { no: 1, why: '원하는 등번호는 이미 주인이 있다고 합니다.' };
  if (ng.locks.capt && t.capt) return { no: 1, why: '주장단은 이미 정해져 있다고 합니다.' };
  if (ng.locks.boMin && t.bo > 0 && t.bo < ng.locks.boMin) return { no: 1, why: `바이아웃은 ${C.fmtEUR(ng.locks.boMin)} 이상만 넣을 수 있다고 못 박았습니다.` };
  if (t.wage < ng.base.wage * .5) return { no: 1, why: '주급이 너무 낮습니다.' };
  if (ng.pat <= 0) return { gone: 1, why: '구단이 더 이상 협상하지 않습니다.' };
  ng.n++;
  const D = TX.cost(S, o, t), P = NEG.tol(S, o), p = sig((P - D) / 3);
  ng.mine = cp(t); ng.hist.push({ t: cp(t), D: Math.round(D * 10) / 10 });
  if (R() < p) { TX.applyTerms(S, o, t); o.negRes = 'deal'; return { ok: 1, why: '구단이 조건을 받아들였습니다.' }; }
  ng.pat = Math.max(ng.n <= 1 ? 12 : 0, ng.pat - Math.min(45, 10 + Math.max(0, D - P) * 1.1 + rnd(0, 6))); // 첫 제시에서 바로 결렬되지는 않는다
  if (ng.pat <= 0) { o.withdrawn = true; o.negRes = 'gone'; o.dead = 1; o.why = '개인 협상 결렬'; TX.st(S).ban[o.club] = today(S) + Math.round(rnd(14, 28)); return { gone: 1, why: '요구가 너무 높다며 구단이 협상을 접었습니다. 한동안 이 구단과는 협상할 수 없습니다.' }; }
  // 수정안: 비싼 항목부터 구단 기본안으로 되돌려 허용치에 맞춘다
  const cnt = cp(t), B = ng.base, rs = ROLES(), goal = P - 1;
  for (const k of FIX) { if (TX.cost(S, o, cnt) <= goal) break;
    if (k === 'wage') { const over = TX.cost(S, o, cnt) - goal; cnt.wage = Math.max(B.wage, r100(cnt.wage * (1 - over / 100))); continue; }
    if (k === 'role') { if (rs.indexOf(cnt.role) > rs.indexOf(ng.r0) + 1) cnt.role = rs[rs.indexOf(ng.r0) + 1]; continue; }
    if (k === 'years') { if (S.p.age >= 30 && cnt.years > 2) cnt.years = 2; continue; }
    if (k === 'bo') { if (cnt.bo > 0 && cnt.bo < TX.val(S) * 2.5) cnt.bo = B.bo || r1e4(TX.val(S) * 2.5); continue; }
    if (!same(cnt[k], B[k])) cnt[k] = cp(B[k]); }
  if (S.p.age >= 30 && cnt.years > 2 && TX.cost(S, o, cnt) > goal) cnt.years = 2;
  const ch = NEG.diff(t, cnt);
  if (!ch.length) { cnt.wage = Math.max(B.wage, r100(cnt.wage * .96)); ch.push('wage'); }
  o.cnt2 = cnt; ng.club = cp(cnt); ng.ch = ch;
  const gapTxt = D - P > 12 ? '요구가 구단 생각과 차이가 큽니다' : '몇 가지만 조정하면 합의할 수 있다고 합니다';
  return { counter: cnt, ch, why: `${gapTxt} — 조정: ${ch.map(k => (NEG.LBL[k] || [k, k])[1]).join(', ')}` };
};
TX.applyTerms = function (S, o, t) {
  const rs = ROLES(), up = rs.indexOf(t.role) > rs.indexOf(o.role);
  Object.assign(o, { wage: t.wage, years: t.years, role: up ? t.role : o.role, promise: up ? t.role : o.promise || null, neg: true, terms: cp(t) });
  o.cnt2 = null;
};
TX.takeCounter = (S, o) => { if (o.cnt2 && o.negRes !== 'deal') { TX.applyTerms(S, o, o.cnt2); o.negRes = 'deal'; } };

// ---------- 메디컬·등록 일정 (v57: 바로 끝나지 않는다) ----------
// 개인 합의 → 메디컬 날짜(2~4일 뒤) → 결과 → 서류·등록(1~3일 뒤) → 공식 발표 · 이적
TX.schedule = function (S, o) {
  if (!o || o.done || o.dead) return { no: 1 };
  if (!(o.cs && o.cs.st === 'ok')) return { no: 1, why: '구단 간 이적료 합의가 아직입니다.' };
  if (TX.movedIn(S) && o.type !== 'loan') return { no: 1, why: '이번 이적시장에 이미 이적했습니다.' };
  if (!o.neg) TX.applyTerms(S, o, TX.defTerms(S, o)), o.negRes = 'deal';
  if (o.stg) return { no: 1, why: '이미 일정이 잡혀 있습니다.' };
  const d = today(S), tw = C.txWindowAt ? C.txWindowAt(d) : null, cap = x => tw && !o.pre ? Math.min(x, tw.d1) : x;
  o.stg = 'med'; o.medD = cap(d + 2 + Math.floor(R() * 3)); o.regD = null;
  for (const x of TX.st(S).deals) if (x !== o && !x.done && !x.dead && !x.stg) { x.hold = 1; }
  note(S, `${cname(S, o.club)} 메디컬 테스트 일정 — ${C.fmtDateY(o.medD)}`, 0);
  return { ok: 1, why: `메디컬 테스트는 ${C.fmtDateY(o.medD)}에 합니다.` };
};
// 날마다: 일정이 된 거래를 진행 (TX.day 앞에서 부른다)
NEG.step = function (S, d) {
  const out = [];
  for (const o of TX.st(S).deals) { if (o.done || o.dead || !o.stg) continue;
    if (o.stg === 'med' && d >= o.medD) { const md = TX.medical(S, o);
      if (md.fail) { o.dead = 1; o.why = md.why; out.push({ t: `${cname(S, o.club)} 이적 무산 — ${md.why}`, k: 'tx', o }); for (const x of TX.st(S).deals) x.hold = 0; continue; }
      o.medOk = 1; o.medWhy = md.why || ''; o.stg = 'reg'; const tw = C.txWindowAt ? C.txWindowAt(d) : null; o.regD = Math.min(d + 1 + Math.floor(R() * 3), tw && !o.pre ? Math.max(d, tw.d1) : 1e9);
      out.push({ t: `${cname(S, o.club)} 메디컬 통과${md.why ? ' · ' + md.why : ''} — ${C.fmtDateY(o.regD)} 공식 발표 예정`, k: 'tx', o }); continue; }
    if (o.stg === 'reg' && d >= o.regD) { const r = NEG.complete(S, o); out.push({ t: r.msg, k: 'tx', o, big: 1 }); } }
  return out;
};
NEG.complete = function (S, o) {
  o.stg = 'fin'; o.done = 1;
  for (const x of TX.st(S).deals) if (x !== o && !x.done && !x.dead) { x.dead = 1; x.why = '다른 구단으로 이적'; }
  const t = o.terms || {};
  // 셀온: 지금 구단을 떠날 때 받은 셀온 조항
  if (S.car.sellOn && o.fee) { const v = Math.round(o.fee * S.car.sellOn / 100); S.p.money = (S.p.money || 0) + v; note(S, `셀온 조항으로 이적료의 ${S.car.sellOn}% (${C.fmtEUR(v)}) 받음`, 1); }
  if (o.pre || (t.start === 'end' && !TX.seasonOver(S))) { S.wc.pre = Object.assign({}, o, { acc: true, freeA: o.pre ? 1 : 0, keepFee: o.pre ? 0 : 1 }); news(S, `${S.p.name}, ${cname(S, o.club)}와 계약 합의 — ${o.pre ? '계약이 끝나는 여름에 자유 이적' : '시즌이 끝나면 합류'}`); S.wc.moved = { d: today(S), club: o.club, y: S.w.year, type: o.type, later: 1 };
    return { ok: 1, msg: `${cname(S, o.club)}와 계약했습니다 — ${o.pre ? '계약이 끝나는 여름에 자유 이적' : '시즌이 끝나면 합류'}` }; }
  GM.midMove(S, o);
  return { ok: 1, msg: `${cname(S, o.club)} 이적 공식 발표${TX.seasonOver(S) ? ' · 다음 시즌부터 합류' : ''}` };
};
// 기존 즉시 확정(TX.finish)은 일정 잡기로
TX.finish = function (S, o) { const r = TX.schedule(S, o); return r.ok ? Object.assign(r, { sched: 1 }) : r; };

// ---------- 입단할 때 조건 적용 ----------
TX.onJoin = function (S, o) {
  const t = Object.assign(TX.defTerms(S, o), o.terms || {}), car = S.car, c = S.w.clubs[o.club] || {};
  car.bo = null; car.kick = 0; car.img = 0; car.bon = 0; car.relC = 0;
  if (t.loyal) { S.p.money = (S.p.money || 0) + t.loyal; note(S, `충성 보너스(계약금) ${C.fmtEUR(t.loyal)} 받음`, 0); }
  if (t.bo > 0) car.bo = t.bo; else if (lgOf(S, c).nation === 'ESP') car.bo = r1e4(TX.val(S) * 3.2); // 스페인은 바이아웃 의무
  car.boK = t.boK || 'all'; car.relF = t.relF || 0; car.npF = t.npF || 0; car.sellOn = t.sellOn || 0;
  if (t.num) S.p.num = +t.num;
  car.ct = { app: t.app || 0, unused: t.unused || 0, goal: t.goal || 0, ast: t.ast || 0, csb: t.csb || 0, sg: t.sg || null, toty: t.toty || 0, promo: t.promo || 0, title: t.title || 0, cont: t.cont || 0, rise: t.rise || 0, top: t.top || 0, appsR: t.appsR && t.appsR.n ? Object.assign({ done: 0 }, t.appsR) : null, promoR: t.promoR || 0, relegC: t.relegC || 0, capsR: t.capsR && t.capsR.n ? Object.assign({ done: 0 }, t.capsR) : null, optExt: t.optExt || 0, autoApps: t.autoApps || 0, autoPromo: t.autoPromo || 0, coach: t.coach || 0, noSale: t.noSale ? S.w.year + 1 : 0, posP: t.posP ? S.p.pos : null, capt: t.capt || 0, squad: t.squad || 0, y0: S.w.year };
  car.lgAt = c.lg || null; car.relLg = c.lg || null;
  if (t.capt) news(S, `${S.p.name}, ${c.name} ${t.capt === 2 ? '주장' : '부주장'}으로 선임`, 'info');
  TX.ctJoin(S, o.club, o.role, o.fee || 0);
};
// ---------- 시즌 끝: 수당·보너스·주급 조항 ----------
TX.seasonPay = function (S) {
  const car = S.car, ss = S.ss, K = car.ct; if (!ss || !K || ss.club !== car.club) return 0;
  const cm = ss.matches.filter(m => !['nt', 'ntY', 'youth'].includes(m.comp) && (!m.club || m.club === car.club)), t = C.totalAgg(cm);
  const pl = cm.filter(m => m.played).length, bn = cm.filter(m => !m.played && m.bench).length;
  const parts = [];
  const add = (l, v) => { if (v > 0) parts.push([l, Math.round(v)]); };
  add('출전 수당', K.app * pl); add('미출전 교체 수당', K.unused * bn); add('득점 보너스', K.goal * (t.goals || 0)); add('도움 보너스', K.ast * (t.assists || 0)); add('무실점 보너스', K.csb * (t.cs || 0));
  if (K.sg && K.sg.n > 0 && (t.goals || 0) >= K.sg.n) add(`시즌 ${K.sg.n}골 달성 보너스`, K.sg.v);
  if (K.toty && (ss.awards || []).some(a => a.k === 'tots')) add('올해의 팀 선정 보너스', K.toty);
  if (K.title && (ss.trophies || []).length) add('우승 보너스', K.title * ss.trophies.filter(x => x.k !== 'nt').length);
  const lgT = (S.w.lg[ss.lgId] || {}).tier || 1;
  if (K.cont && lgT === 1 && ss.lgPos && ss.lgPos <= 4) add('대륙 대회 진출 보너스', K.cont);
  if (K.promo && ss.lgPos && ((lgT >= 2 && ss.lgPos <= 2) || (ss.lgN && ss.lgPos <= ss.lgN - 3))) add(lgT >= 2 && ss.lgPos <= 2 ? '승격 보너스' : '잔류 보너스', K.promo);
  const sum = parts.reduce((a, x) => a + x[1], 0);
  if (sum > 0) { S.p.money = (S.p.money || 0) + sum; note(S, `계약 보너스 ${C.fmtEUR(sum)} (${parts.map(x => x[0]).join('·')})`, 1); }
  ss.ctPay = parts;
  // 주급 조항
  const lgMs = cm.filter(m => m.comp === 'league' && m.played).length;
  if (K.appsR && !K.appsR.done && lgMs >= K.appsR.n) { K.appsR.done = 1; car.wage += K.appsR.v; note(S, `리그 ${K.appsR.n}경기 출전 — 주급 인상 조항 발동`, 1); }
  const caps = S.hist.reduce((a, r) => a + ((r.ntA || {}).apps || 0), 0) + C.totalAgg(ss.matches.filter(m => m.comp === 'nt')).apps;
  if (K.capsR && !K.capsR.done && caps >= K.capsR.n) { K.capsR.done = 1; car.wage += K.capsR.v; note(S, `A매치 ${K.capsR.n}경기 — 주급 인상 조항 발동`, 1); }
  if (K.rise && car.contract > S.w.year) { car.wage = r100(car.wage * (1 + K.rise / 100)); note(S, `연간 주급 인상 ${K.rise}%`, 0); }
  // 계약 연장 조항
  if (car.contract === S.w.year) {
    if (K.autoApps && lgMs >= K.autoApps) { car.contract++; note(S, `마지막 시즌 리그 ${K.autoApps}경기 출전 — 계약 자동 1년 연장`, 1); news(S, `${S.p.name}, 출전 조건 충족으로 계약 1년 자동 연장`, 'transfer'); }
    else if (K.optExt && TX.ctOf(S) >= 50 && ['key', 'starter', 'rotation'].includes(ss.role)) { car.contract += K.optExt; note(S, `구단이 선택적 연장 조항 행사 — 계약 ${K.optExt}년 연장`, 0); news(S, `${cname(S, car.club)}, ${S.p.name} 계약 연장 옵션 행사`, 'transfer'); K.optExt = 0; }
  }
  return sum;
};
// ---------- 이적시장이 열릴 때 (승격·강등 조항) ----------
TX.windowOpen = function (S) {
  const car = S.car, K = car.ct, c = S.w.clubs[car.club]; if (!c || !car.lgAt) { if (c) car.lgAt = c.lg; return null; }
  const t0 = (S.w.lg[car.lgAt] || {}).tier || 1, t1 = (S.w.lg[c.lg] || {}).tier || 1, up = t1 < t0, down = t1 > t0;
  let rel = null;
  if (K) {
    if (up && K.promoR) { car.wage = r100(car.wage * (1 + K.promoR / 100)); note(S, `승격 — 주급 ${K.promoR}% 인상 조항`, 1); }
    if (down && K.relegC) { car.wage = r100(car.wage * (1 - K.relegC / 100)); note(S, `강등 — 주급 ${K.relegC}% 삭감 조항`, -1); }
    if (up && K.autoPromo) { car.contract++; note(S, '승격 — 계약 자동 1년 연장', 1); }
  }
  if (down && (car.relF > 0 || car.relC)) rel = { k: 'rel', fee: car.relF || 0, why: '강등 시 방출 허용 조항' };
  else if (!up && t0 >= 2 && car.npF > 0) rel = { k: 'np', fee: car.npF, why: '승격 실패 시 방출 허용 조항' };
  car.lgAt = c.lg;
  return rel;
};
// 바이아웃 대상 확인 (해외·국내·대륙 대회 출전 구단 한정)
NEG.boOK = function (S, o) {
  const car = S.car, k = car.boK || 'all'; if (k === 'all') return true;
  const my = S.w.clubs[car.club], c = S.w.clubs[o.club]; if (!my || !c) return true;
  const n0 = lgOf(S, my).nation, n1 = lgOf(S, c).nation;
  if (k === 'foreign') return n0 !== n1; if (k === 'dom') return n0 === n1;
  if (k === 'cont') { const L = lgOf(S, c); return (L.tier || 1) === 1 && (S.w.last && S.w.last[c.lg] ? S.w.last[c.lg].indexOf(c.id) : 9) < 4; }
  return true;
};
const ic0 = TX.initClub;
TX.initClub = function (S, o) {
  if (o.cs) return o.cs;
  const car = S.car;
  // 1년 내 이적·임대 불가 약속: 구단이 팔지 않는다 (바이아웃은 예외)
  if (car.ct && car.ct.noSale && S.w.year < car.ct.noSale && !(car.bo && o.fee >= car.bo)) { o.acc = false; return (o.cs = { st: 'no', ask: 0, max: 0, bids: [o.fee], n: 0, req: 1, press: 1, lock: 1 }); }
  if (car.bo && o.fee >= car.bo && !NEG.boOK(S, o)) { const keep = car.bo; car.bo = null; const r = ic0(S, o); car.bo = keep; return r; }
  if (car.relOpen && o.fee >= car.relOpen.fee) { o.acc = true; o.bo = 1; return (o.cs = { st: 'ok', bo: 1, rel: 1, bids: [o.fee] }); }
  return ic0(S, o);
};
// 은퇴 후 코칭스태프 전환
NEG.retireNote = S => { const K = S.car && S.car.ct; if (K && K.coach) news(S, `${S.p.name}, 은퇴 후 ${cname(S, S.car.club)} 코칭스태프로 합류`, 'info'); };

// ---------- v58: 여름 '커리어 결정' 화면 없이 ----------
// 시즌이 바뀌는 날, 계약이 남아 있으면 자동으로 잔류하고(임대 복귀·프로 계약도 자동), 그때 남아 있던 제의는 이적시장이 닫힐 때까지
// 날짜를 두고 하나씩 이적 센터로 도착한다. 결정이 꼭 필요한 경우(계약 만료·방출·무소속)에만 결정 화면이 남는다
NEG.mustDecide = S => { const st = S.stance || {}; return !S.car.club || S.car.status === 'free' || !!st.release || !!st.expired || !!(st.youthEnd && st.release); };
const nx0 = GM.nextSeason;
GM.nextSeason = function (S) {
  nx0(S);
  if (!S.wc || S.phase !== 'window' || !C.TX) return;
  try { NEG.autoWindow(S); } catch (e) { console.error(e); }
};
NEG.autoWindow = function (S) {
  const st = S.stance || {}, X = TX.st(S), d = today(S), tw = C.txWindowAt ? C.txWindowAt(d) : null, end = tw ? tw.d1 - 1 : d + 25;
  // 사전 계약·이미 합의한 이적은 그대로 진행
  const ai = (S.offers || []).findIndex(o => o.agreed && !o.withdrawn);
  if (ai >= 0) { GM.decideWindow(S, { kind: 'offer', i: ai }); if (S.phase === 'window') return; S.offers = []; finishAuto(S); return; }
  if (NEG.mustDecide(S)) return; // 계약 만료·무소속: 결정 화면
  // 남은 제의 → 이적 센터 (도착일을 이적시장 기간에 흩어 둔다, 막판 도착도 섞는다)
  const left = (S.offers || []).filter(o => !o.withdrawn);
  for (const o of left) {
    const ex = X.deals.find(x => x.id && x.id === o.id);
    if (ex) { ex.done = 0; ex.dead = 0; continue; }
    if (X.deals.some(x => x.club === o.club && !x.dead && !x.done)) continue;
    const x = TX.mk(S, o.club, { fee: o.fee || 0 }); if (!x) continue;
    Object.assign(x, { type: o.type || 'transfer', role: o.role || x.role, wage: o.wage || x.wage, years: o.years || x.years });
    if (o.type === 'loan') { x.fee = 0; x.cs = { st: 'ok', bids: [] }; x.acc = true; }
    const span = Math.max(1, end - d), late = R() < .25;
    x.at = late ? Math.max(d + 1, end - Math.floor(R() * 4)) : d + 1 + Math.floor(R() * Math.min(span, 18)); if (late) x.late = 1;
  }
  S.offers = [];
  if (st.extend) { const W = S.wc, RQ = W.req = W.req || { log: [], last: {}, grace: [], sign: null, n: 0 };
    if (!RQ.log.some(x => x.st === 'offer')) { RQ.log.unshift({ id: (RQ.n = (RQ.n || 0) + 1), k: 'renew', d, rd: d, st: 'offer', res: `${cname(S, S.car.club)}이(가) 계약 연장을 제안했다 · ${st.extend.years}년 · 주급 ${C.fmtEUR ? C.fmtEUR(st.extend.wage) : st.extend.wage}`, offer: { wage: st.extend.wage, years: st.extend.years + (S.car.contract - S.w.year + 1), exp: d + 28 } });
      TX.inbox(S, { k: 'req', t: `${cname(S, S.car.club)}이(가) 계약 연장을 제안했습니다`, go: 'req' }); } }
  const kind = st.back ? 'back' : st.promote ? 'promote' : (st.youthEnd && !st.release) ? 'promote' : S.car.status === 'youth' ? 'youth' : 'stay';
  GM.decideWindow(S, { kind });
  if (kind === 'back') note(S, `임대가 끝나 ${cname(S, S.car.club)}로 돌아왔다`, 0);
  if (kind === 'promote') { note(S, `${cname(S, S.car.club)}과 1군 프로 계약을 맺었다`, 1); news(S, `${cname(S, S.car.club)}, ${S.p.name}과 첫 프로 계약`, 'transfer'); }
  finishAuto(S);
};
function finishAuto(S) { if (C.WC && C.WC.tick) C.WC.tick(S); }
// v58: 계약 마지막 해 봄(2~5월) — 구단이 먼저 재계약 여부를 알려 준다. 재계약을 안 하면 계약이 끝나는 여름에 자유 이적
NEG.spring = function (S, d) {
  const car = S.car, W = S.wc; if (!W || car.status !== 'first' || car.contract !== S.w.year || W.rnY === S.w.year) return [];
  const m = C.ymd(d)[1]; if (m < 2 || m > 5 || R() > 1 / 30) return [];
  W.rnY = S.w.year; const c = S.w.clubs[car.club]; if (!c || !C.renewDecision) return [];
  const r = C.renewDecision(S, c), RQ = W.req = W.req || { log: [], last: {}, grace: [], sign: null, n: 0 };
  if (r && r.renew) { const wage = Math.max(r.wage, car.wage), years = r.years;
    RQ.log.unshift({ id: (RQ.n = (RQ.n || 0) + 1), k: 'renew', d, rd: d, st: 'offer', res: `계약 만료를 앞두고 ${cname(S, car.club)}이(가) 재계약을 제안했다 · ${years}년 · 주급 ${C.fmtEUR ? C.fmtEUR(wage) : wage}`, offer: { wage, years: years + 1, exp: d + 35 } });
    TX.inbox(S, { k: 'req', t: `계약 만료를 앞두고 ${cname(S, car.club)}이(가) 재계약을 제안했습니다`, go: 'req', big: 1 });
    return [`${cname(S, car.club)}이(가) 재계약을 제안했습니다 (내 구단 > 요청·현황)`]; }
  note(S, `${cname(S, car.club)}은(는) 재계약할 생각이 없다 — 계약이 끝나면 자유 이적`, 0);
  TX.inbox(S, { k: 'req', t: `${cname(S, car.club)}이(가) 재계약하지 않기로 했습니다. 다른 구단의 사전 계약 제의를 받을 수 있습니다`, go: 'tx' });
  return [];
};
})(window);
