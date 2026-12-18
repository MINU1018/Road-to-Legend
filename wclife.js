// 터치라인 커리어 — 월드 커리어: 개인 생활·에이전트 (v45)
// 주급으로 쓰는 돈(생활 지출·투자), 스폰서 계약, 나를 지켜보는 구단(관심 구단)과 에이전트 문의
// 상태: S.wc.life = { opt:{k:1}, inv, spon:[{n,cat,inc,y1}], spOff:[...], int:[{c,lv,d,why}], ask:{c,d}, askY, last:{...} }
(function (G) {
'use strict';
const C = G.TC, GM = G.TCG;
const { R, rnd, rint, clamp, pick, wpick } = C;
const L = C.WCL = {};
const life = S => { const W = S.wc; if (!W) return null; return W.life = W.life || { opt: {}, inv: 0, spon: [], spOff: [], int: [], ask: null }; };
L.of = life;
const has = (S, k) => !!(S.wc && S.wc.per && S.wc.per.includes(k));
const agent = S => !!(S.wc && S.wc.sup && S.wc.sup.agent);
const agA = (S, k) => C.WC && C.WC.agA ? C.WC.agA(S, k) : (agent(S) ? 2 : 0); // v54 에이전트 능력
const year = S => S.w.year;

// ---------- 생활 지출 ----------
// 시즌마다 비용이 나간다 (계약할 때 한 시즌치, 시즌이 끝날 때마다 다음 시즌치). 효과는 확률로만 작용한다
const OPT = {
  trainer: ['개인 트레이너', '비시즌·휴식일 개인 훈련. 성장 폭이 조금 커지고 30대의 노쇠가 조금 늦어진다', 250000],
  mental: ['멘탈 코치', '슬럼프·성장 정체에 빠질 확률이 줄고, 기분이 쉽게 무너지지 않는다', 150000],
  charity: ['자선 재단 운영', '지역 사회 활동. 팬 여론과 명성이 서서히 오른다', 300000],
  lux: ['화려한 생활', '고급 차·파티·화보. 명성과 기분은 오르지만, 부진하면 팬과 감독의 시선이 차가워진다', 500000]
};
L.OPT = OPT;
L.OPTT = { trainer: ['개인 트레이너', '전담 트레이닝 팀', '세계적 퍼포먼스 센터'], mental: ['멘탈 코치', '스포츠 심리 팀', '전담 심리 전문가'], charity: ['지역 기부', '자선 재단 운영', '글로벌 재단'], lux: ['여유로운 생활', '화려한 생활', '셀럽 라이프'] };
L.optLv = (S, k) => { const v = (life(S).opt || {})[k]; return v ? clamp(+v || 1, 1, 3) : 0; };
L.optCost = (S, k, lv) => { const base = OPT[k][2], w = S.car.wage || 0, T = C.WC.TIER[lv || L.optLv(S, k) || 1]; return Math.round((k === 'lux' ? Math.max(base, Math.round(w * 52 * .12)) : base) * T.c); };
L.optSet = function (S, k, on) {
  const Lf = life(S); const PD = Lf.pd = Lf.pd || {};
  if (on && Lf.opt[k] && typeof on === 'number' && on !== L.optLv(S, k)) { const mon = Math.round(L.optCost(S, k, on) / 12); if ((S.p.money || 0) < mon) return { no: 1, why: '재산이 부족합니다.' }; Lf.opt[k] = on; C.WC.note(S, `${OPT[k][0]} 등급 변경 — ${L.OPTT[k][on - 1]} (매달 ${C.fmtEUR(mon)})`, 0); return { ok: 1 }; } // v61
  if (!!Lf.opt[k] === !!on) return { ok: 1 };
  if (on) { const lv = typeof on === 'number' ? on : 1, mon = Math.round(L.optCost(S, k, lv) / 12); if ((S.p.money || 0) < mon) return { no: 1, why: '재산이 부족합니다.' }; Lf.opt[k] = lv; C.WC.note(S, `${OPT[k][0]} 시작 (매달 ${C.fmtEUR(mon)})`, 0); if (k === 'charity') C.news(S, `${S.p.name}, 자선 재단 설립`, 'info', false); } // v60: 비용은 매달
  else { Lf.opt[k] = 0; C.WC.note(S, `${OPT[k][0]} 그만둠`, 0); }
  return { ok: 1 };
};
// ---------- 투자 ----------
// 재산 일부를 맡겨 두면 시즌이 끝날 때 수익(또는 손실)이 난다. 기대 수익 연 4% 안팎, 변동이 크다
L.invest = function (S, amt) {
  const Lf = life(S), p = S.p;
  if (amt > 0) { amt = Math.min(amt, Math.max(0, p.money || 0)); if (amt <= 0) return { no: 1, why: '재산이 부족합니다.' }; p.money -= amt; Lf.inv = (Lf.inv || 0) + amt; return { ok: 1, amt }; }
  const back = Math.min(-amt || Lf.inv, Lf.inv); Lf.inv -= back; p.money += back; return { ok: 1, amt: -back };
};
// ---------- 스폰서 ----------
const BRAND = [['스포츠웨어', ['Vantor', 'Kestrel Sport', 'Halvo', 'Strider', 'Nexa Athletic']], ['축구화', ['Talon Boots', 'Arcfield', 'Swiftsole']], ['시계', ['Nordline', 'Corvan & Co.', 'Meridian Watches']], ['음료', ['Aero Drinks', 'Glacier Water', 'Volta Energy']], ['자동차', ['Halden Motors', 'Ostra Auto']], ['통신', ['Lumio Mobile', 'Parallel Telecom']], ['게임', ['Pixelforge', 'Ninth Wave Games']]];
const sponValue = S => { const p = S.p, rep = p.rep || 0; return Math.round(Math.max(15000, (S.car.wage || 500) * 52 * .045 * Math.exp(rep * .02)) * (has(S, 'media') ? 1.25 : 1) * (S.wc.sup && S.wc.sup.pr ? 1.2 : 1) / 1000) * 1000; };
function sponsorTick(S) {
  const Lf = life(S), y = year(S);
  Lf.spon = Lf.spon.filter(x => x.y1 >= y);
  Lf.spOff = (Lf.spOff || []).filter(x => x.exp > S.w.cal.d);
  if (S.car.status !== 'first' || ((S.p.rep || 0) < 8 && (C.leagueOf(S) || {}).tier !== 1)) return;
  if (Lf.spon.length + Lf.spOff.length >= 3) return;
  const pch = clamp(.045 + (S.p.rep - 20) * .002 + (S.wc.sup && S.wc.sup.pr ? .03 : 0) + .012 * agA(S, 'med') + (Lf.snsY === y ? .02 : 0), .02, .2);
  if (R() > pch) return;
  const used = new Set(Lf.spon.map(x => x.cat).concat(Lf.spOff.map(x => x.cat)));
  const cats = BRAND.filter(b => !used.has(b[0])); if (!cats.length) return;
  const [cat, names] = pick(cats);
  const inc = Math.round(sponValue(S) * rnd(.6, 1.4) * (cat === '스포츠웨어' || cat === '축구화' ? 1.4 : 1) / 1000) * 1000;
  const yrs = rint(1, 3);
  Lf.spOff.push({ n: pick(names), cat, inc, yrs, exp: S.w.cal.d + 45, d: S.w.cal.d, img: R() < .5 ? 'safe' : 'bold' });
  C.WC.note(S, `${cat} 브랜드 스폰서 제안이 왔다`, 1);
}
L.sponAccept = function (S, i, yes) {
  const Lf = life(S), o = Lf.spOff[i]; if (!o) return;
  Lf.spOff.splice(i, 1);
  if (!yes) return;
  // 스폰서 기간은 시즌 단위: 올해 시즌부터 yrs 시즌
  Lf.spon.push({ n: o.n, cat: o.cat, inc: o.inc, y1: year(S) + o.yrs - 1, y0: year(S), img: o.img });
  S.p.rep = clamp((S.p.rep || 0) + (o.img === 'bold' ? 1.2 : .5), 0, 100);
  C.news(S, `${S.p.name}, ${o.n}(${o.cat})와 스폰서 계약`, 'info', false);
  C.WC.note(S, `${o.n} 스폰서 계약 (${o.yrs}시즌)`, 1);
};

// ---------- 관심 구단 ----------
// 매달 다시 계산: 지금 기량·평판·최근 활약을 보고 나보다 비슷하거나 위 수준 구단 몇 곳이 지켜본다
// lv 1 주시 · 2 관심 · 3 영입 검토. 에이전트가 없으면 이름은 2단계부터만 들린다
const LV = ['', '주시', '관심', '영입 검토'];
L.LV = LV;
// 리그 수준 가중치: 리그 평균 전력이 높을수록 (큰 리그 구단이 더 자주 지켜본다)
const LGW = {};
function lgW(w, id) { if (LGW[id] == null) { const cs = Object.values(w.clubs).filter(c => c.lg === id); const a = cs.length ? cs.reduce((t, c) => t + c.str, 0) / cs.length : 60; LGW[id] = Math.exp((a - 66) * .18) * (w.lg[id].tier === 1 ? 1 : .5); } return LGW[id]; }
function recentAvg(S) { const r = S.ss && S.ss.recent ? S.ss.recent.slice(-6) : []; return r.length >= 3 ? r.reduce((a, b) => a + b, 0) / r.length : null; }
function interestTick(S) {
  const Lf = life(S), w = S.w, me = S.car.club, cur = w.clubs[me];
  if (!cur || S.car.status === 'youth' || S.phase === 'retired') { Lf.int = []; return; }
  const pv = C.perceived ? [0, 1, 2, 3, 4].reduce(a => a + C.perceived(S), 0) / 5 : C.ovrOf(S.p), ra = recentAvg(S), form = ra == null ? 0 : clamp((ra - 7.15) * 1.6, -1.2, 1.6);
  const old = new Map((Lf.int || []).map(x => [x.c, x]));
  // 기존 관심은 활약에 따라 오르내린다
  const next = [];
  for (const x of Lf.int || []) {
    const c = w.clubs[x.c]; if (!c || !c.lg || x.c === me) continue;
    const X = C.TX && C.TX.st ? C.TX.st(S) : null, cool = X && X.cool && X.cool[x.c] > S.w.cal.d;
    let s = x.s + form * .35 + rnd(-.35, .3) - (c.str > pv + 8 ? .25 : 0) - (cool ? .7 : 0) - (S.w.cal.d - (x.d || 0) > 300 ? .25 : 0) - (C.TX && C.TX.afford && C.TX.afford(S, c) < C.TX.val(S) * .5 ? .5 : 0); // v60: 거절당한 구단·오래된 관심·돈 없는 구단은 식는다
    if (S.p.age >= 31) s -= .15;
    if (s <= .2) continue;
    next.push(Object.assign({}, x, { s: Math.min(3.6, s) }));
  }
  // 새로 지켜보기 시작하는 구단
  const want = clamp(Math.round(1.5 + form * 1.6 + (S.p.rep || 0) / 30 + agA(S, 'net') * .4 - Math.max(0, S.p.age - 29) * .4), 0, 7);
  if (next.length < want) {
    const IV = C.TX && C.TX.invest ? C.TX.invest(S) : { gap: 0, tgt: pv }, lo = pv - 3, hi = Math.max(pv + 6.5, IV.gap >= 6 ? IV.tgt + 3 : 0); // v71: 잠재력 높은 유망주는 위 수준 구단도 지켜본다
    const X = C.TX && C.TX.st ? C.TX.st(S) : null, v0 = C.TX ? C.TX.val(S) : 0;
    const cands = Object.values(w.clubs).filter(c => c.lg && c.id !== me && !old.has(c.id) && !next.some(x => x.c === c.id) && c.str >= lo && c.str <= hi && w.lg[c.lg] && w.lg[c.lg].tier <= 2 && !(X && X.cool && X.cool[c.id] > S.w.cal.d) && !(C.TX && C.TX.afford(S, c) < v0 * .5));
    for (let i = next.length; i < want && cands.length; i++) {
      const c = wpick(cands, c => { let x = 1; const n = w.lg[c.lg].nation; if (n === S.p.nat) x *= 1.5; if (C.leagueOf(S) && n === C.leagueOf(S).nation) x *= 1.4; if (c.str > (cur.str || 0)) x *= 1.5; if (c.str < (cur.str || 0) - 5) x *= .5; x *= lgW(w, c.lg); if (C.TX && C.TX.geo) x *= C.TX.geo(S, c, 'transfer'); if (C.rivalOf && C.rivalOf(me, c.id) >= 2) x *= .35; return x * Math.exp(C.N(0, .4)); });
      if (!c) break; cands.splice(cands.indexOf(c), 1);
      next.push({ c: c.id, s: rnd(.7, 1.5) + Math.max(0, form) * .4, d: S.w.cal.d, why: pick(form > .4 ? ['최근 활약', '경기력 상승', '스카우트 보고'] : ['스카우트 보고', '포지션 보강', '장기 관찰']) });
    }
  }
  next.sort((a, b) => b.s - a.s);
  Lf.int = next.slice(0, 8).map(x => Object.assign(x, { lv: x.s >= 2.6 ? 3 : x.s >= 1.6 ? 2 : 1 }));
  // 영입 검토로 오른 구단: 에이전트가 있으면 알려 준다
  for (const x of Lf.int) { const o = old.get(x.c); if (x.lv === 3 && (!o || o.lv < 3) && (agent(S) || R() < .4)) { const c = w.clubs[x.c]; C.WC.note(S, `${c.name}이(가) 영입을 검토 중이라는 소식`, 1); if (agent(S) && !(S.wc.q || []).some(q => q.id === 'agentCall')) S.wc.q.push({ id: 'agentCall', c: x.c }); } }
}
const sees = S => agent(S) && agA(S, 'net') >= 1; // 인맥 1 이상인 에이전트는 '주시' 단계 구단까지 알려 준다
L.visible = S => { const Lf = life(S); return (Lf.int || []).filter(x => sees(S) || x.lv >= 2); };
L.hidden = S => { const Lf = life(S); return sees(S) ? 0 : (Lf.int || []).filter(x => x.lv < 2).length; };
// 문의 요청: 이적시장 한 번(반 시즌)에 한 구단. 다음 이적시장 때 제안으로 이어질 수 있다
L.canAsk = S => { const Lf = life(S); return S.car.status === 'first' && !Lf.ask && Lf.askK !== askKey(S); };
const askKey = S => { const [yy, mm] = C.ymd(S.w.cal.d); return mm >= 7 ? yy + 'b' : yy + 'a'; };
L.ask = function (S, cid) {
  const Lf = life(S); if (!L.canAsk(S)) return { no: 1, why: '이번 이적시장에는 이미 문의했습니다.' };
  const x = (Lf.int || []).find(y => y.c === cid); if (!x) return { no: 1, why: '관심 구단이 아닙니다.' };
  Lf.ask = { c: cid, d: S.w.cal.d, lv: x.lv }; Lf.askK = askKey(S);
  // 에이전트 없이 직접 움직이면 소문이 새기 쉽다
  if (R() < (agent(S) ? clamp(.38 - .09 * agA(S, 'rel'), .08, .55) : .45)) { C.WC.mgrV(S, -.05, '이적 문의 소식이 구단에 알려졌다'); C.WC.fansV(S, -.04); }
  C.WC.note(S, `${S.w.clubs[cid].name}에 이적 가능성을 문의했다`, 0);
  return { ok: 1 };
};
function offerFrom(S, c) {
  const w = S.w, p = S.p, ov = C.ovrOf(p), lg = w.lg[c.lg], car = S.car;
  const free = car.status === 'free' || (car.contract < w.year && car.status !== 'youth');
  const val = C.curValue ? C.curValue(S) : 1e6;
  return { type: 'transfer', club: c.id, fee: free ? 0 : Math.round(val * rnd(.9, 1.3) / 1e5) * 1e5, wage: C.NEG && C.NEG.offerWage ? C.NEG.offerWage(S, c, C.wageFor(c, ov, lg.nation)) : C.wageFor(c, ov, lg.nation), years: C.contractYears ? C.contractYears(p.age) : 3, role: C.roleAt(S, c), free, ask: 1 };
}
// 이적시장이 열릴 때: 문의한 구단(성사 확률은 관심 단계·에이전트에 따라), 영입 검토 중인 구단이 제안을 보낸다
function windowOffers(S, list) {
  const Lf = life(S), w = S.w, out = [];
  const taken = c => list.some(o => o.club === c) || out.some(o => o.club === c);
  if (Lf.ask) {
    const a = Lf.ask, c = w.clubs[a.c], x = (Lf.int || []).find(y => y.c === a.c);
    const lvN = x ? x.lv : a.lv;
    const pch = clamp([0, .22, .45, .72][lvN] + .05 * agA(S, 'net') + .02 * agA(S, 'neg') + (has(S, 'amb') ? .05 : 0), .1, .9);
    if (c && c.lg && !taken(c.id) && R() < pch) { const o = offerFrom(S, c); o.agent = agent(S) ? 1 : 0; out.push(o); Lf.lastAsk = { c: a.c, ok: 1, y: year(S) }; C.WC.note(S, `${c.name}이(가) 문의에 답해 제안을 보냈다`, 1); }
    else if (c) { Lf.lastAsk = { c: a.c, ok: 0, y: year(S) }; C.WC.note(S, `${c.name}은(는) 문의에 답하지 않았다`, -1); if (x) x.s -= .4; }
    Lf.ask = null;
  }
  for (const x of Lf.int || []) {
    if (x.lv < 3 || taken(x.c) || R() > .3 + .04 * agA(S, 'net')) continue;
    const c = w.clubs[x.c]; if (!c || !c.lg) continue;
    out.push(offerFrom(S, c));
  }
  return out;
}
L.windowOffers = windowOffers;

// ---------- v60: 가계부 — 어디서 얼마 벌고 얼마 나갔는지 (월별) ----------
// S.wc.led = [[day, 분류, 내용, 금액(+수입/−지출)]] · 주급·스폰서·에이전트·지원 스태프·생활비는 매달 1일, 경기 보너스는 경기마다
L.LEDK = { wage: '주급', mbonus: '경기 보너스', sbonus: '시즌 보너스·우승 수당', spon: '스폰서', ad: '광고·초상권', sign: '계약금·서명 보너스', sellon: '셀온', inv: '투자', agent: '에이전트', staff: '지원 스태프', life: '생활 지출', shop: '상점·구매', tax: '세금 절감', itax: '소득세', other: '기타' };
const TAXK = new Set(['wage', 'mbonus', 'sbonus', 'sign', 'ad', 'spon', 'sellon']); // v82: 소득세 대상 (매달 1일에 한 달 치를 정산)
L.led = function (S, k, t, v) { if (!S.wc || !v) return; if (v > 0 && TAXK.has(k)) S.wc.taxB = (S.wc.taxB || 0) + v; const A = S.wc.led = S.wc.led || []; A.push([S.w.cal ? S.w.cal.d : 0, k, t, Math.round(v)]); if (A.length > 2400) A.splice(0, A.length - 2400); };
const monthName = S => { const [, m] = C.ymd(S.w.cal.d); return m; };
function payMonth(S) {
  const p = S.p, car = S.car, ss = S.ss, W = S.wc, d = S.w.cal.d, mo = monthName(S), Lf = life(S);
  W.finM = 60;
  // 주급 (한 달치 = 52주 ÷ 12) — 시즌마다 12번까지
  if (ss && car.wage > 0 && ['first', 'loan', 'youth'].includes(car.status) && (ss.wageMonths || 0) < 12) {
    const wk0 = car.status === 'loan' && car.loan && car.loan.cut ? car.wage * (1 - car.loan.cut / 100) : car.wage, amt = Math.round(wk0 * 52 / 12);
    p.money = (p.money || 0) + amt; ss.wagePaid = (ss.wagePaid || 0) + amt; ss.wageMonths = (ss.wageMonths || 0) + 1;
    L.led(S, 'wage', `${(S.w.clubs[car.club] || {}).name || '구단'} ${mo}월 급여`, amt); }
  // 스폰서 (시즌 계약액 ÷ 12)
  const y = year(S); for (const x of Lf.spon || []) if (x.y0 <= y && x.y1 >= y) { const v = Math.round(x.inc / 12); p.money += v; L.led(S, 'spon', `${x.n}${x.ag ? ' (에이전트 계약)' : ''}`, v); x.paidM = (x.paidM || 0) + 1; }
  // 에이전트 수수료 (계약 기간 동안 매달 나눠서)
  const AC = W.agC; if (W.sup && W.sup.agent && AC && AC.mon && AC.until > d && (AC.paid || 0) < (AC.total || 0)) { const v0 = Math.min(AC.mon, AC.total - (AC.paid || 0)), cr = Math.min(v0, W.agCr || 0); if (cr) W.agCr -= cr; const v = v0 - cr; p.money -= v; // v70: 구단이 대신 낸 수수료(크레딧)부터 쓴다
    AC.paid = (AC.paid || 0) + v0; const a = C.WC.agOf(S); L.led(S, 'agent', `에이전트 ${a ? a.n : ''} 수수료`, -v); }
  // 지원 스태프·생활 지출 (한 시즌 비용 ÷ 12)
  for (const k in W.sup || {}) if (W.sup[k] && k !== 'agent' && C.WC.SUP && C.WC.SUP[k]) { const v = Math.round(C.WC.supCost(S, k) / 12); p.money -= v; L.led(S, 'staff', C.WC.SUP[k][0], -v); }
  for (const k in Lf.opt || {}) if (Lf.opt[k]) { const v = Math.round(L.optCost(S, k) / 12); p.money -= v; L.led(S, 'life', OPT[k][0], -v); }
  // v82: 소득세 — 지난 한 달 수입(급여·수당·보너스·계약금·스폰서)에 지금 뛰는 나라 세율
  { const tb = W.taxB || 0; W.taxB = 0; if (tb > 0 && C.NEG && C.NEG.taxRate) { const r = C.NEG.taxRate(S), tx = Math.round(tb * r); if (tx > 0) { p.money -= tx; const c = S.w.clubs[S.car.club], n = c ? ((S.w.lg[c.lg] || {}).nation || c.nat) : ''; L.led(S, 'itax', `소득세 (${C.natName ? C.natName(n) : n} ${Math.round(r * 100)}%)`, -tx); } } }
  if (p.money < 0) { // 재산이 바닥나면 생활 지출부터 줄인다
    for (const k in Lf.opt || {}) if (Lf.opt[k]) { Lf.opt[k] = 0; C.WC.note(S, `재산이 모자라 ${OPT[k][0]}을(를) 그만뒀다`, -1); }
    for (const k in W.sup || {}) if (W.sup[k] && k !== 'agent') { W.sup[k] = 0; C.WC.note(S, `재산이 모자라 ${(C.WC.SUP[k] || [k])[0]}을(를) 그만뒀다`, -1); } }
}
L.payMonth = payMonth;
// v81.1: 돈 알림 — 재산이 곧 바닥나거나(남은 달 3개월 이하), 쓰지 않고 많이 쌓일 때(월 수입 12개월치 이상이 석 달째 늘기만 할 때)
function moneyWatch(S) {
  const W = S.wc, p = S.p, A = L.months(S, 3); if (!A.length) return;
  const m0 = A[0], net = m0.inc - m0.exp, inc = Math.max(1, (S.car.wage || 0) * 52 / 12), d = S.w.cal.d, M = W.monW = W.monW || {};
  if (net < 0 && p.money > 0 && p.money / -net <= 3 && !(M.low > d - 60)) { M.low = d; C.WC.note(S, `지금 지출이면 재산이 약 ${Math.max(1, Math.round(p.money / -net))}개월 뒤 바닥납니다 — 생활 지출·지원 스태프 단계를 낮추는 게 좋겠다`, -1); }
  if (p.money <= 0 && !(M.zero > d - 30)) { M.zero = d; C.WC.note(S, '재산이 바닥났다 — 생활 지출·지원 스태프가 자동으로 줄었다', -1); }
  const grow = A.length >= 3 && A.every(x => x.inc - x.exp > 0);
  if (grow && p.money >= inc * 12 && !(M.high > d - 120)) { M.high = d; C.WC.note(S, `쓰지 않은 돈이 ${C.fmtEUR(Math.round(p.money))} 쌓였다 — 재무 탭의 추천 세팅(수입 전부·재산 헐기)이나 상점에서 쓸 수 있다`, 0); }
}
L.moneyWatch = moneyWatch;
// v61: 부상 치료 선택 — 한 부상에 한 번. 비싼 곳일수록 결장 기간이 줄고 재발 위험(복귀 직후 기간)이 낮아진다
L.TREAT = [{ k: 'rehab', n: '전문 재활 센터', d: '결장 기간 −15%', cut: .15, c: w => Math.max(60000, w * 3) }, { k: 'top', n: '해외 최고 병원', d: '결장 기간 −30% · 복귀 직후 재발 위험 감소', cut: .3, c: w => Math.max(250000, w * 9), safe: 1 }];
L.treat = function (S, k) {
  const ss = S.ss, T = L.TREAT.find(x => x.k === k); if (!ss || !T || !(ss.inj > 0)) return { no: 1, why: '지금은 부상 중이 아닙니다.' };
  if (ss.injT) return { no: 1, why: '이번 부상은 이미 치료 방법을 정했습니다.' };
  const cost = Math.round(T.c(S.car.wage || 1000) / 1000) * 1000; if ((S.p.money || 0) < cost) return { no: 1, why: '재산이 부족합니다.' };
  S.p.money -= cost; L.led(S, 'shop', `부상 치료 · ${T.n}`, -cost);
  const cut = Math.max(1, Math.round(ss.inj * T.cut)); ss.inj -= cut; ss.injT = k;
  const H = S.p.injHist || [], last = H[H.length - 1]; if (last && last.d === ss.injD) { last.days = Math.max(1, last.days - cut); if (T.safe) last.safe = 1; }
  C.WC.note(S, `${T.n}에서 치료 — 복귀 ${cut}일 앞당김`, 1);
  return { ok: 1, why: `${T.n} · ${C.fmtEUR(cost)} · 복귀가 ${cut}일 빨라졌습니다.` };
};
// 경기 보너스: 출전·미출전 교체·승리·득점·도움·무실점 수당 (내 소속 구단 공식 경기)
L.matchPay = function (S, rec) {
  const car = S.car, ss = S.ss; if (!S.wc || !ss || !rec || ['nt', 'ntY', 'youth'].includes(rec.comp) || (rec.club && rec.club !== car.club)) return;
  const K = car.status === 'loan' && car.loan && car.loan.ct ? car.loan.ct : car.ct; if (!K) return;
  const st = rec.st || {}, parts = [];
  if (rec.played) { if (K.app) parts.push(['출전', K.app]); if (K.win && rec.gf > rec.ga) parts.push(['승리', K.win]); if (K.goal && st.goals) parts.push([`득점 ${st.goals}`, K.goal * st.goals]); if (K.ast && st.assists) parts.push([`도움 ${st.assists}`, K.ast * st.assists]); if (K.csb && st.cs) parts.push(['무실점', K.csb]); }
  else if (rec.bench && K.unused) parts.push(['미출전 교체', K.unused]);
  const sum = parts.reduce((a, x) => a + x[1], 0); if (sum <= 0) return;
  S.p.money = (S.p.money || 0) + sum; ss.mPay = (ss.mPay || 0) + sum; ss.payLive = 1;
  L.led(S, 'mbonus', `${rec.oppName || ''}전 ${parts.map(x => x[0]).join('·')} 수당`, sum);
  // v81.1: 출전 수당 말고 계약 옵션으로 번 돈(승리·득점·도움·무실점)은 알림으로
  const extra = parts.filter(x => x[0] !== '출전' && x[0] !== '미출전 교체'); if (extra.length) C.WC.note(S, `${rec.oppName || ''}전 ${extra.map(x => `${x[0].replace(/^득점/, '골').replace(/^도움/, '도움')} 보너스 ${C.fmtEUR(x[1])}`).join(' · ')} 수령`, 1);
};
// v81.1: 계약 조항을 시즌 끝까지 기다리지 않고 조건을 채우는 순간 바로 (리그 N경기 출전 주급 인상 · 시즌 N골 보너스 · A매치 N경기 주급 인상)
L.ctLive = function (S, rec) {
  const car = S.car, ss = S.ss; if (!S.wc || !ss || !rec || !rec.played) return; const K = car.status === 'loan' && car.loan && car.loan.ct ? car.loan.ct : car.ct; if (!K) return;
  const cm = ss.matches.filter(m => !['nt', 'ntY', 'youth'].includes(m.comp) && (!m.club || m.club === car.club));
  if (rec.comp === 'league' && K.appsR && !K.appsR.done && K.appsR.n > 0) { const n = cm.filter(m => m.comp === 'league' && m.played).length; if (n >= K.appsR.n) { K.appsR.done = 1; car.wage += K.appsR.v; C.WC.note(S, `리그 ${K.appsR.n}경기 출장으로 주급이 ${C.fmtEUR(K.appsR.v)} 올랐습니다 (주급 ${C.fmtEUR(car.wage)})`, 1); } }
  if (K.sg && K.sg.n > 0 && K.sg.v > 0 && K.sg.paidY !== S.w.year) { const g = C.totalAgg(cm).goals || 0; if (g >= K.sg.n) { K.sg.paidY = S.w.year; S.p.money = (S.p.money || 0) + K.sg.v; L.led(S, 'sbonus', `시즌 ${K.sg.n}골 달성 보너스`, K.sg.v); C.WC.note(S, `시즌 ${K.sg.n}골 달성 — 보너스 ${C.fmtEUR(K.sg.v)} 수령`, 1); } }
  if (rec.comp === 'nt' && K.capsR && !K.capsR.done && K.capsR.n > 0) { const caps = (S.hist || []).reduce((a, r) => a + ((r.ntA || {}).apps || 0), 0) + C.totalAgg(ss.matches.filter(m => m.comp === 'nt')).apps; if (caps >= K.capsR.n) { K.capsR.done = 1; car.wage += K.capsR.v; C.WC.note(S, `A매치 ${K.capsR.n}경기 출장으로 주급이 ${C.fmtEUR(K.capsR.v)} 올랐습니다`, 1); } }
};
// 우승 보너스: 트로피를 받는 순간 (season.js C.trophyNow·시즌 끝 판정에서)
L.titlePay = function (S, t) {
  const car = S.car, ss = S.ss; if (!S.wc || !ss || !t || t.k === 'nt') return; const K = car.status === 'loan' && car.loan && car.loan.ct ? car.loan.ct : car.ct; if (!K || !K.title) return;
  const key = `${t.k}:${t.t}:${t.y}`; ss.titlePaid = ss.titlePaid || []; if (ss.titlePaid.includes(key)) return; ss.titlePaid.push(key);
  S.p.money = (S.p.money || 0) + K.title; L.led(S, 'sbonus', `${t.t} 우승 보너스`, K.title); C.WC.note(S, `${t.t} 우승으로 보너스 ${C.fmtEUR(K.title)} 수령`, 1);
};
// 월별 요약 (최근 n개월)
L.months = function (S, n) {
  const A = (S.wc && S.wc.led) || [], out = new Map();
  for (const [d, k, t, v] of A) { const [y, m] = C.ymd(d), key = y * 100 + m; let o = out.get(key); if (!o) out.set(key, o = { key, y, m, inc: 0, exp: 0, by: {}, items: [] }); if (v >= 0) o.inc += v; else o.exp -= v; o.by[k] = (o.by[k] || 0) + v; o.items.push([d, k, t, v]); }
  return [...out.values()].sort((a, b) => b.key - a.key).slice(0, n || 24);
};
// ---------- 매달 ----------
L.month = function (S) {
  if (!S.wc || !S.p || !S.w.cal) return;
  try { payMonth(S); } catch (e) { console.error(e); }
  try { moneyWatch(S); } catch (e) { console.error(e); }
  const Lf = life(S), O = Lf.opt || {}, p = S.p, ra = recentAvg(S);
  try { interestTick(S); } catch (e) { console.error(e); }
  try { sponsorTick(S); } catch (e) { console.error(e); }
  const eC = O.charity ? C.WC.TIER[L.optLv(S, 'charity')].e : 0, eL = O.lux ? C.WC.TIER[L.optLv(S, 'lux')].e : 0; // v61: 등급 배수
  if (eC) { C.WC.fansV(S, .012 * eC); p.rep = clamp((p.rep || 0) + .08 * eC, 0, 100); }
  if (eL) { p.rep = clamp((p.rep || 0) + .06 * eL, 0, 100); p.morale = clamp((p.morale || 60) + eL, 0, 100); if (ra != null && ra < 6.8) { C.WC.fansV(S, -.02 * eL); C.WC.mgrV(S, -.01 * eL); } }
  if (O.mental && p.morale < 48) p.morale = clamp(p.morale + 3, 0, 100);
};
// 성장 계산에 쓰는 보정 (wcareer.js growCore에서 읽는다)
L.growMod = S => { const ef = k => { const l = L.optLv(S, k); return l ? C.WC.TIER[l].e : 0; }, Lf = life(S), y = year(S); return { trainer: ef('trainer') + (Lf.camp === y ? .5 : 0) /* v79: 개인 전지훈련 캠프 */ + (Lf.nutriY === y ? .25 : 0) + (Lf.anaY === y ? .35 : 0) + (Lf.legY === y ? .2 : 0) /* v81.1 상점 */, mental: ef('mental') + (Lf.legY === y ? .3 : 0) }; }; // v61: 등급 배수 (0이면 없음)

// ---------- v79: 추천 세팅 — 지금 수입·재산으로 생활 지출·지원 스태프 단계를 고른다 ----------
// mode: save 절약(월 수입의 12%) · bal 균형(30%) · inv 투자(55%). 재산이 넉넉하면 2년에 나눠 쓸 만큼 조금 더한다
// v81.1: 단계를 세분화하고 100%(수입 전부)·120%·150%(모아 둔 재산을 헐어서)까지
L.REC = { save: ['절약', .12], light: ['가볍게', .2], bal: ['균형', .3], mid: ['투자', .45], inv: ['적극 투자', .6], hi: ['집중 투자', .8], all: ['수입 전부', 1], over: ['재산 헐기', 1.2], max: ['재산 소진', 1.5] };
L.recPlan = function (S, mode) {
  const p = S.p, w = S.car.wage || 0, y = year(S), Lf = life(S), M = L.REC[mode] || L.REC.bal;
  const spon = (Lf.spon || []).filter(x => x.y0 <= y && x.y1 >= y).reduce((a, x) => a + x.inc, 0), inc = (w * 52 / 12 + spon / 12) * (1 - (C.NEG && C.NEG.taxRate ? C.NEG.taxRate(S) : 0)); // v82: 세후 수입 기준
  // 100%를 넘는 단계는 모아 둔 재산을 깎아 쓴다 (재산이 바닥나면 알림, 생활 지출부터 줄인다)
  const sav = Math.max(0, p.money || 0), over = M[1] > 1;
  const B = over ? inc * M[1] + Math.min(sav / 12, inc * (M[1] - 1) * 2) : inc * M[1] + (mode === 'save' ? 0 : Math.min(sav / 24, inc * M[1]) * .5);
  const c = S.w.clubs[S.car.club] || {}, abroad = ((S.w.lg[c.lg] || {}).nation || c.nat) !== p.nat;
  const items = [['opt', 'trainer', 1], ['opt', 'mental', .75], abroad ? ['sup', 'family', .7] : null, C.WC.SUP && C.WC.SUP.pr ? ['sup', 'pr', .5] : null, ['opt', 'charity', .3], ['opt', 'lux', mode === 'inv' ? .25 : .12]].filter(Boolean);
  const wsum = items.reduce((a, x) => a + x[2], 0), mon = (kd, k, lv) => Math.round((kd === 'opt' ? L.optCost(S, k, lv) : C.WC.supCost(S, k, lv)) / 12);
  let carry = 0; const plan = [];
  for (const [kd, k, wt] of items) { const cap = B * wt / wsum + carry; let lv = 0; for (let i = C.WC.TIERN || 10; i >= 1; i--) if (mon(kd, k, i) <= cap) { lv = i; break; }
    const m = lv ? mon(kd, k, lv) : 0; carry = Math.max(0, cap - m); plan.push([kd, k, lv, m]); }
  return { plan, total: plan.reduce((a, x) => a + x[3], 0), inc: Math.round(inc), B: Math.round(B) };
};
L.applyPlan = function (S, plan) { let n = 0; for (const [kd, k, lv] of plan) { const r = kd === 'opt' ? L.optSet(S, k, lv || false) : C.WC.supSet(S, k, lv || false); if (!r || !r.no) n++; } C.WC.note(S, '추천 세팅으로 생활 지출·지원 스태프를 맞췄다', 0); return { ok: 1, n }; };

// ---------- v79: 일회성 지출 — 한 번 내고 바로 효과 (재사용: season 시즌마다 한 번 · once 한 번만 · club 구단마다 한 번 · 숫자 = 일) ----------
L.ONE = [
  ['camp', '개인 전지훈련 캠프', '2주 동안 전문 코치와 개인 훈련 — 이번 시즌 끝 성장 폭이 조금 커집니다', 1.6, 'season'],
  ['recov', '회복 장비 구입', '냉각 치료기·산소 캡슐을 집에 들입니다 — 부상 체질이 조금 좋아집니다', 1.2, 'once'],
  ['trip', '가족 여행', '짧은 휴가 — 기분이 크게 오릅니다', .7, 90],
  ['fan', '팬 사인회·이벤트', '팬과 만나는 행사 — 팬 여론과 명성이 조금 오릅니다', .5, 120],
  ['donate', '고향 유소년 축구 기부', '유소년 시설·장비 기부 — 명성과 팬 여론이 오릅니다', 2.5, 'season'],
  ['media', '미디어 트레이닝', '인터뷰·언론 대응 집중 교육 — 이번 시즌 명성 하락이 줄어듭니다', .6, 'season'],
  ['house', '현지 집 구입', '구단 근처에 집을 삽니다 — 이 구단에 있는 동안 현지 적응이 빨라지고 기분이 안정됩니다', 12, 'club'],
  // v81.1: 상점 추가 — 성장·부상·명성·적응·관계에 쓸 곳
  ['nutri', '개인 영양사 시즌 계약', '식단·보충제 관리 — 이번 시즌 성장 폭이 조금 커지고 부상 체질이 조금 좋아집니다', 1.4, 'season'],
  ['analyst', '개인 경기 분석관', '내 경기 영상을 분석해 주는 전담 분석관 — 이번 시즌 성장 폭이 조금 커집니다', 1.8, 'season'],
  ['sleep', '수면·회복 컨설팅', '수면 패턴과 회복 루틴을 바꿉니다 — 부상 체질이 조금 좋아집니다', .8, 'season'],
  ['hyper', '고압 산소 챔버 구입', '집에 회복 장비를 들입니다 — 부상 체질이 좋아지고, 다음 부상 복귀가 빨라집니다', 4, 'once'],
  ['lang', '현지 언어 과외', '집중 언어 수업 — 이 구단에서 적응이 빨라지고 동료·감독과 가까워집니다', .9, 'club'],
  ['team', '동료들에게 저녁 대접', '팀 회식을 엽니다 — 동료들과 가까워지고 기분이 오릅니다', .4, 60],
  ['legend', '레전드 멘토링', '은퇴한 레전드에게 한 시즌 조언을 받습니다 — 기분이 안정되고 이번 시즌 성장 폭이 조금 커집니다', 2.2, 'season'],
  ['sns', 'SNS 콘텐츠 팀 고용', '한 시즌 동안 영상·사진 콘텐츠 제작 — 명성이 오르고 스폰서 제안이 조금 늘어납니다', 1.2, 'season'],
  ['acad', '고향에 축구 아카데미 설립', '내 이름을 딴 유소년 아카데미 — 명성과 팬 여론이 크게 오르고 은퇴 후 진로에 도움이 됩니다', 30, 'once'],
  ['charm', '자선 경기 주최', '동료·레전드를 불러 자선 경기를 엽니다 — 명성과 팬 여론이 오릅니다', 3, 'season']
];
L.oneCost = (S, k) => { const it = L.ONE.find(x => x[0] === k); return it ? Math.max(20000, Math.round((S.car.wage || 2000) * 52 / 12 * it[3] / 1000) * 1000) : 0; };
L.oneWhy = function (S, k) { // 지금 쓸 수 없는 이유 (없으면 null)
  const it = L.ONE.find(x => x[0] === k), Lf = life(S), U0 = Lf.one = Lf.one || {}, d = S.w.cal ? S.w.cal.d : 0, last = U0[k]; if (!it) return '없는 항목';
  if (!S.car.club && ['house', 'fan'].includes(k)) return '소속 구단이 없습니다';
  if (last != null) { const r = it[4]; if (r === 'once') return '이미 했습니다';
    if (r === 'season' && last.y === year(S)) return '이번 시즌에 이미 했습니다'; if (r === 'club' && last.c === S.car.club) return '이 구단에서 이미 했습니다'; if (typeof r === 'number' && d - last.d < r) return `${r - (d - last.d)}일 뒤에 다시 할 수 있습니다`; }
  if ((S.p.money || 0) < L.oneCost(S, k)) return '재산이 부족합니다'; return null; };
L.oneDo = function (S, k) {
  const why = L.oneWhy(S, k); if (why) return { no: 1, why };
  const it = L.ONE.find(x => x[0] === k), Lf = life(S), p = S.p, v = L.oneCost(S, k), d = S.w.cal ? S.w.cal.d : 0;
  p.money -= v; L.led(S, 'life', it[1], -v); (Lf.one = Lf.one || {})[k] = { d, y: year(S), c: S.car.club };
  if (k === 'camp') Lf.camp = year(S);
  if (k === 'recov' && p.hid) p.hid.inj = clamp((p.hid.inj || 1) * .93, .3, 2.5);
  if (k === 'trip') p.morale = clamp((p.morale || 60) + 12, 0, 100);
  if (k === 'fan') { C.WC.fansV(S, .04); p.rep = clamp((p.rep || 0) + .6, 0, 100); }
  if (k === 'donate') { C.WC.fansV(S, .03); p.rep = clamp((p.rep || 0) + 1.5, 0, 100); C.news(S, `${p.name}, 고향 유소년 축구에 기부`, 'info', false); }
  if (k === 'media') Lf.mediaY = year(S);
  if (k === 'house') { Lf.house = S.car.club; p.morale = clamp((p.morale || 60) + 6, 0, 100); }
  if (k === 'nutri') { Lf.nutriY = year(S); if (p.hid) p.hid.inj = clamp((p.hid.inj || 1) * .97, .3, 2.5); }
  if (k === 'analyst') Lf.anaY = year(S);
  if (k === 'sleep' && p.hid) p.hid.inj = clamp((p.hid.inj || 1) * .96, .3, 2.5);
  if (k === 'hyper') { if (p.hid) p.hid.inj = clamp((p.hid.inj || 1) * .93, .3, 2.5); Lf.hyper = 1; }
  if (k === 'lang') { Lf.lang = S.car.club; p.morale = clamp((p.morale || 60) + 3, 0, 100); try { C.WC.mgrV(S, .02); } catch (e) { } }
  if (k === 'team') { p.morale = clamp((p.morale || 60) + 5, 0, 100); try { if (C.WC.mateV) C.WC.mateV(S, .05); } catch (e) { } }
  if (k === 'legend') { Lf.legY = year(S); p.morale = clamp((p.morale || 60) + 4, 0, 100); }
  if (k === 'sns') { Lf.snsY = year(S); p.rep = clamp((p.rep || 0) + 1.2, 0, 100); }
  if (k === 'acad') { p.rep = clamp((p.rep || 0) + 4, 0, 100); C.WC.fansV(S, .06); Lf.acad = 1; C.news(S, `${p.name}, 고향에 자기 이름을 딴 유소년 아카데미 설립`, 'info', true); }
  if (k === 'charm') { p.rep = clamp((p.rep || 0) + 1.5, 0, 100); C.WC.fansV(S, .03); C.news(S, `${p.name}, 자선 경기 주최`, 'info', false); }
  C.WC.note(S, `${it[1]} (${C.fmtEUR(v)})`, 1); return { ok: 1, why: `${it[1]} — ${C.fmtEUR(v)}를 썼습니다.` };
};

// ---------- 시즌 끝 정산 ----------
function settle(S) {
  const Lf = life(S), p = S.p, y = year(S), out = { cost: 0, spon: 0, inv: 0, invR: 0, drop: [] };
  // 스폰서 수입 (이번 시즌까지 유효한 계약)
  for (const x of Lf.spon) if (x.y0 <= y && x.y1 >= y) { const left = S.wc.finM ? Math.max(0, 12 - (x.paidM || 0)) : 12, v = Math.round(x.inc * left / 12); out.spon += v; if (S.wc.finM && v) L.led(S, 'spon', `${x.n} (남은 ${left}개월분 정산)`, v); x.paidM = 0; } // v60: 매달 받고 남은 달만 정산
  p.money += out.spon;
  // 투자 수익
  if (Lf.inv > 0) { const r = clamp(C.N(.045, .11), -.3, .4); out.invR = r; out.inv = Math.round(Lf.inv * r); Lf.inv = Math.max(0, Lf.inv + out.inv); }
  // 다음 시즌 생활비
  Lf.pd = {};
  if (!S.wc.finM) for (const k in Lf.opt) if (Lf.opt[k]) { const c = L.optCost(S, k); if (p.money >= c) { p.money -= c; out.cost += c; Lf.pd[k] = 1; } else { Lf.opt[k] = 0; out.drop.push(OPT[k][0]); C.WC.note(S, `재산이 모자라 ${OPT[k][0]}을(를) 그만뒀다`, -1); } }
  if (out.inv) L.led(S, 'inv', `투자 ${out.inv >= 0 ? '수익' : '손실'} (${(out.invR * 100).toFixed(1)}%)`, out.inv);
  out.y = y; Lf.last = out;
  (Lf.hist = Lf.hist || []).push({ y, money: Math.round(p.money), spon: out.spon, cost: out.cost + (S.wc.supPaid || 0), inv: out.inv });
  if (Lf.hist.length > 30) Lf.hist.shift();
  return out;
}
L.settle = settle;

// ---------- 연결 ----------
const es0 = GM.endSeason;
GM.endSeason = function (S) { const r = es0(S); if (S.wc && r) { try { settle(S); } catch (e) { console.error(e); } } return r; };
const ow0 = GM.openWindow;
GM.openWindow = function (S) {
  ow0(S);
  if (!S.wc || S.car.status === 'youth') return;
  try { const x = windowOffers(S, S.offers || []); if (x.length) { S.offers = (S.offers || []).concat(x); C.WC.markOffers(S, S.offers, 'summer'); } } catch (e) { console.error(e); }
};
const hd0 = GM.halfDone;
GM.halfDone = function (S) {
  hd0(S);
  if (!S.wc || S.phase !== 'mid' || S.car.status !== 'first') return;
  try { const x = windowOffers(S, []); if (x.length) { S.winterOffers = x.slice(0, 4); if (C.TX && C.WC.toDeals) C.WC.toDeals(S); else C.WC.markOffers(S, S.winterOffers, 'winter'); } } catch (e) { console.error(e); }
};
// 이적하면 관심 목록에서 새 구단은 빠진다
const dw0 = GM.decideWindow;
GM.decideWindow = function (S, d) { const r = dw0(S, d); if (S.wc && S.wc.life) S.wc.life.int = (S.wc.life.int || []).filter(x => x.c !== S.car.club); return r; };

// ---------- 사건: 에이전트의 전화 ----------
function addEvents() {
  const WC = C.WC; if (!WC || !WC.WEV) return;
  const O = (p, chip, good, eff, text, wc) => ({ p, chip, good, eff: eff || {}, text, wc });
  WC.WEV.agentCall = { w: 0, build: (S, m, q) => {
    const c = S.w.clubs[q && q.c]; if (!c) return null; const lg = S.w.lg[c.lg] || {};
    return { title: '에이전트의 전화', desc: `${c.name}(${lg.name || ''})이(가) 당신 영입을 진지하게 검토하고 있다고 합니다. 어떻게 움직일까요?`, icon: 'phone', opts: [
      { label: '문의를 넣어 달라고 한다', desc: '다음 이적시장에서 제안을 받아 보자', out: [O(1, '에이전트가 움직이기 시작했다', 0, {}, '다음 이적시장 때 제안이 올 수 있습니다.', { lean: { amb: .4 }, ask: c.id })] },
      { label: '재계약 협상 카드로 쓴다', desc: '지금 구단에 관심 소식을 흘린다', out: [O(.5, '구단이 처우 개선을 약속했다', 1, { money: Math.round((S.car.wage || 1000) * 8) }, '주급 인상 대신 보너스가 나왔습니다.', { mgr: -.03, lean: { amb: .3 } }), O(1, '구단은 꿈쩍하지 않았다', -1, {}, null, { mgr: -.08, fans: -.03, lean: { amb: .3 } })] },
      { label: '지금은 집중하겠다', desc: '이적 이야기는 시즌 뒤에', out: [O(1, '에이전트가 알겠다고 했다', 0, {}, null, { lean: { loyal: .4, pro: .2 } })] }] };
  } };
}
L.addEvents = addEvents;
addEvents();
L.setAsk = function (S, cid) { const Lf = life(S); if (!Lf.ask) { Lf.ask = { c: cid, d: S.w.cal.d, lv: 3 }; Lf.askK = askKey(S); } };
})(typeof window !== 'undefined' ? window : globalThis);
