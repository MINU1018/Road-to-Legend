// Road to Legend — 관전 모드: 경기일 단위로 진행하거나 달력에서 날짜를 눌러 그날까지 진행하며 오늘 경기·순위·일정·이적시장을 본다
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI, GM = G.TCG;
const { h, crest, flag } = U;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let running = false, stopReq = false, runLbl = '';
const BIGLG = ['ENG', 'ESP', 'ITA', 'GER', 'FRA', 'POR', 'NED', 'BRA', 'ARG', 'KOR', 'JPN', 'USA', 'KSA', 'TUR', 'BEL', 'SCO'];
const DOW = '일월화수목금토';
const dstr = d => `${C.fmtDateY(d)} (${DOW[C.toDate(d).getUTCDay()]})`;

function clubChip(w, id, size = 18) { const c = w.clubs[id]; if (!c) return h('span', { class: 'mute' }, '-'); return h('span', { class: 'cc lnk', onclick: () => U.openClub(id) }, crest(c, size), h('span', null, c.name)); }
function pLink(n, pid) { return pid ? h('span', { class: 'lnk', onclick: () => U.openPlayer(pid) }, n) : h('span', null, n); }
const v = () => (U.st.wsv = U.st.wsv || { lg: null, day: null });

// 진행: toDay(포함)까지. 화면 위쪽 진행 막대만 갱신하고 끝나면 다시 그린다
// v68: auto = '다음 경기일' 진행 — 커리어 모드처럼 큰 행사(개막·결승·이적시장 개장·마감) 전날 멈춤·배너, 결승이 끝나면 하이라이트
async function runTo(toDay, label, auto) {
  if (running) return;
  const s = U.S(), w = s.w, d0 = w.cal.d;
  if (auto && U.bigNext) { const now = U.bigNext(s, d0, d0 + 1); if (now) { await U.bigBanner(s, now); } const e = U.bigNext(s, d0 + 1, toDay); if (e && e.d - 1 > d0) { toDay = Math.min(toDay, e.d - 1); label = `${e.title} 전날까지`; } }
  else if (U.bigMarkThrough) U.bigMarkThrough(s, d0, toDay);
  running = true; stopReq = false;
  if (w.cer && !w.cer.seen && w.cer.d > d0 && w.cer.d < toDay) { toDay = w.cer.d; label = '발롱도르 시상식'; }
  const span = Math.max(1, toDay - d0);
  runLbl = label; U.render();
  const bar = document.querySelector('#wsProg i'), txt = document.querySelector('#wsTxt');
  // 열흘 넘게 진행하면 화면 가운데 진행 창
  const mo = span > 10 && U.progModal ? U.progModal(label, d0, toDay, () => { stopReq = true; }) : null;
  let last = 0;
  try {
    await GM.worldRun(s, toDay, async d => {
      U.txTick(s, d, mo ? mo.tick : document.querySelector('#wsTick'));
      const t = Date.now();
      if (t - last > 80) { last = t; if (bar) bar.style.width = Math.min(100, (d - d0) / span * 100) + '%'; if (txt) txt.textContent = `${label} · ${C.fmtDateY(d)} 진행 중…`; if (mo) mo.upd(d); await sleep(0); }
    }, () => stopReq);
  } catch (e) { console.error(e); U.toast('시뮬레이션 중 오류가 났습니다.'); }
  if (mo) mo.close();
  running = false; v().day = null; v().calM = null;
  // 화면을 먼저 그리고 저장은 뒤에서 (하루씩 넘길 때 기다림을 줄인다). 오래 진행했으면 바로 저장
  U.render(); if (span > 10) await U.saveNow(); else U.save();
  if (s.newsQ && s.newsQ.length) { const big = s.newsQ.filter(x => x.big); s.newsQ = []; for (const x of big.slice(0, 3)) U.toast(x.t); } // v68: 큰 소식 알림 (커리어 모드와 같게)
  if (!stopReq) { const hl = U.finalHl ? U.finalHl(s, d0, w.cal.d) : false; if (!hl && auto && U.bigNext) { const e = U.bigNext(s, w.cal.d, w.cal.d + 1); if (e) setTimeout(() => U.bigBanner(s, e), 250); } }
}
// 다음 경기일: 팔로우한 리그·대회·구단·선수·대표팀 경기가 있는 다음 날 (없으면 경기가 있는 다음 날)
function nextMatchDay(s) {
  const w = s.w, t = w.cal.d;
  const cer = w.cer && !w.cer.seen && w.cer.d > t ? w.cer.d : 1e9; // 시상식 날에는 멈춘다
  const r = nextMD0(s, t); return Math.min(r, cer);
}
function nextMD0(s, t) {
  const w = s.w;
  for (let d = t + 1; d <= t + 120; d++) { if (!w.cal.ix[d]) continue; if (C.calDayFixtures(s, d).some(x => U.isFollowMatch(x, s))) return d; }
  for (let d = t + 1; d <= t + 200; d++) if (w.cal.ix[d] && w.cal.ix[d].length) return d;
  return t + 1;
}
// 한 달 동안 팔로우한 경기 (지난날은 결과, 앞날은 대진)
function monthFollow(s, days, today) {
  const out = {};
  for (const x of days) { const l = (x.d <= today ? C.calDayMatches(s, x.d) : C.calDayFixtures(s, x.d)).filter(m => U.isFollowMatch(m, s)); if (l.length) out[x.d] = l; }
  return out;
}
function worldCal(s, sv, today) {
  const w = s.w;
  if (!sv.calM || sv.calT !== today) { const [y, m] = C.ymd(sv.day != null && sv.calT === today ? sv.day : today); sv.calM = [y, m]; sv.calT = today; }
  const [y, m] = sv.calM;
  const days = C.calMonth(s, y, m, nat => BIGLG.includes(nat));
  const F = U.fset(), MF = monthFollow(s, days, today);
  const cell = x => {
    const out = [], l = MF[x.d] || [];
    // 팔로우한 구단·대표팀 (엠블럼), 팔로우한 리그 (점)
    const teams = []; for (const mm of l) for (const id of [mm.a, mm.b]) if (id && (mm.nat ? F.nat.has(id) : F.club.has(id)) && !teams.some(t => t[0] === id)) teams.push([id, mm.nat, mm]);
    if (teams.length) out.push(h('span', { class: 'cfm' }, ...teams.slice(0, 3).map(([id, nat, mm]) => nat ? U.natCrest(id, 12) : crest(w.clubs[id], 12)), teams.length === 1 && !teams[0][2].pend ? h('span', { class: 'sc' }, `${teams[0][2].ga}-${teams[0][2].gb}`) : null));
    const lgs = [...new Set(l.filter(mm => mm.k === 'L' && F.lg.has(mm.comp)).map(mm => mm.comp))];
    if (lgs.length) out.push(h('span', { class: 'dots' }, ...lgs.slice(0, 6).map(id => h('i', { class: x.d > today ? 'p' : '', title: w.lg[id].name }))));
    const e = l.find(mm => mm.k === 'E');
    if (e) out.push(h('span', { class: 'mk e' }, U.COMPSH(e.comp)));
    const it = l.find(mm => mm.k === 'I'), am = l.find(mm => mm.k === 'A');
    if (it) out.push(h('span', { class: 'mk i' }, U.COMPSH(it.comp)));
    else if (am) out.push(h('span', { class: 'mk i' }, am.comp === 'UNL' ? 'UNL' : 'A매치'));
    else if (x.it && !l.length && U.calItShow(s, x)) out.push(h('span', { class: 'mk i dim' }, x.it.replace(/^FIFA |^UEFA |^AFC |^CAF |^CONCACAF /, '').split(' ')[0]));
    if (!l.length && x.L.length) out.push(h('span', { class: 'dots' }, h('i', { class: 'o', title: '팔로우하지 않은 리그 경기' })));
    const bg = U.calBig(s, x); if (bg) out.push(h('span', { class: 'mk tx' }, `이적 ${bg.length}`));
    return out;
  };
  const tip = x => { const t = U.calTip(s, x); for (const mm of (MF[x.d] || []).slice(0, 8)) t.unshift(mm.tbd ? `★ ${mm.name} ${mm.stage} (추첨 예정)` : `★ ${mm.nat ? C.natName(mm.a) : (w.clubs[mm.a] || {}).name} ${mm.pend ? 'vs' : `${mm.ga}-${mm.gb}`} ${mm.nat ? C.natName(mm.b) : (w.clubs[mm.b] || {}).name}`); const bg = U.calBig(s, x); if (bg) t.push('빅딜: ' + bg.slice(0, 3).map(r => `${C.MD.nameOf(r[0])} → ${(w.clubs[r[2]] || {}).name || ''}${r[4] ? ' ' + C.fmtEUR(r[4] * 1e4) : ''}`).join(', ')); if (x.d <= today) t.push('누르면 이날 경기 보기'); return t; };
  return U.calGrid({ y, m, days, today, sel: sv.day, cell, tip,
    canPick: () => !running,
    pick: d => { if (d > today && s.mode === 'world') runTo(d, `${C.fmtDate(d)}까지`); else { sv.day = d; U.stay(); } },
    nav: dl => { if (!dl) { const [a, b] = C.ymd(today); sv.calM = [a, b]; } else { let mm = m + dl, yy = y; if (mm > 12) { mm = 1; yy++; } if (mm < 1) { mm = 12; yy--; } sv.calM = [yy, mm]; } U.stay(); },
    jump: (yy, mm) => { sv.calM = [yy, mm]; U.stay(); }, minY: 2026, maxY: C.ymd(today)[0] + 3,
    mark: x => (x.it && /월드컵/.test(x.it) ? 'wc' : '') + (x.E.some(e => e[0] === 'UCL') ? ' ucln' : ''),
    legend: [['today', '오늘'], ['cer', '시상식'], ['tw', '이적시장'], ['iw', 'A매치 기간'], ['it', '국제 대회'], ['dl', '이적 마감일'], ['', '● 팔로우한 리그 경기 (○ 예정) · 엠블럼 = 팔로우한 팀']],
    hint: s.mode === 'world' ? '앞날을 누르면 그날까지 진행, 지난날을 누르면 그날 경기' : '날짜를 누르면 그날 경기 (진행은 커리어 홈에서)' });
}

// 시작 화면: 어느 리그 개막에 맞춰 시작할지
function startScreen(s, root) {
  const w = s.w;
  const opts = [];
  for (const nat of ['ENG', 'ESP', 'ITA', 'GER', 'FRA', 'KOR', 'JPN', 'USA', 'BRA', 'ARG', 'KSA', 'POR', 'NED']) {
    const lg = Object.values(w.lg).find(l => l.nation === nat && l.tier === 1); if (!lg) continue;
    const d = GM.worldStartDay(s, lg.id);
    opts.push({ lg, d });
  }
  root.append(h('div', { class: 'sec' }, h('h3', null, '어느 리그 개막에 맞춰 시작할까요?'),
    h('div', { class: 'sub' }, `지금은 ${dstr(w.cal.d)}입니다. 유럽식 리그(8월 개막)는 곧 시작하고, K리그·MLS·브라질처럼 한 해 단위 리그는 다음 개막(2~3월)까지 세계를 먼저 진행합니다. 모든 리그는 각자의 실제 일정대로 돌아갑니다.`),
    h('div', { class: 'in wsgrid' }, h('button', { class: 'wsitem', onclick: () => { s.wStart = 1; if (!s.wStartLg) { const e = Object.values(w.lg).find(l => l.nation === 'ENG' && l.tier === 1); s.wStartLg = e && e.id; } U.follow(s); U.save(); U.render(); } }, h('div', { class: 'lbl' }, '바로 시작'), h('b', null, dstr(w.cal.d + 1))),
      ...opts.map(o => h('button', { class: 'wsitem', onclick: async () => { s.wStart = 1; s.wStartLg = o.lg.id; U.follow(s); if (o.d > w.cal.d) await runTo(o.d, `${o.lg.name} 개막 전까지`); else { U.save(); U.render(); } } }, h('div', { class: 'lbl' }, h('span', { class: 'cc' }, flag(o.lg.nation, 16), o.lg.name)), h('b', null, `${C.fmtDateY(o.d + 1)} 개막`))))));
}

// ---------- 진행 막대 (어느 화면에서든 아래에 뜬다) ----------
U.wsRunBar = () => running ? h('div', { class: 'runbar' },
  h('div', { class: 'rbi' }, h('span', { id: 'wsTxt' }, `${runLbl} · 진행 중…`), h('button', { class: 'btn ghost sm', onclick: e => { stopReq = true; e.currentTarget.disabled = true; e.currentTarget.textContent = '멈추는 중…'; } }, '멈춤')),
  h('div', { class: 'prog', id: 'wsProg' }, h('i')), h('div', { class: 'txtick', id: 'wsTick', style: { display: 'none' } })) : null;
U.worldNext = () => { const s = U.S(); if (!s || s.mode !== 'world' || !s.wStart || running) return; runTo(nextMatchDay(s), '다음 경기일', true); };
U.worldRunning = () => running;

// ---------- 하루 경기 ----------
function dayMatchesSec(s, sv, today, home) {
  const w = s.w;
  let day = sv.day != null ? sv.day : today;
  const fut = day > today;
  let list = fut ? C.calDayFixtures(s, day) : C.calDayMatches(s, day);
  if (sv.day == null && !list.some(x => U.isFollowMatch(x, s))) { for (let k = 1; k <= 14; k++) { const l2 = C.calDayMatches(s, today - k); if (l2.some(x => U.isFollowMatch(x, s))) { list = l2; day = today - k; break; } } }
  const major = x => x.k !== 'L' || (w.lg[x.comp] && w.lg[x.comp].tier === 1 && BIGLG.includes(w.lg[x.comp].nation));
  const mode = sv.mm || 'fol';
  const groups = {};
  for (const x of list) {
    const fol = U.isFollowMatch(x, s);
    if (mode === 'fol' && !fol) continue; if (mode === 'major' && !fol && !major(x)) continue;
    const key = x.k === 'L' ? x.comp : x.k + ':' + x.comp + ':' + (x.k === 'E' || x.k === 'C' ? x.stage : ''); (groups[key] = groups[key] || { x, ms: [], fol: false }).ms.push(x); if (fol) groups[key].fol = true;
  }
  const gname = g => g.x.k === 'L' ? `${w.lg[g.x.comp].name} · ${g.x.stage || ''}` : `${g.x.name}${g.x.k === 'I' || g.x.k === 'A' ? '' : ' · ' + g.x.stage}`;
  const gflag = g => g.x.k === 'L' ? flag(w.lg[g.x.comp].nation, 16) : g.x.k === 'C' ? flag(g.x.comp.split(':')[0], 16) : null;
  const rank = g => (g.fol ? 0 : 100) + (g.x.k === 'I' ? 0 : g.x.k === 'E' ? (g.x.comp === 'UCL' ? 1 : 2) : g.x.k === 'A' ? 3 : g.x.k === 'L' ? 10 + Math.max(0, BIGLG.indexOf(w.lg[g.x.comp].nation)) : 40);
  const order = Object.values(groups).sort((a, b) => rank(a) - rank(b));
  const nAll = list.length, nF = list.filter(x => U.isFollowMatch(x, s)).length;
  const segB = (k, l) => h('button', { class: mode === k ? 'on' : '', onclick: () => { sv.mm = k; U.stay(); } }, l);
  return h('div', { class: 'sec' }, h('h3', null, `${dstr(day)} ${fut ? '경기 일정' : '경기'}`, h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ` 팔로우 ${nF} · 전체 ${nAll}경기${fut ? ' · 예정' : ''}`)),
    h('div', { class: 'in', style: { display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' } },
      h('button', { class: 'btn ghost sm', onclick: () => { sv.day = day - 1; U.stay(); } }, '◂ 전날'), h('button', { class: 'btn ghost sm', onclick: () => { sv.day = day + 1; U.stay(); } }, '다음날 ▸'),
      day !== today ? h('button', { class: 'btn ghost sm', onclick: () => { sv.day = today; U.stay(); } }, '오늘') : null,
      home ? h('button', { class: 'btn ghost sm', onclick: () => U.setTab('sched') }, '달력') : null,
      h('div', { class: 'seg', style: { marginLeft: 'auto' } }, segB('fol', '팔로우'), segB('major', '주요'), segB('all', '전체'))),
    (() => { const dr = C.calDayDraws ? C.calDayDraws(s, day).filter(z => mode === 'all' || U.isFollowDraw(z) || (mode === 'major' && (z.k === 'E' || BIGLG.includes(z.nat)))) : []; return dr.length ? h('div', { class: 'in drday' }, h('span', { class: 'lbl' }, '조추첨'), ...dr.slice(0, 12).map(z => h('button', { class: 'btn sm' + (U.isFollowDraw(z) && day <= today ? ' gold' : ' ghost'), disabled: day > today ? true : null, onclick: () => U.openDraw(z) }, z.n + (day > today ? ' (예정)' : '')))) : null; })(),
    order.length ? h('div', { class: 'in calgrid' }, ...order.slice(0, mode === 'all' ? 80 : 40).map(g => h('div', { class: 'wsitem' + (g.fol ? ' fol' : ''), style: { display: 'block' } }, h('div', { class: 'lbl', style: { marginBottom: '4px' } }, h('span', { class: 'cc lnk', onclick: () => U.openComp(compRef(g.x)) }, gflag(g), gname(g))),
      ...(g.fol || mode !== 'all' ? g.ms : g.ms.slice(0, 20)).map(x => U.matchLine(s, x))))) : h('div', { class: 'in empty' }, nAll ? (mode === 'fol' ? '팔로우한 경기가 없는 날입니다. [주요]·[전체]로 다른 경기를 볼 수 있습니다.' : '해당하는 경기가 없습니다.') : fut ? '이날은 정해진 경기가 없습니다.' : '이날은 경기가 없습니다.'));
}
U.dayMatchesSec = dayMatchesSec;
// 경기 묶음·일정 → 대회 화면 열기 인자 (v52)
function compRef(x) { return x.k === 'L' ? { k: 'lg', id: x.comp } : x.k === 'E' ? { k: 'cont', id: x.comp } : x.k === 'C' ? { k: 'cup', nat: String(x.comp).split(':')[0] } : { k: 'intl', id: x.comp }; }
U.compRef = compRef;
function upcomingSec(s, today) {
  const up = C.calUpcoming(s, today + 1, 75).filter(e => e.k !== 'lg' || BIGLG.slice(0, 12).includes(e.nat)).slice(0, 10);
  { const c = s.w.cer; if (c && !c.rev && c.d >= today + 1 && c.d <= today + 75) { up.push({ d: c.d, t: `🏆 ${c.y} 발롱도르 시상식`, cer: 1 }); up.sort((x, y) => x.d - y.d); while (up.length > 10) { let j = up.length - 1; if (up[j].cer) j--; up.splice(j, 1); } } }
  if (!up.length) return null;
  return h('div', { class: 'sec' }, h('h3', null, '다가오는 일정'), h('div', { class: 'in', style: { display: 'grid', gap: '4px' } }, ...up.map(e => h('div', { class: 'uprow' + (e.cer ? ' upcer' : ''), style: { gridTemplateColumns: '110px minmax(0,1fr) auto' } }, h('span', { class: 'mute' }, C.fmtDateY(e.d)), (() => { const r = e.lg ? { k: 'lg', id: e.lg } : e.ck ? { k: 'cont', id: e.ck } : e.ik ? { k: 'intl', id: e.ik } : null; return h('span', { class: r ? 'lnk' : null, onclick: r ? () => U.openComp(r) : null }, e.t); })(), h('span', { class: 'mute', style: { fontSize: '12px' } }, e.d - today === 0 ? '오늘' : `${e.d - today}일 뒤`)))));
}
// 이번 주 (어제 ~ 5일 뒤): 팔로우한 경기 수와 팀
function weekStrip(s, sv, today) {
  const w = s.w, F = U.fset(), cells = [];
  for (let d = today - 1; d <= today + 5; d++) {
    const l = (d <= today ? C.calDayMatches(s, d) : C.calDayFixtures(s, d)).filter(m => U.isFollowMatch(m, s));
    const teams = []; for (const m of l) for (const id of [m.a, m.b]) if (id && (m.nat ? F.nat.has(id) : F.club.has(id)) && !teams.some(t => t[0] === id)) teams.push([id, m.nat]);
    const comps = [...new Set(l.map(m => m.k === 'L' ? (w.lg[m.comp] || {}).name : m.k === 'C' && m.name ? m.name : U.COMPSH(m.comp)))].filter(Boolean); // v69: 컵은 이름으로 (ENG:lcup 같은 키 노출 방지)
    const sel = (sv.day != null ? sv.day : today) === d, isCer = w.cer && w.cer.d === d;
    cells.push(h('button', { class: 'wk' + (isCer ? ' cer' : '') + (d === today ? ' today' : '') + (d < today ? ' past' : '') + (sel ? ' sel' : '') + (l.length ? ' has' : ''), title: d > today ? `누르면 ${C.fmtDate(d)}까지 진행` : '그날 경기 보기',
      onclick: () => { if (d > today && !running) runTo(d, `${C.fmtDate(d)}까지`); else { sv.day = d; U.stay(); } } },
      h('span', { class: 'wd' }, `${DOW[C.toDate(d).getUTCDay()]} ${C.ymd(d)[2]}`),
      h('span', { class: 'wt' }, ...teams.slice(0, 3).map(([id, nat]) => nat ? U.natCrest(id, 16) : crest(w.clubs[id], 16))),
      isCer ? h('span', { class: 'wcer' }, '🏆 발롱도르') : null,
      h('span', { class: 'wc' }, l.length ? `${l.length}경기` : isCer ? '' : '-'), comps.length ? h('span', { class: 'wl mute' }, comps.slice(0, 2).join(' · ')) : null));
  }
  return h('div', { class: 'week' }, ...cells);
}
// 팔로우한 리그 순위 (요약)
function leagueMini(s, sv) {
  const w = s.w, f = U.follow(s);
  const lgs = f.lg.map(id => w.lg[id]).filter(Boolean).concat(Object.values(w.lg).filter(l => l.tier === 1 && BIGLG.includes(l.nation) && !f.lg.includes(l.id)).sort((a, b) => BIGLG.indexOf(a.nation) - BIGLG.indexOf(b.nation))).slice(0, 8);
  if (!sv.lg || !lgs.some(l => l.id === sv.lg)) sv.lg = lgs[0] && lgs[0].id;
  if (!sv.lg) return null;
  const sh = U.lgShow ? U.lgShow(s, sv.lg) : { L: C.liveLeague(s, sv.lg), prev: 0 }, L = sh && sh.L, LS = w.cal.lg[sv.lg];
  return h('div', { class: 'sec' }, h('h3', null, '리그 순위', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, sh && sh.prev ? ` ${L.sl || sh.lb} 최종 순위 · 새 시즌 개막 전` : LS ? ` ${LS.ri}/${LS.dates.length}라운드` : '')),
    h('div', { class: 'in', style: { display: 'flex', alignItems: 'center', gap: '8px' } }, U.compIco ? U.compIco(sv.lg, 24) : null, h('select', { class: 'wsel', style: { flex: 1, minWidth: 0 }, onchange: e => { sv.lg = e.target.value; U.stay(); } }, ...lgs.map(l => { const o = h('option', { value: l.id }, `${f.lg.includes(l.id) ? '★ ' : ''}${l.name}`); if (l.id === sv.lg) o.selected = true; return o; }))),
    L ? h('div', { class: 'in' }, h('table', { class: 'ltable lc mini' }, h('thead', null, h('tr', null, ...['#', '팀', '경기', '득실', '승점'].map(x => h('th', null, x)))),
      h('tbody', null, ...L.t.slice(0, sv.lgRows || 8).map((r, i) => h('tr', { class: U.isFollow('club', r[0]) ? 'me' : '' }, h('td', null, i + 1), h('td', null, clubChip(w, r[0], 14)), h('td', null, r[1]), h('td', null, r[5] - r[6] > 0 ? '+' + (r[5] - r[6]) : r[5] - r[6]), h('td', null, h('b', null, r[7]))))))) : h('div', { class: 'in mute' }, '아직 개막 전입니다.'),
    h('div', { class: 'in' }, h('button', { class: 'btn ghost sm', onclick: () => { U.st.wv = Object.assign(U.st.wv || {}, { mode: 'league', nat: w.lg[sv.lg].nation, lg: sv.lg, season: null, seasonAuto: 1 }); U.setTab('table'); } }, '전체 순위·기록')));
}
U.leagueMini = (s, sv) => leagueMini(s, sv);
// v69: 시즌 진행 — 팔로우 리그의 라운드 진행·남은 경기·최종 라운드, 팔로우 대륙 대회·컵의 현재 단계
U.contStage = (cs, i) => { if (i < cs.phaseN) return i + 1 === cs.phaseN ? `리그 페이즈 최종전 (${i + 1}/${cs.phaseN})` : `리그 페이즈 ${i + 1}/${cs.phaseN}차전`; const km = cs.kmap && cs.kmap[i - cs.phaseN], rd = km && cs.rounds && cs.rounds[km[0]]; return rd ? rd[2] + (rd[1] ? (km[1] ? ' 2차전' : ' 1차전') : '') : '토너먼트'; };
function progressSec(s, today) {
  const w = s.w, f = U.follow(s), rows = [];
  const bar = (a, n) => h('div', { class: 'spbar' }, h('i', { style: { width: Math.round(a / Math.max(1, n) * 100) + '%' } }));
  const row = (k, v1, v2, b) => rows.push(h('div', { class: 'sprow' }, h('span', { class: 'spk', title: k }, k), h('div', { class: 'spv' }, h('div', null, v1, v2 ? h('span', { class: 'mute' }, v2) : null), b || null)));
  const lgs = f.lg.map(id => w.lg[id]).filter(Boolean).slice(0, 6);
  for (const lg of lgs) { const LS = w.cal.lg[lg.id]; if (!LS) continue; const n = LS.nreg || LS.dates.length, dn = Math.min(LS.ri, n), nx = LS.ri < LS.dates.length ? LS.ri : -1;
    const nxt = nx < 0 ? ' · 시즌 끝' : nx < n ? ` · 남은 ${n - dn}R · 다음 ${nx + 1 === n ? '최종 라운드' : (nx + 1) + 'R'} ${C.fmtDate(LS.dates[nx])}` : ` · ${C.rdLabel(LS, nx)} ${C.fmtDate(LS.dates[nx])}`;
    row(lg.name, h('b', null, LS.ri === 0 && LS.dates[0] > today ? `개막 ${C.fmtDate(LS.dates[0])}` : `${dn} / ${n}R`), LS.ri === 0 && LS.dates[0] > today ? ` · ${n}라운드` : nxt, bar(dn, n)); }
  for (const k in w.cal.cont) { const cs = w.cal.cont[k]; if (!f.comp.includes(cs.k)) continue; const nm = (C.COMPS[cs.k] || {}).short || cs.name || cs.k;
    if (cs.done) { row(nm, h('b', { class: 'good' }, '종료'), cs.winner ? ' · 우승 ' + ((w.clubs[cs.winner] || {}).name || '') : ''); continue; }
    if (cs.di >= cs.dates.length) continue; row(nm, h('b', null, U.contStage(cs, cs.di)), ' · ' + C.fmtDate(cs.dates[cs.di]), bar(cs.di, cs.dates.length)); }
  const nats = [...new Set(lgs.map(l => l.nation))];
  for (const k in w.cal.cup) { const st = w.cal.cup[k]; if (!nats.includes(st.nat)) continue; const nm = st.n;
    if (st.ri >= st.rounds.length) { row(nm, h('b', { class: 'good' }, '종료'), ''); continue; }
    row(nm, h('b', null, st.rounds[st.ri].n), ' · ' + C.fmtDate(st.dates[st.ri]), bar(st.ri, st.rounds.length)); }
  if (!rows.length) return null;
  return h('div', { class: 'sec' }, h('h3', null, '시즌 진행', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' 팔로우한 리그·대회')), h('div', { class: 'in' }, h('div', { class: 'sprog compact' }, ...rows)));
}
U.wProgress = (s, today) => progressSec(s, today);
// 지난 시즌 한 줄 요약
function lastSeasonCard(s) {
  const w = s.w, r = (s.ws || [])[(s.ws || []).length - 1]; if (!r) return null;
  const items = [];
  const hid = U.cerHidden(r.y + 1);
  if (r.bd[0]) items.push(['발롱도르', hid ? h('span', { class: 'mute' }, `시상식 ${C.fmtDate(w.cer.d)}`) : pLink(r.bd[0][0], r.bd[0][2])]);
  if (r.cont.UCL) items.push(['UCL', clubChip(w, r.cont.UCL, 14)]);
  const e = Object.keys(r.champs).find(id => w.lg[id] && w.lg[id].nation === 'ENG' && w.lg[id].tier === 1); if (e) items.push(['EPL', clubChip(w, r.champs[e], 14)]);
  if (r.gb && r.gb[0] && !hid) items.push(['골든보이', pLink(r.gb[0][0], r.gb[0][2])]);
  return h('div', { class: 'sec' }, h('h3', null, `${r.label} 시즌 결과`), h('div', { class: 'in', style: { display: 'grid', gap: '6px' } }, ...items.map(([k, v2]) => h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, k), v2))), h('div', { class: 'in' }, h('button', { class: 'btn ghost sm', onclick: () => U.setTab('hist') }, '시상·역사 전체')));
}

// ---------- 홈 (관전) ----------
// v83: 관전 모드 홈 위젯 조각 (ui_wcareer.js 위젯 격자에서 쓴다)
U.wsimParts = {
  act: s => { const w = s.w, today = w.cal.d, sv = v(), inWin = w.cal.win && today >= w.cal.win.d0 && today <= w.cal.win.d1, nmd = nextMatchDay(s);
    return h('div', { class: 'prof' }, h('div', { class: 'sec' }, h('h3', null, dstr(today), h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ` 관전 모드 · ${C.wLabel(w.year)} 시즌`)),
      h('div', { class: 'in', style: { display: 'grid', gap: '10px' } },
        h('div', { class: 'chg' }, inWin ? h('span', { class: 'chip good' }, `${w.cal.win.kind === 'summer' ? '여름' : '겨울'} 이적시장 ~ ${C.fmtDate(w.cal.win.d1)}`) : null, C.intlBlocked(today) ? h('span', { class: 'chip blue' }, 'A매치 기간') : null),
        running ? h('div', { class: 'mute' }, runLbl ? `${runLbl} 진행 중…` : '진행 중…') : h('button', { class: 'btn', style: { justifySelf: 'start' }, onclick: () => runTo(nmd, '다음 경기일', true) }, `다음 경기일 ▸ ${C.fmtDate(nmd)}`),
        h('div', { class: 'lbl' }, '이번 주 · 앞날을 누르면 그날까지 진행'), weekStrip(s, sv, today)))); },
  prog: s => progressSec(s, s.w.cal.d), last: s => lastSeasonCard(s), sv: () => v(), busy: () => running
};
U.pages.wsim = function () {
  const s = U.S(), w = s.w;
  if (!w.cal) C.calInit(s);
  const today = w.cal.d, sv = v();
  const root = h('div', { class: 'wrap prof screen' });
  if (!s.wStart) { root.append(U.pageHead('관전 모드', '세계 축구를 날짜 단위로 진행하며 지켜봅니다.')); startScreen(s, root); return root; }
  if (U.wcHub && !U.st.wsimOld) return U.wcHub(); // v83: 관전 모드 홈도 위젯 격자
  const inWin = w.cal.win && today >= w.cal.win.d0 && today <= w.cal.win.d1;
  const nmd = nextMatchDay(s);
  root.append(U.pageHead(dstr(today), `관전 모드 · ${C.wLabel(w.year)} 시즌`,
    inWin ? h('span', { class: 'chip good' }, `${w.cal.win.kind === 'summer' ? '여름' : '겨울'} 이적시장 ~ ${C.fmtDate(w.cal.win.d1)}`) : null,
    C.intlBlocked(today) ? h('span', { class: 'chip blue' }, 'A매치 기간') : null,
    running ? null : h('button', { class: 'btn', onclick: () => runTo(nmd, '다음 경기일', true) }, `다음 경기일 ▸ ${C.fmtDate(nmd)}`)));
  const main = h('div', { class: 'dmain' }), aside = h('div', { class: 'daside' });
  { const cb = U.cerBanner(s); if (cb) main.append(cb); }
  main.append(h('div', { class: 'sec' }, h('h3', null, '이번 주', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' 팔로우한 경기 · 앞날을 누르면 그날까지 진행')), h('div', { class: 'in' }, weekStrip(s, sv, today))));
  const hero = U.tourHero(s); if (hero) main.append(hero);
  main.append(dayMatchesSec(s, sv, today, true));
  { const pg = progressSec(s, today); if (pg) aside.append(pg); } // v69: 시즌 진행은 사이드 맨 위
  const tp = U.txPanel(s, { compact: true, sel: sv.txSel, onSel: d => { sv.txSel = d; U.stay(); } }); if (tp) aside.append(tp);
  const nm = U.newsMini(s, 6); if (nm) aside.append(nm);
  if (U.wcFavSec && !U.NO2D && (s.wfav || []).length) aside.append(U.wcFavSec(s)); // v68: 관전 모드 명장면
  const lm = leagueMini(s, sv); if (lm) aside.append(lm);
  const lc = lastSeasonCard(s); if (lc) aside.append(lc);
  aside.append(U.followManager(s));
  main.dataset.dz = 'wsM'; aside.dataset.dz = 'wsA'; // 홈 상자 순서 바꾸기 (ui_boxes.js)
  root.append(h('div', { class: 'dash' }, main, aside));
  return root;
};

// ---------- 일정 ----------
U.pages.sched = function () {
  const s = U.S(), w = s.w;
  if (!w.cal) C.calInit(s);
  const today = w.cal.d, sv = v();
  const root = h('div', { class: 'wrap prof screen' });
  root.append(U.pageHead('일정', s.mode === 'world' ? '앞날을 누르면 그날까지 진행합니다. 표시는 팔로우한 리그·대회·팀 기준' : '세계 일정을 봅니다. 내 경기 진행은 커리어 홈에서', s.mode === 'world' && s.wStart && !running ? h('button', { class: 'btn', onclick: () => runTo(nextMatchDay(s), '다음 경기일') }, `다음 경기일 ▸ ${C.fmtDate(nextMatchDay(s))}`) : null));
  if (s.mode === 'world' && !s.wStart) { root.append(h('div', { class: 'sec' }, h('div', { class: 'empty' }, '홈에서 시작할 리그를 먼저 고르세요.'))); return root; }
  root.append(h('div', { class: 'dash' }, h('div', { class: 'dmain' }, h('div', { class: 'sec' }, h('div', { class: 'in' }, worldCal(s, sv, today))), dayMatchesSec(s, sv, today, false)),
    h('div', { class: 'daside' }, upcomingSec(s, today), U.followManager(s))));
  return root;
};

// ---------- 시상·역사 ----------
// 순위표 (발롱도르 30인, 골든보이·골든슈 10위까지): 순위·선수·구단·포지션·기록
function awardTable(s, k, b) {
  const w = s.w;
  const me = x => k !== 'gs' && x[3];
  const cols = k === 'bd' ? ['#', '선수', '구단', '포지션', 'OVR', '경기', '골', '도움', '평점'] : k === 'gb' ? ['#', '선수', '구단', '나이', 'OVR', '경기', '골', '도움', '평점'] : ['#', '선수', '구단', '리그', '골', '점수'];
  const cells = (x, i) => k === 'bd' ? [x[4] || '', x[8] != null ? x[8] : '-', x[6] != null ? x[6] : '-', x[7] != null ? x[7] : '-', x[9] ? (+x[9]).toFixed(2) : '-']
    : k === 'gb' ? [x[6], x[4], x[8], x[9], x[10], x[11] ? (+x[11]).toFixed(2) : '-'] : [(w.lg[x[5]] || {}).name || '', x[3], x[4]];
  // v60: 행을 누르면 그 시즌 기록·팀 성과·선정 이유(점수 내역)를 펼친다
  const sv = v(), key = k + b.y, open = sv.awOpen && sv.awOpen[0] === key ? sv.awOpen[1] : -1;
  const rows = [];
  b.top.forEach((x, i) => {
    rows.push(h('tr', { class: (i < 3 ? 'p' + (i + 1) : '') + (me(x) ? ' me' : '') + (k !== 'gs' ? ' awrow' : ''), title: k !== 'gs' ? '눌러서 선정 이유 보기' : null, onclick: k !== 'gs' ? e => { if (e.target.closest('.lnk,a')) return; sv.awOpen = open === i ? null : [key, i]; U.stay(); } : null }, h('td', null, h('b', null, i + 1)),
      h('td', null, k !== 'gs' && x[10] && k === 'bd' ? flag(x[10], 14) : k === 'gb' && x[15] ? flag(x[15], 14) : null, ' ', me(x) ? h('span', { class: 'lnk', onclick: () => U.openMe() }, `${x[0]} (나)`) : pLink(x[0], x[2])),
      h('td', null, clubChip(w, x[1], 14)), k === 'bd' ? h('td', null, h('span', { class: 'tpos' }, x[5] || '')) : null,
      ...cells(x, i).map(v2 => h('td', null, v2))));
    if (i === open) rows.push(h('tr', { class: 'awdet' }, h('td', { colspan: cols.length }, awardWhy(s, k, b, x))));
  });
  return h('div', { class: 'tscroll' }, h('table', { class: 'ltable lc awt' }, h('thead', null, h('tr', null, ...cols.map(c => h('th', null, c)))), h('tbody', null, ...rows)));
}
function awardWhy(s, k, b, x) {
  const w = s.w, c = w.clubs[x[1]], lb = C.wLabel(b.y - 1), A = (w.arch || {})[lb] || { lg: {}, cont: {} }, lg = c && w.lg[c.lg];
  const team = [];
  if (c) { for (const id in A.lg) { const L = A.lg[id]; if (L && L.t && L.t[0] && L.t[0][0] === c.id) team.push(`${(w.lg[id] || {}).name || '리그'} 우승`); }
    for (const kk in A.cont) { const q = A.cont[kk]; if (q && q.w === c.id) team.push(`${C.COMPS[kk] ? C.COMPS[kk].name : kk} 우승`); } }
  const nat = k === 'bd' ? x[10] : x[15];
  for (const t of Object.values(w.intl || {}).flat().filter(t => t.mxl === lb)) { if (t.w === nat) team.push(`${t.n || t.k} 우승 (대표팀)`); else if (t.ru === nat) team.push(`${t.n || t.k} 준우승 (대표팀)`); }
  const ind = []; const xi = (w.wxiHist || []).find(z => z.y === b.y); if (xi && xi.xi.some(p => (x[2] && p[4] === x[2]) || (x[3] && p[8]))) ind.push('월드 베스트 XI');
  const gs = (w.gsHist || []).find(z => z.y === b.y); if (gs && gs.top[0] && ((x[2] && gs.top[0][2] === x[2]) || (x[3] && gs.top[0][6]))) ind.push('유러피언 골든슈');
  if (k === 'bd') { const gb = (w.gbHist || []).find(z => z.y === b.y); if (gb && gb.top[0] && ((x[2] && gb.top[0][2] === x[2]) || (x[3] && gb.top[0][3]))) ind.push('골든보이'); }
  const W = k === 'bd' ? x[11] : null;
  const line = (l, v2) => h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, l), h('b', null, v2));
  return h('div', { class: 'awwhy' },
    line('시즌 기록', k === 'bd' ? `${x[8] != null ? x[8] : '-'}경기 · ${x[6] != null ? x[6] : '-'}골 · ${x[7] != null ? x[7] : '-'}도움 · 평점 ${x[9] ? (+x[9]).toFixed(2) : '-'}` : `${x[8]}경기 · ${x[9]}골 · ${x[10]}도움 · 평점 ${x[11] ? (+x[11]).toFixed(2) : '-'}${x[12] ? ` · 대표팀 ${x[12]}경기 ${x[13]}골` : ''}`),
    line('무대', c ? `${c.name} · ${lg ? lg.name : ''}${lg ? ` (${lg.tier}부)` : ''}${W ? ` · 무대 가중치 ×${W[1]}` : ''}` : '-'),
    line('팀 성과', team.length ? team.join(' · ') : '주요 우승 없음'),
    line('개인 수상', ind.length ? ind.join(' · ') : '-'),
    W ? line('점수 내역', `클럽 활약 ${W[0]} × 무대 ${W[1]} = ${(W[0] * W[1]).toFixed(1)} · 우승 트로피 +${W[2]} · 대표팀 대회 +${W[3]}${W[4] ? ` · 퇴장 −${W[4] * 3}` : ''}`) : null,
    k === 'bd' && !W ? h('div', { class: 'mute', style: { fontSize: '12px' } }, '이 해의 점수 내역은 기록되지 않았습니다 (v60 이전 시상).') : null,
    h('div', { class: 'mute', style: { fontSize: '11.5px', lineHeight: 1.5 } }, k === 'bd' ? '발롱도르 점수 = 클럽 활약(평점·공격 포인트·기량) × 무대 가중치(빅5 1.5~2.0 · 그 밖 유럽 1부 1.0~1.2 · 비유럽 0.45~0.7 · 2부 이하 0.35~0.55) + 우승 트로피 + 국가대표 메이저 대회(월드컵·유로, 가중치 없음) − 퇴장' : '골든보이 = 기량·잠재력·나이 + (평점·공격 포인트·출전) × 실제로 뛴 무대 수준 + 팀 성과 · 유럽 1부 소속 21세 이하 · 구단은 원소속 기준'));
}
// ---------- 명예의 전당 ----------
const TRK = { ucl: '챔피언스리그', wc: '월드컵', lg: '리그', cont: '대륙 대회', nt: '국가대항전', cup: '국내 컵' };
function hofView(s) {
  const w = s.w, L = (w.hof || []).slice(), sv = v();
  const box = h('div');
  const ord = sv.hofo || 'score';
  box.append(h('div', { class: 'sec' }, h('h3', null, `명예의 전당 ${L.length}명`, h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' 은퇴한 선수 가운데 출전·득점·수상·우승 기록이 뛰어난 선수 · 매년 8월 1일 헌액')),
    !L.length ? h('div', { class: 'empty' }, '아직 헌액된 선수가 없습니다. 레전드급 선수가 은퇴하면 그해 8월 1일에 헌액됩니다.')
      : h('div', { class: 'in' }, h('div', { class: 'seg', style: { maxWidth: '360px' } }, ...[['score', '헌액 점수'], ['ind', '최근 헌액'], ['g', '득점']].map(([k, l]) => h('button', { class: ord === k ? 'on' : '', onclick: () => { sv.hofo = k; U.stay(); } }, l))))));
  if (!L.length) return box;
  L.sort((a, b) => ord === 'ind' ? b.ind - a.ind || b.score - a.score : ord === 'g' ? b.g - a.g : b.score - a.score);
  const grid = h('div', { class: 'hofg' });
  for (const x of L) {
    const top = x.clubs && x.clubs[0], tc = top && w.clubs[top.cid];
    const trc = {}; for (const t of x.tr || []) trc[t[2]] = (trc[t[2]] || 0) + 1;
    const chips = [];
    if (x.aw.bd.length) chips.push(h('span', { class: 'chip gold' }, U.trophy ? U.trophy('ballon', 12, '#f2c14e') : '', ` 발롱도르 ${x.aw.bd.length}회`));
    for (const k of ['ucl', 'wc', 'lg', 'cont', 'nt', 'cup']) if (trc[k]) chips.push(h('span', { class: 'chip' + (k === 'ucl' || k === 'wc' ? ' gold' : '') }, `${TRK[k]} 우승 ${trc[k]}회`));
    if (x.aw.gs.length) chips.push(h('span', { class: 'chip' }, `골든슈 ${x.aw.gs.length}회`));
    if (x.aw.gb.length) chips.push(h('span', { class: 'chip' }, `골든보이 ${x.aw.gb.length}회`));
    if (x.aw.xi) chips.push(h('span', { class: 'chip' }, `월드 베스트 XI ${x.aw.xi}회`));
    const pre = x.pre && (x.pre[0] || x.pre[1] || x.pre[2] || x.pre[3]) ? h('div', { class: 'hofpre mute' }, '게임 시작 전 경력: ' + [x.pre[0] ? `발롱도르 ${x.pre[0]}회` : '', x.pre[1] ? `챔피언스리그 ${x.pre[1]}회` : '', x.pre[2] ? `월드컵 ${x.pre[2]}회` : '', x.pre[3] ? `대륙 국가대항전 ${x.pre[3]}회` : ''].filter(Boolean).join(' · ')) : null;
    const open = sv.hofx === x.pid;
    grid.append(h('div', { class: 'hofc' + (open ? ' open' : ''), style: tc ? { '--hc': tc.c1 || '#3a4252' } : null },
      h('div', { class: 'hofh', onclick: () => { sv.hofx = open ? null : x.pid; U.stay(); } },
        h('div', { class: 'hofcr' }, tc ? crest(tc, 40) : null),
        h('div', { class: 'hofn' }, h('div', null, h('b', null, x.n), ' ', h('span', { class: 'tpos' }, x.pos || '')), h('div', { class: 'mute', style: { fontSize: '12px' } }, flag(x.nat, 14), ` ${C.natName(x.nat)} · ${x.pre || !x.y0 ? `~${x.ret} 은퇴` : `${x.y0}–${x.ret}`} · ${x.ind}년 헌액`)),
        h('div', { class: 'hofs' }, h('b', null, x.score), h('small', { class: 'mute' }, '점'))),
      h('div', { class: 'hofk' }, ...(x.known || []).map(t => h('div', null, '“' + t + '”'))),
      h('div', { class: 'hofst' }, ...[[x.apps, '경기'], [x.g, '골'], [x.a, '도움'], [x.rt ? x.rt.toFixed(2) : '-', '평점'], [x.peak || '-', '최고 OVR']].map(([a, b]) => h('div', null, h('b', null, a), h('small', { class: 'mute' }, b)))),
      chips.length ? h('div', { class: 'chg' }, ...chips) : null, pre,
      open ? h('div', { class: 'hofd' },
        h('div', { class: 'lbl' }, '소속 구단'), ...(x.clubs || []).map(k => h('div', { class: 'kvrow' }, h('span', { class: 'cc' }, crest(w.clubs[k.cid] || null, 16), h('span', { class: 'lnk', onclick: () => U.openClub(k.cid) }, (w.clubs[k.cid] || {}).name || k.cid)), h('span', { class: 'mute' }, `${k.y0}–${k.y1 + 1} · ${k.apps}경기 ${k.g}골 ${k.a}도움`))),
        (x.tr || []).length ? h('div', { class: 'lbl', style: { marginTop: '8px' } }, '우승') : null,
        (x.tr || []).length ? h('div', { class: 'chg' }, ...x.tr.slice().sort((a, b) => a[0] - b[0]).map(t => h('span', { class: 'chip' + (t[2] === 'ucl' || t[2] === 'wc' ? ' gold' : '') }, `${C.wLabel ? C.wLabel(t[0]) : t[0]} ${t[1]}`))) : null,
        x.aw.bd.length || x.aw.bd3.length ? h('div', { class: 'mute', style: { fontSize: '12px', marginTop: '6px' } }, [x.aw.bd.length ? `발롱도르 수상 ${x.aw.bd.join(', ')}` : '', x.aw.bd3.length ? `발롱도르 2·3위 ${x.aw.bd3.join(', ')}` : ''].filter(Boolean).join(' · ')) : null,
        h('button', { class: 'btn ghost sm', style: { marginTop: '8px' }, onclick: () => U.openPlayer(x.pid) }, '선수 프로필 보기')) : null));
  }
  box.append(grid);
  return box;
}
U.pages.hist = function () {
  const s = U.S(), w = s.w, sv = v();
  const root = h('div', { class: 'wrap prof screen' });
  root.append(U.pageHead('시상·역사', '발롱도르 30인 · 골든보이 · 유러피언 골든슈 · 푸스카스상 · 시즌별 우승 (한 해는 8월 1일에 마감, 시상식은 9월 넷째 주 월요일)'));
  { const cb = U.cerBanner(s); if (cb) root.append(cb); }
  const ws = s.ws || [];
  if (!ws.length && !(w.hof || []).length && !(w.pusk && w.pusk.c && w.pusk.c.length)) { root.append(h('div', { class: 'sec' }, h('div', { class: 'empty' }, '첫 해(8월 1일)가 지나면 시상과 우승 기록이 쌓입니다.'))); return root; }
  const SUB = [['bd', '발롱도르'], ['gb', '골든보이'], ['gs', '골든슈'], ['xi', '월드 베스트 XI'], ['pk', '푸스카스상'], ['season', '시즌별 우승'], ['champ', '역대 우승'], ['hof', '명예의 전당']];
  if (!sv.hs || !SUB.some(x => x[0] === sv.hs)) sv.hs = 'bd';
  root.append(h('div', { class: 'etabs' }, ...SUB.map(([k, l]) => h('button', { class: sv.hs === k ? 'on' : '', onclick: () => { sv.hs = k; U.stay(); } }, l))));
  if (sv.hs === 'hof') { root.append(hofView(s)); return root; }
  if (sv.hs === 'pk') { root.append(U.pkView(s)); return root; }
  if (sv.hs === 'xi') {
    const src = w.wxiHist || [];
    if (!src.length) { root.append(h('div', { class: 'sec' }, h('div', { class: 'empty' }, '이번 업데이트 이후 시상식부터 기록됩니다.'))); return root; }
    const ys = src.map(b => b.y).reverse(); if (!sv.hy || !ys.includes(sv.hy)) sv.hy = ys[0];
    root.append(h('div', { class: 'wfilter' }, h('select', { class: 'wsel', onchange: e => { sv.hy = +e.target.value; U.stay(); } }, ...ys.map(y => { const o = h('option', { value: y }, `${y}년${U.cerHidden(y) ? ' (시상식 전)' : ''}`); if (y === sv.hy) o.selected = true; return o; }))));
    const b = src.find(x => x.y === sv.hy);
    root.append(h('div', { class: 'sec' }, h('h3', null, `${sv.hy} 월드 베스트 XI`, h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ` ${C.wLabel(sv.hy - 1)} 시즌 · 4-3-3 · 평점·공격 포인트·기량·팀 성과`)),
      h('div', { class: 'in' }, U.cerHidden(sv.hy) ? h('div', { class: 'mute' }, `${dstr(w.cer.d)} 시상식에서 발표됩니다.`) : U.xiPitch(w, b.xi))));
    // 최다 선정
    const cnt = {}; for (const x of src) { if (U.cerHidden(x.y)) continue; for (const p of x.xi) { const k = p[4] || p[0]; (cnt[k] = cnt[k] || { n: p[0], pid: p[4], c: 0 }).c++; } }
    const most = Object.values(cnt).sort((a, z) => z.c - a.c).slice(0, 15);
    if (most.length) root.append(h('div', { class: 'sec' }, h('h3', null, '최다 선정'), h('div', { class: 'in', style: { display: 'grid', gap: '4px' } }, ...most.map(x => h('div', { class: 'kvrow' }, pLink(x.n, x.pid), h('b', { style: { color: 'var(--gold)' } }, `${x.c}회`))))));
    return root;
  }
  if (sv.hs === 'bd' || sv.hs === 'gb' || sv.hs === 'gs') {
    const src = (sv.hs === 'bd' ? w.bdHist : sv.hs === 'gb' ? w.gbHist : w.gsHist) || [];
    const nm = { bd: '발롱도르', gb: '골든보이', gs: '유러피언 골든슈' }[sv.hs];
    if (!src.length) { root.append(h('div', { class: 'sec' }, h('div', { class: 'empty' }, '기록이 없습니다.'))); return root; }
    const ys = src.map(b => b.y).reverse();
    if (!sv.hy || !ys.includes(sv.hy)) sv.hy = ys[0];
    root.append(h('div', { class: 'wfilter' }, h('select', { class: 'wsel', onchange: e => { sv.hy = +e.target.value; U.stay(); } }, ...ys.map(y => { const o = h('option', { value: y }, `${y}년${U.cerHidden(y) ? ' (시상식 전)' : ''}`); if (y === sv.hy) o.selected = true; return o; }))));
    const b = src.find(x => x.y === sv.hy);
    if (U.cerHidden(sv.hy)) {
      root.append(h('div', { class: 'sec' }, h('h3', null, sv.hs === 'bd' ? `${sv.hy} 발롱도르 후보 30인` : `${sv.hy} ${nm}`, h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ` 순위는 ${dstr(w.cer.d)} 시상식에서 공개`)),
        h('div', { class: 'in' }, sv.hs === 'bd' ? U.cerNominees(s, sv.hy) : h('div', { class: 'mute' }, '시상식에서 발표됩니다.'))));
    } else {
      root.append(h('div', { class: 'sec' }, h('h3', null, `${sv.hy} ${nm}`, h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, sv.hs === 'bd' ? ` ${C.wLabel(sv.hy - 1)} 시즌 · 30위까지` : sv.hs === 'gb' ? ' 21세 이하 · 10위까지' : ' 리그 골 × 계수 (빅5 2.0 · 그 밖 1.5) · 10위까지'),
        w.cer && w.cer.y === sv.hy ? h('button', { class: 'btn ghost sm', style: { marginLeft: '8px' }, onclick: () => U.ceremony(s) }, '시상식 다시 보기') : null),
        h('div', { class: 'in' }, awardTable(s, sv.hs, b))));
    }
    // 최다 수상
    const cnt = {}; for (const x of src) { if (U.cerHidden(x.y)) continue; const t = x.top[0]; if (!t) continue; const k = t[2] || t[0]; (cnt[k] = cnt[k] || { n: t[0], pid: t[2], c: 0, ys: [] }).c++; cnt[k].ys.push(x.y); }
    const most = Object.values(cnt).sort((a, z) => z.c - a.c);
    if (most.length) root.append(h('div', { class: 'sec' }, h('h3', null, `역대 ${nm} 수상자`), h('div', { class: 'in', style: { display: 'grid', gap: '4px' } }, ...most.map(x => h('div', { class: 'kvrow' }, pLink(x.n, x.pid), h('span', null, h('b', { style: { color: 'var(--gold)' } }, `${x.c}회`), h('span', { class: 'mute' }, ` ${x.ys.join(', ')}`)))))));
  } else if (sv.hs === 'season') {
    if (!sv.hsy || !ws.some(x => x.label === sv.hsy)) sv.hsy = ws[ws.length - 1].label;
    const r = ws.find(x => x.label === sv.hsy);
    root.append(h('div', { class: 'wfilter' }, h('select', { class: 'wsel', onchange: e => { sv.hsy = e.target.value; U.stay(); } }, ...ws.slice().reverse().map(x => { const o = h('option', { value: x.label }, x.label); if (x.label === sv.hsy) o.selected = true; return o; }))));
    root.append(h('div', { class: 'sec' }, h('h3', null, `${r.label} 우승`), h('div', { class: 'in wsgrid' },
      ...Object.entries(r.cont).filter(([, x]) => x).map(([k, x]) => h('div', { class: 'wsitem gold' }, h('div', { class: 'lbl' }, C.COMPS[k] ? C.COMPS[k].name : k), clubChip(w, x, 22))),
      ...(r.intl || []).map(t => h('div', { class: 'wsitem gold' }, h('div', { class: 'lbl' }, `${t[1]} ${t[4] || ''}`), h('span', { class: 'cc' }, U.natCrest(t[2], 20), h('span', null, C.natName(t[2]))))),
      ...((w.unlHist || []).filter(x => x.y === r.label).map(x => h('div', { class: 'wsitem gold' }, h('div', { class: 'lbl' }, 'UEFA 네이션스리그'), h('span', { class: 'cc' }, U.natCrest(x.w, 20), h('span', null, C.natName(x.w)))))),
      ...(!U.cerHidden(r.y + 1) && r.bd[0] ? [h('div', { class: 'wsitem gold' }, h('div', { class: 'lbl' }, `발롱도르 ${r.y + 1}`), pLink(r.bd[0][0], r.bd[0][2]))] : []))));
    const tl = Object.keys(r.champs).map(id => w.lg[id]).filter(Boolean).filter(l => BIGLG.includes(l.nation)).sort((a, b) => BIGLG.indexOf(a.nation) - BIGLG.indexOf(b.nation));
    root.append(h('div', { class: 'sec' }, h('h3', null, '주요 리그 우승·득점왕'), h('div', { class: 'in tscroll' }, h('table', { class: 'ltable lc', style: { minWidth: '560px' } },
      h('thead', null, h('tr', null, ...['리그', '우승', '득점왕'].map(x => h('th', null, x)))),
      h('tbody', null, ...tl.map(l => { const b = r.boots[l.id]; return h('tr', null, h('td', null, h('span', { class: 'cc lnk', onclick: () => { U.st.wv = Object.assign(U.st.wv || {}, { mode: 'league', nat: l.nation, lg: l.id, season: r.label }); U.setTab('table'); } }, flag(l.nation, 18), h('span', null, l.name))), h('td', null, clubChip(w, r.champs[l.id], 16)), h('td', null, b ? h('span', null, pLink(b[0], b[3]), h('span', { class: 'mute' }, ` ${b[2]}골 · ${(w.clubs[b[1]] || {}).short || ''}`)) : '-')); }))))));
  } else {
    root.append(h('div', { class: 'sec' }, h('h3', null, '시즌별 역대 우승'), h('div', { class: 'in tscroll' }, h('table', { class: 'ltable lc', style: { minWidth: '1000px' } },
      h('thead', null, h('tr', null, ...['시즌', 'EPL', '라리가', '세리에 A', '분데스리가', '리그 1', 'UCL', '발롱도르', '골든보이'].map(x => h('th', null, x)))),
      h('tbody', null, ...ws.slice().reverse().map(x => {
        const lgOf = nat => Object.keys(x.champs).find(id => w.lg[id] && w.lg[id].nation === nat && w.lg[id].tier === 1);
        const cell = nat => { const id = lgOf(nat); return h('td', null, id ? clubChip(w, x.champs[id], 16) : '-'); };
        const hid = U.cerHidden(x.y + 1);
        return h('tr', null, h('td', null, h('span', { class: 'lnk', onclick: () => { sv.hs = 'season'; sv.hsy = x.label; U.stay(); } }, x.label)), cell('ENG'), cell('ESP'), cell('ITA'), cell('GER'), cell('FRA'), h('td', null, x.cont.UCL ? clubChip(w, x.cont.UCL, 16) : '-'), h('td', null, hid ? h('span', { class: 'mute' }, '시상식 전') : x.bd[0] ? pLink(x.bd[0][0], x.bd[0][2]) : '-'), h('td', null, hid ? '' : x.gb && x.gb[0] ? pLink(x.gb[0][0], x.gb[0][2]) : '-'));
      }))))));
  }
  return root;
};

// ---------- 이적시장 ----------
// ---------- 세계 파워랭킹 (OVR) ----------
// 모든 구단 선수 + 무소속. 포지션·나라·리그·나이로 거른다. 분포는 시작(FC27) 기준과 비교
U.pages.rank = function () {
  const s = U.S(), w = s.w, sv = v();
  const root = h('div', { class: 'wrap prof screen' });
  root.append(U.pageHead('세계 파워랭킹', sv.rkm === 'nat' ? 'FIFA 랭킹 방식 · A매치·대회 결과로 점수가 오르내림' : sv.rkm === 'club' ? '경기력·대륙 성적·역사·팬·재정 종합 지수' : 'OVR 기준 · 전 세계 구단 선수와 무소속 선수'));
  root.append(h('div', { class: 'seg lsub' }, ...[['pl', '선수 OVR'], ['club', '구단 랭킹'], ['nat', '국가대표 랭킹']].map(([k, l]) => h('button', { class: (sv.rkm || 'pl') === k ? 'on' : '', onclick: () => { sv.rkm = k; U.stay(); } }, l))));
  if (sv.rkm === 'nat') { U.natRankView(s, root); return root; }
  if (sv.rkm === 'club') { U.clubRankView(s, root); return root; }
  const all = [];
  for (const id in w.clubs) { const c = w.clubs[id]; if (!c.sq) continue; for (const e of c.sq) if (e[2] >= 60) all.push([e, c]); }
  for (const e of w.fa || []) if (e[2] >= 60) all.push([e, null]);
  if (s.mode !== 'world' && s.p && s.car) all.push([['ME', s.p.pos, C.ovrOf(s.p), s.p.age, 0, s.p.nat], s.car.club ? w.clubs[s.car.club] : null]);
  all.sort((a, b) => b[0][2] - a[0][2] || a[0][3] - b[0][3]);
  // 분포
  const cnt = t => all.filter(x => x[0][2] >= t).length;
  const REF = { 90: 11, 88: 29, 86: 65, 84: 137, 80: 510 };
  root.append(h('div', { class: 'wsum' }, ...[90, 88, 86, 84, 80].map(t => h('div', null, h('div', { class: 'lbl' }, `OVR ${t} 이상`), h('div', null, h('b', null, `${cnt(t)}명`), h('span', { class: 'mute', style: { fontSize: '12px' } }, ` (FC27 DB ${REF[t]}명)`))))));
  // 필터
  const GRP = { GK: 'GK', CB: 'DF', LB: 'DF', RB: 'DF', LWB: 'DF', RWB: 'DF', DM: 'MF', AM: 'MF', CDM: 'MF', CM: 'MF', CAM: 'MF', LM: 'FW', RM: 'FW', LW: 'FW', RW: 'FW', ST: 'FW' };
  const f = sv.rk = sv.rk || { pos: 'all', nat: '', lg: '', age: 'all', n: 100 };
  const natOpts = [...new Set(all.map(x => x[0][5]))].filter(Boolean).sort((a, b) => C.natName(a).localeCompare(C.natName(b)));
  const BIG = ['ENG', 'ESP', 'ITA', 'GER', 'FRA'];
  const lgOpts = Object.values(w.lg).filter(l => l.tier === 1).sort((a, b) => (BIG.indexOf(a.nation) < 0) - (BIG.indexOf(b.nation) < 0) || BIG.indexOf(a.nation) - BIG.indexOf(b.nation) || a.name.localeCompare(b.name));
  const sel = (val, opts, on) => h('select', { class: 'wsel', onchange: e => { on(e.target.value); f.n = 100; U.stay(); } }, ...opts.map(([k, l]) => { const o = h('option', { value: k }, l); if (k === val) o.selected = true; return o; }));
  root.append(h('div', { class: 'wfilter' },
    sel(f.pos, [['all', '전체 포지션'], ['GK', '골키퍼'], ['DF', '수비수'], ['MF', '미드필더'], ['FW', '공격수']], x => f.pos = x),
    sel(f.lg, [['', '전체 리그'], ['big5', '빅5 리그'], ['fa', '무소속만']].concat(lgOpts.map(l => [l.id, `${C.natName(l.nation)} · ${l.name}`])), x => f.lg = x),
    sel(f.nat, [['', '전체 국적']].concat(natOpts.map(n => [n, C.natName(n)])), x => f.nat = x),
    sel(f.age, [['all', '전체 나이'], ['u21', '21세 이하'], ['u23', '23세 이하'], ['p24', '24~29세'], ['o30', '30세 이상']], x => f.age = x)));
  const ok = ([e, c]) => (f.pos === 'all' || GRP[e[1]] === f.pos) && (!f.nat || e[5] === f.nat)
    && (!f.lg || (f.lg === 'fa' ? !c : f.lg === 'big5' ? c && w.lg[c.lg] && w.lg[c.lg].tier === 1 && BIG.includes(w.lg[c.lg].nation) : c && c.lg === f.lg))
    && (f.age === 'all' || (f.age === 'u21' ? e[3] <= 21 : f.age === 'u23' ? e[3] <= 23 : f.age === 'p24' ? e[3] >= 24 && e[3] <= 29 : e[3] >= 30));
  const list = all.filter(ok), shown = list.slice(0, f.n);
  const rankOf = new Map(); all.forEach((x, i) => rankOf.set(x[0], i + 1));
  const tb = h('tbody');
  shown.forEach(([e, c], i) => { const pid = String(e[0]), me = pid === 'ME', inj = e[14] && w.cal && e[14] > w.cal.d;
    tb.append(h('tr', { class: (me ? 'me ' : '') + 'click', onclick: () => me ? U.setTab('profile') : U.openPlayer(pid) },
      h('td', null, h('b', null, i + 1)), h('td', { class: 'mute' }, f.pos === 'all' && !f.nat && !f.lg && f.age === 'all' ? '' : `세계 ${rankOf.get(e)}위`),
      h('td', { style: { textAlign: 'left' } }, h('span', { class: 'cc' }, flag(e[5], 16), h('b', null, me ? `${s.p.name} (나)` : C.pName(w, e)), inj ? h('span', { class: 'injb' }, '부상') : null)),
      h('td', null, h('span', { class: 'tpos' }, e[1])), h('td', null, e[3]),
      h('td', { style: { textAlign: 'left' } }, c ? h('span', { class: 'cc' }, U.crest(c, 16), h('span', null, c.name)) : h('span', { class: 'mute' }, '무소속')),
      h('td', { class: 'mute', style: { fontSize: '12px', textAlign: 'left' } }, c && w.lg[c.lg] ? w.lg[c.lg].name : ''),
      h('td', null, h('b', { class: 'ovrb' + (e[2] >= 90 ? ' o90' : e[2] >= 86 ? ' o86' : e[2] >= 80 ? ' o80' : '') }, e[2])))); });
  root.append(h('div', { class: 'sec' }, h('h3', null, `${list.length.toLocaleString()}명`, h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' OVR 60 이상 · 같은 OVR은 어린 순')),
    h('div', { class: 'in tscroll' }, h('table', { class: 'ltable lc', style: { minWidth: '700px' } }, h('thead', null, h('tr', null, ...['#', '', '선수', '포지션', '나이', '구단', '리그', 'OVR'].map(t => h('th', { style: ['선수', '구단', '리그'].includes(t) ? { textAlign: 'left' } : null }, t)))), tb)),
    list.length > shown.length ? h('div', { class: 'in' }, h('button', { class: 'btn ghost sm', onclick: () => { f.n += 100; U.stay(); } }, `100명 더 보기 (${shown.length}/${list.length})`)) : null));
  return root;
};
U.pages.txm = function () {
  const s = U.S(), w = s.w, sv = v();
  const root = h('div', { class: 'wrap prof screen' });
  const win = w.cal && C.txWindowAt(w.cal.d);
  root.append(U.pageHead('이적시장', win ? `${win.kind === 'summer' ? '여름' : '겨울'} 이적시장 진행 중 · ${C.fmtDate(win.d1)} 마감` : '여름 6월 15일 ~ 9월 1일 · 겨울 1월 1일 ~ 1월 31일'));
  if (w.cal) { const tp = U.txPanel(s, { my: s.mode !== 'world' && s.ss ? s.ss.club : null, sel: sv.txSel, onSel: d => { sv.txSel = d; U.stay(); }, noLink: true }); if (tp) root.append(tp); }
  // 무소속 선수 (이적료 없이 언제든 영입 가능)
  { const fa = (w.fa || []).slice().sort((a, b) => b[2] - a[2]);
    if (fa.length) {
      const pos = sv.faPos || 'all', GRP = { GK: 'GK', CB: 'DF', LB: 'DF', RB: 'DF', LWB: 'DF', RWB: 'DF', DM: 'MF', AM: 'MF', CDM: 'MF', CM: 'MF', CAM: 'MF', LM: 'FW', RM: 'FW', LW: 'FW', RW: 'FW', ST: 'FW' };
      const list = fa.filter(e => pos === 'all' || GRP[e[1]] === pos).slice(0, sv.faN || 25);
      const tb = h('tbody');
      for (const e of list) { const pid = String(e[0]), lc = e[19] && w.clubs[e[19]];
        tb.append(h('tr', { class: 'click', onclick: () => U.openPlayer(pid) }, h('td', null, h('span', { class: 'tpos' }, e[1])), h('td', null, h('span', { class: 'cc' }, U.flag ? U.flag(e[5], 16) : null, h('b', null, C.pName(w, e)))), h('td', { class: 'mute' }, `${e[3]}세`), h('td', null, h('b', null, e[2])),
          h('td', { class: 'mute' }, lc ? lc.name : e[19] || '-'), h('td', { class: 'mute' }, e[18] && w.cal ? `${Math.max(1, w.cal.d - e[18])}일` : '시즌 전부터'))); }
      root.append(h('div', { class: 'sec' }, h('h3', null, `무소속 선수 ${fa.length}명`, h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' 계약이 끝나 소속이 없는 선수 · 이적시장 기간이 아니어도 구단이 바로 영입할 수 있습니다')),
        h('div', { class: 'in' }, h('div', { class: 'seg', style: { marginBottom: '8px' } }, ...[['all', '전체'], ['GK', 'GK'], ['DF', '수비'], ['MF', '미드필더'], ['FW', '공격']].map(([k, l]) => h('button', { class: pos === k ? 'on' : '', onclick: () => { sv.faPos = k; U.stay(); } }, l))),
          h('div', { class: 'tscroll' }, h('table', { class: 'ptable' }, h('thead', null, h('tr', null, ...['포지션', '선수', '나이', 'OVR', '직전 구단', '무소속 기간'].map(t => h('th', null, t)))), tb)),
          fa.filter(e => pos === 'all' || GRP[e[1]] === pos).length > list.length ? h('button', { class: 'btn ghost sm', style: { marginTop: '8px' }, onclick: () => { sv.faN = (sv.faN || 25) + 25; U.stay(); } }, '더 보기') : null)));
    } }
  if (U.txView) { try { U.txView(s, root); } catch (e) { console.error(e); } }
  return root;
};
})(window);
