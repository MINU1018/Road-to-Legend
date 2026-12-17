// Road to Legend — v81 은퇴식
// 월드 커리어 선수가 은퇴하면 같은 세계가 관전 모드로 계속 돌아가고, 왼쪽 메뉴에 '은퇴식'이 생긴다.
// 커리어 요약·구단별 발자취·트로피·개인상·보유 기록·관계(감독·동료·팬)·여담을 한 화면에 모은다. (나중에 감독 모드로 이어 붙일 자리)
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI; if (!C || !U) return;
const h = U.h, S = () => U.S();
const nm = (s, id) => (s.w.clubs[id] || {}).name || id || '-';
const crest = (c, n) => U.crest ? U.crest(c, n) : null;
const josa = (w, a, b) => { const ch = String(w || '').slice(-1).charCodeAt(0); if (ch < 0xac00 || ch > 0xd7a3) return a; return (ch - 0xac00) % 28 ? a : b; };
// 구단별 발자취
function byClub(s) {
  const m = new Map();
  for (const r of s.hist || []) { if (!r.club || !r.total) continue; const x = m.get(r.club) || { id: r.club, y0: r.y, y1: r.y, apps: 0, g: 0, a: 0, loan: 0, seasons: 0, tro: 0 };
    x.y1 = r.y; x.apps += r.total.apps || 0; x.g += r.total.goals || 0; x.a += r.total.assists || 0; x.seasons++; if (r.status === 'loan') x.loan++; x.tro += (r.trophies || []).length; m.set(r.club, x); }
  return [...m.values()];
}
// 여담: 기록에서 이야깃거리를 뽑는다
function anecdotes(s) {
  const out = [], H = (s.hist || []).filter(r => r.total), p = s.p;
  const first = H.find(r => (r.total.apps || 0) > 0); if (first) out.push(`프로 첫 시즌은 ${first.label} ${first.clubName || nm(s, first.club)}. 그해 ${first.total.apps}경기에 나섰다.`);
  const fg = H.find(r => (r.total.goals || 0) > 0); if (fg) out.push(`첫 골이 나온 시즌은 ${fg.label} — ${fg.clubName || nm(s, fg.club)} 유니폼을 입고서였다.`);
  const best = H.slice().sort((a, b) => (b.total.goals + b.total.assists * .7 + (b.rating || 0) * 2) - (a.total.goals + a.total.assists * .7 + (a.rating || 0) * 2))[0];
  if (best && best.total.apps >= 10) out.push(`최고의 시즌을 꼽으라면 ${best.label}. ${best.total.apps}경기 ${best.total.goals}골 ${best.total.assists}도움${best.rating ? `, 평균 평점 ${best.rating.toFixed(2)}` : ''}.`);
  const clubs = byClub(s).filter(x => !x.loan || x.seasons > x.loan); const long = clubs.slice().sort((a, b) => b.seasons - a.seasons)[0];
  if (long && long.seasons >= 3) out.push(`가장 오래 머문 곳은 ${nm(s, long.id)} (${long.seasons}시즌 · ${long.apps}경기).`);
  if (clubs.length >= 4) out.push(`커리어 동안 ${clubs.length}개 구단을 거쳤다.`);
  const tx = (s.tx || s.transfers || []).filter(t => t && t.fee).sort((a, b) => b.fee - a.fee)[0]; if (tx) out.push(`가장 큰 이적은 ${C.fmtEUR ? C.fmtEUR(tx.fee) : tx.fee} — ${nm(s, tx.to)}${josa(nm(s, tx.to), '으로', '로')} 향할 때였다.`);
  const inj = (s.p.injHist || []).length || H.reduce((a, r) => a + ((r.injuries || []).length || 0), 0); if (inj >= 3) out.push(`부상과도 자주 싸웠다 — 크고 작은 부상 ${inj}번.`); else if (H.length >= 8) out.push('큰 부상 없이 커리어를 마쳤다.');
  const sum = GM().summary(s); if (sum.nt && sum.nt.apps) out.push(`${C.natName(p.nat)} 대표팀으로 A매치 ${sum.nt.apps}경기 ${sum.nt.goals}골.`);
  const bd = (s.awards || []).filter(a => a.k === 'ballon').length; if (bd) out.push(`발롱도르 ${bd}회 수상.`);
  const peakV = Math.max(0, ...(s.vh || []).map(v => v.v || 0)); if (peakV) out.push(`몸값이 가장 높았을 때 ${C.fmtEUR ? C.fmtEUR(peakV) : peakV}.`);
  return out;
}
const GM = () => G.TCG;
U.pages = U.pages || {};
U.pages.retcer = function () {
  const s = S(); if (!s || !s.p || !s.wcDone) return h('div', { class: 'empty' }, '은퇴한 선수가 없습니다.');
  const p = s.p, R = s.retired || {}, sum = GM().summary(s), last = (s.hist || [])[s.hist.length - 1], lc = last && s.w.clubs[last.club];
  const root = h('div', { class: 'prof retcer' });
  // 헤더
  root.append(h('div', { class: 'sec rchead' }, lc ? h('div', { class: 'rcwm' }, crest(lc, 120)) : null,
    h('div', { class: 'lbl' }, `${R.y || s.wcDone.y}년 · ${R.age || p.age}세`),
    h('h2', null, p.name), h('div', { class: 'rcsub' }, lc ? h('span', { class: 'lnk', onclick: () => U.openClub(lc.id) }, lc.name) : '무소속', `에서 은퇴${R.forced ? ' (뛸 팀을 찾지 못함)' : ''}`),
    h('div', { class: 'rcgrade' }, h('b', null, sum.grade[0]), h('span', { class: 'mute' }, ' · ' + sum.grade[1])),
    h('div', { class: 'statline' }, ...[['경기', sum.total.apps], ['득점', sum.total.goals], ['도움', sum.total.assists], ['최고 OVR', sum.peak], ['A매치', sum.nt.apps], ['트로피', sum.tp]].map(([l, v]) => h('div', null, h('div', { class: 'lbl' }, l), h('div', { class: 'v' }, v))))));
  // 구단별 발자취
  const cl = byClub(s);
  if (cl.length) root.append(h('div', { class: 'sec' }, h('h3', null, '구단별 발자취'), h('div', { class: 'in tscroll' }, h('table', { class: 'ltable lc' },
    h('thead', null, h('tr', null, ...['구단', '기간', '시즌', '경기', '골', '도움', '트로피'].map(x => h('th', null, x)))),
    h('tbody', null, ...cl.map(x => h('tr', null, h('td', null, h('span', { class: 'lnk cc', onclick: () => U.openClub(x.id) }, crest(s.w.clubs[x.id], 18), nm(s, x.id)), x.loan && x.loan === x.seasons ? h('small', { class: 'mute' }, ' 임대') : null),
      h('td', null, x.y0 === x.y1 ? `${x.y0}` : `${x.y0}–${x.y1}`), h('td', null, x.seasons), h('td', null, x.apps), h('td', null, x.g), h('td', null, x.a), h('td', null, x.tro || ''))))))));
  // 트로피·개인상
  const tro = s.trophies || [], aw = s.awards || [];
  if (tro.length || aw.length) { const grp = (L, key) => { const m = new Map(); for (const t of L) { const k = key(t); const g = m.get(k) || { n: k, ys: [] }; g.ys.push(t.y); m.set(k, g); } return [...m.values()].sort((a, b) => b.ys.length - a.ys.length); };
    root.append(h('div', { class: 'sec' }, h('h3', null, '트로피 · 개인상'), h('div', { class: 'in', style: { display: 'grid', gap: '6px' } },
      ...grp(tro, t => t.t).map(g => h('div', { class: 'csrow' }, h('b', null, `🏆 ${g.n}`, g.ys.length > 1 ? ` ×${g.ys.length}` : ''), h('span', { class: 'mute' }, g.ys.join(' · ')))),
      ...grp(aw, a => a.t).map(g => h('div', { class: 'csrow' }, h('span', null, `🎖 ${g.n}`, g.ys.length > 1 ? ` ×${g.ys.length}` : ''), h('span', { class: 'mute' }, g.ys.join(' · ')))))));
  }
  // 보유 기록 (은퇴 뒤에도 다른 선수가 넘을 때까지 남는다)
  try { const RC = U.meRecords ? U.meRecords(s) : []; if (RC.length) root.append(h('div', { class: 'sec' }, h('h3', null, '남긴 기록', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' 다른 선수가 넘어서기 전까지')),
    h('div', { class: 'in', style: { display: 'grid', gap: '8px' } }, ...RC.map(g => h('div', { class: 'csrow', style: { alignItems: 'flex-start' } }, h('b', null, g.n), h('div', { class: 'chg' }, ...g.got.map(([l, v]) => h('span', { class: 'chip gold' }, `${l} ${v}`)))))))); } catch (e) { console.error(e); }
  // 관계
  const rel = (s.wc && s.wc.rel) || {}, mates = (rel.mates || []).slice().sort((a, b) => (b.v || 0) - (a.v || 0));
  const rows = [];
  const fans = rel.fans || {}; const fanTop = Object.entries(fans).sort((a, b) => b[1] - a[1])[0];
  if (fanTop && fanTop[1] > 0) rows.push(['팬', `${nm(s, fanTop[0])} 팬들에게 가장 사랑받았다`]);
  for (const m of mates.slice(0, 3)) if ((m.v || 0) > .2) rows.push(['동료', `${m.n || m.name || '동료'} — ${m.v >= .6 ? '가장 가까운 사이' : '좋은 동료'}${m.c ? ` (${nm(s, m.c)})` : ''}`]);
  const foe = mates.slice().reverse().find(m => (m.v || 0) < -.3); if (foe) rows.push(['앙금', `${foe.n || foe.name} — 끝내 가까워지지 못했다`]);
  if (rel.mgr && rel.mgr.n) rows.push(['감독', `${rel.mgr.n} — ${(rel.mgr.v || 0) > .3 ? '믿어 준 감독' : (rel.mgr.v || 0) < -.3 ? '삐걱댔던 관계' : '무난한 관계'}`]);
  if (rows.length) root.append(h('div', { class: 'sec' }, h('h3', null, '사람들'), h('div', { class: 'in', style: { display: 'grid', gap: '6px' } }, ...rows.map(([k, v]) => h('div', { class: 'csrow' }, h('span', { class: 'chip' }, k), h('span', null, v))))));
  // 여담
  const an = anecdotes(s); if (an.length) root.append(h('div', { class: 'sec' }, h('h3', null, '여담'), h('ul', { class: 'in rcan' }, ...an.map(t => h('li', null, t)))));
  if (R.after && R.after.length) root.append(h('div', { class: 'sec' }, h('h3', null, '은퇴 후'), h('div', { class: 'in mute' }, R.after.join(' · '))));
  root.append(h('div', { class: 'sec' }, h('div', { class: 'in mute', style: { fontSize: '12.5px' } }, '이 세계는 관전 모드로 계속 진행됩니다. 저장도 그대로 이어집니다. (감독 모드가 생기면 여기서 이어 갈 수 있게 할 예정)'),
    h('div', { class: 'in', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn', onclick: () => U.setTab('wsim') }, '관전 계속'))));
  return root;
};
})(window);
