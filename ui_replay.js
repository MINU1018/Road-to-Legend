// 터치라인 커리어 UI — 골 장면 다시보기 (v45) · 중계용 2D 경기장 (v46)
// 움직임은 ui_motion.js(속도·가속 한계가 있는 조향 이동, 공 물리). 결과(골·도움·슈팅 위치·상황)는 기록 그대로
// 기록에 없는 움직임(패스 경로·주변 선수 위치)은 그 경기 키로 고정된 난수로 만든다 (같은 골은 늘 같은 장면)
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI;
const { h } = U;
const NS = 'http://www.w3.org/2000/svg';
const el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a || {}) e.setAttribute(k, a[k]); return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const shortN = n => { const t = String(n || '').split(' '); return t.length > 1 && t[t.length - 1].length > 2 ? t[t.length - 1] : String(n || ''); };
U.shortName = shortN;

// ---------- 장면 재생 (ui_motion.js 엔진) ----------
// frames를 실제 시간(×speed)으로 재생한다. 프레임 사이는 보간 → 부드럽게
function playFrames(cv, frames, info, o) {
  const M = U.MOT, n = frames.length, labs = ((frames.meta && frames.meta.labels) || []).slice();
  let t0 = null, raf = 0, stop = false, buf = null, prevT = 0, el = 0, li = 0;
  function frame(ts) {
    if (stop) return;
    if (t0 == null) { t0 = ts; prevT = ts; }
    el += (ts - prevT) / 1000 * (o.speed ? o.speed() : 1); prevT = ts;
    const fi = el / M.DT, i = Math.min(n - 2, Math.floor(fi)), u = Math.min(1, fi - i);
    buf = M.lerpF(frames[Math.max(0, i)], frames[Math.min(n - 1, i + 1)], u, buf);
    while (li < labs.length && fi >= labs[li][0]) { if (o.onLabel) o.onLabel(labs[li][1]); li++; }
    M.draw(cv, buf, info, null);
    if (o.onT) o.onT(Math.min(1, fi / (n - 1)));
    if (fi >= n - 1) { if (o.done) o.done(); return; }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => { stop = true; cancelAnimationFrame(raf); };
}
// 경기장 위 점수판: 팀 이름 · 점수 · 시간만
function scoreboard(names, cols) {
  const sA = h('b'), sB = h('b'), mn = h('span', { class: 'sbm' });
  const el0 = h('div', { class: 'sbd' }, h('i', { style: { background: cols[0] } }), h('span', null, names[0]), sA, h('em', null, '-'), sB, h('span', null, names[1]), h('i', { style: { background: cols[1] } }), mn);
  return { el: el0, set(a, b, m) { sA.textContent = a; sB.textContent = b; if (m != null) mn.textContent = m; } };
}
U.scoreboard = scoreboard;
// v49: 터치라인 엔진 하이라이트 (hl_direct.js). 선수 OVR은 월드 기록에서
U.hlOvr = id => { try { const S0 = U.S && U.S(); if (!S0) return 65; if (id === 'ME') return G.TC.ovrOf(S0.p); const f = G.TC.findE && G.TC.findE(S0.w, id); return f && f[0] ? f[0][2] : 65; } catch (e) { return 65; } };
// 결과 한 줄 (그 순간에만 보여 준다)
U.hlCaption = (kind, x) => { const nm = x.nameOf || (v => v); const who = x.p != null ? nm(x.p) : ''; const t = x.clock ? x.clock + ' ' : '';
  if (kind === 'goal') return x.k === 'o' ? `${t}자책골 · ${who}` : `${t}골 · ${who}${x.a ? ` (도움 ${nm(x.a)})` : ''}`;
  if (kind === 'red') return `${t}퇴장 · ${who}`;
  if (kind === 'yellow') return `${t}경고 · ${who}`;
  return `${t}${{ save: '선방', miss: '빗나감', post: '골대', block: '막힘' }[kind] || '슈팅'} · ${who}`; };
U.playFrames = playFrames;
// 기록 → 장면 인자
function sceneArgs(g, atk) {
  const sh = g.sh || {};
  const kind = g.res ? ({ '골': 'goal', '선방': 'save', '빗나감': 'miss', '골대': 'post', '막힘': 'block' }[g.res] || 'miss') : 'goal';
  return { atk, scorer: g.k === 'o' ? null : g.p, ast: g.k === 'o' ? null : g.a, og: g.k === 'o' ? g.p : null, kind, sit: g.k === 'p' ? '페널티킥' : sh.sit, type: sh.type, dx: sh.dx, dy: sh.dy, k: g.k };
}
U.sceneArgs = sceneArgs;
function infoFor(S, teams, keyIds, nameOf) {
  return i => { const p = S.P[i]; if (!p) return null; const T = teams[p.s]; return { col: T.col, gkc: '#1d1d1d', ring: p.gk ? T.col : null, gk: p.gk, me: p.id === 'ME', label: p.id === 'ME' ? shortN(nameOf(p.id)) : null, always: p.id === 'ME' }; };
}
U.motionInfo = infoFor;
// ---------- 화면 ----------
// goals: [{ s, m, p, a, k, sh }] · teams: [{ name, col, ln:[{id,pos,role,on,off}] }] · nameOf(id)
const rgb = c => { const m = String(c || '').match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i); return m ? [1, 2, 3].map(i => parseInt(m[i], 16)) : null; };
const cdist = (a, b) => { const x = rgb(a), y = rgb(b); return x && y ? Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) : 999; };
U.goalReplay = function (opt) {
  const goals = opt.goals || []; if (!goals.length) return;
  // 점으로만 보이므로 두 팀 색이 비슷하면 원정 팀을 흰색 계열로
  if (opt.teams && cdist(opt.teams[0].col, opt.teams[1].col) < 150) opt.teams[1].col = cdist(opt.teams[0].col, '#f4f4f4') > 150 ? '#f4f4f4' : '#ffb020';
  let gi = clamp(opt.start || 0, 0, goals.length - 1), spd = 1, stopF = null, auto = !!opt.auto, runN = 0;
  U.overlay(close => {
    const cv = h('canvas', { class: 'rpcv' }), SB = scoreboard(opt.teams.map(t => t.name), opt.teams.map(t => t.col)), stage = h('div', { class: 'rpstage' }, cv, SB.el), cap = h('div', { class: 'rpcap' }), bar = h('i'), prog = h('div', { class: 'rpbar' }, bar);
    const cnt = h('span', { class: 'mute' });
    const run = () => {
      if (stopF) stopF();
      const g = goals[gi], atk = g.k === 'o' ? g.s : g.s, tA = opt.teams[atk], tD = opt.teams[1 - atk];
      const onAt = t => (t.ln || []).filter(p => (p.on || 0) <= g.m && (p.off == null || p.off >= g.m || p.off >= 90)).sort((a, b) => (b.role === 'GK') - (a.role === 'GK')).slice(0, 11);
      const teams = [0, 1].map(s => ({ col: opt.teams[s].col, fm: opt.teams[s].fm, ln: onAt(opt.teams[s]) }));
      if (!teams[0].ln.length || !teams[1].ln.length) return;
      const seed = U.MOT ? U.MOT.hash('rp|' + (opt.key || '') + '|' + g.m + '|' + g.p) : 7;
      const kind = g.k === 'p' ? '페널티킥' : g.k === 'o' ? '자책골' : [g.sh && g.sh.type, g.sh && g.sh.sit].filter(Boolean).join(' · ');
      // 결과(누가 넣었는지)는 골이 들어가는 순간에만
      const reveal = () => cap.replaceChildren(...[h('span', { class: 'rpmin', style: { background: tA.col } }, `${g.m}'`), h('b', null, g.k === 'o' ? opt.nameOf(g.p) + ' (자책)' : opt.nameOf(g.p)), g.a && g.k !== 'o' ? h('span', { class: 'mute' }, ` · 도움 ${opt.nameOf(g.a)}`) : null, h('span', { class: 'mute' }, ` · ${tA.name}${kind ? ' · ' + kind : ''}`), g.sh && g.sh.dx && g.k !== 'p' ? h('span', { class: 'mute' }, ` · ${Math.round(Math.hypot(g.sh.dx, g.sh.dy || 0))}m`) : null].filter(Boolean));
      cap.replaceChildren(h('span', { class: 'mute' }, `${g.m}'`));
      cnt.textContent = goals.length > 1 ? `${gi + 1} / ${goals.length}` : '';
      const before = [0, 1].map(sd => goals.slice(0, gi).filter(x => x.s === sd).length); SB.set(before[0], before[1], `${g.m}'`);
      const onGoal = () => { before[g.s]++; SB.set(before[0], before[1]); reveal(); };
      const doneF = () => { if (auto && gi < goals.length - 1) setTimeout(() => { if (!stopF) return; gi++; run(); }, 1200); };
      const prog = x => { bar.style.width = clamp(x, 0, 1) * 100 + '%'; };
      // v77: 장면은 나눠서 계산 (화면 멈춤 없음) — 다 되면 재생. 그 사이 다른 장면으로 넘기면 버린다
      const my = ++runN; stopF = () => { runN++; }; cap.replaceChildren(h('span', { class: 'mute' }, `${g.m}' · 장면 준비 중…`));
      const go2 = clip => {
        if (my !== runN) return; cap.replaceChildren(h('span', { class: 'mute' }, `${g.m}'`));
        if (clip) { stopF = U.HLX.play(cv, clip, { speed: () => spd, meId: 'ME', onEvent: k => { if (k === 'goal') onGoal(); }, onT: prog, done: doneF }); return; }
        const M = U.MOT, S0 = M.mkState(teams, atk === 0 ? [1, -1] : [-1, 1], seed);
        const frames = M.scene(S0, sceneArgs(g, atk));
        const info = infoFor(S0, teams, [g.p, g.a].filter(Boolean), opt.nameOf);
        stopF = playFrames(cv, frames, info, { speed: () => spd, onLabel: l => { if (l === 'goal') onGoal(); }, onT: prog, done: doneF });
      };
      if (U.HLX && U.HLX.makeAsync) U.HLX.makeAsync(Object.assign({}, sceneArgs(g, atk), { atk, half: atk === 0 ? 1 : 2, seed, nameOf: opt.nameOf, ovrOf: U.hlOvr, teams: [0, 1].map(sd => ({ name: opt.teams[sd].name, short: opt.teams[sd].name, col: opt.teams[sd].col, fm: opt.teams[sd].fm, ln: teams[sd].ln })) })).then(go2, e => { console.error(e); go2(null); }); else go2(null);
    };
    const spdB = h('button', { class: 'btn ghost sm', onclick: e => { spd = spd === 1 ? .5 : spd === .5 ? 2 : 1; e.currentTarget.textContent = `속도 ${spd}x`; } }, '속도 1x');
    const ctrl = h('div', { class: 'rpctl' },
      goals.length > 1 ? h('button', { class: 'btn ghost sm', onclick: () => { gi = (gi - 1 + goals.length) % goals.length; run(); } }, '◀ 이전') : null,
      h('button', { class: 'btn sm', onclick: () => run() }, '다시 보기'),
      goals.length > 1 ? h('button', { class: 'btn ghost sm', onclick: () => { gi = (gi + 1) % goals.length; run(); } }, '다음 ▶') : null,
      spdB, cnt);
    const legend = h('div', { class: 'rpleg' }, ...opt.teams.map(t => h('span', null, h('i', { style: { background: t.col } }), t.name)));
    close.x = () => { if (stopF) stopF(); stopF = null; close(); };
    setTimeout(run, 60);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, opt.title || '골 장면 다시보기'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, opt.sub || '')),
      h('div', { class: 'body' }, legend, stage, prog, cap, ctrl, h('div', { class: 'mute', style: { fontSize: '11px' } }, '기록된 슈팅 위치·상황·도움을 바탕으로 재구성한 장면입니다. 주변 선수의 움직임은 실제와 다를 수 있습니다.'))];
  }, { cls: 'rpbox' });
};
// 경기 상세(U.showMatch)에서 쓰는 도우미: 기록 d와 경기 통계 ms로 골 목록·팀 정보를 만든다
U.replayData = function (d, ms, names, cols) {
  const goals = (d.ev || []).filter(e => 'gpo'.includes(e.k)).map(e => {
    const atk = e.k === 'o' ? 1 - e.s : e.s;
    const sh = ms && ms.shots ? ms.shots.find(x => x.s === e.s && x.m === e.m && x.p === e.p && x.res === '골') : null;
    return { s: e.k === 'o' ? e.s : e.s, m: e.m, p: e.p, a: e.a, k: e.k, sh: sh ? { dx: sh.dx, dy: sh.dy, sit: sh.sit, type: sh.type } : null, atk };
  }).sort((a, b) => a.m - b.m);
  const teams = [0, 1].map(s => ({ name: names[s], col: cols[s], fm: ms && ms.fm ? ms.fm[s] : null, ln: ms && ms.PL ? ms.PL[s].map(p => ({ id: p.id, pos: p.pos, role: p.role, sl: p.sl, on: p.on, off: p.off })) : [] }));
  return { goals, teams };
};
})(window);
// ================= 중계용 2D 경기장 (v46) =================
// 평소에는 숨어 있고(중계는 원래대로 흐름), 하이라이트 순간에만 나타나 그 장면을 실제 속도로 재생한다
// o: { teams:[{col, name, fm, ln:[{id,pos,role,sl,on,off}]}], nameOf, key }
(function (G) {
const U = G.TCUI, h = U.h;
U.liveField = function (o) {
  const M = U.MOT; if (!M) return null;
  const cv = h('canvas', { class: 'lfcv' }), SB = U.scoreboard(o.teams.map(t => t.name), o.teams.map(t => t.col));
  const wrap = h('div', { class: 'lfwrap' }, cv, SB.el), cap2 = h('div', { class: 'lfres' });
  const box = h('div', { class: 'lfbox' }, wrap, cap2);
  const onAt = (sd, m) => (o.teams[sd].ln || []).filter(p => (p.on || 0) <= m && (p.off == null || p.off > m || (p.off >= 90 && m >= 90))).sort((a, b) => (b.role === 'GK') - (a.role === 'GK')).slice(0, 11);
  let busy = false, stopF = null, finF = null, hideT = null;
  const info = S => i => { const p = S.P[i]; if (!p) return null; const T = o.teams[p.s]; return { col: T.col, gkc: '#1d1d1d', ring: p.gk ? T.col : null, gk: p.gk, me: p.id === 'ME', label: p.id === 'ME' ? (U.shortName ? U.shortName(o.nameOf(p.id)) : '') : null, always: p.id === 'ME' }; };
  let dead = false;
  return {
    el: box,
    busy: () => busy,
    // ev: { m, atk, args, score:[a,b] } → 나타나서 재생, 끝나면 잠시 뒤 사라짐
    scene(ev) {
      return new Promise(res => {
        const m = ev.m, half = m > 45 ? 2 : 1;
        const teams = [0, 1].map(sd => ({ col: o.teams[sd].col, fm: o.teams[sd].fm, ln: onAt(sd, m) }));
        if (!teams[0].ln.length || !teams[1].ln.length) return res();
        let frames = null, S = null, clip = null;
        const seed = M.hash((o.key || '') + '|' + m + '|' + ev.atk);
        const cont = clip0 => { clip = clip0; if (dead) return res();
        if (!clip) { try { S = M.mkState(teams, half === 1 ? [1, -1] : [-1, 1], seed); frames = M.scene(S, Object.assign({}, ev.args, { atk: ev.atk })); } catch (e) { console.error(e); return res(); } if (!frames || frames.length < 2) return res(); }
        busy = true; clearTimeout(hideT); cap2.textContent = '';
        const sc = ev.score.slice(); SB.set(sc[0], sc[1], ev.clock || (U.fmtMin ? U.fmtMin(m) : m + "'"));
        box.classList.add('on');
        const fin = () => { if (!busy) return; busy = false; stopF = null; finF = null; hideT = setTimeout(() => { box.classList.remove('on'); cap2.textContent = ''; }, 900); res(); };
        finF = fin;
        const onRes = k => { if (k === 'goal') { sc[ev.atk]++; SB.set(sc[0], sc[1]); } if (ev.cap) cap2.textContent = U.hlCaption(k === 'goal' || k === 'red' ? k : (ev.res || k), Object.assign({ nameOf: o.nameOf, clock: ev.clock }, ev.cap)); };
        if (clip) stopF = U.HLX.play(cv, clip, { meId: 'ME', onEvent: k => onRes(k), done: () => setTimeout(fin, 900) });
        else stopF = U.playFrames(cv, frames, info(S), { onLabel: l => { if (l === 'goal' || l === 'red' || l === 'shot') onRes(l === 'shot' ? (ev.res || 'miss') : l); }, done: () => setTimeout(fin, 900) });
        };
        if (U.HLX && U.HLX.makeAsync) U.HLX.makeAsync(Object.assign({}, ev.args, { atk: ev.atk, half, seed, nameOf: o.nameOf, ovrOf: U.hlOvr, teams: [0, 1].map(sd => ({ name: o.teams[sd].name, short: o.teams[sd].name, col: o.teams[sd].col, fm: o.teams[sd].fm, ln: onAt(sd, m) })) })).then(cont, e => { console.error(e); cont(null); }); else cont(null); // v77: 나눠서 계산
      });
    },
    skip() { if (busy) { if (stopF) stopF(); if (finF) finF(); } },
    destroy() { dead = true; if (stopF) stopF(); clearTimeout(hideT); busy = false; }
  };
};
})(window);
// ================= 장면 다시보기 팝업 (v50 · v51 재생 목록) =================
// 중계·경기 기록에서 ▶를 누르면 그 장면 하나를 터치라인 엔진으로 재현해 팝업으로 보여 준다
// o: { teams:[{col,name,fm,ln:[{id,pos,role,sl,on,off}]}], nameOf, key, ev:{ m, atk, args, cap, res, score:[a,b], clock }, title, sub, onClose }
// 재생 목록: o.list = [{ teams, key, title, sub, ev, names? }], o.start, o.auto(연속 재생)
(function (G) {
const U = G.TCUI, h = U.h;
const onAtOf = (teams, m) => sd => (teams[sd].ln || []).filter(p => (p.on || 0) <= m && (p.off == null || p.off > m || (p.off >= 90 && m >= 90))).sort((a, b) => (b.role === 'GK') - (a.role === 'GK')).slice(0, 11);
// 명장면 저장 (v51): 그 순간 그라운드에 있던 22명과 이름만 담아 둔다 (최대 30개)
U.favKey = it => (it.key || '') + '|' + it.ev.m + '|' + it.ev.atk + '|' + (it.ev.res || (it.ev.args && it.ev.args.kind) || 'g');
U.favArr = s => s ? (s.wc ? (s.wc.fav = s.wc.fav || []) : (s.wfav = s.wfav || [])) : []; // v68: 관전 모드는 S.wfav
U.favHas = it => { const s = U.S && U.S(); const f = s && U.favArr(s); return !!(f && f.some(x => x.fk === U.favKey(it))); };
U.favToggle = (it, nameOf) => {
  const s = U.S && U.S(); if (!s) return false;
  const f = U.favArr(s), fk = U.favKey(it), i = f.findIndex(x => x.fk === fk);
  if (i >= 0) { f.splice(i, 1); U.save && U.save(); return false; }
  const on = onAtOf(it.teams, it.ev.m), names = {};
  const teams = [0, 1].map(sd => { const ln = on(sd).map(p => ({ id: p.id, pos: p.pos, role: p.role, sl: p.sl })); for (const p of ln) names[p.id] = nameOf ? nameOf(p.id) : String(p.id); return { col: it.teams[sd].col, name: it.teams[sd].name, fm: it.teams[sd].fm, ln }; });
  for (const k of [it.ev.cap && it.ev.cap.p, it.ev.cap && it.ev.cap.a]) if (k != null && names[k] == null && nameOf) names[k] = nameOf(k);
  f.unshift({ fk, key: it.key || '', title: it.title || '', sub: it.sub || '', ev: JSON.parse(JSON.stringify(it.ev)), teams, names, d: s.w && s.w.date, age: s.p && s.p.age });
  if (f.length > 30) f.length = 30;
  U.save && U.save(); return true;
};
U.scenePopup = function (o) {
  const list = o.list || [{ teams: o.teams, key: o.key, title: o.title, sub: o.sub, ev: o.ev, names: o.names }];
  let idx = Math.max(0, Math.min(list.length - 1, o.start || 0)), auto = !!o.auto && list.length > 1;
  const nameFor = it => it.names ? (id => it.names[id] != null ? it.names[id] : (o.nameOf ? o.nameOf(id) : String(id))) : (o.nameOf || (id => String(id)));
  return U.overlay(close => {
    const cv = h('canvas', { class: 'rpcv' });
    let SB = null;
    const sbw = h('div', { class: 'rpsbw' });
    const stage = h('div', { class: 'rpstage' }, cv, sbw), res = h('div', { class: 'lfres' }), bar = h('i'), prog = h('div', { class: 'rpbar' }, bar);
    const ttl = h('div', { class: 'lbl' }), sub = h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }), cnt = h('span', { class: 'mute rpcnt' });
    let stopF = null, spd = 1, clips = {}, nextT = null, runK = 0;
    const favB = h('button', { class: 'btn ghost sm rpfav', title: '명장면으로 저장 (프로필 › 스토리에서 다시 볼 수 있음)', onclick: () => { const it = list[idx]; const on = U.favToggle(it, nameFor(it)); favB.classList.toggle('on', on); favB.textContent = on ? '★ 저장됨' : '☆ 명장면 저장'; if (U.toast) U.toast(on ? '명장면에 저장했습니다' : '명장면에서 뺐습니다', 1400); } }, '☆ 명장면 저장');
    const run = () => {
      if (stopF) stopF(); stopF = null; clearTimeout(nextT); res.textContent = '';
      const it = list[idx], ev = it.ev, m = ev.m, half = m > 45 ? 2 : 1, nm = nameFor(it), onAt = onAtOf(it.teams, m);
      ttl.textContent = it.title || o.title || '장면 다시보기'; sub.textContent = it.sub || o.sub || '';
      cnt.textContent = list.length > 1 ? `${idx + 1} / ${list.length}` : '';
      const fv = U.favHas(it); favB.classList.toggle('on', fv); favB.textContent = fv ? '★ 저장됨' : '☆ 명장면 저장'; favB.style.display = o.noFav ? 'none' : '';
      SB = U.scoreboard(it.teams.map(t => t.name), it.teams.map(t => t.col)); sbw.replaceChildren(SB.el);
      const clock = ev.clock || (U.fmtMin ? U.fmtMin(m) : m + "'");
      const sc = (ev.score || [0, 0]).slice(); SB.set(sc[0], sc[1], clock);
      const kindOf = k => k === 'goal' || k === 'red' || k === 'yellow' ? k : (ev.res || k);
      const onRes = k => { if (k === 'goal') { sc[ev.atk]++; SB.set(sc[0], sc[1]); } if (ev.cap) res.textContent = U.hlCaption(kindOf(k), Object.assign({ nameOf: nm, clock }, ev.cap)); };
      const fin = () => { if (auto && idx < list.length - 1) nextT = setTimeout(() => { idx++; run(); }, 1600); };
      const teams = [0, 1].map(sd => ({ name: it.teams[sd].name, short: it.teams[sd].name, col: it.teams[sd].col, fm: it.teams[sd].fm, ln: onAt(sd) }));
      const seed = U.MOT ? U.MOT.hash((it.key || '') + '|' + m + '|' + ev.atk + '|' + (ev.res || 'g')) : 7;
      const my = ++runK; stopF = () => { runK++; }; res.textContent = '장면 준비 중…';
      const cont = clip0 => { if (my !== runK) return; clips[idx] = clip0; res.textContent = '';
      const clip = clip0;
      const prg = x => { bar.style.width = Math.max(0, Math.min(1, x)) * 100 + '%'; };
      if (clip) { stopF = U.HLX.play(cv, clip, { speed: () => spd, meId: 'ME', onEvent: onRes, onT: prg, done: fin }); return; }
      if (!U.MOT) return;
      const S0 = U.MOT.mkState(teams.map(t => ({ col: t.col, fm: t.fm, ln: t.ln })), half === 1 ? [1, -1] : [-1, 1], seed);
      const fr = U.MOT.scene(S0, Object.assign({}, ev.args, { atk: ev.atk }));
      stopF = U.playFrames(cv, fr, U.motionInfo(S0, teams, [], nm), { speed: () => spd, onT: prg, done: fin, onLabel: l => { if (l === 'goal') onRes(l); else if (l === 'red') onRes(ev.args && ev.args.kind === 'yellow' ? 'yellow' : 'red'); else if (l === 'shot') setTimeout(() => onRes(ev.res || 'miss'), 900); } });
      };
      if (idx in clips) cont(clips[idx]); else if (U.HLX && U.HLX.makeAsync) U.HLX.makeAsync(Object.assign({}, ev.args, { atk: ev.atk, half, seed, nameOf: nm, ovrOf: U.hlOvr, teams })).then(cont, e => { console.error(e); cont(null); }); else cont(null); // v77: 나눠서 계산
    };
    const go = d => { const j = idx + d; if (j < 0 || j >= list.length) return; idx = j; run(); };
    const spdB = h('button', { class: 'btn ghost sm', onclick: e => { spd = spd === 1 ? .5 : spd === .5 ? 2 : 1; e.currentTarget.textContent = `속도 ${spd}x`; } }, '속도 1x');
    const autoB = list.length > 1 ? h('button', { class: 'btn ghost sm' + (auto ? ' on' : ''), title: '끝나면 다음 장면으로', onclick: e => { auto = !auto; e.currentTarget.classList.toggle('on', auto); e.currentTarget.textContent = auto ? '연속 재생 켬' : '연속 재생 끔'; if (!auto) clearTimeout(nextT); } }, auto ? '연속 재생 켬' : '연속 재생 끔') : null;
    const nav = list.length > 1 ? [h('button', { class: 'btn ghost sm', onclick: () => go(-1) }, '◀ 이전'), h('button', { class: 'btn ghost sm', onclick: () => go(1) }, '다음 ▶')] : [];
    const key = e => { if (e.key === 'ArrowLeft' && list.length > 1) { e.preventDefault(); e.stopPropagation(); go(-1); } else if (e.key === 'ArrowRight' && list.length > 1) { e.preventDefault(); e.stopPropagation(); go(1); } else if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); run(); } };
    document.addEventListener('keydown', key, true);
    close.x = () => { if (stopF) stopF(); clearTimeout(nextT); document.removeEventListener('keydown', key, true); close(); if (o.onClose) o.onClose(); };
    setTimeout(run, 60);
    return [h('div', { class: 'head' }, h('div', { class: 'rphd' }, ttl, cnt), sub),
      h('div', { class: 'body' }, stage, prog, res, h('div', { class: 'rpctl' }, ...nav, h('button', { class: 'btn sm', onclick: () => run() }, '다시 보기'), spdB, autoB, favB, h('button', { class: 'btn ghost sm', onclick: () => close.x() }, '닫기')))];
  }, { cls: 'rpbox' });
};
// v79.4: 2D 바둑알 장면 재현은 비활성화 (백로그). 코드는 그대로 두고 진입점만 끈다 — 되살리려면 index.html에 tl_*·hl_direct 스크립트를 다시 넣고 아래 줄을 지운다
U.NO2D = true;
U._goalReplay = U.goalReplay; U._scenePopup = U.scenePopup; U.goalReplay = null; U.scenePopup = null;
})(window);
