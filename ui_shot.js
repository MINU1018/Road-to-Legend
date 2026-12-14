// Road to Legend — 슈팅 맵 (v54, FotMob 스타일)
// 원을 누르면(가장 가까운 슈팅을 고름) 선택 원이 그 자리로 옮겨 가고, 그 원에서 골문 도착 지점까지 선이 뻗어 나간다.
// 아래에는 슛 유형·상황·결과·수비 압박과 골문 그림(도착 위치), xG·xGOT. ‹ › 로 앞뒤 슈팅.
// 경기 상세(양 팀, 가로 전체 경기장)·선수 프로필·데이터센터(세로 반 코트)가 같이 쓴다.
(function (G) {
'use strict';
const U = G.TCUI, C = G.TC, h = U.h;
const NS = 'http://www.w3.org/2000/svg';
const sv = (t, a) => { const e = document.createElementNS(NS, t); if (a) for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); return e; };
const f2 = x => (+x || 0).toFixed(2);
const RESL = { '골': '골', '선방': '선방됨', '막힘': '막힘', '빗나감': '빗나감', '골대': '골대 맞음' };
const onT = z => z.res === '골' || z.res === '선방';
const prL = z => z.sit === '페널티킥' ? '없음' : z.pr == null ? '-' : z.pr < .3 ? '약함' : z.pr < .62 ? '보통' : '강함';

// 경기장 좌표 (m). full: s=0은 오른쪽 골문(x=105), s=1은 왼쪽 골문 / half: 골문이 위 (y=0)
function geo(mode) {
  if (mode === 'half') return { vb: '-3 -4 74 49', W: 68, P: (z, dx, dy) => [34 + dy, dx], GL: (z, gy) => [34 + gy, 0], clip: [-2, -3, 70, 47] };
  return { vb: '-3 -2 111 72', W: 105, P: (z, dx, dy) => z.s === 1 ? [dx, 34 - dy] : [105 - dx, 34 + dy], GL: (z, gy) => z.s === 1 ? [0, 34 - gy] : [105, 34 + gy], clip: [-2, -1, 109, 70] };
}
function pitch(g, mode) {
  const L = { stroke: 'rgba(255,255,255,.22)', 'stroke-width': .32, fill: 'none' };
  if (mode === 'half') {
    g.append(sv('rect', { x: -3, y: -4, width: 74, height: 49, fill: '#1b1f27', rx: 2 }));
    g.append(sv('rect', Object.assign({ x: 0, y: 0, width: 68, height: 44 }, L)));
    g.append(sv('rect', Object.assign({ x: 13.84, y: 0, width: 40.32, height: 16.5 }, L)));
    g.append(sv('rect', Object.assign({ x: 24.84, y: 0, width: 18.32, height: 5.5 }, L)));
    g.append(sv('rect', Object.assign({ x: 30.34, y: -1.6, width: 7.32, height: 1.6 }, L, { stroke: 'rgba(255,255,255,.4)' })));
    g.append(sv('circle', { cx: 34, cy: 11, r: .35, fill: 'rgba(255,255,255,.3)' }));
    g.append(sv('path', Object.assign({ d: 'M26.7 16.5 A9.15 9.15 0 0 0 41.3 16.5' }, L)));
    g.append(sv('path', Object.assign({ d: 'M24.85 44 A9.15 9.15 0 0 1 43.15 44' }, L)));
    return;
  }
  g.append(sv('rect', { x: -3, y: -2, width: 111, height: 72, fill: '#1b1f27', rx: 2 }));
  for (const [t, a] of [['rect', { x: 0, y: 0, width: 105, height: 68 }], ['line', { x1: 52.5, y1: 0, x2: 52.5, y2: 68 }], ['circle', { cx: 52.5, cy: 34, r: 9.15 }], ['rect', { x: 0, y: 13.84, width: 16.5, height: 40.32 }], ['rect', { x: 88.5, y: 13.84, width: 16.5, height: 40.32 }], ['rect', { x: 0, y: 24.84, width: 5.5, height: 18.32 }], ['rect', { x: 99.5, y: 24.84, width: 5.5, height: 18.32 }], ['rect', { x: -1.6, y: 30.34, width: 1.6, height: 7.32 }], ['rect', { x: 105, y: 30.34, width: 1.6, height: 7.32 }]])
    g.append(sv(t, Object.assign({}, a, L)));
  g.append(sv('path', Object.assign({ d: 'M16.5 26.7 A9.15 9.15 0 0 1 16.5 41.3' }, L))); g.append(sv('path', Object.assign({ d: 'M88.5 26.7 A9.15 9.15 0 0 0 88.5 41.3' }, L)));
}
// 슈팅 끝 지점 (경기장 좌표)
function endOf(z, Gm) {
  const [x0, y0] = Gm.P(z, z.dx, z.dy);
  const gy = z.gy != null ? z.gy : 0;
  if (z.res === '막힘') { const [x1, y1] = Gm.GL(z, gy), L = Math.hypot(x1 - x0, y1 - y0) || 1, k = Math.min(.9, (z.bd || 2.5) / L); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]; }
  return Gm.GL(z, Math.max(-9, Math.min(9, gy)));
}
// 골문 그림 (슈팅한 선수 쪽에서 본 모습)
function goalBox(z, col) {
  const g = sv('svg', { viewBox: '-5 -1.3 10 4.3', class: 'shgoal', role: 'img', 'aria-label': '골문 도착 위치' });
  for (let x = -3.4; x <= 3.4; x += .45) g.append(sv('line', { x1: x, y1: 0, x2: x, y2: 2.44, stroke: 'rgba(255,255,255,.1)', 'stroke-width': .04 }));
  for (let y = .3; y < 2.44; y += .4) g.append(sv('line', { x1: -3.66, y1: y, x2: 3.66, y2: y, stroke: 'rgba(255,255,255,.1)', 'stroke-width': .04 }));
  g.append(sv('path', { d: 'M-3.66 2.44 V0 H3.66 V2.44', fill: 'none', stroke: '#e9ecf1', 'stroke-width': .12, 'stroke-linejoin': 'round' }));
  g.append(sv('line', { x1: -4.8, y1: 2.44, x2: 4.8, y2: 2.44, stroke: 'rgba(255,255,255,.3)', 'stroke-width': .05 }));
  if (z && z.gy != null && z.gz != null && z.res !== '막힘') {
    const x = Math.max(-4.75, Math.min(4.75, z.gy)), y = Math.max(-1.15, 2.44 - z.gz);
    const goal = z.res === '골';
    g.append(sv('circle', { cx: x, cy: y, r: .2, fill: goal ? col : onT(z) ? col : 'none', stroke: goal ? '#fff' : col, 'stroke-width': .07, class: 'shgdot' }));
  }
  return g;
}

U.shotViz = function (opt) {
  const shots = (opt.shots || []).filter(z => z && z.dx != null && z.dy != null);
  const mode = opt.mode || 'full', Gm = geo(mode), st = opt.state || {}, key = opt.key || 'shot';
  const col = z => (opt.col ? opt.col(z) : '#5fa8ff');
  const small = mode === 'half' ? (opt.dense ? [.42, 1.15] : [.55, 1.5]) : [.62, 1.85];
  const rOf = z => small[0] + Math.sqrt(Math.max(.01, z.xg || .01)) * small[1];
  let cur = st[key] != null && shots[st[key]] ? st[key] : Math.max(0, shots.findIndex(z => z.res === '골'));
  if (!shots.length) cur = -1;
  const root = h('div', { class: 'shviz ' + mode, tabindex: '0' });
  const svg = sv('svg', { viewBox: Gm.vb, class: 'shpitch', role: 'img', 'aria-label': '슈팅 맵' });
  pitch(svg, mode);
  // 점: 골은 위에 그린다
  const dots = sv('g', { class: 'shdots' });
  const order = shots.map((z, i) => i).sort((a, b) => (shots[a].res === '골') - (shots[b].res === '골'));
  const dotEl = [];
  for (const i of order) { const z = shots[i], [x, y] = Gm.P(z, z.dx, z.dy), c = col(z), goal = z.res === '골';
    // v79.4: 골은 유효 슈팅과 확실히 구분 — 흰 테두리 + 바깥 고리 + 조금 더 크게
    if (goal) dots.append(sv('circle', { cx: x, cy: y, r: rOf(z) + .75, fill: 'none', stroke: c, 'stroke-width': .3, 'stroke-opacity': .95 }));
    const e = sv('circle', { cx: x, cy: y, r: goal ? Math.max(rOf(z), small[0] + .55) : rOf(z), fill: goal ? c : onT(z) ? c : 'transparent', 'fill-opacity': goal ? 1 : onT(z) ? .42 : 0, stroke: goal ? '#fff' : c, 'stroke-width': goal ? .42 : .26, 'stroke-opacity': goal ? 1 : .9 });
    dotEl[i] = e; dots.append(e); }
  svg.append(dots);
  // 선 + 선택 원 + 호버 원
  const line = sv('line', { class: 'shline', 'stroke-width': mode === 'half' ? .42 : .5, 'stroke-linecap': 'round' });
  const endM = sv('circle', { class: 'shend', r: .55 });
  const selG = sv('g', { class: 'shsel' }), selC = sv('circle', { r: 2, class: 'shselc' }), selR = sv('circle', { r: 3, class: 'shselr' });
  selG.append(selR, selC);
  const hov = sv('circle', { class: 'shhov', r: 2 });
  svg.append(line, endM, hov, selG);
  // 누르기: 가장 가까운 슈팅 (원보다 넉넉한 범위)
  const hit = sv('rect', { x: Gm.clip[0], y: Gm.clip[1], width: Gm.clip[2], height: Gm.clip[3], fill: 'transparent', class: 'shhit' });
  svg.append(hit);
  const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : null; };
  const nearest = ev => { const p = toSvg(ev); if (!p) return -1; let bi = -1, bd = 1e9; shots.forEach((z, i) => { const [x, y] = Gm.P(z, z.dx, z.dy), d = Math.hypot(x - p.x, y - p.y) - rOf(z) * .6; if (d < bd) { bd = d; bi = i; } }); return bd < (mode === 'half' ? 4.5 : 6) ? bi : -1; };
  hit.addEventListener('click', ev => { const i = nearest(ev); if (i >= 0) select(i, true); });
  hit.addEventListener('pointermove', ev => { if (ev.pointerType === 'touch') return; const i = nearest(ev); if (i < 0 || i === cur) { hov.style.opacity = 0; hit.style.cursor = 'default'; return; } const z = shots[i], [x, y] = Gm.P(z, z.dx, z.dy); hov.setAttribute('cx', x); hov.setAttribute('cy', y); hov.setAttribute('r', rOf(z) + .9); hov.style.opacity = 1; hit.style.cursor = 'pointer'; });
  hit.addEventListener('pointerleave', () => { hov.style.opacity = 0; });
  // 아래 정보
  const navName = h('div', { class: 'shnavn' });
  const prev = h('button', { class: 'shnavb', 'aria-label': '이전 슈팅', onclick: () => step(-1) }, '‹');
  const next = h('button', { class: 'shnavb', 'aria-label': '다음 슈팅', onclick: () => step(1) }, '›');
  const nav = h('div', { class: 'shnav' }, prev, navName, next);
  const info = h('div', { class: 'shinfo' });
  const extra = h('div', { class: 'shextra' });
  root.append(...[h('div', { class: 'shpw' }, svg), opt.legend === false ? null : legend(), shots.length ? nav : h('div', { class: 'mute shempty' }, opt.empty || '슈팅이 없습니다'), shots.length ? info : null, extra].filter(Boolean));
  root.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); } else if (e.key === 'ArrowRight') { step(1); e.preventDefault(); } });
  function legend() { const c = opt.legendCol || '#8b94a3';
    return h('div', { class: 'shleg2 mute' }, h('span', null, h('i', { class: 'lg2', style: { background: c, borderColor: '#fff', boxShadow: `0 0 0 2px ${c}` } }), '골'), h('span', null, h('i', { class: 'lg2', style: { background: c + '6b', borderColor: c } }), '유효 슈팅'), h('span', null, h('i', { class: 'lg2', style: { borderColor: c } }), '빗나감·막힘'), h('span', null, '원 크기 = xG'), h('span', { class: 'shtip' }, '원을 누르면 슈팅 경로')); }
  function step(dv) { if (!shots.length) return; const seq = shots.map((z, i) => i); const k = seq.indexOf(cur); select(seq[(k + dv + seq.length) % seq.length], true); }
  let tmr = null;
  function select(i, anim) {
    if (i < 0 || !shots[i]) return;
    cur = i; st[key] = i; if (opt.onSel) opt.onSel(i, shots[i]);
    const z = shots[i], c = col(z), [x, y] = Gm.P(z, z.dx, z.dy), [ex, ey] = endOf(z, Gm), r0 = rOf(z);
    dotEl.forEach((e, j) => e && e.classList.toggle('dim', j !== i));
    selC.setAttribute('r', r0); selC.setAttribute('fill', z.res === '골' ? c : onT(z) ? c : 'transparent'); selC.setAttribute('fill-opacity', z.res === '골' ? 1 : onT(z) ? .55 : 0); selC.setAttribute('stroke', z.res === '골' ? '#fff' : c);
    selR.setAttribute('r', r0 + (mode === 'half' ? .9 : 1.15)); selR.setAttribute('stroke', c);
    selG.style.transition = anim ? '' : 'none'; selG.style.transform = `translate(${x}px, ${y}px)`;
    line.setAttribute('x1', x); line.setAttribute('y1', y); line.setAttribute('x2', ex); line.setAttribute('y2', ey); line.setAttribute('stroke', c);
    const L = Math.hypot(ex - x, ey - y); line.style.transition = 'none'; line.style.strokeDasharray = L; line.style.strokeDashoffset = L;
    endM.setAttribute('cx', ex); endM.setAttribute('cy', ey); endM.setAttribute('fill', z.res === '골' ? c : 'none'); endM.setAttribute('stroke', c); endM.style.transition = 'none'; endM.style.opacity = 0;
    endM.setAttribute('r', z.res === '막힘' ? .5 : .55);
    clearTimeout(tmr);
    const draw = () => { line.getBoundingClientRect(); line.style.transition = `stroke-dashoffset ${Math.min(.6, .25 + L / 120)}s cubic-bezier(.3,.7,.2,1)`; line.style.strokeDashoffset = 0; endM.style.transition = 'opacity .2s ease ' + Math.min(.5, .2 + L / 140) + 's'; endM.style.opacity = 1; };
    if (anim && !matchMedia('(prefers-reduced-motion: reduce)').matches) tmr = setTimeout(draw, 330); else { line.style.strokeDashoffset = 0; endM.style.opacity = 1; }
    renderInfo(z, c, anim);
  }
  function renderInfo(z, c, anim) {
    const nm = opt.nameOf ? opt.nameOf(z.p) : String(z.p || '');
    navName.replaceChildren(opt.crest ? opt.crest(z) : h('span', { class: 'shcdot', style: { background: c } }), h('span', { class: 'mm' }, (U.fmtMin ? U.fmtMin(z.m, z.et) : z.m + "'")), opt.pLink ? opt.pLink(z.p, z) : h('b', null, nm), h('small', { class: 'mute shcnt' }, `${shots.indexOf(z) + 1}/${shots.length}`));
    const tags = [];
    if (z.one) tags.push(h('span', { class: 'shtag' }, '1대1'));
    if (z.big) tags.push(h('span', { class: 'shtag gold' }, '빅 찬스'));
    if (z.fk) tags.push(h('span', { class: 'shtag' }, '직접 프리킥'));
    const sitL = z.pk && C.PKT ? ((C.PKT.find(t => t.k === z.pk) || {}).n || z.sit) : (z.sit === '일반 플레이' ? '오픈 플레이' : z.sit);
    const rows = [['슈팅 유형', z.type], ['상황', sitL], ['결과', RESL[z.res] || z.res], ['수비 압박', prL(z)], ['거리', `${Math.round(Math.hypot(z.dx, z.dy))}m`]];
    const asL = opt.asLink || opt.pLink; if (z.as && asL) rows.push(['키패스', asL(z.as, null)]);
    const g = goalBox(z, c); if (anim) g.classList.add('pop');
    info.replaceChildren(
      h('div', { class: 'shrows' }, ...rows.map(([k, v]) => h('div', { class: 'shr' }, h('span', { class: 'mute' }, k), h('b', null, v))), tags.length ? h('div', { class: 'shtags' }, ...tags) : null),
      h('div', { class: 'shgw' }, g, h('div', { class: 'shxg' }, h('div', null, h('b', null, f2(z.xg)), h('small', { class: 'mute' }, 'xG')), h('div', null, h('b', null, onT(z) && z.xgot != null ? f2(z.xgot) : '-'), h('small', { class: 'mute' }, 'xGOT')))));
    extra.replaceChildren(...(opt.extra ? [].concat(opt.extra(z) || []) : []));
  }
  if (cur >= 0) requestAnimationFrame(() => select(cur, false));
  root._sel = i => select(i, true);
  return root;
};
// 슈팅 장면 다시보기 버튼 (경기 o: showMatch에 쓰는 객체)
U.shotReplayBtn = function (o, z) {
  if (U.NO2D) return null; // v79.4: 2D 장면 재현 비활성화
  if (!U.openMatchScene || !o || !o.d || !o.d.ln || !z || !z.p) return null;
  const e = z.res === '골' ? (o.d.ev || []).find(e => 'gp'.includes(e.k) && e.s === z.s && e.m === z.m && e.p === z.p) : null;
  return h('button', { class: 'btn ghost sm shrp', onclick: () => U.openMatchScene(o, e ? { m: z.m, k: 'goal', e } : { m: z.m, k: 'chance', sh: z }) }, '▶ 장면 다시보기');
};
U.shotXgHelp = () => h('details', { class: 'mxgq' }, h('summary', null, 'xG·xGOT는 어떻게 계산하나요?'),
  h('div', { class: 'mute' }, '기대 득점(xG): 슈팅 지점에서 골대까지의 거리와 두 골대가 이루는 각도를 기본으로, 발/헤더, 수비 압박, 1대1 여부, 역습·직접 프리킥 같은 상황을 더해 로지스틱 함수로 확률(0~1)을 냅니다. 같은 자리·같은 조건이면 같은 값입니다. 페널티킥은 0.79.'),
  h('div', { class: 'mute', style: { marginTop: '4px' } }, '유효 슈팅 기대 득점(xGOT): 골문 안으로 간 슈팅만 계산합니다. xG에 공이 골문 어디로 갔는지(골대 가까이·구석일수록 높고, 골키퍼 정면 가운데는 낮음)를 더합니다. 빗나간 슈팅은 xGOT가 없습니다.'));

// v58: 슈팅 유형 필터 (공용) — 묶음(결과·상황·부위·위치·xG)마다 하나씩, 묶음끼리는 함께 적용
U.SHF = [['g', 'res', '득점', x => x.res === '골'], ['ot', 'res', '유효 슈팅', x => x.res === '골' || x.res === '선방'], ['miss', 'res', '빗나감·막힘', x => x.res !== '골' && x.res !== '선방'],
  ['open', 'sit', '오픈 플레이', x => x.sit === '오픈 플레이' || x.sit === '일반 플레이'], ['ctr', 'sit', '역습', x => x.sit === '역습'], ['corner', 'sit', '코너킥', x => x.sit === '코너킥'], ['set', 'sit', '세트피스', x => x.sit === '세트피스' && !x.fk], ['fk', 'sit', '직접 프리킥', x => !!x.fk], ['pen', 'sit', '페널티킥', x => x.sit === '페널티킥'], ['crs', 'sit', '크로스에서', x => /크로스/.test(x.at || '')],
  ['head', 'body', '헤더', x => x.type === '헤더'], ['left', 'body', '왼발', x => x.type === '왼발'], ['right', 'body', '오른발', x => x.type === '오른발'],
  ['in', 'zone', '박스 안', x => x.inBox != null ? x.inBox : x.dx <= 16.5 && Math.abs(x.dy) <= 20.2], ['out', 'zone', '박스 밖', x => !(x.inBox != null ? x.inBox : x.dx <= 16.5 && Math.abs(x.dy) <= 20.2)],
  ['big', 'xg', 'xG 0.3 이상', x => x.xg >= .3], ['one', 'xg', '1대1', x => !!x.one]];
U.shotFilt = function (SH, f, onSet, opt) {
  opt = opt || {}; f = f || {}; const L = U.SHF.filter(x => !(opt.skip || []).includes(x[0]));
  const ok = (x, skipG) => Object.entries(f).every(([g, k]) => g === skipG || !k || (L.find(e => e[0] === k) || [0, 0, 0, () => true])[3](x));
  const shown = SH.filter(x => ok(x));
  const chips = h('div', { class: 'pfchips shfl' }, ...L.map((e, i) => { const [k, g, l, fn] = e, on = f[g] === k, n = SH.filter(x => ok(x, g) && fn(x)).length;
    const sep = i && L[i - 1][1] !== g ? h('span', { class: 'pfcsep' }) : null;
    return [sep, n || on ? h('button', { class: 'chip' + (on ? ' gold' : ''), onclick: () => onSet(Object.assign({}, f, { [g]: on ? null : k })) }, `${l} ${n}`) : null]; }).flat().filter(Boolean),
    Object.values(f).some(Boolean) ? h('button', { class: 'chip', onclick: () => onSet({}) }, '필터 해제') : null);
  return { shown, chips };
};
})(window);
