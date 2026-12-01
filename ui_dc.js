// Road to Legend — 데이터센터 화면 (v53)
// FM 데이터센터처럼: 개요(레이더·코멘트·사분면) · 공격(득점 루트·슈팅 지도·시간대) · 수비 · 빌드업 · 체력 · 선수(축 고르기 산점도) · 리그 비교(열지도)
// 모든 점·막대·꼭짓점에 마우스를 올리면(터치하면) 값이 뜬다. 팀·선수 이름은 누르면 그 화면으로
(function (G) {
const C = G.TC, U = G.TCUI, h = U.h;
const S = () => U.S();
const DC = () => C.DC;
const PAL = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#8a7fd6']; // 검증한 범주 색 (어두운 배경)
const HL = '#3987e5', DIM = '#4b5363', AVG = '#8b94a3';
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); if (a) for (const k in a) { if (a[k] == null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), a[k]); else e.setAttribute(k, a[k]); } for (const c of kids.flat()) if (c != null) e.append(typeof c === 'string' ? document.createTextNode(c) : c); return e; };
const st = () => U.st.dc || (U.st.dc = { lg: null, team: null, tab: 'ov', px: 'km90', py: 'spr90', tx: 'xg', ty: 'xga', ps: 'rt', psc: 'team', pmin: 270, lsort: 'pts', smap: 'all' });
const isNat = id => !S().w.clubs[id] && C.natName && /^[A-Z]{3}$/.test(String(id));
const nm = id => S().w.clubs[id] ? S().w.clubs[id].name : isNat(id) ? C.natName(id) : id;
const sh = id => S().w.clubs[id] ? (S().w.clubs[id].short || nm(id)) : nm(id);
const crestOf = (id, z) => isNat(id) ? (U.natCrest ? U.natCrest(id, z) : null) : U.crest ? U.crest(S().w.clubs[id], z) : null;
const pnm = id => id === 'ME' ? S().p.name : C.MD.nameOf(id, S());
const fmt = (m, v) => v == null || !isFinite(v) ? '-' : (m.d != null ? (+v).toFixed(m.d) : String(Math.round(v))) + (m.u ? (m.u === "'" ? "'" : m.u === '%' ? '%' : ' ' + m.u) : '');
const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
// ---------- 말풍선 ----------
let TIP = null;
const tipShow = (ev, html) => { if (!TIP) { TIP = h('div', { class: 'dctip' }); document.body.append(TIP); } TIP.innerHTML = WORD === '리그' ? html : String(html).replace(WRX, '대회'); TIP.style.display = 'block'; const x = ev.clientX, y = ev.clientY, r = TIP.getBoundingClientRect(); TIP.style.left = Math.min(innerWidth - r.width - 8, Math.max(8, x + 14)) + 'px'; TIP.style.top = Math.max(8, y - r.height - 12) + 'px'; };
const tipHide = () => { if (TIP) TIP.style.display = 'none'; };
const hov = html => ({ onpointerenter: ev => tipShow(ev, html), onpointermove: ev => tipShow(ev, html), onpointerleave: tipHide, onpointerdown: ev => tipShow(ev, html) });
const pLink = id => h('span', { class: id[0] === '~' ? '' : 'lnk', onclick: id === 'ME' ? () => U.openMe() : id[0] === '~' ? null : () => U.openPlayer(id) }, pnm(id));
const cLink = id => h('span', { class: 'cc lnk', onclick: () => isNat(id) ? U.openNat(id) : U.openClub(id) }, crestOf(id, 16), nm(id));
// ---------- 그림 부품 ----------
// 레이더 (백분위 0~100): axes [{ l, v, tip }] · 리그 평균 = 50 고리
function radar(axes, col) {
  const W = 340, H = 300, cx = W / 2, cy = H / 2 + 6, R = 108, n = axes.length;
  const pt = (i, r) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const g = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dcsvg', role: 'img', 'aria-label': '팀 지표 레이더 (리그 백분위)' });
  for (const f of [.25, .5, .75, 1]) g.append(sv('polygon', { points: axes.map((_, i) => pt(i, R * f).join(',')).join(' '), fill: 'none', stroke: f === .5 ? AVG : 'rgba(255,255,255,.08)', 'stroke-dasharray': f === .5 ? '3 3' : null, 'stroke-width': f === .5 ? 1.2 : 1 }));
  axes.forEach((a, i) => { const [x, y] = pt(i, R); g.append(sv('line', { x1: cx, y1: cy, x2: x, y2: y, stroke: 'rgba(255,255,255,.06)' }));
    const [lx, ly] = pt(i, R + 20); g.append(sv('text', { x: lx, y: ly + 4, 'text-anchor': Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end', 'font-size': 11, fill: '#c3c8d2' }, a.l)); });
  const P = axes.map((a, i) => pt(i, R * Math.max(.04, a.v / 100)));
  g.append(sv('polygon', { points: P.map(p => p.join(',')).join(' '), fill: col + '33', stroke: col, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  P.forEach((p, i) => g.append(sv('circle', Object.assign({ cx: p[0], cy: p[1], r: 9, fill: 'transparent' }, hov(axes[i].tip))), sv('circle', { cx: p[0], cy: p[1], r: 3.5, fill: col, stroke: '#13161c', 'stroke-width': 2, 'pointer-events': 'none' })));
  return h('div', { class: 'dcrad' }, g, h('div', { class: 'dclg' }, h('span', null, h('i', { style: { background: col } }), '이 팀'), h('span', null, h('i', { class: 'dash' }), '리그 평균 (백분위 50)')));
}
// 산점도 + 사분면 (평균선 기준). pts [{ x, y, id, lab, hl, tip, click }]
function scatter(pts, o) {
  const sm = typeof innerWidth !== 'undefined' && innerWidth < 600, W = sm ? 380 : 560, H = sm ? 340 : 380, pl = 46, pr = 16, pt = 16, pb = 38;
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const pad = (a, b) => { const d = (b - a) || Math.abs(a) || 1; return [a - d * .08, b + d * .08]; };
  const [x0, x1] = pad(Math.min(...xs), Math.max(...xs)), [y0, y1] = pad(Math.min(...ys), Math.max(...ys));
  const X = v => pl + (v - x0) / (x1 - x0 || 1) * (W - pl - pr);
  const Y = v => o.invY ? pt + (v - y0) / (y1 - y0 || 1) * (H - pt - pb) : H - pb - (v - y0) / (y1 - y0 || 1) * (H - pt - pb);
  const mx = xs.reduce((a, b) => a + b, 0) / (xs.length || 1), my = ys.reduce((a, b) => a + b, 0) / (ys.length || 1);
  const g = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dcsvg', role: 'img', 'aria-label': `${o.xl} 대 ${o.yl}` });
  // 사분면 이름
  if (o.q) { const qs = [[W - pr - 6, pt + 14, 'end', o.q[0]], [pl + 6, pt + 14, 'start', o.q[1]], [W - pr - 6, H - pb - 8, 'end', o.q[2]], [pl + 6, H - pb - 8, 'start', o.q[3]]]; for (const [x, y, a, t] of qs) if (t) g.append(sv('text', { x, y, 'text-anchor': a, 'font-size': 10.5, fill: 'rgba(200,206,216,.55)', 'font-weight': 600 }, t)); }
  // 축 눈금
  for (let k = 0; k <= 4; k++) { const vx = x0 + (x1 - x0) * k / 4, vy = y0 + (y1 - y0) * k / 4;
    g.append(sv('text', { x: X(vx), y: H - pb + 16, 'text-anchor': 'middle', 'font-size': 10, fill: '#8b94a3' }, (+vx).toFixed(o.xd != null ? o.xd : 1)));
    g.append(sv('text', { x: pl - 6, y: Y(vy) + 3, 'text-anchor': 'end', 'font-size': 10, fill: '#8b94a3' }, (+vy).toFixed(o.yd != null ? o.yd : 1)));
    g.append(sv('line', { x1: pl, x2: W - pr, y1: Y(vy), y2: Y(vy), stroke: 'rgba(255,255,255,.04)' })); }
  g.append(sv('line', { x1: X(mx), x2: X(mx), y1: pt, y2: H - pb, stroke: AVG, 'stroke-dasharray': '3 4', 'stroke-width': 1 }));
  g.append(sv('line', { x1: pl, x2: W - pr, y1: Y(my), y2: Y(my), stroke: AVG, 'stroke-dasharray': '3 4', 'stroke-width': 1 }));
  g.append(sv('text', { x: (pl + W - pr) / 2, y: H - 6, 'text-anchor': 'middle', 'font-size': 11, fill: '#c3c8d2' }, o.xl + ' →'));
  g.append(sv('text', { x: 12, y: (pt + H - pb) / 2, 'text-anchor': 'middle', 'font-size': 11, fill: '#c3c8d2', transform: `rotate(-90 12 ${(pt + H - pb) / 2})` }, (o.invY ? '↓ ' : '') + o.yl + (o.invY ? ' (아래로 갈수록 많음)' : ' →')));
  // 점: 강조는 위에
  const sorted = pts.slice().sort((a, b) => (a.hl ? 1 : 0) - (b.hl ? 1 : 0));
  // 이름표: 강조 + 평균에서 가장 먼 점 몇 개
  const far = pts.map(p => [p, Math.hypot((p.x - mx) / ((x1 - x0) || 1), (p.y - my) / ((y1 - y0) || 1))]).sort((a, b) => b[1] - a[1]).slice(0, o.nLab != null ? o.nLab : 5).map(x => x[0]);
  for (const p of sorted) {
    const cx = X(p.x), cy = Y(p.y), col = p.hl ? HL : p.col || DIM;
    g.append(sv('circle', Object.assign({ cx, cy, r: p.hl ? 7 : 5, fill: col, stroke: '#13161c', 'stroke-width': 2, style: p.click ? 'cursor:pointer' : null, onclick: p.click || null }, hov(p.tip))));
    if (p.hl || far.includes(p)) g.append(sv('text', { x: cx + 9, y: cy + 4, 'font-size': 10.5, fill: p.hl ? '#e8edf5' : '#aab2bf', 'font-weight': p.hl ? 700 : 500, 'pointer-events': 'none' }, p.lab));
  }
  return h('div', { class: 'dcsc' }, g);
}
// 가로 막대 (순위). list [{ lab(node|text), v, hl, tip, txt }]
function hbars(list, o) {
  o = o || {}; const mx = Math.max(...list.map(x => x.v), 1e-9);
  return h('div', { class: 'dchb' }, ...list.map((x, i) => h('div', { class: 'dchr' + (x.hl ? ' hl' : '') },
    h('span', { class: 'dchi mute' }, i + 1), h('span', { class: 'dchl' }, x.lab),
    h('span', Object.assign({ class: 'dchbar' }, x.tip ? hov(x.tip) : {}), h('i', { style: { width: Math.max(1.5, x.v / mx * 100) + '%', background: x.hl ? HL : o.col || '#5b6577' } })),
    h('b', { class: 'dchv' }, x.txt != null ? x.txt : String(x.v)))));
}
// 도넛: segs [{ l, v, col, tip }]
function donut(segs, center) {
  const W = 200, R = 78, r0 = 50, cx = 100, cy = 100, tot = segs.reduce((a, s) => a + s.v, 0) || 1;
  const g = sv('svg', { viewBox: `0 0 ${W} 200`, class: 'dcsvg dcdn', role: 'img', 'aria-label': '비중 도넛' });
  let a0 = -Math.PI / 2;
  for (const s of segs) { if (!s.v) continue; const a1 = a0 + s.v / tot * Math.PI * 2 - .02; const big = a1 - a0 > Math.PI ? 1 : 0;
    const p = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    const d = `M${p(a0, R)} A${R} ${R} 0 ${big} 1 ${p(a1, R)} L${p(a1, r0)} A${r0} ${r0} 0 ${big} 0 ${p(a0, r0)} Z`;
    g.append(sv('path', Object.assign({ d, fill: s.col, stroke: '#13161c', 'stroke-width': 2 }, hov(s.tip || `${s.l} ${s.v}`)))); a0 = a1 + .02; }
  if (center) { g.append(sv('text', { x: cx, y: cy + 2, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 800, fill: '#eef2f7' }, center[0])); g.append(sv('text', { x: cx, y: cy + 20, 'text-anchor': 'middle', 'font-size': 10, fill: '#8b94a3' }, center[1])); }
  return h('div', { class: 'dcdnw' }, g, h('div', { class: 'dclg col' }, ...segs.map(s => h('span', null, h('i', { style: { background: s.col } }), `${s.l} `, h('b', null, String(s.v)), h('small', { class: 'mute' }, ` ${Math.round(s.v / tot * 100)}%`)))));
}
// 슈팅 지도 (세로 반 코트, 골문 위): 공용 슈팅 맵(ui_shot.js) · 원을 누르면 경로·골문 위치
const RESC = { '골': PAL[2], '선방': PAL[0], '빗나감': PAL[1], '골대': PAL[3], '막힘': PAL[4] };
function shotmap(shots, D, key, against, tid) {
  const v = st();
  const el = U.shotViz({ shots, mode: 'half', dense: shots.length > 90, state: v, key: 'dcsh|' + key, col: z => RESC[z.res] || DIM, legend: false, pLink, nameOf: pnm, empty: '슈팅이 없습니다',
    crest: z => crestOf(against ? z.opp : tid, 16) || h('span', { class: 'shcdot', style: { background: RESC[z.res] || DIM } }),
    extra: z => { const mt = D.mt[z.mi]; if (!mt) return null; const sc = against ? `${z.gag}-${z.gf}` : `${z.gf}-${z.gag}`;
      return h('div', { class: 'shmt' }, h('span', { class: 'mute' }, 'vs '), cLink(z.opp), h('b', null, ` ${z.gf}-${z.gag}`), mt.dt != null ? h('small', { class: 'mute' }, ` · ${C.fmtDateY(mt.dt)}`) : null, h('button', { class: 'btn ghost sm', onclick: () => U.showMatch(Object.assign({}, mt, { _v: null })) }, '경기 상세'), U.shotReplayBtn ? U.shotReplayBtn(mt, Object.assign({}, z, { s: against ? (mt.a === z.opp ? 0 : 1) : (mt.a === z.opp ? 1 : 0) })) : null); } });
  return h('div', { class: 'dcsmw' }, el, h('div', { class: 'dclg' }, ...Object.entries(RESC).map(([k, c]) => h('span', null, h('i', { style: { background: c } }), k)), h('span', { class: 'mute' }, '원 크기 = xG')));
}
// 시간대별 득점(위)·실점(아래)
function bins(a, b) {
  const W = 340, H = 180, pl = 10, pr = 10, mid = H / 2, mx = Math.max(1, ...a, ...b), bw = (W - pl - pr) / 6;
  const g = sv('svg', { viewBox: `0 0 ${W} ${H}`, class: 'dcsvg', role: 'img', 'aria-label': '시간대별 득점과 실점' });
  g.append(sv('line', { x1: pl, x2: W - pr, y1: mid, y2: mid, stroke: '#383d47' }));
  for (let i = 0; i < 6; i++) { const x = pl + i * bw + bw * .18, w0 = bw * .64, ha = a[i] / mx * (mid - 24), hb = b[i] / mx * (mid - 34);
    g.append(sv('rect', Object.assign({ x, y: mid - ha - 1, width: w0, height: Math.max(.5, ha), rx: 3, fill: PAL[2] }, hov(`${C.DC.BINS[i]}<br>득점 <b>${a[i]}</b>`))));
    g.append(sv('rect', Object.assign({ x, y: mid + 1, width: w0, height: Math.max(.5, hb), rx: 3, fill: PAL[1] }, hov(`${C.DC.BINS[i]}<br>실점 <b>${b[i]}</b>`))));
    if (a[i]) g.append(sv('text', { x: x + w0 / 2, y: mid - ha - 5, 'text-anchor': 'middle', 'font-size': 10, fill: '#c3c8d2' }, a[i]));
    if (b[i]) g.append(sv('text', { x: x + w0 / 2, y: mid + hb + 13, 'text-anchor': 'middle', 'font-size': 10, fill: '#c3c8d2' }, b[i]));
    g.append(sv('text', { x: x + w0 / 2, y: H - 2, 'text-anchor': 'middle', 'font-size': 9.5, fill: '#8b94a3' }, C.DC.BINS[i])); }
  return h('div', null, g, h('div', { class: 'dclg' }, h('span', null, h('i', { style: { background: PAL[2] } }), '득점 (위)'), h('span', null, h('i', { style: { background: PAL[1] } }), '실점 (아래)')));
}
// 지표 한 줄: 값 · 리그 평균 · 순위 · 백분위 막대
function mrow(D, m, id) {
  const T = D.teams[id], v = m.f(T), a = D.avg[m.k], rk = DC().rank(D, m.k, id);
  const good = m.b === 0 ? null : rk.pct;
  return h('div', { class: 'dcmr' }, h('span', { class: 'dcml' }, m.l), h('b', null, fmt(m, v)), h('span', { class: 'mute' }, `평균 ${fmt(m, a)}`),
    h('span', Object.assign({ class: 'dcpb' }, hov(`${esc(m.l)}<br>${fmt(m, v)} · 리그 ${rk.r}위 / ${rk.n}<br>리그 평균 ${fmt(m, a)}${m.b === 0 ? '<br><small>성향 지표 (높고 낮음이 좋고 나쁨이 아님)</small>' : ''}`)), h('i', { style: { width: (m.b === 0 ? (1 - (rk.r - 1) / Math.max(1, rk.n - 1)) * 100 : good) + '%', background: m.b === 0 ? '#8b94a3' : good >= 66 ? PAL[2] : good <= 33 ? PAL[1] : PAL[0] } })),
    h('span', { class: 'dcrk' }, `${rk.r}위`));
}
const card = (t, sub, ...kids) => h('div', { class: 'sec dccard' }, h('h3', null, t, sub ? h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' ' + sub) : null), h('div', { class: 'in' }, ...kids));
// ---------- 화면 ----------
function leaguesWithData(s) {
  const w = s.w, out = []; if (!w.cal || !w.cal.lg) return out;
  for (const id in w.cal.lg) { const L = w.lg[id]; if (!L) continue; out.push([id, L]); }
  const my = C.leagueOf ? (C.leagueOf(s) || {}).id : null;
  out.sort((a, b) => (b[0] === my) - (a[0] === my) || (a[1].tier || 1) - (b[1].tier || 1) || String(a[1].name).localeCompare(String(b[1].name)));
  return out;
}
U.dcView = function (opt) {
  opt = opt || {}; const s = S(), w = s.w, v = st();
  const myClub = s.ss ? s.ss.club : s.car && s.car.club;
  if (opt.club) { v.team = opt.club; v.lg = 'L:' + ((w.clubs[opt.club] || {}).lg || ''); }
  if (v.lg && !String(v.lg).includes(':')) v.lg = 'L:' + v.lg;
  const SCS = DC().scopes(s);
  const LGS = leaguesWithData(s);
  if (!v.lg || !SCS.some(x => x.id === v.lg)) v.lg = 'L:' + ((w.clubs[myClub] || {}).lg || (LGS[0] || [])[0]);
  const sc = SCS.find(x => x.id === v.lg) || { id: v.lg, k: 'L', name: (w.lg[String(v.lg).slice(2)] || {}).name || '리그' };
  const teams = sc.k === 'L' ? ((w.lg[sc.lg || String(v.lg).slice(2)] || {}).clubs || []) : DC().teamsOf(s, v.lg);
  if (!teams.length) return h('div', { class: 'empty' }, '대회 정보가 없습니다.');
  const myNat = s.p && s.p.nat;
  if (!v.team || !teams.includes(v.team)) v.team = teams.includes(myClub) ? myClub : teams.includes(myNat) ? myNat : teams[0];
  const root = h('div', { class: 'dcwrap' });
  const SELW = (val, opts, on, groups) => { const mk = ([k, l]) => { const o = h('option', { value: k }, l); if (String(k) === String(val)) o.selected = true; return o; };
    return h('select', { class: 'wsel', onchange: ev => on(ev.target.value) }, ...(groups ? groups.filter(g => g[1].length).map(([gl, os]) => h('optgroup', { label: gl }, ...os.map(mk))) : opts.map(mk))); };
  const TABS = [['ov', '개요'], ['att', '공격'], ['def', '수비'], ['pass', '빌드업·점유'], ['phys', '체력·움직임'], ['pl', '선수'], ['lg', sc.k === 'L' ? '리그 비교' : '대회 비교']];
  const GRP = [['리그', SCS.filter(x => x.k === 'L').sort((a, b) => (b.lg === (w.clubs[myClub] || {}).lg) - (a.lg === (w.clubs[myClub] || {}).lg) || a.tier - b.tier || String(a.name).localeCompare(String(b.name)))], ['대륙 클럽 대회', SCS.filter(x => x.k === 'CONT')], ['국내 컵', SCS.filter(x => x.k === 'CUP')], ['국가대항전', SCS.filter(x => x.k === 'INTL')]].map(([g, L]) => [g, L.map(x => [x.id, x.k === 'L' ? x.name : `${x.name} (${x.n}경기)`])]);
  root.append(h('div', { class: 'wfilter dcbar' },
    opt.club ? null : SELW(v.lg, null, x => { v.lg = x; v.team = null; U.stay(); }, GRP),
    opt.club ? null : SELW(v.team, teams.map(id => [id, nm(id)]).sort((a, b) => a[1].localeCompare(b[1])), x => { v.team = x; U.stay(); }),
    opt.club ? null : searchBox(s, v, SCS),
    h('div', { class: 'seg dctabs' }, ...TABS.map(([k, l]) => h('button', { class: v.tab === k ? 'on' : '', onclick: () => { v.tab = k; U.stay(); } }, l)))));
  const body = h('div', { class: 'dcbody' }, h('div', { class: 'sec' }, h('div', { class: 'in dcload' }, h('div', { class: 'mute' }, `${sc.name} 경기 기록을 분석하는 중…`), h('div', { class: 'prog' }, h('i', { style: { width: '0%' } })))));
  root.append(body);
  const bar = body.querySelector('.prog i');
  WORD = sc.k === 'L' ? '리그' : '대회';
  DC().league(s, v.lg, f => { if (bar) bar.style.width = Math.round(f * 100) + '%'; }).then(D => {
    if (!root.isConnected && !opt.detached) return;
    body.replaceChildren();
    if (!D || !D.n) { body.append(h('div', { class: 'sec' }, h('div', { class: 'empty' }, sc.k === 'L' ? '이 리그는 아직 상세 기록 경기가 없습니다 (시즌 시작 전이거나 상세 기록을 남기지 않는 리그).' : '이 대회는 아직 상세 기록 경기가 없습니다.'))); return; }
    if (!D.teams[v.team]) { body.append(h('div', { class: 'sec' }, h('div', { class: 'empty' }, `${nm(v.team)}의 상세 기록 경기가 아직 없습니다.`))); return; }
    try { renderTab(body, D, v, { name: sc.name, k: sc.k, word: sc.k === 'L' ? '리그' : '대회' }, s); if (sc.k !== 'L') wordFix(body); } catch (e) { console.error(e); body.append(h('div', { class: 'empty' }, '지표를 그리다 문제가 생겼습니다.')); }
  }).catch(e => { console.error(e); body.replaceChildren(h('div', { class: 'empty' }, '분석 중 문제가 생겼습니다.')); });
  return root;
};
// 리그가 아닌 대회: 화면의 '리그 평균·리그 백분위·리그 n위…'를 '대회 …'로 (리그 이름 자체는 그대로)
const WRX = /리그(?=\s?(평균|백분위|안|전체|순위|팀|활동량|선수|비교|\d))/g;
let WORD = '리그';
function wordFix(root) { const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) if (n.nodeValue.includes('리그')) n.nodeValue = n.nodeValue.replace(WRX, '대회'); }
// 팀 검색: 구단(모든 리그)·국가대표. 고르면 그 팀이 들어 있는 범위로 옮긴다 (지금 범위에 있으면 그대로)
function searchBox(s, v, SCS) {
  const w = s.w, inp = h('input', { class: 'wsel dcsrch', type: 'search', placeholder: '팀 검색', 'aria-label': '팀 검색', autocomplete: 'off' });
  const res = h('div', { class: 'dcsres' }); res.style.display = 'none';
  const natSc = SCS.filter(x => x.k === 'INTL');
  const pick = (id, nat) => { const cur = DC().teamsOf(s, v.lg); if (!cur.includes(id)) { if (nat) { const sc = natSc.find(x => DC().teamsOf(s, x.id).includes(id)); if (!sc) { U.toast && U.toast('이 대표팀은 아직 상세 기록 경기가 없습니다'); return; } v.lg = sc.id; } else { const lg = (w.clubs[id] || {}).lg; if (!lg || !SCS.some(x => x.id === 'L:' + lg)) { U.toast && U.toast('이 구단의 리그는 상세 기록이 없습니다'); return; } v.lg = 'L:' + lg; } } v.team = id; U.stay(); };
  const norm = t => String(t || '').toLowerCase().replace(/\s+/g, '');
  const natSet = new Set(); for (const sc of natSc) for (const id of DC().teamsOf(s, sc.id)) natSet.add(id);
  const run = () => { const q = norm(inp.value); if (!q) { res.style.display = 'none'; return; }
    const out = [];
    for (const id in w.clubs) { const c = w.clubs[id]; if (!c || !w.lg[c.lg]) continue; if (norm(c.name).includes(q) || norm(c.short).includes(q)) out.push([id, 0, c.name, w.lg[c.lg].name]); if (out.length > 40) break; }
    for (const id of natSet) { const n = C.natName(id); if (norm(n).includes(q) || norm(id).includes(q)) out.push([id, 1, n + ' 대표팀', '국가대표']); }
    out.sort((a, b) => (norm(a[2]).indexOf(q) - norm(b[2]).indexOf(q)) || a[2].length - b[2].length);
    res.replaceChildren(...(out.length ? out.slice(0, 8).map(([id, nat, n, sub]) => h('button', { class: 'dcsri', onmousedown: e => e.preventDefault(), onclick: () => { res.style.display = 'none'; pick(id, nat); } }, crestOf(id, 18), h('span', null, n), h('small', { class: 'mute' }, sub))) : [h('div', { class: 'mute dcsri' }, '결과 없음')]));
    res.style.display = 'block'; };
  inp.addEventListener('input', run); inp.addEventListener('focus', run); inp.addEventListener('blur', () => setTimeout(() => { res.style.display = 'none'; }, 120));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = res.querySelector('button.dcsri'); if (b) b.click(); } });
  return h('div', { class: 'dcsw' }, inp, res);
}
function teamPlayers(D, id, minMin) { return Object.values(D.players).filter(P => P.club === id && P.min >= (minMin || 0)); }
function renderTab(body, D, v, lg, s) {
  const id = v.team, T = D.teams[id], TM = DC().TM, TMK = DC().TMK, PMK = DC().PMK, teams = Object.values(D.teams);
  const table = teams.slice().sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf), pos = table.findIndex(x => x.id === id) + 1;
  const head = h('div', { class: 'sec dchead' }, h('div', { class: 'in' },
    h('div', { class: 'dcht' }, crestOf(id, 40), h('div', null, h('div', { class: 'lbl' }, `${lg.name} · 상세 기록 ${T.m}경기 (${lg.word} 전체 ${D.n}경기)`), h('h2', { style: { margin: '2px 0 0' } }, cLink(id)))),
    h('div', { class: 'dckpi' }, ...[[`${pos}위`, lg.k === 'L' ? '리그 순위' : '승점 순'], [`${T.w}-${T.d}-${T.l}`, '승-무-패'], [`${T.gf}:${T.ga}`, '득실'], [(T.xg / T.m).toFixed(2) + ' / ' + (T.A.xg / T.m).toFixed(2), 'xG / 허용 xG'], [Math.round(T.pos / T.m) + '%', '점유율'], [(T.km / T.m).toFixed(1) + 'km', '경기당 활동량']].map(([a, b]) => h('div', null, h('b', null, a), h('small', { class: 'mute' }, b)))),
    h('div', { class: 'dcform' }, h('span', { class: 'mute' }, '최근 '), ...T.form.slice(-10).map(r => h('i', { class: 'f' + r }, { W: '승', D: '무', L: '패' }[r])))));
  body.append(head);
  const tipT = (X, m) => `<b>${esc(nm(X.id))}</b><br>${esc(m.l)} ${fmt(m, m.f(X))}`;
  const teamScatter = (kx, ky, q, invY) => { const mx = TMK[kx], my = TMK[ky]; return scatter(teams.map(X => ({ x: mx.f(X), y: my.f(X), lab: sh(X.id), hl: X.id === id, click: () => { v.team = X.id; U.stay(); }, tip: `<b>${esc(nm(X.id))}</b><br>${esc(mx.l)} ${fmt(mx, mx.f(X))}<br>${esc(my.l)} ${fmt(my, my.f(X))}<br><small>누르면 이 팀으로</small>` })), { xl: mx.l, yl: my.l, xd: mx.d, yd: my.d, q, invY }); };
  const grid = (...k) => h('div', { class: 'dcgrid' }, ...k);
  if (v.tab === 'ov') {
    const ax = [['gf', '득점'], ['xg', 'xG'], ['conv', '결정력'], ['pos', '점유'], ['passp', '패스'], ['ppda', '압박'], ['xga', '수비'], ['adp', '공중볼'], ['km', '활동량']].map(([k, l]) => { const m = TMK[k], rk = DC().rank(D, k, id); return { l, v: m.b === 0 ? (1 - (rk.r - 1) / Math.max(1, rk.n - 1)) * 100 : rk.pct, tip: `<b>${esc(m.l)}</b><br>${fmt(m, m.f(T))} · 리그 ${rk.r}위 / ${rk.n}<br>평균 ${fmt(m, D.avg[k])}` }; });
    const cm = DC().comments(D, id, nm(id));
    body.append(grid(card('팀 스타일', '리그 안 백분위 · 꼭짓점에 올리면 값', radar(ax, HL)),
      card('데이터 코멘트', '리그 평균과 비교해 두드러지는 점', cm.length ? h('div', { class: 'dccm' }, ...cm.map(c => h('div', { class: 'dccmr t' + c.tone }, h('span', { class: 'dccs' }, c.tone > 0 ? '▲' : c.tone < 0 ? '▼' : '●'), h('span', { class: 'dccsec mute' }, c.sect), h('span', null, c.t)))) : h('div', { class: 'empty' }, '아직 경기가 적어 뚜렷한 특징이 없습니다.'))),
      card('공격 · 수비 xG', '경기당 xG (가로) · 허용 xG (세로, 위로 갈수록 적게 허용) · 점을 누르면 그 팀', teamScatter('xg', 'xga', ['공수 모두 강함', '수비형', '공격형', '공수 모두 약함'], true)));
  } else if (v.tab === 'att' || v.tab === 'def' || v.tab === 'pass' || v.tab === 'phys') {
    const cat = v.tab;
    const ms = TM.filter(m => m.c === cat);
    const rows = card(({ att: '공격 지표', def: '수비 지표', pass: '빌드업·점유 지표', phys: '체력 지표' })[cat], '막대 = 리그 백분위 (초록 상위·주황 하위·회색은 성향)', h('div', { class: 'dcmrs' }, ...ms.map(m => mrow(D, m, id))));
    const PLs = teamPlayers(D, id, 90);
    const topP = (k, n, lab, minM) => { const m = PMK[k]; const L = PLs.filter(P => P.min >= (minM || 90) && (!m.gk || P.role === 'GK')).map(P => ({ P, v: m.f(P) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, n || 8);
      return L.length ? hbars(L.map(x => ({ lab: pLink(x.P.id), v: x.v, txt: fmt(m, x.v), hl: x.P.id === 'ME', tip: `<b>${esc(pnm(x.P.id))}</b> · ${esc(x.P.pos)}<br>${esc(m.l)} ${fmt(m, x.v)}<br>${x.P.apps}경기 ${x.P.min}분` }))) : h('div', { class: 'empty' }, '기록이 부족합니다.'); };
    if (cat === 'att') {
      const segs = DC().SIT.map(([k, l], i) => ({ l, v: T.gSit[k] || 0, col: PAL[i], tip: `${l}<br>득점 <b>${T.gSit[k] || 0}</b> · 비중 ${T.gf ? Math.round((T.gSit[k] || 0) / T.gf * 100) : 0}%<br>리그 평균 비중 ${avgShare(D, k)}%` }));
      const shots = v.smap === 'goal' ? T.shots.filter(x => x.res === '골') : v.smap === 'big' ? T.shots.filter(x => x.xg >= .3) : T.shots;
      body.append(grid(rows,
        card('주요 득점 루트', `${T.gf}골${T.og ? ` (상대 자책골 ${T.og} 포함 안 함)` : ''}`, donut(segs, [String(segs.reduce((a, x) => a + x.v, 0)), '골']), routeCmp(D, T)),
        card('슈팅 지도', `${shots.length}개`, h('div', { class: 'seg', style: { marginBottom: '8px' } }, ...[['all', '모든 슈팅'], ['big', 'xG 0.3 이상'], ['goal', '골']].map(([k, l]) => h('button', { class: v.smap === k ? 'on' : '', onclick: () => { v.smap = k; U.stay(); } }, l))), shotmap(shots, D, id + '|' + v.smap, false, id)),
        card('시간대별 득점·실점', '15분 단위', bins(T.bins, T.binsA)),
        card('팀 내 득점 순위', '', topP('g', 8)), card('90분당 xG (팀 내, 270분 이상)', '', topP('xg90', 8, null, 270)),
        card('슈팅 수 · 결정력', '경기당 슈팅 (가로) · 슈팅 전환율 (세로)', teamScatter('sh', 'conv', ['많이 쏘고 잘 넣음', '적게 쏘고 잘 넣음', '많이 쏘지만 덜 넣음', '적게 쏘고 덜 넣음']))));
    } else if (cat === 'def') {
      const segs = DC().SIT.map(([k, l], i) => ({ l, v: T.gaSit[k] || 0, col: PAL[i], tip: `${l}<br>실점 <b>${T.gaSit[k] || 0}</b>` }));
      body.append(grid(rows,
        card('실점 경로', `${T.ga}실점`, donut(segs, [String(T.ga), '실점'])),
        card('허용 슈팅 지도', `${(T.shotsA || []).length}개 · 상대가 우리 골문에 쏜 슈팅`, h('div', { class: 'seg', style: { marginBottom: '8px' } }, ...[['all', '모든 슈팅'], ['big', 'xG 0.3 이상'], ['goal', '실점']].map(([k, l]) => h('button', { class: (v.smapA || 'all') === k ? 'on' : '', onclick: () => { v.smapA = k; U.stay(); } }, l))),
          shotmap((T.shotsA || []).filter(x => (v.smapA || 'all') === 'goal' ? x.res === '골' : (v.smapA || 'all') === 'big' ? x.xg >= .3 : true), D, id + '|A|' + (v.smapA || 'all'), true, id)),
        card('압박 강도 · 실점 억제', '압박 강도 PPDA (가로, 왼쪽일수록 강한 압박) · 허용 xG (세로, 위로 갈수록 적게 허용)', teamScatter('ppda', 'xga', ['느슨하지만 잘 막음', '강하게 압박·잘 막음', '느슨하고 많이 허용', '압박하지만 많이 허용'], true)),
        card('태클 (팀 내, 90분당)', '', topP('tkl90', 8, null, 270)), card('가로채기 (팀 내, 90분당)', '', topP('int90', 8, null, 270)),
        card('그라운드 경합 성공률 (팀 내, 270분 이상)', '', topP('gdp', 8, null, 270)), card('공중볼 성공률 (팀 내, 270분 이상)', '', topP('adp', 8, null, 270)),
        card('시간대별 득점·실점', '', bins(T.bins, T.binsA))));
    } else if (cat === 'pass') {
      body.append(grid(rows,
        card('점유율 · 패스 성공률', '점유율 (가로) · 패스 성공률 (세로)', teamScatter('pos', 'passp', ['점유율·성공률 모두 높음', '점유율 낮음 · 성공률 높음', '점유율 높음 · 성공률 낮음', '점유율·성공률 모두 낮음'])),
        card('키패스 (팀 내, 90분당)', '', topP('kp90', 8, null, 270)), card('xA (팀 내, 90분당)', '', topP('xa90', 8, null, 270)),
        card('패스 성공률 (팀 내, 270분 이상)', '', topP('passp', 8, null, 270)), card('라인 브레이킹 패스 (팀 내, 90분당)', '', topP('lb90', 8, null, 270)),
        card('드리블 성공 (팀 내, 90분당)', '', topP('drb90', 8, null, 270)), card('크로스 (팀 내, 90분당)', '', topP('crs90', 8, null, 270))));
    } else {
      const P2 = PLs.filter(P => P.min >= 270 && P.role !== 'GK');
      const sc = P2.length >= 3 ? scatter(P2.map(P => ({ x: PMK.km90.f(P), y: PMK.spr90.f(P), lab: pnm(P.id).split(' ').pop(), hl: P.id === 'ME', click: P.id === 'ME' ? () => U.openMe() : P.id[0] !== '~' ? () => U.openPlayer(P.id) : null, tip: `<b>${esc(pnm(P.id))}</b> · ${esc(P.pos)}<br>90분당 ${PMK.km90.f(P).toFixed(2)}km · 스프린트 ${PMK.spr90.f(P).toFixed(1)}회<br>최고 속도 ${P.top.toFixed(1)}km/h` })), { xl: '90분당 활동량 (km)', yl: '90분당 스프린트 횟수', xd: 1, yd: 0, q: ['많이 뛰고 자주 질주', '적게 뛰지만 폭발적', '많이 뛰지만 질주는 적음', '활동량·질주 모두 적음'], nLab: 8 }) : h('div', { class: 'empty' }, '270분 이상 뛴 선수가 부족합니다.');
      body.append(grid(rows,
        card('90분당 활동량', '270분 이상 출전', topP('km90', 10, null, 270)), card('최고 속도', '시즌 최고 기록 (90분 이상 출전)', topP('top', 10, null, 90)),
        card('90분당 스프린트', '270분 이상 출전', topP('spr90', 10, null, 270)),
        card('활동량 · 스프린트', '팀 선수 · 평균선 기준 사분면 · 점을 누르면 선수', sc),
        card('리그 활동량 비교', '경기당 활동량 (가로) · 스프린트 횟수 (세로)', teamScatter('km', 'sprN', ['활동량·스프린트 모두 많음', '활동량 적음 · 스프린트 많음', '활동량 많음 · 스프린트 적음', '활동량·스프린트 모두 적음']))));
    }
  } else if (v.tab === 'pl') {
    const PM = DC().PM, scope = v.psc === 'lg' ? Object.values(D.players) : teamPlayers(D, id);
    const minM = +v.pmin || 0, list = scope.filter(P => P.min >= minM);
    const m = PMK[v.ps] || PMK.rt;
    list.sort((a, b) => m.f(b) - m.f(a));
    const cols = ['rt', 'g', 'a', 'xg90', 'xa90', 'kp90', 'drb90', 'passp', 'tkl90', 'int90', 'gdp', 'km90', 'spr90', 'top'];
    const SELW = (val, opts, on) => h('select', { class: 'wsel', onchange: ev => on(ev.target.value) }, ...opts.map(([k, l]) => { const o = h('option', { value: k }, l); if (String(k) === String(val)) o.selected = true; return o; }));
    const pmOpts = PM.filter(x => !x.tot || x.k === 'g' || x.k === 'a').map(x => [x.k, x.l]);
    const P2 = list.filter(P => P.role !== 'GK' || v.px === 'sv' || v.py === 'sv');
    const mx = PMK[v.px] || PMK.km90, my = PMK[v.py] || PMK.spr90;
    body.append(h('div', { class: 'wfilter' }, h('div', { class: 'seg' }, h('button', { class: v.psc !== 'lg' ? 'on' : '', onclick: () => { v.psc = 'team'; U.stay(); } }, '이 팀'), h('button', { class: v.psc === 'lg' ? 'on' : '', onclick: () => { v.psc = 'lg'; U.stay(); } }, '리그 전체')),
      SELW(v.pmin, [[0, '모든 출전'], [270, '270분 이상'], [540, '540분 이상'], [900, '900분 이상']], x => { v.pmin = +x; U.stay(); })));
    body.append(card('선수 사분면', `가로·세로 지표를 골라 비교 · ${v.psc === 'lg' ? '이 팀 선수는 파란색' : '이 팀 선수'} · 점을 누르면 선수`,
      h('div', { class: 'wfilter', style: { marginBottom: '6px' } }, h('span', { class: 'mute' }, '가로'), SELW(v.px, pmOpts, x => { v.px = x; U.stay(); }), h('span', { class: 'mute' }, '세로'), SELW(v.py, pmOpts, x => { v.py = x; U.stay(); })),
      P2.length >= 3 ? scatter(P2.slice(0, 400).map(P => ({ x: mx.f(P), y: my.f(P), lab: pnm(P.id).split(' ').pop(), hl: v.psc === 'lg' ? P.club === id : P.id === 'ME', col: v.psc === 'lg' ? DIM : '#5b6577', click: P.id === 'ME' ? () => U.openMe() : P.id[0] !== '~' ? () => U.openPlayer(P.id) : null, tip: `<b>${esc(pnm(P.id))}</b> · ${esc(P.pos)} · ${esc(sh(P.club))}<br>${esc(mx.l)} ${fmt(mx, mx.f(P))}<br>${esc(my.l)} ${fmt(my, my.f(P))}<br>${P.apps}경기 ${P.min}분` })), { xl: mx.l, yl: my.l, xd: mx.d, yd: my.d, nLab: v.psc === 'lg' ? 6 : 8 }) : h('div', { class: 'empty' }, '조건에 맞는 선수가 부족합니다.')));
    body.append(card(v.psc === 'lg' ? `${lg.name} 선수 지표` : '팀 내 선수 지표', `${list.length}명 · 머리글을 누르면 정렬`, h('div', { class: 'tscroll' }, h('table', { class: 'ltable dcpt' },
      h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, '선수'), v.psc === 'lg' ? h('th', null, '팀') : null, h('th', null, '포지션'), h('th', null, '경기'), h('th', null, '분'), ...cols.map(k => h('th', { class: 'click' + (v.ps === k ? ' on' : ''), onclick: () => { v.ps = k; U.stay(); }, title: PMK[k].l }, PMK[k].l.replace(/^90분당 /, '').replace('성공률', '%') + (v.ps === k ? ' ▾' : ''))))),
      h('tbody', null, ...list.slice(0, 120).map((P, i) => h('tr', { class: P.id === 'ME' ? 'me' : P.club === id && v.psc === 'lg' ? 'hlr' : '' }, h('td', null, i + 1), h('td', null, pLink(P.id)), v.psc === 'lg' ? h('td', null, h('span', { class: 'lnk', onclick: () => U.openClub(P.club) }, sh(P.club))) : null, h('td', null, h('span', { class: 'tpos' }, P.pos)), h('td', null, P.apps), h('td', { class: 'mute' }, P.min),
        ...cols.map(k => h('td', { class: v.ps === k ? 'on' : '' }, fmt(Object.assign({}, PMK[k], { u: PMK[k].u === '%' ? '%' : '' }), PMK[k].f(P)))))))))));
  } else if (v.tab === 'lg') {
    const cols = ['pts', 'gf', 'xg', 'conv', 'bigC', 'ga', 'xga', 'ppda', 'gdp', 'adp', 'pos', 'passp', 'crsp', 'km', 'sprN'];
    const MM = k => k === 'pts' ? { k: 'pts', l: '승점', b: 1, d: 0, f: X => X.pts } : TMK[k];
    const sm = MM(v.lsort) || MM('pts');
    const L = teams.slice().sort((a, b) => sm.b < 0 ? sm.f(a) - sm.f(b) : sm.f(b) - sm.f(a));
    const pctOf = (k, X) => { const m = MM(k); if (k === 'pts') { const r = table.findIndex(q => q.id === X.id); return (1 - r / Math.max(1, table.length - 1)) * 100; } return m.b === 0 ? null : DC().rank(D, k, X.id).pct; };
    const opts = TM.map(m => [m.k, m.l]);
    const SELW = (val, o2, on) => h('select', { class: 'wsel', onchange: ev => on(ev.target.value) }, ...o2.map(([k, l]) => { const o = h('option', { value: k }, l); if (String(k) === String(val)) o.selected = true; return o; }));
    body.append(card('팀 사분면', '가로·세로 지표를 골라 리그 팀을 비교 · 점을 누르면 그 팀',
      h('div', { class: 'wfilter', style: { marginBottom: '6px' } }, h('span', { class: 'mute' }, '가로'), SELW(v.tx, opts, x => { v.tx = x; U.stay(); }), h('span', { class: 'mute' }, '세로'), SELW(v.ty, opts, x => { v.ty = x; U.stay(); })),
      teamScatter(v.tx, v.ty, null, false)));
    body.append(card(`${lg.name} 팀 지표`, '칸 색 = 리그 백분위 (진할수록 상위) · 머리글을 누르면 정렬', h('div', { class: 'tscroll' }, h('table', { class: 'ltable dclt' },
      h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, '팀'), h('th', null, '경기'), ...cols.map(k => h('th', { class: 'click' + (v.lsort === k ? ' on' : ''), title: MM(k).l, onclick: () => { v.lsort = k; U.stay(); } }, MM(k).l.replace(/^경기당 /, '').replace(' (PPDA)', '') + (v.lsort === k ? ' ▾' : ''))))),
      h('tbody', null, ...L.map((X, i) => h('tr', { class: X.id === id ? 'me' : '' }, h('td', null, i + 1), h('td', null, h('span', { class: 'lnk', onclick: () => { v.team = X.id; v.tab = 'ov'; U.stay(); } }, sh(X.id)), ' ', h('span', { class: 'lnk mute', style: { fontSize: '11px' }, title: '구단 화면', onclick: () => U.openClub(X.id) }, '↗')), h('td', { class: 'mute' }, X.m),
        ...cols.map(k => { const m = MM(k), p = pctOf(k, X); return h('td', Object.assign({ class: 'heat', style: p == null ? null : { background: `rgba(57,135,229,${(.06 + p / 100 * .5).toFixed(2)})` } }, hov(`<b>${esc(nm(X.id))}</b><br>${esc(m.l)} ${fmt(m, m.f(X))}${p != null ? `<br>백분위 ${Math.round(p)}` : ''}`)), fmt(Object.assign({}, m, { u: m.u === '%' ? '%' : '' }), m.f(X))); }))))))));
  }
}
function avgShare(D, k) { const L = Object.values(D.teams).filter(T => T.gf); return L.length ? Math.round(L.reduce((a, T) => a + (T.gSit[k] || 0) / T.gf, 0) / L.length * 100) : 0; }
function routeCmp(D, T) {
  return h('div', { class: 'dcrc' }, ...DC().SIT.map(([k, l], i) => { const me = T.gf ? Math.round((T.gSit[k] || 0) / T.gf * 100) : 0, av = avgShare(D, k), df = me - av;
    return h('div', { class: 'dcrcr' }, h('span', null, h('i', { style: { background: PAL[i] } }), l), h('b', null, me + '%'), h('span', { class: 'mute' }, `평균 ${av}%`), h('span', { class: df > 4 ? 'up' : df < -4 ? 'dn' : 'mute' }, df ? (df > 0 ? '+' : '') + df + '%p' : '±0')); }));
}
U.pages.dc = function () {
  const root = h('div', { class: 'wrap prof screen dcpage', style: { maxWidth: '1280px' } });
  root.append(U.pageHead('데이터센터', '리그·대륙 대회·국내 컵·국가대항전의 상세 기록 경기를 모아 만든 팀·선수 지표 (진행 중 시즌). 점·막대·꼭짓점에 올리면 값이 보입니다'));
  root.append(U.dcView({}));
  return root;
};
document.addEventListener('scroll', tipHide, { passive: true, capture: true });
})(window);
