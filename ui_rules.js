// Road to Legend — 규정·제도 화면 (v66): 거래 카드의 이적 조항·막힘, 이적센터 '규정·조항', 관계·성장 탭의 '국적·대표팀'·'해외 적응'
(function (G) {
const C = G.TC, U = G.TCUI, h = U.h;
const toast = (t, ms) => U.toast && U.toast(t, ms);
const RL = () => C.RL;
const eur = v => C.fmtEUR ? C.fmtEUR(v) : String(v);
const cname = (s, id) => (s.w.clubs[id] || {}).name || '';
const nn = n => (C.natName ? C.natName(n) : n);
const flag = (n, z) => U.flag ? U.flag(n, z || 16) : null;
const bar = (v, cls) => h('div', { class: 'rlbar' + (cls ? ' ' + cls : '') }, h('i', { style: { width: Math.max(0, Math.min(100, v)) + '%' } }));
const row = (k, v) => h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, k), typeof v === 'string' ? h('span', null, v) : v);

// 거래 카드: 이적료 구조 · 워크퍼밋·쿼터·샐러리캡
U.rlDealBox = function (s, o) {
  const R = RL(); if (!R || !s.wc || o.type === 'renew') return null; const out = [];
  if (o.type === 'transfer' && o.cs && o.cs.st === 'ok' && o.fee && !o.free) { const ft = R.terms(s, o); if (ft) out.push(h('div', { class: 'rlft' }, h('b', null, o.bb ? '바이백 발동 · ' : '이적료 구조 · '), R.termsText(ft),
    ft.add.length ? h('small', { class: 'mute', style: { display: 'block' } }, '옵션: ' + ft.add.map(a => `${R.addLabel(a)} ${eur(a.v)}`).join(' · ')) : null)); }
  const b = R.check(s, o);
  if (o.wp) out.push(h('div', { class: 'rlchk ' + (o.wp.res === 'pass' ? 'ok' : 'no') }, o.wp.res === 'pass' ? `워크퍼밋 ${o.wp.auto ? '자동 통과 (국가대표 출전)' : o.wpEsc ? '예외 심사 통과' : `통과 (${o.wp.tot}점)`}` : `워크퍼밋 미달 (${o.wp.tot}점 / 15점)${o.wpEsc ? ' · 예외 심사 거절' : ''}`));
  if (o.qFree) out.push(h('div', { class: 'rlchk ok' }, '비EU 자리 3명이 차 있지만, 구단이 한 명을 정리해 자리를 만든다'));
  for (const x of b || []) if (x.k !== 'wp') out.push(h('div', { class: 'rlchk no' }, x.why));
  return out.length ? h('div', { class: 'rlbox' }, ...out) : null;
};

// 이적센터: 규정·조항
U.rlTxcSec = function (s) {
  const R = RL(); if (!R || !s.wc) return null; const R0 = R.st(s), c = s.w.clubs[s.car.club], rows = [];
  // 지금 걸린 조항
  const adds = (R0.adds || []).filter(a => a.at === s.car.club);
  if (adds.length) { const apps = R.appsAt(s, s.car.club); rows.push(h('div', { class: 'rlsub' }, h('b', null, '이적 옵션 (지금 구단 → 전 소속 구단)'), ...adds.map(a => row(`${R.addLabel(a)}${a.k === 'apps' ? ` (${Math.min(apps, a.n)}/${a.n})` : ''}`, h('span', null, eur(a.v), ' ', a.done ? h('span', { class: 'chip good' }, '달성') : h('span', { class: 'chip' }, '남음')))))); }
  if (R0.bb && R0.bb.at === s.car.club) rows.push(row('바이백 조항', `${cname(s, R0.bb.club)} · ${eur(R0.bb.fee)} · ${R0.bb.y0}~${R0.bb.y1}년 여름 (발동하면 구단은 거절 못 함, 개인 합의는 내 선택)`));
  if (R0.so && R0.so.at === s.car.club) rows.push(row('셀온 조항', `${cname(s, R0.so.club)}이(가) 다음 이적 차익(기준 ${eur(R0.so.base)})의 ${R0.so.pct}%를 받음`));
  if ((R0.fin || []).length) rows.push(row('남은 이적료 분할금', R0.fin.map(x => `${x.y}년 7월 ${eur(x.v)} (${cname(s, x.from)} → ${cname(s, x.to)})`).join(' · ')));
  // 등록
  const ss = s.ss; if (ss) { const reg = ss.reg; rows.push(row('유럽대회 명단', R.listB(s) ? 'B명단 (21세 이하 · 구단 2년 이상) — 자리 제한 없이 등록' : reg ? (reg.e ? `등록됨${reg.late ? ' (겨울 신규 등록)' : ''}` : h('span', { class: 'bad' }, '미등록 — 다음 등록 변경 때까지 유럽대회 출전 불가')) : '9월 1일·2월 1일에 정합니다 (A명단 25인, 겨울 신규 최대 3명)'));
    const ct = ss.cupT && Object.entries(ss.cupT).filter(([k, v]) => v.club !== ss.club); if (ct && ct.length) rows.push(row('국내 컵 출전 제한', ct.map(([k, v]) => `${k === 'C' ? '컵' : '리그컵'}: 이번 시즌 ${cname(s, v.club)}에서 이미 출전`).join(' · '))); }
  // 재정 규정
  if (c) { const f = R.psr(s, c); if (f) { const t = ['안정', '주의', '위반 위험', '심각한 위반 위험'][f.lv]; rows.push(row(`${c.name} 재정 (${f.rule})`, h('span', null, h('span', { class: 'chip ' + (f.lv >= 2 ? 'bad' : f.lv ? '' : 'good') }, t), ` 급여/수입 ${Math.round(f.wr * 100)}%${f.loss ? ` · 적자 ${Math.round(f.loss * 100)}%` : ''}`))); }
    if (R0.psr && R0.psr.club === c.id && R0.psr.y === s.w.year) rows.push(h('div', { class: 'rlchk no' }, '구단이 6월 30일 결산 전에 이적료 수입을 원합니다 — 구단의 요구 이적료가 낮아지고 제의가 늘어납니다.')); }
  // 워크퍼밋·비EU
  const g = R.gbe(s); const inEng = c && (s.w.lg[c.lg] || {}).nation === 'ENG';
  if (!R.passports(s).some(n => ['ENG', 'SCO', 'WAL', 'NIR', 'IRL'].includes(n)) && !inEng) rows.push(h('div', { class: 'rlsub' }, h('b', null, '잉글랜드 워크퍼밋 (GBE) 예상'), row('결과', g.auto ? '자동 통과 (국가대표 출전 비율)' : g.res === 'pass' ? `통과 (${g.tot}점)` : g.res === 'esc' ? `예외 심사 필요 (${g.tot}점 · 10~14점)` : `미달 (${g.tot}점 · 15점 필요)`),
    h('small', { class: 'mute', style: { display: 'block', lineHeight: 1.6 } }, `대표팀 ${g.ip}점 (최근 2시즌 공식 A매치 ${g.ntA}경기 · FIFA 랭킹 ${g.rank}위) · 소속 리그 ${g.band}등급 × 출전 시간 ${Math.round(g.ms * 100)}% → ${g.mp}점 · 대륙 대회 ${g.cp}점${g.yp ? ` · 연령별 대표 ${g.yp}점` : ''}`)));
  rows.push(row('EU 선수 자격', R.isEU(s) ? 'EU 여권 있음' : R.euLike(s) ? '코토누 협정 국가 — 스페인에서는 비EU로 세지 않음' : '비EU — 스페인은 구단당 비EU 3명'));
  return h('div', { class: 'sec' }, h('h3', null, '규정·조항'), h('div', { class: 'in rlin' }, ...rows));
};

// 관계·성장 탭: 국적·대표팀 · 해외 적응
U.rlProfileSecs = function (s) {
  const R = RL(); if (!R || !s.wc) return []; const p = s.p, R0 = R.st(s), out = [];
  R.ensureElig(s);
  const sw = R.canSwitch(s), N = p.ntc || { n: 0 };
  const opts = (p.elig || []).filter(x => x.n !== p.nat);
  const nat = h('div', { class: 'sec' }, h('h3', null, '국적·대표팀'), h('div', { class: 'in rlin' },
    row('대표팀', h('span', null, flag(p.nat), ' ', nn(p.nat), ` · FIFA 랭킹 ${R.fifaRank(p.nat)}위`)),
    row('여권', h('span', null, ...R.passports(s).map((n, i) => h('span', null, i ? ' · ' : '', flag(n), ' ', nn(n))))),
    row('공식 A매치', `${N.n || 0}경기${N.maj ? ' · 메이저 대회 본선 출전' : ''}`),
    row('대표팀 변경', h('span', { class: sw.ok ? 'good' : 'mute' }, sw.ok ? (p.switched ? `이미 한 번 바꿨습니다 (${nn(p.switched.from)} → ${nn(p.nat)})` : sw.why) : sw.why)),
    opts.length ? h('div', { class: 'rlsub' }, h('b', null, '뛸 자격이 있는 다른 나라'), ...opts.map(x => h('div', { class: 'kvrow' }, h('span', null, flag(x.n), ' ', nn(x.n), h('small', { class: 'mute' }, ` · ${x.why} 혈통 · FIFA ${R.fifaRank(x.n)}위`)),
      h('span', { style: { display: 'flex', gap: '6px' } },
        !R.passports(s).includes(x.n) ? h('button', { class: 'btn ghost sm', onclick: () => { R.passport(s, x.n); U.save(); U.stay(); } }, '여권 받기') : h('span', { class: 'chip good' }, '여권 있음'),
        sw.ok && !p.switched ? h('button', { class: 'btn sm', onclick: () => { if (!confirm(`${nn(x.n)} 대표팀으로 바꿉니다. FIFA 규정상 한 번뿐이고 되돌릴 수 없습니다.`)) return; const r = R.switchNat(s, x.n); U.save(); toast(r.ok ? `${nn(x.n)} 대표팀을 택했습니다.` : r.why, 3200); U.stay(); } }, '대표팀 바꾸기') : null)))) : h('div', { class: 'mute', style: { fontSize: '12.5px' } }, '다른 나라 대표팀 자격이 없습니다.'),
    p.age <= 18 && !p.eligSet ? h('div', { class: 'rlsub' }, h('small', { class: 'mute' }, '18세까지 부모·조부모 국적을 한 번 등록할 수 있습니다.'), (() => { const sel = h('select', { class: 'ngsel' }, h('option', { value: '' }, '나라 고르기'), ...Object.keys(C.NAT || {}).filter(n => n !== p.nat).sort((a, b) => nn(a).localeCompare(nn(b), 'ko')).map(n => h('option', { value: n }, nn(n))));
      return h('div', { style: { display: 'flex', gap: '6px', marginTop: '6px' } }, sel, h('button', { class: 'btn ghost sm', onclick: () => { const r = R.addElig(s, sel.value, '가족'); if (r.no) toast(r.why || '등록할 수 없습니다.'); U.save(); U.stay(); } }, '등록')); })()) : null,
    h('small', { class: 'mute', style: { display: 'block', marginTop: '6px', lineHeight: 1.6 } }, 'FIFA 규정: 공식 A매치(친선전 제외)에 나간 적이 없으면 바꿀 수 있고, 21세 전에 3경기 이하만 뛰었고 마지막 경기 뒤 3년이 지났으며 월드컵·대륙 대회 본선에 나간 적이 없으면 한 번 바꿀 수 있습니다. 다른 나라 여권은 EU 선수 자격(스페인 비EU 쿼터)에 쓰입니다.')));
  out.push(nat);
  const A = R0.ad;
  if (A && A.club === s.car.club) {
    const lp = (R0.lang || {})[A.lang] || 0, c = s.w.clubs[A.club];
    out.push(h('div', { class: 'sec' }, h('h3', null, '해외 적응'), h('div', { class: 'in rlin' },
      row(`${nn(A.nat)} 생활`, h('span', null, `${A.v} · ${R.adaptText(A.v)}`)), bar(A.v, A.v < 50 ? 'low' : A.v < 70 ? 'mid' : ''),
      row(RL().langName(A.lang), lp >= 100 ? '유창함' : `배우는 중 ${lp}%`), bar(lp, 'lang'),
      row('같은 나라 동료', `${A.same}명 (${c ? c.name : ''})`),
      A.v < 70 ? h('div', { class: 'rlchk no' }, `적응 중 — 경기 평점 약 ${(-.35 * (70 - A.v) / 60).toFixed(2)} (적응도 70부터 영향 없음)`) : h('div', { class: 'rlchk ok' }, '경기에 영향 없음'),
      h('div', { class: 'rlsub' }, h('b', null, '언어 수업'), h('div', { class: 'aiseg', style: { marginTop: '6px' } }, ...R.LESSON.map(([lv, l, cost]) => h('button', { class: (A.lv || 0) === lv ? 'on' : '', onclick: () => { R.setLesson(s, lv); U.save(); U.stay(); } }, l + (cost ? ` · 월 ${eur(cost)}` : '')))),
        h('small', { class: 'mute', style: { display: 'block', marginTop: '6px' } }, '매달 1일 비용이 나가고 언어 진도·적응도가 더 오릅니다. 언어가 유창해지면 적응이 빨라지고, 같은 언어를 쓰는 나라로 옮길 때도 쉽게 적응합니다.')))));
  } else if (s.car.club) out.push(h('div', { class: 'sec' }, h('h3', null, '해외 적응'), h('div', { class: 'in mute', style: { fontSize: '12.5px' } }, '지금은 모국 리그이거나 같은 언어권이라 적응할 것이 없습니다. 다른 나라로 이적하면 적응도가 생깁니다.')));
  return out;
};
})(window);
