// Road to Legend — 이적 협상 (v56, 월드 커리어)
// 흐름: 구단 제의 → ① 구단 간 협상(내 구단이 이적료를 받아들이는지, 몇 차례 오간다) → ② 나와 개인 협상(협상 테이블) → ③ 메디컬 → 이적
// - 이적시장이 열린 날마다(여름 6/15~9/1, 겨울 1/1~1/31) 제의가 들어오고, 나도 직접 제의할 수 있다
// - 바이아웃 금액 이상 제의는 내 구단이 막을 수 없다 (나에게 바로 온다)
// - 계약이 6개월 이하 남으면(마지막 시즌 1월부터) 다른 구단과 사전 계약(보스만)을 맺을 수 있다
// - 내 구단이 거절하면 이적 요청서·언론 플레이로 압박할 수 있다 (구단 신뢰·감독 신뢰가 깎인다). 큰 제의엔 구단이 먼저 조건을 올린 재계약을 내밀기도 한다
// - 구단 신뢰(S.wc.ct, 구단마다)와 감독 신뢰(S.car.trust, 감독이 바뀌면 거의 새로)는 따로다
(function (G) {
'use strict';
const C = G.TC, GM = G.TCG;
const R = () => Math.random();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rnd = (a, b) => a + R() * (b - a);
const sig = x => 1 / (1 + Math.exp(-x));
const TX = C.TX = {};
const today = S => S.w.cal ? S.w.cal.d : 0;
const T0 = S => { const W = S.wc; if (!W.tx) W.tx = { deals: [], ban: {}, n: 0, log: [] }; return W.tx; };
TX.st = T0;
const cname = (S, id) => (S.w.clubs[id] || {}).name || '구단';
const note = (S, t, v) => { if (C.WC && C.WC.note) C.WC.note(S, t, v || 0); };
const news = (S, t, k) => { if (C.news) C.news(S, t, k || 'transfer', true); };

// ---------- 구단 신뢰 (구단마다, 0~100) ----------
TX.ctOf = (S, id) => { const W = S.wc; if (!W) return 50; W.ct = W.ct || {}; const c = id || S.car.club; if (W.ct[c] == null) W.ct[c] = clamp(S.car.trust != null ? S.car.trust : 50, 30, 70); return W.ct[c]; };
TX.ctV = function (S, dv, why, id) { if (!S.wc || !dv) return; const c = id || S.car.club; if (!c) return; const v = TX.ctOf(S, c); S.wc.ct[c] = clamp(v + dv, 0, 100); if (why) note(S, `${why} (구단 신뢰 ${dv > 0 ? '+' : ''}${Math.round(dv)})`, dv > 0 ? 1 : -1); };
TX.ctText = v => v >= 78 ? '구단의 상징으로 여긴다' : v >= 62 ? '핵심 자원으로 믿는다' : v >= 45 ? '보통' : v >= 30 ? '의구심을 품고 있다' : '정리 대상으로 본다';
// 입단할 때 구단 신뢰: 역할·이적료 기대
TX.ctJoin = (S, id, role, fee) => { S.wc.ct = S.wc.ct || {}; S.wc.ct[id] = clamp(({ key: 64, starter: 57, rotation: 50, backup: 45, reserve: 40 }[role] || 50) + (fee > 3e7 ? 4 : 0), 30, 72); };

// ---------- 남은 계약·바이아웃 ----------
TX.yearsLeft = S => Math.max(0, (S.car.contract || S.w.year) - S.w.year + 1);
TX.preOK = (S, d) => { const st = S.stance || {}; if (S.car.status !== 'first' || !S.car.contract) return false; if (S.car.contract > S.w.year) return false; const [, m] = C.ymd(d == null ? today(S) : d); return !st.renewed && (m >= 1 && m <= 6); }; // 계약 마지막 시즌 1~6월
TX.val = S => Math.max(2e5, S.value || (C.curValueLive ? C.curValueLive(S) : 1e6));
// v60: 구단이 실제로 쓸 수 있는 이적료 — 보유 자금과 연 수입으로 (자금이 마이너스인 구단은 큰돈을 못 쓴다)
TX.afford = (S, c) => { if (!c) return 0; const rev = c.rev || Math.exp(((c.str || 65) - 60) / 5) * 4e6; return Math.max(0, (c.cash || 0) * .65 + rev * .32); };
// v60: 시장이 보는 내 수준 — OVR만이 아니라 활약·수상·명성까지 (빅클럽 관심의 기준)
TX.pv = S => { const n = 3; let a = 0; for (let i = 0; i < n; i++) a += C.perceived ? C.perceived(S) : C.ovrOf(S.p); return a / n; };
// ---------- v71: 이적 시장의 지리·투자 ----------
// 행선지 가중치: 지금 리그의 나라가 가장 많이 보고, 같은 대륙의 큰 리그·준척급 리그, 자기 국적 나라 순. 다른 대륙 리그는 나이 든 선수나 그 대륙 출신이 아니면 거의 오지 않는다
// 임대는 더 좁다: 같은 나라 하부 리그가 대부분이고, 해외는 큰 리그와 유럽 준척급 리그 정도
const BIG5 = new Set(['ENG', 'ESP', 'GER', 'ITA', 'FRA']), EUR2 = new Set(['POR', 'NED', 'BEL', 'SCO', 'TUR', 'AUT', 'SUI', 'DEN', 'GRE', 'CZE', 'CRO', 'SRB', 'NOR', 'SWE', 'POL', 'UKR']), RICH = new Set(['SAU', 'KSA', 'QAT', 'UAE', 'USA', 'CHN', 'JPN']);
TX.geo = function (S, c, kind) {
  const w = S.w, lg = c && w.lg[c.lg]; if (!lg) return 0; const ln = lg.nation, my = w.clubs[S.car.club], myL = my && w.lg[my.lg], myN = myL ? myL.nation : S.p.nat, age = S.p.age, nat = S.p.nat;
  const cf = C.confOf, cm = cf(ln), cMy = cf(myN), cNat = cf(nat);
  let x;
  if (ln === myN) x = kind === 'loan' ? 7 : age <= 21 ? 4 : 3;
  else if (ln === nat) x = kind === 'loan' ? .9 : 1.8;
  else if (cm === cMy) x = BIG5.has(ln) ? (kind === 'loan' ? .8 : 1.3) : EUR2.has(ln) ? (kind === 'loan' ? .5 : .8) : (kind === 'loan' ? .03 : .25);
  else if (cm === cNat) x = kind === 'loan' ? .02 : RICH.has(ln) ? (age >= 26 ? .45 : .15) : .02; // 고향 대륙: 돈 많은 리그만
  else x = age >= 30 && RICH.has(ln) ? 1.1 : kind === 'loan' ? .005 : .04;
  const t = lg.tier || 1; if (ln !== myN) x *= t === 1 ? 1 : t === 2 ? .35 : t === 3 ? .05 : .01; // 해외 하부 리그(독일 4부 지역 리그 등)는 거의 보지 않는다
  return x;
};
// 투자 가치: 21세 이하이고 잠재력이 높으면 지금 OVR보다 위 수준 구단도 '유망주 영입'으로 본다 (지금 쓰려는 게 아니라 키우려고)
TX.invest = function (S) {
  const p = S.p, o = C.ovrOf(p); if (p.age > 22 || !C.potEstimate) return { gap: 0, tgt: o };
  const pe = C.potEstimate(p), gap = Math.max(0, pe.est - o), k = p.age <= 18 ? .7 : p.age <= 20 ? .55 : p.age <= 21 ? .4 : .25;
  return { gap, tgt: o + gap * k, est: pe.est };
};
// 임대 행선지: 지금 구단보다 약하고, 가서 뛸 수 있는 수준(내 OVR −4 ~ +5), 같은 나라 하부 리그 위주
TX.pickLoan = function (S, have) {
  const w = S.w, par = w.clubs[S.car.club]; if (!par) return null; const me = C.ovrOf(S.p), X = T0(S), d = today(S);
  const cand = Object.values(w.clubs).filter(c => c.lg && c.id !== par.id && !(have && have.has(c.id)) && c.str < par.str - 2 && c.str >= me - 6 && c.str <= me + 7 && w.lg[c.lg] && (w.lg[c.lg].tier || 1) <= 6 && !((X.ban[c.id] || -1) > d) && !(X.cool && X.cool[c.id] > d) && !(C.rivalOf && C.rivalOf(par.id, c.id) >= 2));
  if (!cand.length) return null;
  const wt = c => Math.exp(-Math.pow(c.str - (me + 2.5), 2) / 12) * TX.geo(S, c, 'loan') * (1 + (6 - Math.min(6, w.lg[c.lg].tier || 1)) * .1);
  let tot = 0; for (const c of cand) tot += wt(c); if (!(tot > 0)) return null; let x = R() * tot; for (const c of cand) { x -= wt(c); if (x <= 0) return c; } return cand[cand.length - 1];
};
TX.loanOffer = function (S, c) {
  const o = mk(S, c.id, { loan: 1 }); if (!o) return null;
  return Object.assign(o, { type: 'loan', fee: 0, wage: S.car.wage, years: 1, acc: true, cs: { st: 'ok', bids: [], loanFee: Math.round(TX.val(S) * (S.p.age <= 21 ? .02 : .05) / 1e4) * 1e4 } });
};
// v60: 재계약 직후에는 웬만한 제의는 거절 (압도적인 금액이나 바이아웃만)
TX.lockedIn = S => !!(S.wc && S.wc.renewD != null && today(S) - S.wc.renewD < 330);

// ---------- ① 구단 간 협상 ----------
// 내 구단이 받아들이는 최소 이적료 (요구액)
TX.ask = function (S, o) {
  const cur = S.w.clubs[S.car.club], role = (S.ss && S.ss.role) || S.lastRole || 'rotation', v = TX.val(S);
  let m = { key: 1.6, starter: 1.3, rotation: 1.05, backup: .85, reserve: .7, youth: 1.1 }[role] || 1;
  const yl = TX.yearsLeft(S); m *= yl <= 1 ? .72 : yl === 2 ? .9 : yl >= 4 ? 1.1 : 1;
  m *= 1 + (TX.ctOf(S) - 50) / 250;
  if (o.rival >= 2) m *= 1.7;
  if (TX.lockedIn(S) && o.type !== 'loan') m *= 2.1; // v60: 방금 재계약했다
  const tw = C.txWindowAt ? C.txWindowAt(today(S)) : null;
  if (tw && tw.kind === 'winter') m *= ['key', 'starter'].includes(role) ? 1.3 : 1.08; // v60: 시즌 중에는 주축을 내주려 하지 않는다
  if (tw && tw.d1 - today(S) <= 2 && ['key', 'starter'].includes(role)) m *= 1.15; // 마감 직전: 대체자를 구할 시간이 없다
  if (cur && cur.cash != null && cur.cash < 0) m *= .85; // 돈이 급하다
  const buyer = S.w.clubs[o.club]; if (buyer && cur && buyer.str - cur.str >= 6 && role !== 'key') m *= .92;
  // v78: 지켜볼 유망주·지금 잘하는 선수는 쉽게 팔지 않는다 — 23세 이하에 잠재력이 보이면 임대·관찰 쪽, 팀 평균보다 잘하고 있으면 값을 올린다
  const ag = S.p.age, pe = C.potEstimate ? C.potEstimate(S.p).est : 0, gap = pe - C.ovrOf(S.p), V = C.PV ? C.PV.view(S) : null;
  if (ag <= 23 && gap >= 4) m *= 1.2 + Math.min(.6, (gap - 4) * .05) + (ag <= 21 ? .2 : 0);
  if (V && V.conf > .3 && V.f.rel > .15) m *= 1 + Math.min(.5, V.f.rel * .6);
  // v79: 계수가 겹쳐 가치의 수 배(예: 4천억 제의에 2.9조 요구)가 되던 것 — 요구 배수는 최대 2.2배(방금 재계약 2.6배), 금액은 3억 5천만 유로까지.
  //  그 이상 지키고 싶은 선수는 값을 부르는 대신 '판매 불가'로 거절한다 (o.nfs)
  const cap = TX.lockedIn(S) && o.type !== 'loan' ? 2.6 : 2.2;
  if (m > cap * 1.25 && o.type !== 'loan') o.nfs = 1;
  m = Math.min(m, cap);
  // v79.9: 주전이 아닌 선수(로테이션·백업·명단 외)는 무리하게 붙잡지 않는다 — 유망주는 예외. 매각 명단에 올랐으면 웬만한 제의는 받는다
  const prosp = ag <= 21 && gap >= 4, sale = TX.onSale(S), lv = TX.leaveMod(S);
  if (!prosp && ['rotation', 'backup', 'reserve'].includes(role)) { m = Math.min(m, { rotation: .95, backup: .8, reserve: .68 }[role]); o.nfs = 0; }
  if (sale) { m = Math.min(m, .62); o.nfs = 0; }
  if (lv) m *= lv;
  return Math.round(Math.min(v * m, 350e6) / 1e5) * 1e5;
};
// v79.9: 매각 명단(이번 이적시장) · 이적 면담 결과(보내 주기 쉬움 0.85 / 붙잡음 1.15)
TX.onSale = S => { const sa = S.wc && S.wc.sale, tw = C.txWindowAt ? C.txWindowAt(today(S)) : null; return !!(sa && tw && sa.k === tw.lbl && ['listed', 'acc', 'ref'].includes(sa.st)); };
TX.leaveMod = S => { const L = S.wc && S.wc.leave, tw = C.txWindowAt ? C.txWindowAt(today(S)) : null; if (!L || !tw || L.k !== tw.lbl) return 0; return L.st === 'ease' ? .85 : L.st === 'hard' ? 1.15 : 0; };
// 사는 구단이 낼 수 있는 최대 이적료
TX.maxBid = function (S, o) {
  const c = S.w.clubs[o.club], cur = S.w.clubs[S.car.club], v = TX.val(S); if (!c) return 0;
  const budget = Math.exp((c.str - 60) / 5) * 1.6e6, want = 1 + clamp((c.str - (cur ? cur.str : 70)) * .025, -.15, .45) + rnd(-.08, .18) + (o.hot ? .2 : 0);
  return Math.round(Math.min(budget * 1.4, v * want, Math.max(o.fee || 0, TX.afford(S, c))) / 1e5) * 1e5; // v60: 자금 한도
};
// v73: 지금 자유 이적 신분인가 — 여름 결정 화면의 S.stance(계약 만료·방출 조항)는 그 창에서만 유효하다.
// 예전에는 지난여름의 stance.expired/release가 시즌 내내 남아, 재계약·새 계약으로 계약이 3년 남아도 겨울·다음 창의 모든 제의가 자유 이적으로 처리됐다
TX.freeNow = function (S) {
  const car = S.car, st = S.stance || {}; if (car.status === 'free' || !car.club) return true;
  if (car.status === 'youth') return false;
  if (car.contract != null && car.contract < S.w.year) return true; // 정말로 계약이 끝났다
  if (st.release && S.phase === 'window' && (!st.relC || st.relC === car.club)) return true; // 강등·승격 실패 방출 조항: 그 여름 창에서만
  return false;
};
TX.initClub = function (S, o) {
  if (o.cs) return o.cs;
  const free = o.free || o.pre || TX.freeNow(S);
  if (free) { o.acc = true; o.freeA = 1; return (o.cs = { st: 'ok', free: 1, bids: [] }); }
  if (S.car.bo && o.fee >= S.car.bo) { o.acc = true; o.bo = 1; return (o.cs = { st: 'ok', bo: 1, bids: [o.fee] }); }
  const ask = TX.ask(S, o), max = Math.max(o.fee, TX.maxBid(S, o));
  return (o.cs = { st: 'talk', ask, max, bids: [o.fee], n: 0, req: 0, press: 0 });
};
// 한 차례 오간다: 제의 ≥ 요구액이면 합의, 아니면 내 구단이 요구액을 알리고 사는 구단이 올리거나 접는다
TX.clubRound = function (S, o) {
  const cs = TX.initClub(S, o); if (cs.st !== 'talk') return cs.st;
  cs.n++;
  // 큰돈: 요구액을 크게 넘으면 핵심 선수라도 판다
  if (o.fee >= cs.ask) { cs.st = 'ok'; o.acc = true; o.sell = ['backup', 'reserve'].includes((S.ss && S.ss.role) || S.lastRole) && !(S.p.age <= 23 && C.potEstimate && C.potEstimate(S.p).est - C.ovrOf(S.p) >= 4); return 'ok'; } // v78: 유망주는 '팔고 싶어 한다'로 보지 않는다
  if (o.nfs && cs.n === 1 && o.fee < cs.ask * 1.15) { cs.st = 'no'; cs.nfs = 1; o.acc = false; return 'no'; } // v79: 판매 불가 — 요구액을 크게 넘는 제의가 아니면 바로 거절
  // v79.9: 팔려는 선수(매각 명단·비주전 고연봉)는 요구액에 조금 못 미쳐도 받는다
  if (TX.onSale(S) && o.fee >= Math.max(TX.val(S) * .5, cs.ask * .85)) { cs.st = 'ok'; o.acc = true; o.sell = 1; return 'ok'; }
  if (cs.n > (TX.onSale(S) ? 5 : 3) || cs.max < cs.ask * .93 && cs.n >= 2) { cs.st = 'no'; o.acc = false; return 'no'; }
  const nb = Math.min(cs.max, Math.round((o.fee + (cs.ask - o.fee) * rnd(.45, 1.05)) / 1e5) * 1e5);
  if (nb <= o.fee) { cs.st = 'no'; o.acc = false; return 'no'; }
  o.fee = nb; cs.bids.push(nb);
  if (o.fee >= cs.ask) { cs.st = 'ok'; o.acc = true; return 'ok'; }
  return 'talk';
};
// v79.9: 감독 면담 대기열 (하루 진행 중에 바로 뜬다)
TX.talkQ = (S, id, x) => { if (!S.wc) return; const Q = S.wc.dq = S.wc.dq || []; if (Q.some(q => q.id === id)) return; Q.push(Object.assign({ id }, x || {})); };
// v79.9: 매각 명단 — 이적시장이 열리면 한 번 본다. 주급에 비해 덜 쓰이는 선수, 구상 밖 선수가 대상 (유망주 제외)
TX.saleCheck = function (S, d, tw) {
  const W = S.wc; if (!tw || S.car.status !== 'first' || !S.car.club || W.saleChk === tw.lbl) return; W.saleChk = tw.lbl;
  const role = (S.ss && S.ss.role) || S.lastRole || 'rotation', ag = S.p.age, gap = C.potEstimate ? C.potEstimate(S.p).est - C.ovrOf(S.p) : 0;
  if (ag <= 21 && gap >= 4) return; if (TX.lockedIn(S)) return;
  const c = S.w.clubs[S.car.club], bw = C.WC.baseWage ? C.WC.baseWage(S, c) : S.car.wage, wr = bw ? (S.car.wage || 0) / bw : 1;
  const r = (S.ss && S.ss.recent) || [], a = r.length ? r.reduce((x, y) => x + y, 0) / r.length : 6.9, ex = C.WC.expR ? C.WC.expR(S) : 7.1;
  const out = role === 'reserve' && ag >= 23, costly = ['rotation', 'backup', 'reserve'].includes(role) && wr >= 1.35 && a < ex + .2;
  if (!(out || costly) || R() > (out && costly ? .85 : .6)) return;
  W.sale = { k: tw.lbl, st: 'listed', d }; TX.talkQ(S, 'saleList', { why: costly ? '주급에 비해 출전 기회를 많이 줄 수 없다' : '내 구상에서 자리가 마땅치 않다' });
};
// v79.9: 주급만큼 활약하진 못하지만 지금 역할(로테이션·백업)로는 괜찮다 → 주급을 낮춘 재계약 제안 (시즌에 한 번)
TX.cutCheck = function (S, d) {
  const W = S.wc; if (S.car.status !== 'first' || !S.car.club || W.cutY === S.w.year || !C.NEG || !C.NEG.renewOffer) return;
  const role = (S.ss && S.ss.role) || 'rotation'; if (!['rotation', 'backup'].includes(role) || S.p.age >= 33) return;
  const r = (S.ss && S.ss.recent) || []; if (r.length < 5) return; const a = r.reduce((x, y) => x + y, 0) / r.length, ex = C.WC.expR ? C.WC.expR(S) : 7.1;
  const c = S.w.clubs[S.car.club], bw = C.WC.baseWage ? C.WC.baseWage(S, c) : 0, wr = bw ? (S.car.wage || 0) / bw : 1;
  if (wr < 1.3 || a < ex - .45 || a > ex + .3 || TX.yearsLeft(S) > 3 || TX.lockedIn(S)) return;
  if (T0(S).deals.some(o => o.type === 'renew' && !o.done && !o.dead)) return;
  if (W.sale && W.sale.st !== 'off' && d - (W.sale.d || 0) < 200) return; // 매각 명단에 올린 선수에게는 재계약을 내밀지 않는다
  W.cutY = S.w.year; if (R() > .55) return;
  const wage = Math.round(Math.max(bw * 1.05, (S.car.wage || 0) * .66) / 100) * 100;
  C.NEG.renewOffer(S, { wage, years: TX.yearsLeft(S) + 2, why: '주급을 낮추는 대신 계약을 늘리자는 제안 — 지금 역할에 맞춘 조건', src: 'cut', exp: 30 });
};
// v79.8: 재제의 — 거절당한 제의를 관심이 큰 구단이 다시 낸다 (한 거래에 최대 두 번)
TX.planRebid = function (S, o, d) {
  if (!o || o.type === 'loan' || o.type === 'renew' || o.free || o.pre || (o.rbN || 0) >= 2) return;
  // v79.9: 기준은 '제의한 구단이 나를 어떻게 쓸 계획인가' — 지금 구단에서 백업이어도 그 구단에서 주전·핵심이면 다시 온다
  const role = o.role || (TX.defTerms(S, o) || {}).role, pros = S.p.age <= 21 && C.potEstimate && C.potEstimate(S.p).est - C.ovrOf(S.p) >= 5;
  if (!(['key', 'starter'].includes(role) || pros)) return; // 그 구단에서도 로테이션·백업으로 쓸 선수라면 다시 오지 않는다
  const c = S.w.clubs[o.club], cur = S.w.clubs[S.car.club], v = TX.val(S);
  const hi = o.hot || (o.fee || 0) >= v * .9 || (c && cur && c.str >= cur.str + 2);
  if (!hi || R() > (o.hot ? .85 : .6)) return;
  o.rbD = d + 3 + Math.floor(R() * 6); o.exp = Math.max(o.exp || 0, o.rbD + 2);
};
TX.rebid = function (S, o) {
  const cs = o.cs, c = S.w.clubs[o.club]; o.rbD = 0; if (!cs || !c) return null;
  const cap = Math.round(Math.max(cs.max || 0, o.fee) * (1.08 + R() * .12) / 1e5) * 1e5, want = Math.round(Math.max(o.fee * (1.08 + R() * .1), (cs.ask || o.fee) * (.95 + R() * .12)) / 1e5) * 1e5, nb = Math.min(cap, want);
  if (nb <= o.fee) return null;
  o.rbN = (o.rbN || 0) + 1; o.fee = nb; cs.max = Math.max(cs.max || 0, cap); cs.st = 'talk'; cs.n = Math.max(0, (cs.n || 0) - 2); cs.bids.push(nb); o.acc = false; o.nx = today(S) + 1; o.exp = Math.max(o.exp || 0, today(S) + 14); o.rebid = 1;
  return `${cname(S, o.club)}이(가) 거절에도 물러서지 않고 다시 제의했습니다 — 이적료 ${C.fmtEUR(nb)} (이적센터)`;
};
// 여름 결정 화면처럼 기다릴 수 없을 때: 몇 차례를 한 번에
TX.clubSettle = function (S, o) { TX.initClub(S, o); let g = 0; while (o.cs.st === 'talk' && g++ < 4) TX.clubRound(S, o); maybeDefend(S, o); return o.cs.st; };
// 이적 요청서 · 언론 플레이 (구단이 거절했을 때, 거래마다 한 번씩)
TX.pressure = function (S, o, kind) {
  const cs = o.cs; if (!cs || cs.st !== 'no') return { no: 1, why: '지금은 쓸 수 없습니다.' };
  // v60: 방금 재계약해 놓고 이적을 요구하면 구단·감독·팬 모두 훨씬 크게 등을 돌린다 (명성도 깎인다)
  const LK = TX.lockedIn(S) ? 4 : 1, lkNote = LK > 1 ? ' — 재계약 직후라 배신으로 받아들여졌다' : '';
  if (LK > 1) { S.p.rep = Math.max(0, (S.p.rep || 0) - (kind === 'press' ? 4 : 2)); }
  if (kind === 'req') { if (cs.req) return { no: 1, why: '이미 이적 요청서를 냈습니다.' }; cs.req = 1; TX.talkQ(S, 'leaveTalk', { to: cname(S, o.club) });
    TX.ctV(S, -15 * LK, `${cname(S, o.club)} 이적을 원한다는 요청서를 냈다${lkNote}`); if (C.WC.mgrV) C.WC.mgrV(S, -.08 * LK); if (C.WC.fansV) C.WC.fansV(S, -.06 * LK);
    cs.ask = Math.round(cs.ask * rnd(.8, .9) / 1e5) * 1e5; cs.st = 'talk'; cs.n = Math.max(0, cs.n - 2); const r = TX.clubRound(S, o);
    return { ok: 1, res: r, why: r === 'ok' ? '구단이 요청을 받아들여 이적료에 합의했습니다.' : r === 'no' ? '구단이 요구액을 낮췄지만 상대 구단이 그 금액까지 올리지 않았습니다.' : '구단이 요구액을 낮췄습니다. 상대 구단의 답을 기다립니다.' }; }
  if (kind === 'press') { if (cs.press) return { no: 1, why: '이미 언론에 이야기했습니다.' }; cs.press = 1;
    TX.ctV(S, -25 * LK, `언론에 이적 의사를 밝혔다${lkNote}`); if (C.WC.fansV) C.WC.fansV(S, -.15 * LK); if (C.WC.mgrV) C.WC.mgrV(S, -.1 * LK);
    if (R() < .6 + (C.WC.agA ? C.WC.agA(S, 'med') * .05 : 0)) { cs.ask = Math.round(cs.ask * rnd(.7, .82) / 1e5) * 1e5; cs.st = 'talk'; cs.n = Math.max(0, cs.n - 2); const r = TX.clubRound(S, o);
      return { ok: 1, res: r, why: r === 'ok' ? '여론에 밀린 구단이 이적료에 합의했습니다.' : r === 'no' ? '구단이 요구액을 크게 낮췄지만 상대 구단이 그 금액까지 올리지 않았습니다.' : '구단이 물러섰습니다. 요구액을 크게 낮췄습니다.' }; }
    cs.ask = Math.round(cs.ask * 1.1 / 1e5) * 1e5; S.wc.rb = (S.wc.rb || 0) - 1.2;
    return { ok: 1, res: 'no', why: '구단이 오히려 버팁니다. "계약은 계약이다" — 요구액을 올렸고, 입지도 좁아졌습니다.' }; }
  return { no: 1 };
};
// 방어적 재계약: 큰 제의가 오면 구단이 먼저 조건을 올린 재계약을 내민다 (내 구단 > 요청 기록에 재계약 제안으로)
function maybeDefend(S, o) {
  if (o.defChk) return; o.defChk = 1;
  const role = (S.ss && S.ss.role) || S.lastRole; if (!['key', 'starter'].includes(role) || o.type === 'loan' || o.freeA) return;
  if (TX.ctOf(S) < 40 || (o.cs && o.cs.ask && o.fee < o.cs.ask * .8)) return;
  if (R() > .45 + (TX.ctOf(S) - 50) / 200) return;
  // v60: 방어용 재계약도 이적 센터의 재계약 제안으로 (최근에 재계약했으면 하지 않는다)
  if (!C.NEG || !C.NEG.renewOffer || T0(S).deals.some(x => x.type === 'renew' && !x.done && !x.dead)) return;
  const why = C.NEG.renewWhy(S, 'def'); if (!why) return;
  C.NEG.renewOffer(S, { def: 1, why: `${cname(S, o.club)}의 관심에 구단이 먼저 조건을 올렸다`, exp: 21 });
  note(S, `구단이 붙잡으려 조건을 올린 재계약을 제안했다`, 1);
  news(S, `${cname(S, S.car.club)}, ${S.p.name} 지키기 — 재계약 제안`, 'transfer');
}
TX.maybeDefend = maybeDefend;
// v57: 받은 소식함 (확인해야 넘어가는 알림 · 알림 센터에서 누르면 해당 화면으로)
TX.inbox = function (S, it) { if (!S.wc) return; const B = S.wc.inbox = S.wc.inbox || []; B.unshift(Object.assign({ id: (S.wc.inN = (S.wc.inN || 0) + 1), d: today(S), ack: 0 }, it)); if (B.length > 60) B.length = 60; };

// ---------- ② 개인 협상 (협상 테이블) ----------
// 항목: 역할 · 주급 · 계약 기간 · 계약금 · 성과 보너스 · 바이아웃 · 등번호 · 전담 키커 · 초상권 · 강등 시 이적 조항
TX.ITEMS = {
  sign: [[0, '없음'], [1, '주급 8주치'], [2, '주급 20주치']],
  bon: [[0, '없음'], [1, '보통'], [2, '높게']],
  bo: [[0, '없음'], [3, '높게 (가치의 2.5배)'], [2, '보통 (1.6배)'], [1, '낮게 (1.15배)']],
  kick: [[0, '요구 안 함'], [1, '페널티킥'], [2, '페널티킥·프리킥']],
  img: [[0, '구단 100%'], [15, '선수 15%'], [30, '선수 30%'], [50, '선수 50%']],
  rel: [[0, '없음'], [1, '강등되면 자유 이적']]
};
TX.BOM = { 1: 1.15, 2: 1.6, 3: 2.5 };
TX.negInit = function (S, o) {
  if (o.ng2) return o.ng2;
  const c = S.w.clubs[o.club], ng = C.WC.negInit(S, o); // 기존 상한(주급 여유) 재사용
  const head = (ng.max / Math.max(1, ng.w0) - 1) * 100, star = c && c.str >= 80;
  const locks = {};
  if (R() < .25) locks.num = 1; // 원하는 등번호는 이미 주인이 있다
  if (R() < (star ? .4 : .15)) locks.kick = 1; // 키커는 감독 권한
  if (star && R() < .35) locks.bo = 3; // 빅클럽: 바이아웃은 높게만
  const pat = clamp(3 + (C.WC.agA ? Math.round((C.WC.agA(S, 'neg') + C.WC.agA(S, 'rel')) / 2) : 0) + (R() < .4 ? 1 : 0), 3, 5);
  return (o.ng2 = { head: head + (star ? 0 : 3), pat, pat0: pat, locks, n: 0, hist: [] });
};
// 요구 비용(구단 입장, 주급 기준 %) — 높을수록 구단이 부담스러워한다
TX.cost = function (S, o, t) {
  const ng = TX.negInit(S, o), c = S.w.clubs[o.club], base = C.WC.negInit(S, o).w0, rs = C.WC.ROLES;
  const r0 = C.roleAt(S, c), up = rs.indexOf(t.role) - rs.indexOf(r0);
  let D = (t.wage / Math.max(1, base) - 1) * 100;
  D += up <= 0 ? 0 : up === 1 ? 8 : 26;
  if (S.p.age >= 30 && t.years >= 3) D += (t.years - 2) * 6; if (S.p.age <= 23 && t.years <= 2) D += 4;
  D += [0, 4, 10][t.sign || 0]; D += [-2, 0, 2.5][t.bon == null ? 1 : t.bon];
  D += { 0: 0, 3: 2, 2: 5, 1: 10 }[t.bo || 0];
  if (t.num) D += [7, 9, 10, 11].includes(+t.num) ? 3 : .5;
  if (t.kick) D += t.kick === 2 ? 5 : 3;
  D += { 0: 0, 15: 2, 30: 5, 50: 9 }[t.img || 0] * (c && c.str >= 80 ? 1.4 : 1);
  if (t.rel) D += c && c.str < 72 ? 3.5 : 1.5;
  return D;
};
// 조건 제시 → { ok } | { counter, why } | { gone, why }
TX.ask2 = function (S, o, t) {
  const ng = TX.negInit(S, o);
  for (const k in ng.locks) { if (k === 'bo' && (t.bo || 0) !== ng.locks.bo && (t.bo || 0) !== 0) return { no: 1, why: '바이아웃은 높게만 넣을 수 있다고 못 박았습니다.' }; if (k === 'num' && t.num) return { no: 1, why: '원하는 등번호는 이미 주인이 있다고 합니다.' }; if (k === 'kick' && t.kick) return { no: 1, why: '전담 키커는 감독 권한이라고 합니다.' }; }
  if (ng.pat <= 0) return { gone: 1, why: '구단이 더 이상 협상하지 않습니다.' };
  ng.n++;
  const D = TX.cost(S, o, t), P = ng.head + 2;
  ng.hist.push({ t: Object.assign({}, t), D });
  const p = sig((P - D) / 3.2);
  if (R() < p) { TX.applyTerms(S, o, t); o.negRes = 'deal'; return { ok: 1, why: '구단이 조건을 받아들였습니다.' }; }
  ng.pat -= D > P + 15 ? 2 : 1;
  if (ng.pat <= 0) { o.withdrawn = true; o.negRes = 'gone'; const ban = T0(S).ban; ban[o.club] = today(S) + Math.round(rnd(14, 28)); return { gone: 1, why: '요구가 너무 높다며 구단이 협상을 접었습니다. 한동안 이 구단과는 협상할 수 없습니다.' }; }
  // 수정안: 비싼 항목부터 덜어 내 상한에 맞춘다
  const cnt = Object.assign({}, t), base = C.WC.negInit(S, o).w0;
  const steps = [['img', 0], ['kick', 0], ['bo', 0], ['rel', 0], ['sign', 0], ['num', 0]];
  for (const [k, v] of steps) { if (TX.cost(S, o, cnt) <= P) break; if (cnt[k]) cnt[k] = v; }
  if (TX.cost(S, o, cnt) > P) { const rs = C.WC.ROLES, r0 = C.roleAt(S, S.w.clubs[o.club]); if (rs.indexOf(cnt.role) > rs.indexOf(r0) + 1) cnt.role = rs[rs.indexOf(r0) + 1]; }
  if (TX.cost(S, o, cnt) > P) { const over = TX.cost(S, o, cnt) - P; cnt.wage = Math.max(o.wage, Math.round(cnt.wage * (1 - over / 100) / 100) * 100); }
  if (S.p.age >= 30 && cnt.years > 2) cnt.years = 2;
  o.cnt2 = cnt;
  const why = [D - P > 12 ? '요구가 구단 생각과 차이가 큽니다' : '조금만 더 맞춰 보자고 합니다', cnt.wage < t.wage ? '주급' : '', cnt.role !== t.role ? '역할' : '', cnt.img !== t.img ? '초상권' : '', cnt.bo !== t.bo ? '바이아웃' : '', cnt.sign !== t.sign ? '계약금' : ''].filter(Boolean);
  return { counter: cnt, why: why[0] + (why.length > 1 ? ` (조정: ${why.slice(1).join('·')})` : '') };
};
TX.applyTerms = function (S, o, t) {
  const rs = C.WC.ROLES, up = rs.indexOf(t.role) > rs.indexOf(o.role);
  Object.assign(o, { wage: t.wage, years: t.years, role: up ? t.role : o.role, promise: up ? t.role : o.promise || null, neg: true, terms: Object.assign({}, t) });
  o.cnt2 = null;
};
TX.takeCounter = (S, o) => { if (o.cnt2) { TX.applyTerms(S, o, o.cnt2); o.negRes = 'deal'; } };
TX.defTerms = (S, o) => ({ role: o.role, wage: o.wage, years: o.years, sign: 0, bon: 1, bo: 0, num: 0, kick: 0, img: 0, rel: 0 });

// ---------- ③ 메디컬 + 입단할 때 조건 적용 ----------
TX.medical = function (S, o) {
  const inj = S.ss && S.ss.inj > 0, prone = (S.p.hid && S.p.hid.inj) || 1;
  if (inj && R() < .5) return { fail: 1, why: '메디컬 테스트에서 현재 부상이 문제가 됐습니다. 이적이 무산됐습니다.' };
  if (inj) { o.wage = Math.round(o.wage * .82 / 100) * 100; if (o.terms) { o.terms.wage = o.wage; o.terms.bon = 2; } return { ok: 1, re: 1, why: '부상 위험 때문에 출전 수당 위주 계약(주급 −18%, 성과 보너스 높게)으로 바꿔 합의했습니다.' }; }
  if (prone > 1.4 && R() < .06) return { fail: 1, why: '메디컬 테스트에서 부상 이력이 문제가 됐습니다. 이적이 무산됐습니다.' };
  return { ok: 1 };
};
// 입단 조건 (계약금·바이아웃·등번호·키커·초상권·보너스·강등 조항)
TX.onJoin = function (S, o) {
  const t = o.terms || {}, car = S.car; car.bo = null; car.kick = 0; car.img = 0; car.bon = 0; car.relC = 0;
  if (t.sign) { const f = (o.wage || 0) * (t.sign === 2 ? 20 : 8); S.p.money = (S.p.money || 0) + f; note(S, `계약금 ${Math.round(f / 1e4) / 100}백만 받음`, 0); }
  if (t.bo) car.bo = Math.round(TX.val(S) * (TX.BOM[t.bo] || 1.6) / 1e5) * 1e5;
  else if (S.w.clubs[o.club] && (S.w.lg[S.w.clubs[o.club].lg] || {}).nation === 'ESP') car.bo = Math.round(TX.val(S) * 3 / 1e5) * 1e5; // 스페인은 바이아웃 의무
  if (t.num) S.p.num = +t.num;
  car.kick = t.kick || 0; car.img = t.img || 0; car.bon = t.bon == null ? 1 : t.bon; car.relC = t.rel ? 1 : 0; car.relLg = (S.w.clubs[o.club] || {}).lg || null;
  TX.ctJoin(S, o.club, o.role, o.fee || 0);
};
// 시즌 끝: 성과 보너스·초상권 수입
TX.seasonPay = function (S) {
  const car = S.car, ss = S.ss; if (!ss) return 0; const t = C.totalAgg ? C.totalAgg(ss.matches.filter(m => !['nt', 'ntY', 'youth'].includes(m.comp))) : null; if (!t) return 0;
  const wk = car.wage || 0, k = [0, .35, .8][car.bon || 0];
  const apps = ss.matches.filter(m => m.played && !['nt', 'ntY', 'youth'].includes(m.comp)).length, bonus = Math.round(wk * k * (apps * .12 + (t.goals || 0) * .5 + (t.assists || 0) * .3));
  const img = car.img ? Math.round((S.p.rep || 30) * (S.p.rep || 30) * 220 * car.img / 100) : 0;
  if (bonus + img > 0) { S.p.money = (S.p.money || 0) + bonus + img; note(S, `성과 보너스·초상권 수입 ${Math.round((bonus + img) / 1e4) / 100}백만`, 0); }
  return bonus + img;
};

// ---------- 시즌 중 이적시장 (날마다) ----------
// 제의가 하루하루 들어오고, 구단 간 협상이 며칠에 걸쳐 오간다. 마감일이 지나면 끝나지 않은 거래는 사라진다
// v57: 이번 이적시장에 이미 옮겼으면 (구단이 임대를 추진하는 경우 말고는) 새 제의를 받지 않는다
TX.movedIn = (S, d) => { const m = S.wc && S.wc.moved; if (!m || !C.txWindowAt) return false; d = d == null ? today(S) : d; const a = C.txWindowAt(d), b = C.txWindowAt(m.d); return !!(a && b && a.lbl === b.lbl); };
TX.day = function (S, d) {
  if (!S || !S.wc || !S.ss || S.car.status === 'youth' || S.retired) return [];
  const tw = C.txWindowAt ? C.txWindowAt(d) : null, X = T0(S), out = [];
  const pre = TX.preOK(S, d);
  if (C.NEG) out.push(...C.NEG.step(S, d)); // v57: 메디컬·등록 일정
  if (C.NEG && C.NEG.spring) out.push(...C.NEG.spring(S, d)); // v58: 계약 마지막 해 봄의 재계약 의사
  if (S.car.relOpen && tw && tw.kind === 'winter') S.car.relOpen = null;
  try { TX.saleCheck(S, d, tw); TX.cutCheck(S, d); } catch (e) { console.error(e); }
  // v60: 이적한 뒤 예전 구단의 재계약 제안은 무효
  for (const o of X.deals) if (o.type === 'renew' && !o.done && !o.dead && (o.club !== S.car.club || S.car.status !== 'first')) { o.dead = 1; o.why = '이제 그 구단 소속이 아니다'; }
  for (const o of X.deals) if (o.type === 'renew' && !o.done && !o.dead && o.exp && d > o.exp) { o.dead = 1; o.why = '재계약 제안 기한이 지났다'; }
  if (!tw && !pre) { for (const o of X.deals) if (!o.done && !o.dead && !o.pre && !o.stg && o.type !== 'renew' && !(o.at && o.at > d)) { o.dead = 1; o.why = '이적시장이 닫혔다'; } return out; }
  // 진행: 구단 간 협상은 1~3일마다 한 차례
  // v58: 도착 예정 제의 (이적시장 결정 화면 대신 날짜를 두고 하나씩 도착)
  for (const o of X.deals) if (o.at && !o.done && !o.dead && d >= o.at) { o.at = 0; o.d0 = d; o.exp = d + 21; out.push(o.type === 'loan' ? `${cname(S, o.club)}에서 임대 제의가 왔습니다` : `${cname(S, o.club)}에서 이적 제의가 왔습니다 (이적센터)`); }
  for (const o of X.deals) { if (o.done || o.dead || o.at || o.type === 'renew') continue;
    if (o.cs && o.cs.st === 'talk' && d >= (o.nx || 0)) { const r = TX.clubRound(S, o); o.nx = d + 1 + Math.floor(R() * 3); maybeDefend(S, o);
      if (r === 'ok') out.push(`${cname(S, o.club)}와 내 구단이 이적료에 합의했습니다 — 개인 협상을 할 수 있습니다`); else if (r === 'no') { out.push(`내 구단이 ${cname(S, o.club)}의 제의를 거절했습니다`); TX.planRebid(S, o, d); } }
    // v79.8: 관심이 큰 구단은 거절당해도 며칠 뒤 더 높은 금액으로 다시 제의한다 (유망주·주전·핵심 선수일 때만)
    if (o.rbD && d >= o.rbD && o.cs && o.cs.st === 'no' && !o.stg) { const t2 = TX.rebid(S, o); if (t2) out.push(t2); }
    if (o.stg) continue;
    if (tw && d >= tw.d1 && !o.pre) { o.dead = 1; o.why = '이적시장 마감'; }
    if (o.exp && d > o.exp && !o.done) { o.dead = 1; o.why = '답이 없어 제의가 사라졌다'; } }
  // v60: 거절·결렬된 구단은 한동안 다시 오지 않는다 (같은 구단이 해마다 오는 문제)
  X.cool = X.cool || {}; for (const o of X.deals) if (o.dead && !o.coolSet && o.club) { o.coolSet = 1; const k = o.why === '내가 거절' ? 330 : o.cs && o.cs.st === 'no' ? 240 : /결렬/.test(o.why || '') ? 300 : 150; X.cool[o.club] = Math.max(X.cool[o.club] || 0, d + k); }
  if (TX.movedIn(S, d)) { for (const o of X.deals) if (!o.done && !o.dead && o.type !== 'loan' && o.type !== 'renew') { o.dead = 1; o.why = '이번 이적시장에 이미 이적했다'; } return out; }
  // 하이재킹: 개인 협상 중 다른 구단이 끼어든다
  for (const o of X.deals) if (!o.done && !o.dead && o.type !== 'renew' && o.cs && o.cs.st === 'ok' && !o.neg && !o.hj && !o.hijack && R() < .015) { o.hj = 1; const c0 = S.w.clubs[o.club]; const cand = Object.values(S.w.clubs).filter(c => c.lg && c.id !== o.club && c.id !== S.car.club && c0 && Math.abs(c.str - c0.str) < 3 && !X.deals.some(x => x.club === c.id && !x.dead)); if (cand.length) { const wt = z => TX.geo(S, z, 'transfer'); let tot = 0; for (const z of cand) tot += wt(z); let q = R() * tot, c = cand[0]; for (const z of cand) { q -= wt(z); if (q <= 0) { c = z; break; } } /* v71: 가로채기도 같은 지리 가중치 */ const nd = mk(S, c.id, { fee: o.fee, hijack: o.club }); if (nd) { nd.wage = Math.round(o.wage * rnd(1.02, 1.12) / 100) * 100; out.push(`${c.name}이(가) ${cname(S, o.club)}의 거래를 가로채려 비슷한 조건으로 제의했습니다`); } } }
  // 새 제의
  const live = X.deals.filter(o => !o.done && !o.dead && o.type !== 'renew').length; if (live >= 6) return out;
  const r = (S.ss.recent || []), rt = r.length ? r.reduce((a, b) => a + b, 0) / r.length : 7.0, ag = C.WC.agA ? C.WC.agA(S, 'net') : 0;
  const days = tw ? Math.max(10, tw.d1 - tw.d0) : 180;
  const hasAg = C.WC.agOf && C.WC.agOf(S) ? 1 : 0; // v58: 에이전트가 있으면 제의가 더 자주 (에이전트 능력 '인맥'만큼 더)
  let lam = (tw ? (tw.kind === 'winter' ? .9 : 2.2) : .8) * (1 + clamp((rt - 7.1) * .9, -.6, 1.4)) * (1 + hasAg * .35 + ag * .12) * (S.p.age >= 31 ? .6 : 1) * (S.flags.transferReq ? 1.6 : 1) * (TX.onSale(S) ? (S.wc.sale.st === 'acc' ? 2.4 : 1.6) : 1);
  if (pre && !tw) lam = 1.2 * (1 + clamp((rt - 7.1) * .9, -.6, 1.4));
  const IV = TX.invest(S); if (IV.gap > 4) lam *= 1 + Math.min(1.1, (IV.gap - 4) * .09); // v71: 잠재력 높은 유망주는 문의가 더 잦다
  const late = tw && d >= tw.d1 - 4; if (late) lam *= 2.4; // 마감일 효과: 막판까지 기다리던 구단이 들어온다
  // v71: 임대 제의 (23세 이하 · 지금 구단이 임대를 허락하는 역할) — 이적시장마다 2~4건 정도
  if (tw && S.p.age <= 23 && !X.deals.some(o => o.type === 'loan' && !o.dead && !o.done && o.d0 === d)) { const lk = TX.loanOK(S);
    if (lk.ok) { const rl = (S.ss && S.ss.role) || 'reserve', lw = (tw.kind === 'winter' ? 1.6 : 3) * ({ reserve: 1.3, backup: 1.1, rotation: .6 }[rl] || .35) * (S.p.age <= 20 ? 1.2 : 1) * (S.flags.loanReq ? 1.6 : 1);
      const nL = X.deals.filter(o => o.type === 'loan' && !o.dead && !o.done).length;
      if (nL < 4 && R() < lw / days) { const c = TX.pickLoan(S, new Set(X.deals.filter(o => !o.dead).map(o => o.club))); const o = c ? TX.loanOffer(S, c) : null; if (o) out.push(`${c.name}(${(S.w.lg[c.lg] || {}).name || ''})에서 임대 제의가 왔습니다`); } } }
  if (R() < lam / days && !(C.NEG && C.NEG.regLeft && C.NEG.regLeft(S) <= 0 && !pre)) { const o = pre && (!tw || R() < .5) ? mkPre(S) : mkOffer(S, late); if (o) out.push(o.bo ? `${cname(S, o.club)}이(가) 바이아웃 금액을 지불하겠다고 제의했습니다` : o.pre ? `${cname(S, o.club)}이(가) 사전 계약(자유 이적)을 제안했습니다` : (o.late ? `마감 직전 — ${cname(S, o.club)}에서 이적 제의가 왔습니다` : `${cname(S, o.club)}에서 이적 제의가 왔습니다`)); }
  // 바이아웃: 활약이 좋고 바이아웃이 가치에 가까우면 빅클럽이 그대로 지불하기도
  if (tw && S.car.bo && rt >= 7.5 && TX.val(S) >= S.car.bo * .75 && !X.deals.some(o => o.bo && !o.dead) && R() < .02) { const big = Object.values(S.w.clubs).filter(c => c.lg && c.id !== S.car.club && c.str >= (S.w.clubs[S.car.club] || { str: 70 }).str + 3).sort((a, b) => b.str - a.str).slice(0, 8); if (big.length) { const c = big[Math.floor(R() * big.length)]; const o = mk(S, c.id, { fee: S.car.bo, bo: 1 }); if (o) out.push(`${c.name}이(가) 바이아웃 ${Math.round(S.car.bo / 1e5) / 10}백만을 지불하겠다고 제의했습니다`); } }
  return out;
};
function mk(S, cid, x) {
  const X = T0(S), c = S.w.clubs[cid]; if (!c || cid === S.car.club) return null; if ((X.ban[cid] || -1) > today(S)) return null;
  C.materialize(S.w, c);
  // v60: 이적료는 구단 자금 안에서, 주급은 지금 받는 주급을 기준으로 (구단 급여 수준을 크게 넘으면 못 맞춘다)
  const nat = (S.w.lg[c.lg] || {}).nation || c.nat, v0 = TX.val(S), af = TX.afford(S, c);
  if (!x.pre && !x.bo && !x.loan && af < v0 * .55) return null; // v60: 자금이 없는 구단은 제의하지 못한다
  if (C.RL && C.RL.quota && !x.back) { const q = C.RL.quota(S, c); if (q && q.full && R() < .65) return null; } // v82: 외국인 쿼터가 찬 구단은 대개 제의하지 못한다
  const pv = TX.pv(S), wf = C.wageFor(c, Math.max(C.ovrOf(S.p), pv), nat), cw = S.car.status === 'first' || S.car.status === 'loan' ? S.car.wage || 0 : 0;
  const ag = S.p.age, cwk = ag >= 33 ? rnd(.6, .9) : ag >= 31 ? rnd(.75, 1.02) : rnd(1.02, 1.3), NG = C.NEG, PK = NG && NG.payClass ? NG.PAYP[NG.payClass(S.w, c)] : null;
  // v82: 기본급은 리그 급여 구조대로(변방·하부 리그는 기본급이 낮고 수당이 큼, 외국인 선수는 기본급을 조금 더) · 구단 주급 한도(팀 최고 주급 기준)를 넘지 못한다 — 지금 받는 주급이 높아도 작은 구단은 맞춰 주지 못한다
  const bs = PK ? Math.min(1, PK.base + (NG.foreign(S, c) && PK.base < 1 ? .08 : 0)) : 1, cap = NG && NG.wageCap ? NG.wageCap(S, c, Math.max(C.ovrOf(S.p), pv)) : wf * 2;
  let wg = Math.max(wf * bs * rnd(.86, 1.18), Math.min(cw * cwk, cap)); if (wg > cap) wg = cap * rnd(.92, 1);
  const twk = C.txWindowAt ? C.txWindowAt(today(S)) : null, wint = twk && twk.kind === 'winter'; // v60: 겨울엔 즉시 전력감에 웃돈
  const o = { type: 'transfer', club: cid, fee: x.fee != null ? (x.bo ? x.fee : Math.round(Math.min(x.fee, Math.max(af, v0 * .55)) / 1e5) * 1e5) : Math.round(Math.min(af, v0 * rnd(.78, 1.08) * (wint ? rnd(1, 1.12) : 1)) / 1e5) * 1e5, wage: Math.round(wg / 100) * 100, years: S.p.age >= 32 ? 1 : S.p.age >= 29 ? 2 : PK === (NG && NG.PAYP.low) ? 1 + Math.floor(R() * 2) : PK === (NG && NG.PAYP.peri) ? 2 + Math.floor(R() * 2) : 2 + Math.floor(R() * 3), /* v82: 하부 리그는 짧은 계약 */ role: C.roleAt(S, c), d0: today(S), id: 'x' + (X.n = (X.n || 0) + 1) };
  if (x.pre) { o.pre = 1; o.free = true; o.fee = 0; }
  if (x.hijack) o.hijack = x.hijack; if (x.src) o.src = x.src;
  o.rival = C.rivalOf && S.car.club ? C.rivalOf(S.car.club, cid) : 0;
  o.exp = today(S) + 21;
  TX.initClub(S, o); X.deals.unshift(o); if (X.deals.length > 24) X.deals.length = 24;
  if (C.WCL && C.WCL.of) { const L = C.WCL.of(S); if (L && L.int) { const e = L.int.find(z => z.c === cid); if (e) e.lv = Math.max(e.lv, 3); } }
  return o;
}
TX.mk = mk;
function pickClub(S, late) {
  // 관심 구단(에이전트 탭의 관심 단계)이 먼저, 그다음 수준이 비슷한 구단
  const L = C.WCL && C.WCL.of ? C.WCL.of(S) : null, X = T0(S), have = new Set(X.deals.filter(o => !o.dead).map(o => o.club));
  const v0 = TX.val(S), ok = c => c && TX.afford(S, c) >= v0 * .55 && !((X.ban[c.id] || -1) > today(S)) && !(X.cool && X.cool[c.id] > today(S));
  const ints = ((L && L.int) || []).filter(z => z.lv >= 2 && !have.has(z.c) && ok(S.w.clubs[z.c]) && z.c !== S.car.club);
  if (ints.length && R() < .7) return ints.sort((a, b) => b.lv - a.lv)[0].c;
  // 수준이 비슷하거나 조금 위인 구단 (같은 나라 리그·자국 리그 가중)
  const pv = TX.pv(S) + (S.p.age <= 23 ? 1.5 : 0) + (late ? 2.5 : 0), my = S.w.clubs[S.car.club], myN = my && S.w.lg[my.lg] ? S.w.lg[my.lg].nation : null; // v60: 활약·수상·명성을 반영한 평가
  // v71: 젊고 잠재력이 높으면 절반쯤은 '투자형' — 지금 수준보다 위 구단이 키우려고 산다
  const IV = TX.invest(S), inv = IV.gap >= 6 && R() < .5, tg = inv ? Math.max(pv, IV.tgt) : pv;
  const cand = Object.values(S.w.clubs).filter(c => c.lg && c.id !== S.car.club && !have.has(c.id) && S.w.lg[c.lg] && (S.w.lg[c.lg].tier <= 2 || (S.w.lg[c.lg].nation === myN && S.w.lg[c.lg].tier <= 3)) && Math.abs(c.str - tg) < (inv ? 7 : 6) && ok(c));
  if (!cand.length) return null;
  const wt = c => Math.exp(-Math.pow(c.str - tg - 1, 2) / 18) * TX.geo(S, c, 'transfer') * (inv && (S.w.lg[c.lg].tier || 1) === 1 ? 1.6 : 1);
  let tot = 0; for (const c of cand) tot += wt(c); let x = R() * tot; for (const c of cand) { x -= wt(c); if (x <= 0) return c.id; } return cand[0].id;
}
function mkOffer(S, late) { const cid = pickClub(S, late); const o = cid ? mk(S, cid, {}) : null; if (o && late) o.late = 1; return o; }
function mkPre(S) { const cid = pickClub(S); return cid ? mk(S, cid, { pre: 1 }) : null; }
// 내가 먼저 제의 (이적시장 중 언제든, 이적시장마다 3번)
TX.directLeft = S => { const tw = C.txWindowAt ? C.txWindowAt(today(S)) : null, k = tw ? tw.lbl : 'pre' + S.w.year; if (S.wc.sale && tw && S.wc.sale.k === tw.lbl && S.wc.sale.st === 'acc') return 99; return 3 - ((S.wc.dir2 || {})[k] || 0); }; // v79.9: 매각을 받아들이면 이번 창은 제한 없음
// v59: 임대 역제의 — 지금 구단의 허락이 먼저 (전력 외·성장 목적), 그다음 임대 구단의 관심
TX.loanOK = function (S) { const car = S.car, c = S.w.clubs[car.club], r = S.ss && S.ss.club === car.club && S.ss.role && S.ss.role !== 'youth' ? S.ss.role : c ? C.roleAt(S, c) : 'reserve';
  if (car.status === 'youth') return { no: 1, why: '유스 선수는 1군 계약 후에 임대를 갈 수 있습니다.' };
  if (['reserve', 'backup'].includes(r) || (r === 'rotation' && S.p.age <= 23) || S.p.age <= 20) return { ok: 1 };
  if (r === 'rotation' && TX.ctOf(S) >= 55) return { ok: 1 };
  return { no: 1, why: `${cname(S, car.club)}이(가) ${C.ROLELABEL[r]}인 나를 임대 보낼 생각이 없다고 합니다.` }; };
TX.direct = function (S, cid, type) {
  if (type === 'loan') return TX.directLoan(S, cid);
  const tw = C.txWindowAt ? C.txWindowAt(today(S)) : null; if (!tw && !TX.preOK(S)) return { no: 1, why: '이적시장이 닫혀 있습니다.' };
  if (TX.movedIn(S)) return { no: 1, why: '이번 이적시장에 이미 이적했습니다. 다음 이적시장부터 제의할 수 있습니다.' };
  if (TX.directLeft(S) <= 0) return { no: 1, why: '이번 이적시장에서는 더 이상 직접 제의를 보낼 수 없습니다.' };
  const X = T0(S); if (X.deals.some(o => o.club === cid && !o.dead && !o.done)) return { no: 1, why: '이미 이 구단과 거래가 진행 중입니다.' };
  if ((X.ban[cid] || -1) > today(S)) return { no: 1, why: '이 구단은 당분간 협상을 원하지 않습니다.' };
  const k = tw ? tw.lbl : 'pre' + S.w.year; S.wc.dir2 = S.wc.dir2 || {}; S.wc.dir2[k] = (S.wc.dir2[k] || 0) + 1;
  const c = S.w.clubs[cid]; if (!c) return { no: 1 };
  if (!(!tw && TX.preOK(S)) && TX.afford(S, c) < TX.val(S) * .55) { S.wc.dir2[k]--; // v73: 사전 계약(보스만)은 이적료가 없으니 자금 검사 없음
  return { no: 1, why: `${c.name}은(는) 지금 자금 사정상 이 이적료를 감당할 수 없다고 합니다.` }; } // v60
  const pv = TX.pv(S), d = pv - c.str, r0 = C.roleAt(S, c);
  let p = d < -9 ? .02 : d < -5 ? .15 : d < -1 ? .42 : d < 6 ? .68 : .5;
  p += { key: .15, starter: .1, rotation: 0, backup: -.12, reserve: -.3 }[r0] || 0; if (S.p.age >= 32) p -= .15; p += C.WC.agA ? .035 * C.WC.agA(S, 'net') : 0;
  { const LK = TX.lockedIn(S) ? 4 : 1; if (C.WC.mgrV) C.WC.mgrV(S, -.03 * LK); TX.ctV(S, -2 * LK, LK > 1 ? '재계약 직후 다른 구단에 직접 제의했다' : undefined); if (LK > 1 && C.WC.fansV) C.WC.fansV(S, -.05); } // 지금 구단도 소식을 듣는다 (v60: 재계약 직후면 4배)
  if (R() >= clamp(p, .01, .9)) return { no: 1, why: d < -5 ? '지금 수준으로는 전력 구상에 없다고 합니다' : r0 === 'reserve' ? '그 자리에는 이미 선수가 많다고 합니다' : '지금은 영입 계획이 없다고 합니다' };
  const o = mk(S, cid, { pre: !tw && TX.preOK(S) ? 1 : 0, src: 'direct' }); return o ? { ok: 1, o } : { no: 1 };
};
TX.directLoan = function (S, cid) {
  const tw = C.txWindowAt ? C.txWindowAt(today(S)) : null; if (!tw) return { no: 1, why: '임대는 이적시장 기간에만 갈 수 있습니다.' };
  if (TX.movedIn(S)) return { no: 1, why: '이번 이적시장에 이미 팀을 옮겼습니다.' };
  if (TX.directLeft(S) <= 0) return { no: 1, why: '이번 이적시장에서는 더 이상 직접 제의를 보낼 수 없습니다.' };
  if (C.NEG && C.NEG.regLeft && C.NEG.regLeft(S) <= 0) return { no: 1, why: '이번 시즌에는 더 이상 다른 구단에 등록할 수 없습니다 (한 시즌 최대 3개 구단).' };
  const X = T0(S); if (X.deals.some(o => o.club === cid && !o.dead && !o.done)) return { no: 1, why: '이미 이 구단과 거래가 진행 중입니다.' };
  const ok = TX.loanOK(S); if (!ok.ok) return ok;
  const k = tw.lbl; S.wc.dir2 = S.wc.dir2 || {}; S.wc.dir2[k] = (S.wc.dir2[k] || 0) + 1;
  const c = S.w.clubs[cid]; if (!c) return { no: 1 };
  const d = C.ovrOf(S.p) - c.str, r0 = C.roleAt(S, c);
  let p = d > 3 ? .8 : d > -1 ? .6 : d > -5 ? .32 : .08; p += { key: .1, starter: .1, rotation: 0, backup: -.15, reserve: -.35 }[r0] || 0; p += C.WC.agA ? .04 * C.WC.agA(S, 'net') : 0;
  if (R() >= clamp(p, .02, .92)) return { no: 1, why: d < -5 ? '임대로도 쓸 자리가 없다고 합니다' : '지금은 임대 영입 계획이 없다고 합니다' };
  const o = mk(S, cid, { src: 'direct' }); if (!o) return { no: 1 };
  Object.assign(o, { type: 'loan', fee: 0, wage: S.car.wage, years: 1, acc: true, cs: { st: 'ok', bids: [], loanFee: Math.round(TX.val(S) * (S.p.age <= 21 ? .02 : .05) / 1e4) * 1e4 } });
  return { ok: 1, o };
};
// 거래 완료: 시즌 중이면 바로 이적, 사전 계약이면 계약이 끝나는 여름에
TX.finish = function (S, o) {
  if (!o || o.done || o.dead) return { no: 1 };
  if (!(o.cs && o.cs.st === 'ok')) return { no: 1, why: '구단 간 이적료 합의가 아직입니다.' };
  if (!o.neg) TX.applyTerms(S, o, TX.defTerms(S, o));
  const md = TX.medical(S, o); if (md.fail) { o.dead = 1; o.why = md.why; return { no: 1, why: md.why }; }
  if (o.pre) { o.done = 1; S.wc.pre = Object.assign({}, o, { acc: true, freeA: 1 }); note(S, `${cname(S, o.club)}와 사전 계약 — 계약이 끝나는 여름에 자유 이적`, 0); news(S, `${S.p.name}, ${cname(S, o.club)}와 사전 계약 합의`); return { ok: 1, pre: 1, why: md.why }; }
  o.done = 1;
  // 다른 거래는 정리
  for (const x of T0(S).deals) if (x !== o && !x.done && !x.dead) { x.dead = 1; x.why = '다른 구단으로 이적'; }
  GM.midMove(S, o);
  return { ok: 1, why: md.why };
};
// 시즌 중 이적: 겨울 이적과 같은 처리 (그 시즌 남은 경기는 새 구단에서)
// v57: 내 리그 시즌이 이미 끝난 여름(6~7월)에 확정된 이적 — 끝난 시즌 기록(구단·순위·수상)은 그대로 두고, 다음 시즌부터 새 구단
TX.seasonOver = S => !!(S.ss && S.ss.lgDone);
GM.sumMove = function (S, o) {
  const w = S.w, car = S.car, prevClub = car.club;
  const leave = C.WC && C.WC._leave; if (leave) leave(S, o);
  if (o.type === 'loan') { car.parent = car.status === 'loan' ? car.parent : car.club; car.status = 'loan'; car.loanUntil = w.year + 1; }
  else { car.parent = null; car.status = 'first'; car.contract = w.year + o.years; car.wage = o.wage; S.feeLog = (S.feeLog || []).concat({ y: w.year + 1, from: prevClub, to: o.club, fee: o.fee }); }
  C.materialize(w, w.clubs[o.club]);
  car.club = o.club; car.years = 0; car.joined = w.year + 1; car.trust = { key: 62, starter: 56, rotation: 50, backup: 45, reserve: 42 }[o.role] || 50;
  car.prom = ['key', 'starter', 'rotation'].includes(o.role) ? { club: o.club, role: o.role, n: 0, y: w.year + 1 } : null;
  S.clubsJoined.push({ club: o.club, y: w.year + 1, type: o.type, fee: o.fee || 0, sum: 1, d: today(S) });
  if (o.type !== 'loan') TX.onJoin(S, o);
  if (C.WC && C.WC._afterMove) C.WC._afterMove(S, o);
  S.wc.moved = { d: today(S), club: o.club, y: w.year, type: o.type };
  if (C.cardIssue) C.cardIssue(S, o);
  news(S, o.type === 'loan' ? `${S.p.name}, ${cname(S, o.club)} 임대 이적 (다음 시즌부터)` : `${S.p.name}, ${cname(S, o.club)} 이적 확정${o.fee ? ` (이적료 ${C.fmtEUR ? C.fmtEUR(o.fee) : o.fee})` : ''} · 다음 시즌부터 합류`);
};
GM.midMove = function (S, o) {
  if (TX.seasonOver(S)) return GM.sumMove(S, o);
  const w = S.w, car = S.car, ss = S.ss, prevClub = car.club;
  if (ss) (ss.mv = ss.mv || []).push({ club: prevClub, to: o.club, lgId: ss.lgId, type: o.type, d: today(S) });
  const leave = C.WC && C.WC._leave; if (leave) leave(S, o);
  if (o.type === 'loan') { car.parent = car.status === 'loan' ? car.parent : car.club; car.status = 'loan'; car.loanUntil = w.year; }
  else { car.parent = null; car.status = 'first'; car.contract = w.year + o.years - 1; car.wage = o.wage; S.feeLog = (S.feeLog || []).concat({ y: w.year, from: car.club, to: o.club, fee: o.fee }); }
  C.materialize(w, w.clubs[o.club]);
  car.club = o.club; car.years = 0; car.joined = w.year; car.trust = { key: 62, starter: 56, rotation: 50, backup: 45, reserve: 42 }[o.role] || 50;
  { const RK = ['reserve', 'backup', 'rotation', 'starter', 'key'], pr = RK.indexOf(o.promise) > RK.indexOf(o.role) ? o.promise : o.role; car.prom = ['key', 'starter', 'rotation'].includes(pr) ? { club: o.club, role: pr, n: 0, y: w.year } : null; } // v81.3: 협상에서 약속받은 역할이 더 높으면 그 역할
  ss.xs = null; ss.cu = 0; ss.keep = 0; ss.chance = 0;
  S.clubsJoined.push({ club: o.club, y: w.year, type: o.type, fee: o.fee || 0, winter: true, d: today(S) });
  const lg = C.leagueOf(S);
  ss.club = o.club; ss.lgId = lg ? lg.id : null; ss.tables = ss.tables || {}; if (lg && w.cal.lg[lg.id]) ss.tables[lg.id] = w.cal.lg[lg.id].tb;
  ss.alive = {}; ss.noCont = true; ss.noCup = true; ss.lgDone = null;
  ss.winter = { from: prevClub, to: o.club, type: o.type };
  if (o.type !== 'loan') TX.onJoin(S, o);
  if (C.WC && C.WC._afterMove) C.WC._afterMove(S, o);
  C.updateRole(S, true);
  S.wc.moved = { d: today(S), club: o.club, y: w.year, type: o.type };
  if (C.cardIssue) C.cardIssue(S, o);
  news(S, o.type === 'loan' ? `${S.p.name}, ${cname(S, o.club)} 임대 이적` : `${S.p.name}, ${cname(S, o.club)} 이적 확정${o.fee ? ` (이적료 ${Math.round(o.fee / 1e5) / 10}백만)` : ''}`);
};
// 여름 결정 화면(S.offers)의 제의도 같은 규칙으로: 구단 간 협상을 바로 몇 차례 진행해 수락 여부를 정한다
TX.markAll = function (S, list) { for (const o of list || []) { if (o.cs) continue; o.rival = C.rivalOf && S.car.club ? C.rivalOf(S.car.club, o.club) : 0; TX.clubSettle(S, o); } return list; };
// 여름 결정 화면이 열릴 때: 사전 계약·진행 중이던 거래를 제의 목록으로
TX.toWindow = function (S) {
  const X = T0(S), add = [];
  if (S.wc.pre) { const p = S.wc.pre; S.wc.pre = null; add.push(p.keepFee ? Object.assign(p, { withdrawn: false, acc: true, agreed: 1 }) : Object.assign(p, { withdrawn: false, acc: true, freeA: 1, free: true, fee: 0, agreed: 1 })); }
  // v60: 진행 중인 거래(메디컬·발표 일정, 개인 협상 중)는 시즌이 바뀌어도 그대로 이어 간다 — 예전에는 여기서 끝내고 새 제의로 다시 만들어 일정이 사라졌다
  if (add.length) S.offers = add.concat((S.offers || []).filter(o => !add.some(a => a.club === o.club)));
  X.deals = X.deals.filter(o => !o.done && !o.dead);
  // v80.1: 계약 만료·방출·무소속으로 결정 화면이 뜨는 여름 — 이적센터에서 진행 중이던 거래(구단 협상·개인 협상·메디컬)를 결정 화면 제의로 옮긴다.
  // 예전에는 거래가 이적센터에만 남아 결정 화면엔 '무소속 1년'만 보였고, 1년 뒤에도 옛 메디컬 일정과 제의가 그대로 남았다
  const st = S.stance || {}, must = !S.car.club || S.car.status === 'free' || !!st.release || (!!st.expired && !st.renew);
  if (must) {
    const keep = [];
    for (const o of X.deals) {
      if (o.type === 'renew' || o.type === 'loan' || o.at) { if (o.type !== 'renew') { o.dead = 1; o.why = '계약 만료로 결정 화면에서 정리'; } continue; }
      if ((S.offers || []).some(x => x.club === o.club && !x.withdrawn)) { o.dead = 1; o.why = '결정 화면 제의로 옮김'; continue; }
      const agreed = !!o.stg || o.negRes === 'deal';
      const t = o.terms || {};
      const x = Object.assign({}, o, { type: 'transfer', fee: 0, free: true, freeA: 1, acc: true, withdrawn: false, agreed: agreed ? 1 : 0, wage: t.wage || o.wage, years: t.years || o.years, role: t.role || o.role, fromTx: 1, cs: { st: 'ok', bids: [] } });
      delete x.stg; delete x.medD; delete x.regD; delete x.dead; delete x.done; delete x.at;
      S.offers = (S.offers || []).concat(x); o.dead = 1; o.why = '계약 만료 — 자유 계약 제의로 옮김'; keep.push(x);
    }
    X.deals = X.deals.filter(o => !o.dead || o.type === 'renew');
    // 제의가 거의 없으면 수준에 맞는 구단 몇 곳이 자유 계약을 제의한다 (무소속 선수는 이적료가 없어 데려가기 쉽다)
    const live = () => (S.offers || []).filter(o => !o.withdrawn).length;
    for (let g = 0; g < 6 && live() < 3; g++) { const o = TX.freeOffer(S); if (!o) break; }
  }
};
// v80.1: 무소속·계약 만료 선수에게 들어오는 자유 계약 제의 (결정 화면 S.offers로 바로)
TX.freeOffer = function (S, wide) {
  const have = new Set((S.offers || []).filter(o => !o.withdrawn).map(o => o.club)), X = T0(S), d = today(S);
  const pv = TX.pv(S) - (wide ? 4 : 1), age = S.p.age;
  const cand = Object.values(S.w.clubs).filter(c => c.lg && c.id !== S.car.club && !have.has(c.id) && S.w.lg[c.lg] && (S.w.lg[c.lg].tier || 1) <= 3 && !((X.ban[c.id] || -1) > d) && Math.abs(c.str - pv) < (wide ? 9 : 6));
  if (!cand.length) return null;
  const wt = c => Math.exp(-Math.pow(c.str - pv, 2) / (wide ? 30 : 16)) * (TX.geo ? TX.geo(S, c, 'transfer') : 1);
  let tot = 0; for (const c of cand) tot += wt(c); let r = R() * tot, c = cand[0]; for (const x of cand) { r -= wt(x); if (r <= 0) { c = x; break; } }
  C.materialize(S.w, c);
  const nat = (S.w.lg[c.lg] || {}).nation || c.nat, wf = C.wageFor(c, Math.max(C.ovrOf(S.p), TX.pv(S)), nat);
  const role = C.roleAt ? C.roleAt(S, c) : 'rotation';
  const o = { type: 'transfer', club: c.id, fee: 0, free: true, freeA: 1, acc: true, wage: C.NEG && C.NEG.offerWage ? C.NEG.offerWage(S, c, wf) : Math.round(wf * rnd(.85, 1.1) / 100) * 100, years: age >= 32 ? 1 : age >= 29 ? 2 : 2 + Math.floor(R() * 2), role, rival: C.rivalOf && S.car.club ? C.rivalOf(S.car.club, c.id) : 0, fromFree: 1, cs: { st: 'ok', bids: [] } };
  S.offers = (S.offers || []).concat(o);
  return o;
};
// 강등 조항: 강등되면 자유 이적
TX.relFree = S => { const car = S.car, c = S.w.clubs[car.club]; if (!car.relC || !car.relLg || !c) return false; const t0 = (S.w.lg[car.relLg] || {}).tier || 1, t1 = (S.w.lg[c.lg] || {}).tier || 1; return c.lg !== car.relLg && t1 > t0; };
})(window);
