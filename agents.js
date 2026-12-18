// 터치라인 커리어 — v73 에이전트 개편 · 생활 지출 7단계
// 에이전트는 고정 6명이 아니라 이적시장마다 바뀌는 명단에서 고른다. 이름·국적·별(1~5)·영역별 능력이 매번 무작위.
// 영역(계약·이적·재무·명성·스폰서·부상·생활)마다 '기본 단계'(계약하면 바로 켜짐)와 '상한'이 있고,
// 상한까지는 돈을 더 주고(매달 수수료에 더해짐) 단계를 올릴 수 있다. 계약 영역은 누구나 최소 1단계.
// 계약 도중 해지하면 남은 기간 수수료의 50%를 위약금으로 낸다.
(function (G) {
'use strict';
const C = G.TC, GM = G.TCG, WC = C.WC, NEG = C.NEG;
if (!WC) return;
const { R, rnd, rint, clamp } = C;
const dayNow = S => S.w.cal ? S.w.cal.d : 0;
const note = (S, t, s) => WC.note && WC.note(S, t, s);
const r1e3 = v => Math.round(v / 1000) * 1000;

// ---------- 영역 ----------
// [키, 이름, 짧은 설명, 단계별 효과 설명]
WC.AGAREA = [
  ['ct', '계약', '재계약·이적 개인 협상과 계약서 검토', '단계마다 구단이 더 오래 참고 더 양보합니다. 2단계부터 계약서 검토(불리한 조항 거르기)'],
  ['tr', '이적·인맥', '관심 구단 정보와 이적 제의', '1단계부터 주시 단계 구단 이름까지, 단계마다 제의가 더 자주 옵니다'],
  ['fin', '재무', '세금·지출 관리, 은퇴 후 진로', '시즌이 끝날 때 수입의 1~4.2%를 아껴 줍니다. 2단계부터 은퇴 후 진로 설계'],
  ['rep', '명성', '언론 대응·이미지 관리', '부진·논란 때 명성 하락을 15~55% 줄입니다'],
  ['spn', '스폰서', '광고·용품·초상권 계약', '광고 계약 성사 가능성과 금액이 오릅니다'],
  ['inj', '부상 예방', '컨디셔닝·의료 전문가 연결', '부상 확률·재발 위험을 낮추고 회복을 조금 앞당깁니다 (단계가 높을수록 크게) · 30대 노쇠도 조금 늦춥니다'],
  ['life', '생활', '해외 정착(통역·집·가족)·적응', '해외 이적 때 기분·적응이 빨라지고, 단계마다 현지 적응이 빨라집니다']
];
WC.AGAK = WC.AGAREA.map(x => x[0]);
WC.AGNAME = Object.fromEntries(WC.AGAREA.map(x => [x[0], x[1]]));
const STAR_FEE = [0, 9000, 26000, 70000, 170000, 420000];
const STAR_REP = [0, 0, 10, 26, 44, 62];
const UPF = [0, 0, .14, .24, .38, .58]; // 단계 l로 올리는 데 드는 연간 추가비 (기본료 대비, 최소액은 따로)
const NATS = ['ENG', 'ESP', 'ITA', 'GER', 'FRA', 'POR', 'NED', 'BRA', 'ARG', 'BEL', 'USA', 'KOR', 'JPN', 'SCO', 'SRB', 'TUR'];
const REL = [[-1, .1], [0, .24], [1, .38], [2, .22], [3, .06]];
const wp = L => { let t = 0; for (const x of L) t += x[1]; let r = R() * t; for (const x of L) { r -= x[1]; if (r <= 0) return x[0]; } return L[L.length - 1][0]; };
const lgNat = S => { const c = S.w.clubs[S.car.club]; return c ? ((S.w.lg[c.lg] || {}).nation || c.nat) : null; };
WC.REL_T = { '-1': '구단과 자주 부딪힘', 0: '고집이 셈', 1: '무난함', 2: '구단과 사이가 좋음', 3: '구단 관계의 달인' };

// ---------- 생성 ----------
WC.agGen = function (S, star, o) {
  o = o || {}; const W = S.wc; W.agN = (W.agN || 0) + 1;
  const nat = R() < .28 ? S.p.nat : R() < .45 && lgNat(S) ? lgNat(S) : NATS[Math.floor(R() * NATS.length)];
  let n = ''; for (let k = 0; k < 6 && (!n || n.length > 20); k++) n = C.genName ? C.genName(nat) : '에이전트 ' + W.agN;
  const K = WC.AGAK, cap = {}, lv = {};
  for (const k of K) cap[k] = clamp(Math.round(star * .82 + rnd(-1.3, 1.5)), 1, 5);
  const sp = K.slice().sort(() => R() - .5).slice(0, star >= 3 ? 2 : 1); // 전문 영역
  for (const k of sp) cap[k] = Math.min(5, Math.max(cap[k] + 1, Math.min(5, star + 1)));
  for (const k of K) { const on = sp.includes(k) || R() < .22 + star * .09; lv[k] = on ? clamp(Math.round(cap[k] * rnd(.35, .78)), 1, cap[k]) : 0; }
  for (const k of sp) lv[k] = Math.max(lv[k], Math.ceil(cap[k] * .6));
  lv.ct = Math.max(1, lv.ct); cap.ct = Math.max(cap.ct, lv.ct);
  const sumB = K.reduce((a, k) => a + lv[k], 0), sumC = K.reduce((a, k) => a + cap[k], 0);
  const rel = star >= 5 && R() < .35 ? -1 : wp(REL);
  const base = r1e3(STAR_FEE[star] * (.78 + sumB * .045 + sumC * .012) * rnd(.85, 1.18));
  const pct = Math.round((.018 + star * .011 + rnd(-.004, .006)) * 1000) / 1000;
  const a = { id: 'g' + W.agN, n, nat, star, age: rint(31, 66), lv, cap, sp, rel, base, pct, rep: Math.max(0, STAR_REP[star] + rint(-3, 3)), d0: dayNow(S) };
  a.t = WC.agTitle(a); a.d = WC.agDesc(a);
  return Object.assign(a, o);
};
WC.agTitle = a => { const s = a.sp.map(k => WC.AGNAME[k]); return a.star >= 5 ? `슈퍼 에이전트 · ${s.join('·')}` : `${s.join('·')} 전문`; };
WC.agDesc = function (a) {
  const K = WC.AGAK, best = K.filter(k => a.cap[k] >= 4).map(k => WC.AGNAME[k]), weak = K.filter(k => a.cap[k] <= 1).map(k => WC.AGNAME[k]);
  const on = K.filter(k => a.lv[k] > 0).length;
  return [`${a.age}세`, best.length ? `${best.join('·')} 쪽으로 키울 수 있다` : null, weak.length ? `${weak.slice(0, 3).join('·')}은(는) 약하다` : null, `처음부터 맡는 영역 ${on}개`, WC.REL_T[a.rel]].filter(Boolean).join(' · ');
};
// 예전 고정 에이전트(v54~v72) → 새 형식
const OLD = { loc: [1, { ct: 1, tr: 1, life: 2 }, { ct: 2, tr: 2, fin: 2, rep: 1, spn: 1, inj: 1, life: 3 }], rel: [2, { ct: 1, tr: 1, rep: 1 }, { ct: 3, tr: 2, fin: 2, rep: 2, spn: 2, inj: 2, life: 3 }],
  med: [3, { ct: 1, tr: 1, rep: 3, spn: 3 }, { ct: 3, tr: 2, fin: 2, rep: 5, spn: 5, inj: 2, life: 2 }], neg: [3, { ct: 4, tr: 1, fin: 2 }, { ct: 5, tr: 3, fin: 4, rep: 2, spn: 2, inj: 2, life: 2 }],
  net: [4, { ct: 2, tr: 4, rep: 1, spn: 1 }, { ct: 3, tr: 5, fin: 3, rep: 3, spn: 3, inj: 3, life: 3 }], sup: [5, { ct: 4, tr: 4, rep: 2, spn: 2, fin: 2, inj: 1, life: 1 }, { ct: 5, tr: 5, fin: 4, rep: 4, spn: 4, inj: 4, life: 4 }] };
WC.agFromOld = function (S, id) {
  const o = (WC.AGENTS || []).find(x => x.id === id) || (WC.AGENTS || [])[4]; const m = OLD[o ? o.id : 'net'] || OLD.net; if (!o) return null;
  const lv = {}, cap = {}; for (const k of WC.AGAK) { lv[k] = m[1][k] || 0; cap[k] = Math.max(lv[k], m[2][k] || 1); }
  const sp = WC.AGAK.filter(k => lv[k] >= 3).slice(0, 2); if (!sp.length) sp.push('ct');
  const a = { id: o.id, n: o.n, nat: 'ENG', star: m[0], age: 48, lv, cap, sp, rel: o.a.rel, base: o.base, pct: o.pct, rep: o.rep, legacy: 1 };
  a.t = o.t; a.d = WC.agDesc(a); return a;
};

// ---------- 명단 (이적시장마다 바뀐다) ----------
const winKey = S => { const [y, m] = C.ymd(dayNow(S)); return m >= 7 ? y + 'b' : y + 'a'; };
WC.agPool = function (S) {
  const W = S.wc, k = winKey(S); let P = W.agPool;
  if (P && P.k === k && P.list && P.list.length) return P.list;
  const rep = S.p.rep || 0, tgt = 1 + rep / 22, list = [];
  const want = [1, 1, 2]; // 언제나 싼 에이전트 몇 명
  for (let i = 0; i < 6; i++) { const ws = [1, 2, 3, 4, 5].map(s => [s, Math.exp(-((s - tgt) ** 2) / 2.4) + .04]); want.push(wp(ws)); }
  want.push(Math.min(5, Math.max(3, Math.round(tgt) + 1))); // 손이 닿을락 말락 한 한 명
  for (const s of want) list.push(WC.agGen(S, s));
  const cur = W.agD && W.sup && W.sup.agent ? W.agD : null;
  P = W.agPool = { k, list: (cur ? [cur] : []).concat(list.filter(a => !cur || a.id !== cur.id)).sort((a, b) => a.star - b.star || a.base - b.base) };
  return P.list;
};
WC.agFind = (S, id) => { const W = S.wc; if (W.agD && W.agD.id === id) return W.agD; const p = (W.agPool && W.agPool.list) || []; return p.find(a => a.id === id) || null; };

// ---------- 지금 에이전트·단계 ----------
WC.agOf = S => { const W = S.wc; if (!W || !W.sup || !W.sup.agent) return null;
  if (!W.agD) { const a = WC.agFromOld(S, W.agId); if (!a) return null; W.agD = a; W.agId = a.id; if (W.agC) { W.agC.id = a.id; W.agC.up = W.agC.up || {}; } }
  if (!W.agC || W.agC.until <= dayNow(S)) { WC.agExpire(S); if (!W.sup.agent) return null; }
  return W.agD; };
WC.agL = (S, k) => { const a = WC.agOf(S); if (!a) return 0; const up = (S.wc.agC && S.wc.agC.up) || {}; return clamp(Math.max(a.lv[k] || 0, up[k] || 0), 0, a.cap[k] || 0); };
const MAP = { neg: 'ct', net: 'tr', med: 'rep', spn: 'spn', fin: 'fin', inj: 'inj', life: 'life' };
WC.agA = (S, k) => { const a = WC.agOf(S); if (!a) return 0; if (k === 'rel') return a.rel; const l = k === 'med' ? Math.max(WC.agL(S, 'rep'), WC.agL(S, 'spn')) : WC.agL(S, MAP[k] || k); return Math.round(l * .6 * 10) / 10; }; // 미디어(med)는 명성·스폰서 중 높은 쪽 // 예전 0~3 척도로
WC.agCost = (S, a) => a.base + Math.round((S.car.wage || 0) * 52 * a.pct);
// 단계 올리기 비용 (연간) — a의 기본 단계 위로 to까지
WC.agUpYr = (S, a, k, to) => { let y = 0; for (let l = (a.lv[k] || 0) + 1; l <= to; l++) y += Math.max(1500 * l, a.base * UPF[l] + (S.car.wage || 0) * 52 * a.pct * UPF[l] * .3); return r1e3(y); };
WC.agUpMon = (S, a, up) => Math.round(WC.AGAK.reduce((t, k) => t + (up[k] > (a.lv[k] || 0) ? WC.agUpYr(S, a, k, up[k]) : 0), 0) / 12);
WC.agSetLv = function (S, k, to) {
  const a = WC.agOf(S), AC = S.wc.agC; if (!a || !AC) return { no: 1, why: '에이전트가 없습니다.' };
  to = clamp(to, 0, a.cap[k] || 0); if (to > (a.cap[k] || 0)) return { no: 1, why: `${a.n}은(는) ${WC.AGNAME[k]} ${a.cap[k]}단계까지만 할 수 있습니다.` };
  const up = Object.assign({}, AC.up || {}); if (to <= (a.lv[k] || 0)) delete up[k]; else up[k] = to;
  const m0 = AC.upMon || 0, m1 = WC.agUpMon(S, a, up), d = m1 - m0, left = Math.max(1, Math.round((AC.until - dayNow(S)) / 30.4));
  if (d > 0 && (S.p.money || 0) < d) return { no: 1, why: '재산이 부족합니다 (첫 달 추가비).' };
  AC.up = up; AC.upMon = m1; AC.mon = Math.max(0, (AC.mon || 0) + d); AC.total = Math.max(AC.paid || 0, (AC.total || 0) + d * left);
  note(S, `에이전트 ${a.n} — ${WC.AGNAME[k]} ${to}단계${d ? ` (매달 ${d > 0 ? '+' : '−'}${C.fmtEUR(Math.abs(d))})` : ''}`, 0);
  return { ok: 1, d };
};
WC.AGTERM = WC.AGTERM || [{ k: 'h', l: '6개월', days: 182, m: .55 }, { k: '1', l: '1시즌', days: 365, m: 1 }, { k: '2', l: '2시즌', days: 730, m: 1.9 }, { k: '3', l: '3시즌', days: 1095, m: 2.7 }];
WC.agQuote = function (S, a, termK, pctAdj) { const t = WC.AGTERM.find(x => x.k === termK) || WC.AGTERM[1]; const pct = Math.max(a.pct * .5, a.pct + (pctAdj || 0)); const yr = a.base + Math.round((S.car.wage || 0) * 52 * pct); return { t, pct, yr, total: Math.round(yr * t.m / 1000) * 1000, disc: Math.round((1 - t.m / (t.days / 365)) * 100) }; };
WC.agHaggle = function (S, a, termK, st) {
  const W = S.wc, ban = W.agBan = W.agBan || {}; if ((ban[a.id] || -1) > dayNow(S)) return { no: 1, why: `${a.n}이(가) 당분간 협상을 원하지 않습니다.` };
  if (st.tries >= 3) return { no: 1, why: '더 깎기는 어렵습니다.' };
  const t = WC.AGTERM.find(x => x.k === termK) || WC.AGTERM[1];
  const p = clamp(.3 + ((S.p.rep || 0) - a.rep) / 90 + (t.days / 365 - 1) * .1 - (a.star >= 5 ? .15 : 0) + (a.rel >= 2 ? .05 : 0) - st.tries * .1, .05, .85);
  st.tries++;
  if (R() < p) { st.adj = (st.adj || 0) - .005; return { ok: 1, why: `${a.n}: "좋습니다, 수수료를 0.5%p 낮추죠."` }; }
  st.fail = (st.fail || 0) + 1; if (st.fail >= 2) { ban[a.id] = dayNow(S) + 30; return { gone: 1, why: `${a.n}: "이 조건이면 같이 일하기 어렵겠네요." (30일 동안 협상 불가)` }; }
  return { no: 1, why: `${a.n}: "그 수수료는 받아들일 수 없습니다."` };
};
// 해지 위약금: 남은 기간 수수료의 50%
WC.agPenalty = S => { const AC = S.wc.agC; if (!AC || !S.wc.sup || !S.wc.sup.agent || AC.until <= dayNow(S)) return 0; return r1e3(Math.max(0, (AC.total || 0) - (AC.paid || 0)) * .5); };
WC.agSet = function (S, id, termK, pctAdj) {
  const W = S.wc, U0 = W.sup = W.sup || {};
  if (!id) { // 해지
    if (!U0.agent) return { ok: 1 }; const a = WC.agOf(S), pen = WC.agPenalty(S);
    if (pen && (S.p.money || 0) < pen) return { no: 1, why: `위약금 ${C.fmtEUR(pen)}을(를) 낼 돈이 없습니다.` };
    if (pen) { S.p.money -= pen; if (C.WCL && C.WCL.led) C.WCL.led(S, 'agent', `에이전트 ${a ? a.n : ''} 해지 위약금`, -pen); }
    U0.agent = 0; W.agId = null; if (W.agC) { W.agC.end = dayNow(S); W.agC.until = dayNow(S); }
    note(S, `에이전트 ${a ? a.n : ''}와 계약 해지${pen ? ` — 위약금 ${C.fmtEUR(pen)}` : ''}`, 0); return { ok: 1, pen };
  }
  const a = WC.agFind(S, id); if (!a) return { no: 1, why: '명단에 없는 에이전트입니다.' };
  if ((S.p.rep || 0) < a.rep) return { no: 1, why: `${a.n}은(는) 명성 ${a.rep} 이상인 선수만 맡습니다.` };
  if ((W.agBan || {})[id] > dayNow(S)) return { no: 1, why: `${a.n}이(가) 당분간 협상을 원하지 않습니다.` };
  const old = U0.agent ? WC.agOf(S) : null, same = old && old.id === id;
  if (old && !same) { const pen = WC.agPenalty(S); if (pen && (S.p.money || 0) < pen) return { no: 1, why: `지금 에이전트 해지 위약금 ${C.fmtEUR(pen)}이(가) 모자랍니다.` }; }
  const q = WC.agQuote(S, a, termK || '1', pctAdj), months = Math.max(1, Math.round(q.t.days / 30.4)), mon = Math.round(q.total / months);
  if ((S.p.money || 0) < mon) return { no: 1, why: '재산이 부족합니다 (첫 달 수수료).' };
  if (old && !same) WC.agSet(S, null);
  const C0 = W.agC, from = same && C0 && C0.until > dayNow(S) ? C0.until : dayNow(S), up = same && C0 ? C0.up || {} : {};
  const upMon = WC.agUpMon(S, a, up);
  S.p.money -= mon; U0.agent = 1; W.agId = id; W.agD = a;
  W.agC = { id, from: dayNow(S), until: from + q.t.days, pct: q.pct, yr: q.yr, paid: mon, total: q.total + upMon * months, mon: mon + upMon, term: q.t.k, up, upMon };
  if (C.WCL && C.WCL.led) C.WCL.led(S, 'agent', `에이전트 ${a.n} 첫 달 수수료`, -mon);
  if (a.rel < 0 && !same && WC.mgrV) WC.mgrV(S, -.03);
  note(S, same ? `에이전트 ${a.n}와 계약 연장 · ${q.t.l}` : `에이전트 ${a.n}(${'★'.repeat(a.star)} ${a.t})와 ${q.t.l} 계약`, 0);
  return { ok: 1, q };
};
WC.agExpire = function (S) { const W = S.wc; if (!W || !W.sup || !W.sup.agent) return;
  if (!W.agC) { const a = W.agD || WC.agFromOld(S, W.agId); if (!a) { W.sup.agent = 0; return; } W.agD = a; W.agId = a.id; W.agC = { id: a.id, from: dayNow(S), until: dayNow(S) + 182, pct: a.pct, yr: WC.agCost(S, a), paid: 0, term: 'h', legacy: 1, up: {} }; return; }
  if (W.agC.until <= dayNow(S)) { const a = W.agD; W.sup.agent = 0; W.agId = null; W.agC.end = dayNow(S); note(S, `에이전트 ${a ? a.n : ''}와의 계약 기간이 끝났다`, 0); if (C.news) C.news(S, `${S.p.name}, 에이전트 계약 만료`, 'info', false); } };
// 예전 '유명 에이전트' 비용 줄 (supCost는 지원 스태프 표에서 agent를 안 쓰지만 호환용)
const sc0 = WC.supCost; WC.supCost = (S, k, lv) => k === 'agent' ? (WC.agOf(S) ? (S.wc.agC ? S.wc.agC.yr : WC.agCost(S, WC.agOf(S))) : 0) : sc0(S, k, lv);

// ---------- 효과 ----------
// v79: 일회성 지출 — 미디어 트레이닝(이번 시즌 명성 하락 ×.85) · 현지 집 구입(그 구단에 있는 동안 적응 ×1.25)
const lifeOf = S => (C.WCL && C.WCL.of ? C.WCL.of(S) : null) || {};
WC.agRepCut = S => (1 - [0, .15, .25, .35, .45, .55][WC.agL(S, 'rep')]) * (lifeOf(S).mediaY === S.w.year ? .85 : 1); // 명성 하락에 곱한다
WC.agLifeAdapt = S => [1, 1.15, 1.3, 1.45, 1.6, 1.8][WC.agL(S, 'life')] * (lifeOf(S).house && lifeOf(S).house === S.car.club ? 1.25 : 1); // 현지 적응 속도
if (NEG) {
  // 업무: [키, 이름, 설명, 재사용 일수(-1 자동), 필요한 영역, 필요한 단계]
  NEG.AGSV = [
    ['renew', '재계약·처우 개선 협상', '지금 구단과 재계약·주급 인상을 대신 협상합니다', 120, 'ct', 1],
    ['ad', '광고·용품·초상권 계약', '브랜드 광고, 용품 후원, 초상권·라이선싱 계약을 찾아 조건을 맞춥니다', 90, 'spn', 1],
    ['future', '은퇴 후 진로 설계', '지도자 자격·방송·사업을 미리 준비합니다 (29세부터, 시즌마다 한 번)', 0, 'fin', 2],
    ['legal', '계약서 검토·분쟁 대응', '자동 — 개인 협상에서 불리한 조항을 걸러 구단의 허용 폭이 넓어집니다', -1, 'ct', 2],
    ['tax', '세무·재무 관리', '자동 — 시즌이 끝날 때 세금·지출을 줄여 순수입이 늘어납니다', -1, 'fin', 1],
    ['media', '언론·이미지 관리', '자동 — 부진·논란 때 명성 하락을 줄입니다', -1, 'rep', 1],
    ['life', '생활·정착 지원', '자동 — 해외 이적 때 통역·주거·차량·가족 정착을 도와 적응이 빠릅니다', -1, 'life', 1]
  ];
  NEG.agSvOn = (S, k) => { const it = NEG.AGSV.find(x => x[0] === k); if (!it) return 0; const l = WC.agL(S, it[4]); return l >= it[5] ? l : 0; };
  NEG.agCd = (S, k) => { const it = NEG.AGSV.find(x => x[0] === k); if (!it || it[3] <= 0) return it ? it[3] : 0; return Math.round(it[3] * (1.12 - .08 * WC.agL(S, it[4]))); };
  const rd0 = NEG.agReady;
  NEG.agReady = function (S, k) {
    const a = WC.agOf(S); if (!a) return { no: 1, why: '에이전트가 없습니다.' };
    const it = NEG.AGSV.find(x => x[0] === k); if (!it) return { no: 1 };
    if (!NEG.agSvOn(S, k)) return { no: 1, why: (a.cap[it[4]] || 0) >= it[5] ? `${WC.AGNAME[it[4]]} ${it[5]}단계가 필요합니다 (에이전트 탭에서 올리기).` : `${a.n}은(는) ${WC.AGNAME[it[4]]} 업무를 ${it[5]}단계까지 할 수 없습니다.` };
    if (it[3] < 0) return { no: 1, why: '자동으로 처리되는 업무입니다.' };
    const A = S.wc.agS = S.wc.agS || {}, last = A[k], cd = NEG.agCd(S, k); if (cd > 0 && last != null && dayNow(S) - last < cd) return { no: 1, why: `${cd - (dayNow(S) - last)}일 뒤에 다시 맡길 수 있습니다.` };
    const r = rd0 ? rd0(S, k) : { ok: 1 }; if (r.no && /일 뒤에/.test(r.why || '')) return { ok: 1 }; return r;
  };
  const do0 = NEG.agDo;
  NEG.agDo = function (S, k) {
    const r0 = NEG.agReady(S, k); if (!r0.ok) return r0;
    if (k === 'injury') { const l = WC.agL(S, 'inj'); (S.wc.agS = S.wc.agS || {})[k] = dayNow(S); const cut = Math.max(1, Math.round(S.ss.inj * (.08 + .05 * l + R() * .12))); S.ss.inj -= cut; note(S, `에이전트가 연결한 재활 센터 — 복귀 ${cut}일 앞당김`, 1); return { ok: 1, why: `전문의·재활 센터 연결 — 복귀 ${cut}일 앞당김 (부상 ${l}단계)` }; }
    const A = S.wc.agS = S.wc.agS || {}, keep = A[k]; A[k] = null; // 원래 함수의 재사용 검사를 피한다 (재사용은 위에서 단계별로)
    const r = do0(S, k); if (A[k] == null) A[k] = keep; return r;
  };
  // 자동: 시즌 끝 세무 (재무 단계)
  NEG.agSeason = function (S) { const l = WC.agL(S, 'fin'); if (!l || !S.ss) return; const inc = (S.ss.income || 0) + (S.ss.wagePaid || 0) + (S.ss.mPay || 0); if (inc <= 0) return; const v = r1e3(inc * [0, .01, .018, .026, .034, .042][l]); if (v > 0) { S.p.money = (S.p.money || 0) + v; note(S, `에이전트 세무·재무 관리 (${l}단계) — ${C.fmtEUR(v)} 절감`, 0); if (C.WCL && C.WCL.led) C.WCL.led(S, 'tax', `에이전트 세무·재무 관리 ${l}단계 절감`, v); } };
}
// 해외 이적 정착 (생활 단계) — neg.js의 정착 지원 위에 단계만큼 더
const mm0 = GM.midMove; if (mm0) GM.midMove = function (S, o) { const n0 = (S.w.lg[(S.w.clubs[S.car.club] || {}).lg] || {}).nation; const r = mm0.apply(this, arguments); try { const n1 = (S.w.lg[(S.w.clubs[S.car.club] || {}).lg] || {}).nation, l = WC.agL(S, 'life'); if (S.wc && n0 && n1 && n0 !== n1 && l > 1) S.p.morale = Math.min(100, (S.p.morale || 60) + 2 * (l - 1)); } catch (e) { console.error(e); } return r; };

// ---------- 생활 지출·지원 스태프: 3단계 → 7단계 ----------
// 아래 4단계를 새로 넣었다 (비용 예전 기본의 1.5%~38%, 효과 10%~65%). 예전 기본·고급·최고급(1·2·3단계)은 5·6·7단계로 그대로 옮긴다
WC.TIER = [null, { l: '최소', c: .015, e: .1 }, { l: '검소', c: .045, e: .2 }, { l: '알뜰', c: .13, e: .38 }, { l: '실속', c: .38, e: .65 }, { l: '보통', c: 1, e: 1 }, { l: '고급', c: 2.6, e: 1.6 }, { l: '최고급', c: 6.5, e: 2.3 }, { l: '프리미엄', c: 14, e: 2.9 }, { l: '월드클래스', c: 28, e: 3.4 }, { l: '레전드급', c: 55, e: 3.9 }];
WC.TIERN = 10; // v81.1: 10단계 — 돈이 많이 남는 선수도 쓸 곳이 있게 (위 3단계는 비용이 크게 늘고 효과는 조금씩)
WC.SUPT = { med: ['동네 물리치료', '스포츠 마사지', '파트타임 트레이너', '주치의 상담', '컨디셔닝 코치', '의료팀 + 물리치료사', '전담 전문의 팀', '스포츠 의학 연구소', '구단급 의료 센터', '세계 최고 의료진 상주'],
  pr: ['SNS 직접 관리', '프리랜서 사진가', '프리랜서 홍보', '홍보 대행 (건별)', '홍보 담당자', '홍보·미디어 팀', '글로벌 PR 에이전시', '전속 미디어 스튜디오', '글로벌 브랜드 매니지먼트', '셀럽 매니지먼트 그룹'],
  family: ['가끔 오는 도우미', '통역 앱·커뮤니티', '통역 연결', '정착 코디네이터 (건별)', '생활 도우미', '가족·통역 지원', '전담 컨시어지', '가족 전담 팀', '프라이빗 오피스', '패밀리 오피스'] };
const tierMig = S => { const W = S.wc; if (!W || W.tv7) return; W.tv7 = 1; const bump = o => { for (const k in o || {}) if (k !== 'agent' && o[k]) o[k] = clamp((+o[k] || 1) + 4, 1, 7); }; bump(W.sup); if (W.life) bump(W.life.opt); };
WC.tierMig = tierMig;
WC.supLv = (S, k) => { tierMig(S); const v = S.wc && S.wc.sup ? S.wc.sup[k] : 0; return v ? clamp(+v || 1, 1, 10) : 0; };
// v79: 의료팀(매달 투자)은 없앴다 — 그 효과(부상 확률·재발·회복·노쇠)는 에이전트 '부상 예방' 단계(1~5 → .6~2.3)로
WC.supEf = (S, k) => { if (k === 'med') { const l = WC.agOf(S) ? WC.agL(S, 'inj') : 0; return [0, .6, 1, 1.4, 1.8, 2.3][l] || 0; } const l = WC.supLv(S, k); return l ? WC.TIER[l].e : 0; };
const L = C.WCL;
if (L) {
  L.OPTT = { trainer: ['홈트레이닝 앱', '동네 헬스장 PT', '파트타임 트레이너', '주 2회 개인 PT', '개인 트레이너', '전담 트레이닝 팀', '세계적 퍼포먼스 센터', '개인 전용 훈련 시설', '스포츠 과학 연구팀', '올림픽급 퍼포먼스 랩'],
    mental: ['명상 앱', '상담 프로그램', '온라인 심리 상담', '주 1회 상담', '멘탈 코치', '스포츠 심리 팀', '전담 심리 전문가', '퍼포먼스 심리 연구소', '전담 멘탈 팀', '세계 최고 멘탈 코치진'],
    charity: ['봉사 활동', '소액 기부', '유소년 클리닉 재능 기부', '지역 행사 후원', '지역 기부', '자선 재단 운영', '글로벌 재단', '국제 구호 사업', '대륙 유소년 아카데미', '세계 축구 재단'],
    lux: ['소소한 사치', '좋은 집', '좋은 차', '외식·쇼핑', '여유로운 생활', '화려한 생활', '셀럽 라이프', '전용기·요트', '초호화 저택', '억만장자 라이프'] };
  L.optLv = (S, k) => { tierMig(S); const v = (L.of(S).opt || {})[k]; return v ? clamp(+v || 1, 1, 10) : 0; };
}
})(window);
