// Road to Legend — 개인 협상 화면 (v57): 직접 입력 · 현재 계약 / 구단 안 / 내 요구 비교 · 수정안은 빨간색 · 인내심 바 · 합의 후 잠금
(function (G) {
'use strict';
const U = G.TCUI, C = G.TC, h = U.h;
const S = () => U.S();
const toast = (m, t) => U.toast && U.toast(m, t);
const TX = () => C.TX, NEG = () => C.NEG;
const eur = x => C.fmtEUR ? C.fmtEUR(x || 0) : String(x);
const cp = t => JSON.parse(JSON.stringify(t));
// 금액 입력 단위 (표시 통화 기준): 원 → 만원, 엔 → 만엔, 그 밖 → 천 단위
const MU = () => { const cur = C.cfg.currency || 'EUR', r = cur === 'EUR' ? 1 : (C.cfg.rates[cur] || 1);
  if (cur === 'KRW') return { f: (C.cfg.rates.KRW || 1500) / 1e4, u: '만원' }; if (cur === 'JPY') return { f: (C.cfg.rates.JPY || 162) / 1e4, u: '만엔' };
  return { f: r / 1e3, u: ({ EUR: '천 €', USD: '천 $', GBP: '천 £' })[cur] || '천' }; };
const WM = () => ({ year: ['연봉', 52], month: ['월급', 52 / 12], day: ['일급', 1 / 7], week: ['주급', 1] })[C.cfg.wageMode || 'week'] || ['주급', 1];
// v60: 단위를 고를 수 있다 (만원/억원 · 만엔/억엔 · 천/백만) — 입력값 옆에 실제 금액을 함께 보여 준다
function moneyIn(v, on, opt) {
  opt = opt || {}; const m = MU(), k = opt.wage ? WM()[1] : 1, cur = C.cfg.currency || 'EUR', asian = cur === 'KRW' || cur === 'JPY';
  const U2 = asian ? [[1, m.u], [1e4, m.u.replace('만', '억')]] : [[1, m.u], [1e3, m.u.replace('천', '백만')]];
  let ui = U.st.muBig ? 1 : 0, val = v || 0;
  const f = () => m.f * k / U2[ui][0];
  const fmt = x => String(Math.round(x * f() * (ui ? 1000 : 10)) / (ui ? 1000 : 10));
  const per = opt.wage ? ` /${({ year: '년', month: '월', day: '일', week: '주' })[C.cfg.wageMode || 'week']}` : '';
  const hint = h('small', { class: 'mute ngmhint' });
  const showHint = () => { hint.textContent = val ? `= ${opt.wage && C.fmtWage ? C.fmtWage(val) : eur(val)}` : ''; };
  const inp = h('input', { type: 'number', min: 0, step: 'any', class: 'ngin', value: val ? fmt(val) : '0', inputmode: 'decimal', oninput: e => { const x = Math.max(0, +e.target.value || 0); val = Math.round(x / f()); on(val); showHint(); } });
  const us = h('select', { class: 'ngunit', title: '입력 단위', onchange: e => { ui = +e.target.value; U.st.muBig = ui; inp.value = val ? fmt(val) : '0'; } }, ...U2.map(([, l], i) => { const o = h('option', { value: String(i) }, l + per); if (i === ui) o.selected = true; return o; }));
  showHint();
  return h('span', { class: 'ngmoney' }, inp, us, hint);
}
const sel = (opts, v, on) => { const el = h('select', { class: 'ngsel', onchange: e => { const o = opts.find(x => String(x[0]) === e.target.value); on(o ? o[0] : e.target.value); } }, ...opts.map(([k, l]) => { const x = h('option', { value: String(k) }, l); if (String(k) === String(v)) x.selected = true; return x; })); return el; };
const numIn = (v, mn, mx, on, ph) => h('input', { type: 'number', min: mn, max: mx, class: 'ngin sm', value: v ? String(v) : '', placeholder: ph || '없음', oninput: e => { const x = Math.round(+e.target.value || 0); on(Math.max(0, Math.min(mx, x))); } });
const roleOpts = s => C.WC.ROLES.slice().reverse().map(r => [r, r === 'reserve' && s.p.age <= 21 ? '유망주' : C.ROLELABEL[r]]);
// 값 → 글자
function vtxt(s, k, v) {
  const L = NEG().LBL[k]; if (!L) return String(v);
  const kind = L[2];
  if (v == null || v === '' || (kind !== 'role' && kind !== 'sel' && !v) || (kind === 'pair' && !(v.n > 0 && v.v > 0))) return kind === 'bool' ? '아니오' : '없음';
  if (kind === 'role') return v === 'reserve' && s.p.age <= 21 ? '유망주' : C.ROLELABEL[v] || v;
  if (kind === 'bool') return v ? '예' : '아니오';
  if (kind === 'sel') { const o = L[3].find(x => String(x[0]) === String(v)); return o ? o[1] : String(v); }
  if (kind === 'wage') return C.fmtWage ? C.fmtWage(v) : eur(v);
  if (kind === 'eur') return eur(v);
  if (kind === 'pct') return v + '%';
  if (kind === 'num') return k === 'num' ? `${v}번` : `${v}경기`;
  if (kind === 'pair') return k === 'sg' ? `${v.n}골 → ${eur(v.v)}` : `${v.n}경기 → +${C.fmtWage ? C.fmtWage(v.v) : eur(v.v)}`;
  return String(v);
}
// 지금 계약 (참고용)
function curOf(s) {
  const car = s.car, K = car.ct || {}, ss = s.ss;
  return { role: ss && ss.role, wage: car.wage, years: car.contract ? Math.max(0, car.contract - s.w.year + 1) : null, num: s.p.num, bo: car.bo || 0, boK: car.boK || 'all', relF: car.relF || 0, npF: car.npF || 0, sellOn: car.sellOn || 0,
    app: K.app, unused: K.unused, goal: K.goal, ast: K.ast, csb: K.csb, sg: K.sg, toty: K.toty, promo: K.promo, title: K.title, cont: K.cont, rise: K.rise, top: K.top, appsR: K.appsR, promoR: K.promoR, relegC: K.relegC, capsR: K.capsR, optExt: K.optExt, autoApps: K.autoApps, autoPromo: K.autoPromo, coach: K.coach, noSale: K.noSale ? 1 : 0, capt: K.capt, posP: K.posP ? 1 : 0, squad: K.squad };
}
const curTxt = (s, k, cur) => { if (k === 'years') return cur.years != null ? `${cur.years}년 남음` : '-'; if (k === 'start' || k === 'loyal' || k === 'agent') return '-'; const v = cur[k]; return v == null ? '-' : vtxt(s, k, v); };
const patCol = p => `hsl(${Math.round(120 * p / 100)} 70% 45%)`;
// v79.8: 자물쇠 — 0 열림(얼마든지 협상) · 1 노랑(제한적 협상) · 2 빨강(협상 불가)
const LKT = ['열린 자물쇠 — 얼마든지 다른 조건으로 협상 가능', '노란 자물쇠 — 제한적으로만 협상', '빨간 자물쇠 — 협상 불가'];
const lockIc = lv => { const col = ['var(--mute)', '#e0a100', '#d64545'][lv || 0], sp = document.createElement('span'); sp.className = 'nglk l' + (lv || 0); sp.title = LKT[lv || 0];
  sp.innerHTML = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="${lv ? 'M4.5 7V5a3.5 3.5 0 0 1 7 0v2' : 'M4.5 7V5a3.5 3.5 0 0 1 6.6-1.6'}" fill="none" stroke="${col}" stroke-width="1.7" stroke-linecap="round"/><rect x="2.8" y="7" width="10.4" height="7.4" rx="1.8" fill="${lv ? col : 'none'}" stroke="${col}" stroke-width="1.5"/></svg>`; return sp; };
U.txNeg = function (o, after) {
  const s = S(), c = s.w.clubs[o.club]; if (!c || !TX() || !NEG()) return;
  const ng = TX().negInit(s, o), cur = curOf(s);
  const locked = o.negRes === 'deal';
  let t = cp(locked ? Object.assign(TX().defTerms(s, o), o.terms) : ng.mine || ng.base), lk = cp(locked ? ((o.lk && o.lk.me) || {}) : ng.myLk || {});
  const clk = locked ? ((o.lk && o.lk.club) || {}) : ng.clk || {};
  return U.overlay(close => {
    const body = h('div', { class: 'body ngbody' }), res = h('div', { class: 'txres' });
    const clubT = locked ? Object.assign(TX().defTerms(s, o), o.terms) : ng.club || ng.base, ch = new Set(locked ? [] : ng.ch || []);
    const input = (k, kind, L) => {
      const set = v => { t[k] = v; mark(); };
      if (locked) return h('b', null, vtxt(s, k, t[k]));
      if (k === 'num' && ng.locks.num) return h('span', { class: 'mute' }, '이미 주인 있음');
      if (k === 'capt' && ng.locks.capt) return h('span', { class: 'mute' }, '주장단 확정');
      if (kind === 'role') return sel(roleOpts(s), t.role, set);
      if (kind === 'bool') return sel([[0, '아니오'], [1, '예']], t[k] ? 1 : 0, v => set(+v));
      if (kind === 'sel') return sel(L[3], t[k], v => set(isNaN(+v) ? v : +v));
      if (kind === 'wage') return moneyIn(t.wage, set, { wage: 1 });
      if (kind === 'eur') return moneyIn(t[k], set);
      if (kind === 'pct') return h('span', { class: 'ngmoney' }, numIn(t[k], L[3], L[4], set, '0'), h('small', { class: 'mute' }, '%'));
      if (kind === 'num') return numIn(t[k], L[3], L[4], set, k === 'num' ? '구단 배정' : '없음');
      if (kind === 'pair') { const v = t[k] = t[k] || { n: 0, v: 0 }; return h('span', { class: 'ngpair' }, numIn(v.n, 0, 60, x => { t[k] = Object.assign({}, t[k], { n: x }); mark(); }, L[3]), h('small', { class: 'mute' }, L[3] + ' →'), moneyIn(v.v, x => { t[k] = Object.assign({}, t[k], { v: x }); mark(); }, { wage: k !== 'sg' })); }
      return h('span');
    };
    const rows = {};
    // v59: 임대 주급 나눔 — 직접 깎지 않는 한 받는 총액은 그대로
    const linfo = h('div', { class: 'nglinfo' });
    const loanInfo = () => { const my = s.car.wage || 0, cut = t.cut || 0, tot = my * (1 - cut / 100), lc = tot * (t.lw || 0) / 100, pc = tot - lc, pmax = TX().loanParentMax ? TX().loanParentMax(s) : 50, okP = (1 - cut / 100) * (100 - (t.lw || 0)) <= pmax + .01;
      U.rc(linfo, h('div', null, h('span', { class: 'mute' }, '임대 기간 받는 주급'), h('b', null, C.fmtWage ? C.fmtWage(Math.round(tot)) : Math.round(tot)), cut ? h('small', { class: 'mute' }, ` (지금 ${C.fmtWage ? C.fmtWage(my) : my}에서 ${cut}% 삭감)`) : h('small', { class: 'mute' }, ' (지금과 같음)')),
        h('div', null, h('span', { class: 'mute' }, '임대 구단 부담'), h('b', null, C.fmtWage ? C.fmtWage(Math.round(lc)) : Math.round(lc)), h('span', { class: 'mute' }, ' · 원소속 부담 '), h('b', { style: { color: okP ? '' : 'var(--bad)' } }, C.fmtWage ? C.fmtWage(Math.round(pc)) : Math.round(pc)), okP ? null : h('small', { style: { color: 'var(--bad)' } }, ` — 원소속팀은 내 주급의 ${pmax}%까지만 낸다고 합니다`)),
        o.cs && o.cs.loanFee ? h('div', null, h('span', { class: 'mute' }, '임대료 (구단 간)'), h('b', null, C.fmtEUR(o.cs.loanFee))) : null);
      return linfo; };
    const mark = () => { for (const k in rows) rows[k].classList.toggle('mine', JSON.stringify(t[k]) !== JSON.stringify(clubT[k])); if (o.type === 'loan') loanInfo(); };
    const draw = () => {
      const grp = NEG().groupsFor(o).map(([gl, L]) => { const R2 = L.filter(it => NEG().usable(s, o, it[0])); if (!R2.length) return null;
        return h('div', { class: 'nggrp' }, h('div', { class: 'ngh' }, h('b', null, gl), h('span', { class: 'mute' }, '현재 계약'), h('span', { class: 'mute' }, locked ? '합의' : ng.club ? '구단 수정안' : '구단 제안'), h('span', { class: 'mute' }, locked ? '' : '내 요구')),
          ...R2.map(it => { const [k, lbl, kind] = it, red = ch.has(k);
            const lkB = locked || o.type === 'loan' ? (lk[k] ? lockIc(lk[k]) : null) : h('button', { class: 'nglkb', title: LKT[lk[k] || 0] + ' (눌러서 바꾸기)', onclick: () => { lk[k] = ((lk[k] || 0) + 1) % 3; if (!lk[k]) delete lk[k]; draw(); } }, lockIc(lk[k] || 0));
            const el = h('div', { class: 'ngrow' + (red ? ' red' : '') + (lk[k] ? ' lk' + lk[k] : '') }, h('span', { class: 'ngl', title: (NEG().TIP || {})[k] || null }, lbl, (NEG().TIP || {})[k] ? h('small', { class: 'mute ngtip' }, NEG().TIP[k]) : null), h('span', { class: 'ngc mute' }, curTxt(s, k, cur)),
              h('span', { class: 'ngk' }, h('span', null, clk[k] ? lockIc(clk[k]) : null, vtxt(s, k, clubT[k])), red && ng.mine ? h('small', null, `요구 ${vtxt(s, k, ng.mine[k])}`) : null), h('span', { class: 'ngm' }, lkB, locked ? null : input(k, kind, it)));
            rows[k] = el; return el; })); }).filter(Boolean);
      const pat = Math.max(0, ng.pat);
      U.rc(body,
        locked ? h('div', { class: 'result neu' }, h('b', null, '합의한 계약 — 더 이상 바꿀 수 없습니다'), h('span', { class: 'mute' }, o.stg === 'med' ? `메디컬 테스트 ${C.fmtDateY(o.medD)}` : o.stg === 'reg' ? `메디컬 통과 · ${C.fmtDateY(o.regD)} 공식 발표` : '이적 센터에서 이적 확정(메디컬 일정 잡기)을 누르세요.'))
          : h('div', { class: 'ngpat' }, h('span', { class: 'mute' }, '구단 인내심'), h('div', { class: 'ngbar' }, h('i', { style: { width: pat + '%', background: patCol(pat) } })), ng.club ? h('span', { class: 'chip bad' }, '수정안 도착') : h('span', { class: 'mute', style: { fontSize: '12px' } }, '구단 기본 협상안')),
        !locked && ng.club ? (() => { // v81: 구단 수정안 요약 — 무엇을 양보받고 무엇을 바꾸자는지
          const lbl = {}; for (const [, L] of NEG().groupsFor(o)) for (const it of L) lbl[it[0]] = it[1];
          const items = [...ch].map(k => h('li', null, h('b', null, lbl[k] || k), ': 내 요구 ', h('span', { class: 'mute' }, ng.mine ? vtxt(s, k, ng.mine[k]) : '-'), ' → 구단 ', h('b', null, vtxt(s, k, clubT[k]))));
          const kept = ng.mine ? Object.keys(lbl).filter(k => !ch.has(k) && JSON.stringify(ng.mine[k]) === JSON.stringify(clubT[k]) && JSON.stringify(ng.mine[k]) !== JSON.stringify((ng.base || {})[k])).map(k => lbl[k]) : [];
          return h('div', { class: 'ngcnt' }, h('div', null, h('b', null, '구단 수정안'), o.cntWhy ? h('span', { class: 'mute' }, ' · ' + o.cntWhy) : null),
            kept.length ? h('div', { class: 'good', style: { fontSize: '12.5px' } }, `받아들인 내 요구: ${kept.join(', ')}`) : null,
            items.length ? h('ul', null, ...items) : null,
            h('div', { class: 'mute', style: { fontSize: '12px' } }, '빨간 줄이 구단이 바꾼 항목입니다. 그대로 받아들이거나, 내 요구를 고쳐 다시 제시할 수 있습니다.')); })() : null,
        o.type === 'loan' ? loanInfo() : null,
        !locked && o.type !== 'loan' ? (() => { const sc = NEG().lkScore ? NEG().lkScore(lk) : 0, bd = NEG().lkBudget ? NEG().lkBudget(s, o) : 2, ck = Object.keys(clk);
          return h('div', { class: 'nglkbar' }, h('span', null, lockIc(0), ' 열림 '), h('span', null, lockIc(1), ' 제한적 '), h('span', null, lockIc(2), ' 협상 불가'),
            h('span', { class: 'mute' }, ` · 내 자물쇠 무게 ${sc} / 허용 ${bd}${sc > bd ? ' — 너무 많이 걸면 구단이 불편해합니다' : ''}`), ck.length ? h('div', { class: 'mute', style: { fontSize: '12px', width: '100%' } }, `구단이 건 자물쇠: ${ck.map(k => (NEG().LBL[k] || [k, k])[1] + (clk[k] === 2 ? ' (협상 불가)' : ' (제한적)')).join(' · ')} — 대신 다른 조건으로 보상했습니다.`) : null); })() : null,
        ...grp,
        !locked && o.type !== 'loan' && NEG().payClass ? (() => { const K = NEG().payClass(s.w, c), tr = NEG().taxRate(s, c), cap = NEG().wageCap(s, c); const D = { big: '기본급 위주 · 성과급은 우승·대륙 대회 같은 정액', upper: '기본급 위주 · 승리·득점 수당 조금', peri: '기본급은 낮고 승리 수당·대륙 대회 진출 보너스 비중이 큼', low: '기본급은 낮고 출전·승리 수당·승격 보너스로 채움' }[K];
          return h('div', { class: 'mute', style: { fontSize: '12px', lineHeight: 1.5 } }, `${NEG().PAYNAME[K]} 급여 구조 — ${D} · 이 구단 주급 한도 약 ${C.fmtEUR(cap)} · 소득세 ${Math.round(tr * 100)}% (세후 주급 ${C.fmtEUR(Math.round((t.wage || 0) * (1 - tr)))})`); })() : null,
        !locked ? h('p', { class: 'mute', style: { margin: 0, fontSize: '12px', lineHeight: 1.5 } }, '구단은 재정 상황·같은 포지션 선수층·나를 원하는 정도·남은 인내심을 함께 따집니다. 고정 주급보다 출전·득점 수당 같은 성과급을 덜 부담스러워하고, 낮은 바이아웃·셀온·연간 인상·최고 주급자 대우는 크게 꺼립니다. 구단 측 연장 옵션과 강등 시 삭감은 구단에 유리한 조건입니다.') : null,
        res,
        h('div', { class: 'ngact' },
          !locked ? h('button', { class: 'btn', disabled: ng.pat <= 0 ? true : null, onclick: () => send() }, '조건 제시') : null,
          !locked && o.cnt2 ? h('button', { class: 'btn ghost', onclick: () => { TX().takeCounter(s, o); U.save(); toast('구단 수정안으로 합의했습니다. 이제 조건을 바꿀 수 없습니다.', 3200); close(); after && after(); } }, '수정안 받아들이기') : null,
          !locked ? h('button', { class: 'btn ghost', onclick: () => { t = cp(clubT); draw(); } }, '구단 안으로 채우기') : null,
          h('button', { class: 'btn ghost', onclick: () => close() }, '닫기')));
      mark();
    };
    const send = () => {
      const r = TX().ask2(s, o, cp(t), cp(lk)); U.save();
      if (r.no) { U.negFlash(body, '제시할 수 없는 조건', r.why); return; } // v82: 결과를 화면 위에 고정해 바로 보이게 (예전엔 맨 아래에 떠서 무반응처럼 보였다)
      if (r.ok) { toast(`${c.name}와 개인 조건에 합의했습니다. 이제 조건을 바꿀 수 없습니다.`, 3200); close(); after && after(); return; }
      if (r.gone) { U.negDead(r.why, () => { close(); after && after(); }); return; }
      o.cntWhy = r.why; U.save(); close(); U.txNeg(o, after); // v81: 구단 수정안 문구는 화면 위에 남긴다 (토스트로 지나가지 않게)
    };
    draw();
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, o.type === 'loan' ? '임대 협상' : o.type === 'renew' ? '재계약 협상' : '개인 협상'), h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, U.crest ? U.crest(c, 32) : null, h('div', null, h('h2', { style: { margin: 0 } }, c.name), h('div', { class: 'mute', style: { fontSize: '12.5px' } }, `${(s.w.lg[c.lg] || {}).name || ''} · 이적료 ${eur(o.fee)}`)))), body];
  }, { cls: 'wcev txbox ngbox', keep: true });
};
// 합의 조건 한 줄
U.txTermTxt = x => { if (!x) return ''; const s = S(); const keys = ['role', 'wage', 'years', 'loyal', 'bo', 'num', 'capt', 'sellOn', 'rise', 'optExt'];
  return keys.map(k => { const v = x[k]; if (k !== 'role' && k !== 'wage' && k !== 'years' && !v) return ''; return k === 'years' ? `${v}년` : k === 'loyal' ? `계약금 ${eur(v)}` : k === 'bo' ? `바이아웃 ${eur(v)}` : k === 'sellOn' ? `셀온 ${v}%` : k === 'rise' ? `연 ${v}% 인상` : k === 'optExt' ? `구단 옵션 ${v}년` : vtxt(s, k, v); }).filter(Boolean).join(' · '); };
// v82: 협상 결과 알림 — 거절 사유는 협상 화면 맨 위에 고정, 결렬은 화면 전체를 회색으로 덮고 위쪽에 '협상이 결렬되었습니다'
U.negFlash = function (body, title, why) {
  const old = body.querySelector('.ngflash'); if (old) old.remove();
  const el = h('div', { class: 'ngflash' }, h('b', null, title), h('span', null, why || ''));
  body.prepend(el); try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { /* */ } if (U.toast) U.toast(why || title, 3600);
};
U.negDead = function (why, done) {
  const ov = h('div', { class: 'ngdead', role: 'alertdialog', 'aria-modal': 'true' },
    h('div', { class: 'ngdbar' }, h('b', null, '협상이 결렬되었습니다'), why ? h('span', null, why) : null, h('button', { class: 'btn sm', onclick: () => { ov.remove(); done && done(); } }, '확인')));
  document.body.append(ov);
};
})(window);
