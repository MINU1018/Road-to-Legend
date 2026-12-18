// Road to Legend — 실제 축구 규정·제도 (v66)
// · 이적료 세부 조항: 분할 지급 · 옵션(출전·우승·챔스) · 바이백 · 셀온 · (임대) 조건부 의무 영입은 neg.js
// · 워크퍼밋(잉글랜드 GBE 점수) · 비EU 쿼터(스페인 3명, 코토누 협정 국가는 EU로)
// · 유럽대회 명단 등록(25인 A명단 · U-21 B명단 · 겨울 신규 등록) · 국내 컵 출전 제한(같은 시즌 다른 구단으로 출전)
// · 이중국적·대표팀 변경(FIFA 2020 규정: 공식 A매치 3경기 이하·21세 전·3년 경과·본선 미출전) · 협회의 제안
// · 해외 이적 적응(언어·문화): 적응도 · 언어 수업 · 향수병
// · 시상: 리그 이달의 선수 · 이달의 골 · 선수협회 올해의 선수·영플레이어 · 팬 선정 올해의 선수
// · 구단 재정 규정(PSR·UEFA 스쿼드 비용·라리가 샐러리캡): 결산(6/30) 전 매각 압박 · 영입 자금 제한 · 등록 불가
(function (G) {
'use strict';
const C = G.TC, GM = G.TCG, TX = C.TX, WC = C.WC; if (!TX || !WC) return;
const R = () => (C.rng ? C.rng() : Math.random());
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rnd = (a, b) => a + R() * (b - a);
const today = S => S.w.cal ? S.w.cal.d : 0;
const cname = (S, id) => (S.w.clubs[id] || {}).name || '구단';
const note = (S, t, v) => { if (WC.note) WC.note(S, t, v || 0); };
const news = (S, t, k) => { if (C.news) C.news(S, t, k || 'transfer', true); };
const eur = v => C.fmtEUR ? C.fmtEUR(v) : String(v);
const lgOf = (S, c) => (c && S.w.lg[c.lg]) || {};
const natOfClub = (S, c) => lgOf(S, c).nation || (c && c.nat) || '';
const seed = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
const RL = C.RL = {};
const st = S => { const W = S.wc; if (!W) return null; return W.rl = W.rl || { adds: [], fin: [], aw: [] }; };
RL.st = st;

// ---------- 나라·언어 ----------
const EU = new Set('AUT BEL BUL CRO CYP CZE DEN EST FIN FRA GER GRE HUN IRL ITA LVA LTU LUX MLT NED POL POR ROU SVK SVN ESP SWE NOR ISL LIE SUI'.split(' '));
const ACP = new Set('SEN CIV CMR NGA GHA MLI BFA GUI GAB COD CGO ANG TOG BEN GAM CPV GNB SLE LBR KEN TAN UGA ZAM ZIM RSA MOZ MAD JAM TRI HAI BAH BRB SUR GUY CUW FIJ PNG SOL NIG CHA CTA BDI RWA ETH SDN ERI DJI MTN COM SEY MRI NAM BOT LES SWZ MWI EQG STP'.split(' '));
const UK = new Set(['ENG', 'SCO', 'WAL', 'NIR']);
const LANG = {};
const L_ = (code, list) => list.split(' ').forEach(n => { LANG[n] = code; });
L_('en', 'ENG SCO WAL NIR IRL USA CAN AUS NZL JAM TRI GHA NGA RSA KEN ZAM ZIM UGA LBR SLE GAM BAH BRB GUY'); L_('es', 'ESP ARG MEX COL URU CHI PER ECU PAR VEN BOL CRC PAN HON SLV GUA CUB DOM EQG NCA PUR');
L_('pt', 'POR BRA ANG MOZ CPV GNB STP'); L_('fr', 'FRA SEN CIV CMR MLI BFA GUI GAB COD CGO TOG BEN HAI NIG CHA CTA MAD BEL LUX MON'); L_('de', 'GER AUT SUI LIE'); L_('it', 'ITA SMR');
L_('nl', 'NED SUR CUW'); L_('ar', 'KSA QAT UAE EGY IRQ JOR SYR MAR ALG TUN LBY KUW BHR OMA YEM LBN PLE'); L_('tr', 'TUR'); L_('ru', 'RUS BLR KAZ'); L_('uk', 'UKR'); L_('ko', 'KOR PRK'); L_('ja', 'JPN'); L_('zh', 'CHN HKG');
L_('sv', 'SWE'); L_('no', 'NOR'); L_('da', 'DEN'); L_('fi', 'FIN'); L_('is', 'ISL'); L_('pl', 'POL'); L_('cs', 'CZE'); L_('sk', 'SVK'); L_('hr', 'CRO'); L_('sr', 'SRB MNE BIH'); L_('sl', 'SVN'); L_('hu', 'HUN'); L_('ro', 'ROU MDA'); L_('bg', 'BUL'); L_('el', 'GRE CYP'); L_('sq', 'ALB KOS'); L_('mk', 'MKD');
const LNAME = { en: '영어', es: '스페인어', pt: '포르투갈어', fr: '프랑스어', de: '독일어', it: '이탈리아어', nl: '네덜란드어', ar: '아랍어', tr: '튀르키예어', ru: '러시아어', uk: '우크라이나어', ko: '한국어', ja: '일본어', zh: '중국어', sv: '스웨덴어', no: '노르웨이어', da: '덴마크어', fi: '핀란드어', is: '아이슬란드어', pl: '폴란드어', cs: '체코어', sk: '슬로바키아어', hr: '크로아티아어', sr: '세르비아어', sl: '슬로베니아어', hu: '헝가리어', ro: '루마니아어', bg: '불가리아어', el: '그리스어', sq: '알바니아어', mk: '마케도니아어' };
const SIM = { 'es|pt': .55, 'es|it': .45, 'it|pt': .35, 'fr|it': .35, 'es|fr': .3, 'fr|pt': .25, 'de|nl': .45, 'da|no': .8, 'no|sv': .8, 'da|sv': .6, 'hr|sr': .9, 'hr|sl': .6, 'sl|sr': .55, 'cs|sk': .9, 'pl|sk': .4, 'cs|pl': .4, 'ru|uk': .65, 'bg|mk': .75, 'bg|ru': .3, 'ar|fr': .25 };
RL.langOf = n => LANG[n] || ('x' + n);
RL.langName = l => LNAME[l] || (l && l[0] === 'x' ? `${C.natName ? C.natName(l.slice(1)) : l.slice(1)} 현지어` : l);
const sim = (a, b) => a === b ? 1 : SIM[[a, b].sort().join('|')] || (a === 'en' || b === 'en' ? .15 : 0);
RL.passports = S => [S.p.nat].concat((S.p.nat2 || []).filter(x => x && x !== S.p.nat));
RL.isEU = S => RL.passports(S).some(n => EU.has(n));
RL.euLike = S => RL.passports(S).some(n => EU.has(n) || ACP.has(n)); // 스페인: 코토누 협정 국가는 비EU로 세지 않는다
// v73: 지금 리그 나라 말을 할 수 있는가 (유창 또는 아주 비슷한 말) · 적응도
RL.langOK = S => { const c = S.w.clubs[S.car.club]; if (!c) return true; const n = (S.w.lg[c.lg] || {}).nation || c.nat, l = RL.langOf(n), my = RL.langs(S); for (const x of my) if (sim(x, l) >= .55) return true; const R0 = st(S); return !!(R0 && R0.lang && R0.lang[l] >= 100); };
RL.adaptV = S => { const R0 = st(S), A = R0 && R0.ad; if (!A || A.club !== S.car.club) { const c = S.w.clubs[S.car.club]; return c && ((S.w.lg[c.lg] || {}).nation || c.nat) === S.p.nat ? 100 : RL.langOK(S) ? 75 : 40; } return A.v; };
// 언어 실력: 모국어(여권 나라 말)는 모국어, 배운 말은 진도에 따라 — 유창함(100) · 능숙함(70+) · 보통(40+) · 미숙함(10+)
RL.langList = S => { const R0 = st(S), out = [], seen = new Set(); for (const n of RL.passports(S)) { const l = RL.langOf(n); if (seen.has(l)) continue; seen.add(l); out.push({ l, n: RL.langName(l), lv: '모국어', v: 100, k: 0 }); }
  for (const l in (R0 && R0.lang) || {}) { if (seen.has(l)) continue; const v = Math.round(R0.lang[l]); if (v < 10) continue; seen.add(l); out.push({ l, n: RL.langName(l), lv: v >= 100 ? '유창함' : v >= 70 ? '능숙함' : v >= 40 ? '보통' : '미숙함', v, k: v >= 100 ? 1 : v >= 70 ? 2 : v >= 40 ? 3 : 4 }); }
  return out.sort((a, b) => a.k - b.k || b.v - a.v); };
RL.langs = S => { const L = new Set(RL.passports(S).map(RL.langOf)); const R0 = st(S); for (const k in (R0 && R0.lang) || {}) if (R0.lang[k] >= 100) L.add(k); if (L.has('en') === false && (S.p.age >= 22)) { /* 영어는 기본 아님 */ } return L; };

// ---------- FIFA 랭킹 ----------
let RANK = null;
RL.fifaRank = n => { if (!RANK) { RANK = {}; const t = (G.FC27 && G.FC27.FIFA_PTS) || ''; t.split(' ').filter(Boolean).forEach((x, i) => { RANK[x.split(':')[0]] = i + 1; }); } return RANK[n] || 120; };

// ---------- 워크퍼밋 (잉글랜드 GBE, 단순화) ----------
// 국가대표 출전 비율(최근 2시즌 공식 A매치 대비) × FIFA 랭킹 → 자동 통과, 아니면 점수: 대표팀 + 소속 리그 등급 × 출전 시간 + 대륙 대회 + (21세 이하) 연령별 대표
const BAND = (S, c) => { const L = lgOf(S, c), n = L.nation, t = L.tier || 9; if (t === 1 && ['ESP', 'GER', 'ITA', 'FRA'].includes(n)) return 1; if ((t === 1 && ['POR', 'NED', 'BEL', 'BRA', 'ARG'].includes(n)) || (n === 'ENG' && t === 2)) return 2; if ((t === 1 && ['TUR', 'SCO', 'AUT', 'SUI', 'DEN', 'MEX', 'USA', 'CRO', 'GRE', 'CZE', 'SRB', 'NOR', 'SWE', 'POL', 'UKR', 'JPN', 'KSA', 'COL', 'URU', 'CHI'].includes(n)) || (t === 2 && ['ESP', 'GER', 'ITA', 'FRA'].includes(n))) return 3; return t === 1 ? 4 : 5; };
RL.wpNeed = (S, c) => natOfClub(S, c) === 'ENG' && !RL.passports(S).some(n => UK.has(n) || n === 'IRL') && !(S.car.club && natOfClub(S, S.w.clubs[S.car.club]) === 'ENG');
RL.gbe = function (S) {
  const H = S.hist || [], last2 = H.slice(-2), rank = RL.fifaRank(S.p.nat);
  const ntA = last2.reduce((a, h) => a + (((h.ntLvl === 'A' && h.nt) || h.ntA || {}).apps || 0), 0) + ((S.ss && S.ss.matches) || []).filter(m => m.comp === 'nt' && m.played && m.stage !== '친선전').length;
  const pct = clamp(ntA / 18, 0, 1);
  const auto = (rank <= 10 && pct >= .3) || (rank <= 20 && pct >= .45) || (rank <= 30 && pct >= .6) || (rank <= 50 && pct >= .75);
  const ip = Math.round(pct * (rank <= 10 ? 20 : rank <= 20 ? 16 : rank <= 30 ? 12 : rank <= 50 ? 10 : rank <= 80 ? 6 : 3));
  const cur = S.w.clubs[S.car.club], b = cur ? BAND(S, cur) : 5, lastH = H[H.length - 1], ms = clamp((lastH && lastH.club === S.car.club ? lastH.minShare : (lastH && lastH.minShare)) || 0, 0, 1);
  const mp = Math.round((ms >= .9 ? 12 : ms >= .7 ? 10 : ms >= .5 ? 8 : ms >= .3 ? 4 : ms >= .15 ? 2 : 0) * [0, 1, .85, .7, .5, .3][b]);
  const cp = lastH && lastH.contName ? (/챔피언스/.test(lastH.contName) ? 4 : 2) : 0;
  const yp = S.p.age <= 21 && last2.some(h => h.ntY && h.ntY.apps >= 3) ? 4 : 0;
  const tot = ip + mp + cp + yp;
  return { auto, rank, ntA, pct, ip, band: b, ms, mp, cp, yp, tot, res: auto || tot >= 15 ? 'pass' : tot >= 10 ? 'esc' : 'fail' };
};
// 비EU 쿼터 (스페인 1부·2부: 비EU 3명)
const nonEUOf = (S, c) => (c.sq || []).filter(e => e[5] && !EU.has(e[5]) && !ACP.has(e[5]) && seed('pp' + e[0]) < .32).length; // 남미 등은 상당수가 EU 여권(이중국적)이 있다 — 여권 정보가 없어 약 3분의 1만 비EU로 센다
// v82: 다른 리그의 외국인 선수 등록 한도 (1부, 대략의 실제 규정) — 그 나라 국적(여권)이 없으면 외국인
const FQ = { TUR: 14, SAU: 10, QAT: 7, UAE: 5, KOR: 5, CHN: 5, JPN: 5, USA: 8, MEX: 10, BRA: 9, ARG: 6, RUS: 13, GRE: 12, ISR: 6, IND: 6, AUS: 5, THA: 7, IDN: 6 };
const foreignOf = (S, c, n) => (c.sq || []).filter(e => e[5] && e[5] !== n).length;
RL.quota = (S, c) => { const n = natOfClub(S, c), t = lgOf(S, c).tier || 9;
  if (n === 'ESP') { if (t > 2 || RL.euLike(S)) return null; const k = nonEUOf(S, c); return { n: k, max: 3, full: k >= 3, lbl: '비EU 선수' }; }
  const mx = FQ[n]; if (!mx || t > 1 || RL.passports(S).includes(n)) return null; const k = foreignOf(S, c, n); return { n: k, max: mx, full: k >= mx, lbl: '외국인 선수' }; };
// 거래마다 막힘 판정 — 결과는 거래에 기록 (화면과 서명이 같은 답)
RL.check = function (S, o) {
  if (!o || o.type === 'renew') return null; const c = S.w.clubs[o.club]; if (!c) return null;
  const out = [];
  if (RL.wpNeed(S, c)) { const g = RL.gbe(S); let r = g.res; if (r === 'esc') { const k = o.club + '|' + S.w.year; r = seed(k + S.p.name) < .5 ? 'pass' : 'fail'; o.wpEsc = 1; } o.wp = { tot: g.tot, auto: g.auto, res: r };
    if (r === 'fail') out.push({ k: 'wp', why: `워크퍼밋(GBE) 기준 미달 — ${g.tot}점${o.wpEsc ? ' · 예외 심사에서 거절' : ''} (15점 필요)` }); }
  const q = RL.quota(S, c);
  if (q && q.full) { const k = seed('q' + o.club + S.w.year + (o.fee || 0)); if (k < .45 && (o.fee || 0) > 0) o.qFree = 1; else out.push({ k: 'neu', why: `${c.name}의 ${q.lbl || '비EU 선수'} 자리(${q.max}명)가 꽉 찼습니다` }); }
  const f = RL.psr(S, c); if (f && f.lcpd && o.type !== 'loan' && seed('l' + o.club + S.w.year) < .6) out.push({ k: 'lcpd', why: `${c.name}이(가) 라리가 샐러리캡(선수단 비용 한도)을 넘어 새 선수를 등록할 수 없습니다` });
  o.blk = out.length ? out : null; return o.blk;
};
const fin0 = TX.finish; TX.finish = function (S, o) { if (o && o.type !== 'renew' && !o.stg) { const b = RL.check(S, o); if (b && b.length) return { no: 1, why: b.map(x => x.why).join(' · ') }; } return fin0.apply(this, arguments); };

// ---------- 구단 재정 규정 ----------
RL.psr = function (S, c) {
  if (!c || !c.lg) return null; const L = lgOf(S, c), n = L.nation; if ((L.tier || 9) > 2) return null;
  const rev = c.rev || 1, cash = c.cash || 0, wr = ((c.wb || 0) * 52) / rev;
  const loss = cash < 0 ? -cash / rev : 0;
  const lv = loss > .2 || wr > .85 ? 3 : loss > .05 || wr > .72 ? 2 : loss > 0 || wr > .65 ? 1 : 0;
  const rule = n === 'ENG' ? 'PSR (프리미어리그 수익·지속가능성 규정)' : n === 'ESP' ? '라리가 선수단 비용 한도' : 'UEFA 스쿼드 비용 규정';
  return { lv, wr, loss, rule, lcpd: n === 'ESP' && wr > .72 };
};
const af0 = TX.afford; TX.afford = function (S, c) { const v = af0.apply(this, arguments); const f = RL.psr(S, c); return f ? v * (f.lv >= 3 ? .25 : f.lv === 2 ? .55 : 1) : v; };
const ask0 = TX.ask; TX.ask = function (S, o) { const v = ask0.apply(this, arguments); const R0 = st(S); return R0 && R0.psr && R0.psr.club === S.car.club && R0.psr.y === S.w.year ? Math.round(v * .82 / 1e5) * 1e5 : v; };

// ---------- 이적료 세부 조항 ----------
// 구단끼리 합의된 이적료(기본)에 붙는 조항. 한 번 정하면 거래에 남는다
RL.terms = function (S, o) {
  if (!o || o.type !== 'transfer' || !o.fee || o.free || o.pre) return null; if (o.ft && o.ft.base === o.fee) return o.ft;
  const sell = S.w.clubs[S.car.club], buy = S.w.clubs[o.club]; if (!sell || !buy) return null;
  const k = o.club + '|' + S.w.year + '|' + o.fee, r = i => seed(k + ':' + i), base = o.fee, ag = S.p.age;
  const ft = { base, add: [], inst: 1 };
  if (base >= 3e6 && r(1) < .62) { const tot = Math.round(base * (.1 + r(2) * .2) / 1e5) * 1e5, role = o.role || 'rotation', n = { key: 30, starter: 40, rotation: 50, backup: 60, reserve: 70 }[role] || 50;
    ft.add.push({ k: 'apps', n, v: Math.round(tot * .5 / 1e5) * 1e5 }); ft.add.push({ k: 'title', v: Math.round(tot * .3 / 1e5) * 1e5 }); ft.add.push({ k: 'ucl', v: Math.round(tot * .2 / 1e5) * 1e5 }); }
  if (base >= 15e6 && r(3) < .7) ft.inst = 2 + Math.floor(r(4) * 3);
  if (ag <= 23 && sell.str >= buy.str + 2 && sell.str >= 79 && r(5) < .45) ft.bb = { club: sell.id, fee: Math.round(base * (1.5 + r(6) * .7) / 1e5) * 1e5, y0: S.w.year + 1, y1: S.w.year + 2 + (r(7) < .5 ? 1 : 0) };
  else if (ag <= 25 && r(8) < .38) ft.so = { club: sell.id, pct: [10, 15, 20][Math.floor(r(9) * 3)] };
  return (o.ft = ft);
};
RL.termsText = ft => { if (!ft) return ''; const a = []; const addT = ft.add.reduce((x, y) => x + y.v, 0); a.push(`기본 ${eur(ft.base)}${addT ? ` + 옵션 최대 ${eur(addT)}` : ''}`); if (ft.inst > 1) a.push(`${ft.inst}년 분할`); if (ft.bb) a.push(`바이백 ${eur(ft.bb.fee)} (${ft.bb.y0}~${ft.bb.y1} 여름)`); if (ft.so) a.push(`셀온 ${ft.so.pct}%`); return a.join(' · '); };
RL.addLabel = a => a.k === 'apps' ? `공식전 ${a.n}경기 출전` : a.k === 'title' ? '리그 우승' : '챔피언스리그 출전';
const move = (S, o, prev) => { try {
  const R0 = st(S); if (!R0) return; const d = today(S), newC = S.w.clubs[o.club], oldC = S.w.clubs[prev];
  // 떠나는 구단에 걸린 조항: 셀온은 전전 구단에 몫, 옵션·바이백은 끝
  if (R0.so && R0.so.at === prev && o.type === 'transfer' && o.fee > R0.so.base) { const v = Math.round((o.fee - R0.so.base) * R0.so.pct / 100 / 1e4) * 1e4; const to = S.w.clubs[R0.so.club]; if (to && oldC) { to.cash = (to.cash || 0) + v; oldC.cash = (oldC.cash || 0) - v; note(S, `셀온 조항 — ${to.name}이(가) 이적 차익의 ${R0.so.pct}%인 ${eur(v)}를 받는다`, 0); news(S, `${to.name}, ${S.p.name} 이적으로 셀온 수익 ${eur(v)}`); } }
  if (o.type !== 'loan' && R0.so && R0.so.at === prev) R0.so = null;
  R0.adds = (R0.adds || []).filter(a => a.at !== prev || a.done); if (R0.bb && R0.bb.at === prev && o.club !== R0.bb.club) R0.bb = null;
  if (o.type === 'transfer' && o.fee && newC && oldC) {
    const ft = (o.ft && o.ft.base === o.fee ? o.ft : null) || { base: o.fee, add: [], inst: 1 }; const first = Math.round(ft.base / ft.inst);
    newC.cash = (newC.cash || 0) - first; oldC.cash = (oldC.cash || 0) + first;
    for (let i = 1; i < ft.inst; i++) R0.fin.push({ y: S.w.year + i, from: newC.id, to: oldC.id, v: Math.round(ft.base / ft.inst), why: '이적료 분할금' });
    for (const a of ft.add) R0.adds.push(Object.assign({ at: newC.id, from: oldC.id, d0: d, done: false }, a));
    if (ft.bb) R0.bb = Object.assign({ at: newC.id }, ft.bb); if (ft.so) R0.so = { club: ft.so.club, pct: ft.so.pct, base: ft.base, at: newC.id };
    const last = S.clubsJoined[S.clubsJoined.length - 1]; if (last && last.club === o.club) last.ft = ft;
    if (ft.add.length || ft.inst > 1 || ft.bb || ft.so) news(S, `${newC.name}, ${S.p.name} 이적 세부 — ${RL.termsText(ft)}`);
  }
  // 적응: 다른 나라로 옮기면 새로 시작
  RL.adaptStart(S, prev, o.club);
  // 컵 출전 제한·유럽대회 등록: 시즌 중 이적이면 새로 판정
  if (S.ss) { S.ss.reg = null; }
} catch (e) { console.error(e); } };
const sum0 = GM.sumMove, mid0 = GM.midMove, dw0 = GM.decideWindow;
const pre = (S, o) => { try { if (S.wc && o) RL.terms(S, o); } catch (e) { console.error(e); } }; // 조항은 떠나기 전(지금 구단 기준)에 정한다
GM.sumMove = function (S, o) { const prev = S.car.club; pre(S, o); const r = sum0.apply(this, arguments); move(S, o, prev); return r; };
GM.midMove = function (S, o) { if (TX.seasonOver(S)) return GM.sumMove(S, o); const prev = S.car.club; pre(S, o); const r = mid0.apply(this, arguments); move(S, o, prev); return r; };
GM.decideWindow = function (S, d) { const prev = S.car.club, o = d && d.kind === 'offer' && S.offers ? S.offers[d.i] : null;
  if (o && S.wc) { const b = RL.check(S, o); if (b && b.length) { note(S, `${cname(S, o.club)} 이적 무산 — ${b.map(x => x.why).join(' · ')}`, -1); d = { kind: 'stay' }; } else pre(S, o); }
  const r = dw0.call(this, S, d); if (o && S.wc && S.car.club === o.club && prev !== o.club) move(S, o, prev); return r; };
// 옵션 달성 · 분할금 · 바이백 발동
function addsTick(S) {
  const R0 = st(S); const L = (R0.adds || []).filter(a => !a.done && a.at === S.car.club); if (!L.length) return;
  const apps = RL.appsAt(S, S.car.club);
  for (const a of L) {
    let ok = false; if (a.k === 'apps') ok = apps >= a.n; else if (a.k === 'ucl') ok = ((S.ss && S.ss.matches) || []).some(m => m.played && m.comp === 'cont' && /챔피언스/.test(m.compName || '') && (m.club || S.ss.club) === a.at);
    if (!ok) continue; a.done = today(S); const b = S.w.clubs[a.at], f = S.w.clubs[a.from]; if (b && f) { b.cash = (b.cash || 0) - a.v; f.cash = (f.cash || 0) + a.v; }
    note(S, `이적 옵션 달성 (${RL.addLabel(a)}) — ${cname(S, a.at)}이(가) ${cname(S, a.from)}에 ${eur(a.v)} 추가 지급`, 1); news(S, `${S.p.name} 이적 옵션 달성 — ${cname(S, a.from)} ${eur(a.v)} 추가 수입`);
  }
}
RL.appsAt = function (S, club) { let n = 0; const R0 = st(S), d0 = ((R0.adds || []).find(a => a.at === club) || {}).d0 || 0;
  for (const h of S.hist || []) for (const x of h.log || []) if (x.cl === club && x.mi > 0 && x.d >= d0 && !['youth', 'nt', 'ntY'].includes(x.c)) n++;
  for (const m of (S.ss && S.ss.matches) || []) if (m.played && (m.club || S.ss.club) === club && m.d >= d0 && !['youth', 'nt', 'ntY'].includes(m.comp)) n++; return n; };
RL.seasonEnd = function (S) { // 시즌 마무리(computeAwards 뒤): 리그 우승 옵션
  const R0 = st(S); if (!R0) return; const ss = S.ss; if (!ss) return;
  const won = (ss.trophies || []).some(t => (t.k || t.kind) === 'league' || /리그 우승|우승 — 리그/.test(t.t || t.name || '')) || (ss.lgDone && ss.lgDone.t && ss.lgDone.t[0] && ss.lgDone.t[0][0] === ss.club);
  if (won) for (const a of R0.adds || []) if (!a.done && a.k === 'title' && a.at === ss.club) { a.done = today(S); const b = S.w.clubs[a.at], f = S.w.clubs[a.from]; if (b && f) { b.cash -= a.v; f.cash = (f.cash || 0) + a.v; } note(S, `이적 옵션 달성 (리그 우승) — ${cname(S, a.from)}에 ${eur(a.v)} 추가 지급`, 1); }
};
function finTick(S) { const R0 = st(S), y = S.w.year; R0.fin = (R0.fin || []).filter(x => { if (x.y > y) return true; const a = S.w.clubs[x.from], b = S.w.clubs[x.to]; if (a && b) { a.cash = (a.cash || 0) - x.v; b.cash = (b.cash || 0) + x.v; } return false; }); }
function bbTick(S, d) {
  const R0 = st(S), B = R0.bb; if (!B || B.at !== S.car.club || S.car.status !== 'first') return; const y = S.w.year;
  if (y > B.y1) { R0.bb = null; note(S, `${cname(S, B.club)}의 바이백 기간이 끝났다`, 0); return; }
  if (y < B.y0 || B.tried === y) return; const tw = C.txWindowAt ? C.txWindowAt(d) : null; if (!tw || tw.kind !== 'summer' || tw.d1 - d > 40) return;
  B.tried = y; const last = (S.hist || [])[S.hist.length - 1], good = last && last.club === S.car.club && (last.rating || 0) >= 7.2 && (last.total || {}).apps >= 20;
  const pv = TX.pv(S), c = S.w.clubs[B.club]; if (!c || !(good && pv >= c.str - 4) && !(pv >= c.str)) return;
  if (R() > (good ? .6 : .35)) return;
  const X = TX.st(S); if (X.deals.some(o => o.club === B.club && !o.dead && !o.done)) return;
  const o = TX.mk(S, B.club, { fee: B.fee, bo: 1 }); if (!o) return;
  o.fee = B.fee; o.bb = 1; o.cs = { st: 'ok', bb: 1, bids: [B.fee] }; o.acc = true; o.exp = d + 14;
  note(S, `${c.name}이(가) 바이백 조항(${eur(B.fee)})을 발동했다 — 구단은 거절할 수 없고, 개인 합의만 남았다`, 1);
  news(S, `${c.name}, ${S.p.name} 바이백 발동 (${eur(B.fee)})`); TX.inbox(S, { k: 'tx', t: `${c.name} 바이백 조항 발동 — 개인 협상만 남았습니다`, go: 'tx', big: 1 });
}

// ---------- 유럽대회 명단 · 국내 컵 출전 제한 ----------
const inCont = S => C.userFixtures ? C.userFixtures(S).some(f => (f.k || f.kind) === 'E' && !f.done && f.d >= today(S)) : false;
RL.listB = S => S.p.age <= 21 && S.car.status !== 'loan' && (S.car.joined || S.w.year) <= S.w.year - 2;
function regEval(S, winter) {
  const ss = S.ss; if (!ss || !inCont(S)) return; const role = ss.role || S.lastRole || 'rotation';
  if (RL.listB(S)) { ss.reg = { e: 1, b: 1, d: today(S) }; return; }
  const late = winter && S.wc.moved && S.wc.moved.club === S.car.club && S.wc.moved.y === S.w.year;
  const p = late ? ({ key: 0, starter: .05, rotation: .25, backup: .6, reserve: .75 }[role] || .3) : ({ key: 0, starter: 0, rotation: .04, backup: .22, reserve: .5 }[role] || .1);
  const out = R() < p; ss.reg = { e: out ? 0 : 1, d: today(S), late: late ? 1 : 0 };
  const cn = cname(S, ss.club);
  if (out) { note(S, `${cn}의 유럽대회 ${late ? '겨울 신규 등록(최대 3명)' : 'A명단(25인)'}에서 빠졌다 — ${winter ? '시즌 끝까지' : '겨울 등록 변경 때까지'} 유럽대회에 나갈 수 없다`, -1); news(S, `${S.p.name}, ${cn} 유럽대회 명단 제외`, 'bad'); if (C.WC.mgrV) C.WC.mgrV(S, -.03); }
  else if (late) note(S, `${cn}이(가) 유럽대회 겨울 신규 등록 명단에 올렸다`, 1);
}
// 경기 출전 막기: season.js selection에서 부른다 (같은 날 같은 답)
RL.block = function (S, kind) {
  const ss = S.ss; if (!ss) return null;
  if (kind === 'E' && ss.reg && ss.reg.e === 0) return '유럽대회 명단 미등록';
  if ((kind === 'C' || kind === 'LC') && ss.cupT && ss.cupT[kind] && ss.cupT[kind].club !== ss.club && ss.cupT[kind].nat === natOfClub(S, S.w.clubs[ss.club])) return '컵 대회 출전 제한 (이번 시즌 다른 구단으로 출전)';
  return null;
};

// ---------- 경기 뒤 (season.js에서 부른다): 적응 보정 · 컵 출전 기록 · 이달의 기록 ----------
RL.after = function (S, rec, o) {
  const ss = S.ss; if (!ss || !rec) return;
  if (rec.played && (o.kind === 'C' || o.kind === 'LC')) { ss.cupT = ss.cupT || {}; if (!ss.cupT[o.kind]) ss.cupT[o.kind] = { club: ss.club, nat: natOfClub(S, S.w.clubs[ss.club]) }; }
  const A = st(S) && st(S).ad; if (rec.played && rec.rating && A && A.club === S.car.club && A.v < 70) { const adj = -.35 * (70 - A.v) / 60; rec.rating = +clamp(rec.rating + adj, 3.2, 10).toFixed(1); if (rec.st) rec.st.ratingSum = rec.rating; rec.adapt = Math.round(adj * 100) / 100; }
};
RL.nt = function (S, rec) { // 공식 A매치 기록 (대표팀 변경 규정)
  if (!rec || rec.comp !== 'nt' || !rec.played) return; const N = S.p.ntc = S.p.ntc || { n: 0 };
  if (rec.stage === '친선전' || /친선/.test(rec.compName || '')) return;
  N.n++; N.lastAge = S.p.age; N.lastY = S.w.year; N.nat = S.p.nat; if (/월드컵|유로|EURO|코파|아시안컵|네이션스컵|골드컵/.test(rec.compName || '') && !/예선/.test((rec.compName || '') + (rec.stage || ''))) N.maj = 1;
};

// ---------- 해외 적응 ----------
RL.adaptStart = function (S, prev, club) {
  const R0 = st(S); const c = S.w.clubs[club], pc = S.w.clubs[prev]; if (!c) return;
  const n = natOfClub(S, c), pn = pc ? natOfClub(S, pc) : S.p.nat; if (n === pn && R0.ad) { R0.ad.club = club; return; }
  const lang = RL.langOf(n), my = RL.langs(S);
  let s0 = 0; for (const l of my) s0 = Math.max(s0, sim(l, lang));
  if (n === S.p.nat || s0 >= 1) { R0.ad = null; return; }
  const same = (c.sq || []).filter(e => e[5] === S.p.nat).length, sameL = (c.sq || []).filter(e => e[5] && my.has(RL.langOf(e[5]))).length;
  const v = clamp(Math.round(24 + s0 * 45 + Math.min(3, same) * 7 + Math.min(4, sameL) * 2 - (S.p.age >= 30 ? 6 : S.p.age <= 20 ? -4 : 0)), 10, 85);
  R0.ad = { club, nat: n, lang, v, d0: today(S), mo: 0, same, sameL, lv: (R0.ad && R0.ad.lang === lang) ? R0.ad.lv : 0 };
  note(S, `${C.natName ? C.natName(n) : n} 생활 시작 — 적응도 ${v}${same ? ` · 같은 나라 동료 ${same}명` : ''} (${RL.langName(lang)})`, 0);
};
RL.LESSON = [[0, '없음', 0, 0], [1, '주 2회 수업', 2500, 7], [2, '집중 과정', 7000, 12], [3, '전담 개인 교사', 16000, 18]]; // [단계, 이름, 월 비용(€), 언어 진도/월]
RL.setLesson = (S, lv) => { const R0 = st(S); if (R0.ad) R0.ad.lv = clamp(lv | 0, 0, 3); };
function adaptMonth(S) {
  const R0 = st(S), A = R0.ad; if (!A || A.club !== S.car.club) return;
  A.mo++; const L = RL.LESSON[A.lv || 0];
  if (L[2]) { const cost = L[2]; S.p.money = (S.p.money || 0) - cost; if (C.WCL && C.WCL.led) C.WCL.led(S, 'edu', `언어 수업 (${L[1]})`, -cost); }
  R0.lang = R0.lang || {}; R0.lang[A.lang] = Math.min(100, (R0.lang[A.lang] || 0) + 4 + L[3]);
  const up = 4 + Math.min(3, A.same) + (L[3] ? Math.round(L[3] / 2.5) : 0) + (R0.lang[A.lang] >= 100 ? 6 : 0) + (C.WC.has && C.WC.has(S, 'pro') ? 1 : 0);
  const v0 = A.v; A.v = clamp(A.v + Math.round(up * (C.WC.agLifeAdapt ? C.WC.agLifeAdapt(S) : 1)), 0, 100); // v73: 에이전트 생활 단계만큼 빨리
  if (R0.lang[A.lang] >= 100 && !A.fluent) { A.fluent = 1; note(S, `${RL.langName(A.lang)}를 유창하게 하게 됐다 — 동료·감독과 소통이 편해졌다`, 1); if (C.WC.mgrV) C.WC.mgrV(S, .05); }
  if (v0 < 70 && A.v >= 70) note(S, `${C.natName ? C.natName(A.nat) : A.nat} 생활에 적응했다 (적응도 ${A.v})`, 1);
}
RL.adaptText = v => v >= 85 ? '완전히 녹아들었다' : v >= 70 ? '적응했다' : v >= 50 ? '적응하는 중' : v >= 30 ? '아직 낯설다' : '많이 힘들어한다';

// ---------- 이중국적 · 대표팀 ----------
const HER = { KOR: [['USA', .3], ['JPN', .12], ['CAN', .12], ['GER', .1], ['AUS', .12], ['ENG', .08]], JPN: [['BRA', .3], ['USA', .2], ['KOR', .15]], BRA: [['ITA', .35], ['POR', .35], ['ESP', .15], ['GER', .1]], ARG: [['ITA', .5], ['ESP', .35]], URU: [['ITA', .4], ['ESP', .4]],
  FRA: [['ALG', .2], ['MAR', .2], ['SEN', .15], ['POR', .15], ['CIV', .1], ['CMR', .1], ['MLI', .1], ['COD', .1]], ENG: [['IRL', .35], ['SCO', .15], ['WAL', .15], ['JAM', .2], ['NGA', .15], ['GHA', .1]], GER: [['TUR', .3], ['POL', .2], ['CRO', .1], ['GHA', .1], ['KOS', .1]],
  ESP: [['ARG', .2], ['MAR', .2], ['DOM', .1], ['EQG', .1]], NED: [['MAR', .35], ['SUR', .35], ['CUW', .2]], BEL: [['MAR', .35], ['COD', .35]], POR: [['CPV', .3], ['BRA', .3], ['ANG', .2]], USA: [['MEX', .35], ['ENG', .15], ['GER', .15], ['ITA', .1]], SUI: [['KOS', .3], ['ALB', .3], ['ITA', .2]],
  ITA: [['ARG', .3], ['BRA', .3]], MAR: [['FRA', .4], ['NED', .25], ['BEL', .2], ['ESP', .15]], ALG: [['FRA', .7]], SEN: [['FRA', .6]], NGA: [['ENG', .5], ['USA', .2]], GHA: [['ENG', .4], ['GER', .3]], CAN: [['ENG', .2], ['ITA', .2], ['JAM', .2]], AUS: [['ENG', .3], ['CRO', .2], ['GRE', .2]] };
RL.ensureElig = function (S) {
  const p = S.p; if (p.elig) return p.elig; const L = HER[p.nat] || [], r = seed('el' + p.name + p.born + p.nat); p.elig = [];
  if (L.length && r < .5) { let x = seed('el2' + p.name) * L.reduce((a, b) => a + b[1], 0); for (const [n, w] of L) { x -= w; if (x <= 0) { p.elig.push({ n, why: seed('w' + p.name) < .5 ? '어머니 쪽' : '할아버지 쪽' }); break; } } }
  return p.elig;
};
RL.canSwitch = function (S) { // FIFA 2020: 공식 A매치 3경기 이하 · 모두 21세 전 · 마지막 경기 뒤 3년 · 본선 무대 출전 없음 (공식 A매치가 없으면 언제든)
  const N = S.p.ntc || { n: 0 };
  if (!N.n) return { ok: 1, why: '공식 A매치 출전이 없어 바꿀 수 있습니다' };
  if (N.n <= 3 && (N.lastAge || 99) <= 20 && !N.maj && S.w.year - (N.lastY || 0) >= 3) return { ok: 1, why: '21세 전 공식 A매치 3경기 이하 · 3년 경과로 한 번 바꿀 수 있습니다' };
  return { ok: 0, why: N.maj ? '메이저 대회 본선에 나가 대표팀을 바꿀 수 없습니다' : N.n > 3 ? `공식 A매치 ${N.n}경기로 대표팀이 확정됐습니다` : (N.lastAge || 99) > 20 ? '21세 이후 공식 A매치에 나가 대표팀이 확정됐습니다' : `마지막 공식 A매치 뒤 3년이 지나야 합니다 (${(N.lastY || 0) + 3}년부터)` };
};
RL.switchNat = function (S, n) {
  const p = S.p; if (!n || n === p.nat) return { no: 1 }; const ok = RL.canSwitch(S); if (!ok.ok) return { no: 1, why: ok.why };
  if (S.p.switched) return { no: 1, why: '대표팀은 한 번만 바꿀 수 있습니다' };
  const old = p.nat; p.nat2 = [...new Set((p.nat2 || []).concat(old))].filter(x => x !== n); p.nat = n; p.switched = { from: old, y: S.w.year };
  p.ntc = { n: 0 }; const ss = S.ss; if (ss) { ss.nt = null; ss.ntEvalD = null; if (ss.pools && ss.pools[n] && C.nationStrength) ss.ntStr = C.nationStrength(ss.pools[n]); }
  note(S, `대표팀을 ${C.natName(n)}(으)로 바꿨다 — ${C.natName(old)} 여권은 그대로 있다`, 0); news(S, `${p.name}, ${C.natName(old)} 대신 ${C.natName(n)} 대표팀 선택`, 'transfer');
  return { ok: 1 };
};
RL.addElig = function (S, n, why) { const p = S.p; RL.ensureElig(S); if (!n || n === p.nat || p.elig.some(x => x.n === n)) return { no: 1 }; if (p.eligSet) return { no: 1, why: '가족 국적은 한 번만 등록할 수 있습니다' }; if (p.age > 18) return { no: 1, why: '18세까지만 등록할 수 있습니다' }; p.elig.push({ n, why: why || '가족' }); p.eligSet = 1; return { ok: 1 }; };
RL.passport = function (S, n) { const p = S.p; if ((p.nat2 || []).includes(n)) return { no: 1 }; p.nat2 = (p.nat2 || []).concat(n); note(S, `${C.natName(n)} 여권을 받았다${EU.has(n) ? ' — EU 선수로 등록할 수 있다' : ''}`, 1); return { ok: 1 }; };

// ---------- 시상: 이달의 선수 · 이달의 골 ----------
function monthAwards(S, d) {
  const ss = S.ss; if (!ss || S.car.status === 'youth' || !S.car.club) return; const [y, m] = C.ymd(d), pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y;
  const lg = S.w.lg[ss.lgId]; if (!lg || (lg.tier || 9) > 2) return;
  const inM = x => { const [yy, mm] = C.ymd(x.d); return yy === py && mm === pm; };
  const L = (ss.matches || []).filter(x => x.played && x.comp === 'league' && inM(x) && (x.club || ss.club) === ss.club); if (L.length < 3) return;
  const g = L.reduce((a, x) => a + ((x.st && x.st.goals) || 0), 0), as = L.reduce((a, x) => a + ((x.st && x.st.assists) || 0), 0);
  const rt = C.ratingW ? C.ratingW(L) : L.reduce((a, x) => a + (x.rating || 0), 0) / L.length;
  // 리그 전체에서 한 명 — 평점·공격 포인트가 그 달 리그 최상위여야 한다. 같은 시즌에 이미 받았으면 확률이 줄어든다
  const sh = S.rcal != null && L.every(x => x.d >= S.rcal) ? .4 : 0; // v79: 평점 척도를 세계 평점에 맞춘 만큼 기준도 내린다
  const ga = g + as * .7, sc = rt + ga * .1 + (ga >= 4 ? .15 : 0), T = 8.15 - sh - (lg.tier > 1 ? .12 : 0) + (['ENG', 'ESP', 'ITA', 'GER', 'FRA'].includes(lg.nation) ? .05 : 0);
  const won = (ss.mAw || []).filter(a => a.k === 'potm').length, R0 = st(S);
  const p = (rt >= 7.6 - sh || ga >= 4) ? clamp(1 / (1 + Math.exp(-(sc - T) * 4)) * .55 * Math.pow(.55, won), 0, .6) : 0;
  const lab = `${lg.name} 이달의 선수 (${pm}월)`;
  if (R() < p) { (ss.mAw = ss.mAw || []).push({ t: lab, k: 'potm', v: `${L.length}경기 ${g}골 ${as}도움 · 평점 ${rt.toFixed(2)}`, o: C.ovrOf(S.p) }); S.p.rep = Math.min(100, (S.p.rep || 0) + 2); note(S, `${lab} 수상 — ${L.length}경기 ${g}골 ${as}도움`, 1); news(S, `${S.p.name}, ${lab} 수상`, 'good'); }
  else if (sc >= T - .25) { const W = winnerOf(S, lg); if (W) news(S, `${lab}: ${W} — ${S.p.name}은(는) 후보에 올랐다`, 'transfer'); }
  // 이달의 골: 그 달 중거리·프리킥·발리 골
  const wn = ss.wonder || 0, w0 = R0.wM && R0.wM.y === ss.year ? R0.wM.v : 0; R0.wM = { y: ss.year, v: wn };
  if (wn > w0 && R() < Math.min(.7, .35 * (wn - w0))) { const t = `${lg.name} 이달의 골 (${pm}월)`; (ss.mAw = ss.mAw || []).push({ t, k: 'gotm', o: C.ovrOf(S.p) }); S.p.rep = Math.min(100, (S.p.rep || 0) + 1); note(S, `${t} 수상`, 1); news(S, `${S.p.name}, ${t} 수상`, 'good'); }
}
function winnerOf(S, lg) { const cl = (lg.clubs || []).map(id => S.w.clubs[id]).filter(c => c && c.sq && c.id !== S.car.club).sort((a, b) => b.str - a.str).slice(0, 5); if (!cl.length) return null; const c = cl[Math.floor(R() * cl.length)];
  const e = (c.sq || []).filter(x => ['ST', 'LW', 'RW', 'CAM', 'CF', 'CM'].includes(x[1])).sort((a, b) => b[2] - a[2])[0]; if (!e) return null; const nm = C.MD && C.MD.nameOf ? C.MD.nameOf(e[0], S) : String(e[0]); return `${nm} (${c.name})`; }
// 시즌 시상에 더한다: 이달의 상 · 선수협회상 · 팬 투표
const ca0 = C.computeAwards; C.computeAwards = function (S) {
  const aw = ca0.apply(this, arguments) || []; if (!S.wc || !S.ss) return aw; const ss = S.ss, lg = S.w.lg[ss.lgId];
  try {
    for (const a of ss.mAw || []) aw.push(a);
    if (lg && ss.lgDone && (lg.tier || 9) <= 2) {
      const ks = new Set(aw.map(a => a.k)), assoc = lg.nation === 'ENG' ? 'PFA' : lg.nation === 'ESP' ? 'AFE' : lg.nation === 'ITA' ? 'AIC' : lg.nation === 'GER' ? 'VDV' : lg.nation === 'FRA' ? 'UNFP' : '선수협회';
      const r1 = seed('pfa' + ss.label + S.p.name);
      if ((ks.has('mvp') && r1 < .75) || (!ks.has('mvp') && ks.has('tots') && r1 < .2)) aw.push({ t: `${assoc} 올해의 선수 (${lg.name})`, k: 'pfa' });
      else if (ks.has('young') && r1 < .8) aw.push({ t: `${assoc} 올해의 영플레이어 (${lg.name})`, k: 'pfaY' });
      const F = (S.wc.rel && S.wc.rel.fans && S.wc.rel.fans[ss.club]) || 0, L0 = (ss.agg && ss.agg.league && ss.agg.league.st) || {}, ga = (L0.goals || 0) + (L0.assists || 0) * .7;
      const fs = F * 1.5 + ga / 20 + ((S.p.rep || 0) - 50) / 60 + (ks.has('mvp') ? .6 : 0) + (ks.has('club') ? .4 : 0);
      if (fs > 1.6 && seed('fan' + ss.label + S.p.name) < clamp(fs - 1.3, .15, .8)) aw.push({ t: `${lg.name} 팬 선정 올해의 선수`, k: 'fanv' });
    }
    ss.awards = aw; RL.seasonEnd(S);
  } catch (e) { console.error(e); }
  return aw;
};

// ---------- 재정 규정: 결산 전 매각 압박 ----------
function psrTick(S, d) {
  const R0 = st(S), [, m, dd] = C.ymd(d); if (!(m === 5 && dd === 1) && !(m === 6 && dd === 1)) return; const c = S.w.clubs[S.car.club]; if (!c || S.car.status !== 'first') return;
  const f = RL.psr(S, c); if (!f || f.lv < 2) { if (R0.psr && R0.psr.club === c.id && m === 5) R0.psr = null; return; }
  if (R0.psr && R0.psr.club === c.id && R0.psr.y === S.w.year) return;
  const v = TX.val(S), role = (S.ss && S.ss.role) || 'rotation'; if (v < 8e6 && role !== 'key') return;
  R0.psr = { club: c.id, y: S.w.year, lv: f.lv, rule: f.rule };
  note(S, `${c.name}이(가) ${f.rule}을 맞추려 6월 30일 결산 전에 선수 매각을 검토한다 — 나도 대상에 올랐다`, -1);
  news(S, `${c.name}, ${f.rule} 위반 우려 — ${S.p.name} 매각설`, 'bad');
  if (C.WCL && C.WCL.of) { const L = C.WCL.of(S); if (L && L.int) for (const z of L.int) z.lv = Math.min(4, z.lv + 1); }
}

// ---------- 하루 (calendar.js dayEvents 끝에서) ----------
RL.day = function (S, d) {
  if (!S.wc || S.mode === 'world' || !S.p || !S.car) return; const R0 = st(S); if (!R0) return;
  const [y, m, dd] = C.ymd(d);
  if (!R0.init) { R0.init = 1; RL.ensureElig(S); if (!S.p.ntc) { const H = S.hist || []; const A = H.reduce((a, h) => a + (((h.ntLvl === 'A' && h.nt) || h.ntA || {}).apps || 0), 0); const lastH = [...H].reverse().find(h => (((h.ntLvl === 'A' && h.nt) || h.ntA || {}).apps || 0) > 0); S.p.ntc = { n: Math.round(A * .6), lastAge: lastH ? lastH.age : null, lastY: lastH ? lastH.y : null, maj: H.some(h => h.tourn && h.tourn.matches && h.tourn.matches.some(x => x.played)) ? 1 : 0 }; }
    if (!R0.ad && S.car.club) { const c = S.w.clubs[S.car.club]; if (c && natOfClub(S, c) !== S.p.nat) { RL.adaptStart(S, null, S.car.club); const A = R0.ad;
      // 이미 그 나라에서 보낸 시즌만큼 (이전 버전 세이브)
      if (A) { const n = (S.hist || []).filter(h => h.club && natOfClub(S, S.w.clubs[h.club]) === A.nat).length; if (n) { A.v = clamp(A.v + n * 40, 0, 100); R0.lang = R0.lang || {}; R0.lang[A.lang] = Math.min(100, (R0.lang[A.lang] || 0) + n * 50); if (R0.lang[A.lang] >= 100) A.fluent = 1; } } } } }
  if (dd === 1) { try { adaptMonth(S); } catch (e) { console.error(e); } try { monthAwards(S, d); } catch (e) { console.error(e); } try { if (C.PV) C.PV.monthly(S, d); } catch (e) { console.error(e); } } // v78: 매달 활약으로 OVR
  if (m === 7 && dd === 1) finTick(S);
  if (dd === 1 || dd === 15) addsTick(S);
  if ((m === 9 && dd === 2) || (m === 2 && dd === 2)) regEval(S, m === 2);
  bbTick(S, d); psrTick(S, d);
  // 새로 생긴 거래: 워크퍼밋이 안 되면 구단이 대부분 물러난다
  const X = TX.st(S); for (const o of X.deals) { if (o.rlChk || o.dead || o.done || o.type === 'renew') continue; o.rlChk = 1; const b = RL.check(S, o);
    if (b && b.some(x => x.k === 'wp') && !o.wpEsc && seed('wd' + o.club + S.w.year) < .6) { o.dead = 1; o.why = '워크퍼밋 기준 미달로 영입 철회'; note(S, `${cname(S, o.club)}이(가) 워크퍼밋 점수(GBE) 문제로 영입을 접었다`, -1); } }
};

// ---------- 사건 (경기 뒤 무작위) ----------
const O = (p, chip, good, eff, text, wc) => ({ p, chip, good, eff: eff || {}, text, wc });
Object.assign(WC.WEV, {
  homesick: { w: S => { const A = st(S) && st(S).ad; return A && A.club === S.car.club && A.v < 45 && A.mo >= 2 && !(S.wc.hsY === S.w.year) ? 1.6 : 0; }, build: S => { const A = st(S).ad, cost = Math.max(20000, Math.round((S.car.wage || 0) * 3 / 1e3) * 1e3); return { title: '향수병', desc: `${C.natName(A.nat)} 생활이 아직 낯섭니다. 말이 잘 통하지 않고 가족이 그립습니다.`, opts: [
    { label: '가족을 불러 함께 산다', desc: `이사·집 비용 약 ${eur(cost)}`, out: [O(1, '마음이 한결 편해졌다', 1, { money: -cost }, null, { rl: { adapt: 14, hs: 1 } })] },
    { label: '참고 버틴다', desc: '훈련에 더 집중한다', out: [O(.55, '조금씩 익숙해졌다', 0, {}, null, { rl: { adapt: 4, hs: 1 } }), O(1, '경기에서도 표정이 어두웠다', -1, { form: -1, formWhy: '향수병' }, null, { rl: { adapt: 2, hs: 1 } })] },
    { label: '감독에게 며칠 휴가를 부탁한다', desc: '고향에 다녀온다', out: [O(.7, '다녀온 뒤 힘이 났다', 1, {}, null, { mgr: -.03, rl: { adapt: 9, hs: 1 } }), O(1, '감독이 내켜 하지 않았다', -1, {}, null, { mgr: -.08, rl: { adapt: 6, hs: 1 } })] }] }; } },
  fedCall: { w: S => { const p = S.p; if (!p.elig || !p.elig.length || p.switched || S.wc.fedY === S.w.year || !RL.canSwitch(S).ok) return 0; const o = C.ovrOf(p); const nt = S.ss && S.ss.nt && S.ss.nt.lvl === 'A'; return o >= 70 && !nt ? 1.2 : o >= 74 ? .5 : 0; },
    build: S => { const E = S.p.elig.find(x => x.n !== S.p.nat) || S.p.elig[0], n = E.n, M = C.ntMgrOf ? C.ntMgrOf(S.w, n) : null; return { title: `${C.natName(n)} 축구협회의 제안`, desc: `${E.why} 혈통으로 ${C.natName(n)} 대표팀 자격이 있습니다. ${M ? M.n + ' 감독이' : '협회가'} 직접 연락해 대표팀에서 뛰어 달라고 합니다. (지금 ${C.natName(S.p.nat)} 공식 A매치 ${(S.p.ntc || {}).n || 0}경기 · FIFA 랭킹 ${RL.fifaRank(S.p.nat)}위 → ${RL.fifaRank(n)}위)`, opts: [
      { label: `${C.natName(n)} 대표팀을 택한다`, desc: '국적 변경 신청 (한 번뿐)', out: [O(1, `${C.natName(n)} 대표 선수가 됐다`, 1, { rep: 2 }, null, { rl: { sw: n, fed: 1 } })] },
      { label: `${C.natName(S.p.nat)}에 남는다`, desc: '지금 대표팀을 지킨다', out: [O(1, '지금 대표팀 팬들이 반겼다', 1, {}, null, { nt: .08, rl: { fed: 1 } })] },
      { label: '대답을 미룬다', desc: '시간을 둔다', out: [O(1, '협회가 다시 연락하겠다고 했다', 0, {}, null, { rl: { fed: 1 } })] }] }; } },
  psrTalk: { w: S => { const P = st(S) && st(S).psr; return P && P.club === S.car.club && P.y === S.w.year && !P.talk ? 2 : 0; }, build: S => { const P = st(S).psr; return { title: '단장 면담 — 재정 규정', desc: `${cname(S, P.club)} 단장이 불렀습니다. ${P.rule} 때문에 결산(6월 30일) 전에 이적료 수입이 필요하다고 합니다.`, opts: [
    { label: '좋은 제의라면 떠날 수 있다', desc: '구단 사정을 이해한다', out: [O(1, '단장이 고마워했다', 1, {}, null, { rl: { psr: 'ok' } })] },
    { label: '팔리고 싶지 않다', desc: '남고 싶다고 분명히 한다', out: [O(.6, '구단이 다른 선수부터 팔기로 했다', 1, {}, null, { fans: .05, rl: { psr: 'stay' } }), O(1, '단장이 난처해했다', -1, {}, null, { mgr: -.04, rl: { psr: 'stay' } })] }] }; } }
});
if (C.WCS && C.WCS.applyX) { const ax0 = C.WCS.applyX; C.WCS.applyX = function (S, b, x) { const r = ax0.apply(this, arguments); try { if (x && x.rl) RL.applyX(S, x.rl); } catch (e) { console.error(e); } return r; }; }
RL.applyX = function (S, x) {
  const R0 = st(S);
  if (x.adapt && R0.ad) R0.ad.v = clamp(R0.ad.v + x.adapt, 0, 100);
  if (x.hs) S.wc.hsY = S.w.year;
  if (x.fed) S.wc.fedY = S.w.year;
  if (x.sw) RL.switchNat(S, x.sw);
  if (x.psr && R0.psr) { R0.psr.talk = x.psr; if (x.psr === 'stay' && R() < .5) R0.psr.y = -1; }
};
if (C.WCL && C.WCL.LEDK) C.WCL.LEDK.edu = '언어 수업';
})(window);
