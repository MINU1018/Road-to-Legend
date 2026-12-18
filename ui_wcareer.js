// 터치라인 커리어 UI — 월드 커리어 (v40): 시작 화면 · 홈 · 관계 · 라이브 중계 · 진행 중 대화
(function (G) {
'use strict';
const C = G.TC, GM = G.TCG, U = G.TCUI;
const { h, esc, flag, crest, toast, overlay, sleep } = U;
const S = () => U.S();
const WC = () => C.WC;
const F = () => G.FC27;
const fmtD = d => C.fmtDateY(d);

// ================= 시작 화면 =================
const PAUSEL = [['often', '자주'], ['normal', '보통'], ['rare', '드물게'], ['off', '끔']];
const WATCHL = [['all', '모든 경기'], ['mine', '출전 경기'], ['big', '주요 경기'], ['none', '끔']]; // 출전 경기 = 교체 명단에 든 경기 (벤치 미출전 포함)
U.PAUSEL = PAUSEL; U.WATCHL = WATCHL;
function seg(list, cur, on) {
  const box = h('div', { class: 'seg' });
  for (const [k, l] of list) box.append(h('button', { class: cur === k ? 'on' : '', onclick: e => { on(k); box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, l));
  return box;
}
U.wcSeg = seg;
let realIdx = null;
U.viewWCNew = function () {
  const d = U.wcDraft || (U.wcDraft = { mode: 'new', name: '', num: 9, foot: 'R', nat: 'KOR', pos: 'ST', height: 180, style: 0, age: 16, club: null, lg: 'ENG1', cq: '', nq: '', per: [], diff: 'normal', ds: C.cfg.dataset || 'fc27', pause: 'normal', watch: 'big', rq: '', rpos: '', pick: null, start: 'auto' });
  if (!U.wcDraft.start) U.wcDraft.start = 'auto';
  const w = h('div', { class: 'screen' });
  w.append(U.topbar(false));
  const box = h('div', { class: 'panel wcnew' });
  box.append(h('div', { class: 'ph' }, h('h2', { style: { fontSize: '22px' } }, '월드 커리어'), h('span', { class: 'mute' }, '관전 모드의 세계에 내 선수 한 명을 넣습니다. 훈련·상점은 없고, 이적·감독과의 대화·동료와의 관계가 커리어를 바꿉니다.')));
  box.append(h('div', { class: 'wcmode' }, seg([['new', '새 선수 만들기'], ['real', '실존 선수로 시작']], d.mode, k => { d.mode = k; if (k === 'real' && d.pick == null) d.club = null; U.stay(); })));
  box.append(d.mode === 'real' ? realSec(d) : newSec(d));
  if (d.mode === 'new') box.append(ageSec(d));
  if (d.mode === 'new') box.append(startSec(d));
  box.append(clubSec(d), perSec(d), runSec(d), U.diffPicker(d), U.dsPicker(d));
  box.append(h('div', { class: 'cfoot' }, h('button', { class: 'btn ghost', onclick: () => U.go('home') }, '뒤로'), h('button', { class: 'btn', onclick: () => start(d) }, '월드 커리어 시작')));
  w.append(h('div', { class: 'wrap create' }, box));
  return w;
};
async function start(d) {
  if (d.mode === 'new' && !d.name.trim()) { toast('이름을 입력하세요.'); return; }
  if (d.mode === 'real' && d.pick == null) { toast('선수를 고르세요.'); return; }
  if (!d.club) { toast('시작할 구단을 고르세요.'); return; }
  if (d.per.length < 2) { toast('성격을 두 가지 고르세요.'); return; }
  if (!(await U.dsPrep(d.ds))) return;
  const t = toast('세계를 만드는 중…', 30000);
  await sleep(30);
  let nS = null;
  try {
    nS = WC().create(d.mode === 'real' ? { real: d.pick, num: d.rnum || 9, club: d.club, per: d.per, diff: d.diff, ds: d.ds, pause: d.pause, watch: d.watch }
      : { name: d.name.trim(), num: d.num, foot: d.foot, nat: d.nat, pos: d.pos, subs: Object.assign({}, d.subs || {}), pl: (d.pl || []).map(x => x.slice()), height: d.height, style: d.style, age: d.age, club: d.club, start: d.start, per: d.per, diff: d.diff, ds: d.ds, pause: d.pause, watch: d.watch });
  } catch (e) { console.error(e); }
  if (t && t.remove) t.remove();
  if (!nS) { toast('이 조건으로는 시작할 수 없습니다.'); return; }
  const old = S(); if (old) await U.purgeMx(old);
  U.setS(nS); U.save(); U.dsAfter(nS);
  U.go('game', 'career');
  const c = nS.w.clubs[nS.car.club];
  setTimeout(() => toast(`${nS.p.name} · ${c.name} · ${nS.p.age}세 (${WC().stageOf(nS.p.age, nS.car.status)})`, 2600), 250);
}
function newSec(d) {
  const jwrap = h('div', { class: 'jersey' }, U.jersey(d));
  const upd = () => { jwrap.replaceChildren(U.jersey(d)); };
  // v70: 국적에 맞는 이름 추천 (그 나라 실제 선수 이름 빈도 풀에서) — 누르면 이름 칸에 들어간다
  const nameIn = h('input', { value: d.name, maxlength: 18, placeholder: '예: 손 / KIM', oninput: e => { d.name = e.target.value; upd(); } });
  const sugBox = h('div', { class: 'namesug' });
  const sugFill = () => { const L = []; for (let k = 0; k < 40 && L.length < 4; k++) { const n = C.genName(d.nat); if (n && n.length <= 18 && !L.includes(n)) L.push(n); }
    sugBox.replaceChildren(h('span', { class: 'lbl' }, `${C.natName(d.nat)} 이름 추천`), ...L.map(n => h('button', { class: 'chip', onclick: () => { d.name = n; nameIn.value = n; upd(); } }, n)), h('button', { class: 'btn sm ghost', title: '다른 이름', onclick: sugFill }, '↻ 다시')); };
  U._wcNameSug = sugFill; sugFill();
  const s1 = h('section', null, h('h3', null, '신상'), jwrap,
    h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '8px' } }, h('label', { class: 'lbl' }, '이름 (등록명)'), h('label', { class: 'lbl' }, '등번호'),
      nameIn,
      h('input', { type: 'number', min: 1, max: 99, value: d.num, style: { width: '80px' }, oninput: e => { d.num = Math.max(1, Math.min(99, +e.target.value || 1)); upd(); } })),
    sugBox,
    h('div', { class: 'lbl', style: { textAlign: 'center' } }, '주발'), seg([['L', '왼발'], ['R', '오른발']], d.foot, k => { d.foot = k; }),
    (() => { const lab = h('b', { class: 'num' }, d.height + 'cm'); return h('div', { style: { display: 'grid', gap: '4px' } }, h('div', { style: { display: 'flex', justifyContent: 'space-between' } }, h('span', { class: 'lbl' }, '키'), lab), h('input', { type: 'range', min: 162, max: 200, value: d.height, style: { padding: 0 }, oninput: e => { d.height = +e.target.value; lab.textContent = d.height + 'cm'; } })); })());
  const list = h('div', { class: 'natlist' });
  const fill = () => { list.replaceChildren(); const q = d.nq.trim(); U.NATCHOICES().filter(c => !q || C.natName(c).includes(q) || c.toLowerCase().includes(q.toLowerCase())).forEach(c => list.append(h('button', { class: d.nat === c ? 'on' : '', onclick: () => { d.nat = c; fill(); if (U._wcNameSug) U._wcNameSug(); } }, flag(c), h('span', null, C.natName(c)), d.nat === c ? h('span', { style: { marginLeft: 'auto' } }, '✓') : null))); };
  fill();
  const s2 = h('section', null, h('h3', null, '국적'), h('input', { placeholder: '국가 검색', value: d.nq, oninput: e => { d.nq = e.target.value; fill(); } }), list);
  const pitch = h('div', { class: 'pitchpick' }), styles = h('div', { class: 'styles' }), pmode = h('div'), subInfo = h('div', { class: 'subinfo' });
  // v73: 포지션은 주/서브 구분 없이 1~3개 — 자리를 누를 때마다 능숙 → 가능 → 미숙 → 해제. 가장 높은 단계(같으면 먼저 고른 자리)가 플레이 성향 기준.
  //  여러 자리를 고를수록 유망주 때 감독이 이 자리 저 자리 실험할 일이 많아지고, 뛰는 만큼 자리가 잡힌다
  const LVN = { p: '능숙', f: '가능', m: '미숙' }, LVO = { p: 0, f: 1, m: 2 };
  if (!d.pl) { d.pl = [[d.pos, 'p']].concat(Object.entries(d.subs || {}).map(([q, l]) => [q, l === 'p' ? 'p' : 'f'])).filter(([q]) => q); }
  const syncPL = () => { if (!d.pl.length) d.pl = [[d.pos || 'ST', 'p']]; const top = d.pl.slice().sort((a, b) => LVO[a[1]] - LVO[b[1]])[0]; if (d.pos !== top[0]) { d.pos = top[0]; d.style = 0; } d.subs = Object.fromEntries(d.pl.filter(([q]) => q !== d.pos).map(([q, l]) => [q, l])); };
  const tapPos = q => { const i = d.pl.findIndex(x => x[0] === q);
    if (q === 'GK' || (d.pl.length === 1 && d.pl[0][0] === 'GK')) { d.pl = [[q, 'p']]; syncPL(); drawPos(); return; }
    if (i < 0) { if (d.pl.length >= 3) { U.toast('포지션은 3개까지 고를 수 있습니다.'); return; } d.pl.push([q, 'p']); }
    else { const l = d.pl[i][1]; if (l === 'p') d.pl[i][1] = 'f'; else if (l === 'f') d.pl[i][1] = 'm'; else { if (d.pl.length === 1) { d.pl[i][1] = 'p'; U.toast('포지션은 하나 이상 있어야 합니다.'); } else d.pl.splice(i, 1); } }
    syncPL(); drawPos(); };
  const drawPos = () => {
    syncPL();
    pmode.replaceChildren(h('div', { class: 'mute', style: { fontSize: '12px' } }, `자리를 누를 때마다 능숙 → 가능 → 미숙 → 해제 · 최대 3개 (${d.pl.length}/3)`));
    subInfo.replaceChildren(...d.pl.map(([q, l]) => h('span', { class: 'chip' + (l === 'p' ? ' gold' : '') }, `${q} · ${LVN[l]}${q === d.pos ? ' · 성향 기준' : ''}`)),
      h('small', { class: 'mute' }, d.pos === 'GK' ? '골키퍼는 한 자리만 고릅니다.' : d.pl.length > 1 ? '여러 자리를 고르면 어린 시절 감독이 이 자리 저 자리 실험하는 일이 잦아집니다. 많이 뛴 자리는 늘고, 안 뛰는 자리는 줄다가 몇 시즌 지나면 사라집니다.' : '한 자리만 고르면 그 자리에서 자연스럽게 시작합니다. 다른 자리는 감독 구상이나 출전으로 생깁니다.'));
    pitch.replaceChildren(U.svg('<svg viewBox="0 0 68 90" style="position:absolute;inset:0;width:100%;height:100%" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".5"><rect x="14" y="0" width="40" height="14"/><rect x="25" y="0" width="18" height="5"/><line x1="0" y1="45" x2="68" y2="45"/><circle cx="34" cy="45" r="8"/><rect x="14" y="76" width="40" height="14"/><rect x="25" y="85" width="18" height="5"/></svg>'));
    for (const p of C.POS) { const [x, y] = U.POSXY[p], it = d.pl.find(z => z[0] === p), l = it && it[1]; pitch.append(h('button', { class: 'pb' + (p === d.pos ? ' on' : '') + (l && p !== d.pos ? ' sub ' + l : ''), title: l ? LVN[l] : '', style: { left: x + '%', top: y + '%' }, onclick: () => tapPos(p) }, p, l && p !== d.pos ? h('small', { class: 'pbl' }, LVN[l]) : null)); }
    styles.replaceChildren(...C.STYLES[C.styleKey(d.pos)].map((s, i) => h('button', { class: d.style === i ? 'on' : '', onclick: () => { d.style = i; drawPos(); } }, h('b', null, s[0]), h('span', null, s[1]))));
  };
  drawPos();
  const s3 = h('section', null, h('h3', null, '포지션'), pmode, pitch, subInfo, h('div', { class: 'lbl' }, '플레이 성향'), styles, h('p', { class: 'mute', style: { margin: 0, fontSize: '12px' } }, d.pos === 'GK' ? '골키퍼는 다이빙·핸들링·킥력·반사신경·스피드·위치 선정 6개 대분류가 움직입니다.' : '필드 선수는 스피드·슈팅·패스·드리블·수비·피지컬 6개 대분류가 움직입니다.'));
  return h('div', { class: 'cgrid' }, s1, s2, s3);
}
const DEFNUM = { GK: 1, RB: 2, LB: 3, CB: 4, CDM: 6, CM: 8, CAM: 10, RM: 7, LM: 11, RW: 7, LW: 11, ST: 9 };
function realSec(d) {
  if (!realIdx) { realIdx = GM.realList(); const fold = t => (U.fold ? U.fold(t) : String(t).toLowerCase()); for (const x of realIdx) x.f = fold(x.n + ' ' + x.club); }
  const list = h('div', { class: 'reallist' }), info = h('div', { class: 'realpick' });
  const fold = t => (U.fold ? U.fold(t) : String(t).toLowerCase());
  // v80.1: 이름 검색 말고 구단 명단을 보고 고를 수도 있다
  const PO = { GK: 0, CB: 1, LB: 2, RB: 2, CDM: 3, CM: 4, CAM: 5, LM: 6, RM: 6, LW: 7, RW: 7, ST: 8 };
  const fill = () => {
    list.replaceChildren(); const q = fold(d.rq.trim());
    const rows = d.rby === 'club' ? (d.rcl ? realIdx.filter(x => x.cid === d.rcl && (!d.rpos || x.pos === d.rpos)).sort((a, b) => ((PO[a.pos] ?? 9) - (PO[b.pos] ?? 9)) || b.o - a.o) : [])
      : realIdx.filter(x => (!d.rpos || x.pos === d.rpos) && (!q || x.f.includes(q))).slice(0, 80);
    if (d.rby === 'club' && !d.rcl) { list.append(h('div', { class: 'empty' }, '리그와 구단을 고르세요.')); return; }
    if (!rows.length) list.append(h('div', { class: 'empty' }, '조건에 맞는 선수가 없습니다.'));
    for (const x of rows) list.append(h('button', { class: d.pick === x.i ? 'on' : '', onclick: () => { d.pick = x.i; d.club = x.cid; d.lg = lgOfClub(x.cid) || d.lg; if (!d.rnumSet) d.rnum = DEFNUM[x.pos] || 9; U.stay(); } }, flag(x.nat, 18), h('span', { class: 'n' }, x.n), h('span', { class: 'chip', style: { fontSize: '10px' } }, x.pos), h('span', { class: 'mute' }, `${x.age}세`), h('span', { class: 'mute cl' }, x.club + (x.parN ? ' (임대)' : '')), U.ovrb(x.o)));
  };
  const x = realIdx.find(y => y.i === d.pick);
  info.append(x ? h('div', null, h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, flag(x.nat, 28), h('div', null, h('h3', { style: { margin: 0 } }, x.n), h('div', { class: 'mute' }, `${C.natName(x.nat)} · ${C.POSKO[x.pos] || x.pos} · ${x.age}세 · ${x.club}`)), h('div', { style: { marginLeft: 'auto' } }, U.ovrb(x.o))),
    x.parN ? h('div', { class: 'chip blue', style: { marginTop: '8px' } }, `${x.parN}에서 임대 중 (2025/26·2026 여름 이적시장 반영)`) : null,
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' } }, h('label', { class: 'lbl' }, '등번호'), h('input', { type: 'number', min: 1, max: 99, value: d.rnum || DEFNUM[x.pos] || 9, style: { width: '80px' }, oninput: e => { d.rnum = Math.max(1, Math.min(99, +e.target.value || 1)); d.rnumSet = 1; } })),
    h('p', { class: 'mute', style: { fontSize: '12px', margin: '8px 0 0' } }, `나이는 실제 생년월일 기준 (${WC().stageInfo(x.age)[0]}). 구단은 최신 이적시장 반영. 아래에서 다른 구단을 고르면 그 구단에서 시작하고, 세계 안의 원래 ${x.n}은(는) 내 선수로 대체됩니다.`)) : h('div', { class: 'mute' }, '왼쪽 목록에서 선수를 고르세요.'));
  fill();
  const posSel = h('select', { onchange: e => { d.rpos = e.target.value; fill(); } }, h('option', { value: '' }, '전체 포지션'), ...C.POS.map(p => { const o = h('option', { value: p }, `${p} · ${C.POSKO[p]}`); if (d.rpos === p) o.selected = true; return o; }));
  const qIn = h('input', { type: 'search', placeholder: '선수 이름 또는 구단 (영문)', value: d.rq, oninput: e => { d.rq = e.target.value; clearTimeout(d.t); d.t = setTimeout(fill, 150); } });
  const FC = F(), by = d.rby || 'name';
  const lgSel = h('select', { onchange: e => { d.rlg = e.target.value; d.rcl = null; U.stay(); } }, h('option', { value: '' }, '리그 선택'), ...FC.leagues.map(l => { const o = h('option', { value: l.id }, `${C.natName(l.nation)} · ${l.name}`); if (l.id === d.rlg) o.selected = true; return o; }));
  const cm = U._wcCmap || (U._wcCmap = Object.fromEntries(FC.clubs.map(c => [c[0], c])));
  const L = FC.leagues.find(l => l.id === d.rlg);
  const clSel = h('select', { disabled: L ? null : true, onchange: e => { d.rcl = e.target.value || null; fill(); } }, h('option', { value: '' }, '구단 선택'), ...((L && L.clubs) || []).map(id => { const c = cm[id]; const o = h('option', { value: id }, c ? c[1] : id); if (id === d.rcl) o.selected = true; return o; }));
  const tog = seg([['name', '이름 검색'], ['club', '구단 명단에서 고르기']], by, k => { d.rby = k; U.stay(); });
  const ctrl = by === 'club' ? h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,130px)', gap: '8px' } }, lgSel, clSel, posSel)
    : h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,170px)', gap: '8px' } }, qIn, posSel);
  return h('div', { class: 'realgrid' }, h('section', null, tog, ctrl, list), h('section', null, info));
}
function ageSec(d) {
  const lab = h('b', { class: 'num', style: { fontSize: '22px' } }, d.age + '세');
  const info = h('div', { class: 'wcstage' });
  const draw = () => { const [n, t] = WC().stageInfo(d.age); lab.textContent = d.age + '세'; info.replaceChildren(h('span', { class: 'chip gold' }, n), h('span', { class: 'mute', style: { fontSize: '12.5px' } }, t)); };
  draw();
  const marks = h('div', { class: 'wcmarks' }, ...[[14, 'U-15'], [16, 'U-18'], [18, '리저브'], [21, '프로']].map(([a, l]) => h('span', { style: { left: ((a - 14) / 20 * 100) + '%' } }, l)));
  return h('section', { class: 'wcsec' }, h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' } }, h('h3', { style: { margin: 0 } }, '시작 나이'), lab),
    h('input', { type: 'range', min: 14, max: 34, value: d.age, style: { padding: 0 }, oninput: e => { d.age = +e.target.value; draw(); if (U._wcStartRedraw) U._wcStartRedraw(); } }), marks, info,
    h('p', { class: 'mute', style: { margin: 0, fontSize: '12px' } }, '17세 이상으로 시작하면 16세부터 그 나이까지의 성장을 다른 선수들과 같은 방식으로 미리 겪은 상태가 됩니다 (매번 다르게 나옵니다).'));
}
// v56: 시작 역할 (나이·구단에 맞춰 능력치를 맞춘다)
function startSec(d) {
  const box = h('div', { class: 'wcstart' }), note = h('p', { class: 'mute', style: { margin: 0, fontSize: '12px' } });
  const ok = k => d.age <= 15 ? ['auto', 'ptop', 'pnorm'].includes(k) : d.age >= 24 ? !['ptop', 'pnorm'].includes(k) : true;
  const draw = () => { if (!ok(d.start)) d.start = 'auto';
    box.replaceChildren(...WC().STARTS.map(([k, n, t]) => h('button', { class: (d.start === k ? 'on' : '') + (ok(k) ? '' : ' off'), disabled: !ok(k), onclick: () => { d.start = k; draw(); } }, h('b', null, n), h('span', null, t))));
    note.textContent = d.start === 'auto' ? '나이만큼 미리 성장한 결과 그대로 시작합니다 (매번 다르게 나옵니다).' : `고른 구단의 같은 포지션 선수 순번에 맞춰 시작 능력치를 정합니다.${d.age <= 15 ? ' 14~15세는 유망주로만 시작할 수 있습니다.' : d.age >= 24 ? ' 24세 이상은 유망주로 시작할 수 없습니다.' : ''}`; };
  draw();
  const el = h('section', { class: 'wcsec' }, h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' } }, h('h3', { style: { margin: 0 } }, '시작 역할'), h('span', { class: 'mute', style: { fontSize: '12px' } }, '나이 · 구단 · 역할')), box, note);
  el._redraw = draw; U._wcStartRedraw = draw; return el;
}
function lgOfClub(id) { const L = F().leagues.find(l => l.clubs.includes(id)); return L ? L.id : null; }
function clubSec(d) {
  const FC = F(), cmap = U._wcCmap || (U._wcCmap = Object.fromEntries(FC.clubs.map(c => [c[0], c])));
  const lgs = FC.leagues.slice().sort((a, b) => (a.tier - b.tier) || 0);
  const sel = h('select', { onchange: e => { d.lg = e.target.value; d.cq = ''; U.stay(); } }, ...FC.leagues.map(l => { const o = h('option', { value: l.id }, `${C.natName(l.nation)} · ${l.name}`); if (l.id === d.lg) o.selected = true; return o; }));
  const grid = h('div', { class: 'wcclubs' });
  const q = d.cq.trim().toLowerCase();
  const ids = q ? FC.clubs.filter(c => FC.leagues.some(l => l.clubs.includes(c[0])) && (String(c[1]).toLowerCase().includes(q) || String(c[6] || '').toLowerCase().includes(q))).map(c => c[0]).slice(0, 40) : ((FC.leagues.find(l => l.id === d.lg) || {}).clubs || []);
  for (const id of ids) { const c = cmap[id]; if (!c) continue; const co = { id, name: c[1], short: c[2], c1: c[3], c2: c[4] };
    grid.append(h('button', { class: d.club === id ? 'on' : '', onclick: () => { d.club = id; U.stay(); } }, crest(co, 26), h('span', null, c[1]))); }
  const cur = d.club && cmap[d.club];
  return h('section', { class: 'wcsec' }, h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' } }, h('h3', { style: { margin: 0 } }, '시작 구단'), cur ? h('span', { class: 'chip good' }, `선택: ${cur[1]}`) : h('span', { class: 'mute', style: { fontSize: '12px' } }, '아무 구단이나 고를 수 있습니다')),
    h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,220px)', gap: '8px' } }, sel, h('input', { type: 'search', placeholder: '구단 검색', value: d.cq, onchange: e => { d.cq = e.target.value; U.stay(); }, onkeydown: e => { if (e.key === 'Enter') { d.cq = e.target.value; U.stay(); } } })),
    grid, h('p', { class: 'mute', style: { margin: 0, fontSize: '12px' } }, '팀 수준보다 많이 처지면 유스·2군이나 벤치에서 시작합니다. 강팀일수록 1군까지 가는 길이 좁습니다.'));
}
function perSec(d) {
  const box = h('div', { class: 'wcper' });
  const draw = () => { box.replaceChildren(...Object.entries(WC().PER).filter(([, v]) => v[2]).map(([k, [n, t]]) => h('button', { class: d.per.includes(k) ? 'on' : '', onclick: () => { if (d.per.includes(k)) d.per = d.per.filter(x => x !== k); else if (d.per.length < 2) d.per.push(k); else { d.per.shift(); d.per.push(k); } draw(); } }, h('b', null, n), h('span', null, t)))); };
  draw();
  return h('section', { class: 'wcsec' }, h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' } }, h('h3', { style: { margin: 0 } }, '성격 (두 가지)'), h('span', { class: 'mute', style: { fontSize: '12px' } }, '대화·선택·커리어 흐름에 따라 새 성격이 붙거나 옅어집니다')), box);
}
function runSec(d) {
  return h('section', { class: 'wcsec' }, h('h3', { style: { margin: 0 } }, '진행 방식'),
    h('div', { class: 'wcrun' }, h('span', { class: 'lbl' }, '자동 정지 (대화·사건)'), seg(PAUSEL, d.pause, k => { d.pause = k; }), h('span', { class: 'lbl' }, '경기 중계'), seg(WATCHL, d.watch, k => { d.watch = k; })),
    h('p', { class: 'mute', style: { margin: 0, fontSize: '12px' } }, '경기 중 내 선수에게 직접 지시하는 기능은 없습니다. 중계는 시계·이벤트·실시간 통계·내 평점을 보여 주며, 진행 중에도 언제든 바꿀 수 있습니다.'));
}

// ================= 홈 =================
const DOTS = { S: ['선발', 'S'], B: ['교체 출전', 'B'], U: ['벤치 (미출전)', 'U'], X: ['명단 제외', 'X'], I: ['부상', 'I'] };
function selDots(sel) { return h('div', { class: 'wcdots' }, ...sel.slice(-10).map(x => h('i', { class: 'd' + x, title: DOTS[x][0] }, DOTS[x][1]))); }
function sixBars(p) {
  return h('div', { class: 'wcsix' }, ...WC().six(p).map(([k, l, v]) => h('div', null, h('span', { class: 'lbl' }, l), h('div', { class: 'bar' }, h('i', { style: { width: v + '%', background: U.barCol(v) } })), h('b', { class: 'num' }, v))));
}
function perChips(s) { const hd = s.p.hid || {}; return h('div', { class: 'chg' }, ...s.wc.per.map(k => h('span', { class: 'chip' + (WC().PER[k][2] ? '' : ' gold'), title: WC().PER[k][1] }, WC().PER[k][0])), (hd.inj || 1) >= 1.35 ? h('span', { class: 'chip red', title: '부상이 잦은 체질' }, '유리몸') : null, (hd.chronic || 0) >= 2 ? h('span', { class: 'chip red', title: '큰 부상을 여러 번 겪어 재발 위험이 높다' }, '고질적 부상') : null, s.wc.injDrop > 0 ? h('span', { class: 'chip', title: '부상 복귀 후 경기 감각 회복 중 (한 달에 1씩)' }, `감각 회복 중 −${s.wc.injDrop}`) : null); } // v81
// v78: 활약 평가 한 줄 — 이번 시즌 OVR 변화 · 팀 평균 대비 활약 · 시장이 보는 수준
function pfLine(s) {
  if (!C.PV || !s.ss) return null; const dv = C.PV.seasonDelta(s), sm = C.PV.summary(s);
  if (!dv && !sm) return null;
  return h('div', { class: 'wcpf' }, dv ? h('span', { class: 'chip ' + (dv > 0 ? 'good' : 'bad') }, `이번 시즌 OVR ${dv > 0 ? '+' : ''}${dv}`) : null,
    sm ? h('span', { class: 'chip ' + (sm.rel >= .08 ? 'good' : sm.rel <= -.12 ? 'bad' : '') }, `${sm.tag} (팀 평균 대비 ${sm.rel >= 0 ? '+' : ''}${sm.rel.toFixed(2)})`) : null,
    sm && sm.conf > .2 ? h('span', { class: 'mute', title: '몸값·이적 제의·팀 내 역할에 쓰이는 수준 (OVR 척도)' }, `시장 평가 ${sm.v.toFixed(0)} · 활약 수준 ${sm.lv.toFixed(0)}`) : null,
    h('span', { class: 'mute', style: { fontSize: '11px' } }, 'OVR은 매달 1일 활약으로 조정'));
}
function wcCard() {
  const s = S(), p = s.p, c = s.w.clubs[s.car.club], o = C.ovrOf(p), e = C.effOvr(p), M = s.wc.rel.mgr;
  const stage = WC().stageOf(p.age, s.car.status), role = s.ss && s.ss.role;
  const card = h('div', { class: 'panel card wccard', style: c ? U.tintStyle(c, .35) : null }, c ? U.watermark(c, 150, 'wm-card') : null,
    h('div', { class: 'wcid' + (U.avatar ? ' hasav' : '') },
      h('div', { class: 'ovr ' + (o >= 85 ? 'g4' : o >= 75 ? 'g3' : o >= 65 ? 'g2' : 'g1'), id: 'ovrTile' }, h('div', { class: 'l' }, 'OVR'), h('div', { class: 'v', id: 'ovrVal' }, o), e !== o ? h('div', { class: 'l', style: { fontSize: '10px', color: e < o ? '#ffb0b2' : '#a8f0c6' } }, `컨디션 ${e > o ? '+' : ''}${e - o}`) : null),
      h('div', { style: { minWidth: 0 } },
        h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } }, flag(p.nat, 18), h('span', { class: 'chip', style: { background: '#7a1d3a', color: '#ffd5e0' } }, `#${p.num} ${p.pos}`), h('span', { class: 'chip blue' }, stage), role ? U.ROLECHIP(role) : null),
        h('div', { class: 'wcname lnk' + (p.name.length > 20 ? ' xl' : p.name.length > 13 ? ' l' : ''), title: '내 선수 프로필', onclick: () => { U.openMe(); } }, p.name), h('div', { class: 'mute wcsubl', style: { fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px 6px', flexWrap: 'wrap' } }, c ? h('span', { class: 'cc lnk', style: { whiteSpace: 'nowrap' }, onclick: () => U.openClub(c.id) }, crest(c, 18), c.name) : '무소속', h('span', { style: { whiteSpace: 'nowrap' } }, `${p.age}세 · ${C.fmtEUR(s.value || 0)}`))), U.avatar ? U.avatar(64, { edit: true, cls: 'wcav' }) : null),
    pfLine(s),
    +U.wOpt('card', 'six') ? sixBars(p) : null,
    +U.wOpt('card', 'per') ? perChips(s) : null,
    !+U.wOpt('card', 'mgr') ? null : h('div', { class: 'wcmgr' }, h('span', { class: 'lbl' }, '감독'), M ? h('span', null, h('b', { class: 'lnk', onclick: () => U.openMgr && U.openMgr(M.n) }, M.n), M.ct || ((s.w.mgr || {})[s.car.club] || {}).ct ? h('span', { class: 'mute' }, ' (대행)') : null, ' · ', WC().mgrText(M.v)) : h('span', { class: 'mute' }, '-'), s.wc.sel.length ? selDots(s.wc.sel) : null));
  return card;
}
U.wcCard = wcCard;
function relMini() {
  const s = S(), R0 = s.wc.rel, fans = R0.fans[s.car.club] || 0;
  const mates = R0.mates.filter(m => m.c === s.car.club && !m.gone).slice(0, +U.wOpt('rel', 'm'));
  const rows = [
    ['팬', WC().fanText(fans)],
    s.ss && s.ss.nt ? ['대표팀', WC().ntText(R0.nt || 0)] : null
  ].filter(Boolean);
  return h('div', { class: 'panel' }, h('div', { class: 'ph', style: { padding: '12px 16px' } }, h('b', null, '관계'), h('button', { class: 'btn ghost sm', onclick: () => { U.st.wcpt = 'rel'; U.setTab('profile'); } }, '자세히')),
    h('div', { style: { display: 'grid', gap: '6px', padding: '4px 16px 14px' } },
      ...rows.map(([k, v]) => h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, k), h('span', null, v))),
      ...mates.map(m => h('div', { class: 'kvrow' }, h('span', { class: 'lnk', onclick: () => U.openPlayer && U.openPlayer(m.id) }, m.n), h('span', null, h('span', { class: 'chip', style: { fontSize: '10px' } }, WC().MATEK[m.k]), ' ', WC().mateText(m.k, m.v)))),
      !mates.length && +U.wOpt('rel', 'm') ? h('div', { class: 'mute', style: { fontSize: '12px' } }, '아직 가까운 동료가 없습니다. 대화와 선택으로 관계가 생깁니다.') : null));
}
function setPanel() {
  const s = S(), W = s.wc;
  return h('div', { class: 'panel' }, h('div', { class: 'ph', style: { padding: '12px 16px' } }, h('b', null, '진행 설정'), U.isBusy && U.isBusy() ? null : h('button', { class: 'btn ghost sm', onclick: () => U.confirmRetire() }, '은퇴')),
    h('div', { class: 'wcrun', style: { padding: '4px 16px 14px' } }, h('span', { class: 'lbl' }, '자동 정지'), seg(PAUSEL, W.pause, k => { W.pause = k; U.save(); }), h('span', { class: 'lbl' }, '경기 중계'), seg(WATCHL, W.watch, k => { W.watch = k; U.save(); })));
}
// 유스 리그 순위 + 내 유스 기록
function youthPanel(s) {
  const ss = s.ss; if (!ss || !ss.ylg) return null;
  const L = ss.ylg, w = s.w, rows = C.ylgTable(L), ym = ss.matches.filter(m => m.comp === 'youth' && m.played), t = C.totalAgg(ym);
  return h('div', { class: 'panel' }, h('div', { class: 'ph', style: { padding: '12px 16px' } }, h('b', null, L.name), h('span', { class: 'mute', style: { fontSize: '12px' } }, `${Math.min(L.r, L.sched.length)}/${L.sched.length}라운드`)),
    h('div', { class: 'wcmsum' }, ...[['출전', ym.length], ['골', t.goals], ['도움', t.assists], ['평균 평점', t.rated ? C.avgRating(t).toFixed(2) : '-'], ['팀 순위', (rows.findIndex(r => r.id === ss.club) + 1) + '위'], ['승점', (L.tab[ss.club] || {}).pts || 0]].map(([l, x]) => h('div', null, h('span', { class: 'lbl' }, l), h('b', null, x)))),
    h('div', { style: { padding: '0 16px 14px' } }, h('table', { class: 'ltable lc mini' }, h('thead', null, h('tr', null, ...['#', '팀', '경기', '승', '무', '패', '득실', '승점'].map(x => h('th', null, x)))),
      h('tbody', null, ...rows.map((r, i) => h('tr', { class: r.id === ss.club ? 'me' : '' }, h('td', null, i + 1), h('td', null, h('span', { class: 'cc lnk', onclick: () => U.openClub(r.id) }, crest(w.clubs[r.id] || null, 14), `${(w.clubs[r.id] || {}).name || r.id} ${L.u}`)), h('td', null, r.p), h('td', null, r.w), h('td', null, r.d), h('td', null, r.l), h('td', null, r.gf - r.ga > 0 ? '+' + (r.gf - r.ga) : r.gf - r.ga), h('td', null, h('b', null, r.pts))))))));
}
// 이적·승강으로 내 구단·리그가 바뀌면 팔로우 맨 앞으로 (리그 순위·그날 경기·뉴스가 내 리그부터)
function followSync(s, sv) {
  const w = s.w, my = s.car.club, lg = my && w.clubs[my] ? w.clubs[my].lg : null, key = my + '|' + lg;
  const H = s.wc || s; if (H.folK === key) return;
  const f = U.follow(s);
  // v83: 이적하면 예전 구단·리그(그 나라 컵 포함) 팔로우를 자동으로 푼다 — 내가 따로 다시 누르면 남는다
  if (H.folK && my) { const [pc, pl] = H.folK.split('|'); if (pc && pc !== 'null' && pc !== 'undefined' && pc !== my) f.club = f.club.filter(x => x !== pc); if (pl && pl !== 'null' && pl !== 'undefined' && pl !== lg) f.lg = f.lg.filter(x => x !== pl); }
  if (my) f.club = [my].concat(f.club.filter(x => x !== my));
  if (lg) f.lg = [lg].concat(f.lg.filter(x => x !== lg));
  if (s.p.nat && !f.nat.includes(s.p.nat)) f.nat.unshift(s.p.nat);
  H.folK = key; sv.lg = lg || sv.lg;
}
U.followSync = followSync;
// ================= v76: 커리어 홈 위젯 =================
// 끌어서 옮기던 상자 배치 대신, 톱니바퀴(위젯 설정)에서 켜고 끄고·순서·칸·세부 옵션을 고른다. 이 브라우저에 기억
const WKEY = 'rtl-widgets';
// v79: 위젯 v2 — 한 줄 순서 + 열 개수(PC·휴대폰 따로 1~4) + 위젯마다 크기(아이콘·보통·넓게·전체). 아이콘 크기는 정사각 타일로 누르면 그 화면으로
const WDEF = [ // [열쇠, 이름, 기본 크기, 기본 켜짐, 설명, 옵션, 끌 수 없음]
  ['card', '내 선수 카드', 'm', 1, 'OVR·포지션·역할·능력치·성격·감독', [['six', '능력치 막대', [[1, '보이기'], [0, '숨기기']]], ['per', '성격 칩', [[1, '보이기'], [0, '숨기기']]], ['mgr', '감독 줄', [[1, '보이기'], [0, '숨기기']]]]],
  ['act', '진행', 'f', 1, '시즌 진행·이적 결정 (끌 수 없음)', null, 1],
  ['cer', '대회 배너', 'f', 1, '시상식·대회 소식 배너', null],
  ['hero', '대회 현황', 'l', 1, '진행 중인 국제 대회', null],
  ['brief', '경기 전 브리핑', 'm', 1, '다음 경기 상대·전력 비교', null],
  ['mine', '이번 시즌 내 경기', 'l', 1, '출전 기록 · 평점 (평점을 누르면 이유)', [['n', '경기 수', [[5, '5'], [8, '8'], [12, '12'], [20, '20']], 8], ['sum', '요약 칸', [[1, '보이기'], [0, '숨기기']]]]],
  ['agent', '에이전트', 's', 1, '에이전트 탭 바로가기', null],
  ['inj', '부상', 's', 1, '부상 상태 · 부상 탭 바로가기', null],
  ['bxi', '베스트 XI', 's', 1, '내 구단 베스트 11 바로가기', null],
  ['table', '현재 순위', 's', 1, '리그 순위 바로가기', null],
  ['clubd', '팀 데이터', 's', 1, '내 구단 팀 데이터 바로가기', null],
  ['fin', '재무', 's', 0, '재산 · 재무 탭 바로가기', null],
  ['cards', '카드', 's', 0, '카드 컬렉션 바로가기', null],
  ['txc', '이적센터', 's', 0, '이적 제의·협상 바로가기', null],
  ['sched', '일정', 's', 0, '경기 일정 바로가기', null],
  ['next', '다음 경기', 'm', 0, '다음 일정 · 남은 날짜', [['n', '보여 줄 경기', [[1, '1경기'], [3, '3경기'], [5, '5경기']], 3]]],
  ['form', '최근 폼', 'm', 0, '최근 경기 평점 막대', [['n', '경기 수', [[5, '5'], [10, '10'], [15, '15']], 10], ['cmp', '대회', [['all', '전체'], ['lg', '리그만']]]]],
  ['stats', '시즌 기록 요약', 'm', 0, '이번 시즌 출전·골·도움·평점·출전 시간', [['cmp', '대회', [['all', '전체'], ['lg', '리그만']]], ['per90', '90분당 기록', [[0, '숨기기'], [1, '보이기']]]]],
  ['league', '리그 순위표', 'm', 1, '팔로우 리그 순위표', [['rows', '표시 팀 수', [[5, '5'], [8, '8'], [12, '12'], [20, '전체']], 8]]],
  ['news', '최신 뉴스', 'm', 1, '내 구단·리그 소식 먼저', [['n', '개수', [[3, '3'], [6, '6'], [10, '10']], 6]]],
  ['tx', '이적시장', 'l', 1, '이적시장 기간에만 보임', null],
  ['rel', '관계', 'm', 1, '팬·대표팀·가까운 동료', [['m', '동료 수', [[0, '없음'], [2, '2명'], [4, '4명'], [6, '6명']], 4]]],
  ['story', '스토리', 'm', 1, '라이벌·대표팀·명장면', null],
  ['life', '생활', 'm', 1, '재산·지원 인력·생활 단계', null],
  ['day', '오늘의 경기', 'l', 1, '그날 열리는 경기', null],
  ['youth', '유스 리그', 'm', 1, '유스 시절 리그 순위·기록', null],
  ['follow', '팔로우', 'm', 1, '관심 구단·리그·국가', null],
  ['set', '진행 설정', 'm', 1, '자동 정지·경기 중계 방식', null]
];
// v83: 관전 모드 홈 위젯 (따로 저장)
const WKEYW = 'rtl-widgets-w';
const WDEFW = [
  ['act', '관전 진행', 'f', 1, '날짜 · 이번 주 · 다음 경기일 (끌 수 없음)', null, 1],
  ['cer', '시상식', 'f', 1, '시상식 배너', null], ['hero', '대회 현황', 'l', 1, '진행 중인 국제 대회', null],
  ['day', '오늘의 경기', 'l', 1, '그날 열리는 경기', null], ['prog', '시즌 진행', 'm', 1, '리그별 진행 상황', null],
  ['tx', '이적시장', 'l', 1, '이적시장 기간에만 보임', null], ['news', '최신 뉴스', 'm', 1, '팔로우한 소식 먼저', [['n', '개수', [[3, '3'], [6, '6'], [10, '10']], 6]]],
  ['league', '리그 순위표', 'm', 1, '팔로우 리그 순위표', [['rows', '표시 팀 수', [[5, '5'], [8, '8'], [12, '12'], [20, '전체']], 8]]],
  ['last', '지난 시즌', 'm', 1, '지난 시즌 우승·수상', null], ['follow', '팔로우', 'm', 1, '관심 구단·리그·국가', null], ['fav', '명장면', 'm', 0, '저장한 명장면', null],
  ['card', '내 선수', 's', 1, '은퇴한 내 선수 프로필 바로가기', null], ['mine', '내 경기', 's', 1, '내 경기 기록 바로가기', null], ['cards', '카드', 's', 1, '카드 컬렉션 바로가기', null], ['retcer', '은퇴식', 's', 1, '은퇴식 다시 보기', null],
  ['sched', '일정', 's', 0, '경기 일정 바로가기', null], ['table', '대회', 's', 0, '대회 화면 바로가기', null]
];
const WDC = Object.fromEntries(WDEF.map(x => [x[0], x])), WDW = Object.fromEntries(WDEFW.map(x => [x[0], x]));
let WD = WDC, WDL = WDEF, WK = WKEY, WMODE = 'c';
const SZ = [['s', '아이콘'], ['m', '보통'], ['l', '넓게'], ['f', '전체']];
const NOTILE = new Set(['act', 'cer', 'hero', 'day', 'youth', 'set', 'follow']); // 아이콘으로 줄일 수 없는 위젯
// v79.6: 위젯 v4 — 모듈 격자. 화면 가로 폭으로 휴대폰 4칸 · 태블릿 6칸 · PC 8칸, 한 칸은 정사각형 모듈.
//  위젯마다 정해진 크기(가로×세로 모듈) 중에서만 고른다 — 자유롭게 늘리면 배치가 깨져서
const WG = { m: { cols: 4, gap: 10 }, t: { cols: 8, gap: 12 }, d: { cols: 8, gap: 14 } }; // v83: 태블릿도 8칸 — 기본 4×4 위젯이 한 줄에 두 개
const FULLW = new Set(['act', 'cer', 'hero', 'day']); // 넓은 위젯: 기본은 전체 폭, 격자 안에서 다른 위젯처럼 옮길 수 있다
const TILEP = [[1, 1], [2, 1], [2, 2]];
const WPRE = { card: [[2, 3], [3, 4], [4, 5], [4, 4]], brief: [[3, 4], [4, 3], [4, 4], [5, 4]], mine: [[4, 4], [4, 6], [5, 5], [6, 5], [8, 5]], next: [[2, 2], [3, 2], [4, 2], [4, 4]], form: [[3, 2], [4, 2], [4, 4]], stats: [[2, 2], [4, 2], [4, 4]],
  league: [[3, 5], [4, 5], [4, 6], [4, 7], [4, 4]], news: [[3, 4], [3, 5], [4, 4], [4, 5], [5, 4], [8, 4]], tx: [[4, 4], [4, 5], [6, 4], [8, 4]], rel: [[3, 3], [4, 3], [4, 4]], story: [[3, 3], [4, 3], [4, 4]], life: [[3, 3], [4, 3], [4, 4]],
  youth: [[3, 3], [4, 3], [4, 4]], prog: [[3, 3], [4, 3], [4, 4], [4, 5]], last: [[3, 3], [4, 3], [4, 4], [4, 5]], fav: [[3, 3], [4, 3], [4, 4]], follow: [[3, 3], [4, 3], [4, 4]], set: [[3, 3], [4, 3], [4, 4]],
  act: [[4, 6], [5, 6], [6, 6], [8, 6], [4, 4]], cer: [[4, 2], [6, 2], [8, 2], [4, 4]], hero: [[4, 4], [5, 4], [6, 4], [8, 4]], day: [[4, 6], [5, 6], [6, 6], [8, 6], [4, 4]] };
const WDEF4 = { // 기본 크기 [휴대폰, 태블릿, PC]
  card: [[4, 5], [3, 4], [3, 4]], brief: [[4, 4], [3, 4], [5, 4]], mine: [[4, 6], [6, 5], [5, 5]], league: [[4, 6], [3, 5], [3, 5]], news: [[4, 5], [3, 5], [5, 4]], tx: [[4, 5], [6, 4], [4, 4]],
  next: [[2, 2], [2, 2], [2, 2]], form: [[4, 2], [4, 2], [4, 2]], stats: [[2, 2], [2, 2], [2, 2]], rel: [[4, 4], [3, 3], [4, 3]], story: [[4, 4], [3, 3], [4, 3]], life: [[4, 4], [3, 3], [4, 3]],
  youth: [[4, 4], [3, 3], [4, 3]], prog: [[4, 4], [4, 4], [4, 4]], last: [[4, 4], [4, 4], [4, 4]], fav: [[4, 4], [4, 4], [4, 4]], follow: [[4, 4], [3, 3], [4, 3]], set: [[4, 4], [3, 3], [4, 3]],
  act: [[4, 6], [6, 6], [5, 6]], cer: [[4, 2], [6, 2], [8, 2]], hero: [[4, 4], [6, 4], [8, 4]], day: [[4, 6], [6, 6], [8, 6]] };
const wDev = () => { const x = G.innerWidth || 1200; return x <= 700 ? 'm' : x <= 1100 ? 't' : 'd'; };
const DI = { m: 0, t: 1, d: 2 };
const presetsOf = (k, dev) => { const P = (isShort(k) ? TILEP : WPRE[k] || TILEP).map(([w, hh]) => [Math.min(w, WG[dev].cols), hh]); const seen = new Set(); return P.filter(x => { const q = x.join('x'); if (seen.has(q)) return false; seen.add(q); return true; }); };
const wLoad = () => { let o = null; try { o = JSON.parse(localStorage.getItem(WK) || 'null'); } catch (e) { }
  if (o && o.v === 1) o = { v: 2, order: ['act'].concat(o.L.filter(k => k !== 'act'), o.R), size: {}, off: o.off || {}, opt: o.opt || {} };
  if (o && (o.v === 2 || o.v === 3)) o = { v: 4, order: o.order || [], off: o.off || {}, opt: o.opt || {}, g: { m: {}, t: {}, d: {} } }; // 예전 순서·켜고 끄기·옵션은 그대로, 크기는 새 기본값
  if (o && o.v === 5) { o.v = 6; const top = ['card', 'act', 'form'].filter(k => o.order.includes(k)); o.order = top.concat(o.order.filter(k => !top.includes(k))); if (o.off) delete o.off.form; } // v81.1: 기본 구성 프로필 → 경기 진행 → 최근 폼 (휴대폰 포함, 고정은 아님)
  if (o && o.v === 4) { o.v = 5; const a = o.order.indexOf('act'), c = o.order.indexOf('card'); if (a >= 0 && c > a) { o.order.splice(c, 1); o.order.splice(a, 0, 'card'); } } // v79.7: 넓은 위젯도 격자 안으로, 기본 순서는 프로필 → 진행
  if (o && o.v === 5) { o.v = 6; const top = ['card', 'act', 'form'].filter(k => o.order.includes(k)); o.order = top.concat(o.order.filter(k => !top.includes(k))); if (o.off) delete o.off.form; }
  if (o && o.v === 6) { o.v = 7; o.g = Object.assign({}, o.g, { t: {}, d: {} }); } // v83: 태블릿·PC 크기는 새 기본값(4×4)으로
  o = o && o.v === 7 ? o : { v: 7, order: WMODE === 'w' ? ['act', 'day'] : ['card', 'act', 'form'], off: {}, opt: {}, g: { m: {}, t: {}, d: {} } };
  o.order = o.order.filter(k => WD[k]); const placed = new Set(o.order);
  for (const d of WDL) if (!placed.has(d[0])) { o.order.push(d[0]); if (!d[3] && !(d[0] in o.off)) o.off[d[0]] = 1; }
  o.g = Object.assign({ m: {}, t: {}, d: {} }, o.g || {}); delete o.off.act; return o; };
let WS = wLoad();
const wSave = () => { try { localStorage.setItem(WK, JSON.stringify(WS)); } catch (e) { } };
let WSC = WS, WSW = null;
// 지금 화면(커리어·관전)에 맞는 위젯 묶음으로 바꾼다
const wUse = m => { if (m === WMODE) return; if (WMODE === 'c') WSC = WS; else WSW = WS; WMODE = m;
  if (m === 'w') { WD = WDW; WDL = WDEFW; WK = WKEYW; WS = WSW || (WSW = wLoad()); } else { WD = WDC; WDL = WDEF; WK = WKEY; WS = WSC; } };
// 세로 0 = '맞춤': 내용 높이를 모듈 단위로 올림 (가로는 고른 칸 수 그대로) — 빈칸·잘림 없이
const autoH = k => !isShort(k) && !!WPRE[k];
const wSz = (k, dev) => { const P = presetsOf(k, dev), v = WS.g[dev] && WS.g[dev][k];
  if (v && (P.some(x => x[0] === v[0] && x[1] === v[1]) || (v[1] === 0 && autoH(k) && P.some(x => x[0] === v[0])))) return v.slice();
  if (isShort(k)) return [1, 1];
  if (dev !== 'm' && WDEF4[k] && P.some(x => x[0] === 4 && x[1] === 4)) return [Math.min(4, WG[dev].cols), 4]; // v83: 태블릿·PC 기본은 모두 4×4 (한 줄에 두 개)
  const D = WDEF4[k]; if (D) { const d0 = [Math.min(D[DI[dev]][0], WG[dev].cols), autoH(k) ? 0 : D[DI[dev]][1]]; return d0; } return [1, 1]; };
const wSize = k => { const [gw, gh] = wSz(k, wDev()); return gh && gw * gh <= 4 && gh <= 2 ? 's' : 'm'; };
U.wOpt = (k, o, d) => { const v = (WS.opt[k] || {})[o]; if (v != null) return v; const def = (WD[k][5] || []).find(x => x[0] === o); return def ? (def[3] != null ? def[3] : def[2][0][0]) : d; };
U.widgetsReset = () => { WS = { v: 7, order: ['card', 'act', 'form'], off: {}, opt: {}, g: { m: {}, t: {}, d: {} } }; wSave(); WS = wLoad(); };
// 새 위젯들
function nextW(s) {
  const ss = s.ss; if (!ss) return null; const today = s.w.cal ? s.w.cal.d : 0, n = +U.wOpt('next', 'n');
  const L = (C.userFixtures ? C.userFixtures(s) : []).filter(f => !f.done && f.d >= today).slice(0, n);
  return h('div', { class: 'panel wgt' }, h('div', { class: 'ph' }, h('b', null, '다음 경기')),
    L.length ? h('div', { class: 'wgl' }, ...L.map(f => { const oc = f.nat ? null : s.w.clubs[f.opp], dd = f.d - today;
      return h('div', { class: 'wgrow' }, h('span', { class: 'mute' }, C.fmtDate(f.d)), h('span', { class: 'o' }, f.nat ? U.natCrest(f.opp, 16) : crest(oc || null, 16), h('b', null, f.nat ? C.natName(f.opp) : (oc && (oc.short || oc.name)) || ''), h('small', { class: 'mute' }, f.nat ? ' A매치' : f.home ? ' 홈' : f.home === false ? ' 원정' : ' 중립')), h('span', { class: 'chip' }, dd <= 0 ? '오늘' : `D-${dd}`)); }))
      : h('div', { class: 'wgempty mute' }, '남은 경기가 없습니다.'));
}
const wMs = (s, k) => { const ss = s.ss; if (!ss) return []; const lg = U.wOpt(k, 'cmp') === 'lg'; return ss.matches.filter(m => m.played && m.comp !== 'youth' && m.comp !== 'ntY' && (!lg || m.comp === 'league')); };
function formW(s) {
  const n = +U.wOpt('form', 'n'), L = wMs(s, 'form').filter(m => m.rating).slice(-n);
  const bar = m => { const r = m.rating, ht = Math.max(8, Math.min(100, (r - 4.5) / 5 * 100)); return h('div', { class: 'wgfb', title: `${C.fmtDate(m.d)} ${m.oppName || ''} ${r.toFixed(1)}` }, h('small', null, r.toFixed(1)), h('i', { class: r >= 8 ? 'r8' : r >= 7 ? 'r7' : r >= 6 ? 'r6' : 'r5', style: { height: ht + '%' } })); };
  const avg = L.length ? (L.reduce((a, m) => a + m.rating, 0) / L.length).toFixed(2) : '-';
  return h('div', { class: 'panel wgt' }, h('div', { class: 'ph' }, h('b', null, '최근 폼'), h('span', { class: 'mute', style: { fontSize: '12px' } }, `최근 ${L.length}경기 평균 ${avg}`)),
    L.length ? h('div', { class: 'wgform' }, ...L.map(bar)) : h('div', { class: 'wgempty mute' }, '평점이 있는 경기가 아직 없습니다.'));
}
function statsW(s) {
  const L = wMs(s, 'stats'), t = C.totalAgg(L), min = L.reduce((a, m) => a + ((m.st && m.st.min) || m.min || 0), 0), p9 = +U.wOpt('stats', 'per90') && min >= 90;
  const cells = [['출전', L.length], ['골', t.goals], ['도움', t.assists], ['평균 평점', t.rated ? C.avgRating(t).toFixed(2) : '-'], ['출전 시간', min + "'"]];
  if (p9) cells.push(['90분당 골', (t.goals / min * 90).toFixed(2)], ['90분당 공격포인트', ((t.goals + t.assists) / min * 90).toFixed(2)]);
  return h('div', { class: 'panel wgt' }, h('div', { class: 'ph' }, h('b', null, '시즌 기록 요약'), h('span', { class: 'mute', style: { fontSize: '12px' } }, U.wOpt('stats', 'cmp') === 'lg' ? '리그' : '전체 대회')),
    h('div', { class: 'wcmsum' }, ...cells.map(([l, x]) => h('div', null, h('span', { class: 'mute' }, l), h('b', null, x)))));
}
// v79: 아이콘 타일 — 정사각, 아이콘·이름·한 줄 값, 누르면 그 화면으로
const SHORT = new Set(['agent', 'inj', 'bxi', 'table', 'clubd', 'fin', 'cards', 'txc', 'sched', 'retcer']);
function isShort(k) { return SHORT.has(k) || (WMODE === 'w' && (k === 'card' || k === 'mine')); } // 관전 모드의 내 선수·내 경기는 바로가기 타일
function tileDef(s, k) {
  const w = s.w, c = w.clubs[s.car.club] || {}, ss = s.ss, prof = t => () => { U.st.wcpt = t; U.setTab('profile'); };
  const lgPos = () => { try { const sh = U.lgShow && c.lg ? U.lgShow(s, c.lg) : null, L = sh && sh.L, i = L ? L.t.findIndex(r => r[0] === c.id) : -1; return i >= 0 ? `${i + 1}위 · ${L.t[i][7]}점${sh.prev ? ' (지난 시즌)' : ''}` : '-'; } catch (e) { return '-'; } };
  const nextF = () => { const f = (C.userFixtures ? C.userFixtures(s) : []).find(x => !x.done && x.d >= (w.cal ? w.cal.d : 0)); if (!f) return '없음'; const oc = f.nat ? null : w.clubs[f.opp]; return `${f.nat ? C.natName(f.opp) : (oc && (oc.short || oc.name)) || ''} · ${f.d - w.cal.d}일 뒤`; };
  const pl = () => ss ? ss.matches.filter(m => m.played && !['youth', 'ntY'].includes(m.comp)) : [];
  const T = {
    card: ['user', '내 선수', () => `OVR ${C.ovrOf(s.p)} · ${s.p.pos}`, prof('pf')],
    brief: ['shield', '경기 전 브리핑', nextF, () => U.setTab('sched')],
    mine: ['play', '내 경기', () => `${pl().length}경기`, () => U.setTab('mx')],
    agent: ['user', '에이전트', () => (C.WC.agOf && C.WC.agOf(s) || {}).n || '없음', prof('agent')],
    inj: ['plus', '부상', () => ss && ss.inj > 0 ? `복귀까지 ${ss.inj}일` : '정상', prof('inj')],
    bxi: ['shield', '베스트 XI', () => c.short || c.name || '-', () => U.openClub(c.id)],
    table: ['cup', '현재 순위', lgPos, () => U.setTab('table')],
    clubd: ['chart', '팀 데이터', () => c.short || c.name || '-', () => { U.st.clubv = { tab: 'data' }; U.setTab('club'); }],
    fin: ['coin', '재무', () => C.fmtEUR(s.p.money || 0), prof('fin')],
    cards: ['award', '카드', () => `${C.cards ? C.cards(s).length : 0}장`, () => U.setTab('cards')],
    txc: ['swap', '이적센터', () => { const D = s.wc && s.wc.tx ? s.wc.tx.deals.filter(o => !o.done && !o.dead).length : 0; return D ? `진행 ${D}건` : '열기'; }, () => U.setTab('txc')],
    sched: ['cal', '일정', () => w.cal ? C.fmtDate(w.cal.d) : '-', () => U.setTab('sched')],
    retcer: ['award', '은퇴식', () => s.wcDone ? s.wcDone.name : '-', () => U.setTab('retcer')],
    next: ['cal', '다음 경기', nextF, () => U.setTab('sched')],
    form: ['chart', '최근 폼', () => { const L = pl().filter(m => m.rating).slice(-5); return L.length ? `평균 ${(L.reduce((a, m) => a + m.rating, 0) / L.length).toFixed(2)}` : '-'; }, prof('pf')],
    stats: ['list', '시즌 기록', () => { const t = C.totalAgg(pl()); return `${t.goals}골 ${t.assists}도움`; }, prof('pf')],
    league: ['cup', '리그 순위표', lgPos, () => U.setTab('table')],
    news: ['news', '뉴스', () => `${(w.news || []).filter(n => n.d === (w.cal ? w.cal.d : 0)).length}건 오늘`, () => U.setTab('news')],
    tx: ['swap', '이적시장', () => '진행 중', () => U.setTab('txm')],
    rel: ['user', '관계', () => s.wc && s.wc.rel && s.wc.rel.mgr && WC().mgrText ? WC().mgrText(s.wc.rel.mgr.v) : '-', prof('rel')],
    story: ['news', '스토리', () => '열기', prof('story')],
    life: ['coin', '생활', () => C.fmtEUR(s.p.money || 0), prof('fin')]
  };
  return T[k] || null;
}
function tileEl(s, k) { const d = tileDef(s, k); if (!d) return null; let v = ''; try { v = d[2](); } catch (e) { v = ''; }
  return h('button', { class: 'panel wgtile', onclick: d[3], title: WD[k] ? WD[k][4] : d[1] }, h('span', { class: 'wgti' }, U.ico ? U.ico(d[0], 22) : ''), h('b', { class: 'wgtn' }, d[1]), h('small', { class: 'wgtv mute' }, v)); }
// 칸 높이를 내용에 맞춰 (빈칸 없이 위로 채우는 벽돌 배치)
function masonry(grid) { if (typeof ResizeObserver === 'undefined') { grid.classList.add('nomas'); return; } const RH = 4;
  const ro = new ResizeObserver(es => { if (!grid.isConnected) { ro.disconnect(); return; } for (const e of es) { const el = e.target, it = el.parentNode; if (!it) continue; const hh = el.getBoundingClientRect().height; it.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((hh + 16) / RH)); } });
  for (const it of grid.children) if (it.firstChild) ro.observe(it.firstChild); }
// v79.5: 위젯 편집 — 설정 화면의 버튼은 홈의 편집 모드를 켠다
U.widgetSettings = function () { U.st.wgEdit = true; if (U.go) U.go('game'); U.setTab('career'); };
const segOfW = (cur, opts, on) => h('div', { class: 'seg' }, ...opts.map(([v, l]) => h('button', { class: String(cur) === String(v) ? 'on' : '', onclick: () => on(v) }, l)));
// 위젯 추가: 아직 홈에 없는 위젯 목록 → + 로 추가 (맨 위, '진행' 바로 아래)
U.widgetAdd = function () {
  overlay(close => {
    const body = h('div', { class: 'body wgadd' });
    const draw = () => { body.replaceChildren();
      const L = WS.order.filter(k => WS.off[k] && !WD[k][6]);
      if (!L.length) body.append(h('div', { class: 'empty' }, '모든 위젯이 홈에 있습니다.'));
      for (const k of L) { const d = WD[k];
        body.append(h('div', { class: 'wgar' }, h('span', { class: 'wgti' }, U.ico ? U.ico((tileDef(S(), k) || ['list'])[0], 20) : ''), h('div', null, h('b', null, d[1]), h('div', { class: 'mute' }, d[4])),
          h('button', { class: 'btn sm wgplus', 'aria-label': d[1] + ' 추가', onclick: () => { delete WS.off[k]; const i = WS.order.indexOf(k); WS.order.splice(i, 1); const at = WS.order.indexOf('act') + 1; WS.order.splice(at, 0, k); wSave(); toast(`${d[1]} 위젯을 추가했습니다.`); draw(); } }, '+'))); }
    };
    draw();
    return [h('div', { class: 'head' }, h('h2', null, '위젯 추가')), body, h('div', { class: 'foot', style: { padding: '0 18px 16px', textAlign: 'right' } }, h('button', { class: 'btn sm', onclick: () => close() }, '완료'))];
  }, { clickClose: true }).then(() => U.stay ? U.stay() : U.render());
};
// 위젯 하나의 세부 옵션 (경기 수 등)
U.widgetOpts = function (k) {
  const op = WD[k] && WD[k][5]; if (!op) return;
  overlay(close => { const body = h('div', { class: 'body wgset' });
    const draw = () => { body.replaceChildren(...op.map(([ok, ol, vals]) => h('div', { class: 'wgsoi' }, h('span', { class: 'mute' }, ol), segOfW(U.wOpt(k, ok), vals, vv => { (WS.opt[k] = WS.opt[k] || {})[ok] = vv; wSave(); draw(); })))); };
    draw(); return [h('div', { class: 'head' }, h('h2', null, `${WD[k][1]} 옵션`)), body, h('div', { style: { padding: '0 18px 16px', textAlign: 'right' } }, h('button', { class: 'btn sm', onclick: () => close() }, '완료'))]; }, { clickClose: true }).then(() => U.stay ? U.stay() : U.render());
};
// 크기 고르기: 그 위젯이 쓸 수 있는 모듈 크기만
U.widgetSize = function (k) {
  const dev = wDev(), P = presetsOf(k, dev), cur = wSz(k, dev), cols = WG[dev].cols;
  const W = [...new Set(P.map(x => x[0]))];
  overlay(close => { const btn = (w, hh) => h('button', { class: 'wgszb' + (w === cur[0] && hh === cur[1] ? ' on' : ''), onclick: () => { WS.g[dev][k] = [w, hh]; wSave(); close(); } },
      h('span', { class: 'wgszg' + (hh ? '' : ' auto'), style: { '--c': cols, '--w': w, '--h': hh || 3 } }, h('i')), h('b', null, hh ? `${w} × ${hh}` : `${w} × 맞춤`));
    return [h('div', { class: 'head' }, h('h2', null, `${WD[k][1]} 크기`), h('div', { class: 'mute', style: { fontSize: '12.5px' } }, `${({ m: '휴대폰', t: '태블릿', d: 'PC' })[dev]} · 가로 ${cols}칸 기준 (가로 × 세로). '맞춤'은 세로를 내용 길이에 맞춰 모듈 단위로 정합니다.`)),
      autoH(k) ? h('div', { class: 'body' }, h('div', { class: 'wgszt mute' }, '세로 맞춤'), h('div', { class: 'wgsizes' }, ...W.map(w => btn(w, 0)))) : null,
      h('div', { class: 'body' }, autoH(k) ? h('div', { class: 'wgszt mute' }, '고정 크기') : null, h('div', { class: 'wgsizes' }, ...P.map(([w, hh]) => btn(w, hh))))]; }, { clickClose: true }).then(() => U.stay ? U.stay() : U.render());
};
// 편집 모드: 위젯을 끌어서 옮기기 (마우스는 바로, 터치는 길게 눌러서). 화면 끝에서는 자동 스크롤
function wgEditable(grid, dev) {
  let D = null;
  const save = () => { WS.order = [...grid.children].map(x => x.dataset.k).filter(Boolean); for (const k of WS.order.slice()) { } const rest = WS.order.concat(); for (const k of Object.keys(WD)) if (!rest.includes(k)) WS.order.push(k); wSave(); };
  grid.addEventListener('touchmove', ev => { if (D && D.on && ev.cancelable) ev.preventDefault(); }, { passive: false });
  const place = (cx, cy) => { const el = document.elementFromPoint(cx, cy), t = el && el.closest ? el.closest('.wgi') : null;
    if (t && t !== D.it && t.parentNode === grid) { const q = t.getBoundingClientRect(), after = cy > q.top + q.height * .65 || (cy > q.top + q.height * .35 && cx > q.left + q.width / 2); grid.insertBefore(D.it, after ? t.nextSibling : t); } };
  const auto = () => { if (!D || !D.on) return; const y = D.ly, H = G.innerHeight; let v = 0; if (y > H - 80) v = Math.min(22, (y - (H - 80)) / 3 + 4); else if (y < 110) v = -Math.min(22, (110 - y) / 3 + 4); if (v) { G.scrollBy(0, v); place(D.lx, D.ly); } D.raf = requestAnimationFrame(auto); };
  const begin = () => { if (!D) return; D.on = true; D.lx = D.x0; D.ly = D.y0; const it = D.it, r = it.getBoundingClientRect(); const gh = it.cloneNode(true); gh.classList.add('wgghost'); Object.assign(gh.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 9999, pointerEvents: 'none', margin: 0 }); document.body.append(gh); D.gh = gh; D.dx = D.x0 - r.left; D.dy = D.y0 - r.top; it.classList.add('wgsrc'); D.raf = requestAnimationFrame(auto); if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) { /* */ } };
  const move = ev => { if (!D || ev.pointerId !== D.id) return; const dx = ev.clientX - D.x0, dy = ev.clientY - D.y0;
    if (!D.on) { if (D.touch) { if (Math.hypot(dx, dy) > 10) { clearTimeout(D.tm); D = null; } return; } if (Math.hypot(dx, dy) > 5) begin(); else return; }
    D.gh.style.left = (ev.clientX - D.dx) + 'px'; D.gh.style.top = (ev.clientY - D.dy) + 'px'; D.lx = ev.clientX; D.ly = ev.clientY; place(ev.clientX, ev.clientY); };
  const end = ev => { if (!D || ev.pointerId !== D.id) return; const d0 = D; D = null; clearTimeout(d0.tm); if (d0.raf) cancelAnimationFrame(d0.raf); if (d0.gh) d0.gh.remove(); d0.it.classList.remove('wgsrc'); if (!d0.on) return; save(); U.stay(); };
  if (!G.__wgEv) { G.__wgEv = 1; G.addEventListener('pointermove', ev => G.__wgMove && G.__wgMove(ev)); G.addEventListener('pointerup', ev => G.__wgEnd && G.__wgEnd(ev)); G.addEventListener('pointercancel', ev => G.__wgEnd && G.__wgEnd(ev)); }
  G.__wgMove = move; G.__wgEnd = end;
  for (const it of grid.children) { const k = it.dataset.k; if (!k) continue;
    // 위젯 전체를 잡는다 (안쪽 내용은 편집 중 눌리지 않게 막혀 있다)
    it.addEventListener('pointerdown', ev => { if (ev.button > 0 || ev.target.closest('.wgctl')) return; D = { it, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, on: false, touch: ev.pointerType !== 'mouse' }; if (!D.touch) ev.preventDefault(); else D.tm = setTimeout(begin, 260); });
    it.addEventListener('dragstart', ev => ev.preventDefault());
    it.addEventListener('contextmenu', ev => { if (ev.pointerType !== 'mouse') ev.preventDefault(); });
    const [cw, ch] = wSz(k, dev), multi = presetsOf(k, dev).length > 1 || autoH(k);
    it.append(h('div', { class: 'wgov' }), h('div', { class: 'wgctl' }, h('button', { class: 'wgsz' + (multi ? '' : ' fix'), title: multi ? '크기 바꾸기' : '크기 고정', disabled: multi ? null : true, onclick: ev => { ev.stopPropagation(); U.widgetSize(k); } }, `${cw} × ${ch || '맞춤'}${multi ? ' ▾' : ''}`),
      WD[k][5] ? h('button', { class: 'wgcb', title: '옵션', onclick: ev => { ev.stopPropagation(); U.widgetOpts(k); } }, '⚙') : null,
      !WD[k][6] ? h('button', { class: 'wgcb', title: '홈에서 빼기', onclick: ev => { ev.stopPropagation(); WS.off[k] = 1; wSave(); U.stay(); } }, '✕') : null)); }
}
// v80.1: 자동 정렬 — 지금 크기 그대로, 위에서부터 빈칸을 찾아 그 자리에 들어가는 위젯을 (원래 순서에서 가장 앞선 것부터) 끼워 넣는다
function wgPack(grid, cols) {
  const its = [...grid.children].filter(x => x.dataset && x.dataset.k).map(it => ({ k: it.dataset.k, w: Math.min(cols, +getComputedStyle(it).getPropertyValue('--w') || 1), h: Math.max(1, +it.style.getPropertyValue('--hr') || +getComputedStyle(it).getPropertyValue('--hr') || 2) }));
  if (!its.length) return null;
  const occ = []; const used = r => occ[r] || (occ[r] = new Array(cols).fill(0));
  const fits = (r, c, x) => { if (c + x.w > cols) return false; for (let i = r; i < r + x.h; i++) for (let j = c; j < c + x.w; j++) if (used(i)[j]) return false; return true; };
  const put = (r, c, x) => { for (let i = r; i < r + x.h; i++) for (let j = c; j < c + x.w; j++) used(i)[j] = 1; };
  const left = its.slice(), out = [];
  // 맨 앞(프로필 카드·진행)은 자리를 지킨다
  let r = 0, c = 0, guard = 0;
  while (left.length && guard++ < 5000) { while (used(r)[c]) { c++; if (c >= cols) { c = 0; r++; } }
    let i = left.findIndex(x => fits(r, c, x)); if (out.length < 2 && i > 0) i = fits(r, c, left[0]) ? 0 : i;
    if (i < 0) { used(r)[c] = 1; continue; } // 이 칸은 어떤 위젯도 못 채운다 — 건너뛴다
    put(r, c, left[i]); out.push(left[i].k); left.splice(i, 1); }
  return out;
}
// 모듈 한 칸 = 정사각형: 격자 폭에서 칸 폭을 구해 줄 높이로 쓴다. 넘치는 내용은 안쪽 스크롤 없이 아래를 흐리게
function wgFit(grid, dev) { const P = WG[dev];
  const fit = () => { if (!grid.isConnected) return; const W = grid.getBoundingClientRect().width; if (!W) return; const ru = (W - P.gap * (P.cols - 1)) / P.cols, r2 = (ru - P.gap) / 2; grid.style.setProperty('--ru', r2.toFixed(2) + 'px'); // 줄 하나 = 모듈 반 칸 (두 줄 + 간격 = 정사각 한 칸)
    // v81.1: 크기를 정해 둔 위젯도 내용이 다 보이게 — 내용보다 작으면 블록 단위로 늘리고, 한 블록 이상 남으면 줄인다 (작은 타일만 그대로)
    for (const it of grid.children) { if (it.classList.contains('tile') || it.classList.contains('t11')) continue; const c = it.firstChild; if (!c || c.classList.contains('wgctl')) continue; it.classList.add('meas'); const hh = c.getBoundingClientRect().height; it.classList.remove('meas');
      if (!hh) continue; let n = Math.max(2, Math.ceil((hh + P.gap + 6) / (r2 + P.gap))); if (n % 2) n++; const n0 = +it.style.getPropertyValue('--hr') || 0; if (n < n0 && U.isBusy && U.isBusy()) continue; n = Math.max(n, +it.dataset.h0 || 0); /* v83: 정한 크기(예: 4×4)보다 작아지지 않는다 — 같은 줄 위젯 높이가 맞는다 */ /* v83: 진행 중에는 줄이지 않는다 — 날짜마다 위젯이 들썩이지 않게 */ it.style.setProperty('--hr', n); } // v80.1: '맞춤'도 블록(정사각 한 칸 = 두 줄) 단위로 — 홀수 줄 빈칸이 안 생기고, 여유 6px로 아래가 잘리지 않게
    // v81.3: 맞춘 뒤에도 안쪽이 넘치면(측정과 실제 배치가 다를 때) 블록 단위로 더 늘린다
    requestAnimationFrame(() => { for (const it of grid.children) { const c = it.firstChild; if (!c || it.classList.contains('tile') || it.classList.contains('t11') || c.classList.contains('wgctl')) continue;
      for (let k = 0; k < 6 && c.scrollHeight > c.clientHeight + 2; k++) it.style.setProperty('--hr', (+it.style.getPropertyValue('--hr') || 4) + 2);
      it.classList.toggle('ovf', c.scrollHeight > c.clientHeight + 2); } }); };
  if (typeof ResizeObserver !== 'undefined') { let tm = 0; const ro = new ResizeObserver(() => { if (!grid.isConnected) { ro.disconnect(); return; } clearTimeout(tm); tm = setTimeout(fit, 60); }); ro.observe(grid); for (const it of grid.children) { const c = it.firstChild; if (c) for (const ch of c.children) ro.observe(ch); }
    // v81.3: 같은 위젯 안 내용이 바뀌면(탭 전환·시즌 끝 화면·이미지 로딩) 다시 맞춘다
    if (typeof MutationObserver !== 'undefined') { const mo = new MutationObserver(() => { if (!grid.isConnected) { mo.disconnect(); return; } clearTimeout(tm); tm = setTimeout(fit, 60); }); for (const it of grid.children) if (it.firstChild) mo.observe(it.firstChild, { childList: true, subtree: true, characterData: true }); } } // v80.1: 안쪽 내용(이미지·로고가 늦게 뜨는 경우)이 바뀌어도 다시 맞춤
  requestAnimationFrame(fit); setTimeout(fit, 400); setTimeout(fit, 1500);
  if (!G.__wgDevEv) { G.__wgDevEv = 1; let last = wDev(); G.addEventListener('resize', () => { const d = wDev(); if (d !== last) { last = d; if (U.st.tab === 'career' && U.stay) U.stay(); } }); }
}
U.wcHub = function () {
  const s = S(), w = s.w, today = w.cal ? w.cal.d : 0, WM = s.mode === 'world', WP = U.wsimParts || {}; wUse(WM ? 'w' : 'c');
  const sv = U.st.wcv = U.st.wcv || {};
  followSync(s, sv);
  const hub = h('div', { class: 'wrap hub wchub' });
  const safe = f => { try { return f(); } catch (e) { console.error(e); return null; } };
  const B = {
    card: () => wcCard(), act: () => WM ? (WP.act ? WP.act(s) : null) : U.actionPanel(), prog: () => WP.prog ? WP.prog(s) : null, last: () => WP.last ? WP.last(s) : null, fav: () => U.wcFavSec && (s.wfav || []).length ? U.wcFavSec(s) : null, next: () => nextW(s), form: () => formW(s), stats: () => statsW(s),
    cer: () => w.cal && U.cerBanner ? U.cerBanner(s, true) : null, rel: () => relMini(), story: () => U.wcStoryMini ? U.wcStoryMini(s) : null, set: () => setPanel(),
    life: () => U.wcLifeMini ? U.wcLifeMini(s) : s.car.status !== 'youth' || (s.p.money || 0) > 0 ? supPanel(s) : null,
    follow: () => U.followManager ? h('div', { class: 'prof' }, U.followManager(s)) : null,
    brief: () => U.wcBrief ? U.wcBrief(s) : null, mine: () => myPanel(),
    youth: () => s.car.status === 'youth' || (s.ss && s.ss.ylg && s.ss.matches.some(m => m.comp === 'youth' && m.played)) ? youthPanel(s) : null,
    hero: () => { const x = (WM || s.phase === 'h1' || s.phase === 'h2') && w.cal && U.tourHero ? U.tourHero(s) : null; return x ? h('div', { class: 'panel', style: { overflow: 'hidden', padding: '12px' } }, x) : null; },
    day: () => w.cal && U.dayMatchesSec && !(U.isBusy && U.isBusy()) && !(WM && WP.busy && WP.busy()) ? h('div', { class: 'prof wcworld' }, U.dayMatchesSec(s, sv, today, true)) : null,
    league: () => { if (!w.cal || !U.leagueMini) return null; sv.lgRows = +U.wOpt('league', 'rows'); const lm = U.leagueMini(s, sv); return lm ? h('div', { class: 'prof' }, lm) : null; },
    news: () => { const nm = U.newsMini ? U.newsMini(s, +U.wOpt('news', 'n')) : null; return nm ? h('div', { class: 'prof' }, nm) : null; },
    tx: () => (WM || s.phase === 'h1' || s.phase === 'h2') && w.cal && U.txPanel && C.txWindowAt(w.cal.d) ? h('div', { class: 'panel', style: { overflow: 'hidden' } }, U.txPanel(s, { my: s.ss ? s.ss.club : undefined, compact: true, sel: U.st.txSel, onSel: d => { U.st.txSel = d; U.stay(); } })) : null
  };
  // v79.6: 모듈 격자 (v79.7: 진행·배너도 격자 안 — 모두 끌어서 옮긴다)
  const dev = wDev(), P = WG[dev], ED = !!U.st.wgEdit;
  const grid = h('div', { class: 'wgrid v4' + (ED ? ' edit' : ''), style: { '--cols': P.cols, '--wg': P.gap + 'px' } });
  for (const k of WS.order) { if (WS.off[k]) continue; const [gw, gh] = wSz(k, dev), small = isShort(k) || (gh && gh <= 2 && gw <= 2 && tileDef(s, k));
    if (k === 'tx' && !((WM || s.phase === 'h1' || s.phase === 'h2') && w.cal && C.txWindowAt(w.cal.d))) { if (!ED) continue; }
    if (WM && ['card', 'mine', 'cards', 'retcer'].includes(k) && !s.wcDone) continue; // 은퇴한 내 선수가 있을 때만
    let x = small ? safe(() => tileEl(s, k)) : B[k] ? safe(B[k]) : null;
    if (!x || x.nodeType !== 1) { if (!ED) continue; x = h('div', { class: 'panel wgph' }, h('div', { class: 'ph' }, h('b', null, WD[k][1])), h('div', { class: 'mute', style: { padding: '0 16px 14px', fontSize: '12px' } }, '지금은 보여 줄 내용이 없습니다.')); }
    x.dataset.box = k;
    grid.append(h('div', { class: 'wgi' + (small ? ' tile' : '') + (gw === 1 && gh === 1 ? ' t11' : '') + (gh ? '' : ' hauto'), 'data-k': k, 'data-h0': gh ? gh * 2 : 0, style: { '--w': gw, '--hr': (gh || 4) * 2 } }, x)); }
  for (const f of grid.querySelectorAll('.folded')) f.classList.remove('folded'); // 접기는 격자에서 쓰지 않는다 (크기로 조절)
  wgFit(grid, dev);
  if (ED) { wgEditable(grid, dev);
    hub.append(h('div', { class: 'wgbar edit' }, h('span', { class: 'mute' }, `${({ m: '휴대폰 4칸', t: '태블릿 8칸', d: 'PC 8칸' })[dev]} · ${dev === 'd' ? '끌어서 옮기고' : '길게 눌러 끌면 옮기고'}, 크기 단추로 정해진 칸 수 중에서 고릅니다 (세로 '맞춤'은 내용 길이에 맞춤).`),
      h('button', { class: 'btn sm', onclick: () => U.widgetAdd() }, '+ 위젯 추가'), h('button', { class: 'btn ghost sm', onclick: () => { WS.g[dev] = {}; wSave(); U.stay(); } }, '크기 기본값'), h('button', { class: 'btn ghost sm', title: '빈칸에 맞는 위젯을 끼워 넣어 블록 단위로 다시 배치합니다', onclick: () => { const o = wgPack(grid, WG[dev].cols); if (o) { const rest = WS.order.filter(k => !o.includes(k)); WS.order = o.concat(rest); wSave(); U.stay(); } } }, '자동 정렬'), h('button', { class: 'btn sm lvgo', onclick: () => { U.st.wgEdit = false; U.stay(); } }, '완료')));
  } else hub.append(h('div', { class: 'wgbar' }, h('button', { class: 'btn ghost sm wggear', title: '위젯 편집', 'aria-label': '위젯 편집', onclick: () => { U.st.wgEdit = true; U.stay(); } }, U.svg ? U.svg('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 7h16M4 12h16M4 17h10"/></svg>') : '', ' 위젯 편집')));
  hub.append(grid);
  return hub;
};

// ================= 관계 페이지 =================
U.pages.rel = function () {
  const s = S(); if (!s.wc) return h('div', { class: 'empty' }, '월드 커리어에서만 쓰는 화면입니다.');
  const R0 = s.wc.rel, w = s.w, M = R0.mgr, Mx = M && w.mgr ? w.mgr[M.c] : null;
  const root = h('div', { class: 'wrap prof screen' });
  root.append(U.pageHead('관계', '숫자 대신 말로만 보여 줍니다. 같은 관계여도 결과는 확률로 갈립니다.'));
  const fitT = M ? (M.fit > .3 ? '내 스타일과 잘 맞는 편' : M.fit < -.3 ? '내 스타일과 잘 맞지 않는 편' : '스타일 궁합은 보통') : '';
  const started = s.wc.sel.slice(-5).filter(x => x === 'S').length, n5 = Math.min(5, s.wc.sel.length);
  root.append(h('div', { class: 'two' },
    h('div', { class: 'sec' }, h('h3', null, '감독'), M ? h('div', { class: 'in', style: { display: 'grid', gap: '8px' } },
      h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, '이름'), h('b', { class: 'lnk', onclick: () => U.openMgr && U.openMgr(M.n) }, M.n)),
      Mx && Mx.build ? h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, '스타일'), h('span', null, `${Mx.f || ''} · ${Mx.build} · ${Mx.def || ''}`)) : null,
      h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, '나를 보는 눈'), h('b', null, WC().mgrText(M.v))),
      h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, '궁합'), h('span', null, fitT)),
      h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, '함께한 기간'), h('span', null, `${fmtD(M.d0)}부터`)),
      n5 ? h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, `최근 ${n5}경기`), h('span', null, `선발 ${started}회`)) : null,
      s.wc.sel.length ? selDots(s.wc.sel) : null) : h('div', { class: 'in empty' }, '소속 구단이 없습니다.')),
    h('div', { class: 'sec' }, h('h3', null, '팬 · 대표팀'), h('div', { class: 'in', style: { display: 'grid', gap: '8px' } },
      ...Object.entries(R0.fans).sort((a, b) => (b[0] === s.car.club) - (a[0] === s.car.club)).slice(0, 6).map(([id, v]) => h('div', { class: 'kvrow' }, h('span', { class: w.clubs[id] ? 'cc lnk' : 'cc', onclick: w.clubs[id] ? () => U.openClub(id) : null }, crest(w.clubs[id], 16), (w.clubs[id] || {}).name || id), h('span', null, WC().fanText(v)))),
      h('div', { class: 'kvrow' }, h('span', { class: 'cc' }, h('span', { class: 'cc lnk', onclick: () => U.openNat(s.p.nat) }, flag(s.p.nat, 16), `${C.natName(s.p.nat)} 대표팀`), C.ntMgrOf && C.ntMgrOf(w, s.p.nat) ? h('span', null, ' · ', h('span', { class: 'lnk', onclick: () => U.openMgr && U.openMgr(C.ntMgrOf(w, s.p.nat).n) }, C.ntMgrOf(w, s.p.nat).n)) : null), h('span', null, WC().ntText(R0.nt || 0)))))));
  const ml = R0.mates.filter(m => !m.gone);
  root.append(h('div', { class: 'sec' }, h('h3', null, '동료'), ml.length ? h('div', { class: 'in', style: { display: 'grid', gap: '6px' } }, ...ml.map(m => h('div', { class: 'wcmate' }, h('span', { class: 'chip', style: { fontSize: '10px' } }, WC().MATEK[m.k]), h('span', { class: 'lnk', onclick: () => U.openPlayer && U.openPlayer(m.id) }, m.n), h('span', { class: 'mute' }, m.pos || ''), h('span', { class: 'mute cc' }, crest(w.clubs[m.c], 14), (w.clubs[m.c] || {}).short || ''), h('span', null, WC().mateText(m.k, m.v))))) : h('div', { class: 'in empty' }, '아직 가까운 동료가 없습니다.')));
  root.append(h('div', { class: 'sec' }, h('h3', null, '성격'), h('div', { class: 'in', style: { display: 'grid', gap: '6px' } }, ...s.wc.per.map(k => h('div', { class: 'kvrow' }, h('b', null, WC().PER[k][0], WC().PER[k][2] ? '' : h('span', { class: 'chip gold', style: { marginLeft: '6px', fontSize: '10px' } }, '생긴 성격')), h('span', { class: 'mute', style: { fontSize: '12.5px', textAlign: 'right' } }, WC().PER[k][1]))))));
  root.append(h('div', { class: 'sec' }, h('h3', null, '최근 일'), s.wc.log.length ? h('div', { class: 'in', style: { display: 'grid', gap: '4px' } }, ...s.wc.log.slice(0, 20).map(x => h('div', { class: 'kvrow' }, h('span', { class: x.s > 0 ? 'up' : x.s < 0 ? 'dn' : '' }, U.linkify(x.t)), h('span', { class: 'mute', style: { fontSize: '11px', whiteSpace: 'nowrap' } }, fmtD(x.d))))) : h('div', { class: 'in empty' }, '아직 기록이 없습니다.')));
  return root;
};

// ================= 내 선수 (일반 선수 프로필과 같은 형식 + 커리어 탭) =================
// 일반 선수 화면(ui_db.playerView)과 같은 머리·2단 배치·카드를 쓰고, 경기 기록은 같은 경기 보관소('ME')에서 읽는다
const PSHK = { CDM: 'DM', CAM: 'AM' };
const PXY2 = { GK: [50, 92], CB: [50, 76], LB: [18, 76], RB: [82, 76], LWB: [18, 60], RWB: [82, 60], DM: [50, 60], CDM: [50, 60], CM: [50, 43], AM: [50, 26], CAM: [50, 26], LM: [18, 43], RM: [82, 43], LW: [18, 26], RW: [82, 26], ST: [50, 10] }; // 포지션 그리드: ST / LW AM RW / LM CM RM / LWB DM RWB / LB CB RB / GK
const CATOF = c => c === 'league' ? 'league' : c === 'cup' || c === 'lcup' ? 'cup' : c === 'cont' ? 'cont' : c === 'nt' || c === 'ntY' ? 'nt' : c === 'youth' ? 'youth' : 'league';
function itemsOf(s, list, club, lgId) {
  // list: { c 대회 종류, cn 대회 이름, p 출전, mi 분, r 평점, g, a }
  const by = new Map();
  for (const m of list) {
    const cat = CATOF(m.c); if (cat === 'nt' && m.c === 'ntY') continue;
    const key = cat === 'league' ? 'L' : cat === 'youth' ? 'Y:' + m.cn : cat === 'nt' ? 'nt:' + m.cn : m.c + ':' + m.cn;
    let it = by.get(key);
    if (!it) by.set(key, it = { key, cat: cat === 'youth' ? 'league' : cat, youth: cat === 'youth' ? 1 : 0, ylab: cat === 'youth' ? ((/U-?\d+|리저브/.exec(m.cn || '') || ['유스'])[0]) : '', name: m.cn, lid: cat === 'league' ? lgId : null, club: cat === 'nt' ? null : club, apps: 0, g: 0, a: 0, min: 0, rs: 0, rn: 0, nat: cat === 'nt' ? s.p.nat : null });
    if (!m.p) continue;
    it.apps++; it.g += m.g || 0; it.a += m.a || 0; it.min += m.mi || 0; if (m.r) { it.rs += m.r; it.rn++; }
  }
  return [...by.values()].map(it => Object.assign(it, { rt: it.rn ? it.rs / it.rn : null }));
}
const liveList = s => (s.ss ? s.ss.matches : []).map(m => ({ c: m.comp, cn: m.compName, cl: m.club, p: m.played ? 1 : 0, mi: m.played ? (m.st.min || m.min || 0) : 0, r: m.rating || 0, g: m.played ? m.st.goals : 0, a: m.played ? m.st.assists : 0 }));
function realPre(s) {
  const real = s.p && s.p.hid && s.p.hid.real; if (real == null || !C.TM || !C.TM.on || !C.TM.on()) return null;
  const pid = String(real), TR = C.TM.rec(pid); if (TR === undefined) { if (U.tmWait) U.tmWait(['TMH', C.TM.shardOf(C.TM.keyOf(pid))]); return null; } if (!TR) return null;
  const w = s.w, lbl = (cid, y, k) => k === 'c' ? String(y + 2000) : k === 's' ? (U.seasonLbl ? U.seasonLbl(y + 2000) : String(y + 2000)) : (U.clubSeasonLbl ? U.clubSeasonLbl(w, cid, y) : String(y + 2000));
  let path = [], seasons = [], awards = [];
  try { path = C.TM.prePath(w, pid) || []; const yp = C.TM.preYouthPath ? C.TM.preYouthPath(w, pid) : null; if (yp) path = path.concat(yp); } catch (e) { console.error(e); }
  try { seasons = (C.TM.preSeasons(w, pid, lbl) || []).map(x => Object.assign({ pre: 1 }, x)); } catch (e) { console.error(e); }
  try { awards = C.TM.preAwards ? C.TM.preAwards(w, pid) || [] : []; } catch (e) { console.error(e); }
  return { path, seasons, awards };
}
U.wcRealPre = realPre;
function meSeasons(s) {
  const w = s.w, out = [];
  // v57: 시즌 중 이적이 있으면 구단마다 한 줄 (그 구단에서 뛴 경기만, 국가대표 기록은 마지막 구단 줄에)
  const isNT = c => c === 'nt' || c === 'ntY';
  const split = (base, list, clubs, last, lgOf, loanOf) => clubs.map((cid, i) => Object.assign({}, base, { club: cid, sub: i, status: loanOf ? (loanOf(cid) ? 'loan' : base.status === 'loan' ? 'first' : base.status) : base.status, items: itemsOf(s, list.filter(x => isNT(x.c) ? cid === last : (x.cl || last) === cid), cid, lgOf(cid)) }));
  for (const r of s.hist) { if (!r.club) continue; const L = (r.log || []).map(x => ({ c: x.c, cn: x.cn, p: x.p, mi: x.mi, r: x.r, g: x.g, a: x.a, cl: x.cl })), base = { y: r.y - 2000, label: r.label, wl: C.wLabel ? C.wLabel(r.y) : r.label, age: r.age, ovr: r.ovr1, status: r.status };
    if (r.stints && r.stints.length > 1) out.push(...split(base, L, r.stints.map(x => x.club), r.club, id => (r.stints.find(x => x.club === id) || {}).lgId || r.lgId, id => (r.stints.find(x => x.club === id) || {}).loan));
    else out.push(Object.assign(base, { club: r.club, items: itemsOf(s, L, r.club, r.lgId) })); }
  if (s.ss && s.ss.on) { const lg = C.leagueOf(s), ss = s.ss, base = { y: w.year - 2000, label: `${ss.label} 진행 중`, wl: 'live', live: 1, age: s.p.age, ovr: C.ovrOf(s.p), status: ss.status || s.car.status };
    const L = liveList(s), clubs = []; for (const x of ss.mv || []) if (!clubs.includes(x.club)) clubs.push(x.club); if (!clubs.includes(ss.club)) clubs.push(ss.club);
    if (clubs.length > 1) out.push(...split(base, L, clubs, ss.club, id => { const mv = (ss.mv || []).find(x => x.club === id); return id === ss.club ? (lg ? lg.id : null) : mv ? mv.lgId : null; }, id => C.stintLoan(ss, id)).filter(x => x.club === ss.club || x.items.some(it => it.apps > 0)));
    else out.push(Object.assign(base, { club: ss.club, items: itemsOf(s, L, ss.club, lg ? lg.id : null) })); }
  return out;
}
function mePath(s, sns) {
  // 시즌마다 유스(유스 신분이거나 유스 경기 출전)와 1군(1군 경기 출전이거나 1군 신분)을 따로 이어 붙인다
  const segs = [];
  // v81: 유스는 단계(U-15 · U-18 · 리저브)마다 따로 줄을 만든다
  const add = (cid, y, youth, loan, age, yl) => { let L = null; for (let i = segs.length - 1; i >= 0; i--) if (segs[i].youth === youth && (!youth || segs[i].yl === yl)) { L = segs[i]; break; }
    if (L && L.cid === cid && L.loan === loan && L.y1 >= y - 1) { L.y1 = y; L.ages.push(age); return; } segs.push({ cid, y0: y, y1: y, youth, loan, ages: [age], yl: youth ? yl : null }); };
  const ylOf = a => a <= 12 ? 'U-12' : a <= 15 ? 'U-15' : a <= 17 ? 'U-18' : '리저브';
  for (const sn of sns) { if (!sn.club) continue;
    const ys = [...new Set(sn.items.filter(it => it.youth && it.apps > 0).map(it => it.ylab || ylOf(sn.age)))];
    if (sn.status === 'youth' && !ys.length) ys.push(ylOf(sn.age));
    const sen = (sn.status && sn.status !== 'youth') || sn.items.some(it => !it.youth && it.cat !== 'nt' && it.apps > 0);
    for (const yl of ys) add(sn.club, sn.y, 1, 0, sn.age, yl); if (sen) add(sn.club, sn.y, 0, sn.status === 'loan' ? 1 : 0, sn.age); }
  const live = sns.find(sn => sn.live);
  if (live && s.phase !== 'retired') for (const x of segs) if (x.y1 === live.y && x.cid === live.club && ((live.status === 'youth') === !!x.youth || !x.youth && live.status !== 'youth')) x.y1 = null;
  for (const x of segs) if (x.youth) x.ylab = x.yl || ylOf(Math.max(...x.ages));
  return segs;
}
function infoCard(s) {
  const p = s.p, w = s.w, car = s.car, o = C.ovrOf(p), c = w.clubs[car.club];
  const cells = [[`${p.age}세`, `${p.born || w.year - p.age}년생`], [p.foot === 'L' ? '왼발' : '오른발', `주로 사용하는 발 · 약발 ${'★'.repeat(p.weak || 1)}`], [h('span', { class: 'pfnat lnk', onclick: () => U.openNat(p.nat) }, flag(p.nat, 18), ' ', C.natName(p.nat)), '국가'], [C.fmtEUR(s.value || 0), '이적 가치'],
    [s.mode === 'world' || s.phase === 'retired' || car.contract == null ? '은퇴' : car.status === 'free' ? '무소속' : car.status === 'loan' ? '임대 중' : car.status === 'youth' ? `${car.contract + 1}. 6. 30.` : `${car.contract + 1}. 6. 30.`, car.status === 'loan' && car.parent && w.clubs[car.parent] ? `원소속 ${w.clubs[car.parent].name}` : car.status === 'youth' ? '유스 계약 종료' : '계약 종료'],
    [String(o), 'OVR'], [car.wage ? U.wageTxt(car.wage) : '-', '주급'], [`${p.height}cm`, '키']];
  if (WC().repTier) { const rt = WC().repTier(s); cells.push([rt.t, `명성 · ${rt.track === 'y' ? '유망주 트랙' : '성인 트랙'} (${Math.round(p.rep || 0)}/100)`]); } // v60
  if (C.HI && car.club && s.mode !== 'world') { const lv = C.HI.me(s); cells.push([h('span', { class: 'hichip l' + lv }, C.HI.LV[lv]), '팀 내 계층']); } // v73
  if (C.RL && C.RL.langList) { const LL = C.RL.langList(s); if (LL.length) cells.push([h('span', { class: 'langl' }, ...LL.map(x => h('span', { class: 'lang k' + x.k, title: x.k ? `${x.v}%` : '' }, h('b', null, x.n), ' ', h('small', null, x.lv)))), '사용 가능 언어']); } // v73
  // v55 포지션 숙련도: 진할수록 능숙 (능숙·익숙·미숙), 뛸수록 익숙해진다
  if (C.famSync && s.ss) C.famSync(s); const FAM = C.famOf ? C.famOf(p) : { [p.pos]: 100 };
  const main = PSHK[p.pos] || p.pos, famL = Object.entries(FAM).filter(([x, f]) => f >= 15 && x !== p.pos).sort((a, b) => b[1] - a[1]), others = famL.map(([x]) => PSHK[x] || x).filter(x => x !== main);
  const lvOf = k => { const e = Object.entries(FAM).find(([x]) => (PSHK[x] || x) === k); return C.FAMLV(e ? e[1] : 100); };
  const pitch = h('div', { class: 'pfpitch' }, U.svg('<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" fill="none" stroke="rgba(255,255,255,.14)" stroke-width=".8"><rect x="1" y="1" width="98" height="98" rx="3"/><line x1="1" y1="50" x2="99" y2="50"/><circle cx="50" cy="50" r="10"/><rect x="25" y="1" width="50" height="14"/><rect x="25" y="85" width="50" height="14"/></svg>'),
    ...[main].concat(others).map((k, i) => { const xy = PXY2[k] || [50, 50], L = i ? lvOf(k) : C.FAMLV(FAM[p.pos] == null ? 100 : FAM[p.pos]); return h('span', { class: 'pfpm' + (i ? ' alt' : ' main'), title: `${k} · ${L[0]}`, style: { left: xy[0] + '%', top: xy[1] + '%', opacity: i ? L[1] : 1 } }, k); }));
  const tags = [h('span', { class: 'chip' }, WC().stageOf(p.age, car.status))].concat(s.wc.per.map(k => h('span', { class: 'chip', title: WC().PER[k][1] }, `성격: ${WC().PER[k][0]}`)));
  if (s.ss && s.ss.role) tags.push(h('span', { class: 'chip' }, `팀 내 역할: ${C.ROLELABEL[s.ss.role] || s.ss.role}`));
  // v70: 주장 · 감독 기용 구상 · 이번 시즌 자리별 출전
  if (WC().capOn && WC().capOn(s)) { const cp = s.wc.cap; tags.push(h('span', { class: 'chip gold', title: '감독이 웬만해선 빼지 않고, 경기마다 동료·팬 관계와 명성이 조금씩 오른다' }, cp.k === 'full' ? 'Ⓒ 주장' : `Ⓒ 임시 주장 (~${fmtD(cp.d1)})`)); }
  else if (s.wc.vcap && s.wc.vcap.club === car.club) tags.push(h('span', { class: 'chip' }, '부주장'));
  if (s.wc.posPlan && s.wc.posPlan.club === car.club) tags.push(h('span', { class: 'chip' }, `감독 구상: ${s.wc.posPlan.q} 우선`));
  else if (s.wc.posPref && s.wc.posPref.club === car.club) tags.push(h('span', { class: 'chip' }, `요청: ${s.wc.posPref.q} 기용`));
  const PN = s.ss && s.ss.posN ? Object.entries(s.ss.posN).sort((a, b) => b[1] - a[1]) : [];
  return h('div', { class: 'sec pfinfo' }, h('div', { class: 'pfig' }, ...cells.map(([v, l]) => h('div', null, h('b', null, v), h('small', { class: 'mute' }, l)))), h('div', { class: 'pftags' }, ...tags),
    h('div', { class: 'pfpos' }, h('div', null, h('div', { class: 'lbl' }, '포지션'), h('div', null, h('small', { class: 'mute' }, '기본'), h('b', null, C.POSKO[p.pos] || p.pos), C.famPen && C.famPen(p) ? h('small', { class: 'mute' }, ` · 적응 중 (OVR −${C.famPen(p)})`) : null), h('small', { class: 'mute', style: { fontSize: '11px' } }, '진할수록 익숙한 자리 · 뛸수록 익숙해지고 안 쓰면 줄어듭니다'), famL.length ? h('div', { class: 'famlv' }, ...famL.slice(0, 5).map(([x, f]) => h('span', null, h('b', null, x), ' ', C.FAMLV(f)[0], ' ', h('small', { class: 'mute' }, Math.round(f))))) : null, PN.length ? h('small', { class: 'mute', style: { fontSize: '11px' } }, '이번 시즌 선 자리: ' + PN.map(([q, n]) => `${q} ${n}`).join(' · ')) : null), pitch));
}
function sixCard(s) {
  return h('div', { class: 'sec' }, h('h3', null, '능력치', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, s.p.pos === 'GK' ? ' 골키퍼 6개 대분류' : ' 6개 대분류')), h('div', { class: 'dbstats' }, ...WC().six(s.p).map(([k, l, v]) => h('div', { class: 'dbst' }, h('small', { class: 'mute' }, l), h('b', { style: { color: U.barCol(v) } }, v)))));
}
function seasonTable(s, seasons) {
  const w = s.w, v = U.st.wcpf = U.st.wcpf || { pf: 'all', open: {} };
  const CATS = [['all', '클럽 전체'], ['league', '리그'], ['cup', '국내 컵'], ['cont', '대륙 대회'], ['nt', '국가대표']], nt = v.pf === 'nt';
  // v45: 유스 기록은 시즌별 기록에서 뺀다 (경력 탭의 유스 경력 칸에만)
  const pass = it => !it.youth && (nt ? it.cat === 'nt' : it.cat !== 'nt' && (v.pf === 'all' || it.cat === v.pf));
  const mfmt = x => x == null ? '-' : x.toLocaleString() + "'";
  const tb = h('tbody'), tot = { apps: 0, g: 0, a: 0, rs: 0, ra: 0, min: 0 };
  // v79.5: 한 시즌에 구단이 둘 이상(시즌 중 이적·임대)이면 한 줄 안에서 위아래로 쌓는다
  const sumT = items => items.reduce((a, it) => (a.apps += it.apps || 0, a.g += it.g || 0, a.a += it.a || 0, a.min += it.min || 0, it.rt != null && it.apps ? (a.rs += it.rt * it.apps, a.ra += it.apps) : 0, a), { apps: 0, g: 0, a: 0, rs: 0, ra: 0, min: 0 });
  const grp = []; for (const sn of seasons) { const L = grp[grp.length - 1]; if (L && L[0].y === sn.y && L[0].label === sn.label && !nt) L.push(sn); else grp.push([sn]); }
  const clubCell = (club, sn) => h('div', { class: 'segln' }, nt ? h('span', { class: 'cc lnk', onclick: ev => { ev.stopPropagation(); U.openNat(s.p.nat); } }, U.natCrest(s.p.nat, 16), C.natName(s.p.nat)) : club ? h('span', { class: 'cc lnk', onclick: ev => { ev.stopPropagation(); U.openClub(club); } }, crest(w.clubs[club] || null, 16), (C.TM ? C.TM.teamName(w, club) : (w.clubs[club] || {}).name) || club) : h('span', { class: 'mute' }, '—'), sn.status === 'loan' ? h('span', { class: 'segtag loan' }, '임대') : null);
  for (const G0 of grp.reverse()) {
    const L = G0.slice().reverse().map(sn => ({ sn, items: sn.items.filter(pass) })).filter(x => x.items.length); if (!L.length) continue;
    const sn = L[0].sn, T = L.map(x => sumT(x.items)), multi = L.length > 1;
    L.forEach((x, i) => { const t = T[i], ty = sumT(x.items.filter(it => it.youth)); tot.apps += t.apps - ty.apps; tot.g += t.g - ty.g; tot.a += t.a - ty.a; tot.rs += t.rs; tot.ra += t.ra; tot.min += t.min; });
    const k = sn.wl + sn.y + (multi ? ':m' : sn.sub ? ':' + sn.sub : ''), open = v.open[k];
    const clubOf = x => x.sn.club || (x.items.find(it => it.club) || {}).club;
    const col = f => multi ? h('div', { class: 'segst' }, ...T.map(t => h('div', null, f(t)))) : f(T[0]);
    tb.append(h('tr', { class: 'click' + (open ? ' on' : '') + (sn.live ? ' live' : '') + (multi ? ' segm' : ''), onclick: () => { v.open[k] = !open; U.stay(); } },
      h('td', null, h('span', { class: 'mute' }, open ? '▾ ' : '▸ '), sn.label), h('td', null, ...L.map(x => clubCell(clubOf(x), x.sn))),
      h('td', null, sn.age), h('td', null, sn.ovr), h('td', null, col(t => t.apps)), h('td', { class: 'mute' }, col(t => mfmt(t.min))), h('td', null, col(t => h('b', null, t.g))), h('td', null, col(t => t.a)), h('td', null, col(t => t.ra ? U.rt2(t.rs / t.ra) : '-'))));
    if (open) for (const x of L) { if (multi) tb.append(h('tr', { class: 'sub segh' }, h('td'), h('td', { colspan: 8 }, clubCell(clubOf(x), x.sn))));
      for (const it of x.items) tb.append(h('tr', { class: 'sub' }, h('td'), h('td', { colspan: 3 }, h('span', { class: 'cpt cp-' + ({ league: 'l', cup: 'c', cont: 'e', nt: 'n' })[it.cat] }, it.youth ? (it.ylab || '유스') : ({ league: '리그', cup: '컵', cont: '대륙', nt: '국가대표' })[it.cat]), ' ', U.compIco ? U.compIco(it.name, 14) : null, it.name),
        h('td', null, it.apps == null ? '-' : it.apps), h('td', { class: 'mute' }, mfmt(it.min)), h('td', null, it.g == null ? '-' : it.g), h('td', null, it.a == null ? '-' : it.a), h('td', null, it.apps && it.rt != null ? U.rt2(it.rt) : '-'))); }
  }
  if (!tb.childNodes.length) tb.append(h('tr', null, h('td', { colspan: 9, class: 'mute', style: { textAlign: 'center', padding: '14px' } }, '기록이 없습니다.')));
  return h('div', { class: 'sec' }, h('h3', null, nt ? '국가대표 기록' : '시즌별 기록', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' 시즌을 누르면 대회별 · 유스 경기는 통산에서 뺌')),
    h('div', { class: 'in pfilt' }, h('div', { class: 'seg' }, ...CATS.map(([k2, l]) => h('button', { class: v.pf === k2 ? 'on' : '', onclick: () => { v.pf = k2; U.stay(); } }, l)))),
    h('div', { class: 'in tscroll' }, h('table', { class: 'ltable lc ptable' }, h('thead', null, h('tr', null, ...['시즌', nt ? '대표팀' : '구단', '나이', 'OVR', '경기', '출전시간', '골', '도움', '평점'].map(x => h('th', null, x)))), tb,
      h('tfoot', null, h('tr', { class: 'me' }, h('td', null, '통산'), h('td'), h('td'), h('td'), h('td', null, tot.apps), h('td', { class: 'mute' }, mfmt(tot.min)), h('td', null, tot.g), h('td', null, tot.a), h('td', null, tot.ra ? U.rt2(tot.rs / tot.ra) : '-'))))));
}
function trophySec(s) {
  if (!s.trophies.length) return null;
  const w = s.w, byName = {}; for (const r of s.hist) if (r.clubName) byName[r.clubName] = r.club;
  const G2 = new Map();
  for (const t of s.trophies) { const key = t.k === 'nt' ? 'nat' : t.club; let g = G2.get(key); if (!g) G2.set(key, g = { el: t.k === 'nt' ? U.natCrest(s.p.nat, 22) : crest(w.clubs[byName[t.club]] || null, 22), title: t.k === 'nt' ? C.natName(s.p.nat) : t.club, go: t.k === 'nt' ? () => U.openNat(s.p.nat) : byName[t.club] && w.clubs[byName[t.club]] ? () => U.openClub(byName[t.club]) : null, list: new Map() }); const x = g.list.get(t.t) || { n: t.t, ys: [] }; x.ys.push(t.y); g.list.set(t.t, x); }
  return h('div', { class: 'sec' }, h('h3', null, '트로피'), h('div', { class: 'in pftr' }, ...[...G2.values()].map(g => h('div', { class: 'pftg' }, h('div', { class: 'pftgh' + (g.go ? ' lnk' : ''), onclick: g.go || null }, g.el, h('div', null, h('b', null, g.title))),
    ...[...g.list.values()].map(t => h('div', { class: 'pftr1' }, h('b', null, t.ys.length), U.trophy ? U.trophy('cup', 14, '#f2c14e') : '🏆', U.compIco ? U.compIco(String(t.n).replace(/\s*(우승|준우승)$/, ''), 15) : null, h('span', null, t.n), h('small', { class: 'mute' }, `(${t.ys.join(', ')})`)))))));
}
function awardSec(s) {
  const bd = s.hist.filter(r => r.ballon).map(r => [r.y, r.ballon]);
  const out = [];
  if (bd.length) out.push(h('div', { class: 'sec' }, h('h3', null, '발롱도르'), h('div', { class: 'in chg' }, ...bd.map(([y, r]) => h('span', { class: 'chip' + (r === 1 ? ' gold' : '') }, `${y + 1}년 ${r}위`)))));
  // v79: 같은 상은 한 줄로 묶는다 — '프리미어리그 이달의 선수 3회 · 2030/31 (3월)·(8월) · 2040/41 (1월)'
  if (s.awards.length) {
    const G = new Map(), PRI = { ballon: 0, golden: 1, goldshoe: 2, yashin: 3, mvp: 4, pfa: 5, fanv: 6, young: 7, pfaY: 7, boot: 8, assist: 9, glove: 10, tots: 11, wxi: 12, club: 13, puskas: 14, potm: 20, gotm: 21 };
    for (const a of s.awards) { const m = String(a.t).match(/^(.*?)\s*\((\d+월)\)\s*$/), base = m ? m[1] : a.t, sub = m ? m[2] : '';
      const g = G.get(base) || { t: base, k: a.k, n: 0, ys: new Map() }; g.n++; const L = g.ys.get(a.y) || []; L.push({ sub, v: a.v }); g.ys.set(a.y, L); G.set(base, g); }
    const list = [...G.values()].sort((a, b) => ((PRI[a.k] != null ? PRI[a.k] : 15) - (PRI[b.k] != null ? PRI[b.k] : 15)) || b.n - a.n);
    out.push(h('div', { class: 'sec' }, h('h3', null, '수상'), h('div', { class: 'in awgrp' }, ...list.map(g => h('div', { class: 'awg' },
      h('b', { class: 'awn' }, `${g.n}회`), U.trophy ? U.trophy(g.k === 'ballon' ? 'ballon' : 'cup', 14, '#f2c14e') : null, h('span', { class: 'awt' }, U.linkify(g.t)),
      h('small', { class: 'mute awy' }, [...g.ys.entries()].map(([y, L]) => { const subs = L.filter(x => x.sub).map(x => `(${x.sub})`); return subs.length ? `${y} ${subs.join('·')}` : L.length > 1 ? `${y} ×${L.length}` : y; }).join(' · ')))))));
  }
  // v80.1: 지금 갖고 있는 구단·대표팀 기록 (추월당하면 사라진다)
  try { const RC = U.meRecords ? U.meRecords(s) : [];
    if (RC.length) out.push(h('div', { class: 'sec' }, h('h3', null, '보유 기록', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' 게임 시작 이후 · 다른 선수가 넘어서면 사라집니다')),
      h('div', { class: 'in', style: { display: 'grid', gap: '8px' } }, ...RC.map(g => h('div', { class: 'csrow', style: { alignItems: 'flex-start' } }, h('b', { class: 'lnk cc', onclick: () => g.k === 'club' ? U.openClub(g.id) : U.openNat(g.id) }, g.k === 'club' ? crest(s.w.clubs[g.id], 18) : U.natCrest ? U.natCrest(g.id, 18) : null, g.n),
        h('div', { class: 'chg' }, ...g.got.map(([l, v]) => h('span', { class: 'chip gold' }, `${l} ${v}`)))))))); } catch (e) { console.error(e); }
  return out;
}
function injSec(s) {
  const w = s.w, L = [];
  for (const r of s.hist) for (const x of r.injuries || []) L.push(Object.assign({ club: r.club }, x));
  if (s.ss) for (const x of s.ss.injuries || []) L.push(Object.assign({ club: s.ss.club }, x));
  L.sort((a, b) => b.d - a.d);
  if (!L.length) return h('div', { class: 'sec' }, h('h3', null, '부상 이력'), h('div', { class: 'empty' }, '부상 기록이 없습니다.'));
  const now = w.cal ? w.cal.d : 0, tot = L.reduce((a, x) => a + (x.days || 0), 0);
  return h('div', { class: 'sec' }, h('h3', null, '부상 이력', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ` ${L.length}회 · 결장 ${tot}일`)),
    h('div', { class: 'in pfinj' }, ...L.map(x => { const cur = x.d + x.days > now; return h('div', { class: 'pfij' + (cur ? ' cur' : '') }, h('div', { class: 'pfijt' }, h('b', null, x.kind || '부상'), cur ? h('span', { class: 'injb' }, '치료 중') : null), h('span', { class: 'pfijd' }, `${x.days}일`),
      h('small', { class: 'mute' }, crest(w.clubs[x.club] || null, 13), ' ', w.clubs[x.club] ? h('span', { class: 'lnk', onclick: () => U.openClub(x.club) }, w.clubs[x.club].name) : '', ` · ${fmtD(x.d)} ~ ${fmtD(x.d + x.days)}`)); })));
}
// 성장: 시즌별 OVR·대분류·가치
function growTab(s) {
  const H = s.wc.sixH || [], w = s.w;
  const cur = { label: '지금', age: s.p.age, ovr: C.ovrOf(s.p), six: WC().six(s.p).map(x => x[2]), v: s.value };
  const rows = H.concat([cur]);
  const heads = WC().six(s.p).map(x => x[1]);
  const pts = rows.map((r, i) => [i, r.ovr]), W = 640, Hh = 170, pad = 28;
  const mn = Math.min(...pts.map(x => x[1])) - 3, mx = Math.max(...pts.map(x => x[1])) + 3, X = i => pad + (pts.length > 1 ? i / (pts.length - 1) : .5) * (W - pad * 2), Y = v => 12 + (1 - (v - mn) / Math.max(1, mx - mn)) * (Hh - 36);
  const chart = pts.length > 1 ? U.svg(`<svg viewBox="0 0 ${W} ${Hh}" style="width:100%;height:auto"><polyline fill="none" stroke="#f2c14e" stroke-width="2" points="${pts.map(([i, v]) => X(i) + ',' + Y(v)).join(' ')}"/>${pts.map(([i, v]) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="#f2c14e" stroke="var(--panel)" stroke-width="2"/><text x="${X(i)}" y="${Y(v) - 9}" font-size="11" fill="var(--fg)" text-anchor="middle">${v}</text><text x="${X(i)}" y="${Hh - 6}" font-size="10.5" fill="var(--mute)" text-anchor="middle">${esc(String(rows[i].label))}</text>`).join('')}</svg>`) : h('div', { class: 'empty' }, '시즌이 끝나면 그려집니다.');
  return [h('div', { class: 'sec' }, h('h3', null, 'OVR 추이'), h('div', { class: 'in' }, chart)),
    h('div', { class: 'sec' }, h('h3', null, '시즌별 능력치'), h('div', { class: 'in tscroll' }, h('table', { class: 'ltable lc ptable' }, h('thead', null, h('tr', null, ...['시즌', '나이', 'OVR'].concat(heads, ['갈림길', '가치']).map(x => h('th', null, x)))),
      h('tbody', null, ...rows.slice().reverse().map((r, i, a) => { const pv = a[i + 1]; return h('tr', null, h('td', null, r.label), h('td', null, r.age), h('td', null, h('b', null, r.ovr)), ...r.six.map((v, j) => h('td', null, v, pv && pv.six[j] !== v ? h('small', { class: 'mute' }, ` ${v - pv.six[j] > 0 ? '+' : ''}${v - pv.six[j]}`) : null)), h('td', { class: 'mute' }, r.ev ? WC().GEV[r.ev][0] : ''), h('td', { class: 'mute' }, r.v != null ? C.fmtEUR(r.v) : '')); }))))),
    h('div', { class: 'sec' }, h('h3', null, '성장 방식'), h('div', { class: 'in mute', style: { fontSize: '13px', lineHeight: 1.6 } }, '6개 대분류만 오르내리고, 세부 능력치는 처음 정해진 개인 편차를 유지한 채 함께 움직입니다. 성장은 다른 선수들과 같은 방식으로 출전·활약·나이와 시즌마다의 갈림길에 따라 갈립니다.'))];
}
// 일지: 선택한 대화·사건, 관계 변화, 이적
function logTab(s) {
  const w = s.w, L = [];
  for (const e of s.evLog || []) L.push({ d: e.d, y: e.y, t: e.title, sub: `${e.choice} → ${e.chip}`, k: '대화' });
  for (const x of s.wc.log || []) L.push({ d: x.d, t: x.t, k: '관계' });
  for (const j of s.clubsJoined || []) L.push({ d: null, y: j.y, club: w.clubs[j.club] ? j.club : null, t: `${(w.clubs[j.club] || {}).name || j.club} ${j.type === 'youth' ? '유스 입단' : j.type === 'loan' ? '임대' : j.type === 'pro' ? '1군 계약' : '이적'}${j.fee ? ` · ${C.fmtEUR(j.fee)}` : ''}`, k: '이적' });
  L.sort((a, b) => (b.d || C.day(b.y, 8, 1)) - (a.d || C.day(a.y, 8, 1)));
  return [h('div', { class: 'sec' }, h('h3', null, '커리어 일지', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ` ${L.length}개`)), L.length ? h('div', { class: 'in', style: { display: 'grid', gap: '2px' } }, ...L.slice(0, 200).map(x => h('div', { class: 'wclog' }, h('span', { class: 'mute' }, x.d ? fmtD(x.d) : `${x.y}년 여름`), h('span', { class: 'chip', style: { fontSize: '10px' } }, x.k), h('div', null, h('b', { class: x.club ? 'lnk' : '', onclick: x.club ? () => U.openClub(x.club) : null }, x.club ? x.t : U.linkify(x.t)), x.sub ? h('small', { class: 'mute' }, x.sub) : null)))) : h('div', { class: 'in empty' }, '아직 기록이 없습니다.'))];
}
function wcProfile() {
  const s = S(), w = s.w, p = s.p, c = w.clubs[s.car.club], v = U.st.wcpt = U.st.wcpt || 'pf'; // v73: 탭을 다시 나눔
  const root = h('div', { class: 'wrap prof screen wcprof' });
  root.append(h('div', { class: 'sec ehead' }, h('div', { class: 'in dbhead' }, U.avatar ? h('span', { class: 'pfavw' }, U.avatar(64, { edit: true }), h('span', { class: 'pfavf' }, flag(p.nat, 20))) : flag(p.nat, 36),
    h('div', null, h('h2', { style: { margin: 0 } }, p.name), U.dotLine([U.natLnk(p.nat), p.pos, `${p.age}세`, s.mode === 'world' || s.phase === 'retired' || s.car.contract == null ? '은퇴' : s.car.status === 'free' ? '무소속' : `계약 ${s.car.contract + 1}년 6월까지`])),
    h('div', { class: 'dbstat' }, h('div', { class: 'lbl' }, 'OVR'), h('b', null, C.ovrOf(p))), U.cardView ? h('button', { class: 'btn sm ghost pcbtn', title: '선수 카드 (3D)', onclick: () => U.cardView(-1) }, '선수 카드') : null,
    c ? h('div', { class: 'dbclub' }, h('span', { class: 'cc lnk', onclick: () => U.openClub(c.id) }, crest(c, 26), h('b', null, c.name)), h('div', { class: 'mute', style: { fontSize: '12px' } }, (w.lg[c.lg] || {}).name || '')) : h('div', { class: 'dbclub' }, h('span', { class: 'fachip' }, s.phase === 'retired' ? '은퇴' : '무소속')))));
  // v45: 다른 선수 프로필과 같은 구성 — 데스크톱은 2단(전부 보임), 모바일은 개요·시즌·경력·부상 탭. 커리어 전용 탭(관계·성장·에이전트·일지)만 더한다
  // v61: 탭 6개 → 4개 — 프로필 · 계약·재정(에이전트·돈·부상·스태프) · 관계·성장 · 스토리·일지
  // v73: 계약·재정 → 재무 · 에이전트 · 부상 / 관계·성장 → 관계 · 성장 / 스토리·일지 → 스토리 · 일지
  const TB = [['pf', '프로필'], ['fin', '재무'], ['agent', '에이전트'], ['inj', '부상'], ['rel', '관계'], ['grow', '성장'], ['story', '스토리'], ['log', '일지']].filter(([k]) => !['fin', 'agent', 'inj'].includes(k) || U.wcAgentTab);
  const pm = U.st.wcpm = U.st.wcpm && U.st.wcpm !== 'inj' ? U.st.wcpm : U.st.wcpm === 'inj' ? 'car' : 'ov';
  root.append(h('div', { class: 'mtabs wcptabs dsk' }, ...TB.map(([k, l]) => h('button', { class: v === k ? 'on' : '', onclick: () => { U.st.wcpt = k; U.stay(); } }, l))));
  const MT = [['ov', '개요'], ['st', '시즌'], ['car', '경력']].map(([k, l]) => [k, l, 'pf']).concat(TB.filter(([k]) => k !== 'pf').map(([k, l]) => [k, l, k]));
  root.append(h('div', { class: 'pftabs pft7' }, ...MT.map(([k, l, view]) => h('button', { class: (view === 'pf' ? v === 'pf' && pm === k : v === view) ? 'on' : '', onclick: () => { U.st.wcpt = view; if (view === 'pf') U.st.wcpm = k; U.stay(); } }, l))));
  const vv = U.st.wcpt;
  if (vv === 'rel') { if (U.hierMeSec) { const hs = U.hierMeSec(s); if (hs) root.append(hs); } const r = U.pages.rel(); [...r.children].slice(1).forEach(x => root.append(x)); if (U.rlProfileSecs) root.append(...U.rlProfileSecs(s)); return root; }
  if (vv === 'grow') { root.append(...growTab(s)); return root; }
  if (vv === 'story') { if (U.wcStoryTab) root.append(...U.wcStoryTab(s)); return root; }
  if (vv === 'log') { root.append(...logTab(s)); return root; }
  if (vv === 'agent' && U.wcAgentTab) { root.append(...U.wcAgentTab(s)); return root; }
  if (vv === 'fin' && U.wcFinTab) { root.append(...U.wcFinTab(s)); return root; }
  if (vv === 'inj' && U.wcInjTab) { root.append(...U.wcInjTab(s, [injSec(s)].filter(Boolean))); return root; }
  const main = h('div', { class: 'pfm' }), side = h('div', { class: 'pfs' }), pf2 = h('div', { class: 'pf2' }, main, side);
  pf2.dataset.tab = pm; root.append(pf2);
  const tag = (el, k) => { if (el) el.dataset.pt = k; return el; };
  let seasons = meSeasons(s); const P = { n: p.name, nat: p.nat, pos: p.pos };
  // v79.5: 실존 선수로 시작했으면 게임 이전 경력(Transfermarkt)을 앞에 이어 붙인다 — 초기화하지 않고 이어서
  const RP = realPre(s); if (RP && RP.seasons.length) { const y0 = seasons.length ? seasons[0].y : 9999; seasons = RP.seasons.filter(x => x.y < y0).concat(seasons); }
  main.append(tag(infoCard(s), 'ov'), tag(sixCard(s), 'ov'));
  try { const rv = rivalSec(s); if (rv) main.append(tag(rv, 'ov')); } catch (e) { console.error(e); } // v82: 경쟁자 보기
  // 이적 가치 그래프: 일반 선수와 같은 그림 (시즌마다 기록한 가치 + 지금)
  let vcEl = null; // v56: 이적 가치 그래프는 시즌별 기록 아래로
  if (U.pfValueChart) { try { const now = w.cal ? C.ymd(w.cal.d) : [w.year, 8];
    // v53: 시즌 끝 가치는 그 시즌 끝(다음 해 7월)에 찍고, 매달 기록이 있는 구간에는 매달 기록만 쓴다
    const vmP = (s.vm || []).map(x => { const [yy, mm] = C.ymd(x.d); return { x: yy + (mm - 1) / 12, v: Math.max(10000, x.v || 0), cid: x.club }; });
    const covered = t => vmP.some(q => Math.abs(q.x - t) < 1.6 / 12);
    const vp = (s.vh || []).map(x => ({ x: x.y + 1 + 6 / 12, v: Math.max(10000, x.v || 0), cid: x.club })).filter(q => !covered(q.x)).concat(vmP).sort((a, b) => a.x - b.x).filter((x, i, A) => !i || x.x - A[i - 1].x > .02).concat([{ x: now[0] + (now[1] - 1) / 12, v: Math.max(10000, s.value || 0), cid: s.car.club, now: 1 }]);
    vcEl = U.pfValueChart(s, 'ME', null, c, Object.assign({ vpts: vp }, P)); } catch (e) { console.error(e); } }
  // v59: PC 순서 — 요약 프로필 · 능력치 · 이적 가치 · 시즌별 기록 · 경기 통계 · 히트맵/슛맵 · 시즌 성적
  if (vcEl) main.append(tag(vcEl, 'ov'));
  main.append(tag(seasonTable(s, seasons), 'car'));
  if (U.pfSeason && seasons.length) { try { const blk = U.pfSeason(s, 'ME', null, c, P, seasons.filter(sn => !sn.pre && sn.items.some(it => !it.youth)).map(sn => Object.assign({}, sn, { items: sn.items.filter(it => !it.youth) }))); main.append(...blk.main.map(x => tag(x, 'st'))); side.append(...blk.side.map(x => tag(x, 'st'))); } catch (e) { console.error(e); } }
  let path = mePath(s, seasons.filter(sn => !sn.pre));
  if (RP && RP.path.length) { const pp = RP.path.map(x => Object.assign({}, x)), g0 = path.find(x => !x.youth), L = pp.filter(x => !x.youth).pop(); if (L && L.y1 == null) L.y1 = w.year - 2001;
    if (g0 && L && L.cid === g0.cid && !!L.loan === !!g0.loan) { g0.y0 = L.y0; g0.mv = 1; pp.splice(pp.indexOf(L), 1); }
    path = pp.filter(x => !x.youth).concat(path, pp.filter(x => x.youth)); }
  // v81: 연령별 대표팀(U-15 · U-18 · U-21) 경력
  const ntY = (() => { const m = new Map(), bk = n => { const k = +((/U-?(\d+)/.exec(n || '') || [])[1] || 0); return k && k <= 16 ? 'U-15' : k && k <= 19 ? 'U-18' : 'U-21'; };
    const put = (cn, p, g) => { const k = bk(cn), x = m.get(k) || { lab: k, apps: 0, g: 0 }; if (p) { x.apps++; x.g += g || 0; } m.set(k, x); };
    for (const r of s.hist || []) for (const x of r.log || []) if (x.c === 'ntY') put(x.cn, x.p, x.g);
    for (const mm of (s.ss && s.ss.matches) || []) if (mm.comp === 'ntY' && mm.played) put(mm.compName, 1, mm.st ? mm.st.goals : 0);
    return ['U-15', 'U-18', 'U-21'].map(k => m.get(k)).filter(x => x && x.apps); })();
  if (U.pfCareer && path.length) { try { side.append(tag(U.pfCareer(s, 'ME', Object.assign({}, P, { ntY }), path, seasons), 'car')); } catch (e) { console.error(e); } }
  const tr = trophySec(s); if (tr) side.append(tag(tr, 'car'));
  side.append(...awardSec(s).map(x => tag(x, 'car')));
  if (RP && RP.awards.length) side.append(tag(h('div', { class: 'sec' }, h('h3', null, '수상 (게임 이전)'), h('div', { class: 'in chg' }, ...RP.awards.map(t => h('span', { class: 'chip gold' }, U.linkify ? U.linkify(t) : t)))), 'car')); // v73: 부상 이력은 부상 탭으로
  // v73: 선수 카드·사진 기록은 '카드 컬렉션' 탭으로 옮김
  // 그 탭에 보일 게 없으면 (예: 부상 이력 없음) 안내
  for (const k of ['ov', 'st', 'car', 'inj']) if (![...main.children, ...side.children].some(el => el.dataset.pt === k)) main.append(tag(h('div', { class: 'sec' }, h('div', { class: 'empty' }, k === 'st' ? '이번 시즌 경기 기록이 아직 없습니다.' : k === 'inj' ? '부상 이력이 없습니다.' : '기록이 없습니다.')), k));
  return root;
}
U.wcProfile = wcProfile;
{ const pf0 = U.pages.profile; U.pages.profile = function () { const s = S(); return s && s.wc ? wcProfile() : pf0.apply(this, arguments); }; }

// ================= 내 경기 (출전 기록을 한눈에) =================
// 한 줄: 날짜 · 대회 · 상대(홈/원정) · 점수 · 출전(선발/교체 분) · 골·도움 · 평점
U.wcMyRow = function (m, onOpen) {
  const s = S(), w = s.w, res = m.gf > m.ga ? 'W' : m.gf < m.ga ? 'L' : (m.pens === 'W' ? 'W' : m.pens === 'L' ? 'L' : 'D');
  const nt = m.comp === 'nt' || m.comp === 'ntY', oc = !nt ? w.clubs[m.opp] : null;
  const st = m.st || {}, mins = m.played ? (st.min || m.min || 0) : 0;
  const play = !m.played ? h('span', { class: 'wcmp no' }, m.why || '미출전') : h('span', { class: 'wcmp' + (m.start ? ' st' : ' sb') }, (m.start ? `선발 ${mins}'` : `교체 ${mins}'`) + (m.pp && !nt ? ` · ${m.pp}` : ''));
  const ev = m.evm || m.em || null, tms = k => ev ? ev.filter(x => k.includes(x[1])).map(x => (U.fmtMin ? U.fmtMin(x[0]) : x[0] + "'")) : [];
  const gl = st.goals || m.g || 0, as = st.assists || m.a || 0;
  const ga = m.played ? [gl ? `⚽ ${gl}골${tms('gp').length ? ' ' + tms('gp').join(' ') : ''}` : '', as ? `🅰 ${as}도움${tms('a').length ? ' ' + tms('a').join(' ') : ''}` : '', st.red ? `🟥 퇴장${tms('r').length ? ' ' + tms('r')[0] : ''}` : '', m.injury ? `부상 ${m.injury.days}일` : ''].filter(Boolean).join(' · ') : '';
  const rtEl = m.played && m.rating ? U.rt1(m.rating) : h('span', { class: 'rt r0' }, '–'); // v77: 평점 이유는 경기 상세의 선수 화면에서
  return h('div', { class: 'wcmrw' }, h('div', { class: 'wcmr' + (m.played ? '' : ' np') + (onOpen ? ' click' : ''), onclick: onOpen || null },
    h('span', { class: 'mute d' }, C.fmtDate(m.d)), U.compTag ? U.compTag(m.comp, m.compName, U.mTag ? U.mTag(s, m) : m.stage) : h('span', null, m.compName),
    h('span', { class: 'o' }, nt ? U.natCrest(m.opp, 16) : crest(oc || null, 16), h('b', null, m.oppName), h('small', { class: 'mute' }, m.home == null ? ' 중립' : m.home ? ' 홈' : ' 원정')),
    h('span', { class: 'res ' + res }, `${m.gf}-${m.ga}`, m.pens ? U.pkB() : null, m.et ? U.etB() : null), play, h('span', { class: 'ga' }, ga), rtEl));
};
// v78: 지금 시즌 보관소에 없으면(세계 시즌이 먼저 넘어간 리그 개막 즈음 등) 지난 시즌 보관소까지 찾아본다
const openMine = m => () => { const s = S(); let o = null; try { o = findMatch(s, m); } catch (e) { console.error(e); } if (o) return U.showMatch(o); findOld(s, m, o2 => { if (!o2) o2 = U.recMatch(m); if (o2) U.showMatch(o2); else toast(m.comp === 'youth' ? '유스 경기는 상세 기록이 없습니다.' : m.comp === 'nt' || m.comp === 'ntY' ? '이 대표팀 경기는 상세 기록을 찾지 못했습니다.' : '이 경기의 상세 기록을 찾지 못했습니다.'); }); };
function findOld(s, m, cb) {
  if (!m || ['youth', 'nt', 'ntY'].includes(m.comp) || !U.withMx || !U.clubFx) return cb(null);
  const club = m.club || (s.ss && s.ss.club) || s.car.club, [yy, mm] = C.ymd(m.d), ys = [...new Set([s.ss && s.ss.year, mm >= 7 ? yy : yy - 1, s.w.year - 1, yy].filter(y => y != null && y !== s.w.year))];
  const tryY = i => { if (i >= ys.length) return cb(null); const src = C.wLabel(ys[i]); const go = () => { let o = null; try { o = findAt(s, club, m.d, src, m.opp); } catch (e) { console.error(e); } if (o) cb(o); else tryY(i + 1); };
    if (U.mxCached(src)) go(); else if (U.getMx) U.getMx(src).then(x => x ? go() : tryY(i + 1), () => tryY(i + 1)); else U.withMx(src, go); };
  tryY(0);
}
U.wcOpenMine = openMine;
function myPanel() {
  const s = S(); if (!s.ss) return null;
  const v = U.st.wcmine = U.st.wcmine || { all: false };
  const ms = s.ss.matches.slice().reverse(), shown = ms.filter(m => v.all || m.played || m.bench);
  const pro = ms.filter(m => m.played && !['youth'].includes(m.comp)), t = C.totalAgg(pro);
  const starts = pro.filter(m => m.start).length, bench = ms.filter(m => !m.played && m.bench).length, unused = ms.filter(m => !m.played && !m.bench && m.comp !== 'youth').length;
  return h('div', { class: 'panel' }, h('div', { class: 'ph', style: { padding: '12px 16px' } }, h('b', null, '이번 시즌 내 경기'), h('div', { style: { display: 'flex', gap: '6px' } }, seg([[false, '명단 포함'], [true, '전체']], v.all, k => { v.all = k; U.stay(); }), h('button', { class: 'btn ghost sm', onclick: () => U.setTab('mx') }, '전체 기록'))),
    !+U.wOpt('mine', 'sum') ? null : h('div', { class: 'wcmsum' }, ...[['출전', `${pro.length}`], ['선발', `${starts}`], ['벤치', `${bench}`], ['명단 제외', `${unused}`], ['골', t.goals], ['도움', t.assists], ['평균 평점', t.rated ? C.avgRating(t).toFixed(2) : '-']].map(([l, x]) => h('div', null, h('span', { class: 'lbl' }, l), h('b', null, x)))),
    shown.length ? h('div', { class: 'wcml' }, ...shown.slice(0, +U.wOpt('mine', 'n')).map(m => U.wcMyRow(m, openMine(m)))) : h('div', { class: 'mute', style: { padding: '4px 16px 14px', fontSize: '13px' } }, ms.length ? '아직 출전한 경기가 없습니다.' : '아직 치른 경기가 없습니다.'),
    shown.length ? h('div', { class: 'mute', style: { padding: '0 16px 12px', fontSize: '12px' } }, (shown.length > +U.wOpt('mine', 'n') ? `최근 ${U.wOpt('mine', 'n')}경기 · 전체 ${shown.length}경기는 '전체 기록'에서 · ` : '') + '경기를 누르면 상세 · 선수 칸을 누르면 평점 이유') : null);
}
U.wcMyPanel = myPanel;

// ================= 이적 협상 · 직접 제안 · 지원 스태프 (v42) =================
const WPCT = [[.9, '90%'], [1, '100%'], [1.15, '115%'], [1.3, '130%'], [1.5, '150%'], [1.75, '175%']];
function askBox(s, base, init, onChange) {
  const a = Object.assign({ role: init.role, pct: 1, years: init.years }, init.a || {});
  const roleSeg = seg(WC().ROLES.map(r => [r, C.ROLELABEL[r]]), a.role, k => { a.role = k; onChange(a); });
  const wl = h('b', { class: 'num' }, U.wageTxt(Math.round(base * a.pct / 100) * 100));
  const wSeg = seg(WPCT.map(([k, l]) => [k, l]), a.pct, k => { a.pct = k; wl.textContent = U.wageTxt(Math.round(base * a.pct / 100) * 100); onChange(a); });
  const ySeg = seg([1, 2, 3, 4, 5].map(y => [y, y + '년']), a.years, k => { a.years = k; onChange(a); });
  return { a, el: h('div', { class: 'wcneg' }, h('span', { class: 'lbl' }, '역할'), roleSeg, h('span', { class: 'lbl' }, '주급'), h('div', { style: { display: 'grid', gap: '4px' } }, wSeg, h('div', { class: 'mute', style: { fontSize: '12px' } }, '요구액 ', wl, ` (구단 기준 대비)`)), h('span', { class: 'lbl' }, '계약 기간'), ySeg) };
}
const askOf = (a, base) => ({ role: a.role, wage: Math.round(base * a.pct / 100) * 100, years: a.years });
const termTxt = x => `${C.ROLELABEL[x.role]} · ${U.wageTxt(x.wage)} · ${x.years}년`;
const NEGNOTE = '주급을 낮게 받으면 합의는 쉽지만 구단은 그만큼 싼 자원으로 봅니다. 높게 받으면 출전 기대와 팬의 눈높이도 함께 올라갑니다. 약속받은 역할과 실제가 다르면 문제가 됩니다.';
U.wcNeg = function (i) {
  const s = S(), o = s.offers[i]; if (!o) return;
  const c = s.w.clubs[o.club], ng = WC().negInit(s, o), base = ng.w0;
  return overlay(close => {
    const res = h('div');
    const box = askBox(s, base, { role: o.role, years: o.years }, () => {});
    const send = () => {
      const r = WC().negAsk(s, o, askOf(box.a, base));
      if (r.ok) res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, '합의했습니다'), h('span', { class: 'mute' }, termTxt(o)), h('span', { class: 'mute', style: { fontSize: '12px' } }, '이적 제안 목록에서 수락하면 입단합니다.'), h('button', { class: 'btn sm', style: { justifySelf: 'start' }, onclick: () => { U.save(); close(); U.stay(); } }, '확인')));
      else if (r.gone) res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, '협상이 끝났습니다'), h('span', { class: 'mute' }, r.why), h('button', { class: 'btn sm', style: { justifySelf: 'start' }, onclick: () => { U.save(); close(); U.stay(); } }, '닫기')));
      else res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, '구단의 수정안'), h('span', { class: 'mute' }, r.why), h('div', null, termTxt(r.counter)),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn sm', onclick: () => { WC().negTake(s, o); U.save(); close(); U.stay(); toast('수정안으로 합의했습니다. 목록에서 수락하면 입단합니다.'); } }, '수정안 받아들이기'), h('button', { class: 'btn ghost sm', onclick: () => res.replaceChildren() }, '다시 제시하기'), h('button', { class: 'btn ghost sm', onclick: () => { U.save(); close(); U.stay(); } }, '그만두기'))));
    };
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '이적 협상'), h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, crest(c, 32), h('div', null, h('h2', { style: { margin: 0 } }, c.name), h('div', { class: 'mute', style: { fontSize: '12.5px' } }, `${(s.w.lg[c.lg] || {}).name || ''} · 구단 제시: ${termTxt({ role: ng.r0 === o.role ? o.role : o.role, wage: base, years: ng.y0 })}`)))),
      h('div', { class: 'body' }, box.el, h('p', { class: 'mute', style: { margin: 0, fontSize: '12px' } }, NEGNOTE), h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn', onclick: send }, '조건 제시'), h('button', { class: 'btn ghost', onclick: () => close() }, '닫기')), res)];
  }, { cls: 'wcev', keep: true });
};
function clubSource(w, q) {
  q = (U.fold ? U.fold(q) : q.toLowerCase()); if (q.length < 1) return [];
  const f = t => (U.fold ? U.fold(t) : String(t || '').toLowerCase());
  return Object.values(w.clubs).filter(c => c.lg && (f(c.name).includes(q) || f(c.en).includes(q))).map(c => ({ c, sc: (f(c.name).startsWith(q) || f(c.en).startsWith(q) ? 2 : 1) + c.str / 100 })).sort((a, b) => b.sc - a.sc).slice(0, 12)
    .map(({ c }) => ({ label: c.name, sub: `${(w.lg[c.lg] || {}).name || ''} · 전력 ${c.str.toFixed(1)}`, el: crest(c, 16), id: c.id }));
}
U.wcDirect = function () {
  const s = S(), w = s.w;
  return overlay(close => {
    const card = h('div'), res = h('div');
    let cid = null, box = null, base = 0;
    const pickC = id => {
      cid = id; const c = w.clubs[id]; C.materialize(w, c); base = WC().baseWage(s, c);
      const r0 = C.roleAt(s, c);
      box = askBox(s, base, { role: r0, years: s.p.age >= 31 ? 1 : 3 }, () => {});
      card.replaceChildren(h('div', { class: 'wcdc' }, crest(c, 36), h('div', null, h('b', null, c.name), h('div', { class: 'mute', style: { fontSize: '12.5px' } }, `${(w.lg[c.lg] || {}).name || ''} · 전력 ${c.str.toFixed(1)} · 내 예상 역할 ${C.ROLELABEL[r0]} · 이 구단 기준 주급 ${U.wageTxt(base)}`))), box.el,
        h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn', onclick: send }, '제안 보내기')));
      res.replaceChildren();
    };
    const send = () => {
      if (!cid) return;
      const r = WC().direct(s, cid, askOf(box.a, base)), c = w.clubs[cid];
      U.save();
      if (r.no) { res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, `${c.name}: 관심 없음`), h('span', { class: 'mute' }, r.why), h('span', { class: 'mute', style: { fontSize: '12px' } }, `남은 직접 제안 ${WC().directLeft(s)}번`))); return; }
      if (r.ok) res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, `${c.name}이(가) 조건을 받아들였습니다`), h('span', { class: 'mute' }, termTxt(r.o)), h('span', { class: 'mute', style: { fontSize: '12px' } }, r.o.acc === false ? '현 구단은 아직 이적료 제안을 거절한 상태입니다. 목록에서 이적 요청을 할 수 있습니다.' : '이적 제안 목록에서 수락하면 입단합니다.'), h('button', { class: 'btn sm', style: { justifySelf: 'start' }, onclick: () => { close(); U.stay(); } }, '확인')));
      else if (r.gone) res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, `${c.name}: 협상 결렬`), h('span', { class: 'mute' }, r.why)));
      else res.replaceChildren(h('div', { class: 'result neu' }, h('b', null, `${c.name}의 수정안`), h('span', { class: 'mute' }, r.why || ''), h('div', null, termTxt(r.counter)),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn sm', onclick: () => { WC().negTake(s, r.o); U.save(); close(); U.stay(); toast('수정안으로 합의했습니다. 목록에서 수락하면 입단합니다.'); } }, '수정안 받아들이기'), h('button', { class: 'btn ghost sm', onclick: () => { close(); U.stay(); } }, '목록에서 계속 협상'))));
    };
    const ac = U.acInput ? U.acInput({ placeholder: '구단 이름 (영문도 가능)', source: q => clubSource(w, q), onPick: x => pickC(x.id), onCommit: () => {} }) : h('div', { class: 'mute' }, '검색을 쓸 수 없습니다.');
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, `구단에 직접 제안 · 남은 횟수 ${WC().directLeft(s)}번`), h('h2', null, '어느 구단에 가고 싶나요?')),
      h('div', { class: 'body' }, ac, card, h('p', { class: 'mute', style: { margin: 0, fontSize: '12px' } }, NEGNOTE + ' 직접 제안을 보내면 지금 구단도 그 사실을 알게 됩니다.'), res)];
  }, { cls: 'wcev', keep: true });
};
function supPanel(s, only) {
  const W = s.wc, SUP = WC().SUP, U0 = W.sup || {};
  return h('div', { class: 'panel' }, h('div', { class: 'ph', style: { padding: '12px 16px' } }, h('b', null, only && only.length === 1 && only[0] === 'med' ? '의료 스태프' : '지원 스태프'), h('span', { class: 'mute', style: { fontSize: '12px' } }, `재산 ${C.fmtEUR(Math.max(0, s.p.money || 0))} · 주급 ${s.car.wage ? U.wageTxt(s.car.wage) : '-'}`)),
    h('div', { style: { display: 'grid', gap: '6px', padding: '0 16px 14px' } },
      ...Object.keys(SUP).filter(k => k !== 'agent' && (!only || only.includes(k))).map(k => { const lv = WC().supLv(s, k), T = WC().SUPT[k] || [];
        return h('div', { class: 'wcsup tier' }, h('div', null, h('b', null, lv ? `${SUP[k][0]} · ${T[lv - 1] || WC().TIER[lv].l}` : SUP[k][0]), h('small', { class: 'mute' }, SUP[k][1])),
          U.tierSeg(lv, i => `${T[i - 1] || WC().TIER[i].l}\n${C.fmtEUR(Math.round(WC().supCost(s, k, i) / 12))}/월`, v => { const r = WC().supSet(s, k, v || false); if (r.no) toast(r.why); U.save(); U.stay(); })); }),
      h('div', { class: 'mute', style: { fontSize: '11.5px' } }, '한 시즌 비용을 12개월로 나눠 매달 1일에 냅니다. 중단하면 그다음 달부터 나가지 않습니다. 재산이 모자라면 자동으로 끝납니다.')));
}
U.wcSupPanel = supPanel;
// v61: 등급 선택 (없음·기본·고급·최고급) — 위는 등급 이름, 아래는 한 달 비용
// v73: 7단계 — 칸 8개(안 함 + 1~7)를 한 줄 막대로, 고른 단계 이름·비용은 아래 글로
U.tierSeg = (lv, lab, on) => { const n = (C.WC && C.WC.TIERN) || 3, cur = lv ? lab(lv).split('\n') : null;
  return h('div', { class: 'tierseg t7' }, h('div', { class: 'tsbar' }, h('button', { class: 'z' + (!lv ? ' on' : ''), title: '안 함', onclick: () => on(0) }, '×'), ...Array.from({ length: n }, (_, k) => k + 1).map(i => { const [a, b] = lab(i).split('\n'); return h('button', { class: (lv >= i ? 'f' : '') + (lv === i ? ' on' : ''), title: `${i}단계 · ${a} · ${b}`, onclick: () => on(i) }, i); })),
    h('div', { class: 'tslb' }, cur ? h('span', null, h('b', null, `${lv}단계 · ${cur[0]}`), h('small', { class: 'mute' }, ' ' + cur[1])) : h('span', { class: 'mute' }, '안 함'), lv < n ? h('small', { class: 'mute' }, `다음: ${lab(lv + 1).split('\n').join(' ')}`) : null)); };

// ================= 시즌 결산: 능력치 변화 =================
U.wcGrowBox = function (g, anim) {
  const s = S(), lg = s.wc.lastGrow || {}, six1 = WC().six(s.p), six0 = lg.six0 || six1;
  const box = h('div', { class: 'wcgrow' });
  six1.forEach(([k, l, b], i) => { const a = six0[i] ? six0[i][2] : b, d = b - a;
    const v = h('b', { class: 'num' }, anim.shown ? b : a), bar = h('i', { style: { width: (anim.shown ? b : a) + '%', background: U.barCol(b) } });
    box.append(h('div', null, h('span', { class: 'lbl' }, l), h('div', { class: 'bar' }, bar), v, h('span', { class: 'd ' + (d > 0 ? 'up' : d < 0 ? 'dn' : 'dim') }, d ? (d > 0 ? '+' : '') + d : '')));
    if (!anim.shown) setTimeout(() => { U.countUp(v, a, b, 1200); bar.style.width = b + '%'; }, 500); });
  const ev = lg.ev && WC().GEV[lg.ev];
  return [h('div', { class: 'lbl' }, `능력치 변화 · OVR ${g.o0} → ${g.o1}`), ev ? h('div', { class: 'goalbar' }, h('span', { class: 'lbl' }, '이번 시즌'), h('span', null, `${ev[0]} — ${ev[1]}`), h('b', { class: lg.ev === 1 || lg.ev === 4 ? 'up' : 'dn' }, lg.ev === 1 || lg.ev === 4 ? '▲' : '▼')) : null, box].filter(Boolean);
};

// ================= 진행 중: 중계·대화 =================
const pend = { watch: null, ev: [] };
U.wcAfterMatch = m => { const s = S(); if (!s || !s.wc) return; let r; try { r = WC().onMatch(s, m); } catch (e) { console.error(e); return; } if (r.watch) pend.watch = m; if (r.ev) pend.ev.push(r.ev); };
U.wcPending = () => !!(pend.watch || pend.ev.length);
// 내가 뛴 경기의 골·도움·카드 시간 (경기 기록이 저장된 뒤 그 기록에서): m.evm = [[분, 'g'|'p'|'a'|'y'|'r'|'o']]
U.wcAnnot = function (m) {
  const s = S(); if (!m || !m.played || m.evm || m.comp === 'youth' || m.comp === 'ntY') return;
  const st = m.st || {}; if (!(st.goals || st.assists || st.yellow || st.red)) { m.evm = []; return; }
  const o = findMatch(s, m); if (!o || !o.d) return;
  m.evm = (o.d.ev || []).filter(e => e.p === 'ME' || e.a === 'ME').map(e => [e.m, e.p === 'ME' ? (e.k === '2' ? 'r' : e.k) : 'a']).filter(x => 'gpayro'.includes(x[1]));
};
U.wcOnDay = async function (d, stop) {
  if (U.clubReqDay) { try { U.clubReqDay(d); } catch (e) { console.error(e); } }
  if (U.txDay) { try { U.txDay(d); } catch (e) { console.error(e); } }
  { const s0 = S(); const Q = s0 && s0.wc && s0.wc.dq; if (Q && Q.length && WC().build) { const q = Q.shift(); const b = WC().build(s0, q.id, q); if (b) pend.ev.push(b); } } // v79.9: 감독 면담
  if (U.inboxAsk && U.inboxNew(S()).some(x => !x.shown)) { let r = null; try { r = await U.inboxAsk(); } catch (e) { console.error(e); } if (r === 'stop') stop(); }
  if (S().ss) for (const m of S().ss.matches) if (m.d === d && m.played && !m.evm) { try { U.wcAnnot(m); } catch (e) { console.error(e); } }
  if (pend.watch) { const m = pend.watch; pend.watch = null; let r = null; try { r = await U.wcLive(m); } catch (e) { console.error(e); } if (r === 'stop') stop(); }
  while (pend.ev.length) { const b = pend.ev.shift(); let r = null; try { r = await U.wcEvent(b); } catch (e) { console.error(e); } if (r === 'stop') stop(); }
};
// 대화·사건 (진행이 잠시 멈춘다)
U.wcEvent = function (b) {
  const s = S();
  return overlay(close => {
    const body = h('div', { class: 'body' });
    const opts = h('div', { class: 'opts' });
    // 갈림길만 보여 준다: 결과·확률·색 없음 (선택하면 보이지 않는 확률로 갈린다)
    b.opts.forEach((o, i) => opts.append(h('button', { class: 'opt', onclick: () => choose(i) }, h('div', { class: 't' }, o.label), h('div', { class: 'd' }, o.desc || ''))));
    body.append(h('p', { class: 'mute', style: { margin: 0 } }, b.desc), opts);
    // X·Esc·뒤로: 고르기 전에는 안내만 (이 대화는 골라야 진행된다), 고른 뒤에는 '여기서 멈추기'와 같다
    let picked = false;
    close.x = () => { if (picked) close('stop'); else U.toast('선택지를 하나 골라야 진행됩니다.'); };
    const choose = i => {
      if (picked) return; picked = true;
      [...opts.children].forEach((c, k) => { c.style.pointerEvents = 'none'; if (k !== i) c.style.opacity = '.35'; else c.classList.add('picked'); });
      let log;
      try { log = C.resolveEvent(s, b, i); if (s.ss) C.updateRole(s); } catch (e) { console.error(e); log = { chip: '선택을 기록했습니다', text: '' }; }
      if (U.save) try { U.save(); } catch (e) { console.error(e); }
      body.append(h('div', { class: 'result neu' }, h('b', null, log.chip), log.text ? h('span', { class: 'mute', style: { fontSize: '13px' } }, log.text) : null,
        log.six && log.six.length ? h('div', { class: 'chg' }, ...log.six.map(([k, v]) => h('span', { class: 'chip' }, `${k} ${v > 0 ? '+' : ''}${v}`))) : null,
        log.fx && log.fx.length ? h('div', { class: 'chg evfx' }, ...log.fx.map(([t, g]) => h('span', { class: 'chip' + (g > 0 ? ' good' : g < 0 ? ' bad' : '') }, t))) : null,
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn sm', onclick: () => close('go') }, '계속 진행'), h('button', { class: 'btn ghost sm', onclick: () => close('stop') }, '여기서 멈추기'))));
    };
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, `${fmtD(s.w.cal.d)} · ${(s.w.clubs[s.car.club] || {}).name || ''}`), h('h2', null, b.title)), body];
  }, { cls: 'wcev', keep: true });
};

// ----- 라이브 중계 (FotMob식: 시계·이벤트·실시간 통계·내 평점) -----
function findAt(s, clubId, d, src, opp) {
  if (!U.clubFx) return null;
  const items = U.clubFx(s, clubId, src || 'live') || [];
  const it = items.filter(x => !x.pend && x.open && x.d === d && (!opp || x.a === opp || x.b === opp))[0];
  if (!it) return null;
  let o = null; const orig = U.showMatch; U.showMatch = x => { o = x; };
  try { it.open(); } catch (e) { console.error(e); } finally { U.showMatch = orig; }
  return o;
}
// 내 경기 기록(커리어 공통)에서 경기 상세 열기: 지난 시즌은 경기 보관소를 불러온 뒤
U.openMyMatch = function (clubId, d, wy) {
  const s = S(), live = wy == null || (s.w.cal && wy === s.w.year), src = live ? 'live' : C.wLabel(wy);
  const recOf = () => { const L = live ? ((s.ss && s.ss.matches) || []).filter(m => m.d === d) : [].concat(...(s.hist || []).filter(r => r.y === wy || r.y == null).map(r => (r.log || []).filter(x => x.d === d && (!clubId || !x.cl || x.cl === clubId)).map(x => Object.assign({ club: x.cl || r.club }, x)))); const m = L.find(z => z.mx); return m ? U.recMatch(m) : null; };
  const go = () => { const o = findAt(s, clubId, d, src) || recOf(); if (o) U.showMatch(o); else toast('이 경기는 상세 기록이 없습니다.'); };
  if (live || U.mxCached(src)) go(); else if (!(s.w.mxKeys || []).includes(src)) go(); else { toast('경기 기록을 불러오는 중…', 1500); U.withMx(src, go); }
};
// v79.4: 내 경기 기록에 남긴 상세 기록(이벤트·명단)으로 경기 상세 열기 — 시즌 보관 기록이 없거나 찾지 못할 때
U.recMatch = function (m) {
  const s = S(), w = s.w; if (!m || !m.mx || !m.mx.l || !w.cal || !C.calDict) return null;
  const x = m.mx, comp = m.comp || m.c, nat = comp === 'nt', me = nat ? s.p.nat : (m.club || m.cl || (s.ss && s.ss.club)), opp = m.opp || m.oi; if (!me || !opp) return null;
  const a = x.s ? opp : me, b = x.s ? me : opp, ga = x.s ? m.ga : m.gf, gb = x.s ? m.gf : m.ga;
  const pw = m.pens || m.pen ? ((m.pens || m.pen) === 'W' ? me : opp) : null;
  let d = null; try { d = C.MD.decode({ P: C.calDict(w).P }, [m.stage || m.s || '', a, b, ga, gb, x.e, x.l, pw, m.d].concat(x.et ? [1] : [])); } catch (e) { console.error(e); return null; }
  if (!d || !d.ln || !d.ln.length) return null;
  const cn = m.compName || m.cn || (nat ? 'A매치' : ''), stg = m.stage || m.s || '';
  return { title: `${cn}${stg ? ' · ' + stg : ''} · ${C.fmtDateY ? C.fmtDateY(m.d) : m.d}`, a, b, ga, gb, pw, d, nat, key: `R|${m.d}|${a}|${b}`, ctx: { date: m.d } };
};
// 대표팀 경기 (A매치·국제 대회): 그날 기록된 행에서 찾는다 (v46)
function findNt(s, m) {
  const w = s.w, nat = s.p.nat, cal = w.cal; if (!cal || !C.MD) return null;
  const st = U.liveSt ? U.liveSt() : null;
  const hit = (rows, title, key) => { const r = (rows || []).find(x => x[8] === m.d && (x[1] === nat || x[2] === nat) && (x[1] === m.opp || x[2] === m.opp)); if (!r) return null; return { title: `${title} · ${r[0]} · ${C.fmtDateY(r[8])}`, a: r[1], b: r[2], ga: r[3], gb: r[4], pw: r[7] || null, d: C.MD.decode(st, r), nat: true, key: key + '|' + r[1] + '|' + r[2] + '|' + r[0] }; };
  for (const k in cal.intl || {}) { const T = cal.intl[k]; const x = hit((cal.h[k] || {}).rows, `${T.n} ${T.y}`, 'I|' + T.k + '|' + T.y); if (x) return x; }
  for (const k in cal.h) if (k.startsWith('A:')) { const c = k.split(':')[1]; const x = hit(cal.h[k].rows, (C.TDEF && C.TDEF[c] && C.TDEF[c].name) || 'A매치', 'A|' + k); if (x) return x; }
  if (st && st.INTL) for (const k in st.INTL) { const x = hit(st.INTL[k], (C.TDEF && C.TDEF[k] && C.TDEF[k].name) || k, 'S|' + k); if (x) return x; }
  return null;
}
function findMatch(s, m, cache) {
  if (m && m.comp === 'nt') { try { return findNt(s, m); } catch (e) { console.error(e); return null; } }
  if (!U.clubFx || !s.ss) return null;
  const items = (cache && cache.fx) || U.clubFx(s, m.club || s.ss.club, 'live') || []; if (cache) cache.fx = items;
  const it = items.filter(x => x && !x.pend && x.open && x.d === m.d && (x.a === m.opp || x.b === m.opp))[0];
  if (!it) return null;
  let o = null; const orig = U.showMatch; U.showMatch = x => { o = x; };
  try { it.open(); } catch (e) { console.error(e); } finally { U.showMatch = orig; }
  return o;
}
// 장면 재현 준비 (v51): 팀 색·이름·출전 명단과, 기록 항목 → 장면 인자 변환. 중계·하이라이트 모음·명장면이 같이 쓴다
function sceneCtx(s, o, ms) {
  const w = s.w;
  const tnm = sd => { if (o.nat) return C.natName(sd ? o.b : o.a); const c = w.clubs[sd ? o.b : o.a] || {}; return c.short || c.name || ''; };
  const col = [U.teamColor ? U.teamColor(o.a, o.nat, 0) : '#4a8', U.teamColor ? U.teamColor(o.b, o.nat, 1) : '#a48'];
  { const rgb = x => { const c = String(x || '#888').replace('#', '').padEnd(6, '0'); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) || 0); }, dist = (a, b) => { const A = rgb(a), B = rgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
    if (dist(col[0], col[1]) < 90) col[1] = dist(col[0], '#5fa8ff') > 90 ? '#5fa8ff' : '#e9ecf1'; }
  const RT = ms && ms.PL && U.scenePopup ? [0, 1].map(sd => ({ col: col[sd], name: tnm(sd), fm: ms.fm && ms.fm[sd], ln: ms.PL[sd].map(p => ({ id: p.id, pos: p.pos, role: p.role, sl: p.sl, on: p.on, off: p.off })) })) : null;
  const shots = ms && ms.shots ? ms.shots : [];
  const RES = { '선방': 'save', '빗나감': 'miss', '골대': 'post', '막힘': 'block' };
  const kev = x => {
    if (!RT) return null;
    if (x.k === 'goal' && x.e) { const e = x.e, sh = shots.find(z => z.s === e.s && z.m === e.m && z.p === e.p && z.res === '골'); return { m: x.m, atk: e.s, cap: { p: e.p, a: e.a, k: e.k }, args: U.sceneArgs({ m: e.m, p: e.p, a: e.a, k: e.k, sh: sh ? { dx: sh.dx, dy: sh.dy, sit: sh.sit, type: sh.type } : null }, e.s) }; }
    if (x.k === 'r' && x.e) return { m: x.m, atk: 1 - x.e.s, cap: { p: x.e.p }, args: { kind: 'red', foul: x.e.p } };
    // v76: 경고(옐로카드)는 다시보기 없음
    if (x.k === 'chance' && x.sh && x.sh.p) { const z = x.sh; return { m: z.m, atk: z.s, res: RES[z.res] || 'miss', cap: { p: z.p }, args: U.sceneArgs({ m: z.m, p: z.p, a: z.as, k: 'g', res: z.res, sh: { dx: z.dx, dy: z.dy, sit: z.sit, type: z.type } }, z.s) }; }
    return null;
  };
  const score = (t, ev) => { let a = 0, b = 0; for (const e of ev || []) if ('gpo'.includes(e.k) && e.m <= t) { if (e.s === 0) a++; else b++; } return [a, b]; };
  return { tnm, col, RT, kev, score, shots };
}
// 한 경기의 내 장면 목록 (골·도움·결정적 기회·내 슈팅·카드) → 팝업 재생 목록 항목
U.wcMyScenes = function (m, opt) {
  const s = S(); opt = opt || {};
  const o = findMatch(s, m, opt.cache); if (!o || !o.d) return [];
  let ms = null; try { ms = U.matchMs(o); } catch (e) { console.error(e); return []; }
  const CX = sceneCtx(s, o, ms); if (!CX.RT) return [];
  const nameOf = id => C.MD && C.MD.nameOf ? C.MD.nameOf(id, s) : String(id), d = o.d, out = [];
  const vs = `${CX.tnm(0)} ${o.ga != null ? o.ga : ''}${o.ga != null ? '–' : 'vs'}${o.gb != null ? o.gb : ''} ${CX.tnm(1)}`.replace(/\s+/g, ' ');
  const add = (x, lab) => { const k = CX.kev(x); if (!k) return; const clock = U.fmtMin ? U.fmtMin(x.m, x.et) : x.m + "'"; out.push({ m: x.m, kind: lab, teams: CX.RT, key: o.key || '', title: `${C.fmtDateY ? C.fmtDateY(m.d) : m.d} · ${vs}`, sub: `${clock} ${lab}`, ev: Object.assign(k, { score: CX.score(x.m - .01, d.ev), clock }), date: m.d, opp: m.opp }); };
  for (const e of d.ev || []) {
    if ('gpo'.includes(e.k) && (e.p === 'ME' || e.a === 'ME') && e.k !== 'o') add({ m: e.m, k: 'goal', e }, e.p === 'ME' ? (e.k === 'p' ? 'PK 골' : '골') : '도움');
    else if (opt.cards && (e.k === 'r' || e.k === '2') && e.p === 'ME') add({ m: e.m, k: 'r', e }, '퇴장');
  }
  if (opt.chances !== false) for (const z of CX.shots) if (z.p === 'ME' && z.res !== '골' && (z.big || z.res === '골대')) add({ m: z.m, k: 'chance', sh: z }, z.res === '골대' ? '골대' : '결정적 기회');
  out.sort((a, b) => a.m - b.m);
  return out;
};
U.wcFindMatch = (m) => findMatch(S(), m);
// 날짜로 내 경기 찾기 (이번 시즌 → 지난 시즌 기록): 피드·일지처럼 날짜만 아는 항목에서 (v52)
U.mineAt = function (d) {
  const s = S(); if (!d) return null;
  const m = s.ss && s.ss.matches.find(z => z.d === d && z.comp !== 'youth' && z.comp !== 'ntY'); if (m) return () => U.openMine(m);
  for (const r of s.hist || []) { const x = (r.log || []).find(z => z.d === d && z.c !== 'youth' && z.c !== 'ntY'); if (x) return () => (x.c === 'nt' || x.comp === 'nt') && U.openMine ? U.openMine(Object.assign({}, x, { comp: 'nt' })) : U.openMyMatch(r.club, d, r.y); }
  return null;
};
// 내 경기 한 줄 → 경기 상세 팝업 (달력 기록·진행 줄·내 경기 목록 공통, v52)
U.openMine = function (m) {
  const s = S(); if (!m) return;
  if (m.comp === 'youth' || m.comp === 'ntY') { toast('유스·연령별 경기는 상세 기록이 없습니다.'); return; }
  let o = null; try { o = findMatch(s, m); } catch (e) { console.error(e); }
  if (o) { U.showMatch(o); return; }
  { const r = U.recMatch(m); if (r) { U.showMatch(r); return; } }
  if (m.comp !== 'nt' && s.ss && U.openMyMatch) { U.openMyMatch(m.club || s.ss.club, m.d); return; }
  toast('이 경기는 상세 기록이 없습니다.');
};
// 경기 기록 화면의 이벤트 줄 ▶ (경고·퇴장 등): 그 장면 하나를 팝업으로
U.openMatchScene = function (o, x) {
  const s = S(); let ms = null; try { ms = U.matchMs(o); } catch (e) { console.error(e); return; }
  const CX = sceneCtx(s, o, ms); if (!CX.RT) return;
  const k = x.e && (x.e.k === 'r' || x.e.k === '2') ? 'r' : x.e && x.e.k === 'y' ? 'y' : x.k;
  const ev = CX.kev(Object.assign({}, x, { k })); if (!ev) return;
  const clock = U.fmtMin ? U.fmtMin(x.m, x.et) : x.m + "'";
  U.scenePopup({ teams: CX.RT, key: o.key || '', nameOf: id => C.MD && C.MD.nameOf ? C.MD.nameOf(id, s) : String(id), title: '장면 다시보기', sub: `${CX.tnm(0)} vs ${CX.tnm(1)} · ${clock}`, ev: Object.assign(ev, { score: CX.score(x.m - .01, o.d && o.d.ev), clock }) });
};
const SPD = [[.5, '×0.5'], [1, '×1'], [2, '×2'], [4, '×4'], [8, '×8']];
U.wcLive = async function (m) { const s = S(); const o = findMatch(s, m); if (!o || !o.d) return null; return U.liveMatch(o, m); };
// v68: 어떤 경기든 중계로 — m(내 경기 기록)이 없으면 내 선수 칸 없이 (관전 모드·남의 경기)
U.liveMatch = async function (o, m) {
  const s = S(), w = s.w; if (!o || !o.d) return null; const mine = !!(m && s.p && (s.ss || o.nat)); m = m || {};
  const spdBox = s.wc || (U.st.lv = U.st.lv || {});
  let ms = null; try { ms = U.matchMs(o); } catch (e) { console.error(e); }
  const d = o.d, side = !mine ? 0 : o.nat ? (o.a === s.p.nat ? 0 : 1) : o.a === s.ss.club ? 0 : 1;
  const nameOf = id => C.MD && C.MD.nameOf ? C.MD.nameOf(id, s) : String(id);
  const meIn = mine && d.ln ? (d.ln[side] || []).find(x => x.id === 'ME') : null, meBench = mine && !meIn && d.bn && (d.bn[side] || []).includes('ME');
  // 타임라인
  const T = [];
  for (const e of d.ev || []) {
    if ('gpo'.includes(e.k)) T.push({ m: e.et ? 100 + e.m - 90 : e.m, s: e.s, et: e.et, k: 'goal', e, pid: e.p, aid: e.a, pre: e.k === 'o' ? '자책골 · ' : '', suf: e.k === 'p' ? ' (PK)' : '', t: e.k === 'o' ? `자책골 · ${nameOf(e.p)}` : `${nameOf(e.p)}${e.k === 'p' ? ' (PK)' : ''}`, sub: e.a ? `도움 ${nameOf(e.a)}` : '', me: e.p === 'ME' || e.a === 'ME' });
    else if (e.k === 'y') T.push({ m: e.m, s: e.s, k: 'y', e, pid: e.p, t: nameOf(e.p), sub: '경고', me: e.p === 'ME' });
    else if (e.k === 'r' || e.k === '2') T.push({ m: e.m, s: e.s, k: 'r', e, pid: e.p, t: nameOf(e.p), sub: e.k === '2' ? '경고 누적 퇴장' : '퇴장', me: e.p === 'ME' });
  }
  if (d.ln) for (let sd = 0; sd < 2; sd++) for (const x of d.ln[sd] || []) if (!x.start && x.on > 0) { const q = (d.ln[sd] || []).find(y => y !== x && !y.r && y.sl === x.sl && (y.off === x.on || (x.on > 90 && y.off >= 90 && y.off < x.on))); T.push({ m: x.on, s: sd, k: 'sub', pid: x.id, t: nameOf(x.id), sub: q ? `교체 투입 · ${nameOf(q.id)} 아웃` : '교체 투입', me: x.id === 'ME' }); } // v76: 나간 선수 이름도
  const shots = ms && ms.shots ? ms.shots.slice().sort((a, b) => a.m - b.m) : [];
  for (const x of shots) if (x.res !== '골' && (x.big || x.p === 'ME' || x.res === '골대')) T.push({ m: x.m, s: x.s, k: 'chance', sh: x, pid: x.p || null, t: x.p ? nameOf(x.p) : '', sub: x.res === '골대' ? '골대 강타' : x.big ? `결정적 기회 · ${x.res}` : `슈팅 · ${x.res}`, me: x.p === 'ME' });
  T.sort((a, b) => a.m - b.m || (a.k === 'goal') - (b.k === 'goal'));
  // 골 장면 다시보기 (v45)
  const CX = sceneCtx(s, o, ms), tnm = CX.tnm;
  const rpl = e => { if (!U.goalReplay || !U.replayData || !ms) return; try { const R0 = U.replayData(d, ms, [tnm(0), tnm(1)], [U.teamColor(o.a, o.nat, 0), U.teamColor(o.b, o.nat, 1)]); const i = e ? R0.goals.findIndex(g => g.m === e.m && g.p === e.p && g.s === e.s) : 0; U.goalReplay({ goals: R0.goals, teams: R0.teams, start: Math.max(0, i), auto: !e, key: o.key || '', nameOf, title: o.title || '골 장면', sub: `${tnm(0)} ${o.ga} - ${o.gb} ${tnm(1)}` }); } catch (err) { console.error(err); } };
  const ETM = !!(d.et || m.et); // v55 연장전 경기: 120분까지
  const end = Math.max(ETM ? 121 : 93, ...T.map(x => x.m + 1));
  // 내 평점: 골·도움은 그 순간에, 나머지는 뛴 시간만큼 고르게
  const myR = m.played && m.rating ? m.rating : meIn ? meIn.rt : null, on0 = meIn ? meIn.on || 0 : 0, off0 = meIn ? Math.min(meIn.off || 90, end) : 0;
  const bumps = mine ? T.filter(x => x.me && x.k === 'goal').map(x => [x.m, x.t.startsWith(s.p.name) ? .6 : .35]) : [];
  const bsum = bumps.reduce((a, x) => a + x[1], 0);
  const rAt = t => { if (!myR || t < on0) return null; const fr = clamp01((Math.min(t, off0) - on0) / Math.max(1, off0 - on0)); return Math.max(3, Math.min(10, 6 + bumps.filter(x => x[0] <= t).reduce((a, x) => a + x[1], 0) + (myR - 6 - bsum) * fr)); };
  // 통계 (반 단위 기록을 시간에 맞춰 나눈다)
  const H = ms && ms.H, POS = ms && ms.POS;
  const stat = (t, sd) => {
    const sh = shots.filter(x => x.s === sd && x.m <= t);
    const half = t <= 45 ? 0 : 1, f1 = clamp01(t / 45), f2 = clamp01((t - 45) / 45);
    const part = k => !H ? 0 : Math.round((H[0][sd][k] || 0) * f1 + (t > 45 ? (H[1][sd][k] || 0) * f2 : 0));
    const pos = POS ? (t <= 45 ? POS[0][sd] : Math.round((POS[0][sd] * 45 + POS[1][sd] * (t - 45)) / t)) : 50;
    return { sh: sh.length, sot: sh.filter(x => x.res === '골' || x.res === '선방').length, xg: sh.reduce((a, x) => a + (x.xg || 0), 0), corn: part('corn'), foul: part('foul'), pos, half };
  };
  const score = t => { let a = 0, b = 0; for (const x of T) if (x.k === 'goal' && x.m <= t) { if (x.s === 0) a++; else b++; } return [a, b]; };
  // 내 활약 수치 (실시간): 골·도움·슈팅은 그 순간에, 나머지(패스·드리블·경합·수비)는 뛴 시간에 비례해 쌓인다
  const ST = m.played && m.st ? m.st : null, myShots = shots.filter(x => x.p === 'ME');
  const myLine = t => {
    if (!meIn || !ST || t < on0) return null;
    const fr = clamp01((Math.min(t, off0) - on0) / Math.max(1, off0 - on0)), q = k => Math.round((ST[k] || 0) * fr);
    const gl = T.filter(x => x.me && x.k === 'goal' && x.m <= t && x.t.startsWith(s.p.name)).length, as = T.filter(x => x.me && x.k === 'goal' && x.m <= t && !x.t.startsWith(s.p.name)).length;
    const shN = Math.max(myShots.filter(x => x.m <= t).length, gl), sotN = Math.max(myShots.filter(x => x.m <= t && (x.res === '골' || x.res === '선방')).length, gl);
    const pa = q('passAtt'), po = Math.min(pa, q('passOk')), gk = s.p.pos === 'GK';
    const items = [['출전', `${Math.max(0, Math.round(Math.min(t, off0) - on0))}'`], ['골', gl], ['도움', as], ['슈팅', `${shN}${sotN ? ` (${sotN})` : ''}`], ['패스', pa ? `${po}/${pa}` : '0'], ['키패스', q('chances')], ['드리블', `${q('dribOk')}/${q('dribAtt')}`], ['경합 승리', `${q('duelW')}/${q('duelA')}`], gk ? ['선방', q('saves')] : ['태클·차단', q('tackles') + q('ints')], ['터치', q('touches')]];
    return h('div', { class: 'lvmyst' }, ...items.map(([l, v]) => h('div', null, h('span', { class: 'lbl' }, l), h('b', null, String(v)))));
  };
  const cA = o.nat ? null : w.clubs[o.a], cB = o.nat ? null : w.clubs[o.b];
  const tmark = (sd, sz) => o.nat ? flag(sd ? o.b : o.a, sz) : crest(sd ? cB : cA, sz);
  const col = CX.col;
  // 장면 다시보기 (v50): 이벤트 줄의 ▶ → 팝업에서 터치라인 엔진으로 그 장면 재현 (골·자책골·퇴장·결정적 기회·내 슈팅)
  const RT = CX.RT;
  if (RT) for (const x of T) x.kev = CX.kev(x);
  // v79.4: 실시간 티커 — 경기 상세 '티커'와 같은 장면 카드(해설·경기 전 소개 포함)를 시간에 맞춰 아래에 쌓아 올린다
  let TK = [];
  try { const Bx = U.showMatch(Object.assign({}, o, { _embed: 1, _v: null, _re: null })); TK = [...Bx.querySelectorAll('.fmtl > *')].map((el, i) => ({ t: +el.dataset.t || 0, el, i })); } catch (e) { console.error(e); }
  TK.sort((a, b) => a.t - b.t || a.i - b.i);
  const T0 = Math.min(-1, ...TK.map(x => x.t)) - .6;
  const pens = TK.filter(x => x.el.dataset.ps).length;
  const endT = Math.max(ETM ? 131 : 93, ...T.map(x => x.m + 1), ...TK.map(x => x.t + .5));
  return overlay(close => {
    // v79.5: 처음엔 멈춘 채 '다음'으로 한 장면씩, 배속을 누르면 그 속도로 자동 진행
    // v79.8: 경기 기록 팝업과 같은 화면(점수·득점자·탭) — 티커·라인업·통계·상대 전적을 경기 중에도 보고, 끝나면 그대로 경기 기록이 된다
    let t = TK.length ? TK[0].t : T0, spd = spdBox.speed || 2, playing = false, done = false, timer = null, kk = 0, stick = true, meOpen = !!U.st.lvMeOpen, tab = 'tick', psTxt = '';
    const shut = r => { clearTimeout(timer); if (pill) { pill.remove(); pill = null; } if (U._liveFold === lp) U._liveFold = null; close(r); };
    let pill = null, hidOv = null; // v80: 접을 때 잡아 둔 팝업 — 다른 탭(통계·라인업)에선 feed가 문서에서 떨어져 있어 closest()로 못 찾던 문제
    const restore = () => { if (!pill) return; pill.remove(); pill = null; const ovEl = hidOv || ctlBox.closest('.ov') || feed.closest('.ov'); hidOv = null; if (ovEl) ovEl.style.display = ''; if (U.ovHide) U.ovHide(ctlBox, false); };
    const peek = go => { if (playing) { playing = false; clearTimeout(timer); ctl(); } const ovEl = ctlBox.closest('.ov') || feed.closest('.ov'); if (ovEl && !pill) { hidOv = ovEl; ovEl.style.display = 'none'; if (U.ovHide) U.ovHide(ctlBox, true, restore); pill = h('button', { class: 'lvpill', onclick: restore }, '◀ 중계로 돌아가기', h('small', null, ' 일시정지됨')); document.body.append(pill); } inPeek = true; try { go(); } catch (e) { console.error(e); } inPeek = false; };
    let inPeek = false; const lp = () => { if (inPeek || pill || !ctlBox.isConnected || !ctlBox.closest('.ov')) return; peek(() => {}); }; U._liveFold = lp;
    const pLink = (id, txt) => { if (id == null || id === '') return txt; if (id === 'ME') return h('span', { class: 'lnk', onclick: ev => { ev.stopPropagation(); peek(() => { U.openMe(); }); } }, txt); if (String(id)[0] === '~') return txt; return h('span', { class: 'lnk', onclick: ev => { ev.stopPropagation(); peek(() => U.openPlayer(id)); } }, txt); };
    const tLink = (sd, txt) => { const id = sd ? o.b : o.a; return h('span', { class: 'lnk', onclick: ev => { ev.stopPropagation(); peek(() => o.nat ? U.openNat(id) : U.openClub(id)); } }, txt); };
    const shut0 = shut;
    close.x = () => { if (pill) { restore(); return; } shut0('go'); }; // X·Esc·뒤로 = '나가기' (진행은 계속). 접혀 있으면 다시 펼치기
    const clock = h('div', { class: 'lvclock' }), sc = h('div', { class: 'lvscore' }), psEl = h('div', { class: 'mute lvps', style: { fontSize: '12px' } }), prog = h('div', { class: 'lvprog' }, h('i')), scr = h('div', { class: 'fmscr lvscr' });
    const feed = h('div', { class: 'lvfeed tkfeed fmtl', onscroll: () => { if (feed.scrollTop + feed.clientHeight >= feed.scrollHeight - 60) stick = true; }, onwheel: () => { requestAnimationFrame(() => { stick = feed.scrollTop + feed.clientHeight >= feed.scrollHeight - 60; }); }, ontouchmove: () => { stick = feed.scrollTop + feed.clientHeight >= feed.scrollHeight - 60; } }), stats = h('div', { class: 'lvstats' }), me = h('div', { class: 'lvme' });
    const nm0 = o.nat ? C.natName(o.a) : (cA || {}).name || '', nm1 = o.nat ? C.natName(o.b) : (cB || {}).name || '';
    const head = h('div', { class: 'head mhead lvhead' }, h('div', { class: 'lbl' }, U.compIco ? U.compIco((o.ctx && (o.ctx.lg || o.ctx.ck)) || o.title || '', 16) : null, (o.title || '').replace(/\s*live\b/i, '')),
      h('div', { class: 'mscore' }, h('div', { class: 'mt' }, h('span', { class: 'cc' }, tmark(0, 34), h('b', null, tLink(0, nm0)))), h('div', { class: 'ms lvmid' }, sc, clock, psEl), h('div', { class: 'mt r' }, h('span', { class: 'cc' }, tmark(1, 34), h('b', null, tLink(1, nm1))))),
      scr, prog);
    const tabsEl = h('div', { class: 'mtabs' }), pane = h('div', { class: 'lvpane' });
    const VARS = ms && ms.vars ? ms.vars : [];
    const tpv = x => x.et ? 100 + (x.m - 90) : x.m;
    const shortN = n => { const p0 = String(n || '').split(' '); return p0.length > 1 ? p0[p0.length - 1] : n; };
    const paintScr = () => { const by = sd => { const L = []; for (const x of T) if (x.k === 'goal' && x.s === sd && x.m <= t) L.push([x.m, h('div', null, shortN(nameOf(x.e.p)) + ' ' + (U.fmtMin ? U.fmtMin(x.e.m, x.e.et) : x.e.m + "'") + (x.e.k === 'p' ? ' (PK)' : x.e.k === 'o' ? ' (자책골)' : ''))]);
        for (const v of VARS) if (v.s === sd && tpv(v) <= t) L.push([tpv(v), h('div', { class: 'vcx', title: '골 취소 · ' + (v.why || 'VAR') }, h('span', { class: 'fmbx' }), shortN(nameOf(v.p)) + ' ' + (U.fmtMin ? U.fmtMin(v.m) : v.m + "'"))]); return L.sort((a, b) => a[0] - b[0]).map(x => x[1]); };
      const a0 = by(0), b0 = by(1); scr.replaceChildren(...(a0.length || b0.length ? [h('div', { class: 'l' }, ...a0), h('span', { class: 'fmscri' }, '⚽'), h('div', { class: 'r' }, ...b0)] : [])); scr.style.display = a0.length || b0.length ? '' : 'none'; };
    const liveO = kind => { const ev = (d.ev || []).filter(e => tpv(e) <= t), ln = d.ln ? d.ln.map(L => L.filter(x => x.start || x.on <= t).map(x => Object.assign({}, x, { rt: 0, off: x.off <= t ? x.off : (ETM ? 120 : 90) }))) : null, bn = d.bn ? d.bn.map((B, sd) => B.concat((d.ln && d.ln[sd] || []).filter(x => !x.start && x.on > t).map(x => x.id))) : null; const [a, b] = score(t);
      return Object.assign({}, o, { d: Object.assign({}, d, { ev, ln, bn }), ga: a, gb: b, pw: null, _embed: kind, _live: 1, _v: null, _re: null }); };
    const drawPane = () => { tabsEl.replaceChildren(...[['tick', '티커'], d.ln ? ['lineup', '라인업'] : null, ['stats', '통계'], ['h2h', '상대 전적']].filter(Boolean).map(([k, l]) => h('button', { class: tab === k ? 'on' : '', onclick: () => { tab = k; drawPane(); } }, l)));
      if (tab === 'tick') pane.replaceChildren(me, feed);
      else if (tab === 'stats') pane.replaceChildren(stats);
      else { let el = null; try { el = U.showMatch(liveO(tab)); } catch (e) { console.error(e); } pane.replaceChildren(el || h('div', { class: 'mute' }, '불러오지 못했습니다.')); }
      if (tab === 'tick' && stick) requestAnimationFrame(() => { feed.scrollTop = feed.scrollHeight; }); };
    const clk = () => done ? (pens ? '승부차기 끝' : ETM ? '연장 끝' : '경기 끝') : t < 0 ? '경기 전' : t <= 45 ? `${Math.floor(t)}'` : t < 46 ? '하프타임' : t <= 90 ? `${Math.floor(t)}'` : t < 100 ? `90+${Math.max(1, Math.floor(t - 90))}'` : t <= 130 ? (t >= 115 && t < 116 ? '연장 하프타임' : `연장 ${Math.floor(t - 10)}'`) : '승부차기';
    const paint = () => {
      const [a, b] = score(t);
      sc.textContent = `${a} - ${b}`; clock.textContent = clk(); psEl.textContent = psTxt ? `승부차기 ${psTxt.replace('-', ' - ')}` : '';
      prog.firstChild.style.width = Math.max(0, Math.min(100, t / endT * 100)) + '%';
      // v79.8: 한 번에 한 장면씩 (끝났을 때만 남은 장면을 한꺼번에)
      { let add = 0; while (kk < TK.length && (done || (TK[kk].t <= t && add < 1))) { const el = TK[kk++].el; el.classList.add('tkin'); if (el.dataset.ps) psTxt = el.dataset.ps; feed.append(el); add++; }
        if (add && stick && tab === 'tick') requestAnimationFrame(() => { feed.scrollTo({ top: feed.scrollHeight, behavior: done || spd > 2 || !playing ? 'auto' : 'smooth' }); });
        if (add && tab === 'lineup') drawPane(); if (add && !done) bodyEl.scrollTop = 0; }
      if (psTxt) psEl.textContent = `승부차기 ${psTxt.replace('-', ' - ')}`;
      paintScr();
      const A = stat(Math.max(0, Math.min(t, 120)), 0), B = stat(Math.max(0, Math.min(t, 120)), 1);
      const row = (l, va, vb, fmt) => { const tot = (va + vb) || 1; return h('div', { class: 'lvst' }, h('span', { class: 'v' }, fmt ? fmt(va) : va), h('div', { class: 'lb' }, h('span', { class: 'lbl' }, l), h('div', { class: 'bars' }, h('i', { style: { width: (va / tot * 100) + '%', background: col[0] } }), h('i', { style: { width: (vb / tot * 100) + '%', background: col[1] } }))), h('span', { class: 'v' }, fmt ? fmt(vb) : vb)); };
      stats.replaceChildren(row('점유율', A.pos, B.pos, v => v + '%'), row('슈팅', A.sh, B.sh), row('유효 슈팅', A.sot, B.sot), row('기대 득점 (xG)', +A.xg.toFixed(2), +B.xg.toFixed(2), v => v.toFixed(2)), row('코너킥', A.corn, B.corn), row('파울', A.foul, B.foul));
      const r = rAt(Math.min(t, off0 || t));
      const on = meIn && t >= on0 && t <= off0;
      if (!mine) { me.style.display = 'none'; } else {
      // v79.8: 선발이면 킥오프 전에도 '선발 출전 중' (벤치 대기는 교체 명단일 때만)
      const stTxt = !meIn ? (meBench ? (done ? '벤치 · 미출전' : '벤치 대기') : (m.why || '명단 제외')) : meIn.start && t < on0 ? '선발 출전 중' : t < on0 ? '벤치 대기' : on ? (meIn.start ? '선발 출전 중' : `${on0}분 교체 투입 · 출전 중`) : `${meIn.start ? '선발' : on0 + '분 투입'} · ${Math.min(off0, 90)}분까지`;
      me.classList.toggle('open', meOpen); me.replaceChildren(h('div', { class: 'lvmeh', role: 'button', title: meOpen ? '접기' : '눌러서 상세 기록 보기', onclick: () => { meOpen = U.st.lvMeOpen = !meOpen; paint(); } }, ...[h('span', { class: 'lbl' }, '내 선수'), U.avatar ? U.avatar(24, { only: true }) : null, h('b', null, pLink('ME', s.p.name)), h('span', { class: 'mute' }, stTxt), r ? (U.rt1 ? U.rt1(Math.round(r * 10) / 10) : h('b', null, r.toFixed(1))) : null, h('span', { class: 'lvmechev' }, meOpen ? '▴' : '▾')].filter(Boolean)), ...[meOpen ? myLine(t) : null].filter(Boolean)); }
    };
    // 경기가 끝나면 이 팝업이 그대로 경기 기록 화면이 된다
    const bodyEl = h('div', { class: 'body lvbody' }, tabsEl, pane);
    let headEl = head;
    const toRecord = () => { try { const R0 = U.showMatch(Object.assign({}, o, { _embed: 'full', _close: () => shut('go'), _v: null, _re: null })); if (Array.isArray(R0) && R0.length === 2) { headEl.replaceWith(R0[0]); headEl = R0[0]; bodyEl.replaceChildren(R0[1]); bodyEl.classList.add('lvrec'); } } catch (e) { console.error(e); } };
    const finish = () => { clearTimeout(timer); t = endT; done = true; playing = false; paint(); ctl(); toRecord(); };
    const step = () => {
      if (!playing || done) return;
      const due = kk < TK.length && TK[kk].t <= t;
      if (!due) t = Math.min(endT, t + .5);
      if (t >= endT && kk >= TK.length) { finish(); return; }
      paint();
      timer = setTimeout(step, due ? 700 / spd : t < 0 ? 560 / spd : t > 45 && t < 46 ? 900 / spd : 260 / spd);
    };
    const ctlBox = h('div', { class: 'lvctl' });
    const ctl = () => {
      ctlBox.replaceChildren(...[
        done ? null : h('button', { class: 'btn ghost sm lvpp', onclick: () => { playing = !playing; clearTimeout(timer); if (playing) step(); ctl(); } }, playing ? '일시정지' : '재생'),
        done ? null : h('button', { class: 'btn ghost sm lvnx', title: '다음 장면 하나만 보기 (일시정지)', onclick: () => { playing = false; clearTimeout(timer); if (kk < TK.length) { t = Math.max(t, TK[kk].t); paint(); ctl(); } else finish(); } }, '다음 ›'),
        done ? null : seg(SPD.map(([k, l]) => [k, l]), playing ? spd : null, k => { spd = k; spdBox.speed = k; clearTimeout(timer); playing = true; step(); ctl(); }),
        done ? null : h('button', { class: 'btn ghost sm', onclick: () => finish() }, '결과로'),
        h('span', { style: { flex: 1 } }),
        mine ? h('button', { class: 'btn ghost sm', onclick: () => shut('stop') }, '진행 멈추기') : null,
        h('button', { class: 'btn sm lvgo', onclick: () => shut('go') }, !mine ? '닫기' : done ? '계속' : '나가기')].filter(Boolean));
    };
    paint(); drawPane(); ctl();
    return [head, bodyEl, ctlBox];
  }, { cls: 'wclive mpop', keep: true, theme: U.compTheme ? U.compTheme(o.title, m.compName || (m.comp === 'nt' ? 'A매치' : m.comp === 'cup' ? '컵' : m.comp === 'lcup' ? '리그컵' : '')) : null });
};
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
// v82: 내 자리 경쟁 — 같은 자리 선수들의 서열(능력치·흐름·감독 선호·직전 선발·직전 경기 활약). 선발 경쟁과 같은 계산(무작위 제외)
function rivalSec(s) {
  if (!C.rivalBoard || !s.ss || s.car.status === 'youth') return null; const B = C.rivalBoard(s); if (!B || B.list.length < 2) return null;
  const meI = B.list.findIndex(x => x.me), top = B.list[B.n - 1], f1 = v => (v > 0 ? '+' : '') + v.toFixed(1);
  const gap = meI < B.n ? (B.list[B.n] ? B.list[meI].sc - B.list[B.n].sc : null) : (top ? top.sc - B.list[meI].sc : null);
  const msg = meI < 0 ? '' : meI < B.n ? `선발 자리 ${B.n}개 중 ${meI + 1}번째${gap != null && gap < 1.5 ? ' — 바로 아래와 차이가 작다' : ''}` : `선발까지 ${gap != null ? gap.toFixed(1) : '-'} 차이 (서열 ${meI + 1}위 · 선발 자리 ${B.n}개)`;
  return h('div', { class: 'sec' }, h('h3', null, '내 자리 경쟁', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, `${B.q} · ${msg}`)),
    h('div', { class: 'in' }, h('div', { class: 'tscroll' }, h('table', { class: 'ltable rvtab' }, h('thead', null, h('tr', null, ...['#', '선수', 'OVR', '흐름', '직전 경기', '선발 점수'].map(x => h('th', null, x)))),
      h('tbody', null, ...B.list.slice(0, 8).map((x, i) => h('tr', { class: (x.me ? 'me' : '') + (i === B.n - 1 ? ' rvcut' : '') },
        h('td', null, i + 1), h('td', null, x.me ? h('b', null, x.name + ' (나)') : h('span', { class: 'lnk', onclick: () => U.openPlayer(x.id) }, x.name), x.out ? h('span', { class: 'chip bad', style: { marginLeft: '6px' } }, x.out) : null),
        h('td', null, x.ovr), h('td', { class: x.mo > .3 ? 'good' : x.mo < -.3 ? 'bad' : 'mute' }, f1(x.mo)), h('td', { class: x.ht > .1 ? 'good' : x.ht < -.1 ? 'bad' : 'mute' }, x.ht ? f1(x.ht) : '-'), h('td', null, x.out ? '-' : x.sc.toFixed(1))))))),
      h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '6px' } }, `위 ${B.n}명이 지금 선발 후보입니다. 선발 점수 = 능력치(지금 자리) + 흐름 + 감독 선호 + 직전 경기 선발 + 직전 경기 평점. 경기마다 작은 변수가 더해집니다. 나와 다른 선수 모두 같은 식입니다.`)));
}
})(window);
