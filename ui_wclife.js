// 터치라인 커리어 UI — 월드 커리어 프로필의 '에이전트·생활' 탭 (v45)
// 재산·수입 / 관심 구단·문의 / 스폰서 / 생활 지출 / 투자 / 지원 스태프
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI;
const { h, crest, flag, toast } = U;
const L = () => C.WCL;
const eur = v => C.fmtEUR(Math.max(0, Math.round(v || 0)));
const sec = (title, sub, ...body) => h('div', { class: 'sec' }, h('h3', null, title, sub ? h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, sub) : null), h('div', { class: 'in' }, ...body));
const redo = () => { U.save(); U.stay(); };

function moneySec(s) {
  const Lf = L().of(s), p = s.p, w = s.car.wage || 0, y = s.w.year, ss = s.ss;
  const spon = (Lf.spon || []).filter(x => x.y0 <= y && x.y1 >= y).reduce((a, x) => a + x.inc, 0);
  const supC = Object.keys(s.wc.sup || {}).filter(k => s.wc.sup[k] && k !== 'agent').reduce((a, k) => a + C.WC.supCost(s, k), 0);
  const optC = Object.keys(Lf.opt || {}).filter(k => Lf.opt[k]).reduce((a, k) => a + L().optCost(s, k), 0);
  const AC = s.wc.agC, agM = s.wc.sup && s.wc.sup.agent && AC && AC.mon && AC.until > s.w.cal.d ? AC.mon : 0;
  const kv = (k, v, cls) => h('div', { class: 'wclkv' + (cls ? ' ' + cls : '') }, h('span', { class: 'mute' }, k), h('b', null, v));
  const txr = C.NEG && C.NEG.taxRate ? C.NEG.taxRate(s) : 0, monIn = Math.round((w * 52 / 12 + spon / 12) * (1 - txr)), /* v82: 세후 */ monOut = Math.round((supC + optC) / 12 + agM);
  // v60: 월별 가계부
  const M = L().months ? L().months(s, 12) : [], vv = U.st.finv = U.st.finv || {};
  const K = L().LEDK || {};
  const sgn = v => (v >= 0 ? '+' : '−') + eur(Math.abs(v));
  const mx = Math.max(1, ...M.map(m => Math.max(m.inc, m.exp)));
  const monthRows = M.map(m => { const open = vv.open === m.key, net = m.inc - m.exp;
    return h('div', { class: 'finrow' + (open ? ' open' : '') },
      h('button', { class: 'finhead', onclick: () => { vv.open = open ? null : m.key; U.stay(); } }, h('b', null, `${m.y}. ${m.m}.`),
        h('span', { class: 'finbars' }, m.inc ? h('i', { class: 'in', style: { width: (m.inc / mx * 100) + '%' } }) : null, m.exp ? h('i', { class: 'out', style: { width: (m.exp / mx * 100) + '%' } }) : null),
        h('span', { class: 'good' }, '+' + eur(m.inc)), h('span', { class: 'bad' }, '−' + eur(m.exp)), h('b', { class: net >= 0 ? 'good' : 'bad' }, sgn(net))),
      open ? h('div', { class: 'findet' },
        h('div', { class: 'fincats' }, ...Object.entries(m.by).sort((a, b) => b[1] - a[1]).map(([k, v]) => h('span', { class: 'chip' + (v >= 0 ? ' good' : ' bad') }, `${K[k] || k} ${sgn(v)}`))),
        ...m.items.slice().sort((a, b) => b[3] - a[3] || a[0] - b[0]).map(([d, k, t, v]) => /* v81.1: 금액순 (+ 큰 것부터 − 큰 것까지) */ h('div', { class: 'kvrow' }, h('span', null, h('small', { class: 'mute' }, `${C.ymd(d)[2]}일 · ${K[k] || k} · `), t), h('b', { class: v >= 0 ? 'good' : 'bad' }, sgn(v))))) : null); });
  return sec('재산·수입', null,
    h('div', { class: 'wclkvs' }, kv('현재 재산', eur(p.money), 'big'), kv('투자 중', eur(Lf.inv)), kv('주급', w ? U.wageTxt(w) : '-'), kv('월 급여 (52주 ÷ 12)', eur(Math.round(w * 52 / 12))), kv(`소득세 ${Math.round(txr * 100)}%`, `세후 월 급여 ${eur(Math.round(w * 52 / 12 * (1 - txr)))}`), kv('스폰서 /월', eur(Math.round(spon / 12))), kv('이번 시즌 경기 보너스', eur((ss && ss.mPay) || 0)), kv('고정 지출 /월', eur(monOut), monOut > monIn ? 'bad' : ''), kv('한 달 예상 순수입 (세후)', sgn(monIn - monOut), monIn - monOut < 0 ? 'bad' : '')),
    M.length ? h('div', { class: 'finlist' }, h('div', { class: 'lbl', style: { marginTop: '10px' } }, '월별 가계부 (누르면 내역)'), ...monthRows) : h('div', { class: 'mute', style: { fontSize: '12px', marginTop: '8px' } }, '다음 달 1일부터 월별 가계부가 쌓입니다.'),
    h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '6px' } }, '주급·스폰서는 매달 1일에 들어오고, 에이전트·지원 스태프·생활 지출도 매달 1일에 나갑니다. 출전·승리·득점·도움·무실점 수당은 경기마다, 시즌 달성 보너스·우승 수당은 시즌이 끝날 때 들어옵니다. 수입에는 지금 뛰는 나라의 소득세가 붙어 매달 1일에 한 달 치를 정산합니다.'));
}
// v60: 지금 계약 (세부 조항까지) — 바이아웃·수당이 실제로 어떻게 지급되는지
function contractSec(s) {
  const car = s.car, K = (car.status === 'loan' && car.loan && car.loan.ct) || car.ct || {}, c = s.w.clubs[car.club], ss = s.ss;
  if (!c || !['first', 'loan', 'youth'].includes(car.status)) return null;
  const row = (k, v) => v ? h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, k), h('b', null, v)) : null;
  const pair = x => x && x.n ? `${x.n}${x.done ? ' (발동됨)' : ''} → +${U.wageTxt(x.v)}` : null;
  const ln = car.status === 'loan' && car.loan;
  return sec('내 계약', `${c.name}${ln ? ' (임대)' : ''}`,
    h('div', { class: 'ctlist' },
      row('주급', car.wage ? U.wageTxt(car.wage) : '-'), row('계약 만료', car.status === 'loan' && car.parent ? `임대 · 원소속 ${(s.w.clubs[car.parent] || {}).name || ''} 계약 ${car.contract + 1}. 6. 30.` : `${car.contract + 1}. 6. 30. (${Math.max(0, car.contract - s.w.year + 1)}년 남음)`),
      ln ? row('임대 주급 분담', `임대 구단 ${ln.lw}% · 원소속 ${100 - ln.lw}%${ln.cut ? ` · 자진 삭감 ${ln.cut}%` : ''}`) : null,
      ln && ln.buy ? row('완전 이적 조항', `${ln.buy === 2 ? '의무 영입' : '영입 옵션'} · ${eur(ln.buyFee)} · 주급 ${U.wageTxt(ln.buyWage)} · ${ln.buyYears}년`) : null,
      row('바이아웃', car.bo ? `${eur(car.bo)}${car.boK && car.boK !== 'all' ? ` (${({ foreign: '해외 구단만', cont: '대륙 대회 출전 구단만', dom: '국내 구단만' })[car.boK]})` : ''}` : '없음'),
      row('강등 시 방출 허용', car.relF ? eur(car.relF) : null), row('승격 실패 시 방출 허용', car.npF ? eur(car.npF) : null), row('재이적 수익 분배 (셀온)', car.sellOn ? `${car.sellOn}%` : null),
      row('출전 수당', K.app ? `${eur(K.app)} /경기` : null), row('미출전 교체 수당', K.unused ? `${eur(K.unused)} /경기` : null), row('승리 수당', K.win ? `${eur(K.win)} /경기` : null),
      row('득점 보너스', K.goal ? `${eur(K.goal)} /골` : null), row('도움 보너스', K.ast ? `${eur(K.ast)} /도움` : null), row('무실점 보너스', K.csb ? `${eur(K.csb)} /경기` : null),
      row('시즌 득점 달성', K.sg && K.sg.n ? `${K.sg.n}골 → ${eur(K.sg.v)}` : null), row('올해의 팀 선정', K.toty ? eur(K.toty) : null), row('우승 보너스', K.title ? `${eur(K.title)} /우승` : null), row('대륙 대회 진출', K.cont ? eur(K.cont) : null), row('승격·잔류', K.promo ? eur(K.promo) : null),
      row('연간 주급 인상', K.rise ? `${K.rise}%` : null), row('리그 출전 후 인상', pair(K.appsR)), row('A매치 출전 후 인상', pair(K.capsR)), row('구단 측 연장 옵션', K.optExt ? `${K.optExt}년` : null), row('자동 1년 연장', K.autoApps ? `마지막 시즌 리그 ${K.autoApps}경기` : null),
      row('1년 내 이적·임대 불가', K.noSale ? '예' : null), row('은퇴 후 코칭스태프', K.coach ? '예' : null)),
    ss ? h('div', { class: 'mute', style: { fontSize: '12px', marginTop: '6px' } }, `이번 시즌 경기 수당 ${eur(ss.mPay || 0)} 받음${s.wc.renewL ? ` · 마지막 재계약 ${C.fmtDateY(s.wc.renewL.d)}` : ''}`) : null);
}
function intSec(s) {
  const Lf = L().of(s), w = s.w, ag = !!(s.wc.sup && s.wc.sup.agent), vis = L().visible(s), hid = L().hidden(s), can = L().canAsk(s);
  const ask = Lf.ask ? w.clubs[Lf.ask.c] : null, la = Lf.lastAsk && Lf.lastAsk.y >= w.year - 1 ? Lf.lastAsk : null;
  const rows = vis.map(x => {
    const c = w.clubs[x.c]; if (!c) return null; const lg = w.lg[c.lg] || {};
    return h('div', { class: 'wclint' }, h('span', { class: 'cc lnk', onclick: () => U.openClub(c.id) }, crest(c, 24)),
      h('div', null, h('b', { class: 'lnk', onclick: () => U.openClub(c.id) }, c.name), h('small', { class: 'mute' }, [lg.name, ag ? x.why : null].filter(Boolean).join(' · '))),
      h('span', { class: 'chip ' + (x.lv === 3 ? 'good' : x.lv === 2 ? 'blue' : '') }, L().LV[x.lv]),
      h('button', { class: 'btn sm ghost', disabled: !can, onclick: () => { const r = L().ask(s, c.id); if (r.no) toast(r.why); else toast(`${c.name}에 문의했습니다. 다음 이적시장에서 답이 옵니다.`, 2600); redo(); } }, '문의'));
  }).filter(Boolean);
  return sec('나를 지켜보는 구단', ag ? '에이전트 보고' : '언론·소문으로 들리는 것만',
    rows.length ? h('div', { class: 'wclints' }, ...rows) : h('div', { class: 'empty' }, s.car.status === 'first' ? '아직 눈에 띄는 관심은 없습니다.' : '1군에서 뛰기 시작하면 관심이 생깁니다.'),
    hid ? h('div', { class: 'mute', style: { fontSize: '12px', marginTop: '6px' } }, `이 밖에 ${hid}곳이 조용히 지켜보는 중이라는 말이 있습니다. 에이전트가 있으면 이름까지 알 수 있습니다.`) : null,
    ask ? h('div', { class: 'wclnote' }, '문의 중: ', crest(ask, 18), ' ', h('b', null, ask.name), h('span', { class: 'mute' }, ' — 다음 이적시장 때 답이 옵니다')) : la ? h('div', { class: 'wclnote' }, `지난 문의: ${(w.clubs[la.c] || {}).name || ''} — ${la.ok ? '제안이 왔다' : '답이 없었다'}`) : null,
    h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '6px' } }, `관심 단계: 주시 → 관심 → 영입 검토. 매달 활약·평판에 따라 바뀝니다. 문의는 이적시장마다 한 곳만 할 수 있고, ${ag ? '에이전트가 조용히 처리해 성사율이 높습니다' : '직접 움직이면 소문이 새어 감독·팬 시선이 나빠질 수 있습니다'}. 영입 검토 단계 구단은 문의하지 않아도 제안을 보내기도 합니다.`));
}

function sponSec(s) {
  const Lf = L().of(s), y = s.w.year;
  const act = (Lf.spon || []).filter(x => x.y1 >= y);
  const off = Lf.spOff || [];
  return sec('스폰서', `명성 ${Math.round(s.p.rep || 0)}`,
    off.length ? h('div', { class: 'wclints' }, ...off.map((o, i) => h('div', { class: 'wclint off' }, h('span', { class: 'wclbrand' }, o.n.slice(0, 1)), h('div', null, h('b', null, o.n), h('small', { class: 'mute' }, `${o.cat} · ${o.yrs}시즌 · ${o.img === 'bold' ? '화려한 캠페인 (명성 크게)' : '무난한 광고'} · ${C.fmtDate ? C.fmtDate(o.exp) : ''}까지 답`)), h('b', { style: { whiteSpace: 'nowrap' } }, `${eur(o.inc)} /시즌`),
      h('div', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn sm', onclick: () => { L().sponAccept(s, i, true); toast(`${o.n}와 계약했습니다.`); redo(); } }, '계약'), h('button', { class: 'btn sm ghost', onclick: () => { L().sponAccept(s, i, false); redo(); } }, '거절'))))) : null,
    act.length ? h('div', { class: 'wclints' }, ...act.map(x => h('div', { class: 'wclint' }, h('span', { class: 'wclbrand on' }, x.n.slice(0, 1)), h('div', null, h('b', null, x.n), h('small', { class: 'mute' }, `${x.cat} · ${x.y1 + 1}년 시즌 종료까지${x.ag ? ' · 에이전트가 따온 계약' : ''}`)), h('b', { style: { whiteSpace: 'nowrap' } }, `${eur(x.inc)} /시즌`), h('span', { class: 'chip good' }, '계약 중')))) : null,
    !off.length && !act.length ? h('div', { class: 'empty' }, (s.p.rep || 0) < 22 ? '명성이 더 쌓이면 브랜드에서 연락이 옵니다.' : '아직 들어온 제안이 없습니다. 홍보팀이 있으면 연락이 더 자주 옵니다.') : null,
    h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '6px' } }, '같은 분야 브랜드는 한 곳만 계약할 수 있고, 동시에 세 곳까지입니다. 제안은 45일 안에 답하지 않으면 사라집니다.'));
}

function optSec(s) {
  const Lf = L().of(s), O = L().OPT;
  return sec('생활 지출', '한 시즌 비용 · 매달 1일에 12분의 1씩',
    ...Object.keys(O).map(k => { const lv = L().optLv(s, k), T = L().OPTT[k];
      return h('div', { class: 'wcsup tier' }, h('div', null, h('b', null, lv ? T[lv - 1] : O[k][0]), h('small', { class: 'mute' }, O[k][1])),
        U.tierSeg(lv, i => `${T[i - 1]}\n${eur(Math.round(L().optCost(s, k, i) / 12))}/월`, v => { const r = L().optSet(s, k, v || false); if (r.no) toast(r.why); redo(); })); }),
    h('div', { class: 'mute', style: { fontSize: '11.5px' } }, '10단계 — 낮은 단계는 싸고 효과도 조금, 높은 단계는 비싸고 효과가 큽니다 (5단계 「보통」 대비 비용 1.5%~55배, 효과 10%~3.9배). 8~10단계(프리미엄·월드클래스·레전드급)는 돈이 많이 남을 때 쓰는 단계입니다. 매달 1일에 냅니다. 효과는 숫자로 보이지 않고 확률로만 작용합니다.'));
}
// v79: 추천 세팅 — 지금 수입·재산 기준으로 생활 지출·지원 스태프 단계를 한 번에
function recSec(s) {
  const v = U.st.finRec = U.st.finRec || 'bal', R0 = L().recPlan(s, v), NM = k => (L().OPT[k] || (C.WC.SUP[k] || [k]))[0];
  const TL = (kd, k, lv) => lv ? ((kd === 'opt' ? L().OPTT[k] : C.WC.SUPT[k]) || [])[lv - 1] || C.WC.TIER[lv].l : '안 함';
  const cur = (kd, k) => kd === 'opt' ? L().optLv(s, k) : C.WC.supLv(s, k);
  const seg = h('div', { class: 'seg recseg' }, ...Object.entries(L().REC).map(([k, [l, r]]) => h('button', { class: v === k ? 'on' : '', onclick: () => { U.st.finRec = k; U.stay(); } }, `${l} · ${Math.round(r * 100)}%`)));
  return sec('추천 세팅', `월 수입 ${eur(R0.inc)} 기준`, seg,
    h('div', { class: 'recl' }, ...R0.plan.map(([kd, k, lv, m]) => { const c0 = cur(kd, k), ch = c0 !== lv; return h('div', { class: 'kvrow' + (ch ? ' ch' : '') }, h('span', null, NM(k), h('small', { class: 'mute' }, ch ? ` (지금 ${TL(kd, k, c0)})` : ' (지금과 같음)')), h('b', null, `${TL(kd, k, lv)}${m ? ' · ' + eur(m) + '/월' : ''}`)); }),
      h('div', { class: 'kvrow tot' }, h('span', null, '합계'), h('b', null, `${eur(R0.total)}/월 · 예산 ${eur(R0.B)}`))),
    h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginTop: '8px' } }, h('button', { class: 'btn sm', onclick: () => { L().applyPlan(s, R0.plan); toast('추천 세팅을 적용했습니다.'); redo(); } }, '이대로 적용'),
      h('small', { class: 'mute' }, '성장(트레이너)·멘탈을 먼저, 해외에서 뛰면 생활 지원, 그다음 홍보·기부·생활 순으로 예산을 나눕니다. 적용한 뒤에도 아래에서 하나씩 바꿀 수 있습니다.')));
}
// v79: 일회성 지출 — 한 번 내고 바로 효과
function oneSec(s) {
  return sec('일회성 지출', '한 번 내고 바로 효과',
    ...L().ONE.map(([k, n, d, , r]) => { const why = L().oneWhy(s, k), c = L().oneCost(s, k);
      return h('div', { class: 'wcsup' }, h('div', null, h('b', null, n), h('small', { class: 'mute' }, d + (r === 'season' ? ' · 시즌마다 한 번' : r === 'once' ? ' · 한 번만' : r === 'club' ? ' · 구단마다 한 번' : ` · ${r}일마다`))),
        h('span', { class: 'mute', style: { fontSize: '12px', whiteSpace: 'nowrap' } }, eur(c)),
        h('button', { class: 'btn sm', disabled: why ? true : null, title: why || '', onclick: () => { const x = L().oneDo(s, k); toast(x.why || '', 3000); redo(); } }, why && /이미|뒤에/.test(why) ? '완료' : '지출')); }));
}
// v61: 부상 관리 — 지금 부상 치료 방법 고르기 · 부상 이력
function injSec(s) {
  const ss = s.ss, H = (s.p.injHist || []).slice(-5).reverse(), on = ss && ss.inj > 0, T = L().TREAT || [], lv = 0;
  if (!on && !H.length) return null;
  return sec('부상 관리', on ? `부상 중 · 복귀까지 ${ss.inj}일` : '현재 부상 없음',
    on ? (ss.injT ? h('div', { class: 'mute', style: { fontSize: '12.5px' } }, `이번 부상은 ${(T.find(x => x.k === ss.injT) || {}).n || ''}에서 치료 중입니다.`) :
      h('div', { style: { display: 'grid', gap: '6px' } }, ...T.map(t => { const c = Math.round(t.c(s.car.wage || 1000) / 1000) * 1000; return h('div', { class: 'wcsup' }, h('div', null, h('b', null, t.n), h('small', { class: 'mute' }, t.d)), h('span', { class: 'mute', style: { fontSize: '12px' } }, eur(c)), h('button', { class: 'btn sm', disabled: (s.p.money || 0) < c, onclick: () => { const r = L().treat(s, t.k); toast(r.why, 3200); redo(); } }, '치료')); }))) : null,
    H.length ? h('div', { class: 'ctlist', style: { marginTop: '8px' } }, ...H.map(x => h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, `${x.age}세 · ${x.comp || ''}`), h('b', null, `${x.kind} ${x.days}일${x.reinj ? ' (재발)' : ''}${x.after && x.after.length ? ' · ' + x.after.join(', ') : ''}`)))) : null,
    h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '6px' } }, `부상은 경기(출전 시간·최근 2주 부하)와 훈련 중에 확률로 생깁니다. 복귀 직후·최근 1년에 자주 다쳤으면 위험이 커지고, 큰 부상은 후유증(스피드 저하·노쇠 가속·부상 체질화)이 남을 수 있습니다. 에이전트의 '부상 예방' 단계가 높을수록 부상 확률·결장 기간·재발 위험이 줄어듭니다.`));
}

function invSec(s) {
  const Lf = L().of(s), m = s.p.money || 0, H = (Lf.hist || []).filter(x => x.inv);
  const b = (amt, l) => h('button', { class: 'btn sm ghost', disabled: amt > 0 ? m < amt : !(Lf.inv > 0), onclick: () => { const r = L().invest(s, amt); if (r.no) toast(r.why); redo(); } }, l);
  return sec('투자', `맡긴 돈 ${eur(Lf.inv)}`,
    h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, b(100000, '+10만'), b(1000000, '+100만'), b(Math.floor(m * .5 / 1000) * 1000, '재산 절반'), b(-(Lf.inv || 0), '전액 회수')),
    H.length ? h('div', { class: 'mute', style: { fontSize: '12px', marginTop: '8px' } }, '지난 결과: ' + H.slice(-5).map(x => `${x.y}/${String(x.y + 1).slice(2)} ${x.inv >= 0 ? '+' : '−'}${eur(Math.abs(x.inv))}`).join(' · ')) : null,
    h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '6px' } }, '시즌이 끝날 때 수익이 정해집니다. 평균은 연 4~5% 정도지만 해마다 변동이 커서 손실이 날 때도 있습니다. 언제든 회수할 수 있습니다.'));
}

// v73 에이전트: 이적시장마다 바뀌는 명단 · 별 1~5 · 영역(계약·이적·재무·명성·스폰서·부상·생활)마다 기본 단계와 상한
const stars = n => h('span', { class: 'agstar' }, '★'.repeat(n), h('i', null, '★'.repeat(5 - n)));
const agHead = (a, extra) => h('div', { class: 'agh' }, h('span', { class: 'agav' }, a.n.slice(0, 1), U.flag ? h('span', { class: 'agfl' }, flag(a.nat, 14)) : null), h('div', null, h('b', null, a.n), h('small', { class: 'mute' }, stars(a.star), ' ', a.t)), extra || null);
// 영역 단계 막대: 기본(채움) · 돈 주고 올린 단계(강조) · 올릴 수 있는 칸(테두리) · 못 올리는 칸(흐림)
function lvBar(a, k, cur, onPick) {
  const b = a.lv[k] || 0, cap = a.cap[k] || 0;
  return h('span', { class: 'aglv' }, ...[1, 2, 3, 4, 5].map(i => h(onPick && i <= cap ? 'button' : 'i', { class: i <= b ? 'b' : i <= cur ? 'u' : i <= cap ? 'c' : 'x', title: i <= b ? `기본 ${i}단계` : i <= cap ? `${i}단계까지 올릴 수 있음` : '이 에이전트는 못 함', onclick: onPick && i <= cap ? () => onPick(i === cur && i > b ? i - 1 : i) : null })));
}
function areaGrid(s, a, own) {
  const WC = C.WC, up = own && s.wc.agC ? s.wc.agC.up || {} : {};
  return h('div', { class: 'agareas' + (own ? ' own' : '') }, ...WC.AGAREA.map(([k, n, d, ef]) => {
    const cur = own ? WC.agL(s, k) : a.lv[k] || 0, b = a.lv[k] || 0, add = own && cur > b ? Math.round(WC.agUpYr(s, a, k, cur) / 12) : 0;
    return h('div', { class: 'agarea' + (cur ? ' on' : '') }, h('div', { class: 'agan' }, h('b', null, n), own ? h('small', { class: 'mute' }, ef) : null),
      lvBar(a, k, cur, own ? to => { const r = WC.agSetLv(s, k, to); if (r.no) toast(r.why); redo(); } : null),
      h('span', { class: 'agav2' }, cur ? `${cur}단계` : '안 맡음', own && add ? h('small', { class: 'mute' }, ` +${eur(add)}/월`) : own && (a.cap[k] || 0) > cur ? h('small', { class: 'mute' }, ` ${a.cap[k]}단계까지`) : null));
  }));
}
function agentSec(s) {
  const WC = C.WC, cur = WC.agOf ? WC.agOf(s) : null, AC = s.wc.agC, today = s.w.cal ? s.w.cal.d : 0;
  if (!cur) return sec('지금 에이전트', '없음', h('div', { class: 'empty' }, '에이전트가 없으면 관심 구단 일부만 들리고, 협상·광고·세무는 혼자 합니다. 아래 명단에서 고르세요.'));
  const pen = WC.agPenalty(s), up = AC && AC.upMon || 0;
  return h('div', { class: 'sec agcur' }, h('div', { class: 'in' },
    agHead(cur, h('span', { class: 'chip good' }, '계약 중')),
    h('div', { class: 'mute agd' }, cur.d),
    h('div', { class: 'agq' }, h('div', null, h('span', { class: 'mute' }, '계약'), h('b', null, AC ? `${C.fmtDateY(AC.until)}까지` : '-')), h('div', null, h('span', { class: 'mute' }, '매달'), h('b', null, eur(AC ? AC.mon : 0)), up ? h('small', { class: 'mute' }, ` (추가 업무 ${eur(up)})`) : null), h('div', null, h('span', { class: 'mute' }, '수수료'), h('b', null, `연봉의 ${Math.round((AC ? AC.pct : cur.pct) * 1000) / 10}%`)), h('div', null, h('span', { class: 'mute' }, '구단 관계'), h('b', null, WC.REL_T[cur.rel]))),
    h('div', { class: 'lbl', style: { margin: '12px 0 6px' } }, '맡길 영역 · 칸을 누르면 그 단계로 (기본 단계는 무료, 그 위는 매달 추가비)'),
    areaGrid(s, cur, true),
    h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' } },
      h('button', { class: 'btn sm', onclick: () => negAgent(s, cur, true) }, '계약 연장'),
      h('button', { class: 'btn sm ghost', onclick: () => { if (!confirmTwice('agx', `한 번 더 누르면 해지합니다. 위약금 ${eur(pen)} (남은 기간 수수료의 50%)`)) return; const r = WC.agSet(s, null); if (r.no) toast(r.why); else toast(`해지했습니다${r.pen ? ` · 위약금 ${eur(r.pen)}` : ''}.`); redo(); } }, `해지 (위약금 ${eur(pen)})`))));
}
function agSearchSec(s) {
  const WC = C.WC, cur = WC.agOf(s), today = s.w.cal ? s.w.cal.d : 0, v = U.st.agf = U.st.agf || { st: 'all', sp: '', so: 'fee' };
  const pool = WC.agPool(s).filter(a => !cur || a.id !== cur.id);
  const L0 = pool.filter(a => (v.st === 'all' || (v.st === 'lo' ? a.star <= 2 : v.st === 'mid' ? a.star === 3 : a.star >= 4)) && (!v.sp || (a.cap[v.sp] || 0) >= 3)).sort((a, b) => v.so === 'star' ? b.star - a.star || a.base - b.base : v.so === 'sp' && v.sp ? (b.cap[v.sp] - a.cap[v.sp]) || (b.lv[v.sp] - a.lv[v.sp]) : WC.agQuote(s, a, '1').yr - WC.agQuote(s, b, '1').yr);
  const seg = (k, opts) => h('div', { class: 'seg' }, ...opts.map(([x, l]) => h('button', { class: v[k] === x ? 'on' : '', onclick: () => { v[k] = x; U.stay(); } }, l)));
  const spSel = h('select', { class: 'wsel', onchange: e => { v.sp = e.target.value; if (v.sp) v.so = 'sp'; else if (v.so === 'sp') v.so = 'fee'; U.stay(); } }, h('option', { value: '' }, '전문 영역: 전체'), ...WC.AGAREA.map(([k, n]) => h('option', { value: k, selected: v.sp === k ? true : null }, `${n} 3단계 이상`)));
  const card = a => { const lock = (s.p.rep || 0) < a.rep, q = WC.agQuote(s, a, '1'), ban = (s.wc.agBan || {})[a.id] > today;
    return h('div', { class: 'agcard' + (lock ? ' lock' : '') }, agHead(a), h('div', { class: 'mute agd' }, a.d), areaGrid(s, a, false),
      h('div', { class: 'agf' }, h('span', null, h('b', null, eur(q.yr)), h('small', { class: 'mute' }, ` /시즌 · 기본 ${eur(a.base)} + 연봉의 ${Math.round(a.pct * 1000) / 10}%`)), lock ? h('small', { class: 'mute' }, `명성 ${a.rep} 이상`) : ban ? h('small', { class: 'mute' }, '당분간 협상 불가') : null),
      h('button', { class: 'btn sm', disabled: lock || ban ? true : null, onclick: () => negAgent(s, a, false) }, cur ? '이 에이전트로 바꾸기' : '계약 협상'));
  };
  return h('div', { class: 'sec' }, h('h3', null, '에이전트 찾기', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, `명단 ${pool.length}명 · 이적시장마다 바뀜`)),
    h('div', { class: 'in' }, h('div', { class: 'agfilt' }, seg('st', [['all', '전체'], ['lo', '★1~2'], ['mid', '★3'], ['hi', '★4~5']]), spSel, seg('so', [['fee', '싼 순'], ['star', '별 순']].concat(v.sp ? [['sp', '전문 순']] : []))),
      L0.length ? h('div', { class: 'aggrid' }, ...L0.map(card)) : h('div', { class: 'empty' }, '조건에 맞는 에이전트가 없습니다.'),
      h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '8px' } }, '칸 색: 채움 = 계약하면 바로 맡는 기본 단계 · 테두리 = 돈을 더 주면 올릴 수 있는 단계 · 흐림 = 이 에이전트는 못 함. 계약 영역 1단계는 누구나 기본입니다. 별이 높을수록 상한이 대체로 높지만 영역마다 다릅니다. 계약 기간(6개월~3시즌) 비용은 매달 1일에 나눠 내고, 도중에 해지하면 남은 기간 수수료의 50%를 위약금으로 냅니다.')));
}
let tw = {}; const confirmTwice = (k, msg) => { const t = Date.now(); if (tw[k] && t - tw[k] < 3000) { tw[k] = 0; return true; } tw[k] = t; toast(msg, 3000); return false; };
// 에이전트와 계약 조건 협상: 기간 고르기 → 수수료 깎기(최대 3번, 2번 거절당하면 30일 협상 불가) → 계약
function negAgent(s, a, ext) {
  const WC = C.WC, st = { tries: 0, fail: 0, adj: 0 }; let term = '1';
  const cur = WC.agOf(s), pen = cur && cur.id !== a.id ? WC.agPenalty(s) : 0;
  U.overlay(close => {
    const body = h('div', { class: 'body', style: { display: 'grid', gap: '12px' } }), msg = h('div', { class: 'mute agmsg' });
    const draw = () => { const q = WC.agQuote(s, a, term, st.adj), mon = Math.round(q.total / Math.max(1, Math.round(q.t.days / 30.4))), ok = (s.p.money || 0) >= mon + pen;
      U.rc(body,
        h('div', { class: 'mute agd' }, a.d), areaGrid(s, a, false),
        h('div', null, h('div', { class: 'lbl' }, '계약 기간'), h('div', { class: 'seg', style: { marginTop: '6px' } }, ...WC.AGTERM.map(t => { const qq = WC.agQuote(s, a, t.k, st.adj); return h('button', { class: term === t.k ? 'on' : '', onclick: () => { term = t.k; draw(); } }, t.l, qq.disc > 0 ? h('small', { class: 'agdisc' }, ` −${qq.disc}%`) : null); }))),
        h('div', { class: 'agq' }, h('div', null, h('span', { class: 'mute' }, '수수료'), h('b', null, `연봉의 ${Math.round(q.pct * 1000) / 10}%`)), h('div', null, h('span', { class: 'mute' }, '시즌당'), h('b', null, eur(q.yr))), h('div', null, h('span', { class: 'mute' }, `${q.t.l} 합계`), h('b', null, eur(q.total))), h('div', null, h('span', { class: 'mute' }, '매달'), h('b', null, eur(mon)))),
        pen ? h('div', { class: 'mute', style: { fontSize: '12px' } }, `지금 에이전트 ${cur.n} 해지 위약금 ${eur(pen)}이(가) 함께 나갑니다.`) : null,
        msg,
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
          h('button', { class: 'btn sm ghost', disabled: st.tries >= 3 || st.fail >= 2 ? true : null, onclick: () => { const r = WC.agHaggle(s, a, term, st); msg.textContent = r.why; msg.className = 'agmsg ' + (r.ok ? 'good' : 'bad'); U.save(); if (r.gone) { close(); redo(); return; } draw(); } }, `수수료 깎기 (${3 - st.tries}번)`),
          h('button', { class: 'btn sm', disabled: ok ? null : true, onclick: () => { const r = WC.agSet(s, a.id, term, st.adj); if (r.no) { msg.textContent = r.why; return; } toast(ext ? `${a.n}와 계약을 연장했습니다.` : `${a.n}와 ${q.t.l} 계약했습니다.`); close(); redo(); } }, ext ? `연장 (첫 달 ${eur(mon)})` : `계약 (첫 달 ${eur(mon)})`),
          ok ? null : h('small', { class: 'mute' }, '재산이 부족합니다')));
    };
    draw();
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, h('span', null, stars(a.star)), ` ${a.t} · 협상`), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, ext ? `${a.n}와 계약 연장` : `${a.n}와 계약`)), body];
  }, { cls: 'agbox', clickClose: true });
}
// 에이전트 업무 (재계약·광고·부상·은퇴 후 진로 + 자동 업무) — 영역 단계가 있어야 켜진다
function agWorkSec(s) {
  const N = C.NEG, WC = C.WC; if (!N || !N.AGSV) return null; const cur = WC.agOf ? WC.agOf(s) : null, res = h('div');
  const rows = N.AGSV.map(([k, l, d, cd, ar, need]) => { const auto = cd < 0, lv = cur ? WC.agL(s, ar) : 0, on = cur && lv >= need, rd = auto ? null : N.agReady(s, k);
    const st = !cur ? '에이전트 필요' : on ? (auto ? `진행 중 · ${WC.AGNAME[ar]} ${lv}단계` : null) : (cur.cap[ar] || 0) >= need ? `${WC.AGNAME[ar]} ${need}단계 필요` : '이 에이전트는 못 함';
    return h('div', { class: 'agw' + (auto ? ' auto' : '') + (on ? '' : ' off') }, h('div', null, h('b', null, l), h('small', { class: 'mute' }, d)),
      auto || !on ? h('span', { class: 'chip' + (on ? ' good' : '') }, st) : h('button', { class: 'btn sm' + (rd.ok ? '' : ' ghost'), disabled: rd.ok ? null : true, title: rd.ok ? '' : rd.why, onclick: () => { const r = N.agDo(s, k); U.save(); res.replaceChildren(h('div', { class: 'result ' + (r.ok && !r.fail ? 'good' : 'neu') }, h('span', null, r.why || ''))); setTimeout(() => U.stay(), 1600); } }, rd.ok ? '맡기기' : String(rd.why || '불가').replace(/\.$/, '')));
  });
  return h('div', { class: 'sec' }, h('h3', null, '에이전트 업무', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, cur ? `${cur.n} · 맡긴 영역 단계만큼` : '에이전트와 계약하면 쓸 수 있습니다')), h('div', { class: 'in agws' }, ...rows, res));
}
U.wcIntSec = s => { s.wc.intSeen = L().visible(s).map(x => x.c + ':' + x.lv); return intSec(s); }; // v62: 이적센터에서 씀 (열면 관심 구단 알림 확인)
const txLink = () => h('div', { class: 'sec' }, h('div', { class: 'in', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } }, h('span', { class: 'mute', style: { fontSize: '12.5px' } }, '나를 지켜보는 구단·문의·이적 제의·재계약은 이적센터에서 봅니다.'), h('button', { class: 'btn ghost sm', onclick: () => U.setTab('txc') }, '이적센터 ▸')));
const only = s => !C.WCL || !s.wc ? [h('div', { class: 'empty' }, '월드 커리어에서만 쓸 수 있습니다.')] : null;
// v73: 탭 분리 — 재무(재산·계약·스폰서·지출·투자) / 에이전트(지금 에이전트·업무·찾기) / 부상
U.wcAgentTab = function (s) { const o = only(s); if (o) return o; return [h('div', { class: 'wclg' }, h('div', { class: 'wclcol' }, agentSec(s), agWorkSec(s)), h('div', { class: 'wclcol' }, agSearchSec(s)))]; };
U.wcFinTab = function (s) { const o = only(s); if (o) return o;
  const right = h('div', { class: 'wclcol' }, recSec(s), sponSec(s), optSec(s)); if (U.wcSupPanel) right.append(U.wcSupPanel(s, ['pr', 'family'])); right.append(oneSec(s), invSec(s));
  return [h('div', { class: 'wclg' }, h('div', { class: 'wclcol' }, moneySec(s), contractSec(s), txLink()), right)]; };
U.wcInjTab = function (s, hist) { const o = only(s); if (o) return o;
  const ag = C.WC.agOf(s), l = ag ? C.WC.agL(s, 'inj') : 0;
  const left = h('div', { class: 'wclcol' }, injSec(s) || sec('부상 관리', '현재 부상 없음', h('div', { class: 'empty' }, '부상 중이면 여기서 치료 방법을 고릅니다.')));
  left.append(sec('부상 예방 (에이전트)', ag ? (l ? `${ag.n} · 부상 예방 ${l}단계` : `${ag.n} · 맡지 않음`) : '에이전트 없음', h('div', { class: 'mute', style: { fontSize: '12.5px' } }, l ? `컨디셔닝·의료 전문가를 연결해 부상 확률과 재발 위험을 낮추고, 다쳤을 때 회복도 조금 빨라집니다. 30대 노쇠도 조금 늦춥니다. 단계가 높을수록 효과가 큽니다 (지금 ${l}단계). 단계는 에이전트 탭에서 바꿉니다.` : '에이전트 탭에서 \'부상 예방\' 영역을 맡기면 부상 확률·재발 위험이 줄어듭니다. 다쳤을 때는 위의 치료 방법을 고릅니다.')));
  return [h('div', { class: 'wclg' }, left, h('div', { class: 'wclcol' }, ...(hist || [])))]; };
})(window);
// 홈 화면 요약 (에이전트·생활)
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI, { h } = U;
U.wcLifeMini = function (s) {
  const L = C.WCL; if (!L || !s.wc) return null;
  const Lf = L.of(s), vis = L.visible(s), off = (Lf.spOff || []).length, top = vis.filter(x => x.lv >= 2).slice(0, 2);
  const row = (k, v) => h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '13px' } }, h('span', { class: 'mute' }, k), h('b', null, v));
  return h('div', { class: 'panel' }, h('div', { class: 'ph', style: { padding: '12px 16px' } }, h('b', null, '에이전트·생활'), h('button', { class: 'btn ghost sm', onclick: () => { U.st.wcpt = 'fin'; U.setTab('profile'); } }, '열기')),
    h('div', { style: { display: 'grid', gap: '6px', padding: '4px 16px 14px' } },
      row('재산', C.fmtEUR(Math.max(0, s.p.money || 0))),
      row(h('span', { class: 'lnk', onclick: () => U.setTab('txc') }, '관심 구단'), vis.length ? h('span', null, `${vis.length}곳`, ...top.flatMap((x, i) => [i ? ', ' : ' · ', s.w.clubs[x.c] ? h('span', { class: 'lnk', onclick: () => U.openClub(x.c) }, s.w.clubs[x.c].name) : ''])) : '없음'),
      off ? h('div', { class: 'chip good', style: { justifySelf: 'start' } }, `스폰서 제안 ${off}건 — 답을 기다립니다`) : null,
      Lf.ask ? row('문의 중', (s.w.clubs[Lf.ask.c] || {}).name || '') : null));
};
})(window);
