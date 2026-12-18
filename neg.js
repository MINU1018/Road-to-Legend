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

// ---------- v82: 리그·구단 규모별 급여 구조 ----------
// 빅리그 1부: 기본급 위주 · 성과급은 정액(우승·대륙 대회) / 중상위 리그(포르투갈·네덜란드·튀르키예·사우디·MLS·브라질·잉글랜드 2부 등): 기본급 높고 성과급 조금
// 변방 1부: 기본급 낮고 승리 수당·대륙 대회 진출 보너스 비중이 큼 / 하부 리그: 출전·승리 수당 위주, 승격 보너스
// 금액은 '리그 평균 주급(1군 선수)'에 그 구단 주급 수준(리그 평균 대비)을 곱해 정한다 — 같은 리그라도 강팀일수록 크다
const PBIG = new Set(['ENG', 'ESP', 'GER', 'ITA', 'FRA']), PUP = new Set(['NED', 'POR', 'BEL', 'TUR', 'SAU', 'USA', 'BRA', 'MEX', 'QAT', 'UAE']);
NEG.payClass = (w, c) => { const L = c && w.lg[c.lg]; if (!L) return 'low'; const n = L.nation, t = L.tier || 1; if (t === 1 && PBIG.has(n)) return 'big'; if ((t === 1 && PUP.has(n)) || (t === 2 && n === 'ENG')) return 'upper'; return t === 1 ? 'peri' : 'low'; };
NEG.PAYNAME = { big: '빅리그', upper: '중상위 리그', peri: '변방 1부 리그', low: '하부 리그' };
// base 기본급 비율(시장 주급 대비) · app 출전 · win 승리 · goal 골(주 단위, 리그 평균 주급 × 구단 수준) · title 우승(주) · cont 대륙 대회 본선(연 기본급 비율) · promo 승격(주) · sign 계약금(주급 몇 주) · free 자유계약 계약금 배수
NEG.PAYP = { big: { base: 1, app: .03, win: .05, goal: .12, title: 7, cont: .08, promo: 0, sign: 6, free: 2.5 }, upper: { base: .93, app: .06, win: .18, goal: .18, title: 9, cont: .25, promo: 0, sign: 4, free: 2.2 },
  peri: { base: .78, app: .12, win: .5, goal: .28, title: 8, cont: .6, promo: 0, sign: 3, free: 2 }, low: { base: .66, app: .35, win: .45, goal: .25, title: 6, cont: 0, promo: 10, sign: 2, free: 1.6 } };
NEG.lgWage = function (w, lid) { // 리그 평균 주급 (1군 선수, 해마다 한 번 계산)
  if (!w._lgW || w._lgW.y !== w.year) try { Object.defineProperty(w, '_lgW', { value: { y: w.year, m: {} }, writable: true, enumerable: false, configurable: true }); } catch (e) { w._lgW = { y: w.year, m: {} }; }
  const M = w._lgW.m; if (M[lid] != null) return M[lid]; const L = w.lg[lid]; let s = 0, n = 0;
  for (const id of (L && L.clubs) || []) { const c = w.clubs[id]; for (const e of (c && c.sq) || []) if (e[8] > 0 && !e[7]) { s += e[8]; n++; } }
  return (M[lid] = n ? s / n : 2000);
};
NEG.clubF = (w, c) => { const sq = ((c && c.sq) || []).filter(e => e[8] > 0); const av = sq.length ? sq.reduce((a, e) => a + e[8], 0) / sq.length : 0, lw = NEG.lgWage(w, c.lg); return clamp(av && lw ? av / lw : 1, .45, 2.6); };
// 구단 주급 한도: 팀 최고 주급의 1.2배(스타 영입), 재정이 나쁘면 더 낮게
NEG.wageCap = function (S, c, ovr) {
  const nat = lgOf(S, c).nation || c.nat, wf = C.wageFor(c, ovr || Math.max(C.ovrOf(S.p), TX.pv(S)), nat), top = ((c.sq || []).reduce((a, e) => Math.max(a, e[8] || 0), 0)) || wf;
  const fin = clamp(.8 + ((c.cash || 0) / Math.max(1, (c.rev || 1) * .25)) * .2, .8, 1.15);
  return r100(Math.max(wf * 1.15, Math.min(top * 1.2, wf * 2.2)) * fin);
};
NEG.offerWage = (S, c, wf) => { const P = NEG.PAYP[NEG.payClass(S.w, c)], bs = Math.min(1, P.base + (NEG.foreign(S, c) && P.base < 1 ? .08 : 0)); return r100(Math.min(wf * bs * rnd(.88, 1.1), NEG.wageCap(S, c))); }; // v82: 제의 기본급 = 시장 주급 × 리그 기본급 비율, 구단 한도 안
NEG.foreign = (S, c) => { const n = lgOf(S, c).nation || c.nat; const ps = C.RL && C.RL.passports ? C.RL.passports(S) : [S.p.nat]; return !ps.includes(n); };
// 구단이 제시하는 보너스 꾸러미 (기본급 w 기준)
NEG.pkg = function (S, c, w, o) {
  const rr = x => x >= 1e5 ? r1e4(x) : x >= 1e4 ? Math.round(x / 1e3) * 1e3 : r100(x);
  const K = NEG.payClass(S.w, c), P = NEG.PAYP[K], lw = NEG.lgWage(S.w, c.lg), cf = NEG.clubF(S.w, c), u = lw * cf, gk = S.p.pos === 'GK', dfn = ['CB', 'LB', 'RB', 'LWB', 'RWB', 'CDM'].includes(S.p.pos);
  const fr = NEG.foreign(S, c) && K !== 'big' ? 1.3 : 1, t2 = (lgOf(S, c).tier || 1) >= 2, rk = (c.lg && S.w.lg[c.lg] ? S.w.lg[c.lg].clubs.map(id => S.w.clubs[id]).filter(Boolean).sort((a, b) => b.str - a.str).findIndex(x => x.id === c.id) : 9);
  const free = !(o && o.fee) && o && o.type !== 'renew';
  return { K, app: r100(u * P.app), win: r100(u * P.win), goal: gk ? 0 : r100(u * P.goal * fr), ast: gk ? 0 : r100(u * P.goal * .5 * fr), csb: gk || dfn ? r100(u * P.goal * .45) : 0,
    title: rr(u * P.title * (rk <= 2 ? 1 : rk <= 5 ? .7 : .4)), cont: rk <= 3 && P.cont ? rr(w * 52 * P.cont) : 0, promo: t2 && P.promo ? rr(u * P.promo) : 0,
    loyal: rr(w * P.sign * (free ? P.free : 1)), agent: C.WC.agOf && C.WC.agOf(S) ? rr(o && o.fee ? Math.min(o.fee * .05, w * 52 * .25) : w * 52 * .08) : 0 };
};
// 나라별 소득세 (축구 선수가 실제로 내는 대략의 실효 세율)
NEG.TAXR = { ENG: .45, SCO: .45, WAL: .45, ESP: .45, GER: .45, ITA: .43, FRA: .45, POR: .35, NED: .38, BEL: .5, AUT: .48, SUI: .3, DEN: .52, SWE: .5, NOR: .46, FIN: .45, GRE: .44, TUR: .2, CYP: .3, ISR: .45, POL: .3, CZE: .23, CRO: .3, SRB: .2, ROU: .1, BUL: .1, HUN: .15, UKR: .19, RUS: .15, IRL: .48, ISL: .45, SVN: .4, SVK: .25,
  SAU: 0, UAE: 0, QAT: 0, USA: .42, CAN: .45, MEX: .35, BRA: .27, ARG: .35, URU: .3, CHI: .35, COL: .33, JPN: .45, KOR: .38, CHN: .45, AUS: .45, IND: .3, IDN: .3, THA: .3, MAS: .28, VIE: .3, EGY: .22, MAR: .37, RSA: .45 };
NEG.taxRate = (S, c) => { c = c || S.w.clubs[S.car.club]; const n = c ? (lgOf(S, c).nation || c.nat) : null; const v = n ? NEG.TAXR[n] : null; return v == null ? .3 : v; };
// ---------- 항목 정의 (화면 순서) ----------
// kind: role 역할 · bool 예/아니오 · sel 선택 · num 숫자 · eur 금액 · wage 주급 · pct 비율 · pair 횟수+금액
NEG.GROUPS = [
  ['약속', [['role', '합의된 출전 시간', 'role'], ['posP', '선호 포지션 기용', 'bool'], ['capt', '주장단', 'sel', [[0, '없음'], [1, '부주장'], [2, '주장']]], ['squad', '선수단 보강 약속', 'bool']]],
  ['기본 조건', [['wage', '주급', 'wage'], ['years', '계약 기간', 'sel', [[1, '1년'], [2, '2년'], [3, '3년'], [4, '4년'], [5, '5년']]], ['start', '합류 시점', 'sel', [['now', '즉시 합류'], ['end', '시즌 종료 후 합류']]], ['num', '선호 등번호', 'num', 1, 99]]],
  ['보너스·계약금', [['loyal', '충성 보너스 (계약금)', 'eur'], ['agent', '에이전트 수수료', 'eur'], ['app', '출전 수당 (경기당)', 'eur'], ['win', '승리 수당 (경기당)', 'eur'], ['unused', '미출전 교체 수당 (경기당)', 'eur'], ['goal', '득점 보너스 (골당)', 'eur'], ['ast', '도움 보너스 (도움당)', 'eur'], ['csb', '무실점 보너스 (경기당)', 'eur'],
    ['sg', '시즌 득점 달성 보너스', 'pair', '골'], ['toty', '올해의 팀 선정 보너스', 'eur'], ['promo', '승격·잔류 보너스', 'eur'], ['title', '대회 우승 보너스 (우승마다)', 'eur'], ['cont', '대륙 대회 진출 보너스', 'eur']]],
  ['부대 조항', [['bo', '방출 허용 최소 이적료 (바이아웃)', 'eur'], ['boK', '바이아웃 적용 대상', 'sel', [['all', '모든 구단'], ['foreign', '해외 구단만'], ['cont', '대륙 대회 출전 구단만'], ['dom', '국내 구단만']]], ['relF', '강등 시 방출 허용 이적료', 'eur'], ['npF', '승격 실패 시 방출 허용 이적료', 'eur'], ['sellOn', '재이적 시 이적료 일부 지급 (셀온)', 'pct', 0, 30],
    ['rise', '연간 주급 인상률', 'pct', 0, 20], ['top', '최고 주급자 대우', 'bool'], ['appsR', '리그 출전 후 주급 인상', 'pair', '경기'], ['promoR', '승격 시 주급 인상', 'pct', 0, 50], ['relegC', '강등 시 주급 삭감', 'pct', 0, 50], ['capsR', 'A매치 출전 후 주급 인상', 'pair', '경기'],
    ['optExt', '구단 측 선택적 연장', 'sel', [[0, '없음'], [1, '1년'], [2, '2년'], [3, '3년']]], ['autoApps', '마지막 시즌 리그 출전 시 자동 1년 연장', 'num', 0, 38], ['autoPromo', '승격 시 자동 1년 연장', 'bool'], ['coach', '은퇴 후 코칭스태프 전환', 'bool'], ['noSale', '1년 내 이적·임대 불가', 'bool']]]
];
// v59: 임대 협상 항목 — 주급은 원소속팀과 임대 구단이 나눠 낸다(직접 깎지 않는 한 총액은 그대로). 완전 이적 조건은 미리 합의
NEG.LGROUPS = [
  ['역할·출전 비전', [['role', '합의된 출전 시간', 'role'], ['posP', '선호 포지션 기용', 'bool']]],
  ['주급', [['lw', '임대 구단 주급 부담', 'pct', 0, 100], ['cut', '임대 기간 자진 주급 삭감', 'pct', 0, 50]]],
  ['보너스', [['app', '출전 수당 (경기당)', 'eur'], ['win', '승리 수당 (경기당)', 'eur'], ['goal', '득점 보너스 (골당)', 'eur'], ['ast', '도움 보너스 (도움당)', 'eur']]],
  ['완전 이적', [['buy', '완전 영입 조항', 'sel', [[0, '없음'], [1, '영입 옵션 (임대 구단 선택)'], [3, '조건부 의무 영입 (출전 조건)'], [2, '의무 영입']]], ['buyApps', '의무 전환 조건: 임대 시즌 공식전 출전', 'num', 5, 45], ['buyFee', '완전 영입 이적료', 'eur'], ['buyWage', '완전 이적 시 주급', 'wage'], ['buyYears', '완전 이적 시 계약 기간', 'sel', [[2, '2년'], [3, '3년'], [4, '4년'], [5, '5년']]]]]
];
// v70: 항목 설명 (협상 화면에 작게)
NEG.TIP = { agent: '구단이 내 에이전트에게 대신 내는 돈. 받은 만큼 내가 에이전트에게 낼 남은 수수료가 줄고, 남으면 다음 수수료에서 빠진다. 많이 요구할수록 구단 부담이 커져 다른 조건 여지가 줄어든다.', capt: '주장: 입단하면서 바로 완장(감독이 웬만해선 빼지 않음·동료·팬 관계 상승). 부주장: 주장이 빠지면 먼저 완장을 찬다.', posP: '감독이 주 포지션 쪽 기용을 먼저 본다.' };
NEG.groupsFor = o => o && o.type === 'loan' ? NEG.LGROUPS : NEG.GROUPS;
NEG.LBL = {}; for (const [, L] of NEG.GROUPS.concat(NEG.LGROUPS)) for (const it of L) NEG.LBL[it[0]] = it;
// 이 거래에서 쓸 수 있는 항목
NEG.usable = (S, o, k) => {
  const c = S.w.clubs[o.club], gk = S.p.pos === 'GK', df = ['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(S.p.pos), t2 = (lgOf(S, c).tier || 1) >= 2;
  if (o.type === 'loan') { if (['goal', 'ast'].includes(k)) return S.p.pos !== 'GK'; if (['buyFee', 'buyWage', 'buyYears'].includes(k)) return true; return NEG.LGROUPS.some(([, L]) => L.some(it => it[0] === k)); }
  if (o.type === 'renew' && ['start', 'sellOn', 'squad', 'noSale', 'relF', 'npF'].includes(k)) return false; // v60: 재계약에는 없는 항목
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
  // v59: 구단은 보너스를 '예상 횟수'와 '액면가'를 섞어 본다 — 득점 보너스를 빼고 무실점 보너스를 넣는 식의 맞바꿈이 통하도록 최소 횟수를 둔다
  return { apps: ap, bench, g: Math.max(gpa * ap, 6), a: Math.max(apa * ap, 5), cs: Math.max(ap * .32, 6) };
}
// ---------- v59: 임대 기본안 ----------
NEG.loanBase = function (S, o) {
  const c = S.w.clubs[o.club] || {}, my = S.car.wage || o.wage || 1000, cap = C.wageFor ? C.wageFor(c, C.ovrOf(S.p), (S.w.lg[c.lg] || {}).nation || c.nat) : my, val = TX.val(S);
  const lw = clamp(Math.max(Math.round(cap / Math.max(1, my) * 100 / 5) * 5, 100 - TX.loanParentMax(S)), 20, 100), w = my * lw / 100;
  return { role: o.role, posP: 0, lw, cut: 0, wage: my, app: r100(w * .04), win: 0, goal: S.p.pos === 'GK' ? 0 : r100(w * .08), ast: S.p.pos === 'GK' ? 0 : r100(w * .04), buy: 0, buyApps: 20, buyFee: r1e4(val * 1.1), buyWage: r100(Math.max(cap, my * .9)), buyYears: S.p.age <= 23 ? 4 : 3, years: 1 };
};
// 임대 부담 (임대 구단 입장, 임대 구단이 내는 주급 1년치 대비 %)
NEG.loanCost = function (S, o, t) {
  const B = TX.negInit(S, o).base, my = S.car.wage || 1000, pay0 = Math.max(1, my * B.lw / 100), Y = pay0 * 52, rs = ROLES(), E = expect(S, t.role);
  const pay = my * (1 - (t.cut || 0) / 100) * (t.lw || 0) / 100;
  let D = (pay / pay0 - 1) * 100;
  const up = rs.indexOf(t.role) - rs.indexOf(B.role); D += up <= 0 ? 0 : up === 1 ? 10 : 30; if (t.posP) D += 2;
  const eur = v => (v || 0) / Y * 100;
  D += eur((t.app || 0) * E.apps + (t.win || 0) * E.apps * .45 + (t.goal || 0) * E.g + (t.ast || 0) * E.a) * .85;
  const val = TX.val(S); if (t.buy === 1) D -= 4; if (t.buy === 2) D += 6 + Math.max(0, (t.buyFee / Math.max(1, val) - .9)) * 25; if (t.buy === 3) D += 2 + Math.max(0, (t.buyFee / Math.max(1, val) - .9)) * 18 - Math.max(0, (t.buyApps || 20) - 20) * .25; // v66: 조건부 의무 — 조건이 쉬울수록 임대 구단 부담
  if (t.buy) { D += Math.max(0, (t.buyFee || 0) / Math.max(1, B.buyFee) - 1) * -10; D += Math.max(0, (t.buyWage || 0) / Math.max(1, B.buyWage) - 1) * 30 + Math.max(0, (t.buyYears || 3) - B.buyYears) * 2; }
  // 원소속팀이 내 주급 나머지를 내는 데 동의할지 — 지나치게 원소속 부담이 크면 원소속 쪽에서 거부(별도 판정), 여기선 임대 구단 부담만
  return D;
};
// ---------- 구단이 처음 내미는 기본 협상안 ----------
TX.defTerms = function (S, o) {
  if (o.type === 'loan') return NEG.loanBase(S, o);
  const c = S.w.clubs[o.club] || {}, w = o.wage || 1000, t2 = (lgOf(S, c).tier || 1) >= 2, esp = lgOf(S, c).nation === 'ESP', val = TX.val(S), gk = S.p.pos === 'GK', young = S.p.age <= 22;
  // v59: 구단마다 기본안이 다르다 (구단·거래마다 고정된 성향값)
  const hs = String(o.club) + (o.id || ''); let hv = 7; for (let i = 0; i < hs.length; i++) hv = (hv * 31 + hs.charCodeAt(i)) % 9973; const vr = .7 + (hv % 61) / 100, vb = .75 + ((hv >> 3) % 51) / 100;
  const PK = NEG.pkg(S, c, w, o); // v82: 리그 수준·구단 규모에 맞춘 보너스 (예전: 주급에 비례 — 주급이 높게 잡히면 하부 리그 구단도 골 보너스·우승 보너스가 과했다)
  const t = { role: o.role, posP: 0, capt: 0, squad: 0, wage: w, years: o.years, start: 'now', num: 0,
    loyal: o.type === 'loan' ? 0 : (PK.loyal * vr >= 1e5 ? r1e4(PK.loyal * vr) : Math.round(PK.loyal * vr / 1e3) * 1e3), agent: PK.agent, app: r100(PK.app * vb), win: r100(PK.win * vb), unused: PK.K === 'low' ? r100(PK.app * .4) : 0, goal: r100(PK.goal * vb), ast: r100(PK.ast * vb), csb: r100(PK.csb * vb),
    sg: { n: 0, v: 0 }, toty: 0, promo: PK.promo, title: PK.title, cont: PK.cont,
    bo: esp ? r1e4(val * 3.2) : 0, boK: 'all', relF: 0, npF: 0, sellOn: 0, rise: S.p.age <= 21 && hv % 3 ? 5 + (hv % 2) * 5 : 0, top: 0, appsR: S.p.age <= 21 && hv % 4 === 0 ? { n: 15, v: r100(w * .2) } : { n: 0, v: 0 }, promoR: 0, relegC: t2 ? 0 : 0, capsR: { n: 0, v: 0 }, optExt: young && !o.pre ? 1 : 0, autoApps: 0, autoPromo: 0, coach: 0, noSale: 0 };
  // v79: 상황별 기본 조항 — 하부 리그 구단은 승격 시 주급 인상, 어린 선수는 매년 주급 인상·출전 후 인상을 보통 기본으로 넣는다
  if (o.type !== 'loan') {
    if (t2) { t.promoR = 10 + (hv % 4) * 5; if (S.p.age <= 27 && hv % 2) t.autoPromo = 1; }
    if (S.p.age <= 23) { t.rise = Math.max(t.rise, S.p.age <= 21 ? 8 + (hv % 3) : 5 + (hv % 2) * 2); if (!(t.appsR && t.appsR.n)) t.appsR = { n: S.p.age <= 21 ? 10 : 15, v: r100(w * (S.p.age <= 21 ? .25 : .15)) }; }
    const V = S.wc && C.PV && S.ss ? C.PV.view(S) : null; if (V && V.conf > .4 && V.v >= (c.str || 70) + 5 && (lgOf(S, c).tier || 1) >= 2) t.relF = r1e4(val * .6); // 상위 리그로 갈 만한 선수: 강등 시 방출 허용
  }
  if (o.type === 'loan') Object.assign(t, { loyal: 0, title: 0, promo: 0, goal: 0, ast: 0, csb: 0, optExt: 0, bo: 0 });
  if (o.type === 'renew') { const car = S.car, K = car.ct || {}; // v60: 재계약은 지금 계약 조항에서 출발한다 (바이아웃은 올리는 쪽으로)
    Object.assign(t, { loyal: r1e4(w * 3 * vr), app: Math.max(t.app, K.app || 0), win: Math.max(t.win || 0, K.win || 0), goal: Math.max(t.goal, K.goal || 0), ast: Math.max(t.ast, K.ast || 0), csb: Math.max(t.csb, K.csb || 0), bo: car.bo ? r1e4(Math.max(car.bo, val * (o.def ? 2.6 : 2))) : esp ? r1e4(val * 3.2) : 0, sellOn: 0, optExt: 0, rise: S.p.age <= 23 ? t.rise : 0 }); }
  return t;
};
const cp = t => JSON.parse(JSON.stringify(t));
// ---------- 비용 (구단 입장, 기준 주급 1년치 대비 %) ----------
TX.cost = function (S, o, t) {
  if (o.type === 'loan') return NEG.loanCost(S, o, t);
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
  D += eur((t.app || 0) * E.apps + (t.win || 0) * E.apps * .45 + (t.unused || 0) * E.bench + (t.goal || 0) * E.g + (t.ast || 0) * E.a + (t.csb || 0) * E.cs) * .85; // 성과급은 고정 주급보다 덜 부담
  if (t.sg && t.sg.n > 0 && t.sg.v > 0) D += eur(t.sg.v) * sig((E.g - t.sg.n) / 3) * .9;
  D += eur(t.toty) * (['key', 'starter'].includes(t.role) ? .18 : .05) + eur(t.promo) * .35 + eur(t.title) * clamp(((c.str || 70) - 72) / 30, .05, .5) + eur(t.cont) * .3;
  if (t.bo > 0) { const m = t.bo / Math.max(1, val); let x = m >= 3 ? 0 : m >= 2 ? (3 - m) * 4 : m >= 1.2 ? 4 + (2 - m) * 9 : 12 + (1.2 - m) * 25; x *= { all: 1, foreign: .55, cont: .45, dom: .6 }[t.boK || 'all']; D += x; }
  if (t.relF > 0) D += (c.str || 70) < 72 ? 3 : 1.2; if (t.npF > 0) D += 2;
  D += (t.sellOn || 0) * .35 + (t.rise || 0) * Math.max(0, t.years - 1) * (S.p.age <= 21 ? .4 : S.p.age <= 24 ? .65 : .9) + (t.top ? (big ? 7 : 4) : 0); // v59: 어린 유망주의 연간 인상은 구단도 흔히 넣어 준다
  if (t.appsR && t.appsR.n > 0 && t.appsR.v > 0) D += t.appsR.v / Math.max(1, base) * 100 * sig((E.apps * .8 - t.appsR.n) / 4) * .7;
  D += (t.promoR || 0) * .25 - (t.relegC || 0) * .2;
  if (t.capsR && t.capsR.n > 0 && t.capsR.v > 0) D += t.capsR.v / Math.max(1, base) * 100 * .3;
  D -= (t.optExt || 0) * 2.2; if (t.autoApps > 0) D += 1.5; if (t.autoPromo) D += .6; if (t.coach) D += .5; if (t.noSale) D += 3;
  return D;
};
// ---------- 구단의 허용치 (재정·스쿼드·나를 원하는 정도·인내심) ----------
TX.negInit = function (S, o) {
  if (o.ng2 && o.ng2.v === 80) return o.ng2;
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
  const hasAg = C.WC.agOf && C.WC.agOf(S) ? (C.WC.agL && C.WC.agL(S, 'ct') < 2 ? .6 : 1) : 0; // v58: 에이전트가 협상하면 구단이 더 참고, 더 많이 양보한다 (v73: 계약 2단계부터 계약서 검토까지 다 해서 온전히)
  const pat = clamp(Math.round(60 + hasAg * 10 + ag * 8 + rnd(0, 20)), 50, 100);
  const agB = hasAg * 3 + ag * 1.5;
  // v79: 협상력 — 아쉬운 쪽이 양보한다. 지금 활약이 이 구단 수준보다 높을수록, 재계약이면 남은 계약이 짧을수록·지금 주축일수록, 노리는 구단이 많을수록 구단이 더 허용한다
  let lev = 0; const V = S.wc && C.PV && S.ss ? C.PV.view(S) : null;
  if (V && V.conf > .25) lev += clamp((V.v - (c.str || 70)) * .55, -2.5, 6);
  if (o.type === 'renew') { const yl = TX.yearsLeft ? TX.yearsLeft(S) : 2, role = (S.ss && S.ss.role) || S.lastRole; lev += yl <= 1 ? 4 : yl === 2 ? 2 : 0; if (['key', 'starter'].includes(role)) lev += 2; lev += (S.wc && S.wc.lev) || 0; } // v82: 언론 발언(재계약 압박·충성)
  { const hot = TX.st(S).deals.filter(x => x !== o && !x.dead && !x.done && x.type !== 'loan' && x.type !== 'renew').length; lev += Math.min(4, hot) * (o.type === 'renew' ? 1.6 : .8); }
  lev = clamp(lev, -3, 12);
  const parts = { head, fin, need, want, ag: agB, lev };
  const base = cp(TX.defTerms(S, o));
  // v79.8: 구단이 정말 중요하게 여기는 조건만 자물쇠 (노랑 = 제한적 협상, 빨강 = 협상 불가) — 대신 다른 조건으로 보상해 준다
  const clk = {}, rs = ROLES(), gk = S.p.pos === 'GK', dfn = ['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(S.p.pos);
  if (o.type !== 'loan') {
    if (fin <= -2.5) { clk.wage = 2; base.rise = Math.max(base.rise || 0, S.p.age <= 26 ? 8 : 5); if (!gk) base.goal = r100((base.goal || 0) * 1.5); if (gk || dfn) base.csb = r100((base.csb || 0) * 1.5); } // 돈이 없는 구단: 주급은 못 올리는 대신 매년 인상·성과급
    else if (need >= 2.5 && rs.indexOf(base.role) >= rs.indexOf('starter')) { clk.role = 2; clk.wage = 1; if (!gk) base.goal = r100((base.goal || 0) * 1.35); if (gk || dfn) base.csb = r100((base.csb || 0) * 1.35); base.app = r100((base.app || 0) * 1.2); } // 꼭 필요한 선수: 출전 시간은 확실히 보장, 주급은 제한적으로 · 활약하면 보너스
    else if (fin < 0 && R() < .5) clk.wage = 1;
    if (locks.boMin) clk.bo = 1; if (locks.capt) clk.capt = 2; if (locks.num) clk.num = 2;
    if (S.p.age <= 22 && base.optExt && Object.keys(clk).length < 3) clk.optExt = 1;
  }
  return (o.ng2 = { v: 80, w0: ng.w0, r0: ng.r0, head, parts, P: head + 2 + fin + need + want + agB + lev, pat, pat0: pat, locks, clk, n: 0, hist: [], base, club: null, mine: null, myLk: {} });
};
// v59: 다른 구단도 나를 노리면 뺏기기 싫어서 더 허용한다
NEG.rivals = (S, o) => TX.st(S).deals.filter(x => x !== o && !x.done && !x.dead && !x.at && x.type !== 'loan' && x.type !== 'renew' && x.cs && x.cs.st !== 'no').length;
NEG.tol = (S, o) => { const ng = TX.negInit(S, o), rv = Math.min(3, NEG.rivals(S, o)); return Math.max(2, ng.P - (1 - ng.pat / 100) * 4 + rv * 2.5); };
// 부담 (구단 기본안 = 0 기준, 기준 주급 1년치 대비 %)
NEG.rel = (S, o, t) => TX.cost(S, o, t) - TX.cost(S, o, TX.negInit(S, o).base);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
NEG.diff = (a, b) => Object.keys(Object.assign({}, a, b)).filter(k => !same(a[k], b[k]));
// 구단이 깎을 수 있는 항목과 최저선 (내가 강하게 요구한 항목은 마지막에 절반만 양보)
const EURK = ['loyal', 'agent', 'app', 'unused', 'goal', 'ast', 'csb', 'toty', 'promo', 'title', 'cont', 'win', 'buyWage'];
const CUT = ['buy', 'buyWage', 'win', 'top', 'noSale', 'capt', 'squad', 'sellOn', 'rise', 'capsR', 'appsR', 'promoR', 'toty', 'sg', 'cont', 'title', 'promo', 'unused', 'app', 'csb', 'ast', 'goal', 'agent', 'loyal', 'relF', 'npF', 'posP', 'autoApps', 'autoPromo', 'coach', 'bo', 'role', 'wage'];
const val = (t, k) => t[k] && typeof t[k] === 'object' ? t[k].v || 0 : +t[k] || 0;
const setv = (t, k, v) => { if (t[k] && typeof t[k] === 'object') t[k] = Object.assign({}, t[k], { v }); else t[k] = v; };
function floorOf(S, o, k, B) { if (k === 'wage') return B.wage; if (k === 'lw') return B.lw; if (k === 'buyWage') return B.buyWage; if (k === 'loyal' || k === 'agent') return Math.round((B[k] || 0) * .5); return Math.round(val(B, k) * .4 / 100) * 100; } // 구단이 먼저 넣어 준 보너스는 40%까지만 깎는다
// 숫자 항목: 부담이 goal 이하가 되는 가장 큰 값 (못 맞추면 최저선)
function shave(S, o, t, k, lo, goal) {
  const hi = val(t, k); if (hi <= lo) return false; const step = ['sellOn', 'rise', 'promoR', 'relegC', 'lw'].includes(k) ? 1 : 100;
  setv(t, k, lo); if (NEG.rel(S, o, t) > goal) return true;
  let a = lo, b = hi; for (let i = 0; i < 18 && b - a > step; i++) { const m = Math.round((a + b) / 2 / step) * step; setv(t, k, m); if (NEG.rel(S, o, t) <= goal) a = m; else b = m; }
  setv(t, k, a); return true;
}
// 조건 제시 → { ok } | { counter, why, ch:[바뀐 항목], keep:[받아들인 항목] } | { gone, why } | { no, why }
// v79.8: 출전 시간 약속의 상한 — 같은 포지션 선수층에서 내 순위로 정한다 (돈을 깎는다고 올려 주지 않는다)
NEG.roleCap = function (S, o) {
  const c = S.w.clubs[o.club] || {}, rs = ROLES(), B = TX.negInit(S, o).base, slot = C.SLOT[S.p.pos], n = C.SLOTN[slot] || 1, me = C.ovrOf(S.p);
  const oth = (c.sq || []).filter(e => C.SLOT[e[1]] === slot && !(o.type === 'renew' && false)).map(e => e[2]).sort((a, b) => b - a);
  const above = oth.filter(v => v > me + 1).length, top = oth[0] || 0;
  const ex = above < n ? (me >= top + 3 || (above === 0 && n === 1 && me >= top)) ? 'key' : 'starter' : above < n * 2 ? 'rotation' : above < n * 3 ? 'backup' : 'reserve';
  return rs[Math.max(rs.indexOf(B.role), rs.indexOf(ex))];
};
// v79.8: 자물쇠 — 내가 건 고정 조건의 무게 (빨강 2 · 노랑 1). 허용치를 넘기면 구단이 불쾌해한다
NEG.lkBudget = (S, o) => { const ng = TX.negInit(S, o); return 2 + ((ng.parts && ng.parts.lev) >= 4 ? 1 : 0) + ((ng.parts && ng.parts.ag) >= 3 ? 1 : 0); };
NEG.lkScore = lk => Object.values(lk || {}).reduce((a, v) => a + (v === 2 ? 2 : v === 1 ? 1 : 0), 0);
TX.ask2 = function (S, o, t, myLk) {
  const ng = TX.negInit(S, o); if (myLk) ng.myLk = Object.assign({}, myLk);
  if (o.negRes === 'deal') return { no: 1, why: '이미 합의한 계약입니다. 조건을 바꿀 수 없습니다.' };
  if (ng.locks.num && t.num && t.num !== ng.base.num) return { no: 1, why: '원하는 등번호는 이미 주인이 있다고 합니다.' };
  if (ng.locks.capt && t.capt) return { no: 1, why: '주장단은 이미 정해져 있다고 합니다.' };
  if (ng.locks.boMin && t.bo > 0 && t.bo < ng.locks.boMin) return { no: 1, why: `바이아웃은 ${C.fmtEUR(ng.locks.boMin)} 이상만 넣을 수 있다고 못 박았습니다.` };
  if (o.type !== 'loan' && t.wage < ng.base.wage * .5) return { no: 1, why: '주급이 너무 낮습니다.' };
  if (o.type !== 'loan' && S.w.clubs[o.club]) { const cap = NEG.wageCap(S, S.w.clubs[o.club]); if (t.wage > Math.max(cap, ng.base.wage) * 1.05) return { no: 1, why: `${cname(S, o.club)}의 주급 체계로는 주급 ${C.fmtEUR(Math.max(cap, ng.base.wage))}까지가 한계라고 합니다 (팀 최고 주급 기준). 대신 승리·출전 수당이나 계약금을 올려 보세요.` }; }
  if (o.type === 'loan' && (t.lw || 0) < 100 && TX.loanParent && !TX.loanParent(S, o, t)) return { no: 1, why: `${cname(S, S.car.club)}이(가) 남은 주급(${100 - t.lw}%)까지 낼 수는 없다고 합니다. 임대 구단 부담을 올리거나 직접 주급을 낮추세요.` };
  if (ng.pat <= 0) return { gone: 1, why: '구단이 더 이상 협상하지 않습니다.' };
  { const rs0 = ROLES(), B0 = ng.base, L0 = k => (NEG.LBL[k] || [k, k])[1];
    if (o.type !== 'loan' && Math.abs(rs0.indexOf(t.role) - rs0.indexOf(B0.role)) > 1) return { no: 1, why: `합의된 출전 시간은 구단 제안(${C.ROLELABEL[B0.role] || B0.role})에서 한 단계까지만 바꿀 수 있습니다.` };
    // 구단 빨간 자물쇠: 구단에 더 부담이 되는 쪽으로는 바꿀 수 없다
    for (const k in ng.clk || {}) if (ng.clk[k] === 2 && !same(t[k], B0[k])) { const t0 = cp(t); t0[k] = cp(B0[k]); if (k === 'role' ? rs0.indexOf(t.role) > rs0.indexOf(B0.role) : NEG.rel(S, o, t) > NEG.rel(S, o, t0) + .05) return { no: 1, why: `${L0(k)}은(는) 구단이 협상 불가(빨간 자물쇠)로 못 박은 조건입니다.` }; }
    // 내 빨간 자물쇠가 구단 빨간 자물쇠와 부딪히면 합의 불가
    for (const k in ng.myLk || {}) if (ng.myLk[k] === 2 && (ng.clk || {})[k] === 2 && !same(t[k], B0[k])) return { no: 1, why: `${L0(k)}은(는) 양쪽 모두 협상 불가로 걸어 합의할 수 없습니다.` }; }
  ng.n++;
  const B = ng.base, prev = ng.club || B, prevMine = ng.mine;
  // 내가 이번에 고집한 항목: 구단의 직전 안과 다르게 낸 항목. 직전 내 요구와도 같다면(재차 요구) '강경'
  const focus = NEG.diff(prev, t).filter(k => k !== 'num'), firm = prevMine ? focus.filter(k => same(prevMine[k], t[k])) : [];
  if (firm.length) ng.firmN = (ng.firmN || 0) + 1; // 같은 요구를 다시 내면 구단도 조금씩 물러선다
  const lkOver = Math.max(0, NEG.lkScore(ng.myLk) - NEG.lkBudget(S, o)); // 자물쇠를 남발하면 허용치가 줄고 인내심이 더 깎인다
  const D = NEG.rel(S, o, t), P = NEG.tol(S, o) + Math.min(5, (ng.firmN || 0) * 1.6) - lkOver * 2.5;
  // 출전 시간: 상한을 넘으면 다른 조건과 상관없이 그 자리에서 구단 안으로 (돈과 맞바꾸지 않는다)
  const capR = o.type === 'loan' ? null : NEG.roleCap(S, o), rsX = ROLES(), roleX = capR && rsX.indexOf(t.role) > rsX.indexOf(capR);
  // 구단 노란 자물쇠: 구단 안에서 10%(단계 항목은 1단계)까지만
  const yel = []; for (const k in ng.clk || {}) if (ng.clk[k] === 1) { const a = val(t, k), b = val(ng.base, k); if (typeof a === 'number' && typeof b === 'number' && b > 0 && a > b * 1.1 + 1) yel.push(k); }
  ng.mine = cp(t); ng.hist.push({ t: cp(t), D: Math.round(D * 10) / 10 });
  if (!roleX && !yel.length && (D <= Math.max(1, P * .55) || R() < sig((P - D) / 1.6))) { TX.applyTerms(S, o, t); o.negRes = 'deal'; o.lk = { me: cp(ng.myLk || {}), club: cp(ng.clk || {}) }; return { ok: 1, why: D <= .3 ? '구단 기본안보다 부담이 크지 않아 바로 받아들였습니다.' : '구단이 조건을 받아들였습니다.' }; }
  ng.pat = Math.max(ng.n <= 1 ? 15 : 0, ng.pat - clamp(4 + Math.max(0, D - P) * .9 + rnd(0, 4) - firm.length * 1.5 + lkOver * 4, 3, 40));
  if (ng.pat <= 0) { o.withdrawn = true; o.negRes = 'gone'; o.dead = 1; o.why = '개인 협상 결렬'; TX.st(S).ban[o.club] = today(S) + Math.round(rnd(14, 28)); TX.remember(S, o, t, 'gone'); return { gone: 1, why: '요구가 너무 높다며 구단이 협상을 접었습니다. 한동안 이 구단과는 협상할 수 없습니다.' }; }
  // 수정안: ① 내가 고집하지 않은 항목부터 깎거나 빼고(맞바꿈) ② 그래도 넘치면 고집한 항목은 직전 안과 중간으로 ③ 마지막으로 주급
  const cnt = cp(t), goal = P - .4, rs = ROLES(), keepF = new Set(firm.length ? firm : focus.slice(0, 2));
  if (roleX) cnt.role = capR; for (const k of yel) setv(cnt, k, r100(val(ng.base, k) * 1.1));
  const myR = new Set(Object.keys(ng.myLk || {}).filter(k => ng.myLk[k] === 2)), myY = new Set(Object.keys(ng.myLk || {}).filter(k => ng.myLk[k] === 1));
  for (const k of myR) keepF.add(k); for (const k of myY) keepF.add(k);
  const over = () => NEG.rel(S, o, cnt) > goal;
  for (const k of CUT) { if (!over()) break; if (keepF.has(k) || k === 'wage' || k === 'role') continue;
    if (k === 'buy') { if (cnt.buy === 2) cnt.buy = 1; continue; }
    if (k === 'bo') { if (cnt.bo > 0 && cnt.bo < TX.val(S) * 2.5) cnt.bo = B.bo || r1e4(TX.val(S) * 2.5); continue; }
    if (EURK.includes(k) || ['sellOn', 'rise', 'promoR', 'sg', 'appsR', 'capsR'].includes(k)) { shave(S, o, cnt, k, Math.min(val(cnt, k), floorOf(S, o, k, B)), goal); continue; }
    if (['top', 'noSale', 'squad', 'posP', 'autoPromo', 'coach'].includes(k)) { if (cnt[k]) cnt[k] = 0; continue; }
    if (k === 'capt') { if (cnt.capt) cnt.capt = Math.max(0, cnt.capt - 1); continue; }
    if (k === 'autoApps' && cnt.autoApps) { cnt.autoApps = 0; continue; }
    if ((k === 'relF' || k === 'npF') && cnt[k]) { cnt[k] = 0; continue; } }
  // 고집한 항목은 중간에서 만나기 (강경하면 그대로 두고 다른 데서 더 깎았으니 여기선 건너뜀)
  for (const k of focus) { if (!over()) break; if (myR.has(k) || (firm.includes(k) && k !== 'wage' && k !== 'role')) continue;
    if (k === 'role') { if (rs.indexOf(cnt.role) > rs.indexOf(ng.r0) + 1) cnt.role = rs[rs.indexOf(ng.r0) + 1]; continue; }
    if (k === 'years') { if (S.p.age >= 30 && cnt.years > 2) cnt.years = 2; continue; }
    const a = val(cnt, k), b = val(prev, k); if (typeof a === 'number' && a > b) { setv(cnt, k, Math.round((a + b) / 2 / 100) * 100); continue; }
    if (typeof cnt[k] === 'number' && !['years', 'num', 'optExt', 'capt'].includes(k)) continue;
    if (!same(cnt[k], prev[k]) && k !== 'num') cnt[k] = cp(prev[k]); }
  if (over() && o.type === 'loan' && cnt.lw > B.lw) shave(S, o, cnt, 'lw', B.lw, goal);
  // 내 노란 자물쇠: 그래도 넘치면 내 요구와 구단 안의 중간까지만 물러선다
  for (const k of myY) { if (!over()) break; const a = val(cnt, k), b = val(prev, k); if (typeof a === 'number' && a > b && k !== 'wage') setv(cnt, k, r100((a + b) / 2)); }
  if (over() && myR.has('wage')) { ng.pat = Math.max(0, ng.pat - 6); return { no: 1, why: `고정한 주급(빨간 자물쇠)으로는 합의할 수 없다고 합니다. 다른 조건을 낮추거나 자물쇠를 푸세요.${lkOver ? ' 조건을 너무 많이 못 박아 구단이 불편해합니다.' : ''}` }; }
  if (over() && cnt.wage > B.wage) { if (firm.includes('wage') || myY.has('wage')) { const pw = Math.max(B.wage, prev.wage || B.wage); cnt.wage = Math.max(pw, r100((pw + t.wage) / 2)); } else shave(S, o, cnt, 'wage', B.wage, goal); }
  if (over() && S.p.age >= 30 && cnt.years > 2) cnt.years = 2;
  const ch = NEG.diff(t, cnt);
  if (!ch.length) { if (cnt.wage > B.wage) cnt.wage = Math.max(B.wage, r100(cnt.wage * .97)); else for (const k of EURK) if (val(cnt, k) > 0) { setv(cnt, k, r100(val(cnt, k) * .8)); break; } ch.push(...NEG.diff(t, cnt)); }
  o.cnt2 = cnt; ng.club = cp(cnt); ng.ch = ch;
  const kept = focus.filter(k => !ch.includes(k)), L = k => (NEG.LBL[k] || [k, k])[1];
  const pre = (roleX ? `출전 시간 약속은 지금 선수층으로 ${C.ROLELABEL[capR] || capR}까지만 가능하다고 합니다 (돈과 맞바꾸지 않음). ` : '') + (yel.length ? `${yel.map(L).join(', ')}은(는) 구단이 제한적으로만 협상(노란 자물쇠)합니다. ` : '') + (lkOver ? '조건을 너무 많이 못 박아 구단이 불편해합니다. ' : '');
  const why = pre + (kept.length ? `${kept.slice(0, 3).map(L).join(', ')}은(는) 받아들이는 대신 ${ch.slice(0, 4).map(L).join(', ')}을(를) 조정하자고 합니다` : D - P > 12 ? `요구가 구단 생각과 차이가 큽니다 — 조정: ${ch.slice(0, 5).map(L).join(', ')}` : `조금만 조정하면 합의할 수 있다고 합니다 — 조정: ${ch.slice(0, 5).map(L).join(', ')}`);
  return { counter: cnt, ch, keep: kept, why };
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
  if (C.NEG.regLeft && NEG.regLeft(S) <= 0) return { no: 1, why: '이번 시즌에는 더 이상 다른 구단에 등록할 수 없습니다 (FIFA: 한 시즌 최대 3개 구단).' };
  // v60: 두 구단에서 이미 공식 경기를 뛰었어도 이적(등록)은 된다 — 대신 이번 시즌(6월 30일까지) 새 구단 공식 경기에는 못 나간다 (이적할 때 표시)
  const d = today(S), tw = C.txWindowAt ? C.txWindowAt(d) : null, cap = x => tw && !o.pre ? Math.min(x, tw.d1) : x;
  o.stg = 'med'; o.medD = cap(d + 2 + Math.floor(R() * 3)); o.regD = null;
  // v59: 메디컬 일정이 잡혀도 최종 서명 전까지는 법적 구속력이 없다 — 다른 제의도 계속 받을 수 있다
  note(S, `${cname(S, o.club)} 메디컬 테스트 일정 — ${C.fmtDateY(o.medD)}`, 0);
  return { ok: 1, why: `메디컬 테스트는 ${C.fmtDateY(o.medD)}에 합니다.` };
};
// 날마다: 일정이 된 거래를 진행 (TX.day 앞에서 부른다)
NEG.step = function (S, d) {
  const out = [];
  for (const o of TX.st(S).deals) { if (o.done || o.dead || !o.stg) continue;
    if (o.stg === 'med' && d >= o.medD) { const md = TX.medical(S, o);
      if (md.fail) { o.dead = 1; o.why = md.why; out.push({ t: `${cname(S, o.club)} 이적 무산 — ${md.why}`, k: 'tx', o }); continue; }
      o.medOk = 1; o.medWhy = md.why || ''; o.stg = 'reg'; const tw = C.txWindowAt ? C.txWindowAt(d) : null; o.regD = Math.min(d + 1 + Math.floor(R() * 3), tw && !o.pre ? Math.max(d, tw.d1) : 1e9);
      out.push({ t: `${cname(S, o.club)} 메디컬 통과${md.why ? ' · ' + md.why : ''} — ${C.fmtDateY(o.regD)} 공식 발표 예정`, k: 'tx', o }); continue; }
    if (o.stg === 'reg' && d >= o.regD) { const r = NEG.complete(S, o); out.push({ t: r.msg, k: 'tx', o, big: 1 }); } }
  return out;
};
NEG.complete = function (S, o) {
  o.stg = 'fin'; o.done = 1;
  for (const x of TX.st(S).deals) if (x !== o && !x.done && !x.dead) { x.dead = 1; x.why = '다른 구단으로 이적';
    if (x.stg) { TX.st(S).ban[x.club] = today(S) + 540; x.why = '메디컬까지 마치고 다른 구단을 택함'; note(S, `${cname(S, x.club)}와 메디컬까지 마치고 다른 구단을 택해 관계가 틀어졌다`, -1); } } // v59: 서명 직전에 돌아서면 관계 악화
  const t = o.terms || {};
  // 셀온: 지금 구단을 떠날 때 받은 셀온 조항
  if (S.car.sellOn && o.fee) { const v = Math.round(o.fee * S.car.sellOn / 100); S.p.money = (S.p.money || 0) + v; note(S, `셀온 조항으로 이적료의 ${S.car.sellOn}% (${C.fmtEUR(v)}) 받음`, 1); if (C.WCL && C.WCL.led) C.WCL.led(S, 'sellon', '셀온 조항', v); }
  if (o.pre || (t.start === 'end' && !TX.seasonOver(S))) { S.wc.pre = Object.assign({}, o, { acc: true, freeA: o.pre ? 1 : 0, keepFee: o.pre ? 0 : 1 }); news(S, `${S.p.name}, ${cname(S, o.club)}와 계약 합의 — ${o.pre ? '계약이 끝나는 여름에 자유 이적' : '시즌이 끝나면 합류'}`); S.wc.moved = { d: today(S), club: o.club, y: S.w.year, type: o.type, later: 1 };
    return { ok: 1, msg: `${cname(S, o.club)}와 계약했습니다 — ${o.pre ? '계약이 끝나는 여름에 자유 이적' : '시즌이 끝나면 합류'}` }; }
  if (S.car.status === 'loan' && S.car.parent && o.club !== S.car.parent) { // v59: 임대 중 이적·재임대 — 원소속팀이 임대를 조기 해지하고 보상금을 낸다
    const comp = Math.round(TX.val(S) * .03 / 1e4) * 1e4; note(S, `${cname(S, S.car.parent)}이(가) ${cname(S, S.car.club)}와 임대를 조기 해지했다${comp ? ` (보상금 ${C.fmtEUR(comp)})` : ''}`, 0); S.car.loan = null; }
  const np = NEG.playBlock(S, o);
  GM.midMove(S, o);
  if (np) { S.car.noPlay = np; note(S, `이번 시즌 이미 두 구단에서 공식 경기를 뛰어 ${C.fmtDateY(np - 1)}까지 ${cname(S, o.club)} 공식 경기에 나갈 수 없다 (FIFA 등록 규정)`, 0); }
  return { ok: 1, msg: `${cname(S, o.club)} 이적 공식 발표${TX.seasonOver(S) ? ' · 다음 시즌부터 합류' : ''}${np ? ` · ${C.fmtDateY(np - 1)}까지 공식 경기 출전 불가 (FIFA)` : ''}` };
};
// v59: 공식 발표(최종 서명) 연기 — 마감일을 넘길 수는 없다. 연기하면 구단이 조금 불편해한다
NEG.postpone = function (S, o) {
  if (!o || o.stg !== 'reg') return { no: 1, why: '메디컬을 통과한 뒤에 연기할 수 있습니다.' };
  if ((o.ppN || 0) >= 2) return { no: 1, why: '더 이상 미룰 수 없다고 합니다.' };
  const tw = C.txWindowAt ? C.txWindowAt(today(S)) : null, lim = tw && !o.pre ? tw.d1 - 1 : 1e9; if (o.regD >= lim) return { no: 1, why: '이적시장 마감일이라 더 미룰 수 없습니다.' };
  o.ppN = (o.ppN || 0) + 1; o.regD = Math.min(lim, o.regD + 5 + Math.floor(R() * 3));
  note(S, `${cname(S, o.club)} 공식 발표를 ${C.fmtDateY(o.regD)}로 미뤘다`, 0); return { ok: 1, why: `${C.fmtDateY(o.regD)}로 미뤘습니다. 그 전에 다른 구단으로 가면 이 구단과 관계가 틀어집니다.` };
};
// v60: FIFA — 한 시즌(7/1~6/30) 공식 경기는 두 구단까지. 이미 두 구단에서 뛰었으면 새 구단에서는 다음 7월 1일부터 뛸 수 있다
NEG.playBlock = function (S, o) { const d = today(S), [y, m] = C.ymd(d), y0 = m >= 7 ? y : y - 1, d0 = C.dayOf(y0, 7, 1), d1 = C.dayOf(y0 + 1, 7, 1);
  const pc = new Set((S.ss ? S.ss.matches : []).filter(x => x.played && x.club && x.d >= d0 && !['nt', 'ntY', 'youth'].includes(x.comp)).map(x => x.club));
  return pc.size >= 2 && !pc.has(o.club) && !TX.seasonOver(S) ? d1 : 0; };
// v59: FIFA — 한 시즌(7/1~6/30) 최대 3개 구단 등록
NEG.regLeft = function (S) { const d = today(S), [y, m] = C.ymd(d), y0 = m >= 7 ? y : y - 1, d0 = C.dayOf(y0, 7, 1); const J = (S.clubsJoined || []).filter(j => (j.d != null ? j.d : C.dayOf(j.y, 8, 1)) >= d0); return 3 - 1 - J.length; };
// 기존 즉시 확정(TX.finish)은 일정 잡기로
TX.finish = function (S, o) { if (o && o.type === 'renew') return NEG.renewDone(S, o); const r = TX.schedule(S, o); return r.ok ? Object.assign(r, { sched: 1 }) : r; };

// ---------- v60: 재계약 — 다른 구단 제의처럼 이적 센터로 오고, 똑같이 개인 협상한다 ----------
// 재계약할 이유: 계약이 2년 이하로 남음 · 팀 내 위상이 올라감 · 몸값이 크게 오름 · 다른 구단의 큰 관심(방어용). 이유 없이 반복할 수는 없다
NEG.renewWhy = function (S, kind) {
  const car = S.car, W = S.wc || {}, d = today(S); if (car.status !== 'first' || !car.club) return null;
  const last = W.renewL || null, since = last ? d - last.d : 1e9, yl = TX.yearsLeft(S), rs = ROLES(), r = (S.ss && S.ss.role) || 'rotation';
  const roleUp = last && rs.indexOf(r) > rs.indexOf(last.role || 'rotation'), valUp = last && last.val ? TX.val(S) / last.val : 1;
  if (since < 120) return null; // 서명한 지 넉 달 안에는 다시 하지 않는다
  const ag = S.p.age; if (yl <= (ag >= 31 ? 1 : 2)) return `계약이 ${yl}년 남음`; // v61: 31세부터는 1년 남았을 때만
  if (ag >= 32) return null;
  if (roleUp) return `팀 내 위상이 ${C.ROLELABEL[last.role] || ''}에서 ${C.ROLELABEL[r]}(으)로 올라감`;
  if (valUp >= 1.6) return `몸값이 지난 재계약 때보다 ${Math.round((valUp - 1) * 100)}% 오름`;
  if (kind === 'def' && since >= 300) return '다른 구단의 관심을 막으려고';
  if (!last && (car.wage || 0) < C.wageFor(S.w.clubs[car.club], Math.max(C.ovrOf(S.p), TX.pv(S)), (lgOf(S, S.w.clubs[car.club]).nation)) * .7) return '팀 내 위상에 비해 주급이 낮음';
  return null;
};
// 구단이 제시할 주급: 지금 주급보다 조금 높게, 시장 수준에 크게 못 미치면 그만큼 맞춰 준다 (한 번에 두 배는 드물다)
NEG.renewWage = function (S, def) {
  const car = S.car, c = S.w.clubs[car.club] || {}, nat = lgOf(S, c).nation, w0 = car.wage || 1000;
  const mw = C.wageFor(c, Math.max(C.ovrOf(S.p), TX.pv(S)), nat) * rnd(.92, 1.12);
  const ag = S.p.age; if (ag >= 31) return r100(w0 * (ag >= 33 ? rnd(.7, .92) : rnd(.85, 1.02)) * (def ? 1.08 : 1)); // v61: 30대 재계약은 동결·삭감 쪽
  return r100(Math.min(Math.max(w0 * rnd(1.04, 1.12), Math.min(mw, w0 * 1.45)) * (def ? rnd(1.05, 1.14) : 1), Math.max(w0, NEG.wageCap(S, c)))); // v82: 구단 주급 한도 안에서
};
NEG.renewOffer = function (S, x) {
  const car = S.car; if (car.status !== 'first' || !car.club) return null;
  const X = TX.st(S), d = today(S); for (const o of X.deals) if (o.type === 'renew' && !o.done && !o.dead) { o.dead = 1; o.why = '새 재계약 제안으로 바뀜'; }
  const yl = TX.yearsLeft(S), ag = S.p.age, yMax = ag >= 33 ? 1 : ag >= 30 ? 2 : ag >= 28 ? 3 : 5, yrs = clamp(Math.min(x.years || yl + 2, yl + yMax), Math.min(5, yl + 1), Math.min(5, yl + yMax)); // v61: 나이에 따라 연장 기간
  const o = { type: 'renew', club: car.club, fee: 0, wage: x.wage || NEG.renewWage(S, x.def), years: yrs, role: (S.ss && S.ss.role) || 'rotation', d0: d, id: 'r' + (X.n = (X.n || 0) + 1), exp: d + (x.exp || 21), acc: true, cs: { st: 'ok', bids: [], renew: 1 }, src: x.src || 'club', why: x.why || '', def: x.def ? 1 : 0 };
  X.deals.unshift(o); if (X.deals.length > 24) X.deals.length = 24;
  TX.inbox(S, { k: 'req', t: `${cname(S, car.club)} 재계약 제안${x.why ? ` — ${x.why}` : ''} (이적센터에서 협상)`, go: 'tx', big: 1 });
  return o;
};
// 구단이 낸 에이전트 수수료: 내 에이전트 계약의 남은 비용을 먼저 갚고, 남으면 다음 달 수수료에서 빠지는 크레딧
NEG.agentPaid = function (S, v, cn) {
  v = Math.round(v || 0); if (!v || !S.wc) return; const W = S.wc, AC = W.agC; let left = v, cov = 0;
  if (AC && AC.total) { cov = Math.min(left, Math.max(0, AC.total - (AC.paid || 0))); AC.paid = (AC.paid || 0) + cov; left -= cov; }
  if (left > 0) W.agCr = (W.agCr || 0) + left;
  note(S, `${cn || '구단'}이(가) 에이전트 수수료 ${C.fmtEUR(v)}를 대신 냈다${cov ? ` · 남은 수수료 ${C.fmtEUR(cov)} 정산` : ''}${left > 0 ? ` · ${C.fmtEUR(left)}는 다음 수수료에서 차감` : ''}`, 1);
  if (C.WCL && C.WCL.led) C.WCL.led(S, 'agent', `${cn || '구단'} 대납 에이전트 수수료 (내 비용 감소)`, 0);
};
// 주장단 조항: 2 주장(입단과 함께 완장) · 1 부주장
NEG.captTerm = function (S, k, club) {
  if (!S.wc || !k) return; if (k === 2 && C.WCS && C.WCS.capSet) { const keep = S.car.club; S.car.club = club; C.WCS.capSet(S, 'full'); S.car.club = keep; S.wc.cap.club = club; }
  if (k === 1) S.wc.vcap = { club, y: S.w.year };
};
NEG.renewDone = function (S, o) {
  const car = S.car; if (o.club !== car.club || car.status !== 'first') { o.dead = 1; o.why = '이제 그 구단 소속이 아니다'; return { no: 1, why: '이제 그 구단 소속이 아니라 이 재계약은 무효입니다.' }; }
  if (!o.neg) TX.applyTerms(S, o, TX.defTerms(S, o));
  const t = Object.assign(TX.defTerms(S, o), o.terms || {}), c = S.w.clubs[o.club] || {}, d = today(S);
  car.wage = t.wage; car.contract = S.w.year + t.years - 1;
  if (t.loyal) { S.p.money = (S.p.money || 0) + t.loyal; note(S, `재계약 서명 보너스 ${C.fmtEUR(t.loyal)} 받음`, 0); if (C.WCL && C.WCL.led) C.WCL.led(S, 'sign', '재계약 서명 보너스', t.loyal); }
  car.bo = t.bo > 0 ? t.bo : null; car.boK = t.boK || 'all'; car.relF = t.relF || 0; car.npF = t.npF || 0;
  const K0 = car.ct || {}; car.ct = Object.assign({}, K0, { app: t.app || 0, win: t.win || 0, unused: t.unused || 0, goal: t.goal || 0, ast: t.ast || 0, csb: t.csb || 0, sg: t.sg || null, toty: t.toty || 0, promo: t.promo || 0, title: t.title || 0, cont: t.cont || 0, rise: t.rise || 0, top: t.top || 0, appsR: t.appsR && t.appsR.n ? Object.assign({ done: 0 }, t.appsR) : null, capsR: t.capsR && t.capsR.n ? Object.assign({ done: 0 }, t.capsR) : null, noSale: t.noSale || 0, capt: t.capt || 0, coach: t.coach || 0 });
  if (t.num) S.p.num = +t.num;
  NEG.agentPaid(S, t.agent, c.name); NEG.captTerm(S, t.capt, o.club);
  const rs = ROLES(); if (rs.indexOf(t.role) > rs.indexOf((S.ss && S.ss.role) || 'rotation') && S.ss) { S.ss.chance = Math.max(S.ss.chance || 0, 4); S.wc.rb = (S.wc.rb || 0) + .6; if (C.updateRole) C.updateRole(S); }
  o.done = 1; o.stg = 'fin';
  S.wc.renewD = d; S.wc.renewL = { d, role: (S.ss && S.ss.role) || t.role, val: TX.val(S), wage: t.wage }; S.wc.renewN = (S.wc.renewN || 0) + 1;
  TX.ctV(S, o.def ? 6 : 5, '재계약');
  // 진행 중이던 다른 구단과의 협상은 내 구단이 거절한다 (바이아웃·자유 계약은 예외)
  for (const x of TX.st(S).deals) if (x !== o && !x.done && !x.dead && x.type !== 'renew' && x.cs && !x.cs.bo && !x.cs.free && !x.stg) { x.cs.st = 'no'; x.cs.ask = Math.max(x.cs.ask || 0, TX.ask(S, x)); x.acc = false; }
  // 진행 중인 이적 일정(메디컬 등)이 있었다면: 재계약으로 그 구단을 버린 셈
  for (const x of TX.st(S).deals) if (x !== o && x.stg && !x.done && !x.dead) { x.dead = 1; x.why = '원소속팀과 재계약'; TX.st(S).ban[x.club] = d + 365; note(S, `${cname(S, x.club)}와 메디컬까지 진행하다 재계약을 택해 관계가 틀어졌다`, -1); }
  note(S, `재계약 서명 — ${car.contract + 1}년 6월까지 · 주급 ${C.fmtEUR(t.wage)}${car.bo ? ` · 바이아웃 ${C.fmtEUR(car.bo)}` : ''}`, 1);
  news(S, `${cname(S, car.club)}, ${S.p.name}과 재계약 (${car.contract + 1}년까지)`, 'transfer');
  const RQ = S.wc.req; if (RQ) for (const it of RQ.log) if (it.k === 'renew' && (it.st === 'offer' || it.st === 'pend')) { it.st = 'no'; it.res = '다른 재계약에 서명해 정리됨'; }
  return { ok: 1, renew: 1, why: `재계약했습니다 — ${car.contract + 1}년 6월까지 · 주급 ${C.fmtEUR(t.wage)}` };
};

// ---------- 입단할 때 조건 적용 ----------
// v59: 원소속팀이 나머지 주급을 낼 수 있는 선 (성장 목적·전력 외일수록 더 낸다)
TX.loanParentMax = S => { const r = S.ss ? S.ss.role : 'reserve'; return S.p.age <= 21 ? 70 : ['reserve', 'backup'].includes(r) ? 50 : 30; };
TX.loanParent = (S, o, t) => (1 - (t.cut || 0) / 100) * (100 - (t.lw || 0)) <= TX.loanParentMax(S) + .01;
TX.onJoin = function (S, o) {
  const t = Object.assign(TX.defTerms(S, o), o.terms || {}), car = S.car, c = S.w.clubs[o.club] || {};
  if (o.type === 'loan') { // 임대는 원소속 계약 조항을 건드리지 않는다
    car.loan = { club: o.club, lw: t.lw, cut: t.cut || 0, buy: t.buy || 0, buyApps: t.buyApps || 20, buyFee: t.buyFee || 0, buyWage: t.buyWage || 0, buyYears: t.buyYears || 3, ct: { app: t.app || 0, win: t.win || 0, goal: t.goal || 0, ast: t.ast || 0 }, role: t.role, y: S.w.year };
    if (t.cut) note(S, `임대 기간 주급 ${t.cut}% 자진 삭감 — 뛰기 위해서`, 0);
    if (t.buy) news(S, `${S.p.name} ${c.name} 임대 — ${t.buy === 2 ? '의무 영입' : t.buy === 3 ? `조건부 의무 영입(공식전 ${t.buyApps || 20}경기)` : '완전 영입 옵션'} 조항 (${C.fmtEUR(t.buyFee)})`, 'transfer');
    TX.ctJoin(S, o.club, o.role, 0); return; }
  car.loan = null;
  car.bo = null; car.kick = 0; car.img = 0; car.bon = 0; car.relC = 0;
  if (t.loyal) { S.p.money = (S.p.money || 0) + t.loyal; note(S, `충성 보너스(계약금) ${C.fmtEUR(t.loyal)} 받음`, 0); if (C.WCL && C.WCL.led) C.WCL.led(S, 'sign', `${c.name || ''} 계약금`, t.loyal); }
  if (t.bo > 0) car.bo = t.bo; else if (lgOf(S, c).nation === 'ESP') car.bo = r1e4(TX.val(S) * 3.2); // 스페인은 바이아웃 의무
  car.boK = t.boK || 'all'; car.relF = t.relF || 0; car.npF = t.npF || 0; car.sellOn = t.sellOn || 0;
  if (t.num) S.p.num = +t.num;
  NEG.agentPaid(S, t.agent, c.name); NEG.captTerm(S, t.capt, o.club);
  car.ct = { app: t.app || 0, win: t.win || 0, unused: t.unused || 0, goal: t.goal || 0, ast: t.ast || 0, csb: t.csb || 0, sg: t.sg || null, toty: t.toty || 0, promo: t.promo || 0, title: t.title || 0, cont: t.cont || 0, rise: t.rise || 0, top: t.top || 0, appsR: t.appsR && t.appsR.n ? Object.assign({ done: 0 }, t.appsR) : null, promoR: t.promoR || 0, relegC: t.relegC || 0, capsR: t.capsR && t.capsR.n ? Object.assign({ done: 0 }, t.capsR) : null, optExt: t.optExt || 0, autoApps: t.autoApps || 0, autoPromo: t.autoPromo || 0, coach: t.coach || 0, noSale: t.noSale ? S.w.year + 1 : 0, posP: t.posP ? S.p.pos : null, capt: t.capt || 0, squad: t.squad || 0, y0: S.w.year };
  car.lgAt = c.lg || null; car.relLg = c.lg || null;
  if (t.capt) news(S, `${S.p.name}, ${c.name} ${t.capt === 2 ? '주장' : '부주장'}으로 선임`, 'info');
  TX.ctJoin(S, o.club, o.role, o.fee || 0);
};
// ---------- 시즌 끝: 수당·보너스·주급 조항 ----------
TX.seasonPay = function (S) {
  const car = S.car, ss = S.ss, K = car.status === 'loan' && car.loan && car.loan.ct ? car.loan.ct : car.ct; if (!ss || !K || ss.club !== car.club) return 0;
  const cm = ss.matches.filter(m => !['nt', 'ntY', 'youth'].includes(m.comp) && (!m.club || m.club === car.club)), t = C.totalAgg(cm);
  const pl = cm.filter(m => m.played).length, bn = cm.filter(m => !m.played && m.bench).length;
  const parts = [];
  const add = (l, v) => { if (v > 0) parts.push([l, Math.round(v)]); };
  const wins = cm.filter(m => m.played && m.gf > m.ga).length;
  if (!ss.payLive) { if (K.win) add('승리 수당', K.win * wins); add('출전 수당', K.app * pl); add('미출전 교체 수당', K.unused * bn); add('득점 보너스', K.goal * (t.goals || 0)); add('도움 보너스', K.ast * (t.assists || 0)); add('무실점 보너스', K.csb * (t.cs || 0)); } // v60: 경기 수당은 경기마다 이미 받았다
  if (K.sg && K.sg.n > 0 && (t.goals || 0) >= K.sg.n && K.sg.paidY !== S.w.year) add(`시즌 ${K.sg.n}골 달성 보너스`, K.sg.v); // v81.1: 달성 순간 이미 받았으면 건너뜀
  if (K.toty && (ss.awards || []).some(a => a.k === 'tots')) add('올해의 팀 선정 보너스', K.toty);
  if (K.title && (ss.trophies || []).length) { const paid = ss.titlePaid || [], left = ss.trophies.filter(x => x.k !== 'nt' && !paid.includes(`${x.k}:${x.t}:${x.y}`)); if (left.length) { add('우승 보너스', K.title * left.length); for (const x of left) paid.push(`${x.k}:${x.t}:${x.y}`); ss.titlePaid = paid; } }
  const lgT = (S.w.lg[ss.lgId] || {}).tier || 1;
  if (K.cont && lgT === 1 && ss.lgPos && ss.lgPos <= 4) add('대륙 대회 진출 보너스', K.cont);
  if (K.promo && ss.lgPos && ((lgT >= 2 && ss.lgPos <= 2) || (ss.lgN && ss.lgPos <= ss.lgN - 3))) add(lgT >= 2 && ss.lgPos <= 2 ? '승격 보너스' : '잔류 보너스', K.promo);
  const sum = parts.reduce((a, x) => a + x[1], 0);
  if (sum > 0) { S.p.money = (S.p.money || 0) + sum; note(S, `계약 보너스 ${C.fmtEUR(sum)} (${parts.map(x => x[0]).join('·')})`, 1); if (C.WCL && C.WCL.led) for (const [l, v] of parts) C.WCL.led(S, 'sbonus', l, v); }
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
    Object.assign(x, { type: o.type || 'transfer', role: o.role || x.role, wage: Math.max(o.wage || 0, x.wage), years: o.years || x.years }); // v60: 주급은 지금 주급 기준 제시보다 낮아지지 않게
    if (o.type === 'loan') { x.fee = 0; x.cs = { st: 'ok', bids: [] }; x.acc = true; }
    const span = Math.max(1, end - d), late = R() < .25;
    x.at = late ? Math.max(d + 1, end - Math.floor(R() * 4)) : d + 1 + Math.floor(R() * Math.min(span, 18)); if (late) x.late = 1;
  }
  S.offers = [];
  if (st.extend && !X.deals.some(x => x.type === 'renew' && !x.done && !x.dead)) { const why = NEG.renewWhy(S, 'club'); if (why) NEG.renewOffer(S, { wage: Math.max(st.extend.wage, NEG.renewWage(S)), years: st.extend.years + TX.yearsLeft(S), why, exp: 28 }); } // v60: 이적 센터의 재계약 제안으로
  // v59: 임대 구단의 완전 영입 조항 (의무 영입은 자동, 옵션은 임대 구단이 활약을 보고 결정)
  let bought = false; const LN = S.car.loan;
  if (st.back && LN && LN.buy && LN.club === S.car.club && !st.expired) { const r = S.hist[S.hist.length - 1], good = r && r.club === LN.club && r.total && r.total.apps >= 12 && (r.rating || 0) >= 7.05;
    const condOK = LN.buy === 3 && r && r.club === LN.club && r.total && r.total.apps >= (LN.buyApps || 20); // v66: 조건부 의무 — 출전 조건을 채우면 자동
    if (LN.buy === 3 && !condOK) note(S, `조건부 의무 영입 조건(공식전 ${LN.buyApps || 20}경기)을 채우지 못해 원소속팀으로 돌아간다`, 0);
    if (LN.buy === 2 || condOK || (LN.buy === 1 && R() < (good ? .75 : .18))) { const car = S.car, from = car.parent; car.parent = null; car.status = 'first'; car.contract = S.w.year + (LN.buyYears || 3) - 1; car.wage = LN.buyWage || car.wage; car.years = 1;
      S.feeLog = (S.feeLog || []).concat({ y: S.w.year, from, to: car.club, fee: LN.buyFee || 0 }); S.car.loan = null; bought = true;
      note(S, `${cname(S, car.club)}이(가) ${LN.buy === 2 ? '의무 영입' : LN.buy === 3 ? '조건부 의무 영입(조건 달성)' : '완전 영입 옵션'}으로 완전 이적 — ${C.fmtEUR(LN.buyFee || 0)}`, 1); news(S, `${cname(S, car.club)}, ${S.p.name} 완전 영입 (${C.fmtEUR(LN.buyFee || 0)})`, 'transfer');
      TX.inbox(S, { k: 'tx', t: `${cname(S, car.club)}이(가) 완전 영입 조항을 발동했습니다`, go: 'tx', big: 1 }); }
    else if (LN.buy === 1) note(S, `${cname(S, S.car.club)}은(는) 완전 영입 옵션을 쓰지 않았다`, 0); }
  if (!bought && st.back) S.car.loan = null;
  const kind = bought ? 'stay' : st.back ? 'back' : st.promote ? 'promote' : (st.youthEnd && !st.release) ? 'promote' : S.car.status === 'youth' ? 'youth' : 'stay';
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
  if (r && r.renew) { NEG.renewOffer(S, { wage: Math.max(r.wage, NEG.renewWage(S)), years: r.years + 1, why: '계약 만료를 앞두고', exp: 35 }); // v60
    return [`${cname(S, car.club)}이(가) 재계약을 제안했습니다 (이적센터)`]; }
  note(S, `${cname(S, car.club)}은(는) 재계약할 생각이 없다 — 계약이 끝나면 자유 이적`, 0);
  TX.inbox(S, { k: 'req', t: `${cname(S, car.club)}이(가) 재계약하지 않기로 했습니다. 다른 구단의 사전 계약 제의를 받을 수 있습니다`, go: 'tx' });
  return [];
};

// ---------- v59: 에이전트 업무 — 이적할 때만이 아니라 (원클럽맨에게도) ----------
// 재계약·처우 개선 대리 협상 · 광고·용품·초상권 계약 · 계약서 검토(자동) · 세무·재무(자동) · 언론 대응(자동) · 생활·정착 지원(자동) · 부상 관리 · 은퇴 후 진로 설계
NEG.AGSV = [
  ['renew', '재계약·처우 개선 협상', '지금 구단과 재계약·주급 인상을 대신 협상합니다', 120],
  ['ad', '광고·용품·초상권 계약', '브랜드 광고, 용품 후원, 초상권·라이선싱 계약을 찾아 조건을 맞춥니다', 90],
  ['injury', '부상 관리', '부상 중일 때 전문의·재활 센터를 연결해 복귀를 앞당깁니다', 60],
  ['future', '은퇴 후 진로 설계', '지도자 자격·방송·사업을 미리 준비합니다 (29세부터, 시즌마다 한 번)', 0],
  ['legal', '계약서 검토·분쟁 대응', '자동 — 개인 협상에서 불리한 조항을 걸러 구단의 허용 폭이 넓어집니다', -1],
  ['tax', '세무·재무 관리', '자동 — 시즌이 끝날 때 세금·지출을 줄여 순수입이 늘어납니다', -1],
  ['media', '언론·이미지 관리', '자동 — 부진·논란 때 명성 하락을 줄입니다', -1],
  ['life', '생활·정착 지원', '자동 — 해외 이적 때 통역·주거·차량·가족 정착을 도와 적응이 빠릅니다', -1]
];
const agS = S => S.wc.agS = S.wc.agS || {};
const agA = (S, k) => C.WC.agA ? C.WC.agA(S, k) : 0;
NEG.agReady = (S, k) => { const a = C.WC.agOf && C.WC.agOf(S); if (!a) return { no: 1, why: '에이전트가 없습니다.' }; const it = NEG.AGSV.find(x => x[0] === k); if (!it || it[3] < 0) return { no: 1, why: '자동으로 처리되는 업무입니다.' };
  const last = agS(S)[k]; if (it[3] > 0 && last != null && today(S) - last < it[3]) return { no: 1, why: `${it[3] - (today(S) - last)}일 뒤에 다시 맡길 수 있습니다.` };
  if (k === 'injury' && !(S.ss && S.ss.inj > 3)) return { no: 1, why: '지금은 부상 중이 아닙니다.' };
  if (k === 'future' && S.p.age < 29) return { no: 1, why: '29세부터 준비합니다.' };
  if (k === 'future' && agS(S).futY === S.w.year) return { no: 1, why: '이번 시즌에는 이미 준비했습니다.' };
  if (k === 'renew' && S.car.status !== 'first') return { no: 1, why: '1군 계약 선수만 할 수 있습니다.' };
  return { ok: 1 }; };
NEG.agDo = function (S, k) {
  const r0 = NEG.agReady(S, k); if (!r0.ok) return r0; const car = S.car, A = agS(S), a = C.WC.agOf(S); A[k] = today(S);
  if (k === 'renew') {
    const t = S.ss ? C.totalAgg(S.ss.matches.filter(m => m.played && !['nt', 'ntY', 'youth'].includes(m.comp))) : null, rt = t && t.rated ? C.avgRating(t) : 7.1, yl = TX.yearsLeft(S);
    const p = clamp(.3 + agA(S, 'neg') * .1 + agA(S, 'rel') * .05 + (rt - 7.1) * .35 + (TX.ctOf(S) - 50) / 160 + (yl <= 1 ? .2 : yl >= 4 ? -.25 : 0) + (S.p.age <= 23 ? .1 : 0), .05, .9);
    const why = NEG.renewWhy(S, 'agent'); if (!why) { A[k] = today(S) - 60; return { ok: 1, fail: 1, why: '최근에 재계약했고 계약 기간·위상·몸값에 큰 변화가 없어 구단이 지금은 논의하지 않겠다고 합니다.' }; } // v60: 이유 없는 반복 재계약 불가
    if (R() < p) { const wage = r100(NEG.renewWage(S) * (1 + agA(S, 'neg') * .025)), years = Math.min(5, yl + 1 + (S.p.age <= 28 ? 1 : 0) + (R() < .4 ? 1 : 0));
      NEG.renewOffer(S, { wage, years, why: `에이전트 ${a.n} · ${why}`, src: 'agent', exp: 30 });
      return { ok: 1, why: `재계약 조건을 받아 왔습니다 — 이적센터에서 협상·서명할 수 있습니다.` }; }
    if (agA(S, 'rel') <= 0 && R() < .4) TX.ctV(S, -3, '에이전트의 강한 요구');
    return { ok: 1, fail: 1, why: `${cname(S, car.club)}은(는) 지금은 조건을 바꿀 생각이 없다고 합니다.` }; }
  if (k === 'ad') {
    const rep = S.p.rep || 0, base = Math.max(15000, (car.wage || 500) * 52 * .03) * Math.exp(rep * .016) * (1 + agA(S, 'med') * .25), kinds = ['용품 후원', '브랜드 광고', '초상권 라이선싱', '게임 커버', '음료 광고', '시계 브랜드 앰배서더'];
    // v60: 성공 여부는 에이전트 능력(언론·인맥·협상)과 명성으로 — 성사되면 스폰서 탭에 계약으로 남고 매달 들어온다
    const Lf = C.WCL && C.WCL.of ? C.WCL.of(S) : null, y = S.w.year, act = Lf ? (Lf.spon || []).filter(x => x.y1 >= y) : [];
    const pOk = clamp(.12 + rep / 160 + agA(S, 'med') * .12 + agA(S, 'net') * .07 + agA(S, 'neg') * .04, .05, .92);
    if (act.length >= 4) return { ok: 1, fail: 1, why: '이미 스폰서 계약이 많아 새 브랜드가 붙기 어렵다고 합니다 (동시에 네 곳까지).' };
    if (R() < pOk) { const kind = kinds.filter(k => !act.some(x => x.cat === k))[0] || kinds[Math.floor(R() * kinds.length)], BR = { '용품 후원': ['Strada', 'Volta', 'Kairo'], '브랜드 광고': ['Novex', 'Lumio', 'Arcadia'], '초상권 라이선싱': ['PixelPlay', 'CardVerse', 'StarCards'], '게임 커버': ['Kickoff 27', 'Pitch Masters'], '음료 광고': ['Zesta', 'Aqua Rush'], '시계 브랜드 앰배서더': ['Montclair', 'Hevra'] }[kind] || ['Brand'];
      const v = r1e4(base * (.6 + R() * .8) * (1 + agA(S, 'neg') * .08)), yrs = 1 + Math.floor(R() * 3), n = BR[Math.floor(R() * BR.length)];
      if (Lf) { Lf.spon = Lf.spon || []; Lf.spon.push({ n, cat: kind, inc: v, y0: y, y1: y + yrs - 1, ag: 1 }); } else S.p.money = (S.p.money || 0) + v;
      S.p.rep = Math.min(100, rep + 1);
      note(S, `${n} ${kind} 계약 — ${C.fmtEUR(v)}/시즌 · ${yrs}시즌 (에이전트 ${a.n})`, 1); return { ok: 1, why: `${n} ${kind} 계약 · ${C.fmtEUR(v)}/시즌 · ${yrs}시즌 · 명성 +1 (스폰서 탭에 표시, 매달 지급)` }; }
    return { ok: 1, fail: 1, why: `광고주와의 협상이 결렬됐습니다 (성사 가능성 약 ${Math.round(pOk * 100)}% · 에이전트의 언론·인맥 능력과 명성이 높을수록 잘 됩니다).` }; }
  if (k === 'injury') { const cut = Math.max(1, Math.round(S.ss.inj * (.15 + R() * .15 + agA(S, 'net') * .03))); S.ss.inj -= cut; note(S, `에이전트가 연결한 재활 센터 — 복귀 ${cut}일 앞당김`, 1); return { ok: 1, why: `전문의·재활 센터를 연결했습니다 · 복귀가 ${cut}일 빨라집니다` }; }
  if (k === 'future') { A.futY = S.w.year; A.fut = (A.fut || 0) + 1; const st = ['지도자 C급 자격 과정', '지도자 B급 자격 과정', '방송 해설 준비', '지도자 A급 자격 과정', '스포츠 경영 과정'][Math.min(4, A.fut - 1)]; note(S, `은퇴 후 진로 준비 — ${st}`, 0); return { ok: 1, why: `${st}을(를) 시작했습니다. 은퇴 후 경력에 반영됩니다.` }; }
  return { no: 1 };
};
// 자동 업무: 시즌 끝 세무·재무
NEG.agSeason = function (S) { const a = C.WC.agOf && C.WC.agOf(S); if (!a || !S.ss) return; const inc = (S.ss.income || 0) + (S.ss.wagePaid || 0) + (S.ss.mPay || 0); if (inc <= 0) return; const v = r1e4(inc * (.025 + agA(S, 'neg') * .004)); if (v > 0) { S.p.money = (S.p.money || 0) + v; note(S, `에이전트 세무·재무 관리 — ${C.fmtEUR(v)} 절감`, 0); if (C.WCL && C.WCL.led) C.WCL.led(S, 'tax', '에이전트 세무·재무 관리 절감', v); } };
const es0 = GM.endSeason; GM.endSeason = function (S) { const r = es0.apply(this, arguments); try { if (S.wc) NEG.agSeason(S); } catch (e) { console.error(e); } return r; };
// 자동 업무: 해외 이적 정착 지원
const mm0 = GM.midMove; if (mm0) GM.midMove = function (S, o) { const n0 = (S.w.lg[(S.w.clubs[S.car.club] || {}).lg] || {}).nation; const r = mm0.apply(this, arguments); try { const n1 = (S.w.lg[(S.w.clubs[S.car.club] || {}).lg] || {}).nation; if (S.wc && n0 && n1 && n0 !== n1 && (NEG.agSvOn ? NEG.agSvOn(S, 'life') : C.WC.agOf && C.WC.agOf(S))) { S.p.morale = Math.min(100, (S.p.morale || 60) + 6); note(S, '에이전트가 통역·집·차량·가족 정착을 도왔다 — 적응이 빠르다', 1); } } catch (e) { console.error(e); } return r; };

// ---------- v82: 결렬·거절 뒤 다시 오는 제의 ----------
// 협상이 결렬되거나 내가 거절해도, 그 구단이 아쉬우면 몇 주 뒤 내 요구 쪽으로 조건을 올려 다시 온다 (재정이 허락하는 만큼). 재계약도 같다. 한 번만
TX.remember = function (S, o, t, why) {
  if (!o || !o.club || !S.wc) return; const X = TX.st(S), d = today(S); X.rem = (X.rem || []).filter(r => !(r.club === o.club && r.type === o.type) && !r.done).slice(-5);
  X.rem.push({ club: o.club, type: o.type, t: t ? cp(t) : null, w0: o.wage || 0, r0: o.role || 'rotation', fee: o.fee || 0, d, at: d + Math.round(rnd(8, 26)), why });
};
const day0 = TX.day; TX.day = function (S, d) {
  const out = day0.apply(this, arguments) || []; try { out.push(...TX.comeback(S, d)); } catch (e) { console.error(e); } return out; };
TX.comeback = function (S, d) {
  const X = TX.st(S), out = [], rs = ROLES(); if (!X.rem || !X.rem.length || !S.wc) return out;
  const tw = C.txWindowAt ? C.txWindowAt(d) : null;
  for (const r of X.rem) { if (r.done || d < r.at) continue; const c = S.w.clubs[r.club]; if (!c) { r.done = 1; continue; }
    const dw = r.t && r.t.wage ? r.t.wage : r.w0 * 1.12, cap = NEG.wageCap(S, c), role0 = rs.indexOf(r.r0), roleD = r.t ? rs.indexOf(r.t.role) : role0;
    const nw = r100(clamp(r.w0 + (dw - r.w0) * rnd(.45, .85), r.w0 * 1.03, Math.max(r.w0, cap)));
    if (r.type === 'renew') { r.done = 1;
      if (S.car.club !== r.club || S.car.status !== 'first' || X.deals.some(o => o.type === 'renew' && !o.done && !o.dead) || TX.yearsLeft(S) < 1) continue;
      const myR = (S.ss && S.ss.role) || r.r0, want = ({ key: .8, starter: .7, rotation: .45, backup: .2, reserve: .1 }[myR] || .3) * (S.p.age >= 32 ? .5 : 1) * (TX.ctOf(S) >= 55 ? 1.15 : .85);
      if (R() >= want) continue;
      const o = NEG.renewOffer(S, { wage: nw, why: r.why === 'gone' ? '결렬된 협상 뒤 조건을 올려 다시 제안' : '거절 뒤 조건을 올려 다시 제안', exp: 30 });
      if (o) { if (roleD > rs.indexOf(o.role) && R() < .6) { const ci = rs.indexOf(NEG.roleCap ? NEG.roleCap(S, o) || r.t.role : r.t.role), ni = Math.min(roleD, ci >= 0 ? ci : roleD); if (ni > rs.indexOf(o.role)) o.role = rs[ni]; }
        out.push({ t: `${c.name}이(가) 재계약 조건을 올려 다시 제안했습니다 — 주급 ${C.fmtEUR(o.wage)}${o.role !== r.r0 ? ` · ${C.ROLELABEL[o.role]}` : ''} (이적센터)`, k: 'tx', big: 1 }); }
      continue; }
    if (!tw && !TX.preOK(S, d)) continue; r.done = 1;
    if (S.car.club === r.club || (TX.movedIn && TX.movedIn(S, d))) continue;
    const need = clamp((Math.max(C.ovrOf(S.p), TX.pv(S)) - (c.str || 70)) * .06 + .45, .15, .8) * (r.why === 'gone' ? 1 : .8);
    if (r.type !== 'loan' && r.fee > 0 && TX.afford(S, c) < r.fee * .8) continue; if (R() >= need) continue;
    X.ban[r.club] = 0; let o = null;
    if (r.type === 'loan') o = TX.loanOffer ? TX.loanOffer(S, c) : null;
    else o = TX.mk(S, r.club, { fee: r.fee ? Math.round(r.fee * rnd(1, 1.1) / 1e5) * 1e5 : undefined, back: 1, src: 'back' });
    if (!o) continue; o.back = 1;
    if (o.type !== 'loan') { o.wage = Math.max(o.wage, nw); if (roleD > role0 && R() < .5) o.role = rs[Math.min(roleD, role0 + 1)]; o.ng2 = null; }
    out.push({ t: `${c.name}이(가) ${r.why === 'gone' ? '결렬된 협상 뒤' : '거절에도'} 조건을 올려 다시 제의했습니다 — 주급 ${C.fmtEUR(o.wage)} (이적센터)`, k: 'tx', big: 1 }); }
  X.rem = X.rem.filter(r => !r.done || d - r.d < 400);
  return out;
};
})(window);
