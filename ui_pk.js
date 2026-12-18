// Road to Legend — 푸스카스상 화면 (시상·역사 > 푸스카스상)과 2D 골 재현
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI;
const { h, crest } = U;
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at || {}) e.setAttribute(k, at[k]); return e; };
const teamCol = (w, id, alt) => { const c = w.clubs[id] || {}; let col = c.c1; if (!col || U.lum(col) < .16 || U.lum(col) > .92) col = c.c2 && U.lum(c.c2) >= .16 && U.lum(c.c2) <= .92 ? c.c2 : alt; return col; };
const KIND = { lg: '리그', cup: '컵', cont: '대륙 대회' };

// ---------- 2D 재현 ----------
// 하프 코트(미터 → 화면 10배). 위쪽이 상대 골문
const SC = 10, X = x => 340 + x * SC, Y = y => 40 + y * SC;
function pitchSvg() {
  const s = el('svg', { viewBox: '0 0 680 600', class: 'pksvg' });
  s.innerHTML = `<rect x="0" y="0" width="680" height="600" fill="#0f3d2b"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="0" y="${40 + i * 92}" width="680" height="46" fill="#124733"/>`).join('')}
  <g fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2">
  <rect x="${X(-34)}" y="${Y(0)}" width="680" height="${52.5 * SC}"/>
  <rect x="${X(-20.16)}" y="${Y(0)}" width="${40.32 * SC}" height="${16.5 * SC}"/>
  <rect x="${X(-9.16)}" y="${Y(0)}" width="${18.32 * SC}" height="${5.5 * SC}"/>
  <path d="M ${X(-7.3)} ${Y(16.5)} A ${9.15 * SC} ${9.15 * SC} 0 0 0 ${X(7.3)} ${Y(16.5)}"/>
  <circle cx="${X(0)}" cy="${Y(52.5)}" r="${9.15 * SC}"/></g>
  <circle cx="${X(0)}" cy="${Y(11)}" r="3" fill="rgba(255,255,255,.7)"/>
  <rect x="${X(-3.66)}" y="${Y(0) - 22}" width="${7.32 * SC}" height="22" fill="rgba(255,255,255,.08)" stroke="#fff" stroke-width="3"/>`;
  return s;
}
function replay(s, x, opts) {
  const w = s.w, g = C.pkGeo(x), home = teamCol(w, x[3], '#f2c14e'); let away = teamCol(w, x[4], '#5fa8ff');
  if (away === home) away = '#e9ecf1';
  const svg = pitchSvg();
  const trail = el('polyline', { fill: 'none', stroke: 'rgba(255,255,255,.75)', 'stroke-width': 2, 'stroke-dasharray': '5 5', points: '' }); svg.append(trail);
  const dot = (col, r, lbl, stroke) => { const gg = el('g'); gg.append(el('circle', { r, fill: col, stroke: stroke || 'rgba(255,255,255,.9)', 'stroke-width': 2 })); if (lbl) { const t = el('text', { y: 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 800, fill: U.lum(col) > .6 ? '#111' : '#fff' }); t.textContent = lbl; gg.append(t); } svg.append(gg); return gg; };
  const defs = g.defs.map(() => dot(away, 11)), mates = g.mates.map(() => dot(home, 11)), keeper = dot('#f2e14e', 11, 'GK', '#222'), me = dot(home, 14, '★');
  const shadow = el('ellipse', { rx: 5, ry: 3, fill: 'rgba(0,0,0,.45)' }), ball = el('circle', { r: 5, fill: '#fff', stroke: '#111', 'stroke-width': 1.5 }); svg.append(shadow, ball);
  const cap = h('div', { class: 'pkcap mute' }, '');
  const put = (n, p) => { if (p) n.setAttribute('transform', `translate(${X(p[1])},${Y(p[2])})`); };
  let raf = 0, t0 = 0; const DUR = 4600;
  const frame = ts => {
    if (!t0) t0 = ts; const t = Math.min(1, (ts - t0) / DUR);
    g.defs.forEach((tr, i) => put(defs[i], C.pkAt(tr, t))); g.mates.forEach((tr, i) => put(mates[i], C.pkAt(tr, t)));
    put(keeper, C.pkAt(g.gk, t)); put(me, C.pkAt(g.me, t));
    const b = C.pkAt(g.ball, t); if (b) { shadow.setAttribute('cx', X(b[1])); shadow.setAttribute('cy', Y(b[2])); ball.setAttribute('cx', X(b[1])); ball.setAttribute('cy', Y(b[2]) - b[3] * 7); ball.setAttribute('r', 5 + b[3] * .5); }
    if (t >= g.shotT) { const pts = g.ball.filter(p => p[0] >= g.shotT && p[0] <= t).map(p => `${X(p[1])},${Y(p[2]) - p[3] * 7}`); trail.setAttribute('points', pts.join(' ')); } else trail.setAttribute('points', '');
    cap.textContent = t < g.shotT ? '' : t < g.t1 ? `${g.name}!` : `골! ${U.fmtMin(x[6])} ${C.pkName(s, x)}`;
    if (t < 1) raf = requestAnimationFrame(frame);
  };
  const play = () => { cancelAnimationFrame(raf); t0 = 0; raf = requestAnimationFrame(frame); };
  play();
  return { node: h('div', { class: 'pkstage' }, svg, cap), play, stop: () => cancelAnimationFrame(raf) };
}
// v46: 골 장면 다시보기와 같은 2D 움직임 엔진으로 재현. 그 경기 출전 명단·포메이션이 보관돼 있으면 그대로, 없으면 기본 대형
U.pkReplay = function (s, x) {
  const w = s.w, T = C.PKT[x[7]];
  const opp = w.clubs[x[4]] || {}, mine = w.clubs[x[3]] || {};
  const nameOf = id => id === 'ME' ? s.p.name : (C.MD && C.MD.nameOf ? C.MD.nameOf(id, s) : '') || '';
  const start = async (stage, SB, cap, res0) => {
    let o = null; try { o = U.findRecMatch ? await U.findRecMatch(s, x[3], x[5], x[4]) : null; } catch (e) { o = null; }
    let ms = null; if (o && o.d && o.d.ln && U.matchMs) { try { ms = U.matchMs(o); } catch (e) { ms = null; } }
    const atk = o ? (o.a === x[3] ? 0 : 1) : 0, m = x[6];
    const ids = [x[3], x[4]], sideId = sd => atk === 0 ? ids[sd] : ids[1 - sd];
    const cols = [0, 1].map(sd => U.teamColor ? U.teamColor(sideId(sd), null, sd) : (sd ? '#5fa8ff' : '#f2c14e'));
    const DEF = ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CM', 'LW', 'ST', 'RW'];
    const gen = (sd, pre) => DEF.map((pos, i) => ({ id: pre + i, pos, role: pos === 'GK' ? 'GK' : pos, sl: i, on: 0, off: 90 }));
    let teams;
    if (ms && ms.PL) teams = [0, 1].map(sd => ({ col: cols[sd], fm: ms.fm && ms.fm[sd], ln: ms.PL[sd].filter(p => (p.on || 0) <= m && (p.off == null || p.off >= m)).sort((a, b) => (b.role === 'GK') - (a.role === 'GK')).slice(0, 11).map(p => ({ id: p.id, pos: p.pos, role: p.role, sl: p.sl })) }));
    else teams = [{ col: cols[0], fm: '4-3-3', ln: gen(0, 'a') }, { col: cols[1], fm: '4-3-3', ln: gen(1, 'b') }];
    let gen0 = !(ms && ms.PL);
    for (let sd = 0; sd < 2; sd++) if (teams[sd].ln.length < 7) { teams[sd] = { col: cols[sd], fm: '4-3-3', ln: gen(sd, sd ? 'b' : 'a') }; gen0 = true; }
    if (gen0) ms = null;
    if (!teams[atk].ln.some(p => String(p.id) === String(x[1]))) { const st = teams[atk].ln.find(p => /ST|CF/.test(p.pos)) || teams[atk].ln[teams[atk].ln.length - 1]; st.id = x[1]; }
    const e = o && o.d && o.d.ev ? o.d.ev.find(z => z.k === 'g' && String(z.p) === String(x[1]) && z.m === m) : null;
    const dist = x[9], dyv = clamp(x[10] || 0, -25, 25), dxv = Math.sqrt(Math.max(4, dist * dist - dyv * dyv));
    const k = T.k, args = { scorer: x[1], ast: e && e.a ? e.a : null, kind: 'goal', pk: k, sit: k === 'fk' ? '세트피스' : '오픈 플레이', type: k === 'volley' || k === 'bike' ? '오른발' : null, dx: dxv, dy: dyv };
    if (k === 'solo' || k === 'curl' || k === 'rocket' || k === 'chip' || k === 'half') args.ast = null;
    const names = [0, 1].map(sd => { const c = w.clubs[sideId(sd)] || {}; return c.short || c.name || ''; });
    SB.names(names, cols);
    const run = () => {
      // 장면 안에서는 득점 팀을 0번(오른쪽 공격)으로 둔다
      const seed = U.MOT.hash('pk|' + x[5] + '|' + x[1] + '|' + m);
      const sc = [0, 0]; SB.set(sc[0], sc[1], U.fmtMin(m)); res0.textContent = '';
      const onGoal = () => { sc[0]++; SB.set(sc[0], sc[1]); res0.textContent = `${U.fmtMin(m)} 골 · ${C.pkName(s, x)}`; };
      let clip = null;
      if (U.HLX) { try { clip = U.HLX.make(Object.assign({}, args, { atk: 0, half: 1, seed, nameOf, ovrOf: U.hlOvr, teams: [0, 1].map(sd => ({ name: names[sd], short: names[sd], col: cols[sd], fm: teams[sd].fm, ln: teams[sd].ln })) })); } catch (e) { console.error(e); } }
      if (clip) return U.HLX.play(stage, clip, { meId: 'ME', onEvent: k => { if (k === 'goal') onGoal(); } });
      const S0 = U.MOT.mkState(teams, [1, -1], seed);
      const fr = U.MOT.scene(S0, Object.assign({ atk: 0 }, args, { atk: 0 }));
      const info = U.motionInfo(S0, teams, [], nameOf);
      return U.playFrames(stage, fr, info, { onLabel: l => { if (l === 'goal') onGoal(); } });
    };
    // 득점 팀이 0번이 되도록 팀 순서를 맞춘다
    if (atk === 1) { teams = [teams[1], teams[0]]; names.reverse(); cols.reverse(); SB.names(names, cols); }
    cap.textContent = `${C.pkName(s, x)} · ${T.n} · 약 ${Math.round(dist)}m${ms ? '' : ' · 경기 명단이 보관되지 않아 기본 대형으로 재현'}`;
    return run;
  };
  U.overlay(close => {
    const cv = h('canvas', { class: 'rpcv' }), sbx = h('div', { class: 'sbd' }), stage = h('div', { class: 'rpstage' }, cv, sbx), cap = h('div', { class: 'mute', style: { fontSize: '12.5px' } }, '불러오는 중…'), res0 = h('div', { class: 'lfres' });
    const SB = { names(n, c) { this.n = n; this.c = c; }, set(a, b, mm) { if (mm != null) this.m = mm; sbx.replaceChildren(h('i', { style: { background: this.c[0] } }), h('span', null, this.n[0]), h('b', null, a), h('em', null, '-'), h('b', null, b), h('span', null, this.n[1]), h('i', { style: { background: this.c[1] } }), h('span', { class: 'sbm' }, this.m || '')); } };
    let runF = null, stopF = null;
    start(cv, SB, cap, res0).then(r => { runF = r; stopF = r(); }).catch(e => { console.error(e); cap.textContent = '재현을 만들지 못했습니다.'; });
    close.x = () => { if (stopF) stopF(); close(); };
    return h('div', null,
      h('div', { class: 'head', style: { gridTemplateColumns: 'minmax(0,1fr) auto', alignItems: 'center' } }, h('div', null, h('b', { style: { fontSize: '16px' } }, `${C.pkName(s, x)} · ${T.n}`), h('div', { class: 'mute', style: { fontSize: '12px' } }, `${mine.name || ''} vs ${opp.name || ''} · ${x[12] || KIND[x[8]] || ''} · ${C.fmtDateY(x[5])} · ${U.fmtMin(x[6])} · 약 ${Math.round(x[9])}m`)),
        h('button', { class: 'btn ghost sm', onclick: () => { if (stopF) stopF(); close(); } }, '닫기')),
      h('div', { class: 'body' }, stage, res0, cap, h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' } },
        h('button', { class: 'btn sm', onclick: () => { if (stopF) stopF(); if (runF) stopF = runF(); } }, '다시 보기'),
        U.openRecMatch ? h('button', { class: 'btn ghost sm', onclick: () => U.openRecMatch(s, x[3], x[5], x[4]) }, '경기 기록') : null)));
  }, { clickClose: true, cls: 'pkov rpbox' });
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- 목록 ----------
function row(s, x, rank) {
  const w = s.w, c = w.clubs[x[3]], o = w.clubs[x[4]], T = C.PKT[x[7]], pid = x[1] !== 'ME' && x[1][0] !== '~' ? x[1] : null;
  return h('div', { class: 'pkrow click', onclick: ev => { if (ev.target.closest('.lnk')) return; U.pkReplay(s, x); } },
    h('span', { class: 'pkrk' + (rank === 1 ? ' gold' : '') }, rank ? String(rank) : '·'),
    h('div', null, h('div', null, pid ? h('span', { class: 'lnk', onclick: () => U.openPlayer(pid) }, C.pkName(s, x)) : h('b', null, C.pkName(s, x)), ' ', h('span', { class: 'mute', style: { fontSize: '12px' } }, `${T.n} · 약 ${Math.round(x[9])}m`)),
      h('div', { class: 'mute', style: { fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' } }, crest(c || null, 14), (c || {}).name || '', ` vs ${(o || {}).name || ''} · ${x[12] || KIND[x[8]] || ''} · ${C.fmtDateY(x[5])} ${U.fmtMin(x[6])}`)),
    h('span', { class: 'pkplay' }, '▶ 재현'));
}
U.pkView = function (s) {
  const w = s.w, sv = U.st.pkv = U.st.pkv || {}, box = h('div');
  const H = w.pkHist || [], cur = w.pusk && w.pusk.c && w.pusk.c.length ? w.pusk : null;
  const opts = [];
  if (cur) opts.push(['cur', `${cur.y + 1}년 후보 경쟁 (집계 중)`]);
  for (const x of H.slice().reverse()) opts.push([String(x.y), `${x.y}년${U.cerHidden(x.y) ? ' (시상식 전)' : ''}`]);
  if (!opts.length) { box.append(h('div', { class: 'sec' }, h('div', { class: 'empty' }, '시즌이 진행되면 아름다운 골이 후보로 쌓입니다. 한 해는 8월 1일에 마감, 수상자는 시상식에서 발표합니다.'))); return box; }
  if (!sv.y || !opts.some(o => o[0] === sv.y)) sv.y = opts[0][0];
  box.append(h('div', { class: 'wfilter' }, h('select', { class: 'wsel', onchange: e => { sv.y = e.target.value; U.stay(); } }, ...opts.map(([k, l]) => { const o = h('option', { value: k }, l); if (k === sv.y) o.selected = true; return o; }))));
  if (sv.y === 'cur') {
    const L = cur.c.slice().sort((a, b) => b[0] - a[0]).slice(0, 15);
    box.append(h('div', { class: 'sec' }, h('h3', null, '올해의 골 후보', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ` ${C.wLabel(cur.y)} 시즌 · 8월 1일 마감 뒤 최종 후보 10골 선정`)), h('div', { class: 'in pklist' }, ...L.map(x => row(s, x, 0)))));
  } else {
    const b = H.find(x => String(x.y) === sv.y), hid = U.cerHidden(b.y);
    const L = hid ? b.top.slice().sort((a, z) => a[5] - z[5]) : b.top;
    box.append(h('div', { class: 'sec' }, h('h3', null, `${b.y} 푸스카스상`, h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, hid ? ` 최종 후보 ${L.length}골 · 수상자는 ${C.fmtDateY(w.cer.d)} 시상식에서 발표` : ` ${C.wLabel(b.y - 1)} 시즌 · 상위 ${L.length}골`)),
      h('div', { class: 'in pklist' }, ...L.map((x, i) => row(s, x, hid ? 0 : i + 1)))));
  }
  // 역대 수상
  const won = H.filter(x => !U.cerHidden(x.y) && x.top[0]).reverse();
  if (won.length) box.append(h('div', { class: 'sec' }, h('h3', null, '역대 수상'), h('div', { class: 'in pklist' }, ...won.map(x => h('div', { class: 'pkrow click', onclick: () => U.pkReplay(s, x.top[0]) }, h('span', { class: 'pkrk' }, String(x.y)), h('div', null, h('b', null, C.pkName(s, x.top[0])), h('span', { class: 'mute', style: { fontSize: '12px' } }, ` ${C.PKT[x.top[0][7]].n} · ${(w.clubs[x.top[0][3]] || {}).name || ''}`)), h('span', { class: 'pkplay' }, '▶'))))));
  return box;
};
})(typeof window !== 'undefined' ? window : globalThis);
