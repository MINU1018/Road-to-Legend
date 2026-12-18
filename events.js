// 터치라인 커리어 — 이벤트(확률 선택지), 결정적 순간, 이적 제안, 시상
(function (G) {
'use strict';
const C = G.TC;
const { R, rnd, rint, clamp, N, poisson, pick, wpick, shuffle, bern } = C;

// ================= 효과 적용 =================
// eff: { ovr, attrs:{k:v}, form, trust, morale, rep, money, pot, inj, susp, lon, inj, weak, skill, pos, flag, text }
const GROUPKEYS = g => C.AK.filter(k => C.AGROUP[k] === g);
function applyEffect(S, eff, src) {
  const p = S.p, out = [];
  if (!eff) return out;
  if (eff.ovr) { const o0 = C.ovrOf(p); C.applyOvrDelta(p, eff.ovr, eff.focus ? C.FOCUS[eff.focus][2] : null); out.push(['OVR', C.ovrOf(p) - o0]); }
  if (eff.attrs) for (const k in eff.attrs) { const v0 = p.a[k]; C.bump(p, k, eff.attrs[k]); out.push([C.ALABEL[k], Math.round(p.a[k]) - Math.round(v0)]); }
  if (eff.group) for (const g in eff.group) for (const k of GROUPKEYS(g)) C.bump(p, k, eff.group[g] * rnd(.6, 1.3));
  if (eff.form) { p.mods.push({ ovr: eff.form, seasons: eff.formSeasons || 1, why: eff.formWhy || (eff.form > 0 ? '상승세' : '기량 저하') }); out.push([eff.form > 0 ? '컨디션' : '기량 저하', eff.form]); }
  if (eff.trust) { S.car.trust = clamp(S.car.trust + eff.trust, 0, 100); out.push(['감독 신뢰', eff.trust]); }
  if (eff.morale) { p.morale = clamp(p.morale + eff.morale, 0, 100); }
  if (eff.rep) { let dr = eff.rep; if (dr < 0 && S.wc && C.WC && C.WC.agRepCut) dr = Math.round(dr * C.WC.agRepCut(S) * 10) / 10; p.rep = clamp(p.rep + dr, 0, 100); out.push(['명성', dr]); } // v59: 에이전트 언론 대응
  if (eff.money) { p.money += eff.money; out.push(['재산', eff.money]); if (S.wc && C.WCL && C.WCL.led) C.WCL.led(S, 'other', eff.text || '사건', eff.money); }
  if (eff.pot) {
    // 분기점 선택은 재능 한계 자체도 조금 움직인다 (커리어 통틀어 ±3 이내)
    if (p.hid.cap) { const adj = clamp((p.hid.capAdj || 0) + eff.pot * .35, -3, 3), d = adj - (p.hid.capAdj || 0); p.hid.capAdj = adj; p.hid.cap = clamp(p.hid.cap + d, 45, 97); }
    p.hid.pot = clamp(p.hid.pot + eff.pot, 40, p.hid.cap ? p.hid.cap + 1 : 99); out.push(['성장세', eff.pot]);
  }
  if (eff.peak) { p.hid.peak = clamp(p.hid.peak + eff.peak, 23, 33); out.push(['전성기', eff.peak > 0 ? '늦어짐' : '빨라짐']); }
  if (eff.top || eff.low) {
    const w = C.POSW[p.pos], ks = C.AK.filter(k => w[k] && (p.pos === 'GK' || C.AGROUP[k] !== 'GK')).sort((a, b) => p.a[b] - p.a[a]);
    if (eff.top) ks.slice(0, 3).forEach(k => { const v0 = p.a[k]; C.bump(p, k, eff.top); out.push([C.ALABEL[k], Math.round(p.a[k]) - Math.round(v0)]); });
    if (eff.low) ks.slice(-3).forEach(k => { const v0 = p.a[k]; C.bump(p, k, eff.low); out.push([C.ALABEL[k], Math.round(p.a[k]) - Math.round(v0)]); });
  }
  if (eff.lon) p.hid.lon = clamp(p.hid.lon * eff.lon, .6, 2.4);
  if (eff.injp) p.hid.inj = clamp(p.hid.inj * eff.injp, .4, 2.5);
  if (eff.inj && S.ss) { // v83: 선택으로 생긴 부상도 실제 부상 — 부상 이력·결장 기간·복귀 단계에 그대로 남는다 (짧은 관리성 휴식은 부상 이력에 넣지 않는다)
    const ss = S.ss, d = S.w && S.w.cal ? S.w.cal.d : (ss.lastDay || 0), rest = eff.injp && eff.injp < 1 && eff.inj <= 10, H = p.injHist = p.injHist || [], last = H[H.length - 1];
    const kind = eff.injK || String(src && src.chip || '부상').replace(/\s*\(\d+일\)/, '').replace(/\s*·.*$/, '') || '부상';
    if (rest) { if (!(ss.inj > 0)) ss.injDays = 0; ss.inj = Math.max(ss.inj || 0, eff.inj); ss.restD = d; out.push(['휴식', eff.inj + '일']); }
    else if (ss.inj > 0 && last && last.d === ss.injD) { const add = Math.max(0, eff.inj - ss.inj); ss.inj = Math.max(ss.inj, eff.inj); last.days += add; ss.injDays = (ss.injDays || 0) + add; if (!/악화/.test(last.kind)) last.kind += ' (악화)'; out.push(['부상 악화', '+' + add + '일']); }
    else { ss.inj = Math.max(ss.inj || 0, eff.inj); ss.injT = null; ss.injD = d; ss.injDays = eff.inj; ss.injuries = (ss.injuries || []).concat({ d, days: eff.inj, kind }); H.push({ y: ss.year, d, age: p.age, club: ss.club, comp: src && src.title ? `선택: ${src.title}` : '훈련', opp: '', days: eff.inj, kind, reinj: 0, after: [] }); out.push(['부상', eff.inj + '일']);
      if (C.news) try { C.news(S, `${p.name}, ${kind} — ${eff.inj}일 결장 예상`, 'inj', eff.inj >= 21); } catch (e) {} } }
  if (eff.susp && S.ss) { const B = S.ss.suspC = S.ss.suspC || {}; B.dom = (B.dom || 0) + eff.susp; out.push(['출전 정지', eff.susp + '경기 (국내 대회)']); }
  if (eff.weak) { p.weak = clamp(p.weak + eff.weak, 1, 5); out.push(['약발', '★' + p.weak]); }
  if (eff.skill) { p.skill = clamp(p.skill + eff.skill, 1, 5); out.push(['개인기', '★' + p.skill]); }
  if (eff.pos) { p.prevPos = p.pos; p.pos = eff.pos; out.push(['포지션', eff.pos]); }
  if (eff.flag) S.flags[eff.flag] = (S.flags[eff.flag] || 0) + 1;
  if (eff.loanReq) S.flags.loanReq = 1;
  if (eff.transferReq) S.flags.transferReq = 1;
  if (S.ss) C.updateRole(S);
  return out;
}
C.applyEffect = applyEffect;

// 결과 선택 (확률)
function rollOutcome(opt) { const r = R(); let a = 0; for (const o of opt.out) { a += o.p; if (r < a) return o; } return opt.out[opt.out.length - 1]; }
C.rollOutcome = rollOutcome;

// ================= 이벤트 목록 =================
// when: 'pre' | 'mid' | 'end'  ·  cond(S) · w(S) 가중치 · build(S) → { title, desc, img(아이콘 키), opts:[{label, desc, out:[{p, chip, good, eff, text}]}] }
const first = S => S.car.status !== 'youth' && S.car.status !== 'free';
const role = S => S.ss ? S.ss.role : 'starter';
const ageIn = (S, a, b) => S.p.age >= a && S.p.age <= b;
const isGK = S => S.p.pos === 'GK';
// 팀 성적이 기대(전력 순위)보다 얼마나 나쁜가: 양수일수록 부진
const underperf = S => {
  if (!S.ss) return 0; const lg = C.leagueOf(S); if (!lg || !S.ss.tables[lg.id]) return 0;
  const tb = C.sortTable(S.ss.tables[lg.id]); if (!tb[0] || tb[0].p < 6) return 0;
  const pos = tb.findIndex(r => r.id === S.ss.club) + 1;
  const exp = lg.clubs.slice().sort((a, b) => S.w.clubs[b].str - S.w.clubs[a].str).indexOf(S.ss.club) + 1;
  return (pos - exp) + (pos > lg.clubs.length * .8 ? 3 : 0);
};
const avgR = S => { const ms = S.ss ? S.ss.matches.filter(m => m.played && m.rating) : []; return ms.length ? ms.reduce((a, m) => a + m.rating, 0) / ms.length : 7.1; };
const eurK = v => C.fmtEUR(v);
const posFocus = S => isGK(S) ? 'keeper' : ['CB', 'CDM'].includes(S.p.pos) ? 'defense' : S.p.pos === 'ST' ? 'shooting' : ['CM', 'CAM'].includes(S.p.pos) ? 'passing' : 'dribble';

// 각 선택지는 이득과 대가가 함께 있다. 안전한 선택지는 작지만 확실한 다른 종류의 이득을 준다
const O = (p, chip, good, eff, text) => ({ p, chip, good, eff, text });
const abroad = S => { const lg = S.ss ? C.leagueOf(S) : null; return lg && lg.nation !== S.p.nat; };
const wk = S => Math.max(3000, S.car.wage || 3000);
const EVENTS = [
  { id: 'feud', when: ['mid', 'pre'], cond: first, w: 1.1, build: S => ({ title: '라커룸 불화', desc: '주전 경쟁 과정에서 동료와 언성이 높아졌습니다. 기사까지 나기 시작했습니다.', icon: 'feud', opts: [
    { label: '침묵한다', desc: '조용히 넘어간다', out: [O(1, '신뢰 +3 · 사기 −4', 0, { trust: 3, morale: -4 })] },
    { label: '실력으로 보여준다', desc: '훈련장에서 증명한다', out: [O(.55, '+1 OVR · 신뢰 +8', 1, { ovr: 1, trust: 8 }, '훈련장에서 압도적인 모습을 보여 줬습니다.'), O(.45, '기량 저하 (1시즌 −2)', -1, { form: -2, formWhy: '불화 여파' }, '무리하다 경기력까지 흔들렸습니다.')] },
    { label: '감독에게 중재 요청', desc: '공식적으로 정리한다', out: [O(.7, '신뢰 +5 · 사기 +6', 1, { trust: 5, morale: 6 }), O(.3, '동료들의 눈총 · 사기 −8', -1, { morale: -8, trust: -3 })] },
    { label: '공개적으로 반박', desc: 'SNS에 입장을 낸다', out: [O(.35, '신뢰 +10 · 명성 +3', 1, { trust: 10, rep: 3 }, '팬들이 당신 편에 섰습니다.'), O(.65, '신뢰 −15 · 벌금', -1, { trust: -15, money: -wk(S) * 2 }, '구단이 벌금을 부과했습니다.')] }] }) },
  { id: 'supp', when: ['pre', 'mid'], cond: S => S.p.age >= 18, w: .55, build: S => ({ title: '수상한 보충제', desc: '팀 닥터가 출처가 불분명한 보충제를 권합니다. 회복 속도가 확실히 빨라진다고 합니다.', icon: 'pill', opts: [
    { label: '복용한다', desc: '위험을 감수한다', out: [O(.7, '+2 OVR', 1, { ovr: 2, focus: 'physical' }), O(.3, '도핑 적발 · 10경기 정지 · 명성 −10', -1, { susp: 10, rep: -10, trust: -10 }, '도핑 검사에서 양성 반응이 나왔습니다.')] },
    { label: '거절하고 구단에 알린다', desc: '원칙대로 간다', out: [O(.8, '명성 +2 · 신뢰 +3', 1, { rep: 2, trust: 3 }), O(.2, '팀 닥터와 갈등 · 사기 −5', 0, { morale: -5 })] }] }) },
  { id: 'trainer', when: ['pre'], cond: S => S.p.money > 20000, w: 1, build: S => { const cost = clamp(Math.round(wk(S) * 52 * .08 / 1000) * 1000, 15000, 400000); const f = posFocus(S); return { title: '개인 트레이너 영입', desc: `유명 개인 트레이너가 비시즌 1대1 훈련을 제안했습니다. 비용은 ${eurK(cost)}입니다.`, icon: 'coach', opts: [
    { label: '계약한다', desc: `${eurK(cost)} 지출`, out: [O(.75, `+${S.p.age < 28 ? 2 : 1} OVR`, 1, { ovr: S.p.age < 28 ? 2 : 1, focus: f, money: -cost }), O(.25, '방식이 안 맞음 · 돈만 씀', -1, { money: -cost, morale: -4 })] },
    { label: '팀 훈련에 집중', desc: '동료들과 함께', out: [O(1, '신뢰 +4 · 사기 +4', 1, { trust: 4, morale: 4 })] }] }; } },
  { id: 'mentor', when: ['pre', 'mid'], cond: S => S.p.age <= 22, w: 1, build: S => ({ title: '베테랑의 조언', desc: '팀의 베테랑이 따로 불러 경기 운영 노하우를 알려 주겠다고 합니다.', icon: 'mentor', opts: [
    { label: '매일 따라다닌다', desc: '경험을 흡수한다', out: [O(.7, '침착성·반응 속도 상승', 1, { attrs: { composure: rint(2, 4), reactions: rint(1, 2), attPos: rint(0, 2) } }), O(.3, '스타일 충돌 · 사기 −6', -1, { morale: -6 })] },
    { label: '내 루틴을 지킨다', desc: '정중히 사양', out: [O(1, '컨디션 +1 (1시즌)', 1, { form: 1, formWhy: '자기 루틴' })] }] }) },
  { id: 'poschange', when: ['pre'], cond: S => first(S) && S.p.age <= 29 && S.p.pos !== 'GK' && (role(S) === 'backup' || role(S) === 'rotation' || R() < .25), w: 1.1, build: S => {
    const alt = { ST: ['LW', 'RW', 'CAM'], LW: ['ST', 'LM', 'CAM'], RW: ['ST', 'RM', 'CAM'], LM: ['LW', 'LB', 'CM'], RM: ['RW', 'RB', 'CM'], CAM: ['CM', 'ST', 'RW'], CM: ['CDM', 'CAM'], CDM: ['CB', 'CM'], CB: ['CDM', 'RB'], LB: ['LM', 'CB'], RB: ['RM', 'CB'] }[S.p.pos];
    const np = alt.map(ps => [ps, C.ovrOf(S.p, ps)]).sort((a, b) => b[1] - a[1])[0];
    return { title: '포지션 변경 제안', desc: `감독이 당신을 ${C.POSKO[np[0]]}(${np[0]})로 쓰고 싶어 합니다. 그 자리 능력치는 ${np[1]}입니다 (현재 ${S.p.pos} ${C.ovrOf(S.p)}).`, icon: 'tactic', opts: [
      { label: `${np[0]}로 전향`, desc: '새 포지션에서 경쟁한다', out: [O(.7, `${np[0]} 전향 · 신뢰 +10`, 1, { pos: np[0], trust: 10, ovr: 1 }), O(.3, `${np[0]} 전향 · 적응기 (1시즌 −2)`, -1, { pos: np[0], trust: 5, form: -2, formWhy: '포지션 적응' })] },
      { label: '원래 포지션 고수', desc: '지금 자리에서 경쟁', out: [O(1, '신뢰 −6 · 사기 +5', 0, { trust: -6, morale: 5 })] }] };
  } },
  { id: 'holiday', when: ['pre'], cond: S => S.p.age >= 17, w: 1.1, build: S => ({ title: '비시즌 휴가', desc: '3주간의 휴가가 주어졌습니다. 어떻게 보낼까요?', icon: 'sun', opts: [
    { label: '푹 쉰다', desc: '몸과 마음을 회복', out: [O(1, '부상 위험 감소 · 사기 +10', 1, { morale: 10, injp: .92 })] },
    { label: '개인 훈련', desc: '남들이 쉴 때 뛴다', out: [O(.55, '+1 OVR', 1, { ovr: 1 }), O(.3, '과훈련 부상 (25일)', -1, { inj: 25 }), O(.15, '효과 없이 지침 · 사기 −6', -1, { morale: -6 })] },
    { label: '고지대 전지훈련', desc: `비용 ${eurK(20000)}`, out: [O(.7, '스태미너 +3 · 가속 +1', 1, { attrs: { stamina: 3, accel: 1 }, money: -20000 }), O(.3, '고산병 · 돈만 씀', -1, { money: -20000, morale: -4 })] }] }) },
  { id: 'party', when: ['mid'], cond: S => S.p.age >= 18, w: .8, build: S => ({ title: '파티 초대', desc: '경기 이틀 전, 유명 인플루언서가 주최하는 파티에 초대받았습니다.', icon: 'party', opts: [
    { label: '참석한다', desc: '잠깐만 있다 온다', out: [O(.65, '사기 +12 · 명성 +1', 1, { morale: 12, rep: 1 }), O(.35, '스캔들 · 신뢰 −15', -1, { trust: -15, rep: -4, form: -2, formWhy: '스캔들 여파' }, '새벽 사진이 기사로 났습니다.')] },
    { label: '거절한다', desc: '경기에 집중', out: [O(1, '신뢰 +3 · 사기 −4', 0, { trust: 3, morale: -4 })] }] }) },
  { id: 'sns', when: ['mid'], cond: S => S.p.rep >= 10, w: .7, build: S => ({ title: 'SNS 논란', desc: '예전에 올린 게시물이 다시 퍼지며 논란이 커지고 있습니다.', icon: 'phone', opts: [
    { label: '공식 사과', desc: '빠르게 진화', out: [O(.85, '명성 −2', 0, { rep: -2 }), O(.15, '진정성 논란 · 명성 −6', -1, { rep: -6 })] },
    { label: '무시한다', desc: '시간이 해결', out: [O(.5, '조용히 지나감', 1, {}), O(.5, '명성 −8 · 사기 −10', -1, { rep: -8, morale: -10 })] },
    { label: '법적 대응', desc: `변호사 비용 ${eurK(40000)}`, out: [O(.6, '명예 회복 · 명성 +3', 1, { rep: 3, money: -40000 }), O(.4, '역풍 · 명성 −6', -1, { rep: -6, money: -40000 })] }] }) },
  { id: 'weakfoot', when: ['pre', 'mid'], cond: S => S.p.weak < 5 && !isGK(S), w: .9, build: S => ({ title: '약발 훈련', desc: `${S.p.foot === 'R' ? '왼발' : '오른발'} 사용이 약점으로 지적받고 있습니다.`, icon: 'boot', opts: [
    { label: '매일 따로 연습', desc: '반복 또 반복', out: [O(.4, '약발 ★+1', 1, { weak: 1 }, '이제 반대발로도 자신 있게 찹니다.'), O(.45, '아직 효과 없음', 0, {}), O(.15, '발목 통증 (12일)', -1, { inj: 12 })] },
    { label: '주발을 더 날카롭게', desc: '강점에 집중', out: [O(1, '결정력·짧은 패스·커브 +1', 1, { attrs: { finishing: 1, shortPass: 1, curve: 1 } })] }] }) },
  { id: 'skillmv', when: ['pre'], cond: S => S.p.skill < 5 && ['W', 'AM', 'ST'].includes(C.ROLE[S.p.pos]), w: .7, build: S => ({ title: '개인기 연마', desc: '스트리트 풋볼 출신 코치가 화려한 개인기를 가르쳐 주겠다고 합니다.', icon: 'boot', opts: [
    { label: '배운다', desc: '고난도 기술 습득', out: [O(.45, '개인기 ★+1 · 드리블 +2', 1, { skill: 1, attrs: { dribbling: 2, agility: 1 } }), O(.4, '드리블 +1', 0, { attrs: { dribbling: 1 } }), O(.15, '발목 부상 (18일)', -1, { inj: 18 })] },
    { label: '실용적인 플레이', desc: '간결함이 무기', out: [O(1, '침착성 +2 · 신뢰 +2', 1, { attrs: { composure: 2 }, trust: 2 })] }] }) },
  { id: 'slump', when: ['mid'], cond: S => S.ss && avgR(S) < 6.95 && S.ss.matches.filter(m => m.played).length >= 6, w: 3, build: S => ({ title: '슬럼프', desc: `최근 평균 평점 ${avgR(S).toFixed(2)}. 경기장에서 자신감이 사라졌습니다.`, icon: 'rain', opts: [
    { label: '멘탈 코치 상담', desc: `비용 ${eurK(15000)}`, out: [O(.75, '컨디션 +2 (1시즌)', 1, { form: 2, formWhy: '멘탈 회복', money: -15000 }), O(.25, '효과 미미', 0, { money: -15000 })] },
    { label: '그냥 버틴다', desc: '시간이 약', out: [O(.45, '자연 회복 · 침착성 +1', 1, { attrs: { composure: 1 } }), O(.55, '기량 저하 (1시즌 −2)', -1, { form: -2, formWhy: '슬럼프' })] },
    { label: '감독에게 휴식 요청', desc: '몇 경기 쉰다', out: [O(1, '신뢰 −5 · 사기 +10', 0, { trust: -5, morale: 10 })] }] }) },
  { id: 'rival', when: ['pre'], cond: S => first(S) && ['starter', 'key', 'rotation'].includes(role(S)), w: 1, build: S => { const c = C.clubOf(S); const nm = C.genName(pick(['BRA', 'FRA', 'ESP', 'ARG', 'NED', 'POR'])); const o = clamp(Math.round(C.effOvr(S.p) + rnd(-1, 3)), 50, 93); return { title: '경쟁자 영입', desc: `${C.jo(c.name, '이', '가')} 같은 포지션의 ${nm}(OVR ${o})를 영입했습니다.`, icon: 'swap', rival: [nm, o], opts: [
    { label: '정면 승부', desc: '주전 자리를 지킨다', out: [O(.55, '+1 OVR · 신뢰 +10', 1, { ovr: 1, trust: 10 }), O(.45, '신뢰 −10', -1, { trust: -10 })] },
    { label: '이적 요청', desc: '다음 이적시장에서 떠난다', out: [O(1, '이적 제안 증가 · 신뢰 −12', 0, { transferReq: 1, trust: -12 })] },
    ...(S.p.age <= 23 ? [{ label: '임대 요청', desc: '겨울에 임대를 떠난다', out: [O(1, '겨울 임대 제안', 0, { loanReq: 1 })] }] : [])] }; }, post: (S, b) => { const c = C.clubOf(S); c.sq.push([b.rival[0], S.p.pos, b.rival[1], rint(22, 28), b.rival[1], 'BRA']); } },
  { id: 'captain', when: ['pre'], cond: S => first(S) && S.p.age >= 24 && ['key', 'starter'].includes(role(S)) && S.car.trust >= 62 && S.car.years >= 2 && !S.flags.captain, w: 1.3, build: S => ({ title: '주장 완장', desc: '감독이 당신에게 주장을 맡기고 싶어 합니다.', icon: 'band', opts: [
    { label: '수락한다', desc: '팀의 얼굴이 된다', out: [O(.8, '침착성 +3 · 명성 +5 · 신뢰 +8', 1, { attrs: { composure: 3 }, rep: 5, trust: 8, flag: 'captain' }), O(.2, '부담감 (1시즌 −1)', -1, { form: -1, formWhy: '주장 부담', flag: 'captain' })] },
    { label: '사양한다', desc: '플레이에만 집중', out: [O(1, '컨디션 +1 (1시즌)', 1, { form: 1, formWhy: '부담 없는 플레이' })] }] }) },
  { id: 'agent', when: ['pre'], cond: S => S.p.age >= 19 && S.p.rep >= 8 && !S.flags.superAgent, w: .7, build: S => ({ title: '슈퍼 에이전트', desc: '빅클럽 이적을 여럿 성사시킨 에이전트가 계약을 제안했습니다. 수수료가 비싸고 구단과 마찰이 잦은 사람입니다.', icon: 'brief', opts: [
    { label: '계약한다', desc: '수입의 10% 수수료', out: [O(1, '이적 제안 증가 · 신뢰 −4', 1, { flag: 'superAgent', rep: 2, trust: -4 })] },
    { label: '기존 에이전트 유지', desc: '의리를 지킨다', out: [O(1, '신뢰 +4 · 사기 +3', 0, { trust: 4, morale: 3 })] }] }) },
  { id: 'raise', when: ['mid'], cond: S => first(S) && S.car.contract - S.ss.year >= 1 && avgR(S) >= 7.4, w: 1.3, build: S => ({ title: '연봉 재협상', desc: `좋은 활약(평균 평점 ${avgR(S).toFixed(2)})을 이어가는 중입니다. 연봉 인상을 요구할까요?`, icon: 'money', opts: [
    { label: '인상 요구', desc: '내 가치를 인정받는다', out: [O(.55, '급여 +40% · 계약 1년 연장', 1, { flag: 'raise' }), O(.45, '신뢰 −8', -1, { trust: -8 })] },
    { label: '지금은 축구에 집중', desc: '구단과 좋은 관계', out: [O(1, '신뢰 +5', 1, { trust: 5 })] }] }), post2: S => { if (S.flags.raise) { S.flags.raise = 0; S.car.wage = Math.round(S.car.wage * 1.4); S.car.contract += 1; } } },
  { id: 'callup', when: ['pre'], cond: S => S.car.status === 'youth' && S.p.age >= 16, w: 2.3, build: S => ({ title: '1군 훈련 합류', desc: '1군 감독이 훈련에 불렀습니다. 짧은 테스트지만 눈도장을 찍을 기회입니다.', icon: 'whistle', opts: [
    { label: '과감하게 플레이', desc: '내 장점을 보여 준다', out: [O(.55, '1군 데뷔 기회 증가 · 신뢰 +15', 1, { trust: 15, attrs: { composure: 2 } }), O(.45, '긴장한 실수 · 신뢰 −5', -1, { trust: -5, morale: -6 })] },
    { label: '실수 없이 안정적으로', desc: '무난하게', out: [O(1, '신뢰 +5', 1, { trust: 5 })] }] }) },
  { id: 'school', when: ['pre'], cond: S => ageIn(S, 16, 17), w: 1.4, build: S => ({ title: '학업과 축구', desc: '학교 성적이 떨어지고 있습니다. 부모님은 걱정이 많습니다.', icon: 'book', opts: [
    { label: '학업 병행', desc: '균형 잡힌 생활', out: [O(1, '침착성 +2 · 시야 +1 · 사기 +8', 1, { attrs: { composure: 2, vision: 1 }, morale: 8 })] },
    { label: '축구에 올인', desc: '모든 시간을 훈련에', out: [O(.65, '+2 OVR', 1, { ovr: 2 }), O(.35, '번아웃 (1시즌 −2)', -1, { form: -2, formWhy: '번아웃' })] }] }) },
  { id: 'diet', when: ['pre'], cond: S => S.p.age >= 20, w: .8, build: S => ({ title: '전담 영양사', desc: `식단과 수면을 관리해 줄 영양사를 고용할 수 있습니다. 연간 ${eurK(25000)}입니다.`, icon: 'leaf', opts: [
    { label: '고용한다', desc: '선수 생명 연장', out: [O(1, '스태미너 +2 · 노쇠화 지연', 1, { attrs: { stamina: 2 }, lon: .92, money: -25000 })] },
    { label: '혼자 공부해서 관리', desc: '돈을 아낀다', out: [O(.55, '스태미너 +1 · 노쇠화 소폭 지연', 1, { attrs: { stamina: 1 }, lon: .97 }), O(.45, '식단 실패 · 사기 −4', -1, { morale: -4 })] }] }) },
  { id: 'yoga', when: ['pre', 'mid'], cond: S => S.p.age >= 22, w: .7, build: S => ({ title: '비시즌 몸 만들기', desc: '동료들은 요가파와 웨이트파로 나뉘었습니다.', icon: 'leaf', opts: [
    { label: '요가·필라테스', desc: '유연성과 균형', out: [O(.85, '밸런스·민첩성 +2 · 부상 위험 감소', 1, { attrs: { balance: 2, agility: 2 }, injp: .92, lon: .97 }), O(.15, '효과 미미', 0, {})] },
    { label: '웨이트 트레이닝', desc: '힘을 키운다', out: [O(.8, '힘 +4 · 민첩성 −2', 0, { attrs: { strength: 4, agility: -2, accel: -1 } }), O(.2, '허리 부상 (20일)', -1, { inj: 20 })] }] }) },
  { id: 'fk', when: ['pre', 'mid'], cond: S => !isGK(S) && ['ST', 'W', 'AM', 'CM', 'FB'].includes(C.ROLE[S.p.pos]), w: .8, build: S => ({ title: '세트피스 연습', desc: '팀 훈련 후 혼자 남아 프리킥을 연습할 수 있습니다.', icon: 'ball', opts: [
    { label: '매일 100개씩', desc: '전담 키커가 목표', out: [O(.6, '프리킥 +3 · 커브 +1', 1, { attrs: { fkAcc: 3, curve: 1, penalties: 1 } }), O(.25, '프리킥 +1', 0, { attrs: { fkAcc: 1 } }), O(.15, '허벅지 피로 (10일)', -1, { inj: 10 })] },
    { label: '회복에 집중', desc: '무리하지 않는다', out: [O(1, '부상 위험 감소 · 사기 +4', 1, { injp: .94, morale: 4 })] }] }) },
  { id: 'video', when: ['mid'], cond: S => S.p.age >= 19, w: .8, build: S => ({ title: '영상 분석', desc: '분석관이 당신의 경기 장면만 모은 영상을 준비했습니다. 보기 불편한 실수도 많습니다.', icon: 'screen', opts: [
    { label: '밤새 분석한다', desc: '실수를 고친다', out: [O(.75, '반응 속도·위치 선정 상승', 1, { attrs: { reactions: 2, attPos: isGK(S) ? 0 : 2, defAware: 1, gkPos: isGK(S) ? 2 : 0 } }), O(.25, '자신감 하락 · 사기 −8', -1, { morale: -8 })] },
    { label: '좋은 장면만 본다', desc: '자신감 유지', out: [O(1, '사기 +8', 1, { morale: 8 })] }] }) },
  { id: 'bet', when: ['mid'], cond: S => S.p.age >= 19, w: .25, build: S => ({ title: '수상한 제안', desc: '모르는 사람이 경기 중 카드 하나만 받아 달라며 큰돈을 제안했습니다.', icon: 'shadow', opts: [
    { label: '즉시 구단에 신고', desc: '원칙대로', out: [O(1, '명성 +4 · 신뢰 +5', 1, { rep: 4, trust: 5 })] },
    { label: '증거를 모아 경찰에 넘긴다', desc: '조직을 잡는다', out: [O(.6, '언론의 영웅 · 명성 +9', 1, { rep: 9, trust: 4 }), O(.4, '협박에 시달림 · 사기 −14', -1, { morale: -14, form: -1, formWhy: '불안' })] }] }) },
  { id: 'charity', when: ['mid', 'pre'], cond: S => S.p.rep >= 6, w: .6, build: S => ({ title: '자선 행사', desc: '지역 아동 축구교실에서 재능 기부를 요청했습니다.', icon: 'heart', opts: [
    { label: '참여한다', desc: '휴일을 반납', out: [O(1, '명성 +3 · 사기 +6', 1, { rep: 3, morale: 6 })] },
    { label: '정중히 거절하고 쉰다', desc: '회복이 우선', out: [O(1, '부상 위험 소폭 감소', 0, { injp: .95 })] }] }) },
  { id: 'rumor', when: ['mid'], cond: S => first(S) && avgR(S) >= 7.35, w: 1.1, build: S => ({ title: '빅클럽 이적설', desc: '여러 빅클럽이 당신을 지켜보고 있다는 기사가 나왔습니다.', icon: 'news', opts: [
    { label: '현재 팀에 충성 발언', desc: '팬들의 지지', out: [O(1, '신뢰 +6 · 명성 +1', 1, { trust: 6, rep: 1 })] },
    { label: '"미래는 모른다"', desc: '여지를 남긴다', out: [O(1, '이적 제안 증가 · 신뢰 −8', 0, { transferReq: 1, trust: -8, rep: 2 })] }] }) },
  { id: 'veteran', when: ['pre'], cond: S => S.p.age >= 32, w: 1.5, build: S => ({ title: '노장의 선택', desc: '몸이 예전 같지 않다는 걸 느낍니다. 관리 방식을 바꿀 때입니다.', icon: 'clock', opts: [
    { label: '최첨단 회복 프로그램', desc: `비용 ${eurK(120000)}`, out: [O(.7, '노쇠화 크게 지연', 1, { lon: .8, money: -120000, attrs: { stamina: 2 } }), O(.3, '노쇠화 소폭 지연', 0, { lon: .94, money: -120000 })] },
    { label: '경험으로 버틴다', desc: '머리로 하는 축구', out: [O(1, '시야·침착성 +2', 1, { attrs: { vision: 2, composure: 2 } })] },
    { label: '한 번 더 불태운다', desc: '고강도 훈련 감행', out: [O(.3, '회춘 +3 OVR', 1, { ovr: 3, lon: .92 }), O(.7, '부상 (40일) · 노쇠화 가속', -1, { inj: 40, lon: 1.12 })] }] }) },
  { id: 'family', when: ['pre'], cond: S => ageIn(S, 24, 33) && !S.flags.married, w: .5, build: S => ({ title: '인생의 동반자', desc: '오래 만난 연인과 결혼을 결심했습니다.', icon: 'heart', opts: [
    { label: '시즌 전에 식을 올린다', desc: '새 출발', out: [O(1, '컨디션 +1 (1시즌) · 사기 +12', 1, { form: 1, formWhy: '신혼', morale: 12, flag: 'married', money: -50000 })] },
    { label: '시즌 끝나고', desc: '축구 먼저', out: [O(1, '신뢰 +3 · 사기 +4', 0, { trust: 3, morale: 4, flag: 'married' })] }] }) },
  { id: 'derby', when: ['mid'], cond: first, w: .9, build: S => ({ title: '더비 앞 도발', desc: '라이벌 팀 선수가 인터뷰에서 당신을 조롱했습니다.', icon: 'fire', opts: [
    { label: '무시한다', desc: '경기로 답한다', out: [O(1, '침착성 +1 · 신뢰 +2', 1, { attrs: { composure: 1 }, trust: 2 })] },
    { label: '맞받아친다', desc: '불에 기름을 붓는다', out: [O(.5, '동기부여 컨디션 +2 · 명성 +2', 1, { form: 2, formWhy: '더비 동기부여', rep: 2 }), O(.5, '흥분해 퇴장 · 2경기 정지', -1, { susp: 2, trust: -6 })] }] }) },
  { id: 'sacked', when: ['mid'], cond: S => first(S) && underperf(S) >= 4, w: 1.2, build: S => ({ title: '감독 경질', desc: '성적 부진으로 감독이 경질됐습니다. 새 감독이 부임합니다.', icon: 'whistle', opts: [
    { label: '첫 훈련부터 어필', desc: '새 감독 눈에 들기', out: [O(.6, '신뢰 +20', 1, { trust: 20 }), O(.4, '오버페이스 · 신뢰 −12', -1, { trust: -12 })] },
    { label: '조용히 적응', desc: '평소처럼', out: [O(1, '신뢰 +5', 0, { trust: 5 })] }] }), pre2: S => { S.car.trust = 50; } },
  { id: 'bench', when: ['mid'], cond: S => first(S) && ['backup', 'reserve'].includes(role(S)), w: 2.6, build: S => ({ title: '출전 시간 불만', desc: '벤치에 앉아 있는 시간이 길어지고 있습니다.', icon: 'bench', opts: [
    { label: '감독 면담', desc: '기회를 달라고 요구', out: [O(.45, '신뢰 +18', 1, { trust: 18 }), O(.55, '신뢰 −10', -1, { trust: -10 })] },
    { label: '묵묵히 훈련', desc: '언젠가 기회는 온다', out: [O(.65, '+1 OVR', 1, { ovr: 1 }), O(.35, '의욕 저하 · 사기 −10', -1, { morale: -10 })] },
    ...(S.p.age <= 25 ? [{ label: '임대 요청', desc: '겨울 이적시장에서 임대', out: [O(1, '겨울 임대 제안', 0, { loanReq: 1 })] }] : [])] }), post3: (S, b, oi, o) => { if (oi === 0 && o && o.good > 0 && S.ss) S.ss.chance = Math.max(S.ss.chance || 0, 3); } }, // 면담 성공: 다음 3경기 선발
  { id: 'injrush', when: ['mid'], cond: S => S.ss && S.ss.inj >= 20, w: 6, build: S => ({ title: '부상 복귀 시점', desc: `${S.ss.inj}일 정도 더 쉬어야 한다는 진단입니다. 팀은 당신이 빨리 돌아오길 원합니다.`, icon: 'medic', opts: [
    { label: '조기 복귀', desc: '진통제를 맞고 뛴다', out: [O(.6, '복귀 기간 절반 · 신뢰 +6', 1, { trust: 6 }), O(.4, '재발 · 기간 2배 · 성장세 하락', -1, { pot: -2 })] },
    { label: '완전히 회복', desc: '서두르지 않는다', out: [O(1, '재발 위험 없음 · 신뢰 −3', 0, { trust: -3 })] },
    ...(S.p.money > 80000 ? [{ label: '해외 최신 치료', desc: `비용 ${eurK(80000)}`, out: [O(.55, '회복 기간 1/3', 1, { money: -80000 }), O(.45, '효과 없음', -1, { money: -80000 })] }] : [])] }), post3: (S, b, oi, out) => { const lab = out.chip; if (lab.startsWith('복귀 기간 절반')) S.ss.inj = Math.round(S.ss.inj / 2); else if (lab.startsWith('재발')) S.ss.inj *= 2; else if (lab.startsWith('회복 기간 1/3')) S.ss.inj = Math.round(S.ss.inj / 3); } },
  { id: 'gkdrill', when: ['pre'], cond: isGK, w: 1.2, build: S => ({ title: '골키퍼 코치의 특별 훈련', desc: '골키퍼 코치가 지옥 훈련을 제안합니다.', icon: 'glove', opts: [
    { label: '반사신경 집중', desc: '근거리 슈팅 막기', out: [O(.7, '반사신경 +3 · 다이빙 +1', 1, { attrs: { gkReflexes: 3, gkDiving: 1 } }), O(.3, '손가락 부상 (14일)', -1, { inj: 14 })] },
    { label: '빌드업 집중', desc: '발 기술', out: [O(.8, '킥력 +3 · 짧은 패스 +2', 1, { attrs: { gkKicking: 3, shortPass: 2 } }), O(.2, '효과 미미', 0, {})] },
    { label: '컨디션 관리', desc: '무리하지 않는다', out: [O(1, '위치 선정 +1 · 부상 위험 감소', 1, { attrs: { gkPos: 1 }, injp: .94 })] }] }) },
  { id: 'interview', when: ['mid'], cond: S => S.p.rep >= 4, w: .7, build: S => ({ title: '방송 인터뷰', desc: '인기 축구 프로그램에서 당신의 목표를 묻습니다.', icon: 'mic', opts: [
    { label: '"팀 우승이 먼저"', desc: '겸손하게', out: [O(1, '신뢰 +3', 1, { trust: 3 })] },
    { label: '"발롱도르를 원한다"', desc: '야망을 드러낸다', out: [O(.55, '명성 +5 · 동기부여', 1, { rep: 5, form: 1, formWhy: '야망' }), O(.45, '조롱거리 · 사기 −10', -1, { rep: -2, morale: -10 })] }] }) },
  { id: 'heat', when: ['pre'], cond: S => S.p.age >= 23 && S.p.age <= 31, w: .45, build: S => ({ title: '비밀 특훈 캠프', desc: '은퇴한 레전드가 운영하는 비공개 캠프 초대장이 왔습니다. 강도가 상상을 초월한다고 합니다.', icon: 'fire', opts: [
    { label: '참가한다', desc: '한계를 시험', out: [O(.25, '대폭 성장 +3 OVR', 1, { ovr: 3, pot: 1 }, '완전히 다른 선수가 되어 돌아왔습니다.'), O(.45, '+1 OVR', 1, { ovr: 1 }), O(.3, '큰 부상 (70일)', -1, { inj: 70 })] },
    { label: '거절하고 가족과 휴가', desc: '무리하지 않는다', out: [O(1, '사기 +10', 1, { morale: 10 })] }] }) },
  // ----- 새 이벤트 -----
  { id: 'sponsor', when: ['pre'], cond: S => S.p.rep >= 12, w: .8, build: S => { const big = Math.round(wk(S) * 30 / 1000) * 1000, small = Math.round(big * .45 / 1000) * 1000; return { title: '축구화 스폰서 제안', desc: '글로벌 브랜드와 지역 수제화 브랜드가 동시에 연락해 왔습니다.', icon: 'boot', opts: [
    { label: '글로벌 브랜드', desc: `계약금 ${eurK(big)}`, out: [O(.75, `수입 +${eurK(big)} · 명성 +3`, 1, { money: big, rep: 3 }), O(.25, `수입 +${eurK(big)} · 축구화가 안 맞음 (1시즌 −1)`, 0, { money: big, form: -1, formWhy: '새 축구화 적응' })] },
    { label: '지역 브랜드', desc: `계약금 ${eurK(small)}`, out: [O(1, `수입 +${eurK(small)} · 사기 +6 · 팬 호감`, 1, { money: small, morale: 6, rep: 1 })] },
    { label: '지금 쓰는 축구화 유지', desc: '감각이 중요하다', out: [O(1, '침착성 +1 · 컨디션 +1 (1시즌)', 0, { attrs: { composure: 1 }, form: 1, formWhy: '익숙한 장비' })] }] }; } },
  { id: 'language', when: ['pre', 'mid'], cond: S => abroad(S) && S.car.years <= 1 && !S.flags['lang_' + S.car.club] && !(C.RL && C.RL.langOK && C.RL.langOK(S)), w: 2, build: S => ({ title: '언어 장벽', desc: '새 리그에서 감독 지시를 제대로 알아듣지 못하는 일이 잦습니다.', icon: 'book', opts: [
    { label: '개인 과외', desc: `비용 ${eurK(12000)}`, out: [O(.75, '신뢰 +8 · 사기 +6', 1, { trust: 8, morale: 6, money: -12000 }), O(.25, '진도가 더딤', 0, { money: -12000, trust: 2 })] },
    { label: '동료 통역에 의존', desc: '돈은 안 든다', out: [O(1, '신뢰 −3 · 사기 −3', 0, { trust: -3, morale: -3 })] },
    { label: '같은 국적 동료와만 지낸다', desc: '마음은 편하다', out: [O(1, '사기 +8 · 신뢰 −6', 0, { morale: 8, trust: -6 })] }] }), post2: S => { S.flags['lang_' + S.car.club] = 1; } },
  { id: 'homesick', when: ['mid'], cond: S => abroad(S) && S.p.age <= 26 && !(C.RL && C.RL.adaptV && C.RL.adaptV(S) >= 60), w: .8, /* v73: 적응을 마친 선수에게는 향수병·고국 리그 이야기가 나오지 않는다 */ build: S => ({ title: '향수병', desc: '해외 생활이 길어지며 집이 그리워졌습니다. 경기력에도 영향이 오기 시작했습니다.', icon: 'heart', opts: [
    { label: '가족을 초청한다', desc: `비용 ${eurK(30000)}`, out: [O(1, '사기 +12', 1, { morale: 12, money: -30000 })] },
    { label: '이겨낸다', desc: '프로답게', out: [O(.6, '침착성 +2', 1, { attrs: { composure: 2 } }), O(.4, '기량 저하 (1시즌 −2)', -1, { form: -2, formWhy: '향수병' })] },
    { label: '고국 리그 이적을 알아본다', desc: '에이전트에게 연락', out: [O(1, '이적 제안 증가 · 신뢰 −8', 0, { transferReq: 1, trust: -8, morale: 6 })] }] }) },
  { id: 'pain', when: ['mid'], cond: S => first(S) && S.ss && S.ss.inj === 0, w: .9, build: S => ({ title: '경미한 통증', desc: '중요한 경기를 앞두고 햄스트링이 당깁니다. 의료진은 판단을 당신에게 맡겼습니다.', icon: 'medic', opts: [
    { label: '참고 뛴다', desc: '팀이 나를 필요로 한다', out: [O(.65, '신뢰 +7', 1, { trust: 7 }), O(.35, '부상 악화 (35일)', -1, { inj: 35 })] },
    { label: '한 경기 쉰다', desc: '길게 본다', out: [O(1, '짧은 휴식 (8일) · 부상 위험 감소', 0, { inj: 8, injp: .95 })] }] }) },
  { id: 'newrole', when: ['pre'], cond: S => first(S) && !isGK(S), w: .8, build: S => ({ title: '새로운 전술 역할', desc: '감독이 이번 시즌 새 전술에서 당신에게 낯선 역할을 맡기려 합니다.', icon: 'tactic', opts: [
    { label: '새 역할을 배운다', desc: '전술 이해도를 넓힌다', out: [O(.65, '시야 +2 · 위치 선정 +2 · 신뢰 +5', 1, { attrs: { vision: 2, attPos: 2, defAware: 1 }, trust: 5 }), O(.35, '혼란 (1시즌 −1)', -1, { form: -1, formWhy: '전술 적응' })] },
    { label: '익숙한 역할을 요청', desc: '내 장점을 살린다', out: [O(1, '컨디션 +1 · 신뢰 −4', 0, { form: 1, formWhy: '익숙한 역할', trust: -4 })] }] }) },
  { id: 'bulk', when: ['pre'], cond: S => S.p.age >= 18 && S.p.age <= 30 && !isGK(S), w: .8, build: S => ({ title: '체형 조절', desc: '피지컬 코치가 이번 비시즌 몸의 방향을 정하자고 합니다.', icon: 'coach', opts: [
    { label: '벌크업', desc: '몸싸움에 강하게', out: [O(1, '힘 +4 · 점프 +1 · 가속 −2', 0, { attrs: { strength: 4, jumping: 1, accel: -2, agility: -1 } })] },
    { label: '린업', desc: '가볍고 빠르게', out: [O(1, '가속 +2 · 민첩성 +2 · 힘 −3', 0, { attrs: { accel: 2, agility: 2, strength: -3 } })] },
    { label: '지금 몸 유지', desc: '밸런스 유지', out: [O(1, '스태미너 +1 · 부상 위험 소폭 감소', 0, { attrs: { stamina: 1 }, injp: .96 })] }] }) },
  { id: 'mentee', when: ['pre'], cond: S => first(S) && S.p.age >= 28, w: .7, build: S => ({ title: '유망주 멘토 요청', desc: '구단이 1군에 올라온 유망주를 맡아 달라고 부탁합니다.', icon: 'mentor', opts: [
    { label: '맡는다', desc: '시간을 들여 가르친다', out: [O(1, '신뢰 +6 · 명성 +2 · 시야 +1', 1, { trust: 6, rep: 2, attrs: { vision: 1 } })] },
    { label: '내 경기력이 먼저', desc: '정중히 거절', out: [O(1, '컨디션 +1 (1시즌) · 신뢰 −3', 0, { form: 1, formWhy: '자기 관리', trust: -3 })] }] }) },
  { id: 'fanclash', when: ['mid'], cond: S => first(S) && S.p.rep >= 5, w: .6, build: S => ({ title: '팬과의 충돌', desc: '경기 후 일부 팬들이 당신에게 거친 야유를 퍼부었습니다.', icon: 'fire', opts: [
    { label: '먼저 손을 내민다', desc: '사인과 대화', out: [O(1, '명성 +2 · 사기 −2', 1, { rep: 2, morale: -2 })] },
    { label: '골 세리머니로 응수', desc: '다음 경기에서 보여 준다', out: [O(.4, '명성 +4 · 사기 +8', 1, { rep: 4, morale: 8 }), O(.6, '도발 징계 2경기 · 명성 −4', -1, { susp: 2, rep: -4 })] },
    { label: '무시한다', desc: '반응하지 않는다', out: [O(.5, '조용히 지나감', 1, {}), O(.5, '명성 −4', -1, { rep: -4 })] }] }) },
  { id: 'bonus', when: ['pre'], cond: S => first(S) && !['nt'].includes('x'), w: .8, build: S => ({ title: '계약 조건 선택', desc: '구단이 이번 시즌 급여 구조를 고르라고 합니다.', icon: 'money', opts: [
    { label: '고정급 인상', desc: '안정적인 수입', out: [O(1, '급여 +8%', 1, { flag: 'fixedRaise' })] },
    { label: '성과급 조항', desc: '공격포인트·출전마다 보너스', out: [O(1, '시즌 끝에 성과에 따라 보너스', 0, { flag: 'perfBonus' })] }] }), post2: S => { if (S.flags.fixedRaise) { S.flags.fixedRaise = 0; S.car.wage = Math.round(S.car.wage * 1.08); } } },
  { id: 'invest', when: ['pre'], cond: S => S.p.money > 200000, w: .6, build: S => { const amt = Math.round(S.p.money * .3 / 1000) * 1000; return { title: '투자 제안', desc: `지인이 스포츠 브랜드 사업에 ${eurK(amt)}을 투자하라고 권합니다.`, icon: 'money', opts: [
    { label: '투자한다', desc: '고위험 고수익', out: [O(.45, `수익 +${eurK(Math.round(amt * .7))}`, 1, { money: Math.round(amt * .7) }), O(.35, `손실 −${eurK(Math.round(amt * .4))}`, -1, { money: -Math.round(amt * .4) }), O(.2, `사기 피해 −${eurK(amt)} · 사기 −10`, -1, { money: -amt, morale: -10 })] },
    { label: '은행에 맡긴다', desc: '안전하게', out: [O(1, `이자 +${eurK(Math.round(amt * .04))}`, 1, { money: Math.round(amt * .04) })] }] }; } },
  { id: 'growth', when: ['pre'], cond: S => ageIn(S, 16, 18) && !S.flags.grew, w: 1.4, build: S => ({ title: '성장기', desc: '최근 키가 부쩍 컸습니다. 몸의 균형이 흔들리고 있습니다.', icon: 'clock', opts: [
    { label: '근력 위주로 적응', desc: '커진 몸을 무기로', out: [O(1, '힘 +3 · 점프 +2 · 민첩성 −2', 0, { attrs: { strength: 3, jumping: 2, agility: -2, balance: -1 }, flag: 'grew' })] },
    { label: '협응력 훈련 병행', desc: `비용 ${eurK(8000)}`, out: [O(.7, '밸런스 +2 · 민첩성 +1 · 힘 +1', 1, { attrs: { balance: 2, agility: 1, strength: 1 }, money: -8000, flag: 'grew' }), O(.3, '성장통 (15일)', -1, { inj: 15, money: -8000, flag: 'grew' })] }] }), post3: S => { S.p.height += rint(2, 5); } },
  { id: 'tour', when: ['pre'], cond: first, w: .8, build: S => ({ title: '프리시즌 해외 투어', desc: '구단이 아시아·미국 투어를 떠납니다. 일정이 빡빡합니다.', icon: 'sun', opts: [
    { label: '전 경기 출전 자청', desc: '감독에게 어필', out: [O(.6, '신뢰 +8', 1, { trust: 8 }), O(.4, '피로 누적 부상 (14일)', -1, { inj: 14 })] },
    { label: '컨디션 관리', desc: '시즌 개막에 맞춘다', out: [O(1, '컨디션 +1 (1시즌)', 0, { form: 1, formWhy: '컨디션 관리' })] },
    { label: '마케팅 행사 적극 참여', desc: '팬과 스폰서', out: [O(1, '명성 +3 · 수입 소폭', 0, { rep: 3, money: Math.round(wk(S) * 2) })] }] }) },
  { id: 'number', when: ['pre'], cond: S => first(S) && S.p.num !== 10 && S.p.rep >= 15 && !S.flags.num10, w: .5, build: S => ({ title: '등번호 제안', desc: '구단이 상징적인 10번을 달아 달라고 합니다.', icon: 'band', opts: [
    { label: '10번을 단다', desc: '팀의 상징이 된다', out: [O(.7, '명성 +3 · 사기 +6', 1, { rep: 3, morale: 6, flag: 'num10' }), O(.3, '부담감 (1시즌 −1)', -1, { form: -1, formWhy: '10번의 무게', flag: 'num10' })] },
    { label: '지금 번호 유지', desc: '나만의 번호', out: [O(1, '침착성 +1', 0, { attrs: { composure: 1 } })] }] }), post2: S => { if (S.flags.num10 === 1 && S.p.num !== 10 && R() < 2) { S.p.num = 10; S.flags.num10 = 2; } } },
  { id: 'critique', when: ['mid'], cond: S => first(S) && avgR(S) < 7.25, w: .9, build: S => ({ title: '코치의 혹평', desc: '코치가 동료들 앞에서 당신의 플레이를 강하게 지적했습니다.', icon: 'whistle', opts: [
    { label: '받아들이고 고친다', desc: '자존심보다 성장', out: [O(.6, '+1 OVR', 1, { ovr: 1, focus: posFocus(S) }), O(.4, '사기 −6', -1, { morale: -6 })] },
    { label: '정면으로 반박', desc: '내 방식이 옳다', out: [O(1, '사기 +4 · 신뢰 −6', 0, { morale: 4, trust: -6 })] }] }) },
  { id: 'double', when: ['pre'], cond: S => S.p.age <= 30, w: .8, build: S => ({ title: '하루 2회 훈련', desc: '감독이 프리시즌 동안 오전·오후 2회 훈련에 참여하라고 권합니다.', icon: 'coach', opts: [
    { label: '참가한다', desc: '양으로 승부', out: [O(.55, '+1 OVR · 신뢰 +4', 1, { ovr: 1, trust: 4 }), O(.25, '효과 미미', 0, {}), O(.2, '과부하 부상 (15일)', -1, { inj: 15 })] },
    { label: '오후는 회복에 쓴다', desc: '질로 승부', out: [O(1, '노쇠화 소폭 지연 · 신뢰 −3', 0, { lon: .97, trust: -3 })] }] }) },
  { id: 'teammateinj', when: ['mid'], cond: S => first(S) && ['rotation', 'backup'].includes(role(S)), w: 1.4, build: S => ({ title: '주전 경쟁자 부상', desc: '같은 포지션 주전이 장기 부상을 당했습니다. 기회가 왔습니다.', icon: 'medic', opts: [
    { label: '기회를 잡는다', desc: '훈련에서 전력을 다한다', out: [O(.6, '신뢰 +14', 1, { trust: 14 }), O(.4, '긴장 (1시즌 −1)', -1, { form: -1, formWhy: '부담감', trust: 4 })] },
    { label: '동료를 챙긴다', desc: '병문안과 응원', out: [O(1, '사기 +6 · 신뢰 +5', 0, { morale: 6, trust: 5 })] }] }) },
  { id: 'redcard', when: ['mid'], cond: first, w: .5, build: S => ({ title: '억울한 퇴장', desc: '오심으로 퇴장을 당했습니다. 3경기 출전 정지가 내려졌습니다.', icon: 'whistle', opts: [
    { label: '항소한다', desc: '판정을 바로잡는다', out: [O(.5, '징계 철회', 1, {}), O(.5, '항소 기각 · 1경기 추가', -1, { susp: 4 })] },
    { label: '징계를 받아들인다', desc: '논란을 키우지 않는다', out: [O(1, '3경기 정지 · 신뢰 +3', 0, { susp: 3, trust: 3 })] }] }) },
  { id: 'poach', when: ['mid'], cond: S => S.car.status === 'youth' && S.p.age >= 17, w: 1.2, build: S => ({ title: '다른 구단의 접촉', desc: '다른 구단 스카우트가 유스 계약이 끝나면 데려가고 싶다고 귀띔했습니다.', icon: 'brief', opts: [
    { label: '관심을 보인다', desc: '선택지를 넓힌다', out: [O(1, '이적 제안 증가 · 신뢰 −10', 0, { transferReq: 1, trust: -10 })] },
    { label: '구단에 충성', desc: '여기서 성공한다', out: [O(1, '신뢰 +8', 1, { trust: 8 })] }] }) },
  { id: 'stream', when: ['mid'], cond: S => S.p.age >= 18 && S.p.age <= 32, w: .5, build: S => ({ title: '개인 방송 제안', desc: '플랫폼에서 개인 방송을 해 보자는 제안이 왔습니다.', icon: 'screen', opts: [
    { label: '시작한다', desc: '팬과 소통', out: [O(.7, `명성 +4 · 수입 +${eurK(20000)}`, 1, { rep: 4, money: 20000 }), O(.3, '말실수 · 명성 −4 · 신뢰 −5', -1, { rep: -4, trust: -5 })] },
    { label: '축구에 집중', desc: '사생활 보호', out: [O(1, '침착성 +1 · 사기 +3', 0, { attrs: { composure: 1 }, morale: 3 })] }] }) }
];

C.EVENTS = EVENTS;
// ---------- 이벤트 선택지 랜덤화 + 기대값 밸런스 ----------
// 효과를 하나의 점수로 환산 (주급 8주치 ≈ 1점, OVR 1 ≈ 5점)
function effValue(S, e) {
  if (!e) return 0;
  const wk = Math.max(3000, S.car.wage || 3000);
  let v = 0;
  v += (e.ovr || 0) * 5 + (e.form || 0) * 2.2 * (e.formSeasons || 1) + (e.trust || 0) * .3 + (e.morale || 0) * .12 + (e.rep || 0) * .35;
  v += (e.money || 0) / (wk * 8) + (e.pot || 0) * 3 - (e.inj || 0) * .09 - (e.susp || 0) * .7 + (e.weak || 0) * 3 + (e.skill || 0) * 2.5;
  if (e.lon) v += (1 - e.lon) * 25; if (e.injp) v += (1 - e.injp) * 15;
  if (e.attrs) for (const k in e.attrs) v += e.attrs[k] * .6;
  if (e.flag === 'superAgent') v += 4; else if (e.flag === 'raise') v += 6; else if (e.flag) v += 1.5;
  return v;
}
C.effValue = effValue;
const optEV = (S, o) => o.out.reduce((a, x) => a + x.p * effValue(S, x.eff), 0);
// 수치 흔들기: 이득은 f배, 손해는 g배
function scaleEff(e, f, g, wk) {
  if (!e) return e;
  const n = Object.assign({}, e);
  const sc = (v, int) => { const k = v >= 0 ? f : g; let x = v * k; if (int) { x = Math.round(x); if (x === 0 && v !== 0) x = Math.sign(v); } return x; };
  for (const key of ['trust', 'morale', 'rep', 'pot', 'form']) if (n[key]) n[key] = sc(n[key], true);
  if (n.ovr) { let x = Math.round(sc(n.ovr) * 2) / 2; if (x === 0) x = Math.sign(n.ovr) * .5; n.ovr = x; }
  if (n.money) n.money = Math.round(sc(n.money) / 1000) * 1000 || Math.sign(n.money) * 1000;
  if (n.inj) n.inj = Math.max(3, Math.round(n.inj * g));
  if (n.susp) n.susp = Math.max(1, Math.round(n.susp * g));
  if (n.lon) n.lon = 1 - (1 - n.lon) * (n.lon < 1 ? f : g);
  if (n.injp) n.injp = 1 - (1 - n.injp) * (n.injp < 1 ? f : g);
  if (n.attrs) { const a = {}; for (const k in n.attrs) a[k] = sc(n.attrs[k], true); n.attrs = a; }
  return n;
}
// 효과를 사람이 읽는 문구로
function effText(S, e) {
  if (!e) return '';
  const parts = [], sg = v => (v > 0 ? '+' : '−') + Math.abs(v);
  if (e.pos) parts.push(`${e.pos} 전향`);
  if (e.ovr) parts.push(`${sg(e.ovr)} OVR`);
  if (e.attrs) { const ks = Object.keys(e.attrs).filter(k => e.attrs[k]); if (ks.length) parts.push(ks.slice(0, 3).map(k => `${C.ALABEL[k]} ${sg(e.attrs[k])}`).join(' · ')); }
  if (e.form) parts.push(e.form > 0 ? `컨디션 +${e.form} (${e.formSeasons || 1}시즌)` : `기량 저하 (${e.formSeasons || 1}시즌 −${-e.form})`);
  if (e.weak) parts.push(`약발 ★${sg(e.weak)}`);
  if (e.skill) parts.push(`개인기 ★${sg(e.skill)}`);
  if (e.trust) parts.push(`신뢰 ${sg(e.trust)}`);
  if (e.rep) parts.push(`명성 ${sg(e.rep)}`);
  if (e.morale) parts.push(`사기 ${sg(e.morale)}`);
  if (e.pot) parts.push(`성장세 ${sg(e.pot)}`);
  if (e.lon) parts.push(e.lon < 1 ? '노쇠화 지연' : '노쇠화 가속');
  if (e.injp) parts.push(e.injp < 1 ? '부상 위험 감소' : '부상 위험 증가');
  if (e.inj) parts.push(`부상 ${e.inj}일`);
  if (e.susp) parts.push(`${e.susp}경기 정지`);
  if (e.money) parts.push(e.money > 0 ? `수입 ${C.fmtEUR(e.money)}` : `지출 ${C.fmtEUR(-e.money)}`);
  if (e.transferReq) parts.push('이적 제안 증가');
  if (e.loanReq) parts.push('겨울 임대 제안');
  return parts.join(' · ');
}
C.effText = effText;
// 원래 문구에서 숫자 없는 설명 부분만 남긴다 (예: '도핑 적발 · 10경기 정지' → '도핑 적발')
const descPart = chip => (chip || '').split(' · ').filter(x => !/[0-9+−\-★]/.test(x) && !/^(사기|신뢰|명성|노쇠화|부상 위험|컨디션|성장세)/.test(x)).join(' · ');
const GENERIC = [
  { label: '가족과 상의한다', desc: '서두르지 않는다', out: [{ p: 1, eff: { morale: 7 } }] },
  { label: '에이전트에게 맡긴다', desc: '전문가의 판단', out: [{ p: .6, eff: { trust: 4, rep: 1 } }, { p: .4, eff: { trust: -4, money: -15000 } }] },
  { label: '동료들 의견을 따른다', desc: '라커룸 분위기 우선', out: [{ p: .55, eff: { trust: 5, morale: 4 } }, { p: .45, eff: { morale: -5 } }] },
  { label: '하루 더 생각해 본다', desc: '결정을 미룬다', out: [{ p: .5, eff: { morale: 4 } }, { p: .5, eff: { trust: -3 } }] },
  { label: '코칭스태프에 맡긴다', desc: '구단의 판단을 따른다', out: [{ p: 1, eff: { trust: 4 } }] }
];
const NOBAL = new Set(['injrush']);
function addBonus(out, need) {
  const e = out.eff = Object.assign({}, out.eff || {});
  const keys = [['morale', .12, 20], ['trust', .3, 12], ['rep', .35, 6]].filter(k => !(e[k[0]] < 0));
  for (const [k, w, cap] of keys.sort(() => R() - .5)) { if (need <= .1) break; const add = Math.min(cap, Math.max(1, Math.round(need / w))); e[k] = (e[k] || 0) + add; need -= add * w; }
}
function balanceEvent(S, b) {
  if (NOBAL.has(b.id)) return b;
  const wk = Math.max(3000, S.car.wage || 3000);
  // 공통 선택지 추가 (40%)
  if (R() < .4 && b.opts.length < 4) { const g = pick(GENERIC); b.opts.push(JSON.parse(JSON.stringify(g))); b.opts[b.opts.length - 1].generic = true; }
  // 1) 흔들기
  for (const o of b.opts) {
    if (o.out.length > 1) {
      const d = (R() - .5) * .24; o.out[0].p = clamp(o.out[0].p + d, .1, .9);
      const rest = o.out.slice(1), rs = rest.reduce((a, x) => a + x.p, 0) || 1, left = 1 - o.out[0].p;
      rest.forEach(x => x.p = x.p / rs * left);
    }
    const f = .7 + R() * .65, g = .75 + R() * .55;
    o.out.forEach(x => { x.eff = scaleEff(x.eff, f, g, wk); });
  }
  // 2) 기대값 맞추기: 선택지마다 목표값 = 평균 + 무작위 흔들림. 성공/실패가 있으면 확률로, 결과가 하나면 크기로 맞춘다
  const ev0 = b.opts.map(o => optEV(S, o)), m = ev0.reduce((a, x) => a + x, 0) / ev0.length;
  // 각 선택지가 끌어올릴 수 있는 최대 기대값 → 모두가 닿을 수 있는 높이를 기준으로 삼는다
  const maxAch = b.opts.map((o, i) => {
    const vals = o.out.map(x => effValue(S, x.eff)), hi = Math.max(...vals);
    if (o.out.length > 1 && hi - Math.min(...vals) > .3) { const rest = vals.filter((v, j) => j !== vals.indexOf(hi)); return .88 * hi + .12 * (rest.reduce((a, x) => a + x, 0) / rest.length); }
    return ev0[i] > 0 ? ev0[i] * 1.8 : ev0[i];
  });
  const reach = maxAch.filter(x => x > Math.max(m, .3) * .35).sort((a, b) => a - b);
  const base = Math.max(.3, reach.length ? Math.min(Math.max(m, reach[0] * .75), reach[0] * .9) : m);
  const spread = Math.max(.5, Math.abs(base) * .3);
  b.opts.forEach(o => {
    const target = base + N(0, spread);
    const vals = o.out.map(x => effValue(S, x.eff));
    const hi = vals.indexOf(Math.max(...vals)), lo = vals.indexOf(Math.min(...vals));
    if (o.out.length > 1 && vals[hi] - vals[lo] > .3) {
      // 비관 분포 D0(최고 결과 8%, 중간 결과 절반이 최악으로) ↔ 낙관 분포 D1(최고 결과 85%) 사이에서 목표 기대값을 맞춘다
      const n = o.out.length, p0 = o.out.map(x => x.p);
      const D0 = p0.map((p, j) => j === hi ? .08 : j === lo ? 0 : p * .5);
      D0[lo] = 1 - D0.reduce((a, x) => a + x, 0);
      const os = p0.reduce((a, p, j) => a + (j === hi ? 0 : p), 0) || 1;
      const D1 = p0.map((p, j) => j === hi ? .85 : p / os * .15);
      const e0 = D0.reduce((a, p, j) => a + p * vals[j], 0), e1 = D1.reduce((a, p, j) => a + p * vals[j], 0);
      const t = clamp((target - e0) / ((e1 - e0) || 1), 0, 1);
      o.out.forEach((x, j) => { x.p = D0[j] + (D1[j] - D0[j]) * t; });
      void n;
      // 낙관 분포로도 모자라면 손해는 줄이고 이득은 키운다
      let gap = target - optEV(S, o);
      if (gap > .3) {
        const L = o.out[lo]; if (vals[lo] < 0) { const g = clamp(1 - gap / (-vals[lo] * L.p), .25, 1); L.eff = scaleEff(L.eff, 1, g, wk); }
        gap = target - optEV(S, o);
        const H = o.out[hi]; if (gap > .3 && vals[hi] > .2) { const f = clamp(1 + gap / (vals[hi] * H.p), 1, 2.5); H.eff = scaleEff(H.eff, f, 1, wk); }
        gap = target - optEV(S, o);
        if (gap > .3) addBonus(H, gap / (H.p || 1));
      }
    } else {
      const ev = optEV(S, o);
      if (ev > .2 && target > .2) { const k = clamp(target / ev, .5, 1.8); o.out.forEach(x => { x.eff = scaleEff(x.eff, k, 1, wk); }); }
      // 낮은 선택지는 사기·신뢰·명성 보너스를 붙여 끌어올린다
      let ev1 = optEV(S, o);
      if (ev1 < target - .3) {
        addBonus(o.out[0], (target - ev1) / (o.out[0].p || 1));
      }
      // 정수 반올림 탓에 여전히 높으면 '효과 미미' 결과를 섞어 확실한 이득을 없앤다
      const ev2 = optEV(S, o);
      if (o.out.length === 1 && ev2 > .3 && ev2 > target + .35) {
        const ps = clamp(Math.max(target, .1) / ev2, .4, .85);
        o.out[0].p = ps; o.out.push({ p: 1 - ps, eff: {}, chip: pick(['기대만큼 효과가 없었다', '별 차이 없음', '흐지부지 끝남']), good: 0 });
      }
    }
  });
  // 3) 확률은 5% 단위로, 문구 다시 쓰기
  for (const o of b.opts) {
    let tot = 0; o.out.forEach((x, j) => { x.p = j === o.out.length - 1 ? +(1 - tot).toFixed(2) : Math.max(.05, Math.round(x.p * 20) / 20); tot += x.p; });
    o.out.forEach(x => {
      const t = effText(S, x.eff), dsc = descPart(x.chip);
      x.chip = [dsc, t].filter(Boolean).join(' · ') || '변화 없음';
      const v = effValue(S, x.eff); x.good = v > .6 ? 1 : v < -.6 ? -1 : 0;
    });
    o.ev = +optEV(S, o).toFixed(1);
  }
  return b;
}
C.balanceEvent = balanceEvent;
// ================= 중요 분기점 =================
// 나이별로 한 번씩 찾아오는 커리어의 갈림길. 성장세(성장 한계)·전성기 시기·몸 상태를 크게 바꾼다
const CROSS = [
  { id: 'x16', age: [16, 16], build: S => ({ title: '아카데미 첫해, 무엇에 집중할까', desc: '코치진이 당신만의 육성 방향을 정하라고 합니다. 이 선택이 앞으로 몇 년의 성장 곡선을 좌우합니다.', icon: 'whistle', opts: [
    { label: '기본기에 미친다', desc: '볼 터치·패스·퍼스트 터치 반복', out: [O(.75, '기술 능력치 상승 · 성장세 +3', 1, { group: { DRI: 1.2, PAS: 1 }, pot: 3 }), O(.25, '지루함에 지침 · 성장세 +1 · 사기 −8', 0, { pot: 1, morale: -8 })] },
    { label: '몸부터 만든다', desc: '웨이트·스프린트', out: [O(.7, '피지컬·스피드 상승 · 성장세 +2', 1, { group: { PHY: 1.5, PAC: 1.2 }, pot: 2 }), O(.3, '성장판 무리 · 부상 위험 증가 · 성장세 +1', 0, { pot: 1, injp: 1.15 })] },
    { label: '아버지가 개인 코치를 붙인다', desc: '가족 빚을 내서 사설 레슨', out: [O(.5, '폭풍 성장 · 성장세 +5', 1, { pot: 5, ovr: 1 }), O(.5, '맞지 않는 코치 · 성장세 +1 · 사기 −10', -1, { pot: 1, morale: -10 })] },
    { label: '학업과 병행한다', desc: '축구가 전부가 아니다', out: [O(1, '성장세 −1 · 사기 +10 · 선수 생명 연장', 0, { pot: -1, morale: 10, lon: .88 })] }] }) },
  { id: 'x17', age: [17, 17], build: S => ({ title: '에이전트를 고를 시간', desc: '세 곳에서 계약하자는 연락이 왔습니다. 누가 당신의 커리어를 관리할까요?', icon: 'brief', opts: [
    { label: '초대형 에이전시', desc: '빅클럽 인맥, 대신 나는 수많은 고객 중 하나', out: [O(.6, '명성 +6 · 이적 제안 증가', 1, { rep: 6, flag: 'bigAgency' }), O(.4, '관심 밖으로 밀림 · 사기 −8', -1, { morale: -8 })] },
    { label: '가족이 직접 관리', desc: '돈보다 성장', out: [O(1, '사기 +10 · 감독 신뢰 +6 · 성장세 +1', 1, { morale: 10, trust: 6, pot: 1 })] },
    { label: '해외 명문 트라이얼', desc: '2주간 유럽 빅클럽 연습 참가', out: [O(.4, '눈도장 · 성장세 +4 · 명성 +4', 1, { pot: 4, rep: 4, flag: 'trialStar' }, '빅클럽 스카우트가 당신 이름을 적어 갔습니다.'), O(.6, '높은 벽 체감 · 성장세 +1 · 사기 −10', 0, { pot: 1, morale: -10 })] }] }) },
  { id: 'x19', age: [19, 19], build: S => ({ title: '롤모델을 정하다', desc: '프로의 문턱에서 누구의 길을 따를지 고민합니다.', icon: 'star', opts: [
    { label: '베테랑 주장을 따라다닌다', desc: '프로의 습관과 멘탈', out: [O(1, '침착성·반응 속도 상승 · 성장세 +2 · 선수 생명 연장', 1, { attrs: { composure: 3, reactions: 2 }, pot: 2, lon: .92 })] },
    { label: '팀의 슈퍼스타처럼', desc: '화려함과 자신감', out: [O(.55, '개인기 ★+1 · 명성 +5 · 성장세 +2', 1, { skill: 1, rep: 5, pot: 2 }), O(.45, '겉멋만 듦 · 감독 신뢰 −10 · 성장세 −1', -1, { trust: -10, pot: -1 })] },
    { label: '개인 퍼포먼스 코치 고용', desc: '연봉의 상당 부분을 투자', out: [O(.7, '성장세 +4 · 피지컬 상승', 1, { pot: 4, group: { PHY: 1, PAC: .8 }, money: -Math.round(Math.max(20000, (S.car.wage || 2000) * 20) / 1000) * 1000 }), O(.3, '효과는 그럭저럭 · 성장세 +1', 0, { pot: 1, money: -Math.round(Math.max(20000, (S.car.wage || 2000) * 20) / 1000) * 1000 })] }] }) },
  { id: 'x21', age: [21, 21], build: S => ({ title: '나는 어떤 선수인가', desc: '스물한 살. 이제는 색깔을 정해야 할 때라고 감독이 말합니다.', icon: 'target', opts: [
    { label: '강점을 무기로 만든다', desc: '잘하는 것만 극한까지', out: [O(1, '상위 능력치 크게 상승 · 하위 능력치 소폭 하락 · 성장세 +2', 1, { top: 3, low: -1.5, pot: 2 })] },
    { label: '빈틈없는 선수가 된다', desc: '약점을 지운다', out: [O(.8, '하위 능력치 크게 상승 · 성장세 +2', 1, { low: 4, pot: 2 }), O(.2, '어중간해짐 · 성장세 −1', -1, { low: 1.5, pot: -1 })] },
    { label: '멀티 포지션 소화', desc: '감독이 좋아하는 선수', out: [O(1, '감독 신뢰 +12 · 성장세 +1', 1, { trust: 12, pot: 1, group: { PAS: .6, DEF: .6 } })] }] }) },
  { id: 'x23', age: [23, 23], build: S => ({ title: '야망과 삶의 균형', desc: '주변에서는 지금이 가장 중요한 시기라고 말합니다. 하지만 지쳐 가는 것도 사실입니다.', icon: 'fire', opts: [
    { label: '모든 것을 축구에', desc: '새벽 훈련·식단·수면 관리', out: [O(.7, '성장세 +4 · 전성기 늦어짐', 1, { pot: 4, peak: 1 }), O(.3, '번아웃 · 성장세 +1 · 사기 −15', -1, { pot: 1, morale: -15 })] },
    { label: '균형 잡힌 삶', desc: '가족·취미·휴식', out: [O(1, '사기 +12 · 선수 생명 연장 · 성장세 +1', 1, { morale: 12, lon: .85, pot: 1 })] },
    { label: '개인 브랜드 구축', desc: '광고·SNS·사업', out: [O(1, '수입 대폭 증가 · 명성 +8 · 성장세 −2', 0, { money: Math.round(Math.max(40000, (S.car.wage || 3000) * 40) / 1000) * 1000, rep: 8, pot: -2 })] }] }) },
  { id: 'x26', age: [26, 26], build: S => ({ title: '전성기의 문턱', desc: '몸이 가장 좋을 때입니다. 이 시기를 어떻게 쓸지 결정해야 합니다.', icon: 'star', opts: [
    { label: '최첨단 스포츠 과학', desc: '수면 클리닉·혈액 분석·크라이오', out: [O(1, '전성기 늦어짐 · 노쇠화 지연 · 부상 위험 감소', 1, { peak: 1, lon: .85, injp: .85 })] },
    { label: '기술의 완성', desc: '남은 성장 여지를 쥐어짠다', out: [O(.65, '성장세 +4 · 기술 상승', 1, { pot: 4, group: { SHO: .8, PAS: .8, DRI: .8 } }), O(.35, '정체기 · 성장세 +1', 0, { pot: 1 })] },
    { label: '리더가 된다', desc: '라커룸의 중심', out: [O(1, '감독 신뢰 +15 · 명성 +5 · 침착성 +3', 1, { trust: 15, rep: 5, attrs: { composure: 3 } })] }] }) },
  { id: 'x29', age: [29, 29], build: S => ({ title: '서른을 앞두고', desc: '처음으로 몸이 예전 같지 않다는 느낌이 듭니다.', icon: 'heart', opts: [
    { label: '플레이 스타일을 바꾼다', desc: '속도 대신 위치 선정과 판단', out: [O(1, '정신 능력치 상승 · 스피드 소폭 하락 · 노쇠화 크게 지연', 1, { attrs: { attPos: 2, vision: 2, defAware: 2, composure: 2 }, group: { PAC: -1 }, lon: .78 })] },
    { label: '시간을 거스른다', desc: '고강도 훈련으로 몸 유지', out: [O(.55, '성장세 +2 · 전성기 늦어짐', 1, { pot: 2, peak: 1 }), O(.45, '몸이 버티지 못함 · 부상 40일', -1, { inj: 40, injp: 1.15 })] },
    { label: '은퇴 이후를 준비', desc: '지도자 자격증·사업', out: [O(1, '재산 증가 · 사기 +8 · 노쇠화 빨라짐', 0, { money: Math.round(Math.max(30000, (S.car.wage || 3000) * 25) / 1000) * 1000, morale: 8, lon: 1.12 })] }] }) },
  { id: 'x32', age: [32, 32], build: S => ({ title: '마지막 불꽃', desc: '얼마나 더 뛸 수 있을까요. 커리어의 마지막 장을 어떻게 쓸지 정합니다.', icon: 'fire', opts: [
    { label: '정상에서 끝까지', desc: '최고 무대를 놓지 않는다', out: [O(.5, '노쇠화 지연 · 성장세 +1', 1, { lon: .8, pot: 1 }), O(.5, '버거워짐 · 사기 −8', -1, { morale: -8 })] },
    { label: '오래 뛰는 것이 목표', desc: '몸 관리 최우선', out: [O(1, '노쇠화 크게 지연 · 부상 위험 감소', 1, { lon: .72, injp: .85 })] },
    { label: '돈과 여유', desc: '거액 제안에 귀를 연다', out: [O(1, '고액 제안 증가 · 사기 +10', 0, { flag: 'richOffers', morale: 10 })] }] }) }
];
C.CROSS = CROSS;
function drawCross(S) {
  const done = S.flags.crossDone = S.flags.crossDone || {};
  const c = CROSS.find(x => !done[x.id] && S.p.age >= x.age[0] && S.p.age <= x.age[1] && !(S.wc && x.id === 'x17')); // v60: 월드 커리어는 에이전트 탭이 따로 있다
  if (!c) return null;
  if (S.p.pos === 'GK' && c.id === 'x21') { /* GK도 동일 적용 */ }
  done[c.id] = 1;
  const b = c.build(S); b.id = c.id; b.cross = true; b.ev = { pre2: null };
  NOBAL.add(c.id);
  return b;
}
function drawEvents(S, when, n) {
  if (when === 'pre') { const x = drawCross(S); if (x) { const rest = drawEvents(S, 'pre2', Math.max(0, n - 1)); return [x].concat(rest); } }
  if (when === 'pre2') when = 'pre';
  const pool = EVENTS.filter(e => e.when.includes(when) && !(S.recentEv || []).includes(e.id) && (!e.cond || e.cond(S)));
  const out = [];
  for (let i = 0; i < n && pool.length; i++) {
    const e = wpick(pool, x => x.w); pool.splice(pool.indexOf(e), 1);
    const b = e.build(S); b.id = e.id; b.ev = e; balanceEvent(S, b); out.push(b);
  }
  S.recentEv = (S.recentEv || []).concat(out.map(e => e.id)).slice(-8);
  return out;
}
C.drawEvents = drawEvents;
// 월드 커리어(wcareer.js)가 사건 목록을 골라 쓰도록 노출
C._EVENTS = EVENTS; C._balanceEvent = balanceEvent; C._drawCross = drawCross;
function resolveEvent(S, b, oi) {
  const opt = b.opts[oi];
  const e = b.ev || EVENTS.find(x => x.id === b.id);
  if (e && e.pre2) e.pre2(S);
  const o = rollOutcome(opt);
  if (C.ach) C.ach.fire(S, "event", { good: o.good });
  const ch = applyEffect(S, o.eff, { chip: o.chip, title: b.title, good: o.good });
  if (e && e.post && oi === 0) e.post(S, b);
  if (e && e.post2) e.post2(S);
  if (e && e.post3) e.post3(S, b, oi, o);
  const log = { title: b.title, choice: opt.label, cross: b.cross ? 1 : 0, chip: o.chip, good: o.good, text: o.text || '', changes: ch, d: S.ss ? S.ss.lastDay : null };
  (S.evLog = S.evLog || []).push(Object.assign({ y: S.w.year, age: S.p.age }, log));
  return log;
}
C.resolveEvent = resolveEvent;

// ================= 결정적 순간 =================
const MTYPES = {
  ST: ['oneone', 'penalty', 'header', 'oneone', 'volley'],
  W: ['cross', 'cutin', 'dribble', 'oneone'],
  AM: ['through', 'longshot', 'freekick', 'oneone'],
  CM: ['through', 'longshot', 'freekick', 'tackle'],
  DM: ['tackle', 'block', 'through', 'longshot'],
  FB: ['cross', 'tackle', 'block'],
  CB: ['block', 'tackle', 'header'],
  GK: ['pensave', 'gk1v1', 'pensave']
};
function makeMoment(S, rec, o) {
  const p = S.p, r = C.ROLE[p.pos];
  let types = MTYPES[r].slice();
  if (S.ss.penTaker && r !== 'GK') types.push('penalty', 'penalty');
  if (S.ss.fkTaker && r !== 'GK') types.push('freekick');
  const type = pick(types);
  const minute = rint(68, 90);
  const ctx = { type, minute, score: [rec.gf, rec.ga], opp: o.oppName, comp: o.compName, stage: o.stage, oppStr: o.oppStr, d: o.d };
  const A = k => p.a[k] + C.modSum(p) * .9;
  const kq = clamp((o.oppStr - 55) / 35, 0, 1); // 상대 골키퍼/수비 수준
  ctx.gk = Math.round(clamp(58 + kq * 32 + N(0, 3), 50, 92));
  const sc = `${rec.gf}-${rec.ga}`;
  const T = {
    oneone: ['골키퍼와 1대1', '수비 뒷공간을 완벽하게 뚫었습니다. 골문 어디로 찰까요?', 'shot'],
    penalty: ['페널티킥', '페널티킥을 얻어냈습니다. 키커는 당신입니다.', 'shot'],
    volley: ['발리 기회', '크로스가 떨어집니다. 논스톱으로 때립니다. 어디로?', 'shot'],
    longshot: ['중거리 슈팅', '박스 앞에 공간이 열렸습니다. 과감하게 때립니다.', 'shot'],
    freekick: ['직접 프리킥', '아크 정면 23m 프리킥. 벽 너머로 감아 찹니다.', 'shot'],
    cutin: ['컷인 슈팅', '측면에서 안으로 파고들었습니다. 반대편 포스트가 보입니다.', 'shot'],
    header: ['코너킥 헤더', '코너킥이 올라옵니다. 어느 지점으로 뛰어들까요?', 'pick'],
    cross: ['크로스 타이밍', '측면을 돌파했습니다. 어디로 올릴까요?', 'pick'],
    through: ['킬 패스', '상대 라인이 높습니다. 누구에게 찔러줄까요?', 'pick'],
    dribble: ['1대1 돌파', '수비수가 정면에 섰습니다. 어떻게 제칠까요?', 'pick'],
    tackle: ['결정적 수비', '상대 공격수가 박스 쪽으로 돌진합니다. 어떻게 막을까요?', 'pick'],
    block: ['슈팅 각 막기', '상대가 박스 모서리에서 슈팅 자세를 잡았습니다. 어느 쪽을 막을까요?', 'pick'],
    pensave: ['페널티킥 선방', '상대에게 페널티킥이 주어졌습니다. 어디로 뜰까요?', 'goal'],
    gk1v1: ['1대1 위기', '상대 공격수가 혼자 달려옵니다.', 'pick']
  }[type];
  ctx.title = T[0]; ctx.desc = T[1]; ctx.ui = T[2];
  ctx.sub = `후반 ${minute}분 · ${sc} · ${o.oppName}전`;
  // 슈팅형: 정확도(실행 오차)
  if (ctx.ui === 'shot') {
    const skill = { oneone: A('finishing') * .7 + A('composure') * .3, penalty: A('penalties') * .75 + A('composure') * .25, volley: A('volleys') * .8 + A('composure') * .2, longshot: A('longShots') * .7 + A('shotPower') * .3, freekick: A('fkAcc') * .7 + A('curve') * .3, cutin: A('finishing') * .4 + A('curve') * .4 + A('longShots') * .2 }[type];
    ctx.skill = Math.round(skill);
    ctx.sigma = clamp((100 - skill) / 100 * ({ penalty: .26, oneone: .34, volley: .48, longshot: .52, freekick: .5, cutin: .42 }[type]), .03, .4);
    ctx.reach = { penalty: .2, oneone: .3, volley: .26, longshot: .2, freekick: .2, cutin: .22 }[type] + kq * .07;
    ctx.power = type === 'penalty' ? A('shotPower') : A('shotPower');
    ctx.wall = type === 'freekick';
  }
  // ----- 선택형 장면: 각 선택지 = 내 능력으로 해낼 확률(exec) × 그 순간의 수비 밀집도 → 성공 시 기대 보상(reward)
  // 화면에는 능력 적합도(대략)와 보상 크기만 보이고, 밀집도는 그림의 수비수 배치로 읽어야 한다
  const E = (x, base, k) => clamp(base + (x - 62) * k, .12, .9);
  const mk = (label, desc, exec, reward, extra) => Object.assign({ label, desc, exec, reward }, extra || {});
  if (type === 'header') ctx.opts = [
    mk('니어포스트로 끊는다', '먼저 닿아 방향만 바꾼다', E(A('heading') * .5 + A('accel') * .5, .5, .008), .45),
    mk('페널티 스폿에서 내려찍는다', '정면에서 힘으로 경합', E(A('heading') * .6 + A('strength') * .4 + (p.height - 182) * .4, .42, .008), .58),
    mk('파포스트로 돌아 들어간다', '수비 시야 밖에서 노린다', E(A('jumping') * .5 + A('attPos') * .5 + (p.height - 182) * .3, .32, .007), .5)];
  if (type === 'cross') { const cq = A('crossing'); ctx.opts = [
    mk('니어포스트 낮은 크로스', '빠르고 낮게 깔아 준다', E(cq, .55, .007), .38),
    mk('페널티 스폿 띄우기', '공격수 머리를 노린다', E(cq, .45, .008), .5),
    mk('파포스트로 감아 올리기', '수비 뒤 빈 공간으로', E(cq * .6 + A('curve') * .4, .36, .009), .62),
    mk('컷백', '뒤로 빼서 쇄도하는 동료에게', E(A('vision') * .5 + A('shortPass') * .5, .62, .006), .3)]; ctx.assist = true; }
  if (type === 'through') { ctx.opts = [
    mk('침투하는 스트라이커', '수비 사이로 찔러 준다', E(A('vision') * .6 + A('shortPass') * .4, .4, .009), .5),
    mk('반대편 윙어', '대각선 롱패스로 전환', E(A('longPass'), .5, .008), .41),
    mk('오버래핑 풀백', '측면으로 열어 준다', E(A('shortPass'), .6, .005), .33)]; ctx.assist = true; }
  if (type === 'dribble') ctx.opts = [
    mk('안쪽으로 접어 슈팅', '반대발로 감아 찬다', E(A('dribbling') * .5 + A('agility') * .5 + (p.weak - 3) * 4, .44, .008), .32, { own: true }),
    mk('바깥으로 치고 달리기', '속도로 제치고 크로스', E(A('sprint') * .6 + A('accel') * .4, .48, .008), .3),
    mk('개인기로 벗겨 낸다', '헛다리로 공간을 만든다', E(A('dribbling') + (p.skill - 3) * 6, .38, .009), .45, { own: true })];
  // 상대 공격수 성향 (수비·골키퍼 장면의 단서)
  const ATT = [['빠른 드리블러', '방향 전환이 잦다'], ['힘이 좋은 타깃형', '몸으로 버틴다'], ['침착한 피니셔', '서두르지 않는다'], ['슈팅이 강한 선수', '먼 거리에서도 때린다']];
  if (type === 'tackle') { const at = rint(0, 3); ctx.att = ATT[at]; const m = [[-.14, .02, .12], [.06, -.12, .02], [.04, .08, -.16], [.08, .04, -.06]][at]; ctx.opts = [
    mk('스탠딩 태클', '정확하게 공만 빼낸다', clamp(E(A('standTackle'), .5, .009) + m[0], .1, .92), 0, { risk: '실점 위험 보통', fail: .4 }),
    mk('슬라이딩 태클', '몸을 던진다', clamp(E(A('slideTackle'), .58, .008) + m[1], .1, .92), 0, { risk: '실패하면 PK·경고 위험', fail: .55, card: .45 }),
    mk('지연 수비', '동료가 올 때까지 버틴다', clamp(E(A('defAware'), .44, .01) + m[2], .1, .92), 0, { risk: '실패해도 슈팅만 허용', fail: .25 })]; }
  if (type === 'block') { ctx.foot = R() < .7 ? 'R' : 'L'; ctx.opts = [['왼쪽 각', '먼 포스트 쪽'], ['가운데', '몸으로 정면 차단'], ['오른쪽 각', '가까운 포스트 쪽']]; ctx.read = clamp(.15 + (A('defAware') - 60) * .006 + (A('interceptions') - 60) * .004, .05, .45); }
  if (type === 'gk1v1') { const at = rint(0, 3); ctx.att = ATT[at]; const m = [[.1, -.06, -.12], [.06, .02, .02], [-.14, .1, -.02], [.12, -.14, .04]][at]; ctx.opts = [
    mk('앞으로 뛰쳐나간다', '각도를 좁힌다', clamp(E(A('gkSpeed') * .6 + A('gkPos') * .4, .46, .008) + m[0], .1, .9), 0, { risk: '칩샷에 약함' }),
    mk('끝까지 버틴다', '슈팅 순간 반응', clamp(E(A('gkReflexes'), .42, .009) + m[1], .1, .9), 0, { risk: '강슛에 약함' }),
    mk('미리 몸을 던진다', '다이빙으로 블록', clamp(E(A('gkDiving'), .4, .009) + m[2], .1, .9), 0, { risk: '드리블에 약함' })]; }
  // 수비 밀집도: 그림에 수비수 수(0~2)로 표시. 0명이면 크게 유리, 2명이면 크게 불리
  if (['header', 'cross', 'through', 'dribble'].includes(type)) {
    const n = ctx.opts.length; const pres = shuffle([0, 1, 1, 2, 2, 1].slice(0, n));
    ctx.opts.forEach((o, i) => { o.def = pres[i]; o.p = clamp(o.exec * [1.4, 1, .5][o.def], .05, .95); });
  } else if (ctx.opts && type !== 'block') ctx.opts.forEach(o => { o.p = o.exec; });
  const tag = (v, hi, lo) => v >= hi ? '높음' : v >= lo ? '보통' : '낮음';
  if (ctx.opts && type !== 'block') ctx.opts.forEach(o => { o.fit = o.exec >= .6 ? '자신 있음' : o.exec >= .42 ? '보통' : '어려움'; if (o.reward) o.rewardTag = (ctx.assist ? '득점 기대 ' : '골 기대 ') + tag(o.reward, .5, .35); });
  if (type === 'pensave') { ctx.dive = clamp((A('gkDiving') + A('gkReflexes')) / 2, 30, 99); }
  return ctx;
}
function pickOpts(arr) { return arr.map(a => ({ label: a[0], desc: a[1], p: +a[2].toFixed(2), note: a[3] || '' })); }
C.makeMoment = makeMoment;

// 슈팅 판정: aim {u,v} (0~1, 골대 안 좌표), keeper 선택은 내부 랜덤
function resolveShot(mc, aim) {
  const ex = { u: aim.u + N(0, mc.sigma), v: aim.v + N(0, mc.sigma * .85) };
  const r = { aim, ex, keeper: null, ok: false, kind: '' };
  if (mc.wall && ex.v < .42 && Math.abs(ex.u - .4) < .22 && R() < .7) { r.kind = 'wall'; r.text = '벽에 맞고 나왔습니다.'; return r; }
  if (ex.u < -.015 || ex.u > 1.015 || ex.v > 1.04 || ex.v < -.1) { r.kind = 'miss'; r.text = ex.v > 1 ? '크로스바 위로 넘어갔습니다.' : '골대 옆으로 벗어났습니다.'; return r; }
  if (ex.u < .015 || ex.u > .985 || ex.v > .975) { if (R() < .55) { r.kind = 'post'; r.text = '골대를 맞고 나왔습니다!'; return r; } }
  // 키퍼 위치: 페널티는 방향 추측, 그 외 중앙에서 반응
  let k;
  if (mc.type === 'penalty') { const side = R(); k = { u: side < .4 ? .2 : side < .8 ? .8 : .5, v: R() < .6 ? .25 : .65 }; }
  else k = { u: .5 + N(0, .12), v: .4 };
  r.keeper = k;
  const dist = Math.hypot((ex.u - k.u) * 1.0, (ex.v - k.v) * .62);
  const corner = (Math.min(ex.u, 1 - ex.u) < .14 ? 1 : 0) + (ex.v > .78 ? 1 : 0);
  const base = { penalty: .1, oneone: .32, volley: .45, longshot: .66, freekick: .66, cutin: .48 }[mc.type] || .3;
  let saveP = base + (dist < mc.reach ? .55 - dist / mc.reach * .4 : 0);
  saveP -= corner * .1; saveP += ((mc.gk || 70) - 70) * .007;
  saveP = clamp(saveP, .02, .92);
  if (R() < saveP) { r.kind = 'save'; r.text = '골키퍼 선방에 막혔습니다.'; return r; }
  r.ok = true; r.kind = 'goal'; r.text = 'Goal!'; return r;
}
C.resolveShot = resolveShot;
function resolvePick(mc, i) {
  const o = mc.opts[i]; const r = { choice: i, ok: false };
  if (mc.type === 'block') {
    const shooterPick = wpick([0, 1, 2], j => mc.foot === 'R' ? [.5, .15, .35][j] : [.35, .15, .5][j]);
    r.shooter = shooterPick;
    if (shooterPick === i || R() < mc.read) { r.ok = true; r.text = '몸을 던져 슈팅을 막아냈습니다!'; }
    else { r.ok = false; r.conceded = R() < .45; r.text = r.conceded ? '반대쪽으로 꺾어 찬 슈팅이 골망을 흔들었습니다.' : '슈팅이 빗나갔습니다. 가슴을 쓸어내렸습니다.'; if (!r.conceded) r.ok = null; }
    return r;
  }
  if (mc.type === 'tackle') {
    r.ok = R() < o.p;
    if (r.ok) r.text = '깔끔하게 공을 빼앗았습니다!';
    else { r.conceded = R() < o.fail; r.card = !!o.card && R() < o.card; r.text = r.conceded ? '제치고 들어간 상대가 득점했습니다.' : '제쳐졌지만 슈팅이 빗나갔습니다.'; if (!r.conceded) r.ok = null; }
  } else if (mc.type === 'gk1v1') { r.ok = R() < o.p; r.text = r.ok ? '슈퍼 세이브!' : '상대의 슈팅이 골망을 갈랐습니다.'; r.conceded = !r.ok; }
  else {
    const exec = R() < o.p, fin = exec && R() < o.reward;
    r.exec = exec; r.ok = fin;
    if (mc.type === 'header') r.text = !exec ? '수비수가 먼저 머리를 댔습니다.' : fin ? '헤더 골!' : '헤더가 골키퍼 정면으로 갔습니다.';
    else if (mc.assist) r.text = !exec ? '패스가 수비에 걸렸습니다.' : fin ? '동료가 마무리했습니다. 도움 기록!' : '완벽한 패스였지만 동료의 슈팅이 빗나갔습니다.';
    else if (mc.type === 'dribble') { r.goal = fin && !!o.own; r.text = !exec ? '수비에 막혔습니다.' : fin ? (r.goal ? '돌파 후 직접 마무리!' : '돌파 후 크로스, 동료의 골!') : '돌파는 성공했지만 마무리가 아쉬웠습니다.'; }
    if (exec && !fin) r.ok = null;
  }
  return r;
}
C.resolvePick = resolvePick;
function resolvePenSave(mc, zone) { // zone 0~5: 위/아래 × 왼/가운데/오른
  const sz = wpick([0, 1, 2, 3, 4, 5], j => [.12, .05, .12, .3, .12, .29][j]);
  const r = { zone, shot: sz };
  if (R() < .07) { r.ok = true; r.kind = 'miss'; r.text = '상대 키커가 실축했습니다!'; return r; }
  const sameCol = (zone % 3) === (sz % 3), sameRow = Math.floor(zone / 3) === Math.floor(sz / 3);
  let p = sameCol ? (sameRow ? .62 : .32) : 0;
  if (sz % 3 === 1 && zone % 3 === 1) p = .8;
  p += (mc.dive - 70) * .006;
  r.ok = R() < clamp(p, 0, .9); r.kind = r.ok ? 'save' : 'goal';
  r.text = r.ok ? '페널티킥 선방!' : '실점했습니다.';
  return r;
}
C.resolvePenSave = resolvePenSave;
function autoMoment(S, mc) {
  if (mc.ui === 'shot') return resolveShot(mc, { u: pick([.15, .85, .3, .7, .5]), v: rnd(.15, .8) });
  if (mc.type === 'pensave') return resolvePenSave(mc, rint(0, 5));
  return resolvePick(mc, rint(0, mc.opts.length - 1));
}
C.autoMoment = autoMoment;
function applyMoment(S, rec, mc, res) {
  const st = rec.st;
  if (mc.ui === 'shot') {
    st.shots++; const xg = { penalty: .79, oneone: .38, volley: .14, longshot: .05, freekick: .06, cutin: .09 }[mc.type];
    st.xg += xg; if (mc.type !== 'penalty') st.npxg += xg; else st.penTaken++;
    if (res.kind === 'goal' || res.kind === 'save') { st.sot++; st.xgot += res.kind === 'goal' ? Math.max(xg, .5) : xg * .7; }
    if (res.ok) { st.goals++; rec.gf++; if (mc.type === 'penalty') st.penGoals++; S.car.trust = clamp(S.car.trust + 3, 0, 100); }
    (rec.shots = rec.shots || []).push({ x: mc.type === 'longshot' || mc.type === 'freekick' ? rnd(30, 70) : mc.type === 'penalty' ? 50 : rnd(38, 62), y: { penalty: 11, oneone: rnd(7, 12), volley: rnd(8, 14), longshot: rnd(20, 28), freekick: rnd(20, 25), cutin: rnd(14, 19) }[mc.type], xg, g: res.ok ? 1 : 0, t: mc.type === 'penalty' ? 'P' : mc.type === 'freekick' ? 'F' : (S.p.foot === 'L' ? 'L' : 'R'), on: res.kind === 'goal' || res.kind === 'save' ? 1 : 0, big: 1 });
    if (res.ok && (mc.type === 'longshot' || mc.type === 'freekick' || mc.type === 'volley')) S.ss.wonder = (S.ss.wonder || 0) + 1;
  } else if (mc.type === 'pensave') {
    st.sotFaced++; st.xgotFaced += .79;
    if (res.ok) { st.saves++; st.gPrev += .79; } else { rec.ga++; st.concOn++; st.cs = 0; st.gPrev -= .21; }
  } else if (mc.type === 'gk1v1') {
    st.sotFaced++; st.xgotFaced += .45;
    if (res.ok) { st.saves++; st.gPrev += .45; } else { rec.ga++; st.concOn++; st.cs = 0; st.gPrev -= .55; }
  } else if (mc.type === 'tackle' || mc.type === 'block') {
    if (res.ok) { if (mc.type === 'tackle') st.tackles++; else st.blocks++; st.defAct++; S.car.trust = clamp(S.car.trust + 2, 0, 100); }
    else { st.dribPast++; if (res.conceded) { rec.ga++; st.concOn++; st.cs = 0; } if (res.card) st.yellow = 1; }
  } else if (mc.assist || mc.type === 'dribble') {
    st.chances++;
    if (res.ok) { rec.gf++; if (res.goal) { st.goals++; st.shots++; st.sot++; st.xg += .3; st.xgot += .5; } else { st.assists++; st.xa += .35; st.bigCh++; } st.dribOk += mc.type === 'dribble' ? 1 : 0; S.car.trust = clamp(S.car.trust + 3, 0, 100); }
    if (res.ok === null && res.exec) { if (mc.assist) st.bigCh++; else st.dribOk++; }
    if (mc.type === 'dribble') st.dribAtt++;
  } else if (mc.type === 'header') {
    st.shots++; st.headShots++; st.xg += .18; st.npxg += .18; st.aerA++;
    if (res.ok) { st.goals++; st.sot++; st.xgot += .6; rec.gf++; st.aerW++; } else if (R() < .5) { st.sot++; st.xgot += .15; }
    (rec.shots = rec.shots || []).push({ x: rnd(42, 58), y: rnd(5, 10), xg: .18, g: res.ok ? 1 : 0, t: 'H', on: res.ok ? 1 : 0, big: 1 });
  }
  rec.moment = { type: mc.type, title: mc.title, ok: res.ok };
}
C.applyMoment = applyMoment;

// ================= 이적 제안 =================
// 내 선수 주급도 AI 선수와 같은 기준 (구단 수입 규모 × 팀 내 위상)
function wageFor(club, ovr, nation) {
  if (club.rev && C.aiWage) return Math.max(300, Math.round(C.aiWage(club, ovr, 25) / 100) * 100);
  const lm = { SAU: 3.2, ENG: 1.25, CHN: 1.5, USA: 1.05, TUR: 1.1, KOR: .75, IND: .6, AUS: .7, IRL: .5, ARG: .6, MEX: .9, SCO: .7 }[nation] || 1;
  return Math.round(600 * Math.exp((club.str - 55) * .17 + (ovr - club.str) * .12) * lm / 100) * 100;
}
C.wageFor = wageFor;
function perceived(S) {
  const p = S.p, last = S.hist[S.hist.length - 1];
  // v78: 월드 커리어는 '지금' 활약으로 — OVR 대신 활약 평가 수준, 지난 시즌 평점 대신 이번 시즌 팀 평균 대비 활약
  const PV = S.wc && C.PV ? C.PV.view(S) : null, o = PV ? PV.v : C.ovrOf(p);
  const lastR = last && last.total && last.total.rated >= 8 ? (last.ratingW || last.rating) : last && last.youth && last.youth.rated >= 8 ? Math.min(7.4, last.youthRating - .3) : null;
  const rating = PV ? (PV.conf > 0 ? 7.15 + (C.PV.ratingEq(S, lastR) - 7.15) * .35 : (lastR != null ? lastR : 7.05)) : (lastR != null ? lastR : 7.05);
  const pe = C.potEstimate(p);
  const aw = (last && last.awards) || [], awB = (aw.some(a => ['poty', 'mvp'].includes(a.k || a)) ? 2.5 : aw.some(a => ['tots', 'boot'].includes(a.k || a)) ? 1.5 : 0) * (PV && PV.conf > .5 ? .5 : 1); // v60: 수상은 시장 평가를 끌어올린다 (v78: 이번 시즌 활약이 충분히 쌓이면 지난 시즌 수상은 절반만)
  const lgB = last && last.club && S.w.clubs[last.club] ? clamp((S.w.clubs[last.club].str - 70) * .08, -1, 1.2) : 0;
  let v = o + clamp((rating - 7.15) * 4.2, -3, 5.5) * (1 + lgB * .2) + awB + (last && last.ballon && last.ballon <= 30 ? 2 : 0) + (p.age <= 22 ? clamp(pe.est - o, 0, 20) * .18 : 0) + p.rep * .03 + N(0, 2.4);
  if (p.age >= 31) v -= (p.age - 30) * 1.1;
  return v;
}
C.perceived = perceived; C.contractYears = (a) => contractYears(a);
// v60: 역할은 OVR만이 아니라 활약으로도 정한다 — 그 구단에서 직전·이번 시즌에 보여 준 평점·출전, 수상은 OVR 몇 점만큼의 가산이 된다
function perfEdge(S, club) {
  const H = S.hist || [], last = H[H.length - 1], car = S.car, here = club && club.id === car.club;
  // v78: 월드 커리어 — 이번 시즌 활약 평가가 쌓였으면 그것이 우선 (지금 구단에서 낸 활약은 그대로, 다른 구단 기준은 리그·팀 수준 차이만큼 조정)
  if (S.wc && C.PV && S.ss) { const V = C.PV.view(S); if (V.conf > .25) { let e = V.v - V.o; if (!here && club && club.str) e -= clamp((club.str - C.PV.teamLv(S)) * .25, -2, 3); return clamp(e, -4, 12); } }
  let b = 0;
  if (last && last.total && last.total.rated >= 10) { const r = last.ratingW || last.rating || 7.0; b += clamp((r - 7.05) * 3.6, -2, 3.5) * (last.club === (club && club.id) ? 1 : .6); if (last.club === (club && club.id) && (last.minShare || 0) >= .6) b += 1.2; }
  const aw = (last && last.awards) || []; if (aw.some(a => ['poty', 'mvp'].includes(a.k || a))) b += 2; else if (aw.some(a => ['tots', 'boot'].includes(a.k || a))) b += 1.2;
  const ss = S.ss; if (here && ss && ss.matches) { const M = ss.matches.filter(m => m.played && m.rating && !['nt', 'ntY', 'youth'].includes(m.comp)).slice(-12); if (M.length >= 6) { const r = C.ratingW(M); b += clamp((r - 7.1) * 2.4, -1.5, 2); } }
  return clamp(b, -3, 5.5);
}
C.perfEdge = perfEdge;
function roleAt(S, club) {
  const me = C.ovrOf(S.p) + (S.p && S.hist ? perfEdge(S, club) : 0), slot = C.SLOT[S.p.pos];
  const riv = club.lite ? C.liteRivals(club, slot, S.w.year) : club.sq.filter(e => C.SLOT[e[1]] === slot).map(e => e[2]).sort((a, b) => b - a);
  const rank = riv.filter(v => v > me + .5).length, n = C.SLOTN[slot];
  return rank < n ? (me >= club.str + 3 ? 'key' : 'starter') : rank === n ? 'rotation' : rank === n + 1 ? 'backup' : 'reserve';
}
C.roleAt = roleAt;
function contractYears(age) { return age <= 20 ? rint(3, 5) : age <= 24 ? rint(3, 5) : age <= 28 ? rint(2, 4) : age <= 31 ? rint(1, 3) : age <= 33 ? rint(1, 2) : 1; }
function genOffers(S, win) {
  const w = S.w, p = S.p, car = S.car, age = p.age;
  const val = curValue(S);
  const pv = perceived(S);
  const last = S.hist[S.hist.length - 1];
  const rating0 = last && last.total && last.total.rated >= 8 ? last.rating : last && last.youth && last.youth.rated >= 8 ? Math.min(7.4, last.youthRating - .3) : 7.05;
  const rating = S.wc && C.PV && S.ss ? C.PV.ratingEq(S, rating0) : rating0; // v78: 이번 시즌 활약
  const pe = C.potEstimate(p);
  const IV = C.TX && C.TX.invest ? C.TX.invest(S) : { gap: 0, tgt: C.ovrOf(p) };
  let lam = 2.1 + clamp((rating - 7.15) * 2.6, -1.4, 3) + (age <= 22 && pe.est >= C.ovrOf(p) + 6 ? 1.2 + Math.min(1.5, (IV.gap - 6) * .12) : 0) - Math.max(0, age - 29) * .38 + (S.flags.transferReq ? 1.5 : 0) + (S.flags.superAgent ? 1 : 0);
  lam *= C.diff().off;
  if (win === 'winter') lam *= .45;
  if (car.status === 'free') lam += 1;
  if (C.ovrOf(p) < 52 && age >= 21) lam *= .4;
  let n = clamp(poisson(Math.max(.2, lam)), 0, 8);
  if (age <= 18 && car.status === 'youth') n = Math.min(n, 3);
  const cands = Object.values(w.clubs).filter(c => c.lg && c.id !== car.club && !(car.parent && c.id === car.parent));
  const sig = 3.2;
  const target0 = pv + (age <= 23 ? 1.5 : 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    const inv = IV.gap >= 6 && i % 2 === 1, target = inv ? Math.max(target0, IV.tgt) : target0; // v71: 둘 중 하나는 투자형 (잠재력을 보고 사는 위 수준 구단)
    const c = wpick(cands, c => {
      let x = Math.exp(-Math.pow(c.str - target, 2) / (2 * sig * sig)) * (C.TX && C.TX.geo ? C.TX.geo(S, c, 'transfer') : 1);
      const ln = w.lg[c.lg].nation;
      if (!(C.TX && C.TX.geo)) { if (ln === p.nat) x *= 1.7; if (C.leagueOf(S) && ln === C.leagueOf(S).nation) x *= 1.4; }
      if (age >= 31 && ['SAU', 'USA', 'QAT', 'CHN'].includes(ln)) x *= 2.6;
      if (age >= 33 && w.lg[c.lg].tier >= 2) x *= 1.5;
      if (age <= 21 && c.str >= 80 && pe.est >= 84 && rating >= 7.3) x *= 1.5;
      if (c.str >= 82) x *= clamp((rating - 6.95) * 1.6, .15, 1.3); // 빅클럽은 실적을 본다
      x *= Math.exp(N(0, .5));
      if (['IND', 'AUS', 'CHN', 'IRL'].includes(ln) && age < 29) x *= .35;
      const tierC = w.lg[c.lg].tier;
      if (ln !== p.nat) { if (tierC >= 3) x *= .2; if (['ISL', 'LUX', 'WAL', 'VIE', 'IDN', 'BLR', 'FIN'].includes(ln)) x *= .25; }
      if (tierC >= 5) x *= .5;
      return x;
    });
    if (!c) break;
    cands.splice(cands.indexOf(c), 1);
    const nation = w.lg[c.lg].nation;
    const free = car.status === 'free' || (car.contract < w.year && car.status !== 'youth');
    const fee = free ? 0 : Math.round(val * rnd(.85, 1.35) / 1e5) * 1e5;
    const ovr = Math.max(C.ovrOf(p), S.wc && C.PV ? C.PV.view(S).v : 0); // v78: 주급도 활약 평가 수준으로
    const yrs = contractYears(age);
    out.push({ type: 'transfer', club: c.id, fee, wage: S.wc && C.NEG && C.NEG.offerWage ? C.NEG.offerWage(S, c, wageFor(c, ovr, nation)) : wageFor(c, ovr, nation), years: yrs, role: roleAt(S, c), free });
  }
  // 아무 제안도 없으면: 은퇴 직전이 아닌 이상 낮은 수준 구단이 주급 삭감 조건으로라도 연락한다
  const ovrN = C.ovrOf(p);
  const needJob = car.status === 'free' || (car.contract < w.year && car.status !== 'youth') || (S.stance && (S.stance.release || (S.stance.expired && !S.stance.renew)) && (!C.TX || !C.TX.freeNow || C.TX.freeNow(S) || win !== 'winter')); // v73: 겨울엔 지난여름 stance를 믿지 않는다
  if (win !== 'winter' && !out.some(o => o.type === 'transfer') && age <= 35 && ovrN >= 50 && (needJob || R() < .55)) {
    const k = needJob ? rint(2, 3) : 1;
    out.push(...fallbackOffers(S, k, pv));
  }
  for (const o of out) if (o.type === 'transfer' && car.wage && o.wage < car.wage * .85 && car.status !== 'youth') o.cut = Math.round((1 - o.wage / car.wage) * 100);
  // 임대 제안 (젊고 출전이 적을 때)
  const contractOK = car.status === 'youth' ? true : car.contract >= w.year;
  const st0 = S.stance || {};
  if (car.status !== 'free' && contractOK && !st0.expired && !st0.release && !st0.youthEnd && age <= 22 && (S.flags.loanReq || ['backup', 'reserve'].includes(S.lastRole) || (S.lastRole === 'rotation' && age <= 20) || car.status === 'youth' && age >= 18)) {
    const me = C.ovrOf(p);
    // v71: 같은 나라 하부 리그·가까운 큰 리그 위주 (전 세계 아무 구단이 아니라)
    if (C.TX && C.TX.pickLoan) { const have = new Set(out.map(o => o.club)), k = rint(2, win === 'winter' ? 2 : 4); for (let i = 0; i < k; i++) { const c = C.TX.pickLoan(S, have); if (!c) break; have.add(c.id); out.push({ type: 'loan', club: c.id, fee: 0, wage: Math.round(car.wage), years: 1, role: roleAt(S, c) }); } }
    else { const lc = Object.values(w.clubs).filter(c => c.lg && c.id !== car.club && c.str < w.clubs[car.club].str - 2 && Math.abs(c.str - (me + 2)) < 5); shuffle(lc).slice(0, rint(1, 3)).forEach(c => out.push({ type: 'loan', club: c.id, fee: 0, wage: Math.round(car.wage), years: 1, role: roleAt(S, c) })); }
  }
  S.flags.loanReq = 0; S.flags.transferReq = 0;
  return out;
}
C.genOffers = genOffers;
// 하위 레벨 구단 제안 (주급 삭감 포함)
function fallbackOffers(S, k, pv, opt) {
  const w = S.w, p = S.p, car = S.car, age = p.age, ovr = C.ovrOf(p);
  opt = opt || {};
  const lo = opt.lo != null ? opt.lo : pv - 9, hi = opt.hi != null ? opt.hi : pv - 1.5;
  const cands = Object.values(w.clubs).filter(c => c.lg && c.id !== car.club && !(car.parent && c.id === car.parent) && c.str >= lo && c.str <= hi && !(S.offers || []).some(o => o.club === c.id));
  const out = [], free = car.status === 'free' || (car.contract < w.year && car.status !== 'youth');
  for (let i = 0; i < k && cands.length; i++) {
    const c = wpick(cands, c => { const ln = w.lg[c.lg].nation; let x = C.TX && C.TX.geo ? C.TX.geo(S, c, 'transfer') : 1; if (ln === p.nat) x *= 2; if (C.leagueOf(S) && ln === C.leagueOf(S).nation) x *= 1.6; if (age >= 30 && ['KSA', 'USA', 'QAT', 'CHN', 'AUS', 'JPN'].includes(ln)) x *= 1.8; if (w.lg[c.lg].tier >= 4) x *= .4; return x * Math.exp(N(0, .4)); });
    if (!c) break; cands.splice(cands.indexOf(c), 1);
    const nation = w.lg[c.lg].nation;
    let wage = wageFor(c, ovr, nation);
    // 하위 레벨로 가는 제안은 지금보다 적은 주급을 제시한다
    const curStr = w.clubs[car.club] ? w.clubs[car.club].str : 99;
    if (opt.cut !== false && car.wage && c.str < curStr - 1 && wage > car.wage * .9 && !free) wage = Math.round(car.wage * rnd(.55, .85));
    const fee = free ? 0 : Math.round(curValue(S) * rnd(.45, .8) / 1e5) * 1e5;
    out.push({ type: 'transfer', club: c.id, fee, wage, years: age >= 32 ? 1 : rint(1, 3), role: roleAt(S, c), free, low: 1 });
  }
  return out;
}
C.fallbackOffers = fallbackOffers;
// 역제의: 에이전트에게 이적 추진을 맡긴다 (이적시장마다 1회)
// mode: 'up' 상위 구단 도전 · 'same' 비슷한 수준 · 'down' 출전 우선(하부·주급 삭감 수용)
function requestOffers(S, mode) {
  const p = S.p, pv = perceived(S), last = S.hist[S.hist.length - 1];
  const rating = last && last.total && last.total.rated >= 8 ? last.rating : 6.9;
  let out = [];
  if (mode === 'up') { const pr = clamp(.18 + (rating - 7.1) * .55 - Math.max(0, p.age - 29) * .06, .04, .75); if (R() < pr) out = fallbackOffers(S, R() < .3 ? 2 : 1, pv, { lo: pv + 1, hi: pv + 6, cut: false }); }
  else if (mode === 'same') { const pr = clamp(.55 + (rating - 7.1) * .4 - Math.max(0, p.age - 31) * .08, .15, .9); if (R() < pr) out = fallbackOffers(S, rint(1, 2), pv, { lo: pv - 2.5, hi: pv + 1.5, cut: false }); }
  else { const base = Math.min(pv, S.w.clubs[S.car.club] ? S.w.clubs[S.car.club].str : pv); out = fallbackOffers(S, rint(2, 3), pv, { lo: base - 12, hi: base - 2 }); }
  out.forEach(o => { o.req = mode; if (S.car.wage && o.wage < S.car.wage * .85 && S.car.status !== 'youth') o.cut = Math.round((1 - o.wage / S.car.wage) * 100); });
  return out;
}
C.requestOffers = requestOffers;
function curValue(S) {
  if (S.wc && S.ss && S.ss.matches && C.curValueLive) return C.curValueLive(S); // v78: 시즌 끝 기준이 아니라 지금
  const last = S.hist[S.hist.length - 1];
  return C.marketValue(S.p, { nation: (C.leagueOf(S) || {}).nation || 'ENG', rating: last && last.total && last.total.rated >= 8 ? last.rating : null, minShare: last ? last.minShare : .5, potEst: C.potEstimate(S.p).est, contractYrs: S.car.contract - S.w.year + 1 });
}
C.curValue = curValue;
// v44: 시즌 중 가치 — 지난 시즌 기록에 이번 시즌 평점·출전 비중을 경기 수만큼 섞는다 (매달 그래프용)
C.curValueLive = function (S) {
  const ss = S.ss, last = S.hist[S.hist.length - 1];
  if (!ss || !ss.matches) return curValue(S);
  // v53: 지난 경기(오늘 이전)만 센다. 예전엔 남은 일정까지 넣어 시즌 초 출전 비중이 바닥으로 떨어지고, 두세 경기 평점이 85%를 차지해 그래프가 튀었다
  const today = S.w.cal ? S.w.cal.d : 1e9;
  const pro = ss.matches.filter(m => !['youth', 'nt', 'ntY'].includes(m.comp) && m.d <= today && m.why !== '부상'), rated = pro.filter(m => m.played && m.rating);
  const k = clamp((pro.length - 3) / 34, 0, .8);
  const curR = rated.length ? rated.reduce((a, m) => a + m.rating, 0) / rated.length : null, curMS = pro.length ? pro.reduce((a, m) => a + (m.played ? m.min || 0 : 0), 0) / (pro.length * 90) : 0;
  const lastR = last && last.total && last.total.rated >= 8 ? last.rating : null, lastMS = last ? last.minShare : .5;
  const rating = curR != null && rated.length >= 3 ? (lastR != null ? lastR * (1 - k) + curR * k : curR) : lastR;
  // v78: 월드 커리어 — 활약 평가 수준을 OVR 자리에, 평점은 그 효과가 겹치지 않게 약하게
  if (S.wc && C.PV) { const V = C.PV.view(S); if (V.conf > 0) { const rq = C.PV.ratingEq(S, lastR); return C.marketValue(S.p, { ovr: V.v, nation: (C.leagueOf(S) || {}).nation || 'ENG', rating: 7.2 + (rq - 7.2) * .4, minShare: curMS * Math.max(k, V.conf) + (lastMS != null ? lastMS : curMS) * (1 - Math.max(k, V.conf)), potEst: C.potEstimate(S.p).est, contractYrs: S.car.contract - S.w.year + 1 }); } }
  return C.marketValue(S.p, { nation: (C.leagueOf(S) || {}).nation || 'ENG', rating, minShare: lastMS != null ? lastMS * (1 - k) + curMS * k : curMS, potEst: C.potEstimate(S.p).est, contractYrs: S.car.contract - S.w.year + 1 });
};
// 현 소속팀 입장
// 지난 시즌 활약도: 평점·출전 비중·구단/리그 개인상·우승
function perfScore(S) {
  const last = S.hist[S.hist.length - 1];
  if (!last || !last.total) return { score: 0, rating: 6.9, ms: 0, aw: 0 };
  const rating = last.total.rated >= 8 ? last.rating : 6.85;
  const ms = last.minShare || 0;
  const aw = (last.awards || []).filter(a => ['club', 'tots', 'mvp', 'boot', 'assist', 'young', 'glove', 'goldshoe', 'ballon'].includes(a.k)).length;
  const tr = (last.trophies || []).length;
  return { score: (rating - 6.9) * 2.2 + ms * 1.5 + aw * .8 + tr * .25, rating, ms, aw };
}
C.perfScore = perfScore;
// 구단의 재계약 판단 (활약이 좋으면 나이가 많아도 1년 계약은 거의 준다)
function renewDecision(S, c) {
  const p = S.p, w = S.w, r = roleAt(S, c), ovr = C.ovrOf(p);
  const pf = perfScore(S);
  const roleB = { key: 1.5, starter: 1, rotation: .3, backup: -.6, reserve: -1.5 }[r] || 0;
  // v43: 젊은 선수는 지금 역할보다 미래(추정 잠재력·나이)를 본다 → 괜찮게 하는 유망주를 쉽게 내보내지 않는다
  const pe = C.potEstimate ? C.potEstimate(p).est : ovr, fut = p.age <= 23 ? clamp((pe - c.str) / 4, -.6, 1.6) + (p.age <= 21 ? .55 : .25) + (pf.rating >= 7.15 ? .3 : 0) : 0;
  const sc = pf.score + roleB + fut - Math.max(0, p.age - 31) * .35 + ((C.TX && S.wc ? C.TX.ctOf(S) : S.car.trust) - 50) / 40 - Math.max(0, p.age - 35) * .4; // v56 구단 신뢰
  const prob = clamp(1 / (1 + Math.exp(-(sc * 1.4 - .3))), .03, .98);
  const renew = R() < prob;
  let wage = Math.round(wageFor(c, ovr, w.lg[c.lg].nation) * (pf.score > 2 ? 1.12 : 1) * (p.age >= 33 ? .85 : 1));
  const years = p.age >= 34 ? 1 : p.age >= 31 ? rint(1, 2) : contractYears(p.age);
  return { renew, role: r, wage, years, prob, why: renew ? '' : (p.age >= 32 && pf.score < 1.5 ? '나이와 하락한 경기력' : pf.ms < .35 ? '출전 시간 부족' : pf.rating < 6.9 ? '부진한 평점' : '구단의 리빌딩 계획') };
}
C.renewDecision = renewDecision;
// 선수 측 재계약(연봉 인상) 요청
function askRenewal(S) {
  const w = S.w, car = S.car, p = S.p, c = w.clubs[car.club];
  const pf = perfScore(S), r = roleAt(S, c), ovr = C.ovrOf(p);
  const base = wageFor(c, ovr, w.lg[c.lg].nation);
  const deserve = base > car.wage * 1.05;
  let pr = 1 / (1 + Math.exp(-((pf.score - .9) * 1.6 + (deserve ? .6 : -.6) + (['key', 'starter'].includes(r) ? .5 : -.8) - Math.max(0, p.age - 31) * .3)));
  pr = clamp(pr, .04, .92);
  if (R() < pr) {
    const wage = Math.round(Math.max(car.wage * rnd(1.08, 1.3), base * rnd(.95, 1.12)));
    return { ok: true, wage, years: Math.max(car.contract - w.year + 1, p.age >= 31 ? 2 : contractYears(p.age)), pr };
  }
  return { ok: false, pr, why: pf.score < .5 ? '최근 활약이 기대에 못 미친다' : !deserve ? '이미 충분한 대우를 받고 있다' : '지금은 재정 여유가 없다' };
}
C.askRenewal = askRenewal;
function clubStance(S) {
  const w = S.w, car = S.car, p = S.p, c = w.clubs[car.club];
  if (!c) return null;
  const r = roleAt(S, c), ovr = C.ovrOf(p);
  if (car.status === 'loan') {
    const par = w.clubs[car.parent];
    if (!par) return { expired: true, renew: false, role: r, why: '원소속팀 없음' };
    if (car.contract < w.year) { const d = renewDecision(S, par); return Object.assign({ back: true, expired: true, club: car.parent }, d); }
    return { back: true, role: roleAt(S, par), club: car.parent };
  }
  if (car.status === 'youth') {
    const lr = S.hist[S.hist.length - 1];
    const yGood = lr && lr.youth && lr.youth.apps >= 8 && lr.youthRating >= 7.45;
    const pApps = lr && lr.total ? lr.total.apps : 0;
    // 프로 계약: 지금 실력뿐 아니라 잠재력(구단 추정)·1군 활약·유스 활약을 함께 본다
    const pe = C.potEstimate ? C.potEstimate(p).est : ovr, fGood = lr && lr.total && lr.total.rated >= 3 && lr.rating >= 7.15;
    const ok = p.age >= 17 && (['key', 'starter', 'rotation'].includes(r) || ovr >= c.str - 13 || pApps >= 6 || fGood || (yGood && ovr >= c.str - 20) || (lr && lr.youthRating >= 7.7 && ovr >= c.str - 22) || (pe >= c.str - 2 && ovr >= c.str - 22) || (p.age <= 18 && pe >= c.str - 5 && ovr >= c.str - 24));
    if (p.age >= 19 && !ok) return { release: ovr < c.str - 18 && pe < c.str - 5, youthEnd: true, role: r };
    return { promote: ok, role: r };
  }
  if (car.contract < w.year) return Object.assign({ expired: true }, renewDecision(S, c));
  // 계약 마지막 해: 활약이 좋으면 연장 제안
  const st = { stay: true, role: r, block: r === 'key' && R() < .35, left: car.contract - w.year + 1 };
  if (car.contract === w.year) { const d = renewDecision(S, c); if (d.renew && R() < .8) st.extend = { wage: Math.max(d.wage, car.wage), years: d.years }; }
  // 잘하고 있으면 계약이 남아 있어도 구단이 먼저 연장·인상을 제안한다
  else {
    const pf = perfScore(S);
    if (pf.score > 1.4 && ['key', 'starter'].includes(r) && p.age <= 31 && R() < clamp(.25 + (pf.score - 1.4) * .3, .25, .85)) {
      const base = wageFor(c, ovr, w.lg[c.lg].nation);
      st.extend = { wage: Math.round(Math.max(base * 1.08, car.wage * rnd(1.2, 1.5))), years: Math.max(car.contract - w.year + 1, contractYears(p.age)), proactive: true };
    }
  }
  return st;
}
C.clubStance = clubStance;

// ================= 시상 =================
const BIG5 = ['ENG', 'ESP', 'ITA', 'GER', 'FRA'];
function computeAwards(S) {
  const ss = S.ss, p = S.p, w = S.w;
  // v57: 시즌이 끝난 리그 기준 (승격·강등으로 바뀐 다음 시즌 리그가 아니라), 그 리그에서 뛴 리그 경기만 · 구단 상은 그 구단 경기만
  const lg = ss.lgId && w.lg[ss.lgId] ? w.lg[ss.lgId] : C.leagueOf(S, ss.club);
  const lgOfClub = id => { if (!id || id === ss.club) return lg ? lg.id : null; const mv = (ss.mv || []).find(x => x.club === id); return mv ? mv.lgId : (w.clubs[id] || {}).lg; };
  const lgMs = ss.matches.filter(m => m.comp === 'league' && lgOfClub(m.club) === (lg && lg.id));
  const L = ss.mv && ss.mv.length ? C.totalAgg(lgMs) : ss.agg.league ? ss.agg.league.st : C.blankStats();
  const tot = ss.mv && ss.mv.length ? C.totalAgg(ss.matches.filter(m => !['nt', 'ntY', 'youth'].includes(m.comp) && (!m.club || m.club === ss.club))) : ss.total;
  const lr = C.avgRating(L);
  const lgN = ss.lgN || 20, apps = L.apps;
  const big = lg && BIG5.includes(lg.nation) && lg.tier === 1;
  const awards = [];
  const role = C.ROLE[p.pos];
  if (lg && ss.status !== 'youth' && (ss.lgDone || !S.wc)) {
    // 개인상은 같은 리그 경쟁자(시뮬된 득점·도움·평점)와 비교해 정한다
    const A = ss.lgDone && w.arch && w.arch[ss.lgDone.wl] && w.arch[ss.lgDone.wl].lg[ss.lgDone.id];
    const others = (list) => (list || []).filter(x => !x[4]);
    const aiG = others(A && A.sc)[0], aiA = others(A && A.as)[0];
    const bestG = aiG ? aiG[2] : Math.round(N(big ? 24 : 19, 3.5)), bestA = aiA ? aiA[2] : Math.round(N(11, 2.2));
    if (L.goals >= 8 && (L.goals > bestG || (L.goals === bestG && R() < .5))) awards.push({ t: `${lg.name} 득점왕`, k: 'boot', v: `${L.goals}골` });
    if (L.assists >= 6 && (L.assists > bestA || (L.assists === bestA && R() < .5))) awards.push({ t: `${lg.name} 도움왕`, k: 'assist', v: `${L.assists}도움` });
    const rounds = Math.max(10, ss.lgDone && ss.lgDone.t[0] ? ss.lgDone.t[0][1] : (lgN - 1) * 2);
    const full = apps >= rounds * .6;
    const best = (A && A.best) || [];
    const myR = lr + N(0, .06) + (L.goals + L.assists) * .004;
    const rankR = best.filter(x => x[2] > myR).length + 1;
    const youngBest = best.filter(x => x[5] && x[5] <= 22)[0];
    if (full && rankR === 1 && (L.goals + L.assists >= 8 || role === 'GK' || ['CB', 'DM'].includes(role))) awards.push({ t: `${lg.name} 올해의 선수`, k: 'mvp' });
    else if (full && p.age <= 22 && (!youngBest || myR > youngBest[2])) awards.push({ t: `${lg.name} 영플레이어`, k: 'young' });
    const inXI = A && A.bx ? A.bx.some(x => x[8]) : rankR <= 11; // v60: 리그 베스트 XI에 들어야 올해의 팀
    if (apps >= rounds * .5 && inXI) awards.push({ t: `${lg.name} 올해의 팀`, k: 'tots' });
    if (role === 'GK' && L.cs >= Math.max(12, Math.round(N(lgN * .75, 2)))) awards.push({ t: `${lg.name} 골든글러브`, k: 'glove', v: `클린시트 ${L.cs}` });
    // 구단 올해의 선수: 동료들의 시즌 평점 추정치(팀 내 순위)와 비교
    const tr = ss.tr || (C.teamRank ? C.teamRank(S, ss) : null);
    if (tot.apps >= 25 && tr && tr.rank === 1 && R() < clamp(.55 + (tr.myR - (tr.top[1] ? tr.top[1].r : tr.myR)) * 2.5, .25, .95)) awards.push({ t: `${w.clubs[ss.club].name} 올해의 선수`, k: 'club' });
    // 유러피언 골든슈

  }
  if (ss.wonder && R() < .2 * ss.wonder) awards.push({ t: 'FIFA 푸스카스상', k: 'puskas' });
  // 발롱도르 순위 (8월 1일 시상: 이번 시즌 기간 안에 시상식이 있었으면)
  const bd0 = ss.ballon || null, w0 = S.w;
  const bd = bd0 && !(w0.cer && !w0.cer.rev && w0.cer.y === bd0.y) ? bd0 : null; // 시상식 전이면 시상식 날 수여
  if (bd && bd.rank === 1) awards.push({ t: '발롱도르', k: 'ballon' });
  if (bd && bd.youngRank === 1) awards.push({ t: '골든보이', k: 'golden' });
  if (bd && bd.gsRank === 1) { const g = bd.gs[0]; awards.push({ t: '유러피언 골든슈', k: 'goldshoe', v: `${g[3]}골 (${g[4]}점)` }); }
  if (bd && role === 'GK' && bd.rank && bd.rank <= 6 && R() < .55) awards.push({ t: '야신 트로피', k: 'yashin' });
  if (ss.tourn && ss.tourn.won && ss.tourn.matches.filter(m => m.played).length >= 4) { const tr = C.totalAgg(ss.tourn.matches); if (C.avgRating(tr) >= 7.6) awards.push({ t: `${ss.tourn.name} 골든볼`, k: 'ball' }); }
  ss.awards = awards;
  return awards;
}
C.computeAwards = computeAwards;
function trophyPts(list) { let s = 0; for (const t of list) s += t.k === 'cont' ? (t.t.includes('챔피언스') || t.t.includes('리베르타') ? 6 : 2) : t.k === 'nt' ? (t.t.includes('월드컵') ? 8 : 4) : t.k === 'league' ? 3 : 1; return s; }
// 발롱도르: 지난 1년(8월~7월) 동안의 모든 클럽 대회 기록 + 국제 대회, 포지션별로 공정하게
// 점수 = 기량(OVR) + 같은 포지션 후보 대비 평점 + 포지션별 공격 기여(수비수·미드필더·골키퍼는 클린시트·기본 가산) + 트로피(리그·UCL·월드컵 등)
const RG = { ST: 'F', W: 'F', AM: 'F', CM: 'M', DM: 'M', CB: 'D', FB: 'D', GK: 'G' };
function bdStats(w, pid, yOff, intlKeys) {
  const P = w.ps && w.ps[pid]; const o = { apps: 0, g: 0, a: 0, rs: 0, cs: 0, ng: 0, na: 0, napps: 0, nt: {} };
  if (!P) return o;
  let mx = -1;
  for (const x of C.psHist(P)) if (x[0] === yOff) { o.apps += x[2]; o.g += x[3]; o.a += x[4]; o.rs += x[5] / 100 * x[2]; o.cs += x[10] || 0; if (x[2] > mx) { mx = x[2]; o.mc = x[1]; } }
  for (const seg of String(P.c || '').split(';')) { if (!seg) continue; const f = seg.split('|'); if (+f[0] !== yOff) continue;
    const ap = +f[2], g = +f[3], a = +f[4], rt = +f[5] / 100, cs = +f[7] || 0;
    if (f[1].startsWith('nt:')) { const k = f[1].slice(3); if (!intlKeys.has(k)) continue; o.napps += ap; o.ng += g; o.na += a; o.nt[k] = ap; continue; }
    o.apps += ap; o.g += g; o.a += a; o.rs += rt * ap; o.cs += cs; }
  return o;
}
// 그 시즌에 가장 많이 뛴 구단 (여름 이적 뒤에도 시즌 소속으로 평가·표시)
const seasonClub = (w, st, c) => { if (!st || st.mc == null) return c; const id = C.cidOf(w, st.mc); return (id && w.clubs[id]) || c; };
function ballonDor(S) {
  const ss = S.ss, p = S.p, w = S.w, world = S.mode === 'world';
  const yOff = w.year - 2000, lb = C.wLabel(w.year), A = (w.arch || {})[lb] || { lg: {}, cont: {} };
  const tours = Object.values(w.intl || {}).flat().filter(t => t.mxl === lb);
  const intlKeys = new Set(tours.map(t => t.k));
  const champ = new Set(); for (const id in A.lg) { const lg = w.lg[id], L = A.lg[id]; if (lg && lg.tier === 1 && L.t && L.t[0]) champ.add(L.t[0][0]); }
  const contPts = {}; for (const k in A.cont) { const c = A.cont[k]; if (!c.w) continue; contPts[c.w] = (contPts[c.w] || 0) + (k === 'UCL' ? 7 : C.COMPS[k] && C.COMPS[k].tier === 1 ? 3.5 : 1.2);
    const f = c.r && c.r[c.r.length - 1] && c.r[c.r.length - 1].t[0]; if (f && k === 'UCL') { const ru = f[2] === f[0] ? f[1] : f[0]; contPts[ru] = (contPts[ru] || 0) + 2.5; } }
  const ntPts = {}; for (const t of tours) { const big = t.k === 'WC'; ntPts[t.w] = (ntPts[t.w] || 0) + (big ? 8 : 4); ntPts[t.ru] = (ntPts[t.ru] || 0) + (big ? 3 : 1.5); }
  const lgFOf = c => { const l = w.lg[c.lg]; return l ? (BIG5.includes(l.nation) && l.tier === 1 ? 1 : l.tier === 1 && C.confOf(l.nation) === 'UEFA' ? .8 : .55) : .5; };
  // v60 발롱도르 점수 = (클럽 활약 × 무대 가중치) + 국가대표 메이저 대회 보너스 + 우승 트로피 − 페어플레이 감점
  //  무대 가중치: 빅5 1부 1.5~2.0 · 그 밖 유럽 1부 1.0~1.2 · 비유럽 1부 0.45~0.7 · 2부 이하 0.35~0.55 (변방 리그는 평점이 높아도 점수가 반토막)
  //  메이저 대회(월드컵·유로) 보너스는 무대 가중치를 받지 않는다 — 중소 구단 선수가 30인에 드는 길
  const stageM = c => { const l = c && w.lg[c.lg]; if (!l) return .4; const big = BIG5.includes(l.nation), uefa = C.confOf(l.nation) === 'UEFA';
    if (l.tier === 1 && big) return 1.5 + clamp((c.str - 78) * .05, 0, .5); if (l.tier === 1 && uefa) return 1 + clamp((c.str - 72) * .025, 0, .2); if (l.tier === 1) return clamp(.5 + (c.str - 68) * .02, .45, .7); return big && l.tier === 2 ? .55 : .35; };
  const MAJ = { WC: [14, 8, 1.4], EURO: [10, 6, 1.1] };
  const intlB = (nat, st) => { let b = 0; for (const t of tours) { const ap = st.nt[t.k] || 0; if (ap < 2) continue; const M = MAJ[t.k] || [4, 2, .5]; if (t.w === nat) b += M[0]; else if (t.ru === nat) b += M[1]; } const maj = Object.keys(st.nt).some(k => MAJ[k]); return b + (st.ng + st.na * .6) * (maj ? 1.2 : .5); };
  const lgWin = c => { const l = w.lg[c.lg]; return champ.has(c.id) ? (l && BIG5.includes(l.nation) ? 4.5 : l && C.confOf(l.nation) === 'UEFA' ? 2 : 1) : 0; };
  const cands = [];
  for (const id in w.clubs) { const c = w.clubs[id]; if (!c.lg || c.lite || !c.sq) continue; for (const e of c.sq) if (e[2] >= 79) cands.push([e, c]); }
  const rows = cands.map(([e, c0]) => { const pid = String(e[0]), st = bdStats(w, pid, yOff, intlKeys); return { e, c: seasonClub(w, st, c0), c0, pid, rg: RG[C.ROLE[e[1]]] || 'M', st }; });
  let maxG = null; for (const r of rows) if (!maxG || r.st.g > maxG.g) maxG = { g: r.st.g, n: C.pName(w, r.e), pid: r.pid, cid: r.c.id };
  // 같은 포지션 후보들의 평균 평점 (공격수 평점이 원래 높게 나오는 차이를 지운다)
  const mean = {}; for (const g of ['F', 'M', 'D', 'G']) { const l = rows.filter(r => r.rg === g && r.st.apps >= 20); mean[g] = l.length ? l.reduce((a, r) => a + r.st.rs / r.st.apps, 0) / l.length : 7.2; }
  const contrib = (rg, st) => { const g = st.g + st.ng * .8, a = st.a + st.na * .8;
    return rg === 'F' ? (g + a * .55) * .3 : rg === 'M' ? (g * 1.4 + a * 1.1) * .3 + 2.4 : rg === 'D' ? (g * 1.6 + a * 1.2) * .3 + 2.4 + st.cs * .07 : 1.4 + st.cs * .2; };
  const appF = n => n >= 40 ? 1 : n >= 28 ? .93 : n >= 18 ? .78 : .5;
  const bdScore = (ovr, rt, rg, st, c, tp, nat, red) => { const perf = Math.max(0, ovr * .14 + (rt - mean[rg]) * 10 + contrib(rg, st)) * appF(st.apps), sm = stageM(c), ib = intlB(nat, st);
    return { s: perf * sm + tp * 1.6 + ib - (red || 0) * 3 + N(0, 1.2), why: { perf: +perf.toFixed(1), sm: +sm.toFixed(2), tp: +(tp * 1.6).toFixed(1), ib: +ib.toFixed(1), red: red || 0 } }; };
  let list = rows.map(r => {
    const { e, c, st } = r, rt = st.apps ? st.rs / st.apps : 6.9;
    const tp = lgWin(c) + (contPts[c.id] || 0);
    const sc = bdScore(e[2], rt, r.rg, st, c, tp, e[5], 0);
    return { n: C.pName(w, e), pid: r.pid, club: c.name, cid: c.id, ovr: e[2], age: e[3], pos: e[1], nat: e[5], g: st.g + st.ng, a: st.a + st.na, apps: st.apps + st.napps, rt: +rt.toFixed(2), s: sc.s, why: sc.why };
  }).sort((a, b) => b.s - a.s).slice(0, 60);
  // 같은 팀 선수끼리는 표가 갈린다
  const seen = {}; list.forEach(x => { const k = seen[x.cid] = (seen[x.cid] || 0) + 1; if (k > 1) x.s -= (k - 1) * 1.6; });
  list = list.sort((a, b) => b.s - a.s).slice(0, 30);
  let all = list, me = null;
  if (!world && S.car && S.car.club) {
    // 내 선수: 같은 기간(지난 8월 1일 ~ 7월 31일)의 경기 기록
    const d0 = C.day(w.year, 8, 1), d1 = C.day(w.year + 1, 8, 1);
    const logs = [];
    for (const h of S.hist.slice(-2)) for (const m of h.log || []) if (m.d >= d0 && m.d < d1 && m.p && !m.y) logs.push({ c: m.c, g: m.g || 0, a: m.a || 0, r: m.r || 0, cs: m.cs || 0, cn: m.cn });
    if (ss) for (const m of ss.matches) if (m.d >= d0 && m.d < d1 && m.played && m.comp !== 'youth') logs.push({ c: m.comp, g: m.st.goals, a: m.st.assists, r: m.rating || 0, cs: m.st.cs || 0, cn: m.compName });
    const club = logs.filter(m => m.c !== 'nt' && m.c !== 'ntY'), ntl = logs.filter(m => m.c === 'nt' && tours.some(t => t.n === m.cn));
    const st = { apps: club.length, g: club.reduce((a, m) => a + m.g, 0), a: club.reduce((a, m) => a + m.a, 0), rs: club.reduce((a, m) => a + m.r, 0), cs: club.reduce((a, m) => a + m.cs, 0), ng: ntl.reduce((a, m) => a + m.g, 0), na: ntl.reduce((a, m) => a + m.a, 0), napps: ntl.length, nt: {} };
    const rg = RG[C.ROLE[p.pos]] || 'M', c = w.clubs[S.car.club], rt = st.apps ? st.rs / st.apps : 6.9;
    // 내 트로피: 이번 시즌 진행 중 기록 (리그 우승·컵·대륙 대회·국제 대회)
    let tpMe = 0;
    if (ss) { if (ss.lgDone && ss.lgDone.pos === 1 && c) { const l = w.lg[c.lg] || {}; tpMe += l.tier === 1 ? (BIG5.includes(l.nation) ? 4.5 : C.confOf(l.nation) === 'UEFA' ? 2 : 1) : .5; } if (ss.CWon) tpMe += 1; if (ss.LCWon) tpMe += .5; if (ss.contWon && ss.cont) tpMe += ss.cont === 'UCL' ? 7 : C.COMPS[ss.cont].tier === 1 ? 3.5 : 1.2; }
    for (const t of tours) { const ap = ntl.filter(m => m.cn === t.n).length; if (ap) st.nt[t.k] = ap; } // 메이저 대회 출전 (대회 보너스용)
    const reds = ss ? ss.matches.filter(m => m.d >= d0 && m.d < d1 && m.played && m.st && m.st.red).length : 0;
    const msc = bdScore(C.ovrOf(p), rt, rg, st, c, tpMe, p.nat, reds); const myScore = msc.s * (S.car.status === 'youth' ? .3 : 1);
    me = { n: p.name, club: c ? c.name : '', cid: S.car.club, ovr: C.ovrOf(p), age: p.age, pos: p.pos, nat: p.nat, g: st.g + st.ng, a: st.a + st.na, apps: st.apps + st.napps, rt: +rt.toFixed(2), s: myScore, me: true, _st: st, _tp: tpMe, why: msc.why };
    me.s -= list.filter(x => x.cid === S.car.club).length * .8;
    all = list.concat(me).sort((a, b) => b.s - a.s);
  }
  const rank = me ? all.indexOf(me) + 1 : null;
  // 골든보이 (21세 이하): 포텐셜 + 지난 1년 성적
  const tpOf = (c, e, st) => (champ.has(c.id) ? 2 * (lgFOf(c) >= 1 ? 1 : .6) : 0) + (contPts[c.id] || 0) * .6 + (st && Object.keys(st.nt).length ? (ntPts[e[5]] || 0) * .3 : 0);
  const gb = goldenBoy(S, { yOff, intlKeys, tpOf, lgFOf, contrib, stageM, me: me && p.age <= 21 ? { st: me._st, rg: RG[C.ROLE[p.pos]] || 'M', c: w.clubs[S.car.club], ovr: C.ovrOf(p), pot: Math.round((p.hid && p.hid.pot) || C.ovrOf(p)), age: p.age, tp: me._tp, youth: S.car.status === 'youth' } : null });
  (w.bdHist = w.bdHist || []).push({ y: w.year + 1, top: all.slice(0, 30).map(x => [x.n, x.cid, x.pid || '', x.me ? 1 : 0, x.ovr, x.pos || '', x.g, x.a, x.apps, x.rt, x.nat || '', x.why ? [x.why.perf, x.why.sm, x.why.tp, x.why.ib, x.why.red] : null]) }); // v60: [11] 점수 내역 (클럽 활약·무대 가중치·트로피·대표팀 대회·퇴장)
  (w.gbHist = w.gbHist || []).push({ y: w.year + 1, top: gb.top.map(x => [x.n, x.cid, x.pid || '', x.me ? 1 : 0, x.ovr, x.pos || '', x.age, x.pot, x.apps, x.g, x.a, x.rt, x.napps || 0, x.ng || 0, x.na || 0, x.nat || '']) });
  // 유러피언 골든슈: 지난 시즌 유럽 1부 리그 득점 × 리그 계수 (빅5 2.0, 그 밖 유럽 1.5)
  const gs = goldenShoe(S, A);
  (w.gsHist = w.gsHist || []).push({ y: w.year + 1, top: gs.top });
  // 월드 베스트 XI (4-3-3): 평점 + 공격 포인트 + 기량(OVR) + 소속팀 성과, 클럽 경기 20경기 이상
  let wxi = null, wxiMe = 0;
  if (C.pickXI) {
    const cxi = rows.filter(r => r.st.apps >= 20).map(r => ({ pid: r.pid, n: C.pName(w, r.e), club: r.c.id, pos: r.e[1], rt: r.st.rs / r.st.apps, apps: r.st.apps + r.st.napps, g: r.st.g + r.st.ng, a: r.st.a + r.st.na, ovr: r.e[2], lf: lgFOf(r.c), tp: (champ.has(r.c.id) ? 1 : 0) + (contPts[r.c.id] || 0) * .15 }));
    if (me && me._st.apps >= 20) cxi.push({ pid: 'ME', n: me.n, club: me.cid, pos: me.pos, rt: me.rt, apps: me.apps, g: me.g, a: me.a, ovr: me.ovr, lf: w.clubs[me.cid] ? lgFOf(w.clubs[me.cid]) : .5, tp: (me._tp || 0) * .15 });
    // 후보는 발롱도르 점수 상위권에서만 (발롱 후보에 한참 못 미치는 선수가 월드 XI에 들어가지 않게). 자리를 못 채우면 범위를 넓힌다
    const order = all.map(x => x.me ? 'ME' : x.pid);
    let xi = null;
    for (const n of [45, 70, 110, 1e9]) { const ok = new Set(order.slice(0, n)); xi = C.pickXI(cxi.filter(x => ok.has(x.pid)), sc, 3); if (xi) break; }
    // 그래도 못 채우면(한 구단에 좋은 선수가 몰린 해 등) 구단당 제한을 풀고, 출전 기준도 낮춘다 — 해마다 빠짐없이 뽑는다
    if (!xi) xi = C.pickXI(cxi, sc, 4) || C.pickXI(cxi, sc, 0);
    if (!xi) { const lo = rows.filter(r => r.st.apps >= 10).map(r => ({ pid: r.pid, n: C.pName(w, r.e), club: r.c.id, pos: r.e[1], rt: r.st.rs / r.st.apps, apps: r.st.apps + r.st.napps, g: r.st.g + r.st.ng, a: r.st.a + r.st.na, ovr: r.e[2], lf: lgFOf(r.c), tp: 0 })); xi = C.pickXI(lo, sc, 0); }
    function sc(x) { return x.rt + Math.min(.6, (x.g + x.a * .7) / Math.max(1, x.apps) * .45) + (x.ovr - 82) * .07 + x.tp * .12 - (1 - (x.lf || 1)) * .6 + (x.pos === 'GK' ? .15 : 0); }
    if (xi) { wxi = xi.map(x => [x.n, x.club, +x.rt.toFixed(2), x.pos, x.pid === 'ME' ? '' : x.pid, x.apps, x.g, x.a, x.pid === 'ME' ? 1 : 0]); wxiMe = wxi.some(x => x[8]) ? 1 : 0; (w.wxiHist = w.wxiHist || []).push({ y: w.year + 1, xi: wxi }); }
  }
  return { y: w.year + 1, rank: rank && rank <= 30 ? rank : null, top: all.slice(0, 30), youngRank: gb.rank, gb: gb.top, gsRank: gs.rank, gs: gs.top, maxG, isGK: p && p.pos === 'GK', wxi, wxiMe };
}
C.ballonDor = ballonDor;
// 골든보이 규칙 (투토스포르트): 21세 이하 · 유럽 1부 리그에서 뛰는 선수 · 역대 수상자는 다시 받을 수 없다
function goldenBoy(S, o) {
  const w = S.w, rows = [];
  const won = new Set((w.gbHist || []).map(x => x.top[0] && x.top[0][2]).filter(Boolean));
  // 게임 시작 전 실제 수상자 (2021 페드리, 2022 가비, 2023 벨링엄, 2024 라민 야말, 2025 데지레 두에)
  const REALGB = new Set(['Pedri', 'Gavi', 'Jude Bellingham', 'Lamine Yamal', 'Désiré Doué']);
  const meWon = (S.awards || []).some(a => a.k === 'golden');
  for (const id in w.clubs) { const c = w.clubs[id]; if (!c.lg || c.lite || !c.sq) continue;
    const L = w.lg[c.lg]; if (!L || L.tier !== 1 || C.confOf(L.nation) !== 'UEFA') continue;
    for (const e of c.sq) { if (e[3] > 21 || (e[2] < 64 && (e[4] || 0) < 80) || won.has(String(e[0])) || (typeof e[0] === 'number' && REALGB.has(C.pName(w, e)))) continue; const st = bdStats(w, String(e[0]), o.yOff, o.intlKeys); if (st.apps < 8) continue;
      const pc = e[7] && w.clubs[e[7]] ? w.clubs[e[7]] : c; rows.push({ e, c: seasonClub(w, st, c), pc, pid: String(e[0]), rg: RG[C.ROLE[e[1]]] || 'M', st }); } } // v60: 표시는 원소속 구단, 점수는 실제로 뛴 무대 기준
  const mean = {}; for (const g of ['F', 'M', 'D', 'G']) { const l = rows.filter(r => r.rg === g && r.st.apps >= 12); mean[g] = l.length ? l.reduce((a, r) => a + r.st.rs / r.st.apps, 0) / l.length : 7.05; }
  const appF = n => n >= 35 ? 1 : n >= 25 ? .94 : n >= 15 ? .8 : .6;
  // v60: 실제로 뛴 무대의 수준을 곱한다 — 하부 리그·변방 리그에서 평점이 높아도 받기 어렵다
  const score = (ovr, pot, age, rg, st, c, tp) => { const rt = st.apps ? st.rs / st.apps : 6.8, sm = o.stageM ? clamp(o.stageM(c) / 1.5, .25, 1.3) : 1;
    return (ovr * .42 + Math.max(0, pot - ovr) * .22 + (pot - 80) * .12 + ((rt - mean[rg]) * 9 + o.contrib(rg, st) * .85 + Math.min(st.apps, 45) * .07) * sm - (1 - sm) * 14 + tp + (21 - age) * .25) * appF(st.apps) + N(0, 1); };
  const list = rows.map(r => { const { e, c, st } = r, rt = st.apps ? st.rs / st.apps : 0;
    return { n: C.pName(w, e), pid: r.pid, cid: r.pc.id, ovr: e[2], pot: Math.round(e[4] || e[2]), age: e[3], pos: e[1], nat: e[5], apps: st.apps, g: st.g, a: st.a, napps: st.napps, ng: st.ng, na: st.na, rt: +rt.toFixed(2), s: score(e[2], e[4] || e[2], e[3], r.rg, st, c, o.tpOf(c, e, st)) }; });
  let me = null;
  const meLg = S.car && S.car.club && w.clubs[S.car.club] ? w.lg[w.clubs[S.car.club].lg] : null;
  if (o.me && o.me.st && o.me.st.apps >= 5 && !meWon && meLg && meLg.tier === 1 && C.confOf(meLg.nation) === 'UEFA') { const m = o.me;
    me = { n: S.p.name, pid: '', cid: S.car.club, ovr: m.ovr, pot: m.pot, age: m.age, pos: S.p.pos, nat: S.p.nat, apps: m.st.apps, g: m.st.g, a: m.st.a, napps: m.st.napps, ng: m.st.ng, na: m.st.na, rt: +(m.st.rs / m.st.apps).toFixed(2), me: true, s: score(m.ovr, m.pot, m.age, m.rg, m.st, m.c, (m.tp || 0) * .6) * (m.youth ? .55 : 1) };
    list.push(me); }
  list.sort((a, b) => b.s - a.s);
  const rank = me ? list.indexOf(me) + 1 : null;
  return { top: list.slice(0, 10), rank: rank && rank <= 20 ? rank : null };
}
const GS15 = new Set(['POR', 'NED', 'BEL', 'TUR', 'CZE', 'GRE', 'NOR', 'DEN', 'POL', 'AUT', 'SUI', 'SCO', 'ISR', 'CRO', 'SRB', 'UKR']);
function goldenShoe(S, A) {
  const w = S.w, out = [];
  for (const id in (A && A.lg) || {}) { const lg = w.lg[id], L = A.lg[id]; if (!lg || lg.tier !== 1 || C.confOf(lg.nation) !== 'UEFA' || C.calType(lg.nation) !== 'eu') continue;
    // 골든슈 계수: UEFA 리그 순위 1~5위 ×2, 6~21위 ×1.5, 그 아래 ×1
    const k = BIG5.includes(lg.nation) ? 2 : GS15.has(lg.nation) ? 1.5 : 1;
    for (const x of (L.sc || []).slice(0, 5)) out.push([x[0], x[1], x[5] || '', x[2], +(x[2] * k).toFixed(1), id, x[4] ? 1 : 0]); }
  out.sort((a, b) => b[4] - a[4] || b[3] - a[3]);
  const mi = out.findIndex(x => x[6]);
  return { top: out.slice(0, 10), rank: mi >= 0 ? mi + 1 : null };
}
})(typeof window !== 'undefined' ? window : globalThis);
