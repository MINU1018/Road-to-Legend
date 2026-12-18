// Road to Legend — 이적 협상 화면 (v56): 협상 테이블 · 구단 간 협상 상태 · 시즌 중 이적 센터
(function (G) {
'use strict';
const U = G.TCUI, C = G.TC, h = U.h;
const S = () => U.S();
const toast = (m, t) => U.toast && U.toast(m, t);
const eur = x => C.fmtEUR ? C.fmtEUR(x || 0) : String(x);
const TX = () => C.TX;
const seg = (opts, val, on, lockTxt) => h('div', { class: 'seg txseg' + (lockTxt ? ' locked' : '') }, ...opts.map(([k, l]) => h('button', { class: String(k) === String(val) ? 'on' : '', disabled: lockTxt ? true : null, onclick: () => on(k) }, l)));
const WPCT = [[.9, '90%'], [1, '100%'], [1.1, '110%'], [1.2, '120%'], [1.35, '135%'], [1.5, '150%'], [1.75, '175%']];
const cname = id => (S().w.clubs[id] || {}).name || '구단';

// 구단 간 협상 상태 (제의 목록·이적 센터 공통)
U.txClubBox = function (o, after) {
  const s = S(), cs = o.cs || (TX() ? TX().initClub(s, o) : null); if (!cs) return null;
  const seeAsk = C.WC.agOf && C.WC.agOf(s);
  const st = cs.renew ? ['good', `지금 구단의 재계약 제안${o.why ? ' · ' + o.why : ''} · 이적료 없음`] : cs.free ? ['good', o.pre ? '사전 계약 (자유 이적) · 내 구단 동의 필요 없음' : '자유 계약 · 내 구단 동의 필요 없음'] : cs.bo ? ['good', `바이아웃 ${eur(o.fee)} 지불 · 내 구단이 막을 수 없음`] : cs.st === 'ok' ? ['good', `내 구단 합의 · 이적료 ${eur(o.fee)}`] : cs.st === 'no' ? ['bad', cs.nfs ? `내 구단 거절 · 판매 불가 선수로 분류 · 제의 ${eur(o.fee)}` : `내 구단 거절 · 제의 ${eur(o.fee)}${seeAsk ? ` (요구 ${eur(cs.ask)})` : ''}`] : ['', `구단 간 협상 중 · 제의 ${eur(o.fee)}${seeAsk ? ` / 요구 ${eur(cs.ask)}` : ''}${cs.n ? ` · ${cs.n}차 협상` : " · 협상 시작 전"}`];
  const bids = cs.bids && cs.bids.length > 1 ? h('small', { class: 'mute' }, '제의 흐름 ' + cs.bids.map(eur).join(' → ')) : null;
  const acts = cs.st === 'no' && !cs.free && !cs.bo ? h('div', { class: 'txacts' },
    h('button', { class: 'btn ghost sm', disabled: cs.req ? true : null, onclick: () => { const r = TX().pressure(s, o, 'req'); toast(r.why || '', 3200); U.save(); after && after(); } }, '이적 요청서 제출', h('small', null, '구단 신뢰 −15')),
    h('button', { class: 'btn ghost sm', disabled: cs.press ? true : null, onclick: () => { const r = TX().pressure(s, o, 'press'); toast(r.why || '', 3600); U.save(); after && after(); } }, '언론 플레이', h('small', null, '구단 신뢰 −25 · 역효과 위험'))) : null;
  return h('div', { class: 'txclub' }, h('span', { class: 'chip ' + st[0] }, st[1]), bids, acts);
};

// 협상 테이블: 역할·주급·기간·계약금·보너스·바이아웃·등번호·키커·초상권·강등 조항
U.txNeg = function (o, after) {
  const s = S(), c = s.w.clubs[o.club]; if (!c || !TX()) return;
  const ng = TX().negInit(s, o), base = C.WC.negInit(s, o).w0;
  const t = Object.assign(TX().defTerms(s, o), o.terms || {}); t.pct = Math.max(.9, Math.round(t.wage / Math.max(1, base) * 100) / 100);
  return U.overlay(close => {
    const body = h('div', { class: 'body txneg' }), res = h('div', { class: 'txres' });
    const L = ng.locks;
    const draw = () => {
      const lockTxt = k => L[k] ? (k === 'num' ? '원하는 번호는 이미 주인이 있음' : k === 'kick' ? '감독 권한' : '높게만 가능') : '';
      const row = (lbl, el, lk) => h('div', { class: 'txrow' }, h('span', { class: 'lbl' }, lbl, lk ? h('small', { class: 'txlock' }, ` · 구단 고정: ${lk}`) : null), el);
      const wage = Math.round(base * t.pct / 100) * 100; t.wage = wage;
      const D = TX().cost(s, o, t), P = ng.head + 2, gap = P - D, hint = C.WC.agA && C.WC.agA(s, 'neg') >= 2 ? (gap > 6 ? '에이전트: 아직 여유가 있습니다' : gap > 0 ? '에이전트: 구단 상한에 가깝습니다' : gap > -10 ? '에이전트: 구단 상한을 조금 넘습니다' : '에이전트: 받아들이기 어려운 수준입니다') : null;
      body.replaceChildren(...[
        h('div', { class: 'txpat' }, h('span', { class: 'mute' }, '구단 인내심'), h('span', { class: 'pips' }, ...Array.from({ length: ng.pat0 }, (_, i) => h('i', { class: i < ng.pat ? 'on' : '' }))), h('small', { class: 'mute' }, `제시 ${ng.n}번`)),
        row('역할', seg(C.WC.ROLES.map(r => [r, C.ROLELABEL[r]]), t.role, k => { t.role = k; draw(); })),
        row(`주급 · ${eur(wage)} (구단 제시 ${eur(base)}의 ${Math.round(t.pct * 100)}%)`, seg(WPCT, t.pct, k => { t.pct = +k; draw(); })),
        row('계약 기간', seg([1, 2, 3, 4, 5].map(y => [y, y + '년']), t.years, k => { t.years = +k; draw(); })),
        row('계약금', seg(TX().ITEMS.sign, t.sign, k => { t.sign = +k; draw(); })),
        row('성과 보너스 (출전·골·도움)', seg(TX().ITEMS.bon, t.bon, k => { t.bon = +k; draw(); })),
        row('바이아웃 조항', seg(TX().ITEMS.bo, t.bo, k => { t.bo = +k; draw(); }), L.bo ? lockTxt('bo') : ''),
        row('등번호', h('div', { class: 'txnum' }, h('input', { type: 'number', min: 1, max: 99, value: t.num || '', placeholder: '구단 배정', disabled: L.num ? true : null, oninput: e => { t.num = +e.target.value || 0; } }), h('small', { class: 'mute' }, '7·9·10·11번은 더 어렵습니다')), L.num ? lockTxt('num') : ''),
        row('전담 키커', seg(TX().ITEMS.kick, t.kick, k => { t.kick = +k; draw(); }, L.kick ? lockTxt('kick') : ''), L.kick ? lockTxt('kick') : ''),
        row('초상권 수익 배분', seg(TX().ITEMS.img, t.img, k => { t.img = +k; draw(); })),
        row('강등 시 이적 조항', seg(TX().ITEMS.rel, t.rel, k => { t.rel = +k; draw(); })),
        hint ? h('div', { class: 'mute txhint' }, hint) : null,
        h('p', { class: 'mute', style: { margin: 0, fontSize: '12px', lineHeight: 1.5 } }, '요구가 많을수록 구단 인내심이 줄고, 바닥나면 협상이 끝나 한동안 이 구단과 협상할 수 없습니다. 구단은 고정 주급보다 성과 보너스를 덜 부담스러워합니다. 바이아웃을 낮게 넣을수록, 초상권을 많이 가져갈수록 구단이 꺼립니다.'),
        res,
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
          h('button', { class: 'btn', disabled: ng.pat <= 0 ? true : null, onclick: () => send() }, '조건 제시'),
          o.cnt2 ? h('button', { class: 'btn ghost', onclick: () => { TX().takeCounter(s, o); U.save(); close(); after && after(); toast('구단 수정안으로 합의했습니다.'); } }, '수정안 받아들이기') : null,
          h('button', { class: 'btn ghost', onclick: () => close() }, '닫기'))].filter(Boolean));
    };
    const send = () => {
      const r = TX().ask2(s, o, Object.assign({}, t)); U.save();
      if (r.no) { if (U.negFlash) U.negFlash(body, '제시할 수 없는 조건', r.why); else res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, '제시할 수 없는 조건'), h('span', { class: 'mute' }, r.why))); return; }
      if (r.ok) { res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, '합의했습니다'), h('span', { class: 'mute' }, termTxt(o.terms)))); setTimeout(() => { close(); after && after(); }, 900); toast(`${cname(o.club)}와 개인 조건에 합의했습니다.`); return; }
      if (r.gone) { if (U.negDead) U.negDead(r.why, () => { close(); after && after(); }); else { close(); after && after(); } return; }
      res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, '구단의 수정안'), h('span', { class: 'mute' }, r.why), h('div', null, termTxt(r.counter))));
      draw(); body.querySelector('.txres') && body.querySelector('.txres').replaceWith(res);
    };
    draw();
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, o.type === 'loan' ? '임대 협상' : o.type === 'renew' ? '재계약 협상' : '개인 협상'), h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, U.crest ? U.crest(c, 32) : null, h('div', null, h('h2', { style: { margin: 0 } }, c.name), h('div', { class: 'mute', style: { fontSize: '12.5px' } }, `${(s.w.lg[c.lg] || {}).name || ''} · 구단 예상 역할 ${C.ROLELABEL[C.roleAt(s, c)]}`)))), body];
  }, { cls: 'wcev txbox', keep: true });
};
const termTxt = x => x ? [C.ROLELABEL[x.role], eur(x.wage), `${x.years}년`, x.sign ? '계약금 ' + ['', '8주치', '20주치'][x.sign] : '', x.bon === 2 ? '보너스 높게' : x.bon === 0 ? '보너스 없음' : '', x.bo ? '바이아웃 ' + ['', '낮게', '보통', '높게'][x.bo] : '', x.num ? `${x.num}번` : '', x.kick ? ['', 'PK 키커', 'PK·FK 키커'][x.kick] : '', x.img ? `초상권 ${x.img}%` : '', x.rel ? '강등 조항' : ''].filter(Boolean).join(' · ') : '';
U.txTermTxt = termTxt;

// 시즌 중 이적 센터 (v62: 이적센터 탭)
// v67: 관전 모드(ui_cal.js)의 이적시장 패널과 이름이 같다 — 내 커리어가 아니면 그쪽을 쓴다 (전에는 관전 모드 화면이 오류로 멈췄다)
const txPanelW = U.txPanel;
U.txPanel = function (s, opt) {
  if (!s || !s.wc) return txPanelW ? txPanelW(s, opt) : null;
  if (!TX()) return null; const X = TX().st(s), d = s.w.cal ? s.w.cal.d : 0, tw = C.txWindowAt ? C.txWindowAt(d) : null, pre = TX().preOK(s, d);
  const live = X.deals.filter(o => !o.done && !o.dead && !(o.at && o.at > d)), past = X.deals.filter(o => o.done || o.dead).slice(0, 8);
  const redo = () => U.stay();
  const card = o => { const c = s.w.clubs[o.club]; if (!c) return null; const cs = o.cs || {};
    const chips = [o.type === 'renew' ? h('span', { class: 'chip gold' }, '재계약') : null, o.type === 'loan' ? h('span', { class: 'chip blue' }, '임대') : null, o.bo ? h('span', { class: 'chip gold' }, '바이아웃') : null, o.pre ? h('span', { class: 'chip good' }, '사전 계약') : null, o.hijack ? h('span', { class: 'chip' }, `가로채기 (${cname(o.hijack)})`) : null, o.src === 'direct' ? h('span', { class: 'chip' }, '내가 먼저 제의') : null, o.late ? h('span', { class: 'chip bad' }, '마감 직전') : null, s.car.status === 'loan' && s.car.parent && o.club !== s.car.parent ? h('span', { class: 'chip', title: '임대 중 이적은 원소속팀이 협상하고, 임대를 조기 해지해야 합니다' }, `원소속 ${cname(s.car.parent)} 협상`) : null].filter(Boolean);
    return h('div', { class: 'txcard' }, h('div', { class: 'txch' }, U.crest ? U.crest(c, 32) : null, h('div', null, h('b', { class: 'lnk', onclick: () => U.openClub(c.id) }, c.name), h('small', { class: 'mute' }, `${(s.w.lg[c.lg] || {}).name || ''} · 전력 ${c.str.toFixed(1)} · 예상 역할 ${C.ROLELABEL[o.role] || ''}`)), h('div', { class: 'txchips' }, ...chips)),
      U.txClubBox(o, redo), U.rlDealBox ? U.rlDealBox(s, o) : null, // v66: 이적료 구조·워크퍼밋·쿼터
      o.stg ? h('div', { class: 'txstage' }, ...[['합의', 1], ['메디컬', o.stg !== 'med' ? 1 : 0, o.medD], ['공식 발표', o.stg === 'fin' ? 1 : 0, o.regD]].map(([l, ok, dd]) => h('span', { class: 'txst' + (ok ? ' ok' : '') }, l, dd ? h('small', null, C.fmtDateY(dd)) : null))) : null,
      h('div', { class: 'mute txterm' }, o.neg ? '합의한 조건: ' + U.txTermTxt(o.terms) : `구단 제시: ${eur(o.wage)} · ${o.years}년${o.exp ? ` · 답변 기한 ${C.fmtDateY(o.exp)}` : ''}`),
      h('div', { class: 'txacts' },
        cs.st === 'ok' && !o.stg ? h('button', { class: 'btn sm ghost', onclick: () => U.txNeg(o, redo) }, o.negRes === 'deal' ? '합의 조건 보기' : '개인 협상') : null,
        cs.st === 'ok' && !o.stg ? h('button', { class: 'btn sm', title: o.type === 'renew' ? '서명하면 바로 새 계약이 적용됩니다' : '메디컬 일정을 잡아도 최종 서명 전까지는 법적 구속력이 없습니다', onclick: () => { const r = TX().finish(s, o); U.save(); if (r.no) toast(r.why || '진행할 수 없습니다.', 3200); else toast(r.renew ? r.why : `${c.name} 메디컬 일정이 잡혔습니다 — ${C.fmtDateY(o.medD)}`, 3200); U.stay(); } }, o.type === 'renew' ? (o.negRes === 'deal' ? '합의 조건으로 서명' : '기본 조건으로 재계약') : o.negRes === 'deal' ? '메디컬 일정 잡기' : '기본 조건으로 합의 · 메디컬') : null,
        o.stg === 'reg' && C.NEG && C.NEG.postpone ? h('button', { class: 'btn sm ghost', title: '최종 서명 전까지는 다른 제의를 받아도 됩니다. 연기 후 다른 구단으로 가면 이 구단과 관계가 틀어집니다', onclick: () => { const r = C.NEG.postpone(s, o); U.save(); toast(r.why || '', 3200); redo(); } }, '확정 연기') : null,
        o.stg ? h('span', { class: 'mute', style: { fontSize: '12px' } }, o.stg === 'med' ? `메디컬 테스트 ${C.fmtDateY(o.medD)}` : `메디컬 통과 · ${C.fmtDateY(o.regD)} 공식 발표`) : h('button', { class: 'btn sm ghost', onclick: () => { if (TX().remember) TX().remember(s, o, null, 'rej'); o.dead = 1; o.why = '내가 거절'; U.save(); redo(); } }, '거절')));
  };
  const sub = tw ? `${tw.kind === 'winter' ? '겨울' : '여름'} 이적시장 · ${C.fmtDateY(tw.d1)} 마감 (${Math.max(0, tw.d1 - d)}일 남음) · ${tw.kind === 'winter' ? '시즌 중 보강 위주 — 제의가 적고, 구단이 주축은 잘 내주지 않음' : '새 시즌 준비 — 제의가 많고 큰 이적이 오감'}` : pre ? '계약 만료 6개월 이내 · 사전 계약(자유 이적) 협상 가능' : '이적시장이 닫혀 있습니다 (여름 6/15~9/1 · 겨울 1/1~1/31)';
  return h('div', { class: 'sec' }, h('h3', null, '이적 제의·협상', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, sub)),
    h('div', { class: 'in', style: { display: 'grid', gap: '10px' } },
      h('div', { class: 'mute', style: { fontSize: '12px', lineHeight: 1.5 } }, '흐름: 구단 제의 → 내 구단과 이적료 협상(며칠에 걸쳐 오감) → 개인 협상 → 메디컬 → 이적. 바이아웃 이상 제의와 자유·사전 계약은 내 구단이 막을 수 없습니다.' + (s.car.bo ? ` 내 바이아웃: ${eur(s.car.bo)}` : '')),
      live.length ? h('div', { class: 'txlist' }, ...live.map(card)) : h('div', { class: 'mute', style: { fontSize: '13px' } }, tw || pre ? '진행 중인 거래가 없습니다.' : '이적시장이 열리면 제의가 들어옵니다.'),
      (tw || pre) ? h('div', { class: 'reqbox' }, h('div', null, h('b', null, '구단에 직접 제의'), h('div', { class: 'mute', style: { fontSize: '12px' } }, `이번 이적시장 남은 횟수 ${TX().directLeft(s)}번 · 지금 구단도 소식을 듣습니다`)), h('div', { class: 'reqbtns' }, h('button', { class: 'btn ghost sm', disabled: TX().directLeft(s) <= 0 ? true : null, onclick: () => U.txDirect() }, '구단 고르기'))) : null,
      past.length ? h('details', null, h('summary', { class: 'mute' }, `지난 거래 ${past.length}건`), h('div', { class: 'txpast' }, ...past.map(o => h('div', { class: 'kvrow' }, h('span', null, cname(o.club)), h('span', { class: 'mute' }, o.done ? (o.type === 'renew' ? '재계약' : o.pre ? '사전 계약' : '이적') : o.why || '종료'))))) : null));
};
// ---------- v62: 이적센터 탭 (내 선수 옆) — 이적 제의·협상, 재계약, 관심 구단, 이적·임대 요청, 이적 기록 ----------
U.pages.txc = function () {
  const s = S(), w = s.w, root = h('div', { class: 'wrap prof screen txc', style: { maxWidth: '1280px' } });
  root.append(U.pageHead('이적센터', '이적 제의·협상 · 재계약 · 나를 지켜보는 구단 · 이적·임대 요청 · 이적 기록'));
  if (!s.wc || !TX()) { root.append(h('div', { class: 'sec' }, h('div', { class: 'empty' }, '월드 커리어에서만 쓸 수 있습니다.'))); return root; }
  const d = w.cal ? w.cal.d : 0, tw = C.txWindowAt ? C.txWindowAt(d) : null, pre = TX().preOK(s, d), car = s.car;
  const nextWin = () => { const [, m, dd] = C.ymd(d); return (m >= 2 && m < 6) || (m === 6 && dd < 15) ? '6월 15일' : '1월 1일'; };
  const vis = C.WCL && C.WCL.visible ? C.WCL.visible(s) : [], live = TX().st(s).deals.filter(o => !o.done && !o.dead && !(o.at && o.at > d));
  const yl = car.contract != null ? car.contract - w.year : null;
  const K = [
    [tw ? `${tw.kind === 'winter' ? '겨울' : '여름'} · ${Math.max(0, tw.d1 - d)}일 남음` : pre ? '사전 계약 가능' : '닫힘', tw ? '이적시장 열림' : pre ? '이적시장 닫힘' : `이적시장 · 다음 ${nextWin()}`],
    [eur(TX().val(s)), '시장 가치'],
    [car.status === 'first' && car.contract != null ? `${car.contract + 1}. 6.` : car.status === 'loan' ? '임대 중' : '-', yl != null && car.status === 'first' ? (yl <= 0 ? '계약 만료 · 이번 시즌 끝' : `계약 만료 · ${yl}년 남음`) : '계약 만료'],
    [eur(car.wage), '주급'],
    [car.bo ? eur(car.bo) : '없음', '바이아웃'],
    [`${Math.round(TX().ctOf(s))}`, '구단 신뢰 (0~100)'],
    [`${live.length}건`, '진행 중인 거래'],
    [`${vis.length}곳`, '관심 구단']];
  root.append(h('div', { class: 'sec' }, h('div', { class: 'in' }, h('div', { class: 'dckpi txckpi' }, ...K.map(([a, b]) => h('div', null, h('b', null, a), h('small', { class: 'mute' }, b)))))));
  const notes = [];
  if (TX().lockedIn(s)) notes.push(`최근 재계약했습니다 (${C.fmtDateY(s.wc.renewD + 330)}까지) — 바이아웃 이상이거나 아주 큰 제의가 아니면 구단이 이적을 막습니다.`);
  if (car.status === 'loan' && car.parent) notes.push(`${cname(car.parent)}에서 임대 중 — 다른 구단 이적은 원소속팀이 협상합니다.`);
  if (notes.length) root.append(h('div', { class: 'txcnote' }, ...notes.map(t => h('div', null, t))));
  const R = U.clubTxReq ? U.clubTxReq(s) : null;
  const left = h('div', { class: 'txccol' }, U.txPanel(s), R && R.offers);
  const right = h('div', { class: 'txccol' }, U.wcIntSec ? U.wcIntSec(s) : null);
  if (R) right.append(h('div', { class: 'sec' }, h('h3', null, '구단에 요청', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, '구단은 며칠 검토한 뒤 알림으로 답합니다')), h('div', { class: 'in cqgrid' }, ...R.btns)), R.log);
  // 시장 가치 추이 · 이적 기록
  const tl = (s.clubsJoined || []).slice().reverse().map(j => { const c = w.clubs[j.club];
    return h('div', { class: 'txhrow' }, h('span', { class: 'mute' }, j.d ? C.fmtDateY(j.d) : j.winter ? `${j.y + 1}. 1.` : `${j.y}. 7.`), U.crest && c ? U.crest(c, 20) : h('span'), h('span', null, c ? h('b', { class: 'lnk', onclick: () => U.openClub(c.id) }, c.name) : '', h('small', { class: 'mute' }, ' · ' + ({ youth: '유스 입단', pro: '프로 계약', loan: '임대', transfer: '이적', back: '임대 복귀' }[j.type] || j.type))), h('b', { class: 'num', title: j.ft && C.RL ? C.RL.termsText(j.ft) : '' }, j.fee ? eur(j.fee) + (j.ft && j.ft.add && j.ft.add.length ? ' +옵션' : '') : j.type === 'transfer' ? '자유 이적' : '-')); });
  if (U.rlTxcSec) { const rs = U.rlTxcSec(s); if (rs) right.append(rs); } // v66: 규정·조항
  right.append(h('div', { class: 'sec' }, h('h3', null, '시장 가치·이적 기록'), h('div', { class: 'in' }, (s.vh || []).length > 1 && U.valueChart ? h('div', { class: 'txcval' }, U.valueChart(s.vh, innerWidth < 640 ? 380 : 560, 200)) : h('div', { class: 'mute', style: { fontSize: '12px' } }, '시장 가치 추이는 시즌이 끝날 때마다 쌓입니다.'), tl.length ? h('div', { class: 'txhist' }, ...tl) : null)));
  root.append(h('div', { class: 'txcgrid' }, left, right));
  return root;
};
// 직접 제의: 구단 검색
U.txDirect = function () {
  const s = S(), w = s.w;
  let ty = 'transfer';
  return U.overlay(close => {
    const res = h('div'), list = h('div', { class: 'txdl' });
    const tsel = h('div', { class: 'seg' }, ...[['transfer', '완전 이적'], ['loan', '임대']].map(([k, l]) => h('button', { class: ty === k ? 'on' : '', onclick: e => { ty = k; e.currentTarget.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, l)));
    const inp = h('input', { class: 'wsel', type: 'search', placeholder: '구단 이름 (영문도 가능)', style: { width: '100%' } });
    const fold = t => (U.fold ? U.fold(t) : String(t || '').toLowerCase());
    const run = () => { const q = fold(inp.value); if (!q) { list.replaceChildren(); return; }
      const cs = Object.values(w.clubs).filter(c => c.lg && c.id !== s.car.club && (fold(c.name).includes(q) || fold(c.en).includes(q))).sort((a, b) => b.str - a.str).slice(0, 10);
      list.replaceChildren(...cs.map(c => h('button', { class: 'dcsri', onclick: () => { const r = TX().direct(s, c.id, ty); U.save(); res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, r.ok ? `${c.name}이(가) 관심을 보였습니다` : `${c.name}: 관심 없음`), h('span', { class: 'mute' }, r.ok ? '이적센터에 거래가 생겼습니다. 구단 간 협상부터 진행됩니다.' : r.why || ''))); if (r.ok) setTimeout(() => { close(); U.stay(); }, 1000); } }, U.crest ? U.crest(c, 18) : null, h('span', null, c.name), h('small', { class: 'mute' }, `${(w.lg[c.lg] || {}).name || ''} · ${c.str.toFixed(1)}`)))); };
    inp.addEventListener('input', run);
    setTimeout(() => inp.focus(), 50);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, `구단에 직접 제의 · 남은 횟수 ${TX().directLeft(s)}번`), h('h2', null, '어느 구단에 가고 싶나요?')), h('div', { class: 'body', style: { display: 'grid', gap: '10px' } }, tsel, h('small', { class: 'mute' }, '임대는 지금 구단의 허락이 먼저 필요합니다 (백업·전력 외이거나 어린 선수). 임대 중 주급은 원소속팀과 임대 구단이 나눠 내고, 직접 낮추지 않는 한 그대로 받습니다.'), inp, list, res)];
  }, { cls: 'wcev', keep: true });
};
// 날마다: 새 제의·협상 결과 알림
U.txDay = function (d) { const s = S(); if (!s || !s.wc || !TX()) return; let msgs = []; try { msgs = TX().day(s, d); } catch (e) { console.error(e); } for (const m0 of msgs) { const m = typeof m0 === 'string' ? m0 : m0.t; if (C.WC && C.WC.note) C.WC.note(s, m, 0); TX().inbox(s, { k: 'tx', t: m, go: 'tx', big: m0.big ? 1 : 0 }); } return msgs.length; };
// 알림 할 일
U.txTodo = function (s) { if (!TX() || !s.wc || !s.wc.tx) return []; const L = s.wc.tx.deals.filter(o => !o.done && !o.dead && !o.at && o.cs && (o.cs.st === 'ok' || o.cs.st === 'no')); return L.length ? [[`이적 거래 ${L.length}건 결정 필요`, '이적센터', () => U.setTab('txc')]] : []; };
// v57: 받은 소식 — 이동·확인
U.inboxGo = function (it) { const s = S(); if (it) it.ack = 1; U.save && U.save();
  if (!it || it.go === 'tx' || (it.go === 'req' && /재계약|이적|임대/.test(it.t || ''))) U.setTab('txc'); // v62: 이적센터 탭
  else if (it.go === 'req') { U.st.clubv = { tab: 'req' }; U.setTab('club'); }
  else if (it.go === 'agent' || it.go === 'life') { U.st.wcpt = it.go === 'life' ? 'fin' : 'agent'; U.setTab('profile'); }
  else if (it.go === 'card') { U.cardView && U.cardView(it.ci || -1, { reveal: true }); } };
U.inboxNew = s => ((s && s.wc && s.wc.inbox) || []).filter(x => !x.ack);
// 진행 중에 새 소식이 오면 멈추고 확인을 받는다 (U.wcOnDay에서 기다린다)
U.inboxAsk = function () {
  const s = S(), L = U.inboxNew(s).filter(x => !x.shown); if (!L.length) return Promise.resolve(null);
  L.forEach(x => { x.shown = 1; });
  return U.overlay(close => {
    const go = it => { L.forEach(x => { x.ack = 1; }); U.save && U.save(); close('stop'); setTimeout(() => U.inboxGo(it), 60); };
    close.x = () => { L.forEach(x => { x.ack = 1; }); U.save && U.save(); close(null); };
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '새 소식'), h('h2', { style: { margin: '2px 0 0' } }, L.length > 1 ? `${L.length}건의 소식이 도착했습니다` : L[0].k === 'req' ? '재계약 소식' : L[0].k === 'card' ? '새 선수 카드' : '이적 소식')),
      h('div', { class: 'body', style: { display: 'grid', gap: '8px' } }, ...L.map(it => h('button', { class: 'ibx' + (it.big ? ' big' : ''), onclick: () => go(it) }, h('span', { class: 'chip' + (it.k === 'req' ? ' blue' : it.k === 'card' ? ' good' : ' gold') }, it.k === 'req' ? '내 구단' : it.k === 'card' ? '카드' : '이적'), h('span', null, it.t), h('small', { class: 'mute' }, '열기 ›'))),
        h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' } }, h('button', { class: 'btn ghost', onclick: () => go(L[0]) }, L[0].k === 'req' ? '내 구단으로 이동' : L[0].k === 'card' ? '카드 열기' : '이적 센터로 이동'), h('button', { class: 'btn', onclick: () => { L.forEach(x => { x.ack = 1; }); U.save && U.save(); close(null); } }, '확인하고 계속')))];
  }, { cls: 'wcev ibox', keep: true });
};
})(window);
