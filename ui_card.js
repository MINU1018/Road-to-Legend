// Road to Legend — 선수 카드 (v56): 지금 카드 + 시즌마다 카드. 끌거나 터치해 3D로 돌려 보고, 뒤집으면 기록
// 등급: 브론즈(OVR 64 이하) · 실버(65~74) · 골드(75~81) · 레어 골드(82~86) · 엘리트(87+) · 시즌 베스트(발롱도르 3위 안·리그/대륙 우승·올해의 팀)
(function (G) {
'use strict';
const U = G.TCUI, C = G.TC, h = U.h;
const S = () => U.S();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TIERS = {
  bronze: { l: '브론즈', a: '#7a4a26', b: '#c98f5a', ink: '#2a1607', foil: 0 },
  silver: { l: '실버', a: '#7d8894', b: '#e2e7ec', ink: '#1b232c', foil: 0 },
  gold: { l: '골드', a: '#a77b12', b: '#f3d77c', ink: '#2b1d00', foil: .25 },
  rare: { l: '레어 골드', a: '#8a5a00', b: '#ffe08a', ink: '#241500', foil: .55 },
  elite: { l: '엘리트', a: '#141922', b: '#3a3f52', ink: '#f4e3b0', foil: .8, dark: 1 },
  best: { l: '시즌 베스트', a: '#06214a', b: '#2f76d8', ink: '#eaf2ff', foil: 1, dark: 1 }
};
const tierOf = (ovr, best) => best ? 'best' : ovr >= 87 ? 'elite' : ovr >= 82 ? 'rare' : ovr >= 75 ? 'gold' : ovr >= 65 ? 'silver' : 'bronze';
const SIXL = { PAC: 'PAC', SHO: 'SHO', PAS: 'PAS', DRI: 'DRI', DEF: 'DEF', PHY: 'PHY', DIV: 'DIV', HAN: 'HAN', KIC: 'KIC', REF: 'REF', SPD: 'SPD', POS: 'POS' };
// 그 시즌에 쓰던 사진 (사진 기록에서 그 나이 이하 중 가장 늦은 것)
function photoAt(s, age) { const H = (s.p.photoHist || []).filter(e => e.th || e.full); if (!H.length) return s.p.photo || null; if (age == null) return s.p.photo || null; const c = H.filter(e => e.age <= age).pop(); return c ? (c.full || c.th) : (s.p.photo || H[0].th); }
// 카드 데이터: i = -1 지금, 0.. = 지난 시즌(S.hist)
U.cardData = function (s, i) {
  const p = s.p, w = s.w, WC = C.WC;
  if (i == null || i < 0) {
    const ss = s.ss, cl = w.clubs[s.car.club] || {}, t = ss ? C.totalAgg(ss.matches.filter(m => !['nt', 'ntY', 'youth'].includes(m.comp))) : C.blankStats();
    const apps = ss ? ss.matches.filter(m => m.played && !['nt', 'ntY', 'youth'].includes(m.comp)).length : 0;
    const six = WC && WC.six ? WC.six(p) : C.GROUPS.map(([k, l]) => [k, l, 60]);
    return { now: 1, label: ss ? ss.label : String(w.year), age: p.age, ovr: C.ovrOf(p), pos: p.pos, club: cl.id, clubName: cl.name, c1: cl.c1, c2: cl.c2, six: six.map(x => [x[0], x[2]]), t, apps, rating: t.rated ? C.avgRating(t) : 0, tro: (ss && ss.trophies) || [], best: 0, photo: s.p.photo, value: s.value };
  }
  const r = s.hist[i]; if (!r) return null;
  const sx = ((s.wc && s.wc.sixH) || []).find(x => x.label === r.label), base = WC && WC.six ? WC.six(p) : [];
  const six = sx ? base.map((x, j) => [x[0], sx.six[j]]) : base.map(x => [x[0], Math.round(x[2] - (C.ovrOf(p) - (r.ovr1 || C.ovrOf(p))))]);
  const tro = r.trophies || [], aw = r.awards || [], best = (r.ballon && r.ballon <= 3) || tro.some(x => ['league', 'cont', 'nt'].includes(x.k)) || aw.some(x => ['tots', 'mvp', 'boot'].includes(x.k)) ? 1 : 0;
  const apps = (r.log || []).filter(m => m.p && !['nt', 'ntY', 'youth'].includes(m.c)).length;
  return { label: r.label, age: r.age, ovr: r.ovr1, pos: r.pos, club: r.club, clubName: r.clubName, c1: r.c1, c2: r.c2, six, t: r.total || C.blankStats(), apps, rating: r.rating || 0, tro, aw, ballon: r.ballon, best, photo: photoAt(s, r.age), value: (((s.wc && s.wc.sixH) || []).find(x => x.label === r.label) || {}).v, lgPos: r.lgPos, lgName: r.lgName };
};
const nm = s => String(s.p.name || '').toUpperCase();
const trTxt = x => typeof x === 'string' ? x : (x.t || x.n || x.name || '');
function front(s, D, T) {
  const W = s.w, cl = W.clubs[D.club];
  return h('div', { class: 'pcf pcface' },
    h('div', { class: 'pcbg' }), h('div', { class: 'pcfoil' }),
    h('div', { class: 'pctop' }, h('div', { class: 'pcovr' }, h('b', null, String(D.ovr)), h('span', null, D.pos)), h('div', { class: 'pcbadges' }, U.flag ? U.flag(s.p.nat, 22) : null, cl && U.crest ? U.crest(cl, 26) : null)),
    h('div', { class: 'pcph' }, D.photo ? h('img', { src: D.photo, alt: '', draggable: 'false' }) : h('div', { class: 'pcsil' }, String(s.p.name || '?').slice(0, 1))),
    h('div', { class: 'pcname' }, nm(s)),
    h('div', { class: 'pcsix' }, ...D.six.map(([k, v]) => h('div', null, h('b', null, String(Math.round(v))), h('span', null, SIXL[k] || k)))),
    h('div', { class: 'pcfoot' }, h('span', null, T.l), h('span', null, D.label + (D.now ? ' · 현재' : ''))));
}
function back(s, D, T) {
  const t = D.t || {}, rows = [['경기', D.apps], ['골', t.goals || 0], ['도움', t.assists || 0], ['평균 평점', D.rating ? D.rating.toFixed(2) : '-'], ['기대 득점', (t.xg || 0).toFixed(1)], ['기회 창출', t.chances || 0], ['경기 최우수', t.motm || 0], ['나이', `${D.age}세`]];
  const tro = (D.tro || []).map(trTxt).filter(Boolean).slice(0, 4), aw = (D.aw || []).map(trTxt).filter(Boolean).slice(0, 3);
  return h('div', { class: 'pcb pcface' }, h('div', { class: 'pcbg' }), h('div', { class: 'pcfoil' }),
    h('div', { class: 'pcbh' }, h('b', null, D.label), h('span', null, D.clubName || '')),
    h('div', { class: 'pcbst' }, ...rows.map(([k, v]) => h('div', null, h('span', null, k), h('b', null, String(v))))),
    h('div', { class: 'pcbx' }, D.lgName ? h('div', null, `${D.lgName}${D.lgPos ? ` ${D.lgPos}위` : ''}`) : null, D.ballon ? h('div', null, `발롱도르 ${D.ballon}위`) : null, ...tro.map(x => h('div', null, '🏆 ' + x)), ...aw.map(x => h('div', null, '★ ' + x)), D.value ? h('div', null, `이적 가치 ${C.fmtEUR(D.value)}`) : null),
    h('div', { class: 'pcfoot' }, h('span', null, nm(s)), h('span', null, T.l)));
}
// 3D 카드 한 장 (끌기·터치로 회전, 마우스를 올리면 기울기와 빛 반사)
U.card3d = function (s, D, opt) {
  opt = opt || {};
  const T = TIERS[tierOf(D.ovr, D.best)];
  const card = h('div', { class: 'pc3' + (T.dark ? ' dark' : '') + ' t-' + tierOf(D.ovr, D.best), style: { '--pa': T.a, '--pb': T.b, '--pi': T.ink, '--foil': T.foil, '--cc': D.c1 || '#3987e5' } }, front(s, D, T), back(s, D, T));
  const stage = h('div', { class: 'pcstage' }, card);
  let ry = opt.ry || 0, rx = 0, vy = 0, drag = null, raf = 0, hov = null, tgt = ry;
  const apply = () => { card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; const a = ((ry % 360) + 360) % 360; card.classList.toggle('flipped', a > 90 && a < 270); const fx = (Math.sin(ry * Math.PI / 180) * 50 + 50), fy = 50 - rx * 1.5; card.style.setProperty('--fx', (hov ? hov[0] : fx) + '%'); card.style.setProperty('--fy', (hov ? hov[1] : fy) + '%'); };
  // 놓으면 돌던 방향의 앞면/뒷면으로 감속하며 멈춘다 (빠르게 튕기면 한 바퀴 더)
  const loop = () => { raf = 0; if (drag) return;
    const trx = hov ? hov[3] : 0, d2 = tgt - ry; ry += d2 * .11; rx += (trx - rx) * .15; apply();
    if (Math.abs(d2) > .08 || Math.abs(rx - trx) > .08) raf = requestAnimationFrame(loop); else { ry = tgt; apply(); } };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ry, rx, t: performance.now(), lx: e.clientX }; stage.setPointerCapture(e.pointerId); vy = 0; card.classList.add('drag'); });
  stage.addEventListener('pointermove', e => {
    const b = stage.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
    if (drag) { ry = drag.ry + (e.clientX - drag.x) * .55; rx = clamp(drag.rx - (e.clientY - drag.y) * .3, -30, 30); const now = performance.now(); vy = (e.clientX - drag.lx) * .55 * Math.min(1, 16 / Math.max(1, now - drag.t)); drag.t = now; drag.lx = e.clientX; hov = [px * 100, py * 100, 0, rx]; apply(); return; }
    if (e.pointerType === 'mouse') { hov = [px * 100, py * 100, 0, (py - .5) * -16]; card.style.setProperty('--tilt', ((px - .5) * 14).toFixed(1)); kick(); }
  });
  const up = () => { if (!drag) return; drag = null; card.classList.remove('drag'); hov = null; const extra = Math.abs(vy) > 14 ? 360 : 0;
    tgt = Math.abs(vy) > 1.5 ? (vy > 0 ? Math.ceil(ry / 180) * 180 + extra : Math.floor(ry / 180) * 180 - extra) : Math.round(ry / 180) * 180; kick(); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('pointerleave', () => { if (!drag) { hov = null; card.style.setProperty('--tilt', 0); kick(); } });
  stage.addEventListener('dblclick', () => stage._flip());
  stage._flip = () => { tgt = Math.round(ry / 180) * 180 + 180; kick(); };
  stage._spin = () => { tgt = (Math.floor(ry / 360) + 2) * 360; kick(); };
  apply();
  return stage;
};
// 보기 창: ‹ › 로 시즌을 넘기고, 뒤집기·돌리기. opt.reveal 이면 카드팩을 여는 연출부터
U.cardView = function (i, opt) {
  const s = S(); if (!s || !s.p) return; opt = opt || {};
  const idx = [-1].concat(s.hist.map((_, j) => j).filter(j => s.hist[j] && s.hist[j].club).reverse()); // 지금 → 최근 시즌 순
  let k = Math.max(0, idx.indexOf(i == null ? -1 : i));
  U.overlay(close => {
    const holder = h('div', { class: 'pcwrap' }), cap = h('div', { class: 'pccap mute' });
    const draw = (reveal) => { const D = U.cardData(s, idx[k]); if (!D) return; const st = U.card3d(s, D, { ry: reveal ? 180 : 0 }); holder.replaceChildren(st);
      const T = TIERS[tierOf(D.ovr, D.best)]; cap.textContent = `${D.label} · ${D.clubName || ''} · ${T.l} · 끌어서 돌리기 · 두 번 누르면 뒤집기`;
      if (reveal) { holder.classList.add('pack'); const pk = h('div', { class: 'pcpack', style: { '--pa': T.a, '--pb': T.b } }, h('b', null, 'ROAD TO LEGEND'), h('span', null, D.label + ' 시즌 카드'), h('small', null, '눌러서 열기')); holder.append(pk);
        pk.addEventListener('click', () => { pk.classList.add('open'); setTimeout(() => { pk.remove(); holder.classList.remove('pack'); holder.classList.add('burst'); st._spin(); setTimeout(() => holder.classList.remove('burst'), 1200); }, 520); }, { once: true }); }
      nav.querySelector('.pcn').textContent = `${k + 1} / ${idx.length}`; };
    const nav = h('div', { class: 'pcnav' }, h('button', { class: 'shnavb', 'aria-label': '이전 카드', onclick: () => { k = (k + 1) % idx.length; draw(); } }, '‹'), h('span', { class: 'pcn mute' }), h('button', { class: 'shnavb', 'aria-label': '다음 카드', onclick: () => { k = (k - 1 + idx.length) % idx.length; draw(); } }, '›'));
    setTimeout(() => draw(!!opt.reveal), 0);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '선수 카드'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, s.p.name)),
      h('div', { class: 'body pcbody' }, holder, cap, nav, h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' } },
        h('button', { class: 'btn sm', onclick: () => { const st = holder.querySelector('.pcstage'); st && st._flip(); } }, '뒤집기'),
        h('button', { class: 'btn sm ghost', onclick: () => { const st = holder.querySelector('.pcstage'); st && st._spin(); } }, '돌리기'),
        h('button', { class: 'btn sm ghost', onclick: () => draw(true) }, '카드팩 다시 열기')))];
  }, { cls: 'pcbox', clickClose: true });
};
// 내 선수 > 경력: 시즌 카드 모음
U.cardSec = function (s) {
  if (!s || !s.p) return null; const L = [-1].concat(s.hist.map((_, j) => j).filter(j => s.hist[j] && s.hist[j].club).reverse());
  return h('div', { class: 'sec' }, h('h3', null, '선수 카드', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, `${L.length}장 · 누르면 3D로 돌려 볼 수 있습니다`)),
    h('div', { class: 'in' }, h('div', { class: 'pcstrip' }, ...L.map(i => { const D = U.cardData(s, i); if (!D) return null; const t = tierOf(D.ovr, D.best), T = TIERS[t];
      return h('button', { class: 'pcmini t-' + t + (T.dark ? ' dark' : ''), style: { '--pa': T.a, '--pb': T.b, '--pi': T.ink }, title: `${D.label} · ${T.l}`, onclick: () => U.cardView(i) }, h('b', null, String(D.ovr)), h('span', null, D.pos), D.photo ? h('img', { src: D.photo, alt: '' }) : h('i', null, String(s.p.name || '?').slice(0, 1)), h('small', null, D.label)); }))));
};
})(window);
